/**
 * Pure state helpers for the F1 foundation studio pages:
 * persona (15.01), product-hub (15.02) and position (15.07).
 *
 * Everything here is deterministic and offline. It only describes editable
 * local drafts, validation and change previews; it never reads or writes a
 * product library, knowledge base, memory, account system or network.
 */
import type { StudioContext, StudioReference } from '../types.ts'

export interface FieldChange {
  readonly key: string
  readonly label: string
  readonly before: string
  readonly after: string
}

export function normalizeLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

export function truncateText(value: string, maxLength = 96): string {
  const text = value.replace(/\s+/g, ' ').trim()
  if (text.length <= maxLength) return text
  return `${text.slice(0, Math.max(1, maxLength - 1))}…`
}

export function findReference(
  refs: readonly StudioReference[] | undefined,
  id: string,
): StudioReference | null {
  const target = typeof id === 'string' ? id.trim() : ''
  if (!target || !Array.isArray(refs)) return null
  return refs.find((ref) => ref.id === target) ?? null
}

/** Short readable label for a host-owned reference (never invents a version). */
export function referenceSummary(ref: StudioReference): string {
  const version = ref.version ? `（${ref.version}）` : '（未提供版本）'
  return `${ref.label}${version} · ID ${ref.id}`
}

/** Scope key shared across foundation pages in the same space + project. */
export function foundationSelectionScopeKey(scope?: {
  readonly spaceId?: string
  readonly projectId?: string | null
}): string {
  const space =
    typeof scope?.spaceId === 'string' && scope.spaceId.trim() ? scope.spaceId.trim() : 'default-space'
  const project =
    typeof scope?.projectId === 'string' && scope.projectId.trim() ? scope.projectId.trim() : 'no-project'
  return `${space}::${project}`
}

let localIdCounter = 0
export function nextFoundationId(prefix: string): string {
  localIdCounter += 1
  return `${prefix}-${localIdCounter}`
}

/* ------------------------------------------------------------------ */
/* Persona (15.01)                                                     */
/* ------------------------------------------------------------------ */

export const PERSONA_LIMITS = {
  name: 60,
  self: 300,
  audience: 300,
  expression: 300,
  taboos: 300,
  cases: 400,
  sources: 200,
} as const

export interface PersonaForm {
  name: string
  self: string
  audience: string
  expression: string
  taboos: string
  cases: string
  sources: string
  memoryConfirm: boolean
  memorySuggestion: boolean
}

export const PERSONA_FIELD_LABELS = {
  name: '人设名称',
  self: '我是谁',
  audience: '写给谁',
  expression: '想怎么表达',
  taboos: '表达禁忌',
  cases: '参考案例',
  sources: '来源说明',
  memorySuggestion: '个人记忆建议标记',
} as const

export type PersonaFieldKey = keyof typeof PERSONA_FIELD_LABELS

export function emptyPersonaForm(): PersonaForm {
  return {
    name: '',
    self: '',
    audience: '',
    expression: '',
    taboos: '',
    cases: '',
    sources: '',
    memoryConfirm: false,
    memorySuggestion: false,
  }
}

export function createPersonaForm(ref?: StudioReference | null): PersonaForm {
  const form = emptyPersonaForm()
  if (ref) form.name = ref.label.slice(0, PERSONA_LIMITS.name)
  return form
}

export function clonePersonaForm(form: PersonaForm): PersonaForm {
  return { ...form }
}

export function personaEntryKey(sourceId: string): string {
  return sourceId.trim() ? sourceId.trim() : '__new__'
}

export interface PersonaFormErrors {
  name?: string
  self?: string
  audience?: string
  expression?: string
}

export interface PersonaValidation {
  readonly ok: boolean
  readonly errors: PersonaFormErrors
  readonly first: keyof PersonaFormErrors | null
}

export function validatePersona(form: PersonaForm): PersonaValidation {
  const errors: PersonaFormErrors = {}
  if (!form.name.trim()) errors.name = '请填写人设名称；重名时按引用 ID 区分，不会自动新建第二条。'
  if (!form.self.trim()) errors.self = '请填写「我是谁」。'
  if (!form.audience.trim()) errors.audience = '请填写「写给谁」。'
  if (!form.expression.trim()) errors.expression = '请填写「想怎么表达」。'
  const first = (['name', 'self', 'audience', 'expression'] as const).find((key) => errors[key]) ?? null
  return { ok: first === null, errors, first }
}

