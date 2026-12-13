# Spike: field layout in the entry editor

Status: research and design only, no code yet. Checked against `sveltia-cms` at `70a1a61d5`
(origin/main, December 2026).

## The problem

The entry editor renders every field as its own full-width block, one under the other. Short,
related fields (a date and a “published” toggle, a first and last name, a street and a postcode)
take a whole block each, and long forms get tall.

Today the only workarounds are:

- **Wrapping fields in an `object` field.** This groups them but nests the data (`meta.title`
  instead of `title`), so the site has to change too. It still doesn’t put them side by side.
- **Custom CSS on the undocumented `data-key-path` / `data-field-type` attributes.** It works, but
  any release can break it. This is what [sveltia-cms#563](https://github.com/sveltia/sveltia-cms/issues/563)
  ended up doing.

### What upstream has said

In #563, someone asked for a `classname` option on fields. The maintainer, kyoshino, declined
it: once classes are official, Sveltia can no longer change its own markup. They also said
“It’d be rather better to add some UI control options”, and closed the issue as not planned.

So a proposal has to be **a small, fixed set of options that describe intent**, never CSS classes
or raw CSS values, so Sveltia stays free to change its markup.

## What we want

1. **Put several fields on one row** from `config.yml`.
2. **Presentation only.** Stored data, key paths, field order in files, preview templates and
   validation don’t change.
3. **Works wherever fields are listed:** top-level fields, Object subfields (and List items made
   of them), variable types, and rich-text editor components in block mode.
4. **Degrades on its own.** On a narrow pane (mobile, the preview open, two locales side by side)
   the fields stack.
5. **Nothing changes for existing configs:** the same DOM, pixel for pixel.
6. **Keeps the reading order.** Tab and screen-reader order still follow the order in the config.

Not in v1: tabs, collapsible sections, reordering fields, custom classes, a different layout for
each locale.

## How other projects do it

Verified against current docs: Payload, Directus, Keystatic, Sanity. From memory, still to check:
Statamic, Strapi, Contentful, ACF.

| Project                                                        | How                                                                                                                                                                        | Where it’s declared                     | Changes the data?                           |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------- |
| [Payload](https://payloadcms.com/docs/fields/row)              | `type: 'row'` container field + `admin.width` (any CSS string) on each field. Also `collapsible` and `tabs`                                                                | Field config (code)                     | No: `row` and `collapsible` are layout-only |
| [Directus](https://directus.com/docs/guides/data-model/fields) | Field `width`: `half`, `half-right`, `full`, `fill`. Group fields (“alias” fields that store nothing) for raw, detail, accordion and tabs groups                           | Data-model UI, stored as field metadata | No                                          |
| [Keystatic](https://keystatic.com/docs/fields/object)          | `fields.object(..., { layout: [12, 6, 3, 3, 12] })`: one column span per subfield on a 12-column grid. The spans must add up to multiples of 12. Stacks below tablet width | Parent object                           | Only through the object itself              |
| [Sanity](https://www.sanity.io/docs/studio/object-type)        | `fieldsets` declared on a document or object with `options: { columns: 2, collapsible, collapsed }`. A field joins one with `fieldset: 'name'`. `groups` for tabs          | Schema (code)                           | No: fieldsets are presentation only         |
| Statamic                                                       | Blueprint field `width: 25 \| 33 \| 50 \| 66 \| 75 \| 100`. Sections and tabs in the blueprint                                                                             | Blueprint YAML                          | No                                          |
| Strapi                                                         | “Configure the view”: a drag-and-drop editor with field sizes on a 12-column grid                                                                                          | Admin UI, stored apart from the schema  | No                                          |
| Contentful                                                     | “Editor layout” with field groups and tabs                                                                                                                                 | Web app                                 | No                                          |
| Decap CMS                                                      | Nothing                                                                                                                                                                    | –                                       | –                                           |

### Patterns

- **A. A width hint on each field, with fields flowing into rows** (Payload `admin.width`,
  Directus, Statamic, ACF). Simple, kept next to the field, and works at any depth.
- **B. A container that holds fields but stores nothing** (Payload `row`/`collapsible`, Directus
  alias groups, Sanity fieldsets). This is what we wanted from option 2: a shared block without
  nested data.
- **C. The parent lists column spans by position** (Keystatic). Compact, but adding or moving a
  field silently shifts every span after it.
- **D. A separate layout that names the fields** (Strapi, Contentful). Fits a visual editor. In a
  hand-written YAML config it repeats every field name and drifts when a field is renamed.

Every project that keeps layout in code keeps it presentational. The two primitives everyone
converges on are a **width per field** and a **group that stores nothing**.

## Options for Sveltia

### 1. Field-level `width` (pattern A): recommended for v1

```yaml
fields:
  - { name: title, label: Título, widget: string }
  - { name: date, label: Fecha, widget: datetime, width: two_thirds }
  - { name: published, label: Publicada, widget: boolean, width: third }
```

- Closed vocabulary: `full` (default), `half`, `third`, `two_thirds`, `quarter`,
  `three_quarters`. The schema can check it, and it maps to whatever markup Sveltia likes.
- Lives in `VisibleFieldProps` (`src/lib/types/public.js`), so `hidden` fields never take it.
- Works at every depth with no extra concept: Object subfields and editor-component fields are
  field lists too.

### 2. A data-less group, Sanity-style (pattern B): phase 2

```yaml
editor:
  fieldsets:
    - { name: meta, label: Publicación, columns: 2, collapsible: true }
fields:
  - { name: date, widget: datetime, fieldset: meta }
  - { name: published, widget: boolean, fieldset: meta }
```

Fields stay in one flat list and the data stays flat. A field only _points at_ a group. An older
Sveltia ignores both keys with a warning. This is the version of option 2 that wouldn’t have
needed the data change. Width works inside a fieldset too, so phase 2 builds on phase 1.

A container _widget_ (`widget: row` with its own `fields`, like Payload) is the obvious
alternative, but the rest of Sveltia assumes nested `fields` means nested data. Key paths, value
maps, i18n, `entry.getIn()` in preview templates, summary templates and `fieldsMetaData` all
walk that tree. Worse, an older Sveltia would report `row` as an unknown field type. Rejected.

### 3. Collection-level `editor.layout` naming the fields (pattern D): rejected

It repeats names, gets awkward for nested key paths, and needs its own checks for unknown or
missing names. It is also the one option that could make the visual order differ from the DOM
order.

### 4. Positional span arrays (pattern C): rejected

Too easy to break when fields are added or reordered.

## How v1 would work in the code

The form is built at runtime. Today there are three flat loops, one `FieldEditor` each:

- `src/lib/components/contents/details/editor/entry-editor.svelte`: top-level fields
- `src/lib/components/contents/details/fields/object/object-body.svelte`: Object subfields
- `src/lib/components/contents/details/fields/rich-text/editor-component.svelte`: editor
  component fields

Each field is wrapped in a `VisibilityObserver` and drawn by `field-editor-group.svelte`: a
`<section>` with padding, a divider below it, and content capped at 768px and centred.

The changes:

1. **Type:** `width` on `VisibleFieldProps`, then regenerate `package/schema/sveltia-cms.json`.
   The published schema also gives editors YAML autocomplete. The regenerating script is still to
   be found.
2. **Logic as a service** (as `CLAUDE.md` asks): `groupFieldsIntoRows(fields)` in
   `src/lib/services/contents/editor/layout.js`. It packs consecutive non-`full` fields
   greedily, closes a row when the next one wouldn’t fit or is `full`, and returns
   `{ fields, widths }[]`. Unit tested to 100%.
3. **One shared `field-list.svelte`** replacing the three loops. A row with one full-width field
   renders exactly as today, with no wrapper. A row with several fields renders a
   `<div role="none" class="field-row">` around their groups.
4. **CSS:** the row holds the 768px cap and a single divider. Each field drops its own divider
   and gets its column span. A container query on the row stacks the fields below roughly
   480px, which also handles the preview and the second-locale pane, since both narrow the pane.
5. **Edge cases:**
   - A field may render nothing: not editable in this locale, or `auto_now` on a new entry. The
     other fields keep their declared width, so both locale panes line up. A row left empty
     renders nothing.
   - Inline editor components ignore `width`.
   - A List’s single `field` ignores it.
6. **Accessibility:** the DOM order is the config order, so tab and screen-reader order don’t
   change. The row is `role="none"`. The fields keep `role="group"` and their labels.

## Backwards compatibility

| Case                                                | What happens                                                                                                                                                      |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An existing config without `width`                  | `groupFieldsIntoRows` returns one-field rows, which render with no wrapper: the same DOM as today. A component test asserts that no `.field-row` exists.          |
| Content files                                       | Untouched: the option is presentation only. Nothing to migrate.                                                                                                   |
| Custom CSS on `data-key-path` (the #563 workaround) | Keeps working: the sections keep their attributes. Only fields placed in a row gain a parent.                                                                     |
| A config using `width` on an older Sveltia          | An unknown property is only a warning (`validateConfigSchema()` in `src/lib/services/config/schema/index.js`). The fields stack as today.                         |
| The same config in Decap CMS                        | **To check:** whether Decap’s config schema rejects unknown field properties. Sveltia already has many Sveltia-only options, so this isn’t a new kind of problem. |
| Sveltia changing its markup later                   | Free to: the contract is the vocabulary (`half`, `third`, …), not classes or DOM. This answers the objection in #563.                                             |
| Phase 2 (`fieldset`)                                | Builds on it: `width` applies inside a fieldset as well.                                                                                                          |

## Lessons from other projects

The threads behind these are in [references.md](references.md).

- **The hard part is alignment, not the option.** Sanity has fixed misaligned columns three
  times: margins (#1877), a boolean next to a text field (#3032), and a text field and a boolean
  in general (#4710, “complicated to make it work for all the different types of fields”). Our
  first case is exactly a datetime next to a boolean. The prototype has to test fields with and
  without hints, validation errors and long labels.
- **Give every field in a row a width.** In Payload, fields without a width sized themselves to
  their content and looked random (#3527, #14671). Here, `full` is the default and the values
  are fixed.
- **Say when fields stack, and base it on the pane width, not the viewport.** Keystatic users
  complained when the responsive fallback silently ignored their layout (#1462). Payload still
  uses a viewport media query and has a TODO to move off it.
- **Single column stays the default.** NN/g, Baymard and the CXL study all favour one column.
  Baymard warns against _extensive_ multicolumn layouts, not against a few short related pairs.
  The docs should say: pair only short, related fields.
- **Metadata may belong in the sidebar instead.** Payload has `admin.position: 'sidebar'`;
  Ghost and WordPress keep the publish date and status in a settings panel. Sveltia’s editor
  already has a sidebar (`src/lib/components/contents/details/sidebar/panels/`: slug, history,
  backlinks, validation). A field option to place a field there is worth raising alongside
  `width`.

## Open questions for the maintainer

- **Name:** `width` is natural, and Directus, Statamic and Payload use it. But Sveltia already
  uses `width` for image sizes in pixels, under the media transformation options, so it could
  confuse on an Image field. Alternatives: `editor_width`, `layout_width`.
- **Vocabulary:** fractions as keywords (`half`, `two_thirds`) or as numbers on a 12-column grid
  (`6`, `8`) like Keystatic and Strapi? Should there be `auto` (shrink to content), which suits a
  Boolean toggle?
- **A hidden neighbour:** should the other fields keep their width (predictable, lines up the
  panes) or grow to fill the row?
- **Phase 2:** fieldsets on `editor` (collection-wide) or on each parent Object (like Sanity)?

## Related: blocks

Blocks in the body versus in the frontmatter, the requirement that **blocks can be
rearranged**, and how much works without changing Sveltia: see [blocks.md](blocks.md).

## Next steps

1. Prototype v1 on a fork branch: `feat/field-width` in `sveltia-cms`, from `origin/main` with
   `--no-track`. Try it with a `cms-test` config: Título full, then Fecha `two_thirds` and
   Publicada `third`.
2. Take before and after screenshots, wide and narrow, including two locales side by side.
3. Open a GitHub **Discussion**, not a PR. Link #563, quote “UI control options”, and include the
   survey table above and the screenshots. Offer the PR if the maintainer is interested.
