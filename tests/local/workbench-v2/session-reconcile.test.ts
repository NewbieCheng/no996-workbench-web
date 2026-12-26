import assert from 'node:assert/strict'
import test from 'node:test'
import {
  NO_INDEPENDENT_ORIGINAL_LABEL,
  classifyNativeObservation,
  createReconcileContext,
  createSessionReconciler,
  type NativeCreateLinkedRequest,
  type NativeRestoreResult,
  type NativeSessionObservation,
  type NativeSessionReconciler,
  type SessionBindingRef,
  type SessionReconcileStore,
  type SessionWorkRef,
  type WorkAccessDecision,
  type WorkVersionRecord,
} from '../../../server/workbench-v2/session-reconcile.ts'

const NOW = '2026-12-25T15:00:00.000Z'
const SPACE = 'space-a'
const SESSION = 'ses-1'

class MemoryStore implements SessionReconcileStore {
  readonly spaceId: string
  bindings = new Map<string, SessionBindingRef>()
  refs = new Map<string, SessionWorkRef[]>()
  versions = new Map<string, WorkVersionRecord>()
  access = new Map<string, WorkAccessDecision>()
  accessCalls: string[] = []
  versionReads: string[] = []

  constructor(spaceId = SPACE) {
    this.spaceId = spaceId
  }

  putBinding(binding: SessionBindingRef): void {
    this.bindings.set(binding.sessionId, binding)
  }

  putVersion(version: WorkVersionRecord): void {
    this.versions.set(version.versionId, version)
  }

  putRef(sessionId: string, version: WorkVersionRecord): void {
    const list = this.refs.get(sessionId) ?? []
    list.push(refOf(version))
    this.refs.set(sessionId, list)
  }

  allow(versionId: string, decision: WorkAccessDecision = { allowed: true, mode: 'read' }): void {
    this.access.set(versionId, decision)
  }

  snapshot(): string {
    return JSON.stringify({
      bindings: [...this.bindings.entries()],
      refs: [...this.refs.entries()],
      versions: [...this.versions.entries()],
    })
  }

  getSessionBinding(sessionId: string): SessionBindingRef | undefined {
    return this.bindings.get(sessionId)
  }

  listSessionWorkRefs(sessionId: string): readonly SessionWorkRef[] {
    return this.refs.get(sessionId) ?? []
  }

  getWorkVersion(_spaceId: string, versionId: string): WorkVersionRecord | undefined {
    this.versionReads.push(versionId)
    return this.versions.get(versionId)
  }

  checkWorkAccess(query: { versionId: string }): WorkAccessDecision {
    this.accessCalls.push(query.versionId)
    return this.access.get(query.versionId) ?? { allowed: false, reason: 'WORK_ACCESS_DENIED' }
  }
}

function refOf(version: WorkVersionRecord): SessionWorkRef {
  return {
    spaceId: version.spaceId,
    projectId: version.projectId,
    pageId: version.pageId,
    documentId: version.documentId,
    versionId: version.versionId,
    revision: version.revision,
  }
}

interface NativeHarness {
  observation: NativeSessionObservation | ((request: { spaceId: string; sessionId: string }) => NativeSessionObservation | Promise<NativeSessionObservation>)
  inspectCalls: { spaceId: string; sessionId: string }[]
  restoreCalls: { spaceId: string; sessionId: string }[]
  createCalls: NativeCreateLinkedRequest[]
  adapter: NativeSessionReconciler
}

function makeNative(
  initial: NativeSessionObservation | ((request: { spaceId: string; sessionId: string }) => NativeSessionObservation | Promise<NativeSessionObservation>),
): NativeHarness {
  const harness: NativeHarness = {
    observation: initial,
    inspectCalls: [],
    restoreCalls: [],
    createCalls: [],
    adapter: {} as NativeSessionReconciler,
  }
  harness.adapter.inspect = async (request) => {
    harness.inspectCalls.push(request)
    return typeof harness.observation === 'function' ? harness.observation(request) : harness.observation
  }
  return harness
}

function available(sessionId = SESSION, spaceId = SPACE): NativeSessionObservation {
  return { state: 'available', sessionId, spaceId, summary: '可用摘要' }
}

function archived(sessionId = SESSION, spaceId = SPACE): NativeSessionObservation {
  return { state: 'archived', sessionId, spaceId }
}

