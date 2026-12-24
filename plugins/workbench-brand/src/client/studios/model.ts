/**
 * Pure studio state helpers: defaults, validation, drafts, versions, handoff.
 * No React, DOM, network, storage or model access here, so this module can be
 * imported directly by Node tests.
 */
import type {
  StudioChoiceOption,
  StudioDraftItem,
  StudioDraftVersion,
  StudioExecutionInput,
  StudioFormState,
  StudioHandoff,
  StudioHandoffItem,
  StudioHandoffMode,
  StudioLocalState,
  StudioMethodConfig,
  StudioPrefill,
  StudioReference,
  StudioSecondaryField,
} from './types.ts'
import type { StudioContext } from './types.ts'
import { secondaryOptionLabel } from './presets.ts'

export interface StudioFormErrors {
  topic?: string
  productText?: string
  personaText?: string
  goal?: string
  platform?: string
}

/** Normalize draft-like text while keeping user line breaks. */
export function normalizeDraftText(raw: unknown, maxLength = 8000): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\r\n?/g, '\n').trim().slice(0, maxLength)
}

/** Normalize single-line text for errors and status lines. */
export function normalizeStudioLine(raw: unknown, maxLength = 400): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

export function isStudioRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function cloneStudioForm(form: StudioFormState): StudioFormState {
  return { ...form, params: { ...form.params } }
}

export function cloneStudioItem(item: StudioDraftItem): StudioDraftItem {
  return { ...item }
}

export function cloneStudioItems(items: readonly StudioDraftItem[]): StudioDraftItem[] {
  return items.map(cloneStudioItem)
}

export function resolveStudioRef(
  refs: readonly StudioReference[] | undefined,
  id: string,
): StudioReference | null {
  if (!id || !Array.isArray(refs)) return null
  return refs.find((ref) => ref.id === id) ?? null
}

function validRefId(refs: readonly StudioReference[] | undefined, candidate: string): string {
  return resolveStudioRef(refs, candidate) ? candidate : ''
}

function normalizeSecondaryValue(
  field: StudioSecondaryField,
  candidate: unknown,
  fallback: string,
): string {
  if (field.kind === 'select') {
    const value = typeof candidate === 'string' ? candidate : ''
    return field.options?.some((option) => option.value === value) ? value : fallback
  }
  if (typeof candidate !== 'string') return fallback
  return candidate.slice(0, field.maxLength ?? 200)
}

function defaultParamValue(config: StudioMethodConfig, field: StudioSecondaryField): string {
  const fallback = config.defaultParams[field.key]
  if (typeof fallback === 'string') {
    if (field.kind === 'select') {
      if (field.options?.some((option) => option.value === fallback)) return fallback
      return field.options?.[0]?.value ?? ''
    }
    return fallback
  }
  return field.kind === 'select' ? field.options?.[0]?.value ?? '' : ''
}

export function createDefaultForm(config: StudioMethodConfig, context?: StudioContext): StudioFormState {
  const prefill: StudioPrefill = context?.prefill ?? {}
  const products = context?.products
  const personas = context?.personas

  const requestedGoal = typeof prefill.goal === 'string' ? prefill.goal : ''
  const goal = config.goals.some((option) => option.value === requestedGoal)
    ? requestedGoal
    : config.defaultGoal

  const platformValues = config.platformOptions ?? []
  const requestedPlatform = typeof prefill.platform === 'string' ? prefill.platform : ''
  const platform = platformValues.some((option) => option.value === requestedPlatform)
    ? requestedPlatform
    : ''

  const productRefId =
    validRefId(products, prefill.productRefId ?? '') ||
    validRefId(products, context?.defaultProductId ?? '')
  const personaRefId =
    validRefId(personas, prefill.personaRefId ?? '') ||
    validRefId(personas, context?.defaultPersonaId ?? '')

  const params: Record<string, string> = {}
  for (const field of config.secondaryFields) {
    const fallback = defaultParamValue(config, field)
    params[field.key] = normalizeSecondaryValue(field, prefill.params?.[field.key], fallback)
  }

  return {
    topic: typeof prefill.topic === 'string' ? prefill.topic.slice(0, config.topicMaxLength) : '',
    productRefId,
    productText: typeof prefill.productText === 'string' ? prefill.productText.slice(0, 200) : '',
    personaRefId,
    personaText: typeof prefill.personaText === 'string' ? prefill.personaText.slice(0, 200) : '',
    goal,
    platform,
    params,
  }
}

