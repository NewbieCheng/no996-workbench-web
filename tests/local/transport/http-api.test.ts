import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  EventTicketResponseSchema,
  MAX_INPUT_CODE_POINTS,
  MAX_REQUEST_BYTES,
  ReceiptSchema,
  SnapshotSchema,
  StatusSchema,
} from '../../../shared/workbench-contract.ts'
import type { Failure, Receipt, RunState, Snapshot, Status } from '../../../shared/workbench-contract.ts'
import { bootstrapToken, call, setupServer } from './harness.ts'
import type { HttpResult } from './harness.ts'
import { fakeWorkbenchError } from './fake-workbench.ts'
import type { FakeWorkbench } from './fake-workbench.ts'

function errorOf(result: HttpResult): Failure {
  return (result.json as { error: Failure }).error
}

function turnsPath(conversationId: string): string {
  return `/local/v1/conversations/${conversationId}/turns`
}

test('GET /status validates output and maps WorkbenchPort failures without leaking internals', async (t) => {
  const unexpected: unknown[] = []
  const { server, workbench } = await setupServer(t, { onUnexpectedError: (error) => unexpected.push(error) })
  const token = await bootstrapToken(server)

  const ok = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(ok.status, 200)
  const status = StatusSchema.parse(ok.json) as Status
  assert.equal(status.state, 'ready')
  assert.equal(status.provider, 'openai-codex')
  assert.equal(status.streamMode, 'final')
  assert.equal(ok.headers['cache-control'], 'no-store')
  assert.equal(ok.headers['x-content-type-options'], 'nosniff')
  assert.equal(ok.headers['x-frame-options'], 'DENY')
  assert.equal(ok.headers['referrer-policy'], 'no-referrer')
  assert.match(String(ok.headers['content-security-policy']), /default-src 'none'/)
  assert.equal(workbench.callsOf('status').length, 1)
  assert.deepEqual(workbench.callsOf('status')[0][0], server.scope)

  workbench.handlers.status = async () => {
    throw fakeWorkbenchError('BUSY')
  }
  const busy = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(busy.status, 409)
  assert.equal(errorOf(busy).code, 'BUSY')
  assert.equal(errorOf(busy).action, 'wait')

  workbench.handlers.status = async () => {
    throw fakeWorkbenchError('MODEL_UNAVAILABLE', { message: '模型不可用，请检查原生设置' })
  }
  const unavailable = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(unavailable.status, 503)
  assert.equal(errorOf(unavailable).code, 'MODEL_UNAVAILABLE')
  assert.equal(errorOf(unavailable).action, 'setup')
  assert.equal(errorOf(unavailable).message, '模型不可用，请检查原生设置')

  workbench.handlers.status = async () => {
    throw fakeWorkbenchError('QUOTA_EXHAUSTED', { message: '额度不足', action: 'review' })
  }
  const quota = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(quota.status, 429)
  assert.equal(errorOf(quota).code, 'QUOTA_EXHAUSTED')
  assert.equal(errorOf(quota).action, 'review')

  // Non-WorkbenchError exceptions are replaced by a generic failure and reported to diagnostics only.
  const secretError = new Error('secret-internal-detail token=abc')
  workbench.handlers.status = async () => {
    throw secretError
  }
  const internal = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(internal.status, 500)
  assert.equal(errorOf(internal).code, 'INTERNAL_ERROR')
  assert.equal(errorOf(internal).action, 'review')
  assert.equal(internal.body.includes('secret-internal-detail'), false)
  assert.equal(internal.body.includes('token=abc'), false)
  assert.equal(unexpected.length, 1)
  assert.equal(unexpected[0], secretError)

  // An unknown code or invalid action is not trusted as a public failure.
  workbench.handlers.status = async () => {
    throw Object.assign(new Error('bogus'), { code: 'NOT_A_CODE', action: 'none' })
  }
  const bogus = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(bogus.status, 500)
  assert.equal(errorOf(bogus).code, 'INTERNAL_ERROR')
  assert.equal(unexpected.length, 2)

  // A WorkbenchPort result that violates the shared schema is not forwarded.
  workbench.handlers.status = async () => ({ state: 'nope' }) as unknown as Status
  const malformed = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(malformed.status, 500)
  assert.equal(errorOf(malformed).code, 'INTERNAL_ERROR')
  assert.equal(malformed.body.includes('nope'), false)
})

