/**
 * Decide whether a context-menu event targets blank sidebar area. Interactive
 * native controls (session rows, buttons, inputs, menus, editors) keep their
 * own context menus; only free sidebar space opens the sidebar editor.
 */
const INTERACTIVE_TARGETS = [
  'input',
  'textarea',
  'select',
  'button',
  'a',
  '[contenteditable="true"]',
  '[role="menu"]',
  '[role="dialog"]',
  '[role="button"]',
  '[role="treeitem"]',
  '[data-slot="sidebar.session.action"]',
].join(', ')

export function isSidebarContextTarget(target: unknown): boolean {
  if (target === null || typeof target !== 'object') return false
  const closest = (target as { closest?: unknown }).closest
  if (typeof closest !== 'function') return false
  try {
    const query = closest as (selector: string) => unknown
    if (query.call(target, '[data-slot="sidebar"]') === null) return false
    return query.call(target, INTERACTIVE_TARGETS) === null
  } catch {
    return false
  }
}