export function personaChanges(baseline: PersonaForm, form: PersonaForm): FieldChange[] {
  const changes: FieldChange[] = []
  const keys: ReadonlyArray<Exclude<PersonaFieldKey, 'memorySuggestion'>> = [
    'name',
    'self',
    'audience',
    'expression',
    'taboos',
    'cases',
    'sources',
  ]
  for (const key of keys) {
    if (baseline[key] !== form[key]) {
      changes.push({ key, label: PERSONA_FIELD_LABELS[key], before: baseline[key], after: form[key] })
    }
  }
  if (baseline.memorySuggestion !== form.memorySuggestion) {
    changes.push({
      key: 'memorySuggestion',
      label: PERSONA_FIELD_LABELS.memorySuggestion,
      before: baseline.memorySuggestion ? '已标记待确认（仅本地，未写入记忆）' : '未提出',
      after: form.memorySuggestion ? '已标记待确认（仅本地，未写入记忆）' : '未提出',
    })
  }
  return changes
}

export interface PersonaLocalState {
  sourceId: string
  drafts: Record<string, PersonaForm>
  baselines: Record<string, PersonaForm>
  versions: Record<string, number>
}

export function createPersonaState(context?: StudioContext): PersonaLocalState {
  const refs = context?.personas ?? []
  const requested =
    findReference(refs, context?.prefill?.personaRefId ?? '')?.id ??
    findReference(refs, context?.defaultPersonaId ?? '')?.id ??
    ''
  const ref = requested ? findReference(refs, requested) : null
  const key = personaEntryKey(requested)
  const form = createPersonaForm(ref)
  return {
    sourceId: requested,
    drafts: { [key]: form },
    baselines: { [key]: clonePersonaForm(form) },
    versions: { [key]: 0 },
  }
}

export function withPersonaSource(
  state: PersonaLocalState,
  sourceId: string,
  ref: StudioReference | null,
): PersonaLocalState {
  const key = personaEntryKey(sourceId)
  if (state.drafts[key]) return { ...state, sourceId }
  const form = createPersonaForm(ref)
  return {
    ...state,
    sourceId,
    drafts: { ...state.drafts, [key]: form },
    baselines: { ...state.baselines, [key]: clonePersonaForm(form) },
    versions: { ...state.versions, [key]: state.versions[key] ?? 0 },
  }
}

/** Cancel a persona reference while keeping the typed content as a new local draft. */
export function detachPersonaToNew(state: PersonaLocalState, currentForm: PersonaForm): PersonaLocalState {
  const key = personaEntryKey('')
  const baseline = clonePersonaForm(currentForm)
  return {
    ...state,
    sourceId: '',
    drafts: { ...state.drafts, [key]: clonePersonaForm(currentForm) },
    baselines: { ...state.baselines, [key]: baseline },
    versions: { ...state.versions, [key]: 0 },
  }
}

/* ------------------------------------------------------------------ */
/* Product hub (15.02)                                                 */
/* ------------------------------------------------------------------ */

export const PRODUCT_LIMITS = {
  name: 80,
  sellingPointText: 200,
  sellingPointEvidence: 120,
  specs: 400,
  price: 80,
  certificates: 400,
  masterDocRef: 120,
} as const

export const MAX_SELLING_POINTS = 8

export interface SellingPoint {
  id: string
  text: string
  evidence: string
}

export interface ProductForm {
  name: string
  sellingPoints: SellingPoint[]
  specs: string
  price: string
  certificates: string
  masterDocRef: string
  materialRefIds: string[]
}

export function defaultMaterialIds(context?: StudioContext): string[] {
  return (context?.materials ?? []).map((ref) => ref.id)
}

export function createProductForm(ref?: StudioReference | null, context?: StudioContext): ProductForm {
  return {
    name: ref ? ref.label.slice(0, PRODUCT_LIMITS.name) : '',
    sellingPoints: [],
    specs: '',
    price: '',
    certificates: '',
    masterDocRef: '',
    materialRefIds: defaultMaterialIds(context),
  }
}

export function cloneProductForm(form: ProductForm): ProductForm {
  return {
    ...form,
    sellingPoints: form.sellingPoints.map((point) => ({ ...point })),
    materialRefIds: [...form.materialRefIds],
  }
}

export function productEntryKey(sourceId: string): string {
  return sourceId.trim() ? sourceId.trim() : '__new__'
}

export function validateProduct(form: ProductForm): { readonly ok: boolean; readonly error: string | null } {
  if (!form.name.trim()) {
    return { ok: false, error: '请填写产品名称；缺少的事实保持空白，不会自动补全或编造。' }
  }
  return { ok: true, error: null }
}

