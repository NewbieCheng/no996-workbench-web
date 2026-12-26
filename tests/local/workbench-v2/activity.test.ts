import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { assessSpaceActivity } from '../../../shared/space-activity.ts'
import { probeSpaceActivity } from '../../../server/workbench-v2/activity.ts'
import { createHostActivityReporter } from '../../../plugins/workbench-business/src/activity-reporter.js'
import { createSpaceManager } from '../../../server/spaces/index.ts'
import { createFakeHost } from '../control/fake-host.ts'

const nowMs = Date.parse('2026-12-25T14:30:00.000Z')
const goodSnapshot = {
  version: 1,
  spaceId: 'space-a',
  sampledAt: new Date(nowMs - 1_000).toISOString(),
  native: { available: true, running: 2 },
  approvals: { available: true, pending: 1 },
  plugins: { available: true, running: 3 },
}

function tempRoot(t: { after(fn: () => void): void }): string {
  const root = mkdtempSync(join(tmpdir(), 'no996-activity-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject }
}

test('known activity keeps native, approval and plugin counts distinct', () => {
  const result = assessSpaceActivity({ snapshot: goodSnapshot, expectedSpaceId: 'space-a', nowMs, maxAgeMs: 15_000 })
  assert.equal(result.status, 'known')
  assert.equal(result.activeTasks, 2)
  assert.equal(result.pendingApprovals, 1)
  assert.equal(result.pluginTasks, 3)
  assert.deepEqual(result.reasons, [])
})

test('missing, malformed, stale, future, wrong-space and partial snapshots are unknown, never zero', () => {
  const unknownCases: Array<[unknown, RegExp]> = [
    [null, /snapshot-missing/],
    [{ ...goodSnapshot, native: { available: false, running: 0 } }, /native-unavailable/],
    [{ ...goodSnapshot, approvals: { available: true, pending: -1 } }, /approvals-malformed/],
    [{ ...goodSnapshot, plugins: { available: true, running: 1.5 } }, /plugins-malformed/],
    [{ ...goodSnapshot, sampledAt: new Date(nowMs - 16_000).toISOString() }, /snapshot-stale/],
    [{ ...goodSnapshot, sampledAt: new Date(nowMs + 6_000).toISOString() }, /snapshot-time-future/],
    [{ ...goodSnapshot, spaceId: 'space-b' }, /snapshot-space-mismatch/],
    [{ ...goodSnapshot, sampledAt: 'not-a-date' }, /snapshot-time-invalid/],
  ]
  for (const [snapshot, pattern] of unknownCases) {
    const result = assessSpaceActivity({ snapshot, expectedSpaceId: 'space-a', nowMs, maxAgeMs: 15_000 })
    assert.equal(result.status, 'unknown')
    assert.match(result.reasons.join(','), pattern)
  }
})

test('file probe returns unknown for absent/corrupt/timeout and known for a fresh Host snapshot', async () => {
  const dataRoot = 'C:/synthetic-root'
  const absent = await probeSpaceActivity({
    dataRoot, spaceId: 'space-a', now: () => new Date(nowMs),
    readText: async () => { throw Object.assign(new Error('missing'), { code: 'ENOENT' }) },
  })
  assert.equal(absent.status, 'unknown')
  assert.deepEqual(absent.reasons, ['activity-snapshot-missing'])
  const corrupt = await probeSpaceActivity({ dataRoot, spaceId: 'space-a', now: () => new Date(nowMs), readText: async () => '{oops' })
  assert.equal(corrupt.status, 'unknown')
  const known = await probeSpaceActivity({ dataRoot, spaceId: 'space-a', now: () => new Date(nowMs), readText: async () => JSON.stringify(goodSnapshot) })
  assert.equal(known.status, 'known')
  assert.equal(known.pluginTasks, 3)
  const timeout = await probeSpaceActivity({
    dataRoot, spaceId: 'space-a', now: () => new Date(nowMs), timeoutMs: 10,
    readText: async () => new Promise<string>(() => {}),
  })
  assert.equal(timeout.status, 'unknown')
  assert.deepEqual(timeout.reasons, ['activity-probe-timeout'])
})

test('Host reporter observes official agent/job/approval events without answering approvals', async (t) => {
  const root = tempRoot(t)
  let jobListener: ((event: any) => void) | null = null
  let approvalListener: ((request: any, next: () => Promise<string>) => Promise<string>) | null = null
  const agents = { list: () => [{ status: 'running' }, { status: 'idle' }, { status: 'running' }] }
  const jobs = { events: { subscribe: (_filter: unknown, listener: (event: any) => void) => { jobListener = listener; return () => { jobListener = null } } } }
  const ctx = {
    get: (name: string) => name === 'agents' ? agents : name === 'jobs' ? jobs : null,
    on: (name: string, listener: typeof approvalListener) => {
      if (name === 'approval/request') approvalListener = listener
      return () => { approvalListener = null }
    },
  }
  const reporter = createHostActivityReporter({
    ctx, activityDir: join(root, 'activity'), spaceId: 'space-a', intervalMs: 60_000,
    now: () => new Date(nowMs),
  })
  t.after(() => reporter.close())
  assert.equal(reporter.snapshot().native.running, 2)
  assert.equal(reporter.snapshot().plugins.running, 0)
  jobListener?.({ type: 'registered', job: { id: 'job-1', status: 'running' } })
  jobListener?.({ type: 'registered', job: { id: 'job-2', status: 'stopping' } })
  assert.equal(reporter.snapshot().plugins.running, 2)
  jobListener?.({ type: 'settled', job: { id: 'job-1', status: 'completed' } })
  assert.equal(reporter.snapshot().plugins.running, 1)

  const gate = deferred<string>()
  let nextCalled = 0
  const pending = approvalListener?.({ id: 'approval-1' }, () => { nextCalled += 1; return gate.promise })
  assert.equal(pending instanceof Promise, true)
  assert.equal(nextCalled, 1)
  assert.equal(reporter.snapshot().approvals.pending, 1)
  gate.resolve('allowed-once')
  assert.equal(await pending, 'allowed-once', 'observer returns the unchanged approval outcome')
  await Promise.resolve()
  assert.equal(reporter.snapshot().approvals.pending, 0)
  const onDisk = JSON.parse(readFileSync(reporter.file, 'utf8'))
  assert.equal(onDisk.spaceId, 'space-a')
  assert.equal(onDisk.version, 1)
})

test('Host reporter counts pre-existing jobs via jobs.list for unowned and live-agent owners', (t) => {
  const root = tempRoot(t)
  const listed: string[] = []
  const jobs = {
    events: { subscribe: () => () => {} },
    list(caller?: string) {
      listed.push(caller ?? '<unowned>')
      if (!caller) return [{ id: 'job-unowned', status: 'running' }]
      if (caller === 'session-a') return [{ id: 'job-a', status: 'running' }, { id: 'job-done', status: 'completed' }]
      return []
    },
  }
  const ctx = {
    get: (name: string) => name === 'jobs' ? jobs : name === 'agents' ? { list: () => [{ status: 'idle', session: { id: 'session-a' }, inbox: { nextTurn: [], nextStep: [] } }] } : null,
    on: () => () => {},
  }
  const reporter = createHostActivityReporter({ ctx, activityDir: join(root, 'activity'), spaceId: 'space-a', intervalMs: 60_000 })
  t.after(() => reporter.close())
  const snap = reporter.snapshot()
  assert.equal(snap.plugins.available, true)
  assert.equal(snap.plugins.running, 2, 'pre-existing jobs are not lost when the observer loads later')
  assert.ok(listed.includes('<unowned>'))
  assert.ok(listed.includes('session-a'))
})

test('unknown and plugin activity block retirement; clearing allows one reclaim', async (t) => {
  const root = tempRoot(t)
  const host = createFakeHost()
  let state: any = { status: 'unknown', activeTasks: 0, pendingApprovals: 0, pluginTasks: 0, reasons: ['snapshot-missing'] }
  const manager = createSpaceManager({
    rootDir: root, runtimeFactory: host.factory, idleTtlMs: 15,
    activityProbe: async () => state,
  })
  t.after(() => manager.shutdown())
  await manager.create({ id: 'space-a', label: '北岸' })
  const lease = await manager.acquire('space-a')
  assert.equal(lease.ok, true)
  if (lease.ok) await lease.value.release()
  await new Promise((done) => setTimeout(done, 40))
  assert.equal(host.counts.closes, 0, 'unknown activity keeps the Host alive')
  const inspectUnknown = await manager.inspect('space-a')
  assert.equal(inspectUnknown.ok, true)
  if (inspectUnknown.ok) {
    assert.ok(inspectUnknown.value.retainReasons.includes('activity-unknown'))
    assert.equal(inspectUnknown.value.running, true)
  }
  state = { status: 'known', activeTasks: 0, pendingApprovals: 0, pluginTasks: 1 }
  await manager.refresh('space-a')
  await new Promise((done) => setTimeout(done, 40))
  assert.equal(host.counts.closes, 0, 'plugin long task keeps the Host alive')
  state = { status: 'known', activeTasks: 0, pendingApprovals: 0, pluginTasks: 0 }
  await manager.refresh('space-a')
  await new Promise((done) => setTimeout(done, 45))
  assert.equal(host.counts.closes, 1, 'known idle retires exactly once')
})

test('lease re-entry during an in-flight retire probe cancels close', async (t) => {
  const root = tempRoot(t)
  const host = createFakeHost()
  let call = 0
  const retireGate = deferred<any>()
  const manager = createSpaceManager({
    rootDir: root, runtimeFactory: host.factory, idleTtlMs: 10,
    activityProbe: () => {
      call += 1
      if (call === 1) return { activeTasks: 0, pendingApprovals: 0 }
      if (call === 2) return retireGate.promise
      return { activeTasks: 0, pendingApprovals: 0 }
    },
  })
  t.after(() => manager.shutdown())
  await manager.create({ id: 'space-a', label: '北岸' })
  const first = await manager.acquire('space-a')
  assert.equal(first.ok, true)
  if (first.ok) await first.value.release()
  await new Promise((done) => setTimeout(done, 18))
  assert.equal(call, 2, 'retire is waiting on the second probe')
  const reentry = await manager.acquire('space-a')
  assert.equal(reentry.ok, true)
  retireGate.resolve({ activeTasks: 0, pendingApprovals: 0 })
  await new Promise((done) => setTimeout(done, 25))
  assert.equal(host.counts.closes, 0, 'old idle probe cannot close a re-leased Host')
  const running = await manager.inspect('space-a')
  assert.equal(running.ok && running.value.running, true)
  if (reentry.ok) await reentry.value.release()
  await new Promise((done) => setTimeout(done, 40))
  assert.equal(host.counts.closes, 1)
  assert.equal(host.counts.starts, 1, 're-entry reused the same runtime')
})

test('hung probe times out to unknown and does not retire the Host', async (t) => {
  const root = tempRoot(t)
  const host = createFakeHost()
  const manager = createSpaceManager({
    rootDir: root, runtimeFactory: host.factory, idleTtlMs: 10, activityProbeTimeoutMs: 12,
    activityProbe: () => new Promise(() => {}),
  })
  t.after(() => manager.shutdown())
  await manager.create({ id: 'space-a', label: '北岸' })
  const lease = await manager.acquire('space-a')
  if (lease.ok) await lease.value.release()
  await new Promise((done) => setTimeout(done, 55))
  assert.equal(host.counts.closes, 0)
  const info = await manager.inspect('space-a')
  assert.equal(info.ok && info.value.activity.status, 'unknown')
  assert.ok(info.ok && info.value.activity.reasons?.includes('activity-probe-timeout'))
})
