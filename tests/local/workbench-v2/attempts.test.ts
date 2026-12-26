import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import {
  AttemptError,
  attemptDeliveryId,
  attemptSaveMutationId,
  createAttemptLedger,
  digestValue,
  type AttemptTarget,
  type AttemptTargetInput,
  type AttemptLedger,
  type AttemptResult,
  type DeliveryReceipt,
  type DeliveryStore,
  type EvidenceReadRequest,
  type EvidenceReadResult,
  type EvidenceReader,
  type NativeGenerateRequest,
  type NativeGenerateResult,
  type VersionRecord,
  type VersionSaveInput,
  type VersionStore,
} from '../../../server/workbench-v2/attempts.ts'

interface Clock { now: number }
interface Space { catalog: WorkbenchCatalog; root: string; businessRoot: string; clock: Clock }

function openSpace(t: { after(fn: () => void): void }, clock: Clock, spaceId = 'space-a'): Space {
  const root = mkdtempSync(join(tmpdir(), 'no996-attempts-'))
  const businessRoot = join(root, 'spaces', spaceId, 'workbench')
  const catalog = openCatalog({ businessRoot, spaceId, now: () => new Date(clock.now) })
  t.after(() => {
    try { catalog.close() } catch { /* already closed */ }
    rmSync(root, { recursive: true, force: true })
  })
  return { catalog, root, businessRoot, clock }
}

function target(overrides: Partial<AttemptTargetInput> = {}): AttemptTargetInput {
  return { projectId: 'prj-north', pageId: 'titles', documentId: 'doc-1', actionId: 'titles.generate', baseRevision: 3, ...overrides }
}

function input(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { prompt: '为青杯写一句短文案', refs: ['doc-ref-1'], ...overrides }
}

const syntheticOutput = { text: '青杯，杯盖拆洗更方便。', items: ['青杯，杯盖拆洗更方便。'] }

function makeNative() {
  let releaseStarted!: () => void
  const started = new Promise<void>((resolve) => { releaseStarted = resolve })
  const state = {
    calls: [] as NativeGenerateRequest[],
    fail: null as unknown,
    gate: null as Promise<void> | null,
    started,
    result: { sessionId: 'sess-1', turnId: 'turn-1', messageSeq: 7, output: syntheticOutput } as NativeGenerateResult,
  }
  return {
    state,
    adapter: {
      async generate(request: NativeGenerateRequest): Promise<NativeGenerateResult> {
        state.calls.push(request)
        releaseStarted()
        if (state.gate) await state.gate
        if (state.fail) throw state.fail
        return state.result
      },
    },
  }
}

type StoreMode = 'ok' | 'throw-before' | 'throw-after' | 'lie'

function makeVersions() {
  const state = {
    records: [] as VersionRecord[],
    calls: [] as VersionSaveInput[],
    mode: 'ok' as StoreMode,
    gate: null as Promise<void> | null,
  }
  const store: VersionStore = {
    async findByAttempt(query) {
      return state.records.find((record) => record.spaceId === query.spaceId && record.attemptId === query.attemptId
        && record.projectId === query.target.projectId && record.pageId === query.target.pageId
        && record.documentId === query.target.documentId && record.actionId === query.target.actionId
        && digestValue(record.data) === query.outputDigest) ?? null
    },
    async saveVersion(value) {
      state.calls.push(value)
      if (state.gate) await state.gate
      if (state.mode === 'throw-before') throw { code: 'DISK_FULL', definitive: true }
      let record = state.records.find((item) => item.spaceId === value.spaceId && item.mutationId === value.mutationId)
      if (!record) {
        record = {
          id: `ver-${state.records.length + 1}`, spaceId: value.spaceId, attemptId: value.attemptId,
          mutationId: value.mutationId, projectId: value.target.projectId, pageId: value.target.pageId,
          documentId: value.target.documentId, actionId: value.target.actionId,
          revision: state.records.length + 1, data: value.data,
        }
        if (state.mode !== 'lie') state.records.push(record)
      }
      if (state.mode === 'throw-after') throw { code: 'SAVE_TIMEOUT' }
      return record
    },
  }
  return { state, store }
}

function makeDeliveries() {
  const state = {
    receipts: [] as DeliveryReceipt[],
    calls: [] as Parameters<DeliveryStore['deliver']>[0][],
    mode: 'ok' as StoreMode,
  }
  const store: DeliveryStore = {
    async findReceipt(query) {
      return state.receipts.find((item) => item.spaceId === query.spaceId
        && item.deliveryId === query.deliveryId && item.attemptId === query.attemptId) ?? null
    },
    async deliver(value) {
      state.calls.push(value)
      if (state.mode === 'throw-before') throw { code: 'DELIVERY_DOWN', definitive: true }
      let receipt = state.receipts.find((item) => item.spaceId === value.spaceId && item.deliveryId === value.deliveryId)
      if (!receipt) {
        receipt = {
          deliveryId: value.deliveryId, spaceId: value.spaceId, attemptId: value.attemptId,
          versionId: value.version.id, outputDigest: value.outputDigest,
          projectId: value.target.projectId, pageId: value.target.pageId,
          documentId: value.target.documentId, actionId: value.target.actionId,
        }
        if (state.mode !== 'lie') state.receipts.push(receipt)
      }
      if (state.mode === 'throw-after') throw { code: 'DELIVERY_TIMEOUT' }
      return receipt
    },
  }
  return { state, store }
}

