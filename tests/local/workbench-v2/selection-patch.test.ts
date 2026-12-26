import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import {
  captureSelection,
  commitSelectionPatch,
  fingerprintSelectionText,
  proposeSelectionPatch,
  SELECTION_MAX_CANDIDATE_LENGTH,
  SELECTION_MAX_HISTORY,
  type CaptureSelectionInput,
  type CaptureSelectionResult,
  type CommitSelectionPatchInput,
  type CommitSelectionPatchResult,
  type ProposeSelectionPatchInput,
  type ProposeSelectionPatchResult,
  type SelectionAccessDecision,
  type SelectionAccessVerifier,
  type SelectionCapture,
  type SelectionDocumentSnapshot,
  type SelectionDocumentStore,
  type SelectionField,
  type SelectionMutation,
  type SelectionPatchDeps,
  type SelectionPatchFailure,
  type SelectionPatchProposal,
  type SelectionStoreOutcome,
  type SelectionTarget,
  type SelectionTextDiff,
  type SelectionVersion,
} from '../../../server/workbench-v2/selection-patch.ts'

// All identities, text and permissions below are synthetic. The document store
// and permission verifier are injected in memory; no real service, profile,
// model, browser or file is touched by this test.

const SPACE = 'space-north'
const PROJECT = 'prj-alpha'
const DOCUMENT = 'doc-wechat-1'
const DRAFT = 'draft-wechat-1'
const ORIGINAL_CONTENT = '开场\n\n原段\n\n结尾'
const CANDIDATE = '杯盖可拆洗。'
const NEXT_CONTENT = '开场\n\n杯盖可拆洗。\n\n结尾'
const NOW = 2000

const TARGET: SelectionTarget = Object.freeze({
  spaceId: SPACE,
  projectId: PROJECT,
  pageId: 'wechat-article',
  documentId: DOCUMENT,
})

function clone<T>(value: T): T {
  return structuredClone(value)
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const key of Object.keys(value as object)) deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

function keyOf(target: SelectionTarget): string {
  return JSON.stringify([target.spaceId, target.projectId, target.pageId, target.documentId])
}

function makeDoc(options: {
  content?: string
  revision?: number
  draftId?: string
  historyCount?: number
  target?: SelectionTarget
} = {}): SelectionDocumentSnapshot {
  const content = options.content ?? ORIGINAL_CONTENT
  const revision = options.revision ?? 1
  const draftId = options.draftId ?? DRAFT
  const historyCount = options.historyCount ?? 1
  const data = {
    title: '首发稿',
    content,
    author: '合成作者',
    tags: ['合成'],
    settings: { theme: 'light', cover: null },
  }
  const history: SelectionVersion[] = Array.from({ length: historyCount }, (_, index) => {
    const number = historyCount - index
    return {
      id: `sv-v${number}`,
      title: '首发稿',
      summary: `第 ${number} 版`,
      revision: Math.max(1, revision - index),
      savedAt: 1000 - index,
      updatedAt: 1000 - index,
      data: { ...data },
      source: { kind: 'manual' },
    }
  })
  return {
    target: options.target ?? TARGET,
    revision,
    draft: { id: draftId, title: '首发稿', summary: '第 1 版', updatedAt: 1000, data },
    history,
  }
}

interface RequestRow {
  readonly fingerprint: string
  readonly result: unknown
}

class MemorySelectionStore implements SelectionDocumentStore {
  readonly docs = new Map<string, SelectionDocumentSnapshot>()
  readonly requests = new Map<string, RequestRow>()
  reads = 0
  mutations = 0
  writes = 0
  failReads = false
  failMutations = false
  corruptAfterWrite: ((snapshot: SelectionDocumentSnapshot) => SelectionDocumentSnapshot) | null = null

  constructor(initial: readonly SelectionDocumentSnapshot[]) {
    for (const doc of initial) this.docs.set(keyOf(doc.target), deepFreeze(clone(doc)))
  }

  async read(target: SelectionTarget): Promise<SelectionDocumentSnapshot | null> {
    this.reads += 1
    if (this.failReads) throw new Error('synthetic read failure')
    const doc = this.docs.get(keyOf(target))
    return doc ? clone(doc) : null
  }

  async mutate<T>(
    target: SelectionTarget,
    mutationId: string,
    fingerprint: string,
    apply: (current: SelectionDocumentSnapshot | null) => SelectionMutation<T>,
  ): Promise<SelectionStoreOutcome<T>> {
    this.mutations += 1
    if (this.failMutations) throw new Error('synthetic write failure')
    const key = keyOf(target)
    const requestKey = `${key}\u0000${mutationId}`
    const prior = this.requests.get(requestKey)
    if (prior) {
      if (prior.fingerprint !== fingerprint) {
        return {
          status: 'rejected',
          error: {
            ok: false, saved: false, code: 'REQUEST_CONFLICT',
            message: '同一变更标识对应了不同内容',
          },
        }
      }
      return { status: 'replayed', result: clone(prior.result) as T, snapshot: clone(this.docs.get(key)!) }
    }
    const current = this.docs.has(key) ? deepFreeze(clone(this.docs.get(key)!)) : null
    const plan = apply(current)
    if (plan.kind === 'reject') return { status: 'rejected', error: plan.error }
    let next = clone(plan.next)
    if (this.corruptAfterWrite) next = this.corruptAfterWrite(clone(next))
    this.docs.set(key, next)
    this.requests.set(requestKey, { fingerprint, result: clone(plan.result) })
    this.writes += 1
    return { status: 'applied', result: clone(plan.result), snapshot: clone(next) }
  }

