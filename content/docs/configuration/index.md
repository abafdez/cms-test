---
title: Configuration
description: One YAML file, or several merged together, describes the backend, the media folders and the content.
weight: 20
toc: true
reviewed: true
source: https://sveltiacms.app/docs/config-basics
last_modified: 2026-12-14T00:00:00
---

The configuration is a YAML file, `admin/config.yml`. It can also be JSON, or split into several files: add one `<link rel="cms-config-url">` per file to the page, and Sveltia CMS merges them in order, adding the lists together.

| Option | What it sets |
| --- | --- |
| `backend` | Where the repository is: GitHub, GitLab, Gitea or Forgejo |
| `media_folder`, `public_folder` | Where uploads go, and their URL on the site |
| `collections` | The content: entry collections and file collections |
| `singletons` | Files that belong to no collection, like site settings |
| `i18n` | The languages content is written in |

The pages below go through each part.