function normalizeForm(
  raw: unknown,
  base: StudioFormState,
  config: StudioMethodConfig,
  context?: StudioContext,
): StudioFormState {
  if (!isStudioRecord(raw)) return cloneStudioForm(base)

  const rawParams = isStudioRecord(raw.params) ? raw.params : {}
  const params: Record<string, string> = {}
  for (const field of config.secondaryFields) {
    const fallback = base.params[field.key] ?? defaultParamValue(config, field)
    params[field.key] = normalizeSecondaryValue(field, rawParams[field.key], fallback)
  }

  const rawGoal = typeof raw.goal === 'string' ? raw.goal : base.goal
  const goal = config.goals.some((option) => option.value === rawGoal) ? rawGoal : base.goal

  const platformValues = config.platformOptions ?? []
  const rawPlatform = typeof raw.platform === 'string' ? raw.platform : base.platform
  const platform = platformValues.some((option) => option.value === rawPlatform)
    ? rawPlatform
    : platformValues.length > 0
      ? base.platform
      : ''

  return {
    topic: typeof raw.topic === 'string' ? raw.topic.slice(0, config.topicMaxLength) : base.topic,
    productRefId: validRefId(context?.products, typeof raw.productRefId === 'string' ? raw.productRefId : ''),
    productText: typeof raw.productText === 'string' ? raw.productText.slice(0, 200) : base.productText,
    personaRefId: validRefId(context?.personas, typeof raw.personaRefId === 'string' ? raw.personaRefId : ''),
    personaText: typeof raw.personaText === 'string' ? raw.personaText.slice(0, 200) : base.personaText,
    goal,
    platform,
    params,
  }
}

function sanitizeItems(raw: unknown): StudioDraftItem[] {
  if (!Array.isArray(raw)) return []
  const items: StudioDraftItem[] = []
  const seenIds = new Set<string>()
  const seenTexts = new Set<string>()
  for (let index = 0; index < raw.length; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    const text = normalizeDraftText(entry.text)
    if (!text || seenTexts.has(text)) continue
    seenTexts.add(text)
    let id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `item-${index + 1}`
    while (seenIds.has(id)) id = `${id}-${index + 1}`
    seenIds.add(id)
    const item: StudioDraftItem = {
      id,
      text,
      origin: entry.origin === 'execution' ? 'execution' : 'manual',
      updatedAt: typeof entry.updatedAt === 'number' && Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0,
    }
    if (typeof entry.receiptId === 'string' && entry.receiptId.trim()) item.receiptId = entry.receiptId
    items.push(item)
  }
  return items
}

function sanitizeVersions(raw: unknown, config: StudioMethodConfig, context?: StudioContext): StudioDraftVersion[] {
  if (!Array.isArray(raw)) return []
  const versions: StudioDraftVersion[] = []
  const seenIds = new Set<string>()
  const baseForm = createDefaultForm(config, context)
  for (let index = 0; index < raw.length; index += 1) {
    const entry = raw[index]
    if (!isStudioRecord(entry)) continue
    const savedAt = typeof entry.savedAt === 'number' && Number.isFinite(entry.savedAt) ? entry.savedAt : 0
    let id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `ver-restored-${index + 1}`
    while (seenIds.has(id)) id = `${id}-${index + 1}`
    seenIds.add(id)
    const label = typeof entry.label === 'string' && entry.label.trim() ? entry.label.trim() : `版本 ${index + 1}`
    versions.push({
      id,
      label,
      savedAt,
      form: normalizeForm(entry.form, baseForm, config, context),
      items: sanitizeItems(entry.items),
    })
  }
  return versions
}

export function createInitialStudioState(config: StudioMethodConfig, context?: StudioContext): StudioLocalState {
  return {
    form: createDefaultForm(config, context),
    items: [],
    versions: [],
    revision: 0,
  }
}