test('POST /conversations validates strict JSON, passes scope from auth and maps routing errors', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  const origin = server.origin
  const requestId = randomUUID()

  const created = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    json: { requestId },
  })
  assert.equal(created.status, 201)
  assert.deepEqual(created.json, { conversationId: workbench.ids.conversationId })
  assert.equal(workbench.callsOf('create').length, 1)
  const [, passedRequestId] = workbench.callsOf('create')[0]
  assert.equal(passedRequestId, requestId)
  assert.deepEqual(workbench.callsOf('create')[0][0], server.scope)
  assert.notEqual(server.scope.workspaceId, '')

  // Invalid bodies never reach the port.
  const invalidBodies: Array<[string, unknown]> = [
    ['missing requestId', {}],
    ['non-UUID requestId', { requestId: 'c1' }],
    ['extra cwd', { requestId, cwd: '/etc' }],
    ['extra workspaceId', { requestId, workspaceId: 'other' }],
    ['extra model', { requestId, model: 'gpt-x' }],
    ['array', [requestId]],
  ]
  for (const [label, json] of invalidBodies) {
    const result = await call(origin, {
      method: 'POST',
      path: '/local/v1/conversations',
      origin,
      token,
      json,
    })
    assert.equal(result.status, 400, label)
    assert.equal(errorOf(result).code, 'INVALID_INPUT', label)
  }
  assert.equal(workbench.callsOf('create').length, 1)

  // Non-JSON content types and malformed JSON are rejected.
  const wrongType = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ requestId }),
  })
  assert.equal(wrongType.status, 400)
  const noType = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    body: JSON.stringify({ requestId }),
  })
  assert.equal(noType.status, 400)
  const badJson = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    headers: { 'content-type': 'application/json' },
    body: '{"requestId":',
  })
  assert.equal(badJson.status, 400)
  const bodyArray = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    headers: { 'content-type': 'application/json' },
    body: '[]',
  })
  assert.equal(bodyArray.status, 400)
  assert.equal(workbench.callsOf('create').length, 1)

  // Unauthenticated requests are rejected before routing.
  const noAuthUnknown = await call(origin, { path: '/local/v1/nope' })
  assert.equal(noAuthUnknown.status, 401)
  const noAuthEvents = await call(origin, { path: '/local/v1/conversations', method: 'GET' })
  assert.equal(noAuthEvents.status, 401)

  // Once authenticated, unsupported methods are 405 with Allow; unknown routes are 404.
  const listMethod = await call(origin, { path: '/local/v1/conversations', method: 'GET', token })
  assert.equal(listMethod.status, 405)
  assert.equal(errorOf(listMethod).code, 'INVALID_INPUT')
  assert.equal(listMethod.headers.allow, 'POST')
  const deleteMethod = await call(origin, {
    method: 'DELETE',
    path: `/local/v1/conversations/${workbench.ids.conversationId}`,
    origin,
    token,
  })
  assert.equal(deleteMethod.status, 405)
  assert.equal(deleteMethod.headers.allow, 'GET')
  const postStatus = await call(origin, {
    method: 'POST',
    path: '/local/v1/status',
    origin,
    token,
    json: {},
  })
  assert.equal(postStatus.status, 405)
  assert.equal(postStatus.headers.allow, 'GET')
  const unknown = await call(origin, { path: '/local/v1/unknown', token })
  assert.equal(unknown.status, 404)
  assert.equal(errorOf(unknown).code, 'NOT_FOUND')
  const root = await call(origin, { path: '/local/v1', token })
  assert.equal(root.status, 404)
  const eventsAsHttp = await call(origin, { path: '/local/v1/events', token })
  assert.equal(eventsAsHttp.status, 405)
  const eventsPost = await call(origin, {
    method: 'POST',
    path: '/local/v1/events',
    origin,
    token,
    json: {},
  })
  assert.equal(eventsPost.status, 405)

  // Port failures keep their contract code, action and HTTP status.
  workbench.handlers.create = async () => {
    throw fakeWorkbenchError('REQUEST_CONFLICT', { message: '同一 requestId 已用于不同会话' })
  }
  const conflict = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    json: { requestId: randomUUID() },
  })
  assert.equal(conflict.status, 409)
  assert.equal(errorOf(conflict).code, 'REQUEST_CONFLICT')
  assert.equal(errorOf(conflict).action, 'review')

  // A malformed port result is converted to a generic internal failure.
  workbench.handlers.create = async () => ({ conversationId: 'c1' }) as never
  const malformed = await call(origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin,
    token,
    json: { requestId: randomUUID() },
  })
  assert.equal(malformed.status, 500)
  assert.equal(errorOf(malformed).code, 'INTERNAL_ERROR')
})

