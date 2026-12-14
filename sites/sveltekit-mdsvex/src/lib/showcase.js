// The showcase collections (packages/shared/collections.js), read with Vite's glob imports. Paths
// are from this file: src/lib → the repository root.
//
// - Markdown with YAML front matter goes through mdsvex, like the posts: `metadata` for its front
//   matter, a Svelte component for its body.
// - The releases have TOML front matter, which mdsvex can't read next to YAML (it takes one
//   format per configuration): they're read raw and split here.
// - YAML and TOML files are read raw and parsed here; JSON, Vite reads itself.
import {
	entryId,
	entryTitle,
	inView,
	numberItems,
	showcase
} from '@cms-test/shared/collections.js';
import { parse as parseToml } from 'smol-toml';
import { parse as parseYaml } from 'yaml';

/**
 * @typedef {import('@cms-test/shared/collections.js').ShowcaseCollection} ShowcaseCollection
 * @typedef {object} Entry
 * @property {string} id
 * @property {string} title
 * @property {Record<string, any>} data What the file holds, as saved.
 * @property {() => Promise<unknown>} [component] Its Markdown body, compiled by mdsvex.
 * @property {string} [markdown] Its Markdown body, as text.
 */

const root = '../../../../content/';

const metadata = import.meta.glob(
	[
		'../../../../content/**/*.md',
		'!../../../../content/posts/**',
		'!../../../../content/releases/**'
	],
	{ query: '?metadata', import: 'metadata', eager: true }
);
const components = import.meta.glob([
	'../../../../content/**/*.md',
	'!../../../../content/posts/**',
	'!../../../../content/releases/**'
]);
const raw = import.meta.glob(
	['../../../../content/**/*.{yml,toml}', '../../../../content/releases/*.md'],
	{ query: '?raw', import: 'default', eager: true }
);
const json = import.meta.glob('../../../../content/**/*.json', { import: 'default', eager: true });

/**
 * A file read raw: its data, and its body for Markdown with TOML front matter.
 * @param {string} path
 * @param {string} text
 * @returns {{ data: Record<string, any>, markdown?: string }}
 */
function parseRaw(path, text) {
	if (path.endsWith('.toml')) return { data: parseToml(text) };
	if (path.endsWith('.md')) {
		const [, front = '', markdown = ''] =
			text.match(/^\+\+\+\n([\s\S]*?)\n\+\+\+\n?([\s\S]*)$/) ?? [];
		return { data: parseToml(front), markdown };
	}
	return { data: parseYaml(text) ?? {} };
}

/**
 * @param {string} name
 * @returns {ShowcaseCollection | undefined}
 */
export const findCollection = (name) => showcase.find((collection) => collection.name === name);

/**
 * A collection's entries, in the order of their ids.
 * @param {ShowcaseCollection} collection
 * @returns {Entry[]}
 */
export function entriesOf(collection) {
	if (collection.source) {
		const source = findCollection(collection.source);
		return source ? entriesOf(source).filter((entry) => inView(collection, entry.data)) : [];
	}

	if (collection.file) {
		const items = /** @type {unknown[]} */ (json[root + collection.file] ?? []);
		return numberItems(items).map(({ id, ...data }) => ({ id, title: entryTitle(data, id), data }));
	}

	const prefix = `${root}${collection.dir}/`;
	/** @type {Entry[]} */
	const entries = [];
	/** @param {string} path */
	const idOf = (path) => entryId(path.slice(prefix.length));

	for (const [path, data] of Object.entries(metadata)) {
		if (!path.startsWith(prefix)) continue;
		const id = idOf(path);
		const meta = /** @type {Record<string, any>} */ (data ?? {});
		entries.push({ id, title: entryTitle(meta, id), data: meta, component: components[path] });
	}
	for (const [path, text] of Object.entries(raw)) {
		if (!path.startsWith(prefix)) continue;
		const id = idOf(path);
		const { data, markdown } = parseRaw(path, /** @type {string} */ (text));
		entries.push({ id, title: entryTitle(data, id), data, markdown });
	}
	for (const [path, data] of Object.entries(json)) {
		if (!path.startsWith(prefix)) continue;
		const id = idOf(path);
		const value = /** @type {Record<string, any>} */ (data);
		entries.push({ id, title: entryTitle(value, id), data: value });
	}

	return entries.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
}
