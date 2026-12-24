/**
 * Pure sidebar layout, bucketing, drag-move and persistence model.
 *
 * Kept free of React/DOM imports so Node tests can exercise every
 * reorder/collapse/persist rule directly. Delivery mapping stays in `model.ts`
 * and is re-exported there as the single public sidebar model entry.
 */

export const SIDEBAR_LAYOUT_VERSION = 1
export const SIDEBAR_LAYOUT_STORAGE_KEY = 'no996.l4.sidebar.layout.v1'
export const SEEN_EXTENSIONS_STORAGE_KEY = 'no996.l4.sidebar.seenExtensions.v1'

export type SidebarBucketId = 'core' | 'content' | 'audio-video' | 'biz-review' | 'extensions'

export interface SidebarBucketDef {
  readonly id: SidebarBucketId
  readonly label: string
  readonly collapsible: boolean
  readonly defaultCollapsed: boolean
}

export const SIDEBAR_BUCKETS: readonly SidebarBucketDef[] = [
  { id: 'core', label: '核心入口', collapsible: false, defaultCollapsed: false },
  { id: 'content', label: '内容创作', collapsible: true, defaultCollapsed: false },
  { id: 'audio-video', label: '音视频', collapsible: true, defaultCollapsed: false },
  { id: 'biz-review', label: '商务与审核', collapsible: true, defaultCollapsed: false },
  { id: 'extensions', label: '插件拓展', collapsible: true, defaultCollapsed: false },
]

export interface SidebarPanelEntry {
  readonly id: string
  readonly order: number
  readonly label: string
}

export interface SidebarLayoutState {
  version: 1
  /** Explicit ordered list of panel ids per bucket. */
  bucketItems: Record<SidebarBucketId, string[]>
  /** Collapsed bucket ids (only collapsible buckets apply). */
  collapsedBuckets: SidebarBucketId[]
  /** True once user dragged/moved something (shows "恢复默认" action). */
  customized: boolean
}

const DEFAULT_CORE_RANK = new Map<string, number>([
  ['总控台', 10],
  ['任务中心', 15],
  ['记忆', 20],
  ['我的记忆', 20],
  ['知识库', 30],
  ['自动化任务', 40],
])

const HIDDEN_PANEL_IDS = new Set<string>(['no996.projects', 'no996.tools', 'no996.agents'])
const HIDDEN_PANEL_LABELS = new Set<string>(['我的项目', '我的面板', '我的团队'])

export function isSidebarPanelHidden(entry: SidebarPanelEntry): boolean {
  return HIDDEN_PANEL_IDS.has(entry.id) || HIDDEN_PANEL_LABELS.has(entry.label)
}

const DEFAULT_CONTENT_RANK = new Map<string, number>([
  ['建立人设', 110],
  ['人设账号卡', 110],
  ['产品中心', 120],
  ['产品细节图', 130],
  ['模板海报', 140],
  ['海报复刻', 150],
  ['电商详情页', 160],
  ['爆款标题', 180],
  ['短视频创作', 190],
  ['视频脚本', 190],
  ['直播脚本', 200],
  ['小红书快捷创作', 210],
  ['小红书工坊', 210],
  ['公众号快捷创作', 220],
  ['公众号工坊', 220],
  ['朋友圈快捷创作', 230],
  ['朋友圈运营', 230],
])

const DEFAULT_AV_RANK = new Map<string, number>([
  ['配音工坊', 310],
  ['数字人', 320],
])

const DEFAULT_BIZ_REVIEW_RANK = new Map<string, number>([
  ['合规审核', 360],
  ['商务提案', 370],
])

export function isDynamicExtensionPanel(entry: SidebarPanelEntry): boolean {
  if (entry.id === 'plugins' || entry.label === '插件' || entry.label === '采集与素材') return false
  return defaultBucketForEntry(entry).bucket === 'extensions'
}

