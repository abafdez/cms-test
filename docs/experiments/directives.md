# Directives in a shared body: one syntax for three sites?

Status: **open**. Measured on 13 December 2026, with Sveltia CMS 5.7.5, mdsvex 1.2.0, Astro 7.5.1
and marked 18.

## The question

Components in the body of a post, written as a markdown directive (`::yt…` on a line of its own),
would let an editor put a block in the middle of the prose. The front matter `blocks` list can't do
that: its blocks always come after the body ([blocks.md](../field-layout/blocks.md)). All three
kitchen sinks read the same `content/posts`. Can one directive syntax work in all three?

## What each part does with it today

|                                  | `::yt{src="…" title="…"}` (CommonMark proposal)                     | `::yt(src="…", title="…")` (mdsvex 1.x)            | `{a, b}` in prose                                   |
| -------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| **Sveltia CMS** (rich-text body) | Kept as typed, through saves                                        | Kept as typed (plain text to it)                   | Kept as typed                                       |
| **SvelteKit + mdsvex**           | **Build fails**: `Expected token }` (the braces are Svelte)         | A component, if a `directives` module exports `yt` | **Build fails**: `ReferenceError: a is not defined` |
| **Astro** (plain `.md`)          | Stays text; the typographer curls the quotes and auto-links the URL | Stays text                                         | Fine                                                |
| **Astro + Svelte** (plain `.md`) | Same as Astro                                                       | Same as Astro                                      | Fine                                                |

Two findings matter beyond directives:

- **In mdsvex, every `{` an editor types is Svelte.** Sveltia writes it as is, so a post with
  `{a, b}` in a sentence breaks the SvelteKit build, at prerender time. mdsvex 1.2 has no option to
  turn expressions off. This applies to shared content whether or not we use directives.
- **The two directive syntaxes differ in their arguments.**
  [The generic directives proposal](https://talk.commonmark.org/t/generic-directives-plugins-syntax/444)
  (remark-directive, Astro plugins, Docusaurus) uses braces: `::name[label]{key="value"}`.
  [mdsvex 1.x](https://mdsvex.pngwn.at/docs/guides/directives) uses parentheses:
  `::name[label](key=value)`. Both read `std::vector`, `fe80::1`, `10:30` and `a:b` in prose as
  prose. mdsvex requires brackets on an inline directive so that `:tada:` stays text.

Escaping braces, measured the same day:

- `\{a, b\}` (CommonMark backslash escape) and `&#123;` both render as `{` in the SvelteKit and
  Astro sites. Braces inside inline code and fenced code are already safe in mdsvex.
- Sveltia keeps `\{` and `&#123;` through a save, and shows them as `{` in the editor.
- A `{` **typed** in Sveltia's rich-text editor is saved raw, so escaping by hand protects only
  content written outside the CMS. Anything edited in the CMS needs a build (or a check) before it
  lands.

Also found along the way:

- `marked-directive` (1.0.7) is unusable here. It turned `a:b` into `a<b></b>`, split `std::vector`
  even inside backticks, and crashed on an escaped quote ([blocks.md](../field-layout/blocks.md)).
- In mdsvex, a line that is only `::word` is a directive and needs a component; if none exists,
  the build fails. `\::word` keeps it as text.

## Options

1. **No directives in shared bodies.** Components only as front matter blocks. This is what the
   kitchen sinks do today. Every site reads every post. Blocks can't sit between paragraphs, but a
   `text` block can.
2. **mdsvex syntax everywhere**, `::yt(src=…)`. The SvelteKit sink gets it natively. The Astro sinks
   need a small remark plugin for the parenthesis form. The `{` problem in mdsvex remains.
3. **Proposal syntax everywhere**, `::yt{src="…"}`. The Astro sinks use `remark-directive`. The
   SvelteKit sink can't let mdsvex compile the body, so it renders the body itself (as the old
   cms-test did with marked) or escapes braces before mdsvex sees them.
4. **Content per site.** Give up the shared `content/` for bodies (the kitchen sinks share it on purpose, to compare).

## Next step to try

Option 3's escaping in the SvelteKit sink: a Vite plugin (or mdsvex parse plugin) that runs before
mdsvex on `content/posts/*.md`, rewrites `::name{…}` lines into mdsvex's `::name(…)` and escapes
every other `{` and `}`. If that holds, all three sites can share one syntax: the most widely used
one.
