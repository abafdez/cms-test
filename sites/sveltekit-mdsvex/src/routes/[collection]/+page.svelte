<script>
	import Data from '@cms-test/shared/Data.svelte';
	import Markdown from 'mdsvex/Markdown.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.collection.label} · Kitchen sink · SvelteKit + mdsvex</title>
</svelte:head>

<main class="prose">
	<h1>{data.index?.title ?? data.collection.label}</h1>
	<p>{data.collection.description}</p>
	{#if data.index}
		<section class="index">
			<p class="date">{data.index.id}</p>
			<Data value={data.index.data} />
			{#if data.body}
				<section class="body"><data.body /></section>
			{:else if data.index.markdown}
				<section class="body"><Markdown source={data.index.markdown} /></section>
			{/if}
		</section>
	{/if}
	<h2>Entries</h2>
	<ul class="entries">
		{#each data.entries as entry (entry.id)}
			<li>
				<a href="/{data.collection.name}/{entry.id}/">{entry.title}</a>
				<small>{entry.id}</small>
			</li>
		{/each}
	</ul>
</main>
