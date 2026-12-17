import type { ConversationSummary } from '../../../shared/conversation-contract.ts'

export interface ConversationHistorySection {
  key: 'today' | 'week' | 'earlier' | 'unknown'
  label: string
  items: ConversationSummary[]
}

function dayStart(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

/**
 * Pure display grouping for real conversation metadata. Unknown timestamps are
 * never guessed or replaced with today's time. Archived items remain listed so
 * they can be restored, but sort after active ones inside the same group.
 */
export function loadConversationHistory(
  items: readonly ConversationSummary[],
  now: Date = new Date(),
): ConversationHistorySection[] {
  const startOfToday = dayStart(now)
  const weekAgo = startOfToday - 6 * 24 * 60 * 60 * 1000
  const sections: Record<ConversationHistorySection['key'], ConversationSummary[]> = {
    today: [],
    week: [],
    earlier: [],
    unknown: [],
  }
  const sorted = [...items].sort((left, right) => {
    if (left.archived !== right.archived) return left.archived ? 1 : -1
    const timeOf = (item: ConversationSummary): number => {
      const raw = item.updatedAt ?? item.createdAt
      const parsed = raw ? new Date(raw).getTime() : Number.NaN
      return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY
    }
    const leftTime = timeOf(left)
    const rightTime = timeOf(right)
    if (leftTime === rightTime) return 0
    return rightTime > leftTime ? 1 : -1
  })
  for (const item of sorted) {
    const raw = item.updatedAt ?? item.createdAt
    if (!raw) {
      sections.unknown.push(item)
      continue
    }
    const time = new Date(raw).getTime()
    if (!Number.isFinite(time)) {
      sections.unknown.push(item)
    } else if (time >= startOfToday) {
      sections.today.push(item)
    } else if (time >= weekAgo) {
      sections.week.push(item)
    } else {
      sections.earlier.push(item)
    }
  }
  const labels: Array<[ConversationHistorySection['key'], string]> = [
    ['today', '今天'],
    ['week', '近 7 天'],
    ['earlier', '更早'],
    ['unknown', '时间未知'],
  ]
  return labels
    .map(([key, label]) => ({ key, label, items: sections[key] }))
    .filter((section) => section.items.length > 0)
}
