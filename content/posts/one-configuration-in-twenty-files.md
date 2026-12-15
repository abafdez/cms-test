---
title: One configuration in twenty files
date: 2026-12-16
---

This post explains the part of the configuration editor that deals with files: how Sveltia loads a configuration that is split across many files, how the editor keeps track of which file each value came from, how it finds those files in the repository when the site only knows their web addresses, and how it saves them. It follows A visual editor for Sveltia's own configuration, and it comes before Writing YAML without losing anything, which explains how each file is written.

You only need to know JavaScript. Terms are explained when they first appear.

## Why many files

A Sveltia configuration does not have to be one file. The admin page can point to several with link tags:

```html
<link href="config.yml" type="application/yaml" rel="cms-config-url" />
<link href="showcase/publishing/blog.yml" type="application/yaml" rel="cms-config-url" />
<link href="showcase/store/products.yml" type="application/yaml" rel="cms-config-url" />
<link href="site.yml" type="application/yaml" rel="cms-config-url" />
```

The CMS fetches each one, parses it, and merges the results. The rules, from `loader.js`, are the ones of `@fastify/deepmerge` with `all: true`:

- lists are added together, in order;
- objects are merged deeply, key by key;
- for anything else, such as a string or a number, the last file wins.

Our test repository uses this on purpose. Its configuration has twenty files:

- `config.yml`, with the backend, the media folder, and the Posts collection;
- one file per collection, such as `blog.yml`, `products.yml` and `events.yml`, in folders by group;
- a few files for singletons, the field gallery and asset collections;
- `site.yml`, the part that belongs to one site only, such as its title and its address.

The `collections` list of the final configuration is made of items from fourteen of those files. The `singletons` list has items from three.

## Why the old editor refused

The editor that Sveltia shipped read one file, edited it, and wrote it back. It never needed to know where a value came from, because every value came from the one file. With twenty files it had no answer to the question: this collection label was edited, in which file does the change go?

That question has a name here: **provenance**. The first big piece of the experiment was to make the merged configuration remember where each part of it came from.

## The big picture

```text
admin page: 20 link tags
     |
loader.js: fetch each, parse, mergeConfigObjects()
     |  every file recorded in configSource.files, in link order
     v
the CMS runs with the merged config

Administration, CMS Configuration (the editor)
     |
session.js  openConfigFiles()
     |  listFiles()                -> listRepoFiles() of the backend: path + Git mode
     |  locateConfigFile() x 20    -> a regular file in the repository for each served file
     |  prepareConfigFiles()       -> parse, one yaml Document per file
     v
provenance.js  buildConfigDraft(files)
     |  merged draft + origins (a WeakMap: object -> where it came from)
     v
the user edits the draft (forms, lists, drag and drop)
     |
save.js  getChangedConfigFiles()
     |  splitConfig(draft, origins) -> the value each file should hold
     |  writeYAML() per file        -> new text, or the same text
     v
saveConfigFiles(changes)
     |  Git: the paths must be regular files in the listing
     |  conflict check: read each file again, compare with what we read first
     |  one commitChanges() call, every changed file in it
     |  Git backends: storePendingConfig()
     v
reload the CMS
```

Two ideas hold it together. First, the draft is a plain merged object, so the forms from the old editor still work on it. Second, the draft's objects are linked to their origins in a side table, so the draft stays plain.

## The files changed

All of this is in the `spike/config-editor` branch of the Sveltia CMS fork, in a few commits. The non-test files that matter for this post:

- `src/lib/services/config/source.js`. Holds `configSource`, the list of the files the CMS loaded, each with its `url`, MIME `type` and `text`. A new function, `sortConfigFileSources()`, puts them in link order, because the files are fetched in parallel and arrive in any order.
- `src/lib/services/config/loader.js`. The merge is now an exported function, `mergeConfigObjects(objects)`, so the editor and the pending config can use the exact same rule. After fetching, the loader calls `sortConfigFileSources()` with the link order.
- `src/lib/services/config/editor/provenance.js` (new). `buildConfigDraft()` and `splitConfig()`, the two halves of provenance.
- `src/lib/services/config/editor/session.js`. Opens all the files, not one.
- `src/lib/services/config/locator.js`. Finds each file in the repository.
- `src/lib/services/backends/fs/shared/config-files.js` (new), plus `listRepoFiles()` in the local, test and three Git backends. A listing of repository files with their Git modes.
- `src/lib/services/config/editor/save.js`. Saves several files in one commit.
- `src/lib/services/config/pending.js` and `init.js`. The pending config now holds a group of files.
- `src/lib/services/config/editor/blocker.js`. The `multiple_files` reason is gone.

## The multi-file session

`openConfigFiles()` in `session.js` is the entry point. It does the following:

