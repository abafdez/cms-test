---
title: Forms generated from the schema
date: 2026-12-16
---

This is the post about the main bet of the experiment: that the forms of the configuration editor can be generated from a description of the configuration, so that a new option appears without anyone writing a form for it. It explains where that description comes from, how a form is built from it, how the editor decides what to show, how errors find their option, what happens with the options the forms cannot handle, how the documentation text of each option was added without making the CMS heavier, and how we proved the bet with one fake option. It is the fourth post of the series that starts with A visual editor for Sveltia's own configuration.

You only need to know JavaScript. A JSON schema is explained from the start.

## What a schema is

A **JSON schema** is a JSON document that describes the shape of other JSON documents: which keys an object may have, which are required, what type each value has, which values are allowed. It is not specific to JSON. YAML parses to the same data, so a YAML file can be checked against a JSON schema too. Editors like VS Code use schemas to autocomplete and underline mistakes. The first line of our `config.yml` points to one:

```yaml
# yaml-language-server: $schema=https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json
```

A fragment of a schema, for a made-up option, looks like this:

```json
{
  "definitions": {
    "EntryCollection": {
      "type": "object",
      "properties": {
        "create": {
          "type": "boolean",
          "description": "Whether to allow users to create entries in the collection."
        }
      }
    }
  }
}
```

Everything an editor needs to build a form is there: the name of the option, that it is a boolean, and the text to show beside it.

## Where Sveltia's schema comes from

Nobody writes this schema by hand. Sveltia is written in plain JavaScript with JSDoc comments for types, not TypeScript. The public configuration types are in one file, `src/lib/types/public.js`, as `@typedef` blocks:

```js
/**
 * @typedef {object} EntryCollection
 * @property {boolean} [delete] Whether to allow users to delete entries in the collection.
 * Default: `true`.
 * @property {boolean} [duplicate] Whether to allow users to duplicate entries in the collection.
 * Default: `true`.
 */
```

The build turns that into a schema in two steps, in `scripts/vite/schema.js`:

1. `generateTypes()` runs the TypeScript compiler, `tsc`, with `--allowJs --declaration --emitDeclarationOnly`. The compiler reads the JSDoc and writes `package/types/public.d.ts`, the type declarations that the published package ships.
2. `generateSchema()` runs `ts-json-schema-generator` on those declarations, for the root type `CmsConfig`, and writes `package/schema/sveltia-cms.json`. It also keeps the doc comments as `description` and, with the option `markdownDescription: true`, as a VS Code extension of the same name. A few things that TypeScript cannot say are patched in after, such as "at least one of `collections` or `singletons`".

That schema file is also what the VS Code integration downloads, so keeping it correct is already a goal of upstream. The editor uses it for free.

The app does not load the file at runtime. A Vite plugin, `bundleSchema()`, makes it available as the virtual module `virtual:config-schema`. A **virtual module** is a module that does not exist as a file: the plugin answers an import with generated code. `bundleSchema()` also strips everything that documents rather than validates: `title`, `description`, `markdownDescription`, `deprecated`, `deprecationMessage`. The stripped schema is 6.2 KiB compressed. With all the descriptions it is 50.5 KiB, which is more than most of the app's chunks, and every user of the CMS would pay for it though only developers open the editor. We come back to this below.

So the answer to the first question of the experiment, whether Sveltia has a machine-readable schema, is yes, and it comes from the types. Nothing needed to be written.

## How a form is built: `SchemaForm`

`schema-form.svelte` is one component that renders itself for nested objects. It takes three important props:

- `definitionName`, the name of a definition in the schema, such as `CmsConfig` or `EntryCollection`;
- `target`, the object to edit, which is part of the draft;
- `path`, the option names leading from the target to the object this form edits, for a nested form.

For each option of the definition, it asks `getSchemaInput(schema, definitions)` in `schema-input.js` what kind of input fits. The answer is a small object whose `kind` is one of:

- `string`: a text input;
- `number`: a number input, with `integer` if the schema says so;
- `boolean` and `select`: a select, with Default, `true` and `false` for a boolean, or the values of an `enum`;
- `strings`: a multi-line input, one item per line, for a list of strings;
- `object`: a form of its own, built from the referenced definition, which is how `SchemaForm` renders itself;
- `choice`: a list to choose from that also accepts an object, like `i18n`, which can be `true`, `false` or an object.

The function resolves `$ref` references to definitions, walks the alternatives of a union, and gives up (returns `undefined`) when a value can be more than one thing it cannot show. Nested forms are limited to two levels, `MAX_NESTING = 2`, which stops a definition that refers to itself.

