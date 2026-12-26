/**
 * P2-09 controlled selection rewrite contract (pure backend).
 *
 * A selection edit is three separate steps: capture the exact saved draft
 * selection, preview a candidate fragment outside the editor, then commit only
 * after an explicit user confirmation. The Host never trusts a full article
 * from a model and never writes from capture/propose. The injected document
 * store runs the final validation and construction inside one serialized
 * mutation (revision, draft identity, permission binding, original fingerprint
 * and offsets), deduplicates by `mutationId`, and only a matching readback is
 * reported as saved.
 *
 * No UI, session, model or media code is imported here. Production wiring must
 * adapt the existing studio scope store and the Host's grant/binding verifier
 * to the two injected interfaces below.
 */
import { createHash } from 'node:crypto'

export const SELECTION_PAGE_ID = 'wechat-article' as const
export const SELECTION_FIELD = 'content' as const
export const SELECTION_REWRITE_ACTION = 'wechat-article:rewrite' as const
export const SELECTION_MAX_CANDIDATE_LENGTH = 20000
export const SELECTION_MAX_HISTORY = 500

export type SelectionField = typeof SELECTION_FIELD
export type SelectionSaveQueue = 'idle' | 'pending' | 'error'
export interface SelectionTarget {
  readonly spaceId: string
  readonly projectId: string | null
  readonly pageId: typeof SELECTION_PAGE_ID
  /** Stable work/document ID. Titles and paths never take part in identity. */
  readonly documentId: string
}
/** Page state at capture and again at commit; any unsettled state aborts. */
export interface SelectionEditorState {
  readonly composing: boolean
  readonly dirty: boolean
  readonly saveQueue: SelectionSaveQueue
}
export interface SelectionAccessDecision {
  readonly allowed: boolean
  readonly bindingVersion: number
  readonly reason?: string
}
export interface SelectionAccessVerifier {
  /** Host-side permission, project/page binding and work registration check. */
  verify(input: {
    readonly target: SelectionTarget
    readonly field: SelectionField
    readonly mode: 'write'
  }): Promise<SelectionAccessDecision>
}
export interface SelectionDraft {
  readonly id: string
  readonly title: string
  readonly summary?: string
  readonly updatedAt: number
  readonly data: Readonly<Record<string, unknown>>
}
export interface SelectionVersionSource {
  readonly kind: 'selection-patch'
  readonly mutationId: string
  readonly proposalId: string
  readonly captureId: string
  readonly baseRevision: number
  readonly bindingVersion: number
  readonly field: SelectionField
  readonly start: number
  readonly end: number
}
export interface SelectionVersion {
  readonly id: string
  readonly title: string
  readonly summary?: string
  readonly revision: number
  readonly savedAt: number
  readonly updatedAt: number
  readonly data: Readonly<Record<string, unknown>>
  /** Older versions may carry other source shapes; new commits use `selection-patch`. */
  readonly source?: SelectionVersionSource | Readonly<Record<string, unknown>>
}
export interface SelectionDocumentSnapshot {
  readonly target: SelectionTarget
  /** Draft revision; the next successful commit is `revision + 1`. */
  readonly revision: number
  readonly draft: SelectionDraft
  /** Newest first. A commit prepends exactly one new version. */
  readonly history: readonly SelectionVersion[]
}

export type SelectionMutation<T> =
  | { readonly kind: 'reject'; readonly error: SelectionPatchFailure }
  | { readonly kind: 'commit'; readonly next: SelectionDocumentSnapshot; readonly result: T }

export type SelectionStoreOutcome<T> =
  | { readonly status: 'applied'; readonly result: T; readonly snapshot: SelectionDocumentSnapshot }
  | { readonly status: 'replayed'; readonly result: T; readonly snapshot: SelectionDocumentSnapshot }
  | { readonly status: 'rejected'; readonly error: SelectionPatchFailure }

/**
 * Adapter contract. `mutate` must serialize per target, run `apply` against the
 * latest snapshot, persist the request fingerprint and original result for
 * `mutationId`, and return that original result on replay. A rejected `apply`
 * must not consume the mutation ID, bump the revision or write anything.
 */
export interface SelectionDocumentStore {
  read(target: SelectionTarget): Promise<SelectionDocumentSnapshot | null>
  mutate<T>(
    target: SelectionTarget,
    mutationId: string,
    requestFingerprint: string,
    apply: (current: SelectionDocumentSnapshot | null) => SelectionMutation<T>,
  ): Promise<SelectionStoreOutcome<T>>
}

export interface SelectionPatchDeps {
  readonly store: SelectionDocumentStore
  readonly access: SelectionAccessVerifier
  readonly now?: () => number
}

