import { renderOf } from '#lib/render.js';

// app.html has a `%cms-test.render%` placeholder in `<html data-render>`: fill it in for the
// route being rendered. The root layout keeps it up to date on client-side navigation.

/** @type {import('@sveltejs/kit/hooks').Handle} */
export function handle({ event, resolve }) {
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%cms-test.render%', renderOf(event.route.id))
	});
}
