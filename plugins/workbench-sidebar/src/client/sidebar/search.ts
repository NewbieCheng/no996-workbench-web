/**
 * Pure command-palette search helpers: query normalization, field matching
 * and wraparound keyboard selection. Result shaping stays in SidebarRoot where
 * unread counts and delivery page ids are attached.
 */

export function normalizeSearchQuery(query: string): string {
  return query.trim().toLowerCase()
}

/** Empty query matches everything; otherwise any field contains the query. */
export function matchesSearchQuery(query: string, ...fields: readonly string[]): boolean {
  if (!query) return true
  return fields.some((field) => field.toLowerCase().includes(query))
}

/** Step through search results with wraparound; empty results stay at 0. */
export function stepSearchIndex(current: number, length: number, delta: -1 | 1): number {
  if (length <= 0) return 0
  const normalized = ((current % length) + length) % length
  return (normalized + delta + length) % length
}
