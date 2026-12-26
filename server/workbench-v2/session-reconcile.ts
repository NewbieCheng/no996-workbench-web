/**
 * P5-21 源会话失联分级对账与独立原件保护（纯后端核心）。
 *
 * 从会话绑定（06）与作品版本引用（11）出发，分别核对当前空间、会话身份、
 * 访问权与独立业务原件。原生会话的查询、恢复和新建全部由调用方注入；本模块
 * 不访问真实会话 API、不读取聊天正文、不删除任何数据，也不改写旧会话 ID。
 *
 * 证据口径：
 * - 只有明确墓碑/删除回执（tombstone / delete-receipt）且身份匹配才判“确证删除”；
 * - 空列表、单次 404、超时、网络失败、身份不符一律不判删除；
 * - 已归档只走受支持的原生恢复，并回读同一会话 ID 才算恢复成功；
 * - 确证删除后只有 `userConfirmed === true` 才能调用注入的新建回调；
 * - 无权只返回申请权限提示，不回显任何摘要或稿件标题；
 * - 独立稿件按稳定版本 ID 从存储即时读取，权限被撤或版本不符就拒绝打开。
 */
export const RECONCILE_STATES = ['available', 'archived', 'deleted', 'denied', 'offline', 'unknown'] as const
export type ReconcileState = (typeof RECONCILE_STATES)[number]

export const DELETION_EVIDENCE_KINDS = ['tombstone', 'delete-receipt'] as const
export type DeletionEvidenceKind = (typeof DELETION_EVIDENCE_KINDS)[number]

export const NO_INDEPENDENT_ORIGINAL_LABEL = '无独立原件' as const
export const DEFAULT_NATIVE_TIMEOUT_MS = 5_000

const ID_PATTERN = /^[^\s\u0000-\u001f\u007f]{1,200}$/
const NETWORK_CODES = new Set(['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT', 'ABORT_ERR'])
const NETWORK_NAMES = new Set(['AbortError', 'TimeoutError'])

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanId(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  return ID_PATTERN.test(text) ? text : null
}

function isRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isNetworkError(error: unknown): boolean {
  const candidate = error as { code?: unknown; name?: unknown } | null
  const code = typeof candidate?.code === 'string' ? candidate.code : ''
  const name = typeof candidate?.name === 'string' ? candidate.name : ''
  return NETWORK_CODES.has(code) || NETWORK_NAMES.has(name)
}

class ReconcileTimeout extends Error {}

/** 06 会话绑定中与对账有关的字段；`summary` 仅用于 available/archived 展示。 */
export interface SessionBindingRef {
  readonly spaceId: string; readonly sessionId: string
  readonly use?: string | null; readonly projectId?: string | null; readonly pageId?: string | null; readonly documentId?: string | null
  readonly bindingVersion?: number | null; readonly source?: string | null; readonly summary?: string | null
}

/** 11 的作品版本引用：只按稳定 ID 定位，标题不参与身份或权限判断。 */
export interface SessionWorkRef {
  readonly spaceId: string; readonly projectId: string | null; readonly pageId: string; readonly documentId: string
  readonly versionId: string; readonly revision: number
}

/** 独立业务原件（对应 Studio 历史版本一类记录），与源会话生命周期互不绑定。 */
export interface WorkVersionRecord extends SessionWorkRef {
  readonly title?: string | null; readonly summary?: string | null; readonly content?: unknown; readonly contentHash?: string | null
  readonly savedAt?: string | null; readonly sourceSessionId?: string | null; readonly sourceSpaceId?: string | null
  readonly sourceMarker?: string | null; readonly status?: 'active' | 'archived' | 'deleted'
}

export interface WorkAccessQuery {
  readonly spaceId: string; readonly projectId: string | null; readonly pageId: string; readonly documentId: string; readonly versionId: string
}

export type WorkAccessDecision =
  | { readonly allowed: true; readonly mode?: 'read' | 'write' }
  | { readonly allowed: false; readonly reason?: string }

/** 注入的合成存储；读操作可以为同步或异步。 */
export interface SessionReconcileStore {
  readonly spaceId: string
  getSessionBinding(sessionId: string): SessionBindingRef | null | undefined | Promise<SessionBindingRef | null | undefined>
  listSessionWorkRefs(sessionId: string): readonly SessionWorkRef[] | Promise<readonly SessionWorkRef[]>
  getWorkVersion(spaceId: string, versionId: string): WorkVersionRecord | null | undefined | Promise<WorkVersionRecord | null | undefined>
  checkWorkAccess(query: WorkAccessQuery): WorkAccessDecision | Promise<WorkAccessDecision>
}

export interface DeletionEvidence { readonly kind: DeletionEvidenceKind; readonly sessionId: string; readonly spaceId: string; readonly observedAt?: string }

export type NativeObservationState = ReconcileState | 'not-found' | 'error' | 'list'

/** 注入的原生观测结果；available/archived 必须同时回显准确的 spaceId 与 sessionId。 */
export interface NativeSessionObservation {
  readonly state: NativeObservationState; readonly sessionId?: string; readonly spaceId?: string; readonly summary?: string | null
  readonly evidence?: DeletionEvidence | null; readonly httpStatus?: number; readonly code?: string; readonly reason?: string; readonly items?: readonly unknown[]
}

