/**
 * Pure 1/2/3-level sidebar layout & drag-and-drop state model.
 * No React/DOM imports so Node tests can verify every move/reorder/persist rule.
 */
import {
  STUDIO_DELIVERY_PAGE_LABELS,
  type StudioDelivery,
} from '../../../../shared/studio-delivery.ts'
import type { SidebarPanelEntry } from './sidebar/layout-model.ts'

export * from './sidebar/layout-model.ts'

/** DSH panel ids for creative studios use the `no996.studio.<pageId>` prefix. */
export const STUDIO_PANEL_ID_PREFIX = 'no996.studio.'

/** Legacy Studio panel/page aliases → canonical Studio page ids. */
export const STUDIO_PAGE_ID_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  'template-posters': 'posters',
  'product-position': 'product-hub',
})

const STUDIO_PAGE_ID_BY_LABEL: ReadonlyMap<string, string> = new Map(
  Object.entries(STUDIO_DELIVERY_PAGE_LABELS).map(([pageId, label]) => [label, pageId]),
)

/** Normalize one known Studio page id (or legacy alias); unknown values return null. */
export function normalizeStudioPageId(value: string): string | null {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return null
  const canonical = STUDIO_PAGE_ID_ALIASES[raw] ?? raw
  return Object.prototype.hasOwnProperty.call(STUDIO_DELIVERY_PAGE_LABELS, canonical) ? canonical : null
}

/**
 * Map a DSH sidebar panel entry to the canonical Studio page id that owns its
 * deliveries. Only explicit Studio ids/labels match, so unrelated system
 * panels are never guessed into a studio by a coincidental name.
 */
export function studioPageIdForPanel(entry: Pick<SidebarPanelEntry, 'id' | 'label'>): string | null {
  const id = typeof entry.id === 'string' ? entry.id.trim() : ''
  if (id.startsWith(STUDIO_PANEL_ID_PREFIX)) {
    const fromId = normalizeStudioPageId(id.slice(STUDIO_PANEL_ID_PREFIX.length))
    if (fromId) return fromId
  } else if (id && !id.includes('.')) {
    // Legacy/unprefixed panel ids (for example `template-posters`).
    const fromId = normalizeStudioPageId(id)
    if (fromId) return fromId
  }
  const label = typeof entry.label === 'string' ? entry.label.trim() : ''
  if (label) {
    const fromLabel = STUDIO_PAGE_ID_BY_LABEL.get(label)
    if (fromLabel) return fromLabel
  }
  return null
}

function positiveUnreadCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

/** Unread count for one panel row; 0 means "render no badge". */
export function unreadCountForPanel(
  entry: Pick<SidebarPanelEntry, 'id' | 'label'>,
  unreadByPage: Readonly<Record<string, number>> | undefined,
): number {
  if (!unreadByPage) return 0
  const pageId = studioPageIdForPanel(entry)
  return pageId ? positiveUnreadCount(unreadByPage[pageId]) : 0
}

/** Group total for a collapsible bucket; each page is summed at most once. */
export function totalUnreadForEntries(
  entries: readonly Pick<SidebarPanelEntry, 'id' | 'label'>[],
  unreadByPage: Readonly<Record<string, number>> | undefined,
): number {
  if (!unreadByPage) return 0
  const seenPages = new Set<string>()
  let total = 0
  for (const entry of entries) {
    const pageId = studioPageIdForPanel(entry)
    if (!pageId || seenPages.has(pageId)) continue
    seenPages.add(pageId)
    total += positiveUnreadCount(unreadByPage[pageId])
  }
  return total
}

export interface StudioDeliveryNoticeGroup {
  readonly pageId: string
  readonly pageLabel: string
  readonly count: number
  /** Newest still-unread delivery for this page; used for navigation. */
  readonly latest: StudioDelivery
}

/**
 * Unread deliveries for the bottom-right notice. Deliveries already dismissed
 * in this browser session are filtered out; dismissed ids never affect the
 * store's unread state. Groups are ordered by their newest delivery first.
 */
export function groupPendingStudioDeliveries(
  deliveries: readonly StudioDelivery[],
  dismissedIds: readonly string[],
): StudioDeliveryNoticeGroup[] {
  const dismissed = new Set(dismissedIds)
  const ordered = deliveries
    .filter((delivery) => delivery.status === 'unread' && !dismissed.has(delivery.id))
    .slice()
    .sort((a, b) => ((b.createdAt || 0) - (a.createdAt || 0)) || ((b.seq || 0) - (a.seq || 0)))
  const groups = new Map<string, StudioDeliveryNoticeGroup>()
  for (const delivery of ordered) {
    const existing = groups.get(delivery.pageId)
    if (existing) {
      groups.set(delivery.pageId, { ...existing, count: existing.count + 1 })
      continue
    }
    groups.set(delivery.pageId, {
      pageId: delivery.pageId,
      pageLabel: delivery.pageLabel || STUDIO_DELIVERY_PAGE_LABELS[delivery.pageId] || delivery.pageId,
      count: 1,
      latest: delivery,
    })
  }
  return [...groups.values()]
}

/** Newest unread delivery for one canonical Studio page, if any. */
export function latestUnreadDeliveryForPage(
  deliveries: readonly StudioDelivery[],
  pageId: string | null,
): StudioDelivery | null {
  if (!pageId) return null
  let latest: StudioDelivery | null = null
  for (const delivery of deliveries) {
    if (delivery.status !== 'unread' || delivery.pageId !== pageId) continue
    const newerTime = (delivery.createdAt || 0) > (latest?.createdAt || 0)
    const sameTime = (delivery.createdAt || 0) === (latest?.createdAt || 0)
    const newerSeq = (delivery.seq || 0) > (latest?.seq || 0)
    if (!latest || newerTime || (sameTime && newerSeq)) latest = delivery
  }
  return latest
}