1. Asks `getConfigEditBlocker()` whether editing is possible at all. The remaining reasons to refuse are `manual_config` (the config was given with `CMS.init()`), `private_config`, `no_file_access` and `read_only`. A configuration in several files is no longer one of them.
2. Copies `configSource.files`, and asks the backend for a listing with `listFiles()`.
3. Calls `locateConfigFile()` for each served file, in parallel.
4. Hands the results to `prepareConfigFiles()`, which loads the parsers, parses each text, and for YAML files makes one `yaml` Document per file. It returns a session with `status: 'ready'`, the `files`, the merged `config`, and the `origins`.

If one file cannot be found, the session is `not_found` and the screen asks the user for that file's path. Only that file. The function `openConfigFileAt(partial, path)` takes the path, reads it, and tries again with the other files kept. A file found twice, for two served files, is only kept for the first, because one file cannot hold two.

The shape of one file in the session is the `EditorFile` typedef:

```js
/**
 * @typedef {object} EditorFile
 * @property {ConfigFileSource} source The file the site serves.
 * @property {string} path File path, relative to the project's root directory.
 * @property {string} text File content in the repository.
 * @property {boolean} matched Whether the file holds the configuration the site serves.
 * @property {Record<string, any>} value Configuration parsed from the file.
 * @property {import('yaml').Document} [doc] YAML document, unless it's JSON or TOML.
 */
```

Note that `source` and `path` are two different things. `source` is what the site serves, at a web address. `path` is the file in the repository that holds it. They are not the same file, and a good part of this post is about connecting them.

## Provenance: which file does each value come from

`buildConfigDraft(files)` returns `{ config, origins }`. The `config` is the merged object, equal to what the loader builds. The `origins` is a `WeakMap`: a map whose keys are objects and lists of the draft, and which does not keep them alive.

An origin takes one of three shapes, because there are three ways a part of the merged configuration can be built:

- **Whole.** An object or list that comes from one node of one file. It records the `file` and the YAML `node`. It may also record an `anchor` name (the part carries a YAML anchor), an `alias` (the part was written as an alias), `movedFrom` (the part has been moved to another file, see Reorganizing across files) and `detached` (it was an alias and is now a copy).
- **Merged.** An object that several files add keys to, like the root of the configuration. It records which files contribute each key, and which values a later file overrides (`shadowed`).
- **Concatenated.** A list that several files add items to, like `collections`. It records its `segments`: the items of each file, in order.

The function works in two steps.

`fromNode()` walks the YAML document of each file and builds a plain JavaScript value, writing the origin of every object and list into the table. For an alias it resolves the anchor, builds the value, and gives that value an `alias` origin. Each use of an alias gets its own copy of the value, because a draft that is edited as reactive state cannot share one object between two places.

Then `mergeValues()` folds the files together with the same rules as the loader. When two lists meet, it makes a new list and records its segments. When two objects meet, it merges key by key and records who contributed each key. A scalar from a later file replaces the earlier one, and the earlier one is added to `shadowed`, so that its file is not changed by a save.

### Why a side table, not a property

An origin could have been stored as a hidden property on each object. We did not, for two reasons. The draft is a Svelte `$state` object that gets compared with `fast-deep-equal` and written as YAML, and any extra property would get in the way. And a `WeakMap` lets the editor ask "where does this come from?" about any object it holds, without the data travelling with a copy.

The check that made this safe is a small probe done before the code was written. A `$state` draft keeps object identity when items are moved with `splice`, so the table still finds the object after a drag and drop. But `$state.snapshot()` and `structuredClone()` lose identity. So saving reads the origins from the live draft, and when it has to work from a copy it falls back to matching by `name`. Collections, singletons, fields and types are all named. That fallback is `copyOrigins()`:

```js
export const copyOrigins = (origins, from, to, result = new WeakMap()) => {
  // ...
  if (Array.isArray(to)) {
    to.forEach((item, index) => {
      // An item without a name, e.g. a divider, is matched with an equal one, as the list may
      // have been reordered, or else by its position
      const source =
        item?.name === undefined
          ? (from.find?.((other) => !used.has(other) && equal(other, item)) ?? from[index])
          : from.find?.((other) => other?.name === item.name);
      // ...
```

## Splitting a change back into files

`splitConfig(value, { origins, files })` is the reverse of the merge. Given the edited draft, it returns a `Map` from each file to the value that file should now hold. It walks the draft and looks at each part's origin:

- A **whole** origin means the part goes to its file as it is.
- A **merged** origin means the keys go one by one, each to the file that contributed it. A value that a later file overrode stays where it was, because it is not part of the configuration.
- A **concatenated** origin goes through `splitList()`. Each item stays in the file it came from. A new item, with no origin, goes with the item before it, or with the one after it if it is first.

One more case matters for reorganizing: a list whose items have been moved to other files is split as if several files had contributed to it. The next posts return to that.

