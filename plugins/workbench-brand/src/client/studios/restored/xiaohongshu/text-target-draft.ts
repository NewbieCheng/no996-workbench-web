/**
 * Pure「指哪改」draft and stable target resolution for Xiaohongshu preview text fields.
 *
 * Targets carry stable field/page/item IDs (`field:title`, `field:content`,
 * `page:<pageId>`, `suggestion:<id>`, `breakdown:<id>`). Legacy index-only
 * targets remain readable for old tests/drafts. Never edits the note, tags,
 * page captions, images, history or persistence.
 */
import type { XhsExtendedState } from './pages.ts'

export const XHS_TEXT_TARGET_EXCERPT_MAX = 600
export const XHS_TITLE_TARGET_ID = 'field:title'
export const XHS_CONTENT_TARGET_ID = 'field:content'

export type XhsTextTargetField =
  | 'title'
  | 'content'
  | 'caption'
  | 'suggestion'
  | 'breakdown'

export interface XhsTextTargetIdentity {
  readonly pageId?: string
  readonly itemId?: string
  readonly pageIndex?: number
  readonly itemIndex?: number
}

export interface XhsTextTarget {
  readonly field: XhsTextTargetField
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
  /** Stable target key when available; legacy index keys are display-only. */
  readonly targetId?: string
  /** Stable page identity for the current page's caption. */
  readonly pageId?: string
  /** Stable item identity for one suggestion or one breakdown block. */
  readonly itemId?: string
  /** Legacy index fields; accepted only when no stable ID is supplied. */
  readonly pageIndex?: number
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

export function xhsTextTargetKey(field: XhsTextTargetField, identity: XhsTextTargetIdentity = {}): string {
  if (field === 'title') return XHS_TITLE_TARGET_ID
  if (field === 'content') return XHS_CONTENT_TARGET_ID
  if (field === 'caption') {
    return identity.pageId ? `page:${identity.pageId}` : `page-index:${identity.pageIndex ?? -1}`
  }
  if (field === 'suggestion') {
    return identity.itemId ? `suggestion:${identity.itemId}` : `suggestion-index:${identity.itemIndex ?? -1}`
  }
  return identity.itemId ? `breakdown:${identity.itemId}` : `breakdown-index:${identity.itemIndex ?? -1}`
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

function validIndex(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function cleanedId(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export interface ResolvedXhsTextTarget {
  readonly ok: boolean
  readonly message: string
  readonly current: string
  readonly normalizedCurrent: string
  readonly normalizedExcerpt: string
  readonly fieldLabel: string
  readonly nativeItemId: string
  readonly index?: number
}

function failResolution(message: string): ResolvedXhsTextTarget {
  return {
    ok: false,
    message,
    current: '',
    normalizedCurrent: '',
    normalizedExcerpt: '',
    fieldLabel: '',
    nativeItemId: '',
  }
}

function stableOrLegacyIndex(
  target: XhsTextTarget,
  ids: readonly string[] | undefined,
  items: readonly string[] | undefined,
  idPrefix: string,
): { readonly index: number; readonly itemId: string } {
  const rawItemId = cleanedId(target.itemId)
  const keyId = target.targetId?.startsWith(`${idPrefix}:`)
    ? target.targetId.slice(idPrefix.length + 1).trim()
    : ''
  const itemId = rawItemId || keyId
  if (itemId) {
    const index = Array.isArray(ids) ? ids.indexOf(itemId) : -1
    if (index < 0 || !Array.isArray(items) || typeof items[index] !== 'string') return { index: -1, itemId }
    return { index, itemId }
  }
  if (validIndex(target.itemIndex) && Array.isArray(items) && typeof items[target.itemIndex] === 'string') {
    return { index: target.itemIndex, itemId: '' }
  }
  return { index: -1, itemId: '' }
}

/**
 * Resolve a target against the live draft by stable ID first, falling back to
 * legacy indices only when no stable ID was supplied. Never mutates state.
 */
export function resolveXhsTextTarget(
  state: XhsExtendedState,
  target: XhsTextTarget,
): ResolvedXhsTextTarget {
  if (
    !target
    || typeof target !== 'object'
    || !isXhsTextTargetField(target.field)
    || (target.mode !== 'selection' && target.mode !== 'whole')
    || typeof target.excerpt !== 'string'
    || !normalizeXhsTextTargetValue(target.excerpt)
  ) {
    return failResolution('这段笔记文字或目标无效，未带入修改说明；草稿、逐页图片与历史保持不变。')
  }
  let current = ''
  let index: number | undefined
  let nativeItemId = ''
  if (target.field === 'title') {
    current = state.title
    nativeItemId = 'xhs-text-title'
  } else if (target.field === 'content') {
    current = state.content
    nativeItemId = 'xhs-text-content'
  } else if (target.field === 'caption') {
    const rawPageId = cleanedId(target.pageId)
    const keyPageId = target.targetId?.startsWith('page:')
      ? target.targetId.slice('page:'.length).trim()
      : ''
    const pageId = rawPageId || keyPageId
    const pages = Array.isArray(state.pages) ? state.pages : []
    if (pageId) {
      index = pages.findIndex((page) => page.id === pageId)
    } else if (validIndex(target.pageIndex) && target.pageIndex < pages.length) {
      index = target.pageIndex
    } else {
      index = -1
    }
    if (index < 0 || !pages[index]) {
      return failResolution('当前页或草稿已变化，未带入旧修改说明；请重新选择当前页副标题后再试，草稿、逐页图片与历史保持不变。')
    }
    current = pages[index]!.caption
    nativeItemId = pageId ? `xhs-text-caption-${pageId}` : `xhs-text-caption-${index}`
  } else if (target.field === 'suggestion') {
    const resolved = stableOrLegacyIndex(target, state.suggestionIds, state.suggestions, 'suggestion')
    index = resolved.index
    if (index < 0 || !state.suggestions[index]) {
      return failResolution('当前建议、拆解或草稿状态已变化，未带入旧修改说明；请重新选择当前文字后再试，草稿、逐页图片与历史保持不变。')
    }
    current = state.suggestions[index]!
    nativeItemId = resolved.itemId
      ? `xhs-text-suggestion-${resolved.itemId}`
      : `xhs-text-suggestion-${index}`
  } else {
    if (state.workMode !== 'wizard') {
      return failResolution('当前已不在参考拆解视图，未带入旧修改说明；请重新选择当前参考拆解后再试，草稿、逐页图片与历史保持不变。')
    }
    const resolved = stableOrLegacyIndex(target, state.breakdownBlockIds, state.breakdownBlocks, 'breakdown')
    index = resolved.index
    if (index < 0 || !state.breakdownBlocks[index]) {
      return failResolution('当前建议、拆解或草稿状态已变化，未带入旧修改说明；请重新选择当前文字后再试，草稿、逐页图片与历史保持不变。')
    }
    current = state.breakdownBlocks[index]!
    nativeItemId = resolved.itemId
      ? `xhs-text-breakdown-${resolved.itemId}`
      : `xhs-text-breakdown-${index}`
  }
  const normalizedCurrent = normalizeXhsTextTargetValue(current)
  const normalizedExcerpt = normalizeXhsTextTargetValue(target.excerpt)
  if (!normalizedCurrent) {
    return failResolution('当前没有可带入的笔记文字；请先填写或生成后再试，草稿、逐页图片与历史保持不变。')
  }
  if (target.mode === 'whole'
    ? normalizedCurrent !== normalizedExcerpt
    : !normalizedCurrent.includes(normalizedExcerpt)) {
    return failResolution('所选文字已变化，未带入旧修改说明；请重新选择当前笔记中的文字后再试，草稿、逐页图片与历史保持不变。')
  }
  const fieldLabel = xhsTextTargetFieldLabel(target.field, index)
  return {
    ok: true,
    message: '',
    current,
    normalizedCurrent,
    normalizedExcerpt,
    fieldLabel,
    nativeItemId,
    ...(index !== undefined ? { index } : {}),
  }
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
