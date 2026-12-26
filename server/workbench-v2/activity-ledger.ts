import { randomUUID } from 'node:crypto'
import type { WorkbenchCatalog } from './catalog.ts'

/**
 * P3-14 工作流水（activity ledger）。
 *
 * 只使用既有 catalog 的 `activity_events` 表（不改 schema），只登记“发生过的真实业务动作”的
 * 结构化摘要：操作者、发生/入库时间、项目/作品、动作、前后版本、任务/尝试、来源、结果、
 * 脱敏原因、可见范围、原件引用。事件不保存完整提示词、资料正文或密钥。
 *
 * - 写入：`recordActivity` / `recordActivities`（同一事务内幂等，按 (space, source, source_event_id) 去重）。
 * - 查询：`listActivity`（当前空间 + 当前项目权限 + 时间/来源过滤后再分页计数，按 occurred_at、event_id 稳定排序）。
 * - 回放隔离：只接受 `origin: 'live'`；`demo` / `external` / `replay` / `unknown` 一律拒绝写入。
 *   读取侧还要求行内带有本账本写入的 `ledgerOrigin: 'live'` 标记，缺少标记的原始行按“来源不明”排除。
 * - 本模块不执行任何原业务动作，也不写入官方聊天、调度或会话历史。
 */

export const ACTIVITY_ACTOR_TYPES = ['human', 'ai', 'plugin', 'system'] as const
export type ActivityActorType = (typeof ACTIVITY_ACTOR_TYPES)[number]

export const ACTIVITY_SOURCES = ['studio', 'delivery', 'batch', 'plugin', 'manual'] as const
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number]

export const ACTIVITY_RESULTS = ['success', 'failed', 'pending'] as const
export type ActivityResult = (typeof ACTIVITY_RESULTS)[number]

export const ACTIVITY_VISIBILITIES = ['space', 'project', 'private'] as const
export type ActivityVisibility = (typeof ACTIVITY_VISIBILITIES)[number]

export const ACTIVITY_ORIGINS = ['live', 'demo', 'external', 'replay', 'unknown'] as const
export type ActivityOrigin = (typeof ACTIVITY_ORIGINS)[number]

export const ACTIVITY_PAGE_DEFAULT_LIMIT = 50
export const ACTIVITY_PAGE_MAX_LIMIT = 200

export type ActivityMetadataValue = string | number | boolean | null

export type ActivityLedgerErrorCode =
  | 'ACTIVITY_INVALID'
  | 'ACTIVITY_ORIGIN_NOT_LIVE'
  | 'ACTIVITY_SOURCE_NOT_ALLOWED'
  | 'ACTIVITY_CONTENT_REJECTED'
  | 'ACTIVITY_EVENT_CONFLICT'
  | 'ACTIVITY_SPACE_MISMATCH'
  | 'ACTIVITY_PROJECT_UNKNOWN'
  | 'ACTIVITY_CURSOR_INVALID'
  | 'ACTIVITY_LIMIT_INVALID'

export class ActivityLedgerError extends Error {
  readonly code: ActivityLedgerErrorCode
  constructor(code: ActivityLedgerErrorCode, message: string) {
    super(message)
    this.name = 'ActivityLedgerError'
    this.code = code
  }
}

/** 调用方提交的业务事件。`origin` 必须显式给出且只能为 `live`。 */
export interface RecordActivityInput {
  readonly origin: ActivityOrigin
  readonly actorType: ActivityActorType
  readonly actorId: string
  /** ISO 8601（带 Z 或 ±HH:MM 偏移）字符串、Date 或毫秒时间戳。 */
  readonly occurredAt: string | number | Date
  readonly projectId?: string | null
  readonly documentId?: string | null
  readonly pageId?: string | null
  readonly action: string
  readonly beforeVersion?: number | null
  readonly afterVersion?: number | null
  readonly taskId?: string | null
  readonly attemptId?: string | null
  readonly source: ActivitySource
  readonly sourceEventId: string
  readonly result: ActivityResult
  /** 脱敏短原因（失败阶段、插件错误码等），不是正文或提示词。 */
  readonly reason?: string | null
  readonly visibility?: ActivityVisibility
  /** 原件引用（例如 `studio://documents/doc-1/versions/2`），不是原件内容。 */
  readonly targetRef?: string | null
  readonly metadata?: Readonly<Record<string, ActivityMetadataValue>>
  /** 仅测试或补记对账使用；正常由账本生成。 */
  readonly eventId?: string
}