  /** Test-only competing writer; not counted as a selection-patch write. */
  put(doc: SelectionDocumentSnapshot): void {
    this.docs.set(keyOf(doc.target), deepFreeze(clone(doc)))
  }

  putAt(keyTarget: SelectionTarget, doc: SelectionDocumentSnapshot): void {
    this.docs.set(keyOf(keyTarget), deepFreeze(clone(doc)))
  }

  remove(target: SelectionTarget): void {
    this.docs.delete(keyOf(target))
  }

  snapshotOf(target: SelectionTarget = TARGET): SelectionDocumentSnapshot {
    return clone(this.docs.get(keyOf(target))!)
  }
}

class MemoryAccess implements SelectionAccessVerifier {
  allowed = true
  bindingVersion = 7
  reason: string | undefined
  fail = false
  calls = 0

  async verify(): Promise<SelectionAccessDecision> {
    this.calls += 1
    if (this.fail) throw new Error('synthetic verifier failure')
    return {
      allowed: this.allowed,
      bindingVersion: this.bindingVersion,
      ...(this.reason ? { reason: this.reason } : {}),
    }
  }
}

interface Env {
  readonly store: MemorySelectionStore
  readonly access: MemoryAccess
  readonly deps: SelectionPatchDeps
}

function setup(doc: SelectionDocumentSnapshot = makeDoc()): Env {
  const store = new MemorySelectionStore([doc])
  const access = new MemoryAccess()
  return { store, access, deps: { store, access, now: () => NOW } }
}

function failureOf(result: CaptureSelectionResult | ProposeSelectionPatchResult | CommitSelectionPatchResult): SelectionPatchFailure {
  if (result.ok) assert.fail('expected a rejected result')
  return result
}

function expectCode(
  result: CaptureSelectionResult | ProposeSelectionPatchResult | CommitSelectionPatchResult,
  code: SelectionPatchFailure['code'],
): SelectionPatchFailure {
  const failed = failureOf(result)
  assert.equal(failed.code, code)
  assert.equal(failed.saved, false)
  return failed
}

function captureInput(env: Env, overrides: Partial<CaptureSelectionInput> = {}): CaptureSelectionInput {
  const doc = env.store.snapshotOf()
  const content = String(doc.draft.data.content)
  const start = content.indexOf('原段')
  return {
    target: TARGET,
    field: 'content',
    expectedRevision: doc.revision,
    selection: { start, end: start + '原段'.length, selectedText: '原段' },
    fullTextFingerprint: fingerprintSelectionText(content),
    editor: { composing: false, dirty: false, saveQueue: 'idle' },
    ...overrides,
  }
}

async function captureOk(env: Env, overrides: Partial<CaptureSelectionInput> = {}): Promise<SelectionCapture> {
  const result = await captureSelection(captureInput(env, overrides), env.deps)
  if (!result.ok) assert.fail(`capture failed: ${result.code} ${result.message}`)
  return result.capture
}

function proposeInput(
  capture: SelectionCapture,
  overrides: Partial<ProposeSelectionPatchInput> = {},
): ProposeSelectionPatchInput {
  return {
    capture,
    candidate: CANDIDATE,
    actionId: 'wechat-article:rewrite',
    targetItemId: 'content',
    targetText: capture.selectedText,
    ...overrides,
  }
}

async function proposeOk(
  env: Env,
  capture: SelectionCapture,
  overrides: Partial<ProposeSelectionPatchInput> = {},
): Promise<SelectionPatchProposal> {
  const result = await proposeSelectionPatch(proposeInput(capture, overrides), env.deps)
  if (!result.ok) assert.fail(`proposal failed: ${result.code} ${result.message}`)
  return result.proposal
}

function commitInput(
  proposal: SelectionPatchProposal,
  mutationId = 'mut-1',
  overrides: Partial<CommitSelectionPatchInput> = {},
): CommitSelectionPatchInput {
  return {
    proposal,
    mutationId,
    confirmed: true,
    editor: { composing: false, dirty: false, saveQueue: 'idle' },
    ...overrides,
  }
}

async function commitOk(
  env: Env,
  input: CommitSelectionPatchInput,
): Promise<Extract<CommitSelectionPatchResult, { ok: true }>> {
  const result = await commitSelectionPatch(input, env.deps)
  if (!result.ok) assert.fail(`commit failed: ${result.code} ${result.message}`)
  return result
}

function recomputeCaptureId(capture: SelectionCapture): string {
  const { target } = capture
  return sha256(JSON.stringify([
    target.spaceId, target.projectId, target.pageId, target.documentId,
    capture.draftId, capture.revision, capture.field, capture.start, capture.end,
    capture.selectedText, capture.fullTextFingerprint, capture.bindingVersion,
  ]))
}

