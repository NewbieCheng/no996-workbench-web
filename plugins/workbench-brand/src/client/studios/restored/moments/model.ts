/**
 * Pure Moments-studio model: local date helpers, date-based publish-plan
 * rules, stable ids, draft normalization (including read-only legacy mapping)
 * and draft text. No React, DOM, host or storage access.
 */
import type { StudioContext, StudioReference } from '../../types.ts'
import {
  KIND_LABEL,
  type MomentCandidate,
  type MomentDayPlan,
  type MomentKind,
  type MomentPlanItem,
  type MomentSource,
  type MomentsDraft,
} from './options.ts'

/* ---------- 本地日期工具（纯函数，SSR 安全） ---------- */

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

export function startOfWeek(date: Date): Date {
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  result.setDate(result.getDate() + diff)
  return result
}

export interface WeekRange {
  readonly weekStart: string
  readonly weekEnd: string
  readonly dates: readonly string[]
}

export function weekRange(anchor: Date): WeekRange {
  const monday = startOfWeek(anchor)
  const dates: string[] = []
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)
    dates.push(toDateKey(day))
  }
  return { weekStart: dates[0] ?? '', weekEnd: dates[6] ?? '', dates }
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = parseDateKey(value)
  return !Number.isNaN(parsed.getTime()) && toDateKey(parsed) === value
}

export function isValidScheduleTime(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
}

