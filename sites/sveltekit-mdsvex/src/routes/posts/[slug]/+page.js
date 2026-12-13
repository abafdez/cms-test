import { error } from '@sveltejs/kit';
import { loadBody, posts } from '#lib/posts.js';

export function entries() {
	return posts.map(({ slug }) => ({ slug }));
}

export async function load({ params }) {
	const post = posts.find(({ slug }) => slug === params.slug);
	const body = await loadBody(params.slug);
	if (!post || !body) error(404, 'No such post');
	return { post, body };
}