function recomputeDiff(oldSegment: string, newSegment: string): SelectionTextDiff {
  let prefix = 0
  while (prefix < Math.min(oldSegment.length, newSegment.length) &&
    oldSegment.charCodeAt(prefix) === newSegment.charCodeAt(prefix)) prefix += 1
  let suffix = 0
  while (suffix < oldSegment.length - prefix && suffix < newSegment.length - prefix &&
    oldSegment.charCodeAt(oldSegment.length - 1 - suffix) ===
      newSegment.charCodeAt(newSegment.length - 1 - suffix)) suffix += 1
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

function forgeProposal(capture: SelectionCapture, candidate: string): SelectionPatchProposal {
  const diff = recomputeDiff(capture.selectedText, candidate)
  const proposalId = sha256(JSON.stringify([
    capture.captureId, candidate, diff.kind, diff.oldSegment, diff.newSegment,
    diff.commonPrefixLength, diff.commonSuffixLength, diff.removed, diff.inserted,
  ]))
  return {
    proposalId,
    capture,
    candidate,
    oldSegment: capture.selectedText,
    newSegment: candidate,
    diff,
    status: 'candidate',
    saved: false,
  }
}

test('capture records target, draft identity, content field, revision, selection, fingerprint and binding', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const start = ORIGINAL_CONTENT.indexOf('原段')
  assert.deepEqual(capture.target, TARGET)
  assert.equal(capture.draftId, DRAFT)
  assert.equal(capture.revision, 1)
  assert.equal(capture.field, 'content')
  assert.equal(capture.start, start)
  assert.equal(capture.end, start + 2)
  assert.equal(capture.selectedText, '原段')
  assert.equal(capture.fullTextFingerprint, fingerprintSelectionText(ORIGINAL_CONTENT))
  assert.equal(capture.bindingVersion, 7)
  assert.match(capture.captureId, /^[a-f0-9]{64}$/)
  assert.equal(env.store.mutations, 0)
  assert.equal(env.store.writes, 0)
  assert.equal(env.store.snapshotOf().revision, 1)
})

test('capture rejects IME composing, dirty editor and an unstable save queue before touching storage', async () => {
  const env = setup()
  const cases: Array<[Partial<CaptureSelectionInput>['editor'], SelectionPatchFailure['code']]> = [
    [{ composing: true, dirty: false, saveQueue: 'idle' }, 'IME_COMPOSING'],
    [{ composing: false, dirty: true, saveQueue: 'idle' }, 'UNSAVED_CHANGES'],
    [{ composing: false, dirty: false, saveQueue: 'pending' }, 'SAVE_QUEUE_UNSTABLE'],
    [{ composing: false, dirty: false, saveQueue: 'error' }, 'SAVE_QUEUE_UNSTABLE'],
  ]
  for (const [editor, code] of cases) {
    expectCode(await captureSelection(captureInput(env, { editor: editor! }), env.deps), code)
  }
  expectCode(await captureSelection(captureInput(env, {
    editor: { composing: false, dirty: false, saveQueue: 'unknown' as 'idle' },
  }), env.deps), 'INVALID_INPUT')
  assert.equal(env.store.reads, 0)
  assert.equal(env.store.mutations, 0)
  assert.equal(env.store.writes, 0)
})

test('capture rejects empty, inverted, non-integer and out-of-range selections', async () => {
  const env = setup()
  const base = captureInput(env)
  const start = base.selection.start
  expectCode(await captureSelection({
    ...base, selection: { start, end: start, selectedText: '' },
  }, env.deps), 'EMPTY_SELECTION')
  expectCode(await captureSelection({
    ...base, selection: { start: -1, end: 1, selectedText: '开' },
  }, env.deps), 'SELECTION_OUT_OF_RANGE')
  expectCode(await captureSelection({
    ...base, selection: { start: 3, end: 2, selectedText: '段' },
  }, env.deps), 'SELECTION_OUT_OF_RANGE')
  expectCode(await captureSelection({
    ...base, selection: { start: 0, end: 9999, selectedText: '原段' },
  }, env.deps), 'SELECTION_OUT_OF_RANGE')
  expectCode(await captureSelection({
    ...base, selection: { start: 1.5, end: 2, selectedText: '段' },
  }, env.deps), 'INVALID_INPUT')
  assert.equal(env.store.mutations, 0)
  assert.equal(env.store.writes, 0)
})

test('capture rejects mismatched selected text, local unsaved content, stale revision and invalid targets', async () => {
  const env = setup()
  const base = captureInput(env)
  expectCode(await captureSelection({
    ...base, selection: { ...base.selection, selectedText: '别的段' },
  }, env.deps), 'SELECTION_MISMATCH')
  expectCode(await captureSelection({
    ...base, fullTextFingerprint: fingerprintSelectionText('本地尚未保存的正文'),
  }, env.deps), 'UNSAVED_CHANGES')
  expectCode(await captureSelection({ ...base, expectedRevision: 2 }, env.deps), 'REVISION_CONFLICT')
  expectCode(await captureSelection({ ...base, field: 'title' as SelectionField }, env.deps), 'INVALID_INPUT')
  expectCode(await captureSelection({
    ...base, target: { ...TARGET, pageId: 'titles' as 'wechat-article' },
  }, env.deps), 'INVALID_INPUT')
  expectCode(await captureSelection({
    ...base, target: { ...TARGET, documentId: 'doc-missing' },
  }, env.deps), 'DOCUMENT_NOT_FOUND')
  assert.equal(env.store.mutations, 0)
  assert.equal(env.store.writes, 0)

  const mismatch = setup()
  mismatch.store.putAt(TARGET, makeDoc({ target: { ...TARGET, projectId: 'prj-other' } }))
  expectCode(await captureSelection(captureInput(mismatch), mismatch.deps), 'BINDING_MISMATCH')
})

