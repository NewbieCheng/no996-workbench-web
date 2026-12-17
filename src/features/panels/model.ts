/**
 * Pure helpers for the "我的面板" page: editor draft <-> contract mapping,
 * validation issue formatting, library filtering, handoff text building and
 * output history grouping. No React, DOM, network or storage access here.
 */
import {
  PANEL_LIMITS,
  PAGE_REGISTRY,
  PanelDraftSchema,
  declaredOutputSlots,
  type BlockType,
  type FieldKind,
  type PageId,
  type PanelActivity,
  type PanelBlock,
  type PanelDraft,
  type PanelDraftInput,
  type PanelField,
  type PanelKind,
  type PanelOutput,
  type PanelProposal,
  type PanelRole,
  type PanelScope,
  type PanelSourceKind,
  type PanelSpec,
  type PanelStep,
  type PanelView,
  type PanelWork,
  type WorkStatus,
} from '../../../shared/panel-contract.ts'

/* -------------------------------------------------------------------------- */
/* Labels                                                                      */
/* -------------------------------------------------------------------------- */

export const FIELD_KIND_OPTIONS: readonly { value: FieldKind; label: string }[] = [
  { value: 'text', label: '单行文本' },
  { value: 'textarea', label: '多行文本' },
  { value: 'number', label: '数字' },
  { value: 'select', label: '下拉选择' },
  { value: 'checklist', label: '检查清单' },
]

export const BLOCK_TYPE_OPTIONS: readonly { value: BlockType; label: string }[] = [
  { value: 'inputs', label: '输入区' },
  { value: 'steps', label: '步骤区' },
  { value: 'outputs', label: '输出交付区' },
  { value: 'notes', label: '说明区' },
  { value: 'review', label: '审核区' },
]

export const DEFAULT_RECEIVE_SOURCE = '本人粘贴·内容已审'
export const HANDOFF_TRUNCATED_SUFFIX = '…（交接文本已截断，请到面板中查看完整内容）'

export function fieldKindLabel(kind: FieldKind): string {
  return FIELD_KIND_OPTIONS.find((item) => item.value === kind)?.label ?? kind
}

export function blockTypeLabel(type: BlockType): string {
  return BLOCK_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type
}

export function panelKindLabel(kind: PanelKind): string {
  return kind === 'collab' ? '协作面板' : '快捷面板'
}

export function panelScopeLabel(scope: PanelScope): string {
  return scope === 'project' ? '限定项目' : '个人通用'
}

export function panelSourceKindLabel(kind: PanelSourceKind): string {
  switch (kind) {
    case 'page':
      return '来自页面模板'
    case 'assistant':
      return '来自文字草案'
    case 'group':
      return '来自工作群'
    case 'legacy':
      return '来自旧清单'
    case 'blank':
    default:
      return '空白新建'
  }
}

export function pageLabelOf(pageId: PageId | null | undefined): string | null {
  if (!pageId) return null
  return PAGE_REGISTRY[pageId]?.label ?? null
}

/* -------------------------------------------------------------------------- */
/* Editor row model                                                            */
/* -------------------------------------------------------------------------- */

export interface FieldRow {
  rowId: string
  key: string
  label: string
  kind: FieldKind
  required: boolean
  placeholder: string
  optionsText: string
}

export interface BlockRow {
  rowId: string
  id: string
  type: BlockType
  title: string
}

export interface RoleRow {
  rowId: string
  id: string
  name: string
  brief: string
}

export interface StepRow {
  rowId: string
  key: string
  name: string
  roleId: string
  dependsOnText: string
  instruction: string
  outputSlot: string
  reviewGate: boolean
}

export interface PanelEditorDraft {
  name: string
  description: string
  kind: PanelKind
  scope: PanelScope
  projectId: string
  pageId: PageId | ''
  sourceKind: PanelSourceKind
  defaultView: PanelView
  fields: FieldRow[]
  blocks: BlockRow[]
  roles: RoleRow[]
  steps: StepRow[]
}

export interface EditorDraftNotice {
  text: string
  missing: string[]
  generatedBy?: 'local-rule' | 'page-template' | 'blank'
}

let rowCounter = 0

export function newRowId(prefix: string): string {
  rowCounter += 1
  return `${prefix}-${rowCounter}`
}

