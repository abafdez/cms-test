# The showcase collections

**Question:** what does Sveltia CMS do with nothing but its YAML configuration? The showcase is a
set of collections that tries to use every option it ships, with sample content in each, so any
feature can be opened and tried in the editor.

**Status:** settled for Sveltia CMS 5.7.5 (14 December 2026). Every site shows each collection
as a generic page, with no component of its own: a list at `/<collection>/` and every field of an
entry at `/<collection>/<id>/` (see [Sites](guidelines/sites.md#showcase-views)).

**Where:** [`cms/showcase/`](../cms/showcase/), one file per collection, in a folder per group
of the sidebar: `publishing/`, `store/`, `documentation/`, `more/`, `singletons/`, plus the
languages (`i18n.yml`), the field gallery and the asset collections. Every site's
`/admin/index.html` loads them one by one after `cms/config.yml`; Sveltia deep-merges the files and
adds the lists together, so the order of the links is the order in the sidebar, after Posts. The
content is under `content/`.

## Collections and what each one shows

| Collection         | Files                                                      | Features                                                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Blog               | `content/blog/<year>/<slug>.<locale>.md`                   | i18n with `multiple_files`, `path` with a date tag, editable slug on creation, collection media folder, view filters with a default, view groups, table view, bulk editing, `required` per locale, `auto_now: [update]`, `label_localized`   |
| Authors            | `content/authors/<slug>.yml`                               | i18n with `single_file`, `identifier_field`, `uuid` with prefix and Base32, `unique`, select with `multiple` and `dropdown_threshold`, `before_input`/`after_input` on a boolean, `summary` with a transformation                            |
| Taxonomy           | `content/taxonomy/categories.yml`                          | File collection; the blog's relation points to a list inside it (`categories.*.slug`)                                                                                                                                                        |
| Products           | `content/store/products/<slug>.json`                       | JSON format, `reorder` with a custom key, `pattern`, `number` with `auto_increment`, `compute` (discount), `keyvalue`, multiple images with `min`/`max`, minimal rich text, a list with `minimize_collapsed`, view filters with `gt`/`empty` |
| Featured products  | the same folder                                            | `filter`, `readonly`, fields reused through a YAML anchor                                                                                                                                                                                    |
| Product categories | `content/store/categories.json`                            | An entry collection in one JSON file (`file`), dragged into order                                                                                                                                                                            |
| Orders             | `content/store/orders/<n>.yml`                             | `slug: { auto_increment: true }`, `delete: false`, `duplicate: false`, compute in a list item (`*`) and aggregates (`sum`), `auto_now: [create]`, nested `table_columns`, `in` filters, no preview pane                                      |
| Docs               | `content/docs/**/index.md`                                 | `nested` with `depth` and a tree summary, `meta.path` (the path editor), rich text with `table`, `hr` and `task-list`                                                                                                                        |
| Releases           | `content/releases/v<version>.md`                           | `toml-frontmatter` with `+++`, slug from a field, a list of one field, the `markdown` alias                                                                                                                                                  |
| FAQ                | `content/faq.json`                                         | `file` with i18n (every language in each item), single-line rich text                                                                                                                                                                        |
| Events             | `content/events/<slug>.toml`                               | TOML, `index_file` (`_index.toml`), `input_timezone`, time `step`, `map` Point and LineString, date comparisons with `{{now}}`, group by year                                                                                                |
| Recipes            | `content/recipes/<slug>/index.md`                          | Page bundles (`path: '{{slug}}/index'`, entry-relative media), `limit`, WebP transformation on a field, compute (`prep + cook`), list of one text field, collapsed object                                                                    |
| Pages              | `content/pages/<locale>/*.md`, `contact.yml`, `imprint.md` | File collection with `{{locale}}` in file paths, a page builder (list with `types`), `type: time`, a read-only file, no preview                                                                                                              |
| Field gallery      | `content/fields/*.yml`, `rich.md`                          | Every field type and its options, one file per group; each hint says what to try                                                                                                                                                             |
| Singletons         | `content/settings/`, `content/i18n/<locale>.json`          | `singletons` with a divider, `code` with `output_code_only`, nested lists, `keyvalue` with `i18n: duplicate_keys`, a relation into a singleton (`_singletons`)                                                                               |
| Asset collections  | `content/brand/`, `content/store/images/`                  | `asset_collections`                                                                                                                                                                                                                          |

Global options added: `i18n` (English and Spanish), dividers
in the collection list. Posts doesn't opt into i18n, so it behaves as before.

The content is made up, except the docs and the releases, which summarise
[sveltiacms.app](https://sveltiacms.app/docs) and the
[GitHub releases](https://github.com/sveltia/sveltia-cms/releases) in our own words, each page
linking its source. The images are SVG placeholders.

## Not covered

Options that need something this repository doesn't have:

- `publish_mode` (Preview and Editorial Workflow) and Open Authoring: they need a Git backend, and
  would open pull requests on the real repository.
- `preview_path`, `aliases_field`, `permalink_field`: the sites have no pages for this content yet,
  so links would 404.
- Cloud media storage (Cloudinary, ImageKit, Uploadcare, S3, Azure) and stock photos: they need
  accounts and keys.
- `ai_providers` and machine translation: they need an API key.
- `initial_locales`: with only English and Spanish, every new entry starts in both anyway. French
  was dropped on purpose.
- Global options that would change how Posts is saved: `output`, `slug`,
  `media_libraries.default.config` (asset metadata), `editor`.
- The JavaScript API (custom fields, previews, editor components), on purpose: see the baseline
  rules in `CLAUDE.md`.

## What we found

Measured with the configuration validated against the release's JSON schema, then loaded in the
SvelteKit kitchen sink with the test backend and the content copied into the browser's storage;
every entry was opened in the editor.

- **`i18n: duplicate_keys` doesn't count as translatable.** A file whose only field is a
  key-value with `i18n: duplicate_keys` fails the configuration check ("none of its fields have
  the `i18n` option"). The check only accepts `true`, `translate`, `duplicate_if_empty`,
  `duplicate` and `sync`. Workaround here: a second, translated field in the Interface strings
  file, which in turn rules out `root: true`. An upstream bug, also in the current source of our
  fork.
- **A custom date format with the weekday (`dddd`) can't be read back.** With
  `format: dddd D [de] MMMM [de] YYYY` and `localize_format: es`, the saved value
  `domingo 14 de diciembre de 2026` logs `Invalid Date` when the entry opens. Without `dddd` it
  works, so the field gallery uses `D [de] MMMM [de] YYYY`.
- **An entry with a `compute` field opens as changed.** Save is enabled before anything is
  edited, though saving writes the same file. Products, Orders, Recipes and the Maps file show it.
- **Sveltia's own style in JSON:** `order` (from `reorder`) is written as the first key, and an
  empty number as `null`, not `''`. The sample products follow that, so saving them changes
  nothing.
- Single-file collections (`file:`) warn at startup without a `title` field; `identifier_field`
  silences it.