test('capture rejects denied, unavailable and invalid permission binding results', async () => {
  const denied = setup()
  denied.access.allowed = false
  denied.access.reason = '已撤权'
  const deniedFailure = expectCode(await captureSelection(captureInput(denied), denied.deps), 'PERMISSION_DENIED')
  assert.match(deniedFailure.message, /已撤权/)
  assert.equal(denied.store.reads, 0)

  const unavailable = setup()
  unavailable.access.fail = true
  expectCode(await captureSelection(captureInput(unavailable), unavailable.deps), 'ACCESS_UNAVAILABLE')

  const invalid = setup()
  invalid.access.bindingVersion = -1
  expectCode(await captureSelection(captureInput(invalid), invalid.deps), 'BINDING_INVALID')
})

test('propose returns old segment, new segment, diff and candidate without saving', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const before = env.store.snapshotOf()
  const result = await proposeSelectionPatch(proposeInput(capture), env.deps)
  if (!result.ok) assert.fail(result.message)
  const proposal = result.proposal
  assert.equal(proposal.oldSegment, '原段')
  assert.equal(proposal.newSegment, CANDIDATE)
  assert.equal(proposal.candidate, CANDIDATE)
  assert.deepEqual(proposal.diff, {
    kind: 'replace',
    oldSegment: '原段',
    newSegment: CANDIDATE,
    commonPrefixLength: 0,
    commonSuffixLength: 0,
    removed: '原段',
    inserted: CANDIDATE,
  })
  assert.equal(proposal.status, 'candidate')
  assert.equal(proposal.saved, false)
  assert.match(proposal.proposalId, /^[a-f0-9]{64}$/)
  assert.equal(proposal.capture.captureId, capture.captureId)
  assert.equal(env.store.writes, 0)
  assert.equal(env.store.mutations, 0)
  assert.deepEqual(env.store.snapshotOf(), before)
})

test('propose checks target and range, and rejects whole-article, empty and unchanged candidates', async () => {
  const env = setup()
  const capture = await captureOk(env)
  expectCode(await proposeSelectionPatch(proposeInput(capture, { actionId: 'wechat-article:generate' }), env.deps), 'TARGET_MISMATCH')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { targetItemId: 'title' }), env.deps), 'TARGET_MISMATCH')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { targetText: ORIGINAL_CONTENT }), env.deps), 'TARGET_MISMATCH')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { candidate: ORIGINAL_CONTENT }), env.deps), 'FULL_DOCUMENT_CANDIDATE')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { candidate: NEXT_CONTENT }), env.deps), 'FULL_DOCUMENT_CANDIDATE')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { candidate: '' }), env.deps), 'INVALID_CANDIDATE')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { candidate: ' \n\t ' }), env.deps), 'INVALID_CANDIDATE')
  expectCode(await proposeSelectionPatch(proposeInput(capture, {
    candidate: '字'.repeat(SELECTION_MAX_CANDIDATE_LENGTH + 1),
  }), env.deps), 'INVALID_CANDIDATE')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { candidate: '原段' }), env.deps), 'NO_CHANGE')
  expectCode(await proposeSelectionPatch(proposeInput(capture, { candidate: '原段。' }), env.deps), 'NO_CHANGE')
  assert.equal(env.store.writes, 0)
  assert.equal(env.store.mutations, 0)
  assert.equal(env.store.snapshotOf().revision, 1)
})

test('propose rejects stale captures, changed originals, revoked permission and stale binding', async () => {
  const stale = setup()
  const staleCapture = await captureOk(stale)
  stale.store.put(makeDoc({ revision: 2, content: '开场\n\n另一窗已保存\n\n结尾' }))
  expectCode(await proposeSelectionPatch(proposeInput(staleCapture), stale.deps), 'REVISION_CONFLICT')

  const changed = setup()
  const changedCapture = await captureOk(changed)
  changed.store.put(makeDoc({ content: '开场\n\n别段\n\n结尾' }))
  expectCode(await proposeSelectionPatch(proposeInput(changedCapture), changed.deps), 'CONTENT_MISMATCH')

  const revoked = setup()
  const revokedCapture = await captureOk(revoked)
  revoked.access.allowed = false
  expectCode(await proposeSelectionPatch(proposeInput(revokedCapture), revoked.deps), 'PERMISSION_DENIED')

  const rebound = setup()
  const reboundCapture = await captureOk(rebound)
  rebound.access.bindingVersion = 8
  expectCode(await proposeSelectionPatch(proposeInput(reboundCapture), rebound.deps), 'BINDING_STALE')

  for (const env of [stale, changed, revoked, rebound]) {
    assert.equal(env.store.mutations, 0)
    assert.equal(env.store.writes, 0)
  }
})

