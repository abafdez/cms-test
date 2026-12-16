# Sites

How the kitchen sinks serve the CMS and read its content. The official framework guides for
[Astro](https://sveltiacms.app/docs/frameworks/astro) and
[SvelteKit](https://sveltiacms.app/docs/frameworks/sveltekit) are the base; this page adds what
applies here.

## The admin page

- The CMS is a static page, `admin/index.html`, in the folder the framework serves as is:
  `public/` in Astro, `static/` in SvelteKit. It loads the script from unpkg without a version.
- In dev, open `/admin/index.html`: neither dev server serves `index.html` for `/admin/`.
- Never load the CMS from a framework page (`src/pages/admin.astro`, a SvelteKit route): the dev
  server reloads such a page when a file changes, which can interrupt a save to the local
  repository and leave an empty file behind.
- Link to the CMS with `data-sveltekit-reload` (SvelteKit) or `data-astro-reload` (Astro with the
  client router), so the link loads a page instead of going through the router.

## Reading content

Content lives outside the sites, in `content/` at the repository root, so every site reads the
same files.

**Astro**: content collections in `src/content.config.js`.

- `glob()` reads folders of Markdown, JSON, YAML and TOML files, including Markdown with TOML front
  matter (`+++`). `file()` reads one JSON array as a collection.
- Pass a `generateId` that keeps the file path without its extension. The default slugifies it
  and drops dots, so `v5.7.0.md` becomes `v570` and `hello.en.md` becomes `helloen`.
- A file collection (`file()`) needs an `id` for each item. Our single-file collections have none,
  so number the items from 1 in the loader's `parser`, the way Sveltia numbers them.
- A Zod schema rejects Sveltia's empty values (see [Data output](data-output.md#empty-values)).
  Accept `''` and `null` where a field is optional, or don't give the collection a schema until a
  page relies on its types.

**SvelteKit**: Vite's `import.meta.glob`.

- mdsvex compiles every imported `.md` into a Svelte component, with its YAML front matter as
  `metadata`. The body is Svelte, so a `{` in prose breaks the build: escape it (see `CLAUDE.md`).
- mdsvex reads one front matter format per configuration. Markdown with TOML front matter (the
  releases) is read raw (`?raw`) and split by hand instead.
- Vite reads JSON natively. YAML and TOML need a parser: the site depends on `yaml` and
  `smol-toml`, the libraries Sveltia and Astro use themselves.
- `adapter-static` prerenders every page, so a dynamic route lists its pages in `entries()`, and a
  file mdsvex can't compile fails `pnpm build`.

## What the sites share

`packages/shared` holds what all three sites use: the stylesheet, the Posts schema, the list of
showcase collections and the components both Svelte sites render. Keep it small: a site's own
idioms stay in the site.

## Which site rendered it

A view the site rendered has to be told apart at a glance from Sveltia's own preview, and one
kitchen sink from another. Every page marks itself on `<html>`:

```html
<html data-site="astro" data-render="page"></html>
```

- **`data-site`**: `sveltekit`, `astro` or `astro-svelte`. Fixed per site.
- **`data-render`**: how the page was made, as free text. On `main` every page is `page`. A spike
  that adds another way to render, such as a preview route, gives its routes their own value
  (`live-preview · server`) and lists it in its experiment doc.
- **Where it's set**: in Astro, the `render` prop of `Base.astro` (default `page`). In SvelteKit,
  `src/lib/render.js` maps a route id to its value; `hooks.server.js` writes it into `app.html`'s
  `%cms-test.render%` placeholder, and the root layout updates it on client-side navigation.

`packages/shared/site.css` draws the marks from these attributes alone, so a route that sets them
gets all of them, with or without the site's header:

| Site           | Color                    |
| -------------- | ------------------------ |
| SvelteKit      | Svelte orange            |
| Astro          | Astro purple             |
| Astro + Svelte | purple to orange, a band |

- the header becomes a band in the site's color, with the site's name;
- a frame in the site's color around the viewport, fixed, so it shows in a scrolled or narrow
  preview pane;
- a light tint of the color behind the content;
- a badge in the top right corner, `<site> · <render>`, read from the attributes. Without
  `data-render` it says so.

**No frame, no badge, no tint: that's Sveltia's own preview** (or a page that doesn't load
`site.css`). A spike that adds `CMS.registerPreviewTemplate` sets `data-render` on what it renders,
if it wants it marked.

In an automated browser, check the attributes rather than a screenshot:
`document.documentElement.dataset` gives `{ site, render }`.

## Showcase views

Every showcase collection has two generic pages in each site, with no component written for it:
the list at `/<collection>/` and the entry at `/<collection>/<id>/`, which shows every saved field
and then the body. `packages/shared/collections.js` lists the collections, where each one's files
are, and how an id and a title are taken from them; a new collection is added there.

- **The id is the file path** under the collection's folder, without the extension and without a
  final `/index` (`docs/configuration/fields`). A file collection's items are numbered from 1.
- **An index file is the collection page**, not an entry: `docs/index.md` and `events/_index.toml`
  are shown at the top of `/docs/` and `/events/`. As an entry, `/docs/index/`, the relative links
  in its body would point one level too deep.
- **Every URL ends in `/`.** Relative links in the bodies (`../fields/`) resolve against it, and
  the prerender fails on the ones that don't. SvelteKit needs `trailingSlash = 'always'`; its rest
  parameter (`[...id]`) then keeps the slash, so strip it before comparing ids.
- **Only `http(s)` values become links.** A site path saved in a field (`/about/`) may not exist in
  every site, and SvelteKit's prerender fails on a dead link.
- **A filtered collection** (Featured products) reads its source collection's files and keeps the
  entries that match the filter, as Sveltia does.
- **Astro loses the offset of a TOML datetime**: the content store keeps a plain `Date`, shown in
  UTC. SvelteKit keeps what `smol-toml` gives.
- **Astro's `file()` takes an item's id from `id`, or else `slug`.** Our numbering puts an `id` on
  each item; the entry page leaves it out, since it isn't saved in the file.
- **No JSDoc cast inside a Svelte attribute.** Prettier's Svelte plugin drops the closing
  parenthesis of `href={/** @type {string} */ (value)}` and breaks the component. Convert the
  value instead (`String(value)`), or cast in the script.

## Languages

The showcase is in English and Spanish (`cms/showcase/i18n.yml`). The Astro site shows both; the other
two show every file as its own entry, for now.

**Shared:** `translate()` in `packages/shared/collections.js` groups a collection's files by what
they translate, from the `i18n` of its entry in the list: `files` (`hello.es.md`), `folders`
(`es/hello.md`) or `single` (`{ en: {…}, es: {…} }` in one file). It knows nothing of a framework.

- **A single-file entry keeps its untranslated fields in the default language only**: Sveltia
  writes the others under `es:` and nothing more. The Spanish version is the English fields with
  the Spanish ones over them.
- **A file with no language in its path** (the contact page, in a collection translated by folder)
  is in the default language only.
- **A singleton kept as a file per language** (the interface strings) has nothing left in its id
  once the language is taken out: it's the collection's page, like an index file.

**Astro:** its built-in i18n routing, no library.

- `i18n` in `astro.config.mjs`, with `prefixDefaultLocale: false`: English stays at `/blog/…`,
  Spanish is under `/es/blog/…`. The pages in `src/pages/es/` are the English ones with another
  locale: each page file is three lines, and the views are `CollectionView.astro` and
  `EntryView.astro`.
- `Astro.currentLocale` gives the page's language, for `<html lang>`; `getRelativeLocaleUrl()`
  builds the addresses.
- The site's own words are in `src/i18n/ui.js`, a dictionary per language, as in Astro's i18n
  recipe; a missing word falls back to English. No plurals yet: a library can come later.
- A Spanish page has only the collections and entries translated into Spanish. A collection's
  list still shows its untranslated entries, linked to their English page and marked as such.
  Astro's own `i18n.fallback` isn't used: it covers pages missing from `src/pages/es/`, not
  entries missing from a collection.
- Every page with translations links to them, in the header and with `<link rel="alternate"
hreflang>`.
