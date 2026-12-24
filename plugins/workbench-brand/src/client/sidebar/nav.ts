/**
 * Pure sidebar navigation catalog, preference model and space-scoped storage
 * helpers. No React, DOM, network or slot imports, so Node tests can import
 * this module directly with --experimental-strip-types.
 *
 * The brand plugin owns this catalog and the sidebar entries it registers in
 * the official additive `sidebar.panellist` slot. Sibling/official entries
 * keep their own registrations; they are never hidden or re-registered here.
 */

export const NAV_PREFS_VERSION = 1
export const NAV_STORAGE_PREFIX = 'no996.nav.v1:'

import { STUDIO_PAGES } from '../studios/pages.ts'
import type { StudioPageId } from '../studios/types.ts'

export type NavIconKey = 'control' | 'tasks' | 'team' | 'projects' | 'panels' | 'studio' | 'legal' | 'business'

export interface NavEntryDef {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly defaultGroup: string
  readonly defaultOrder: number
  readonly icon: NavIconKey
  /** Business page opened by a creative-tool entry. */
  readonly studioPageId?: StudioPageId
  /** Optional entries are offered by the editor's add list instead of the sidebar. */
  readonly optional?: boolean
}

export interface NavGroupDef {
  readonly id: string
  readonly label: string
  readonly order: number
}

export interface NavCatalog {
  readonly groups: readonly NavGroupDef[]
  readonly entries: readonly NavEntryDef[]
}

const STUDIO_GROUP_MAP: Record<string, string> = {
  foundation: 'content',
  visual: 'content',
  copy: 'content',
  media: 'audio-video',
  materials: 'extensions',
}

export const DEFAULT_COLLAPSED_GROUPS: readonly string[] = []

export const NAV_CATALOG: NavCatalog = {
  groups: [
    { id: 'core', label: '核心入口', order: 10 },
    { id: 'panels', label: '我的面板', order: 20 },
    { id: 'content', label: '内容创作', order: 30 },
    { id: 'audio-video', label: '音视频', order: 40 },
    { id: 'biz-review', label: '商务与审核', order: 45 },
    { id: 'extensions', label: '插件拓展', order: 50 },
  ],
  entries: [
    {
      id: 'no996.workbench',
      label: '总控台',
      description: '团队、三视图与任务的沉浸式工作面',
      defaultGroup: 'core',
      defaultOrder: 10,
      icon: 'control',
    },
    {
      id: 'no996.tasks',
      label: '任务中心',
      description: '只读汇总官方团队任务、阻塞与真实交付记录',
      defaultGroup: 'core',
      defaultOrder: 15,
      icon: 'tasks',
    },
    {
      id: 'no996.agents',
      label: '我的团队',
      description: '当前架构与成员只读概览',
      defaultGroup: 'core',
      defaultOrder: 20,
      icon: 'team',
    },
    {
      id: 'no996.projects',
      label: '我的项目',
      description: '知识库项目只读摘要',
      defaultGroup: 'core',
      defaultOrder: 30,
      icon: 'projects',
    },
    {
      id: 'no996.tools',
      label: '我的面板',
      description: '能力目录与系统自述只读概览',
      defaultGroup: 'panels',
      defaultOrder: 40,
      icon: 'panels',
    },
    ...STUDIO_PAGES.map((page): NavEntryDef => ({
      id: `no996.studio.${page.pageId}`,
      label: page.label,
      description: page.summary,
      defaultGroup: STUDIO_GROUP_MAP[page.group] ?? 'content',
      defaultOrder: 100 + page.order,
      icon: 'studio',
      studioPageId: page.pageId,
      optional: page.pageId === 'copy' ? true : undefined,
    })),
    {
      id: 'no996.dept.legal-review',
      label: '合规审核',
      description: '广告法禁用词、证据依据与素材授权独立复核（创作与历史）',
      defaultGroup: 'biz-review',
      defaultOrder: 210,
      icon: 'legal',
    },
    {
      id: 'no996.dept.business-brief',
      label: '商务提案',
      description: '合作渠道策略、客户简报与权益话术（创作与历史）',
      defaultGroup: 'biz-review',
      defaultOrder: 220,
      icon: 'business',
    },
  ],
}

