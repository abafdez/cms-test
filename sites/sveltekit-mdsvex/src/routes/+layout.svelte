<script>
	import '@cms-test/shared/site.css';

	let { children } = $props();
</script>

<svelte:head><title>Kitchen sink · SvelteKit + mdsvex</title></svelte:head>

<header class="site">
	<a href="/">SvelteKit + mdsvex</a>
	<a href="/admin/index.html" data-sveltekit-reload>CMS</a>
</header>
{@render children()}
