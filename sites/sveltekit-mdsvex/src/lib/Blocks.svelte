<!-- The frontmatter's blocks, in their order: `text` as markdown (mdsvex's runtime renderer,
     no compile), `yt` as the shared YouTube card. A type this site doesn't know is shown as
     such, so a new type in cms/config.yml is noticed here. -->
<script>
	import YouTube from '@cms-test/shared/YouTube.svelte';
	import Markdown from 'mdsvex/Markdown.svelte';

	/** @type {{ blocks: import('./posts.js').Block[] }} */
	let { blocks } = $props();

	/** @param {unknown} value */
	const text = (value) => (typeof value === 'string' ? value : '');
</script>

{#each blocks as block, i (i)}
	{#if block.type === 'text'}
		<Markdown source={text(block.body)} />
	{:else if block.type === 'yt'}
		<YouTube
			src={text(block.src)}
			title={text(block.title)}
			thumbnail={text(block.thumbnail) || undefined}
			caption={text(block.caption) || undefined}
		/>
	{:else}
		<p class="block-error" role="alert">Block {i + 1}: this site has no "{block.type}" block</p>
	{/if}
{/each}