A new option of a supported kind needs nothing else. This is the core of the experiment's bet, and it is the code path that the demonstration at the end of this post exercises.

## What the form shows: set options and Add Option

Before this experiment, a form listed every option the schema mapped, set or not. For a collection that is dozens of inputs, almost all empty. The decision after the first look at the read-only view was: show only the options the file sets, and give the rest a picker.

In `schema-form.svelte`:

```js
const isShown = ({ key, required }) => required || touched.has(key) || values[key] !== undefined;

const options = $derived(mappedOptions.filter(isShown));
const addableOptions = $derived(mappedOptions.filter((option) => !isShown(option)));
```

An option is shown when:

- it is **required**, such as the `name` of a field, so it is not reachable only through a menu;
- the object **already sets it**;
- it is in `touched`, a set of options the user has added, set or cleared in this form. The set exists so that an input does not vanish under the cursor when the user clears it.

Everything else is in the **Add Option** menu. Choosing one shows the input, empty, with the focus in it. It writes nothing to the file until a value is set. Clearing an option removes it from the file.

Each option also shows a **chip** with the name of its file when the object is built from several files, through `getOptionFiles()` in `inspect.js`. For an option set in the file `site.yml`, you see `site.yml` beside it.

## The options the forms cannot handle

An option the mapper has no input for, such as `view_filters`, a list of objects, used to disappear silently. That is a trap for an editor: you see a collection without a filter, and think it has none. The decision at the end of the first phase was to add a **fallback input**, so the editor shows the whole configuration.

The fallback is `yaml-input.svelte`, used for the `unmapped` options in `schema-form.svelte`. It is a text area that holds the option's **own source text**, as written in its file, dedented. You see what is in the file. As you type:

- `parseOptionText()` in `yaml-input.js` parses the text with `parseDocument()`. A syntax error is shown under the text area, the first line of the message, with no position.
- The draft changes only when the text is valid and differs from the current value. So half-typed text never reaches the configuration.
- The value is then checked against the schema like any other, with the validator below.
- On save, only that node is written, through the writer of the third post. Editing `view_filters` in `orders.yml` changes one file. The edited item goes from a flow map to a block, so one line becomes three, and nothing around it moves.

The limits are real. An alias to an anchor outside the typed text is an error, because a piece of text cannot resolve it. Comments you type in the area are not kept, though the comments of untouched parts are. Typing `null` removes the option. These are listed again in the last post.

## Validation: errors at their option

The editor validates what you type with the same code that the CMS uses when it loads a configuration, so the editor cannot accept something the CMS rejects. `validateConfig(rawConfig)` in `validate.js` calls `checkConfig()`, which runs the JSON schema validator (`@cfworker/json-schema`) and then the configuration parser. It returns three lists: `errors`, `warnings`, and `issues`. The new one is `issues`, which is the point of this part.

### The problem: messages with no place

The CMS reports a schema error as a sentence. The existing reporter, `reportSchemaErrors()` in `schema/errors.js`, groups the raw validator errors by the **instance path** of the value they are about, a JSON pointer such as `/collections/0/fields/2/widget`, and turns each group into one readable message. After that the path was thrown away. To show a message at its option, we need the path.

The change in `errors.js` is small: after a group becomes messages, each new message is recorded against the path.

```js
// The configuration editor shows each message at the option it's about
if (collectors.locations) {
  const { locations } = collectors;

  [...collectors.errors].slice(known).forEach((message) => {
    locations.set(message, path);
  });
}
```

`known` is how many errors there were before this group. `locations` is a `Map` from message to path, and it exists only when the caller asks for it, so the normal loading of the CMS is unchanged. `validateConfig()` returns it as `issues`, a list of `{ message, path }`. Messages from the configuration parser, not the schema, have no location, and appear only in the list when you click Save.

### Finding the option: `createIssueIndex()`

A path like `/collections/0/fields/2/widget` is a position in the draft. But the editor shows the same objects in several places, and the draft can be reordered while errors are pending. So `issues.js` does not keep paths. `createIssueIndex(root, issues)` walks each path through the draft and records the errors against the **objects**, in `WeakMap`s:

- `forOption(object, key)`: the messages about one option of an object;
- `forObject(object)`: messages about the object itself, such as a required option it lacks;
- `count(object)`: how many errors are in an object, or anywhere under it.

A path that leads to a value ends at the object that holds it and the key: an option error. A path that leads to an object is recorded as an error of the object, and as an error of the option of its parent. Every object on the way gets its count raised, so a collection knows it has three errors somewhere inside.

