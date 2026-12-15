---
title: A visual editor for Sveltia's own configuration
date: 2026-12-16
---

This is the first of six posts about one experiment: a visual editor for the configuration of Sveltia CMS itself, built into the CMS. This post says what the question was, why it is worth asking, what the editor looks like, and how to try it. The next posts go into the code. They are written for someone who knows JavaScript but has never opened the Sveltia source.

The six posts are:

- A visual editor for Sveltia's own configuration (this one).
- One configuration in twenty files.
- Writing YAML without losing anything.
- Forms generated from the schema.
- Reorganizing across files.
- What we found building the configuration editor.

## The question

A Sveltia CMS site is configured with a file, usually `config.yml`. It says where the content lives, which collections exist, and which fields each collection has. You write it by hand. If you get an option wrong, you find out when the CMS loads, or when something does not look the way you meant.

Could the CMS offer a visual editor for that file, inside its own interface? That alone is not hard. Anyone can write forms for a few options. The hard version of the question has a condition attached:

> Can the forms be generated from Sveltia's own description of its configuration, so that a new option shows up in the editor without anyone writing editor code for it?

That condition is the whole experiment. Sveltia gains options with almost every release. A hand-built form for each option would be out of date within weeks, and nobody would want to maintain it. If the forms come from a machine-readable description, two good things follow:

- **Easy to update.** Add an option to Sveltia's types, rebuild, and the editor offers it.
- **Type safe.** The editor checks what you type against the same description it built the forms from, so it cannot offer something the CMS would then reject.

A second condition came from the test site this experiment ran on. Its configuration is not one file. It is twenty files, one per collection, plus a shared one and one per site. And a visual editor must not damage a hand-written file. A naive editor reads the YAML, shows a form, then writes the whole file again. That loses every comment and reorders keys. The experiment added a rule: open the editor, save without changes, and nothing may change on disk. Make one change, and only the lines of that change may differ.

So the full question was this. Can Sveltia offer a visual editor for its own configuration, with forms generated from its schema, that works on a configuration split across many files, validates what you type, and saves each change to the file it came from, keeping comments and formatting?

## The short answer

Yes. The details and the limits fill the other posts, but the headline is:

- The forms come from the schema Sveltia already builds from its own JSDoc types. We added an option to a type on purpose, rebuilt, and the editor offered it, with its description, and no editor code changed.
- The editor shows the twenty files as one configuration and writes each change to the file it came from.
- All twenty files come back byte for byte when you save without changes. A change touches only its own lines.
- Invalid values are flagged next to the option, from the same schema.
- Collections and fields can be added, removed, duplicated, reordered, and moved from one file to another, comments included.

## Where it lives

In Sveltia CMS, open **Administration** from the toolbar, then **CMS Configuration**. That section is for developers. It is offered when you use **Work with Local Repository** or when developer mode is on.

The editor is not part of the main JavaScript bundle. It is built as its own chunk, called `config-editor`, and loaded the first time you open the section. A normal editor of content never downloads it. That matters for the descriptions too, as the fourth post explains.

Inside the section, the screen has three parts. On the left is a list of collections, grouped by the file each one comes from. In the middle are the settings of the selected collection, as forms. A field tree shows its fields. A separate tab holds the global settings, and one holds the backend. At the top are the **Save** and **Discard** buttons, and a count of errors.

## What Sveltia already had

The first thing we found, before writing a line, is that upstream Sveltia already has a configuration editor. We did not start from nothing. The `main` branch of the CMS already shipped:

- the section in the Administration page, in its own chunk;
- a JSON schema generated from the JSDoc types (`src/lib/types/public.js`), with `tsc` and `ts-json-schema-generator`, published as `package/schema/sveltia-cms.json` and also bundled in the app as the module `virtual:config-schema`;
- one recursive form component, `SchemaForm`, that builds the form of any object from its schema definition;
- a list of collections with drag and drop, add, remove and duplicate;
- validation with the schema and the config parser;
- saving through the same commit path as any entry, with a conflict check;
- for Git backends, a "pending config" kept in the browser until the site is redeployed, so your change shows at once.

So the question "can forms be generated from the schema" already had a yes for simple options. What was missing is why the editor could not be used on our test site. There were two limits:

- It refused a configuration loaded from several files. The blocker was named `multiple_files`.
- It saved by parsing the file and writing it out again with a library function. That drops comments, so the editor asked you to confirm losing them. It also refused any file that used YAML aliases.