function deleted(sessionId = SESSION, spaceId = SPACE): NativeSessionObservation {
  return { state: 'deleted', evidence: { kind: 'tombstone', sessionId, spaceId } }
}

function seedStandard(store: MemoryStore): void {
  store.putBinding({
    spaceId: SPACE,
    sessionId: SESSION,
    use: 'project-lead',
    projectId: 'prj-a',
    pageId: 'wechat',
    documentId: 'doc-a',
    bindingVersion: 3,
    source: 'team',
    summary: '绑定摘要',
  })
  const v1: WorkVersionRecord = {
    spaceId: SPACE,
    projectId: 'prj-a',
    pageId: 'wechat',
    documentId: 'doc-a',
    versionId: 'ver-a-v1',
    revision: 1,
    title: '首发稿',
    summary: '北岸首发稿 V1',
    content: '北岸正文一',
    contentHash: 'hash-v1',
    savedAt: '2026-12-24T10:00:00.000Z',
    sourceSessionId: SESSION,
    sourceSpaceId: SPACE,
    sourceMarker: 'source:ses-1',
    status: 'active',
  }
  const v2: WorkVersionRecord = {
    ...v1,
    versionId: 'ver-a-v2',
    revision: 2,
    summary: '北岸首发稿 V2',
    content: '北岸正文二',
    contentHash: 'hash-v2',
    savedAt: '2026-12-25T09:00:00.000Z',
  }
  store.putVersion(v1)
  store.putVersion(v2)
  store.putRef(SESSION, v1)
  store.putRef(SESSION, v2)
  store.allow('ver-a-v1')
  store.allow('ver-a-v2')
}

test('classifyNativeObservation: only identity-bound tombstone or delete receipt confirms deletion', () => {
  const expected = { spaceId: SPACE, sessionId: SESSION }
  assert.equal(classifyNativeObservation(available(), expected).state, 'available')
  assert.equal(classifyNativeObservation(archived(), expected).state, 'archived')

  const tombstone = classifyNativeObservation(deleted(), expected)
  assert.equal(tombstone.state, 'deleted')
  assert.equal(tombstone.evidence?.kind, 'tombstone')
  const receipt = classifyNativeObservation({
    state: 'deleted',
    evidence: { kind: 'delete-receipt', sessionId: SESSION, spaceId: SPACE, observedAt: NOW },
  }, expected)
  assert.equal(receipt.state, 'deleted')
  assert.equal(receipt.evidence?.kind, 'delete-receipt')

  const missingEvidence = classifyNativeObservation({ state: 'deleted' }, expected)
  assert.equal(missingEvidence.state, 'unknown')
  assert.deepEqual(missingEvidence.reasons, ['DELETION_EVIDENCE_INSUFFICIENT'])
  for (const evidence of [
    { kind: 'tombstone', sessionId: 'ses-other', spaceId: SPACE },
    { kind: 'tombstone', sessionId: SESSION, spaceId: 'space-b' },
    { kind: 'guess', sessionId: SESSION, spaceId: SPACE },
  ]) {
    assert.equal(classifyNativeObservation({ state: 'deleted', evidence }, expected).state, 'unknown')
  }

  assert.deepEqual(classifyNativeObservation({ state: 'not-found' }, expected).reasons, ['NOT_FOUND_NOT_DELETION'])
  assert.deepEqual(classifyNativeObservation({ state: 'error', httpStatus: 404 }, expected).reasons, ['NOT_FOUND_NOT_DELETION'])
  assert.deepEqual(classifyNativeObservation({ state: 'list', items: [] }, expected).reasons, ['EMPTY_LIST_NOT_DELETION'])
  assert.equal(classifyNativeObservation({ state: 'list', items: [SESSION] }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'error', httpStatus: 503 }, expected).state, 'offline')
  assert.equal(classifyNativeObservation({ state: 'error', httpStatus: 403 }, expected).state, 'denied')
  assert.equal(classifyNativeObservation({ state: 'error', httpStatus: 401 }, expected).state, 'denied')

  const wrongSession = classifyNativeObservation({ state: 'available', sessionId: 'ses-impostor', spaceId: SPACE }, expected)
  assert.equal(wrongSession.state, 'unknown')
  assert.equal(wrongSession.reasons[0], 'SESSION_IDENTITY_MISMATCH')
  const wrongSpace = classifyNativeObservation({ state: 'available', sessionId: SESSION, spaceId: 'space-b' }, expected)
  assert.equal(wrongSpace.state, 'unknown')
  assert.equal(wrongSpace.reasons[0], 'SESSION_SPACE_MISMATCH')
  assert.equal(classifyNativeObservation({ state: 'available', sessionId: SESSION }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'available' }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation(null, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'bogus' }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'denied', summary: '受限摘要' }, expected).summary, null)
  assert.equal(classifyNativeObservation({ state: 'offline', summary: '缓存摘要' }, expected).summary, null)
  assert.equal(classifyNativeObservation({ state: 'available', sessionId: SESSION, spaceId: SPACE, summary: '可见摘要' }, expected).summary, '可见摘要')
})

