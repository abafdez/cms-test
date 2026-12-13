// The shared posts, read by mdsvex: each file is a Svelte component (its body) with its
// frontmatter as `metadata`. Paths are from this file: src/lib → the repository root.

/**
 * @typedef {{ type: string } & Record<string, unknown>} Block
 * @typedef {{ slug: string, title: string, date: string, blocks: Block[] }} PostMeta
 */

const metadata = import.meta.glob('../../../../content/posts/*.md', {
	query: '?metadata',
	import: 'metadata',
	eager: true
});
const components = import.meta.glob('../../../../content/posts/*.md');

/** @param {string} path */
const slugOf = (path) => path.split('/').pop()?.replace(/\.md$/, '') ?? path;

/** @type {PostMeta[]} Newest first. */
export const posts = Object.entries(metadata)
	.map(([path, meta]) => {
		const data = /** @type {Record<string, unknown>} */ (meta ?? {});
		return {
			slug: slugOf(path),
			title: String(data.title ?? slugOf(path)),
			date: String(data.date ?? ''),
			blocks: Array.isArray(data.blocks) ? /** @type {Block[]} */ (data.blocks) : []
		};
	})
	.sort((a, b) => b.date.localeCompare(a.date));

/**
 * A post's body as a component, loaded when its page is.
 * @param {string} slug
 * @returns {Promise<import('svelte').Component> | undefined}
 */
export function loadBody(slug) {
	const entry = Object.entries(components).find(([path]) => slugOf(path) === slug);
	return entry?.[1]().then(
		(module) => /** @type {{ default: import('svelte').Component }} */ (module).default
	);
}