test('propose diff keeps common prefix and suffix inside the replaced segment', async () => {
  const env = setup(makeDoc({ content: 'ABC123ABC' }))
  const start = 0
  const end = 'ABC123ABC'.length
  const capture = await captureOk(env, {
    selection: { start, end, selectedText: 'ABC123ABC' },
  })
  const proposal = await proposeOk(env, capture, { candidate: 'ABC456ABC' })
  assert.deepEqual(proposal.diff, {
    kind: 'replace',
    oldSegment: 'ABC123ABC',
    newSegment: 'ABC456ABC',
    commonPrefixLength: 3,
    commonSuffixLength: 3,
    removed: '123',
    inserted: '456',
  })
  assert.equal(env.store.writes, 0)
})

test('commit requires explicit confirmation and a settled editor before any write', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const proposal = await proposeOk(env, capture)
  expectCode(await commitSelectionPatch(commitInput(proposal, 'mut-1', { confirmed: false }), env.deps), 'CONFIRMATION_REQUIRED')
  expectCode(await commitSelectionPatch(commitInput(proposal, 'mut-1', { confirmed: 'true' as unknown as boolean }), env.deps), 'CONFIRMATION_REQUIRED')
  expectCode(await commitSelectionPatch(commitInput(proposal, 'mut-1', { editor: { composing: true, dirty: false, saveQueue: 'idle' } }), env.deps), 'IME_COMPOSING')
  expectCode(await commitSelectionPatch(commitInput(proposal, 'mut-1', { editor: { composing: false, dirty: true, saveQueue: 'idle' } }), env.deps), 'UNSAVED_CHANGES')
  expectCode(await commitSelectionPatch(commitInput(proposal, 'mut-1', { editor: { composing: false, dirty: false, saveQueue: 'pending' } }), env.deps), 'SAVE_QUEUE_UNSTABLE')
  expectCode(await commitSelectionPatch(commitInput(proposal, '  '), env.deps), 'INVALID_INPUT')
  assert.equal(env.store.mutations, 0)
  assert.equal(env.store.writes, 0)
  assert.equal(env.store.snapshotOf().revision, 1)
  assert.equal(env.store.snapshotOf().draft.data.content, ORIGINAL_CONTENT)
})

test('commit builds prefix + candidate + suffix, bumps the draft and appends V2 while preserving other fields', async () => {
  const env = setup()
  const before = env.store.snapshotOf()
  const capture = await captureOk(env)
  const proposal = deepFreeze(await proposeOk(env, capture))
  const result = await commitOk(env, commitInput(proposal))
  assert.equal(result.status, 'saved')
  assert.equal(result.replayed, false)
  assert.equal(result.saved, true)
  assert.equal(result.mutationId, 'mut-1')
  assert.equal(result.proposalId, proposal.proposalId)
  assert.equal(result.draftId, DRAFT)
  assert.equal(result.field, 'content')
  assert.equal(result.previousRevision, 1)
  assert.equal(result.revision, 2)
  assert.equal(result.versionRevision, 2)
  assert.equal(result.content, NEXT_CONTENT)
  assert.equal(result.contentFingerprint, fingerprintSelectionText(NEXT_CONTENT))
  assert.equal(result.savedAt, NOW)
  assert.equal(result.historyCount, 2)
  assert.match(result.versionId, /^sv-/)
  assert.equal(proposal.saved, false)

  const after = env.store.snapshotOf()
  assert.equal(after.revision, 2)
  assert.equal(after.draft.id, before.draft.id)
  assert.equal(after.draft.title, before.draft.title)
  assert.equal(after.draft.summary, before.draft.summary)
  assert.equal(after.draft.updatedAt, NOW)
  assert.equal(after.draft.data.content, NEXT_CONTENT)
  assert.equal(after.draft.data.title, before.draft.data.title)
  assert.deepEqual(after.draft.data.tags, before.draft.data.tags)
  assert.deepEqual(after.draft.data.settings, before.draft.data.settings)
  assert.equal(after.draft.data.author, before.draft.data.author)

  assert.equal(after.history.length, 2)
  const v2 = after.history[0]
  assert.equal(v2.id, result.versionId)
  assert.equal(v2.revision, 2)
  assert.equal(v2.savedAt, NOW)
  assert.equal(v2.updatedAt, NOW)
  assert.equal(v2.data.content, NEXT_CONTENT)
  assert.equal(v2.data.title, before.draft.data.title)
  assert.deepEqual(v2.data.settings, before.draft.data.settings)
  assert.deepEqual(v2.source, {
    kind: 'selection-patch',
    mutationId: 'mut-1',
    proposalId: proposal.proposalId,
    captureId: capture.captureId,
    baseRevision: 1,
    bindingVersion: 7,
    field: 'content',
    start: capture.start,
    end: capture.end,
  })
  assert.deepEqual(after.history[1], before.history[0])
  assert.equal(after.history[1].data.content, ORIGINAL_CONTENT)
  assert.equal(env.store.mutations, 1)
  assert.equal(env.store.writes, 1)
})