export interface ActivityEvent {
  readonly eventId: string
  readonly spaceId: string
  readonly origin: 'live'
  readonly occurredAt: string
  readonly recordedAt: string
  readonly actorType: ActivityActorType
  readonly actorId: string
  readonly projectId: string | null
  readonly documentId: string | null
  readonly pageId: string | null
  readonly action: string
  readonly beforeVersion: number | null
  readonly afterVersion: number | null
  readonly taskId: string | null
  readonly attemptId: string | null
  readonly source: ActivitySource
  readonly sourceEventId: string
  readonly result: ActivityResult
  readonly reason: string | null
  readonly visibility: ActivityVisibility
  readonly targetRef: string | null
  readonly metadata: Readonly<Record<string, ActivityMetadataValue>>
}

export interface ActivityLedgerOptions {
  readonly catalog: WorkbenchCatalog
  readonly spaceId?: string
  readonly idFactory?: () => string
}

export interface RecordActivityOptions extends ActivityLedgerOptions {
  readonly event: RecordActivityInput
}

export interface RecordActivityResult {
  readonly created: boolean
  readonly duplicate: boolean
  readonly event: ActivityEvent
}

export interface RecordActivitiesOptions extends ActivityLedgerOptions {
  readonly events: readonly RecordActivityInput[]
}

export interface RecordActivitiesResult {
  readonly created: number
  readonly duplicates: number
  readonly events: readonly ActivityEvent[]
}

export interface ActivityQueryFilters {
  readonly projectId?: string | null
  readonly documentId?: string | null
  readonly action?: string | null
  readonly source?: ActivitySource | null
  readonly actorType?: ActivityActorType | null
  readonly result?: ActivityResult | null
  /** occurred_at 下界（含）。 */
  readonly from?: string | Date | null
  /** occurred_at 上界（不含）。 */
  readonly to?: string | Date | null
}

export interface ActivityPageRequest {
  readonly limit?: number
  readonly cursor?: string | null
}

export interface ListActivityOptions {
  readonly catalog: WorkbenchCatalog
  readonly spaceId?: string
  readonly filters?: ActivityQueryFilters
  readonly page?: ActivityPageRequest
  /** 当前查看者；`private` 事件只对同一 actor 可见。 */
  readonly viewer?: { readonly actorId?: string | null }
  /** 当前权限判定；默认 = 本空间内 active 且仍有 active 授权的项目。 */
  readonly isProjectAuthorized?: (projectId: string) => boolean
}

export interface ActivityPageInfo {
  readonly limit: number
  readonly returned: number
  readonly hasMore: boolean
  readonly nextCursor: string | null
}

export interface ListActivityResult {
  readonly items: readonly ActivityEvent[]
  readonly page: ActivityPageInfo
}

interface ActivityRow {
  readonly event_id: string
  readonly space_id: string
  readonly occurred_at: string
  readonly recorded_at: string
  readonly actor_type: string
  readonly actor_id: string
  readonly project_id: string | null
  readonly document_id: string | null
  readonly page_id: string | null
  readonly action: string
  readonly before_version: number | null
  readonly after_version: number | null
  readonly task_id: string | null
  readonly attempt_id: string | null
  readonly source: string
  readonly source_event_id: string
  readonly result: string
  readonly reason: string | null
  readonly visibility: string
  readonly target_ref: string | null
  readonly metadata_json: string
}

interface NormalizedActivity {
  readonly occurredAt: string
  readonly actorType: ActivityActorType
  readonly actorId: string
  readonly projectId: string | null
  readonly documentId: string | null
  readonly pageId: string | null
  readonly action: string
  readonly beforeVersion: number | null
  readonly afterVersion: number | null
  readonly taskId: string | null
  readonly attemptId: string | null
  readonly source: ActivitySource
  readonly sourceEventId: string
  readonly result: ActivityResult
  readonly reason: string | null
  readonly visibility: ActivityVisibility
  readonly targetRef: string | null
  readonly metadata: Readonly<Record<string, ActivityMetadataValue>>
  readonly metadataJson: string
}

