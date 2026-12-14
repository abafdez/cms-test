// A showcase entry: its data as saved, then its Markdown body, if it has one. A collection's
// index file is on the collection's page instead.
import { error } from '@sveltejs/kit';
import { entriesOf, findCollection } from '#lib/showcase.js';
import { isIndex, showcase } from '@cms-test/shared/collections.js';

// Folder URLs (/docs/getting-started/), so the relative links in Markdown bodies resolve the way
// they do on a static host.
export const trailingSlash = 'always';

export function entries() {
	return showcase.flatMap((collection) =>
		entriesOf(collection)
			.filter(({ id }) => !isIndex(id))
			.map(({ id }) => ({ collection: collection.name, id }))
	);
}

export async function load({ params }) {
	const collection = findCollection(params.collection);
	// A rest parameter keeps the trailing slash of a folder URL: `getting-started/installation/`.
	const wanted = params.id.replace(/\/$/, '');
	const entry = collection && entriesOf(collection).find(({ id }) => id === wanted && !isIndex(id));
	if (!collection || !entry) error(404, 'No such entry');
	const body = entry.component
		? /** @type {{ default: import('svelte').Component }} */ (await entry.component()).default
		: undefined;
	return {
		collection,
		entry: { id: entry.id, title: entry.title, data: entry.data, markdown: entry.markdown },
		body
	};
}
