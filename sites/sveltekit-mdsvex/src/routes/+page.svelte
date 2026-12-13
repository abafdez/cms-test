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
</main>
