# Configuration

## Files

- The configuration is YAML, in `cms/`. Each site's `admin/index.html` loads the files with one
  `<link href="…" type="application/yaml" rel="cms-config-url" />` each, in order:
  `config.yml` (backend, media, Posts), the showcase (`showcase/…`, one file per collection) and
  the site's own `site.yml` (`app_title`, `site_url`).
- Sveltia **deep-merges** the files and **concatenates lists**. A later file can add collections
  but can't replace or remove one, and a key set in two files keeps the later value. Keep each
  option in one file.
- A new shared file needs its own `<link>` in each `index.html`, and, outside `cms/showcase/`, a
  symlink in each site's `admin/` folder, like `config.yml`. The showcase folder is linked whole
  (`admin/showcase` → `cms/showcase`).
- **One collection per file** in the showcase, in the folder of its sidebar group. A divider
  goes at the top of its group's first file. The order of the links is the order in the sidebar.
- **YAML anchors only reach within their file**: Sveltia parses each file on its own before the
  merge. Collections that share fields through an anchor share a file (Products and Featured
  products).
- Start every file with the schema comment, so editors validate and complete it:

  ```yaml
  # yaml-language-server: $schema=https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json
  ```

- YAML anchors and merge keys (`&name`, `*name`, `<<: *name`) are resolved, within one file. We
  use them to reuse a field list (Products and Featured products) instead of copying it.
- Prettier formats `cms/` (`mise run check`). It breaks long flow mappings into an awkward
  multi-line form: when a field doesn't fit on one line, write it in block style.

## Writing options

- Quote templates: `'{{title}}'`. A template with a transformation that takes an argument needs
  the other quote: `"{{date | date('YYYY-MM-DD')}}"`.
- Quote any YAML value that contains `: ` or starts with a character YAML reads specially, like
  `@`, `#`, `*` or `{`. An unquoted comma inside a flow mapping (`{ es: a, b }`) ends the value.
- `widget` is the field type (the name stays for compatibility); leave it out for `string`.
- Give every collection a `label`, `label_singular` where the singular differs, a one-line
  `description` and an `icon` from [Material Symbols](https://fonts.google.com/icons).
- Use `hint` for what an editor needs to know, and `comment` for what a developer reading the
  file needs to know (YAML only; TOML and JSON have no comments).
- Group collections with `- divider: true` items, in `collections` and in `singletons`.

## Options that change existing content

Some global options change how every collection is saved, including Posts, whose behaviour the
other docs record. Add them only on purpose, and say so in the commit:

- `output` (`omit_empty_optional_fields`, YAML quoting and indentation, JSON indentation);
- `slug` (encoding, accents, length);
- `media_libraries` at the top level (file names, image conversion, asset metadata).

Set media options on a field or a collection instead, where they only affect that content.

## i18n

The site-level `i18n` option lists the locales and the default structure. It does nothing on its
own: each collection opts in with `i18n`, and each field with its own `i18n`. A collection with
`i18n` but no translatable field is a configuration error, and so is a translatable field in a
collection without it. See [Content model](content-model.md#languages) for which structure to use.

## Before committing

Validate the merged configuration against the release's schema, then load it in a browser: the
schema doesn't catch everything the CMS checks at startup. See [Testing](testing.md).
