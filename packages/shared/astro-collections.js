// The showcase collections as Astro content collections, for both Astro kitchen sinks. It takes
// Astro's `glob` and `file` loaders, so this package depends on neither. No schemas: the pages
// show each entry as data, whatever its fields.
import { contentPattern, entryId, numberItems, showcase } from './collections.js';

/**
 * @param {{ glob: typeof import('astro/loaders').glob, file: typeof import('astro/loaders').file }} loaders
 * @param {string} content The content folder, relative to the site.
 */
export function showcaseLoaders({ glob, file }, content) {
	return Object.fromEntries(
		showcase
			.filter((collection) => !collection.source)
			.map((collection) => [
				collection.name,
				collection.file
					? file(`${content}/${collection.file}`, {
							parser: (text) => numberItems(JSON.parse(text))
						})
					: glob({
							pattern: contentPattern,
							base: `${content}/${collection.dir}`,
							generateId: ({ entry }) => entryId(entry)
						})
			])
	);
}
