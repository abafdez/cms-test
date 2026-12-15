---
title: Writing YAML without losing anything
date: 2026-12-16
---

This post is about the hardest promise of the configuration editor: open a file, change one value, save, and nothing else in the file changes. No comment lost, no key moved, no list re-wrapped. It explains why the obvious way to write YAML breaks that promise, and what we built instead. It is the third post of the series that starts with A visual editor for Sveltia's own configuration, and it uses the file tracking explained in One configuration in twenty files.

You only need to know JavaScript. YAML terms are explained when they appear.

## The obvious way, and what it loses

The editor works on JavaScript objects. YAML is text. So the obvious way to save is:

```js
import { parse, stringify } from 'yaml';

const object = parse(text);
// ... the user edits `object` through forms ...
const newText = stringify(object);
```

That is what Sveltia's editor did before this work, and it is what almost every tool does. It has three problems:

- **Comments are gone.** A comment is not data. `parse()` throws it away, so `stringify()` cannot bring it back. Our files have long comments above each collection that say why it is there.
- **Style changes.** `stringify()` writes `[ a, b ]` with spaces inside the brackets, and Prettier, which formats these files, writes `[a, b]`. Long lists are wrapped at a width or not, depending on settings. Quoting changes. Key order is kept by the JavaScript object, but blank lines between keys disappear.
- **Anchors and aliases are lost.** YAML lets you name a value with an anchor, `&product_fields`, and use it again elsewhere with an alias, `*product_fields`. A parse followed by a write turns the alias into a full copy of the value, and the link between the two places is gone.

The experiment measured the first problem on real files. We took 22 files (the 20 of this repository, plus the site files of the other two sites), parsed each, and wrote it back with no change at all. Only **7 of the 22** came back byte for byte. Fifteen files changed on a save that changed nothing. In a repository, that is noise in every diff, and a reviewer cannot tell a real change from a restyle.

## What we wanted

Two rules we set at the start:

1. Open the editor and save without changes: **every file stays unchanged**. A file that did not change is not even written.
2. Make a change: **only the lines that change are different**. Comments, quoting, blank lines and the style of every other line stay as they were.

## The idea in one picture

The `yaml` library has two APIs. The simple one, `parse()` and `stringify()`, works on plain JavaScript objects. The other, `parseDocument()`, returns a **Document**: a tree of nodes that remembers comments, quoting style, flow or block style, anchors and aliases. Editing a Document and printing it keeps much more than a plain object does. But it still does not keep everything. Print an untouched Document and you get `[ a, b ]` again, with the padding of the library, not of the file.

So the final plan has two parts. Change the Document, to get a precise edit. Then use a three-way line merge to carry only the changed lines over to the original text.

```text
original text (what is in the repository)
     |
     |--- parse -> Document A ---------------- print -> "base"
     |                                               (the file as the library writes it)
     |--- parse -> Document B -- edit B ------ print -> "edited"
     |                           (reconcile)         (the library's text, with the change)
     v
mergeLines(original, base, edited)
     |  lines that base and edited share      -> keep the ORIGINAL line
     |  lines that the edit changed           -> take the EDITED line
     v
new text: the original, with only the changed lines replaced
```

The trick is in the word "base". It is the original text printed by the library with no edit. The difference between base and edited is exactly the change, and it is in the library's style on both sides, so it is a true diff. The original is never compared with the edited text directly, because their styles differ on every flow list.

## The files

- `src/lib/services/config/editor/yaml-writer.js` (new). `writeYAML()`, the reconcile step, the style detection, and the safety net.
- `src/lib/services/config/editor/merge-lines.js` (new). `mergeLines()`, the three-way merge, with its own longest-common-subsequence code.
- `src/lib/services/config/editor/format.js`. It shrank by about 140 lines. It no longer writes YAML. It keeps `serializeConfig()` for JSON and TOML, and the comments check for TOML. The YAML path, with the "you will lose comments" prompt and the refusal of files with aliases, is gone.
- `src/lib/services/config/editor/save.js`. `getChangedConfigFiles()` calls `writeYAML()` for each changed YAML file.

