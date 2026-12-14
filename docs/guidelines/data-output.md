# Data output

What Sveltia CMS writes, so that content written by hand matches it, and sites read it without
surprises. A file that already looks the way Sveltia would write it doesn't change when an editor
saves it, and its diffs stay small.

## Every format

- Keys are written in the order the fields are configured. Keys the CMS adds itself come first:
  `order` from `reorder` is the first key of a product.
- Line endings are LF, and every file ends with a newline.
- Leading and trailing spaces are trimmed from strings, except code; text, Markdown and rich text
  keep their leading spaces.
- A value the editor didn't touch is written back as it was read: keys with dots, numeric-looking
  keys, big integers and whole floats like `10.0` stay as they are.

## Empty values

Sveltia writes **every** configured field, empty or not. Decap CMS left empty optional fields out.

| Field left empty | YAML / front matter | JSON   | TOML       |
| ---------------- | ------------------- | ------ | ---------- |
| text, string     | `''`                | `""`   | `""`       |
| number           | `null`              | `null` | (left out) |
| list             | `[]`                | `[]`   | `[]`       |

`required: false` makes input optional, not output. `output.omit_empty_optional_fields: true`
leaves empty optional fields out, which is what Astro's Zod schemas expect from `.optional()`; we
don't set it, because it would change how Posts is saved. Instead, sites treat `''`, `null` and a
missing key the same (see `packages/shared/post-schema.js`).

## YAML

- Indented by 2, sequences indented under their key.
- Strings are unquoted unless they need quotes. A string a YAML 1.1 parser would read as a boolean
  or number (`yes`, `on`, `1_000`, `1:20`) is always quoted. Dates aren't quoted.
- A multi-line string is a literal block (`|` or `|-`).
- Comments survive only at the top of a file, separated from the first key by a blank line. Use the
  field `comment` option for a comment above one field.

## TOML

- DateTime values in ISO 8601 are written as **native TOML dates**, not strings:
  `starts = 2027-01-21T18:30:00+01:00`. A field with a custom `format` is a string.
- TOML has no `null`: an empty number in a list is left out.
- No comments except at the top of the file; the `comment` option doesn't apply.

## JSON

Indented by 2 spaces. An empty number is `null`.

## Dates and times

- A `datetime` without `format` is ISO 8601: `2026-11-28T10:42:07`, with the time zone offset if
  `input_timezone` is set, or `Z` with `output_utc`.
- A time is saved as `HH:mm:ss` (`09:30:00`), not `HH:mm`.
- With `type: date` and `format: YYYY-MM-DD`, YAML reads the value as a date. Sites should coerce
  it (`z.coerce.date()`), as the Astro sites do.
- A custom `format` that includes the weekday (`dddd`) can't be read back. Leave the weekday out.

## Markdown from the rich text editor

- `**bold**`, `_italic_`, `#` headings, backtick code fences (a fence without a language gets
  `plain`), `***` for a horizontal rule, `- [x]` for a done task.
- Nested lists and indented code use 4 spaces. Lists are tight.
- Unneeded backslash escapes are removed. Our `\{` and `\}` are kept; see `CLAUDE.md`.
- Soft line breaks stay soft: a site that wants them as `<br>` has to say so.
- Not supported, and changed on save in rich text mode: table column alignment, code blocks inside
  list items, `~single~` strikethrough.

## Maps and computed values

- A `map` value is a GeoJSON geometry, stored as a **string**:
  `'{"type":"Point","coordinates":[-3.70379,40.41678]}'`. Sites parse it.
- A `compute` value is saved like any other field. An entry with one opens as changed in 5.7.5,
  but saving it writes the same file.
