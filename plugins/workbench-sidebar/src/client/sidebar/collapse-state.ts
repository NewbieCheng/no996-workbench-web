/**
 * Persisted left-sidebar collapse state bridge for the official layout.
 *
 * `@deepseek-ai/dsh-client-ui-layout` persists its sidebar width to
 * `dsh.layout.widths` and writes `0` when the user collapses the sidebar.
 * Hydration restores any non-positive width to `280`, however, so a reload
 * opens the sidebar expanded again. This helper only reads that official
 * key and decides whether the mounted sidebar should replay one official
 * `toggleSidebar()` after hydration. No second authoritative state is stored.
 */

export const OFFICIAL_SIDEBAR_WIDTHS_STORAGE_KEY = 'dsh.layout.widths'

/** Official AppFrame switches to its narrow layout below 1024px. */
export const SIDEBAR_NARROW_BREAKPOINT = 1024

export interface OfficialLayoutWidths {
  readonly sidebar?: unknown
  readonly rightbar?: unknown
}

export interface SidebarStorageLike {
  getItem(key: string): string | null
}

export function parseOfficialLayoutWidths(raw: string | null | undefined): OfficialLayoutWidths | null {
  if (typeof raw !== 'string' || raw.length === 0) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const record = parsed as Record<string, unknown>
    return {
      ...(typeof record.sidebar === 'number' ? { sidebar: record.sidebar } : {}),
      ...(typeof record.rightbar === 'number' || record.rightbar === null ? { rightbar: record.rightbar } : {}),
    }
  } catch {
    return null
  }
}

/** Read the official persisted sidebar width; null when absent or invalid. */
export function readOfficialSidebarWidth(storage?: SidebarStorageLike | null): number | null {
  try {
    const target = storage ?? (typeof localStorage === 'undefined' ? null : localStorage)
    if (!target) return null
    const saved = parseOfficialLayoutWidths(target.getItem(OFFICIAL_SIDEBAR_WIDTHS_STORAGE_KEY))
    const width = saved?.sidebar
    return typeof width === 'number' && Number.isFinite(width) ? width : null
  } catch {
    return null
  }
}

/** True only when the official persisted layout explicitly says collapsed. */
export function readOfficialSidebarCollapsed(storage?: SidebarStorageLike | null): boolean {
  const width = readOfficialSidebarWidth(storage)
  return width !== null && width <= 0
}

export interface RestoreCollapsedSidebarInput {
  readonly storedWidth: number | null
  readonly viewportWidth: number
  readonly collapsed: boolean
}

/**
 * Decide whether hydration should replay the official toggle once.
 * Narrow layouts collapse on their own and store `narrowExpanded` only in
 * memory, so replaying the toggle there would expand instead of collapse.
 */
export function shouldRestoreCollapsedSidebar(input: RestoreCollapsedSidebarInput): boolean {
  if (!Number.isFinite(input.viewportWidth) || input.viewportWidth < SIDEBAR_NARROW_BREAKPOINT) return false
  if (input.collapsed) return false
  return input.storedWidth !== null && Number.isFinite(input.storedWidth) && input.storedWidth <= 0
}