test('the same mutationId replays the original result and a double click writes only one version', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const proposal = await proposeOk(env, capture)
  const input = deepFreeze(commitInput(proposal, 'mut-double'))
  const [first, second] = await Promise.all([
    commitSelectionPatch(input, env.deps),
    commitSelectionPatch(input, env.deps),
  ])
  if (!first.ok || !second.ok) assert.fail('both calls should return the original saved result')
  const statuses = [first.status, second.status].sort()
  assert.deepEqual(statuses, ['replayed', 'saved'])
  assert.equal(first.revision, 2)
  assert.equal(second.revision, 2)
  assert.equal(first.versionId, second.versionId)
  assert.equal(first.content, NEXT_CONTENT)
  assert.equal(second.content, NEXT_CONTENT)
  assert.equal(first.contentFingerprint, second.contentFingerprint)
  assert.equal(first.savedAt, second.savedAt)
  assert.equal(second.replayed, second.status === 'replayed')
  assert.equal(env.store.mutations, 2)
  assert.equal(env.store.writes, 1)
  assert.equal(env.store.snapshotOf().revision, 2)
  assert.equal(env.store.snapshotOf().history.length, 2)
  assert.equal(env.store.snapshotOf().draft.data.content, NEXT_CONTENT)
})

test('the same mutationId with a different payload is rejected as a request conflict', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const firstProposal = await proposeOk(env, capture)
  const secondProposal = await proposeOk(env, capture, { candidate: '杯盖不可拆洗。' })
  await commitOk(env, commitInput(firstProposal, 'mut-shared'))
  expectCode(await commitSelectionPatch(commitInput(secondProposal, 'mut-shared'), env.deps), 'REQUEST_CONFLICT')
  assert.equal(env.store.writes, 1)
  assert.equal(env.store.snapshotOf().history.length, 2)
  assert.equal(env.store.snapshotOf().draft.data.content, NEXT_CONTENT)
})

test('a competing save, switched draft, changed original, revoked permission or missing document cannot report success', async () => {
  const raced = setup()
  const racedCapture = await captureOk(raced)
  const racedProposal = await proposeOk(raced, racedCapture)
  raced.store.put(makeDoc({ revision: 2, content: '开场\n\n另一窗抢先保存\n\n结尾' }))
  expectCode(await commitSelectionPatch(commitInput(racedProposal, 'mut-race'), raced.deps), 'REVISION_CONFLICT')
  assert.equal(raced.store.writes, 0)
  assert.equal(raced.store.snapshotOf().revision, 2)
  assert.equal(raced.store.snapshotOf().draft.data.content, '开场\n\n另一窗抢先保存\n\n结尾')

  const switched = setup()
  const switchedCapture = await captureOk(switched)
  const switchedProposal = await proposeOk(switched, switchedCapture)
  switched.store.put(makeDoc({ draftId: 'draft-another-work' }))
  expectCode(await commitSelectionPatch(commitInput(switchedProposal, 'mut-switch'), switched.deps), 'DOCUMENT_CHANGED')
  assert.equal(switched.store.writes, 0)

  const changed = setup()
  const changedCapture = await captureOk(changed)
  const changedProposal = await proposeOk(changed, changedCapture)
  changed.store.put(makeDoc({ content: '开场\n\n原稿被改\n\n结尾' }))
  expectCode(await commitSelectionPatch(commitInput(changedProposal, 'mut-change'), changed.deps), 'CONTENT_MISMATCH')
  assert.equal(changed.store.writes, 0)

  const revoked = setup()
  const revokedCapture = await captureOk(revoked)
  const revokedProposal = await proposeOk(revoked, revokedCapture)
  revoked.access.allowed = false
  revoked.access.reason = '权限已撤销'
  expectCode(await commitSelectionPatch(commitInput(revokedProposal, 'mut-revoke'), revoked.deps), 'PERMISSION_DENIED')
  assert.equal(revoked.store.writes, 0)

  const rebound = setup()
  const reboundCapture = await captureOk(rebound)
  const reboundProposal = await proposeOk(rebound, reboundCapture)
  rebound.access.bindingVersion = 8
  expectCode(await commitSelectionPatch(commitInput(reboundProposal, 'mut-rebind'), rebound.deps), 'BINDING_STALE')
  assert.equal(rebound.store.writes, 0)

  const offlineAccess = setup()
  const offlineCapture = await captureOk(offlineAccess)
  const offlineProposal = await proposeOk(offlineAccess, offlineCapture)
  offlineAccess.access.fail = true
  expectCode(await commitSelectionPatch(commitInput(offlineProposal, 'mut-offline-access'), offlineAccess.deps), 'ACCESS_UNAVAILABLE')
  assert.equal(offlineAccess.store.writes, 0)

  const removed = setup()
  const removedCapture = await captureOk(removed)
  const removedProposal = await proposeOk(removed, removedCapture)
  removed.store.remove(TARGET)
  expectCode(await commitSelectionPatch(commitInput(removedProposal, 'mut-removed'), removed.deps), 'DOCUMENT_NOT_FOUND')
  assert.equal(removed.store.writes, 0)
})

