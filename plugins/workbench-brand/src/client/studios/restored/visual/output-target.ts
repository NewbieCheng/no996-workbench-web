/**
 * Pure「指哪改」draft for one editable visual text-plan field.
 *
 * Carries only a bounded excerpt and field identity as a rewrite hint.
 * It never changes candidates, drafts or images and never uploads or sends.
 */
import type { VisualPageId } from '../../pages/visual-model.ts'

export type VisualOutputTargetPageId = VisualPageId

export interface VisualOutputTarget {
  readonly fieldKey: string
  readonly fieldLabel: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

export interface VisualOutputTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export type VisualOutputTargetHandler = (
  target: VisualOutputTarget,
) => Promise<VisualOutputTargetOutcome>

export interface VisualOutputTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export const VISUAL_OUTPUT_TARGET_EXCERPT_MAX = 600

const PAGE_LABELS: Readonly<Record<VisualOutputTargetPageId, string>> = {
  'product-images': '产品细节图',
  posters: '模板海报',
  'poster-remake': '海报复刻',
  'detail-page': '电商详情页',
}

export function isVisualOutputTargetPageId(value: unknown): value is VisualOutputTargetPageId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PAGE_LABELS, value)
}

export function visualOutputPageLabel(value: VisualOutputTargetPageId): string {
  return isVisualOutputTargetPageId(value) ? PAGE_LABELS[value] : '视觉创作'
}

function oneLine(raw: unknown, max: number): string {
  return typeof raw === 'string'
    ? raw.replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}

/** Normalize the whole field for membership checks without applying the display limit. */
export function normalizeVisualOutputTargetSource(raw: unknown): string {
  return typeof raw === 'string'
    ? raw
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    : ''
}

export function normalizeVisualOutputTargetExcerpt(raw: unknown): VisualOutputTargetExcerpt {
  const cleaned = normalizeVisualOutputTargetSource(raw)
  const chars = [...cleaned]
  if (chars.length <= VISUAL_OUTPUT_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return { text: `${chars.slice(0, VISUAL_OUTPUT_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

/** Read only a valid forward input/textarea selection; invalid offsets fail closed. */
export function readVisualOutputTargetSelection(value: string, start: number, end: number): string {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return ''
  if (start < 0 || end <= start || end > value.length) return ''
  return value.slice(start, end).trim()
}

export function buildVisualOutputTargetDraftText(input: {
  readonly pageId: VisualOutputTargetPageId
  readonly target: VisualOutputTarget
}): string {
  const page = visualOutputPageLabel(input.pageId)
  const label = oneLine(input.target.fieldLabel, 40) || '文字候选'
  const scope = input.target.mode === 'selection' ? '选段' : '整项'
  const normalized = normalizeVisualOutputTargetExcerpt(input.target.excerpt)
  return [
    `〔指哪改｜${page} · 文字方案｜${label}｜${scope}〕`,
    '说明：只修改这一项文字；不自动改写其他字段、不改左侧草稿，也不生成、上传图片。',
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
