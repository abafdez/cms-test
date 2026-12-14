<script>
	let { data } = $props();
</script>

<main class="prose">
	<h1>Posts</h1>
	<ul>
		{#each data.posts as post (post.slug)}
			<li><a href="/posts/{post.slug}">{post.title}</a> <small>{post.date}</small></li>
		{/each}
	</ul>
	<h2>Showcase</h2>
	<nav class="collections">
		<ul>
			{#each data.collections as collection (collection.name)}
				<li>
					<a href="/{collection.name}/">{collection.label}</a>
					{collection.description}
					<small>{collection.count}</small>
				</li>
			{/each}
		</ul>
	</nav>
</main>