export function formatSellingPoints(points: readonly SellingPoint[]): string {
  const filled = points.filter((point) => point.text.trim() || point.evidence.trim())
  if (filled.length === 0) return '（未填写）'
  return filled
    .map((point, index) => {
      const text = point.text.trim() || '（卖点内容空白）'
      const evidence = point.evidence.trim() || '未填写依据'
      return `${index + 1}. ${text}\n   依据：${evidence}`
    })
    .join('\n')
}

export function productChanges(baseline: ProductForm, form: ProductForm): FieldChange[] {
  const changes: FieldChange[] = []
  if (baseline.name !== form.name) {
    changes.push({ key: 'name', label: '产品名称', before: baseline.name, after: form.name })
  }
  const beforePoints = JSON.stringify(baseline.sellingPoints)
  const afterPoints = JSON.stringify(form.sellingPoints)
  if (beforePoints !== afterPoints) {
    changes.push({
      key: 'sellingPoints',
      label: '卖点与依据',
      before: formatSellingPoints(baseline.sellingPoints),
      after: formatSellingPoints(form.sellingPoints),
    })
  }
  if (baseline.specs !== form.specs) {
    changes.push({ key: 'specs', label: '规格', before: baseline.specs, after: form.specs })
  }
  if (baseline.price !== form.price) {
    changes.push({ key: 'price', label: '价格口径', before: baseline.price, after: form.price })
  }
  if (baseline.certificates !== form.certificates) {
    changes.push({
      key: 'certificates',
      label: '证书 / 资质',
      before: baseline.certificates,
      after: form.certificates,
    })
  }
  if (baseline.masterDocRef !== form.masterDocRef) {
    changes.push({
      key: 'masterDocRef',
      label: '知识库母文档引用',
      before: baseline.masterDocRef,
      after: form.masterDocRef,
    })
  }
  const beforeMaterials = [...baseline.materialRefIds].sort().join('、')
  const afterMaterials = [...form.materialRefIds].sort().join('、')
  if (beforeMaterials !== afterMaterials) {
    changes.push({
      key: 'materialRefIds',
      label: '引用素材',
      before: beforeMaterials || '（未引用）',
      after: afterMaterials || '（未引用）',
    })
  }
  return changes
}

export interface ProductLocalState {
  sourceId: string
  drafts: Record<string, ProductForm>
  baselines: Record<string, ProductForm>
  versions: Record<string, number>
  refVersions: Record<string, string>
}

export function createProductState(context?: StudioContext, rememberedProductId?: string | null): ProductLocalState {
  const refs = context?.products ?? []
  const requested =
    findReference(refs, context?.prefill?.productRefId ?? '')?.id ??
    findReference(refs, rememberedProductId ?? '')?.id ??
    findReference(refs, context?.defaultProductId ?? '')?.id ??
    ''
  const ref = requested ? findReference(refs, requested) : null
  const key = productEntryKey(requested)
  const form = createProductForm(ref, context)
  const refVersions: Record<string, string> = {}
  if (ref) refVersions[ref.id] = ref.version ?? ''
  return {
    sourceId: requested,
    drafts: { [key]: form },
    baselines: { [key]: cloneProductForm(form) },
    versions: { [key]: 0 },
    refVersions,
  }
}

export function withProductSource(
  state: ProductLocalState,
  sourceId: string,
  ref: StudioReference | null,
  context?: StudioContext,
): ProductLocalState {
  const key = productEntryKey(sourceId)
  const refVersions = { ...state.refVersions }
  if (ref && refVersions[ref.id] === undefined) refVersions[ref.id] = ref.version ?? ''
  if (state.drafts[key]) return { ...state, sourceId, refVersions }
  const form = createProductForm(ref, context)
  return {
    ...state,
    sourceId,
    drafts: { ...state.drafts, [key]: form },
    baselines: { ...state.baselines, [key]: cloneProductForm(form) },
    versions: { ...state.versions, [key]: state.versions[key] ?? 0 },
    refVersions,
  }
}

export function detachProductToNew(
  state: ProductLocalState,
  currentForm: ProductForm,
  _context?: StudioContext,
): ProductLocalState {
  const key = productEntryKey('')
  return {
    ...state,
    sourceId: '',
    drafts: { ...state.drafts, [key]: cloneProductForm(currentForm) },
    baselines: { ...state.baselines, [key]: cloneProductForm(currentForm) },
    versions: { ...state.versions, [key]: 0 },
  }
}

export function acknowledgeProductVersion(
  state: ProductLocalState,
  productId: string,
  version: string,
): ProductLocalState {
  return { ...state, refVersions: { ...state.refVersions, [productId]: version } }
}