Because the index is by object, the same object found at several paths, which happens with YAML aliases, shows the error wherever it is used, the anchor included. Errors under an alias show at the anchor too.

### Where the errors show

- Under the option, in red, in the form. A missing required option is listed at the top of the form of its object.
- As a **count** next to a field in the field tree, and in the label of a collection in the list.
- As **Errors: N** next to the Save button.
- In the list that Save shows when you click it with errors.

`config-editor.svelte` runs the check **400 ms after the last edit**, so the validator does not run on every keystroke. The result is an `IssueIndex` put in the editor's context, `context.issues`, where any form can read it.

### Save with errors

Save stays **enabled** with errors, and explains itself when clicked. We considered disabling it. A disabled button hides the reason. A click that shows the list of errors tells you what to fix. We kept the explaining click.

## Descriptions

The bundled schema has no descriptions, and forms with no description are hard to use: `sortable_fields` and `view_groups` are names, not explanations. The decision after the design phase was to show the first sentence of each option's documentation under it, with a **More** button for the rest, and to show it beside each name in the Add Option menu.

The documentation exists: it is the JSDoc of each property, now in `description` of the full schema. The problem was only the cost.

### The measurement

Before writing anything, a small script measured the schema on its own, compressed:

- stripped, as bundled today: 6.2 KiB;
- with every `description`: 50.5 KiB;
- with the first sentence only: 18.0 KiB.

Putting 44 KiB in the main bundle for a feature only developers use was out of the question. The design chose a separate module that only the editor chunk imports. The editor chunk is already built apart from the main bundle and loaded on demand, so the text costs nothing for anyone who never opens the editor.

### How it is built

- `collectDescriptions(schema)` in `scripts/vite/schema.js` reads the full schema and returns `{ definition: { option: description } }`, leaving out what has no description.
- `bundleSchemaDescriptions()` is a Vite plugin that turns that into a virtual module, `virtual:config-schema-descriptions`, whose default export is the object.
- `descriptions.js`, in `services/config/editor/`, is the only file that imports the module. Its `getOptionDescription(definitionName, key)` turns the Markdown into plain text with `toPlainText()` (a link becomes its text, backticks are dropped), and `splitDescription()` splits it at the end of the first sentence.
- `option-description.svelte` shows the summary, and **More** or **Less** for the rest. The Add Option menu item shows the summary on one line, and keeps its accessible name as just the option name.

Splitting a sentence is a regular expression with one subtle part: the full stops of `e.g.`, `i.e.`, `etc` and `vs` must not end it.

```js
const pattern = /(?<!\b(?:e\.g|i\.e|etc|vs))[.!?](?=\s+[A-Z0-9])/g;
```

A **negative lookbehind** (`(?<!...)`) says "not right after one of these words". A **lookahead** (`(?=...)`) says "followed by a space and a capital letter or a digit".

One more trap hides in the stripping code. `stripSchemaAnnotations()` removes every `description` key of the schema. But `description` is also the **name of a configuration option** of a collection, and it appears as a key of `properties`. If the stripper removed it too, the option itself would vanish from the stripped schema. So the code has a list of keywords whose value is a map of names, `SCHEMA_MAPS = ['properties', 'definitions']`, where the keys are option names and are kept.

### The bug: the text landed in the main bundle

The first version had the module imported by the editor, and the app built. Then the main bundle was measured, as every change that touches the bundle is. It had grown by **230 KB raw**. The descriptions were in the main bundle after all.

The reason is in how the build splits chunks. The editor chunk is built separately, and any module that it shares with the main bundle is not copied: it is imported from the main bundle, so there is only one copy. The build works out the list of shared modules by looking at what the chunk imports. A virtual module has no file, and the build mistook it for a package from `node_modules`, which is always shared. So the main bundle was made to carry it.

The fix, in `scripts/vite/chunk-modules.js`: `isDataFile()` already named the files that must be bundled into each chunk that imports them rather than shared, because they hold only data, such as the locale files in YAML. The new module was added to it:

```js
const isDataFile = (file) =>
  /\.ya?ml(?:\?|$)/.test(file) || file === 'virtual:config-schema-descriptions';
```

And the plugin is registered in the chunk build too, in `scripts/vite/chunks.js`, ahead of the plugin that resolves shared modules. The lesson: after any change to what a chunk imports, **measure the main bundle**. The tests passed and the app worked with the bug.

### The sizes after the fix

- Editor chunk, raw: 74,062 B before, 306,137 B after.
- Editor chunk, gzip: 23,277 B before, 57,148 B after (+33.9 KiB, less than the 44 KiB estimated, because `markdownDescription` is not kept).
- Main bundle, raw: 2,609,475 B before, 2,609,499 B after. The 24 bytes are the two new strings, More and Less.