/** Options text <-> contract options array. Accepts newlines, commas and semicolons. */
export function parseOptionsText(text: string): string[] {
  return text
    .split(/[\n\r,，;；、]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

export function formatOptionsText(options: readonly string[] | undefined): string {
  return (options ?? []).join('\n')
}

/** dependsOn text <-> contract dependsOn array. Accepts commas and whitespace. */
export function parseDependsOnText(text: string): string[] {
  return text
    .split(/[\s,，;；、]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

export function formatDependsOnText(dependsOn: readonly string[]): string {
  return dependsOn.join(', ')
}

/** Add/remove one step key in the comma separated dependsOn text. */
export function toggleDependsOn(text: string, key: string): string {
  const trimmed = key.trim()
  if (trimmed === '') return text
  const current = parseDependsOnText(text)
  const next = current.includes(trimmed) ? current.filter((item) => item !== trimmed) : [...current, trimmed]
  return formatDependsOnText(next)
}

export function nextUniqueKey(base: string, existing: Iterable<string>): string {
  const used = new Set(existing)
  if (!used.has(base)) return base
  let n = 2
  while (used.has(`${base}${n}`)) n += 1
  return `${base}${n}`
}

export function fieldRowFromField(field: PanelField): FieldRow {
  return {
    rowId: newRowId('field'),
    key: field.key,
    label: field.label,
    kind: field.kind,
    required: field.required,
    placeholder: field.placeholder ?? '',
    optionsText: formatOptionsText(field.options),
  }
}

export function blockRowFromBlock(block: PanelBlock): BlockRow {
  return { rowId: newRowId('block'), id: block.id, type: block.type, title: block.title }
}

export function roleRowFromRole(role: PanelRole): RoleRow {
  return { rowId: newRowId('role'), id: role.id, name: role.name, brief: role.brief }
}

export function stepRowFromStep(step: PanelStep): StepRow {
  return {
    rowId: newRowId('step'),
    key: step.key,
    name: step.name,
    roleId: step.roleId,
    dependsOnText: formatDependsOnText(step.dependsOn),
    instruction: step.instruction,
    outputSlot: step.outputSlot,
    reviewGate: step.reviewGate,
  }
}

type PanelCoreShape = Omit<PanelDraft, 'projectId' | 'pageId'> & {
  projectId?: string | null
  pageId?: PageId | null
}

export function editorDraftFromCore(core: PanelCoreShape): PanelEditorDraft {
  return {
    name: core.name,
    description: core.description,
    kind: core.kind,
    scope: core.scope,
    projectId: core.projectId ?? '',
    pageId: core.pageId ?? '',
    sourceKind: core.sourceKind,
    defaultView: core.defaultView,
    fields: core.fields.map(fieldRowFromField),
    blocks: core.blocks.map(blockRowFromBlock),
    roles: core.roles.map(roleRowFromRole),
    steps: core.steps.map(stepRowFromStep),
  }
}

export function editorDraftFromSpec(spec: PanelSpec): PanelEditorDraft {
  return editorDraftFromCore(spec)
}

export function editorDraftFromProposal(proposal: PanelProposal): PanelEditorDraft {
  return editorDraftFromCore(proposal)
}

export function createBlankEditorDraft(pageId: PageId | null = null): PanelEditorDraft {
  return {
    name: '',
    description: '',
    kind: 'quick',
    scope: 'personal',
    projectId: '',
    pageId: pageId ?? '',
    sourceKind: 'blank',
    defaultView: 'design',
    fields: [],
    blocks: [],
    roles: [],
    steps: [],
  }
}

export function cloneEditorDraft(draft: PanelEditorDraft): PanelEditorDraft {
  return {
    ...draft,
    fields: draft.fields.map((row) => ({ ...row })),
    blocks: draft.blocks.map((row) => ({ ...row })),
    roles: draft.roles.map((row) => ({ ...row })),
    steps: draft.steps.map((row) => ({ ...row })),
  }
}

export function createFieldRow(draft: PanelEditorDraft): FieldRow {
  return {
    rowId: newRowId('field'),
    key: nextUniqueKey('field', draft.fields.map((row) => row.key)),
    label: '',
    kind: 'text',
    required: false,
    placeholder: '',
    optionsText: '',
  }
}

export function createBlockRow(draft: PanelEditorDraft): BlockRow {
  return {
    rowId: newRowId('block'),
    id: nextUniqueKey('block', draft.blocks.map((row) => row.id)),
    type: 'notes',
    title: '新分区',
  }
}

export function createRoleRow(draft: PanelEditorDraft): RoleRow {
  return {
    rowId: newRowId('role'),
    id: nextUniqueKey('role', draft.roles.map((row) => row.id)),
    name: '',
    brief: '',
  }
}

export function createStepRow(draft: PanelEditorDraft): StepRow {
  const usedSlots = draft.steps.map((row) => row.outputSlot)
  return {
    rowId: newRowId('step'),
    key: nextUniqueKey('step', draft.steps.map((row) => row.key)),
    name: '',
    roleId: draft.roles[0]?.id ?? '',
    dependsOnText: '',
    instruction: '',
    outputSlot: nextUniqueKey('slot', usedSlots),
    reviewGate: false,
  }
}

/* -------------------------------------------------------------------------- */
/* Draft -> contract payload and validation                                    */
/* -------------------------------------------------------------------------- */

function fieldRowToRaw(row: FieldRow): PanelDraftInput['fields'][number] {
  const raw: PanelDraftInput['fields'][number] = {
    key: row.key.trim(),
    label: row.label.trim(),
    kind: row.kind,
    required: row.required,
  }
  const placeholder = row.placeholder.trim()
  if (placeholder !== '') raw.placeholder = placeholder
  if (row.kind === 'select') {
    const options = parseOptionsText(row.optionsText)
    // Let the contract's superRefine report "下拉字段必须提供选项" when empty.
    if (options.length > 0) raw.options = options
  }
  return raw
}

function blockRowToRaw(row: BlockRow): PanelDraftInput['blocks'][number] {
  return { id: row.id.trim(), type: row.type, title: row.title.trim() }
}

function roleRowToRaw(row: RoleRow): PanelDraftInput['roles'][number] {
  return { id: row.id.trim(), name: row.name.trim(), brief: row.brief.trim() }
}

function stepRowToRaw(row: StepRow): PanelDraftInput['steps'][number] {
  return {
    key: row.key.trim(),
    name: row.name.trim(),
    roleId: row.roleId.trim(),
    dependsOn: parseDependsOnText(row.dependsOnText),
    instruction: row.instruction.trim(),
    outputSlot: row.outputSlot.trim(),
    reviewGate: row.reviewGate,
  }
}

/** Assemble the strict contract input from editable rows (no validation here). */
export function draftToRaw(draft: PanelEditorDraft): PanelDraftInput {
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    kind: draft.kind,
    scope: draft.scope,
    projectId: draft.scope === 'project' ? draft.projectId.trim() || null : null,
    pageId: draft.pageId === '' ? null : draft.pageId,
    sourceKind: draft.sourceKind,
    fields: draft.fields.map(fieldRowToRaw),
    blocks: draft.blocks.map(blockRowToRaw),
    roles: draft.roles.map(roleRowToRaw),
    steps: draft.steps.map(stepRowToRaw),
    defaultView: draft.defaultView,
  }
}

export interface EditorIssue {
  path: string
  message: string
  rowKind?: 'field' | 'block' | 'role' | 'step'
  rowId?: string
  rowLabel?: string
}

export interface EditorValidationResult {
  ok: boolean
  value?: PanelDraft
  issues?: EditorIssue[]
}

const GROUP_LABELS: Readonly<Record<string, string>> = {
  name: '面板名称',
  description: '面板说明',
  kind: '面板类型',
  scope: '范围',
  projectId: '项目引用',
  pageId: '关联页面',
  sourceKind: '来源',
  fields: '字段',
  blocks: '区块',
  roles: '岗位',
  steps: '步骤',
  defaultView: '默认视图',
}

function locateIssue(path: readonly PropertyKey[], draft: PanelEditorDraft): Pick<EditorIssue, 'rowKind' | 'rowId' | 'rowLabel'> {
  const [group, index, ...rest] = path
  if (typeof group !== 'string') return {}
  if (typeof index === 'number') {
    const sub = rest.length > 0 ? ` · ${rest.map(String).join('.')}` : ''
    if (group === 'fields') {
      const row = draft.fields[index]
      return {
        rowKind: 'field',
        rowId: row?.rowId,
        rowLabel: `字段 ${index + 1}${row?.key ? `（${row.key}）` : ''}${sub}`,
      }
    }
    if (group === 'blocks') {
      const row = draft.blocks[index]
      return {
        rowKind: 'block',
        rowId: row?.rowId,
        rowLabel: `区块 ${index + 1}${row?.id ? `（${row.id}）` : ''}${sub}`,
      }
    }
    if (group === 'roles') {
      const row = draft.roles[index]
      return {
        rowKind: 'role',
        rowId: row?.rowId,
        rowLabel: `岗位 ${index + 1}${row?.id ? `（${row.id}）` : ''}${sub}`,
      }
    }
    if (group === 'steps') {
      const row = draft.steps[index]
      return {
        rowKind: 'step',
        rowId: row?.rowId,
        rowLabel: `步骤 ${index + 1}${row?.key ? `（${row.key}）` : ''}${sub}`,
      }
    }
  }
  return { rowLabel: GROUP_LABELS[group] ?? group }
}

/** Validate the editable draft with the shared PanelDraftSchema and map issues to rows. */
export function validateEditorDraft(draft: PanelEditorDraft): EditorValidationResult {
  const parsed = PanelDraftSchema.safeParse(draftToRaw(draft))
  if (parsed.success) {
    const data = parsed.data
    const value: PanelDraft = {
      name: data.name,
      description: data.description ?? '',
      kind: data.kind ?? 'quick',
      scope: data.scope ?? 'personal',
      projectId: data.projectId ?? null,
      pageId: data.pageId ?? null,
      sourceKind: data.sourceKind ?? 'blank',
      fields: data.fields ?? [],
      blocks: data.blocks ?? [],
      roles: data.roles ?? [],
      steps: data.steps ?? [],
      defaultView: data.defaultView ?? 'design',
    }
    return { ok: true, value }
  }
  const issues: EditorIssue[] = parsed.error.issues.map((issue) => {
    const path = issue.path.map((segment) => String(segment))
    const location = locateIssue(issue.path, draft)
    const prefix = location.rowLabel
    const rawMessage = issue.message && issue.message.trim() !== '' ? issue.message : '配置不符合要求'
    return {
      ...location,
      path: path.length > 0 ? path.join('.') : '(root)',
      message: prefix ? `${prefix}：${rawMessage}` : rawMessage,
    }
  })
  return { ok: false, issues }
}

/** True when the panel has a declared deliverable slot (step output or outputs block). */
export function hasDeclaredSlots(panel: Pick<PanelSpec, 'steps' | 'blocks'>): boolean {
  return declaredOutputSlots(panel).length > 0
}

/* -------------------------------------------------------------------------- */
/* Library filtering                                                           */
/* -------------------------------------------------------------------------- */

export type ScopeFilter = 'all' | 'personal' | 'project'
export type ArchivedFilter = 'exclude' | 'only' | 'include'

export interface LibraryFilterOptions {
  search?: string
  pinnedOnly?: boolean
  scope?: ScopeFilter
  archived?: ArchivedFilter
}

function panelMatchesSearch(panel: PanelSpec, query: string): boolean {
  if (query === '') return true
  const pageLabel = pageLabelOf(panel.pageId) ?? ''
  const haystack = [panel.name, panel.description, panel.id, pageLabel, panel.projectId ?? ''].join('\n').toLowerCase()
  return haystack.includes(query)
}

export function comparePanelsForLibrary(a: PanelSpec, b: PanelSpec): number {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
  const updated = b.updatedAt.localeCompare(a.updatedAt)
  if (updated !== 0) return updated
  const created = b.createdAt.localeCompare(a.createdAt)
  if (created !== 0) return created
  return a.name.localeCompare(b.name)
}

/** Filter panels for the left library, pinned first then most recently updated. */
export function filterLibraryPanels(
  panels: readonly PanelSpec[],
  options: LibraryFilterOptions = {},
): PanelSpec[] {
  const query = (options.search ?? '').trim().toLowerCase()
  const archivedMode = options.archived ?? 'exclude'
  const scope = options.scope ?? 'all'
  const pinnedOnly = options.pinnedOnly ?? false
  return panels
    .filter((panel) => {
      if (archivedMode === 'exclude' && panel.archived) return false
      if (archivedMode === 'only' && !panel.archived) return false
      if (pinnedOnly && !panel.pinned) return false
      if (scope !== 'all' && panel.scope !== scope) return false
      return panelMatchesSearch(panel, query)
    })
    .slice()
    .sort(comparePanelsForLibrary)
}

export function sortPanelsForLibrary(panels: readonly PanelSpec[]): PanelSpec[] {
  return panels.slice().sort(comparePanelsForLibrary)
}

/* -------------------------------------------------------------------------- */
/* Work form helpers                                                           */
/* -------------------------------------------------------------------------- */

export type FieldKeyInput = string | Pick<PanelField, 'key'>

export function inputKeysOf(fields: readonly FieldKeyInput[]): string[] {
  return fields.map((field) => (typeof field === 'string' ? field : field.key))
}

/** Fresh blank inputs for every field; never copies a previous work's values. */
export function emptyInputsForFields(fields: readonly FieldKeyInput[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of inputKeysOf(fields)) out[key] = ''
  return out
}

/** Keep only registered field keys; clearing a value sends an empty string. */
export function serializeInputs(
  fields: readonly FieldKeyInput[],
  values: Readonly<Record<string, string>>,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of inputKeysOf(fields)) {
    const value = values[key]
    out[key] = typeof value === 'string' ? value : ''
  }
  return out
}

export function hasAnyInputText(values: Readonly<Record<string, string>>): boolean {
  return Object.values(values).some((value) => typeof value === 'string' && value.trim() !== '')
}

/**
 * Fields usable when editing a work's inputs. A work pins the template revision
 * it was created with; when the live template moved on, only the keys already
 * stored on the work are editable so the server validates against the pinned
 * revision instead of receiving unknown new field keys.
 */
export function workEditFields(
  panel: Pick<PanelSpec, 'fields' | 'revision'>,
  work: Pick<PanelWork, 'inputs' | 'panelRevision'>,
): PanelField[] {
  const byKey = new Map(panel.fields.map((field) => [field.key, field]))
  const keys =
    work.panelRevision === panel.revision ? panel.fields.map((field) => field.key) : Object.keys(work.inputs)
  return keys.map((key) => {
    const known = byKey.get(key)
    if (known) return known
    return { key, label: key, kind: 'textarea', required: false }
  })
}

export function compareWorksByUpdatedDesc(a: PanelWork, b: PanelWork): number {
  const updated = b.updatedAt.localeCompare(a.updatedAt)
  if (updated !== 0) return updated
  const created = b.createdAt.localeCompare(a.createdAt)
  if (created !== 0) return created
  return a.id.localeCompare(b.id)
}

export function worksForPanel(works: readonly PanelWork[], panelId: string): PanelWork[] {
  return works.filter((work) => work.panelId === panelId).slice().sort(compareWorksByUpdatedDesc)
}

export function sortWorksByUpdatedDesc(works: readonly PanelWork[]): PanelWork[] {
  return works.slice().sort(compareWorksByUpdatedDesc)
}

/* -------------------------------------------------------------------------- */
/* Status / output helpers                                                     */
/* -------------------------------------------------------------------------- */

export type BadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

export function workStatusMeta(status: WorkStatus): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'ready':
      return { label: '可交接', tone: 'ok' }
    case 'archived':
      return { label: '已归档', tone: 'muted' }
    case 'draft':
    default:
      return { label: '草稿', tone: 'warn' }
  }
}