export type SelectionPatchErrorCode =
  | 'INVALID_INPUT'
  | 'IME_COMPOSING'
  | 'UNSAVED_CHANGES'
  | 'SAVE_QUEUE_UNSTABLE'
  | 'EMPTY_SELECTION'
  | 'SELECTION_OUT_OF_RANGE'
  | 'SELECTION_MISMATCH'
  | 'CONTENT_MISMATCH'
  | 'REVISION_CONFLICT'
  | 'DOCUMENT_NOT_FOUND'
  | 'DOCUMENT_CHANGED'
  | 'DOCUMENT_INVALID'
  | 'BINDING_MISMATCH'
  | 'BINDING_STALE'
  | 'BINDING_INVALID'
  | 'PERMISSION_DENIED'
  | 'ACCESS_UNAVAILABLE'
  | 'STORE_UNAVAILABLE'
  | 'CONFIRMATION_REQUIRED'
  | 'TARGET_MISMATCH'
  | 'INVALID_CANDIDATE'
  | 'FULL_DOCUMENT_CANDIDATE'
  | 'NO_CHANGE'
  | 'INVALID_CAPTURE'
  | 'INVALID_PROPOSAL'
  | 'REQUEST_CONFLICT'
  | 'HISTORY_LIMIT'
  | 'READBACK_FAILED'
  | 'READBACK_MISMATCH'

export interface SelectionPatchFailure {
  readonly ok: false
  readonly saved: false
  readonly code: SelectionPatchErrorCode
  readonly message: string
  /** Set when a write may have happened but could not be verified. */
  readonly pendingVerification?: true
  readonly details?: Readonly<Record<string, unknown>>
}

export interface SelectionCapture {
  readonly captureId: string
  readonly target: SelectionTarget
  readonly draftId: string
  readonly revision: number
  readonly field: SelectionField
  readonly start: number
  readonly end: number
  readonly selectedText: string
  readonly fullTextFingerprint: string
  readonly bindingVersion: number
}

export interface SelectionTextDiff {
  readonly kind: 'replace'
  readonly oldSegment: string
  readonly newSegment: string
  readonly commonPrefixLength: number
  readonly commonSuffixLength: number
  readonly removed: string
  readonly inserted: string
}

export interface SelectionPatchProposal {
  readonly proposalId: string
  readonly capture: SelectionCapture
  readonly candidate: string
  readonly oldSegment: string
  readonly newSegment: string
  readonly diff: SelectionTextDiff
  readonly status: 'candidate'
  readonly saved: false
}

export interface CaptureSelectionInput {
  readonly target: SelectionTarget
  readonly field: SelectionField
  readonly expectedRevision: number
  readonly selection: { readonly start: number; readonly end: number; readonly selectedText: string }
  /** SHA-256 of the editor's current full text, from the local content. */
  readonly fullTextFingerprint: string
  readonly editor: SelectionEditorState
}

export interface ProposeSelectionPatchInput {
  readonly capture: SelectionCapture
  /** Only the native result's replacement fragment; never the whole article. */
  readonly candidate: string
  readonly actionId: string
  readonly targetItemId: string
  readonly targetText: string
}

export interface CommitSelectionPatchInput {
  readonly proposal: SelectionPatchProposal
  readonly mutationId: string
  /** Must be the literal `true`; supplied only by an explicit user action. */
  readonly confirmed: boolean
  readonly editor: SelectionEditorState
}

export interface SelectionCommitSuccess {
  readonly ok: true
  readonly status: 'saved' | 'replayed'
  readonly saved: true
  readonly replayed: boolean
  readonly mutationId: string
  readonly target: SelectionTarget
  readonly proposalId: string
  readonly draftId: string
  readonly field: SelectionField
  readonly previousRevision: number
  readonly revision: number
  readonly versionId: string
  readonly versionRevision: number
  readonly content: string
  readonly contentFingerprint: string
  readonly savedAt: number
  readonly historyCount: number
}

export type CaptureSelectionResult =
  | { readonly ok: true; readonly capture: SelectionCapture }
  | SelectionPatchFailure

export type ProposeSelectionPatchResult =
  | { readonly ok: true; readonly proposal: SelectionPatchProposal }
  | SelectionPatchFailure

export type CommitSelectionPatchResult = SelectionCommitSuccess | SelectionPatchFailure

type JsonRecord = Record<string, unknown>

interface SelectionCommitRecord {
  readonly mutationId: string
  readonly target: SelectionTarget
  readonly proposalId: string
  readonly draftId: string
  readonly field: SelectionField
  readonly previousRevision: number
  readonly revision: number
  readonly versionId: string
  readonly versionRevision: number
  readonly content: string
  readonly contentFingerprint: string
  readonly savedAt: number
  readonly historyCount: number
}

