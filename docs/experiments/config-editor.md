# A visual editor for Sveltia’s own configuration

Status: **done for the spike, with open items below**. Measured on 15 December 2026, with Sveltia CMS built from its `main` branch of
14 December 2026 plus the branch `spike/config-editor`, and Chrome 149.

## The question

Can Sveltia offer a visual editor for its configuration, inside the CMS, with forms generated from
its config schema, so a new option appears without new editor code? The configuration here is
split into 20 files, so the editor has to show them as one and save each change back to the file it
came from, keeping comments and formatting.

## Answer

**Yes.** The forms are generated from the schema Sveltia already builds from its JSDoc types, and
an option added to a type shows up in the editor with no editor code changed (shown below). The
editor shows 20 files as one configuration, flags invalid values from the same schema, and saves
each change to the file it came from, keeping comments and formatting. It extends the editor
Sveltia already ships rather than replacing it.

## Where to see it

On the branch `spike/config-editor`, the Astro kitchen sink loads a local Sveltia build from port
5320 instead of unpkg. Open `/admin/`, then **Administration** and **CMS Configuration**.

## What Sveltia already had

Sveltia’s `main` branch ships a configuration editor, with a JSON schema generated from its JSDoc
types and forms generated from that schema. Two limits kept it from this repository: it refused a
configuration loaded from several files, and it rewrote a whole YAML file when saving, which loses
comments, so it also refused files with aliases.

## What the spike adds so far

- **Several files as one configuration.** Each part remembers its file, and an edited value is
  written back to the file it came from.
- **YAML formatting kept.** Only changed lines differ. All 20 files come back byte for byte, checked
  by a unit test on copies of the files and by an end-to-end test on the test repository: open the
  editor, save with no change, and nothing is written. With a change, the end-to-end test edits a
  collection’s label and adds an option in `showcase/publishing/blog.yml`: that file gets those two
  lines, the other 19 are untouched.
- **Only the options a file sets** are shown, and an **Add Option** menu lists the others.
- **Aliases** are read-only where they’re used. A change at the anchor keeps the alias in place.
- **Options without a form** are shown as they’re written.
- **Finding the files.** `config.yml` and `showcase/` are symbolic links in the sites. A commit to
  a link’s path would replace the link with a file, so the editor only reads and writes regular
  files, and finds the targets by name and content.

## Findings about the browser

With **Work with Local Repository**, Chrome’s File System Access API doesn’t show symbolic links at
all, on Linux and Windows: they aren’t listed, and reading or writing through one fails. So the
files are reached at their real paths.

## Reorganizing

- **Collections and fields** can be added, removed, duplicated and reordered in the merged view.
  A new collection goes in the file of the one before it, a copy right after the original.
- **A collection moves to another file** through a File select, or by dropping it among that
  file’s collections. Its original text moves with it, comments and flow maps included. Moving
  `posts` from `config.yml` to `pages.yml` changes those two files and no other; moving it back
  gives both files’ original text byte for byte. A file with no `collections:` key gets one.
- **Aliases**: “Edit at the Anchor” opens the collection that holds the anchor, and “Make a
  Separate Copy” replaces the alias with a copy in that file only. After an edit at the anchor,
  the places that reuse it show the new value. A collection that holds an anchor can move: the
  aliases it leaves behind become copies.
- **Limit**: a divider moved to another file isn’t remembered when the user leaves the section and
  comes back before saving.

## Descriptions

The bundled schema has its descriptions stripped, to keep the main bundle small (the schema is 6.2
KiB gzipped without them, 50.5 KiB with). The spike puts them in a **separate virtual module**
that only the editor’s chunk imports, keyed by definition and option, and built from the published
schema with it. The forms show the **first sentence** under each option, with **More** for the
rest, and the Add Option menu shows it beside each name.

|                                               | Before      | After                                   |
| --------------------------------------------- | ----------- | --------------------------------------- |
| Editor chunk (`chunks/config-editor.js`), raw | 74,062 B    | 306,137 B                               |
| Editor chunk, gzip                            | 23,277 B    | 57,148 B (+33.9 KiB)                    |
| Main bundle, raw                              | 2,609,475 B | 2,609,499 B (the strings More and Less) |

