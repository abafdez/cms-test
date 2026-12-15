# A visual editor for Sveltia’s own configuration

Status: **open**. Measured on 15 December 2026, with Sveltia CMS built from its `main` branch of
14 December 2026 plus the branch `spike/config-editor`, and Chrome 149.

## The question

Can Sveltia offer a visual editor for its configuration, inside the CMS, with forms generated from
its config schema, so a new option appears without new editor code? The configuration here is
split into 20 files, so the editor has to show them as one and save each change back to the file it
came from, keeping comments and formatting.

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

## Still open

Descriptions in the forms, the editable YAML fallback input, validation shown per option, and
showing that an option added to the schema appears with no editor change.
