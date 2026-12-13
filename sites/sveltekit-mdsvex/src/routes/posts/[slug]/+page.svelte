<script>
	import Blocks from '#lib/Blocks.svelte';

	let { data } = $props();
</script>

<article class="prose">
	<p class="date">{data.post.date}</p>
	<h1>{data.post.title}</h1>
	<data.body />
	<Blocks blocks={data.post.blocks} />
</article>
