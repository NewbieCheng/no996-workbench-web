import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Receipt, TurnRequest } from '../../../shared/workbench-contract.ts'
import {
  TeamMessagesResultSchema,
  TeamNoteResultSchema,
  TeamSendResultSchema,
  TeamSnapshotSchema,
} from '../../../shared/team-contract.ts'
import { createTeamService, handleTeamRoute } from '../../../server/team/index.ts'
import type { TeamService } from '../../../server/team/index.ts'
import type { Scope } from '../../../shared/workbench-port.ts'
import { minutes, tempRoot } from './helpers.ts'

const CONV = '11111111-1111-4111-8111-111111111111'
const OTHER_CONV = '22222222-2222-4222-8222-222222222222'

interface SubmitCall {
  scope: Scope
  conversationId: string
  body: TurnRequest
}

function makeReceipt(body: TurnRequest, conversationId = CONV, state: Receipt['state'] = 'accepted'): Receipt {
  return { conversationId, requestId: body.requestId, runId: randomUUID(), state }
}

async function post(
  service: TeamService,
  route: 'snapshot' | 'send' | 'note' | 'messages',
  body: unknown,
  method = 'POST',
): Promise<{ status: number; body: any }> {
  const result = await handleTeamRoute({ method, path: `/local/v1/team/${route}`, body, service })
  assert.ok(result !== null)
  return result as { status: number; body: any }
}

test('notes are local, idempotent, persisted and readable through /messages', async () => {
  const rootDir = tempRoot()
  const nowRef = { value: minutes(10) }
  let submitCalls = 0
  const service = createTeamService({
    rootDir,
    principalId: 'local-owner',
    now: () => nowRef.value,
    getNativeSession: async () => null,
    submitTurn: async (_scope, conversationId, body) => {
      submitCalls += 1
      return makeReceipt(body, conversationId)
    },
  })
  const roomA = (await service.snapshot(CONV)).room.id
  assert.match(roomA, /^room_[0-9a-f]{12}$/)

  const noteRequestId = randomUUID()
  const noteBody = { conversationId: CONV, requestId: noteRequestId, text: '记一下，明天讨论第二条改法' }
  const first = await post(service, 'note', noteBody)
  assert.equal(first.status, 200)
  const firstParsed = TeamNoteResultSchema.parse(first.body)
  assert.equal(firstParsed.message.kind, 'note')
  assert.equal(firstParsed.message.actor, 'user')
  assert.equal(firstParsed.message.roomId, roomA)
  assert.equal(firstParsed.message.requestId, noteRequestId)
  assert.equal(firstParsed.message.text, noteBody.text)
  assert.match(firstParsed.message.messageRef, /^m-[0-9a-f]{12}$/)
  assert.match(firstParsed.message.actorRef, /^u-[0-9a-f]{12}$/)
  assert.equal(JSON.stringify(first.body).includes('local-owner'), false)
  assert.equal(submitCalls, 0, 'a note must never call the model/submit path')

  // Same requestId + same room + same text returns the original message.
  nowRef.value = minutes(11)
  const retry = await post(service, 'note', noteBody)
  assert.equal(retry.status, 200)
  assert.deepEqual(TeamNoteResultSchema.parse(retry.body), firstParsed)
  assert.equal(submitCalls, 0)

  // Same requestId with different text conflicts and adds nothing.
  const conflict = await post(service, 'note', { ...noteBody, text: '不同内容' })
  assert.equal(conflict.status, 409)
  assert.equal(conflict.body.error.code, 'REQUEST_CONFLICT')

  const listed = await post(service, 'messages', { roomId: roomA })
  assert.equal(listed.status, 200)
  const listParsed = TeamMessagesResultSchema.parse(listed.body)
  assert.equal(listParsed.messages.length, 1)
  assert.deepEqual(listParsed.messages[0], firstParsed.message)

  // Default room without conversationId is 'local'.
  const localNote = await post(service, 'note', { requestId: randomUUID(), text: '本地默认群备注' })
  assert.equal(localNote.status, 200)
  assert.equal(TeamNoteResultSchema.parse(localNote.body).message.roomId, 'local')
  const localList = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: 'local' })).body)
  assert.equal(localList.room.id, 'local')
  assert.equal(localList.messages.length, 1)
  assert.equal(localList.messages[0]!.text, '本地默认群备注')

  // Snapshot messages include the room history and the room object.
  const snap = TeamSnapshotSchema.parse((await post(service, 'snapshot', { conversationId: CONV })).body)
  assert.equal(snap.room.id, roomA)
  assert.equal(snap.messages.length, 1)
  assert.equal(snap.messages[0]!.text, noteBody.text)

  // limit returns the most recent messages in chronological order.
  for (let i = 1; i <= 5; i += 1) {
    nowRef.value = minutes(20 + i)
    const added = await post(service, 'note', { conversationId: CONV, requestId: randomUUID(), text: `追加 ${i}` })
    assert.equal(added.status, 200)
  }
  const limited = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: roomA, limit: 2 })).body)
  assert.deepEqual(limited.messages.map((m) => m.text), ['追加 4', '追加 5'])

  // Persisted to <rootDir>/workbench/team/state.json; a new instance reloads it.
  const statePath = join(rootDir, 'workbench', 'team', 'state.json')
  const persisted = JSON.parse(readFileSync(statePath, 'utf8')) as { version: number; rooms: unknown[]; requests: unknown[] }
  assert.equal(persisted.version, 1)
  assert.equal(persisted.rooms.length, 2)

  const reopened = createTeamService({ rootDir, principalId: 'local-owner', now: () => minutes(30), getNativeSession: async () => null })
  const reopenedList = TeamMessagesResultSchema.parse((await post(reopened, 'messages', { roomId: roomA })).body)
  assert.equal(reopenedList.messages.length, 6)
  const reopenedRetry = await post(reopened, 'note', noteBody)
  assert.equal(reopenedRetry.status, 200)
  assert.equal(TeamNoteResultSchema.parse(reopenedRetry.body).message.messageRef, firstParsed.message.messageRef)
  assert.equal(TeamNoteResultSchema.parse(reopenedRetry.body).message.createdAt, firstParsed.message.createdAt)
  const afterRetry = TeamMessagesResultSchema.parse((await post(reopened, 'messages', { roomId: roomA })).body)
  assert.equal(afterRetry.messages.length, 6, 'idempotent retry after reload adds no duplicate')
  assert.equal(submitCalls, 0)
  rmSync(rootDir, { recursive: true, force: true })
})

