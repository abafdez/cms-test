<script>
	import Data from '@cms-test/shared/Data.svelte';
	import Markdown from 'mdsvex/Markdown.svelte';

	let { data } = $props();
</script>

<svelte:head><title>{data.entry.title} · Kitchen sink · SvelteKit + mdsvex</title></svelte:head>

<article class="prose">
	<p class="date">
		<a href="/{data.collection.name}/">{data.collection.label}</a> · {data.entry.id}
	</p>
	<h1>{data.entry.title}</h1>
	<Data value={data.entry.data} />
	{#if data.body}
		<section class="body"><data.body /></section>
	{:else if data.entry.markdown}
		<section class="body"><Markdown source={data.entry.markdown} /></section>
	{/if}
</article>
