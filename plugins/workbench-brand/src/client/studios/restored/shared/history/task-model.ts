/**
 * Pure projection from verified Studio deliveries to the page history task
 * list. No fetch, no state and no fabricated task identity: the row key is the
 * delivery's real root session + task id, and each expanded item still points
 * to its concrete persisted history version.
 */
import type { StudioDelivery } from '../../../../../../../../shared/studio-delivery.ts'
import type { StudioHistoryEntry } from './model.ts'

export interface HistoryTaskDelivery {
  readonly delivery: StudioDelivery
  /** Present only when the referenced version is in this page's loaded history. */
  readonly entryId?: string
}

export interface HistoryTaskGroup {
  readonly key: string
  readonly taskId: string
  readonly rootSessionId: string
  readonly title: string
  readonly summary: string
  readonly memberName: string
  readonly createdAt: number
  readonly deliveries: readonly HistoryTaskDelivery[]
  readonly unreadCount: number
}

export function historyTaskGroupKey(delivery: Pick<StudioDelivery, 'rootSessionId' | 'taskId' | 'id'>): string {
  const root = delivery.rootSessionId || 'root'
  return delivery.taskId ? `${root}::${delivery.taskId}` : `${root}::delivery:${delivery.id}`
}

export function buildHistoryTaskGroups(
  deliveries: readonly StudioDelivery[],
  entries: readonly StudioHistoryEntry<unknown>[],
  pageId: string,
): readonly HistoryTaskGroup[] {
  const entryByHistoryId = new Map(entries.map((entry) => [entry.id, entry]))
  const entryByDeliveryId = new Map<string, string>()
  for (const entry of entries) {
    const deliveryId = entry.source?.delivery?.id
    if (deliveryId) entryByDeliveryId.set(deliveryId, entry.id)
  }
  const grouped = new Map<string, StudioDelivery[]>()
  const seen = new Set<string>()
  for (const delivery of deliveries) {
    if (delivery.pageId !== pageId || seen.has(delivery.id)) continue
    seen.add(delivery.id)
    const key = historyTaskGroupKey(delivery)
    const list = grouped.get(key) ?? []
    list.push(delivery)
    grouped.set(key, list)
  }
  const groups: HistoryTaskGroup[] = []
  for (const [key, list] of grouped) {
    const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))
    const latest = sorted[0]!
    groups.push({
      key,
      taskId: latest.taskId,
      rootSessionId: latest.rootSessionId || '',
      title: latest.title || latest.pageLabel || '已完成任务',
      summary: latest.summary || '',
      memberName: latest.memberName || '',
      createdAt: latest.createdAt,
      unreadCount: sorted.filter((item) => item.status === 'unread').length,
      deliveries: sorted.map((delivery) => {
        const entryId = entryByHistoryId.has(delivery.historyId)
          ? delivery.historyId
          : entryByDeliveryId.get(delivery.id)
        return { delivery, ...(entryId ? { entryId } : {}) }
      }),
    })
  }
  return groups.sort((a, b) => b.createdAt - a.createdAt || a.key.localeCompare(b.key))
}

export function filterHistoryTaskGroups(
  groups: readonly HistoryTaskGroup[],
  query: string,
): readonly HistoryTaskGroup[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups.filter((group) =>
    [group.title, group.summary, group.memberName, group.taskId,
      ...group.deliveries.flatMap(({ delivery }) => [delivery.title, delivery.summary, delivery.memberName, delivery.pageLabel])]
      .join('\n').toLowerCase().includes(q))
}
