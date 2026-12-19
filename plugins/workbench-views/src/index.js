/**
 * Host half of @no996/workbench-views.
 *
 * The workbench preview is a browser-only surface: this entry registers no
 * routes, no storage, no listeners and no services. It exists so the official
 * DSH Loader mounts the package row and discovers its `dsh.client` declaration;
 * all behaviour lives in the browser bundle at `exports["./client"]`.
 */
export const name = 'no996-workbench-views'

export function apply() {
  /* Intentionally empty: no Host state, no network calls, nothing to dispose. */
}