test('send delegates to injected submitTurn, records one message and is idempotent', async () => {
  const rootDir = tempRoot()
  const calls: SubmitCall[] = []
  let failNext: unknown = null
  const service = createTeamService({
    rootDir,
    principalId: 'local-owner',
    getNativeSession: async () => null,
    submitTurn: async (scope, conversationId, body) => {
      calls.push({ scope, conversationId, body })
      if (failNext !== null) {
        const error = failNext
        failNext = null
        throw error
      }
      return makeReceipt(body, conversationId)
    },
  })
  const requestId = randomUUID()
  const body = { conversationId: CONV, requestId, text: '只改第二条，交阿言，之后复核' }
  const first = await post(service, 'send', body)
  assert.equal(first.status, 200)
  const parsed = TeamSendResultSchema.parse(first.body)
  assert.equal(calls.length, 1)
  assert.equal(calls[0]!.conversationId, CONV)
  assert.deepEqual(calls[0]!.scope, { workspaceId: 'local-workbench', principalId: 'local-owner' })
  assert.deepEqual(calls[0]!.body, { requestId, text: body.text })
  assert.equal(parsed.receipt.requestId, requestId)
  assert.equal(parsed.receipt.conversationId, CONV)
  assert.equal(parsed.receipt.state, 'accepted')
  assert.equal(parsed.message.kind, 'user')
  assert.equal(parsed.message.text, body.text)
  assert.equal(parsed.message.requestId, requestId)
  assert.equal(parsed.snapshot?.messages.length, 1)
  assert.equal(parsed.snapshot?.messages[0]!.messageRef, parsed.message.messageRef)

  // Same requestId + same text returns the original message/receipt without re-submitting.
  const retry = await post(service, 'send', body)
  assert.equal(retry.status, 200)
  const retryParsed = TeamSendResultSchema.parse(retry.body)
  assert.deepEqual(retryParsed.receipt, parsed.receipt)
  assert.deepEqual(retryParsed.message, parsed.message)
  assert.equal(calls.length, 1, 'idempotent retry must not call submitTurn again')
  const listed = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: parsed.message.roomId })).body)
  assert.equal(listed.messages.length, 1)

  // Same requestId with different text conflicts without submitting.
  const conflict = await post(service, 'send', { ...body, text: '换一句' })
  assert.equal(conflict.status, 409)
  assert.equal(conflict.body.error.code, 'REQUEST_CONFLICT')
  assert.equal(calls.length, 1)

  // submitTurn failure: mapped failure, no message written, same requestId can be retried.
  const failRequestId = randomUUID()
  const failBody = { conversationId: CONV, requestId: failRequestId, text: '这条先失败' }
  failNext = Object.assign(new Error('内部路径 C:\\secret'), { code: 'BUSY', action: 'wait', status: 409 })
  const failed = await post(service, 'send', failBody)
  assert.equal(failed.status, 409)
  assert.equal(failed.body.error.code, 'BUSY')
  assert.equal(failed.body.error.action, 'wait')
  assert.equal(JSON.stringify(failed.body).includes('secret'), false)
  assert.equal(calls.length, 2)
  let afterFail = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: parsed.message.roomId })).body)
  assert.equal(afterFail.messages.length, 1, 'failed send must not write a message')

  failNext = new Error('unexpected secret failure at C:\\Users\\private')
  const failedUnknown = await post(service, 'send', { ...failBody, requestId: randomUUID() })
  assert.equal(failedUnknown.status, 500)
  assert.equal(failedUnknown.body.error.code, 'INTERNAL_ERROR')
  assert.equal(JSON.stringify(failedUnknown.body).includes('secret'), false)
  afterFail = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: parsed.message.roomId })).body)
  assert.equal(afterFail.messages.length, 1)

  // Retrying the failed request id now succeeds exactly once.
  const retriedFail = await post(service, 'send', failBody)
  assert.equal(retriedFail.status, 200)
  const retriedParsed = TeamSendResultSchema.parse(retriedFail.body)
  assert.equal(retriedParsed.receipt.state, 'accepted')
  const countAfter = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: parsed.message.roomId })).body)
  assert.equal(countAfter.messages.length, 2)

  // A fresh service instance replays stored receipts without calling submitTurn.
  let reopenedSubmitCalls = 0
  const reopened = createTeamService({
    rootDir,
    principalId: 'local-owner',
    getNativeSession: async () => null,
    submitTurn: async () => {
      reopenedSubmitCalls += 1
      throw new Error('must not be called for a stored receipt')
    },
  })
  const replay = await post(reopened, 'send', body)
  assert.equal(replay.status, 200)
  const replayParsed = TeamSendResultSchema.parse(replay.body)
  assert.deepEqual(replayParsed.receipt, parsed.receipt)
  assert.deepEqual(replayParsed.message, parsed.message)
  assert.equal(reopenedSubmitCalls, 0)
  const replayList = TeamMessagesResultSchema.parse((await post(reopened, 'messages', { roomId: parsed.message.roomId })).body)
  assert.equal(replayList.messages.length, 2)
  rmSync(rootDir, { recursive: true, force: true })
})

