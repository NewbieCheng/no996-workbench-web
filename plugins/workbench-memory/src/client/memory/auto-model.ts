/**
 * Pure auto-memory derivations for the 记忆 client.
 *
 * Everything here maps existing Host `/auto/overview` payloads without
 * inventing data: real stage counts, receipt delivery checks, review-source
 * de-duplication, turn ordering and the auto-settings form/payload helpers.
 * No React, DOM, network or module state lives in this file.
 */
import {
  AUTO_OUTCOME_LABEL,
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

/** Prototype-style day/time label for user-facing activity rows, in local time. */
export function formatDayTime(iso?: string | null, now: Date = new Date()): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return String(iso)
  const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  if (dayDiff === 0) return `今天 ${time}`
  if (dayDiff === 1) return `昨天 ${time}`
  return `${date.getMonth() + 1}月${date.getDate()}日 ${time}`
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
  autoPropose: true,
  autoAggregate: false,
  retentionDays: '7',
}

export function autoFormFromSettings(settings: any, fallback?: AutoSettingsForm | null): AutoSettingsForm {
  const base: AutoSettingsForm = fallback ?? AUTO_SETTINGS_FALLBACK
  if (!settings || typeof settings !== 'object') return { ...base }
  const days = Number(settings.retentionDays)
  const shortNotes = typeof settings.shortNotes === 'boolean' ? settings.shortNotes : base.shortNotes
  return {
    autoRecall: typeof settings.autoRecall === 'boolean' ? settings.autoRecall : base.autoRecall,
    shortNotes,
    // Older Host states have no autoPropose. Their effective shortNotes switch
    // is the migration source, so nobody who had proposals turned off through
    // the old combined switch gets them silently re-enabled by an upgrade.
    autoPropose:
      typeof settings.autoPropose === 'boolean'
        ? settings.autoPropose
        : typeof settings.shortNotes === 'boolean'
          ? settings.shortNotes
          : base.autoPropose,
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
    autoPropose: form.autoPropose !== false,
    autoAggregate: form.autoAggregate,
    retentionDays: days,
  }
  if (typeof revision === 'number') body.expectedRevision = revision
  return body
}

/** Partial payload for the master “自动记忆” switch: only suggestion generation changes. */
export function buildAutoProposeSettingsPayload(next: boolean, revision: unknown): Record<string, unknown> {
  const body: Record<string, unknown> = { autoPropose: next === true }
  if (typeof revision === 'number') body.expectedRevision = revision
  return body
}

/* --------------------------- learning activities -------------------------- */

export type LearningActivityState = 'pending' | 'accepted' | 'rejected'

export interface LearningActivity {
  proposalId: string
  state: LearningActivityState
  title: string
  body: string
  sourceLabel: string
  turnKey: string | null
  createdAt: string | null
  reviewedAt: string | null
  activityAt: string
}

const PROPOSAL_SOURCE_LABEL: Record<string, string> = {
  conversation: '来自对话记录',
  manual: '来自手动记录',
  document: '来自资料记录',
}

function learningObject(value: unknown): Record<string, any> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : null
}

function learningList(value: unknown): any[] {
  if (Array.isArray(value)) return value.filter((item) => learningObject(item) !== null)
  const object = learningObject(value)
  return object ? Object.values(object).filter((item) => learningObject(item) !== null) : []
}