export function defaultBucketForEntry(entry: SidebarPanelEntry): { bucket: SidebarBucketId; rank: number } {
  const coreRank = DEFAULT_CORE_RANK.get(entry.label)
  if (coreRank !== undefined) return { bucket: 'core', rank: coreRank }
  const contentRank = DEFAULT_CONTENT_RANK.get(entry.label)
  if (contentRank !== undefined) return { bucket: 'content', rank: contentRank }
  const avRank = DEFAULT_AV_RANK.get(entry.label)
  if (avRank !== undefined) return { bucket: 'audio-video', rank: avRank }
  const bizReviewRank = DEFAULT_BIZ_REVIEW_RANK.get(entry.label)
  if (bizReviewRank !== undefined) return { bucket: 'biz-review', rank: bizReviewRank }
  if (entry.label === '采集与素材') return { bucket: 'extensions', rank: 510 }
  if (entry.id === 'plugins' || entry.label === '插件') return { bucket: 'extensions', rank: 520 }
  return { bucket: 'extensions', rank: 400 + entry.order }
}

export function createEmptyLayout(): SidebarLayoutState {
  return {
    version: SIDEBAR_LAYOUT_VERSION,
    bucketItems: {
      core: [],
      content: [],
      'audio-video': [],
      'biz-review': [],
      extensions: [],
    },
    collapsedBuckets: [],
    customized: false,
  }
}

export function resolveGroupedPanels(
  entries: readonly SidebarPanelEntry[],
  layout: SidebarLayoutState,
): Record<SidebarBucketId, SidebarPanelEntry[]> {
  const visibleEntries = entries.filter((entry) => !isSidebarPanelHidden(entry))
  const byId = new Map(visibleEntries.map((entry) => [entry.id, entry]))
  const assigned = new Set<string>()
  const out: Record<SidebarBucketId, SidebarPanelEntry[]> = {
    core: [],
    content: [],
    'audio-video': [],
    'biz-review': [],
    extensions: [],
  }

  // 1. Place explicitly ordered items that still exist.
  for (const bucket of SIDEBAR_BUCKETS) {
    const savedIds = layout.bucketItems[bucket.id] ?? []
    for (const id of savedIds) {
      if (assigned.has(id)) continue
      const entry = byId.get(id)
      if (!entry) continue
      out[bucket.id].push(entry)
      assigned.add(id)
    }
  }

  // 2. Append any newly registered / unassigned entries to their default bucket.
  const unassigned = visibleEntries
    .filter((entry) => !assigned.has(entry.id))
    .map((entry) => ({ entry, ...defaultBucketForEntry(entry) }))
    .sort((a, b) => a.rank - b.rank)

  for (const item of unassigned) {
    out[item.bucket].push(item.entry)
  }

  return out
}

/**
 * Move one panel item into `targetBucket`, optionally positioned before/after
 * `targetId`. Materializes all live bucket orders so drag-and-drop feels
 * immediate and deterministic across reloads.
 */
export function movePanelItem(
  entries: readonly SidebarPanelEntry[],
  layout: SidebarLayoutState,
  sourceId: string,
  targetBucket: SidebarBucketId,
  targetId?: string | null,
  position: 'before' | 'after' = 'before',
): SidebarLayoutState {
  if (!sourceId || sourceId === targetId) return layout
  const grouped = resolveGroupedPanels(entries, layout)
  const nextBucketItems: Record<SidebarBucketId, string[]> = {
    core: grouped.core.map((e) => e.id).filter((id) => id !== sourceId),
    content: grouped.content.map((e) => e.id).filter((id) => id !== sourceId),
    'audio-video': grouped['audio-video'].map((e) => e.id).filter((id) => id !== sourceId),
    'biz-review': grouped['biz-review'].map((e) => e.id).filter((id) => id !== sourceId),
    extensions: grouped.extensions.map((e) => e.id).filter((id) => id !== sourceId),
  }

  const dest = nextBucketItems[targetBucket]
  if (targetId) {
    const idx = dest.indexOf(targetId)
    if (idx >= 0) {
      dest.splice(position === 'after' ? idx + 1 : idx, 0, sourceId)
    } else {
      dest.push(sourceId)
    }
  } else {
    dest.push(sourceId)
  }

  const nextCollapsed = layout.collapsedBuckets.filter((id) => id !== targetBucket)
  return {
    version: SIDEBAR_LAYOUT_VERSION,
    bucketItems: nextBucketItems,
    collapsedBuckets: nextCollapsed,
    customized: true,
  }
}

