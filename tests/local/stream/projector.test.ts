import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createAssistantStreamProjector,
  type AssistantStreamWireEvent,
} from '../../../server/runtime/assistant-stream.ts'
import type { RuntimeDelta } from '../../../shared/runtime-port.ts'

const ROOT = 'root-session'

function start(
  attemptId = 'attempt-1',
  revision = 1,
  ids: { sessionId?: string; agentId?: string } = {},
): AssistantStreamWireEvent {
  return {
    type: 'start',
    sessionId: ids.sessionId ?? ROOT,
    agentId: ids.agentId ?? ROOT,
    attemptId,
    revision,
    turn: 0,
    step: 0,
  }
}

function chunk(
  index: number,
  text: string,
  attemptId = 'attempt-1',
  revision = 1,
  ids: { sessionId?: string; agentId?: string } = {},
): AssistantStreamWireEvent {
  return {
    type: 'chunk',
    sessionId: ids.sessionId ?? ROOT,
    agentId: ids.agentId ?? ROOT,
    attemptId,
    revision,
    index,
    text,
  }
}

function end(
  index: number,
  outcome:
    | { kind: 'abandoned' }
    | { kind: 'committed'; eventType: 'assistant/message' | 'assistant/attempt' },
  attemptId = 'attempt-1',
  revision = 1,
): AssistantStreamWireEvent {
  return {
    type: 'end',
    sessionId: ROOT,
    agentId: ROOT,
    attemptId,
    revision,
    index,
    outcome,
  }
}

function setup(maxReorderBuffer = 8) {
  const deltas: RuntimeDelta[] = []
  let degrades = 0
  const projector = createAssistantStreamProjector({
    nativeSessionId: ROOT,
    onDelta: (delta) => deltas.push(delta),
    maxReorderBuffer,
    onDegrade: () => {
      degrades += 1
    },
  })
  return { projector, deltas, degrades: () => degrades }
}

test('ordered text-delta chunks append in exact order and final text is not synthesized', () => {
  const { projector, deltas } = setup()
  projector.accept(start())
  projector.accept(chunk(0, '记住'))
  projector.accept(chunk(1, '代号'))
  projector.accept(chunk(2, '青竹'))
  projector.accept(end(3, { kind: 'committed', eventType: 'assistant/message' }))
  assert.deepEqual(deltas, [
    { kind: 'append', text: '记住' },
    { kind: 'append', text: '代号' },
    { kind: 'append', text: '青竹' },
  ])
  assert.equal(projector.degraded, false)
})

test('duplicate attemptId+revision+index frames are ignored', () => {
  const { projector, deltas } = setup()
  projector.accept(start())
  projector.accept(chunk(0, 'A'))
  projector.accept(chunk(0, 'A'))
  projector.accept(chunk(0, 'other'))
  projector.accept(chunk(1, 'B'))
  projector.accept(chunk(1, 'B'))
  assert.deepEqual(deltas, [
    { kind: 'append', text: 'A' },
    { kind: 'append', text: 'B' },
  ])
})

test('out-of-order chunks within the bounded reorder window flush in index order', () => {
  const { projector, deltas, degrades } = setup(8)
  projector.accept(start())
  projector.accept(chunk(2, 'C'))
  projector.accept(chunk(0, 'A'))
  assert.deepEqual(deltas, [{ kind: 'append', text: 'A' }])
  projector.accept(chunk(1, 'B'))
  assert.deepEqual(deltas, [
    { kind: 'append', text: 'A' },
    { kind: 'append', text: 'B' },
    { kind: 'append', text: 'C' },
  ])
  assert.equal(degrades(), 0)
})

