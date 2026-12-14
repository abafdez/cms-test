# Guidelines

How we configure Sveltia CMS and build the kitchen sinks around it. They come from the official
documentation, read in full from [`llms-full.txt`](https://sveltiacms.app/llms-full.txt) on
14 December 2026 (Sveltia CMS 5.7.5), and from what we measured here. Where we chose one way
among several, the page says why.

| Page                              | For when you…                                                       |
| --------------------------------- | ------------------------------------------------------------------- |
| [Configuration](configuration.md) | add or change anything in `cms/*.yml`                               |
| [Content model](content-model.md) | design a collection: which kind, which fields, relations, languages |
| [Data output](data-output.md)     | write content by hand, or read it from a site                       |
| [Sites](sites.md)                 | make a kitchen sink read and show a collection                      |
| [Testing](testing.md)             | check a change before committing it                                 |

The rules that keep the kitchen sinks close to stock are in [`CLAUDE.md`](../../CLAUDE.md) ("Keep
the kitchen sinks raw"); these pages don't repeat them.

## Where to look things up

The documentation at [sveltiacms.app/docs](https://sveltiacms.app/docs) is the reference. Three
forms of it are made for AI agents and editors:

- `https://sveltiacms.app/llms.txt`: every page's title and description, as a map.
- `https://sveltiacms.app/llms-full.txt`: the whole documentation as plain text (2 MB). Search
  it, don't read it end to end.
- An MCP server at `https://sveltiacms.app/mcp` (`search_docs`, `get_page`, `list_pages`), free and
  read-only, and an official Agent Skill in
  [sveltia/ai-tools](https://github.com/sveltia/ai-tools). Third-party skills exist; the
  documentation warns they are pinned to old releases.

The JSON schema of the configuration ships with each release, at
`https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json`, and so do the TypeScript definitions of
every option, at `https://unpkg.com/@sveltia/cms/types/public.d.ts`. When the docs and the release
disagree, the release wins: it's what the sites load.
