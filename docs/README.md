# Docs

Concepts and experiments for Sveltia CMS, tried in the kitchen sinks of this repository. A
concept is a design we're thinking through, usually something to propose upstream. An experiment
is one question, measured in the kitchen sinks, with what we found.

## Concepts

- [Field layout in the entry editor](field-layout/spike.md): putting fields side by side (Title,
  Date and Published on one line), what other CMSes do, and a backwards-compatible proposal for
  Sveltia. Its [references](field-layout/references.md) collect the threads and UX reading.
- [Blocks](field-layout/blocks.md): components in the body or in the front matter, how far Sveltia
  goes unchanged, and that blocks should be reorderable.

## Guidelines

- [Guidelines](guidelines/README.md): how we configure Sveltia CMS and build the sites around it,
  from the official documentation and what we measured: configuration, content model, data
  output, sites and testing.

## Showcase

- [The showcase collections](showcase.md): collections that use every option Sveltia ships, which
  file shows which feature, what isn't covered, and the bugs found on the way.

## Experiments

- [Directives in a shared body](experiments/directives.md): one directive syntax for SvelteKit +
  mdsvex and Astro? (Open.)
- [A configuration editor](experiments/config-editor.md): editing Sveltia’s config inside the CMS,
  across several files, keeping comments and formatting? (Open.)

## Writing one

One file per concept or experiment. Start with the question and its status (open, settled,
dropped), date what you measured and with which versions, and link the kitchen sink or branch
where it can be seen. Screenshots go in an `images/` folder next to the file.