test('available session resolves independent originals by stable ID, never by same title', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const other: WorkVersionRecord = {
    spaceId: SPACE,
    projectId: 'prj-b',
    pageId: 'wechat',
    documentId: 'doc-b',
    versionId: 'ver-b-v1',
    revision: 1,
    title: '首发稿',
    summary: '南岸同名稿',
    content: '南岸正文',
    sourceSessionId: 'ses-other',
    sourceSpaceId: SPACE,
    status: 'active',
  }
  store.putVersion(other)
  store.allow('ver-b-v1')
  const native = makeNative(available())
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
  const before = store.snapshot()

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.ok, true)
  assert.equal(report.usable, true)
  assert.equal(report.stale, false)
  assert.equal(report.state, 'available')
  assert.equal(report.code, 'SESSION_USABLE')
  assert.equal(report.verifiedNow, true)
  assert.equal(report.checkedAt, NOW)
  assert.deepEqual(report.sourceMarker, {
    kind: 'source-session',
    spaceId: SPACE,
    sessionId: SESSION,
    use: 'project-lead',
    source: 'team',
    bindingVersion: 3,
  })
  assert.deepEqual(report.works.map((work) => work.versionId), ['ver-a-v1', 'ver-a-v2'])
  assert.ok(report.works.every((work) => work.openable && work.available && work.title === '首发稿'))
  assert.equal(report.works.some((work) => work.versionId === 'ver-b-v1'), false)
  assert.equal(report.actions.canOpenSession, true)
  assert.equal(report.actions.canOpenIndependentOriginal, true)
  assert.equal(report.actions.canCreateLinkedSession, false)
  assert.equal(report.chatOnly, false)
  assert.equal(report.originalsNotice, null)
  assert.equal(report.summary, '可用摘要')

  const v1 = await reconciler.openIndependentOriginal({
    spaceId: SPACE, versionId: 'ver-a-v1', expectedRevision: 1, expectedDocumentId: 'doc-a', expectedProjectId: 'prj-a',
  })
  assert.equal(v1.ok, true)
  if (v1.ok) {
    assert.equal(v1.original.content, '北岸正文一')
    assert.equal(v1.original.contentHash, 'hash-v1')
    assert.equal(v1.original.source.sessionId, SESSION)
    assert.equal(v1.original.source.marker, 'source:ses-1')
  }
  const v2 = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v2' })
  assert.equal(v2.ok, true)
  if (v2.ok) assert.equal(v2.original.content, '北岸正文二')

  const wrongRevision = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1', expectedRevision: 2 })
  assert.equal(wrongRevision.ok, false)
  if (!wrongRevision.ok) assert.equal(wrongRevision.code, 'VERSION_MISMATCH')
  const wrongDocument = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1', expectedDocumentId: 'doc-b' })
  assert.equal(wrongDocument.ok, false)
  if (!wrongDocument.ok) assert.equal(wrongDocument.code, 'DOCUMENT_MISMATCH')
  const wrongProject = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1', expectedProjectId: 'prj-b' })
  assert.equal(wrongProject.ok, false)
  if (!wrongProject.ok) assert.equal(wrongProject.code, 'PROJECT_MISMATCH')

  const otherDraft = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-b-v1' })
  assert.equal(otherDraft.ok, true)
  if (otherDraft.ok) assert.equal(otherDraft.original.content, '南岸正文')

  await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(native.createCalls.length, 0)
  assert.equal(native.restoreCalls.length, 0)
  assert.equal(store.snapshot(), before, 'reconciliation and reading must not mutate bindings, refs or versions')
})