test('POST /turns rejects blank, commands, extras and oversized input before the port', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  const origin = server.origin
  const conversationId = workbench.ids.conversationId
  const path = turnsPath(conversationId)

  const requestId = randomUUID()
  const text = '记住青竹，只回复收到'
  const accepted = await call(origin, {
    method: 'POST',
    path,
    origin,
    token,
    json: { requestId, text },
  })
  assert.equal(accepted.status, 202)
  const receipt = ReceiptSchema.parse(accepted.json) as Receipt
  assert.deepEqual(receipt, {
    conversationId,
    requestId,
    runId: workbench.ids.runId,
    state: 'running',
  })
  assert.equal(workbench.callsOf('submit').length, 1)
  const [, passedConversation, passedBody] = workbench.callsOf('submit')[0]
  assert.equal(passedConversation, conversationId)
  assert.deepEqual(passedBody, { requestId, text })
  assert.deepEqual(workbench.callsOf('submit')[0][0], server.scope)

  const rejectCase = async (label: string, json: unknown, status: number, code: string) => {
    const before = workbench.callsOf('submit').length
    const result = await call(origin, { method: 'POST', path, origin, token, json })
    assert.equal(result.status, status, label)
    assert.equal(errorOf(result).code, code, label)
    assert.equal(workbench.callsOf('submit').length, before, `${label} reached the port`)
  }

  await rejectCase('blank', { requestId: randomUUID(), text: '  \n\t ' }, 400, 'INVALID_INPUT')
  await rejectCase('missing text', { requestId: randomUUID() }, 400, 'INVALID_INPUT')
  await rejectCase('non-string text', { requestId: randomUUID(), text: 12 }, 400, 'INVALID_INPUT')
  await rejectCase('bad requestId', { requestId: 'q1', text: 'hi' }, 400, 'INVALID_INPUT')
  await rejectCase('extra model', { requestId: randomUUID(), text: 'hi', model: 'gpt-x' }, 400, 'INVALID_INPUT')
  await rejectCase('extra system', { requestId: randomUUID(), text: 'hi', system: 'x' }, 400, 'INVALID_INPUT')
  await rejectCase('extra cwd', { requestId: randomUUID(), text: 'hi', cwd: 'F:/' }, 400, 'INVALID_INPUT')
  await rejectCase('command', { requestId: randomUUID(), text: '/help' }, 400, 'INVALID_INPUT')
  await rejectCase('padded command', { requestId: randomUUID(), text: '  /reset now' }, 400, 'INVALID_INPUT')
  await rejectCase(
    'too many code points',
    { requestId: randomUUID(), text: '字'.repeat(MAX_INPUT_CODE_POINTS + 1) },
    413,
    'INPUT_TOO_LARGE',
  )

  // The limit is in Unicode code points, not UTF-16 units: 12,000 emoji are allowed
  // even though their JSON body is close to the 64 KiB request limit.
  assert.ok(MAX_INPUT_CODE_POINTS * 4 < MAX_REQUEST_BYTES)
  const emojiText = '😀'.repeat(MAX_INPUT_CODE_POINTS)
  const emojiAccepted = await call(origin, {
    method: 'POST',
    path,
    origin,
    token,
    json: { requestId: randomUUID(), text: emojiText },
  })
  assert.equal(emojiAccepted.status, 202)
  const passed = workbench.callsOf('submit').at(-1)?.[2] as { text: string }
  assert.equal(passed.text, emojiText)

  // A body over 64 KiB is rejected without consulting the port or truncating.
  const beforeLarge = workbench.callsOf('submit').length
  const hugeBody = JSON.stringify({ requestId: randomUUID(), text: 'a'.repeat(MAX_REQUEST_BYTES) })
  assert.ok(Buffer.byteLength(hugeBody) > MAX_REQUEST_BYTES)
  const tooLarge = await call(origin, {
    method: 'POST',
    path,
    origin,
    token,
    headers: { 'content-type': 'application/json' },
    body: hugeBody,
  })
  assert.equal(tooLarge.status, 413)
  assert.equal(errorOf(tooLarge).code, 'INPUT_TOO_LARGE')
  assert.equal(workbench.callsOf('submit').length, beforeLarge)

  // Same limit is enforced for a chunked body without Content-Length.
  const chunked = await call(origin, {
    method: 'POST',
    path,
    origin,
    token,
    headers: { 'content-type': 'application/json', 'transfer-encoding': 'chunked' },
    body: hugeBody,
  })
  assert.equal(chunked.status, 413)
  assert.equal(errorOf(chunked).code, 'INPUT_TOO_LARGE')
  assert.equal(workbench.callsOf('submit').length, beforeLarge)

  // Path-level resource checks and port failures.
  const invalidConversation = await call(origin, {
    method: 'POST',
    path: turnsPath('c1'),
    origin,
    token,
    json: { requestId: randomUUID(), text: 'hi' },
  })
  assert.equal(invalidConversation.status, 404)
  assert.equal(errorOf(invalidConversation).code, 'NOT_FOUND')
  const unknownConversation = await call(origin, {
    method: 'POST',
    path: turnsPath(randomUUID()),
    origin,
    token,
    json: { requestId: randomUUID(), text: 'hi' },
  })
  assert.equal(unknownConversation.status, 404)
  assert.equal(errorOf(unknownConversation).code, 'NOT_FOUND')

  workbench.handlers.submit = async (_scope, id, body) => ({
    conversationId: id,
    requestId: randomUUID(),
    runId: workbench.ids.runId,
    state: 'running',
  })
  const mismatched = await call(origin, {
    method: 'POST',
    path,
    origin,
    token,
    json: { requestId: randomUUID(), text: 'hi' },
  })
  assert.equal(mismatched.status, 500)
  assert.equal(errorOf(mismatched).code, 'INTERNAL_ERROR')

  workbench.handlers.submit = async () => {
    throw fakeWorkbenchError('SETUP_REQUIRED', { message: '订阅尚未配置' })
  }
  const setupRequired = await call(origin, {
    method: 'POST',
    path,
    origin,
    token,
    json: { requestId: randomUUID(), text: 'hi' },
  })
  assert.equal(setupRequired.status, 503)
  assert.equal(errorOf(setupRequired).code, 'SETUP_REQUIRED')
  assert.equal(errorOf(setupRequired).action, 'setup')
})