const LEDGER_ORIGIN_KEY = 'ledgerOrigin'
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/
const CANONICAL_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const ACTION_CODE = /^[a-z][a-z0-9_.:-]{0,63}$/
const TOKEN = /^[^\s\u0000-\u001f\u007f]+$/
const METADATA_KEY = /^[A-Za-z][A-Za-z0-9_.-]{0,40}$/
const SECRET_LIKE = /(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9._~+/-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|cookie|authorization)\s*[:=]\s*\S{6,})/i
const FORBIDDEN_METADATA_KEYS = new Set([
  'prompt', 'prompts', 'fullprompt', 'systemprompt', 'userprompt',
  'content', 'contents', 'body', 'text', 'message', 'messages',
  'secret', 'secrets', 'token', 'tokens', 'apikey', 'key', 'keys', 'password', 'passwords',
  'cookie', 'cookies', 'authorization', 'credential', 'credentials', 'privatekey', 'env',
])

function invalid(message: string): never {
  throw new ActivityLedgerError('ACTIVITY_INVALID', message)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
}

function assertCatalog(catalog: WorkbenchCatalog, spaceId?: string): void {
  if (!catalog || typeof catalog.get !== 'function' || typeof catalog.run !== 'function'
    || typeof catalog.transaction !== 'function' || typeof catalog.all !== 'function') {
    throw new TypeError('activity ledger requires a WorkbenchCatalog')
  }
  if (typeof catalog.spaceId !== 'string' || catalog.spaceId.length === 0) {
    throw new ActivityLedgerError('ACTIVITY_SPACE_MISMATCH', '业务库缺少当前空间标识，已拒绝')
  }
  if (spaceId !== undefined && spaceId !== catalog.spaceId) {
    throw new ActivityLedgerError('ACTIVITY_SPACE_MISMATCH', '事件空间与当前业务库空间不一致，已拒绝')
  }
}

function normalizeInstant(value: unknown, label: string): string {
  let ms: number
  if (value instanceof Date) {
    ms = value.getTime()
  } else if (typeof value === 'number') {
    ms = value
  } else if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!ISO_INSTANT.test(trimmed) || !isValidIsoCalendarInstant(trimmed)) invalid(`${label}必须是带时区的 ISO 8601 时间`)
    ms = Date.parse(trimmed)
  } else {
    invalid(`${label}必须是时间`)
  }
  if (!Number.isFinite(ms) || Number.isNaN(ms)) invalid(`${label}无效`)
  try {
    return new Date(ms).toISOString()
  } catch {
    invalid(`${label}超出可表示范围`)
  }
}

/** Reject calendar dates/times that Date.parse would otherwise normalize into another day. */
export function isValidIsoCalendarInstant(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-](\d{2}):(\d{2}))$/.exec(value)
  if (!match) return false
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3])
  const hour = Number(match[4]), minute = Number(match[5]), second = Number(match[6])
  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) return false
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
  if (day < 1 || day > days) return false
  if (match[7] !== undefined && (Number(match[7]) > 23 || Number(match[8]) > 59)) return false
  return true
}

function normalizeToken(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string') invalid(`${label}必须是字符串`)
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > max || !TOKEN.test(trimmed)) invalid(`${label}为空、过长或含非法字符`)
  return trimmed
}

function normalizeOptionalToken(value: unknown, label: string, max: number): string | null {
  if (value === undefined || value === null) return null
  return normalizeToken(value, label, max)
}

function normalizeVersion(value: unknown, label: string): number | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 1_000_000_000) {
    invalid(`${label}必须是非负整数`)
  }
  return value
}

/** 脱敏短文本：折叠空白、限长、拒绝疑似密钥；超长说明调用方在传正文或提示词，直接拒绝而不是截断入库。 */
function sanitizeShortText(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string') invalid(`${label}必须是字符串`)
  const collapsed = value.replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim()
  if (collapsed.length === 0) invalid(`${label}不能为空字符串`)
  if (collapsed.length > max) {
    throw new ActivityLedgerError('ACTIVITY_CONTENT_REJECTED', `${label}过长（上限 ${max} 字符）：流水只登记脱敏摘要，不保存正文、提示词或密钥`)
  }
  if (SECRET_LIKE.test(collapsed)) {
    throw new ActivityLedgerError('ACTIVITY_CONTENT_REJECTED', `${label}疑似包含密钥或凭据，已拒绝写入工作流水`)
  }
  return collapsed
}