function failure(
  code: SelectionPatchErrorCode,
  message: string,
  extra?: { pendingVerification?: true; details?: Readonly<Record<string, unknown>> },
): SelectionPatchFailure {
  return {
    ok: false,
    saved: false,
    code,
    message,
    ...(extra?.pendingVerification ? { pendingVerification: true as const } : {}),
    ...(extra?.details ? { details: extra.details } : {}),
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

/** Public helper so a page can compute the same local fingerprint. */
export function fingerprintSelectionText(text: string): string {
  return sha256(text)
}

function normalizedText(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}\p{Cf}]/gu, '')
}

function parseTarget(raw: unknown): { ok: true; target: SelectionTarget } | SelectionPatchFailure {
  if (!isRecord(raw)) return failure('INVALID_INPUT', '作品目标必须是对象')
  if (!isNonEmptyString(raw.spaceId)) return failure('INVALID_INPUT', '空间标识不能为空')
  if (!isNonEmptyString(raw.documentId)) return failure('INVALID_INPUT', '作品/文档标识不能为空')
  if (raw.pageId !== SELECTION_PAGE_ID) return failure('INVALID_INPUT', '选区改稿仅支持微信文章正文')
  let projectId: string | null
  if (raw.projectId === null) projectId = null
  else if (isNonEmptyString(raw.projectId)) projectId = raw.projectId
  else return failure('INVALID_INPUT', '项目绑定必须是项目标识或显式 null')
  return {
    ok: true,
    target: { spaceId: raw.spaceId, projectId, pageId: SELECTION_PAGE_ID, documentId: raw.documentId },
  }
}

function sameTarget(left: SelectionTarget, right: SelectionTarget): boolean {
  return left.spaceId === right.spaceId && left.projectId === right.projectId &&
    left.pageId === right.pageId && left.documentId === right.documentId
}

function targetKey(target: SelectionTarget): string {
  return JSON.stringify([target.spaceId, target.projectId, target.pageId, target.documentId])
}

function editorFailure(raw: unknown): SelectionPatchFailure | null {
  if (!isRecord(raw)) return failure('INVALID_INPUT', '编辑器状态必须是对象')
  if (typeof raw.composing !== 'boolean' || typeof raw.dirty !== 'boolean') {
    return failure('INVALID_INPUT', '编辑器状态缺少输入法或未保存标记')
  }
  if (raw.composing) return failure('IME_COMPOSING', '输入法尚未结束，请先完成输入再选择')
  if (raw.dirty) return failure('UNSAVED_CHANGES', '页面存在未保存变化，请先保存或放弃后再试')
  if (raw.saveQueue !== 'idle') {
    if (raw.saveQueue === 'pending' || raw.saveQueue === 'error') {
      return failure('SAVE_QUEUE_UNSTABLE', '保存队列尚未稳定，请等待保存结束后再试')
    }
    return failure('INVALID_INPUT', '未知的保存队列状态')
  }
  return null
}

async function verifyAccess(
  deps: SelectionPatchDeps,
  target: SelectionTarget,
  field: SelectionField,
): Promise<{ ok: true; bindingVersion: number } | SelectionPatchFailure> {
  let decision: SelectionAccessDecision
  try {
    decision = await deps.access.verify({ target, field, mode: 'write' })
  } catch {
    return failure('ACCESS_UNAVAILABLE', '无法核验当前权限与绑定，未执行写入')
  }
  if (!decision || decision.allowed !== true) {
    return failure('PERMISSION_DENIED', decision?.reason ? `无权修改该作品：${decision.reason}` : '无权修改该作品')
  }
  if (!Number.isInteger(decision.bindingVersion) || decision.bindingVersion < 0) {
    return failure('BINDING_INVALID', '权限绑定版本无效，未执行写入')
  }
  return { ok: true, bindingVersion: decision.bindingVersion }
}

function validSnapshotShape(raw: unknown): raw is SelectionDocumentSnapshot {
  if (!isRecord(raw)) return false
  if (!isRecord(raw.target) || !isRecord(raw.draft) || !Array.isArray(raw.history)) return false
  if (!Number.isInteger(raw.revision) || (raw.revision as number) < 0) return false
  if (!isNonEmptyString(raw.draft.id) || !isRecord(raw.draft.data)) return false
  if (typeof raw.draft.title !== 'string' || !Number.isInteger(raw.draft.updatedAt)) return false
  if (raw.draft.summary !== undefined && typeof raw.draft.summary !== 'string') return false
  return raw.history.every((version) => isRecord(version) && isNonEmptyString(version.id) &&
    Number.isInteger(version.revision) && isRecord(version.data))
}

async function readSnapshot(
  deps: SelectionPatchDeps,
  target: SelectionTarget,
): Promise<{ ok: true; snapshot: SelectionDocumentSnapshot | null } | SelectionPatchFailure> {
  let snapshot: SelectionDocumentSnapshot | null
  try {
    snapshot = await deps.store.read(target)
  } catch {
    return failure('STORE_UNAVAILABLE', '创作草稿暂时无法读取，未执行写入')
  }
  if (snapshot !== null && !validSnapshotShape(snapshot)) {
    return failure('DOCUMENT_INVALID', '创作草稿数据结构无效，未执行写入')
  }
  return { ok: true, snapshot }
}

