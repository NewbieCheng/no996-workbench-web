/**
 * 自由输入产品资料 → 官方会话结构化识别 → 用户逐项确认。
 *
 * 纯逻辑模块（不依赖 React/DOM/宿主）：解析官方动作回传的候选、检查来源与过期，
 * 并且只在用户显式确认所选字段时写入产品草稿。未勾选、过期、切换产品或原文已变
 * 的候选一律不覆盖草稿；原始输入始终保留在 intake.text。
 */
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
  nextFoundationId,
  type SellingPoint,
} from '../../pages/foundation-model.ts'
import { clearSellingPointsConfirmation, normalizeProductForm } from './model.ts'
import type {
  AcceptedExtractionField,
  ExtractionBatch,
  ExtractionCandidate,
  ExtractionFieldKey,
  ProductHubForm,
} from './types.ts'

export const EXTRACTION_TTL_MS = 30 * 60 * 1000

export const EXTRACTION_FIELD_KEYS: readonly ExtractionFieldKey[] = [
  'name',
  'specs',
  'price',
  'certificates',
  'sellingPoint',
]

export const EXTRACTION_FIELD_LABELS: Readonly<Record<ExtractionFieldKey, string>> = {
  name: '产品名称',
  specs: '规格参数',
  price: '价格口径',
  certificates: '证书 / 资质',
  sellingPoint: '核心卖点',
}

export const EXTRACTION_VALUE_LIMITS: Readonly<Record<ExtractionFieldKey, number>> = {
  name: PRODUCT_LIMITS.name,
  specs: PRODUCT_LIMITS.specs,
  price: PRODUCT_LIMITS.price,
  certificates: PRODUCT_LIMITS.certificates,
  sellingPoint: PRODUCT_LIMITS.sellingPointText,
}

const QUOTE_LIMITS: Readonly<Record<ExtractionFieldKey, number>> = {
  name: 400,
  specs: 400,
  price: 400,
  certificates: 400,
  sellingPoint: PRODUCT_LIMITS.sellingPointEvidence,
}

function isFieldKey(raw: unknown): raw is ExtractionFieldKey {
  return typeof raw === 'string' && (EXTRACTION_FIELD_KEYS as readonly string[]).includes(raw)
}

export interface ExtractionParseMeta {
  readonly requestId: string
  readonly productKey: string
  readonly sourceText: string
  readonly now: number
  readonly sessionId?: string
  readonly receiptId?: string
}

/**
 * 解析官方会话返回的唯一候选 JSON。除共享契约外，这里再次要求每条依据
 * 逐字出现在本次输入的原始资料中，形态不符则整体作废（不改写任何草稿）。
 */
export function parseExtractionItems(
  items: readonly { readonly text?: string }[] | undefined,
  meta: ExtractionParseMeta,
): ExtractionBatch | null {
  if (!Array.isArray(items) || items.length !== 1) return null
  const raw = items[0]?.text
  if (typeof raw !== 'string' || !raw.trim()) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const record = parsed as Record<string, unknown>
  if (Object.keys(record).length !== 1 || !Array.isArray(record.fields)) return null
  if (record.fields.length > 13) return null
  const source = meta.sourceText
  if (!source.trim()) return null
  const singles = new Set<ExtractionFieldKey>()
  const points = new Set<string>()
  const candidates: ExtractionCandidate[] = []
  for (const rawItem of record.fields) {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) return null
    const item = rawItem as Record<string, unknown>
    if (Object.keys(item).length !== 3 || !isFieldKey(item.field)) return null
    const field = item.field
    if (typeof item.value !== 'string' || typeof item.quote !== 'string') return null
    const value = item.value.trim()
    const quote = item.quote.trim()
    if (!value || !quote) return null
    if (value.length > EXTRACTION_VALUE_LIMITS[field] || quote.length > QUOTE_LIMITS[field]) return null
    if (/[\r\n]/.test(quote) || !source.includes(quote)) return null
    if (field === 'sellingPoint') {
      if (points.size >= 5 || points.has(value)) return null
      points.add(value)
    } else {
      if (singles.has(field)) return null
      singles.add(field)
    }
    candidates.push({
      id: `${meta.requestId}-${candidates.length + 1}`,
      field,
      value,
      quote,
      selected: false,
      originalValue: value,
    })
  }
  return {
    requestId: meta.requestId,
    productKey: meta.productKey,
    sourceText: source,
    createdAt: meta.now,
    expiresAt: meta.now + EXTRACTION_TTL_MS,
    ...(meta.sessionId ? { sessionId: meta.sessionId } : {}),
    ...(meta.receiptId ? { receiptId: meta.receiptId } : {}),
    candidates,
  }
}

