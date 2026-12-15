---
title: Reorganizing across files
date: 2026-12-16
---

Editing a value is the easy half of an editor. The other half is changing the shape of the configuration: adding a collection, removing a field, duplicating, dragging into another order, and moving a collection to another file. This post explains how the configuration editor does that when the configuration is split into twenty files, what happens to comments and to YAML anchors, and what the files look like afterwards. It is the fifth post of the series that starts with A visual editor for Sveltia's own configuration. It builds on One configuration in twenty files, which explains how each part of the configuration remembers its file, and on Writing YAML without losing anything, which explains the writer.

You only need to know JavaScript. Terms are explained when they first appear.

## What "reorganizing" means here

For this experiment, to reorganize is to:

- **add, remove and duplicate** collections, singletons, collection files, and fields, nested object and list fields too;
- **reorder** them, by drag and drop or with Move Up and Move Down;
- **move a collection to another file**, with a select in its settings or by dropping it among the collections of that file;
- **draw dividers** between groups of collections, as the CMS sidebar does, and move them like collections;
- **deal with YAML aliases**: edit at the anchor or make a separate copy.

Moving a field from one collection to another was left out of the scope on purpose.

Everything has to obey the rule of the whole experiment: each file changes only where it must, and the other files do not change at all.

## The big picture

```text
the draft (merged config)             origins (WeakMap)
  collections: [ posts, blog, ... ]     posts -> { file: config.yml, node, ... }
                                        blog  -> { file: blog.yml, node, ... }

an operation changes the draft and its origins
  collections.js
    addCollectionItem()        a new item gets { file }
    duplicateListItem()        the copy gets { file } of the original
    removeCollectionItem()     the item leaves the list
    moveCollectionItem()       swaps with a neighbour of the same file
    moveCollectionItemToFile() origin becomes { file: target, movedFrom: { file, node } }
  aliases.js
    syncAliases()              copies an anchor's value to its aliases
    makeSeparateCopy()         origin becomes { file, detached: true }

save
  splitConfig()                each item goes to the file named by its origin
  writeYAML() per file
    reconcile()                an item with movedFrom is copied from the old file's node
    expandDanglingAliases()    aliases left without an anchor become copies
  mergeLines()                 only the changed lines of each file differ
```

The design is small because the work was done earlier. The draft is a plain object, origins tell where things come from, and a move is only a change of the origin. The writer does the rest.

## The files changed

- `src/lib/services/config/editor/collections.js`. All the operations on the collection lists: `addCollectionItem()`, `duplicateListItem()`, `removeCollectionItem()`, `moveCollectionItem()`, `moveCollectionItemToFile()`, `getItemFile()`, `getSiblingIndexes()`, plus `hasMovedItems()`, `getFileMoves()` and `applyFileMoves()` for keeping moves across a visit.
- `src/lib/services/config/editor/aliases.js` (new). The alias functions: `syncAliases()`, `findAnchorHolder()`, `makeSeparateCopy()`.
- `src/lib/services/config/editor/provenance.js`. `splitConfig()` learns to split a list whose items were moved to other files, and the origin gets `movedFrom` and `detached`.
- `src/lib/services/config/editor/yaml-writer.js`. `copyMovedNode()` and `expandDanglingAliases()`, and a branch in `reconcile()` for moved items.
- `src/lib/services/config/editor/inspect.js`. `getCollectionGroups()`, which groups the collection list by file.
- `src/lib/components/admin/config-editor/collection-list.svelte`, `collection-files.svelte`, `field-tree.svelte`, `list-toolbar.svelte`, `shared-note.svelte`, `config-editor.svelte`. The buttons, the select, the drop, the note about aliases.

## The list is grouped by file

In the multi-file view the left list of collections is not one list. `getCollectionGroups(config, { files, origins })` returns groups, one per file in link order, and per list within it (`collections` and `singletons`). A file with no collections has no group. Each group shows the name of its file, and each item belongs to the group of its origin's file.