test('only one of two concurrent commits based on the same capture succeeds', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const proposal = await proposeOk(env, capture)
  const [a, b] = await Promise.all([
    commitSelectionPatch(commitInput(proposal, 'mut-a'), env.deps),
    commitSelectionPatch(commitInput(proposal, 'mut-b'), env.deps),
  ])
  const successes = [a, b].filter((result) => result.ok)
  const failures = [a, b].filter((result) => !result.ok)
  assert.equal(successes.length, 1)
  assert.equal(failures.length, 1)
  expectCode(failures[0], 'REVISION_CONFLICT')
  assert.equal(env.store.writes, 1)
  assert.equal(env.store.snapshotOf().revision, 2)
  assert.equal(env.store.snapshotOf().history.length, 2)
  assert.equal(env.store.snapshotOf().draft.data.content, NEXT_CONTENT)
})

test('commit rejects tampered proposals and rechecks whole-article and selection bounds inside the write', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const proposal = await proposeOk(env, capture)

  expectCode(await commitSelectionPatch(commitInput({ ...proposal, proposalId: 'tampered' }), env.deps), 'INVALID_PROPOSAL')
  expectCode(await commitSelectionPatch(commitInput({
    ...proposal, diff: { ...proposal.diff, removed: '别的' },
  }), env.deps), 'INVALID_PROPOSAL')
  expectCode(await commitSelectionPatch(commitInput({
    ...proposal, capture: { ...proposal.capture, selectedText: '别的段' },
  }), env.deps), 'INVALID_PROPOSAL')
  expectCode(await commitSelectionPatch(commitInput({
    ...proposal, status: 'saved' as 'candidate',
  }), env.deps), 'INVALID_PROPOSAL')

  const whole = forgeProposal(capture, ORIGINAL_CONTENT)
  expectCode(await commitSelectionPatch(commitInput(whole, 'mut-whole'), env.deps), 'FULL_DOCUMENT_CANDIDATE')

  const forgedBounds: SelectionCapture = { ...capture, end: ORIGINAL_CONTENT.length + 3, selectedText: '原段' }
  forgedBounds.captureId = recomputeCaptureId(forgedBounds)
  expectCode(await commitSelectionPatch(commitInput(forgeProposal(forgedBounds, CANDIDATE), 'mut-bounds'), env.deps), 'SELECTION_OUT_OF_RANGE')

  const forgedSelection: SelectionCapture = { ...capture, start: 0, end: 2, selectedText: '原段' }
  forgedSelection.captureId = recomputeCaptureId(forgedSelection)
  expectCode(await commitSelectionPatch(commitInput(forgeProposal(forgedSelection, CANDIDATE), 'mut-selection'), env.deps), 'SELECTION_MISMATCH')

  // Four tampered proposals fail before the store; the forged whole, bounds
  // and selection proposals enter the serialized write and are rejected by
  // the Host-side recheck without consuming a revision or version.
  assert.equal(env.store.mutations, 3)
  assert.equal(env.store.writes, 0)
  assert.equal(env.store.snapshotOf().revision, 1)
  assert.equal(env.store.snapshotOf().draft.data.content, ORIGINAL_CONTENT)
})

test('history limit blocks commit without writing', async () => {
  const env = setup(makeDoc({ revision: SELECTION_MAX_HISTORY, historyCount: SELECTION_MAX_HISTORY }))
  const capture = await captureOk(env)
  const proposal = await proposeOk(env, capture)
  expectCode(await commitSelectionPatch(commitInput(proposal, 'mut-limit'), env.deps), 'HISTORY_LIMIT')
  assert.equal(env.store.mutations, 1)
  assert.equal(env.store.writes, 0)
  assert.equal(env.store.snapshotOf().history.length, SELECTION_MAX_HISTORY)
  assert.equal(env.store.snapshotOf().revision, SELECTION_MAX_HISTORY)
})

test('readback failure, mismatch and storage failure never report saved', async () => {
  const readFail = setup()
  const readFailCapture = await captureOk(readFail)
  const readFailProposal = await proposeOk(readFail, readFailCapture)
  readFail.store.failReads = true
  const failedReadback = expectCode(await commitSelectionPatch(commitInput(readFailProposal, 'mut-read-fail'), readFail.deps), 'READBACK_FAILED')
  assert.equal(failedReadback.pendingVerification, true)
  assert.equal(failedReadback.saved, false)
  assert.equal(failedReadback.details?.mutationId, 'mut-read-fail')
  assert.equal(readFail.store.writes, 1)

  const mismatch = setup()
  const mismatchCapture = await captureOk(mismatch)
  const mismatchProposal = await proposeOk(mismatch, mismatchCapture)
  mismatch.store.corruptAfterWrite = (snapshot) => ({
    ...snapshot,
    draft: { ...snapshot.draft, data: { ...snapshot.draft.data, content: '被篡改的回读' } },
  })
  const badReadback = expectCode(await commitSelectionPatch(commitInput(mismatchProposal, 'mut-read-mismatch'), mismatch.deps), 'READBACK_MISMATCH')
  assert.equal(badReadback.pendingVerification, true)
  assert.equal(badReadback.saved, false)
  assert.equal(mismatch.store.writes, 1)

  const droppedVersion = setup()
  const droppedCapture = await captureOk(droppedVersion)
  const droppedProposal = await proposeOk(droppedVersion, droppedCapture)
  droppedVersion.store.corruptAfterWrite = (snapshot) => ({ ...snapshot, history: snapshot.history.slice(1) })
  expectCode(await commitSelectionPatch(commitInput(droppedProposal, 'mut-drop-version'), droppedVersion.deps), 'READBACK_MISMATCH')

  const storeFail = setup()
  const storeFailCapture = await captureOk(storeFail)
  const storeFailProposal = await proposeOk(storeFail, storeFailCapture)
  storeFail.store.failMutations = true
  const writeFailed = expectCode(await commitSelectionPatch(commitInput(storeFailProposal, 'mut-store-fail'), storeFail.deps), 'STORE_UNAVAILABLE')
  assert.equal(writeFailed.pendingVerification, true)
  assert.equal(writeFailed.saved, false)
  assert.equal(storeFail.store.writes, 0)
})

