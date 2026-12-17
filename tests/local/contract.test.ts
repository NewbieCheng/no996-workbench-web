import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CreateConversationRequestSchema,
  EventFrameSchema,
  ReceiptSchema,
  SnapshotSchema,
  StatusSchema,
  TurnRequestSchema,
} from '../../shared/workbench-contract.ts'

const c1 = '11111111-1111-4111-8111-111111111111'
const r1 = '22222222-2222-4222-8222-222222222222'
const q1 = '33333333-3333-4333-8333-333333333333'
const failure = { code: 'RUNTIME_FAILED', message: '服务暂时不可用', action: 'review' } as const

test('status accepts explicit unavailable state and rejects extra fields', () => {
  const status = { state: 'unavailable', provider: null, model: null, streamMode: 'final', currentConversationId: null, error: failure }
  assert.equal(StatusSchema.parse(status).state, 'unavailable')
  assert.equal(StatusSchema.safeParse({ ...status, tools: true }).success, false)
})

test('turn input rejects blank, command-control extras and oversized text', () => {
  assert.equal(TurnRequestSchema.safeParse({ requestId: q1, text: '你好' }).success, true)
  assert.equal(TurnRequestSchema.safeParse({ requestId: q1, text: '  \n ' }).success, false)
  assert.equal(TurnRequestSchema.safeParse({ requestId: q1, text: '你好', cwd: '/' }).success, false)
  assert.equal(TurnRequestSchema.safeParse({ requestId: q1, text: '字'.repeat(12_001) }).success, false)
})

test('request ids must be UUIDs and create bodies reject extras', () => {
  assert.equal(CreateConversationRequestSchema.safeParse({ requestId: 'c1' }).success, false)
  assert.equal(CreateConversationRequestSchema.safeParse({ requestId: q1 }).success, true)
  assert.equal(CreateConversationRequestSchema.safeParse({ requestId: q1, workspace: 'x' }).success, false)
})

test('snapshot and receipt accept the contract fixture', () => {
  const receipt = { conversationId: c1, requestId: q1, runId: r1, state: 'running' }
  assert.equal(ReceiptSchema.parse(receipt).state, 'running')
  const snapshot = {
    conversationId: c1,
    lastSeq: 2,
    truncated: false,
    latestRun: receipt,
    messages: [
      { runId: r1, role: 'user', text: '记住青竹' },
      { runId: r1, role: 'assistant', text: '收' },
    ],
    error: null,
  }
  assert.equal(SnapshotSchema.parse(snapshot).lastSeq, 2)
  assert.equal(SnapshotSchema.safeParse({ ...snapshot, extra: true }).success, false)
})

test('all event variants are strict and unknown events fail', () => {
  const base = { conversationId: c1, runId: r1, requestId: q1, seq: 1 }
  assert.equal(EventFrameSchema.parse({ ...base, type: 'started', text: '你好' }).type, 'started')
  assert.equal(EventFrameSchema.parse({ ...base, type: 'completed', text: '完成' }).type, 'completed')
  assert.equal(EventFrameSchema.parse({ ...base, type: 'failed', error: failure }).type, 'failed')
  assert.equal(EventFrameSchema.safeParse({ ...base, type: 'rawToolArgs', text: '{}' }).success, false)
  assert.equal(EventFrameSchema.safeParse({ ...base, type: 'stopping', extra: true }).success, false)
})