function normalizeMetadata(raw: unknown): { metadata: Readonly<Record<string, ActivityMetadataValue>>; json: string } {
  const metadata: Record<string, ActivityMetadataValue> = {}
  if (raw === undefined || raw === null) {
    return { metadata, json: JSON.stringify({ [LEDGER_ORIGIN_KEY]: 'live' }) }
  }
  if (!isPlainObject(raw)) invalid('metadata 必须是扁平对象')
  const keys = Object.keys(raw)
  if (keys.length > 24) {
    throw new ActivityLedgerError('ACTIVITY_CONTENT_REJECTED', 'metadata 字段过多：流水只登记结构化摘要')
  }
  for (const key of keys) {
    if (!METADATA_KEY.test(key)) invalid(`metadata 字段名非法：${key}`)
    const normalizedKey = key.toLowerCase().replace(/[_.-]/g, '')
    if (normalizedKey === 'ledgerorigin' || normalizedKey.startsWith('ledger')) {
      throw new ActivityLedgerError('ACTIVITY_CONTENT_REJECTED', `metadata 字段 ${key} 是账本保留字段，调用方不能自带来源标记`)
    }
    if (FORBIDDEN_METADATA_KEYS.has(normalizedKey)) {
      throw new ActivityLedgerError('ACTIVITY_CONTENT_REJECTED', `metadata 字段 ${key} 属于正文/提示词/凭据类内容，流水不保存`)
    }
    const value = raw[key]
    if (value === null || typeof value === 'boolean') {
      metadata[key] = value
    } else if (typeof value === 'number') {
      if (!Number.isFinite(value)) invalid(`metadata.${key} 必须是有限数值`)
      metadata[key] = value
    } else if (typeof value === 'string') {
      metadata[key] = sanitizeShortText(value, `metadata.${key}`, 240)
    } else {
      invalid(`metadata.${key} 只能是字符串、有限数值、布尔值或 null`)
    }
  }
  const sorted: Record<string, ActivityMetadataValue> = {}
  for (const key of Object.keys(metadata).sort()) sorted[key] = metadata[key]
  const json = JSON.stringify({ ...sorted, [LEDGER_ORIGIN_KEY]: 'live' })
  if (Buffer.byteLength(json, 'utf8') > 2048) {
    throw new ActivityLedgerError('ACTIVITY_CONTENT_REJECTED', 'metadata 过大：流水只登记结构化摘要')
  }
  return { metadata: sorted, json }
}

function normalizeEvent(input: RecordActivityInput): NormalizedActivity {
  if (!isPlainObject(input)) invalid('活动事件必须是对象')
  if (input.origin !== 'live') {
    throw new ActivityLedgerError('ACTIVITY_ORIGIN_NOT_LIVE', '只有真实业务来源（origin=live）可以写入工作流水；示例、外部回放、重放与未知来源不写入')
  }
  if (!isOneOf(input.actorType, ACTIVITY_ACTOR_TYPES)) invalid('actorType 必须是 human / ai / plugin / system')
  if (!isOneOf(input.source, ACTIVITY_SOURCES)) {
    throw new ActivityLedgerError('ACTIVITY_SOURCE_NOT_ALLOWED', 'source 不是受信业务来源（studio / delivery / batch / plugin / manual），已拒绝写入')
  }
  if (!isOneOf(input.result, ACTIVITY_RESULTS)) invalid('result 必须是 success / failed / pending')
  const visibility = input.visibility === undefined ? 'space' : input.visibility
  if (!isOneOf(visibility, ACTIVITY_VISIBILITIES)) invalid('visibility 必须是 space / project / private')

  const actorId = normalizeToken(input.actorId, 'actorId', 160)
  const action = typeof input.action === 'string' ? input.action.trim() : ''
  if (!ACTION_CODE.test(action)) invalid('action 必须是小写机器码（如 document.edit / studio.generate / plugin.test）')
  const sourceEventId = normalizeToken(input.sourceEventId, 'sourceEventId', 200)
  const occurredAt = normalizeInstant(input.occurredAt, 'occurredAt')
  const reason = input.reason === undefined || input.reason === null
    ? null
    : sanitizeShortText(input.reason, 'reason', 240)
  const targetRef = normalizeOptionalToken(input.targetRef, 'targetRef', 512)
  const { metadata, json } = normalizeMetadata(input.metadata)

  return {
    occurredAt,
    actorType: input.actorType,
    actorId,
    projectId: normalizeOptionalToken(input.projectId, 'projectId', 160),
    documentId: normalizeOptionalToken(input.documentId, 'documentId', 160),
    pageId: normalizeOptionalToken(input.pageId, 'pageId', 160),
    action,
    beforeVersion: normalizeVersion(input.beforeVersion, 'beforeVersion'),
    afterVersion: normalizeVersion(input.afterVersion, 'afterVersion'),
    taskId: normalizeOptionalToken(input.taskId, 'taskId', 160),
    attemptId: normalizeOptionalToken(input.attemptId, 'attemptId', 160),
    source: input.source,
    sourceEventId,
    result: input.result,
    reason,
    visibility,
    targetRef,
    metadata,
    metadataJson: json,
  }
}

