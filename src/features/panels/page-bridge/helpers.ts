/**
 * Pure helpers for the 23-page workbench bridge ("本页面板").
 *
 * This module is browser-safe and framework-free: it only depends on the
 * shared panel contract so both the React bridge and Node tests can import it.
 * Nothing here calls a network API, stores state or renders UI.
 */
import {
  PAGE_IDS,
  PANEL_LIMITS,
  truncateCodePoints,
  type PageDefinition,
  type PageId,
  type PanelField,
  type PanelInputs,
  type PanelOutput,
  type PanelProposal,
  type PanelSpec,
  type PanelWork,
  type SavePanelInput,
  type WorkCreateInput,
  type WorkHandoffInput,
  type WorkReceiveInput,
} from '../../../../shared/panel-contract.ts'

/** Paths passed to the single store client (the client prefixes `/local/v1`). */
export const PAGE_BRIDGE_PATHS = Object.freeze({
  snapshot: '/panels/snapshot',
  save: '/panels/save',
  proposalFromText: '/panels/proposal-from-text',
  workCreate: '/panels/work/create',
  workHandoff: '/panels/work/handoff',
  workReceive: '/panels/work/receive',
})

export const DEFAULT_RECEIVE_SOURCE = '本人粘贴·已审'

const PAGE_ID_SET: ReadonlySet<string> = new Set(PAGE_IDS)

/** True only for the 23 statically registered page ids. */
export function isRegisteredPageId(value: string): value is PageId {
  return typeof value === 'string' && PAGE_ID_SET.has(value)
}

/**
 * Resolve `/workbench/<pageId>` to a registered page. Returns null for every
 * other route (including `/workbench/panels`, `/workbench/script-lab` and
 * nested paths) so the bridge never appears outside a registered page.
 */
export function resolveWorkbenchPageId(pathname: string): PageId | null {
  if (typeof pathname !== 'string') return null
  const match = /^\/workbench\/([^/]+)\/?$/.exec(pathname)
  if (!match) return null
  const candidate = match[1] ?? ''
  return isRegisteredPageId(candidate) ? candidate : null
}

/** Link title for the dialog: `${page.label} · 本页工作台`. */
export function pageBridgeTitle(page: Pick<PageDefinition, 'label'>): string {
  return `${page.label} · 本页工作台`
}

