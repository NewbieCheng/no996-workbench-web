/**
 * P3-12 后端失败恢复：尝试账本与“只补缺失阶段”。
 * 使用既有 catalog 的 attempts/attempt_steps，另建本模块自有的 attempt_extras 与
 * attempt_claims。原生执行、版本、交付与证据全部由调用方注入；不调用真实模型。
 * 执行 claim 一旦落库永不重领；保存/交付先回读、再用确定性键补写；回读匹配才报成功。
 */
import { createHash, randomUUID } from 'node:crypto'
import type { WorkbenchCatalog } from './catalog.ts'

export const ATTEMPT_STEPS = ['execute', 'verify', 'save', 'deliver'] as const
export type AttemptStepName = (typeof ATTEMPT_STEPS)[number]
export const ATTEMPT_STATUSES = ['accepted', 'running', 'waiting', 'verifying', 'verified', 'saving', 'saved', 'delivering', 'delivered', 'failed', 'unknown'] as const
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number]
export const ATTEMPT_STEP_STATUSES = ['pending', 'done', 'failed', 'unknown'] as const
export type AttemptStepStatus = (typeof ATTEMPT_STEP_STATUSES)[number]
export type AttemptErrorCode = 'ATTEMPT_INVALID' | 'ATTEMPT_NOT_FOUND' | 'ATTEMPT_SPACE_MISMATCH' | 'REQUEST_CONFLICT' | 'REWORK_REQUIRED' | 'REWORK_NOT_ALLOWED' | 'ATTEMPT_STATE_CONFLICT' | 'NATIVE_BINDING_CONFLICT' | 'FORBIDDEN'

export class AttemptError extends Error {
  readonly code: AttemptErrorCode
  constructor(code: AttemptErrorCode, message: string) { super(message); this.name = 'AttemptError'; this.code = code }
}

export interface AttemptTargetInput { readonly projectId?: string | null; readonly pageId: string; readonly documentId: string; readonly actionId: string; readonly baseRevision: number }
export interface AttemptTarget { readonly projectId: string | null; readonly pageId: string; readonly documentId: string; readonly actionId: string; readonly baseRevision: number }
export interface AttemptStepRecord { readonly step: AttemptStepName; readonly status: AttemptStepStatus; readonly artifactId: string | null; readonly artifactVersion: number | null; readonly receiptId: string | null; readonly reason: string | null; readonly updatedAt: string }
export interface AttemptRecord {
  readonly attemptId: string; readonly spaceId: string; readonly requestId: string; readonly fingerprint: string
  readonly target: AttemptTarget; readonly input: unknown; readonly title: string; readonly actorId: string | null
  readonly status: AttemptStatus; readonly nativeSessionId: string | null; readonly nativeTurnId: string | null; readonly nativeMessageSeq: number | null
  readonly output: unknown | null; readonly outputDigest: string | null; readonly targetDigest: string | null; readonly evidenceDigest: string | null
  readonly failureStage: string | null; readonly parentAttemptId: string | null; readonly reworkReason: string | null
  readonly createdAt: string; readonly updatedAt: string; readonly steps: readonly AttemptStepRecord[]
}
export interface NativeBinding { readonly sessionId?: string | null; readonly turnId?: string | number | null; readonly messageSeq?: number | null }
export interface NormalizedNativeBinding { readonly sessionId: string; readonly turnId: string | null; readonly messageSeq: number | null }
export interface NativeGenerateRequest { readonly attemptId: string; readonly requestId: string; readonly spaceId: string; readonly target: AttemptTarget; readonly input: unknown; readonly title: string }
export interface NativeGenerateResult extends NativeBinding { readonly output: unknown; readonly outputDigest?: string }
export interface NativeGenerateAdapter { generate(request: NativeGenerateRequest): Promise<NativeGenerateResult> }
export interface EvidenceReadRequest { readonly attempt: AttemptRecord; readonly output: unknown; readonly target: AttemptTarget; readonly outputDigest: string; readonly targetDigest: string }
export interface EvidenceReadResult { readonly ok: boolean; readonly evidence?: unknown; readonly digest?: string; readonly outputDigest?: string; readonly targetDigest?: string; readonly incomplete?: boolean; readonly reason?: string }
export type EvidenceReader = (request: EvidenceReadRequest) => EvidenceReadResult | Promise<EvidenceReadResult>
export interface AttemptAuthorizationContext { readonly spaceId: string; readonly attemptId: string | null; readonly projectId: string | null; readonly pageId: string; readonly documentId: string; readonly actionId: string; readonly actorId: string | null }
export type AttemptAuthorize = (context: AttemptAuthorizationContext) => boolean | Promise<boolean>
export interface VersionSaveInput { readonly spaceId: string; readonly attemptId: string; readonly mutationId: string; readonly target: AttemptTarget; readonly title: string; readonly data: unknown; readonly outputDigest: string; readonly native: NormalizedNativeBinding }
export interface VersionRecord { readonly id: string; readonly spaceId: string; readonly attemptId: string; readonly mutationId?: string; readonly projectId: string | null; readonly pageId: string; readonly documentId: string; readonly actionId: string; readonly revision: number; readonly data: unknown; readonly createdAt?: string }
export interface VersionStore {
  findByAttempt(query: { readonly spaceId: string; readonly attemptId: string; readonly target: AttemptTarget; readonly outputDigest: string }): Promise<VersionRecord | null>
  saveVersion(input: VersionSaveInput): Promise<VersionRecord | null>
}
export interface DeliveryInput { readonly spaceId: string; readonly attemptId: string; readonly deliveryId: string; readonly target: AttemptTarget; readonly outputDigest: string; readonly version: VersionRecord; readonly native: NormalizedNativeBinding }
export interface DeliveryReceipt { readonly deliveryId: string; readonly spaceId: string; readonly attemptId: string; readonly versionId: string; readonly outputDigest: string; readonly projectId: string | null; readonly pageId: string; readonly documentId: string; readonly actionId: string }
export interface DeliveryStore {
  findReceipt(query: { readonly spaceId: string; readonly deliveryId: string; readonly attemptId: string }): Promise<DeliveryReceipt | null>
  deliver(input: DeliveryInput): Promise<DeliveryReceipt | null>
}
export interface AttemptLedgerOptions {
  readonly catalog: WorkbenchCatalog; readonly spaceId?: string; readonly native: NativeGenerateAdapter
  readonly versions: VersionStore; readonly deliveries: DeliveryStore; readonly evidence: EvidenceReader
  readonly authorize?: AttemptAuthorize; readonly now?: () => number; readonly idFactory?: () => string
  /** 保存/交付阶段 claim 的租约；过期后恢复才可重新领取。执行阶段永不重领。 */
  readonly claimLeaseMs?: number
}
export interface StartAttemptInput { readonly requestId: string; readonly target: AttemptTargetInput; readonly input: unknown; readonly title?: string; readonly actorId?: string | null; readonly reworkOf?: string | null; readonly reworkReason?: string | null }
export interface StartAttemptResult { readonly created: boolean; readonly attempt: AttemptRecord }
export interface AttemptCurrentState { readonly target?: Partial<AttemptTarget>; readonly baseRevision?: number }
export interface RunAttemptInput { readonly attemptId: string; readonly actorId?: string | null; readonly current?: AttemptCurrentState }
export interface AttemptResult { readonly ok: boolean; readonly code: string; readonly message: string; readonly attempt: AttemptRecord; readonly needsReview: boolean; readonly reissued: boolean; readonly actions: readonly AttemptStepName[] }
export interface BindNativeInput extends NativeBinding { readonly attemptId: string; readonly actorId?: string | null }
export interface CancelAttemptInput { readonly attemptId: string; readonly confirmed: boolean; readonly actorId?: string | null }
export interface AttemptLedger {
  readonly spaceId: string
  startAttempt(input: StartAttemptInput): Promise<StartAttemptResult>
  executeAttempt(input: RunAttemptInput): Promise<AttemptResult>
  resumeAttempt(input: RunAttemptInput): Promise<AttemptResult>
  bindNative(input: BindNativeInput): Promise<AttemptRecord>
  cancelAttempt(input: CancelAttemptInput): Promise<AttemptRecord>
  getAttempt(attemptId: string): AttemptRecord | null
  getAttemptByRequest(requestId: string): AttemptRecord | null
}