/* ------------------------------------------------------------------ */
/* Position (15.07)                                                    */
/* ------------------------------------------------------------------ */

export const POSITION_LIMITS = {
  manualProductName: 80,
  audience: 300,
  entryText: 300,
  entrySource: 160,
  constraints: 300,
} as const

export const MAX_POSITION_ENTRIES = 12

export interface PositionEntry {
  id: string
  text: string
  source: string
}

export interface PositionSuggestion extends PositionEntry {
  confirmed: boolean
}

export type PositionCompetitor = PositionEntry

export interface PositionForm {
  manualProductName: string
  audience: string
  facts: PositionEntry[]
  assumptions: PositionEntry[]
  suggestions: PositionSuggestion[]
  competitors: PositionCompetitor[]
  constraints: string
}

export function createPositionForm(): PositionForm {
  return {
    manualProductName: '',
    audience: '',
    facts: [],
    assumptions: [],
    suggestions: [],
    competitors: [],
    constraints: '',
  }
}

export function clonePositionForm(form: PositionForm): PositionForm {
  return {
    ...form,
    facts: form.facts.map((entry) => ({ ...entry })),
    assumptions: form.assumptions.map((entry) => ({ ...entry })),
    suggestions: form.suggestions.map((entry) => ({ ...entry })),
    competitors: form.competitors.map((entry) => ({ ...entry })),
  }
}

export function positionEntryKey(productId: string): string {
  return productId.trim() ? productId.trim() : '__manual__'
}

export interface PositionFormErrors {
  productRef?: string
  manualProductName?: string
  audience?: string
}

export interface PositionValidation {
  readonly ok: boolean
  readonly errors: PositionFormErrors
  readonly first: keyof PositionFormErrors | null
}

export function validatePosition(
  form: PositionForm,
  productId: string,
  productExists: boolean,
): PositionValidation {
  const errors: PositionFormErrors = {}
  if (productId.trim()) {
    if (!productExists) {
      errors.productRef = '引用的产品当前不可用，请重新选择产品、取消引用后手写名称，或放弃引用。'
    }
  } else if (!form.manualProductName.trim()) {
    errors.manualProductName = '请选择当前产品，或填写手写产品名称（仅本地草稿）。'
  }
  if (!form.audience.trim()) errors.audience = '请填写目标人群或场景。'
  const first =
    (['productRef', 'manualProductName', 'audience'] as const).find((key) => errors[key]) ?? null
  return { ok: first === null, errors, first }
}

export function formatPositionEntries(entries: readonly PositionEntry[], sourceLabel: string): string {
  const filled = entries.filter((entry) => entry.text.trim() || entry.source.trim())
  if (filled.length === 0) return '（未填写）'
  return filled
    .map((entry, index) => {
      const text = entry.text.trim() || '（内容空白）'
      const source = entry.source.trim() || '未填写'
      return `${index + 1}. ${text}\n   ${sourceLabel}：${source}`
    })
    .join('\n')
}

export function formatPositionSuggestions(entries: readonly PositionSuggestion[]): string {
  const filled = entries.filter((entry) => entry.text.trim() || entry.source.trim())
  if (filled.length === 0) return '（未填写）'
  return filled
    .map((entry, index) => {
      const text = entry.text.trim() || '（内容空白）'
      const source = entry.source.trim() || '未填写'
      return `${index + 1}. ${text}\n   依据：${source} · ${entry.confirmed ? '已本地确认' : '未确认'}`
    })
    .join('\n')
}

export function positionChanges(baseline: PositionForm, form: PositionForm): FieldChange[] {
  const changes: FieldChange[] = []
  if (baseline.manualProductName !== form.manualProductName) {
    changes.push({
      key: 'manualProductName',
      label: '手写产品名称',
      before: baseline.manualProductName,
      after: form.manualProductName,
    })
  }
  if (baseline.audience !== form.audience) {
    changes.push({ key: 'audience', label: '目标人群或场景', before: baseline.audience, after: form.audience })
  }
  if (JSON.stringify(baseline.facts) !== JSON.stringify(form.facts)) {
    changes.push({
      key: 'facts',
      label: '有来源的事实',
      before: formatPositionEntries(baseline.facts, '来源'),
      after: formatPositionEntries(form.facts, '来源'),
    })
  }
  if (JSON.stringify(baseline.assumptions) !== JSON.stringify(form.assumptions)) {
    changes.push({
      key: 'assumptions',
      label: '受众假设',
      before: formatPositionEntries(baseline.assumptions, '依据'),
      after: formatPositionEntries(form.assumptions, '依据'),
    })
  }
  if (JSON.stringify(baseline.suggestions) !== JSON.stringify(form.suggestions)) {
    changes.push({
      key: 'suggestions',
      label: '建议卖点',
      before: formatPositionSuggestions(baseline.suggestions),
      after: formatPositionSuggestions(form.suggestions),
    })
  }
  if (JSON.stringify(baseline.competitors) !== JSON.stringify(form.competitors)) {
    changes.push({
      key: 'competitors',
      label: '竞争信息',
      before: formatPositionEntries(baseline.competitors, '来源'),
      after: formatPositionEntries(form.competitors, '来源'),
    })
  }
  if (baseline.constraints !== form.constraints) {
    changes.push({
      key: 'constraints',
      label: '定位参数 / 表达约束',
      before: baseline.constraints,
      after: form.constraints,
    })
  }
  return changes
}

