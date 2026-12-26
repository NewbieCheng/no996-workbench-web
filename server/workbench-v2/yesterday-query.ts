import {
  ACTIVITY_SOURCES,
  ActivityLedgerError,
  isValidIsoCalendarInstant,
  authorizedProjectIds,
  listActivity,
  type ActivityEvent,
  type ActivityResult,
  type ActivitySource,
  type ActivityVisibility,
} from './activity-ledger.ts'
import type { WorkbenchCatalog } from './catalog.ts'

/**
 * P3-15 昨日查询：换主管也能对账。
 *
 * - `yesterdayRange(now, timeZone)`：按用户时区（IANA）的日历日，求“昨天零点（含）至今天零点（不含）”
 *   并转成 UTC；夏令时切换日自然得到 23/25 小时，不用“当前时刻减 24 小时”。时区缺失/未知直接报错，不猜。
 * - `queryYesterday(options)`：只读查询。按 occurred_at（不是 recorded_at）取昨日事件，先按当前空间与
 *   项目权限过滤（再排除 demo/external/回放/来源不明行），返回当时结果 + 回查的当前状态、原件入口、
 *   未完成原因、覆盖缺口与分页截断。跨午夜完成只更新“现在”，不改变“昨日当时结果”，也不计入昨日成功数。
 *
 * 本模块不发送模型、不写会话历史、不读取旧主管私聊；`connectedSources` 由 Host 按实际接入的写入方声明，
 * 未接入与无记录分开报告。
 */

export class YesterdayQueryError extends Error {
  readonly code: 'TIME_ZONE_REQUIRED' | 'TIME_ZONE_UNKNOWN' | 'CLOCK_INVALID' | 'QUERY_OPTIONS_INVALID'
  constructor(code: 'TIME_ZONE_REQUIRED' | 'TIME_ZONE_UNKNOWN' | 'CLOCK_INVALID' | 'QUERY_OPTIONS_INVALID', message: string) {
    super(message)
    this.name = 'YesterdayQueryError'
    this.code = code
  }
}

export interface YesterdayRange {
  readonly timeZone: string
  /** 查询时刻（UTC ISO）。 */
  readonly now: string
  /** 查询时刻在用户时区的今天（YYYY-MM-DD）。 */
  readonly today: string
  /** 用户时区的昨天（YYYY-MM-DD）。 */
  readonly yesterday: string
  /** 昨日零点（含），UTC ISO。 */
  readonly start: string
  /** 今日零点（不含），UTC ISO。 */
  readonly end: string
  readonly startMs: number
  readonly endMs: number
  /** 区间实际小时数：通常 24，春季夏令时切换日 23，秋季 25。 */
  readonly durationHours: number
}

export type ArtifactAccess = 'available' | 'removed' | 'denied' | 'offline' | 'unverified'
export const ARTIFACT_ACCESS_STATES = ['available', 'removed', 'denied', 'offline', 'unverified'] as const

/** Host 回查“当前状态”的结果；`completed` 由回查方按对象语义给出。 */
export interface CurrentStateInput {
  readonly kind?: 'attempt' | 'document' | 'delivery' | 'other'
  readonly status: string
  readonly completed: boolean
  readonly updatedAt?: string | null
  readonly failureStage?: string | null
  readonly failureReason?: string | null
  readonly version?: number | null
}

export interface CurrentStateView {
  readonly kind: 'attempt' | 'document' | 'delivery' | 'other'
  readonly status: string
  readonly completed: boolean
  /** 当前状态最后更新时间（UTC ISO），用于判断完成是否发生在昨日区间之后。 */
  readonly updatedAt: string | null
  readonly failureStage: string | null
  readonly failureReason: string | null
  readonly version: number | null
  /** 当前已完成的完成时间落在昨日区间之后（跨午夜/今天才完成），因此只更新“现在”，不算昨日完成。 */
  readonly completedAfterRange: boolean
}

export interface ArtifactAccessAssessment {
  readonly access: ArtifactAccess
  readonly reason?: string | null
}

