---
title: Fields
description: Twenty built-in field types, and the options every field shares.
weight: 20
toc: true
reviewed: true
source: https://sveltiacms.app/docs/fields
last_modified: 2026-12-14T00:00:00
---

Each collection lists its `fields`. A field's type is set with `widget`, a name kept for compatibility with Netlify CMS; without it, the field is a `string`.

## The types

`boolean`, `code`, `color`, `compute`, `datetime`, `file`, `hidden`, `image`, `keyvalue`, `list`, `map`, `markdown`, `number`, `object`, `relation`, `richtext`, `select`, `string`, `text` and `uuid`.

## Options every field has

| Option | Default | What it does |
| --- | --- | --- |
| `name` | (required) | The key the value is saved under |
| `label` | the name | The label in the editor |
| `hint` | | Help text under the field |
| `required` | `true` | Whether the field must be filled in |
| `readonly` | `false` | Whether it can be changed |
| `pattern` | | A regular expression and an error message |
| `unique` | `false` | No two entries may share the value |
| `i18n` | `false` | Whether it's translated |

## Two names that mean something

A field called `title` names the entry, unless `identifier_field` says otherwise. A field called `body` becomes the text after the front matter in a Markdown file.