/** 内容指纹：不含 eventId / recordedAt / spaceId，用于“同键同内容 = 重复，同键异内容 = 冲突”。 */
function fingerprint(parts: {
  occurredAt: string
  actorType: string
  actorId: string
  projectId: string | null
  documentId: string | null
  pageId: string | null
  action: string
  beforeVersion: number | null
  afterVersion: number | null
  taskId: string | null
  attemptId: string | null
  source: string
  sourceEventId: string
  result: string
  reason: string | null
  visibility: string
  targetRef: string | null
  metadata: Readonly<Record<string, ActivityMetadataValue>>
}): string {
  const metadata = parts.metadata
  const sorted: Record<string, ActivityMetadataValue> = {}
  for (const key of Object.keys(metadata).sort()) sorted[key] = metadata[key]
  return JSON.stringify([
    parts.occurredAt, parts.actorType, parts.actorId, parts.projectId, parts.documentId, parts.pageId,
    parts.action, parts.beforeVersion, parts.afterVersion, parts.taskId, parts.attemptId,
    parts.source, parts.sourceEventId, parts.result, parts.reason, parts.visibility, parts.targetRef, sorted,
  ])
}

function rowToEvent(row: ActivityRow): ActivityEvent | null {
  if (typeof row.event_id !== 'string' || typeof row.space_id !== 'string') return null
  if (!isOneOf(row.actor_type, ACTIVITY_ACTOR_TYPES)) return null
  if (!isOneOf(row.source, ACTIVITY_SOURCES)) return null
  if (!isOneOf(row.result, ACTIVITY_RESULTS)) return null
  if (!isOneOf(row.visibility, ACTIVITY_VISIBILITIES)) return null
  if (typeof row.occurred_at !== 'string' || !CANONICAL_INSTANT.test(row.occurred_at)) return null
  if (typeof row.recorded_at !== 'string' || !CANONICAL_INSTANT.test(row.recorded_at)) return null
  if (typeof row.actor_id !== 'string' || typeof row.action !== 'string' || typeof row.source_event_id !== 'string') return null
  let parsed: unknown
  try { parsed = JSON.parse(row.metadata_json) } catch { return null }
  if (!isPlainObject(parsed)) return null
  // 读取侧再次排除回放/外部/来源不明：只信任账本写入时落下的 live 标记。
  if (parsed[LEDGER_ORIGIN_KEY] !== 'live') return null
  const metadata: Record<string, ActivityMetadataValue> = {}
  for (const key of Object.keys(parsed).sort()) {
    if (key === LEDGER_ORIGIN_KEY) continue
    const value = parsed[key]
    if (value === null || typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
      metadata[key] = value as ActivityMetadataValue
    } else {
      return null
    }
  }
  return {
    eventId: row.event_id,
    spaceId: row.space_id,
    origin: 'live',
    occurredAt: row.occurred_at,
    recordedAt: row.recorded_at,
    actorType: row.actor_type,
    actorId: row.actor_id,
    projectId: row.project_id ?? null,
    documentId: row.document_id ?? null,
    pageId: row.page_id ?? null,
    action: row.action,
    beforeVersion: row.before_version ?? null,
    afterVersion: row.after_version ?? null,
    taskId: row.task_id ?? null,
    attemptId: row.attempt_id ?? null,
    source: row.source,
    sourceEventId: row.source_event_id,
    result: row.result,
    reason: row.reason ?? null,
    visibility: row.visibility,
    targetRef: row.target_ref ?? null,
    metadata,
  }
}

