// The shared posts' frontmatter as a zod schema, for the Astro kitchen sinks' content
// collections. It takes their `z` (astro/zod) so this package depends on neither. A post
// that doesn't fit stops the build, naming the file and the field.
import { youtubeId } from './youtube.js';

/**
 * @param {typeof import('astro/zod').z} z
 */
export function postSchema(z) {
	// Sveltia writes '' for an optional field left empty: the same as no value.
	const optional = z
		.string()
		.optional()
		.transform((value) => value || undefined);

	const block = z.discriminatedUnion('type', [
		z.object({ type: z.literal('text'), body: z.string() }),
		z.object({
			type: z.literal('yt'),
			src: z.string().refine((src) => youtubeId(src), 'should be a YouTube link'),
			title: z.string(),
			thumbnail: optional.refine(
				(path) => !path || /^\/(?!\/)/.test(path),
				'should be an upload, like /uploads/picture.jpg'
			),
			caption: optional
		})
	]);

	return z.object({
		title: z.string(),
		// Sveltia writes YYYY-MM-DD, which YAML reads as a date.
		date: z.coerce.date(),
		blocks: z.array(block).default([])
	});
}