function captureIdFor(capture: Omit<SelectionCapture, 'captureId'>): string {
  const { target } = capture
  return sha256(JSON.stringify([
    target.spaceId, target.projectId, target.pageId, target.documentId,
    capture.draftId, capture.revision, capture.field, capture.start, capture.end,
    capture.selectedText, capture.fullTextFingerprint, capture.bindingVersion,
  ]))
}

function parseCapture(raw: unknown): { ok: true; capture: SelectionCapture } | SelectionPatchFailure {
  if (!isRecord(raw)) return failure('INVALID_CAPTURE', '选区快照必须是对象')
  const target = parseTarget(raw.target)
  if (!target.ok) return failure('INVALID_CAPTURE', target.message)
  if (raw.field !== SELECTION_FIELD) return failure('INVALID_CAPTURE', '选区字段必须是 content')
  if (!isNonEmptyString(raw.draftId)) return failure('INVALID_CAPTURE', '选区缺少草稿身份')
  if (!Number.isInteger(raw.revision) || (raw.revision as number) < 0) {
    return failure('INVALID_CAPTURE', '选区草稿修订无效')
  }
  if (!Number.isInteger(raw.start) || !Number.isInteger(raw.end)) {
    return failure('INVALID_CAPTURE', '选区起止必须是整数')
  }
  const start = raw.start as number
  const end = raw.end as number
  if (start < 0 || end <= start) return failure('INVALID_CAPTURE', '选区范围无效')
  if (!isNonEmptyString(raw.selectedText) || !isNonEmptyString(raw.fullTextFingerprint)) {
    return failure('INVALID_CAPTURE', '选区缺少选中文字或全文指纹')
  }
  if (!Number.isInteger(raw.bindingVersion) || (raw.bindingVersion as number) < 0) {
    return failure('INVALID_CAPTURE', '选区缺少有效绑定版本')
  }
  const capture: Omit<SelectionCapture, 'captureId'> = {
    target: target.target,
    draftId: raw.draftId,
    revision: raw.revision as number,
    field: SELECTION_FIELD,
    start,
    end,
    selectedText: raw.selectedText,
    fullTextFingerprint: raw.fullTextFingerprint,
    bindingVersion: raw.bindingVersion as number,
  }
  if (raw.captureId !== captureIdFor(capture)) {
    return failure('INVALID_CAPTURE', '选区快照完整性校验失败，请重新选择')
  }
  return { ok: true, capture: { captureId: raw.captureId as string, ...capture } }
}

function checkCaptureCurrent(
  capture: SelectionCapture,
  snapshot: SelectionDocumentSnapshot,
): { ok: true; content: string } | { ok: false; failure: SelectionPatchFailure } {
  if (!sameTarget(snapshot.target, capture.target)) {
    return { ok: false, failure: failure('BINDING_MISMATCH', '当前作品与选区绑定不一致') }
  }
  if (snapshot.draft.id !== capture.draftId) {
    return { ok: false, failure: failure('DOCUMENT_CHANGED', '当前草稿已换成另一作品，请重新选择') }
  }
  if (snapshot.revision !== capture.revision) {
    return { ok: false, failure: failure('REVISION_CONFLICT', '草稿已被其他页面或窗口更新，请重新选择') }
  }
  const content = snapshot.draft.data[SELECTION_FIELD]
  if (typeof content !== 'string') {
    return { ok: false, failure: failure('DOCUMENT_INVALID', '草稿缺少可改写的正文字段') }
  }
  if (sha256(content) !== capture.fullTextFingerprint) {
    return { ok: false, failure: failure('CONTENT_MISMATCH', '原文已变化，与选区快照的全文指纹不一致') }
  }
  if (capture.start < 0 || capture.end > content.length || capture.end <= capture.start) {
    return { ok: false, failure: failure('SELECTION_OUT_OF_RANGE', '选区范围超出当前正文') }
  }
  if (content.slice(capture.start, capture.end) !== capture.selectedText) {
    return { ok: false, failure: failure('SELECTION_MISMATCH', '选中文字与当前正文的选区不一致') }
  }
  return { ok: true, content }
}

