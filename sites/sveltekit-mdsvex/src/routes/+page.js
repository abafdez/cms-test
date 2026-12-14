import { posts } from '#lib/posts.js';
import { entriesOf } from '#lib/showcase.js';
import { showcase } from '@cms-test/shared/collections.js';

export function load() {
	const collections = showcase.map(({ name, label, description }, i) => ({
		name,
		label,
		description,
		count: entriesOf(showcase[i]).length
	}));
	return { posts, collections };
}