/** Stable local timestamp `YYYY-MM-DD HH:mm` used in new work names and drafts. */
export function formatWorkStamp(date: Date): string {
  const value = date instanceof Date ? date : new Date(Number.NaN)
  if (Number.isNaN(value.getTime())) return '时间未知'
  const pad = (input: number): string => String(input).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}`
}

/** New work name: `${pageLabel} · ${time}`, keeping the time within the contract limit. */
export function buildWorkName(pageLabel: string, date: Date): string {
  const suffix = ` · ${formatWorkStamp(date)}`
  const labelBudget = Math.max(1, PANEL_LIMITS.workName - [...suffix].length)
  return `${truncateCodePoints(pageLabel, labelBudget)}${suffix}`
}

/** UUID request ids for write endpoints (the shared contract validates them). */
export function createRequestId(): string {
  return globalThis.crypto.randomUUID()
}

/**
 * Saved, non-archived panels belonging to one page, pinned first and then
 * newest-updated first. Archived panels are not offered for new work.
 */
export function filterPagePanels(panels: readonly PanelSpec[], pageId: PageId): PanelSpec[] {
  return panels
    .filter((panel) => panel.pageId === pageId && !panel.archived)
    .slice()
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        Date.parse(b.updatedAt) - Date.parse(a.updatedAt) ||
        a.name.localeCompare(b.name, 'zh-CN'),
    )
}

/** Find the panel snapshot entry a work item refers to. */
export function panelForWork(
  work: Pick<PanelWork, 'panelId'>,
  panels: readonly PanelSpec[],
): PanelSpec | undefined {
  return panels.find((panel) => panel.id === work.panelId)
}

/**
 * Works that belong to the current page: the work's panel has `pageId ===
 * pageId`, or the work uses the currently selected panel id. History works
 * stay visible through the snapshot without calling `work/list`.
 */
export function filterPageWorks(
  works: readonly PanelWork[],
  panels: readonly PanelSpec[],
  pageId: PageId,
  selectedPanelId: string | null = null,
): PanelWork[] {
  const panelById = new Map(panels.map((panel) => [panel.id, panel]))
  return works.filter((work) => {
    if (selectedPanelId && work.panelId === selectedPanelId) return true
    return panelById.get(work.panelId)?.pageId === pageId
  })
}

/** Newest-updated works first; never mutates the input array. */
export function sortWorksNewestFirst(works: readonly PanelWork[]): PanelWork[] {
  return works
    .map((work, index) => ({ work, index }))
    .sort((a, b) => {
      const updated = Date.parse(b.work.updatedAt) - Date.parse(a.work.updatedAt)
      if (updated !== 0 && !Number.isNaN(updated)) return updated
      const created = Date.parse(b.work.createdAt) - Date.parse(a.work.createdAt)
      if (created !== 0 && !Number.isNaN(created)) return created
      return b.index - a.index
    })
    .map((entry) => entry.work)
}

/** Output slots declared by the work's panel (`steps[].outputSlot` / outputs block). */
export function declaredSlotsForWork(
  work: Pick<PanelWork, 'panelId'>,
  panels: readonly PanelSpec[],
  declaredOutputSlots: (panel: Pick<PanelSpec, 'steps' | 'blocks'>) => string[],
): string[] {
  const panel = panelForWork(work, panels)
  if (!panel) return []
  return declaredOutputSlots(panel)
}

/** Whether a work's panel originates from the given page. */
export function isCurrentPageWork(
  work: Pick<PanelWork, 'panelId'>,
  panels: readonly PanelSpec[],
  pageId: PageId,
): boolean {
  return panelForWork(work, panels)?.pageId === pageId
}

/** Compact label for the work selector. */
export function workOptionLabel(
  work: Pick<PanelWork, 'name' | 'revision' | 'status'>,
  panelName?: string | null,
): string {
  const statusLabel = work.status === 'draft' ? '草稿' : work.status === 'ready' ? '可继续' : '已归档'
  return `${work.name} · ${panelName ?? '未知面板'} · ${statusLabel} · 修订 ${work.revision}`
}

export interface CollectedPanelInputs {
  /** Only declared, non-blank field values (trimmed of nothing; raw text kept). */
  inputs: PanelInputs
  /** Labels of required fields left blank. */
  missing: string[]
  /** Labels of fields exceeding the per-value length limit. */
  tooLong: string[]
}

/**
 * Collect a fresh work's inputs from the current form values. Only declared
 * panel fields survive; blank optional fields are omitted and required fields
 * must be non-blank. No previous work's stored inputs are ever consulted.
 */
export function collectPanelInputs(
  fields: readonly Pick<PanelField, 'key' | 'label' | 'required'>[],
  values: Readonly<Record<string, string>>,
): CollectedPanelInputs {
  const inputs: Record<string, string> = {}
  const missing: string[] = []
  const tooLong: string[] = []
  for (const field of fields) {
    const raw = typeof values[field.key] === 'string' ? values[field.key]! : ''
    if (raw.trim() === '') {
      if (field.required) missing.push(field.label)
      continue
    }
    if ([...raw].length > PANEL_LIMITS.inputValue) {
      tooLong.push(field.label)
      continue
    }
    inputs[field.key] = raw
  }
  return { inputs: inputs as PanelInputs, missing, tooLong }
}

/** Payload fields accepted by `POST /panels/save` (no proposal-only extras). */
export type PanelSaveSource = Pick<
  PanelProposal,
  | 'name'
  | 'description'
  | 'kind'
  | 'scope'
  | 'projectId'
  | 'pageId'
  | 'sourceKind'
  | 'fields'
  | 'blocks'
  | 'roles'
  | 'steps'
  | 'defaultView'
>

/**
 * Build the save request from a proposal, keeping only the fields of
 * `SavePanelRequestInput` plus the caller's `requestId`. `proposalId`,
 * `generatedBy`, `notice` and `missing` are intentionally dropped.
 */
export function buildSavePanelRequest(source: PanelSaveSource, requestId: string): SavePanelInput {
  return {
    requestId,
    name: source.name,
    description: source.description,
    kind: source.kind,
    scope: source.scope,
    projectId: source.projectId,
    pageId: source.pageId,
    sourceKind: source.sourceKind,
    fields: source.fields.map((field) => ({
      ...field,
      ...(field.options ? { options: [...field.options] } : {}),
    })),
    blocks: source.blocks.map((block) => ({ ...block })),
    roles: source.roles.map((role) => ({ ...role })),
    steps: source.steps.map((step) => ({ ...step, dependsOn: [...step.dependsOn] })),
    defaultView: source.defaultView,
  }
}

export interface HandoffDraftInput {
  pageLabel: string
  panelName: string
  fields: readonly Pick<PanelField, 'key' | 'label'>[]
  values: Readonly<Record<string, string>>
  stamp: string
}

function truncateValue(value: string, max: number): string {
  const points = [...value]
  if (points.length <= max) return value
  if (max <= 1) return '…'
  return `${points.slice(0, max - 1).join('')}…`
}

/**
 * Build the right-assistant draft for one work. It always names the panel and
 * page, lists every field in order (blank ones marked 未填写), asks the user
 * to verify before sending, and stays within the handoff text limit. Long
 * inputs are shortened gracefully while the verification footer is kept.
 */
export function buildHandoffDraft(input: HandoffDraftInput): string {
  const header = [
    '【本页面板 · 带入右栏草稿】',
    '状态：已带入右栏草稿，尚未发送；请先核对后再由本人发送。',
    `面板：${input.panelName}`,
    `页面：${input.pageLabel}`,
    `时间：${input.stamp}`,
  ].join('\n')
  const footer = [
    '要求：',
    '1. 请先核对上面的面板名称、页面与每一项输入；有缺项或相互矛盾之处先问我，不要自行编造。',
    `2. 按核对后的输入在「${input.pageLabel}」内给出草稿或建议，不自动发布，不覆盖正式资料。`,
    '3. 需要回填时只给出可复制的文字稿，由我本人回到本页对应控件粘贴并校对。',
    '4. 这是一份尚未发送的交接草稿；请等我核对并发送后再按上述要求处理。',
  ].join('\n')

  const linesFor = (values: readonly string[]): string =>
    [
      header,
      '',
      '本次输入（请逐项核对）：',
      ...(input.fields.length === 0
        ? ['- （此面板没有输入字段）']
        : input.fields.map((field, index) => {
            const value = values[index] ?? ''
            return `- ${field.label}：${value === '' ? '（未填写）' : value}`
          })),
      '',
      footer,
    ].join('\n')

  const rawValues = input.fields.map((field) => {
    const raw = typeof input.values[field.key] === 'string' ? input.values[field.key]! : ''
    const normalized = raw.replace(/\r\n?/g, '\n')
    return normalized.trim() === '' ? '' : normalized
  })

  const full = linesFor(rawValues)
  if ([...full].length <= PANEL_LIMITS.handoffText) return full

  // Shrink field values only; header, labels, blank markers and footer stay intact.
  const fixedLength = [...linesFor(rawValues.map(() => ''))].length
  let remaining = Math.max(0, PANEL_LIMITS.handoffText - fixedLength)
  const budgets = rawValues.map(() => 0)
  const lengths = rawValues.map((value) => [...value].length)
  const order = lengths
    .map((length, index) => ({ index, length }))
    .filter((entry) => entry.length > 0)
    .sort((a, b) => a.length - b.length || a.index - b.index)
  let left = order.length
  for (const entry of order) {
    const share = Math.floor(remaining / Math.max(left, 1))
    const give = Math.min(entry.length, share)
    budgets[entry.index] = give
    remaining -= give
    left -= 1
  }
  for (const entry of order) {
    if (budgets[entry.index]! >= entry.length || remaining <= 0) continue
    const give = Math.min(entry.length - budgets[entry.index]!, remaining)
    budgets[entry.index]! += give
    remaining -= give
  }
  const fitted = rawValues.map((value, index) =>
    budgets[index]! > 0 ? truncateValue(value, budgets[index]!) : '',
  )
  return truncateCodePoints(linesFor(fitted), PANEL_LIMITS.handoffText)
}

/** Normalize a receive source: collapse whitespace, blank falls back to the default. */
export function normalizeReceiveSource(raw: string): string {
  const collapsed = (typeof raw === 'string' ? raw : '').replace(/\s+/g, ' ').trim()
  return collapsed === '' ? DEFAULT_RECEIVE_SOURCE : collapsed
}

/** Newest-updated outputs first; equal timestamps put the later-appended output first. */
export function sortOutputsNewestFirst(outputs: readonly PanelOutput[]): PanelOutput[] {
  return outputs
    .map((output, index) => ({ output, index }))
    .sort((a, b) => {
      const updated = Date.parse(b.output.updatedAt) - Date.parse(a.output.updatedAt)
      if (updated !== 0 && !Number.isNaN(updated)) return updated
      return b.index - a.index
    })
    .map((entry) => entry.output)
}

/** Body for `POST /panels/work/create` (one fresh work; project inherits the panel's). */
export function buildWorkCreateRequest(
  panel: Pick<PanelSpec, 'id' | 'projectId'>,
  name: string,
  inputs: PanelInputs,
  requestId: string,
): WorkCreateInput {
  return { requestId, panelId: panel.id, name, inputs, projectId: panel.projectId }
}

/** Body for `POST /panels/work/handoff`; never attaches a conversation. */
export function buildHandoffRequest(
  work: Pick<PanelWork, 'id' | 'revision'>,
  text: string,
  requestId: string,
): WorkHandoffInput {
  return { requestId, workId: work.id, expectedRevision: work.revision, text, conversationId: null }
}

/** Body for `POST /panels/work/receive`. */
export function buildReceiveRequest(
  work: Pick<PanelWork, 'id' | 'revision'>,
  payload: { slot: string; text: string; source: string },
  requestId: string,
): WorkReceiveInput {
  return {
    requestId,
    workId: work.id,
    expectedRevision: work.revision,
    slot: payload.slot,
    text: payload.text,
    source: payload.source,
  }
}
