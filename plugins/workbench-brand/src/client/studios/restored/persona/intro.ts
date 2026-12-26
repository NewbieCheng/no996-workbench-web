/**
 * 「一句话生成 12 项人设卡」的纯解码、来源判定与确认前校验。
 * 不依赖 React/DOM 或宿主；可被 node --test 直接导入。
 *
 * 领域校验（shared/studio-domains/strategy.ts 的 persona:intro）已把模型 JSON
 * 校验并解码为固定顺序的 12 条文本，按 INTRO_GROUPS 顺序逐项映射，不能再把
 * 文本拼回 JSON 解析。仅当 items 为空时才兼容旧版 JSON 文本。
 */
import {
  INTRO_FIELD_LABELS,
  INTRO_GROUPS,
  INTRO_SOURCE_FROM_USER,
  INTRO_SOURCE_SUGGESTED,
  PROFILE_TEXT_MAX,
} from './options.ts'
import type { IntroFieldKey, PersonaProfile } from './types.ts'

export const INTRO_FIELD_KEYS = INTRO_GROUPS.flatMap((group) => group.fields.map((field) => field.key))

export interface IntroOutcomeLike {
  readonly items?: readonly { readonly text?: unknown }[] | null
  readonly text?: unknown
}

export interface IntroDecodeOk {
  readonly ok: true
  /** 按 INTRO_GROUPS.flatMap(fields) 的固定顺序排列的 12 条文本。 */
  readonly values: string[]
  /** true 表示结果来自 items 为空时的旧版 JSON 文本回退。 */
  readonly legacy: boolean
}

export interface IntroDecodeFailed {
  readonly ok: false
  readonly error: string
}

export type IntroDecodeResult = IntroDecodeOk | IntroDecodeFailed

function failed(error: string): IntroDecodeFailed {
  return { ok: false, error }
}

function normalizedValue(raw: string): string {
  return raw.trim().slice(0, PROFILE_TEXT_MAX)
}

/**
 * 解码一次已完成的 persona:intro 结果。
 * - items 非空：必须恰好 12 条且每条都有非空文本，按固定顺序映射。
 * - items 为空/缺省：才读取 outcome.text 的旧版 JSON（恰好 12 个中文键、值均为文本）。
 * - 其他数量/形状：返回明确中文错误，由调用方保留原档案、不写半套。
 */
export function decodeIntroOutcome(outcome: IntroOutcomeLike | null | undefined): IntroDecodeResult {
  if (!outcome || typeof outcome !== 'object') {
    return failed('生成结果不合法：没有收到人设档案结果；现有人设档案保持不变。')
  }
  const rawItems: unknown = outcome.items
  if (rawItems !== undefined && rawItems !== null && !Array.isArray(rawItems)) {
    return failed('生成结果不合法：人设字段列表格式不正确；现有人设档案保持不变。')
  }
  const items = Array.isArray(rawItems) ? rawItems : []
  if (items.length > 0) {
    if (items.length !== INTRO_FIELD_KEYS.length) {
      return failed(
        `生成结果不合法：需要恰好 ${INTRO_FIELD_KEYS.length} 项人设字段，实际收到 ${items.length} 项；现有人设档案保持不变。`,
      )
    }
    const values: string[] = []
    for (let index = 0; index < items.length; index += 1) {
      const item: unknown = items[index]
      const rawText = item && typeof item === 'object'
        ? (item as { readonly text?: unknown }).text
        : undefined
      if (typeof rawText !== 'string') {
        return failed(
          `生成结果不合法：第 ${index + 1} 项（${INTRO_FIELD_LABELS[index]}）缺少文本；现有人设档案保持不变。`,
        )
      }
      const value = normalizedValue(rawText)
      if (!value) {
        return failed(
          `生成结果不合法：第 ${index + 1} 项（${INTRO_FIELD_LABELS[index]}）为空白；现有人设档案保持不变。`,
        )
      }
      values.push(value)
    }
    return { ok: true, values, legacy: false }
  }

  // 仅当 items 为空时，兼容旧版把 12 个中文字段拼成一个 JSON 的 outcome.text。
  if (typeof outcome.text !== 'string' || !outcome.text.trim()) {
    return failed('生成结果不合法：未收到 12 项人设字段；现有人设档案保持不变。')
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(outcome.text.trim())
  } catch {
    return failed('生成结果不合法：旧版人设结果不是可解析的 JSON；现有人设档案保持不变。')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return failed('生成结果不合法：旧版人设 JSON 不是单一对象；现有人设档案保持不变。')
  }
  const record = parsed as Record<string, unknown>
  const keys = Object.keys(record)
  const hasAllLabels = INTRO_FIELD_LABELS.every((label) => Object.prototype.hasOwnProperty.call(record, label))
  if (keys.length !== INTRO_FIELD_LABELS.length || !hasAllLabels) {
    return failed(
      `生成结果不合法：旧版人设 JSON 需要恰好 ${INTRO_FIELD_LABELS.length} 个约定字段；现有人设档案保持不变。`,
    )
  }
  const values: string[] = []
  for (const label of INTRO_FIELD_LABELS) {
    const raw = record[label]
    if (typeof raw !== 'string') {
      return failed(`生成结果不合法：旧版人设 JSON 的「${label}」不是文本；现有人设档案保持不变。`)
    }
    values.push(normalizedValue(raw))
  }
  return { ok: true, values, legacy: true }
}