export function attemptSaveMutationId(attemptId: string): string { return `attempt-save-${attemptId}` }
export function attemptDeliveryId(attemptId: string): string { return `attempt-deliver-${attemptId}` }

type Row = Record<string, any>
type EvidenceCheck = { readonly ok: true; readonly evidence: unknown; readonly digest: string } | { readonly ok: false; readonly code: string; readonly message: string }
type Lookup<T> = { readonly ok: true; readonly value: T | null } | { readonly ok: false }

const REWORKABLE_STATUSES = new Set<AttemptStatus>(['failed', 'unknown', 'delivered'])
const TOKEN_PATTERN = /^[^\s\u0000-\u001f\u007f]+$/
const isRecord = (value: unknown): value is Record<string, any> => typeof value === 'object' && value !== null && !Array.isArray(value)
function invalid(message: string): never { throw new AttemptError('ATTEMPT_INVALID', message) }
function requireToken(value: unknown, label: string, max = 200): string {
  if (typeof value !== 'string') invalid(`${label}必须是字符串`)
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > max || !TOKEN_PATTERN.test(trimmed)) invalid(`${label}为空、过长或含非法字符`)
  return trimmed
}
function optionalToken(value: unknown, label: string, max = 200): string | null { return value === undefined || value === null ? null : requireToken(value, label, max) }
function optionalText(value: unknown, label: string, max: number): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') invalid(`${label}必须是字符串`)
  const trimmed = value.trim()
  if (trimmed.length > max) invalid(`${label}超过长度上限`)
  return trimmed.length === 0 ? null : trimmed
}
function nonNegativeInteger(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 1_000_000_000) invalid(`${label}必须是非负整数`)
  return value
}
function normalizeTarget(raw: unknown): AttemptTarget {
  if (!isRecord(raw)) invalid('目标必须是对象')
  const projectId = raw.projectId === undefined || raw.projectId === null || raw.projectId === '' ? null : requireToken(raw.projectId, '项目标识', 160)
  return { projectId, pageId: requireToken(raw.pageId, '页面标识', 160), documentId: requireToken(raw.documentId, '作品标识', 160), actionId: requireToken(raw.actionId, '动作标识', 160), baseRevision: nonNegativeInteger(raw.baseRevision, '基准修订') }
}
/** 规范化 JSON：对象键排序、数组保序、拒绝 undefined/函数/循环/非有限数值。 */
export function canonicalJson(value: unknown): string {
  const seen = new Set<unknown>()
  const walk = (current: unknown): string => {
    if (current === null) return 'null'
    const kind = typeof current
    if (kind === 'string' || kind === 'boolean') return JSON.stringify(current)
    if (kind === 'number') { if (!Number.isFinite(current)) invalid('数值必须是有限数'); return JSON.stringify(current) }
    if (kind !== 'object') invalid('只支持 JSON 可序列化内容')
    if (seen.has(current)) invalid('内容存在循环引用')
    seen.add(current)
    try {
      if (Array.isArray(current)) return `[${current.map((item) => walk(item)).join(',')}]`
      const prototype = Object.getPrototypeOf(current)
      if (prototype !== Object.prototype && prototype !== null) invalid('只支持普通对象与数组')
      const record = current as Record<string, unknown>
      return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${walk(record[key])}`).join(',')}}`
    } finally { seen.delete(current) }
  }
  return walk(value)
}
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex')
export function digestValue(value: unknown): string { return sha256(canonicalJson(value)) }
const errorCodeOf = (error: unknown, fallback: string): string => isRecord(error) && typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? error.code : fallback
const isDefinitive = (error: unknown): boolean => isRecord(error) && error.definitive === true
function parseJson(raw: string | null, label: string): unknown {
  if (raw === null) return null
  try { return JSON.parse(raw) as unknown } catch { throw new AttemptError('ATTEMPT_INVALID', `${label}已损坏，拒绝继续`) }
}
function defaultAuthorize(catalog: WorkbenchCatalog, context: AttemptAuthorizationContext): boolean {
  if (context.projectId === null) return true
  return catalog.get(`SELECT p.project_id FROM projects p WHERE p.space_id = ? AND p.project_id = ? AND p.status = 'active' AND EXISTS (SELECT 1 FROM project_grants g WHERE g.space_id = p.space_id AND g.project_id = p.project_id AND g.status = 'active') LIMIT 1`, catalog.spaceId, context.projectId) !== undefined
}