/** Derived only from the recorded source text; never presented as a server review state. */
export function outputSourceMeta(source: string): { label: '本人接收' | '待审'; tone: BadgeTone } {
  const normalized = source.trim()
  if (normalized === '' || /本人|已审|已校对/.test(normalized)) {
    return { label: '本人接收', tone: 'ok' }
  }
  return { label: '待审', tone: 'warn' }
}

export interface OutputVersion {
  version: number
  output: PanelOutput
}

export interface OutputSlotGroup {
  slot: string
  versions: OutputVersion[]
}

/** Group work.outputs by slot, numbering versions in receive order (oldest first). */
export function groupOutputsBySlot(outputs: readonly PanelOutput[]): OutputSlotGroup[] {
  const bySlot = new Map<string, OutputSlotGroup>()
  for (const output of outputs) {
    let group = bySlot.get(output.slot)
    if (!group) {
      group = { slot: output.slot, versions: [] }
      bySlot.set(output.slot, group)
    }
    group.versions.push({ version: group.versions.length + 1, output })
  }
  return Array.from(bySlot.values())
}

export function latestOutputVersion(group: OutputSlotGroup): OutputVersion | null {
  return group.versions.length > 0 ? group.versions[group.versions.length - 1] ?? null : null
}

/* -------------------------------------------------------------------------- */
/* Handoff text                                                                */
/* -------------------------------------------------------------------------- */