/** 空值或以「待补充」开头都只是缺口，不计已确认、不得标为来自用户。 */
export function isIntroPending(raw: unknown): boolean {
  if (typeof raw !== 'string') return true
  const value = raw.trim()
  return value.length === 0 || value.startsWith('待补充')
}

function normalizeForEvidence(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '')
}

const EVIDENCE_SPLIT = /[\s\p{P}\p{S}]+/u

/**
 * 判断一条非待补充的值能否在本次介绍/已确认材料中找到依据。
 * 采用保守的逐字依据：整句或按标点拆出的每个有效片段都出现在依据文本中，
 * 才标「来自你的描述」；否则标「补全示例 · 待确认」（AI 建议）。待补充返回空来源。
 */
export function introSourceFor(rawValue: string, evidence: string | readonly string[]): string {
  const value = typeof rawValue === 'string' ? rawValue.trim() : ''
  if (isIntroPending(value)) return ''
  const evidenceText = typeof evidence === 'string' ? evidence : evidence.join('\n')
  const normalizedEvidence = normalizeForEvidence(evidenceText)
  if (!normalizedEvidence) return INTRO_SOURCE_SUGGESTED
  const normalizedValue = normalizeForEvidence(value)
  if (normalizedValue && normalizedEvidence.includes(normalizedValue)) return INTRO_SOURCE_FROM_USER
  const segments = value
    .split(EVIDENCE_SPLIT)
    .map(normalizeForEvidence)
    .filter((segment) => segment.length >= 2)
  if (segments.length > 0 && segments.every((segment) => normalizedEvidence.includes(segment))) {
    return INTRO_SOURCE_FROM_USER
  }
  return INTRO_SOURCE_SUGGESTED
}

/** 本次介绍 + 之前已确认且非待补充的 12 项值 + 明确选入的资料正文，作为来源核对依据。 */
export function buildIntroEvidence(
  intro: string,
  profile: Partial<PersonaProfile>,
  confirmed: readonly boolean[] = [],
  extraEvidence: readonly string[] = [],
): string {
  const parts: string[] = []
  if (typeof intro === 'string' && intro.trim()) parts.push(intro.trim())
  const record = profile as Readonly<Record<string, unknown>>
  INTRO_FIELD_KEYS.forEach((key, index) => {
    if (confirmed[index] !== true) return
    const value = record[key]
    if (typeof value === 'string' && !isIntroPending(value)) parts.push(value.trim())
  })
  for (const text of extraEvidence) {
    if (typeof text === 'string' && text.trim()) parts.push(text.trim())
  }
  return parts.join('\n')
}

/** 按固定顺序给出每条结果的来源常量（待补充为空字符串）。 */
export function resolveIntroSources(
  values: readonly string[],
  evidence: string | readonly string[],
): string[] {
  return values.map((value) => introSourceFor(value, evidence))
}

/** 返回本组仍为空白或待补充的字段名（中文标签）。 */
export function pendingIntroLabels(
  values: readonly string[],
  labels: readonly string[] = INTRO_FIELD_LABELS,
): string[] {
  return values.flatMap((value, index) => (
    isIntroPending(value) ? [labels[index] ?? `第 ${index + 1} 项`] : []
  ))
}

/** 确认本组前的校验：空白或「待补充」项一律拒绝并给出中文提示；通过返回空字符串。 */
export function introGroupConfirmError(
  values: readonly string[],
  labels: readonly string[] = INTRO_FIELD_LABELS,
): string {
  const pending = pendingIntroLabels(values, labels)
  if (pending.length === 0) return ''
  return `请先补齐本组再确认：${pending.join('、')} 仍为空白或「待补充」，只确认已核实的真实信息。`
}

/** 取档案中某个 intro 字段的文本值（非字符串按空白处理）。 */
export function introValueOf(profile: Partial<PersonaProfile>, key: keyof PersonaProfile): string {
  const value = profile[key]
  return typeof value === 'string' ? value : ''
}

/** Stable field key -> fixed 12-field position, or -1 for an unknown key. */
export function introFieldIndexOf(key: unknown): number {
  if (typeof key !== 'string') return -1
  return INTRO_FIELD_KEYS.indexOf(key as IntroFieldKey)
}

/** 单条 intro 字段是否已确认：只有勾选且不是空白/待补充才算。 */
export function introFieldConfirmedOf(
  profile: Partial<PersonaProfile>,
  confirmed: readonly boolean[],
  index: number,
): boolean {
  const field = INTRO_FIELD_KEYS[index]
  if (!field) return false
  return confirmed[index] === true && !isIntroPending(introValueOf(profile, field))
}

/** 当前页签（一组 4 项）的已确认/已填写进度。 */
export function introGroupStatsOf(
  profile: Partial<PersonaProfile>,
  confirmed: readonly boolean[],
  groupIndex: number,
): { readonly confirmed: number; readonly filled: number; readonly total: number; readonly allConfirmed: boolean } {
  const group = INTRO_GROUPS[groupIndex]
  if (!group) return { confirmed: 0, filled: 0, total: 0, allConfirmed: false }
  const start = groupIndex * 4
  const confirmedCount = group.fields.filter((_, offset) => introFieldConfirmedOf(profile, confirmed, start + offset)).length
  const filled = group.fields.filter((field) => !isIntroPending(introValueOf(profile, field.key))).length
  return { confirmed: confirmedCount, filled, total: group.fields.length, allConfirmed: confirmedCount === group.fields.length }
}