function eventFingerprint(event: ActivityEvent): string {
  return fingerprint(event)
}

function recordOne(catalog: WorkbenchCatalog, input: RecordActivityInput, idFactory: () => string): RecordActivityResult {
  const normalized = normalizeEvent(input)
  if (normalized.projectId !== null) {
    const project = catalog.get<{ project_id: string }>(
      'SELECT project_id FROM projects WHERE project_id = ? AND space_id = ?', normalized.projectId, catalog.spaceId,
    )
    if (!project) {
      throw new ActivityLedgerError('ACTIVITY_PROJECT_UNKNOWN', '项目不属于当前空间或未登记，事件未写入')
    }
  }
  const existingRow = catalog.get<ActivityRow>(
    'SELECT * FROM activity_events WHERE space_id = ? AND source = ? AND source_event_id = ?',
    catalog.spaceId, normalized.source, normalized.sourceEventId,
  )
  const candidateParts = {
    occurredAt: normalized.occurredAt, actorType: normalized.actorType, actorId: normalized.actorId,
    projectId: normalized.projectId, documentId: normalized.documentId, pageId: normalized.pageId,
    action: normalized.action, beforeVersion: normalized.beforeVersion, afterVersion: normalized.afterVersion,
    taskId: normalized.taskId, attemptId: normalized.attemptId, source: normalized.source,
    sourceEventId: normalized.sourceEventId, result: normalized.result, reason: normalized.reason,
    visibility: normalized.visibility, targetRef: normalized.targetRef, metadata: normalized.metadata,
  }
  if (existingRow) {
    const existing = rowToEvent(existingRow)
    if (existing !== null && eventFingerprint(existing) === fingerprint(candidateParts)) {
      return { created: false, duplicate: true, event: existing }
    }
    throw new ActivityLedgerError(
      'ACTIVITY_EVENT_CONFLICT',
      '同一来源事件 ID 已登记为不同内容（或已被不受信记录占用），已拒绝覆盖；返工请使用新的来源事件 ID',
    )
  }
  const eventId = input.eventId === undefined ? `act-${idFactory()}` : normalizeToken(input.eventId, 'eventId', 160)
  const recordedAt = catalog.nowIso()
  catalog.run(
    `INSERT INTO activity_events(event_id, space_id, occurred_at, recorded_at, actor_type, actor_id,
       project_id, document_id, page_id, action, before_version, after_version, task_id, attempt_id,
       source, source_event_id, result, reason, visibility, target_ref, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    eventId, catalog.spaceId, normalized.occurredAt, recordedAt, normalized.actorType, normalized.actorId,
    normalized.projectId, normalized.documentId, normalized.pageId, normalized.action,
    normalized.beforeVersion, normalized.afterVersion, normalized.taskId, normalized.attemptId,
    normalized.source, normalized.sourceEventId, normalized.result, normalized.reason,
    normalized.visibility, normalized.targetRef, normalized.metadataJson,
  )
  return {
    created: true,
    duplicate: false,
    event: {
      eventId,
      spaceId: catalog.spaceId,
      origin: 'live',
      occurredAt: normalized.occurredAt,
      recordedAt,
      actorType: normalized.actorType,
      actorId: normalized.actorId,
      projectId: normalized.projectId,
      documentId: normalized.documentId,
      pageId: normalized.pageId,
      action: normalized.action,
      beforeVersion: normalized.beforeVersion,
      afterVersion: normalized.afterVersion,
      taskId: normalized.taskId,
      attemptId: normalized.attemptId,
      source: normalized.source,
      sourceEventId: normalized.sourceEventId,
      result: normalized.result,
      reason: normalized.reason,
      visibility: normalized.visibility,
      targetRef: normalized.targetRef,
      metadata: normalized.metadata,
    },
  }
}

/**
 * 登记一个真实业务动作。相同 (space, source, sourceEventId) 且内容相同返回原事件（duplicate=true）；
 * 内容不同则报 ACTIVITY_EVENT_CONFLICT，不覆盖。写库与去重检查在同一事务内完成。
 */
export function recordActivity(options: RecordActivityOptions): RecordActivityResult {
  if (!isPlainObject(options)) throw new TypeError('recordActivity requires { catalog, event }')
  const { catalog } = options
  assertCatalog(catalog, options.spaceId)
  const idFactory = options.idFactory ?? randomUUID
  return catalog.transaction(() => recordOne(catalog, options.event, idFactory))
}

/** 同一事务内批量登记；任一条冲突则整批回滚，不留下半批流水。 */
export function recordActivities(options: RecordActivitiesOptions): RecordActivitiesResult {
  if (!isPlainObject(options)) throw new TypeError('recordActivities requires { catalog, events }')
  const { catalog } = options
  assertCatalog(catalog, options.spaceId)
  if (!Array.isArray(options.events)) invalid('events 必须是数组')
  if (options.events.length > 500) invalid('单批最多登记 500 条事件')
  const idFactory = options.idFactory ?? randomUUID
  return catalog.transaction(() => {
    let created = 0
    let duplicates = 0
    const events: ActivityEvent[] = []
    for (const input of options.events) {
      const result = recordOne(catalog, input, idFactory)
      if (result.created) created += 1
      else duplicates += 1
      events.push(result.event)
    }
    return { created, duplicates, events }
  })
}

/**
 * 当前空间内“当前有权”的项目：项目状态为 active，且至少还有一条 active 的项目授权。
 * 授权被撤销/失效或项目被标记为不可用时，项目及其流水对查询完全不可见（不泄露标题、数量、链接）。
 */
export function authorizedProjectIds(catalog: WorkbenchCatalog): Set<string> {
  const rows = catalog.all<{ project_id: string }>(
    `SELECT p.project_id AS project_id FROM projects p
      WHERE p.space_id = ?
        AND p.status = 'active'
        AND EXISTS (
          SELECT 1 FROM project_grants g
           WHERE g.space_id = p.space_id AND g.project_id = p.project_id AND g.status = 'active'
        )`,
    catalog.spaceId,
  )
  return new Set(rows.map((row) => row.project_id))
}

function encodeCursor(event: ActivityEvent): string {
  return Buffer.from(JSON.stringify([event.occurredAt, event.eventId]), 'utf8').toString('base64url')
}

function decodeCursor(cursor: unknown): { occurredAt: string; eventId: string } {
  if (typeof cursor !== 'string' || cursor.length === 0 || cursor.length > 512) {
    throw new ActivityLedgerError('ACTIVITY_CURSOR_INVALID', '分页游标无效')
  }
  if (!/^[A-Za-z0-9_-]+$/.test(cursor) || Buffer.from(cursor, 'base64url').toString('base64url') !== cursor) {
    throw new ActivityLedgerError('ACTIVITY_CURSOR_INVALID', '分页游标无效')
  }
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
    if (!Array.isArray(parsed) || parsed.length !== 2) throw new Error('shape')
    const [occurredAt, eventId] = parsed as [unknown, unknown]
    if (typeof occurredAt !== 'string' || !CANONICAL_INSTANT.test(occurredAt)) throw new Error('time')
    if (typeof eventId !== 'string' || !TOKEN.test(eventId) || eventId.length > 160) throw new Error('id')
    return { occurredAt, eventId }
  } catch {
    throw new ActivityLedgerError('ACTIVITY_CURSOR_INVALID', '分页游标无效或已损坏')
  }
}

function normalizeLimit(value: unknown): number {
  if (value === undefined || value === null) return ACTIVITY_PAGE_DEFAULT_LIMIT
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > ACTIVITY_PAGE_MAX_LIMIT) {
    throw new ActivityLedgerError('ACTIVITY_LIMIT_INVALID', `分页大小必须是 1..${ACTIVITY_PAGE_MAX_LIMIT} 的整数`)
  }
  return value
}

/**
 * 列出当前空间内、当前权限可见的工作流水。
 * 过滤顺序：空间 → 时间/来源/项目/动作等条件 → 项目权限与可见范围 → 分页；隐藏记录不占页、不计入 hasMore。
 * 稳定排序：occurred_at ASC, event_id ASC。游标只覆盖“可见事件”的最后一对键。
 */
export function listActivity(options: ListActivityOptions): ListActivityResult {
  if (!isPlainObject(options)) throw new TypeError('listActivity requires { catalog }')
  const { catalog } = options
  assertCatalog(catalog, options.spaceId)
  const filters = options.filters ?? {}
  const limit = normalizeLimit(options.page?.limit)
  const cursor = options.page?.cursor === undefined || options.page?.cursor === null || options.page?.cursor === ''
    ? null
    : decodeCursor(options.page.cursor)

  if (filters.source !== undefined && filters.source !== null && !isOneOf(filters.source, ACTIVITY_SOURCES)) {
    throw new ActivityLedgerError('ACTIVITY_SOURCE_NOT_ALLOWED', 'source 不是受信业务来源')
  }
  if (filters.actorType !== undefined && filters.actorType !== null && !isOneOf(filters.actorType, ACTIVITY_ACTOR_TYPES)) invalid('actorType 过滤值无效')
  if (filters.result !== undefined && filters.result !== null && !isOneOf(filters.result, ACTIVITY_RESULTS)) invalid('result 过滤值无效')
  const from = filters.from === undefined || filters.from === null ? null : normalizeInstant(filters.from, 'from')
  const to = filters.to === undefined || filters.to === null ? null : normalizeInstant(filters.to, 'to')
  if (from !== null && to !== null && from > to) invalid('时间范围无效：from 必须不晚于 to')
  const projectFilter = filters.projectId === undefined || filters.projectId === null ? null : normalizeToken(filters.projectId, 'projectId', 160)
  const documentFilter = filters.documentId === undefined || filters.documentId === null ? null : normalizeToken(filters.documentId, 'documentId', 160)
  const actionFilter = filters.action === undefined || filters.action === null ? null : normalizeToken(filters.action, 'action', 64)

  const defaultAuthorized = options.isProjectAuthorized ? null : authorizedProjectIds(catalog)
  const isAuthorized = options.isProjectAuthorized ?? ((projectId: string) => defaultAuthorized!.has(projectId))
  const viewerId = typeof options.viewer?.actorId === 'string' && options.viewer.actorId.length > 0 ? options.viewer.actorId : null

  let sql = 'SELECT * FROM activity_events WHERE space_id = ?'
  const params: unknown[] = [catalog.spaceId]
  if (from !== null) { sql += ' AND occurred_at >= ?'; params.push(from) }
  if (to !== null) { sql += ' AND occurred_at < ?'; params.push(to) }
  if (filters.source !== undefined && filters.source !== null) { sql += ' AND source = ?'; params.push(filters.source) }
  if (cursor !== null) {
    sql += ' AND (occurred_at > ? OR (occurred_at = ? AND event_id > ?))'
    params.push(cursor.occurredAt, cursor.occurredAt, cursor.eventId)
  }
  sql += ' ORDER BY occurred_at ASC, event_id ASC'

  const rows = catalog.all<ActivityRow>(sql, ...params)
  const items: ActivityEvent[] = []
  let hasMore = false
  for (const row of rows) {
    if (row.space_id !== catalog.spaceId) continue
    const event = rowToEvent(row)
    if (event === null) continue
    if (event.projectId !== null && !isAuthorized(event.projectId)) continue
    if (event.visibility === 'private' && (viewerId === null || event.actorId !== viewerId)) continue
    if (projectFilter !== null && event.projectId !== projectFilter) continue
    if (documentFilter !== null && event.documentId !== documentFilter) continue
    if (actionFilter !== null && event.action !== actionFilter) continue
    if (filters.actorType !== undefined && filters.actorType !== null && event.actorType !== filters.actorType) continue
    if (filters.result !== undefined && filters.result !== null && event.result !== filters.result) continue
    if (items.length === limit) { hasMore = true; break }
    items.push(event)
  }
  return {
    items,
    page: {
      limit,
      returned: items.length,
      hasMore,
      nextCursor: hasMore && items.length > 0 ? encodeCursor(items[items.length - 1]) : null,
    },
  }
}