export interface ArtifactEntry {
  /** 原件引用（不内嵌原件内容）。 */
  readonly ref: string
  readonly kind: 'document' | 'version' | 'delivery' | 'other'
  readonly documentId: string | null
  readonly pageId: string | null
  readonly version: number | null
  readonly access: ArtifactAccess
  readonly reason: string | null
}

export type ItemStatusNow = 'completed' | 'unfinished' | 'failed'

export interface YesterdayItem {
  readonly eventId: string
  readonly occurredAt: string
  readonly recordedAt: string
  readonly actorType: ActivityEvent['actorType']
  readonly actorId: string
  readonly projectId: string | null
  readonly projectName: string
  readonly documentId: string | null
  readonly pageId: string | null
  readonly action: string
  readonly beforeVersion: number | null
  readonly afterVersion: number | null
  readonly taskId: string | null
  readonly attemptId: string | null
  readonly source: ActivitySource
  readonly sourceEventId: string
  readonly visibility: ActivityVisibility
  /** 当时结果（不可变）。 */
  readonly resultAtTime: ActivityResult
  /** 当时原因（脱敏）。 */
  readonly reasonAtTime: string | null
  readonly targetRef: string | null
  readonly metadata: ActivityEvent['metadata']
  /** 原件入口；无原件引用时为 null。 */
  readonly artifact: ArtifactEntry | null
  /** 回查到的当前状态；无法回查时为 null（此时 statusNow 由当时结果推断）。 */
  readonly current: CurrentStateView | null
  readonly statusNow: ItemStatusNow
  /** 截至查询时刻仍未完成/失败的原因；已完成为 null。 */
  readonly unfinishedReason: string | null
}

export interface YesterdayProjectSummary {
  readonly projectId: string | null
  readonly projectName: string
  readonly eventIds: readonly string[]
  readonly documentIds: readonly string[]
  readonly actions: readonly string[]
  readonly succeededAtTime: number
  readonly failedAtTime: number
  readonly pendingAtTime: number
  readonly unfinishedNow: number
}

export interface YesterdaySummary {
  readonly events: number
  readonly succeededAtTime: number
  readonly failedAtTime: number
  readonly pendingAtTime: number
  /** 当时未成功、现在已完成且完成时间在昨日区间之后（跨午夜完成）的事件数。 */
  readonly completedAfterRange: number
  /** 截至查询时刻仍未完成（unfinished）的事件数。 */
  readonly unfinishedNow: number
  /** 截至查询时刻仍为失败的事件数。 */
  readonly failedNow: number
  readonly projects: number
  readonly documents: number
  readonly unfinishedEventIds: readonly string[]
  readonly completedAfterRangeEventIds: readonly string[]
}

export type CoverageGapCode = 'no-sources-connected' | 'source-not-connected' | 'page-truncated'

export interface CoverageGap {
  readonly code: CoverageGapCode
  readonly source?: ActivitySource
  readonly message: string
}

export interface YesterdayCoverage {
  /** complete=全部声明来源已接入且本页完整；empty=全部来源已接入且确无昨日可见记录；partial=有缺口；unavailable=没有任何来源接入。 */
  readonly state: 'complete' | 'empty' | 'partial' | 'unavailable'
  readonly complete: boolean
  readonly connectedSources: readonly ActivitySource[]
  readonly unconnectedSources: readonly ActivitySource[]
  readonly gaps: readonly CoverageGap[]
  readonly truncated: boolean
  readonly note: string
}