test('send without a wired submit channel fails closed and writes no message', async () => {
  const rootDir = tempRoot()
  const service = createTeamService({ rootDir, principalId: 'local-owner', getNativeSession: async () => null })
  const requestId = randomUUID()
  const result = await post(service, 'send', { conversationId: CONV, requestId, text: '没人接线时不该成功' })
  assert.equal(result.status, 503)
  assert.equal(result.body.error.code, 'RUNTIME_FAILED')
  assert.equal(result.body.error.action, 'reconnect')
  assert.match(result.body.error.message, /未发送/)
  const snap = TeamSnapshotSchema.parse((await post(service, 'snapshot', { conversationId: CONV })).body)
  assert.equal(snap.messages.length, 0)
  assert.equal(snap.capabilities.sendToLead, false)

  // conversationId null is rejected before any submit attempt.
  const nullConv = await post(service, 'send', { conversationId: null, requestId: randomUUID(), text: '无会话' })
  assert.equal(nullConv.status, 400)
  assert.equal(nullConv.body.error.code, 'INVALID_INPUT')
  assert.equal(TeamSnapshotSchema.parse((await post(service, 'snapshot', { conversationId: null })).body).messages.length, 0)
  rmSync(rootDir, { recursive: true, force: true })
})

test('handleTeamRoute validates paths, methods and strict bodies', async () => {
  const rootDir = tempRoot()
  const service = createTeamService({ rootDir, principalId: 'local-owner', getNativeSession: async () => null })
  assert.equal(await handleTeamRoute({ method: 'POST', path: '/local/v1/status', body: {}, service }), null)
  assert.equal(await handleTeamRoute({ method: 'POST', path: '/local/v1/team', body: {}, service }) !== null, true)

  const wrongMethod = await post(service, 'snapshot', { conversationId: null }, 'GET')
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.body.error.code, 'INVALID_INPUT')
  assert.equal(wrongMethod.body.error.action, 'none')

  const unknownRoute = await handleTeamRoute({ method: 'POST', path: '/local/v1/team/unknown', body: {}, service })
  assert.equal(unknownRoute?.status, 404)
  assert.equal((unknownRoute?.body as any).error.code, 'NOT_FOUND')

  for (const body of [{}, { conversationId: 'not-a-uuid' }, { conversationId: null, extra: 1 }, null]) {
    const result = await post(service, 'snapshot', body)
    assert.equal(result.status, 400)
    assert.equal(result.body.error.code, 'INVALID_INPUT')
    assert.equal(result.body.error.action, 'review')
  }
  const okSnapshot = await post(service, 'snapshot', { conversationId: null })
  assert.equal(okSnapshot.status, 200)
  assert.equal(TeamSnapshotSchema.safeParse(okSnapshot.body).success, true)

  const sendCases: Array<{ body: unknown; status: number; code: string }> = [
    { body: {}, status: 400, code: 'INVALID_INPUT' },
    { body: { conversationId: CONV, requestId: 'bad', text: 'x' }, status: 400, code: 'INVALID_INPUT' },
    { body: { conversationId: CONV, requestId: randomUUID(), text: '   ' }, status: 400, code: 'INVALID_INPUT' },
    { body: { conversationId: CONV, requestId: randomUUID(), text: 'a'.repeat(12_001) }, status: 413, code: 'INPUT_TOO_LARGE' },
    { body: { conversationId: CONV, requestId: randomUUID(), text: 'ok', extra: true }, status: 400, code: 'INVALID_INPUT' },
    { body: { conversationId: 'nope', requestId: randomUUID(), text: 'ok' }, status: 400, code: 'INVALID_INPUT' },
  ]
  for (const item of sendCases) {
    const result = await post(service, 'send', item.body)
    assert.equal(result.status, item.status, JSON.stringify(item.body))
    assert.equal(result.body.error.code, item.code)
  }

  const noteCases: Array<{ body: unknown; status: number }> = [
    { body: {}, status: 400 },
    { body: { requestId: randomUUID(), text: 'x', roomId: 'bad room' }, status: 400 },
    { body: { requestId: randomUUID(), text: '' }, status: 400 },
    { body: { requestId: randomUUID(), text: 'a'.repeat(12_001) }, status: 413 },
    { body: { requestId: randomUUID(), text: 'ok\u0000bad' }, status: 400 },
  ]
  for (const item of noteCases) {
    const result = await post(service, 'note', item.body)
    assert.equal(result.status, item.status, JSON.stringify(item.body))
    assert.equal(typeof result.body.error.code, 'string')
  }

  for (const body of [{}, { roomId: 'local', limit: 0 }, { roomId: 'local', limit: 501 }, { roomId: 'local', limit: 'x' }, { roomId: 'bad room' }, null]) {
    const result = await post(service, 'messages', body)
    assert.equal(result.status, 400, JSON.stringify(body))
    assert.equal(result.body.error.code, 'INVALID_INPUT')
  }
  const emptyRoom = await post(service, 'messages', { roomId: 'local' })
  assert.equal(emptyRoom.status, 200)
  assert.deepEqual(TeamMessagesResultSchema.parse(emptyRoom.body), {
    room: { id: 'local', title: '项目工作群' },
    messages: [],
  })
  rmSync(rootDir, { recursive: true, force: true })
})