test('archived session restores through the supported callback and readback of the same ID', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative(archived())
  let restored = false
  native.observation = () => (restored ? available() : archived())
  native.adapter.restore = async (request): Promise<NativeRestoreResult> => {
    native.restoreCalls.push(request)
    restored = true
    return { ok: true }
  }
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
  const before = store.snapshot()

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'archived')
  assert.equal(report.actions.canRestoreSession, true)
  assert.equal(report.actions.canOpenSession, false)
  assert.equal(report.actions.canRecheck, true)

  const result = await reconciler.restoreArchived({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(result.ok, true)
  assert.equal(result.restored, true)
  assert.equal(result.code, 'SESSION_RESTORED')
  assert.equal(result.previousState, 'archived')
  assert.equal(result.readbackState, 'available')
  assert.equal(result.report.state, 'available')
  assert.equal(result.report.sessionId, SESSION)
  assert.deepEqual(native.restoreCalls, [{ spaceId: SPACE, sessionId: SESSION }])
  assert.equal(native.createCalls.length, 0)
  assert.equal(store.snapshot(), before, 'restoring must not rewrite the old binding or originals')

  const v1 = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1' })
  assert.equal(v1.ok, true)
  const v2 = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v2' })
  assert.equal(v2.ok, true)
})

test('restore is never claimed without a supported capability or same-ID readback', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative(archived())
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'archived')
  assert.equal(report.actions.canRestoreSession, false)
  const unsupported = await reconciler.restoreArchived({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(unsupported.ok, false)
  assert.equal(unsupported.code, 'RESTORE_UNSUPPORTED')
  assert.equal(unsupported.restored, false)

  let restored = false
  native.observation = () => (restored
    ? { state: 'available', sessionId: 'ses-impostor', spaceId: SPACE, summary: '同名会话摘要' }
    : archived())
  native.adapter.restore = async (request) => {
    native.restoreCalls.push(request)
    restored = true
    return { ok: true }
  }
  const mismatch = await reconciler.restoreArchived({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(mismatch.ok, false)
  assert.equal(mismatch.code, 'RESTORE_READBACK_MISMATCH')
  assert.equal(mismatch.restored, false)
  assert.equal(mismatch.report.state, 'unknown')
  assert.equal(mismatch.report.code, 'SESSION_IDENTITY_MISMATCH')
  assert.equal(mismatch.report.summary, null)
  assert.equal(JSON.stringify(mismatch.report).includes('同名会话摘要'), false)
  assert.equal(native.createCalls.length, 0)

  const notArchived = await reconciler.restoreArchived({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(notArchived.ok, false)
  assert.equal(notArchived.code, 'RESTORE_REQUIRES_ARCHIVED')
})

test('confirmed deletion preserves source markers and only explicit confirmation creates one linked session', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative(deleted())
  native.adapter.createLinked = async (request) => {
    native.createCalls.push(request)
    return { ok: true, sessionId: 'ses-new-1' }
  }
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
  const before = store.snapshot()

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'deleted')
  assert.equal(report.code, 'SESSION_CONFIRMED_DELETED')
  assert.equal(report.evidence?.kind, 'tombstone')
  assert.equal(report.sourceMarker?.sessionId, SESSION)
  assert.equal(report.actions.canCreateLinkedSession, true)
  assert.equal(report.actions.canOpenSession, false)
  assert.equal(report.works.length, 2)
  assert.ok(report.works.every((work) => work.openable))
  assert.equal(report.actions.canOpenIndependentOriginal, true)

  await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(native.createCalls.length, 0, 'rechecking must never create a session')

  const unconfirmed = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: false, confirmationId: 'confirm-1',
  })
  assert.equal(unconfirmed.ok, false)
  assert.equal(unconfirmed.code, 'USER_CONFIRMATION_REQUIRED')
  const noId = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: '   ',
  })
  assert.equal(noId.ok, false)
  assert.equal(noId.code, 'CONFIRMATION_ID_REQUIRED')
  assert.equal(native.createCalls.length, 0)

  const created = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-1',
  })
  assert.equal(created.ok, true)
  assert.equal(created.linkedSessionId, 'ses-new-1')
  assert.equal(created.sourceSessionId, SESSION)
  assert.equal(created.sourceMarker?.sessionId, SESSION)
  assert.equal(created.idempotent, false)
  assert.equal(native.createCalls.length, 1)
  assert.deepEqual(native.createCalls[0], {
    spaceId: SPACE,
    sourceSessionId: SESSION,
    confirmationId: 'confirm-1',
    projectId: 'prj-a',
    pageId: 'wechat',
    documentId: 'doc-a',
  })

  const again = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-1',
  })
  assert.equal(again.ok, true)
  assert.equal(again.idempotent, true)
  assert.equal(again.linkedSessionId, 'ses-new-1')
  assert.equal(native.createCalls.length, 1)

  const rebuilt = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
  const againAfterRebuild = await rebuilt.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-1',
  })
  assert.equal(againAfterRebuild.idempotent, true)
  assert.equal(againAfterRebuild.linkedSessionId, 'ses-new-1')
  assert.equal(native.createCalls.length, 1)

  assert.equal(store.snapshot(), before, 'the old binding ID and independent versions must stay untouched')
  const v2 = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v2' })
  assert.equal(v2.ok, true)
  if (v2.ok) assert.equal(v2.original.content, '北岸正文二')
})

