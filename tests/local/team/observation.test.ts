import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import { TeamSnapshotSchema } from '../../../shared/team-contract.ts'
import { createTeamService } from '../../../server/team/index.ts'
import { modeEvent, notification, minutes, sessionEvent, taskEvent, tempRoot } from './helpers.ts'

const ROOT_ID = 'native-root-session-01'
const CHILD_A = 'native-child-session-a'
const CHILD_B = 'native-child-session-b'
const GRANDCHILD = 'native-grandchild-session-c'
const UNKNOWN_SESSION = 'native-unknown-session-x'
const CONVERSATION = randomUUID()

function createObservedService(nowRef: { value: number }) {
  const rootDir = tempRoot()
  const service = createTeamService({
    rootDir,
    principalId: 'local-owner',
    now: () => nowRef.value,
    getNativeSession: async (conversationId) => (conversationId === CONVERSATION ? ROOT_ID : null),
  })
  return { rootDir, service }
}

test('unobserved and old conversations report observed:false with no native ids', async () => {
  const rootDir = tempRoot()
  const oldNative = 'native-old-session-123'
  const service = createTeamService({
    rootDir,
    principalId: 'local-owner',
    getNativeSession: async () => oldNative,
  })
  const snap = await service.snapshot(CONVERSATION)
  assert.equal(snap.native.observed, false)
  assert.equal(snap.native.rootRef, null)
  assert.equal(snap.scope.conversationId, CONVERSATION)
  assert.equal(snap.scope.rootRef, null)
  assert.equal(snap.scope.projectRef, null)
  assert.deepEqual(snap.mode, { enabled: null, status: 'unknown' })
  assert.deepEqual(snap.members, [])
  assert.deepEqual(snap.tasks, [])
  assert.deepEqual(snap.activities, [])
  assert.equal(snap.capabilities.observeTree, false)
  assert.equal(snap.capabilities.readBoard, false)
  assert.equal(snap.capabilities.readActivity, false)
  assert.equal(snap.capabilities.setMode, false)
  assert.equal(snap.capabilities.note, true)
  assert.equal(TeamSnapshotSchema.safeParse(snap).success, true)
  assert.equal(JSON.stringify(snap).includes(oldNative), false)

  const noBinding = createTeamService({ rootDir, principalId: 'local-owner' })
  const snapNull = await noBinding.snapshot(null)
  assert.equal(snapNull.native.observed, false)
  assert.equal(snapNull.scope.conversationId, null)
  assert.equal(snapNull.room.id, 'local')
  assert.equal(TeamSnapshotSchema.safeParse(snapNull).success, true)
  rmSync(rootDir, { recursive: true, force: true })
})