/** 下一个建议发布时间：今天 20:00（已过则明天），与已有安排冲突时顺延到次日 20:00。 */
export function nextSlotTime(existing: readonly string[]): string {
  const taken = new Set(existing)
  const candidate = new Date()
  candidate.setHours(20, 0, 0, 0)
  if (candidate.getTime() <= Date.now()) candidate.setDate(candidate.getDate() + 1)
  const format = (date: Date): string =>
    `${toDateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const value = format(candidate)
    if (!taken.has(value)) return value
    candidate.setDate(candidate.getDate() + 1)
    candidate.setHours(20, 0, 0, 0)
  }
  return format(candidate)
}

export function formatSlotLabel(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
  if (!match) return value
  return `${match[2]}月${match[3]}日 ${match[4]}:${match[5]}`
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

/** 12月25日 */
export function formatPlanDate(date: string): string {
  if (!isValidDateKey(date)) return date
  const parsed = parseDateKey(date)
  return `${parsed.getMonth() + 1}月${parsed.getDate()}日`
}

/** 12月25日 · 周五 */
export function formatPlanDateLabel(date: string): string {
  if (!isValidDateKey(date)) return date
  const parsed = parseDateKey(date)
  return `${parsed.getMonth() + 1}月${parsed.getDate()}日 · ${WEEKDAY_LABELS[parsed.getDay()] ?? ''}`
}

/* ---------- 草稿模型（新结构 + 旧结构只读映射） ---------- */

export function validRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && Array.isArray(refs) && refs.some((ref) => ref.id === candidate)
    ? candidate
    : ''
}

export function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

/** Time suggestion is free text; whitespace is collapsed and the length bounded. */
export function cleanTimeHint(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 40) : ''
}

export function normalizeMomentSource(raw: unknown): MomentSource | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const record = raw as Record<string, unknown>
  if (record.kind !== 'ai') return undefined
  const runId = cleanText(record.runId, 120).trim()
  const sessionId = cleanText(record.sessionId, 160).trim()
  const turn = typeof record.turn === 'number' && Number.isFinite(record.turn) ? record.turn : undefined
  const seq = typeof record.seq === 'number' && Number.isFinite(record.seq) ? record.seq : undefined
  if (!runId && !sessionId && turn === undefined && seq === undefined) return undefined
  return {
    kind: 'ai',
    ...(runId ? { runId } : {}),
    ...(sessionId ? { sessionId } : {}),
    ...(turn !== undefined ? { turn } : {}),
    ...(seq !== undefined ? { seq } : {}),
  }
}

export function normalizeMomentCandidate(raw: unknown): MomentCandidate | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const body = cleanText(record.body, 5000).trim()
  if (!body || (record.kind !== 'daily' && record.kind !== 'opinion')) return null
  const batchId = cleanText(record.batchId, 80).trim() || 'legacy-batch'
  const id = cleanText(record.id, 160).trim() || `${batchId}:${record.kind}`
  const source = normalizeMomentSource(record.source)
  return {
    id,
    batchId,
    kind: record.kind,
    body,
    ...(source ? { source } : {}),
  }
}

/**
 * Normalize one plan item. New-shape items must carry a valid date (or the
 * legacy `scheduledAt` datetime); legacy callers may pass a fallback date.
 */
export function normalizePlanItem(raw: unknown, fallbackDate?: string): MomentPlanItem | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const id = cleanText(record.id, 120).trim()
  const body = cleanText(record.body, 5000).trim()
  if (!id || !body) return null
  const scheduledAt = cleanText(record.scheduledAt, 20)
  const scheduledValid = isValidScheduleTime(scheduledAt)
  let date = isValidDateKey(record.date) ? record.date : ''
  if (!date && scheduledValid) date = scheduledAt.slice(0, 10)
  if (!date && fallbackDate && isValidDateKey(fallbackDate)) date = fallbackDate
  if (!date) return null
  let timeHint: string
  if (typeof record.timeHint === 'string') timeHint = cleanTimeHint(record.timeHint)
  else if (scheduledValid) timeHint = scheduledAt.slice(11, 16)
  else timeHint = '20:00'
  const kind: MomentKind = record.kind === 'daily' || record.kind === 'opinion' ? record.kind : 'manual'
  const source = normalizeMomentSource(record.source)
  return {
    id,
    sourceKey: cleanText(record.sourceKey, 160),
    kind,
    body,
    date,
    timeHint,
    origin: record.origin === 'ai' ? 'ai' : 'manual',
    ...(source ? { source } : {}),
  }
}

export function normalizeMomentsDraft(
  raw: unknown,
  products: readonly StudioReference[],
  personas: readonly StudioReference[],
): MomentsDraft {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const isNewShape =
    typeof value.idea === 'string' || Array.isArray(value.schedules) || Array.isArray(value.candidates)
  const productRefId = validRefId(products, value.productRefId)
  const personaRefId = validRefId(personas, value.personaRefId)

  if (isNewShape) {
    const candidates: MomentCandidate[] = []
    const seenCandidates = new Set<string>()
    const rawCandidates = Array.isArray(value.candidates) ? value.candidates : []
    for (const item of rawCandidates.slice(0, 8)) {
      const candidate = normalizeMomentCandidate(item)
      if (!candidate || seenCandidates.has(candidate.id)) continue
      seenCandidates.add(candidate.id)
      candidates.push(candidate)
    }
    const schedules: MomentPlanItem[] = []
    const seen = new Set<string>()
    const rawSchedules = Array.isArray(value.schedules) ? value.schedules : []
    for (const item of rawSchedules.slice(0, 500)) {
      const planItem = normalizePlanItem(item)
      if (!planItem || seen.has(planItem.id)) continue
      seen.add(planItem.id)
      schedules.push(planItem)
    }
    return {
      idea: cleanText(value.idea, 1200),
      personaRefId,
      productRefId,
      candidates,
      schedules,
    }
  }

  /* 旧草稿只读映射：businessPurpose → 素材输入；copyItems → 发布计划；planItems 选题兜底。 */
  const legacy = value as {
    config?: {
      businessPurpose?: unknown
      coreTasks?: unknown
      productRefId?: unknown
      personaRefId?: unknown
    }
    copyItems?: unknown
    planItems?: unknown
  }
  const today = toDateKey(new Date())
  const schedules: MomentPlanItem[] = []
  const seenCopy = new Set<string>()
  const rawCopies = Array.isArray(legacy.copyItems) ? legacy.copyItems : []
  for (const item of rawCopies.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; date?: unknown; body?: unknown }
    const id = cleanText(record.id, 120).trim()
    const body = cleanText(record.body, 5000).trim()
    if (!id || !body || seenCopy.has(id)) continue
    seenCopy.add(id)
    const date = isValidDateKey(record.date) ? record.date : today
    schedules.push({
      id: `legacy-${id}`,
      sourceKey: '',
      kind: 'manual',
      body,
      date,
      timeHint: '20:00',
      origin: 'manual',
    })
  }
  const plannedTexts = new Set(schedules.map((item) => item.body))
  const rawPlans = Array.isArray(legacy.planItems) ? legacy.planItems : []
  for (const item of rawPlans.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; date?: unknown; topic?: unknown }
    const topic = cleanText(record.topic, 500).trim()
    const id = cleanText(record.id, 120).trim()
    if (!topic || !id || plannedTexts.has(topic)) continue
    plannedTexts.add(topic)
    const date = isValidDateKey(record.date) ? record.date : today
    schedules.push({
      id: `legacy-plan-${id}`,
      sourceKey: '',
      kind: 'manual',
      body: topic,
      date,
      timeHint: '20:00',
      origin: 'manual',
    })
  }
  const idea = cleanText(legacy.config?.businessPurpose, 1200) || cleanText(legacy.config?.coreTasks, 1200)
  return {
    idea,
    personaRefId: validRefId(personas, legacy.config?.personaRefId) || personaRefId,
    productRefId: validRefId(products, legacy.config?.productRefId) || productRefId,
    candidates: [],
    schedules,
  }
}

export function momentsTitleOf(data: MomentsDraft): string {
  const idea = data.idea.trim()
  return idea ? `朋友圈 · ${idea.slice(0, 40)}` : '朋友圈快捷创作草稿'
}

export function momentsSummaryOf(data: MomentsDraft): string {
  return `${data.schedules.length} 条待发布安排`
}

export function scopeKeyOf(context: StudioContext | undefined): string {
  return [context?.spaceId ?? '', context?.projectId ?? '', context?.projectName ?? ''].join('::')
}

/* ---------- 候选与发布计划的纯编辑操作 ---------- */

/** Stable candidate identity: explicit id when present, legacy batch:kind otherwise. */
export function candidateKey(candidate: MomentCandidate): string {
  const id = typeof candidate.id === 'string' ? candidate.id.trim() : ''
  return id || `${candidate.batchId}:${candidate.kind}`
}

export function updateCandidateBody(
  candidates: readonly MomentCandidate[],
  key: string,
  body: string,
): MomentCandidate[] {
  return candidates.map((item) => (candidateKey(item) === key ? { ...item, body } : item))
}

export function removeCandidateById(
  candidates: readonly MomentCandidate[],
  id: string,
): MomentCandidate[] {
  return candidates.filter((item) => item.id !== id)
}

export function updateScheduleBodyForSource(
  schedules: readonly MomentPlanItem[],
  sourceKey: string,
  body: string,
): MomentPlanItem[] {
  return schedules.map((item) => (item.sourceKey === sourceKey ? { ...item, body } : item))
}

/**
 * Sync adopted plan items that still carry the candidate's previous body.
 * A plan item manually edited to different text is left untouched.
 */
export function syncAdoptedPlanBody(
  schedules: readonly MomentPlanItem[],
  sourceKey: string,
  previousBody: string,
  nextBody: string,
): MomentPlanItem[] {
  if (previousBody === nextBody) return [...schedules]
  return schedules.map((item) =>
    item.sourceKey === sourceKey && item.body === previousBody ? { ...item, body: nextBody } : item,
  )
}

export function removeSchedulesForSource(
  schedules: readonly MomentPlanItem[],
  sourceKey: string,
): MomentPlanItem[] {
  return schedules.filter((item) => item.sourceKey !== sourceKey)
}

/** Compatibility helper: apply a datetime-local value as date + HH:mm hint. */
export function updateScheduleTime(
  schedules: readonly MomentPlanItem[],
  id: string,
  scheduledAt: string,
): MomentPlanItem[] {
  if (!isValidScheduleTime(scheduledAt)) return [...schedules]
  const date = scheduledAt.slice(0, 10)
  const timeHint = scheduledAt.slice(11, 16)
  return schedules.map((item) => (item.id === id ? { ...item, date, timeHint } : item))
}

export function updatePlanItemDate(
  schedules: readonly MomentPlanItem[],
  id: string,
  date: string,
): MomentPlanItem[] {
  if (!isValidDateKey(date)) return [...schedules]
  return schedules.map((item) => (item.id === id ? { ...item, date } : item))
}

export function updatePlanItemTimeHint(
  schedules: readonly MomentPlanItem[],
  id: string,
  timeHint: string,
): MomentPlanItem[] {
  const cleaned = cleanTimeHint(timeHint)
  return schedules.map((item) => (item.id === id ? { ...item, timeHint: cleaned } : item))
}

export function updatePlanItemBody(
  schedules: readonly MomentPlanItem[],
  id: string,
  body: string,
): MomentPlanItem[] {
  const cleaned = cleanText(body, 5000).trim()
  if (!cleaned) return [...schedules]
  return schedules.map((item) => (item.id === id ? { ...item, body: cleaned } : item))
}

export function removeScheduleById(schedules: readonly MomentPlanItem[], id: string): MomentPlanItem[] {
  return schedules.filter((item) => item.id !== id)
}

export function addPlanItem(
  schedules: readonly MomentPlanItem[],
  item: MomentPlanItem,
): MomentPlanItem[] {
  if (schedules.some((existing) => existing.id === item.id)) return [...schedules]
  return [...schedules, item]
}

/** Deterministic next stable id: plan-1, plan-2, … based on existing ids. */
export function nextPlanItemId(schedules: readonly MomentPlanItem[]): string {
  let max = 0
  for (const item of schedules) {
    const match = /^plan-(\d+)$/.exec(item.id)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `plan-${max + 1}`
}

/** Swap a plan item with its neighbour inside the same date section. */
export function movePlanItemWithinDay(
  schedules: readonly MomentPlanItem[],
  id: string,
  direction: -1 | 1,
): MomentPlanItem[] {
  const index = schedules.findIndex((item) => item.id === id)
  if (index < 0) return [...schedules]
  const date = schedules[index]!.date
  const sameDateIndices = schedules
    .map((item, itemIndex) => (item.date === date ? itemIndex : -1))
    .filter((itemIndex) => itemIndex >= 0)
  const position = sameDateIndices.indexOf(index)
  const targetPosition = position + direction
  if (targetPosition < 0 || targetPosition >= sameDateIndices.length) return [...schedules]
  const swapIndex = sameDateIndices[targetPosition]!
  const next = [...schedules]
  next[index] = schedules[swapIndex]!
  next[swapIndex] = schedules[index]!
  return next
}

/** Stable sort by date; order inside a date is preserved. */
export function sortSchedules(schedules: readonly MomentPlanItem[]): MomentPlanItem[] {
  return [...schedules].sort((a, b) => a.date.localeCompare(b.date))
}

export function dayPlanId(date: string): string {
  return `day:${date}`
}

/** Group plan items into date sections sorted by date, preserving item order. */
export function groupPlanByDate(schedules: readonly MomentPlanItem[]): MomentDayPlan[] {
  const buckets = new Map<string, MomentPlanItem[]>()
  for (const item of schedules) {
    const list = buckets.get(item.date) ?? []
    list.push(item)
    buckets.set(item.date, list)
  }
  return [...buckets.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, items]) => ({ id: dayPlanId(date), date, items }))
}

/** First free suggestion among common evening slots; purely a text default. */
export function suggestTimeHint(existing: readonly string[]): string {
  const taken = new Set(existing)
  for (const hint of ['20:00', '20:30', '21:00', '21:30', '22:00']) {
    if (!taken.has(hint)) return hint
  }
  return '20:00'
}

export interface MomentsDraftTextInput {
  readonly idea: string
  readonly persona: StudioReference | null
  readonly product: StudioReference | null
  readonly candidates: readonly MomentCandidate[]
  readonly schedules: readonly MomentPlanItem[]
}

export function buildMomentsDraftText(input: MomentsDraftTextInput): string {
  const lines: string[] = ['朋友圈快捷创作 · 本地草稿']
  if (input.idea.trim()) lines.push(`素材输入：${input.idea.trim()}`)
  if (input.persona) lines.push(`人设：${input.persona.label}`)
  if (input.product) lines.push(`产品：${input.product.label}`)
  for (const candidate of input.candidates) {
    lines.push('', `${KIND_LABEL[candidate.kind]}（候选）：\n${candidate.body}`)
  }
  if (input.schedules.length > 0) {
    lines.push('', '发布计划（手动发布，不自动发送）：')
    for (const day of groupPlanByDate(input.schedules)) {
      lines.push(formatPlanDateLabel(day.date))
      for (const item of day.items) {
        const hint = item.timeHint ? `${item.timeHint} · ` : ''
        lines.push(`- ${hint}${KIND_LABEL[item.kind]}：${item.body}`)
      }
    }
  }
  return lines.join('\n')
}

export { KIND_LABEL }