type EvidenceMode = 'ok' | 'missing' | 'incomplete' | 'changed' | 'wrong-output'

function makeEvidence() {
  const state = { mode: 'ok' as EvidenceMode, calls: 0 }
  const reader: EvidenceReader = (request: EvidenceReadRequest): EvidenceReadResult => {
    state.calls += 1
    if (state.mode === 'missing') return { ok: false, reason: '证据缺页' }
    if (state.mode === 'incomplete') return { ok: false, incomplete: true, reason: '证据不完整' }
    if (state.mode === 'changed') {
      return { ok: true, evidence: { refs: ['ev-other'], nonce: 'changed' }, outputDigest: request.outputDigest, targetDigest: request.targetDigest }
    }
    if (state.mode === 'wrong-output') {
      return { ok: true, evidence: { refs: ['ev-1'] }, outputDigest: '0'.repeat(64), targetDigest: request.targetDigest }
    }
    return {
      ok: true,
      evidence: { refs: ['ev-1', 'ev-2'], outputDigest: request.outputDigest, targetDigest: request.targetDigest },
      outputDigest: request.outputDigest, targetDigest: request.targetDigest,
    }
  }
  return { state, reader }
}

function makeEnv(space: Space, options: { defaultAuth?: boolean } = {}) {
  const native = makeNative()
  const versions = makeVersions()
  const deliveries = makeDeliveries()
  const evidence = makeEvidence()
  const auth = { allowed: true }
  const ledger: AttemptLedger = createAttemptLedger({
    catalog: space.catalog, native: native.adapter, versions: versions.store,
    deliveries: deliveries.store, evidence: evidence.reader,
    ...(options.defaultAuth ? {} : { authorize: () => auth.allowed }),
    now: () => space.clock.now, claimLeaseMs: 1000,
  })
  return { ledger, native, versions, deliveries, evidence, auth, catalog: space.catalog }
}

const isCode = (code: string) => (error: unknown): boolean => error instanceof AttemptError && error.code === code
const freshClock = (): Clock => ({ now: Date.parse('2026-05-02T02:00:00.000Z') })

test('startAttempt is idempotent for same request/content, conflicts on changed content, and requires explicit rework', async (t) => {
  const space = openSpace(t, freshClock())
  const env = makeEnv(space)
  const first = await env.ledger.startAttempt({ requestId: 'req-1', target: target(), input: input(), title: '北岸首发稿', actorId: 'user-north' })
  assert.equal(first.created, true)
  assert.match(first.attempt.attemptId, /^att-/)
  assert.equal(first.attempt.status, 'accepted')
  assert.deepEqual(first.attempt.steps.map((step) => [step.step, step.status]), [
    ['execute', 'pending'], ['verify', 'pending'], ['save', 'pending'], ['deliver', 'pending'],
  ])
  assert.deepEqual(first.attempt.target, target())
  assert.equal(first.attempt.title, '北岸首发稿')
  assert.equal(first.attempt.parentAttemptId, null)
  assert.equal(env.ledger.getAttemptByRequest('req-1')?.attemptId, first.attempt.attemptId)
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempts')!.n, 1)
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempt_steps')!.n, 4)

  // Same request ID + same canonical content (different key order) returns the original attempt.
  const duplicate = await env.ledger.startAttempt({ requestId: 'req-1', target: target(), input: { refs: ['doc-ref-1'], prompt: '为青杯写一句短文案' } })
  assert.equal(duplicate.created, false)
  assert.equal(duplicate.attempt.attemptId, first.attempt.attemptId)
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempts')!.n, 1)

  // Same request ID with different content or target is a conflict, never an overwrite.
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-1', target: target(), input: input({ prompt: '换一个内容' }) }), isCode('REQUEST_CONFLICT'))
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-1', target: target({ documentId: 'doc-other' }), input: input() }), isCode('REQUEST_CONFLICT'))
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempts')!.n, 1)

  // A new request ID for the same target needs explicit rework; rework cannot target a different document or an active attempt.
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-2', target: target(), input: input({ prompt: '新方向' }) }), isCode('REWORK_REQUIRED'))
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-3', target: target({ documentId: 'doc-2' }), input: input(), reworkOf: first.attempt.attemptId }), isCode('REWORK_NOT_ALLOWED'))
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-4', target: target(), input: input({ prompt: '新方向' }), reworkOf: first.attempt.attemptId }), isCode('REWORK_NOT_ALLOWED'))

  // Complete the first attempt, then explicitly rework it.
  const run = await env.ledger.executeAttempt({ attemptId: first.attempt.attemptId })
  assert.equal(run.ok, true)
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-5', target: target(), input: input({ prompt: '新方向' }) }), isCode('REWORK_REQUIRED'))
  const rework = await env.ledger.startAttempt({ requestId: 'req-6', target: target(), input: input({ prompt: '新方向' }), reworkOf: first.attempt.attemptId, reworkReason: '换文案方向' })
  assert.equal(rework.created, true)
  assert.notEqual(rework.attempt.attemptId, first.attempt.attemptId)
  assert.equal(rework.attempt.parentAttemptId, first.attempt.attemptId)
  assert.equal(rework.attempt.reworkReason, '换文案方向')
  assert.equal(rework.attempt.status, 'accepted')
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempts')!.n, 2)
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempt_steps')!.n, 8)
  assert.equal(env.catalog.meta().schemaVersion, 1, 'existing catalog schema version is unchanged')
  const tables = env.catalog.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table'").map((row) => row.name)
  assert.ok(tables.includes('attempt_extras') && tables.includes('attempt_claims'))
  assert.equal(tables.filter((name) => name === 'attempts').length, 1)
})