test('conversation-bound rooms and reverse native lookup stay deterministic', async () => {
  const rootDir = tempRoot()
  const service = createTeamService({
    rootDir,
    principalId: 'local-owner',
    getNativeSession: async (conversationId) => (conversationId === CONV ? 'native-root-1' : null),
    findConversationByNativeSession: async (native) => (native === 'native-root-1' ? CONV : null),
  })
  const roomA = service.resolveRoomId(CONV)
  const roomB = service.resolveRoomId(OTHER_CONV)
  assert.notEqual(roomA, roomB)
  assert.equal(service.resolveRoomId(null), 'local')
  assert.equal(service.resolveRoomId(CONV), roomA)
  assert.equal(await service.resolveConversationId('native-root-1'), CONV)
  assert.equal(await service.resolveConversationId('native-other'), null)
  assert.equal(await service.resolveConversationId('bad\u0000id'), null)

  const note = await post(service, 'note', { conversationId: CONV, requestId: randomUUID(), text: '无 roomId 时按会话分房' })
  assert.equal(note.status, 200)
  assert.equal(TeamNoteResultSchema.parse(note.body).message.roomId, roomA)
  const listedA = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: roomA })).body)
  const listedB = TeamMessagesResultSchema.parse((await post(service, 'messages', { roomId: roomB })).body)
  assert.equal(listedA.messages.length, 1)
  assert.equal(listedB.messages.length, 0)
  const snap = TeamSnapshotSchema.parse((await post(service, 'snapshot', { conversationId: CONV })).body)
  assert.equal(snap.native.observed, false, 'no notification has been observed yet')
  assert.equal(snap.room.id, roomA)
  assert.equal(snap.messages.length, 1)
  rmSync(rootDir, { recursive: true, force: true })
})

