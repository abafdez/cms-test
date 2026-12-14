<!-- Any value from an entry, shown as it is: objects as definition lists, lists as lists, web
     addresses as links (a path on this site is text: it may not exist here). The same for every
     collection, so it shows what Sveltia saved, not what a page would make of it. -->
<script>
	import Data from './Data.svelte';

	/** @type {{ value: unknown }} */
	let { value } = $props();

	const isLink = (/** @type {unknown} */ v) => typeof v === 'string' && /^https?:\/\/\S+$/.test(v);
	const isDate = (/** @type {unknown} */ v) => v instanceof Date;
	const isObject = (/** @type {unknown} */ v) =>
		typeof v === 'object' && v !== null && !Array.isArray(v) && !isDate(v);
</script>

{#if value === null || value === undefined || value === ''}
	<span class="empty">—</span>
{:else if typeof value === 'boolean'}
	{value ? 'Yes' : 'No'}
{:else if isDate(value)}
	<time>{/** @type {Date} */ (value).toISOString()}</time>
{:else if isLink(value)}
	<a href={String(value)}>{value}</a>
{:else if Array.isArray(value)}
	{#if value.length}
		<ol class="data-list">
			{#each value as item, i (i)}
				<li><Data value={item} /></li>
			{/each}
		</ol>
	{:else}
		<span class="empty">(none)</span>
	{/if}
{:else if isObject(value)}
	<dl class="data">
		{#each Object.entries(/** @type {object} */ (value)) as [key, item] (key)}
			<dt>{key}</dt>
			<dd><Data value={item} /></dd>
		{/each}
	</dl>
{:else}
	<span class="text">{String(value)}</span>
{/if}
