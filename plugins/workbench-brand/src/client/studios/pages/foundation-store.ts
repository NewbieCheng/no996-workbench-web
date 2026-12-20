/**
 * In-memory draft store for the F1 foundation studio pages
 * (persona / product-hub / position).
 *
 * Deliberately memory-only: drafts survive leaving and re-entering a page
 * inside the same browser page session and are lost on reload or plugin
 * unload. Nothing here touches localStorage, sessionStorage, IndexedDB,
 * cookies, the network or host records. Keys follow the same
 * space::project::page scope rule as `studioScopeKey`.
 */
const drafts = new Map<string, unknown>()
const productChoices = new Map<string, string>()

function cloneValue<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value)) as T
}

export function readFoundationDraft<T>(key: string): T | null {
  if (!drafts.has(key)) return null
  return cloneValue(drafts.get(key) as T)
}

export function writeFoundationDraft<T>(key: string, value: T): void {
  drafts.set(key, cloneValue(value))
}

/** Clear every foundation draft and remembered local product choice (tests / explicit reset). */
export function clearFoundationDrafts(): void {
  drafts.clear()
  productChoices.clear()
}

/** Remember the locally selected product reference so ProductHub and Position can share it. */
export function readFoundationProductChoice(selectionScopeKey: string): string | null {
  return productChoices.get(selectionScopeKey) ?? null
}

export function rememberFoundationProductChoice(selectionScopeKey: string, productId: string): void {
  const trimmed = productId.trim()
  if (trimmed) productChoices.set(selectionScopeKey, trimmed)
  else productChoices.delete(selectionScopeKey)
}