test('happy path records all four stages with deterministic keys and re-reads on a second click', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const started = await env.ledger.startAttempt({ requestId: 'req-ok', target: target(), input: input() })
  const id = started.attempt.attemptId
  const run = await env.ledger.executeAttempt({ attemptId: id, current: { target: target(), baseRevision: 3 } })
  assert.equal(run.ok, true)
  assert.equal(run.code, 'ATTEMPT_DELIVERED')
  assert.equal(run.reissued, true)
  assert.equal(run.needsReview, false)
  assert.deepEqual(run.actions, ['execute', 'verify', 'save', 'deliver'])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  assert.equal(env.deliveries.state.receipts.length, 1)
  assert.deepEqual(env.native.state.calls[0].target, target())
  assert.equal(env.native.state.calls[0].requestId, 'req-ok')
  assert.equal(env.versions.state.calls[0].mutationId, attemptSaveMutationId(id))
  assert.equal(env.deliveries.state.calls[0].deliveryId, attemptDeliveryId(id))
  assert.equal(env.versions.state.records[0].mutationId, attemptSaveMutationId(id))
  assert.equal(env.deliveries.state.receipts[0].deliveryId, attemptDeliveryId(id))
  assert.equal(env.deliveries.state.receipts[0].versionId, env.versions.state.records[0].id)

  const attempt = env.ledger.getAttempt(id)!
  assert.equal(attempt.status, 'delivered')
  assert.equal(attempt.failureStage, null)
  assert.equal(attempt.nativeSessionId, 'sess-1')
  assert.equal(attempt.nativeTurnId, 'turn-1')
  assert.equal(attempt.nativeMessageSeq, 7)
  assert.equal(attempt.outputDigest, digestValue(syntheticOutput))
  assert.deepEqual(attempt.steps.map((step) => [step.step, step.status]), [
    ['execute', 'done'], ['verify', 'done'], ['save', 'done'], ['deliver', 'done'],
  ])
  assert.equal(attempt.steps[2].artifactId, env.versions.state.records[0].id)
  assert.equal(attempt.steps[3].receiptId, attemptDeliveryId(id))

  // Repeated click after success: read back only, no new native/save/delivery calls.
  const again = await env.ledger.resumeAttempt({ attemptId: id })
  assert.equal(again.ok, true)
  assert.equal(again.code, 'ATTEMPT_DELIVERED')
  assert.equal(again.reissued, false)
  assert.deepEqual(again.actions, [])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  assert.ok(env.evidence.state.calls >= 2, 'resume rechecks evidence')
})

test('duplicate clicks and a second ledger instance never duplicate the native send or a stage write', async (t) => {
  const space = openSpace(t, freshClock())
  const env = makeEnv(space)
  const started = await env.ledger.startAttempt({ requestId: 'req-race', target: target(), input: input() })
  const id = started.attempt.attemptId
  let release!: () => void
  env.native.state.gate = new Promise<void>((resolve) => { release = resolve })
  const first = env.ledger.executeAttempt({ attemptId: id })
  await env.native.state.started
  const second = env.ledger.executeAttempt({ attemptId: id })
  const third = env.ledger.executeAttempt({ attemptId: id })
  await new Promise((resolve) => setImmediate(resolve))
  release()
  const results = await Promise.all([first, second, third])
  for (const item of results) assert.equal(item.ok, true)
  assert.equal(results[0].reissued, true)
  assert.equal(results[1].reissued, false)
  assert.equal(results[2].reissued, false)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  assert.equal(env.deliveries.state.receipts.length, 1)

  // A second ledger instance shares the catalog but has no in-memory flight map: the persistent claim blocks it.
  const otherLedger = createAttemptLedger({
    catalog: space.catalog, native: env.native.adapter, versions: env.versions.store,
    deliveries: env.deliveries.store, evidence: env.evidence.reader,
    authorize: () => env.auth.allowed, now: () => space.clock.now, claimLeaseMs: 1000,
  })
  const secondAttempt = await env.ledger.startAttempt({ requestId: 'req-race-2', target: target({ documentId: 'doc-2' }), input: input() })
  let releaseOther!: () => void
  env.native.state.gate = new Promise<void>((resolve) => { releaseOther = resolve })
  const owner = env.ledger.executeAttempt({ attemptId: secondAttempt.attempt.attemptId })
  while (env.native.state.calls.length < 2) await new Promise((resolve) => setImmediate(resolve))
  const blocked = await otherLedger.executeAttempt({ attemptId: secondAttempt.attempt.attemptId })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'STAGE_BUSY')
  assert.equal(blocked.reissued, false)
  releaseOther()
  assert.equal((await owner).ok, true)
  assert.equal(env.native.state.calls.length, 2, 'only the claim owner sent the native request')
  const recovered = await otherLedger.resumeAttempt({ attemptId: secondAttempt.attempt.attemptId })
  assert.equal(recovered.ok, true)
  assert.equal(recovered.reissued, false)
  assert.equal(env.native.state.calls.length, 2)
  assert.equal(env.versions.state.records.length, 2)
  assert.equal(env.deliveries.state.receipts.length, 2)
})