test('concurrent linked creation with one confirmation calls native once', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative(deleted())
  let release!: () => void
  const gate = new Promise<void>((resolve) => { release = resolve })
  native.adapter.createLinked = async (request) => {
    native.createCalls.push(request)
    await gate
    return { ok: true, sessionId: 'ses-new-concurrent' }
  }
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
  const input = { spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-concurrent' }
  const first = reconciler.createLinkedSession(input)
  const second = reconciler.createLinkedSession(input)
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(native.createCalls.length, 1)
  release()
  const [a, b] = await Promise.all([first, second])
  assert.equal(a.ok, true)
  assert.equal(b.ok, true)
  assert.equal(a.linkedSessionId, 'ses-new-concurrent')
  assert.equal(b.linkedSessionId, 'ses-new-concurrent')
  assert.equal(native.createCalls.length, 1)
  assert.equal([a.idempotent, b.idempotent].filter(Boolean).length, 1)
})

test('a space switch during linked creation discards the late response but keeps confirmation idempotency', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const ctx = createReconcileContext(SPACE)
  const native = makeNative(deleted())
  let release!: () => void
  const gate = new Promise<void>((resolve) => { release = resolve })
  native.adapter.createLinked = async (request) => {
    native.createCalls.push(request)
    await gate
    return { ok: true, sessionId: 'ses-new-after-switch' }
  }
  const reconciler = createSessionReconciler({ store, native: native.adapter, context: ctx.current, now: () => NOW })
  const input = { spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-switch' }
  const pending = reconciler.createLinkedSession(input)
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(native.createCalls.length, 1)
  ctx.switchSpace('space-b')
  release()
  const late = await pending
  assert.equal(late.ok, false)
  assert.equal(late.stale, true)
  assert.equal(late.code, 'STALE_RESPONSE')
  assert.equal(late.linkedSessionId, 'ses-new-after-switch')
  assert.equal(native.createCalls.length, 1)

  ctx.switchSpace(SPACE)
  const retry = await reconciler.createLinkedSession(input)
  assert.equal(retry.ok, true)
  assert.equal(retry.idempotent, true)
  assert.equal(retry.linkedSessionId, 'ses-new-after-switch')
  assert.equal(native.createCalls.length, 1, 'the same confirmation must not create twice after switching back')
})

test('linked creation is refused for every state except confirmed deletion', async () => {
  const cases: Array<[NativeSessionObservation, string]> = [
    [available(), 'available'],
    [archived(), 'archived'],
    [{ state: 'offline' }, 'offline'],
    [{ state: 'unknown' }, 'unknown'],
    [{ state: 'denied' }, 'denied'],
    [{ state: 'not-found', httpStatus: 404 }, 'unknown'],
  ]
  for (const [observation, label] of cases) {
    const store = new MemoryStore()
    seedStandard(store)
    const native = makeNative(observation)
    native.adapter.createLinked = async (request) => {
      native.createCalls.push(request)
      return { ok: true, sessionId: 'ses-new' }
    }
    const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
    const result = await reconciler.createLinkedSession({
      spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: `confirm-${label}`,
    })
    assert.equal(result.ok, false, label)
    assert.equal(result.code, 'SOURCE_NOT_CONFIRMED_DELETED', label)
    assert.equal(native.createCalls.length, 0, label)
  }
})