function firstNonEmptyLine(value: unknown): string {
  return String(value ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? ''
}

export function normalizeLearningState(value: unknown): LearningActivityState | null {
  if (value === 'pending' || value === 'proposed') return 'pending'
  if (value === 'accepted') return 'accepted'
  if (value === 'rejected') return 'rejected'
  return null
}

/**
 * Map the newest auto candidates (preferred) or snapshot proposals to the
 * three user-visible learning states. Proposal rows remain authoritative for
 * title/body/status; notes only supply a real source summary by turnKey.
 */
export function buildLearningActivities(input: {
  candidates?: unknown
  proposals?: unknown
  notes?: unknown
} = {}): LearningActivity[] {
  const proposalInput: any = input.proposals
  const proposals = learningList(Array.isArray(proposalInput) ? proposalInput : proposalInput?.proposals)
  const proposalById = new Map<string, Record<string, any>>()
  for (const proposal of proposals) {
    if (typeof proposal?.id === 'string' && proposal.id && !proposalById.has(proposal.id)) {
      proposalById.set(proposal.id, proposal)
    }
  }

  const noteByTurnKey = new Map<string, Record<string, any>>()
  const notes = learningList(input.notes).sort((a, b) =>
    String(b?.createdAt ?? '').localeCompare(String(a?.createdAt ?? '')),
  )
  for (const note of notes) {
    if (typeof note?.turnKey === 'string' && note.turnKey && !noteByTurnKey.has(note.turnKey)) {
      noteByTurnKey.set(note.turnKey, note)
    }
  }

  const activities: LearningActivity[] = []
  const seen = new Set<string>()
  const add = (proposalId: unknown, state: LearningActivityState | null, candidate?: Record<string, any> | null) => {
    if (typeof proposalId !== 'string' || !proposalId || !state || seen.has(proposalId)) return
    const proposal = proposalById.get(proposalId) ?? null
    const turnKey =
      (typeof candidate?.turnKey === 'string' && candidate.turnKey) ||
      (typeof proposal?.turnKey === 'string' && proposal.turnKey) ||
      null
    const note = turnKey ? noteByTurnKey.get(turnKey) ?? null : null
    const createdAt =
      (typeof proposal?.createdAt === 'string' && proposal.createdAt) ||
      (typeof candidate?.createdAt === 'string' && candidate.createdAt) ||
      null
    const reviewedAt =
      state === 'pending'
        ? null
        : (typeof proposal?.reviewedAt === 'string' && proposal.reviewedAt) ||
          (typeof proposal?.updatedAt === 'string' && proposal.updatedAt) ||
          (typeof candidate?.reviewedAt === 'string' && candidate.reviewedAt) ||
          (typeof candidate?.updatedAt === 'string' && candidate.updatedAt) ||
          createdAt
    const sourceGoal = typeof note?.goal === 'string' ? note.goal.trim() : ''
    const sourceLabel =
      sourceGoal
        ? `来自「${sourceGoal}」`
        : (typeof candidate?.sourceLabel === 'string' && candidate.sourceLabel.trim()
            ? candidate.sourceLabel.trim()
            : PROPOSAL_SOURCE_LABEL[String(proposal?.sourceKind ?? candidate?.sourceKind ?? '')] ?? '来自记忆建议记录')
    seen.add(proposalId)
    activities.push({
      proposalId,
      state,
      title:
        (typeof proposal?.proposed?.title === 'string' && proposal.proposed.title.trim()) ||
        (typeof candidate?.proposed?.title === 'string' && candidate.proposed.title.trim()) ||
        (typeof candidate?.title === 'string' && candidate.title.trim()) ||
        '记忆建议',
      body: firstNonEmptyLine(
        proposal?.proposed?.body ?? candidate?.body ?? candidate?.proposed?.body ?? candidate?.sourceText ?? proposal?.sourceText,
      ),
      sourceLabel,
      turnKey,
      createdAt,
      reviewedAt,
      activityAt: reviewedAt ?? createdAt ?? '',
    })
  }

  for (const candidate of learningList(input.candidates)) {
    const proposalId = typeof candidate?.proposalId === 'string' ? candidate.proposalId : null
    const proposal = proposalId ? proposalById.get(proposalId) ?? null : null
    const state = normalizeLearningState(proposal?.status) ?? normalizeLearningState(candidate?.state)
    if (proposalId && state) add(proposalId, state, candidate)
  }

  if (activities.length === 0) {
    for (const proposal of proposals) {
      add(proposal?.id, normalizeLearningState(proposal?.status), null)
    }
  }

  return activities.sort((a, b) => b.activityAt.localeCompare(a.activityAt))
}

/* ----------------------------- turn usage copy ---------------------------- */

export function turnItemTitles(turn: any): string[] {
  const titles: string[] = []
  const seen = new Set<string>()
  for (const list of [turn?.items, turn?.retrieved]) {
    if (!Array.isArray(list)) continue
    for (const item of list) {
      const title = typeof item?.title === 'string' ? item.title.trim() : ''
      if (title && !seen.has(title)) {
        seen.add(title)
        titles.push(title)
      }
    }
  }
  return titles
}

export function buildTurnUsageSummary(turn: any): string {
  if (turn?.paused === true || turn?.recallOutcome === 'paused') return '本轮已暂停，没有查找记忆'
  if (turn?.status === 'failed' || turn?.recallOutcome === 'failed') return '本轮自动记忆失败'
  if (turn?.status === 'degraded' || turn?.recallOutcome === 'degraded') return '本轮自动记忆降级，没有提供记忆'
  if (turn?.recallOutcome === 'disabled') return '自动查找已关闭，本轮没有查找记忆'
  if (turn?.status === 'skipped' || turn?.recallOutcome === 'skipped') return '本轮已跳过自动记忆'
  const counts = autoStageCounts(turn)
  if (counts.retrieved === 0) return '没有找到相关记忆或资料'
  const titles = turnItemTitles(turn)
  if (counts.carried > 0 && counts.referenced > 0) {
    return titles[0] ? `回答中引用了「${titles[0]}」` : '回答中引用了已提供的记忆'
  }
  if (counts.carried > 0) return '已把相关记忆提供给 AI，回答中没有明确引用记录'
  if (counts.assembled > 0) return '找到了相关记忆，但没有实际提供给 AI'
  return '找到了相关记忆或资料，回答中没有引用记录'
}

export function buildTurnUsageEvidence(turn: any): string[] {
  if (turn?.paused === true || turn?.recallOutcome === 'paused') {
    return ['本轮已暂停：没有查找、提供或引用记忆。']
  }
  const counts = autoStageCounts(turn)
  const lines: string[] = []
  if (turn?.recallOutcome) lines.push(`召回结果：${AUTO_OUTCOME_LABEL[String(turn.recallOutcome)] ?? String(turn.recallOutcome)}`)
  if (turn?.status === 'failed' || turn?.recallOutcome === 'failed') lines.push('本轮处理失败。')
  if (turn?.status === 'degraded' || turn?.recallOutcome === 'degraded') lines.push('本轮自动记忆降级，没有实际提供记忆。')
  if (turn?.recallOutcome === 'disabled') lines.push('自动查找已关闭，本轮没有查找记忆。')
  if (counts.retrieved === 0 && !lines.some((line) => line.includes('失败') || line.includes('降级') || line.includes('关闭'))) {
    lines.push('没有找到相关记忆或资料。')
    return lines
  }
  lines.push(`检索命中 ${counts.retrieved} 条`)
  lines.push(`已组装 ${counts.assembled} 条`)
  lines.push(counts.carried > 0 ? `已实际提供 ${counts.carried} 条给 AI` : '没有实际提供给 AI 的证据')
  if (counts.referenced > 0 && counts.carried > 0) lines.push(`回答中明确引用了 ${counts.referenced} 条`)
  else if (counts.referenced > 0) lines.push('有引用标记，但缺少实际提供证据，不能据此确认引用。')
  else lines.push('回答中没有明确引用记录')
  const titles = turnItemTitles(turn)
  if (titles.length > 0) lines.push(`涉及条目：${titles.slice(0, 3).join('、')}${titles.length > 3 ? ` 等 ${titles.length} 条` : ''}`)
  if (turn?.completedReason) lines.push(`结束原因：${autoReasonLabel(String(turn.completedReason))}`)
  return lines
}
