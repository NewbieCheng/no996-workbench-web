/**
 * Pure「指哪改」draft for Xiaohongshu preview text fields.
 *
 * Carries only a bounded excerpt and field/page identity as a rewrite hint.
 * Never edits the note, tags, page captions, images, history or persistence.
 */

export const XHS_TEXT_TARGET_EXCERPT_MAX = 600

export type XhsTextTargetField =
  | 'title'
  | 'content'
  | 'caption'
  | 'suggestion'
  | 'breakdown'

export interface XhsTextTarget {
  readonly field: XhsTextTargetField
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
  /** Required only for the current page's caption. */
  readonly pageIndex?: number
  /** Required only for one AI input suggestion or one reference breakdown block. */
  readonly itemIndex?: number
}

export interface XhsTextTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export type XhsTextTargetHandler = (target: XhsTextTarget) => Promise<XhsTextTargetOutcome>

export interface XhsTextTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export function isXhsTextTargetField(value: unknown): value is XhsTextTargetField {
  return value === 'title'
    || value === 'content'
    || value === 'caption'
    || value === 'suggestion'
    || value === 'breakdown'
}

export function xhsTextTargetFieldLabel(field: XhsTextTargetField, index?: number): string {
  if (field === 'title') return '笔记标题'
  if (field === 'content') return '正文'
  if (field === 'caption') {
    return typeof index === 'number' && Number.isInteger(index) && index >= 0
      ? `图片副标题（第 ${index + 1} 页）`
      : '图片副标题'
  }
  if (field === 'suggestion') {
    return typeof index === 'number' && Number.isInteger(index) && index >= 0
      ? `AI 输入建议（第 ${index + 1} 条）`
      : 'AI 输入建议'
  }
  if (field === 'breakdown') {
    return typeof index === 'number' && Number.isInteger(index) && index >= 0
      ? `参考拆解（第 ${index + 1} 块）`
      : '参考拆解'
  }
  return '笔记文字'
}

export function normalizeXhsTextTargetValue(raw: unknown): string {
  return typeof raw === 'string'
    ? raw
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    : ''
}

export function normalizeXhsTextTargetExcerpt(raw: unknown): XhsTextTargetExcerpt {
  const cleaned = normalizeXhsTextTargetValue(raw)
  const chars = [...cleaned]
  if (chars.length <= XHS_TEXT_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return {
    text: `${chars.slice(0, XHS_TEXT_TARGET_EXCERPT_MAX).join('')}…`,
    truncated: true,
  }
}

/** Read only a valid forward input/textarea selection; invalid offsets fail closed. */
export function readXhsTextTargetSelection(value: string, start: number, end: number): string {
  if (typeof value !== 'string') return ''
  if (!Number.isInteger(start) || !Number.isInteger(end)) return ''
  if (start < 0 || end <= start || end > value.length) return ''
  return value.slice(start, end).trim()
}

function scopeLabel(target: XhsTextTarget): string {
  if (target.mode === 'selection') return '选段'
  if (target.field === 'content') return '整篇'
  if (target.field === 'suggestion') return '整条'
  if (target.field === 'breakdown') return '整块'
  return '整项'
}

export function buildXhsTextTargetDraftText(target: XhsTextTarget): string {
  const index = target.field === 'caption' ? target.pageIndex : target.itemIndex
  const label = xhsTextTargetFieldLabel(target.field, index)
  const normalized = normalizeXhsTextTargetExcerpt(target.excerpt)
  const boundary = target.field === 'suggestion'
    ? '只修改这条 AI 输入建议的文字；不改想法/主题输入、已生成建议、参考拆解、逐页图片或草稿，不自动追加、重新生成、保存、发布或发送。'
    : target.field === 'breakdown'
      ? '只修改这块参考拆解的文字；不改参考原文、想法/主题、已生成建议、逐页图片或草稿，不自动重新拆解、生成、保存、发布或发送。'
      : '只修改这段笔记文字；不改其他字段、话题标签、逐页图片、引用或草稿保存状态与历史，不自动重新生成、重绘图片、保存、发布或发送。'
  const area = target.field === 'suggestion'
    ? '输入建议'
    : target.field === 'breakdown'
      ? '参考拆解'
      : '笔记预览'
  return [
    `〔指哪改｜小红书快捷创作 · ${area}｜${label}｜${scopeLabel(target)}〕`,
    `说明：${boundary}`,
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
