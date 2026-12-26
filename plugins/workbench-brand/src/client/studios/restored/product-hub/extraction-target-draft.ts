/**
 * Pure「指哪改」draft for one verified product-field extraction candidate.
 *
 * Carries only a bounded candidate excerpt as a rewrite hint. It never edits
 * the candidate/raw intake/form, toggles selection, confirms, saves or sends.
 */

export const EXTRACTION_TARGET_EXCERPT_MAX = 300

export interface ProductExtractionTarget {
  readonly candidateId: string
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

export interface ExtractionTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export type ExtractionTargetHandler = (target: ProductExtractionTarget) => Promise<ExtractionTargetOutcome>

export interface ExtractionTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

function oneLine(raw: unknown, max: number): string {
  return typeof raw === 'string'
    ? raw.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}

/** Collapse all whitespace for the single-line extraction candidate value. */
export function normalizeExtractionTargetValue(raw: unknown): string {
  return typeof raw === 'string'
    ? raw.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim()
    : ''
}

export function normalizeExtractionTargetExcerpt(raw: unknown): ExtractionTargetExcerpt {
  const cleaned = normalizeExtractionTargetValue(raw)
  const chars = [...cleaned]
  if (chars.length <= EXTRACTION_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return {
    text: `${chars.slice(0, EXTRACTION_TARGET_EXCERPT_MAX).join('')}…`,
    truncated: true,
  }
}

export function buildExtractionTargetDraftText(input: {
  readonly productName: string
  readonly fieldLabel: string
  readonly target: ProductExtractionTarget
}): string {
  const product = oneLine(input.productName, 60) || '未命名产品'
  const field = oneLine(input.fieldLabel, 20) || '识别候选'
  const scope = input.target.mode === 'selection' ? '选段' : '整条'
  const normalized = normalizeExtractionTargetExcerpt(input.target.excerpt)
  return [
    `〔指哪改｜产品中心 · 识别字段候选｜${field}｜${scope}〕`,
    `产品：${product}`,
    '说明：只修改这条尚未写入草稿的候选文字；不改原始产品资料、产品草稿字段、候选勾选状态、原文依据或确认结果，不重新识别、不保存、不确认写入、不自动发送。',
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