function candidateScopeFailure(
  capture: SelectionCapture,
  candidate: unknown,
  content: string,
): SelectionPatchFailure | null {
  if (typeof candidate !== 'string' || candidate.length === 0 ||
      candidate.length > SELECTION_MAX_CANDIDATE_LENGTH || !normalizedText(candidate)) {
    return failure('INVALID_CANDIDATE', '候选片段缺失、为空、过长或仅含空白符号')
  }
  const { start, end, selectedText } = capture
  const prefix = content.slice(0, start)
  const suffix = content.slice(end)
  const partial = prefix.length > 0 || suffix.length > 0
  if (normalizedText(candidate) === normalizedText(selectedText)) {
    return failure('NO_CHANGE', '候选片段与选中文字没有变化，未生成可提交提议')
  }
  const nextContent = prefix + candidate + suffix
  const wrapped = prefix.length > 0 && suffix.length > 0 &&
    candidate.length >= prefix.length + suffix.length &&
    candidate.startsWith(prefix) && candidate.endsWith(suffix)
  if (candidate === content || (partial && (candidate === nextContent || wrapped || candidate.includes(content)))) {
    return failure('FULL_DOCUMENT_CANDIDATE', '候选必须仅替换选中段，不能回传全文')
  }
  return null
}

function textDiff(oldSegment: string, newSegment: string): SelectionTextDiff {
  let prefix = 0
  const maxPrefix = Math.min(oldSegment.length, newSegment.length)
  while (prefix < maxPrefix && oldSegment.charCodeAt(prefix) === newSegment.charCodeAt(prefix)) prefix += 1
  let suffix = 0
  while (suffix < oldSegment.length - prefix && suffix < newSegment.length - prefix &&
    oldSegment.charCodeAt(oldSegment.length - 1 - suffix) === newSegment.charCodeAt(newSegment.length - 1 - suffix)) {
    suffix += 1
  }
  return {
    kind: 'replace',
    oldSegment,
    newSegment,
    commonPrefixLength: prefix,
    commonSuffixLength: suffix,
    removed: oldSegment.slice(prefix, oldSegment.length - suffix),
    inserted: newSegment.slice(prefix, newSegment.length - suffix),
  }
}

function sameDiff(left: SelectionTextDiff, right: SelectionTextDiff): boolean {
  return left.kind === right.kind && left.oldSegment === right.oldSegment &&
    left.newSegment === right.newSegment && left.commonPrefixLength === right.commonPrefixLength &&
    left.commonSuffixLength === right.commonSuffixLength && left.removed === right.removed &&
    left.inserted === right.inserted
}

function proposalIdFor(capture: SelectionCapture, candidate: string, diff: SelectionTextDiff): string {
  return sha256(JSON.stringify([
    capture.captureId, candidate, diff.kind, diff.oldSegment, diff.newSegment,
    diff.commonPrefixLength, diff.commonSuffixLength, diff.removed, diff.inserted,
  ]))
}

function validateProposal(
  raw: unknown,
): { ok: true; proposal: SelectionPatchProposal } | SelectionPatchFailure {
  if (!isRecord(raw)) return failure('INVALID_PROPOSAL', '改稿提议必须是对象')
  if (raw.status !== 'candidate' || raw.saved !== false) {
    return failure('INVALID_PROPOSAL', '改稿提议状态无效')
  }
  const parsedCapture = parseCapture(raw.capture)
  if (!parsedCapture.ok) return failure('INVALID_PROPOSAL', parsedCapture.message)
  const capture = parsedCapture.capture
  if (typeof raw.candidate !== 'string' || !isNonEmptyString(raw.candidate)) {
    return failure('INVALID_PROPOSAL', '改稿提议缺少候选片段')
  }
  const candidate = raw.candidate
  if (raw.oldSegment !== capture.selectedText || raw.newSegment !== candidate) {
    return failure('INVALID_PROPOSAL', '改稿提议的旧段或新段与选区不一致')
  }
  if (!isRecord(raw.diff)) return failure('INVALID_PROPOSAL', '改稿提议缺少差异')
  const expected = textDiff(capture.selectedText, candidate)
  const diffRecord = raw.diff as unknown as SelectionTextDiff
  if (!sameDiff(diffRecord, expected)) {
    return failure('INVALID_PROPOSAL', '改稿提议的差异与旧段、新段不一致')
  }
  if (raw.proposalId !== proposalIdFor(capture, candidate, expected)) {
    return failure('INVALID_PROPOSAL', '改稿提议完整性校验失败，请重新生成预览')
  }
  return {
    ok: true,
    proposal: {
      proposalId: raw.proposalId as string,
      capture,
      candidate,
      oldSegment: capture.selectedText,
      newSegment: candidate,
      diff: expected,
      status: 'candidate',
      saved: false,
    },
  }
}