test('stale attempt, stale revision, late frames and non-root agents are ignored', () => {
  const { projector, deltas } = setup()
  projector.accept(start('attempt-1', 1))
  projector.accept(chunk(0, 'root', 'attempt-1', 1))
  projector.accept(chunk(1, 'stale-revision', 'attempt-1', 2))
  projector.accept(chunk(1, 'stale-attempt', 'attempt-0', 1))
  projector.accept(chunk(1, 'sub', 'attempt-1', 1, { sessionId: 'sub', agentId: 'sub' }))
  projector.accept(chunk(1, 'other-agent', 'attempt-1', 1, { agentId: 'other' }))
  projector.accept(chunk(1, 'other-session', 'attempt-1', 1, { sessionId: 'other' }))
  projector.accept(end(2, { kind: 'abandoned' }, 'attempt-0', 1))
  projector.accept(chunk(1, 'root2', 'attempt-1', 1))
  projector.accept(end(2, { kind: 'committed', eventType: 'assistant/message' }, 'attempt-1', 1))
  projector.accept(chunk(2, 'late', 'attempt-1', 1))
  assert.deepEqual(deltas, [
    { kind: 'append', text: 'root' },
    { kind: 'append', text: 'root2' },
  ])
})

test('abandoned and assistant/attempt settlements discard the temporary preview', () => {
  for (const outcome of [
    { kind: 'abandoned' as const },
    { kind: 'committed' as const, eventType: 'assistant/attempt' as const },
  ]) {
    const { projector, deltas } = setup()
    projector.accept(start())
    projector.accept(chunk(0, '临时'))
    projector.accept(end(1, outcome))
    assert.deepEqual(deltas, [
      { kind: 'append', text: '临时' },
      { kind: 'replace', text: '' },
    ])

    // A retry starts with a new attempt id/revision and can produce new text.
    projector.accept(start('attempt-2', 2))
    projector.accept(chunk(0, '最终', 'attempt-2', 2))
    projector.accept(end(1, { kind: 'committed', eventType: 'assistant/message' }, 'attempt-2', 2))
    assert.deepEqual(deltas.slice(2), [{ kind: 'append', text: '最终' }])
  }
})

test('a new start while an attempt is active discards the unended temporary segment', () => {
  const { projector, deltas } = setup()
  projector.accept(start('a1', 1))
  projector.accept(chunk(0, '旧尝试', 'a1', 1))
  projector.accept(start('a2', 2))
  projector.accept(chunk(0, '新尝试', 'a2', 2))
  assert.deepEqual(deltas, [
    { kind: 'append', text: '旧尝试' },
    { kind: 'replace', text: '' },
    { kind: 'append', text: '新尝试' },
  ])
})

test('committed assistant/message keeps preview and allows a later step to append', () => {
  const { projector, deltas } = setup()
  projector.accept(start('a1', 1))
  projector.accept(chunk(0, '第一段', 'a1', 1))
  projector.accept(end(1, { kind: 'committed', eventType: 'assistant/message' }, 'a1', 1))
  projector.accept(start('a2', 2))
  projector.accept(chunk(0, '第二段', 'a2', 2))
  assert.deepEqual(deltas, [
    { kind: 'append', text: '第一段' },
    { kind: 'append', text: '第二段' },
  ])
})

test('connection loss clears emitted preview once, degrades to final, and ignores later frames', () => {
  const { projector, deltas, degrades } = setup()
  projector.accept(start())
  projector.accept(chunk(0, '半句'))
  projector.disconnect()
  projector.disconnect()
  projector.accept(chunk(1, '不应显示'))
  assert.deepEqual(deltas, [
    { kind: 'append', text: '半句' },
    { kind: 'replace', text: '' },
  ])
  assert.equal(projector.degraded, true)
  assert.equal(degrades(), 0)
})

test('a reorder gap beyond the window degrades once and clears preview', () => {
  const { projector, deltas, degrades } = setup(2)
  projector.accept(start())
  projector.accept(chunk(0, 'A'))
  projector.accept(chunk(5, 'far'))
  assert.deepEqual(deltas, [
    { kind: 'append', text: 'A' },
    { kind: 'replace', text: '' },
  ])
  assert.equal(projector.degraded, true)
  assert.equal(degrades(), 1)
  projector.accept(chunk(1, 'late'))
  assert.equal(deltas.length, 2)
})

test('chunks before start and events after finish never emit', () => {
  const { projector, deltas } = setup()
  projector.accept(chunk(0, 'orphan'))
  projector.accept(start())
  projector.accept(chunk(0, 'ok'))
  projector.finish()
  projector.accept(chunk(1, 'after-finish'))
  projector.disconnect()
  assert.deepEqual(deltas, [{ kind: 'append', text: 'ok' }])
})