The text is in the chunk file itself, not a second request. A separate JSON file loaded after the editor is possible, if +34 KiB ever matters. That is an open choice listed in the last post.

## The demonstration: an option added on purpose

The bet was: **a new option appears with no editor code.** One commit on the experiment branch tests it. It changes one file, the types: it adds a `show_word_count` boolean to the `EntryCollection` typedef, with a description:

```js
 * @property {boolean} [show_word_count] DEMONSTRATION, not a real option: whether to show the
 * number of words of an entry in the collection's entry list. Added only to show that the
 * configuration editor offers a new option from its type, with no editor code changed. Default:
 * `false`.
```

The commit is named `DEMONSTRATION (revert me)`. After `pnpm build`, which regenerates the declarations and the schema:

- `show_word_count` is in the Add Option menu of any collection, with its description beside the name;
- once added, the form shows a Default, `true`, `false` select and the description under it;
- the schema that validates the file now knows it too, so it needs no validation code either.

No component, no service, no locale and no test was changed for that. The only thing needed was the type.

The commit right after it reverts it, because the option is fake: the branch doesn't ship it. To see it again, check out the demonstration commit, or revert the revert, and build.

### What it proves, and what it does not

It proves the chain works end to end for a simple option: the JSDoc, `tsc`, the generator, the schema, `getSchemaInput()`, the form, the description chunk and the validator. The editor does not list options anywhere by hand.

It does not prove that every kind of option will work. A new option whose type is a list of objects gets the YAML fallback, not a form. A new kind of type that `getSchemaInput()` has no rule for goes to the fallback too. And the option does nothing in the CMS, since nothing reads it. That is why it is marked as not real, and why it should be reverted before anything is shared: it is a fake option in the public types and in the published schema.

## The files changed

- `scripts/vite/schema.js`, `scripts/vite/chunk-modules.js`, `scripts/vite/chunks.js` and `vite.config.js`: the descriptions module and its registration.
- `src/lib/services/config/editor/descriptions.js` (new), `issues.js` (new), `yaml-input.js` (new), `validate.js`, and `schema/errors.js`.
- `src/lib/components/admin/config-editor/schema-form.svelte` (the set options, Add Option, errors, fallback), `option-description.svelte` (new), `yaml-input.svelte` (new), `file-chips.svelte` (new), and `config-editor.svelte` (the 400 ms check and the context).
- `src/lib/locales/en-US.yaml` and `ja.yaml`: the new strings. The other languages fall back to English.
- `src/lib/types/public.js`: the demonstration only.

## Decisions and rejected options

- **Descriptions: full text in a lazy module.** The alternatives were first sentences only (+12 KiB instead of +34), or none. Full text costs more, and it was the explicit choice, so that **More** has something to show.
- **In the chunk file, not a second file.** One request, no loading state. A second file is possible later.
- **Show a first sentence.** A guess that held up in a spike, though some first sentences are too short to help and some options have no description.
- **Set options plus a menu,** not all options. Dozens of empty inputs hide the few that matter.
- **Errors by object, not by path.** Paths change when the list is reordered, and the same object can be at several paths.
- **A debounce of 400 ms,** not a check per keystroke, so typing stays smooth in a large configuration.
- **A text area for what the forms cannot map,** not a new form per type. A text area covers every shape the schema can describe, and the validator still checks it.

## Limits

- Descriptions are plain text. Links and code formatting of the Markdown are removed.
- The new strings, More and Less, exist in English and Japanese only. Other languages show English.
- An option whose type is a choice that holds an object shows its error twice, under it and in its nested form.
- The check of the parser covers only what needs no repository folders. Some checks of the root directory are left out.
- Only developers open this editor, so the size of the chunk (+34 KiB gzip) matters less than the size of the main bundle, which was kept.

## Tests

- Unit tests: `descriptions.test.js` (seven cases: plain text, the split, the abbreviations), `issues.test.js`, `yaml-input.test.js`, `validate.test.js`, and the cases of `schema-input.test.js`.
- Component tests of the folder `config-editor/`: the form with set options, the menu, the errors, the fallback input, and the editor as a whole, with the real schema and the real validator. A test types into the fallback and checks that the text is kept.
- An end-to-end test, "flags an invalid value at its option and blocks saving until it's fixed". It types an invalid value, sees the error at the option and the failed Save, fixes it, and saves.

The next post, Reorganizing across files, is about adding, removing and moving collections between the files.
