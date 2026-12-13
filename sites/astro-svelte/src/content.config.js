// The shared posts (../../content/posts) as a content collection, checked against the schema
// both Astro kitchen sinks share (packages/shared/post-schema.js).
import { postSchema } from '@cms-test/shared/post-schema.js';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
	loader: glob({ pattern: '*.md', base: '../../content/posts' }),
	schema: postSchema(z)
});

export const collections = { posts };