function parseMutationId(raw: unknown): { ok: true; mutationId: string } | SelectionPatchFailure {
  if (!isNonEmptyString(raw) || raw.length > 120
    || !raw.replace(/[\s\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/gu, '')) {
    return failure('INVALID_INPUT', '变更标识不能为空且不得超过 120 字')
  }
  return { ok: true, mutationId: raw }
}

function clockNow(deps: SelectionPatchDeps): number {
  const value = deps.now ? deps.now() : Date.now()
  if (!Number.isFinite(value)) return Date.now()
  return Math.floor(value)
}

function versionIdFor(now: number, mutationId: string, capture: SelectionCapture): string {
  const seed = sha256(JSON.stringify([
    mutationId, capture.captureId, capture.revision, capture.start, capture.end,
  ])).slice(0, 12)
  return `sv-${now.toString(36)}-${seed}`
}

function reject(error: SelectionPatchFailure): SelectionMutation<never> {
  return { kind: 'reject', error }
}

function applySelectionCommit(
  current: SelectionDocumentSnapshot | null,
  proposal: SelectionPatchProposal,
  capture: SelectionCapture,
  mutationId: string,
  now: number,
): SelectionMutation<SelectionCommitRecord> {
  if (!current) return reject(failure('DOCUMENT_NOT_FOUND', '未找到对应作品草稿'))
  const checked = checkCaptureCurrent(capture, current)
  if (!checked.ok) return reject(checked.failure)
  const content = checked.content
  const scopeFailure = candidateScopeFailure(capture, proposal.candidate, content)
  if (scopeFailure) return reject(scopeFailure)
  if (current.history.length >= SELECTION_MAX_HISTORY) {
    return reject(failure('HISTORY_LIMIT', `历史版本已达上限（${SELECTION_MAX_HISTORY}），请先删除不再需要的版本`))
  }
  const prefix = content.slice(0, capture.start)
  const suffix = content.slice(capture.end)
  const nextContent = prefix + proposal.candidate + suffix
  const nextRevision = current.revision + 1
  const nextData: Record<string, unknown> = { ...current.draft.data, [SELECTION_FIELD]: nextContent }
  const source: SelectionVersionSource = {
    kind: 'selection-patch',
    mutationId,
    proposalId: proposal.proposalId,
    captureId: capture.captureId,
    baseRevision: capture.revision,
    bindingVersion: capture.bindingVersion,
    field: SELECTION_FIELD,
    start: capture.start,
    end: capture.end,
  }
  const versionId = versionIdFor(now, mutationId, capture)
  const version: SelectionVersion = {
    id: versionId,
    title: current.draft.title,
    ...(current.draft.summary !== undefined ? { summary: current.draft.summary } : {}),
    revision: nextRevision,
    savedAt: now,
    updatedAt: now,
    data: { ...nextData },
    source,
  }
  const next: SelectionDocumentSnapshot = {
    target: current.target,
    revision: nextRevision,
    draft: { ...current.draft, updatedAt: now, data: nextData },
    history: [version, ...current.history],
  }
  const record: SelectionCommitRecord = {
    mutationId,
    target: current.target,
    proposalId: proposal.proposalId,
    draftId: current.draft.id,
    field: SELECTION_FIELD,
    previousRevision: current.revision,
    revision: nextRevision,
    versionId,
    versionRevision: nextRevision,
    content: nextContent,
    contentFingerprint: sha256(nextContent),
    savedAt: now,
    historyCount: next.history.length,
  }
  return { kind: 'commit', next, result: record }
}

function validCommitRecord(
  raw: unknown,
  proposal: SelectionPatchProposal,
  mutationId: string,
): raw is SelectionCommitRecord {
  if (!isRecord(raw)) return false
  if (raw.mutationId !== mutationId || raw.proposalId !== proposal.proposalId) return false
  if (!isRecord(raw.target) || !sameTarget(raw.target as unknown as SelectionTarget, proposal.capture.target)) return false
  if (raw.draftId !== proposal.capture.draftId || raw.field !== SELECTION_FIELD) return false
  if (raw.previousRevision !== proposal.capture.revision) return false
  if (raw.revision !== proposal.capture.revision + 1 || raw.versionRevision !== raw.revision) return false
  if (!isNonEmptyString(raw.versionId) || typeof raw.content !== 'string') return false
  if (raw.contentFingerprint !== sha256(raw.content)) return false
  if (!Number.isInteger(raw.savedAt) || !Number.isInteger(raw.historyCount)) return false
  return true
}

function snapshotMatchesRecord(
  snapshot: SelectionDocumentSnapshot,
  record: SelectionCommitRecord,
  applied: boolean,
): boolean {
  if (!sameTarget(snapshot.target, record.target)) return false
  if (applied) {
    if (snapshot.revision !== record.revision || snapshot.draft.id !== record.draftId) return false
    if (snapshot.draft.data[SELECTION_FIELD] !== record.content) return false
    if (snapshot.history.length !== record.historyCount) return false
    const top = snapshot.history[0]
    return !!top && top.id === record.versionId && top.revision === record.revision &&
      top.data[SELECTION_FIELD] === record.content
  }
  // A replay returns the original result; verify that its version evidence is
  // still present even when a later write has advanced the draft revision.
  return snapshot.history.some((version) => version.id === record.versionId &&
    version.revision === record.revision && version.data[SELECTION_FIELD] === record.content)
}

/** Step 1: snapshot the exact saved draft and selection before focus leaves. */
export async function captureSelection(
  input: CaptureSelectionInput,
  deps: SelectionPatchDeps,
): Promise<CaptureSelectionResult> {
  if (!isRecord(input)) return failure('INVALID_INPUT', '选区捕获请求必须是对象')
  const parsedTarget = parseTarget(input.target)
  if (!parsedTarget.ok) return parsedTarget
  const target = parsedTarget.target
  if (input.field !== SELECTION_FIELD) return failure('INVALID_INPUT', '选区字段必须是 content')
  const editor = editorFailure(input.editor)
  if (editor) return editor
  if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) {
    return failure('INVALID_INPUT', '草稿修订必须是非负整数')
  }
  if (!isRecord(input.selection)) return failure('INVALID_INPUT', '选区必须是对象')
  const { start, end, selectedText } = input.selection
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    return failure('INVALID_INPUT', '选区起止必须是整数')
  }
  if (start < 0 || end < start) return failure('SELECTION_OUT_OF_RANGE', '选区起止范围无效')
  if (start === end) return failure('EMPTY_SELECTION', '请先选中一段文字再改稿')
  if (!isNonEmptyString(selectedText) || !isNonEmptyString(input.fullTextFingerprint)) {
    return failure('INVALID_INPUT', '选区缺少选中文字或全文指纹')
  }
  const access = await verifyAccess(deps, target, SELECTION_FIELD)
  if (!access.ok) return access
  const read = await readSnapshot(deps, target)
  if (!read.ok) return read
  const snapshot = read.snapshot
  if (!snapshot) return failure('DOCUMENT_NOT_FOUND', '未找到对应作品草稿')
  if (!sameTarget(snapshot.target, target)) {
    return failure('BINDING_MISMATCH', '作品绑定与草稿存储不一致')
  }
  if (snapshot.revision !== input.expectedRevision) {
    return failure('REVISION_CONFLICT', '草稿已被其他页面或窗口更新，请先读取最新版本')
  }
  const content = snapshot.draft.data[SELECTION_FIELD]
  if (typeof content !== 'string') return failure('DOCUMENT_INVALID', '草稿缺少可改写的正文字段')
  if (end > content.length) return failure('SELECTION_OUT_OF_RANGE', '选区范围超出当前正文')
  if (sha256(content) !== input.fullTextFingerprint) {
    return failure('UNSAVED_CHANGES', '本地正文与已保存草稿不一致，请先保存或放弃未保存修改')
  }
  const actual = content.slice(start, end)
  if (actual !== selectedText) {
    return failure('SELECTION_MISMATCH', '选中文字与草稿中的选区不一致')
  }
  const base: Omit<SelectionCapture, 'captureId'> = {
    target,
    draftId: snapshot.draft.id,
    revision: snapshot.revision,
    field: SELECTION_FIELD,
    start,
    end,
    selectedText: actual,
    fullTextFingerprint: sha256(content),
    bindingVersion: access.bindingVersion,
  }
  return { ok: true, capture: { captureId: captureIdFor(base), ...base } }
}

