/**
 * Pure Moments-studio model: local date/week helpers, schedule-slot rules,
 * draft normalization (including read-only legacy mapping) and draft text.
 * No React, DOM, host or storage access.
 */
import type { StudioContext, StudioReference } from '../../types.ts'
import {
  KIND_LABEL,
  type MomentCandidate,
  type MomentKind,
  type MomentSchedule,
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

/* ---------- 草稿模型（新结构 + 旧结构只读映射） ---------- */

export function validRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && Array.isArray(refs) && refs.some((ref) => ref.id === candidate)
    ? candidate
    : ''
}

export function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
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
    const rawCandidates = Array.isArray(value.candidates) ? value.candidates : []
    for (const item of rawCandidates.slice(0, 2)) {
      if (!item || typeof item !== 'object') continue
      const record = item as Partial<MomentCandidate>
      const body = cleanText(record.body, 5000).trim()
      if (!body || (record.kind !== 'daily' && record.kind !== 'opinion')) continue
      candidates.push({
        batchId: cleanText(record.batchId, 80) || 'legacy-batch',
        kind: record.kind,
        body,
      })
    }
    const schedules: MomentSchedule[] = []
    const seen = new Set<string>()
    const rawSchedules = Array.isArray(value.schedules) ? value.schedules : []
    for (const item of rawSchedules.slice(0, 500)) {
      if (!item || typeof item !== 'object') continue
      const record = item as Partial<MomentSchedule>
      const id = cleanText(record.id, 120).trim()
      const body = cleanText(record.body, 5000).trim()
      const scheduledAt = cleanText(record.scheduledAt, 20)
      if (!id || !body || seen.has(id) || !isValidScheduleTime(scheduledAt)) continue
      seen.add(id)
      schedules.push({
        id,
        sourceKey: cleanText(record.sourceKey, 160),
        kind: record.kind === 'daily' || record.kind === 'opinion' ? record.kind : 'manual',
        body,
        scheduledAt,
      })
    }
    return {
      idea: cleanText(value.idea, 1200),
      personaRefId,
      productRefId,
      candidates,
      schedules,
    }
  }

  /* 旧草稿只读映射：businessPurpose → 素材输入；copyItems → 发布安排；planItems 选题兜底。 */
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
  const schedules: MomentSchedule[] = []
  const seenCopy = new Set<string>()
  const rawCopies = Array.isArray(legacy.copyItems) ? legacy.copyItems : []
  rawCopies.slice(0, 500).forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const record = item as { id?: unknown; date?: unknown; body?: unknown }
    const id = cleanText(record.id, 120).trim()
    const body = cleanText(record.body, 5000).trim()
    if (!id || !body || seenCopy.has(id)) return
    seenCopy.add(id)
    const date = isValidDateKey(record.date) ? record.date : toDateKey(new Date())
    schedules.push({
      id: `legacy-${id}`,
      sourceKey: '',
      kind: 'manual',
      body,
      scheduledAt: `${date}T20:00`,
    })
    void index
  })
  const plannedTexts = new Set(schedules.map((item) => item.body))
  const rawPlans = Array.isArray(legacy.planItems) ? legacy.planItems : []
  for (const item of rawPlans.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; date?: unknown; topic?: unknown }
    const topic = cleanText(record.topic, 500).trim()
    const id = cleanText(record.id, 120).trim()
    if (!topic || !id || plannedTexts.has(topic)) continue
    plannedTexts.add(topic)
    const date = isValidDateKey(record.date) ? record.date : toDateKey(new Date())
    schedules.push({
      id: `legacy-plan-${id}`,
      sourceKey: '',
      kind: 'manual',
      body: topic,
      scheduledAt: `${date}T20:00`,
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

/* ---------- 候选与发布安排的纯编辑操作 ---------- */

export function candidateKey(candidate: MomentCandidate): string {
  return `${candidate.batchId}:${candidate.kind}`
}

export function updateCandidateBody(
  candidates: readonly MomentCandidate[],
  key: string,
  body: string,
): MomentCandidate[] {
  return candidates.map((item) => (candidateKey(item) === key ? { ...item, body } : item))
}

export function updateScheduleBodyForSource(
  schedules: readonly MomentSchedule[],
  sourceKey: string,
  body: string,
): MomentSchedule[] {
  return schedules.map((item) => (item.sourceKey === sourceKey ? { ...item, body } : item))
}

export function removeSchedulesForSource(schedules: readonly MomentSchedule[], sourceKey: string): MomentSchedule[] {
  return schedules.filter((item) => item.sourceKey !== sourceKey)
}

export function updateScheduleTime(
  schedules: readonly MomentSchedule[],
  id: string,
  scheduledAt: string,
): MomentSchedule[] {
  if (!isValidScheduleTime(scheduledAt)) return [...schedules]
  return schedules.map((item) => (item.id === id ? { ...item, scheduledAt } : item))
}

export function removeScheduleById(schedules: readonly MomentSchedule[], id: string): MomentSchedule[] {
  return schedules.filter((item) => item.id !== id)
}

export function sortSchedules(schedules: readonly MomentSchedule[]): MomentSchedule[] {
  return [...schedules].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
}

export interface MomentsDraftTextInput {
  readonly idea: string
  readonly persona: StudioReference | null
  readonly product: StudioReference | null
  readonly candidates: readonly MomentCandidate[]
  readonly schedules: readonly MomentSchedule[]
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
    lines.push('', '发布安排（手动发布）：')
    for (const item of sortSchedules(input.schedules)) {
      lines.push(`- ${formatSlotLabel(item.scheduledAt)} · ${KIND_LABEL[item.kind]}：${item.body}`)
    }
  }
  return lines.join('\n')
}

export { KIND_LABEL }
