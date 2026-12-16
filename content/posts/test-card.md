---
title: Test card
date: 2026-12-16
blocks:
  - type: text
    body: |-
      **Block 1 of 3, text.** Markdown inside a block: _emphasis_, `code` and a [link](https://sveltiacms.app/).
  - type: yt
    src: https://www.youtube.com/watch?v=gd5uJ7Nlvvo
    title: 'Block 2 of 3, yt: with a thumbnail'
    thumbnail: /uploads/20261110-200058.png
    caption: The thumbnail is an upload; the card loads nothing from YouTube.
  - type: text
    body: '**Block 3 of 3, text.** The last thing on the card.'
---

Every element the posts can use, once, in order. A render that drops or garbles one shows here first. Each line says what you should see.

## Heading 2

### Heading 3

#### Heading 4

A paragraph with **strong**, _emphasis_, `inline code`, ~~strikethrough~~ and a [link to the Sveltia docs](https://sveltiacms.app/docs).

Braces, escaped in the file: \{ one \} and \{\{ two \}\}. You should see the braces and no backslashes.

- An unordered list
- With a nested one:
  - nested item
- And a last item

1. An ordered list
2. Second
3. Third

> A blockquote, with a bar on the left.

| Column  | Aligned left | Aligned right |
| ------- | :----------- | ------------: |
| A table | one          |             1 |
| Second  | two          |            22 |

```js
// A fenced code block: braces stay raw here.
const card = { ok: true };
```

![A screenshot from content/uploads](/uploads/20261110-200058.png 'Its title, on hover')

---

Above this line is a thematic break. After the body come the three blocks.
