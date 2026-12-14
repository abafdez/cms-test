// A showcase collection: its own page, if it has an index file (docs/index.md, events/_index.toml),
// then its entries, each linked to its page.
import { error } from '@sveltejs/kit';
import { entriesOf, findCollection } from '#lib/showcase.js';
import { isIndex, showcase } from '@cms-test/shared/collections.js';

// Folder URLs (/docs/getting-started/), so the relative links in Markdown bodies resolve the way
// they do on a static host.
export const trailingSlash = 'always';

export function entries() {
	return showcase.map(({ name }) => ({ collection: name }));
}

export async function load({ params }) {
	const collection = findCollection(params.collection);
	if (!collection) error(404, 'No such collection');
	const all = entriesOf(collection);
	const index = all.find(({ id }) => isIndex(id));
	const body = index?.component
		? /** @type {{ default: import('svelte').Component }} */ (await index.component()).default
		: undefined;
	return {
		collection,
		index: index && {
			id: index.id,
			title: index.title,
			data: index.data,
			markdown: index.markdown
		},
		body,
		entries: all.filter((entry) => entry !== index).map(({ id, title }) => ({ id, title }))
	};
}
