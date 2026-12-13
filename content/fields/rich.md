---
title: Rich text on **one line**, with a [link](https://sveltiacms.app)
minimal: Short, _formatted_ text.
html: <p>Saved as <strong>HTML</strong>, not Markdown.</p>
raw_first: |-
  This field opens in **Markdown source** mode.
snippet:
  code: |-
    const greeting = 'Hello, kitchen sink';
    console.log(greeting);
  lang: js
css: |-
  .card {
    border-radius: 8px;
  }
---

## A table

| Field type | Saves |
| --- | --- |
| `richtext` | Markdown or HTML |
| `code` | Code and its language |

---

- [x] A task that's done
- [ ] One that isn't