/** Merge a stored in-memory draft with current defaults, dropping stale references. */
export function hydrateStudioState(
  stored: unknown,
  config: StudioMethodConfig,
  context?: StudioContext,
): StudioLocalState {
  const base = createInitialStudioState(config, context)
  if (!isStudioRecord(stored)) return base
  return {
    form: normalizeForm(stored.form, base.form, config, context),
    items: sanitizeItems(stored.items),
    versions: sanitizeVersions(stored.versions, config, context),
    revision:
      typeof stored.revision === 'number' && Number.isFinite(stored.revision) && stored.revision >= 0
        ? Math.floor(stored.revision)
        : 0,
  }
}

export function validateStudioForm(config: StudioMethodConfig, form: StudioFormState): StudioFormErrors {
  const errors: StudioFormErrors = {}
  if (!form.topic.trim()) {
    errors.topic = `请先填写「${config.topicLabel}」，再生成或带到 AI 对话。`
  } else if (form.topic.length > config.topicMaxLength) {
    errors.topic = `「${config.topicLabel}」不能超过 ${config.topicMaxLength} 字。`
  }
  if (form.productText.length > 200) errors.productText = '产品说明不能超过 200 字。'
  if (form.personaText.length > 200) errors.personaText = '人设说明不能超过 200 字。'
  if (!config.goals.some((option) => option.value === form.goal)) {
    errors.goal = `请选择一个有效的「${config.goalLabel}」。`
  }
  if (
    config.platformOptions &&
    !config.platformOptions.some((option) => option.value === form.platform)
  ) {
    errors.platform = '请选择一个有效的目标平台。'
  }
  return errors
}

export function firstStudioFormError(errors: StudioFormErrors): string | null {
  return errors.topic ?? errors.productText ?? errors.personaText ?? errors.goal ?? errors.platform ?? null
}

export function hasStudioFormErrors(errors: StudioFormErrors): boolean {
  return Boolean(errors.topic || errors.productText || errors.personaText || errors.goal || errors.platform)
}

export interface AddDraftItemResult {
  readonly ok: boolean
  readonly items?: StudioDraftItem[]
  readonly error?: string
}

export function addManualDraftItem(
  items: readonly StudioDraftItem[],
  rawText: string,
  now: number,
  options?: { readonly maxLength?: number; readonly maxItems?: number },
): AddDraftItemResult {
  const maxLength = options?.maxLength ?? 4000
  const maxItems = options?.maxItems ?? 30
  const text = normalizeDraftText(rawText, maxLength + 1)
  if (!text) return { ok: false, error: '先写一条草稿内容再添加。' }
  if (text.length > maxLength) return { ok: false, error: `单条草稿不能超过 ${maxLength} 字。` }
  if (items.some((item) => item.text === text)) {
    return { ok: false, error: '这条草稿已存在，未重复添加。' }
  }
  if (items.length >= maxItems) {
    return { ok: false, error: `草稿数量已达上限（${maxItems} 条），请先删除不需要的条目。` }
  }
  const id = uniqueDraftId(items, `manual-${now.toString(36)}`)
  const next: StudioDraftItem = { id, text, origin: 'manual', updatedAt: now }
  return { ok: true, items: [...items, next] }
}

function uniqueDraftId(items: readonly StudioDraftItem[], seed: string): string {
  let id = seed
  let attempt = 0
  while (items.some((item) => item.id === id)) {
    attempt += 1
    id = `${seed}-${attempt}`
  }
  return id
}

export interface AppendExecutionItemsResult {
  readonly items: StudioDraftItem[]
  readonly added: number
}

/** Append completed executor items without overwriting any existing draft. */
export function appendExecutionItems(
  items: readonly StudioDraftItem[],
  texts: readonly string[],
  receiptId: string | null,
  now: number,
  maxItems = 50,
): AppendExecutionItemsResult {
  const seenTexts = new Set(items.map((item) => item.text))
  const appended: StudioDraftItem[] = []
  texts.forEach((raw, index) => {
    const text = normalizeDraftText(raw)
    if (!text || seenTexts.has(text)) return
    if (items.length + appended.length >= maxItems) return
    seenTexts.add(text)
    const seed = `exec-${now.toString(36)}-${index}`
    let id = seed
    let attempt = 0
    while (items.some((item) => item.id === id) || appended.some((item) => item.id === id)) {
      attempt += 1
      id = `${seed}-${attempt}`
    }
    const next: StudioDraftItem = { id, text, origin: 'execution', updatedAt: now }
    if (receiptId) next.receiptId = receiptId
    appended.push(next)
  })
  return { items: [...items, ...appended], added: appended.length }
}

