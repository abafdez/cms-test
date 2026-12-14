// The shared content (../../content) as content collections: the posts, checked against the
// schema both Astro kitchen sinks share (packages/shared/post-schema.js), and the showcase
// collections, shown as data (packages/shared/astro-collections.js).
import { showcaseLoaders } from '@cms-test/shared/astro-collections.js';
import { postSchema } from '@cms-test/shared/post-schema.js';
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
	loader: glob({ pattern: '*.md', base: '../../content/posts' }),
	schema: postSchema(z)
});

const showcase = Object.fromEntries(
	Object.entries(showcaseLoaders({ glob, file }, '../../content')).map(([name, loader]) => [
		name,
		defineCollection({ loader })
	])
);

export const collections = { posts, ...showcase };