export interface PositionLocalState {
  productId: string
  drafts: Record<string, PositionForm>
  baselines: Record<string, PositionForm>
  versions: Record<string, number>
  refVersions: Record<string, string>
  refLabels: Record<string, string>
  canceledMaterialIds: string[]
}

export function createPositionState(
  context?: StudioContext,
  rememberedProductId?: string | null,
): PositionLocalState {
  const refs = context?.products ?? []
  const remembered = findReference(refs, rememberedProductId ?? '')?.id ?? ''
  const defaultId = findReference(refs, context?.defaultProductId ?? '')?.id ?? ''
  const singleId = refs.length === 1 ? refs[0].id : ''
  const requested =
    findReference(refs, context?.prefill?.productRefId ?? '')?.id ||
    remembered ||
    defaultId ||
    singleId ||
    ''
  const ref = requested ? findReference(refs, requested) : null
  const key = positionEntryKey(requested)
  const form = createPositionForm()
  const refVersions: Record<string, string> = {}
  const refLabels: Record<string, string> = {}
  if (ref) {
    refVersions[ref.id] = ref.version ?? ''
    refLabels[ref.id] = ref.label
  }
  return {
    productId: requested,
    drafts: { [key]: form },
    baselines: { [key]: clonePositionForm(form) },
    versions: { [key]: 0 },
    refVersions,
    refLabels,
    canceledMaterialIds: [],
  }
}

export function withPositionProduct(
  state: PositionLocalState,
  productId: string,
  ref: StudioReference | null,
): PositionLocalState {
  const key = positionEntryKey(productId)
  const refVersions = { ...state.refVersions }
  const refLabels = { ...state.refLabels }
  if (ref) {
    if (refVersions[ref.id] === undefined) refVersions[ref.id] = ref.version ?? ''
    refLabels[ref.id] = ref.label
  }
  if (state.drafts[key]) return { ...state, productId, refVersions, refLabels }
  const form = createPositionForm()
  return {
    ...state,
    productId,
    drafts: { ...state.drafts, [key]: form },
    baselines: { ...state.baselines, [key]: clonePositionForm(form) },
    versions: { ...state.versions, [key]: state.versions[key] ?? 0 },
    refVersions,
    refLabels,
  }
}

/** Cancel a product reference while keeping typed content as a manual local draft. */
export function detachPositionProductToManual(
  state: PositionLocalState,
  currentForm: PositionForm,
  ref: StudioReference | null,
): PositionLocalState {
  const key = positionEntryKey('')
  const manualForm = clonePositionForm(currentForm)
  const label = ref?.label ?? state.refLabels[state.productId] ?? ''
  if (label) manualForm.manualProductName = label.slice(0, POSITION_LIMITS.manualProductName)
  return {
    ...state,
    productId: '',
    drafts: { ...state.drafts, [key]: manualForm },
    baselines: { ...state.baselines, [key]: clonePositionForm(manualForm) },
    versions: { ...state.versions, [key]: 0 },
  }
}

export function acknowledgePositionVersion(
  state: PositionLocalState,
  productId: string,
  version: string,
): PositionLocalState {
  return { ...state, refVersions: { ...state.refVersions, [productId]: version } }
}

export function isPositionMaterialSelected(state: PositionLocalState, materialId: string): boolean {
  return !state.canceledMaterialIds.includes(materialId)
}

export function setPositionMaterialSelected(
  state: PositionLocalState,
  materialId: string,
  selected: boolean,
): PositionLocalState {
  const canceled = state.canceledMaterialIds.filter((id) => id !== materialId)
  if (!selected) canceled.push(materialId)
  return { ...state, canceledMaterialIds: canceled }
}