export function nextVersionNumber(versions: readonly StudioDraftVersion[]): number {
  let highest = 0
  for (const version of versions) {
    const match = /^版本\s+(\d+)$/.exec(version.label.trim())
    if (match) {
      const value = Number.parseInt(match[1], 10)
      if (Number.isFinite(value) && value > highest) highest = value
    }
  }
  return highest + 1
}

export function createStudioVersion(
  form: StudioFormState,
  items: readonly StudioDraftItem[],
  number: number,
  now: number,
): StudioDraftVersion {
  return {
    id: `ver-${now.toString(36)}-${number}`,
    label: `版本 ${number}`,
    savedAt: now,
    form: cloneStudioForm(form),
    items: cloneStudioItems(items),
  }
}

export interface StudioVersionComparableState {
  readonly form: StudioFormState
  readonly items: readonly StudioDraftItem[]
}

/** Whether the current form+drafts differ from a saved local version. */
export function studioStateMatchesVersion(
  state: StudioVersionComparableState,
  version: StudioDraftVersion,
): boolean {
  const form = state.form
  const saved = version.form
  if (
    form.topic !== saved.topic ||
    form.productRefId !== saved.productRefId ||
    form.productText !== saved.productText ||
    form.personaRefId !== saved.personaRefId ||
    form.personaText !== saved.personaText ||
    form.goal !== saved.goal ||
    form.platform !== saved.platform
  ) {
    return false
  }
  const keys = new Set([...Object.keys(form.params), ...Object.keys(saved.params)])
  for (const key of keys) {
    if ((form.params[key] ?? '') !== (saved.params[key] ?? '')) return false
  }
  if (state.items.length !== version.items.length) return false
  return state.items.every((item, index) => item.text === version.items[index]?.text)
}

function buildParamLines(config: StudioMethodConfig, form: StudioFormState): string[] {
  const lines: string[] = []
  for (const field of config.secondaryFields) {
    const value = form.params[field.key] ?? ''
    if (!value.trim()) continue
    const display =
      field.kind === 'select' ? secondaryOptionLabel(config, field.key, value) : normalizeDraftText(value, 400)
    if (display) lines.push(`${field.label}：${display}`)
  }
  return lines
}

function goalLabelOf(config: StudioMethodConfig, form: StudioFormState): string {
  return config.goals.find((option) => option.value === form.goal)?.label ?? form.goal
}

function platformLabelOf(config: StudioMethodConfig, form: StudioFormState): string {
  if (!config.platformOptions || !form.platform) return ''
  return config.platformOptions.find((option) => option.value === form.platform)?.label ?? ''
}

function referenceDisplay(ref: StudioReference | null): string {
  if (!ref) return ''
  return ref.version ? `${ref.label}（${ref.version}）` : ref.label
}

function referenceWithSupplement(ref: StudioReference | null, supplement: string): string {
  const base = referenceDisplay(ref)
  const extra = supplement.trim()
  if (base && extra) return `${base}（补充：${extra}）`
  return base || extra
}

export interface BuildExecutionOptions {
  readonly mode?: StudioHandoffMode
  readonly targetItemId?: string
  readonly targetText?: string
}

export function buildStudioExecutionInput(
  config: StudioMethodConfig,
  form: StudioFormState,
  context?: StudioContext,
  options?: BuildExecutionOptions,
): StudioExecutionInput {
  const mode = options?.mode ?? 'generate'
  const product = resolveStudioRef(context?.products, form.productRefId)
  const persona = resolveStudioRef(context?.personas, form.personaRefId)
  const input: StudioExecutionInput = {
    pageId: config.pageId,
    actionId: `${config.pageId}:${mode}`,
    methodId: config.methodId,
    mode,
    form: cloneStudioForm(form),
    product,
    persona,
    goal: form.goal,
    goalLabel: goalLabelOf(config, form),
    platform: form.platform,
    params: { ...form.params },
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
  }
  if (mode === 'rewrite') {
    return {
      ...input,
      targetItemId: options?.targetItemId ?? '',
      targetText: options?.targetText ?? '',
    }
  }
  return input
}