The first try put the module in the main bundle as well: the build lists what a chunk takes from
the main bundle, and a virtual module looked like a package. Measuring the main bundle after the
change caught it (+230 KB); the build now treats the module like a locale file, bundled in each
chunk that imports it. The text is in the chunk file itself, not a second request. A separate JSON
file loaded after the editor is possible if the +34 KiB matters.

## An option added on purpose

To show that forms follow the schema, one commit on the spike branch adds a boolean,
`show_word_count`, with a description to the `EntryCollection` type in `src/lib/types/public.js`,
and changes nothing else. After `pnpm build`, the option is in a collection’s Add Option menu, with
its description, and once added it has a Default / true / false select and the description. The
commit is named as a demonstration, and the commit after it reverts it: it is not a real option, so
the branch doesn’t ship it. The history keeps both, so checking out the demonstration commit and
building shows it again.

## Validation

The schema validator reports where each message is, and the editor shows it **under the option**
(also for a missing required option, at the top of the object’s form), as a count beside a field
in the tree and in the collection list, and as “Errors: N” by Save. The check runs 400 ms after
the last edit. Save stays enabled with errors, and explains itself when clicked, with the list.
Errors from the configuration parser have no location, and only appear in that list.

## Options without an input

An option the schema can’t turn into an input (a list of objects such as `view_filters`) gets a
**YAML text area** with the option’s own source text. Syntax errors show inline, the draft changes
only when the text parses, and the same validator checks it. On save, only that node is rewritten:
editing `view_filters` changes one file, and the edited item goes from a flow map to a block
(3 lines for 1). Nothing around it moves.

## Round-trip results

- Plain `yaml` round-trip: byte-identical for 7 of 22 test files. Prettier writes `[a, b]` and wraps
  long lists, `yaml` writes `[ a, b ]`.
- The Document API plus a three-way line merge (the original text, the untouched document, the
  edited one): **22 of 22 byte-identical with no edit**, and each edit changes only its own lines.
  The 20 files of this repository are covered by a unit test and by an end-to-end test.
- Caveats: lines the edit moves or changes take the `yaml` style. A new key goes at the end of
  its map, or first in `config.yml`, before `collections`. Emptying a list leaves `collections: []`.
  Unchanged files aren’t written.

## Limits

- After editing a shared list at its anchor, the view of the aliased collection shows the old
  fields until the editor is reopened.
- A divider moved to another file isn’t remembered if the user leaves the section and comes back
  before saving, as it has no name.
- “Make a Separate Copy” isn’t offered when the aliased value is the collection itself or the
  root of a form with no known parent. This repository has no such case.
- Duplicating a collection copies its fields as values: an aliased field list becomes a copy.
- Text typed in the YAML area with an alias to an anchor outside it is an error. Comments typed
  in the area aren’t kept; the comments of untouched parts are. `null` typed in the area removes
  the option.
- An option that takes a choice holding an object shows its error twice: under it and in its
  nested form.
- A moved collection goes last in its new file’s group (File select), or where it was dropped.
- Descriptions show as plain text: links and code formatting of the Markdown are removed.

## Not tested

- The **local backend with several files** (File System Access, with the symbolic links above):
  the editor’s end-to-end tests use the test backend, so this still needs a manual check.
- A **Git backend in a browser** (saving several files in one commit): covered by unit tests with
  mocked backends only.
- Other locales: the new strings (More, Less) exist in English only.
- Other browsers than Chrome, and assistive technology on the editor.

## Still open

- Whether to keep the descriptions in the editor chunk (+34 KiB gzipped) or load them as a second
  file after the editor.
- Showing a first sentence only is a guess: some first sentences are too short to help, some
  options have no description.
- A button in a collection’s menu that opens its settings directly (deep link).
- Changing the style of changed lines to the file’s own (`[a]`).
- Upstream: this is a spike branch; nothing was proposed upstream.
