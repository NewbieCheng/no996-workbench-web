/**
 * Pure auto-memory derivations for the 记忆 client.
 *
 * Everything here maps existing Host `/auto/overview` payloads without
 * inventing data: real stage counts, receipt delivery checks, review-source
 * de-duplication, turn ordering and the auto-settings form/payload helpers.
 * No React, DOM, network or module state lives in this file.
 */
import {
  AUTO_REASON_LABEL,
  AUTO_STAGE_LABEL,
  AUTO_STATUS_LABEL,
} from './labels'
import type { AutoSettingsForm, MemoryActivityItemStatus } from './types'

export function autoReasonLabel(code?: string | null): string {
  if (!code) return '—'
  return AUTO_REASON_LABEL[code] ?? code
}

export function autoTurnTimestamp(turn: any): string {
  return String(turn?.claimedAt ?? turn?.createdAt ?? '')
}

export function latestAutoTurn(turns: any): any | null {
  const list = Array.isArray(turns) ? turns.filter((turn) => turn && typeof turn === 'object') : []
  if (list.length === 0) return null
  return [...list].sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))[0]
}

/**
 * Real per-stage counts for one native turn. `retrieved` counts unique
 * candidates that reached retrieval; `assembled` is assembled OR carried;
 * `carried` only items the engine observed inside the real request; and
 * `referenced` only explicit answer citations. Never promotes assembled→carried.
 */
export function autoStageCounts(turn: any): { retrieved: number; assembled: number; carried: number; referenced: number } {
  const items: any[] = Array.isArray(turn?.items) ? turn.items.filter((item: any) => item && typeof item === 'object') : []
  let retrieved = items.length
  if (Array.isArray(turn?.retrieved)) {
    const keys = new Set<string>()
    for (const item of [...turn.retrieved, ...items]) {
      if (!item || typeof item !== 'object') continue
      keys.add(`${item.kind ?? ''}:${item.sourceKey ?? item.rel ?? item.id ?? ''}`)
    }
    retrieved = Math.max(items.length, keys.size)
  }
  const assembled = items.filter((item) => item.stage === 'assembled' || item.stage === 'carried').length
  const carried = items.filter((item) => item.stage === 'carried').length
  const referencedArray = Array.isArray(turn?.referenced) ? turn.referenced.length : 0
  const referencedFlags = items.filter((item) => item.referenced === true).length
  return { retrieved, assembled, carried, referenced: Math.max(referencedArray, referencedFlags) }
}

export function receiptAttachments(receipt: any): any[] {
  return Array.isArray(receipt?.attachments) ? receipt.attachments.filter((item: any) => item && typeof item === 'object') : []
}

/** A "delivered" receipt without a real attachment reference is never a delivery. */
export function receiptEffectiveStatus(receipt: any): 'delivered' | 'failed' {
  if (receipt?.status === 'delivered' && receiptAttachments(receipt).length > 0) return 'delivered'
  return 'failed'
}

export function receiptFailureText(receipt: any): string | null {
  if (receipt?.failureReason) return String(receipt.failureReason)
  if (receipt?.status === 'delivered' && receiptAttachments(receipt).length === 0) {
    return '成功回执缺少真实附件引用，不算交付'
  }
  if (receipt?.status === 'failed') return '工具未返回可交付结果（未提供失败原因）'
  return null
}

/** Knowledge sources needing review: prefer Host-provided records, also surface flagged knowledge items. */
export function collectReviewSources(overview: any): any[] {
  const found: any[] = []
  const seen = new Set<string>()
  const add = (source: any, fallbackState?: string) => {
    if (!source || typeof source !== 'object') return
    const key = `${source.id ?? ''}:${source.rel ?? ''}:${source.sourceKey ?? ''}`
    if (seen.has(key)) return
    seen.add(key)
    found.push({
      sourceKey: source.sourceKey ?? null,
      id: source.id ?? null,
      rel: source.rel ?? source.sourceKey ?? null,
      title: source.title || source.rel || source.id || '未命名知识源',
      state: typeof source.state === 'string' ? source.state : fallbackState,
      stale: source.stale === true,
      needsReview: source.needsReview === true,
      reason: source.reason ?? null,
    })
  }
  const sourceRecords: any[] = Array.isArray(overview?.sources)
    ? overview.sources
    : overview?.sources && typeof overview.sources === 'object'
      ? Object.values(overview.sources)
      : []
  if (sourceRecords.length > 0) {
    for (const source of sourceRecords) {
      if (!source || typeof source !== 'object') continue
      const state = typeof source.state === 'string' ? source.state : ''
      const flagged =
        source.needsReview === true ||
        source.stale === true ||
        source.available === false ||
        ['stale', 'missing', 'unavailable', 'needsReview', 'invalid'].includes(state)
      if (flagged) add(source)
    }
  }
  const turns: any[] = Array.isArray(overview?.turns) ? overview.turns : []
  for (const turn of turns) {
    for (const list of [turn?.items, turn?.retrieved]) {
      if (!Array.isArray(list)) continue
      for (const item of list) {
        if (!item || item.kind !== 'knowledge') continue
        if (item.stale !== true && item.needsReview !== true) continue
        add(item, item.stale === true ? 'stale' : 'needsReview')
      }
    }
  }
  return found
}

