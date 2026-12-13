---
title: Coming from Decap CMS? Change one script tag
date: 2026-11-20
draft: false
featured: false
authors:
  - mara-okafor
  - ines-calvo
category: migration
tags:
  - migration
  - decap
summary: Sveltia CMS reads the same configuration as Netlify CMS and Decap CMS. For most sites, moving over means changing the script that loads it.
updated: ''
---

Sveltia CMS started as a rewrite of Netlify CMS, not a fork. It reads the same `config.yml`, so for most sites the move is a single line in `admin/index.html`:

```html
<script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
```

## What to check after the switch

1. **Sign-in.** Sveltia doesn't use Netlify Identity or Git Gateway. Sign in with a GitHub, GitLab, Gitea or Forgejo account, or with a personal access token.
2. **The `date` widget.** It's gone; use `datetime` with `type: date`.
3. **Collections you couldn't create in before.** Sveltia lets editors create entries by default (`create: true`), where Decap didn't.

## What you get

- A faster editor, and a smaller bundle.
- Translations side by side, with one-click machine translation.
- Field types Decap never had: `compute`, `keyvalue`, `uuid`.

The [migration guide](https://sveltiacms.app/docs/migration/netlify-decap-cms) lists the rest.
