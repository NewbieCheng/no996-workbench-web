/** Same-origin clients for the stage-3 template store and official Agent Teams projections. */
import { TEAM_LEAD_PRESET } from '../../../../../shared/team-presets.ts'
import type { TeamArchitecture } from '../../../../../shared/team-architectures.ts'
import { buildStudioBatchTemplate } from '../../../../../shared/studio-batch-templates.ts'
import { previewStudioBatch, confirmStudioBatch } from './studioBatchApi.ts'

export type Stage3Role = {
  id: string
  name: string
  duty?: string
  brief?: string
  inputs?: string[]
  outputs?: string[]
  tools?: string[]
  acceptance?: string[]
  managerId?: string | null
  handoffTo?: string[]
  workstation?: number
  presetId?: string
  lead?: boolean
  reviewer?: boolean
}

export interface Stage3Template {
  id: string
  name: string
  tagline?: string
  description?: string
  version?: string
  aiCount?: number
  layout?: { leadId?: string; dependsOn?: unknown[]; handoffEdges?: unknown[] }
  roles: Stage3Role[]
}

export interface Stage3State {
  version: 1
  adoptedTemplateId: string | null
  updatedAt: string | null
  template: Stage3Template | null
  presetIds: string[]
}

export type NativeMember = {
  id: string
  name?: string
  label?: string
  mode?: string
  createdAt?: number
  /** Official child-session projection value; the only stable role/preset identifier. */
  agentPreset?: string
}

export type NativeTask = {
  id: string
  revision?: number
  subject?: string
  description?: string
  status?: string
  ownerId?: string | null
  ownerName?: string | null
  blockedBy?: string[]
  writeScopes?: string[]
  ready?: boolean
}

export interface SessionSummaryLite {
  id: string
  displayTitle?: string
  title?: string
  updatedAt?: number
  running?: boolean
  parentId?: string
  origin?: string
}

export class Stage3ApiError extends Error {
  readonly code: string
  readonly status: number
  constructor(message: string, code = 'REQUEST_FAILED', status = 0) {
    super(message)
    this.code = code
    this.status = status
  }
}

async function readJson(response: Response): Promise<any> {
  const text = await response.text()
  let body: any = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }
  if (!response.ok) {
    const code = typeof body?.error?.code === 'string' ? body.error.code : `HTTP_${response.status}`
    const message = typeof body?.error?.message === 'string' ? body.error.message : `请求失败（${response.status}）`
    throw new Stage3ApiError(message, code, response.status)
  }
  return body
}

export async function getTemplates(signal?: AbortSignal): Promise<{ templates: Stage3Template[]; defaultTemplateId: string }> {
  const response = await fetch('/local/v1/stage3/templates', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    signal,
  })
  return readJson(response)
}

export async function getStage3State(signal?: AbortSignal): Promise<Stage3State> {
  const response = await fetch('/local/v1/stage3/state', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    signal,
  })
  return readJson(response)
}

export async function adoptTemplate(templateId: string, signal?: AbortSignal): Promise<{ changed: boolean; state: Stage3State }> {
  const response = await fetch('/local/v1/stage3/adopt', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ templateId }),
    signal,
  })
  return readJson(response)
}

export interface Stage3BindingsStateLite {
  version: 1
  spaceId: string
  currentRootSessionId: string | null
  rootGeneration: number
  organization: { organizationId: string; templateId: string; adopted: boolean; adoptedAt?: string | null } | null
  bindings: unknown[]
  updatedAt: string | null
}

export interface Stage3ResolvedRoleLite {
  roleInstanceId?: string
  roleId: string
  roleName?: string
  spaceId?: string
  rootSessionId?: string
  rootGeneration?: number
  organizationId?: string
  templateId?: string
  workstation?: number
  lead?: boolean
  reviewer?: boolean
  presetId?: string
  memberId: string | null
  status: string
  reason?: string
  detail?: string
}

export interface Stage3RoutingResolutionLite {
  version: 1
  spaceId: string
  rootSessionId: string
  rootGeneration: number
  organizationId: string
  templateId: string
  adopted: boolean
  allBound?: boolean
  roles: Stage3ResolvedRoleLite[]
  boundMemberIds?: string[]
  seatedWorkstations?: number[]
  unboundObservedMemberIds?: string[]
}