export function reviewSourceBadge(source: any): string {
  if (source.state === 'missing') return '来源缺失'
  if (source.state === 'unavailable') return '来源不可用'
  if (source.state === 'stale' || source.stale === true) return '来源已失效'
  if (source.state === 'needsReview' || source.needsReview === true) return '待复核'
  return '待复核'
}

export function formatTime(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function formatChars(count: number, total: number): string {
  return `${count} / ${total} 字符`
}

export function describeScope(scope: any): string {
  return (
    [
      scope?.personaId ? `persona=${scope.personaId}` : null,
      scope?.productId ? `product=${scope.productId}` : null,
      scope?.channel ? `channel=${scope.channel}` : null,
      scope?.projectId ? `project=${scope.projectId}` : null,
    ]
      .filter(Boolean)
      .join(' · ') || '通用（未绑定任何范围）'
  )
}

export function truncate(text: string, max: number): string {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

export function parseTimestampMs(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string' || value.trim() === '') return undefined
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : undefined
}

export function stageShortLabel(stage: unknown): string {
  if (stage === 'carried') return '已携带'
  if (stage === 'assembled') return '已组装'
  if (stage === 'retrieved') return '已检索'
  return AUTO_STAGE_LABEL[String(stage)] ?? '—'
}

export function turnStatusLabel(turn: any): string {
  if (turn?.paused === true || turn?.recallOutcome === 'paused') return '已暂停'
  if (turn?.status === 'skipped' && turn?.recallOutcome === 'skipped') return '已跳过'
  if (turn?.status === 'degraded' || turn?.recallOutcome === 'degraded') return '降级'
  return AUTO_STATUS_LABEL[turn?.status] ?? turn?.status ?? '自动记忆'
}

export function turnActivityStatus(turn: any): MemoryActivityItemStatus {
  if (turn?.paused === true || turn?.recallOutcome === 'paused') return 'canceled'
  if (turn?.recallOutcome === 'degraded' || turn?.status === 'degraded') return 'attention'
  switch (turn?.status) {
    case 'completed':
      return 'done'
    case 'failed':
      return 'failed'
    case 'aborted':
      return 'canceled'
    case 'skipped':
      return 'inactive'
    case 'claimed':
    case 'assembled':
    case 'carried':
      return 'running'
    default:
      return turn?.recallOutcome === 'empty' || turn?.recallOutcome === 'disabled' || turn?.recallOutcome === 'skipped'
        ? 'inactive'
        : 'done'
  }
}

export function sortedAutoTurns(auto: any): any[] {
  const list: any[] = Array.isArray(auto?.turns) ? auto.turns.filter((turn: any) => turn && typeof turn === 'object') : []
  return [...list].sort((a: any, b: any) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))
}

export function sortedAutoNotes(auto: any): any[] {
  return Array.isArray(auto?.notes)
    ? [...auto.notes]
        .filter((note: any) => note && typeof note === 'object')
        .sort((a: any, b: any) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    : []
}

export function sortedAutoReceipts(auto: any): any[] {
  return Array.isArray(auto?.receipts)
    ? [...auto.receipts]
        .filter((receipt: any) => receipt && typeof receipt === 'object')
        .sort((a: any, b: any) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    : []
}

export function latestTurnItems(auto: any): any[] {
  const latest = latestAutoTurn(auto?.turns)
  return latest && Array.isArray(latest.items) ? latest.items.filter((item: any) => item && typeof item === 'object') : []
}

export const AUTO_SETTINGS_FALLBACK: AutoSettingsForm = {
  autoRecall: true,
  shortNotes: true,
  autoAggregate: false,
  retentionDays: '7',
}

export function autoFormFromSettings(settings: any, fallback?: AutoSettingsForm | null): AutoSettingsForm {
  const base: AutoSettingsForm = fallback ?? AUTO_SETTINGS_FALLBACK
  if (!settings || typeof settings !== 'object') return { ...base }
  const days = Number(settings.retentionDays)
  return {
    autoRecall: typeof settings.autoRecall === 'boolean' ? settings.autoRecall : base.autoRecall,
    shortNotes: typeof settings.shortNotes === 'boolean' ? settings.shortNotes : base.shortNotes,
    autoAggregate: typeof settings.autoAggregate === 'boolean' ? settings.autoAggregate : base.autoAggregate,
    retentionDays: Number.isInteger(days) && days >= 1 && days <= 365 ? String(days) : base.retentionDays,
  }
}

/** 1–365 integer or null; the caller keeps its own validation copy. */
export function parseRetentionDays(value: unknown): number | null {
  const days = Number(value)
  return Number.isInteger(days) && days >= 1 && days <= 365 ? days : null
}

export function buildAutoSettingsPayload(form: AutoSettingsForm, revision: unknown): Record<string, unknown> | null {
  const days = parseRetentionDays(form.retentionDays)
  if (days === null) return null
  const body: Record<string, unknown> = {
    autoRecall: form.autoRecall,
    shortNotes: form.shortNotes,
    autoAggregate: form.autoAggregate,
    retentionDays: days,
  }
  if (typeof revision === 'number') body.expectedRevision = revision
  return body
}
