---
title: Sveltia CMS documentation
description: A Git-based headless CMS that edits the Markdown, YAML, TOML and JSON files of a static site, right in the repository.
sidebar_label: Overview
weight: 0
toc: false
reviewed: true
source: https://sveltiacms.app/docs/intro
last_modified: 2026-12-14T00:00:00
---

Sveltia CMS is a content management system for sites built from files in a Git repository. Editors work in a browser; every save is a commit. There is no server and no database: the CMS is a single script, loaded from a CDN by an HTML page in the site's `admin` folder.

It's a rewrite of Netlify CMS, made to replace it and its successor, Decap CMS. It reads the same configuration, so most sites can switch by changing one script tag. It's free and MIT licensed.

## Where to start

- [Getting started](getting-started/): install it, configure it, try it on your own machine.
- [Configuration](configuration/): collections, fields, languages and media.
- [Workflows](workflows/): from saving straight to the main branch to a full review process.
- [Coming from Netlify or Decap CMS](migration/): what changes, and what to check.

## Works with

Any static site generator that reads files: Astro, Eleventy, Hugo, Jekyll, Next.js, SvelteKit, Zola and more. Content can live on GitHub, GitLab, Gitea or Forgejo, and the site can be hosted anywhere.