/** GET /local/v1/stage3/bindings — routing state for the current space (read-only here). */
export async function getStage3BindingsState(signal?: AbortSignal): Promise<Stage3BindingsStateLite> {
  const response = await fetch('/local/v1/stage3/bindings', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    signal,
  })
  const body = await readJson(response)
  if (!body || typeof body !== 'object' || typeof body.spaceId !== 'string' || !Array.isArray(body.bindings)) {
    throw new Stage3ApiError('绑定状态响应缺少必要字段', 'INVALID_RESPONSE', response.status)
  }
  return body
}

/**
 * POST /local/v1/stage3/bindings/resolve — explicit identity resolution.
 * Preview, unadopted, stale-root or ambiguous states come back as unbound
 * roles; the home never invents a verified binding from preset equality.
 */
export async function resolveStage3Bindings(
  context: {
    spaceId: string
    rootSessionId: string
    rootGeneration: number
    organizationId: string
    templateId: string
    adopted: boolean
    members: Array<{ id: string; agentPreset?: string; origin?: string; mode?: string; name?: string; label?: string }>
  },
  signal?: AbortSignal,
): Promise<Stage3RoutingResolutionLite> {
  const response = await fetch('/local/v1/stage3/bindings/resolve', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ context }),
    signal,
  })
  const body = await readJson(response)
  if (!body || typeof body !== 'object' || !Array.isArray(body.roles)) {
    throw new Stage3ApiError('绑定解析响应缺少 roles 字段', 'INVALID_RESPONSE', response.status)
  }
  return body
}