export interface BuildHandoffOptions {
  readonly config: StudioMethodConfig
  readonly form: StudioFormState
  readonly items: readonly StudioDraftItem[]
  readonly context?: StudioContext
  readonly scopeKey: string
  readonly revision: number
  readonly mode?: StudioHandoffMode
  readonly targetItem?: StudioDraftItem
}

function buildGenerateDraftText(
  config: StudioMethodConfig,
  form: StudioFormState,
  items: readonly StudioDraftItem[],
  context?: StudioContext,
): string {
  const lines: string[] = [`【${config.methodLabel} · 草稿】`, `主题：${form.topic.trim()}`]

  const product = resolveStudioRef(context?.products, form.productRefId)
  const productText = referenceWithSupplement(product, form.productText)
  if (productText) lines.push(`${config.productLabel}：${productText}`)

  const persona = resolveStudioRef(context?.personas, form.personaRefId)
  const personaText = referenceWithSupplement(persona, form.personaText)
  if (personaText) lines.push(`${config.personaLabel}：${personaText}`)

  lines.push(`目标：${goalLabelOf(config, form)}`)
  const platformLabel = platformLabelOf(config, form)
  if (platformLabel) lines.push(`目标平台：${platformLabel}`)

  const paramLines = buildParamLines(config, form)
  if (paramLines.length > 0) {
    lines.push('次要参数：')
    for (const line of paramLines) lines.push(`- ${line}`)
  }

  const drafts = items.filter((item) => item.text.trim())
  lines.push('', '我准备的本地草稿（仅内存，未保存到正式数据）：')
  if (drafts.length > 0) {
    drafts.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.text.trim()}`)
    })
  } else {
    lines.push('（暂无手写草稿）')
  }
  lines.push('', '以上是我在工作台创作页准备的草稿，请在官方对话中帮我继续完善；是否发送、是否采用以我的确认为准。')
  return lines.join('\n')
}

function buildRewriteDraftText(
  config: StudioMethodConfig,
  form: StudioFormState,
  target: StudioDraftItem,
): string {
  const lines: string[] = [`【${config.methodLabel} · 仅改写选中的一条草稿】`]
  const paramLines = buildParamLines(config, form)
  if (paramLines.length > 0) {
    lines.push('改写要求：')
    for (const line of paramLines) lines.push(`- ${line}`)
  }
  lines.push(
    '只针对下面这一条草稿给出更自然的改写建议；不要改动其他草稿，先给我对照，确认后才替换：',
    '',
    target.text.trim(),
  )
  return lines.join('\n')
}

/**
 * Build the handoff payload for the host's fallback callback. In rewrite mode
 * only the explicitly selected draft item is included — other drafts are never
 * attached.
 */
export function buildStudioHandoff(options: BuildHandoffOptions): StudioHandoff {
  const { config, form, items, context, scopeKey, revision } = options
  const mode: StudioHandoffMode = options.mode ?? 'generate'
  const target = options.targetItem

  let handoffItems: StudioHandoffItem[]
  let draftText: string
  if (mode === 'rewrite') {
    if (!target || !target.text.trim()) {
      throw new Error('改写草稿交接缺少选中的草稿内容')
    }
    handoffItems = [{ id: target.id, text: target.text.trim() }]
    draftText = buildRewriteDraftText(config, form, target)
  } else {
    handoffItems = items
      .filter((item) => item.text.trim())
      .map((item) => ({ id: item.id, text: item.text.trim() }))
    draftText = buildGenerateDraftText(config, form, items, context)
  }

  return {
    kind: 'no996-studio-handoff',
    pageId: config.pageId,
    presetId: config.presetId,
    methodId: config.methodId,
    mode,
    title: mode === 'rewrite' ? `${config.methodLabel} · 选中草稿改写` : `${config.methodLabel} · 草稿`,
    draftId: `studio:${scopeKey}`,
    version: revision,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
    selectedItemIds: handoffItems.map((item) => item.id),
    targetItemId: mode === 'rewrite' && target ? target.id : null,
    form: cloneStudioForm(form),
    items: handoffItems,
    draftText,
  }
}

/** Default goal / platform helpers exposed for UI and tests. */
export function studioGoalOptions(config: StudioMethodConfig): readonly StudioChoiceOption[] {
  return config.goals
}