test('failed or invalid linked creation is not cached as success and can be retried', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative(deleted())
  let attempt = 0
  native.adapter.createLinked = async (request) => {
    native.createCalls.push(request)
    attempt += 1
    return attempt === 1 ? { ok: false, reason: 'native busy' } : { ok: true, sessionId: 'ses-new-2' }
  }
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })
  const input = { spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-retry' }
  const first = await reconciler.createLinkedSession(input)
  assert.equal(first.ok, false)
  assert.equal(first.code, 'CREATE_LINKED_FAILED')
  assert.equal(first.linkedSessionId, null)
  const second = await reconciler.createLinkedSession(input)
  assert.equal(second.ok, true)
  assert.equal(second.linkedSessionId, 'ses-new-2')
  assert.equal(second.idempotent, false)
  assert.equal(native.createCalls.length, 2)

  native.adapter.createLinked = async (request) => {
    native.createCalls.push(request)
    return { ok: true, sessionId: SESSION }
  }
  const invalid = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-invalid',
  })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.code, 'LINKED_SESSION_ID_INVALID')
  assert.equal(invalid.linkedSessionId, null)
})

test('denied returns only request-access guidance and never leaks restricted summaries', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const secretBinding = '机密绑定摘要-不可回显'
  const secretObservation = '机密原生摘要-不可回显'
  const existing = store.getSessionBinding(SESSION)
  assert.ok(existing)
  store.putBinding({ ...existing, summary: secretBinding })
  const native = makeNative({ state: 'denied', summary: secretObservation })
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'denied')
  assert.equal(report.code, 'SESSION_ACCESS_DENIED')
  assert.equal(report.summary, null)
  assert.equal(report.works.length, 0)
  assert.equal(report.worksChecked, false)
  assert.equal(report.actions.canRequestAccess, true)
  assert.equal(report.actions.canOpenSession, false)
  assert.equal(report.actions.canRestoreSession, false)
  assert.equal(report.actions.canRecheck, false)
  assert.equal(report.actions.canCreateLinkedSession, false)
  assert.equal(report.actions.canOpenIndependentOriginal, false)
  const serialized = JSON.stringify(report)
  assert.equal(serialized.includes(secretBinding), false)
  assert.equal(serialized.includes(secretObservation), false)
  assert.equal(store.accessCalls.length, 0, 'denied sessions must not probe work access')

  const deniedCreate = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-denied',
  })
  assert.equal(deniedCreate.code, 'SOURCE_NOT_CONFIRMED_DELETED')
  assert.equal(native.createCalls.length, 0)
})

test('offline, timeout and single 404 never mean deletion; recheck follows the latest authority', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative({ state: 'offline' })
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW, timeoutMs: 30 })

  let report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'offline')
  assert.equal(report.actions.canRecheck, true)
  assert.equal(report.actions.canCreateLinkedSession, false)
  assert.equal(report.actions.canOpenIndependentOriginal, true)
  assert.equal(report.summary, null)

  native.observation = () => {
    const error = new Error('down') as Error & { code?: string }
    error.code = 'ECONNREFUSED'
    throw error
  }
  report = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'offline')
  assert.equal(report.code, 'NATIVE_OFFLINE')

  native.observation = () => new Promise<NativeSessionObservation>(() => {})
  report = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'offline')
  assert.equal(report.code, 'NATIVE_TIMEOUT')

  native.observation = { state: 'not-found', httpStatus: 404 }
  report = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'unknown')
  assert.equal(report.code, 'NOT_FOUND_NOT_DELETION')
  for (let index = 0; index < 3; index += 1) {
    report = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
    assert.equal(report.state, 'unknown')
    assert.equal(report.actions.canCreateLinkedSession, false)
  }

  native.observation = { state: 'list', items: [] }
  report = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'unknown')
  assert.equal(report.code, 'EMPTY_LIST_NOT_DELETION')

  const create = await reconciler.createLinkedSession({
    spaceId: SPACE, sourceSessionId: SESSION, userConfirmed: true, confirmationId: 'confirm-unknown',
  })
  assert.equal(create.ok, false)
  assert.equal(create.code, 'SOURCE_NOT_CONFIRMED_DELETED')
  assert.equal(native.createCalls.length, 0)

  native.observation = available()
  report = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'available')
  assert.equal(report.usable, true)
  assert.equal(native.createCalls.length, 0)
})