/** Official HTTP RPC envelope used by the native Web client. */
export async function nativeRpc<T = unknown>(method: string, args: unknown, signal?: AbortSignal): Promise<T> {
  const rpcId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const response = await fetch(`/api/${method}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
    signal,
  })
  const text = await response.text()
  let body: any = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }
  if (!response.ok || body === null || body.type !== 'server-response' || body.rpcId !== rpcId) {
    throw new Stage3ApiError(`原生服务请求失败（${method}）`, 'NATIVE_RPC_FAILED', response.status)
  }
  if (body.result?.ok !== true) {
    const failure = body.result?.error
    const code = typeof failure?.code === 'string' ? failure.code : 'NATIVE_RPC_FAILED'
    const message = typeof failure?.message === 'string' ? failure.message : `原生服务拒绝了 ${method}`
    throw new Stage3ApiError(message, code, response.status)
  }
  return body.result.value as T
}

export async function getTeamProjection(sessionId: string, signal?: AbortSignal, previous: NativeMember[] = []): Promise<{
  agentPreset?: string
  enabled: boolean
  tasks: NativeTask[]
  members: NativeMember[]
}> {
  const value: any = await nativeRpc(
    'session/projections',
    { request: { sessionId } },
    signal,
  )
  const values = value?.values && typeof value.values === 'object' ? value.values : value
  const team = values?.agentTeam
  if (!team || typeof team.enabled !== 'boolean' || !Array.isArray(team.tasks)) {
    if (typeof values?.agentPreset === 'string' && values.agentPreset && values.agentPreset !== TEAM_LEAD_PRESET) {
      throw new Stage3ApiError('此会话不是团队主管', 'NON_LEAD_SESSION')
    }
    throw new Stage3ApiError('此会话没有可用的官方团队任务板', 'TEAM_UNAVAILABLE')
  }
  const catalog = values?.subagentCatalog
  const tasks = team.tasks
  const members = Array.isArray(catalog) ? catalog : Array.isArray(catalog?.members) ? catalog.members : []
  const visible = members.filter((member: any) => member && typeof member.id === 'string')
  // Root subagentCatalog only carries id/name/label/mode/createdAt. Each child's
  // own official projection exposes its selected agentPreset; enrich read-only.
  const presets = new Map(previous.map(member => [member.id, member.agentPreset]))
  const enriched = await Promise.all(visible.map(async (member: NativeMember) => {
    const known = member.agentPreset || presets.get(member.id)
    if (known) return { ...member, agentPreset: known }
    try {
      const child: any = await nativeRpc('session/projections', { request: { sessionId: member.id } }, signal)
      const childValues = child?.values && typeof child.values === 'object' ? child.values : child
      const agentPreset = typeof childValues?.agentPreset === 'string' && childValues.agentPreset.length > 0
        ? childValues.agentPreset
        : undefined
      return { ...member, agentPreset }
    } catch {
      return { ...member }
    }
  }))
  return {
    agentPreset: values.agentPreset,
    enabled: team?.enabled === true,
    tasks: tasks.filter((task: any) => task && typeof task.id === 'string' && task.status !== 'deleted'),
    members: enriched,
  }
}

export const teamRootKey = (spaceId?: string | null) => `no996:team:root:${spaceId || 'host'}`

/** A confirmed form starts a single batch on the verified, empty lead. */
export async function dispatchTeamBatch(sessionId: string, architecture: TeamArchitecture, instruction: string) {
  if (!sessionId.trim() || !instruction.trim()) throw new Error('请选择主管并填写工作指令。')
  if (instruction.length > 6000) throw new Error('合并参考资料后的派工指令超过 6000 字，请精简后再提交。')
  const rows = buildStudioBatchTemplate(architecture, {
    topic: instruction, draftText: instruction,
    criteria: '核对表达是否清楚、是否夸大事实；只给出审核意见，不改写原文。',
  })
  const preview = await previewStudioBatch(rows, sessionId)
  if (preview?.valid !== true || !preview.planDigest) {
    throw new Error(preview?.issues?.[0]?.message || '派工预览未通过，本次未派工。')
  }
  const clientMutationId = `batch-${crypto.randomUUID()}`
  const receipt = await confirmStudioBatch({ rows, leadSessionId: sessionId, clientMutationId, planDigest: preview.planDigest })
  const invalid = () => new Error('派工回执不完整，请先核对工作群，不要重复提交。')
  if (receipt?.status !== 'accepted' || receipt.rootSessionId !== sessionId || receipt.planDigest !== preview.planDigest
    || receipt.clientMutationId !== clientMutationId || !Array.isArray(receipt.rows) || receipt.rows.length !== rows.length) throw invalid()
  const taskIds = new Set<string>()
  const members = new Set<string>()
  for (const row of rows) {
    const item = receipt.rows.find(r => r?.rowId === row.rowId && r.actionId === row.actionId)
    if (typeof item?.taskId !== 'string' || !item.taskId.trim() || taskIds.has(item.taskId)
      || typeof item.memberId !== 'string' || !item.memberId.trim() || item.memberId === sessionId || members.has(item.memberId)) throw invalid()
    taskIds.add(item.taskId)
    members.add(item.memberId)
  }
  return { sessionId, taskIds: [...taskIds] }
}

/** Pin the receipt before enabling, so a failed enable can resume the same root. */
export async function startTeamRoot(rootId: string, remember: (id: string) => void, current?: Awaited<ReturnType<typeof getTeamProjection>>) {
  if (!rootId) {
    const created = await nativeRpc<{sessionId: string; agentPreset?: string}>('session/create', {
      request: { agentPreset: TEAM_LEAD_PRESET },
    })
    if (!created?.sessionId || created.agentPreset !== TEAM_LEAD_PRESET) {
      throw new Error('未能创建团队主管，请确认团队预设插件已启用')
    }
    rootId = created.sessionId
    remember(rootId)
  } else {
    current ??= await getTeamProjection(rootId)
    if (current.agentPreset !== TEAM_LEAD_PRESET) throw new Error('请选择团队主管会话')
    if (current.enabled) return { rootId, projection: current }
  }
  let failure: unknown
  try {
    await nativeRpc('agentTeams/setEnabled', { agentId: rootId, enabled: true })
  } catch (error) { failure = error }
  const projection = await getTeamProjection(rootId)
  if (projection.agentPreset !== TEAM_LEAD_PRESET) throw new Error('无法确认团队主管预设，请核对团队插件')
  if (!projection.enabled) throw failure ?? new Error('主管会话尚未开启团队模式')
  return { rootId, projection, unconfirmed: !!failure }
}

function requestIdForPrompt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `no996-prompt-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

/**
 * Explicit targeted modification through the official subagent prompt Remote.
 * Returns the real {messageId} acceptance receipt; callers must not invent one.
 */
export async function directMemberPrompt(
  childSessionId: string,
  text: string,
  delivery: 'queue' | 'steer',
  signal?: AbortSignal,
): Promise<{ messageId: string }> {
  const value: any = await nativeRpc(
    'subagents/prompt',
    {
      request: {
        requestId: requestIdForPrompt(),
        childSessionId,
        delivery,
        content: [{ type: 'text', text }],
      },
    },
    signal,
  )
  if (typeof value?.messageId !== 'string' || value.messageId.length === 0) {
    throw new Stage3ApiError('官方未返回受理回执，不能视为已发送', 'NO_RECEIPT', 200)
  }
  return { messageId: value.messageId }
}

/** Read the official session list snapshot without creating or retaining a session. */
export function readRootSessions(sessions: any): SessionSummaryLite[] {
  try {
    const state = sessions?.list?.getSnapshot?.() ?? sessions?.list?.get?.() ?? sessions?.list
    const ids: string[] = Array.isArray(state?.ids) ? state.ids : []
    const byId = state?.byId && typeof state.byId === 'object' ? state.byId : {}
    const rows: SessionSummaryLite[] = []
    for (const id of ids) {
      const row = byId[id]
      if (!row || typeof row !== 'object') continue
      if (row.parentId || row.origin === 'subagent') continue
      rows.push({
        id,
        displayTitle: typeof row.displayTitle === 'string' ? row.displayTitle : undefined,
        title: typeof row.title === 'string' ? row.title : undefined,
        updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : undefined,
        running: row.running === true,
      })
    }
    rows.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    return rows
  } catch {
    return []
  }
}

/* ----------------------------------------------------------------------------
 * Stage 3 / step 09: same-origin business collaboration records.
 *
 * These routes live under /local/v1/collaboration and belong to the business
 * Host plugin, not the official native RPC surface. Responses are validated
 * before use; an unknown/malformed shape is rejected instead of guessed.
 * ------------------------------------------------------------------------- */

export interface CollaborationDelivery {
  id: string
  templateId: string
  roleId: string
  memberId: string
  rootSessionId: string
  taskId: string
  taskRevision: number
  round: number
  deliverableId?: string
  deliverableVersion?: number
  note: string
  evidenceRefs: string[]
  createdAt: string
  reworkOfDeliveryId?: string
}

export interface CollaborationReview {
  id: string
  deliveryId: string
  templateId: string
  reviewerRoleId: string
  reviewerMemberId: string
  decision: 'approved' | 'returned'
  reasons: string[]
  createdAt: string
  round: number
}

export interface CollaborationEvent {
  id: string
  type: 'delivery-created' | 'review-approved' | 'review-returned' | 'rework-opened'
  at: string
  taskId: string
  deliveryId: string
  round: number
  reviewId?: string
  reworkOfDeliveryId?: string
}

export interface CollaborationSummary {
  deliveryCount: number
  approvedCount: number
  returnedCount: number
  openReworkCount: number
}

export interface CollaborationState {
  version: 1
  deliveries: CollaborationDelivery[]
  reviews: CollaborationReview[]
  events: CollaborationEvent[]
  summary: CollaborationSummary
}

export interface CollaborationDeliveryInput {
  templateId: string
  roleId: string
  memberId: string
  rootSessionId: string
  taskId: string
  taskRevision: number
  round?: number
  deliverableId?: string
  deliverableVersion?: number
  note?: string
  evidenceRefs?: string[]
  reworkOfDeliveryId?: string
}

export interface CollaborationReviewInput {
  deliveryId: string
  reviewerRoleId: string
  reviewerMemberId: string
  decision: 'approved' | 'returned'
  reasons?: string[]
}

function isCollaborationRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCollaborationNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isCollaborationPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1
}

function isCollaborationNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isCollaborationStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isCollaborationDelivery(value: unknown): value is CollaborationDelivery {
  if (!isCollaborationRecord(value)) return false
  for (const key of ['id', 'templateId', 'roleId', 'memberId', 'rootSessionId', 'taskId'] as const) {
    if (!isCollaborationNonEmptyString(value[key])) return false
  }
  if (!isCollaborationPositiveInteger(value.taskRevision) || !isCollaborationPositiveInteger(value.round)) return false
  if (value.deliverableId !== undefined && !isCollaborationNonEmptyString(value.deliverableId)) return false
  if (value.deliverableVersion !== undefined && !isCollaborationPositiveInteger(value.deliverableVersion)) return false
  if (typeof value.note !== 'string') return false
  if (!isCollaborationStringArray(value.evidenceRefs)) return false
  if (typeof value.createdAt !== 'string' || value.createdAt.length === 0) return false
  if (value.reworkOfDeliveryId !== undefined && !isCollaborationNonEmptyString(value.reworkOfDeliveryId)) return false
  return true
}

function isCollaborationReview(value: unknown): value is CollaborationReview {
  if (!isCollaborationRecord(value)) return false
  for (const key of ['id', 'deliveryId', 'templateId', 'reviewerRoleId', 'reviewerMemberId'] as const) {
    if (!isCollaborationNonEmptyString(value[key])) return false
  }
  if (value.decision !== 'approved' && value.decision !== 'returned') return false
  if (!isCollaborationStringArray(value.reasons)) return false
  if (typeof value.createdAt !== 'string' || value.createdAt.length === 0) return false
  if (!isCollaborationPositiveInteger(value.round)) return false
  return true
}

function isCollaborationEvent(value: unknown): value is CollaborationEvent {
  if (!isCollaborationRecord(value)) return false
  if (!isCollaborationNonEmptyString(value.id)) return false
  if (value.type !== 'delivery-created' && value.type !== 'review-approved'
    && value.type !== 'review-returned' && value.type !== 'rework-opened') return false
  if (typeof value.at !== 'string' || value.at.length === 0) return false
  if (!isCollaborationNonEmptyString(value.taskId) || !isCollaborationNonEmptyString(value.deliveryId)) return false
  if (!isCollaborationPositiveInteger(value.round)) return false
  if (value.reviewId !== undefined && !isCollaborationNonEmptyString(value.reviewId)) return false
  if (value.reworkOfDeliveryId !== undefined && !isCollaborationNonEmptyString(value.reworkOfDeliveryId)) return false
  return true
}

function isCollaborationState(value: unknown): value is CollaborationState {
  if (!isCollaborationRecord(value) || value.version !== 1) return false
  if (!Array.isArray(value.deliveries) || !value.deliveries.every(isCollaborationDelivery)) return false
  if (!Array.isArray(value.reviews) || !value.reviews.every(isCollaborationReview)) return false
  if (!Array.isArray(value.events) || !value.events.every(isCollaborationEvent)) return false
  const summary = value.summary
  if (!isCollaborationRecord(summary)) return false
  return isCollaborationNonNegativeInteger(summary.deliveryCount)
    && isCollaborationNonNegativeInteger(summary.approvedCount)
    && isCollaborationNonNegativeInteger(summary.returnedCount)
    && isCollaborationNonNegativeInteger(summary.openReworkCount)
}

async function readCollaborationJson(response: Response): Promise<unknown> {
  const text = await response.text()
  let body: any = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }
  if (!response.ok) {
    const code = typeof body?.error?.code === 'string' && body.error.code.length > 0
      ? body.error.code
      : `HTTP_${response.status}`
    const message = typeof body?.error?.message === 'string' && body.error.message.length > 0
      ? body.error.message
      : `协作服务请求失败（HTTP ${response.status}）`
    throw new Stage3ApiError(message, code, response.status)
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new Stage3ApiError('协作服务返回了空响应或非 JSON 内容', 'INVALID_RESPONSE', response.status)
  }
  return body
}

