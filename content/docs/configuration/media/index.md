---
title: Media
description: Uploads go into the repository by default, or to a cloud storage service; images can be resized and converted on the way.
weight: 40
toc: true
reviewed: true
source: https://sveltiacms.app/docs/media
last_modified: 2026-12-14T00:00:00
---

By default, uploads are committed to the repository, in `media_folder`, and linked from the site under `public_folder`. A collection, a file or a single field can set its own folders.

Cloud storage services can be used instead, or as well: Cloudinary, ImageKit, Uploadcare, Amazon S3 and services compatible with it, and Azure Blob Storage. They go under `media_libraries`.

## Optimising images

```yaml
media_libraries:
  default:
    config:
      transformations:
        raster_image:
          format: webp
          quality: 85
          width: 2048
        svg:
          optimize: true
```

The browser does the work before the upload: no server is involved. Exif metadata is removed.

## Naming uploads

`slugify_filename: true` turns `Hello World (1).jpg` into `hello-world-1.jpg`, and `filename_template` renames uploads from a template, such as the date and a short random ID.
