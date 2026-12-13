import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		// The shared posts (../../content/posts/*.md) are compiled into Svelte components, so a
		// post's body is Svelte: `{` starts an expression, and a line that is only ::name is a
		// directive that needs a component. See docs/experiments/directives.md.
		mdsvex({
			extensions: ['.md'],
			// No template: the post page draws the title, the date and the blocks around the body.
			select_template: () => false
		}),
		// Static, so `pnpm build` prerenders every post: a post mdsvex can't compile fails it.
		// content/ is outside this site; Vite already allows the workspace root (cms-test).
		sveltekit({ adapter: adapter() })
	]
});