function invalidCollaborationResponse(status: number, what: string): never {
  throw new Stage3ApiError(`协作服务响应不符合契约（${what}）`, 'INVALID_RESPONSE', status)
}

/** GET /local/v1/collaboration/state (read-only aggregate; never creates data). */
export async function getCollaborationState(signal?: AbortSignal): Promise<CollaborationState> {
  const response = await fetch('/local/v1/collaboration/state', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    signal,
  })
  const body = await readCollaborationJson(response)
  if (!isCollaborationState(body)) invalidCollaborationResponse(response.status, 'state')
  return body
}

/** POST /local/v1/collaboration/deliveries — store a delivery reference only. */
export async function createCollaborationDelivery(
  input: CollaborationDeliveryInput,
  signal?: AbortSignal,
): Promise<{ delivery: CollaborationDelivery; state: CollaborationState }> {
  const response = await fetch('/local/v1/collaboration/deliveries', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  })
  const body = await readCollaborationJson(response)
  if (!isCollaborationRecord(body) || !isCollaborationDelivery(body.delivery)) {
    invalidCollaborationResponse(response.status, 'delivery')
  }
  if (!isCollaborationState(body.state)) invalidCollaborationResponse(response.status, 'delivery.state')
  return { delivery: body.delivery, state: body.state }
}

/** POST /local/v1/collaboration/reviews — append one independent review decision. */
export async function createCollaborationReview(
  input: CollaborationReviewInput,
  signal?: AbortSignal,
): Promise<{ review: CollaborationReview; delivery: CollaborationDelivery; state: CollaborationState }> {
  const response = await fetch('/local/v1/collaboration/reviews', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  })
  const body = await readCollaborationJson(response)
  if (!isCollaborationRecord(body) || !isCollaborationReview(body.review)) {
    invalidCollaborationResponse(response.status, 'review')
  }
  if (!isCollaborationDelivery(body.delivery)) invalidCollaborationResponse(response.status, 'review.delivery')
  if (!isCollaborationState(body.state)) invalidCollaborationResponse(response.status, 'review.state')
  return { review: body.review, delivery: body.delivery, state: body.state }
}
