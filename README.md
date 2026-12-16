# cms-test

Kitchen sinks for trying [Sveltia CMS](https://sveltiacms.app) ideas against more than one site
generator, and the docs where those ideas are written down. Everything here runs in dev; nothing is
deployed.

## What's here

| Path                      | What it is                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `content/posts/*.md`      | The posts, shared by every kitchen sink: front matter (`title`, `date`, `blocks`) + markdown; `test-card.md` uses every element once |
| `content/uploads/`        | Uploads from the CMS, served by every site at `/uploads`                                                                             |
| `content/*` (the rest)    | The showcase content: blog, authors, shop, docs, events, recipes, pages, the field gallery                                           |
| `cms/config.yml`          | The Sveltia config every site shares: backend, media, the `posts` collection                                                         |
| `cms/showcase/`           | The showcase collections, one file each: every Sveltia feature ([docs/showcase.md](docs/showcase.md))                                |
| `docs/`                   | Concepts and experiments ([docs/README.md](docs/README.md))                                                                          |
| `packages/shared/`        | What the sites share: the look, YouTube links, the YouTube card, the front matter schema                                             |
| `sites/sveltekit-mdsvex/` | SvelteKit 3; mdsvex 1 compiles each post into a Svelte component                                                                     |
| `sites/astro/`            | Astro 7 with no UI framework; the posts are a content collection                                                                     |
| `sites/astro-svelte/`     | Astro 7 with Svelte components (server-rendered, no client JavaScript)                                                               |

Each site serves Sveltia CMS at `/admin/index.html`, the latest release from unpkg with no code of
ours. Its `admin/` folder has:

- `index.html`, which loads the config files that Sveltia merges, in order;
- `config.yml`, a symlink to `cms/config.yml`;
- `showcase/`, a symlink to `cms/showcase/`;
- `site.yml`, the site's own title and address.

The sites render the posts with their blocks, and every showcase collection with generic views: a
list at `/<collection>/` and every field of an entry at `/<collection>/<id>/`, linked from the home
page. What each collection shows is in [docs/showcase.md](docs/showcase.md).

The Astro site also shows the translated collections in Spanish, under `/es/` (see
[docs/guidelines/sites.md](docs/guidelines/sites.md#languages)); the other two don't yet.

`uploads` in each site's public folder is a symlink to `content/uploads`.

## Run a kitchen sink

```sh
pnpm install
mise run dev:sveltekit     # http://localhost:5301
mise run dev:astro         # http://localhost:5302
mise run dev:astro-svelte  # http://localhost:5303
```

`mise tasks` lists them. The first time, mise may ask you to trust this folder's `mise.toml`
(`mise trust`).

Open the site's `/admin/index.html` in Chrome or Edge and choose **Work with Local Repository**.
Pick this folder (`cms-test`), not the site's: the content and the config paths are relative to
it. From WSL, choose "Linux" in the picker. No sign-in is needed. Saves write straight to
`content/`, so every kitchen sink sees them.

## Checks

```sh
mise run check   # Prettier, svelte-check, astro sync
mise run build   # builds all three: a post one of them can't read fails here
```

## The content contract

Every site has to read every post, so the body is **portable markdown**: no directives, no HTML, no
Svelte. Components go in the front matter, as items of the `blocks` list. Editors can drag them
into another order in the CMS:

```yaml
blocks:
  - type: text # markdown
    body: Some _words_.
  - type: yt # a YouTube link card, nothing loaded from YouTube
    src: https://www.youtube.com/watch?v=gd5uJ7Nlvvo
    title: Plain Text
    thumbnail: /uploads/talk.jpg # optional
    caption: Optional.
```

A new block type means changing three places:

1. `cms/config.yml`: the type and its fields.
2. `packages/shared/post-schema.js`: the Astro sites reject a post with a type it doesn't list.
3. Each site's blocks component, to render it. The SvelteKit site shows an unknown type as an
   error on the page.

Why bodies have no components (yet), and a `{` in prose breaks mdsvex: see
[docs/experiments/directives.md](docs/experiments/directives.md).
