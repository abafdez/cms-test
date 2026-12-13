---
title: Coming from Netlify or Decap CMS
description: Sveltia CMS reads the same configuration. What changes, and what to check after the switch.
sidebar_label: Migration
weight: 40
toc: true
reviewed: false
source: https://sveltiacms.app/docs/successor-to-netlify-cms
last_modified: 2026-12-14T00:00:00
---

Sveltia CMS is a rewrite, not a fork, built to replace Netlify CMS and Decap CMS for most sites. Its documentation lists hundreds of their open issues that it solves.

## The switch

Replace the script in `admin/index.html`:

```html
<script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
```

## Then check

- Sign-in: Netlify Identity and Git Gateway aren't supported. Editors sign in with their Git host.
- The `date` widget is gone: use `datetime`.
- Netlify Large Media isn't supported.

The full [migration guide](https://sveltiacms.app/docs/migration/netlify-decap-cms) goes through every option.