test('snapshots are forwarded, unknown ids are 404 and malformed results are not forwarded', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  const origin = server.origin
  const conversationId = workbench.ids.conversationId

  const snapshot: Snapshot = {
    conversationId,
    lastSeq: 2,
    truncated: false,
    latestRun: {
      conversationId,
      requestId: workbench.ids.requestId,
      runId: workbench.ids.runId,
      state: 'running',
    },
    messages: [
      { runId: workbench.ids.runId, role: 'user', text: '记住青竹' },
      { runId: workbench.ids.runId, role: 'assistant', text: '收' },
    ],
    error: null,
  }
  workbench.snapshots.set(conversationId, snapshot)

  const result = await call(origin, { path: `/local/v1/conversations/${conversationId}`, token })
  assert.equal(result.status, 200)
  assert.deepEqual(SnapshotSchema.parse(result.json), snapshot)
  assert.equal(workbench.callsOf('snapshot').at(-1)?.[0] && true, true)
  assert.deepEqual(workbench.callsOf('snapshot')[0][0], server.scope)

  const unknown = await call(origin, { path: `/local/v1/conversations/${randomUUID()}`, token })
  assert.equal(unknown.status, 404)
  assert.equal(errorOf(unknown).code, 'NOT_FOUND')
  const malformedId = await call(origin, { path: '/local/v1/conversations/c1', token })
  assert.equal(malformedId.status, 404)
  assert.equal(workbench.callsOf('snapshot').some((args) => args[1] === 'c1'), false)

  workbench.handlers.snapshot = async () => ({ ...snapshot, conversationId: randomUUID() })
  const mismatched = await call(origin, { path: `/local/v1/conversations/${conversationId}`, token })
  assert.equal(mismatched.status, 500)
  assert.equal(errorOf(mismatched).code, 'INTERNAL_ERROR')

  workbench.handlers.snapshot = async () => ({ ...snapshot, messages: 'not-an-array' }) as never
  const malformed = await call(origin, { path: `/local/v1/conversations/${conversationId}`, token })
  assert.equal(malformed.status, 500)
  assert.equal(errorOf(malformed).code, 'INTERNAL_ERROR')
})