There were two smaller gaps. An option the form generator could not turn into an input, such as a list of objects like `view_filters`, was silently left out. And options were shown by name only, because the descriptions are stripped from the bundled schema to keep the main bundle small.

The decision at the end of the reading phase was to extend that editor, not to build a second one. That changes what the experiment proves. It no longer shows that such an editor can exist. It shows that the existing one can handle several files and keep formatting.

## What the experiment added

In order of the phases it took:

- **Several files as one configuration.** The editor reads every file the site loads, merges them the way the CMS does, and remembers which file each part came from. Finding each file in the repository turned out to be a problem of its own, because the test site uses symbolic links.
- **A writer that keeps formatting.** It edits a YAML document and then carries only the changed lines over to the original text. The comments prompt and the aliases refusal are gone for YAML.
- **Only the options a file sets.** Each form shows the options that the object already has, plus the required ones. An **Add Option** menu lists the rest.
- **Reorganizing across files.** Add, remove, duplicate and reorder collections and fields, and move a collection to another file.
- **Aliases.** A part shared through a YAML alias is read-only where it is used. You can **Edit at the Anchor** or **Make a Separate Copy**.
- **Validation per option.** Errors show at the option, in the field tree, in the collection list, and by the Save button.
- **A YAML fallback input.** An option with no form of its own gets a text area with its own source text, checked as you type.
- **Descriptions.** The first sentence of each option's documentation under it, with **More** for the rest, also beside each name in the Add Option menu.
- **A demonstration.** A fake option on one type, to prove the forms follow the schema.

## The phases, in order

The work was done in stages with a pause at the end of each, to decide the next step. Knowing the order helps in reading the other posts.

1. **Reading.** How Sveltia loads, merges and validates its configuration. Result: upstream already has an editor, the schema already exists, and the plan is to extend. We also tested the `yaml` library on the real files here: a plain parse and write is byte-identical for only 7 of 22 test files, and the Document API plus a line merge is identical for 22 of 22.
2. **Design.** Where the button goes, how to track the file of each value, how to find files in the repository, how to save. We probed each risky point with small throwaway scripts, including how the browser's file access treats symbolic links.
3. **A read-only view.** The merged configuration, grouped by file, and the byte-for-byte check on all twenty files.
4. **Editing.** Values edited in the multi-file view are written to their own file. A bug in the writer was found here, in the way aliases were handled.
5. **Reorganizing.** Add, remove, duplicate, reorder and move, across files, with aliases.
6. **Validation.** Errors at the option, and the editable YAML fallback. An end-to-end test failed for a reason that was not a bug in the code. The last post tells what that taught us.
7. **Descriptions and the demonstration.** The description chunk, the added option, and the write-up.

## How to try it

The experiment lives on a branch of the Sveltia CMS fork, and the test site that loads it is this repository, the Astro site of the kitchen sinks. You need a local build of that Sveltia branch, served on port 5320. The Astro site's `admin/index.html` loads `http://localhost:5320/sveltia-cms.js` instead of the released script. That is a change on the experiment branch only. The other sites keep loading the released CMS, as the baseline.

Then:

1. Start the Astro site and open `/admin/`.
2. Choose **Work with Local Repository** and pick the folder of this repository.
3. Open **Administration**, then **CMS Configuration**.

One thing will look odd. The site's `config.yml` and `showcase` folder are symbolic links to the real files in `cms/`, and Chrome's File System Access API does not show symbolic links at all. The editor finds the real files by name and content. The second post tells that story.

You can also try the editor without a folder picker. Replace the `backend:` block of `/admin/config.yml` with `backend: { name: test-repo }`, copy the files into the browser's storage at their real paths, and open the same section. Our end-to-end tests do exactly that.

Things to try:

- Open **Blog** and change its label. Save. Only `cms/showcase/publishing/blog.yml` changes, by one line.
- Open **Posts** and use the **File** select to move it to another file. Two files change, and the comments of the collection travel with it.
- Open **Featured products**. Its fields are a YAML alias of the fields of **Products**. See the note that offers **Edit at the Anchor**.
- Add an invalid value, such as a number where text is expected, and watch the error appear under the option.
- Open the **Add Option** menu of a collection and read the descriptions beside the names.

## What to read next

The second post, One configuration in twenty files, explains how the files are loaded, merged, tracked and saved. The third, Writing YAML without losing anything, explains how comments survive. The fourth, Forms generated from the schema, covers the schema, the forms, validation and the descriptions. The fifth, Reorganizing across files, covers moving things around. The sixth, What we found building the configuration editor, collects the findings, the limits and what was not tested.