export interface NativeRestoreResult { readonly ok: boolean; readonly code?: string; readonly reason?: string }

export interface NativeCreateLinkedRequest {
  readonly spaceId: string; readonly sourceSessionId: string; readonly confirmationId: string
  readonly projectId: string | null; readonly pageId: string | null; readonly documentId: string | null
}

export interface NativeCreateLinkedResult { readonly ok: boolean; readonly sessionId?: string; readonly code?: string; readonly reason?: string }

/** 原生会话能力必须由调用方注入；未提供的恢复/新建能力按不可用处理。 */
export interface NativeSessionReconciler {
  inspect(request: { readonly spaceId: string; readonly sessionId: string }): NativeSessionObservation | Promise<NativeSessionObservation>
  restore?(request: { readonly spaceId: string; readonly sessionId: string }): NativeRestoreResult | Promise<NativeRestoreResult>
  createLinked?(request: NativeCreateLinkedRequest): NativeCreateLinkedResult | Promise<NativeCreateLinkedResult>
}

/** 当前 Host 空间与代次；切空间后旧代次的迟到响应必须作废。 */
export interface ReconcileRuntimeContext { readonly spaceId: string; readonly generation: number }

export interface ReconcileContext {
  current(): ReconcileRuntimeContext
  /** 每次切换都会推进代次，使此前发出的请求失效。 */
  switchSpace(spaceId: string): number
}

export function createReconcileContext(initialSpaceId: string): ReconcileContext {
  const initial = cleanId(initialSpaceId)
  if (initial === null) throw new TypeError('createReconcileContext requires a valid spaceId')
  let spaceId = initial
  let generation = 0
  return {
    current: () => ({ spaceId, generation }),
    switchSpace(nextSpaceId: string): number {
      const next = cleanId(nextSpaceId)
      if (next === null) throw new TypeError('switchSpace requires a valid spaceId')
      spaceId = next
      generation += 1
      return generation
    },
  }
}

export interface SessionReconcileOptions {
  readonly store: SessionReconcileStore; readonly native: NativeSessionReconciler
  readonly context?: () => ReconcileRuntimeContext; readonly now?: () => string; readonly timeoutMs?: number
}

export interface ReconcileSessionInput { readonly spaceId: string; readonly sessionId: string }

export interface ObservationClassification {
  readonly state: ReconcileState; readonly reasons: readonly string[]; readonly evidence: DeletionEvidence | null; readonly summary: string | null
}

function parseDeletionEvidence(raw: unknown, expected: { readonly spaceId: string; readonly sessionId: string }): DeletionEvidence | null {
  if (!isRecord(raw)) return null
  if (typeof raw.kind !== 'string' || !(DELETION_EVIDENCE_KINDS as readonly string[]).includes(raw.kind)) return null
  if (raw.sessionId !== expected.sessionId || raw.spaceId !== expected.spaceId) return null
  const evidence: DeletionEvidence = {
    kind: raw.kind as DeletionEvidenceKind,
    sessionId: expected.sessionId,
    spaceId: expected.spaceId,
  }
  return typeof raw.observedAt === 'string' ? { ...evidence, observedAt: raw.observedAt } : evidence
}

/**
 * 把一次原生观测归并为六种业务状态。只有带匹配身份证据的 deleted 观测才返回
 * deleted；其余 404、空列表、缺失证据、身份不符与超时都不会被当作删除。
 */
export function classifyNativeObservation(
  observation: unknown,
  expected: { readonly spaceId: string; readonly sessionId: string },
): ObservationClassification {
  const invalid = (reason: string): ObservationClassification => ({ state: 'unknown', reasons: [reason], evidence: null, summary: null })
  if (!isRecord(observation)) return invalid('NATIVE_OBSERVATION_INVALID')
  const rawState = observation.state
  if (typeof rawState !== 'string') return invalid('NATIVE_STATE_INVALID')
  const summary = typeof observation.summary === 'string' && observation.summary !== '' ? observation.summary : null

  if (rawState === 'available' || rawState === 'archived') {
    const reasons: string[] = []
    if (observation.sessionId !== expected.sessionId) reasons.push('SESSION_IDENTITY_MISMATCH')
    if (observation.spaceId !== expected.spaceId) reasons.push('SESSION_SPACE_MISMATCH')
    if (reasons.length > 0) return { state: 'unknown', reasons, evidence: null, summary: null }
    return {
      state: rawState,
      reasons: [rawState === 'available' ? 'SESSION_USABLE' : 'SESSION_ARCHIVED'],
      evidence: null,
      summary,
    }
  }
  if (rawState === 'deleted') {
    const evidence = parseDeletionEvidence(observation.evidence, expected)
    const reasons: string[] = []
    if (observation.sessionId !== undefined && observation.sessionId !== expected.sessionId) reasons.push('SESSION_IDENTITY_MISMATCH')
    if (observation.spaceId !== undefined && observation.spaceId !== expected.spaceId) reasons.push('SESSION_SPACE_MISMATCH')
    if (reasons.length > 0) return { state: 'unknown', reasons, evidence: null, summary: null }
    if (evidence === null) return invalid('DELETION_EVIDENCE_INSUFFICIENT')
    return { state: 'deleted', reasons: ['SESSION_CONFIRMED_DELETED'], evidence, summary: null }
  }
  if (rawState === 'denied') return { state: 'denied', reasons: ['SESSION_ACCESS_DENIED'], evidence: null, summary: null }
  if (rawState === 'offline') return { state: 'offline', reasons: ['SESSION_OFFLINE'], evidence: null, summary: null }
  if (rawState === 'unknown') {
    const reason = typeof observation.code === 'string' && observation.code !== '' ? observation.code : 'SESSION_UNVERIFIED'
    return { state: 'unknown', reasons: [reason], evidence: null, summary: null }
  }
  if (rawState === 'not-found') return invalid('NOT_FOUND_NOT_DELETION')
  if (rawState === 'list') {
    const items = Array.isArray(observation.items) ? observation.items : []
    return invalid(items.length === 0 ? 'EMPTY_LIST_NOT_DELETION' : 'LIST_NOT_AUTHORITATIVE')
  }
  if (rawState === 'error') {
    const status = typeof observation.httpStatus === 'number' ? observation.httpStatus : undefined
    if (status === 401 || status === 403) return { state: 'denied', reasons: ['SESSION_ACCESS_DENIED'], evidence: null, summary: null }
    if (status === 404) return invalid('NOT_FOUND_NOT_DELETION')
    if (status === 408 || status === 429 || (status !== undefined && status >= 500 && status <= 599)) {
      return { state: 'offline', reasons: ['SESSION_OFFLINE'], evidence: null, summary: null }
    }
    return invalid('SESSION_UNVERIFIED')
  }
  return invalid('NATIVE_STATE_INVALID')
}

