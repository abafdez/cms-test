// The showcase collections (cms/showcase/), as the sites list and route them: where each one's
// files are, and how an entry gets its id and its title. The sites render every entry the same
// way, as data; nothing here knows a collection's fields.

/**
 * @typedef {object} ShowcaseCollection
 * @property {string} name The URL segment, the same as the collection's name in the CMS.
 * @property {string} label
 * @property {string} description
 * @property {string} [dir] Its folder under content/, for a folder of files.
 * @property {string} [file] Its file under content/, for a collection kept in one JSON array.
 * @property {string} [source] Another collection whose entries it shows, filtered.
 * @property {{ field: string, value: unknown }} [filter] Which of them, like the CMS's `filter`.
 * @property {'files' | 'folders' | 'single'} [i18n] How its translations are stored, if it has
 *   any: a file per language (`hello.es.md`), a folder per language (`es/hello.md`), or every
 *   language in one file (`{ en: {…}, es: {…} }`). The CMS's `structure`, as the files show it.
 */

/** @type {ShowcaseCollection[]} In the CMS's order. */
export const showcase = [
	{
		name: 'blog',
		label: 'Blog',
		description: 'News, one Markdown file per language.',
		dir: 'blog',
		i18n: 'files'
	},
	{
		name: 'authors',
		label: 'Authors',
		description: 'Every language in one YAML file.',
		dir: 'authors',
		i18n: 'single'
	},
	{
		name: 'taxonomy',
		label: 'Taxonomy',
		description: 'A file collection: the blog categories.',
		dir: 'taxonomy'
	},
	{
		name: 'products',
		label: 'Products',
		description: 'One JSON file per product.',
		dir: 'store/products'
	},
	{
		name: 'featured_products',
		label: 'Featured products',
		description: 'The products marked Featured.',
		source: 'products',
		filter: { field: 'featured', value: true }
	},
	{
		name: 'product_categories',
		label: 'Product categories',
		description: 'Every category in one JSON array.',
		file: 'store/categories.json'
	},
	{
		name: 'orders',
		label: 'Orders',
		description: 'Numbered, with computed totals.',
		dir: 'store/orders'
	},
	{ name: 'docs', label: 'Docs', description: 'A folder tree of index.md pages.', dir: 'docs' },
	{ name: 'releases', label: 'Releases', description: 'TOML front matter.', dir: 'releases' },
	{
		name: 'faq',
		label: 'FAQ',
		description: 'One JSON array, every language in each item.',
		file: 'faq.json',
		i18n: 'single'
	},
	{ name: 'events', label: 'Events', description: 'TOML files, with maps.', dir: 'events' },
	{ name: 'recipes', label: 'Recipes', description: 'Page bundles.', dir: 'recipes' },
	{
		name: 'pages',
		label: 'Pages',
		description: 'A file collection, translated by folder.',
		dir: 'pages',
		i18n: 'folders'
	},
	{ name: 'fields', label: 'Field gallery', description: 'Every field type.', dir: 'fields' },
	{ name: 'settings', label: 'Site settings', description: 'Singletons.', dir: 'settings' },
	{
		name: 'strings',
		label: 'Interface strings',
		description: 'A singleton, one file per language.',
		dir: 'i18n',
		i18n: 'folders'
	}
];

/** The files a folder collection is made of: content, not its images. */
export const contentPattern = '**/*.{md,yml,json,toml}';

/**
 * An entry's id: its path in the collection's folder, without the extension, and without a final
 * `/index` (docs and recipes keep each entry in a folder of its own). `docs/index.md` stays `index`.
 * @param {string} path Relative to the collection's folder.
 */
export const entryId = (path) =>
	path.replace(/\.(md|ya?ml|json|toml)$/, '').replace(/\/index$/, '');

