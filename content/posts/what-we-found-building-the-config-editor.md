---
title: What we found building the configuration editor
date: 2026-12-16
---

This is the last of six posts about a visual editor for the configuration of Sveltia CMS. The earlier posts explained how it works. This one collects what the experiment showed, in the order we learned it, with the numbers, the bugs, the limits, what was not tested, what is still open, and what it would take to propose any of it to Sveltia itself. The series starts with A visual editor for Sveltia's own configuration. Read the others first if a name here is new: One configuration in twenty files, Writing YAML without losing anything, Forms generated from the schema, and Reorganizing across files.

You only need to know JavaScript.

## The answer

The question was whether Sveltia can offer a visual editor for its own configuration, with forms generated from its schema so that new options appear with no new editor code, working on a configuration split across many files, and keeping comments and formatting.

**Yes.** In short:

- The schema already existed, derived from the JSDoc types. The forms already existed too. An option added to a type shows up in the editor with its description and a working input, and no editor code was changed to make that happen.
- Twenty files are shown as one configuration, and a change is saved to the file it came from.
- All twenty files come back byte for byte when nothing changed. One change touches only its own lines, in only its own file.
- Invalid values are flagged at their option, from the same schema the forms come from.
- Collections and fields can be added, removed, duplicated and reordered. A collection can move to another file with its comments, and moving it out and back gives both files' original text.
- It extends the editor Sveltia already ships, rather than replacing it.

The rest of this post is the detail behind each sentence, and the places where the answer is "yes, but".

## Findings, in the order we learned them

### 1. Upstream already had most of it

The first finding, before any code, changed the experiment. Sveltia's `main` branch already had a configuration editor, with schema-generated forms, a collection list, drag and drop, validation, conflict detection and saving through the usual commit path. The two limits that kept it from the test repository were that it refused a configuration from several files, and that it rewrote a whole file on save, which loses comments, so it also refused files with aliases.

So the experiment stopped being "can such an editor exist" and became "can the existing one handle several files and keep formatting". The lesson for any experiment: read what exists before designing. The reading phase saved us from building a second editor.

### 2. The schema is real, and it is free

Sveltia has no hand-written schema. It is derived: JSDoc typedefs, `tsc`, `ts-json-schema-generator`, `package/schema/sveltia-cms.json`, and the bundled module `virtual:config-schema`. Nothing had to be written. This is what makes the central bet work, and it only works because upstream already pays the cost of keeping its types accurate for its own VS Code integration.

The gaps that the experiment found in the generated forms:

- an option the mapper cannot turn into an input, such as a list of objects, was silently left out;
- options were shown by name only, as the bundled schema has no descriptions;
- options were listed whether or not the file set them, dozens of mostly empty inputs.

Each has an answer in the experiment: the YAML fallback, the description chunk, and set options plus the Add Option menu.

### 3. A naive YAML round trip is not acceptable, a Document plus a line merge is

Parsing and printing 22 files with no edit at all gave byte-identical output for **7 of 22**. The cause is style: Prettier writes `[a, b]`, the `yaml` library writes `[ a, b ]`, and wrapping differs. With the Document API and a three-way line merge, **22 of 22** come back identical, and an edit changes only its own lines. Comments move with their items. An edit through an anchor reaches the aliased collection.

The caveats we accepted: the lines that an edit changes or moves take the library's style (adjusted to the file's own padding for flow lists and maps); a new key goes at the end of its map, or first in `config.yml`, before `collections`; emptying a list leaves `collections: []`; files that did not change are not written.

### 4. Browsers do not show symbolic links, and the editor must never write through one

With **Work with Local Repository**, Chrome's File System Access API does not list symbolic links at all, on Linux and on Windows. A folder that holds only links lists as empty. Reading or writing through a link fails with `NotFoundError`, even when the link points inside the chosen folder. We measured this with a small probe page, in Chrome 149 on Linux and Chrome on Windows opening the same folder through the WSL network path.

The test repository uses links on purpose, since three sites share one `cms/` folder. The consequence is a design rule: the editor works with the real files at their real paths, which it finds by name and content, and it never writes a path that it has not read as a regular file. With a Git backend, a link can be read through, but a commit to the link's path would replace the link with a file, so the guard checks Git modes in a listing: `100644` and `100755` are files, `120000` is a link.

### 5. Finding the files needed a search, not a setting

The CMS knows the web address of each file, not its path in the repository. The existing locator guessed from the address, which cannot reach `sites/astro/public/admin/...`. The new order is the remembered path, the likely paths, a search by file name among regular files confirmed by content, then a path entered by the user. For the test repository the search finds all twenty files with no input. The three `site.yml` files have the same name and different contents, and content tells them apart.

### 6. Provenance is small if it is kept apart from the data

Recording where each part comes from is one `WeakMap` from objects of the draft to origins, in three shapes (whole, merged, concatenated). It leaves the draft a plain object, so the forms did not need to know about files. A probe found that Svelte `$state` keeps object identity through `splice` moves, but not through `$state.snapshot()` or `structuredClone()`. So saving reads origins from the live draft, and a copy falls back to matching by `name`.

