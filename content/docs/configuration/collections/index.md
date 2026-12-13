---
title: Collections
description: Entry collections hold many files of one kind; file collections and singletons hold fixed files, each with its own fields.
weight: 10
toc: true
reviewed: true
source: https://sveltiacms.app/docs/collections
last_modified: 2026-12-14T00:00:00
---

The `collections` option is a list. Each item is one of two kinds.

## Entry collections

A folder of files that share the same fields, like blog posts. Editors can add as many as they like.

```yaml
collections:
  - name: posts
    label: Blog Posts
    folder: content/posts
```

An entry collection can also keep all its entries in one JSON file, with the `file` option instead of `folder`, or show its folder as a tree with `nested`.

## File collections

A set of named files, each with its own fields, like the pages of a site: the `files` option lists them.

## Singletons

Files that belong to no collection, such as the site settings, go in the top-level `singletons` option and appear on their own in the sidebar.

## Dividers and icons

Add `divider: true` as an item to draw a line between groups of collections, and give a collection an `icon` from Material Symbols, like `icon: sell`.