export function extractionExpired(batch: Pick<ExtractionBatch, 'expiresAt'>, now: number): boolean {
  return now > batch.expiresAt
}

/** 识别候选当前会替换/对照的已有草稿值（核心卖点为追加，不返回已有列）。 */
export function extractionCurrentValue(form: ProductHubForm, field: ExtractionFieldKey): string {
  switch (field) {
    case 'name':
      return form.name.trim()
    case 'specs':
      return form.specs.trim()
    case 'price':
      return form.price.trim()
    case 'certificates':
      return form.certificates.trim()
    default:
      return ''
  }
}

export interface ExtractionSelectionResult {
  readonly ok: boolean
  readonly reason?: 'empty' | 'expired' | 'switched' | 'stale-source'
  readonly form: ProductHubForm
  readonly applied: readonly ExtractionCandidate[]
  readonly skipped: number
}

/**
 * 把用户显式勾选的候选写入草稿。任何未勾选的字段、过期批次、切换后的产品或
 * 已修改的原始资料都保持草稿原样；只有通过全部检查的所选字段才会生效。
 */
export function applyExtractionSelection(
  form: ProductHubForm,
  batch: ExtractionBatch,
  selectedIds: readonly string[],
  now: number,
  productKey: string,
): ExtractionSelectionResult {
  const unchanged: ExtractionSelectionResult = { ok: false, form, applied: [], skipped: 0 }
  if (batch.productKey !== productKey) return { ...unchanged, reason: 'switched' }
  if ((form.intake?.text ?? '').trim() !== batch.sourceText) return { ...unchanged, reason: 'stale-source' }
  if (extractionExpired(batch, now)) return { ...unchanged, reason: 'expired' }
  const ids = new Set(selectedIds)
  const picked = batch.candidates.filter((candidate) => ids.has(candidate.id))
  if (picked.length === 0) return { ...unchanged, reason: 'empty' }

  const base = normalizeProductForm(form)
  const sellingPoints: SellingPoint[] = base.sellingPoints.map((point) => ({ ...point }))
  let name = base.name
  let specs = base.specs
  let price = base.price
  let certificates = base.certificates
  const applied: ExtractionCandidate[] = []
  let skipped = 0
  for (const candidate of picked) {
    if (!candidate.value.trim()) {
      skipped += 1
      continue
    }
    if (candidate.field === 'name') name = candidate.value.slice(0, PRODUCT_LIMITS.name)
    else if (candidate.field === 'specs') specs = candidate.value.slice(0, PRODUCT_LIMITS.specs)
    else if (candidate.field === 'price') price = candidate.value.slice(0, PRODUCT_LIMITS.price)
    else if (candidate.field === 'certificates') certificates = candidate.value.slice(0, PRODUCT_LIMITS.certificates)
    else {
      const text = candidate.value.slice(0, PRODUCT_LIMITS.sellingPointText)
      const evidence = candidate.quote.slice(0, PRODUCT_LIMITS.sellingPointEvidence)
      const duplicate = sellingPoints.some(
        (point) => point.text.trim() === text && point.evidence.trim() === evidence,
      )
      if (sellingPoints.length >= MAX_SELLING_POINTS || duplicate) {
        skipped += 1
        continue
      }
      sellingPoints.push({ id: nextFoundationId('sp'), text, evidence })
    }
    applied.push(candidate)
  }
  if (applied.length === 0) {
    return { ok: false, form, applied: [], skipped, reason: 'empty' }
  }
  const accepted: AcceptedExtractionField[] = applied.map((candidate) => ({
    field: candidate.field,
    value: candidate.value,
    quote: candidate.quote,
    ...(candidate.originalValue !== undefined && candidate.value !== candidate.originalValue
      ? { edited: true }
      : {}),
  }))
  const intake = base.intake
  const nextIntake = intake
    ? {
        text: intake.text,
        updatedAt: intake.updatedAt,
        lastAccepted: {
          at: now,
          ...(batch.sessionId ? { sessionId: batch.sessionId } : {}),
          ...(batch.receiptId ? { receiptId: batch.receiptId } : {}),
          fields: [...(intake.lastAccepted?.fields ?? []), ...accepted],
        },
      }
    : undefined
  const sellingPointsChanged = applied.some((candidate) => candidate.field === 'sellingPoint')
  const next = normalizeProductForm({
    ...base,
    name,
    specs,
    price,
    certificates,
    sellingPoints,
    ...(nextIntake ? { intake: nextIntake } : {}),
    ...(sellingPointsChanged && base.analysis
      ? { analysis: clearSellingPointsConfirmation(base.analysis, false) }
      : {}),
  })
  return { ok: true, form: next, applied, skipped }
}