test('subagent.started/finished and session.status build the observed member tree', async () => {
  const nowRef = { value: minutes(1) }
  const { rootDir, service } = createObservedService(nowRef)
  const conv = CONVERSATION

  service.observeNativeNotification(ROOT_ID, notification('session.status', { sessionId: ROOT_ID, status: 'running' }))
  service.observeNativeNotification(
    ROOT_ID,
    notification('subagent.started', { parentSessionId: ROOT_ID, childSessionId: CHILD_A }),
  )
  service.observeNativeNotification(
    ROOT_ID,
    notification('subagent.started', { parentSessionId: CHILD_A, childSessionId: GRANDCHILD }),
  )
  service.observeNativeNotification(
    ROOT_ID,
    notification('subagent.started', { parentSessionId: ROOT_ID, childSessionId: CHILD_B }),
  )

  let snap = await service.snapshot(conv)
  assert.equal(snap.native.observed, true)
  assert.ok(snap.native.rootRef !== null && snap.native.rootRef !== ROOT_ID)
  assert.match(snap.native.rootRef!, /^s-[0-9a-f]{12}$/)
  assert.equal(snap.members.length, 4)
  const root = snap.members.find((m) => m.sessionKind === 'root')!
  assert.equal(root.memberRef, snap.native.rootRef)
  assert.equal(root.parentRef, null)
  assert.equal(root.status, 'running')
  assert.equal(root.roleLabel, '主控')
  const childrenOfRoot = snap.members.filter((m) => m.parentRef === root.memberRef)
  const grandchildren = snap.members.filter((m) => m.parentRef !== root.memberRef && m.sessionKind === 'subagent')
  assert.equal(childrenOfRoot.length, 2)
  assert.equal(grandchildren.length, 1)
  assert.equal(grandchildren[0]!.parentRef, childrenOfRoot[0]!.memberRef)
  for (const member of snap.members) {
    if (member.sessionKind === 'root') continue
    assert.equal(member.status, 'running')
    assert.equal(member.roleLabel, '执行成员')
    assert.ok(snap.members.some((parent) => parent.memberRef === member.parentRef))
  }
  assert.equal(snap.members.every((m) => m.source === 'native'), true)

  // Unknown and late sessions are ignored.
  service.observeNativeNotification(ROOT_ID, notification('subagent.started', { parentSessionId: UNKNOWN_SESSION, childSessionId: 'late-child' }))
  service.observeNativeNotification(ROOT_ID, notification('session.status', { sessionId: 'late-child', status: 'running' }))
  service.observeNativeNotification(ROOT_ID, notification('subagent.finished', {
    parentSessionId: ROOT_ID,
    childSessionId: 'late-child',
    provider: 'spawn',
    status: 'ok',
    stopReason: 'completed',
    lastAssistantMessage: [{ type: 'text', text: 'LATE_SECRET_TEXT' }],
  }))
  snap = await service.snapshot(conv)
  assert.equal(snap.members.length, 4)
  assert.equal(JSON.stringify(snap).includes('LATE_SECRET_TEXT'), false)

  // Finishing a child with ok never persists lastAssistantMessage text.
  const targetChildRef = grandchildren[0]!.parentRef
  service.observeNativeNotification(ROOT_ID, notification('subagent.finished', {
    parentSessionId: ROOT_ID,
    childSessionId: CHILD_A,
    provider: 'spawn',
    status: 'ok',
    stopReason: 'completed',
    lastAssistantMessage: [{ type: 'text', text: 'SECRET_FINAL_ASSISTANT' }],
  }))
  // Idle after the terminal outcome must not downgrade the finished state.
  service.observeNativeNotification(ROOT_ID, notification('session.status', { sessionId: CHILD_A, status: 'idle' }))
  service.observeNativeNotification(ROOT_ID, notification('subagent.finished', {
    parentSessionId: ROOT_ID,
    childSessionId: CHILD_B,
    status: 'error',
    stopReason: 'failed',
    provider: 'spawn',
    lastAssistantMessage: [{ type: 'text', text: 'SECRET_ERROR_ASSISTANT' }],
  }))
  service.observeNativeNotification(ROOT_ID, notification('session.status', { sessionId: ROOT_ID, status: 'idle' }))
  snap = await service.snapshot(conv)
  const finished = snap.members.find((m) => m.memberRef === targetChildRef)!
  assert.equal(finished.status, 'finished')
  assert.equal(finished.lastOutcome, 'ok')
  assert.equal('lastSummary' in finished, false)
  const errored = snap.members.find(
    (m) => m.sessionKind === 'subagent' && m.parentRef === root.memberRef && m.memberRef !== targetChildRef,
  )!
  assert.equal(errored.status, 'error')
  assert.equal(errored.lastOutcome, 'error')
  const rootAfter = snap.members.find((m) => m.sessionKind === 'root')!
  assert.equal(rootAfter.status, 'idle')
  const serialized = JSON.stringify(snap)
  for (const secret of [
    ROOT_ID, CHILD_A, CHILD_B, GRANDCHILD, UNKNOWN_SESSION,
    'SECRET_FINAL_ASSISTANT', 'SECRET_ERROR_ASSISTANT', 'LATE_SECRET_TEXT',
  ]) {
    assert.equal(serialized.includes(secret), false, `snapshot must not leak ${secret}`)
  }
  assert.equal(TeamSnapshotSchema.safeParse(snap).success, true)
  rmSync(rootDir, { recursive: true, force: true })
})