/** 创建空间级尝试账本；只建本模块自有表，不改 catalog 的既有表结构。 */
export function createAttemptLedger(options: AttemptLedgerOptions): AttemptLedger {
  if (!isRecord(options)) throw new TypeError('createAttemptLedger requires an options object')
  const { catalog, native, versions, deliveries, evidence } = options
  if (!catalog || typeof catalog.get !== 'function' || typeof catalog.run !== 'function' || typeof catalog.all !== 'function' || typeof catalog.transaction !== 'function') throw new TypeError('attempt ledger requires a WorkbenchCatalog')
  if (!native || typeof native.generate !== 'function') throw new TypeError('attempt ledger requires native.generate')
  if (!versions || typeof versions.findByAttempt !== 'function' || typeof versions.saveVersion !== 'function') throw new TypeError('attempt ledger requires versions.findByAttempt/saveVersion')
  if (!deliveries || typeof deliveries.findReceipt !== 'function' || typeof deliveries.deliver !== 'function') throw new TypeError('attempt ledger requires deliveries.findReceipt/deliver')
  if (typeof evidence !== 'function') throw new TypeError('attempt ledger requires an evidence reader')
  const spaceId = catalog.spaceId
  if (options.spaceId !== undefined && options.spaceId !== spaceId) throw new AttemptError('ATTEMPT_SPACE_MISMATCH', '账本空间与当前业务库空间不一致')
  const now = options.now ?? (() => Date.now())
  const idFactory = options.idFactory ?? randomUUID
  const claimLeaseMs = options.claimLeaseMs ?? 30_000
  if (!Number.isInteger(claimLeaseMs) || claimLeaseMs < 0) invalid('claimLeaseMs 必须是非负整数')
  const authorize: AttemptAuthorize = options.authorize ?? ((context) => defaultAuthorize(catalog, context))
  const nowMs = (): number => now()
  const nowIso = (): string => new Date(nowMs()).toISOString()

  catalog.transaction(() => {
    catalog.run(`CREATE TABLE IF NOT EXISTS attempt_extras (
      attempt_id TEXT PRIMARY KEY, space_id TEXT NOT NULL, parent_attempt_id TEXT, rework_reason TEXT,
      native_message_seq INTEGER, evidence_json TEXT, evidence_digest TEXT, output_digest TEXT,
      target_digest TEXT, title TEXT, actor_id TEXT, updated_at TEXT NOT NULL)`)
    catalog.run('CREATE INDEX IF NOT EXISTS attempt_extras_parent_idx ON attempt_extras(space_id, parent_attempt_id)')
    catalog.run(`CREATE TABLE IF NOT EXISTS attempt_claims (
      space_id TEXT NOT NULL, attempt_id TEXT NOT NULL, step TEXT NOT NULL CHECK(step IN ('execute','verify','save','deliver')),
      claim_key TEXT NOT NULL, owner TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('held','released')),
      lease_until TEXT NOT NULL, claimed_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      PRIMARY KEY(space_id, attempt_id, step), UNIQUE(claim_key))`)
  })

  const stepRow = (attemptId: string, step: AttemptStepName): Row | undefined => catalog.get<Row>('SELECT * FROM attempt_steps WHERE space_id = ? AND attempt_id = ? AND step = ?', spaceId, attemptId, step)
  function setStep(attemptId: string, step: AttemptStepName, status: AttemptStepStatus, fields: { artifactId?: string | null; artifactVersion?: number | null; receiptId?: string | null; reason?: string | null } = {}): void {
    if (stepRow(attemptId, step)?.status === 'done' && status !== 'done') return
    catalog.run(`INSERT INTO attempt_steps(space_id, attempt_id, step, status, artifact_id, artifact_version, receipt_id, reason, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(space_id, attempt_id, step) DO UPDATE SET status = excluded.status, artifact_id = excluded.artifact_id, artifact_version = excluded.artifact_version, receipt_id = excluded.receipt_id, reason = excluded.reason, updated_at = excluded.updated_at`, spaceId, attemptId, step, status, fields.artifactId ?? null, fields.artifactVersion ?? null, fields.receiptId ?? null, fields.reason ?? null, nowIso())
  }
  const setStatus = (attemptId: string, status: AttemptStatus, failureStage: string | null): void => { catalog.run('UPDATE attempts SET status = ?, failure_stage = ?, updated_at = ? WHERE space_id = ? AND attempt_id = ?', status, failureStage, nowIso(), spaceId, attemptId) }

  function readAttempt(attemptId: string): AttemptRecord | null {
    if (typeof attemptId !== 'string' || attemptId.length === 0) return null
    const row = catalog.get<Row>('SELECT * FROM attempts WHERE space_id = ? AND attempt_id = ?', spaceId, attemptId)
    if (!row || row.space_id !== spaceId) return null
    const extra = catalog.get<Row>('SELECT * FROM attempt_extras WHERE space_id = ? AND attempt_id = ?', spaceId, attemptId)
    const byStep = new Map(catalog.all<Row>('SELECT * FROM attempt_steps WHERE space_id = ? AND attempt_id = ?', spaceId, attemptId).map((item) => [item.step, item]))
    const steps: AttemptStepRecord[] = ATTEMPT_STEPS.map((step) => {
      const item = byStep.get(step)
      const status = item && (ATTEMPT_STEP_STATUSES as readonly string[]).includes(item.status) ? item.status as AttemptStepStatus : 'pending'
      return { step, status, artifactId: item?.artifact_id ?? null, artifactVersion: item?.artifact_version ?? null, receiptId: item?.receipt_id ?? null, reason: item?.reason ?? null, updatedAt: item?.updated_at ?? row.updated_at }
    })
    return {
      attemptId: row.attempt_id, spaceId: row.space_id, requestId: row.request_id, fingerprint: row.fingerprint,
      target: { projectId: row.project_id, pageId: row.page_id ?? '', documentId: row.document_id ?? '', actionId: row.action_id, baseRevision: row.base_revision ?? 0 },
      input: parseJson(row.input_json, '输入'), title: extra?.title ?? '未命名草稿', actorId: extra?.actor_id ?? null,
      status: (ATTEMPT_STATUSES as readonly string[]).includes(row.status) ? row.status as AttemptStatus : 'unknown',
      nativeSessionId: row.native_session_id, nativeTurnId: row.native_turn_id, nativeMessageSeq: extra?.native_message_seq ?? null,
      output: parseJson(row.output_json, '输出'), outputDigest: extra?.output_digest ?? null, targetDigest: extra?.target_digest ?? null,
      evidenceDigest: extra?.evidence_digest ?? null, failureStage: row.failure_stage, parentAttemptId: extra?.parent_attempt_id ?? null,
      reworkReason: extra?.rework_reason ?? null, createdAt: row.created_at, updatedAt: row.updated_at, steps,
    }
  }
  function loadOrThrow(attemptId: string): AttemptRecord {
    const attempt = readAttempt(attemptId)
    if (!attempt) throw new AttemptError('ATTEMPT_NOT_FOUND', '当前空间没有该尝试')
    return attempt
  }
  const stepOf = (attempt: AttemptRecord, step: AttemptStepName): AttemptStepRecord => attempt.steps.find((item) => item.step === step) ?? { step, status: 'pending', artifactId: null, artifactVersion: null, receiptId: null, reason: null, updatedAt: attempt.updatedAt }
  async function isAuthorized(attempt: AttemptRecord, actorId: string | null): Promise<boolean> {
    try { return (await authorize({ spaceId, attemptId: attempt.attemptId, projectId: attempt.target.projectId, pageId: attempt.target.pageId, documentId: attempt.target.documentId, actionId: attempt.target.actionId, actorId })) === true } catch { return false }
  }
  async function authorizeStart(target: AttemptTarget, actorId: string | null): Promise<void> {
    let allowed = false
    try { allowed = (await authorize({ spaceId, attemptId: null, projectId: target.projectId, pageId: target.pageId, documentId: target.documentId, actionId: target.actionId, actorId })) === true } catch { allowed = false }
    if (!allowed) throw new AttemptError('FORBIDDEN', '当前用户无权在该目标发起尝试')
  }
  const ownerToken = (): string => `${process.pid}:${nowMs()}:${randomUUID()}`
  const readClaim = (attemptId: string, step: string): Row | undefined => catalog.get<Row>('SELECT * FROM attempt_claims WHERE space_id = ? AND attempt_id = ? AND step = ?', spaceId, attemptId, step)

  function claimExecute(attemptId: string, owner: string): boolean {
    return catalog.transaction(() => {
      if (readClaim(attemptId, 'execute')) return false
      const stamp = nowIso()
      catalog.run(`INSERT INTO attempt_claims(space_id, attempt_id, step, claim_key, owner, state, lease_until, claimed_at, updated_at) VALUES (?, ?, 'execute', ?, ?, 'held', ?, ?, ?)`, spaceId, attemptId, `${attemptId}:execute`, owner, new Date(nowMs() + claimLeaseMs).toISOString(), stamp, stamp)
      return true
    })
  }
  function claimRetryable(attemptId: string, step: 'save' | 'deliver', owner: string): boolean {
    return catalog.transaction(() => {
      const existing = readClaim(attemptId, step)
      const stamp = nowIso()
      const leaseUntil = new Date(nowMs() + claimLeaseMs).toISOString()
      if (!existing) {
        catalog.run(`INSERT INTO attempt_claims(space_id, attempt_id, step, claim_key, owner, state, lease_until, claimed_at, updated_at) VALUES (?, ?, ?, ?, ?, 'held', ?, ?, ?)`, spaceId, attemptId, step, `${attemptId}:${step}`, owner, leaseUntil, stamp, stamp)
        return true
      }
      if (existing.state === 'released' || Date.parse(existing.lease_until) <= nowMs()) {
        catalog.run(`UPDATE attempt_claims SET owner = ?, state = 'held', lease_until = ?, claimed_at = ?, updated_at = ? WHERE space_id = ? AND attempt_id = ? AND step = ?`, owner, leaseUntil, stamp, stamp, spaceId, attemptId, step)
        return true
      }
      return false
    })
  }
  const releaseClaim = (attemptId: string, step: 'save' | 'deliver', owner: string): void => { catalog.run(`UPDATE attempt_claims SET state = 'released', updated_at = ? WHERE space_id = ? AND attempt_id = ? AND step = ? AND owner = ?`, nowIso(), spaceId, attemptId, step, owner) }

  const localFlights = new Map<string, Promise<unknown>>()
  async function serialized<T>(key: string, operation: () => Promise<T>): Promise<T> {
    const previous = localFlights.get(key)
    if (previous) { await previous.catch(() => undefined); return operation() }
    const running = operation()
    localFlights.set(key, running)
    try { return await running } finally { if (localFlights.get(key) === running) localFlights.delete(key) }
  }
  const result = (ok: boolean, code: string, message: string, attempt: AttemptRecord, extra: { needsReview?: boolean; reissued?: boolean; actions?: readonly AttemptStepName[] } = {}): AttemptResult => ({ ok, code, message, attempt, needsReview: extra.needsReview ?? false, reissued: extra.reissued ?? false, actions: extra.actions ?? [] })
  function normalizeBinding(raw: Record<string, any>): NormalizedNativeBinding {
    const sessionId = requireToken(raw.sessionId, '原生会话编号', 200)
    const turnId = raw.turnId === undefined || raw.turnId === null ? null : requireToken(String(raw.turnId), '原生轮次', 200)
    const messageSeq = raw.messageSeq === undefined || raw.messageSeq === null ? null : nonNegativeInteger(raw.messageSeq, '原生消息序号')
    return { sessionId, turnId, messageSeq }
  }
  function matchesVersion(record: VersionRecord | null | undefined, attempt: AttemptRecord): record is VersionRecord {
    if (!record || typeof record.id !== 'string' || record.id.length === 0) return false
    if (record.spaceId !== spaceId || record.attemptId !== attempt.attemptId) return false
    if (record.projectId !== attempt.target.projectId || record.pageId !== attempt.target.pageId || record.documentId !== attempt.target.documentId || record.actionId !== attempt.target.actionId) return false
    if (!Number.isInteger(record.revision) || record.revision < 0) return false
    if (record.mutationId !== undefined && record.mutationId !== attemptSaveMutationId(attempt.attemptId)) return false
    try { return digestValue(record.data) === attempt.outputDigest } catch { return false }
  }
  function matchesReceipt(receipt: DeliveryReceipt | null | undefined, attempt: AttemptRecord, version: VersionRecord): receipt is DeliveryReceipt {
    return !!receipt && receipt.deliveryId === attemptDeliveryId(attempt.attemptId) && receipt.spaceId === spaceId && receipt.attemptId === attempt.attemptId && receipt.versionId === version.id && receipt.outputDigest === attempt.outputDigest && receipt.projectId === attempt.target.projectId && receipt.pageId === attempt.target.pageId && receipt.documentId === attempt.target.documentId && receipt.actionId === attempt.target.actionId
  }
  async function lookupVersion(attempt: AttemptRecord): Promise<Lookup<VersionRecord>> {
    if (attempt.outputDigest === null) return { ok: false }
    try { return { ok: true, value: await versions.findByAttempt({ spaceId, attemptId: attempt.attemptId, target: attempt.target, outputDigest: attempt.outputDigest }) } } catch { return { ok: false } }
  }
  async function lookupReceipt(attempt: AttemptRecord): Promise<Lookup<DeliveryReceipt>> {
    try { return { ok: true, value: await deliveries.findReceipt({ spaceId, deliveryId: attemptDeliveryId(attempt.attemptId), attemptId: attempt.attemptId }) } } catch { return { ok: false } }
  }
  async function checkEvidence(attempt: AttemptRecord): Promise<EvidenceCheck> {
    if (attempt.output === null || attempt.outputDigest === null) return { ok: false, code: 'OUTPUT_MISSING', message: '没有已保存的输出摘要，无法核验证据' }
    const targetDigest = attempt.targetDigest ?? digestValue(attempt.target)
    let raw: EvidenceReadResult
    try { raw = await evidence({ attempt, output: attempt.output, target: attempt.target, outputDigest: attempt.outputDigest, targetDigest }) } catch { return { ok: false, code: 'EVIDENCE_MISSING', message: '证据暂时无法读取，待核对' } }
    if (!isRecord(raw) || raw.ok !== true || raw.evidence === undefined) return { ok: false, code: raw?.incomplete === true ? 'EVIDENCE_INCOMPLETE' : 'EVIDENCE_MISSING', message: typeof raw?.reason === 'string' ? raw.reason : '证据缺失或不完整，未补存' }
    if (raw.outputDigest !== undefined && raw.outputDigest !== attempt.outputDigest) return { ok: false, code: 'EVIDENCE_CHANGED', message: '证据对应的输出摘要已变化' }
    if (raw.targetDigest !== undefined && raw.targetDigest !== targetDigest) return { ok: false, code: 'EVIDENCE_CHANGED', message: '证据对应的目标已变化' }
    let digest: string
    try { digest = digestValue(raw.evidence) } catch { return { ok: false, code: 'EVIDENCE_INVALID', message: '证据无法序列化，未补存' } }
    if (raw.digest !== undefined && raw.digest !== digest) return { ok: false, code: 'EVIDENCE_CHANGED', message: '证据摘要与证据内容不一致' }
    return { ok: true, evidence: raw.evidence, digest }
  }
  function markStageFailure(attemptId: string, stage: AttemptStepName, stepStatus: 'failed' | 'unknown', code: string): void {
    catalog.transaction(() => { setStep(attemptId, stage, stepStatus, { reason: code }); setStatus(attemptId, stepStatus === 'unknown' ? 'unknown' : 'failed', stage) })
  }
  function saveExecutionSuccess(attemptId: string, binding: NormalizedNativeBinding, output: unknown, outputDigest: string): void {
    catalog.transaction(() => {
      catalog.run(`UPDATE attempts SET native_session_id = ?, native_turn_id = ?, output_json = ?, status = 'verifying', failure_stage = NULL, updated_at = ? WHERE space_id = ? AND attempt_id = ?`, binding.sessionId, binding.turnId, JSON.stringify(output), nowIso(), spaceId, attemptId)
      catalog.run(`UPDATE attempt_extras SET native_message_seq = ?, output_digest = ?, updated_at = ? WHERE space_id = ? AND attempt_id = ?`, binding.messageSeq, outputDigest, nowIso(), spaceId, attemptId)
      setStep(attemptId, 'execute', 'done', { reason: null })
    })
  }
  function saveEvidenceDone(attemptId: string, evidenceValue: unknown, digest: string): void {
    catalog.transaction(() => {
      catalog.run(`UPDATE attempt_extras SET evidence_json = ?, evidence_digest = ?, updated_at = ? WHERE space_id = ? AND attempt_id = ?`, JSON.stringify(evidenceValue), digest, nowIso(), spaceId, attemptId)
      setStep(attemptId, 'verify', 'done', { reason: null }); setStatus(attemptId, 'verified', null)
    })
  }
  function markSaveDone(attemptId: string, version: VersionRecord): void {
    catalog.transaction(() => { setStep(attemptId, 'save', 'done', { artifactId: version.id, artifactVersion: version.revision, receiptId: null, reason: null }); setStatus(attemptId, 'saved', null) })
  }
  function markDeliverDone(attemptId: string, version: VersionRecord, receipt: DeliveryReceipt): void {
    catalog.transaction(() => { setStep(attemptId, 'deliver', 'done', { artifactId: version.id, artifactVersion: version.revision, receiptId: receipt.deliveryId, reason: null }); setStatus(attemptId, 'delivered', null) })
  }
  function nativeBindingOf(attempt: AttemptRecord): NormalizedNativeBinding {
    if (!attempt.nativeSessionId) throw new AttemptError('ATTEMPT_STATE_CONFLICT', '缺少原生会话绑定，无法保存')
    return { sessionId: attempt.nativeSessionId, turnId: attempt.nativeTurnId, messageSeq: attempt.nativeMessageSeq }
  }

  async function startAttempt(raw: StartAttemptInput): Promise<StartAttemptResult> {
    if (!isRecord(raw)) invalid('发起尝试需要对象参数')
    const requestId = requireToken(raw.requestId, '请求标识', 200)
    const target = normalizeTarget(raw.target)
    const inputJson = canonicalJson(raw.input)
    const title = optionalText(raw.title, '标题', 200) ?? '未命名草稿'
    const actorId = optionalToken(raw.actorId, '操作者标识', 160)
    const reworkOf = optionalToken(raw.reworkOf, '前次尝试标识', 200)
    const reworkReason = optionalText(raw.reworkReason, '返工原因', 500)
    const targetDigest = sha256(canonicalJson(target))
    const fingerprint = sha256(`${targetDigest}:${sha256(inputJson)}`)
    await authorizeStart(target, actorId)
    return catalog.transaction(() => {
      const existingRow = catalog.get<Row>('SELECT * FROM attempts WHERE space_id = ? AND request_id = ?', spaceId, requestId)
      if (existingRow) {
        if (existingRow.fingerprint !== fingerprint) throw new AttemptError('REQUEST_CONFLICT', '同一请求标识已登记为不同目标或内容，拒绝覆盖；返工请使用新请求标识并关联前次尝试')
        return { created: false, attempt: loadOrThrow(existingRow.attempt_id) }
      }
      let parent: Row | undefined
      if (reworkOf) {
        parent = catalog.get<Row>('SELECT * FROM attempts WHERE space_id = ? AND attempt_id = ?', spaceId, reworkOf)
        if (!parent) throw new AttemptError('ATTEMPT_NOT_FOUND', '返工指向的前次尝试不存在')
        if (parent.project_id !== target.projectId || parent.page_id !== target.pageId || parent.document_id !== target.documentId || parent.action_id !== target.actionId) throw new AttemptError('REWORK_NOT_ALLOWED', '返工必须针对原项目、页面、作品与动作')
        if (!REWORKABLE_STATUSES.has(parent.status as AttemptStatus)) throw new AttemptError('REWORK_NOT_ALLOWED', '前次尝试尚未结束，不能建立返工尝试；请先恢复或完成前次尝试')
      } else {
        const prior = catalog.get<Row>('SELECT attempt_id FROM attempts WHERE space_id = ? AND project_id IS ? AND page_id = ? AND document_id = ? AND action_id = ? LIMIT 1', spaceId, target.projectId, target.pageId, target.documentId, target.actionId)
        if (prior) throw new AttemptError('REWORK_REQUIRED', '该目标已有尝试；再次执行必须显式返工并关联前次尝试')
      }
      const attemptId = `att-${idFactory()}`
      const stamp = nowIso()
      catalog.run(`INSERT INTO attempts(attempt_id, space_id, request_id, fingerprint, project_id, page_id, document_id, action_id, base_revision, input_json, status, native_session_id, native_turn_id, output_json, failure_stage, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'accepted', NULL, NULL, NULL, NULL, ?, ?)`, attemptId, spaceId, requestId, fingerprint, target.projectId, target.pageId, target.documentId, target.actionId, target.baseRevision, inputJson, stamp, stamp)
      catalog.run(`INSERT INTO attempt_extras(attempt_id, space_id, parent_attempt_id, rework_reason, native_message_seq, evidence_json, evidence_digest, output_digest, target_digest, title, actor_id, updated_at) VALUES (?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, ?, ?)`, attemptId, spaceId, parent?.attempt_id ?? null, reworkReason, targetDigest, title, actorId, stamp)
      for (const step of ATTEMPT_STEPS) setStep(attemptId, step, 'pending', {})
      return { created: true, attempt: loadOrThrow(attemptId) }
    })
  }

  async function bindNative(raw: BindNativeInput): Promise<AttemptRecord> {
    if (!isRecord(raw)) invalid('绑定原生回执需要对象参数')
    const attemptId = requireToken(raw.attemptId, '尝试标识', 200)
    const actorId = optionalToken(raw.actorId, '操作者标识', 160)
    if (!(await isAuthorized(loadOrThrow(attemptId), actorId))) throw new AttemptError('FORBIDDEN', '当前用户无权绑定该尝试')
    const binding = normalizeBinding(raw as unknown as Record<string, any>)
    return catalog.transaction(() => {
      const fresh = loadOrThrow(attemptId)
      if ((fresh.nativeSessionId !== null && fresh.nativeSessionId !== binding.sessionId) || (binding.turnId !== null && fresh.nativeTurnId !== null && fresh.nativeTurnId !== binding.turnId) || (binding.messageSeq !== null && fresh.nativeMessageSeq !== null && fresh.nativeMessageSeq !== binding.messageSeq)) throw new AttemptError('NATIVE_BINDING_CONFLICT', '该尝试已绑定不同原生会话、轮次或消息序号，拒绝改绑')
      catalog.run('UPDATE attempts SET native_session_id = ?, native_turn_id = ?, updated_at = ? WHERE space_id = ? AND attempt_id = ?', binding.sessionId, fresh.nativeTurnId ?? binding.turnId, nowIso(), spaceId, attemptId)
      catalog.run('UPDATE attempt_extras SET native_message_seq = ?, updated_at = ? WHERE space_id = ? AND attempt_id = ?', fresh.nativeMessageSeq ?? binding.messageSeq, nowIso(), spaceId, attemptId)
      return loadOrThrow(attemptId)
    })
  }

  async function cancelAttempt(raw: CancelAttemptInput): Promise<AttemptRecord> {
    if (!isRecord(raw)) invalid('登记取消失败需要对象参数')
    const attemptId = requireToken(raw.attemptId, '尝试标识', 200)
    if (typeof raw.confirmed !== 'boolean') invalid('confirmed 必须是布尔值')
    const actorId = optionalToken(raw.actorId, '操作者标识', 160)
    if (!(await isAuthorized(loadOrThrow(attemptId), actorId))) throw new AttemptError('FORBIDDEN', '当前用户无权取消该尝试')
    return catalog.transaction(() => {
      if (stepOf(loadOrThrow(attemptId), 'execute').status === 'done') throw new AttemptError('ATTEMPT_STATE_CONFLICT', '执行阶段已完成，不能登记为取消')
      if (raw.confirmed) { setStep(attemptId, 'execute', 'failed', { reason: 'CANCELLED' }); setStatus(attemptId, 'failed', 'execute') }
      else { setStep(attemptId, 'execute', 'unknown', { reason: 'CANCEL_UNCONFIRMED' }); setStatus(attemptId, 'unknown', 'execute') }
      return loadOrThrow(attemptId)
    })
  }

  async function advance(raw: RunAttemptInput): Promise<AttemptResult> {
    if (!isRecord(raw)) invalid('恢复尝试需要对象参数')
    const attemptId = requireToken(raw.attemptId, '尝试标识', 200)
    const actorId = optionalToken(raw.actorId, '操作者标识', 160)
    const current = raw.current
    let attempt = loadOrThrow(attemptId)
    const actions: AttemptStepName[] = []
    let reissued = false
    if (!(await isAuthorized(attempt, actorId))) return result(false, 'FORBIDDEN', '当前用户无权执行或恢复该尝试', attempt)
    if (isRecord(current?.target)) {
      for (const key of ['projectId', 'pageId', 'documentId', 'actionId'] as const) {
        if (Object.prototype.hasOwnProperty.call(current.target, key) && current.target[key] !== attempt.target[key]) return result(false, 'TARGET_CHANGED', '当前目标已变化，不能补写到新目标', attempt, { needsReview: true })
      }
    }
    const currentRevision = current?.baseRevision ?? current?.target?.baseRevision
    if (currentRevision !== undefined && currentRevision !== attempt.target.baseRevision) return result(false, 'BASE_REVISION_CHANGED', '基准修订已变化，不能覆盖或补写，请重新核对', attempt, { needsReview: true })

    // 1) execute：claim 一旦存在就是已发送的凭据，永不重领。
    const exec = stepOf(attempt, 'execute')
    if (exec.status !== 'done') {
      if (exec.status === 'unknown') return result(false, 'EXECUTION_UNKNOWN', '原生执行结果未知，待核对；不会再次发送', attempt, { needsReview: true })
      if (exec.status === 'failed') {
        const cancelled = exec.reason === 'CANCELLED'
        return result(false, cancelled ? 'EXECUTION_CANCELLED' : 'EXECUTION_FAILED', cancelled ? '执行已确认取消，不会再次发送' : '原生执行已明确失败；如需重做请显式返工', attempt)
      }
      const outcome = await serialized(`execute:${attemptId}`, async (): Promise<{ done: boolean; called?: boolean; code?: string; needsReview?: boolean }> => {
        const fresh = loadOrThrow(attemptId)
        const freshStep = stepOf(fresh, 'execute')
        if (freshStep.status === 'done') return { done: true }
        if (freshStep.status === 'unknown') return { done: false, code: 'EXECUTION_UNKNOWN', needsReview: true }
        if (freshStep.status === 'failed') return { done: false, code: freshStep.reason === 'CANCELLED' ? 'EXECUTION_CANCELLED' : 'EXECUTION_FAILED' }
        const racedClaim = readClaim(attemptId, 'execute')
        if (racedClaim) {
          if (Date.parse(racedClaim.lease_until) > nowMs()) return { done: false, code: 'STAGE_BUSY' }
          markStageFailure(attemptId, 'execute', 'unknown', 'NATIVE_RESULT_UNKNOWN')
          return { done: false, code: 'EXECUTION_UNKNOWN', needsReview: true }
        }
        if (fresh.status !== 'accepted') return { done: false, code: 'EXECUTION_UNKNOWN', needsReview: true }
        if (!claimExecute(attemptId, ownerToken())) return { done: false, code: 'STAGE_BUSY' }
        setStatus(attemptId, 'running', null)
        try {
          const nativeResult = await native.generate({ attemptId, requestId: fresh.requestId, spaceId, target: fresh.target, input: fresh.input, title: fresh.title })
          if (!isRecord(nativeResult) || nativeResult.output === undefined) invalid('原生执行回执缺少输出')
          const outputDigest = digestValue(nativeResult.output)
          if (nativeResult.outputDigest !== undefined && nativeResult.outputDigest !== outputDigest) invalid('原生执行回执的输出摘要不匹配')
          const binding = normalizeBinding(nativeResult)
          saveExecutionSuccess(attemptId, binding, nativeResult.output, outputDigest)
          return { done: true, called: true }
        } catch (error) {
          const definitive = isDefinitive(error)
          markStageFailure(attemptId, 'execute', definitive ? 'failed' : 'unknown', definitive ? errorCodeOf(error, 'NATIVE_FAILED') : 'NATIVE_RESULT_UNKNOWN')
          return { done: false, code: definitive ? 'EXECUTION_FAILED' : 'EXECUTION_UNKNOWN', needsReview: !definitive, called: true }
        }
      })
      if (outcome.called) { reissued = true; actions.push('execute') }
      attempt = loadOrThrow(attemptId)
      if (!outcome.done) return result(false, outcome.code!, outcome.code === 'EXECUTION_UNKNOWN' ? '原生执行结果未知，待核对；不会再次发送' : '原生执行未完成', attempt, { needsReview: outcome.needsReview ?? false, reissued, actions })
    }
    if (attempt.output === null || attempt.outputDigest === null) return result(false, 'OUTPUT_MISSING', '缺少已保存的输出与摘要，无法核验或补存', attempt, { needsReview: true, reissued, actions })

    // 2) verify：只读重核；已 done 的证据也必须仍与登记摘要一致。
    const verify = stepOf(attempt, 'verify')
    const checked = await checkEvidence(attempt)
    if (verify.status === 'done') {
      if (!checked.ok) return result(false, checked.code, checked.message, attempt, { needsReview: true, reissued, actions })
      if (checked.digest !== attempt.evidenceDigest) return result(false, 'EVIDENCE_CHANGED', '当前证据与已核验证据不一致，待核对', attempt, { needsReview: true, reissued, actions })
    } else {
      if (!checked.ok) {
        markStageFailure(attemptId, 'verify', 'failed', checked.code)
        return result(false, checked.code, checked.message, loadOrThrow(attemptId), { needsReview: true, reissued, actions })
      }
      saveEvidenceDone(attemptId, checked.evidence, checked.digest); actions.push('verify'); attempt = loadOrThrow(attemptId)
    }

    // 3) save：先回读；只有缺失时才用固定 mutationId 补写。
    if (stepOf(attempt, 'save').status !== 'done') {
      const outcome = await serialized(`save:${attemptId}`, async (): Promise<{ done: boolean; code?: string; needsReview?: boolean }> => {
        const fresh = loadOrThrow(attemptId)
        if (stepOf(fresh, 'save').status === 'done') return { done: true }
        const before = await lookupVersion(fresh)
        if (!before.ok) return { done: false, code: 'READBACK_UNAVAILABLE', needsReview: true }
        if (before.value !== null) {
          if (!matchesVersion(before.value, fresh)) { markStageFailure(attemptId, 'save', 'unknown', 'READBACK_MISMATCH'); return { done: false, code: 'READBACK_MISMATCH', needsReview: true } }
          markSaveDone(attemptId, before.value); return { done: true }
        }
        const owner = ownerToken()
        if (!claimRetryable(attemptId, 'save', owner)) return { done: false, code: 'STAGE_BUSY' }
        setStatus(attemptId, 'saving', null)
        try {
          try {
            await versions.saveVersion({ spaceId, attemptId, mutationId: attemptSaveMutationId(attemptId), target: fresh.target, title: fresh.title, data: fresh.output, outputDigest: fresh.outputDigest!, native: nativeBindingOf(fresh) })
          } catch (error) {
            const definitive = isDefinitive(error)
            markStageFailure(attemptId, 'save', definitive ? 'failed' : 'unknown', definitive ? errorCodeOf(error, 'SAVE_FAILED') : 'SAVE_UNKNOWN')
            return { done: false, code: definitive ? 'SAVE_FAILED' : 'SAVE_UNKNOWN', needsReview: !definitive }
          }
          const after = await lookupVersion(fresh)
          if (!after.ok) { markStageFailure(attemptId, 'save', 'unknown', 'READBACK_UNAVAILABLE'); return { done: false, code: 'READBACK_UNAVAILABLE', needsReview: true } }
          if (after.value === null || !matchesVersion(after.value, fresh)) { markStageFailure(attemptId, 'save', 'unknown', 'READBACK_MISMATCH'); return { done: false, code: 'READBACK_MISMATCH', needsReview: true } }
          markSaveDone(attemptId, after.value); return { done: true }
        } finally { releaseClaim(attemptId, 'save', owner) }
      })
      if (outcome.done) actions.push('save')
      attempt = loadOrThrow(attemptId)
      if (!outcome.done) return result(false, outcome.code!, '版本保存未确认或未通过回读，未报告成功', attempt, { needsReview: outcome.needsReview ?? false, reissued, actions })
    }
    const savedVersion = await lookupVersion(attempt)
    if (!savedVersion.ok) return result(false, 'READBACK_UNAVAILABLE', '版本回读暂时不可用，待核对', attempt, { needsReview: true, reissued, actions })
    if (savedVersion.value === null || !matchesVersion(savedVersion.value, attempt)) return result(false, 'READBACK_MISMATCH', '版本回读缺失或与目标/内容不匹配，未报告成功', attempt, { needsReview: true, reissued, actions })
    const version = savedVersion.value

    // 4) deliver：先按固定 deliveryId 回读；缺失才补交付，回读匹配才算成功。
    if (stepOf(attempt, 'deliver').status !== 'done') {
      const outcome = await serialized(`deliver:${attemptId}`, async (): Promise<{ done: boolean; code?: string; needsReview?: boolean }> => {
        const fresh = loadOrThrow(attemptId)
        if (stepOf(fresh, 'deliver').status === 'done') return { done: true }
        const freshVersion = await lookupVersion(fresh)
        if (!freshVersion.ok) return { done: false, code: 'READBACK_UNAVAILABLE', needsReview: true }
        if (freshVersion.value === null || !matchesVersion(freshVersion.value, fresh)) return { done: false, code: 'READBACK_MISMATCH', needsReview: true }
        const before = await lookupReceipt(fresh)
        if (!before.ok) return { done: false, code: 'READBACK_UNAVAILABLE', needsReview: true }
        if (before.value !== null) {
          if (!matchesReceipt(before.value, fresh, freshVersion.value)) { markStageFailure(attemptId, 'deliver', 'unknown', 'READBACK_MISMATCH'); return { done: false, code: 'READBACK_MISMATCH', needsReview: true } }
          markDeliverDone(attemptId, freshVersion.value, before.value); return { done: true }
        }
        const owner = ownerToken()
        if (!claimRetryable(attemptId, 'deliver', owner)) return { done: false, code: 'STAGE_BUSY' }
        setStatus(attemptId, 'delivering', null)
        try {
          try {
            await deliveries.deliver({ spaceId, attemptId, deliveryId: attemptDeliveryId(attemptId), target: fresh.target, outputDigest: fresh.outputDigest!, version: freshVersion.value, native: nativeBindingOf(fresh) })
          } catch (error) {
            const definitive = isDefinitive(error)
            markStageFailure(attemptId, 'deliver', definitive ? 'failed' : 'unknown', definitive ? errorCodeOf(error, 'DELIVER_FAILED') : 'DELIVER_UNKNOWN')
            return { done: false, code: definitive ? 'DELIVER_FAILED' : 'DELIVER_UNKNOWN', needsReview: !definitive }
          }
          const after = await lookupReceipt(fresh)
          if (!after.ok) { markStageFailure(attemptId, 'deliver', 'unknown', 'READBACK_UNAVAILABLE'); return { done: false, code: 'READBACK_UNAVAILABLE', needsReview: true } }
          if (after.value === null || !matchesReceipt(after.value, fresh, freshVersion.value)) { markStageFailure(attemptId, 'deliver', 'unknown', 'READBACK_MISMATCH'); return { done: false, code: 'READBACK_MISMATCH', needsReview: true } }
          markDeliverDone(attemptId, freshVersion.value, after.value); return { done: true }
        } finally { releaseClaim(attemptId, 'deliver', owner) }
      })
      if (outcome.done) actions.push('deliver')
      attempt = loadOrThrow(attemptId)
      if (!outcome.done) return result(false, outcome.code!, '交付回执未确认或未通过回读，未报告成功', attempt, { needsReview: outcome.needsReview ?? false, reissued, actions })
    }
    const finalVersion = await lookupVersion(attempt)
    const finalReceipt = await lookupReceipt(attempt)
    if (!finalVersion.ok || !finalReceipt.ok) return result(false, 'READBACK_UNAVAILABLE', '最终回读暂时不可用，待核对', attempt, { needsReview: true, reissued, actions })
    if (finalVersion.value === null || !matchesVersion(finalVersion.value, attempt) || finalReceipt.value === null || !matchesReceipt(finalReceipt.value, attempt, finalVersion.value)) return result(false, 'READBACK_MISMATCH', '最终回读缺失或与尝试不匹配，未报告成功', attempt, { needsReview: true, reissued, actions })
    if (attempt.status !== 'delivered' || attempt.failureStage !== null) { setStatus(attemptId, 'delivered', null); attempt = loadOrThrow(attemptId) }
    return result(true, 'ATTEMPT_DELIVERED', '尝试已交付，版本与交付回执回读一致', attempt, { reissued, actions })
  }

  const getAttempt = (attemptId: string): AttemptRecord | null => typeof attemptId === 'string' && attemptId.length > 0 ? readAttempt(attemptId) : null
  function getAttemptByRequest(requestId: string): AttemptRecord | null {
    if (typeof requestId !== 'string' || requestId.length === 0) return null
    const row = catalog.get<Row>('SELECT attempt_id FROM attempts WHERE space_id = ? AND request_id = ?', spaceId, requestId)
    return row ? readAttempt(row.attempt_id) : null
  }
  return { spaceId, startAttempt, executeAttempt: (input) => advance(input), resumeAttempt: (input) => advance(input), bindNative, cancelAttempt, getAttempt, getAttemptByRequest }
}