/** Step 2: validate a candidate fragment and build a preview without saving. */
export async function proposeSelectionPatch(
  input: ProposeSelectionPatchInput,
  deps: SelectionPatchDeps,
): Promise<ProposeSelectionPatchResult> {
  if (!isRecord(input)) return failure('INVALID_INPUT', '改稿提议请求必须是对象')
  const parsedCapture = parseCapture(input.capture)
  if (!parsedCapture.ok) return parsedCapture
  const capture = parsedCapture.capture
  if (input.actionId !== SELECTION_REWRITE_ACTION || input.targetItemId !== SELECTION_FIELD ||
      input.targetText !== capture.selectedText) {
    return failure('TARGET_MISMATCH', '改稿目标必须是正文 content，且 targetText 仅等于选中段')
  }
  const access = await verifyAccess(deps, capture.target, SELECTION_FIELD)
  if (!access.ok) return access
  if (access.bindingVersion !== capture.bindingVersion) {
    return failure('BINDING_STALE', '权限或作品绑定已变化，请重新选择并确认')
  }
  const read = await readSnapshot(deps, capture.target)
  if (!read.ok) return read
  const snapshot = read.snapshot
  if (!snapshot) return failure('DOCUMENT_NOT_FOUND', '未找到对应作品草稿')
  const checked = checkCaptureCurrent(capture, snapshot)
  if (!checked.ok) return checked.failure
  const scopeFailure = candidateScopeFailure(capture, input.candidate, checked.content)
  if (scopeFailure) return scopeFailure
  const candidate = input.candidate
  const diff = textDiff(capture.selectedText, candidate)
  return {
    ok: true,
    proposal: {
      proposalId: proposalIdFor(capture, candidate, diff),
      capture,
      candidate,
      oldSegment: capture.selectedText,
      newSegment: candidate,
      diff,
      status: 'candidate',
      saved: false,
    },
  }
}

