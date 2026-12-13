import svelte from '@astrojs/svelte';
import { defineConfig } from 'astro/config';

// Astro with Svelte components. The posts come from ../../content (src/content.config.js), and
// public/ holds the CMS (admin/) and the shared uploads (a symlink).
export default defineConfig({
	integrations: [svelte()],
	server: { port: 5303 },
	// Fail if the port is taken, rather than move to another one the CMS's site_url doesn't know.
	vite: { server: { strictPort: true } }
});