test('a response arriving after a space switch is stale and exposes no old summary or originals', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const ctx = createReconcileContext(SPACE)
  const native = makeNative(available())
  let resolveInspect!: (observation: NativeSessionObservation) => void
  native.observation = () => new Promise<NativeSessionObservation>((resolve) => { resolveInspect = resolve })
  const reconciler = createSessionReconciler({ store, native: native.adapter, context: ctx.current, now: () => NOW })
  const before = store.snapshot()

  const pending = reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  await new Promise((resolve) => setTimeout(resolve, 5))
  ctx.switchSpace('space-b')
  resolveInspect({ state: 'available', sessionId: SESSION, spaceId: SPACE, summary: '旧空间摘要' })
  const late = await pending
  assert.equal(late.ok, false)
  assert.equal(late.stale, true)
  assert.equal(late.state, 'unknown')
  assert.equal(late.code, 'STALE_RESPONSE')
  assert.equal(late.summary, null)
  assert.equal(late.binding, null)
  assert.equal(late.sourceMarker, null)
  assert.equal(late.works.length, 0)
  assert.equal(late.actions.canOpenSession, false)
  assert.equal(late.actions.canOpenIndependentOriginal, false)
  assert.equal(late.actions.canCreateLinkedSession, false)
  assert.equal(JSON.stringify(late).includes('旧空间摘要'), false)

  const staleOpen = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1' })
  assert.equal(staleOpen.ok, false)
  if (!staleOpen.ok) assert.equal(staleOpen.code, 'STALE_RESPONSE')

  ctx.switchSpace(SPACE)
  native.observation = available()
  const fresh = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(fresh.state, 'available')
  assert.equal(fresh.stale, false)
  assert.equal(store.snapshot(), before)
  assert.equal(native.createCalls.length, 0)
})

test('independent originals open only while work permission holds and are read fresh from storage', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative(available())
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })

  store.allow('ver-a-v2', { allowed: false, reason: 'PROJECT_REVOKED' })
  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'available')
  const w2 = report.works.find((work) => work.versionId === 'ver-a-v2')
  assert.ok(w2)
  assert.equal(w2.openable, false)
  assert.equal(w2.title, null)
  assert.equal(w2.summary, null)
  assert.equal(w2.reason, 'PROJECT_REVOKED')
  assert.equal(report.actions.canOpenIndependentOriginal, true)
  const deniedOpen = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v2' })
  assert.equal(deniedOpen.ok, false)
  if (!deniedOpen.ok) assert.equal(deniedOpen.code, 'WORK_ACCESS_DENIED')
  assert.equal(JSON.stringify(deniedOpen).includes('北岸正文二'), false)
  assert.equal(JSON.stringify(deniedOpen).includes('北岸首发稿 V2'), false)

  const first = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1' })
  assert.equal(first.ok, true)
  store.allow('ver-a-v1', { allowed: false })
  const second = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1' })
  assert.equal(second.ok, false)
  if (!second.ok) assert.equal(second.code, 'WORK_ACCESS_DENIED')

  store.allow('ver-a-v1')
  const current = store.versions.get('ver-a-v1')
  assert.ok(current)
  store.putVersion({ ...current, content: '北岸正文一-更新' })
  const third = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1', expectedRevision: 1 })
  assert.equal(third.ok, true)
  if (third.ok) assert.equal(third.original.content, '北岸正文一-更新')

  const missing = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v9' })
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.equal(missing.code, 'ORIGINAL_NOT_FOUND')
  const crossSpace = await reconciler.openIndependentOriginal({ spaceId: 'space-b', versionId: 'ver-a-v1' })
  assert.equal(crossSpace.ok, false)
  if (!crossSpace.ok) assert.equal(crossSpace.code, 'SPACE_MISMATCH')

  native.observation = deleted()
  const deletedReport = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(deletedReport.state, 'deleted')
  assert.equal(deletedReport.works.length, 2)
  assert.equal(deletedReport.actions.canOpenIndependentOriginal, true)
  const stillOpen = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1' })
  assert.equal(stillOpen.ok, true)
  assert.equal(store.versions.size, 2, 'a deleted source session must not cascade into version deletion')
})

