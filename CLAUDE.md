# cms-test

Kitchen sinks for trying Sveltia CMS ideas against three site generators, and the docs where the
ideas are written down. `README.md` has the layout and how to run each site; `docs/README.md` has
how a concept or an experiment is written. When working from the workspace, the rules in
`../CLAUDE.md` apply here too.

Before changing the CMS configuration, the content or how a site reads it, read the matching page
in `docs/guidelines/`: they hold the conventions and the pitfalls already found.

## Work in branches

- Every spike, feature, fix or chore gets its own branch, created before the first edit, from
  `main` (or from the unmerged branch it builds on: say so). Prefixes: `spike/…` for an
  experiment, `feat/`, `fix/`, `docs/`, `chore/` for the rest.
- `main` is the baseline every spike starts from: the three kitchen sinks, raw. A spike merges into
  `main` only when the user decides it should become part of the baseline. Its findings go into
  `docs/` either way.
- A spike branch isn't done until it has its entry in `docs/experiments/`: the question, status,
  date, versions, and what was found, even when the answer is "it doesn't work".
- Commit locally on the branch once the checks pass (below); no need to ask.
- The user pushes (SSH, from WSL). Give them the exact command; never push or fetch.

## Keep the kitchen sinks raw

The point is to see what Sveltia and each framework do on their own, so the baseline stays as close
to stock as possible:

- **Sveltia CMS as it ships:** the latest release from unpkg, unpinned, configured only through
  YAML (`cms/config.yml`, the files in `cms/showcase/` and each site's `admin/site.yml`). No `CMS.registerPreviewTemplate`, no
  editor components, no `CMS_MANUAL_INIT`, no script of ours in `admin/`. A spike may add them on
  its branch, and says so in its doc.
- **Each framework as its docs show it:** the default project shape, its own idioms (content
  collections in Astro, mdsvex for SvelteKit), no extra libraries unless the spike is about one.
  What the sites share lives in `packages/shared`, and stays small.
- **Every page says which site rendered it, and how**: `<html data-site data-render>`, drawn by
  `site.css` as a colored band, frame and badge. A spike's new render path sets its own
  `data-render`. See "Which site rendered it" in `docs/guidelines/sites.md`.
- Plain JavaScript with JSDoc types, never TypeScript. pnpm, never npm. Run Node through mise
  (`mise exec -- …` or the `mise run` tasks).

## Content: what every site can read

`content/` is shared: every post must build in all three sites. The rest of `content/` is the
showcase (`cms/showcase/`, `docs/showcase.md`), which the sites show with generic views (the
list in `packages/shared/collections.js`); keep its bodies portable too, and its links ending in
`/`.

- **The body is portable markdown.** No directives, HTML or Svelte syntax. Components go in the
  front matter `blocks` list. A new block type changes three places (README, "The content
  contract").
- **Escape `{` and `}` in prose as `\{` and `\}`.** mdsvex compiles the body into Svelte, where a
  bare `{` starts an expression and breaks the build (`ReferenceError`, or `Expected token }`).
  The backslash escape is plain CommonMark, so it renders as `{` in every site, and Sveltia keeps it
  through saves. Inside inline code and fenced code blocks, leave braces as they are: they're safe
  there. In the front matter, braces are YAML strings and need no escape.
- **Braces typed in the CMS are saved raw**, unescaped. After content changes made in the CMS, run
  `mise run build` before committing: a post mdsvex can't compile fails there.
- Sveltia writes content in its own style (`_emphasis_`, `blocks: []`, `''` for empty fields).
  Prettier skips `content/`; don't reformat it.

## Checks

Before committing: `mise run check` (Prettier, svelte-check, astro sync) and `mise run build` (all
three sites).

## Dev servers

- Ports are fixed and strict: SvelteKit 5301, Astro 5302, Astro + Svelte 5303. Something else on
  this machine uses 4321; don't touch it.
- Astro 7's `astro dev` detaches into the background when it has no terminal (as from Claude's
  shell): stop it with `pnpm astro dev stop` in that site's folder. Stop only servers you started.
- To try the CMS in a browser without signing in or a folder picker: intercept
  `/admin/config.yml` and replace its `backend:` block with `backend: { name: test-repo }`. The CMS
  asks for it with a cache-busting query (`config.yml?_=…`), so match the URL with a regular
  expression, not a glob. Files then live in the browser's storage
  (`navigator.storage.getDirectory()`, under `sveltia-cms-test/`), not on disk: to try the real
  content, copy `content/` there first, with the same paths, then click Work with Test Repository.

## Docs

`docs/` is committed and public, in English (so are the sample posts; the showcase blog, FAQ,
pages and strings also have Spanish translations, to show i18n; no French). One file per concept or
experiment: the question, its status, the date and versions measured, and where it can be seen. Nothing private: no local paths, names or
email addresses, no links to the workspace's `notes/`.
