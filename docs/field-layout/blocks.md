# Blocks: in the body or in the frontmatter, and how far Sveltia goes unchanged

> These two attempts predate the kitchen sinks. They were built on the old single-site
> cms-test, on the branches `feat/frontmatter-blocks` and `spike/raw-sveltia`. The kitchen sinks
> carry on from the second: raw Sveltia, with blocks in the front matter.

Tried on 13 December 2026 in `cms-test`, branch `feat/frontmatter-blocks` (commit `7122238`,
from `origin/main`), against the pinned Sveltia CMS 0.262.0. It is part of the field layout
spike ([spike.md](spike.md)).

## Update: raw Sveltia, latest release (`spike/raw-sveltia`, `9d39e42`)

The second attempt: **no inventions on the CMS side**. Sveltia CMS is
loaded unpinned from unpkg (5.7.5 on 13 December 2026; 0.262.0 was a year behind), with only
`config.yml`. The site does all the custom work at build time. Branch `spike/raw-sveltia` from
`origin/main` (`058f75a`), local only. `feat/frontmatter-blocks` is kept for comparison.

**Removed** (our inventions): the `/preview` page and its `postMessage` protocol
(`preview.js`), `CMS_MANUAL_INIT`, the editor components with their hand-written YAML reader,
`admin/blocks.json`, the generated `config.yml` route, and the ` ```yt ` fenced blocks.

**What raw Sveltia gives, checked in the browser (test-repo backend):**

- **Front matter blocks:** a `list` with `types` (`text`, `yt`) written by hand in
  `config.yml`. Add Block offers Text and YouTube, items reorder (Move Up checked), and the save
  is `- type: yt` plus fields, with `''` for an empty optional field. An empty list is saved as
  `blocks: []`.
- **Directives in the body, typed as text:** `::yt{…}`, `:::note … :::` and
  `:abbr[HTML]{title="…"}` all survive two saves unchanged. Sveltia rewrote `*x*` as `_x_` and
  put blank lines inside the container: harmless.
- **Built-in preview:** it shows the fields, not the page. A directive shows as its text (with
  the URL inside auto-linked). A string field holding a YouTube link gets Sveltia's own
  youtube-nocookie embed, although our site deliberately loads nothing from YouTube.
- **No editor components without JavaScript:** `registerEditorComponent` is the only way, so a
  directive is typed by hand. The built-in ones are `code-block`, `image`, `table` and `hr`.
- **A template preview isn't "raw" either:** `registerPreviewTemplate` is JavaScript too, and
  it's what `preview.js` was. Raw means the built-in field preview.

**Directives: do they collide? The syntax doesn't, but `marked-directive` does.** That library
(1.0.7) turned `a:b` into `a<b></b>`, `:smile:` into an element, split `std::vector` into
paragraphs (even inside backticks), and crashed on `title="a \"b\""`. It was replaced with a
strict reader of the leaf form only: a line of its own matching `::name{key="v" key='v' key=v}`.
Containers and inline directives stay text. That reader is about 30 lines of site code, with
tests for the collisions. A `marked` gotcha: `start()` is called with the first character
cut off, so `^::` with the `m` flag matched `:::note` as `::note`.

**The cost of raw:** the `yt` type in `config.yml` duplicates the registry in `blocks.ts` by
hand. A test (`render.spec.ts`) checks names, types and required flags match, so drift fails
`pnpm test`, not the site. Labels now live only in `config.yml`.

**What's still ours (site side, unavoidable):** the registry and its checks, `render.ts`
(directives + `blocks`), the `text` and `type` names (a test guards both), and rendering blocks
after the body.

**Fragility now:** nothing of ours runs in the CMS, so a Sveltia upgrade can only break
(a) how it serializes directives in the rich-text body, or (b) the list's saved format
(`type` key, `''` for empty fields). Both are pinned by tests on the site side, with the
exact strings 5.7.5 wrote. Unpinned means we'd see such a change on the next build, as a
failed build rather than a broken page.

Screenshots (Sveltia 5.7.5, built-in preview):

- [Directives typed in the rich-text body, and how the preview shows them](images/raw-preview.png)
- [The frontmatter blocks after Move Up, with Sveltia's own YouTube embed in the preview](images/raw-blocks-after.png)

## Requirement: blocks can be rearranged

Ideally an editor can **change the order of blocks**: drag one to a new place, or move it up or
down, and see the page follow. This is a requirement for any blocks design, not a nice extra.

| Where the block lives                                        | Can it be rearranged?                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A frontmatter `blocks` list (List field with `types`)        | **Yes, built in.** A drag handle (mouse), Arrow Up/Down and Home/End on the focused handle, Move Up/Down buttons on touch screens (HTML drag and drop is mouse-only), and Move to Top/Bottom/position from a menu once the list is long enough. Checked in the 0.262.0 source (`reorder-controls.svelte`) and in the browser: Move Up reordered the items, the live preview followed, and the saved file had the new order. |
| A fenced block or editor component inside the rich-text body | **No block-level reordering.** Only cut and paste, or the Markdown view. I didn’t find a drag handle for editor components in the rich-text editor (not checked in depth). A possible upstream request.                                                                                                                                                                                                                     |

So for anything an editor will want to reorder, the frontmatter list is the place today.

## What was built (`cms-test`)

- **The same registry for both places.** `src/lib/blocks.ts` stays the one declaration. A block
  is a fenced block in the body (as before) _and_ a type of the frontmatter `blocks` list, plus
  a built-in `text` type for prose between blocks.
- **One renderer.** `renderBlocks()` in `render.ts` turns the list into the same segments as the
  body, with the same checks (`checkBlock`, split out of `readBlock`). `Post.svelte` draws the
  body, then the blocks. A bad block stops the build, or shows its error in place in the preview.
- **A generated `config.yml`.** It is written as `src/lib/cms-config.yml` and served and
  prerendered by the route `/admin/config.yml`, with the list’s `types` filled in from the
  registry (`cms-config.ts`, YAML document API, so comments are kept).
  `admin/blocks.json` now sends CMS-ready fields to `preview.js`.
- **Tested:** 17 unit tests, `svelte-check`, lint, the build, and a browser run on the
  `test-repo` backend (see “How to test without signing in” below).

## Doing all of this without changing Sveltia

| Want                                 | Without changing Sveltia? | How, and the cost                                                                                                                                                                                                             |
| ------------------------------------ | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Custom blocks inside the body        | Yes                       | `CMS.registerEditorComponent`. The CMS finds a block with your regular expression and rebuilds it with `toBlock`, so the round trip is only as good as that code. In the editor a block shows as a placeholder (`toPreview`). |
| Blocks as data, reorderable          | Yes                       | A List field with `types` in the config. Nothing to code in the CMS.                                                                                                                                                          |
| One declaration for site and CMS     | Yes, with a build step    | `config.yml` must be generated (see the first finding below).                                                                                                                                                                 |
| A live preview that is the real page | Yes                       | `registerPreviewTemplate` with an iframe to the site’s `/preview` page and `postMessage`. This was already in place.                                                                                                          |
| Fields side by side (layout)         | Only unofficially         | CSS on `data-key-path` / `data-field-type`, through a stylesheet in `admin/index.html` or a userscript. Pin the CMS version. See [spike.md](spike.md).                                                                        |
| Metadata in the editor sidebar       | No                        | The sidebar only has Sveltia’s own panels.                                                                                                                                                                                    |
| Reordering blocks inside the body    | No                        | See the requirement above.                                                                                                                                                                                                    |

**Verdict:** the blocks model and the live preview work today with no change to Sveltia, using
only its config and public API. Layout (widths, sidebar placement) and reordering inside rich
text are the parts that need upstream changes.

## Findings

- **`CMS.init({ config })` concatenates arrays.** A config given in code is merged with
  `config.yml`, but arrays such as `collections` are concatenated (deepmerge, in both 0.262.0
  and current). So code can add a whole collection, but it can’t add a field to a collection
  `config.yml` already has. Hence the generated `config.yml`.
  - Possible upstream request: merge collections by `name`, or a hook to transform the config
    before it’s used.
  - Note also that a manual config skips the configuration editor’s pending changes
    (`services/config/init.js`). How the configuration editor behaves with a generated
    `config.yml` is untested.
- **YAML anchors and merge keys work.** Sveltia parses the config with `merge: true` and no
  alias limit, so `types: &blocks …` and `types: *blocks` can share one list between
  collections inside a single `config.yml`, with no generation step. The catch: the site keeps
  its own copy of the fields.
- **Empty optional fields are saved as `''`** (`thumbnail: ''`). The site’s checks already treat
  `''` as absent; there is a test using the CMS’s exact output.
- **The CMS adds a cache-busting query** when it fetches the config (`config.yml?_=<time>`).
  Match by path, not by exact URL, when intercepting or caching it.
- **`body` is required in the posts collection**, so a post can’t be saved with blocks only. If
  blocks-only posts should be allowed, set `required: false` on `body`. That is a content-model
  decision, left as is.
- **Order on the page:** the frontmatter blocks render _after_ the body. For pages built only
  from blocks, use the `text` type and leave the body empty (which needs the previous point).

## How to test without signing in

Sveltia has a `test-repo` backend that keeps files in the browser’s private storage (OPFS).
Without touching the repository, rewrite the served config in the browser, for example with
Playwright:

```js
await page.route(/\/admin\/config\.yml/, async (route) => {
	const response = await route.fetch();
	const text = (await response.text()).replace(
		/^backend:\n(?:[ #].*\n)+/m,
		'backend:\n  name: test-repo\n'
	);
	await route.fulfill({ status: 200, contentType: 'application/yaml', body: text });
});
```

Then click **Work with Test Repository**. Saved files can be read back from
`navigator.storage.getDirectory()` (under `sveltia-cms-test/`).

## Upstream requests this suggests

1. Field layout: `width`, and possibly placing a field in the sidebar ([spike.md](spike.md)).
2. Reordering editor-component blocks inside the rich-text editor.
3. `CMS.init({ config })`: merge collections (and fields) by `name` instead of concatenating, or
   offer a config transform hook.