test('task revisions, readiness, tombstones and owner display names are projected safely', async () => {
  const nowRef = { value: minutes(2) }
  const { rootDir, service } = createObservedService(nowRef)
  const conv = CONVERSATION
  service.observeNativeNotification(ROOT_ID, notification('subagent.started', { parentSessionId: ROOT_ID, childSessionId: CHILD_A }))

  // Mode is root-only and unknown until observed.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, modeEvent(true)))
  let snap = await service.snapshot(conv)
  assert.deepEqual(snap.mode, { enabled: null, status: 'unknown' })
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, modeEvent(true, minutes(2))))
  snap = await service.snapshot(conv)
  assert.deepEqual(snap.mode, { enabled: true, status: 'on' })
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, modeEvent('yes')))
  snap = await service.snapshot(conv)
  assert.deepEqual(snap.mode, { enabled: true, status: 'on' })
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, modeEvent(false)))
  snap = await service.snapshot(conv)
  assert.deepEqual(snap.mode, { enabled: false, status: 'off' })

  // Task T1: pending, unblocked -> ready, root-owned and renamed by ownerName.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-1',
    revision: 1,
    subject: '提取卖点',
    description: '列出有依据的卖点',
    status: 'pending',
    ownerId: ROOT_ID,
    ownerName: '乔木',
    blockedBy: [],
    writeScopes: ['docs/'],
  })))
  // Task T2 depends on T1; unknown blocker T9 keeps the third task not ready.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-2',
    revision: 1,
    subject: '写文案',
    description: '按卖点写三条',
    status: 'pending',
    blockedBy: ['task-1'],
    writeScopes: ['copy/'],
  })))
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-3',
    revision: 1,
    subject: '待依赖',
    description: '前置任务尚未观察',
    status: 'pending',
    ownerId: CHILD_A,
    ownerName: '阿言',
    blockedBy: ['task-9'],
  })))
  snap = await service.snapshot(conv)
  assert.equal(snap.tasks.length, 3)
  const t1 = snap.tasks.find((t) => t.subject === '提取卖点')!
  const t2 = snap.tasks.find((t) => t.subject === '写文案')!
  const t3 = snap.tasks.find((t) => t.subject === '待依赖')!
  assert.equal(t1.ready, true, 'pending task with no blockers is ready')
  assert.equal(t1.revision, 1)
  assert.deepEqual(t1.writeScopes, ['docs/'])
  assert.equal(t1.description, '列出有依据的卖点')
  assert.equal(t2.ready, false, 'pending task with pending blocker is not ready')
  assert.deepEqual(t2.blockedBy, [t1.taskRef])
  assert.equal(t3.ready, false, 'unknown blocker is never ready')
  assert.match(t1.taskRef, /^t-[0-9a-f]{12}$/)
  assert.match(t2.taskRef, /^t-[0-9a-f]{12}$/)
  const rootMember = snap.members.find((m) => m.sessionKind === 'root')!
  const childMember = snap.members.find((m) => m.sessionKind === 'subagent')!
  assert.equal(rootMember.displayName, '乔木')
  assert.equal(childMember.displayName, '阿言')
  assert.equal(t1.ownerRef, rootMember.memberRef)
  assert.equal(t3.ownerRef, childMember.memberRef)
  assert.deepEqual(rootMember.taskRefs, [t1.taskRef])
  assert.deepEqual(childMember.taskRefs, [t3.taskRef])

  // Revisions: in_progress then completed; stale/duplicate revisions ignored.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-1',
    revision: 2,
    subject: '提取卖点',
    description: '列出有依据的卖点',
    status: 'in_progress',
    ownerId: ROOT_ID,
    ownerName: '乔木',
  })))
  snap = await service.snapshot(conv)
  assert.equal(snap.tasks.find((t) => t.taskRef === t1.taskRef)!.status, 'in_progress')
  assert.equal(snap.tasks.find((t) => t.taskRef === t1.taskRef)!.ready, false)
  assert.equal(snap.tasks.find((t) => t.taskRef === t2.taskRef)!.ready, false)

  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-1',
    revision: 3,
    subject: '提取卖点（完成）',
    description: '已交',
    status: 'completed',
    ownerId: ROOT_ID,
    ownerName: '乔木',
  })))
  // Stale revision 1 with different content must not overwrite revision 3.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-1',
    revision: 1,
    subject: 'STALE_SUBJECT',
    description: 'STALE',
    status: 'pending',
    ownerId: ROOT_ID,
    ownerName: '旧名字',
  })))
  snap = await service.snapshot(conv)
  const t1Done = snap.tasks.find((t) => t.taskRef === t1.taskRef)!
  assert.equal(t1Done.revision, 3)
  assert.equal(t1Done.status, 'completed')
  assert.equal(t1Done.subject, '提取卖点（完成）')
  assert.equal(snap.members.find((m) => m.sessionKind === 'root')!.displayName, '乔木')
  assert.equal(snap.tasks.find((t) => t.taskRef === t2.taskRef)!.ready, true, 'blocker completed -> pending task becomes ready')

  // Deleted tombstone leaves the board, still blocks dependents.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-4',
    revision: 1,
    subject: '已删任务',
    description: '',
    status: 'pending',
  })))
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-4',
    revision: 2,
    subject: '已删任务',
    description: '',
    status: 'deleted',
  })))
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-5',
    revision: 1,
    subject: '依赖已删任务',
    description: '',
    status: 'pending',
    blockedBy: ['task-4'],
  })))
  // Old event version is ignored.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, taskEvent({
    id: 'task-version-1',
    revision: 1,
    subject: '旧版本格式',
    status: 'pending',
  }, { version: 1 })))
  // Child sessions cannot write the root board.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, taskEvent({
    id: 'child-task',
    revision: 1,
    subject: '子会话伪造任务',
    status: 'pending',
  })))
  snap = await service.snapshot(conv)
  assert.equal(snap.tasks.some((t) => t.subject === '已删任务'), false)
  assert.equal(snap.tasks.some((t) => t.subject === '旧版本格式'), false)
  assert.equal(snap.tasks.some((t) => t.subject === '子会话伪造任务'), false)
  assert.equal(snap.tasks.find((t) => t.subject === '依赖已删任务')!.ready, false)
  assert.equal(snap.tasks.find((t) => t.taskRef === t1.taskRef)!.status, 'completed')
  // A soft-deleted task no longer appears in owner taskRefs.
  assert.deepEqual(snap.members.find((m) => m.sessionKind === 'root')!.taskRefs, [t1.taskRef])
  const serialized = JSON.stringify(snap)
  for (const raw of [ROOT_ID, CHILD_A, 'task-1', 'task-2', 'task-3', 'task-4', 'task-5', 'STALE_SUBJECT']) {
    assert.equal(serialized.includes(raw), false, `snapshot must not leak raw id ${raw}`)
  }
  assert.equal(TeamSnapshotSchema.safeParse(snap).success, true)
  rmSync(rootDir, { recursive: true, force: true })
})

