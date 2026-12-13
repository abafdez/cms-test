---
title: 'Sveltia CMS 5.7: ImageKit, and a preview that points back'
date: 2026-12-09
draft: false
featured: true
authors:
  - leo-brandt
category: releases
tags:
  - release
  - media
  - preview
cover: /uploads/blog/sveltia-5-7.svg
summary: Version 5.7 adds ImageKit as a media storage provider, and the preview now shows which field you're about to jump to.
updated: ''
---

Sveltia CMS 5.7.0 came out on 9 December 2026, followed by four patch releases in three days. Two changes stand out.

## ImageKit joins the media providers

[ImageKit](https://imagekit.io) can now be one of the media storage providers, next to Cloudinary, Uploadcare and the S3-compatible services. It's configured under `media_libraries.imagekit` and opens ImageKit's own Media Library widget, so no API key has to go into the configuration file.

## The preview points back to the field

Clicking a part of the preview already jumps to the field that holds it. Now, hovering over the preview tints that field first, so you can see where a click will take you. It works with custom preview templates too, as long as they mark their elements with `data-key-path`.

## Patch releases

Versions 5.7.2 to 5.7.5 are bug fixes and small improvements. The kitchen sinks load the latest release from unpkg, so they picked them up without a change.

See the [release notes](https://github.com/sveltia/sveltia-cms/releases/tag/v5.7.0) for the details.
