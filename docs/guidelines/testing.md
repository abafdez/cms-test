# Testing

## Every commit

```sh
mise run check   # Prettier, svelte-check, astro sync
mise run build   # builds all three sites: content a site can't read fails here
```

## The test card

`content/posts/test-card.md` uses every element a post can have once, in order: headings, lists,
a table, code, escaped braces, an image, both block types. Open `/posts/test-card/` in each site:
a missing or garbled element shows there first. To compare the sites without a browser, count the
elements in each page's HTML (`<table`, `<del`, `<blockquote`…): they should match.

## A configuration change

1. **Validate against the schema.** Merge the YAML files the way Sveltia does (deep merge, lists
   concatenated, YAML merge keys on) and validate the result against
   `https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json`. This catches unknown options, wrong
   types and YAML mistakes.
2. **Load it in the CMS.** The schema doesn't know the cross-checks the CMS makes at startup, such
   as i18n set on a collection without a translatable field. Open a site's
   `/admin/index.html`: a configuration error replaces the sign-in buttons, and warnings go to
   the browser console.
3. **Open the entries.** Some problems only show in the editor: a value a field can't read logs an
   error when its entry opens.

## Trying the CMS without a folder picker

The **Work with Local Repository** button needs the File System Access API (Chrome, Edge, Brave
with a flag) and a person to pick the folder. An automated browser uses the **test backend**
instead, which keeps the files in the browser's private storage (OPFS):

- Serve the configuration with `backend: { name: test-repo }` in place of the GitHub backend. The
  CMS asks for `config.yml?_=…`, so intercept it with a regular expression, not a glob.
- The test backend starts empty. To try the real content, either copy `content/` into OPFS under
  `sveltia-cms-test/` before signing in, or link a **seed manifest** from the admin page:
  `<link rel="cms-seed-url" href="/seed/manifest.json" />`, a JSON file
  `{ "files": ["content/…", …] }` whose paths are fetched relative to it. The sign-in button then
  reads Start Demo, and the files are copied on the first sign-in.
- Saving writes to OPFS, never to disk, so it's safe: save an entry and read the file back to see
  exactly what Sveltia writes.

## Content written by hand

- Parse every file (YAML, JSON, TOML, and the front matter of Markdown) before committing.
- Open each entry in the CMS. Save should stay disabled until you change something; if it's
  enabled straight away, the file isn't in Sveltia's style (except with a `compute` field, which
  5.7.5 always marks as changed). Saving it shows the difference.
