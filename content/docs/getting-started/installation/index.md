---
title: Installation
description: 'Two files in the site''s static folder: an HTML page that loads the CMS, and its configuration.'
weight: 10
toc: true
reviewed: true
source: https://sveltiacms.app/docs/start
last_modified: 2026-12-14T00:00:00
---

Make an `admin` folder in the folder your framework copies to the site as is: usually `public` or `static`. Put two files in it.

## admin/index.html

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex" />
    <title>Sveltia CMS</title>
  </head>
  <body>
    <script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
  </body>
</html>
```

The script is all there is: no stylesheet, and no `type="module"`. Leave the version out of the URL, so the site always gets the latest release with its fixes.

## admin/config.yml

```yaml
backend:
  name: github
  repo: user/repo
media_folder: /public/media
public_folder: /media
collections:
  - name: posts
    label: Posts
    folder: /content/posts
    fields:
      - { name: title, label: Title }
      - { name: body, label: Body, widget: richtext }
```

## Checklist

- [x] The `admin` folder is in the static folder.
- [x] The script URL has no version.
- [ ] Everyone who edits has write access to the repository.