export interface QueryYesterdayOptions {
  readonly catalog: WorkbenchCatalog
  readonly now: Date | string | number
  readonly timeZone: string
  /**
   * 必填：由 Host 按实际装配的流水写入方声明。空数组表示尚未接入任何来源（未接入 ≠ 无记录）；
   * 未知的 source 会报 QUERY_OPTIONS_INVALID，不能把 demo/external 声明为来源。
   */
  readonly connectedSources: readonly ActivitySource[]
  /** 当前查看者；`private` 事件只对同一 actor 可见。 */
  readonly viewer?: { readonly actorId?: string | null }
  readonly page?: { readonly limit?: number; readonly cursor?: string | null }
  /** 当前项目权限判定；默认 = 本空间 active 且仍有 active 授权的项目。 */
  readonly isProjectAuthorized?: (projectId: string) => boolean
  /** Host 回查当前状态的钩子；返回 undefined 时使用内置 attempts/attempt_steps 回查，返回 null 表示无法回查。 */
  readonly currentState?: (event: ActivityEvent) => CurrentStateInput | null | undefined
  /** Host 复核原件入口的钩子；未提供时 access 记为 unverified。 */
  readonly artifactAccess?: (event: ActivityEvent) => ArtifactAccessAssessment | undefined
}

export interface YesterdayQueryResult {
  readonly generatedAt: string
  readonly spaceId: string
  readonly range: YesterdayRange
  readonly items: readonly YesterdayItem[]
  readonly projects: readonly YesterdayProjectSummary[]
  readonly summary: YesterdaySummary
  readonly page: {
    readonly limit: number
    readonly returned: number
    readonly hasMore: boolean
    readonly nextCursor: string | null
  }
  readonly coverage: YesterdayCoverage
}

const HOUR_MS = 3_600_000

interface CivilParts {
  readonly year: number
  readonly month: number
  readonly day: number
  readonly hour: number
  readonly minute: number
  readonly second: number
}

function makeFormatter(timeZone: string): Intl.DateTimeFormat {
  if (typeof timeZone !== 'string' || timeZone.trim() === '') {
    throw new YesterdayQueryError('TIME_ZONE_REQUIRED', '未提供用户时区，请先询问用户所在时区后再计算“昨天”')
  }
  if (timeZone.length > 100) {
    throw new YesterdayQueryError('TIME_ZONE_UNKNOWN', '无法识别的时区')
  }
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
  } catch {
    throw new YesterdayQueryError('TIME_ZONE_UNKNOWN', `无法识别的时区：${timeZone.slice(0, 40)}`)
  }
}

function normalizeNow(now: unknown): number {
  let ms: number
  if (now instanceof Date) ms = now.getTime()
  else if (typeof now === 'number') ms = now
  else if (typeof now === 'string' && now.trim() !== '') {
    ms = isValidIsoCalendarInstant(now.trim()) ? Date.parse(now.trim()) : Number.NaN
  }
  else ms = Number.NaN
  if (!Number.isFinite(ms)) throw new YesterdayQueryError('CLOCK_INVALID', '查询时钟无效')
  return ms
}

function civilParts(ms: number, formatter: Intl.DateTimeFormat): CivilParts {
  let year = 0
  let month = 0
  let day = 0
  let hour = 0
  let minute = 0
  let second = 0
  for (const part of formatter.formatToParts(new Date(ms))) {
    if (part.type === 'year') year = Number(part.value)
    else if (part.type === 'month') month = Number(part.value)
    else if (part.type === 'day') day = Number(part.value)
    else if (part.type === 'hour') hour = Number(part.value) % 24
    else if (part.type === 'minute') minute = Number(part.value)
    else if (part.type === 'second') second = Number(part.value)
  }
  return { year, month, day, hour, minute, second }
}

function civilKey(year: number, month: number, day: number): number {
  return year * 10000 + month * 100 + day
}

