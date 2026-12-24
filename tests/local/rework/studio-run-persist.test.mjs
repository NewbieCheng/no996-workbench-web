import assert from 'node:assert/strict'
import test from 'node:test'

const { createSerializedRunPersister } = await import('../../../plugins/workbench-brand/src/client/studio-run-persist.ts')

test('run persister serializes snapshots in order, uses unique mutation ids and survives a failed save', async () => {
  const calls = []
  let releaseFirst
  const firstGate = new Promise((resolve) => { releaseFirst = resolve })
  const storage = {
    id: 'fake-storage',
    async snapshot() { throw new Error('not used') },
    async saveDraft() { throw new Error('not used') },
    async saveVersion() { throw new Error('not used') },
    async deleteVersion() { throw new Error('not used') },
    async clearHistory() { throw new Error('not used') },
    async saveRun(input) {
      calls.push({ input, phase: input.run.status })
      if (calls.length === 1) await firstGate
      if (calls.length === 2) throw new Error('simulated network failure')
    },
  }
  let mutationSeq = 0
  const persist = createSerializedRunPersister(storage, 'titles', { mutationId: () => `mut-${++mutationSeq}` })
  const firstRun = { runId: 'run-1', status: 'running', sessionId: null }
  persist(firstRun)
  firstRun.status = 'mutated-after-call'
  persist({ runId: 'run-1', status: 'completed', sessionId: 'session-1' })
  persist({ runId: 'run-2', status: 'running', sessionId: null })
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.equal(calls.length, 1, 'the next run save waits for the previous request')
  assert.equal(calls[0].input.run.status, 'running', 'the payload is snapshotted at call time')
  assert.equal(calls[0].input.pageId, 'titles')
  assert.equal(calls[0].input.projectId, null)
  releaseFirst()
  for (let i = 0; i < 30 && calls.length < 3; i += 1) await new Promise((resolve) => setTimeout(resolve, 5))
  assert.deepEqual(calls.map((call) => call.phase), ['running', 'completed', 'running'])
  assert.deepEqual(calls.map((call) => call.input.mutationId), ['mut-1', 'mut-2', 'mut-3'])
  assert.equal(calls[1].input.run.sessionId, 'session-1')
  assert.equal(calls[2].input.run.runId, 'run-2', 'a failed previous save does not block the next status')
})

test('run persister ignores records without a run id and falls back to a non-empty mutation id', async () => {
  const received = []
  const storage = {
    id: 'fake', async snapshot() {}, async saveDraft() {}, async saveVersion() {},
    async deleteVersion() {}, async clearHistory() {},
    async saveRun(input) { received.push(input) },
  }
  const persist = createSerializedRunPersister(storage, 'copy')
  persist({ status: 'running' })
  persist({ runId: '', status: 'completed' })
  persist({ runId: 'run-default', status: 'running' })
  for (let i = 0; i < 20 && received.length < 1; i += 1) await new Promise((resolve) => setTimeout(resolve, 5))
  assert.equal(received.length, 1)
  assert.equal(received[0].pageId, 'copy')
  assert.equal(typeof received[0].mutationId, 'string')
  assert.ok(received[0].mutationId.length > 0)
})
