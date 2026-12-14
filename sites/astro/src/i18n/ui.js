// The site's own words, in each language, the way Astro's i18n recipe keeps them: a dictionary per
// language, and the default language's word when a translation is missing. The content's words
// come from the CMS; these are the page's frame around them.
import { defaultLocale } from '@cms-test/shared/collections.js';

/** @type {Record<string, Record<string, string>>} */
export const ui = {
	en: {
		'lang.name': 'English',
		cms: 'CMS',
		posts: 'Posts',
		showcase: 'Showcase',
		entries: 'Entries',
		yes: 'Yes',
		no: 'No',
		none: '(none)',
		'only.default': 'in English',
		'also.in': 'Also in',
		'rest.default': 'The rest of the showcase is in English only.'
	},
	es: {
		'lang.name': 'Español',
		posts: 'Artículos',
		showcase: 'Escaparate',
		entries: 'Entradas',
		yes: 'Sí',
		no: 'No',
		none: '(ninguno)',
		'only.default': 'en inglés',
		'also.in': 'También en',
		'rest.default': 'El resto del escaparate está solo en inglés.',
		'blog.label': 'Blog',
		'blog.description': 'Noticias, un archivo Markdown por idioma.',
		'authors.label': 'Autores',
		'authors.description': 'Todos los idiomas en un solo archivo YAML.',
		'faq.label': 'Preguntas frecuentes',
		'faq.description': 'Un array JSON, con todos los idiomas en cada elemento.',
		'pages.label': 'Páginas',
		'pages.description': 'Una colección de archivos, traducida por carpetas.',
		'strings.label': 'Textos de la interfaz',
		'strings.description': 'Un singleton, un archivo por idioma.'
	}
};

/**
 * The words of one language.
 * @param {string | undefined} locale
 */
export function useTranslations(locale = defaultLocale) {
	/** @param {string} key @param {string} [fallback] Used when no language has the key. */
	return (key, fallback) => ui[locale]?.[key] ?? ui[defaultLocale][key] ?? fallback ?? key;
}

/**
 * A showcase collection's label and description in one language: the dictionary's, or the shared
 * list's English ones.
 * @param {import('@cms-test/shared/collections.js').ShowcaseCollection} collection
 * @param {string | undefined} locale
 */
export function collectionText(collection, locale) {
	const t = useTranslations(locale);
	return {
		label: t(`${collection.name}.label`, collection.label),
		description: t(`${collection.name}.description`, collection.description)
	};
}