function civilLabel(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * 求某地某民用日零点对应的 UTC 毫秒。对“本地民用日 >= 目标日”的单调谓词做二分，
 * 自动处理夏令时切换（含 00:00 被跳过或重复的时区）：返回目标日在当地实际开始的第一毫秒。
 */
function startOfZonedDayMs(year: number, month: number, day: number, formatter: Intl.DateTimeFormat): number {
  const target = Date.UTC(year, month - 1, day)
  const targetKey = civilKey(year, month, day)
  let lo = target - 18 * HOUR_MS
  let hi = target + 18 * HOUR_MS
  const dayKeyAt = (ms: number): number => {
    const parts = civilParts(ms, formatter)
    return civilKey(parts.year, parts.month, parts.day)
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (dayKeyAt(mid) >= targetKey) hi = mid
    else lo = mid + 1
  }
  return lo
}

/**
 * 用户时区下的“昨天”区间：[昨天零点, 今天零点)，左闭右开，转成 UTC。
 * 时区未知抛 TIME_ZONE_REQUIRED / TIME_ZONE_UNKNOWN；时钟无效抛 CLOCK_INVALID。
 */
export function yesterdayRange(now: Date | string | number, timeZone: string): YesterdayRange {
  const formatter = makeFormatter(timeZone)
  const nowMs = normalizeNow(now)
  const parts = civilParts(nowMs, formatter)
  const todayStartMs = startOfZonedDayMs(parts.year, parts.month, parts.day, formatter)
  const previous = new Date(Date.UTC(parts.year, parts.month - 1, parts.day - 1))
  const yYear = previous.getUTCFullYear()
  const yMonth = previous.getUTCMonth() + 1
  const yDay = previous.getUTCDate()
  const startMs = startOfZonedDayMs(yYear, yMonth, yDay, formatter)
  const endMs = todayStartMs
  return {
    timeZone,
    now: new Date(nowMs).toISOString(),
    today: civilLabel(parts.year, parts.month, parts.day),
    yesterday: civilLabel(yYear, yMonth, yDay),
    start: new Date(startMs).toISOString(),
    end: new Date(endMs).toISOString(),
    startMs,
    endMs,
    durationHours: (endMs - startMs) / HOUR_MS,
  }
}

interface AttemptRow {
  readonly status: string
  readonly failure_stage: string | null
  readonly updated_at: string
  readonly project_id: string | null
  readonly document_id: string | null
}

interface AttemptStepRow {
  readonly step: string
  readonly status: string
  readonly reason: string | null
  readonly artifact_version: number | null
}

const COMPLETED_ATTEMPT_STATUSES = new Set(['saved', 'delivered'])

/** 内置回查：只读同空间 attempts / attempt_steps，且项目、作品必须与事件一致，否则视为无法回查。 */
function defaultCurrentState(catalog: WorkbenchCatalog, event: ActivityEvent): CurrentStateInput | null {
  if (event.attemptId === null) return null
  const attempt = catalog.get<AttemptRow>(
    'SELECT status, failure_stage, updated_at, project_id, document_id FROM attempts WHERE space_id = ? AND attempt_id = ?',
    catalog.spaceId, event.attemptId,
  )
  if (!attempt) return null
  if ((attempt.project_id ?? null) !== event.projectId) return null
  if (event.documentId !== null && attempt.document_id !== null && attempt.document_id !== event.documentId) return null
  const steps = catalog.all<AttemptStepRow>(
    'SELECT step, status, reason, artifact_version FROM attempt_steps WHERE space_id = ? AND attempt_id = ? ORDER BY step',
    catalog.spaceId, event.attemptId,
  )
  const failedStep = steps.find((step) => step.status === 'failed' || step.status === 'unknown')
  let version: number | null = null
  for (const step of steps) {
    if (typeof step.artifact_version === 'number' && (version === null || step.artifact_version > version)) version = step.artifact_version
  }
  return {
    kind: 'attempt',
    status: attempt.status,
    completed: COMPLETED_ATTEMPT_STATUSES.has(attempt.status),
    updatedAt: attempt.updated_at,
    failureStage: attempt.failure_stage ?? failedStep?.step ?? null,
    failureReason: failedStep?.reason ?? null,
    version,
  }
}

function normalizeUpdatedAt(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null
}

function normalizeConnectedSources(value: unknown): ActivitySource[] {
  if (!Array.isArray(value)) throw new YesterdayQueryError('QUERY_OPTIONS_INVALID', 'connectedSources 必须是数组（由 Host 按实际接入的写入方声明）')
  const connected: ActivitySource[] = []
  for (const source of value) {
    if (typeof source !== 'string' || !(ACTIVITY_SOURCES as readonly string[]).includes(source)) {
      throw new YesterdayQueryError('QUERY_OPTIONS_INVALID', 'connectedSources 只能包含受信业务来源（studio / delivery / batch / plugin / manual）')
    }
    if (!connected.includes(source as ActivitySource)) connected.push(source as ActivitySource)
  }
  return connected
}

function artifactKindOf(event: ActivityEvent): ArtifactEntry['kind'] {
  const declared = event.metadata.artifactKind
  if (declared === 'document' || declared === 'version' || declared === 'delivery' || declared === 'other') return declared
  if (event.afterVersion !== null) return 'version'
  return event.documentId !== null ? 'document' : 'other'
}

function coverageFor(
  connected: readonly ActivitySource[],
  hasMore: boolean,
  returned: number,
): YesterdayCoverage {
  const unconnected = ACTIVITY_SOURCES.filter((source) => !connected.includes(source))
  const gaps: CoverageGap[] = []
  if (connected.length === 0) {
    gaps.push({ code: 'no-sources-connected', message: '没有任何来源接入工作流水，不能据此判断昨天没有发生工作（未接入 ≠ 无记录）' })
  } else {
    for (const source of unconnected) {
      gaps.push({ code: 'source-not-connected', source, message: `来源 ${source} 尚未接入工作流水，其昨日动作可能缺失` })
    }
  }
  if (hasMore) {
    gaps.push({ code: 'page-truncated', message: `结果被分页截断：本页只返回 ${returned} 条可见事件，仍有更多昨日记录未计入本页汇总，请按 nextCursor 继续` })
  }
  let state: YesterdayCoverage['state']
  if (connected.length === 0) state = 'unavailable'
  else if (gaps.length > 0) state = 'partial'
  else if (returned === 0) state = 'empty'
  else state = 'complete'
  const complete = state === 'complete' || state === 'empty'
  let note: string
  if (state === 'unavailable') note = '未接入任何流水来源：不能把空结果当作“昨天没有动作”。'
  else if (state === 'empty') note = `已接入来源 ${connected.join(', ')} 全部覆盖，昨日确无当前权限可见的记录（无记录 ≠ 未接入）。`
  else if (state === 'partial') note = `结果不完整：${gaps.map((gap) => gap.message).join('；')}`
  else note = `已接入来源 ${connected.join(', ')} 全部覆盖；本页 ${returned} 条可见事件。`
  return {
    state,
    complete,
    connectedSources: connected,
    unconnectedSources: unconnected,
    gaps,
    truncated: hasMore,
    note,
  }
}

function buildItem(
  event: ActivityEvent,
  projectName: string,
  options: QueryYesterdayOptions,
  range: YesterdayRange,
): YesterdayItem {
  let provided
  if (options.currentState !== undefined) {
    try { provided = options.currentState(event) } catch { provided = null }
  }
  const state = provided === undefined ? defaultCurrentState(options.catalog, event) : provided
  let current: CurrentStateView | null = null
  if (state !== null && state !== undefined) {
    const updatedAt = normalizeUpdatedAt(state.updatedAt)
    const completed = state.completed === true
    current = {
      kind: state.kind === 'attempt' || state.kind === 'document' || state.kind === 'delivery' || state.kind === 'other'
        ? state.kind
        : 'other',
      status: typeof state.status === 'string' && state.status.length > 0 ? state.status : 'unknown',
      completed,
      updatedAt,
      failureStage: typeof state.failureStage === 'string' && state.failureStage.length > 0 ? state.failureStage : null,
      failureReason: typeof state.failureReason === 'string' && state.failureReason.length > 0 ? state.failureReason : null,
      version: typeof state.version === 'number' && Number.isInteger(state.version) ? state.version : null,
      completedAfterRange: completed && event.result !== 'success'
        && (updatedAt === null || Date.parse(updatedAt) >= range.endMs),
    }
  }

  let statusNow: ItemStatusNow
  let unfinishedReason: string | null = null
  if (current !== null) {
    if (current.completed) {
      statusNow = 'completed'
    } else if (current.status === 'failed') {
      statusNow = 'failed'
      unfinishedReason = current.failureReason ?? event.reason ?? (current.failureStage !== null ? `attempt-failed-at-${current.failureStage}` : 'attempt-failed')
    } else if (current.status === 'unknown') {
      statusNow = 'unfinished'
      unfinishedReason = current.failureReason ?? event.reason ?? (current.failureStage !== null ? `attempt-unknown-at-${current.failureStage}` : 'attempt-status-unknown')
    } else {
      statusNow = 'unfinished'
      unfinishedReason = current.failureReason ?? event.reason ?? (current.failureStage !== null ? `attempt-${current.status}-at-${current.failureStage}` : `attempt-${current.status}`)
    }
  } else if (event.result === 'success') {
    statusNow = 'completed'
  } else if (event.result === 'failed') {
    statusNow = 'failed'
    unfinishedReason = event.reason ?? 'action-failed'
  } else {
    statusNow = 'unfinished'
    unfinishedReason = event.reason ?? 'action-pending'
  }

  let artifact: ArtifactEntry | null = null
  if (event.targetRef !== null) {
    let assessed
    let artifactCheckFailed = false
    if (options.artifactAccess !== undefined) {
      try { assessed = options.artifactAccess(event) } catch { artifactCheckFailed = true }
    }
    const access = assessed !== undefined && (ARTIFACT_ACCESS_STATES as readonly string[]).includes(assessed.access)
      ? assessed.access
      : 'unverified'
    artifact = {
      ref: event.targetRef,
      kind: artifactKindOf(event),
      documentId: event.documentId,
      pageId: event.pageId,
      version: event.afterVersion,
      access,
      reason: artifactCheckFailed ? 'artifact-access-check-failed' : assessed === undefined ? 'artifact-access-not-checked' : (assessed.reason ?? null),
    }
  }

  return {
    eventId: event.eventId,
    occurredAt: event.occurredAt,
    recordedAt: event.recordedAt,
    actorType: event.actorType,
    actorId: event.actorId,
    projectId: event.projectId,
    projectName,
    documentId: event.documentId,
    pageId: event.pageId,
    action: event.action,
    beforeVersion: event.beforeVersion,
    afterVersion: event.afterVersion,
    taskId: event.taskId,
    attemptId: event.attemptId,
    source: event.source,
    sourceEventId: event.sourceEventId,
    visibility: event.visibility,
    resultAtTime: event.result,
    reasonAtTime: event.reason,
    targetRef: event.targetRef,
    metadata: event.metadata,
    artifact,
    current,
    statusNow,
    unfinishedReason,
  }
}

function summarize(items: readonly YesterdayItem[]): { summary: YesterdaySummary; projects: YesterdayProjectSummary[] } {
  const groups = new Map<string | null, {
    projectId: string | null
    projectName: string
    eventIds: string[]
    documentIds: string[]
    actions: string[]
    succeededAtTime: number
    failedAtTime: number
    pendingAtTime: number
    unfinishedNow: number
  }>()
  const documentIds = new Set<string>()
  const unfinishedEventIds: string[] = []
  const completedAfterRangeEventIds: string[] = []
  let succeededAtTime = 0
  let failedAtTime = 0
  let pendingAtTime = 0
  let completedAfterRange = 0
  let unfinishedNow = 0
  let failedNow = 0

  for (const item of items) {
    if (item.resultAtTime === 'success') succeededAtTime += 1
    else if (item.resultAtTime === 'failed') failedAtTime += 1
    else pendingAtTime += 1
    if (item.statusNow === 'unfinished') { unfinishedNow += 1; unfinishedEventIds.push(item.eventId) }
    if (item.statusNow === 'failed') { unfinishedNow += 1; failedNow += 1; unfinishedEventIds.push(item.eventId) }
    if (item.current?.completedAfterRange === true) { completedAfterRange += 1; completedAfterRangeEventIds.push(item.eventId) }
    if (item.documentId !== null) documentIds.add(item.documentId)

    let group = groups.get(item.projectId)
    if (group === undefined) {
      group = {
        projectId: item.projectId,
        projectName: item.projectName,
        eventIds: [], documentIds: [], actions: [],
        succeededAtTime: 0, failedAtTime: 0, pendingAtTime: 0, unfinishedNow: 0,
      }
      groups.set(item.projectId, group)
    }
    group.eventIds.push(item.eventId)
    if (item.documentId !== null && !group.documentIds.includes(item.documentId)) group.documentIds.push(item.documentId)
    if (!group.actions.includes(item.action)) group.actions.push(item.action)
    if (item.resultAtTime === 'success') group.succeededAtTime += 1
    else if (item.resultAtTime === 'failed') group.failedAtTime += 1
    else group.pendingAtTime += 1
    if (item.statusNow !== 'completed') group.unfinishedNow += 1
  }

  return {
    summary: {
      events: items.length,
      succeededAtTime,
      failedAtTime,
      pendingAtTime,
      completedAfterRange,
      unfinishedNow,
      failedNow,
      projects: groups.size,
      documents: documentIds.size,
      unfinishedEventIds,
      completedAfterRangeEventIds,
    },
    projects: [...groups.values()],
  }
}

/**
 * 只读查询昨日工作流水：当时结果 + 当前状态回查 + 原件入口 + 未完成原因 + 覆盖缺口 + 分页。
 * 当前空间、项目权限、时间、来源都在分页计数之前生效；被撤权/跨空间/回放/来源不明的事件不出现、不计数、不进入原件入口。
 */
export function queryYesterday(options: QueryYesterdayOptions): YesterdayQueryResult {
  if (!options || typeof options !== 'object' || !options.catalog || typeof options.catalog.get !== 'function') {
    throw new YesterdayQueryError('QUERY_OPTIONS_INVALID', 'queryYesterday 需要 { catalog, now, timeZone, connectedSources }')
  }
  const { catalog } = options
  const range = yesterdayRange(options.now, options.timeZone)
  const connected = normalizeConnectedSources(options.connectedSources)

  const defaultAuthorized = options.isProjectAuthorized ? null : authorizedProjectIds(catalog)
  const isAuthorized = options.isProjectAuthorized ?? ((projectId: string) => defaultAuthorized!.has(projectId))

  let listed
  try {
    listed = listActivity({
      catalog,
      filters: { from: range.start, to: range.end },
      page: options.page,
      viewer: options.viewer,
      isProjectAuthorized: isAuthorized,
    })
  } catch (error) {
    if (error instanceof ActivityLedgerError) throw error
    throw new YesterdayQueryError('QUERY_OPTIONS_INVALID', '读取工作流水失败')
  }

  const names = new Map<string, string>()
  for (const row of catalog.all<{ project_id: string; display_name: string }>(
    'SELECT project_id, display_name FROM projects WHERE space_id = ?', catalog.spaceId,
  )) {
    if (isAuthorized(row.project_id)) names.set(row.project_id, row.display_name)
  }

  const items: YesterdayItem[] = listed.items.map((event) => buildItem(
    event,
    event.projectId === null ? '未归类' : (names.get(event.projectId) ?? event.projectId),
    options,
    range,
  ))
  const { summary, projects } = summarize(items)
  const coverage = coverageFor(connected, listed.page.hasMore, items.length)

  return {
    generatedAt: new Date(range.now).toISOString(),
    spaceId: catalog.spaceId,
    range,
    items,
    projects,
    summary,
    page: {
      limit: listed.page.limit,
      returned: listed.page.returned,
      hasMore: listed.page.hasMore,
      nextCursor: listed.page.nextCursor,
    },
    coverage,
  }
}