export interface NavPrefs {
  version: 1
  orderedIds: string[]
  groupById: Record<string, string>
  collapsedIds: string[]
  hiddenBusinessIds: string[]
  shortcuts: string[]
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type NavReadSource = 'stored' | 'default' | 'corrupt' | 'unavailable' | 'error'

export interface NavReadResult {
  prefs: NavPrefs
  source: NavReadSource
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function stringList(value: unknown, limit: number): string[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > limit) return null
  const out: string[] = []
  for (const item of value) {
    if (typeof item !== 'string') return null
    const trimmed = item.trim()
    if (trimmed.length === 0 || trimmed.length > 160) return null
    if (!out.includes(trimmed)) out.push(trimmed)
  }
  return out
}

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor'])

function groupMap(value: unknown, limit: number): Record<string, string> | null {
  if (value === undefined) return {}
  if (!isRecord(value)) return null
  const keys = Object.keys(value)
  if (keys.length > limit) return null
  const out: Record<string, string> = {}
  for (const key of keys) {
    const id = key.trim()
    const group = value[key]
    if (UNSAFE_KEYS.has(id) || id.length === 0 || id.length > 160) return null
    if (typeof group !== 'string' || group.length === 0 || group.length > 160) return null
    out[id] = group
  }
  return out
}

function entryIds(catalog: NavCatalog): Set<string> {
  return new Set(catalog.entries.map((entry) => entry.id))
}

function groupIds(catalog: NavCatalog): Set<string> {
  return new Set(catalog.groups.map((group) => group.id))
}

function sortedEntries(catalog: NavCatalog): NavEntryDef[] {
  return [...catalog.entries].sort((a, b) => a.defaultOrder - b.defaultOrder)
}

export function navEntryById(id: string, catalog: NavCatalog = NAV_CATALOG): NavEntryDef | undefined {
  return catalog.entries.find((entry) => entry.id === id)
}

export function navGroupById(id: string, catalog: NavCatalog = NAV_CATALOG): NavGroupDef | undefined {
  return catalog.groups.find((group) => group.id === id)
}

export function cloneNavPrefs(prefs: NavPrefs): NavPrefs {
  return {
    version: NAV_PREFS_VERSION,
    orderedIds: [...prefs.orderedIds],
    groupById: { ...prefs.groupById },
    collapsedIds: [...prefs.collapsedIds],
    hiddenBusinessIds: [...prefs.hiddenBusinessIds],
    shortcuts: [...prefs.shortcuts],
  }
}

export function defaultNavPrefs(catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const orderedIds: string[] = []
  const groupById: Record<string, string> = {}
  const hiddenBusinessIds: string[] = []
  const groups = groupIds(catalog)
  for (const entry of sortedEntries(catalog)) {
    orderedIds.push(entry.id)
    groupById[entry.id] = groups.has(entry.defaultGroup) ? entry.defaultGroup : (catalog.groups[0]?.id ?? 'core')
    if (entry.optional === true) hiddenBusinessIds.push(entry.id)
  }
  return {
    version: NAV_PREFS_VERSION,
    orderedIds,
    groupById,
    collapsedIds: DEFAULT_COLLAPSED_GROUPS.filter((id) => groups.has(id)),
    hiddenBusinessIds,
    shortcuts: [],
  }
}

/**
 * Merge a structurally valid preference record with the current catalog:
 * stale ids are dropped, missing/new entries append to their default group,
 * duplicates collapse, and unsupported groups fall back to the entry default.
 */
export function mergeNavPrefs(input: NavPrefs, catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const knownEntries = entryIds(catalog)
  const knownGroups = groupIds(catalog)
  const orderedIds: string[] = []
  for (const id of input.orderedIds) {
    if (knownEntries.has(id) && !orderedIds.includes(id)) orderedIds.push(id)
  }
  const entries = sortedEntries(catalog)
  for (const entry of entries) {
    if (!orderedIds.includes(entry.id)) orderedIds.push(entry.id)
  }
  const groupById: Record<string, string> = {}
  for (const entry of entries) {
    const requested = input.groupById[entry.id]
    if (typeof requested === 'string' && knownGroups.has(requested)) groupById[entry.id] = requested
    else groupById[entry.id] = knownGroups.has(entry.defaultGroup) ? entry.defaultGroup : (catalog.groups[0]?.id ?? 'core')
  }
  const collapsedIds: string[] = []
  for (const id of input.collapsedIds) {
    if (knownGroups.has(id) && !collapsedIds.includes(id)) collapsedIds.push(id)
  }
  const hiddenBusinessIds: string[] = []
  for (const id of input.hiddenBusinessIds) {
    if (knownEntries.has(id) && !hiddenBusinessIds.includes(id)) hiddenBusinessIds.push(id)
  }
  const shortcuts: string[] = []
  for (const id of input.shortcuts) {
    if (knownEntries.has(id) && !shortcuts.includes(id)) shortcuts.push(id)
  }
  return {
    version: NAV_PREFS_VERSION,
    orderedIds,
    groupById,
    collapsedIds,
    hiddenBusinessIds,
    shortcuts,
  }
}

/**
 * Validate a persisted/unknown value. Returns null for damaged or unsupported
 * shapes so the caller can fall back to defaults without touching old data.
 */
export function parseNavPrefs(raw: unknown, catalog: NavCatalog = NAV_CATALOG): NavPrefs | null {
  if (!isRecord(raw) || raw.version !== NAV_PREFS_VERSION) return null
  const orderedIds = stringList(raw.orderedIds, 512)
  const collapsedIds = stringList(raw.collapsedIds, 256)
  const hiddenBusinessIds = stringList(raw.hiddenBusinessIds, 512)
  const shortcuts = stringList(raw.shortcuts, 512)
  const groupById = groupMap(raw.groupById, 512)
  if (!orderedIds || !collapsedIds || !hiddenBusinessIds || !shortcuts || !groupById) return null
  return mergeNavPrefs({
    version: NAV_PREFS_VERSION,
    orderedIds,
    groupById,
    collapsedIds,
    hiddenBusinessIds,
    shortcuts,
  }, catalog)
}

export type NavHiddenReason = 'hidden' | 'group' | null

export function navHiddenReason(prefs: NavPrefs, id: string, catalog: NavCatalog = NAV_CATALOG): NavHiddenReason {
  const merged = mergeNavPrefs(prefs, catalog)
  if (merged.hiddenBusinessIds.includes(id)) return 'hidden'
  const group = merged.groupById[id]
  if (group !== undefined && merged.collapsedIds.includes(group)) return 'group'
  return null
}

/** Ordered ids that should currently render in the sidebar. */
export function visibleNavIds(prefs: NavPrefs, catalog: NavCatalog = NAV_CATALOG): string[] {
  const merged = mergeNavPrefs(prefs, catalog)
  return merged.orderedIds.filter((id) => navHiddenReason(merged, id, catalog) === null)
}

export function reorderNavIds(prefs: NavPrefs, nextOrdered: readonly string[], catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  const known = entryIds(catalog)
  const orderedIds: string[] = []
  for (const id of nextOrdered) {
    if (known.has(id) && !orderedIds.includes(id)) orderedIds.push(id)
  }
  for (const id of merged.orderedIds) {
    if (!orderedIds.includes(id)) orderedIds.push(id)
  }
  return mergeNavPrefs({ ...merged, orderedIds }, catalog)
}

export function moveNavId(prefs: NavPrefs, id: string, direction: -1 | 1, catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  const index = merged.orderedIds.indexOf(id)
  if (index < 0) return merged
  const target = index + direction
  if (target < 0 || target >= merged.orderedIds.length) return merged
  const orderedIds = [...merged.orderedIds]
  const [moved] = orderedIds.splice(index, 1)
  orderedIds.splice(target, 0, moved)
  return mergeNavPrefs({ ...merged, orderedIds }, catalog)
}

export function setNavGroup(prefs: NavPrefs, id: string, groupId: string, catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  if (!entryIds(catalog).has(id) || !groupIds(catalog).has(groupId)) return merged
  return mergeNavPrefs({ ...merged, groupById: { ...merged.groupById, [id]: groupId } }, catalog)
}

export function setNavHidden(prefs: NavPrefs, id: string, hidden: boolean, catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  if (!entryIds(catalog).has(id)) return merged
  const hiddenSet = new Set(merged.hiddenBusinessIds)
  if (hidden) hiddenSet.add(id)
  else hiddenSet.delete(id)
  return mergeNavPrefs({ ...merged, hiddenBusinessIds: [...hiddenSet] }, catalog)
}

/**
 * Add one catalog optional entry through its stable id. It references the
 * existing entry (never duplicates), marks it as added, and makes it visible.
 */
export function addNavEntry(prefs: NavPrefs, id: string, catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  const entry = navEntryById(id, catalog)
  if (!entry || entry.optional !== true) return merged
  const shortcuts = merged.shortcuts.includes(id) ? merged.shortcuts : [...merged.shortcuts, id]
  const hiddenBusinessIds = merged.hiddenBusinessIds.filter((candidate) => candidate !== id)
  return mergeNavPrefs({ ...merged, shortcuts, hiddenBusinessIds }, catalog)
}

export function setNavGroupCollapsed(prefs: NavPrefs, groupId: string, collapsed: boolean, catalog: NavCatalog = NAV_CATALOG): NavPrefs {
  const merged = mergeNavPrefs(prefs, catalog)
  if (!groupIds(catalog).has(groupId)) return merged
  const collapsedSet = new Set(merged.collapsedIds)
  if (collapsed) collapsedSet.add(groupId)
  else collapsedSet.delete(groupId)
  return mergeNavPrefs({ ...merged, collapsedIds: [...collapsedSet] }, catalog)
}

export function navStorageKey(spaceId: unknown): string | null {
  if (typeof spaceId !== 'string') return null
  const trimmed = spaceId.trim()
  if (trimmed.length === 0 || trimmed.length > 160) return null
  return `${NAV_STORAGE_PREFIX}${encodeURIComponent(trimmed)}`
}

/**
 * Read preferences for one stable space id. A damaged record resets to
 * defaults in memory only (the next explicit save overwrites it); a read
 * failure never damages the caller's current draft.
 */
export function readNavPrefs(
  storage: StorageLike | null | undefined,
  spaceId: unknown,
  catalog: NavCatalog = NAV_CATALOG,
): NavReadResult {
  const defaults = defaultNavPrefs(catalog)
  const key = navStorageKey(spaceId)
  if (!key || !storage || typeof storage.getItem !== 'function') {
    return { prefs: defaults, source: 'unavailable' }
  }
  let raw: string | null
  try {
    raw = storage.getItem(key)
  } catch {
    return { prefs: defaults, source: 'error' }
  }
  if (raw === null || raw === '') return { prefs: defaults, source: 'default' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { prefs: defaults, source: 'corrupt' }
  }
  const prefs = parseNavPrefs(parsed, catalog)
  if (!prefs) return { prefs: defaults, source: 'corrupt' }
  return { prefs, source: 'stored' }
}

export interface NavWriteSuccess {
  ok: true
  prefs: NavPrefs
}
export interface NavWriteFailure {
  ok: false
  error: string
}

/** Atomically persist one canonical preference record; failures leave old data intact. */
export function writeNavPrefs(
  storage: StorageLike | null | undefined,
  spaceId: unknown,
  prefs: NavPrefs,
  catalog: NavCatalog = NAV_CATALOG,
): NavWriteSuccess | NavWriteFailure {
  const key = navStorageKey(spaceId)
  if (!key) return { ok: false, error: '尚未取得当前空间标识，未保存偏好' }
  if (!storage || typeof storage.setItem !== 'function') return { ok: false, error: '当前环境无法写入本地偏好' }
  const canonical = parseNavPrefs(prefs, catalog)
  if (!canonical) return { ok: false, error: '侧栏偏好草稿无效，未保存' }
  try {
    storage.setItem(key, JSON.stringify(canonical))
  } catch {
    return { ok: false, error: '保存失败，请检查浏览器存储权限后重试' }
  }
  return { ok: true, prefs: canonical }
}