test('POST /runs/:id/stop returns 200 for terminal receipts, 202 otherwise and stays idempotent at HTTP level', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  const origin = server.origin
  const conversationId = workbench.ids.conversationId
  const runId = randomUUID()
  const requestId = workbench.ids.requestId

  const states: Array<[RunState, number]> = [
    ['completed', 200],
    ['failed', 200],
    ['unknown', 200],
    ['stopped', 200],
    ['stopping', 202],
    ['running', 202],
    ['accepted', 202],
  ]
  for (const [state, status] of states) {
    workbench.handlers.stop = async (_scope, targetRunId) => ({
      conversationId,
      requestId,
      runId: targetRunId,
      state,
    })
    const result = await call(origin, {
      method: 'POST',
      path: `/local/v1/runs/${runId}/stop`,
      origin,
      token,
      json: {},
    })
    assert.equal(result.status, status, state)
    assert.deepEqual(ReceiptSchema.parse(result.json), { conversationId, requestId, runId, state })
  }
  const stopCalls = workbench.callsOf('stop')
  assert.ok(stopCalls.length === states.length)
  assert.equal(stopCalls[0][1], runId)
  assert.deepEqual(stopCalls[0][0], server.scope)

  // Empty body with or without Content-Type is treated as {} for the stop endpoint.
  workbench.handlers.stop = async (_scope, targetRunId) => ({
    conversationId,
    requestId,
    runId: targetRunId,
    state: 'stopped',
  })
  const emptyWithType = await call(origin, {
    method: 'POST',
    path: `/local/v1/runs/${runId}/stop`,
    origin,
    token,
    headers: { 'content-type': 'application/json' },
    body: '',
  })
  assert.equal(emptyWithType.status, 200)
  const emptyWithoutType = await call(origin, {
    method: 'POST',
    path: `/local/v1/runs/${runId}/stop`,
    origin,
    token,
  })
  assert.equal(emptyWithoutType.status, 200)

  const beforeBad = workbench.callsOf('stop').length
  const extraField = await call(origin, {
    method: 'POST',
    path: `/local/v1/runs/${runId}/stop`,
    origin,
    token,
    json: { force: true },
  })
  assert.equal(extraField.status, 400)
  assert.equal(errorOf(extraField).code, 'INVALID_INPUT')
  const badJson = await call(origin, {
    method: 'POST',
    path: `/local/v1/runs/${runId}/stop`,
    origin,
    token,
    headers: { 'content-type': 'application/json' },
    body: '{',
  })
  assert.equal(badJson.status, 400)
  assert.equal(workbench.callsOf('stop').length, beforeBad)

  const badId = await call(origin, {
    method: 'POST',
    path: '/local/v1/runs/r1/stop',
    origin,
    token,
    json: {},
  })
  assert.equal(badId.status, 404)
  assert.equal(workbench.callsOf('stop').length, beforeBad)

  const wrongMethod = await call(origin, { path: `/local/v1/runs/${runId}/stop`, token })
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.headers.allow, 'POST')

  // Ownership errors and mismatched receipts from the port.
  workbench.handlers.stop = async () => {
    throw fakeWorkbenchError('NOT_FOUND', { message: '未找到对应运行' })
  }
  const unknownRun = await call(origin, {
    method: 'POST',
    path: `/local/v1/runs/${runId}/stop`,
    origin,
    token,
    json: {},
  })
  assert.equal(unknownRun.status, 404)
  assert.equal(errorOf(unknownRun).code, 'NOT_FOUND')

  workbench.handlers.stop = async () => ({
    conversationId,
    requestId,
    runId: randomUUID(),
    state: 'stopped',
  })
  const mismatched = await call(origin, {
    method: 'POST',
    path: `/local/v1/runs/${runId}/stop`,
    origin,
    token,
    json: {},
  })
  assert.equal(mismatched.status, 500)
  assert.equal(errorOf(mismatched).code, 'INTERNAL_ERROR')
})