test('corrupt team state fails closed without overwriting the file or blocking snapshot reads', async () => {
  const rootDir = tempRoot()
  const teamDir = join(rootDir, 'workbench', 'team')
  mkdirSync(teamDir, { recursive: true })
  const statePath = join(teamDir, 'state.json')
  writeFileSync(statePath, '{not-json', 'utf8')
  const service = createTeamService({ rootDir, principalId: 'local-owner', getNativeSession: async () => null })

  const snap = TeamSnapshotSchema.parse((await post(service, 'snapshot', { conversationId: CONV })).body)
  assert.equal(snap.native.observed, false)
  assert.equal(snap.failure, 'team_state_unreadable')
  assert.equal(snap.capabilities.note, false)
  assert.equal(snap.messages.length, 0)

  const blocked = await post(service, 'note', { conversationId: CONV, requestId: randomUUID(), text: '不应写入损坏文件' })
  assert.equal(blocked.status, 503)
  assert.equal(blocked.body.error.code, 'STORAGE_UNAVAILABLE')
  const listed = await post(service, 'messages', { roomId: 'local' })
  assert.equal(listed.status, 503)
  assert.equal(listed.body.error.code, 'STORAGE_UNAVAILABLE')
  const send = await post(service, 'send', { conversationId: CONV, requestId: randomUUID(), text: '也不发送' })
  assert.equal(send.status, 503)
  assert.equal(send.body.error.code, 'STORAGE_UNAVAILABLE')
  assert.equal(readFileSync(statePath, 'utf8'), '{not-json', 'corrupt state must never be overwritten')
  rmSync(rootDir, { recursive: true, force: true })
})