test('failure before version save: resume only fills save and delivery, never reissues native generation', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const started = await env.ledger.startAttempt({ requestId: 'req-save-fail', target: target(), input: input() })
  const id = started.attempt.attemptId
  env.versions.state.mode = 'throw-before'
  const failed = await env.ledger.executeAttempt({ attemptId: id })
  assert.equal(failed.ok, false)
  assert.equal(failed.code, 'SAVE_FAILED')
  assert.equal(failed.needsReview, false)
  assert.equal(failed.reissued, true)
  assert.deepEqual(failed.actions, ['execute', 'verify'])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.versions.state.records.length, 0)
  assert.equal(env.deliveries.state.calls.length, 0)
  let attempt = env.ledger.getAttempt(id)!
  assert.equal(attempt.status, 'failed')
  assert.equal(attempt.failureStage, 'save')
  assert.deepEqual(attempt.steps.map((step) => step.status), ['done', 'done', 'failed', 'pending'])
  assert.equal(attempt.steps[2].reason, 'DISK_FULL')

  env.versions.state.mode = 'ok'
  const resumed = await env.ledger.resumeAttempt({ attemptId: id })
  assert.equal(resumed.ok, true)
  assert.equal(resumed.code, 'ATTEMPT_DELIVERED')
  assert.equal(resumed.reissued, false)
  assert.deepEqual(resumed.actions, ['save', 'deliver'])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 2)
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  assert.equal(env.deliveries.state.receipts.length, 1)
  attempt = env.ledger.getAttempt(id)!
  assert.equal(attempt.status, 'delivered')
  assert.equal(attempt.failureStage, null)
})

test('version committed but save response lost: resume reads back the version and does not save twice', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const started = await env.ledger.startAttempt({ requestId: 'req-save-lost', target: target(), input: input() })
  const id = started.attempt.attemptId
  env.versions.state.mode = 'throw-after'
  const lost = await env.ledger.executeAttempt({ attemptId: id })
  assert.equal(lost.ok, false)
  assert.equal(lost.code, 'SAVE_UNKNOWN')
  assert.equal(lost.needsReview, true)
  assert.equal(lost.reissued, true)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 0)
  let attempt = env.ledger.getAttempt(id)!
  assert.equal(attempt.status, 'unknown')
  assert.equal(attempt.failureStage, 'save')
  assert.deepEqual(attempt.steps.map((step) => step.status), ['done', 'done', 'unknown', 'pending'])

  env.versions.state.mode = 'ok'
  const resumed = await env.ledger.resumeAttempt({ attemptId: id })
  assert.equal(resumed.ok, true)
  assert.equal(resumed.reissued, false)
  assert.deepEqual(resumed.actions, ['save', 'deliver'])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1, 'the existing version was found by read-back, not written again')
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  attempt = env.ledger.getAttempt(id)!
  assert.equal(attempt.status, 'delivered')
  assert.deepEqual(attempt.steps.map((step) => step.status), ['done', 'done', 'done', 'done'])
})

test('restart after save and before receipt: new ledger only fills the missing delivery receipt from read-back', async (t) => {
  const clock = freshClock()
  const root = mkdtempSync(join(tmpdir(), 'no996-attempts-restart-'))
  const businessRoot = join(root, 'spaces', 'space-a', 'workbench')
  let catalog = openCatalog({ businessRoot, spaceId: 'space-a', now: () => new Date(clock.now) })
  t.after(() => {
    try { catalog.close() } catch { /* already closed */ }
    rmSync(root, { recursive: true, force: true })
  })
  const native = makeNative()
  const versions = makeVersions()
  const deliveries = makeDeliveries()
  const evidence = makeEvidence()
  const makeLedger = () => createAttemptLedger({
    catalog, native: native.adapter, versions: versions.store, deliveries: deliveries.store,
    evidence: evidence.reader, authorize: () => true, now: () => clock.now, claimLeaseMs: 1000,
  })
  const firstLedger = makeLedger()
  const started = await firstLedger.startAttempt({ requestId: 'req-restart', target: target(), input: input() })
  const id = started.attempt.attemptId
  deliveries.state.mode = 'throw-after'
  const lost = await firstLedger.executeAttempt({ attemptId: id })
  assert.equal(lost.ok, false)
  assert.equal(lost.code, 'DELIVER_UNKNOWN')
  assert.equal(lost.needsReview, true)
  assert.equal(native.state.calls.length, 1)
  assert.equal(versions.state.calls.length, 1)
  assert.equal(versions.state.records.length, 1)
  assert.equal(deliveries.state.calls.length, 1)
  assert.equal(deliveries.state.receipts.length, 1)
  let attempt = firstLedger.getAttempt(id)!
  assert.equal(attempt.status, 'unknown')
  assert.equal(attempt.failureStage, 'deliver')
  assert.deepEqual(attempt.steps.map((step) => step.status), ['done', 'done', 'done', 'unknown'])

  // Simulate a process restart: the SQLite catalog is reopened and a fresh ledger object is created.
  catalog.close()
  clock.now += 5000
  catalog = openCatalog({ businessRoot, spaceId: 'space-a', now: () => new Date(clock.now) })
  deliveries.state.mode = 'ok'
  const restarted = makeLedger()
  assert.equal(restarted.getAttempt(id)?.status, 'unknown')
  const resumed = await restarted.resumeAttempt({ attemptId: id })
  assert.equal(resumed.ok, true)
  assert.equal(resumed.code, 'ATTEMPT_DELIVERED')
  assert.equal(resumed.reissued, false)
  assert.deepEqual(resumed.actions, ['deliver'])
  assert.equal(native.state.calls.length, 1, 'native generation is never reissued after restart')
  assert.equal(versions.state.calls.length, 1, 'version save is never repeated after restart')
  assert.equal(versions.state.records.length, 1)
  assert.equal(deliveries.state.calls.length, 1, 'the committed receipt was found by delivery ID, not delivered again')
  assert.equal(deliveries.state.receipts.length, 1)
  attempt = restarted.getAttempt(id)!
  assert.equal(attempt.status, 'delivered')
  assert.deepEqual(attempt.steps.map((step) => step.status), ['done', 'done', 'done', 'done'])
  assert.equal(attempt.steps[3].receiptId, attemptDeliveryId(id))
})