test('chat-only session reports no independent original and never invents versions', async () => {
  const store = new MemoryStore()
  store.putBinding({ spaceId: SPACE, sessionId: 'ses-chat', use: 'ordinary', bindingVersion: 1, source: 'chat', summary: '只有聊天' })
  const native = makeNative(available('ses-chat'))
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: 'ses-chat' })
  assert.equal(report.state, 'available')
  assert.equal(report.works.length, 0)
  assert.equal(report.worksChecked, true)
  assert.equal(report.chatOnly, true)
  assert.equal(report.originalsNotice, NO_INDEPENDENT_ORIGINAL_LABEL)
  assert.equal(report.actions.canOpenIndependentOriginal, false)
  const open = await reconciler.openIndependentOriginal({ spaceId: SPACE, versionId: 'ver-a-v1' })
  assert.equal(open.ok, false)

  native.observation = deleted('ses-chat')
  const deletedReport = await reconciler.reconcile({ spaceId: SPACE, sessionId: 'ses-chat' })
  assert.equal(deletedReport.state, 'deleted')
  assert.equal(deletedReport.chatOnly, true)
  assert.equal(deletedReport.works.length, 0)
  assert.equal(deletedReport.actions.canOpenIndependentOriginal, false)
})

test('space, binding identity and cross-space references are rejected before any native probe', async () => {
  const store = new MemoryStore(SPACE)
  store.putBinding({ spaceId: 'space-b', sessionId: 'ses-foreign', use: 'project-lead' })
  const native = makeNative(available('ses-foreign', 'space-b'))
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })

  const missing = await reconciler.reconcile({ spaceId: SPACE, sessionId: 'ses-missing' })
  assert.equal(missing.state, 'unknown')
  assert.equal(missing.code, 'SESSION_NOT_BOUND')
  assert.equal(missing.actions.canCreateLinkedSession, false)

  const foreign = await reconciler.reconcile({ spaceId: SPACE, sessionId: 'ses-foreign' })
  assert.equal(foreign.state, 'unknown')
  assert.equal(foreign.code, 'SPACE_MISMATCH')
  assert.equal(foreign.binding, null)
  assert.equal(foreign.sourceMarker, null)

  const wrongSpace = await reconciler.reconcile({ spaceId: 'space-b', sessionId: 'ses-foreign' })
  assert.equal(wrongSpace.ok, false)
  assert.equal(wrongSpace.code, 'SPACE_MISMATCH')

  const invalid = await reconciler.reconcile({ spaceId: SPACE, sessionId: 'bad id' })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.code, 'SESSION_ID_INVALID')

  assert.equal(native.inspectCalls.length, 0)
})

test('malformed or identity-mismatched native answers stay unknown and expose no cached summary', async () => {
  const store = new MemoryStore()
  seedStandard(store)
  const native = makeNative({ state: 'available', sessionId: 'ses-impostor', spaceId: SPACE, summary: '别家会话摘要' })
  const reconciler = createSessionReconciler({ store, native: native.adapter, now: () => NOW })

  const report = await reconciler.reconcile({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(report.state, 'unknown')
  assert.equal(report.code, 'SESSION_IDENTITY_MISMATCH')
  assert.equal(report.summary, null)
  assert.equal(report.actions.canOpenSession, false)
  assert.equal(report.actions.canCreateLinkedSession, false)
  assert.equal(JSON.stringify(report).includes('别家会话摘要'), false)

  native.observation = { state: 'something-else' } as unknown as NativeSessionObservation
  const malformed = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(malformed.state, 'unknown')
  assert.equal(malformed.code, 'NATIVE_STATE_INVALID')

  native.observation = { state: 'available', sessionId: SESSION, spaceId: 'space-b' }
  const wrongSpace = await reconciler.recheck({ spaceId: SPACE, sessionId: SESSION })
  assert.equal(wrongSpace.state, 'unknown')
  assert.equal(wrongSpace.code, 'SESSION_SPACE_MISMATCH')
})
