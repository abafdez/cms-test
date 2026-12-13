# References: field layout in CMS editors, and editor UX

Collected 13 December 2026 for [spike.md](spike.md). The summaries come from the threads and pages
themselves.

## 1. How other projects discussed it

### Sveltia CMS

- [#563 Add a CSS class to any element in the form](https://github.com/sveltia/sveltia-cms/issues/563)
  (closed, not planned). Someone asked for `classname` on fields to build columns, and got them
  working with container queries on `data-key-path`. kyoshino declined: official classes would
  freeze the markup. They’d rather add “UI control options”.

### Decap CMS (formerly Netlify CMS)

- [#490 UI Design: Thoughts and mockups](https://github.com/decaporg/decap-cms/issues/490). An
  early community redesign proposal, including a reworked field layout that is easier to scan. It
  was discussed positively, but there was never a layout option.
- [#1066 Flexible Layouts custom widget](https://github.com/netlify/netlify-cms/issues/1066). An
  ACF-style “flexible content” widget. It is about page building, not form layout, but it shows
  the old demand.
- Decap never shipped any form layout.

### Payload

- [Discussion #4752: New presentation field, Column](https://github.com/payloadcms/payload/discussions/4752).
  The `row` field exists, but people wanted columns _nested_ inside a row for richer layouts.
  Nesting a `group` works but changes the data, which is our option 2 problem exactly. They
  proposed a generic layout-only “container”. Still an idea.
- [PR #7940: `admin.width` inside rows](https://github.com/payloadcms/payload/issues/7940).
  `width: '30%'` didn’t work inside a row. The fix sets a `--field-width` CSS variable and uses
  `flex: 0 1 var(--field-width)` with `flex-wrap`. A useful implementation reference.
- [#3527 Admin width not working properly](https://github.com/payloadcms/payload/issues/3527) and
  [#14671 Nested fields inside Row take arbitrary width](https://github.com/payloadcms/payload/issues/14671).
  Without an explicit width, fields in a row size themselves to their content, which looks
  random. The maintainer’s answer was “set `width: 50%`”. Lesson: give every field in a row a
  declared or default width.
- [Their current Row CSS](https://github.com/payloadcms/payload/blob/977eb1ad3e6f75c65dc743055f6bf429f92c5d8d/packages/ui/src/fields/Row/index.css):
  a flex row with a gap, stacking under 1024px with a **viewport** media query. The code carries
  a TODO to migrate it. A container query, as in the spike, avoids that.

### Sanity

- [#1823 Best practice to group fields in the edit layout](https://github.com/sanity-io/sanity/issues/1823).
  “How do I put title and description side by side under a group title?” The answer was
  fieldsets with `columns`.
- [#1877 Wrong margin in fieldset with columns](https://github.com/sanity-io/sanity/issues/1877),
  fixed in [PR #1878](https://github.com/sanity-io/sanity/issues/1878). A `.field + .field` margin
  rule misaligned the columns. The fix moved spacing from the fields to the container, using a
  CSS grid.
- [#3032 Boolean fields misaligned in a columnar fieldset](https://github.com/sanity-io/sanity/issues/3032),
  fixed in [PR #3279](https://github.com/sanity-io/sanity/issues/3279) by aligning items to
  `flex-end`.
- [#4710 Layout for fieldset columns needs improving](https://github.com/sanity-io/sanity/issues/4710).
  A text field next to a boolean looked poor: **exactly our Fecha + Publicada case**. The team:
  “complicated to make it work for all the different types of fields… if they have or not
  descriptions, longer/shorter titles”.
- [#1984 New form styling makes long forms difficult to structure](https://github.com/sanity-io/sanity/issues/1984).
  Unclear grouping and arbitrary spacing in long forms. Fixed by the Studio v3 redesign.
- Docs: [object type and fieldsets](https://www.sanity.io/docs/studio/object-type),
  [field groups (tabs)](https://www.sanity.io/docs/studio/field-groups).

### Keystatic

- [PR #786](https://github.com/thinkmill/keystatic/issues/786) added `layout: [12, 6, 6]` on
  `fields.object()`, in the same PR that resolved
  [#669 object field label and description gutter](https://github.com/Thinkmill/keystatic/issues/669),
  which was about visual grouping.
- [#1462 Object layout ignored when entryLayout is `content`](https://github.com/thinkmill/keystatic/issues/1462).
  The responsive fallback stacks fields whenever the container is narrow, and users complained
  the layout they declared was ignored. Lesson: document when stacking happens, and base it on
  the pane width, not the viewport.
- [#1476 Collapsible UI for object fields](https://github.com/thinkmill/keystatic/issues/1476).
  An object shows every field inline, and people want it collapsible. Sveltia already has
  `collapsed`.
- Docs: [Object field, layout](https://keystatic.com/docs/fields/object).

### Directus

- [Discussion #9161 Additional form/field layout options](https://github.com/directus/directus/discussions/9161).
  The broadest thread. It covers label placement (left vs top), how a row splits between label
  and input, multi-step wizards, grouping, more fields per row, and a form preview. Top-aligned
  labels were defended for speed. Directus today has `half`, `full` and `fill` widths plus group
  fields that store nothing.
- Docs: [Fields](https://directus.com/docs/guides/data-model/fields),
  [Interfaces (groups)](https://directus.com/docs/guides/data-model/interfaces).

### Strapi, Craft, Kirby

- Strapi: layout is set in the admin “Configure the view”, not in code. People asking to set it
  from code: [Stack Overflow](https://stackoverflow.com/questions/63448766/how-to-configure-strapi-content-type-metadatas-via-code-vislble-editable).
- Craft: [field width in steps of 25%](https://craftcms.com/docs/5.x/system/fields.html), set in
  the field layout designer.
- Kirby (file-based like Sveltia, with YAML blueprints):
  [columns and field `width: 1/2`](https://getkirby.com/docs/guide/blueprints/layout), and a
  [forum thread on fractional widths inside columns](https://forum.getkirby.com/t/panel-blueprint-width-1-2-within-column/12469).
  The closest relative to what Sveltia would do.

### Also relevant: metadata in a sidebar

- Payload `admin.position: 'sidebar'` ([fields overview](https://payloadcms.com/docs/fields/overview)),
  and Ghost’s [post settings sidebar](https://ghost.org/help/post-settings/) (publish date, tags,
  excerpt, and so on). For fields like Fecha and Publicada, this is often a better answer than
  columns.

## 2. Good references on form and editor UX

### Research on forms

- **NN/g, [Website Forms Usability: Top 10 Recommendations](https://www.nngroup.com/articles/web-form-design/).**
  Keep forms short, group related fields visually, single column, logical order. Also their
  [video on visual organization](https://www.nngroup.com/videos/better-forms-visual-organization/).
- **Baymard, [Avoid Extensive Multicolumn Layouts](https://baymard.com/research-articles/avoid-multi-column-forms).**
  Checkout testing: multicolumn forms cause misreading and skipped fields. Note the
  “_extensive_”: the warning is about whole forms in columns, not a few short related pairs.
  Also [6 form design best practices](https://baymard.com/blog/form-design).
- **CXL study, [single vs multi-column](https://speero.com/post/form-field-usability-should-you-use-single-or-multi-column-forms-original-research).**
  702 participants. Single-column forms were finished in about 102 s against 118 s for
  multi-column, about 13% faster.
- **Luke Wroblewski, [Top, right or left aligned labels](https://www.lukew.com/ff/504/top-right-or-left-aligned-form-labels)**
  and his [best practices for form design (PDF)](https://static.lukew.com/webforms_lukew.pdf).
  Eye-tracking: top-aligned labels give the fastest completion. Sveltia already puts labels on
  top.
- **GOV.UK, [Question pages](https://design-system.service.gov.uk/patterns/question-pages/)** and
  **[One thing per page](https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/).** The
  opposite extreme, for citizens filling a form once. Useful as a reminder that layout should
  follow who uses it and how often.
- **Adam Silver, [Form Design Patterns](https://www.smashingmagazine.com/printed-books/form-design-patterns/)**
  (Smashing book) and his free
  [“zero to hero” post](https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/).
  Accessible, practical patterns.

### On the editor’s (author’s) experience

- **Karen McGrane, [WYSIWTF](https://alistapart.com/column/wysiwtf/)** (A List Apart). Why
  separating content from presentation matters, and why “what you see is what you get” misleads
  editors of structured content.
- **Eileen Webb, [Training the CMS](https://alistapart.com/article/training-the-cms/)** (A List
  Apart). Shape the CMS to the editors’ tasks: labels, help text, grouping and defaults.
- **[Managing Your Content Management System](https://alistapart.com/article/managing-your-content-management-system/)**
  (A List Apart). “What’s the cost of a bad authoring experience?”

### Products worth studying

- **Sanity Studio**: field groups as tabs, fieldsets, live presence. See the Sanity docs above.
- **Storyblok**: the [Visual Editor](https://www.storyblok.com/docs/manuals/visual-editor). The
  form sits next to the live page, and clicking the page opens the matching field.
- **Ghost**: a minimal writing surface, with every piece of metadata moved to
  [post settings](https://ghost.org/help/post-settings/).
- **Kirby Panel**: [YAML blueprints with columns, sections and widths](https://getkirby.com/docs/guide/blueprints/layout).
  Proof that a file-based CMS can have a rich layout and stay declarative.
- **Craft CMS**: a [field layout designer](https://craftcms.com/docs/5.x/system/fields.html) with
  tabs and 25% widths.