test('unknown execution, unconfirmed/confirmed cancel and stale claims never resend native generation', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const first = await env.ledger.startAttempt({ requestId: 'req-unknown', target: target(), input: input() })
  const unknownId = first.attempt.attemptId
  env.native.state.fail = { code: 'NATIVE_TIMEOUT' }
  const unknown = await env.ledger.executeAttempt({ attemptId: unknownId })
  assert.equal(unknown.ok, false)
  assert.equal(unknown.code, 'EXECUTION_UNKNOWN')
  assert.equal(unknown.needsReview, true)
  assert.equal(unknown.reissued, true)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 0)
  assert.equal(env.deliveries.state.calls.length, 0)
  let attempt = env.ledger.getAttempt(unknownId)!
  assert.equal(attempt.status, 'unknown')
  assert.equal(attempt.failureStage, 'execute')
  assert.equal(attempt.steps[0].status, 'unknown')

  env.native.state.fail = null
  const stillUnknown = await env.ledger.resumeAttempt({ attemptId: unknownId })
  assert.equal(stillUnknown.ok, false)
  assert.equal(stillUnknown.code, 'EXECUTION_UNKNOWN')
  assert.equal(stillUnknown.needsReview, true)
  assert.equal(stillUnknown.reissued, false)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 0)
  assert.equal(env.deliveries.state.calls.length, 0)
  const bound = await env.ledger.bindNative({ attemptId: unknownId, sessionId: 'sess-unknown', turnId: 'turn-x', messageSeq: 3 })
  assert.equal(bound.nativeSessionId, 'sess-unknown')
  assert.equal(bound.nativeTurnId, 'turn-x')
  assert.equal(bound.nativeMessageSeq, 3)
  assert.equal((await env.ledger.resumeAttempt({ attemptId: unknownId })).code, 'EXECUTION_UNKNOWN')
  assert.equal(env.native.state.calls.length, 1)

  // A cancel request that was sent but not confirmed is recorded as unknown and never re-sent.
  const second = await env.ledger.startAttempt({ requestId: 'req-cancel', target: target({ documentId: 'doc-2' }), input: input() })
  const cancelId = second.attempt.attemptId
  const unconfirmed = await env.ledger.cancelAttempt({ attemptId: cancelId, confirmed: false })
  assert.equal(unconfirmed.status, 'unknown')
  assert.equal(unconfirmed.steps[0].reason, 'CANCEL_UNCONFIRMED')
  const blocked = await env.ledger.resumeAttempt({ attemptId: cancelId })
  assert.equal(blocked.code, 'EXECUTION_UNKNOWN')
  assert.equal(blocked.needsReview, true)
  assert.equal(env.native.state.calls.length, 1)
  const confirmed = await env.ledger.cancelAttempt({ attemptId: cancelId, confirmed: true })
  assert.equal(confirmed.status, 'failed')
  assert.equal(confirmed.steps[0].reason, 'CANCELLED')
  const cancelled = await env.ledger.resumeAttempt({ attemptId: cancelId })
  assert.equal(cancelled.code, 'EXECUTION_CANCELLED')
  assert.equal(cancelled.reissued, false)
  assert.equal(env.native.state.calls.length, 1)

  // A crash after the execute claim was written leaves a stale claim: unknown, never reissued.
  const third = await env.ledger.startAttempt({ requestId: 'req-stale', target: target({ documentId: 'doc-3' }), input: input() })
  const staleId = third.attempt.attemptId
  env.catalog.run(
    `INSERT INTO attempt_claims(space_id, attempt_id, step, claim_key, owner, state, lease_until, claimed_at, updated_at)
     VALUES ('space-a', ?, 'execute', ?, 'crashed-owner', 'held', '2000-01-01T00:00:00.000Z', '2000-01-01T00:00:00.000Z', '2000-01-01T00:00:00.000Z')`,
    staleId, `${staleId}:execute`,
  )
  const stale = await env.ledger.resumeAttempt({ attemptId: staleId })
  assert.equal(stale.ok, false)
  assert.equal(stale.code, 'EXECUTION_UNKNOWN')
  assert.equal(stale.needsReview, true)
  assert.equal(stale.reissued, false)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.ledger.getAttempt(staleId)!.steps[0].status, 'unknown')

  // A live claim is busy, not unknown: neither path sends a second native request.
  const fourth = await env.ledger.startAttempt({ requestId: 'req-live-claim', target: target({ documentId: 'doc-4' }), input: input() })
  const liveId = fourth.attempt.attemptId
  env.catalog.run(
    `INSERT INTO attempt_claims(space_id, attempt_id, step, claim_key, owner, state, lease_until, claimed_at, updated_at)
     VALUES ('space-a', ?, 'execute', ?, 'other-live-owner', 'held', '2999-01-01T00:00:00.000Z', ?, ?)`,
    liveId, `${liveId}:execute`, new Date(env.ledger.getAttempt(liveId)!.createdAt).toISOString(), new Date(env.ledger.getAttempt(liveId)!.createdAt).toISOString(),
  )
  const busy = await env.ledger.resumeAttempt({ attemptId: liveId })
  assert.equal(busy.code, 'STAGE_BUSY')
  assert.equal(busy.reissued, false)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 0)
  assert.equal(env.deliveries.state.calls.length, 0)
})

