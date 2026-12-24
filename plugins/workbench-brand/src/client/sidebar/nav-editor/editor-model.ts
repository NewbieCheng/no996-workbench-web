/**
 * Pure preference-editor model helpers: visible display order, move/drop
 * reorder rules, addable optional entries, visibility counts and read hints.
 * No React or DOM imports, so the editor's behavior can be unit tested
 * directly against synthetic catalogs.
 */
import {
  addNavEntry,
  mergeNavPrefs,
  navEntryById,
  reorderNavIds,
  setNavGroup,
  setNavGroupCollapsed,
  setNavHidden,
  type NavCatalog,
  type NavEntryDef,
  type NavGroupDef,
  type NavPrefs,
  type NavReadSource,
} from '../nav.ts'

/**
 * Ordered ids shown in the editor: merged catalog order, skipping optional
 * entries that have not been added through shortcuts yet.
 */
export function editorDisplayIds(prefs: NavPrefs, catalog: NavCatalog): string[] {
  const merged = mergeNavPrefs(prefs, catalog)
  const out: string[] = []
  for (const id of merged.orderedIds) {
    const entry = navEntryById(id, catalog)
    if (!entry) continue
    if (entry.optional === true && !merged.shortcuts.includes(id)) continue
    out.push(id)
  }
  return out
}

/** Groups in ascending order without mutating the catalog array. */
export function sortedEditorGroups(groups: readonly NavGroupDef[]): NavGroupDef[] {
  return [...groups].sort((a, b) => a.order - b.order)
}

/** Resolve display ids to catalog entries, dropping unknown ids. */
export function editorOrderedEntries(orderedIds: readonly string[], catalog: NavCatalog): NavEntryDef[] {
  return orderedIds
    .map((id) => navEntryById(id, catalog))
    .filter((entry): entry is NavEntryDef => entry !== undefined)
}

/** Optional catalog entries that are not yet present in shortcuts. */
export function addableEditorEntries(catalog: NavCatalog, shortcuts: readonly string[]): NavEntryDef[] {
  return catalog.entries.filter((entry) => entry.optional === true && !shortcuts.includes(entry.id))
}

/** Visible count across the editor's ordered entries, respecting groups. */
export function editorVisibleEntryCount(entries: readonly NavEntryDef[], prefs: NavPrefs): number {
  const collapsedSet = new Set(prefs.collapsedIds)
  return entries.filter((entry) => {
    if (prefs.hiddenBusinessIds.includes(entry.id)) return false
    const groupId = prefs.groupById[entry.id] ?? ''
    return !collapsedSet.has(groupId)
  }).length
}

export function moveEditorEntry(
  prefs: NavPrefs,
  id: string,
  direction: -1 | 1,
  catalog: NavCatalog,
): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  const display = editorDisplayIds(merged, catalog)
  const from = display.indexOf(id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= display.length) return prefs
  const [moved] = display.splice(from, 1)
  display.splice(to, 0, moved)
  const rest = merged.orderedIds.filter((candidate) => !display.includes(candidate))
  return reorderNavIds(merged, [...display, ...rest], catalog)
}

export function dropEditorEntry(
  prefs: NavPrefs,
  sourceId: string,
  targetId: string,
  catalog: NavCatalog,
): NavPrefs {
  if (sourceId === targetId) return prefs
  const merged = mergeNavPrefs(prefs, catalog)
  const display = editorDisplayIds(merged, catalog)
  if (!display.includes(sourceId) || !display.includes(targetId)) return prefs
  const without = display.filter((id) => id !== sourceId)
  const targetIndex = without.indexOf(targetId)
  if (targetIndex < 0) return prefs
  without.splice(targetIndex, 0, sourceId)
  const rest = merged.orderedIds.filter((candidate) => !without.includes(candidate))
  return reorderNavIds(merged, [...without, ...rest], catalog)
}

export function editorHiddenToggle(
  prefs: NavPrefs,
  id: string,
  hidden: boolean,
  catalog: NavCatalog,
): NavPrefs {
  return setNavHidden(prefs, id, hidden, catalog)
}

export function editorGroupChange(
  prefs: NavPrefs,
  id: string,
  groupId: string,
  catalog: NavCatalog,
): NavPrefs {
  return setNavGroup(prefs, id, groupId, catalog)
}

export function editorCollapsedToggle(
  prefs: NavPrefs,
  groupId: string,
  collapsed: boolean,
  catalog: NavCatalog,
): NavPrefs {
  return setNavGroupCollapsed(prefs, groupId, collapsed, catalog)
}

export function editorAddEntry(prefs: NavPrefs, id: string, catalog: NavCatalog): NavPrefs {
  return addNavEntry(prefs, id, catalog)
}

/** User-facing explanation for a non-default stored preference source. */
export function editorReadHint(readSource: NavReadSource): string | null {
  if (readSource === 'corrupt') return '本地保存的侧栏偏好已损坏，已安全重置为默认布局；完成保存后会覆盖损坏记录。'
  if (readSource === 'error') return '读取本地偏好失败，当前使用默认布局；原记录未被删除。'
  if (readSource === 'unavailable') return '当前空间标识尚未就绪，暂不能读取或保存偏好。'
  return null
}

/** Accessible description ids for the 完成 button from active feedback. */
export function editorCommitDescribedBy(
  saveErrorId: string | null,
  noticeId: string | null,
): string | undefined {
  return [saveErrorId, noticeId].filter(Boolean).join(' ') || undefined
}