### 7. Bug in the editing phase: an alias was expanded into a copy

When a field list was edited at its anchor (`&product_fields` in `products.yml`), the writer replaced the alias in `featured_products` with a full copy, because the draft's copy at the alias was stale and no longer equalled the edited anchor. After the save, two collections that shared their fields no longer did. The unit tests that were written for editing found it, before any user could. The fix was to remember what each anchor held before the edit, and keep an alias when its value equals that. The display problem that remained, the aliased view showing old fields until the editor was reopened, was fixed in the next phase by `syncAliases()`.

### 8. The test of a move: out and back, byte for byte

The strongest result of reorganizing: move `posts` out of `config.yml`, save, reopen, move it back, and both files are exactly as they were at the start. The block travels as its original YAML node, so comments and flow maps survive. Moving `posts` to `pages.yml` changes those two files and nothing else.

### 9. Validation needed the path of each error

The CMS reports schema errors as sentences. To show an error at its option, the reporter had to keep the instance path of each message. The change is a few lines in `schema/errors.js`, and only when the caller asks for it, so loading the CMS is unchanged. Errors are then indexed by the objects of the draft, not by paths, so they follow an object that is reordered or used in two places. The messages from the configuration parser have no location, and appear only in the list that Save shows.

### 10. The descriptions cost 34 KiB, and the first try cost 230 KB too much

Descriptions are what turn a form of names into a form people can use. Measured on the published schema, the stripped schema is 6.2 KiB compressed, the full one 50.5 KiB, and first sentences only 18.0 KiB. We kept the full text, in a virtual module that only the editor chunk imports.

Sizes:

- editor chunk, raw: 74,062 B before, 306,137 B after;
- editor chunk, gzip: 23,277 B before, 57,148 B after (+33.9 KiB);
- main bundle, raw: 2,609,475 B before, 2,609,499 B after, which is the two strings More and Less.

The first version put the module in the main bundle as well, **+230 KB**. The build computes which modules a chunk shares with the main bundle, and it took the virtual module for an installed package. The tests passed and the app worked. Measuring the main bundle after the change caught it. The fix was one line, adding the module to the list of data files that are bundled into each chunk that imports them.

### 11. The stale-build lesson

In the validation phase, an end-to-end test for the YAML fallback failed with a timeout. Its failure snapshot showed the fallback text area back at its original text after the test filled it, which looked like a bug in the component: a keyed block recreating the input, or the typed text never reaching the draft. A component test of the whole editor, with the real schema and the real validator, typed into the fallback and kept the text. So the component was fine.

The Playwright trace gave the answer: the page contained a text area with the `readonly` attribute, and the test's `fill` kept retrying on "not editable". The end-to-end server serves the **production build**, in `package/dist`, and that build had been made before the fallback became editable. The page was running the old component. Nothing had to be fixed in the code: a rebuild made the test pass, 16 of 16.

The lesson is for anyone running end-to-end tests against a build: **rebuild before the spec whenever a component changed since the last build, and read the trace before debugging the code.** A component test that reproduces the same steps without a build is a cheap way to tell a code bug from a stale build. The same applies to the dev server: with the dev server, four tests timed out waiting for a reload after saving, so this spec is run on the production build.

### 12. The demonstration is the proof of the bet

One typedef property, `show_word_count`, on `EntryCollection`, with a description. After the build, the option is in the Add Option menu, with its description beside the name. Once added, it has a Default, `true`, `false` select with the description under it. No component, service or locale was changed. That is the whole claim of "easy to update", shown with a one-file change. The commit is marked `DEMONSTRATION (revert me)`, because the option is fake: nothing reads it, and it would otherwise sit in the public types and the published schema. The commit after it reverts it, before the branch was published.

## What changed from the plan

Reading the code afterwards shows a few places where what was built differs from what was designed. They are small, but they are part of what we learned.

- **The listing for the local backend.** The design said to read the Git index of the local repository, because it holds modes. The code walks the folder handle instead (`listConfigFiles()`), keeps files with a configuration extension, skips build folders, and reports every file as `100644`. It works without a `.git` folder, as in a linked worktree, and the browser never lists a link anyway. The price is that the mode is not a real one.
- **Descriptions as a lazy JSON chunk.** The design said "its own lazy chunk, keyed by definition and option". What was built is a virtual module inside the editor chunk, not a second file. The editor chunk is already lazy, so for users the effect is the same, with one request fewer.
- **Where a new collection goes.** The design said the file of the collection before it. A later decision changed it to the file of the selected collection, and the code does that. Older notes still say the first.
- **Save with errors.** The first idea was to block Save while errors remain. It stays enabled, and explains itself when clicked, because a disabled button hides the reason.
- **Style on changed lines.** The design chose to match the file's own flow padding, `[a]` and `{ a: b }`, with Prettier's style for a file with no flow collection. That is what the writer does, with a detection step per file.

## Limits

