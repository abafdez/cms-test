<!-- The frontmatter's blocks, in their order, as Svelte: the shared YouTube card, and a text
     block's markdown rendered with marked. Server-rendered only (no client: directive), so no
     JavaScript reaches the page. The schema has already checked the blocks. -->
<script>
	import YouTube from '@cms-test/shared/YouTube.svelte';
	import { marked } from 'marked';

	/** @type {{ blocks: import('astro:content').CollectionEntry<'posts'>['data']['blocks'] }} */
	let { blocks } = $props();
</script>

{#each blocks as block, i (i)}
	{#if block.type === 'text'}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own content, from the CMS -->
		{@html marked.parse(block.body, { async: false })}
	{:else}
		<YouTube {...block} />
	{/if}
{/each}
