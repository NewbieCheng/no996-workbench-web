/**
 * Pure「指哪改」draft for the first two independently confirmed product docs.
 *
 * Only the document title, product name and a bounded excerpt leave the stage.
 * Generation, editing, confirmation, archiving and sending remain untouched.
 */

export type ProductDocTargetKey = 'knowledge' | 'insights'

export const PRODUCT_TARGET_EXCERPT_MAX = 600

export interface ProductTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export interface ProductTargetDraftInput {
  readonly productName: string
  readonly artifactTitle: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

function oneLine(raw: unknown, max: number): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Normalize a stage document or picked text for membership checks without truncation. */
export function normalizeProductTargetSource(raw: unknown): string {
  return typeof raw === 'string'
    ? raw
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    : ''
}

export function normalizeProductTargetExcerpt(raw: unknown): ProductTargetExcerpt {
  const cleaned = normalizeProductTargetSource(raw)
  const chars = [...cleaned]
  if (chars.length <= PRODUCT_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return { text: `${chars.slice(0, PRODUCT_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

/** Read only a valid forward textarea selection; out-of-range offsets fail closed. */
export function readProductTargetSelection(value: string, start: number, end: number): string {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return ''
  if (start < 0 || end <= start || end > value.length) return ''
  return value.slice(start, end).trim()
}

export function buildProductTargetDraftText(input: ProductTargetDraftInput): string {
  const artifact = oneLine(input.artifactTitle, 32) || '产品文档'
  const product = oneLine(input.productName, 60) || '未命名产品'
  const scope = input.mode === 'selection' ? '选段' : '整篇'
  const normalized = normalizeProductTargetExcerpt(input.excerpt)
  return [
    `〔指哪改｜产品中心 · ${artifact}｜${scope}〕`,
    `产品：${product}`,
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
