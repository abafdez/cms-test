---
title: Workflows
description: From saving straight to the main branch, to pull requests reviewed before they're published.
weight: 30
toc: true
reviewed: true
source: https://sveltiacms.app/docs/workflows
last_modified: 2026-12-14T00:00:00
---

The `publish_mode` option sets what a save does.

| Mode | A save… |
| --- | --- |
| `simple` (the default) | commits to the main branch, right away |
| `preview` | goes to a pull request, to check on a deploy preview first |
| `editorial_workflow` | goes to a pull request that moves through Draft, In Review and Ready before it's published |

A collection can set its own mode, so only some content needs review.

**Open Authoring** lets people without write access to the repository suggest changes: their edits go to a fork, and come back as pull requests.

While developing, the [local workflow](../getting-started/local-workflow/) edits the files on disk instead.
