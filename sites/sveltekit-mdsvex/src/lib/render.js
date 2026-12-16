// How a page was made, for `<html data-render>` (see "Which site rendered it" in
// docs/guidelines/sites.md): "page", unless its route is listed here, by route id.

/** @type {Record<string, string>} */
const renders = {};

/**
 * @param {string | null} routeId
 * @returns {string}
 */
export function renderOf(routeId) {
	return (routeId && renders[routeId]) || 'page';
}