export interface SessionBindingView {
  readonly spaceId: string; readonly sessionId: string; readonly use: string | null
  readonly projectId: string | null; readonly pageId: string | null; readonly documentId: string | null
  readonly bindingVersion: number | null; readonly source: string | null
}

/** 旧会话 ID 的来源标记；确证删除、恢复与新建关联后都保持原值。 */
export interface SourceMarker {
  readonly kind: 'source-session'; readonly spaceId: string; readonly sessionId: string
  readonly use: string | null; readonly source: string | null; readonly bindingVersion: number | null
}

export interface WorkAvailability {
  readonly versionId: string; readonly documentId: string; readonly projectId: string | null; readonly pageId: string; readonly revision: number
  readonly available: boolean; readonly openable: boolean; readonly reason: string | null; readonly title: string | null; readonly summary: string | null
}

export interface ReconcileActions {
  readonly canOpenSession: boolean; readonly canRestoreSession: boolean; readonly canRecheck: boolean
  readonly canRequestAccess: boolean; readonly canCreateLinkedSession: boolean; readonly canOpenIndependentOriginal: boolean
}

export interface SessionReconcileReport {
  /** 本次对账是否完成；切空间导致作废时为 false。可用性请读 `state` / `usable`。 */
  readonly ok: boolean; readonly usable: boolean; readonly stale: boolean; readonly spaceId: string; readonly sessionId: string
  readonly state: ReconcileState; readonly code: string; readonly reasons: readonly string[]; readonly message: string
  readonly verifiedNow: boolean; readonly checkedAt: string; readonly epoch: number; readonly binding: SessionBindingView | null
  readonly sourceMarker: SourceMarker | null; readonly summary: string | null; readonly evidence: DeletionEvidence | null
  readonly works: readonly WorkAvailability[]; readonly worksChecked: boolean; readonly chatOnly: boolean; readonly originalsNotice: string | null
  readonly actions: ReconcileActions
}

function noActions(): ReconcileActions {
  return { canOpenSession: false, canRestoreSession: false, canRecheck: false, canRequestAccess: false, canCreateLinkedSession: false, canOpenIndependentOriginal: false }
}

function actionsFor(state: ReconcileState, hasRestore: boolean, anyWorkOpenable: boolean): ReconcileActions {
  return {
    canOpenSession: state === 'available',
    canRestoreSession: state === 'archived' && hasRestore,
    canRecheck: state === 'archived' || state === 'deleted' || state === 'offline' || state === 'unknown',
    canRequestAccess: state === 'denied',
    canCreateLinkedSession: state === 'deleted',
    canOpenIndependentOriginal: state !== 'denied' && anyWorkOpenable,
  }
}

function messageFor(state: ReconcileState, hasRestore: boolean): string {
  switch (state) {
    case 'available':
      return '源会话可用'
    case 'archived':
      return hasRestore
        ? '源会话已归档，可执行受支持的原生恢复并回读同一会话 ID'
        : '源会话已归档；当前未提供受支持的原生恢复能力，不新建替身'
    case 'deleted':
      return '源会话已确证删除；保留来源标记与独立稿件，只有用户明确确认后才能新建关联会话'
    case 'denied':
      return '无权访问该源会话，请申请权限；不展示受限摘要'
    case 'offline':
      return '原生会话服务暂不可达，请重查；本次不判定为删除'
    default:
      return '证据不足，会话状态待核实；本次不判定为删除'
  }
}

