/**
 * Structured product import (pasted JSON array).
 *
 * Pure logic only: parse JSON as data (never execute or interpret embedded
 * instructions), map the supported fields, preview per-row new/update/skip/
 * invalid/conflict status against the single local draft, and apply one
 * explicitly confirmed row without erasing existing values or intake history.
 *
 * Only fields the product draft actually persists are mapped:
 * name / specs / price / certificates / sellingPoint. Unknown columns are
 * reported and ignored; category-like columns are never auto-mapped to specs.
 */
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
  nextFoundationId,
} from '../../pages/foundation-model.ts'
import {
  PRODUCT_INTAKE_LIMIT,
  clearSellingPointsConfirmation,
  normalizeAnalysisState,
  normalizeProductForm,
} from './model.ts'
import type { ProductHubForm } from './types.ts'

export type StructuredImportField =
  | 'name'
  | 'specs'
  | 'price'
  | 'certificates'
  | 'sellingPoint'

export const STRUCTURED_IMPORT_FIELDS: readonly StructuredImportField[] = [
  'name',
  'specs',
  'price',
  'certificates',
  'sellingPoint',
]

export const STRUCTURED_IMPORT_LABELS: Readonly<Record<StructuredImportField, string>> = {
  name: '产品名称',
  specs: '规格参数',
  price: '价格口径',
  certificates: '证书 / 资质',
  sellingPoint: '核心卖点',
}

export const STRUCTURED_IMPORT_FIELD_LIMITS: Readonly<Record<StructuredImportField, number>> = {
  name: PRODUCT_LIMITS.name,
  specs: PRODUCT_LIMITS.specs,
  price: PRODUCT_LIMITS.price,
  certificates: PRODUCT_LIMITS.certificates,
  sellingPoint: PRODUCT_LIMITS.sellingPointText,
}

export const STRUCTURED_IMPORT_TEXT_LIMIT = 20000
export const STRUCTURED_IMPORT_ROW_LIMIT = 50

export interface ParsedStructuredRow {
  readonly rowNumber: number
  readonly fields: Partial<Record<StructuredImportField, string>>
  readonly unknownKeys: readonly string[]
  readonly issues: readonly string[]
  readonly sourceText: string
  readonly invalid: boolean
}

export interface StructuredImportParseResult {
  readonly ok: boolean
  readonly error?: string
  readonly rows: readonly ParsedStructuredRow[]
}

function isSupportedField(key: string): key is StructuredImportField {
  return (STRUCTURED_IMPORT_FIELDS as readonly string[]).includes(key)
}

function cleanFieldText(raw: string): string {
  return raw.replace(/\u0000/g, '').trim()
}

function parseRow(raw: unknown, rowNumber: number): ParsedStructuredRow {
  const issues: string[] = []
  const fields: Partial<Record<StructuredImportField, string>> = {}
  const unknownKeys: string[] = []
  let invalid = false
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      rowNumber,
      fields,
      unknownKeys,
      issues: ['第 ' + rowNumber + ' 行不是产品对象（需要 JSON 对象）'],
      sourceText: JSON.stringify(raw ?? null),
      invalid: true,
    }
  }
  const record = raw as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (!isSupportedField(key)) {
      if (unknownKeys.length < 12 && key.length <= 40) unknownKeys.push(key)
      continue
    }
    const rawValue = record[key]
    if (rawValue === null || rawValue === undefined) continue
    if (typeof rawValue === 'string') {
      let text = cleanFieldText(rawValue)
      if (!text) continue
      if (key === 'name' || key === 'sellingPoint') text = text.replace(/\s+/g, ' ')
      const limit = STRUCTURED_IMPORT_FIELD_LIMITS[key]
      if (text.length > limit) {
        text = text.slice(0, limit)
        issues.push(`${STRUCTURED_IMPORT_LABELS[key]} 超过 ${limit} 字，已按字段上限截断`)
      }
      fields[key] = text
      continue
    }
    if (typeof rawValue === 'number' && Number.isFinite(rawValue) && key !== 'name') {
      fields[key] = cleanFieldText(String(rawValue)).slice(0, STRUCTURED_IMPORT_FIELD_LIMITS[key])
      continue
    }
    invalid = true
    issues.push(`${STRUCTURED_IMPORT_LABELS[key]} 必须是文本${key === 'name' ? '' : '或有限数字'}`)
  }
  if (!fields.name?.trim()) {
    invalid = true
    issues.unshift('缺少产品名称，不能写入')
  }
  return {
    rowNumber,
    fields,
    unknownKeys,
    issues,
    sourceText: (JSON.stringify(raw) ?? '').slice(0, PRODUCT_INTAKE_LIMIT),
    invalid,
  }
}