## `writeYAML()` step by step

The function takes `{ text, value, origins }`: the file's text, the value the file should hold after the edit (from `splitConfig()`), and the origins table. It returns the new text, which is the old one when nothing changed.

```js
export const writeYAML = ({ text, value, origins = new WeakMap() }) => {
  const bom = text.startsWith('﻿') ? '﻿' : '';
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const original = text.slice(bom.length).replaceAll('\r\n', '\n');
  const style = { indentSeq: isYAMLSeqIndented(original), padding: getFlowPadding(original) };
  const base = stringifyDocument(parseYAMLConfig(original), style);
  const doc = parseYAMLConfig(original);
  const anchors = getAnchorValues(doc);

  doc.contents = reconcile(doc, doc.contents, value, { origins, anchors }, true);
  expandDanglingAliases(doc, anchors);

  const edited = stringifyDocument(doc, style);
  let output = mergeLines({ original, base, edited });
  const merged = parseYAMLConfig(output);

  // Should the merge of the lines ever go wrong, the change is written over the whole file instead
  if (merged.errors.length || !equal(toValue(merged), toValue(doc))) {
    output = edited;
  }

  return `${bom}${newline === '\n' ? output : output.replaceAll('\n', newline)}`;
};
```

Walk through it:

1. **Normalize.** A byte order mark and Windows line endings are noted and removed, and put back at the end, so a file that uses them keeps them.
2. **Detect the style of the file.** Two facts. Does the file indent list items under their key, as in `key:` then `  - item`, or write them flush? That is `isYAMLSeqIndented()`. And does it pad flow collections, `[ a ]`, or not, `[a]`? That is `getFlowPadding()`, for lists and maps separately. In this repository the files write `[a]` for lists and `{ a: b }` for maps.
3. **Print the base.** Parse the original into one Document and print it with the file's style. This is what the file would look like if the library wrote it.
4. **Edit a second Document.** `reconcile()` changes it so that it holds the new value. More below.
5. **Print the edited version** the same way.
6. **Merge the lines.** `mergeLines()` produces the original text with the change applied.
7. **Check the answer.** The merged text is parsed again. If it has a syntax error, or if it means something different from the edited Document, the function throws the merge away and writes the library's full output instead. That loses some formatting but never the meaning. In the tests this safety net does not fire.

### The style detection

The library has one option for the padding of flow collections, `flowCollectionPadding`, for both lists and maps. This repository wants `[a]` and `{ a: b }`: different. So the printing always asks for padding, and `applyFlowPadding()` then removes the space after the opening bracket and before the closing one of the kinds that the file does not pad, by position, from the end of the text to the start so that earlier positions stay valid.

For a file with no flow list at all, the code falls back to Prettier's style: no padding for lists, padding for maps. That choice was made at the end of the reading phase. The question was whether changed lines should match the file's own style or accept the library's style. We chose the file's own: Prettier is the usual formatter for these files, and a change should only touch the lines it changes, not restyle them.

New nodes are printed with `lineWidth: 0`, so long lists are not wrapped.

### `reconcile()`: changing the Document

`reconcile(doc, node, value, context, isRoot)` makes a node hold a new value, keeping as much of the node as possible. It looks at what kind of node it has:

- **A map and an object.** Keys that the value no longer has are removed. For each key of the value, the existing pair is reconciled in place, so its comments and quoting stay. A key that is new is added. At the root of the file, a new key goes before `singletons` and `collections`, which are written last because they are usually by far the longest. A key that the map would inherit from a merge key (`<<`) is not written again if it has the same value.
- **A sequence and an array.** The items are matched to the existing nodes, then each is reconciled in place. Unmatched items become new nodes. An empty list that was written `[]` is written as a block once it gets items.
- **A scalar** that is still a scalar. If the value differs, only the value of the node is changed. The node keeps its quoting style and the comment next to it.
- **Anything else** is replaced by a new node, or kept if it is already equal.

The matching of list items is what lets a reordered or moved list keep its comments. `matchItems()` tries four rules in turn, and each node is used only once:

