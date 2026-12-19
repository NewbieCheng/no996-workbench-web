/**
 * Host half of @no996/workbench-brand.
 *
 * This plugin is browser-presentation only: an empty Host plugin gives the
 * Loader a real row while the browser half ships through `exports["./client"]`.
 * No Host service, route, timer, or dependency is created.
 */

/** Stable Host plugin name. */
export const name = 'no996-workbench-brand'

/** Host plugin body — registers nothing on the server. */
export function apply() {}
