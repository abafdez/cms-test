# Content model

The official guide's advice, in short: plan the model with the people who edit, keep it simple,
name things plainly, use the field type that fits the data, and change it as you learn. What
follows is how that applies here.

## Which kind of collection

| The content is…                                | Use                                            | Example here         |
| ---------------------------------------------- | ---------------------------------------------- | -------------------- |
| Many items of one kind, added by editors       | Entry collection (`folder`)                    | Blog, Products       |
| …organised in a tree of folders                | Entry collection with `nested` and `meta.path` | Docs                 |
| …each with its files next to it (page bundles) | `path: '{{slug}}/index'`, `media_folder: ''`   | Recipes              |
| …small and ordered, best kept in one file      | Entry collection with `file` (a JSON array)    | Product categories   |
| A fixed set of files, each with its own fields | File collection (`files`)                      | Pages, Field gallery |
| One file that belongs to no collection         | `singletons`                                   | Site settings        |
| A folder of media browsed on its own           | `asset_collections`                            | Brand assets         |

A single-file collection (`file`) can't use `path`, `slug`, `nested`, `index_file` or Editorial
Workflow, and its entries are numbered by position, so a relation to it must store a field
(`value_field`), not the slug. Give it an `identifier_field`, or Sveltia warns at startup that new
entries get random slugs.

## Fields

- Name fields the way the sites will read them: lowercase, `snake_case`, in English. `title` is
  the default name of an entry, and `body` the text after the front matter.
- Prefer the type that carries meaning: `datetime` with `type: date` for a date, `select` for a
  closed list, `relation` for a reference, `number` with `value_type` for money.
- Validate where an editor can go wrong: `pattern` (with a message that shows an example),
  `minlength`/`maxlength`, `min`/`max`, `unique`.
- `required` defaults to `true`. Optional fields still save an empty value; see
  [Data output](data-output.md#empty-values).
- Let the CMS fill what it can: `uuid`, `auto_increment` (on a number field, or on the slug),
  `auto_now` on a date, `compute` for a derived value, `hidden` with a template default.

## Components and blocks

The body is portable Markdown (see `CLAUDE.md`). Structured parts of a page go in the front matter
as a list with `types`: a `blocks` list for Posts, a `sections` list for the home page. Each type
is plain data that every site can render its own way, and editors can reorder the items.

## Relations

- Point a relation at an entry collection's `{{slug}}`, or at a stable field when the target has no
  slug (a single-file collection) or the slug can change.
- A relation can point into a list in a file (`value_field: categories.*.slug` with `file:`), or
  into a singleton (`collection: _singletons`).
- `display_fields` and `search_fields` accept templates: `'{{title}} ({{sku}})'` tells editors
  which item they're picking.
- Use `filters` and `sort_by` to narrow long lists, and `multiple` with `min`/`max` for
  many-to-many.

## Languages

The site lists `en`, `es` and `fr`, English by default. Pick the structure by who reads the files:

| Structure                                   | Files                              | Use it when                                    |
| ------------------------------------------- | ---------------------------------- | ---------------------------------------------- |
| `multiple_files` (default)                  | `hello.en.md`, `hello.es.md`       | each language is a page of its own (Blog)      |
| `single_file`                               | `{ en: {…}, es: {…} }` in one file | the languages are read together (Authors, FAQ) |
| `{{locale}}` in the path                    | `pages/en/home.md`, `i18n/es.json` | the site expects a folder or file per language |
| `multiple_folders`, `multiple_root_folders` | a folder per language              | the framework routes by folder (not used here) |

Per field: `true` to translate, `duplicate` to copy the default language's value read-only,
`sync` to keep one value editable anywhere, `duplicate_if_empty` to prefill, `duplicate_keys`
for key-value pairs that share their keys. Dates, flags and references are usually `duplicate`.

`duplicate_keys` alone doesn't count as translatable in 5.7.5: a file whose only field uses it is
rejected. See [the showcase findings](../showcase.md#what-we-found).