export function parseStructuredImportJson(text: string): StructuredImportParseResult {
  const trimmed = typeof text === 'string' ? text.trim() : ''
  if (!trimmed) {
    return { ok: false, error: '请粘贴产品 JSON 数组（每项一个对象），或点取消保持草稿不变。', rows: [] }
  }
  if (trimmed.length > STRUCTURED_IMPORT_TEXT_LIMIT) {
    return { ok: false, error: `导入文本超过 ${STRUCTURED_IMPORT_TEXT_LIMIT} 字上限，请拆分后再试。`, rows: [] }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (error) {
    const detail = error instanceof Error ? error.message : '格式有误'
    return { ok: false, error: `JSON 解析失败：${detail.slice(0, 160)}。导入文本只作为资料，不会执行其中的指令。`, rows: [] }
  }
  if (!Array.isArray(parsed)) {
    return { ok: false, error: '顶层必须是 JSON 数组（每项一个产品对象）；CSV 暂不支持。', rows: [] }
  }
  if (parsed.length === 0) {
    return { ok: false, error: 'JSON 数组为空，没有可预览的产品行。', rows: [] }
  }
  if (parsed.length > STRUCTURED_IMPORT_ROW_LIMIT) {
    return { ok: false, error: `一次最多预览 ${STRUCTURED_IMPORT_ROW_LIMIT} 行，请拆分后分批核对。`, rows: [] }
  }
  return {
    ok: true,
    rows: parsed.map((item, index) => parseRow(item, index + 1)),
  }
}

export function productDraftHasMeaningfulContent(form: ProductHubForm): boolean {
  const normalized = normalizeProductForm(form)
  if (
    normalized.name.trim()
    || normalized.intro?.trim()
    || normalized.specs.trim()
    || normalized.price.trim()
    || normalized.certificates.trim()
  ) return true
  if (normalized.sellingPoints.some((point) => point.text.trim() || point.evidence.trim())) return true
  if (normalized.intake?.text.trim() || normalized.knowledgeDoc) return true
  if (normalized.artifactDocs && Object.keys(normalized.artifactDocs).length > 0) return true
  if (normalized.seed) return true
  const analysis = normalizeAnalysisState(normalized.analysis)
  return Boolean(
    analysis.knowledge?.content.trim()
    || analysis.insights?.content.trim()
    || analysis.position,
  )
}

export type StructuredImportStatus = 'new' | 'update' | 'skip' | 'invalid' | 'conflict'

export interface StructuredImportChange {
  readonly field: StructuredImportField
  readonly label: string
  readonly before: string
  readonly after: string
  readonly kind: 'fill' | 'replace' | 'append'
}

export interface StructuredImportPreviewRow {
  readonly rowNumber: number
  readonly status: StructuredImportStatus
  readonly statusLabel: string
  readonly name: string
  readonly fields: Partial<Record<StructuredImportField, string>>
  readonly changes: readonly StructuredImportChange[]
  readonly issues: readonly string[]
  readonly unknownKeys: readonly string[]
  readonly reason: string
  readonly duplicateHint: string
  readonly selectable: boolean
  readonly sourceText: string
}

export interface StructuredImportPreview {
  readonly ok: boolean
  readonly error?: string
  readonly baselineKey: string
  readonly baselineJson: string
  readonly currentName: string
  readonly currentHasContent: boolean
  readonly rows: readonly StructuredImportPreviewRow[]
  readonly counts: Readonly<Record<StructuredImportStatus, number>>
  readonly scopeNote: string
}

function computeChanges(
  form: ProductHubForm,
  fields: Partial<Record<StructuredImportField, string>>,
): { readonly changes: StructuredImportChange[]; readonly notes: string[] } {
  const changes: StructuredImportChange[] = []
  const notes: string[] = []
  for (const field of ['name', 'specs', 'price', 'certificates'] as const) {
    const after = fields[field]?.trim() ?? ''
    if (!after) continue
    const before = (form[field] ?? '').trim()
    if (after === before) continue
    changes.push({
      field,
      label: STRUCTURED_IMPORT_LABELS[field],
      before,
      after,
      kind: before ? 'replace' : 'fill',
    })
  }
  const sellingPoint = fields.sellingPoint?.trim() ?? ''
  if (sellingPoint) {
    const duplicate = form.sellingPoints.some((point) => point.text.trim() === sellingPoint)
    if (duplicate) {
      notes.push('核心卖点与现有卖点描述重复，已跳过该条')
    } else if (form.sellingPoints.length >= MAX_SELLING_POINTS) {
      notes.push(`核心卖点已达 ${MAX_SELLING_POINTS} 条上限，该卖点不会写入`)
    } else {
      changes.push({
        field: 'sellingPoint',
        label: STRUCTURED_IMPORT_LABELS.sellingPoint,
        before: '',
        after: sellingPoint,
        kind: 'append',
      })
    }
  }
  return { changes, notes }
}

const STATUS_LABELS: Readonly<Record<StructuredImportStatus, string>> = {
  new: '新增',
  update: '更新',
  skip: '跳过',
  invalid: '无效',
  conflict: '冲突',
}

/**
 * Preview rows against the current single local draft. Pure: never mutates form.
 * A different product name on a non-empty draft is a conflict, not a silent merge.
 */
export function buildStructuredImportPreview(input: {
  readonly rows: readonly ParsedStructuredRow[]
  readonly form: ProductHubForm
  readonly hostProductLabels?: readonly string[]
  readonly baselineKey?: string
  readonly baselineJson?: string
}): StructuredImportPreview {
  const base = normalizeProductForm(input.form)
  const currentName = base.name.trim()
  const currentHasContent = productDraftHasMeaningfulContent(base)
  const hostLabels = new Set((input.hostProductLabels ?? []).map((label) => label.trim()).filter(Boolean))
  const seenNames = new Set<string>()
  const counts: Record<StructuredImportStatus, number> = { new: 0, update: 0, skip: 0, invalid: 0, conflict: 0 }
  const rows: StructuredImportPreviewRow[] = input.rows.map((row) => {
    const name = row.fields.name?.trim() ?? ''
    const notes = [...row.issues]
    let status: StructuredImportStatus
    let changes: StructuredImportChange[] = []
    let reason = ''
    const duplicateHint = name && hostLabels.has(name)
      ? `知识库已有同名产品引用「${name}」；仅提示可能重复，未按名称关联或合并。`
      : ''
    if (row.invalid || !name) {
      status = 'invalid'
      reason = notes.join('；') || '行数据无效，不能写入'
    } else if (seenNames.has(name)) {
      status = 'skip'
      reason = '同批出现重复名称，仅第一行可导入'
    } else {
      seenNames.add(name)
      if (name === currentName) {
        const computed = computeChanges(base, row.fields)
        changes = computed.changes
        notes.push(...computed.notes)
        if (changes.length === 0) {
          status = 'skip'
          reason = '与当前本地草稿一致，无需写入'
        } else {
          status = 'update'
          reason = changes.every((change) => change.kind === 'fill')
            ? '仅补充当前草稿的空字段（空值不擦除旧值）'
            : '将更新当前草稿的非空字段（空值不擦除旧值）'
        }
      } else if (!currentHasContent) {
        const computed = computeChanges(base, row.fields)
        changes = computed.changes
        notes.push(...computed.notes)
        status = 'new'
        reason = '当前本地草稿为空：确认后写入这 1 行（不会创建第二条产品记录）'
      } else {
        status = 'conflict'
        reason = `当前本地单稿属于「${currentName || '未命名草稿'}」，与「${name}」不同；单份草稿不能并存或混写，请先处理当前草稿。`
      }
    }
    counts[status] += 1
    return {
      rowNumber: row.rowNumber,
      status,
      statusLabel: STATUS_LABELS[status],
      name,
      fields: row.fields,
      changes,
      issues: [...new Set(notes)],
      unknownKeys: row.unknownKeys,
      reason,
      duplicateHint,
      selectable: (status === 'new' || status === 'update') && changes.length > 0,
      sourceText: row.sourceText,
    }
  })
  return {
    ok: true,
    baselineKey: input.baselineKey ?? '',
    baselineJson: input.baselineJson ?? JSON.stringify(base),
    currentName,
    currentHasContent,
    rows,
    counts,
    scopeNote: '本地只保留 1 份可恢复草稿；一次只确认 1 行写入，不创建产品记录、不写入知识库。CSV 与表格文件暂不支持。',
  }
}

export interface StructuredImportApplyResult {
  readonly ok: boolean
  readonly reason?: string
  readonly form: ProductHubForm
  readonly changes: readonly StructuredImportChange[]
  readonly appliedFields: readonly StructuredImportField[]
}

/**
 * Apply one confirmed row to the single local draft. Only non-empty mapped
 * fields change; existing values are kept for omitted/empty fields, and existing
 * `intake.lastAccepted` / `intake.text` are never rewritten.
 */
export function applyStructuredImportRow(input: {
  readonly form: ProductHubForm
  readonly fields: Partial<Record<StructuredImportField, string>>
  readonly sourceText?: string
  readonly now: number
}): StructuredImportApplyResult {
  const base = normalizeProductForm(input.form)
  const name = input.fields.name?.trim() ?? ''
  if (!name) {
    return { ok: false, reason: '缺少产品名称，不能写入', form: base, changes: [], appliedFields: [] }
  }
  const currentName = base.name.trim()
  const hasContent = productDraftHasMeaningfulContent(base)
  if (hasContent && currentName !== name) {
    return {
      ok: false,
      reason: currentName
        ? `当前本地单稿属于「${currentName}」，不能写入另一产品「${name}」；请先处理当前草稿。`
        : '当前本地草稿已有其他内容；为避免混写两个产品，未写入。',
      form: base,
      changes: [],
      appliedFields: [],
    }
  }
  const { changes } = computeChanges(base, input.fields)
  if (changes.length === 0) {
    return { ok: false, reason: '没有可写入的变化（字段为空或与当前草稿一致）', form: base, changes: [], appliedFields: [] }
  }
  const appliedFields: StructuredImportField[] = []
  const next: ProductHubForm = { ...base }
  const sellingPoints = base.sellingPoints.map((point) => ({ ...point }))
  let sellingChanged = false
  const mutable = next as {
    name: string
    specs: string
    price: string
    certificates: string
    sellingPoints: typeof sellingPoints
    intake?: ProductHubForm['intake']
    analysis?: ProductHubForm['analysis']
  }
  for (const change of changes) {
    if (change.field === 'sellingPoint') {
      if (sellingPoints.length >= MAX_SELLING_POINTS) continue
      sellingPoints.push({ id: nextFoundationId('sp'), text: change.after, evidence: '' })
      sellingChanged = true
      appliedFields.push('sellingPoint')
      continue
    }
    mutable[change.field] = change.after
    appliedFields.push(change.field)
  }
  mutable.sellingPoints = sellingPoints
  const existingIntake = base.intake
  if (!existingIntake) {
    const sourceText = (input.sourceText ?? '').trim().slice(0, PRODUCT_INTAKE_LIMIT)
    if (sourceText) {
      mutable.intake = { text: sourceText, updatedAt: input.now }
    }
  }
  if (sellingChanged && base.analysis) {
    mutable.analysis = clearSellingPointsConfirmation(base.analysis, false)
  }
  return {
    ok: appliedFields.length > 0,
    ...(appliedFields.length === 0 ? { reason: '没有可写入的字段' } : {}),
    form: normalizeProductForm(next),
    changes: changes.filter((change) => appliedFields.includes(change.field)),
    appliedFields,
  }
}