- A divider moved to another file is not remembered when the user leaves the section and comes back before saving, since it has no name.
- "Make a Separate Copy" is not offered when the aliased value is the collection itself, or the root of a form with no known parent. The test files have no such case.
- Duplicating a collection copies its fields as values: an aliased field list becomes a copy.
- Text typed in the YAML fallback with an alias to an anchor outside it is an error. Comments typed there are not kept, though the comments of untouched parts are. `null` typed there removes the option.
- An option that takes a choice holding an object shows its error twice: under it and in its nested form.
- A moved collection goes last in its new file's group with the select, or where it is dropped.
- Descriptions are plain text: links and code formatting of the Markdown are removed.
- The new strings, More and Less, exist in English and Japanese only.
- A file with a `collections` list emptied by a move keeps `collections: []`.

## What was not tested

This matters most, because the claims above are only as good as the tests behind them.

- **The local backend with several files.** The end-to-end tests use the test backend, which keeps files in the browser's storage. The File System Access API with real folders, real symbolic links and several files was measured with a probe, but a whole session of the editor on it was not run. This needs a manual check.
- **A real Git backend in a browser.** Saving several files in one commit, the conflict check, the listing with modes, and the pending config are covered by unit tests with mocked backends only. No real GitHub, GitLab or Gitea repository was used.
- **Other languages.** The new strings exist in English and Japanese.
- **Other browsers than Chrome**, and assistive technology on the editor. The lists have keyboard-reachable dividers and labels, but no screen reader was used.
- **Unusual YAML.** Files with several documents, or complex keys, were not tried. Sveltia's configuration does not use them.
- **The coverage threshold.** Sveltia's own repository asks for full coverage. It was not measured for this work.

What was tested: unit tests in the services of the configuration and the build scripts, about 1,880 of them, passing; component tests of the editor, 86, passing; the end-to-end spec of the editor, 16 of 16 on a fresh production build; the lint, format, type, spelling and locale checks of the repository, clean (the dependency audit needs a network and was not judged). Two flakes were seen and not hidden: one unit test loads the editor chunk and timed out once on a cold start, and one older end-to-end test saw an element detach once. Both passed when run again alone.

## Open questions

- **Keep the descriptions in the editor chunk, or load them as a second file after the editor?** +34 KiB compressed is small for a developer tool, but it is the one number a maintainer will ask about.
- **Is a first sentence the right amount?** Some first sentences are too short to help, and some options have no description at all.
- **A direct link into a collection's settings,** from a collection's menu. The design talked about it. The decision was to keep only the Administration entry for now.
- **Should a changed line take the file's own style?** It does for flow collections. A deeper style match, such as quotes, was not tried.
- **Markdown in descriptions.** Links and code are dropped. Showing them needs a small renderer.
- **Should the editor say that a file is shared with other sites?** We decided no: the links of the test repository are a workaround of the test bed.

## What an upstream proposal would need

Nothing has been proposed to Sveltia. This is an experiment on a branch, and the notes below are a list of what would be needed first.

- **Drop the demonstration.** Already done on the branch: the `DEMONSTRATION (revert me)` commit, which adds a fake option to the public types and to the published schema, is reverted by the commit after it. A pull request would leave both out.
- **Split it.** The work is a single branch of eight commits. Leaving the tests out, it changes 59 files and adds about 3,800 lines. A maintainer would want it in pieces: the multi-file session and provenance; the writer; the locator and listings; saving and the pending config; reorganizing; validation and the fallback; descriptions. Several pieces could stand alone, for instance the writer, which is useful even to the single-file editor.
- **Replace the copied fixtures.** The tests of this branch use copies of twenty YAML files, about 1,500 lines. That is fine for a spike, and wrong for a library. A small synthetic configuration in three or four files would do.
- **Run the checks upstream asks for,** including the full coverage threshold, in the languages the project supports, and not only the two used here.
- **Settle the chunk question** above, with the sizes, and the locale strings.
- **Do the manual checks:** the local backend with several files, and a real Git backend in a browser.
- **Keep the promises of the original editor.** Existing configurations must keep working with no change. The files that the editor writes must still be valid for Decap CMS as long as the configuration does not use Sveltia-only options. The writer only touches the lines it changes, which helps, but this needs a check of its own.
- **Say what the editor is for.** It is offered to developers, with the local backend or developer mode, and with a Git backend the change shows in the browser at once and on the site only after a deploy. That is upstream's behaviour already, and the message about it should stay.

## A short summary for a reader in a hurry

Forms generated from the schema work, and they make a new option cost nothing. The expensive parts were not the forms. They were the files: which one each value came from, where each one is in the repository, and how to write a change without touching anything else. A small side table of origins, a three-way line merge, and a rule never to write through a link answered those three. The surprises were all in the build and the tests, not in the idea: a symbolic link the browser cannot see, a chunk that quietly took 230 KB into the main bundle, and an end-to-end test that failed because of a bug that did not exist, since it ran an old build. Each was found by measuring, and each is now written down.