test('resume refuses on revoked permission, changed target/revision or changed/missing evidence before any write', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const started = await env.ledger.startAttempt({ requestId: 'req-guard', target: target(), input: input() })
  const id = started.attempt.attemptId
  env.versions.state.mode = 'throw-before'
  const failed = await env.ledger.executeAttempt({ attemptId: id })
  assert.equal(failed.code, 'SAVE_FAILED')
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.versions.state.records.length, 0)
  assert.equal(env.deliveries.state.calls.length, 0)
  env.versions.state.mode = 'ok'
  const counts = () => ({ native: env.native.state.calls.length, save: env.versions.state.calls.length, deliver: env.deliveries.state.calls.length, records: env.versions.state.records.length, receipts: env.deliveries.state.receipts.length })
  const unchanged = (before: ReturnType<typeof counts>) => assert.deepEqual(counts(), before)

  // Current authorization is checked first.
  const beforeAuth = counts()
  env.auth.allowed = false
  const forbidden = await env.ledger.resumeAttempt({ attemptId: id })
  assert.equal(forbidden.ok, false)
  assert.equal(forbidden.code, 'FORBIDDEN')
  unchanged(beforeAuth)
  assert.equal(env.ledger.getAttempt(id)!.status, 'failed')
  env.auth.allowed = true

  // Target fields and base revision are compared with the values frozen at start.
  for (const [key, value] of [['projectId', 'prj-other'], ['pageId', 'wechat-article'], ['documentId', 'doc-other'], ['actionId', 'other.action']] as const) {
    const changed = await env.ledger.resumeAttempt({ attemptId: id, current: { target: { [key]: value } } })
    assert.equal(changed.ok, false, key)
    assert.equal(changed.code, 'TARGET_CHANGED', key)
    assert.equal(changed.needsReview, true)
    unchanged(beforeAuth)
  }
  const revision = await env.ledger.resumeAttempt({ attemptId: id, current: { baseRevision: 4 } })
  assert.equal(revision.code, 'BASE_REVISION_CHANGED')
  assert.equal(revision.needsReview, true)
  unchanged(beforeAuth)

  // Evidence is re-read on resume; missing/incomplete/changed evidence never reaches save or delivery.
  for (const [mode, code] of [['missing', 'EVIDENCE_MISSING'], ['incomplete', 'EVIDENCE_INCOMPLETE'], ['wrong-output', 'EVIDENCE_CHANGED'], ['changed', 'EVIDENCE_CHANGED']] as const) {
    env.evidence.state.mode = mode
    const blocked = await env.ledger.resumeAttempt({ attemptId: id })
    assert.equal(blocked.ok, false, mode)
    assert.equal(blocked.code, code, mode)
    assert.equal(blocked.needsReview, true, mode)
    unchanged(beforeAuth)
  }

  // Restoring the same target, revision and evidence lets the missing save/delivery proceed exactly once.
  env.evidence.state.mode = 'ok'
  const resumed = await env.ledger.resumeAttempt({ attemptId: id, current: { target: target(), baseRevision: 3 } })
  assert.equal(resumed.ok, true)
  assert.deepEqual(resumed.actions, ['save', 'deliver'])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 2)
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  assert.equal(env.deliveries.state.receipts.length, 1)

  // After success, changed evidence still blocks a false success report and does not write again.
  const afterSuccess = counts()
  env.evidence.state.mode = 'changed'
  const evidenceChanged = await env.ledger.resumeAttempt({ attemptId: id })
  assert.equal(evidenceChanged.ok, false)
  assert.equal(evidenceChanged.code, 'EVIDENCE_CHANGED')
  unchanged(afterSuccess)
  env.evidence.state.mode = 'ok'
  assert.equal((await env.ledger.resumeAttempt({ attemptId: id })).ok, true)

  // startAttempt also checks permission before creating any row.
  env.auth.allowed = false
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-denied', target: target({ documentId: 'doc-denied' }), input: input() }), isCode('FORBIDDEN'))
  assert.equal(env.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM attempts')!.n, 1)
})