1. The item whose node is the one the value was read from. This is the origins table: the same node, and the same kind of alias or not.
2. The item with the same `name`. Collections, fields and types are all named.
3. The item with an equal value.
4. A scalar at the same position, for lists of plain values.

So when you drag a field from the fourth position to the second, the second node of the Document is the one moved, with its comments, not four rewritten values.

## The three-way merge

`mergeLines({ original, base, edited })` is the part that makes the result precise. The inputs are three texts, split into lines. The output is the original, with the change.

First, `matchLines(a, b)` finds the longest common subsequence of two lists of lines: the lines that appear in both, in the same order. It first strips the lines the two lists start and end with, which is most of a typical file, and only runs the usual table on the small part between them. For one changed line in a 300-line file, the table is tiny.

Then the merge:

- Match the base to the original, and the base to the edited text.
- Walk the base lines that appear in both matches. These are the **anchors**: lines that the edit left alone, and the original still has.
- Between two anchors, look at the lines of the base and of the edited text. If they are equal, the edit did not change that stretch, so the lines of the **original** are used, comments and style included. If they differ, the lines of the **edited** text are used.

```js
const flush = (no, nb, ne) => {
  const before = b.slice(pb, nb);
  const after = e.slice(pe, ne);

  const unchanged =
    before.length === after.length && before.every((line, index) => line === after[index]);

  output.push(...(unchanged ? o.slice(po, no) : after));
};
```

A worked example. A collection has this in the original file:

```yaml
  - name: blog
    label: Blog # the name shown in the sidebar
    icon: newspaper
```

The user changes the label to `News`. The Document keeps the comment with the node, so the library prints it in both versions. The base has `label: Blog # the name shown in the sidebar` and the edited text has `label: News # the name shown in the sidebar`. Every other line is the same on both sides, so the changed stretch is one line long, and that line is replaced:

```yaml
  - name: blog
    label: News # the name shown in the sidebar
    icon: newspaper
```

The scalar node kept its comment because `reconcile()` changed only the value of the node. The merge then replaced exactly one line.

## The results

- **No edit: 22 of 22 byte for byte.** This is the check that the merge does nothing when nothing changed. The original is kept in every stretch.
- **In the real repository,** a unit test (`round-trip.test.js`) runs the twenty files, copied as fixtures, through the whole path: merge, split, write. Every file comes back identical, and no file is offered for saving.
- **In a browser,** an end-to-end test opens the editor on the twenty files in the test backend, changes nothing, and reads the files back from the browser's storage: twenty of twenty equal. (Before the Save button was disabled while nothing had changed, the test clicked it and got the message "There are no changes to save.")
- **With edits.** A relabel of `posts` changes one line of `cms/config.yml`. A `description` in `blog.yml`: one line removed, one added, nothing else. A global option in each of three files. An added option goes at the end of its map, and a new global option goes first in `config.yml`, before `collections`. Add and remove an option, two files at once, a change at an alias anchor. The end-to-end test edits Blog's label and adds the `hide` option: one file of twenty changes, by exactly those two lines.
- Windows line endings and a byte order mark survive a write.

The caveats:

- A line that the edit moves or changes takes the library's style. If you change a long flow list that Prettier wrapped, the new version is on one line.
- Emptying a list leaves `collections: []`.
- A new key goes at the end of its map. The order of keys is not otherwise normalized.
- Comments that sit on a line the edit replaces go with the line, unless the edit changed only the value of a scalar, as above.

## Anchors and aliases

The file `store/products.yml` has an anchor, and another collection in the same file reuses it:

```yaml
  - name: products
    # ...
    fields: &product_fields
      - { name: title, label: Title }
      # ...

  - name: featured_products
    # ...
    fields: *product_fields
```

`&product_fields` names the list of fields. `*product_fields` means "the same list again". To the CMS, the two collections have the same fields. To the editor, they are one list in two places. The parse in `provenance.js` gives the aliased place its own copy of the value with an `alias` origin, because reactive state cannot share one object between two places. So the two copies can fall out of step, and the writer has to decide, for every alias, whether the alias is still correct.