/**
 * Whether an entry is the collection's own page: an index file at the root of its folder, like
 * docs/index.md, or Hugo's `_index` (the events). Its page is the collection's page, so its
 * relative links resolve from there.
 * @param {string} id
 */
export const isIndex = (id) => id === 'index' || id === '_index';

/**
 * Number the items of a single-file collection from 1, the way Sveltia does: the position is
 * their slug.
 * @param {unknown[]} items
 */
export const numberItems = (items) =>
	items.map((item, i) => ({ .../** @type {object} */ (item), id: String(i + 1) }));

const titleKeys = ['title', 'name', 'question', 'version', 'label', 'language'];

/**
 * What to call an entry: its first title-like field, looked up in the default language too, for
 * an entry that keeps every language in one file.
 * @param {Record<string, any>} data
 * @param {string} id
 * @returns {string}
 */
export function entryTitle(data, id) {
	for (const source of [data, data?.en]) {
		const key = titleKeys.find((k) => typeof source?.[k] === 'string' && source[k]);
		if (key) return source[key];
	}
	return id;
}

/**
 * Whether an entry is in a collection's filtered view.
 * @param {ShowcaseCollection} collection
 * @param {Record<string, any>} data
 */
export const inView = (collection, data) =>
	!collection.filter || data?.[collection.filter.field] === collection.filter.value;

/** The content languages, as in `cms/showcase/i18n.yml`. The first is the default. */
export const locales = ['en', 'es'];
export const defaultLocale = locales[0];

/**
 * @template {{ id: string, data: any }} E
 * @typedef {object} Translation
 * @property {E} entry The file it comes from, as the site loaded it.
 * @property {Record<string, any>} data Its fields in this language.
 */

/**
 * @template {{ id: string, data: any }} E
 * @typedef {object} TranslatedEntry
 * @property {string} key Its id without the language: the same for every translation.
 * @property {Record<string, Translation<E>>} translations By language; the ones it has.
 */

const code = locales.join('|');
const inFileName = new RegExp(`^(?<key>.+)\\.(?<locale>${code})$`);
const inFolder = new RegExp(`^(?<locale>${code})(?:/(?<key>.+))?$`);

/**
 * Group a collection's entries by what they translate. A file or a folder per language gives one
 * entry per language: `2026/hello.en` and `2026/hello.es` become `2026/hello`. A file that holds
 * every language is split: Sveltia keeps the fields that aren't translated in the default
 * language only, so each translation starts from those. A file with no language in its path (the
 * contact page) is in the default language only. A singleton kept as a file per language (the
 * interface strings) has nothing else in its id, so its key is `index`: it's the collection's page.
 * @template {{ id: string, data: any }} E
 * @param {ShowcaseCollection} collection
 * @param {E[]} entries
 * @returns {TranslatedEntry<E>[]}
 */
export function translate(collection, entries) {
	/** @type {Map<string, TranslatedEntry<E>>} */
	const byKey = new Map();
	/** @type {(key: string, locale: string, entry: E, data: Record<string, any>) => void} */
	const add = (key, locale, entry, data) => {
		if (!byKey.has(key)) byKey.set(key, { key, translations: {} });
		/** @type {TranslatedEntry<E>} */ (byKey.get(key)).translations[locale] = { entry, data };
	};

	for (const entry of entries) {
		if (collection.i18n === 'single') {
			const { id: _, ...languages } = entry.data;
			for (const locale of locales) {
				if (!languages[locale]) continue;
				add(entry.id, locale, entry, { ...languages[defaultLocale], ...languages[locale] });
			}
			continue;
		}
		const match =
			collection.i18n === 'files'
				? entry.id.match(inFileName)
				: collection.i18n === 'folders'
					? entry.id.match(inFolder)
					: null;
		if (match?.groups) add(match.groups.key ?? 'index', match.groups.locale, entry, entry.data);
		else add(entry.id, defaultLocale, entry, entry.data);
	}

	return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key, 'en', { numeric: true }));
}