export function toggleBucketCollapsed(
  layout: SidebarLayoutState,
  bucketId: SidebarBucketId,
): SidebarLayoutState {
  const def = SIDEBAR_BUCKETS.find((b) => b.id === bucketId)
  if (!def || !def.collapsible) return layout
  const set = new Set(layout.collapsedBuckets)
  if (set.has(bucketId)) set.delete(bucketId)
  else set.add(bucketId)
  return {
    ...layout,
    collapsedBuckets: [...set],
  }
}

export function parseSidebarLayout(raw: unknown): SidebarLayoutState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (record.version !== SIDEBAR_LAYOUT_VERSION) return null
  const rawBuckets = record.bucketItems
  if (!rawBuckets || typeof rawBuckets !== 'object' || Array.isArray(rawBuckets)) return null
  const bucketMap = rawBuckets as Record<string, unknown>
  const bucketItems: Record<SidebarBucketId, string[]> = {
    core: [],
    content: [],
    'audio-video': [],
    'biz-review': [],
    extensions: [],
  }
  for (const bucket of SIDEBAR_BUCKETS) {
    const arr = bucketMap[bucket.id]
    if (Array.isArray(arr)) {
      bucketItems[bucket.id] = arr.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    }
  }
  // Migrate any legacy `panels` bucket items into `core` seamlessly.
  if (Array.isArray(bucketMap.panels)) {
    for (const item of bucketMap.panels) {
      if (typeof item === 'string' && item.trim().length > 0 && !bucketItems.core.includes(item)) {
        bucketItems.core.push(item)
      }
    }
  }
  const validIds = new Set<string>(SIDEBAR_BUCKETS.map((b) => b.id))
  const collapsedBuckets = Array.isArray(record.collapsedBuckets)
    ? record.collapsedBuckets.filter((id): id is SidebarBucketId => typeof id === 'string' && validIds.has(id))
    : []
  return {
    version: SIDEBAR_LAYOUT_VERSION,
    bucketItems,
    collapsedBuckets,
    customized: record.customized === true,
  }
}

export function readSidebarLayout(): SidebarLayoutState {
  try {
    if (typeof localStorage === 'undefined') return createEmptyLayout()
    const raw = localStorage.getItem(SIDEBAR_LAYOUT_STORAGE_KEY)
    if (!raw) return createEmptyLayout()
    const parsed = parseSidebarLayout(JSON.parse(raw))
    return parsed ?? createEmptyLayout()
  } catch {
    return createEmptyLayout()
  }
}

export function writeSidebarLayout(state: SidebarLayoutState): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(SIDEBAR_LAYOUT_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage write errors.
  }
}

export function readSeenExtensionIds(): string[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(SEEN_EXTENSIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
  } catch {
    return []
  }
}

export function writeSeenExtensionIds(ids: readonly string[]): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(SEEN_EXTENSIONS_STORAGE_KEY, JSON.stringify([...new Set(ids)]))
  } catch {
    // Ignore storage write errors.
  }
}

export function markExtensionSeen(currentIds: readonly string[], id: string): string[] {
  if (!id || currentIds.includes(id)) return [...currentIds]
  const next = [...currentIds, id]
  writeSeenExtensionIds(next)
  return next
}
