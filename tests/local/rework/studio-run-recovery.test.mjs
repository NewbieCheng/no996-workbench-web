import assert from 'node:assert/strict'
import test from 'node:test'

const { pickStudioRunRecovery } = await import('../../../plugins/workbench-brand/src/client/studios/studio-run-recovery.ts')

test('persisted run recovery is only a hint and never overrides a live bridge phase', () => {
  const runs = [
    { runId: 'completed-1', status: 'completed', sessionId: 's0' },
    { runId: 'active-1', status: 'processing', sessionId: 's1', message: '等待确认'.repeat(100), startedAt: 123 },
    { runId: 'old', status: 'failed', sessionId: 's2' },
  ]
  assert.equal(pickStudioRunRecovery(runs, 'idle')?.runId, 'active-1')
  const picked = pickStudioRunRecovery(runs, 'idle')
  assert.equal(picked.sessionId, 's1')
  assert.equal(picked.status, 'processing')
  assert.equal(picked.startedAt, 123)
  assert.ok(picked.message.length <= 240)
  for (const phase of ['running', 'processing', 'completed', 'failed', 'cancelled']) {
    assert.equal(pickStudioRunRecovery(runs, phase), null, `live phase ${phase} must not show persisted recovery`)
  }
})

test('persisted run recovery ignores malformed records and is honest without a session id', () => {
  assert.equal(pickStudioRunRecovery(null), null)
  assert.equal(pickStudioRunRecovery([null, 'x', [], { status: 'running' }]), null)
  const picked = pickStudioRunRecovery([{ requestId: 'req-1', phase: 'running' }])
  assert.deepEqual(picked, {
    runId: 'req-1', status: 'running', sessionId: null, message: '', startedAt: null, unstored: false,
  })
  assert.equal(pickStudioRunRecovery([{ runId: 'done', status: 'completed' }]), null)
  assert.equal(pickStudioRunRecovery([{ runId: 'done', status: 'completed' }], 'idle', { hasSavedWork: true }), null)
  const terminal = pickStudioRunRecovery([{ runId: 'done', status: 'completed', sessionId: 's-done' }], 'idle', { hasSavedWork: false })
  assert.equal(terminal.runId, 'done')
  assert.equal(terminal.status, 'completed')
  assert.equal(terminal.unstored, true)
  assert.equal(terminal.sessionId, 's-done')
  assert.equal(pickStudioRunRecovery([{ runId: 'done', status: 'completed', sessionId: 's-done' }], 'running', { hasSavedWork: false }), null)
  const olderManualDraft = pickStudioRunRecovery(
    [{ runId: 'done', status: 'completed', sessionId: 's-done' }],
    'idle',
    { hasSavedWork: true, savedRunIds: [] },
  )
  assert.equal(olderManualDraft.status, 'completed', 'an older manual draft must not hide the unsaved finished run')
  assert.equal(olderManualDraft.unstored, true)
  assert.equal(pickStudioRunRecovery(
    [{ runId: 'done', status: 'completed', sessionId: 's-done' }],
    'idle',
    { hasSavedWork: true, savedRunIds: ['done'] },
  ), null, 'once this run itself is saved as draft/history no terminal hint is needed')
})