The experiment checked this with the real files, in a small script and then in a unit test: build the draft from the twenty files, split it back with no change, and every file gets exactly its own parsed value, twenty of twenty. The same holds after moving the `posts` collection from `config.yml` to another file.

## Finding the files in the repository

This is the part that needed the most care. The CMS only knows the web addresses of its files, like `/admin/showcase/store/products.yml`. To write a change, the editor needs the paths in the repository, like `cms/showcase/store/products.yml`. The code that connects them is `locator.js`. For one served file, `locateConfigFile()` tries, in this order:

1. **The remembered path.** Paths that were found before are kept in local storage, keyed by the file's URL (`rememberConfigFilePath()`).
2. **The candidate paths.** `getCandidatePaths(url)` takes the last three segments of the URL path, and tries each suffix in each of a list of usual static folders (`public`, `static`, `src`, `docs` and so on). A site on GitHub Pages may be served from a subfolder, so the leading folders are dropped one by one. The paths are read in batches of six.
3. **A search by file name.** With a listing of the repository, take every regular file with the same name as the served one, read each, and keep the one whose content matches. It is accepted only if exactly one file matches.
4. **A path entered by the user,** for that one file.

What does "matches" mean? `isSameConfig(text, source)` says a file matches when its text equals the served text, or equals the pending text kept in the browser, or when parsing both gives equal objects. The parsed comparison covers a file that Prettier or the CMS wrote differently but that means the same.

For the test repository, steps 3 and 4 are the ones that count. Step 2 cannot reach `sites/astro/public/admin/...`, because that is more than three folders deep and not under any usual static folder. Step 3 finds all twenty files with no input from the user. The three `site.yml` files of the three sites have the same name, but different contents, and only one is the one served here. Only `config.yml` has one regular file by that name.

### The symbolic link problem

On the Astro site, `public/admin/config.yml` is a symbolic link to `cms/config.yml`, and `public/admin/showcase` is a link to `cms/showcase`. The three sites share their configuration through links. The CMS reads the files through the web server, which follows the links, so the loading works. But the editor must write to a path in the repository, and a link is a trap:

- With a **Git backend**, the GitHub contents API follows a link that points to a file when it reads. A commit to the link's path, however, replaces the link with a regular file. A guessed, remembered or entered path could silently be a link.
- With the **local backend**, the browser's File System Access API decides.

We measured the second case. Chrome 149 on Linux, and Chrome on Windows opening the folder through the WSL network path, behave the same:

- A symbolic link is not listed at all. A folder that holds only links lists as empty.
- Reading through a link fails with `NotFoundError`, whether the link points to a file, a folder, or something outside the chosen folder.
- Writing through a link fails the same way. After the probe, the links were still links and the real files were unchanged.

So with Work with Local Repository, a link can never be reached, and only its target at its own path can. That is the safe side of the failure. It also explains the design rule: **never write to a path that has not been read as a regular file.**

### Listing files with modes

To know a link from a file, the editor needs a listing with Git modes. In Git, a regular file has mode `100644` or `100755`, a symbolic link `120000`, and a submodule `160000`. A new method on the backends, `listRepoFiles()`, returns `RepoFile` objects with a `path` and a `mode`:

- **GitHub.** The existing `fetchFileList()` read the repository tree and kept only blobs, without their modes. The code was split so that `fetchTreeBlobs()` returns the tree entries and both `fetchFileList()` and `listRepoFiles()` use it.
- **GitLab and Gitea.** The same idea, from their tree APIs.
- **Scope.** The wrapper in `git/shared/scope.js` handles the `root_dir` backend option: files outside the root directory are left out, and the paths are made relative to it.
- **Local and test backends.** `listConfigFiles()` in `fs/shared/config-files.js` walks the folder handle. It keeps only files with a configuration extension (`yml`, `yaml`, `json`, `toml`), skips `node_modules`, `dist`, `build`, `out`, `_site`, `coverage` and hidden folders (except `.vuepress`), and stops at depth 8. Every file it lists is reported as `100644`, because the File System Access API only shows regular files anyway.

The design first planned to read the Git index for the local backend, because the index holds modes. We changed to a directory walk because it works without a `.git` folder, for instance in a linked worktree, and because the browser never shows a link in the first place. The walk skips build folders for a second reason: a copy of the configuration in a build output must not be taken for the source.

`locator.js` adds a small rule for the Hugo and Gatsby style of site, where the framework copies `static/` to `public/` at build time: when a match is found under `public/`, the editor looks for the same file under `static/` and prefers it.

## Saving

`save.js` has two functions that matter. `getChangedConfigFiles({ files, config, origins })` splits the draft, and for each file compares the new value with the parsed original. If they are equal, the file is left out. Otherwise it writes the new text (`writeYAML()` for YAML, the old `serializeConfig()` for JSON and TOML) and drops the file again if the text equals the original. A file that did not change is never written.

