// The showcase collections in each language: which pages a language has, and where an entry's
// translations are. The pages in src/pages (English) and src/pages/es (Spanish) take their paths
// from here, and src/components/CollectionView.astro and EntryView.astro draw them.
import {
	defaultLocale,
	inView,
	isIndex,
	showcase,
	translate
} from '@cms-test/shared/collections.js';
import { getRelativeLocaleUrl } from 'astro:i18n';
import { getCollection } from 'astro:content';

/** @typedef {import('@cms-test/shared/collections.js').ShowcaseCollection} ShowcaseCollection */
/** @typedef {import('@cms-test/shared/collections.js').TranslatedEntry<any>} TranslatedEntry */

/**
 * A page's address in a language: `/es/blog/` for `('es', 'blog/')`, `/blog/` in English.
 * @param {string} locale
 * @param {string} path Without the leading slash, with the trailing one.
 */
export const localeUrl = (locale, path = '') => getRelativeLocaleUrl(locale, path);

/**
 * The collections a language has pages for: every one in the default language, the translated
 * ones in the others.
 * @param {string} locale
 */
export const collectionsIn = (locale) =>
	showcase.filter((collection) => locale === defaultLocale || collection.i18n);

/**
 * A collection's entries, grouped with their translations, in the filtered view if it has one.
 * @param {ShowcaseCollection} collection
 * @returns {Promise<TranslatedEntry[]>}
 */
export async function entriesOf(collection) {
	const files = await getCollection(/** @type {any} */ (collection.source ?? collection.name));
	return translate(
		collection,
		files.filter((file) => inView(collection, file.data))
	);
}

/**
 * Where an entry's page is in each language it has.
 * @param {ShowcaseCollection} collection
 * @param {TranslatedEntry} entry
 * @returns {Record<string, string>}
 */
export function entryUrls(collection, entry) {
	const path = isIndex(entry.key) ? `${collection.name}/` : `${collection.name}/${entry.key}/`;
	return Object.fromEntries(
		Object.keys(entry.translations).map((locale) => [locale, localeUrl(locale, path)])
	);
}

/**
 * The collection pages of a language, for `getStaticPaths`.
 * @param {string} locale
 */
export const collectionPaths = (locale) =>
	collectionsIn(locale).map((collection) => ({
		params: { collection: collection.name },
		props: { collection, locale }
	}));

/**
 * The entry pages of a language, for `getStaticPaths`: the entries it has a translation of. An
 * index file is on the collection's page instead.
 * @param {string} locale
 */
export async function entryPaths(locale) {
	const paths = [];
	for (const collection of collectionsIn(locale)) {
		for (const entry of await entriesOf(collection)) {
			if (isIndex(entry.key) || !entry.translations[locale]) continue;
			paths.push({
				params: { collection: collection.name, id: entry.key },
				props: { collection, locale, entry }
			});
		}
	}
	return paths;
}