test('a replay verifies its version evidence and reports unverified when that evidence disappeared', async () => {
  const env = setup()
  const capture = await captureOk(env)
  const proposal = await proposeOk(env, capture)
  const input = commitInput(proposal, 'mut-replay-later')
  const first = await commitOk(env, input)
  const savedDoc = env.store.snapshotOf()
  const laterV3: SelectionVersion = {
    id: 'sv-v3',
    title: '首发稿',
    revision: 3,
    savedAt: 3000,
    updatedAt: 3000,
    data: { ...savedDoc.draft.data, content: '开场\n\n后续窗口保存\n\n结尾' },
    source: { kind: 'manual' },
  }
  env.store.put({
    ...savedDoc,
    revision: 3,
    draft: { ...savedDoc.draft, updatedAt: 3000, data: laterV3.data },
    history: [laterV3, ...savedDoc.history],
  })
  const replayed = await commitOk(env, input)
  assert.equal(replayed.status, 'replayed')
  assert.equal(replayed.replayed, true)
  assert.equal(replayed.revision, first.revision)
  assert.equal(replayed.versionId, first.versionId)
  assert.equal(replayed.content, NEXT_CONTENT)
  assert.equal(env.store.writes, 1)

  env.store.put({
    ...env.store.snapshotOf(),
    history: env.store.snapshotOf().history.filter((version) => version.id !== first.versionId),
  })
  expectCode(await commitSelectionPatch(input, env.deps), 'READBACK_MISMATCH')
})

test('repeated paragraphs, blank lines, punctuation, first/last boundaries and title stay intact', async () => {
  const repeated = setup(makeDoc({ content: '同文\n\n同文\n\n，标点！\n\n尾段' }))
  const repeatedContent = '同文\n\n同文\n\n，标点！\n\n尾段'
  const second = repeatedContent.indexOf('同文', 2)
  const repeatedCapture = await captureOk(repeated, {
    selection: { start: second, end: second + 2, selectedText: '同文' },
  })
  const repeatedProposal = await proposeOk(repeated, repeatedCapture, { candidate: '替换' })
  const repeatedResult = await commitOk(repeated, commitInput(repeatedProposal, 'mut-repeat'))
  assert.equal(repeatedResult.content, '同文\n\n替换\n\n，标点！\n\n尾段')
  assert.equal(repeated.store.snapshotOf().draft.data.title, '首发稿')
  assert.equal(repeated.store.snapshotOf().draft.data.content.split('同文').length - 1, 1)

  const first = setup(makeDoc({ content: '首段\n\n中段\n\n尾段' }))
  const firstCapture = await captureOk(first, {
    selection: { start: 0, end: 2, selectedText: '首段' },
  })
  const firstProposal = await proposeOk(first, firstCapture, { candidate: '新首段' })
  const firstResult = await commitOk(first, commitInput(firstProposal, 'mut-first'))
  assert.equal(firstResult.content, '新首段\n\n中段\n\n尾段')

  const last = setup(makeDoc({ content: '首段\n\n中段\n\n尾段' }))
  const lastCapture = await captureOk(last, {
    selection: { start: '首段\n\n中段\n\n尾段'.length - 2, end: '首段\n\n中段\n\n尾段'.length, selectedText: '尾段' },
  })
  const lastProposal = await proposeOk(last, lastCapture, { candidate: '新尾段' })
  const lastResult = await commitOk(last, commitInput(lastProposal, 'mut-last'))
  assert.equal(lastResult.content, '首段\n\n中段\n\n新尾段')

  const punctuation = setup(makeDoc({ content: '同文\n\n同文\n\n，标点！\n\n尾段' }))
  const markStart = repeatedContent.indexOf('，标点！')
  const punctuationCapture = await captureOk(punctuation, {
    selection: { start: markStart, end: markStart + '，标点！'.length, selectedText: '，标点！' },
  })
  const punctuationProposal = await proposeOk(punctuation, punctuationCapture, { candidate: '，改写！' })
  const punctuationResult = await commitOk(punctuation, commitInput(punctuationProposal, 'mut-punctuation'))
  assert.equal(punctuationResult.content, '同文\n\n同文\n\n，改写！\n\n尾段')
  assert.equal(punctuation.store.snapshotOf().draft.data.title, '首发稿')
})