test('POST /events-ticket issues conversation-bound short-lived tickets only for readable conversations', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  const origin = server.origin
  const conversationId = workbench.ids.conversationId

  const granted = await call(origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin,
    token,
    json: { conversationId },
  })
  assert.equal(granted.status, 200)
  const payload = EventTicketResponseSchema.parse(granted.json)
  assert.ok(payload.ticket.length >= 16)
  assert.ok(Date.parse(payload.expiresAt) > Date.now())
  assert.ok(Date.parse(payload.expiresAt) <= Date.now() + 20_000)
  assert.equal(granted.body.includes(token), false)

  const before = workbench.callsOf('snapshot').length
  const unknown = await call(origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin,
    token,
    json: { conversationId: randomUUID() },
  })
  assert.equal(unknown.status, 404)
  assert.equal(errorOf(unknown).code, 'NOT_FOUND')
  assert.equal(workbench.callsOf('snapshot').length, before + 1)

  const badBody = await call(origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin,
    token,
    json: { conversationId: 'c1' },
  })
  assert.equal(badBody.status, 400)
  const extraBody = await call(origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin,
    token,
    json: { conversationId, ticket: 'self-issued' },
  })
  assert.equal(extraBody.status, 400)
  const wrongMethod = await call(origin, { path: '/local/v1/events-ticket', token })
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.headers.allow, 'POST')

  // No auth: 401 before the body is read/validated.
  const noAuth = await call(origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin,
    json: { conversationId },
  })
  assert.equal(noAuth.status, 401)

  // A snapshot that fails because the conversation belongs elsewhere/does not exist.
  workbench.handlers.snapshot = async () => {
    throw fakeWorkbenchError('NOT_FOUND')
  }
  const gone = await call(origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin,
    token,
    json: { conversationId },
  })
  assert.equal(gone.status, 404)
})

// Keep the FakeWorkbench type import used for documentation/tooling.
export type _FakeWorkbenchForTests = FakeWorkbench