The rule in `reconcile()` is: **an alias stays when its value is what the anchor held before the edit** (or equals what the alias resolved to). The `anchors` map, built by `getAnchorValues()` before any change, records what each anchor held. Look at the alias branch:

```js
if (isAlias(node)) {
  const unchanged =
    !origins.get(value)?.detached &&
    (equal(anchors.get(node.source), value) ||
      equal(node.resolve(doc)?.toJS(doc, { maxAliasCount: -1 }), value));

  return unchanged ? node : create(value);
}
```

If the value at the alias is unchanged, the alias node is kept as it is. If it changed, the alias is replaced by a real copy of the new value: this is how **Make a Separate Copy** is written. A node marked `detached` is always a copy.

There is a second rule, for moved collections. Moving a collection that holds an anchor to another file leaves aliases behind that point to an anchor that is no longer in their file. `expandDanglingAliases()` finds those, and replaces each with a copy of what the anchor held. The fifth post, Reorganizing across files, covers moving.

### The bug found in the editing phase

The first version of the writer did not have the `anchors` map. The alias branch said only: keep the alias if its value equals the value of what it resolves to now. The unit tests for editing written in the phase found a case where that is wrong. Edit a field list **at its anchor**, `&product_fields` in Products. The Document is edited at the anchor, so what the alias resolves to is now the new list. But the draft of Featured products still holds its own copy of the old list, which is stale, because the draft's copies do not follow the anchor. So the comparison failed: the value at the alias (old) did not equal what the alias resolved to (new). The writer decided the alias had been changed locally, and **replaced it with a full copy of the list**. After saving, `featured_products` no longer shared its fields with `products`. The link was silently broken, with the old fields written there.

The fix was the `anchors` map: remember what each anchor held **before** the edit. A value at an alias that equals that is an unchanged alias, even if the anchor has changed since. The two unit tests for it are named after the two cases: an alias is kept when the anchor is changed (which the alias does not follow), and a value changed where it is used is written in place of the alias.

That still left the screen wrong: the view of Featured products showed the old fields until the editor was reopened. The file was right, the display was stale. That was fixed in the reorganizing phase with `syncAliases()`, an effect that copies an anchor's current value to the places using it. The fifth post tells that part.

## Decisions and rejected options

- **Document edits plus a line merge,** not a patch to the text and not a custom YAML printer. The first is too fragile for lists that move. The second is a huge project. The merge costs about a hundred lines.
- **Merge against a printed base, not against the original.** Comparing the original with the edited text directly produces a diff full of style changes. Printing both ends with the same library cancels the style out.
- **Match the file's style on changed lines,** discussed above.
- **A safety net that falls back to a full write.** It is better to lose a little formatting than to write a file that means something else. The check re-parses the result and compares its value with the edited Document.
- **Do not write files that did not change.** A file whose new text equals the old one is dropped from the commit, which makes "open and save" a no-op.
- **YAML only.** JSON and TOML files keep their old serializer. JSON has no comments, and TOML keeps a comments prompt. Only YAML needed the new writer, and it is the format of the test repository.

## Limits

- A change to a value that sits next to a comment on the same line keeps the comment only when the node survives. A removed item takes its comments with it, which is right.
- Comments typed inside the YAML text area (the fallback input of the fourth post) are not kept. The comments of untouched parts are.
- After a change, the lines of a moved block are written as they were found. A moved block takes its comments. The block's style is the style of the original file, and it may not match the file it moves to.
- A file with several YAML documents, or very unusual constructs such as complex keys, was not tested. The configuration files of Sveltia do not use them.

## Tests

- `yaml-writer.test.js` for the writer: comments and flow style kept, an item moved with its comments, an anchor and its alias changed through the anchor, an option added before the collections, line endings and the byte order mark, the two alias cases, and the style detection.
- `round-trip.test.js` for the twenty files: twenty of twenty byte for byte, the changed line and only that, and each operation of the fifth post.
- The end-to-end test that edits a label and adds an option and reads the twenty files back.

The next post, Forms generated from the schema, is about the other half of the editor: where the forms come from.