function bindingViewOf(binding: SessionBindingRef): SessionBindingView {
  return {
    spaceId: binding.spaceId, sessionId: binding.sessionId,
    use: typeof binding.use === 'string' ? binding.use : null,
    projectId: typeof binding.projectId === 'string' ? binding.projectId : null,
    pageId: typeof binding.pageId === 'string' ? binding.pageId : null,
    documentId: typeof binding.documentId === 'string' ? binding.documentId : null,
    bindingVersion: typeof binding.bindingVersion === 'number' && Number.isInteger(binding.bindingVersion) ? binding.bindingVersion : null,
    source: typeof binding.source === 'string' ? binding.source : null,
  }
}

function sourceMarkerOf(binding: SessionBindingRef): SourceMarker {
  const view = bindingViewOf(binding)
  return { kind: 'source-session', spaceId: view.spaceId, sessionId: view.sessionId, use: view.use, source: view.source, bindingVersion: view.bindingVersion }
}

export interface RestoreArchivedSessionResult {
  readonly ok: boolean; readonly code: string; readonly message: string; readonly restored: boolean
  readonly report: SessionReconcileReport; readonly previousState?: ReconcileState; readonly readbackState?: ReconcileState
}

export interface CreateLinkedSessionInput {
  readonly spaceId: string; readonly sourceSessionId: string
  /** 必须由用户明确确认；false/缺省时绝不调用新建回调。 */
  readonly userConfirmed: boolean
  /** 同一确认标识重复提交只新建一次。 */
  readonly confirmationId: string
}

export interface CreateLinkedSessionResult {
  readonly ok: boolean; readonly code: string; readonly message: string; readonly linkedSessionId: string | null
  readonly sourceSessionId: string; readonly sourceMarker: SourceMarker | null; readonly idempotent: boolean
  readonly stale?: boolean; readonly report: SessionReconcileReport | null
}

export interface OpenIndependentOriginalInput {
  readonly spaceId: string; readonly versionId: string
  /** 指定时必须与存储中的修订一致，防止把不同修订拼成一个版本。 */
  readonly expectedRevision?: number; readonly expectedDocumentId?: string
  /** 省略表示不核对；显式 null 表示必须是未归类稿件。 */
  readonly expectedProjectId?: string | null
}

export interface OpenedIndependentOriginal {
  readonly spaceId: string; readonly projectId: string | null; readonly pageId: string; readonly documentId: string
  readonly versionId: string; readonly revision: number; readonly title: string | null; readonly summary: string | null
  readonly content: unknown; readonly contentHash: string | null; readonly savedAt: string | null
  readonly source: { readonly sessionId: string | null; readonly spaceId: string | null; readonly marker: string | null }
}

export type OpenIndependentOriginalResult =
  | { readonly ok: true; readonly code: 'ORIGINAL_OPENED'; readonly message: string; readonly original: OpenedIndependentOriginal }
  | { readonly ok: false; readonly code: string; readonly message: string; readonly stale?: boolean }

export interface SessionReconciler {
  readonly spaceId: string
  reconcile(input: ReconcileSessionInput): Promise<SessionReconcileReport>
  /** 离线/未知/归档/已删场景的人工重查；只重新观测，不新建任何会话。 */
  recheck(input: ReconcileSessionInput): Promise<SessionReconcileReport>
  restoreArchived(input: ReconcileSessionInput): Promise<RestoreArchivedSessionResult>
  createLinkedSession(input: CreateLinkedSessionInput): Promise<CreateLinkedSessionResult>
  openIndependentOriginal(input: OpenIndependentOriginalInput): Promise<OpenIndependentOriginalResult>
}

type CallOutcome<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: 'timeout' | 'offline' | 'error' }

/** 新建关联的幂等台账按存储对象共享，重建 reconciler 也不会重复新建。 */
const creationLedgers = new WeakMap<object, Map<string, Promise<CreateLinkedSessionResult>>>()

function ledgerFor(store: SessionReconcileStore): Map<string, Promise<CreateLinkedSessionResult>> {
  const key = store as unknown as object
  let ledger = creationLedgers.get(key)
  if (ledger === undefined) {
    ledger = new Map()
    creationLedgers.set(key, ledger)
  }
  return ledger
}

function normalizeTimeout(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_NATIVE_TIMEOUT_MS
  return Math.min(120_000, Math.max(1, Math.floor(value)))
}