test('a store success response is not enough: missing or mismatched read-back never reports success', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const first = await env.ledger.startAttempt({ requestId: 'req-lie-save', target: target(), input: input() })
  const firstId = first.attempt.attemptId
  env.versions.state.mode = 'lie'
  const saveLie = await env.ledger.executeAttempt({ attemptId: firstId })
  assert.equal(saveLie.ok, false)
  assert.equal(saveLie.code, 'READBACK_MISMATCH')
  assert.equal(saveLie.needsReview, true)
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 1)
  assert.equal(env.versions.state.records.length, 0)
  assert.equal(env.deliveries.state.calls.length, 0)
  let attempt = env.ledger.getAttempt(firstId)!
  assert.equal(attempt.status, 'unknown')
  assert.equal(attempt.failureStage, 'save')
  assert.equal(attempt.steps[2].status, 'unknown')

  env.versions.state.mode = 'ok'
  const saveRecovered = await env.ledger.resumeAttempt({ attemptId: firstId })
  assert.equal(saveRecovered.ok, true)
  assert.deepEqual(saveRecovered.actions, ['save', 'deliver'])
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.versions.state.calls.length, 2)
  assert.equal(env.versions.state.records.length, 1)
  assert.equal(env.deliveries.state.calls.length, 1)
  assert.equal(env.deliveries.state.receipts.length, 1)

  // Delivery store claims success but the receipt cannot be read back.
  const second = await env.ledger.startAttempt({ requestId: 'req-lie-deliver', target: target({ documentId: 'doc-2' }), input: input() })
  const secondId = second.attempt.attemptId
  env.deliveries.state.mode = 'lie'
  const deliverLie = await env.ledger.executeAttempt({ attemptId: secondId })
  assert.equal(deliverLie.ok, false)
  assert.equal(deliverLie.code, 'READBACK_MISMATCH')
  assert.equal(deliverLie.needsReview, true)
  assert.equal(env.native.state.calls.length, 2)
  assert.equal(env.deliveries.state.calls.length, 2)
  assert.equal(env.deliveries.state.receipts.length, 1, 'only the first attempt has a stored receipt')
  attempt = env.ledger.getAttempt(secondId)!
  assert.equal(attempt.status, 'unknown')
  assert.equal(attempt.failureStage, 'deliver')
  assert.deepEqual(attempt.steps.map((step) => step.status), ['done', 'done', 'done', 'unknown'])

  env.deliveries.state.mode = 'ok'
  const deliverRecovered = await env.ledger.resumeAttempt({ attemptId: secondId })
  assert.equal(deliverRecovered.ok, true)
  assert.deepEqual(deliverRecovered.actions, ['deliver'])
  assert.equal(env.native.state.calls.length, 2)
  assert.equal(env.versions.state.calls.length, 3)
  assert.equal(env.deliveries.state.calls.length, 3)
  assert.equal(env.deliveries.state.receipts.length, 2)

  // A stored receipt that no longer matches the attempt's digest blocks success without new writes.
  const receipt = env.deliveries.state.receipts.find((item) => item.attemptId === secondId)!
  const originalDigest = receipt.outputDigest
  ;(receipt as { outputDigest: string }).outputDigest = 'f'.repeat(64)
  const callsBefore = { native: env.native.state.calls.length, save: env.versions.state.calls.length, deliver: env.deliveries.state.calls.length }
  const mismatched = await env.ledger.resumeAttempt({ attemptId: secondId })
  assert.equal(mismatched.ok, false)
  assert.equal(mismatched.code, 'READBACK_MISMATCH')
  assert.equal(mismatched.needsReview, true)
  assert.deepEqual({ native: env.native.state.calls.length, save: env.versions.state.calls.length, deliver: env.deliveries.state.calls.length }, callsBefore)
  ;(receipt as { outputDigest: string }).outputDigest = originalDigest
  assert.equal((await env.ledger.resumeAttempt({ attemptId: secondId })).ok, true)
})

test('bindNative fills session/turn/message sequence once and refuses a conflicting rebind', async (t) => {
  const env = makeEnv(openSpace(t, freshClock()))
  const started = await env.ledger.startAttempt({ requestId: 'req-bind', target: target(), input: input() })
  const id = started.attempt.attemptId
  const bound = await env.ledger.bindNative({ attemptId: id, sessionId: 'sess-bind', turnId: 0, messageSeq: 0 })
  assert.equal(bound.nativeSessionId, 'sess-bind')
  assert.equal(bound.nativeTurnId, '0')
  assert.equal(bound.nativeMessageSeq, 0)
  const same = await env.ledger.bindNative({ attemptId: id, sessionId: 'sess-bind', turnId: '0', messageSeq: 0 })
  assert.equal(same.nativeSessionId, 'sess-bind')
  assert.equal(same.nativeTurnId, '0')
  assert.equal(same.nativeMessageSeq, 0)
  await assert.rejects(env.ledger.bindNative({ attemptId: id, sessionId: 'sess-other', turnId: 0, messageSeq: 0 }), isCode('NATIVE_BINDING_CONFLICT'))
  await assert.rejects(env.ledger.bindNative({ attemptId: id, sessionId: 'sess-bind', turnId: 1, messageSeq: 0 }), isCode('NATIVE_BINDING_CONFLICT'))
  await assert.rejects(env.ledger.bindNative({ attemptId: id, sessionId: 'sess-bind', turnId: 0, messageSeq: 1 }), isCode('NATIVE_BINDING_CONFLICT'))
  assert.equal(env.ledger.getAttempt(id)!.nativeSessionId, 'sess-bind')
  assert.equal(env.ledger.getAttempt(id)!.nativeMessageSeq, 0)
})

