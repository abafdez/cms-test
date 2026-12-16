<script>
	import '@cms-test/shared/site.css';
	import { page } from '$app/state';
	import { renderOf } from '#lib/render.js';

	let { children } = $props();

	$effect(() => {
		document.documentElement.dataset.render = renderOf(page.route.id);
	});
</script>

<svelte:head><title>Kitchen sink · SvelteKit + mdsvex</title></svelte:head>

<header class="site">
	<a href="/">SvelteKit + mdsvex</a>
	<a href="/admin/index.html" data-sveltekit-reload>CMS</a>
</header>
{@render children()}