test('tool, summary and turn observations are sanitized, bounded and timestamped', async () => {
  const nowRef = { value: minutes(5) }
  const { rootDir, service } = createObservedService(nowRef)
  const conv = CONVERSATION
  service.observeNativeNotification(ROOT_ID, notification('subagent.started', { parentSessionId: ROOT_ID, childSessionId: CHILD_A }))
  let snap = await service.snapshot(conv)
  const childRef = snap.members.find((m) => m.sessionKind === 'subagent')!.memberRef

  // tool/call with arguments + tool/result with content must never be stored.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'tool/call',
    seq: 10,
    time: minutes(5),
    data: { turn: 1, step: 1, callId: 'call-secret-id-1', name: 'bash', arguments: '{"cmd":"ARG_SECRET_1"}' },
  }))
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'tool/result',
    seq: 11,
    time: minutes(5) + 20,
    data: {
      turn: 1,
      step: 1,
      message: { role: 'tool', toolCallId: 'call-secret-id-1', isError: false, content: [{ type: 'text', text: 'RESULT_SECRET_1' }] },
      error: { name: 'x', code: 'y', reason: 'ERROR_SECRET_1' },
    },
  }))
  // Unsafe name and error flag.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'tool/call',
    timestamp: minutes(5) + 30,
    data: { callId: 'call-2', name: '!!!', arguments: 'ARG_SECRET_2' },
  }))
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'tool/result',
    ts: minutes(5) + 40,
    data: { message: { toolCallId: 'call-2', isError: true, content: [{ type: 'text', text: 'RESULT_SECRET_2' }] } },
  }))
  // Result without a matching call is ignored.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'tool/result',
    time: minutes(5) + 45,
    data: { message: { toolCallId: 'missing-call', isError: false, content: [] } },
  }))
  // No timestamp anywhere -> observed time with timeKnown=false.
  nowRef.value = minutes(6)
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, {
    type: 'tool/call',
    data: { callId: 'call-3', name: 'read_file', arguments: 'ARG_SECRET_3' },
  }))

  snap = await service.snapshot(conv)
  assert.equal(snap.activities.length, 3)
  const call1 = snap.activities.find((a) => a.toolName === 'bash')!
  assert.equal(call1.kind, 'tool')
  assert.equal(call1.status, 'done')
  assert.equal(call1.actorRef, childRef)
  assert.equal(call1.actorKind, 'subagent')
  assert.equal(call1.occurredAt, minutes(5))
  assert.equal(call1.timeKnown, true)
  assert.equal(call1.endedAt, minutes(5) + 20)
  assert.equal(call1.endedTimeKnown, true)
  assert.match(call1.activityRef, /^a-[0-9a-f]{12}$/)
  assert.match(call1.callRef!, /^c-[0-9a-f]{12}$/)
  const call2 = snap.activities.find((a) => a.toolName === 'unknown')!
  assert.equal(call2.status, 'error')
  assert.equal(call2.occurredAt, minutes(5) + 30)
  assert.equal(call2.timeKnown, true)
  const call3 = snap.activities.find((a) => a.toolName === 'read_file')!
  assert.equal(call3.occurredAt, minutes(6))
  assert.equal(call3.timeKnown, false)
  assert.equal(call3.status, 'started')

  // Child assistant/message keeps only plain text blocks, bounded to 500 code points.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'assistant/message',
    time: minutes(6) + 10,
    data: {
      message: {
        role: 'assistant',
        content: [
          { type: 'reasoning', text: 'REASONING_SECRET' },
          { type: 'text', text: '进度：已完成初稿' },
        ],
      },
    },
  }))
  // Root assistant text is never stored anywhere.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, {
    type: 'assistant/message',
    time: minutes(6) + 11,
    data: { message: { role: 'assistant', content: [{ type: 'text', text: 'ROOT_SECRET_TEXT' }] } },
  }))
  snap = await service.snapshot(conv)
  let child = snap.members.find((m) => m.memberRef === childRef)!
  assert.equal(child.lastSummary, '进度：已完成初稿')
  assert.equal('lastSummary' in snap.members.find((m) => m.sessionKind === 'root')!, false)

  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'assistant/message',
    data: { message: { content: [{ type: 'text', text: '长'.repeat(600) }] } },
  }))
  snap = await service.snapshot(conv)
  child = snap.members.find((m) => m.memberRef === childRef)!
  assert.equal([...child.lastSummary!].length, 500)

  // turn/start + turn/end pair into one activity with a whitelisted outcome.
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'turn/start',
    time: minutes(7),
    data: { turn: 1 },
  }))
  service.observeNativeNotification(ROOT_ID, sessionEvent(CHILD_A, {
    type: 'turn/end',
    time: minutes(7) + 50,
    data: { turn: 1, reason: { kind: 'completed' } },
  }))
  // Unmatched turn/end still records an ended turn activity.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, {
    type: 'turn/end',
    data: { turn: 2, reason: { kind: 'SECRET_REASON_KIND' } },
  }))
  snap = await service.snapshot(conv)
  const turns = snap.activities.filter((a) => a.kind === 'turn')
  assert.equal(turns.length, 2)
  const turn1 = turns.find((a) => a.turn === 1)!
  assert.equal(turn1.status, 'ended')
  assert.equal(turn1.turnOutcome, 'completed')
  assert.equal(turn1.occurredAt, minutes(7))
  assert.equal(turn1.endedAt, minutes(7) + 50)
  const turn2 = turns.find((a) => a.turn === 2)!
  assert.equal(turn2.turnOutcome, 'unknown')
  assert.equal(turn2.timeKnown, false)

  // Malformed events are isolated and leave a sanitized failure code.
  service.observeNativeNotification(ROOT_ID, { method: 'session.event', params: { sessionId: ROOT_ID, event: null } })
  service.observeNativeNotification(ROOT_ID, { method: 'session.event' })
  service.observeNativeNotification(ROOT_ID, { method: 'session.status', params: { sessionId: ROOT_ID, status: 'weird' } })
  snap = await service.snapshot(conv)
  assert.equal(typeof snap.failure, 'string')
  assert.equal(snap.activities.length, 5)
  assert.equal(TeamSnapshotSchema.safeParse(snap).success, true)

  const serialized = JSON.stringify(snap)
  for (const secret of [
    'ARG_SECRET_1', 'RESULT_SECRET_1', 'ERROR_SECRET_1', 'ARG_SECRET_2', 'RESULT_SECRET_2', 'ARG_SECRET_3',
    'call-secret-id-1', 'call-2', 'missing-call', 'REASONING_SECRET', 'ROOT_SECRET_TEXT',
    'SECRET_REASON_KIND', ROOT_ID, CHILD_A,
  ]) {
    assert.equal(serialized.includes(secret), false, `snapshot must not leak ${secret}`)
  }
  rmSync(rootDir, { recursive: true, force: true })
})

test('activities stay bounded to the latest 100 and dropping evicts call pairing', async () => {
  const nowRef = { value: minutes(8) }
  const { rootDir, service } = createObservedService(nowRef)
  for (let i = 0; i < 150; i += 1) {
    service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, {
      type: 'tool/call',
      time: minutes(8) + i,
      data: { callId: `call-${i}`, name: 'bash', arguments: `SECRET_${i}` },
    }))
  }
  // Result for an evicted early call must be ignored.
  service.observeNativeNotification(ROOT_ID, sessionEvent(ROOT_ID, {
    type: 'tool/result',
    time: minutes(9),
    data: { message: { toolCallId: 'call-0', isError: true, content: [] } },
  }))
  const snap = await service.snapshot(CONVERSATION)
  assert.equal(snap.activities.length, 100)
  assert.equal(snap.activities[0]!.occurredAt, minutes(8) + 50)
  assert.equal(snap.activities.at(-1)!.occurredAt, minutes(8) + 149)
  assert.equal(snap.activities.every((a) => a.status === 'started'), true)
  assert.equal(TeamSnapshotSchema.safeParse(snap).success, true)
  rmSync(rootDir, { recursive: true, force: true })
})