test('same request ID in two spaces stays isolated; another space cannot see, resume or bind an attempt', async (t) => {
  const clock = freshClock()
  const northSpace = openSpace(t, clock, 'space-a')
  const southSpace = openSpace(t, clock, 'space-b')
  const north = makeEnv(northSpace)
  const south = makeEnv(southSpace)
  const northStart = await north.ledger.startAttempt({ requestId: 'req-same', target: target(), input: input() })
  const southStart = await south.ledger.startAttempt({ requestId: 'req-same', target: target(), input: input() })
  assert.equal(northStart.created, true)
  assert.equal(southStart.created, true)
  assert.notEqual(northStart.attempt.attemptId, southStart.attempt.attemptId)
  assert.equal(northStart.attempt.spaceId, 'space-a')
  assert.equal(southStart.attempt.spaceId, 'space-b')
  assert.equal(south.ledger.getAttempt(northStart.attempt.attemptId), null)
  assert.equal(north.ledger.getAttempt(southStart.attempt.attemptId), null)
  assert.equal(south.ledger.getAttemptByRequest('req-same')?.attemptId, southStart.attempt.attemptId)
  await assert.rejects(south.ledger.resumeAttempt({ attemptId: northStart.attempt.attemptId }), isCode('ATTEMPT_NOT_FOUND'))
  await assert.rejects(south.ledger.bindNative({ attemptId: northStart.attempt.attemptId, sessionId: 'sess-cross' }), isCode('ATTEMPT_NOT_FOUND'))
  await assert.rejects(south.ledger.cancelAttempt({ attemptId: northStart.attempt.attemptId, confirmed: false }), isCode('ATTEMPT_NOT_FOUND'))
  assert.equal(north.native.state.calls.length, 0)
  assert.equal(south.native.state.calls.length, 0)

  assert.equal((await north.ledger.executeAttempt({ attemptId: northStart.attempt.attemptId })).ok, true)
  assert.equal(north.native.state.calls.length, 1)
  assert.equal(south.native.state.calls.length, 0, 'north generation never runs in the south space')
  assert.equal(south.ledger.getAttempt(southStart.attempt.attemptId)!.status, 'accepted')
  assert.equal(north.catalog.get<{ n: number }>("SELECT COUNT(*) AS n FROM attempts WHERE space_id = 'space-b'")!.n, 0)

  assert.throws(() => createAttemptLedger({
    catalog: north.catalog, spaceId: 'space-b', native: north.native.adapter, versions: north.versions.store,
    deliveries: north.deliveries.store, evidence: north.evidence.reader, authorize: () => true,
  }), isCode('ATTEMPT_SPACE_MISMATCH'))
})

test('default authorization follows active project and grant state for every resume', async (t) => {
  const space = openSpace(t, freshClock())
  const env = makeEnv(space, { defaultAuth: true })
  const stamp = new Date(space.clock.now).toISOString()
  env.catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real,
       binding_version, status, created_by, created_at, updated_at)
     VALUES ('prj-north', 'space-a', 'prj-north', '北岸', 'dir-north', '/synthetic/north', 1, 'active', 'test', ?, ?)`,
    stamp, stamp,
  )
  env.catalog.run(
    `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real,
       grant_version, status, created_at, updated_at)
     VALUES ('grt-north', 'space-a', 'prj-north', 'main', 'dir-north', '/synthetic/north', 1, 'active', ?, ?)`,
    stamp, stamp,
  )
  const started = await env.ledger.startAttempt({ requestId: 'req-default-auth', target: target(), input: input() })
  assert.equal((await env.ledger.executeAttempt({ attemptId: started.attempt.attemptId })).ok, true)
  const calls = env.deliveries.state.calls.length
  env.catalog.run("UPDATE project_grants SET status = 'revoked' WHERE grant_id = 'grt-north'")
  const revoked = await env.ledger.resumeAttempt({ attemptId: started.attempt.attemptId })
  assert.equal(revoked.ok, false)
  assert.equal(revoked.code, 'FORBIDDEN')
  assert.equal(env.native.state.calls.length, 1)
  assert.equal(env.deliveries.state.calls.length, calls)
  env.catalog.run("UPDATE project_grants SET status = 'active' WHERE grant_id = 'grt-north'")
  assert.equal((await env.ledger.resumeAttempt({ attemptId: started.attempt.attemptId })).ok, true)
  await assert.rejects(env.ledger.startAttempt({ requestId: 'req-no-project', target: target({ projectId: 'prj-ghost', documentId: 'doc-ghost' }), input: input() }), isCode('FORBIDDEN'))
})