export function clampCodePoints(text: string, max: number): string {
  const points = Array.from(text)
  if (points.length <= max) return text
  const suffixPoints = Array.from(HANDOFF_TRUNCATED_SUFFIX)
  if (max <= suffixPoints.length) return suffixPoints.slice(0, max).join('')
  return points.slice(0, max - suffixPoints.length).join('') + HANDOFF_TRUNCATED_SUFFIX
}

export type HandoffPanel = Pick<PanelSpec, 'id' | 'name' | 'revision' | 'fields' | 'roles' | 'steps'>
export type HandoffWork = Pick<
  PanelWork,
  'id' | 'name' | 'revision' | 'inputs' | 'panelRevision' | 'outputs' | 'status' | 'projectId'
>

function displayInputValue(value: string | undefined): string {
  if (value === undefined || value === '') return '（未填）'
  return value
}

/** Build a plain-text handoff draft; never sent automatically by this helper. */
export function buildHandoffText(panel: HandoffPanel, work: HandoffWork): string {
  const lines: string[] = []
  lines.push('【面板交接草稿 · 未发送】')
  lines.push(`面板：${panel.name}（${panel.id} · 当前模板 v${panel.revision}）`)
  lines.push(`本次工作：${work.name}（${work.id} · 工作 v${work.revision}）`)
  lines.push(`固定模板：v${work.panelRevision} · 状态：${workStatusMeta(work.status).label}`)
  lines.push(`项目引用：${work.projectId ?? '未绑定'}`)
  lines.push('')
  lines.push('一、本次输入')
  const seenKeys = new Set<string>()
  const fieldByKey = new Map(panel.fields.map((field) => [field.key, field]))
  for (const field of panel.fields) {
    seenKeys.add(field.key)
    lines.push(`- ${field.label}（${field.key}）：${displayInputValue(work.inputs[field.key])}`)
  }
  for (const key of Object.keys(work.inputs)) {
    if (seenKeys.has(key)) continue
    lines.push(`- ${fieldByKey.get(key)?.label ?? key}（${key}）：${displayInputValue(work.inputs[key])}`)
  }
  if (panel.fields.length === 0 && Object.keys(work.inputs).length === 0) lines.push('- （本次输入为空）')

  lines.push('')
  lines.push('二、岗位')
  if (panel.roles.length === 0) lines.push('- （未登记岗位）')
  for (const role of panel.roles) {
    lines.push(`- ${role.name}（${role.id}）：${role.brief}`)
  }

  lines.push('')
  lines.push('三、步骤')
  if (panel.steps.length === 0) lines.push('- （未登记步骤）')
  const roleNameById = new Map(panel.roles.map((role) => [role.id, role.name]))
  panel.steps.forEach((step, index) => {
    const deps = step.dependsOn.length > 0 ? step.dependsOn.join('、') : '无'
    const roleName = roleNameById.get(step.roleId) ?? step.roleId
    lines.push(
      `- ${index + 1}. ${step.name}（${step.key}）：岗位 ${roleName}；前置 ${deps}；输出槽 ${step.outputSlot}；审核点 ${step.reviewGate ? '需本人确认' : '无'}`,
    )
    lines.push(`  说明：${step.instruction}`)
  })

  lines.push('')
  lines.push('四、已收交付')
  const groups = groupOutputsBySlot(work.outputs)
  if (groups.length === 0) lines.push('- （尚未收稿）')
  for (const group of groups) {
    const latest = latestOutputVersion(group)
    if (!latest) continue
    lines.push(
      `- 槽位 ${group.slot} 第 ${latest.version} 版（共 ${group.versions.length} 版 · 来源：${latest.output.source}）：${latest.output.text}`,
    )
  }

  lines.push('')
  lines.push('五、边界提醒')
  lines.push('- 这是交接草稿：本页不会自动派发、自动发送，也不会自动修改原页面控件。')
  lines.push('- 请本人核对以上内容与来源后再决定是否发送；对外发布、付费或改动正式资料须另行确认。')
  return clampCodePoints(lines.join('\n'), PANEL_LIMITS.handoffText)
}

/* -------------------------------------------------------------------------- */
/* Activity helpers                                                            */
/* -------------------------------------------------------------------------- */

export function sortActivitiesLatestFirst(activities: readonly PanelActivity[]): PanelActivity[] {
  return activities.slice().sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id))
}