export function createSessionReconciler(options: SessionReconcileOptions): SessionReconciler {
  if (!isRecord(options) || !isRecord(options.store) || !isRecord(options.native)) {
    throw new TypeError('createSessionReconciler requires store and native adapters')
  }
  const store = options.store
  const native = options.native
  if (typeof store.getSessionBinding !== 'function' || typeof store.listSessionWorkRefs !== 'function'
    || typeof store.getWorkVersion !== 'function' || typeof store.checkWorkAccess !== 'function') {
    throw new TypeError('store must implement getSessionBinding, listSessionWorkRefs, getWorkVersion and checkWorkAccess')
  }
  if (typeof native.inspect !== 'function') throw new TypeError('native.inspect is required')
  const context: () => ReconcileRuntimeContext = typeof options.context === 'function'
    ? options.context
    : () => ({ spaceId: store.spaceId, generation: 0 })
  const now: () => string = typeof options.now === 'function' ? options.now : () => new Date().toISOString()
  const timeoutMs = normalizeTimeout(options.timeoutMs)
  const ledger = ledgerFor(store)
  const hasRestore = typeof native.restore === 'function'

  function currentContext(): ReconcileRuntimeContext {
    return context()
  }

  function contextChanged(start: ReconcileRuntimeContext): boolean {
    try {
      const current = currentContext()
      return current.spaceId !== start.spaceId || current.generation !== start.generation
    } catch {
      return true
    }
  }

  function safeNow(): string {
    try {
      const value = now()
      return typeof value === 'string' && value !== '' ? value : new Date().toISOString()
    } catch {
      return new Date().toISOString()
    }
  }

  async function callWithTimeout<T>(fn: () => T | Promise<T>): Promise<CallOutcome<T>> {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const value = await Promise.race<T>([
        Promise.resolve().then(fn),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => reject(new ReconcileTimeout()), timeoutMs)
        }),
      ])
      return { ok: true, value }
    } catch (error) {
      if (error instanceof ReconcileTimeout) return { ok: false, reason: 'timeout' }
      return { ok: false, reason: isNetworkError(error) ? 'offline' : 'error' }
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }

  function staleReport(spaceId: string, sessionId: string, epoch: number): SessionReconcileReport {
    return {
      ok: false,
      usable: false,
      stale: true,
      spaceId,
      sessionId,
      state: 'unknown',
      code: 'STALE_RESPONSE',
      reasons: ['STALE_RESPONSE'],
      message: '空间已切换，旧响应已作废；请在新空间重新核对',
      verifiedNow: false,
      checkedAt: safeNow(),
      epoch,
      binding: null,
      sourceMarker: null,
      summary: null,
      evidence: null,
      works: [],
      worksChecked: false,
      chatOnly: false,
      originalsNotice: null,
      actions: noActions(),
    }
  }

  async function loadWorks(spaceId: string, sessionId: string, state: ReconcileState): Promise<{ works: WorkAvailability[]; checked: boolean }> {
    if (state === 'denied') return { works: [], checked: false }
    let refs: readonly SessionWorkRef[]
    try {
      const raw = await store.listSessionWorkRefs(sessionId)
      if (!Array.isArray(raw)) return { works: [], checked: false }
      refs = raw
    } catch {
      return { works: [], checked: false }
    }
    const seen = new Set<string>()
    const works: WorkAvailability[] = []
    for (const ref of refs) {
      if (!isRecord(ref) || ref.spaceId !== spaceId) continue
      const versionId = cleanId(ref.versionId)
      if (versionId === null || seen.has(versionId)) continue
      seen.add(versionId)
      const refRevision = isRevision(ref.revision) ? ref.revision : -1
      const refDocumentId = typeof ref.documentId === 'string' ? ref.documentId : ''
      const refProjectId = typeof ref.projectId === 'string' ? ref.projectId : null
      const refPageId = typeof ref.pageId === 'string' ? ref.pageId : ''
      let version: WorkVersionRecord | null | undefined
      try {
        version = await store.getWorkVersion(spaceId, versionId)
      } catch {
        version = undefined
      }
      const unavailable = (reason: string): WorkAvailability => ({
        versionId,
        documentId: refDocumentId,
        projectId: refProjectId,
        pageId: refPageId,
        revision: refRevision,
        available: false,
        openable: false,
        reason,
        title: null,
        summary: null,
      })
      if (!isRecord(version) || version.spaceId !== spaceId || version.versionId !== versionId) {
        works.push(unavailable('ORIGINAL_NOT_FOUND'))
        continue
      }
      if (version.status === 'deleted') {
        works.push(unavailable('ORIGINAL_REMOVED'))
        continue
      }
      if (!isRevision(version.revision) || version.revision !== refRevision) {
        works.push(unavailable('VERSION_MISMATCH'))
        continue
      }
      let access: WorkAccessDecision | null
      try {
        access = await store.checkWorkAccess({
          spaceId,
          projectId: version.projectId,
          pageId: version.pageId,
          documentId: version.documentId,
          versionId,
        })
      } catch {
        access = null
      }
      if (!isRecord(access) || access.allowed !== true) {
        const reason = isRecord(access) && typeof access.reason === 'string' && access.reason !== ''
          ? access.reason
          : access === null ? 'WORK_ACCESS_UNVERIFIED' : 'WORK_ACCESS_DENIED'
        works.push(unavailable(reason))
        continue
      }
      works.push({
        versionId,
        documentId: version.documentId,
        projectId: version.projectId,
        pageId: version.pageId,
        revision: version.revision,
        available: true,
        openable: true,
        reason: null,
        title: typeof version.title === 'string' ? version.title : null,
        summary: typeof version.summary === 'string' ? version.summary : null,
      })
    }
    return { works, checked: true }
  }

  async function reconcile(input: ReconcileSessionInput): Promise<SessionReconcileReport> {
    const spaceId = typeof input?.spaceId === 'string' ? input.spaceId : ''
    const sessionId = cleanId(input?.sessionId) ?? ''
    const start = currentContext()
    const checkedAt = safeNow()
    const base = {
      stale: false,
      spaceId,
      sessionId,
      verifiedNow: false,
      checkedAt,
      epoch: start.generation,
      binding: null,
      sourceMarker: null,
      summary: null,
      evidence: null,
      works: [] as readonly WorkAvailability[],
      worksChecked: false,
      chatOnly: false,
      originalsNotice: null,
    }

    if (sessionId === '') {
      return { ...base, ok: false, usable: false, state: 'unknown', code: 'SESSION_ID_INVALID', reasons: ['SESSION_ID_INVALID'], message: '会话标识无效', actions: noActions() }
    }
    if (spaceId === '' || spaceId !== store.spaceId) {
      return { ...base, ok: false, usable: false, state: 'unknown', code: 'SPACE_MISMATCH', reasons: ['SPACE_MISMATCH'], message: '请求空间与当前业务空间不一致，已阻断核对', actions: noActions() }
    }
    if (start.spaceId !== spaceId) return staleReport(spaceId, sessionId, start.generation)

    let rawBinding: SessionBindingRef | null | undefined
    try {
      rawBinding = await store.getSessionBinding(sessionId)
    } catch {
      if (contextChanged(start)) return staleReport(spaceId, sessionId, currentContext().generation)
      return { ...base, ok: true, usable: false, state: 'unknown', code: 'STORE_UNAVAILABLE', reasons: ['STORE_UNAVAILABLE'], message: '会话绑定暂时无法读取，待核实；不判定为删除', actions: actionsFor('unknown', hasRestore, false) }
    }
    if (contextChanged(start)) return staleReport(spaceId, sessionId, currentContext().generation)
    if (!isRecord(rawBinding)) {
      return { ...base, ok: true, usable: false, state: 'unknown', code: 'SESSION_NOT_BOUND', reasons: ['SESSION_NOT_BOUND'], message: '当前空间没有该会话登记，待核实；不判定为删除', actions: actionsFor('unknown', hasRestore, false) }
    }
    if (rawBinding.sessionId !== sessionId || rawBinding.spaceId !== spaceId) {
      const code = rawBinding.spaceId !== spaceId ? 'SPACE_MISMATCH' : 'SESSION_BINDING_MISMATCH'
      return { ...base, ok: true, usable: false, state: 'unknown', code, reasons: [code], message: code === 'SPACE_MISMATCH' ? '会话绑定不属于当前空间，已阻断核对' : '会话绑定身份不一致，待核实', actions: noActions() }
    }
    const binding = rawBinding
    const bindingView = bindingViewOf(binding)
    const sourceMarker = sourceMarkerOf(binding)

    const probe = await callWithTimeout(() => native.inspect({ spaceId, sessionId }))
    if (contextChanged(start)) return staleReport(spaceId, sessionId, currentContext().generation)
    let observation: unknown
    if (probe.ok) observation = probe.value
    else if (probe.reason === 'error') observation = { state: 'unknown', code: 'NATIVE_PROBE_ERROR' }
    else observation = { state: 'offline', code: probe.reason === 'timeout' ? 'NATIVE_TIMEOUT' : 'NATIVE_OFFLINE' }

    const classified = classifyNativeObservation(observation, { spaceId, sessionId })
    const state = classified.state
    const observationCode = isRecord(observation) && typeof observation.code === 'string' && observation.code !== '' ? observation.code : null
    const code = state === 'available' ? 'SESSION_USABLE'
      : state === 'archived' ? 'SESSION_ARCHIVED'
        : state === 'deleted' ? 'SESSION_CONFIRMED_DELETED'
          : state === 'denied' ? 'SESSION_ACCESS_DENIED'
            : state === 'offline' ? (observationCode ?? 'SESSION_OFFLINE')
              : (classified.reasons[0] ?? 'SESSION_UNVERIFIED')

    const loaded = await loadWorks(spaceId, sessionId, state)
    if (contextChanged(start)) return staleReport(spaceId, sessionId, currentContext().generation)
    const works = loaded.works
    const worksChecked = loaded.checked
    const anyOpenable = works.some((work) => work.openable)
    const chatOnly = worksChecked && works.length === 0
    const summary = state === 'available' || state === 'archived'
      ? (classified.summary ?? (typeof binding.summary === 'string' && binding.summary !== '' ? binding.summary : null))
      : null

    return {
      ...base,
      ok: true,
      usable: state === 'available',
      state,
      code,
      reasons: classified.reasons,
      message: messageFor(state, hasRestore),
      verifiedNow: true,
      binding: bindingView,
      sourceMarker,
      summary,
      evidence: classified.evidence,
      works,
      worksChecked,
      chatOnly,
      originalsNotice: chatOnly ? NO_INDEPENDENT_ORIGINAL_LABEL : null,
      actions: actionsFor(state, hasRestore, anyOpenable),
    }
  }

  async function restoreArchived(input: ReconcileSessionInput): Promise<RestoreArchivedSessionResult> {
    const before = await reconcile(input)
    if (before.stale) return { ok: false, code: 'STALE_RESPONSE', message: '空间已切换，未执行恢复', restored: false, report: before }
    if (before.state !== 'archived') {
      return { ok: false, code: 'RESTORE_REQUIRES_ARCHIVED', message: '只有已归档的源会话才能执行恢复', restored: false, report: before }
    }
    if (typeof native.restore !== 'function') {
      return { ok: false, code: 'RESTORE_UNSUPPORTED', message: '当前未提供受支持的原生恢复能力，不新建替身', restored: false, report: before }
    }
    const restore = native.restore.bind(native)
    const start = currentContext()
    const outcome = await callWithTimeout(() => restore({ spaceId: before.spaceId, sessionId: before.sessionId }))
    if (contextChanged(start)) return { ok: false, code: 'STALE_RESPONSE', message: '空间已切换，恢复结果已作废，请重新核对', restored: false, report: staleReport(before.spaceId, before.sessionId, currentContext().generation) }
    const after = await reconcile(input)
    if (after.stale) return { ok: false, code: 'STALE_RESPONSE', message: '空间已切换，恢复结果已作废，请重新核对', restored: false, report: after }
    const callSucceeded = outcome.ok && isRecord(outcome.value) && outcome.value.ok === true
    if (callSucceeded && after.state === 'available') {
      return { ok: true, code: 'SESSION_RESTORED', message: '已归档会话已恢复，回读确认同一会话 ID 可用', restored: true, report: after, previousState: 'archived', readbackState: after.state }
    }
    if (callSucceeded) {
      return { ok: false, code: 'RESTORE_READBACK_MISMATCH', message: '恢复调用返回成功，但回读未确认同一会话可用；不宣告恢复成功', restored: false, report: after, previousState: 'archived', readbackState: after.state }
    }
    const offline = !outcome.ok && (outcome.reason === 'timeout' || outcome.reason === 'offline')
    return {
      ok: false,
      code: offline ? 'RESTORE_OFFLINE' : 'RESTORE_FAILED',
      message: '原生恢复未确认成功；已回读当前状态，未新建会话',
      restored: false,
      report: after,
      previousState: 'archived',
      readbackState: after.state,
    }
  }

  async function createLinkedSession(input: CreateLinkedSessionInput): Promise<CreateLinkedSessionResult> {
    const spaceId = typeof input?.spaceId === 'string' ? input.spaceId : ''
    const sourceSessionId = cleanId(input?.sourceSessionId) ?? ''
    const confirmationId = cleanId(input?.confirmationId) ?? ''
    const failure = (code: string, message: string, report: SessionReconcileReport | null = null): CreateLinkedSessionResult => ({
      ok: false,
      code,
      message,
      linkedSessionId: null,
      sourceSessionId,
      sourceMarker: report?.sourceMarker ?? null,
      idempotent: false,
      report,
    })
    if (input?.userConfirmed !== true) return failure('USER_CONFIRMATION_REQUIRED', '必须由用户明确确认后才能新建关联会话')
    if (confirmationId === '') return failure('CONFIRMATION_ID_REQUIRED', '缺少确认标识，不能新建关联会话')
    if (sourceSessionId === '') return failure('SESSION_ID_INVALID', '会话标识无效')
    if (spaceId === '' || spaceId !== store.spaceId) return failure('SPACE_MISMATCH', '请求空间与当前业务空间不一致')

    const start = currentContext()
    const key = `${spaceId}\u0000${sourceSessionId}\u0000${confirmationId}`
    const staleCreated = (result: CreateLinkedSessionResult): CreateLinkedSessionResult => ({
      ...result, ok: false, code: 'STALE_RESPONSE', stale: true,
      message: '空间已切换，旧响应已作废；确认标识已登记，重试不会重复新建',
    })
    const prior = ledger.get(key)
    if (prior !== undefined) {
      const priorResult = await prior
      return contextChanged(start) ? staleCreated(priorResult) : { ...priorResult, idempotent: true }
    }

    const report = await reconcile({ spaceId, sessionId: sourceSessionId })
    if (report.stale) return { ...failure('STALE_RESPONSE', '空间已切换，未新建关联会话', report), stale: true }
    if (report.state !== 'deleted' || report.evidence === null) {
      return failure('SOURCE_NOT_CONFIRMED_DELETED', '源会话未被确证删除，不能新建关联会话', report)
    }
    if (typeof native.createLinked !== 'function') return failure('CREATE_LINKED_UNSUPPORTED', '当前未提供受支持的新建关联会话能力', report)

    const raced = ledger.get(key)
    if (raced !== undefined) {
      const racedResult = await raced
      return contextChanged(start) ? staleCreated(racedResult) : { ...racedResult, idempotent: true }
    }

    const createLinked = native.createLinked.bind(native)
    const task = (async (): Promise<CreateLinkedSessionResult> => {
      const outcome = await callWithTimeout(() => createLinked({
        spaceId,
        sourceSessionId,
        confirmationId,
        projectId: report.binding?.projectId ?? null,
        pageId: report.binding?.pageId ?? null,
        documentId: report.binding?.documentId ?? null,
      }))
      if (!outcome.ok) {
        const offline = outcome.reason === 'timeout' || outcome.reason === 'offline'
        return failure(offline ? 'CREATE_LINKED_OFFLINE' : 'CREATE_LINKED_FAILED', '新建关联会话未确认成功，未改写旧会话 ID', report)
      }
      const value = outcome.value
      if (!isRecord(value) || value.ok !== true) {
        return failure('CREATE_LINKED_FAILED', '原生新建关联会话未确认成功，未改写旧会话 ID', report)
      }
      const newSessionId = typeof value.sessionId === 'string' ? cleanId(value.sessionId) : null
      if (newSessionId === null || newSessionId === sourceSessionId) {
        return failure('LINKED_SESSION_ID_INVALID', '新建关联会话未返回有效的新会话 ID', report)
      }
      return {
        ok: true,
        code: 'LINKED_SESSION_CREATED',
        message: '已按用户确认新建关联会话；旧会话 ID 与来源标记保持不变',
        linkedSessionId: newSessionId,
        sourceSessionId,
        sourceMarker: report.sourceMarker,
        idempotent: false,
        report,
      }
    })()

    ledger.set(key, task)
    try {
      const result = await task
      if (!result.ok) {
        ledger.delete(key)
        return result
      }
      if (contextChanged(start)) return staleCreated(result)
      return result
    } catch (error) {
      ledger.delete(key)
      throw error
    }
  }

  async function openIndependentOriginal(input: OpenIndependentOriginalInput): Promise<OpenIndependentOriginalResult> {
    const spaceId = typeof input?.spaceId === 'string' ? input.spaceId : ''
    const versionId = cleanId(input?.versionId) ?? ''
    const fail = (code: string, message: string, stale = false): OpenIndependentOriginalResult => ({ ok: false, code, message, ...(stale ? { stale: true } : {}) })
    if (versionId === '') return fail('VERSION_ID_INVALID', '作品版本标识无效')
    if (spaceId === '' || spaceId !== store.spaceId) return fail('SPACE_MISMATCH', '请求空间与当前业务空间不一致')
    const start = currentContext()
    if (start.spaceId !== spaceId) return fail('STALE_RESPONSE', '当前已切换到其他空间，不能打开旧空间的稿件', true)

    let version: WorkVersionRecord | null | undefined
    try {
      version = await store.getWorkVersion(spaceId, versionId)
    } catch {
      if (contextChanged(start)) return fail('STALE_RESPONSE', '空间已切换，旧响应已作废', true)
      return fail('ORIGINAL_UNAVAILABLE', '独立原件暂时无法读取，请稍后重试')
    }
    if (contextChanged(start)) return fail('STALE_RESPONSE', '空间已切换，旧响应已作废', true)
    if (!isRecord(version) || version.spaceId !== spaceId || version.versionId !== versionId) return fail('ORIGINAL_NOT_FOUND', '当前空间没有该版本的独立原件')
    if (version.status === 'deleted') return fail('ORIGINAL_REMOVED', '该独立原件已移除，不能打开')
    if (!isRevision(version.revision)) return fail('VERSION_INVALID', '独立原件修订无效')
    if (input.expectedRevision !== undefined && input.expectedRevision !== version.revision) {
      return fail('VERSION_MISMATCH', '请求的修订与独立原件不一致，请重新读取后再打开')
    }
    if (input.expectedDocumentId !== undefined && input.expectedDocumentId !== version.documentId) {
      return fail('DOCUMENT_MISMATCH', '独立原件不属于请求的作品')
    }
    if (input.expectedProjectId !== undefined && input.expectedProjectId !== version.projectId) {
      return fail('PROJECT_MISMATCH', '独立原件不属于请求的项目')
    }

    let access: WorkAccessDecision
    try {
      access = await store.checkWorkAccess({
        spaceId,
        projectId: version.projectId,
        pageId: version.pageId,
        documentId: version.documentId,
        versionId,
      })
    } catch {
      if (contextChanged(start)) return fail('STALE_RESPONSE', '空间已切换，旧响应已作废', true)
      return fail('WORK_ACCESS_UNVERIFIED', '作品权限暂时无法核验，不能打开独立原件')
    }
    if (contextChanged(start)) return fail('STALE_RESPONSE', '空间已切换，旧响应已作废', true)
    if (!isRecord(access) || access.allowed !== true) return fail('WORK_ACCESS_DENIED', '当前没有该作品权限，不能打开独立原件')

    return {
      ok: true,
      code: 'ORIGINAL_OPENED',
      message: '已从独立存储读取该版本原件',
      original: {
        spaceId: version.spaceId,
        projectId: version.projectId,
        pageId: version.pageId,
        documentId: version.documentId,
        versionId: version.versionId,
        revision: version.revision,
        title: typeof version.title === 'string' ? version.title : null,
        summary: typeof version.summary === 'string' ? version.summary : null,
        content: version.content,
        contentHash: typeof version.contentHash === 'string' ? version.contentHash : null,
        savedAt: typeof version.savedAt === 'string' ? version.savedAt : null,
        source: {
          sessionId: typeof version.sourceSessionId === 'string' ? version.sourceSessionId : null,
          spaceId: typeof version.sourceSpaceId === 'string' ? version.sourceSpaceId : null,
          marker: typeof version.sourceMarker === 'string' ? version.sourceMarker : null,
        },
      },
    }
  }

  return {
    spaceId: store.spaceId,
    reconcile,
    recheck: reconcile,
    restoreArchived,
    createLinkedSession,
    openIndependentOriginal,
  }
}
