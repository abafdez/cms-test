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