Inside the draft, though, `collections` is still one list, in the order that the loader built it. The order of the draft does not have to follow the link order. The file of each item decides where it is saved, and the list view only groups. That has one visible consequence, decided in this phase: **Move Up and Move Down act among the items of the same file.** `moveCollectionItem()` finds `getSiblingIndexes()`, the positions of the items that share a file with the selected one, and swaps with the neighbour among them. Moving the first item of a file up does nothing, even if the item above it in the draft is from another file.

## Add, duplicate, remove

**Add.** `addCollectionItem(config, listKey, item, fileContext, selectedItem)` appends to the list and gives the new item an origin `{ file }`. Which file? The one of the **selected** collection, or, if there is none, the file of the last one in the list, or the first file. This was changed after a review. The first version put a new collection in the file of the one before it, which is where a person looks when they read a file. But the user is looking at the selected collection, so that is where a new one is expected. The select can move it afterwards.

In the experiment's own round-trip test, adding a collection with nothing selected puts it in `fields.yml`, the last file that has a `collections` list, and nothing else in that file changes.

**Duplicate.** `duplicateListItem({ list, index, lists, fileContext })` makes a copy with `cloneConfig()`, names it `name-copy` (or `name-copy-2`, and so on, if the name is taken by anything in `lists`), gives the label ` (copy)`, inserts it right after the original, and gives it the original's file. Duplicate exists for collections, singletons and fields. A copy is a plain value that shares nothing with the original: if the original's fields were a YAML alias, the copy gets its own list of fields.

**Remove.** `removeCollectionItem()` takes the item out of the list. With the origins table nothing else is needed: the item's node is not reconciled any more, and `reconcile()` drops it from its file. The comments above it go with it.

Fields work the same way, inside their collection. A new field goes into its collection's node, nested fields too, so it is written to whichever file holds the collection.

## Moving a collection to another file

This is the interesting case, because comments and formatting must move with the collection.

### In the draft

`moveCollectionItemToFile({ config, listKey, index, file, fileContext, to })` does two things.

First, it changes the item's origin. If the item is going to a file other than the one it came from, the origin becomes `{ file, movedFrom: { file: oldFile, node: oldNode } }`. The `movedFrom` pair is the key: it says where the **original text** of the item is. If the item had already been moved once, `movedFrom` keeps pointing at the first place, not the intermediate one. If it goes back to the file it started in, the move is undone: `movedFrom` is cleared.

```js
origins.set(
  item,
  first.file === file
    ? { ...origin, file, movedFrom: undefined }
    : { file, movedFrom: first, ...(origin.detached ? { detached: true } : {}) },
);
```

Second, it moves the item in the list: to the index given (when it was dropped), or to just after the last item of the target file, or to the end if the file has none. With the **File** select the item lands last in its new file's group. With a drag it lands where it was dropped.

### At save

`splitConfig()` sees a list in which some item's origin names another file than the list's own. It splits it like a list that several files contribute to: each item goes to the file of its origin, and a new item goes with its neighbour. `config.yml` gets its `collections` without `posts`, and the other file gets `posts`.

`writeYAML()` runs once per changed file. For the target file, `reconcile()` finds an item with no matching node (the node is in another file). Because the origin has `movedFrom`, it calls `copyMovedNode()` with it:

```js
const moved = origins.get(item)?.movedFrom;
const copy = moved ? copyMovedNode(moved) : undefined;

return copy ? reconcile(doc, copy, item, context) : create(item);
```

`copyMovedNode()` clones the original YAML node from the source file's Document. A node clone carries its comments, its flow or block style, its quoting, everything. Then it reconciles the clone with the item as it stands, so any edits made before the move are applied. A new value created with `create(item)` would have lost the comments, which is the fallback for a file with no Document, such as a JSON file.

For the source file, `posts` is simply not in the list any more. `reconcile()` drops its node, and the comments that were attached to it go with it. If it was the last collection, the file keeps `collections: []`. That was decided on purpose: it is valid, it is explicit, and the alternative, removing the key, could leave an empty file.

A file with no `collections:` key at all gets one. `reconcile()` sees a key in the value that the map does not have, and creates the pair. If the new list has moved items, it is created empty and filled in the normal way, so the items keep their text. A `[]` that gets items is written as a block.

### What happens to anchors