/** Step 3: explicit confirmation, atomic host-side construction and readback. */
export async function commitSelectionPatch(
  input: CommitSelectionPatchInput,
  deps: SelectionPatchDeps,
): Promise<CommitSelectionPatchResult> {
  if (!isRecord(input)) return failure('INVALID_INPUT', '改稿提交请求必须是对象')
  if (input.confirmed !== true) {
    return failure('CONFIRMATION_REQUIRED', '改稿尚未得到用户明确确认，未执行写入')
  }
  const parsedMutation = parseMutationId(input.mutationId)
  if (!parsedMutation.ok) return parsedMutation
  const mutationId = parsedMutation.mutationId
  const editor = editorFailure(input.editor)
  if (editor) return editor
  const validated = validateProposal(input.proposal)
  if (!validated.ok) return validated
  const proposal = validated.proposal
  const capture = proposal.capture
  const target = capture.target
  const access = await verifyAccess(deps, target, capture.field)
  if (!access.ok) return access
  if (access.bindingVersion !== capture.bindingVersion) {
    return failure('BINDING_STALE', '权限或作品绑定已变化，请重新选择并确认')
  }
  const now = clockNow(deps)
  const requestFingerprint = sha256(JSON.stringify([
    targetKey(target), capture.captureId, proposal.proposalId, capture.revision,
    capture.start, capture.end, capture.selectedText, capture.fullTextFingerprint,
    capture.bindingVersion, proposal.candidate,
  ]))
  let outcome: SelectionStoreOutcome<SelectionCommitRecord>
  let constructedContent: string | null = null
  let constructedProposalId: string | null = null
  try {
    outcome = await deps.store.mutate<SelectionCommitRecord>(
      target,
      mutationId,
      requestFingerprint,
      (current) => {
        const mutation = applySelectionCommit(current, proposal, capture, mutationId, now)
        if (mutation.kind === 'commit') {
          constructedContent = mutation.result.content
          constructedProposalId = mutation.result.proposalId
        }
        return mutation
      },
    )
  } catch {
    return failure('STORE_UNAVAILABLE', '创作草稿暂时无法写入，保存结果待核对，请勿重复生成', {
      pendingVerification: true,
      details: { mutationId },
    })
  }
  if (!outcome || (outcome.status !== 'applied' && outcome.status !== 'replayed' && outcome.status !== 'rejected')) {
    return failure('STORE_UNAVAILABLE', '创作草稿存储返回未知结果，保存结果待核对', {
      pendingVerification: true,
      details: { mutationId },
    })
  }
  if (outcome.status === 'rejected') {
    const error: unknown = outcome.error
    if (!isRecord(error) || error.ok !== false || error.saved !== false
      || typeof error.code !== 'string' || typeof error.message !== 'string') {
      return failure('STORE_UNAVAILABLE', '创作草稿存储返回无效的拒绝结果，保存结果待核对', {
        pendingVerification: true,
        details: { mutationId },
      })
    }
    return error as unknown as SelectionPatchFailure
  }
  const applied = outcome.status === 'applied'
  if (applied && (constructedContent === null || constructedProposalId !== proposal.proposalId
    || outcome.result?.content !== constructedContent)) {
    return failure('READBACK_MISMATCH', '写入回执内容与本次确认的改写结果不一致，保存结果待核对', {
      pendingVerification: true,
      details: { mutationId },
    })
  }
  if (!validCommitRecord(outcome.result, proposal, mutationId)) {
    return failure('READBACK_MISMATCH', '写入回执与提议不一致，保存结果待核对', {
      pendingVerification: true,
      details: { mutationId },
    })
  }
  const record = outcome.result
  let readback: SelectionDocumentSnapshot | null
  try {
    readback = await deps.store.read(target)
  } catch {
    return failure('READBACK_FAILED', '写入后无法回读核对，保存结果待核对，请先查询原请求', {
      pendingVerification: true,
      details: { mutationId },
    })
  }
  if (!readback || !validSnapshotShape(readback) || !snapshotMatchesRecord(readback, record, applied)) {
    return failure('READBACK_MISMATCH', '写入后回读与预期不一致，保存结果待核对，请先查询原请求', {
      pendingVerification: true,
      details: { mutationId },
    })
  }
  return {
    ok: true,
    status: applied ? 'saved' : 'replayed',
    saved: true,
    replayed: !applied,
    mutationId: record.mutationId,
    target: record.target,
    proposalId: record.proposalId,
    draftId: record.draftId,
    field: record.field,
    previousRevision: record.previousRevision,
    revision: record.revision,
    versionId: record.versionId,
    versionRevision: record.versionRevision,
    content: record.content,
    contentFingerprint: record.contentFingerprint,
    savedAt: record.savedAt,
    historyCount: record.historyCount,
  }
}
