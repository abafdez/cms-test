---
title: Languages
description: 'Translations are set up in three places: the whole site, each collection, and each field.'
sidebar_label: i18n
weight: 30
toc: true
reviewed: false
source: https://sveltiacms.app/docs/i18n
last_modified: 2026-12-14T00:00:00
---

Sveltia CMS edits translations side by side. Three levels have to agree:

1. **The site** lists the languages and how files are laid out:

   ```yaml
   i18n:
     structure: multiple_folders
     locales: [en, de, fr]
   ```

2. **The collection** opts in with `i18n: true`.
3. **Each field** says how it's translated: `true` to translate it, `duplicate` to copy the default language's value, `sync` to keep one value that can be edited anywhere, or `false` to keep it in the default language only.

A level left out is reported as a configuration error when the CMS starts.

## File structures

| Structure | Files |
| --- | --- |
| `single_file` | Every language in one file |
| `multiple_files` | One file per language, side by side: `hello.en.md`, `hello.es.md` |
| `multiple_folders` | One folder per language inside the collection |
| `multiple_root_folders` | One folder per language at the top of the content |

The editor can also translate a field or a whole entry with a machine translation service, using your own API key.