A moved node may use YAML anchors or aliases that exist only in its old file. In the new file they would point at nothing. So `copyMovedNode()` rewrites the copy:

- an alias inside it is replaced by a copy of what it referred to;
- an anchor on any node inside it is dropped.

And the old file can be left with aliases that referred to an anchor in the moved node. `expandDanglingAliases()` runs on each document after reconcile. It collects the anchors that still exist, and for each alias whose anchor is gone, it replaces the alias with a copy of the value the anchor held (from the `anchors` map recorded before the edit). So moving `products`, which holds `&product_fields`, leaves `featured_products` in the same file with the same fields, now as a plain list.

### Keeping a move across a visit

The editor keeps a draft when the user leaves the section and comes back before saving. The draft is a copy, and its origins have to be rebuilt by `copyOrigins()`, which matches items by name. A move changes no value, so it would be lost. `getFileMoves()` lists the moves of the draft as `{ listKey, name, path }`, and `applyFileMoves()` replays them on the copy. The count of "has changes" includes moves (`hasMovedItems()`), so Save is enabled after a move that changed no value.

A divider has no name, so its move cannot be remembered. That is a known limit.

## Dividers

A divider is an item of the `collections` list with only `divider: true`, and the CMS sidebar draws it as a line. In the editor's collection list it is drawn as a separator line too, not as a row named "Divider". It stays an item: it can be moved with the keyboard and removed, in a single file or several. It has a label for screen readers only.

Because it has no name, it is matched by equality when origins are copied, then by position. It moves to another file like a collection. In the test files, a divider moved to another file changes the two files, as expected.

## Aliases

The one alias in the test files is in `store/products.yml`. The `products` collection has `fields: &product_fields`, and `featured_products` has `fields: *product_fields`. In the editor, both collections show the same fields. Where it is used, the list is read-only, with a note:

```text
Shared with Products (anchor product_fields)
[ Edit at the Anchor ]  [ Make a Separate Copy ]
```

The note is `shared-note.svelte`. It appears wherever the origin of an object says `alias`. `findSharedAlias()` in `inspect.js` finds it by looking at the object and its ancestors.

### Edit at the Anchor

The button selects the collection that holds the anchor, on its Fields tab. `findAnchorHolder(config, origins, { name, file })` scans the draft for the object whose origin has that `anchor` in that file, and finds which collection or singleton holds it, and whether the anchor is in its fields. The editor then switches to it. It is offered only when the holder can be found.

You edit the list there. At save, `reconcile()` changes the anchor's node, and the alias node stays an alias, by the rule of the third post: a value at an alias equal to what the anchor held before the edit is an unchanged alias.

### The stale display

After an edit at the anchor, the view of `featured_products` still showed the old fields. The file was right, because the alias was kept. The screen was wrong, because the draft's copy at the alias place is separate, as the draft cannot share one object in two places. That was found in the editing phase and fixed in the reorganizing phase with `syncAliases(config, origins)`.

`scan()` walks the draft and collects two things: the objects with an `anchor` origin, keyed by file and anchor name, and the places that hold an alias. For each place, if its value differs from its anchor's current value, the place is overwritten with a copy of the anchor's value, with the same origin. `config-editor.svelte` runs it in an effect:

```js
// An edit to what an alias refers to shows in the places that use it
$effect(() => {
  syncAliases(draft, origins);
});
```

The view updates at once, and the alias stays in the file.

### Make a Separate Copy

For a part that should not be shared any more, the button calls `makeSeparateCopy(parent, key, origins)`: it replaces the value with `cloneConfig()` of itself, and marks the new origin `{ file, detached: true }`. At save, `reconcile()` sees an alias node and a value flagged `detached`, and writes a real copy in its place, in that file only. The anchor, and the file that holds it, are unchanged. The button is offered for field lists and for nested option forms. It is not offered when the shared value is the whole collection, or the root of a form with no parent that is known. The test files have no such case.

## The rules for where new things go

Pulled together:

- **A new field** goes in its collection's node, nested ones too.
- **A new collection** goes in the file of the selected collection. With none selected, the last one's file, else the first file.
- **A duplicate** goes right after the original, in the original's file.
- **A new top-level option** goes in the file that already holds the key, else in the first file, before `collections` in that file.
- **A collection moved with the File select** goes last in the new file's group. Dragged, it goes where it was dropped.
- **A moved collection's text** comes from its old file, comments and flow maps included.
- **A file with no `collections:`** gets one when a collection moves into it.
- **A file whose last collection moved** keeps `collections: []`.

## Results, operation by operation

All of these are in the unit file `round-trip.test.js`, run on copies of the twenty real files. Where marked, the end-to-end test in a browser did it as well.

- **Move `posts` to `pages.yml`.** Exactly those two files change. The block arrives with its comments and its flow maps. `config.yml` keeps `collections: []`. The end-to-end test, in a browser, gave the same result.
- **Move it out, save, reopen, and move it back.** Both files return to their original text, **byte for byte**. This is the strongest check, because it shows that nothing is lost on the way: the writer can both take a block out and put the same bytes back.
- **Move `posts` to `asset-collections.yml`,** which has no `collections:` key. The key is added with the collection.
- **Move `products`,** which holds `&product_fields`. `featured_products` keeps the same fields, now as a copy. The moved block has no anchor.
- **Move a divider.** The two files change.
- **Move Up and Move Down** stay among the items of one file.
- **Add a collection:** it goes in `fields.yml` (or the file of the selected one), and nothing else changes there.
- **Remove `blog`:** only `blog.yml`.
- **Duplicate `events`:** `events-copy` right after it, in `events.yml`.
- **Fields added, removed, duplicated and moved in `blog`:** only `blog.yml`.
- **Make a separate copy of the fields of `featured_products`:** only `products.yml` changes, and the anchor stays.
- **Edit at the anchor, then sync:** the aliased view updates and the alias stays in the file.
- **An option edited as YAML,** the fallback of the fourth post: only its lines change.

## Decisions and rejected options

- **A move changes an origin, not a value.** The alternative is to copy the value into the new list, which loses comments. With `movedFrom`, the text of the original is the source.
- **The draft's order does not follow the link order.** Keeping them equal would force the draft to be rebuilt on every move. Grouping the view by file is simpler, and the file of an item decides where it is saved.
- **Move Up and Down among the items of a file.** The user sees the list grouped by file. Swapping across a file boundary would mean a move to another file, which the select and the drag already do.
- **Anchors are dropped in a moved node.** An anchor cannot be shared across files, because YAML anchors are per document. The aliases to it are expanded to copies, in both files.
- **`collections: []` left behind.** Explicit and valid.
- **Aliases are read-only where used.** The alternative was to edit them in place and sync to every place that uses the anchor. That would hide the fact that one value is shared, and a person who changes `featured_products` would change `products` without noticing. The two buttons make the choice explicit.
- **The alias buttons, not automatic.** "Edit at the Anchor" never edits more than you can see, and "Make a Separate Copy" never silently unshares.
- **Duplicate for collections, singletons and fields only.** It is not offered for collection files or variable types. That was judged enough.

## Limits

- A divider moved to another file is not remembered if the user leaves the section and comes back before saving, because it has no name. Named items are remembered.
- "Make a Separate Copy" is not offered when the aliased value is the collection itself or the root of a form with no known parent. The test files have no such case.
- Duplicating a collection copies its fields as values: an aliased field list becomes a copy.
- A moved collection lands last in the new file's group when moved with the select.
- An emptied `collections:` stays as `collections: []`.
- Moving a field from one collection to another is not supported.
- Moving needs a YAML file with a Document. A JSON or TOML file gets the new value, without text to carry over.

## Tests

- `collections.test.js`, `aliases` cases and `round-trip.test.js` for the operations, with the twenty files as fixtures: moves, moves back, additions, removals, duplicates, field operations, separate copies, anchors, and the sync.
- Component tests for the list (duplicate, move to another file, drop across files), for the field toolbar (duplicate field) and for the note on shared values (both buttons).
- An end-to-end test that moves a collection between files, reads the files back, and checks that only those two changed.

The next and last post, What we found building the configuration editor, collects what the experiment showed, what it did not test, and what would be needed to take any of it upstream.
