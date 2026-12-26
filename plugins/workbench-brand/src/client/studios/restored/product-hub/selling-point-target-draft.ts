/**
 * Pure「指哪改」draft for one saved selling point or one AI candidate row.
 *
 * Only a bounded field excerpt (or the row's description and evidence) leaves
 * the stage. Adoption, confirmation, storage and sending remain untouched.
 */

export type ProductSellingPointTargetSource = 'point' | 'candidate'
export type ProductSellingPointTargetField = 'text' | 'evidence'

export interface ProductSellingPointTarget {
  readonly source: ProductSellingPointTargetSource
  readonly id: string
  readonly text: string
  readonly evidence: string
  readonly mode: 'selection' | 'whole'
  readonly field?: ProductSellingPointTargetField
  readonly excerpt?: string
}

export interface SellingPointTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export interface SellingPointTargetDraftInput {
  readonly productName: string
  readonly target: ProductSellingPointTarget
}

export const SELLING_POINT_TARGET_EXCERPT_MAX = 200

function oneLine(raw: unknown, max: number): string {
  return typeof raw === 'string'
    ? raw.replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}

export function normalizeSellingPointTargetExcerpt(raw: unknown): SellingPointTargetExcerpt {
  const cleaned = typeof raw === 'string'
    ? raw
      .replace(/\r\n?|\n|\t/g, ' ')
      .replace(/\u0000/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    : ''
  const chars = [...cleaned]
  if (chars.length <= SELLING_POINT_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return { text: `${chars.slice(0, SELLING_POINT_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

export function buildSellingPointTargetDraftText(input: SellingPointTargetDraftInput): string {
  const { target } = input
  const sourceLabel = target.source === 'candidate' ? 'AI 候选卖点' : '核心卖点'
  const product = oneLine(input.productName, 60) || '未命名产品'
  const selected = target.mode === 'selection'
    && (target.field === 'text' || target.field === 'evidence')
  if (selected) {
    const fieldLabel = target.field === 'evidence' ? '依据' : '卖点描述'
    const normalized = normalizeSellingPointTargetExcerpt(target.excerpt)
    return [
      `〔指哪改｜产品中心 · ${sourceLabel}｜选段·${fieldLabel}〕`,
      `产品：${product}`,
      `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
      '请只修改这里：',
    ].join('\n')
  }
  const description = normalizeSellingPointTargetExcerpt(target.text).text
  const evidence = normalizeSellingPointTargetExcerpt(target.evidence).text
  return [
    `〔指哪改｜产品中心 · ${sourceLabel}｜整条〕`,
    `产品：${product}`,
    `卖点描述：${description || '（未填写）'}`,
    `依据：${evidence || '（未填写）'}`,
    '请只修改这里：',
  ].join('\n')
}