`saveConfigFiles(changes)` does the saving:

```js
if (service.isGit && service.listRepoFiles) {
  const regularPaths = getRegularFilePaths(await service.listRepoFiles());
  const other = changes.find(({ file }) => !regularPaths.has(file.path));

  if (other) {
    throw new ConfigFileNotRegularError(other.file.path);
  }
}

const current = await Promise.all(changes.map(({ file }) => service.fetchFileText?.(file.path)));

if (changes.some(({ file }, index) => current[index] !== file.text)) {
  throw new ConfigFileConflictError();
}

await service.commitChanges(
  changes.map(({ file, text }) => ({ action: 'update', path: file.path, data: text })),
  { commitType: 'updateConfig' },
);
```

Three guards, in order:

1. **Regular files only.** With a Git backend, every path must be a regular file in the listing, else `ConfigFileNotRegularError`. A file system backend cannot read a link, so the next guard is enough there.
2. **A conflict check for each file.** Every changed file is read again, in parallel, and compared with the text read when the editor opened. If someone changed it in the meantime, `ConfigFileConflictError`. Nothing is written.
3. **One commit.** All the changed files go in one `commitChanges()` call, with the commit message of the existing config editor. An edit that touches three files makes one commit with three files, not three commits.

After a Git save, `storePendingConfig()` keeps the new texts in the browser.

## The pending config

With a Git backend, the CMS loads its configuration from the deployed site, not from the repository. So after you save, the site still serves the old files until a new deploy. Upstream's answer is a **pending config**: the saved text is kept in local storage and used in place of the served file, so your change shows at once in your browser.

That worked for one file. With several files, the changes of one save must be applied together or not at all, because they make up one configuration. In `pending.js`, the stored value became a group:

```js
// PendingConfig
{ files: { [url]: { baseHashes, text } }, savedAt }
```

For each file, `baseHashes` are the hashes of the versions the site may still be serving: the one the change was made to, and those saved before it. At load time, `getPendingConfig(sources, servedConfig)` decides for each file whether it is `deployed` (the served text equals the pending text), `pending` (the served text is one of the base versions), or `changed` (it is neither: someone changed it another way). The group is all or nothing:

- every file deployed: the group is dropped;
- any file changed: the whole group is dropped, and a message says it was discarded;
- otherwise the pending texts replace the served ones, file by file, before the merge, and the merged result is used.

An older stored value that holds a single file is read as a group of one. A pending config that changes the `backend` option is never applied, so nothing kept in the browser can point the CMS at another repository. The loader's `init.js` passes `configSource.files` to `getPendingConfig()`, which is why the loader had to keep the files in link order.

## Decisions and rejected options

- **Extend, do not replace.** Building a second editor beside the first would have doubled the work and the maintenance. The multi-file layer sits under the same forms.
- **A side table for origins, not a property.** Explained above.
- **Search by name and content, not a path setting.** We considered asking for a path per file and remembering it, deriving all paths from one known file, and searching by content. The first would be twenty questions. The second breaks when the files live in different folders, as here. The search needs no input for the whole test repository.
- **Never write through a link.** Rather than trying to follow links, the editor refuses them. A link is a deployment detail of the test bed. The editor does not mention the other sites that share a file, because that is not something Sveltia should know about.
- **One commit.** The alternative was one commit per file. One commit keeps the history readable and the change atomic.
- **The group is all or nothing in the pending config,** for the reason given above.

## Limits

- The local backend with several files has not been tested by hand in a real browser. The listing and the guards are covered by unit tests, and the symlink behaviour was measured with a probe page, but a whole session with the File System Access API was not run.
- A real Git backend in a browser was not tested. Saving and the pending config are covered by unit tests with mocked backends.
- The directory walk reports every file as `100644`. It is right for the File System Access API, which hides links, but it is not a real Git mode.
- If a file is served from a path that is not in the repository, such as a file generated at build time, the user is asked for a path, and there may be none.
- Two served files can never map to one repository file.

## Tests

- Unit tests for the listing on each backend (`config-files.test.js` and the Git files tests), for `locator.js` (candidate paths, the search, the symlink rule), for `provenance.js`, for `save.js` (one commit, a conflict, a link) and for `pending.js` (groups, one file changed, an old single-file value).
- `round-trip.test.js`, which runs on copies of the twenty real files and checks that the merge equals the loader's merge, that splitting gives each file its own value, and that nothing changes without an edit.
- An end-to-end test on the test backend: it serves the admin page with twenty link tags, seeds the browser's file storage with the twenty files at their repository paths, opens the editor, saves with no change, and reads the twenty files back. They are byte for byte equal.

The next post, Writing YAML without losing anything, is about what happens inside `writeYAML()`.
