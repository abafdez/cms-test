import { defineConfig } from 'astro/config';

// Astro with no UI framework. The posts come from ../../content (src/content.config.js), and
// public/ holds the CMS (admin/) and the shared uploads (a symlink).
export default defineConfig({
	server: { port: 5302 },
	// The showcase's languages (packages/shared/collections.js): English at the root, Spanish under
	// /es/. The pages are in src/pages and src/pages/es.
	i18n: {
		locales: ['en', 'es'],
		defaultLocale: 'en',
		routing: { prefixDefaultLocale: false }
	},
	// Fail if the port is taken, rather than move to another one the CMS's site_url doesn't know.
	vite: { server: { strictPort: true } }
});
