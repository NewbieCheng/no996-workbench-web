/**
 * R1 contract tests for honest in-page execution progress.
 *
 * Synthetic injected RPC only: no DSH process, no model call, no network.
 * Covers success, wait timeout, input-required, cancellation, verification
 * failure, and the ordering/deduplication of real step records.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { checkSession, titleEvents } from './studio-host/title-fixture.mjs'

const { createStudioExecutionBridge } = await import('../../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts')
const { summarizeStudioEventSteps, sanitizeStudioStepText } = await import('../../../plugins/workbench-brand/src/client/studios/studio-run-steps.ts')

function baseInput(overrides = {}) {
  return {
    pageId: 'titles', presetId: 'no996-text', methodId: 'titles', mode: 'generate',
    actionId: 'titles:generate',
    form: {
      topic: '通勤保温杯', productRefId: 'product-1', productText: '轻量 350ml',
      personaRefId: 'persona-1', personaText: '克制、具体', goal: '提升点击',
      platform: '小红书', params: { count: '3', audience: '上班族' },
    },
    product: { id: 'product-1', label: '通勤杯' },
    persona: { id: 'persona-1', label: '观察员' },
    goal: 'high-open', goalLabel: '高点击', platform: '小红书',
    params: { count: '3', tone: '60', audience: '上班族' },
    projectId: null, spaceId: 'space-test',
    ...overrides,
  }
}

function toolCall(seq, name = 'codex_image_generate', callId = 'call-1') {
  return {
    event: {
      seq, type: 'tool/call',
      data: { callId, name, arguments: '{"prompt":"RAW_TOOL_ARGUMENT_SECRET"}' },
    },
  }
}

function toolResult(seq, callId = 'call-1', isError = false) {
  return {
    event: {
      seq, type: 'tool/result',
      data: {
        message: {
          toolCallId: callId,
          ...(isError ? { isError: true } : {}),
          content: [{ type: 'text', text: 'RAW_TOOL_RESULT_SECRET' }],
        },
      },
    },
  }
}

function assistantRecord(seq, text = 'RAW_ASSISTANT_TEXT_SECRET') {
  return {
    event: {
      seq, type: 'assistant/message',
      data: { turn: 1, message: { role: 'assistant', source: { kind: 'model' }, content: [{ type: 'text', text }] } },
    },
  }
}

function waitUntil(predicate, label = 'condition', timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const check = () => {
      try {
        if (predicate()) { resolve(); return }
      } catch (error) {
        reject(error)
        return
      }
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`timed out waiting for ${label}`))
        return
      }
      setTimeout(check, 5)
    }
    check()
  })
}

const stepIds = (snapshot) => snapshot.steps.map((step) => step.id)

test('success path reports true phases only: submit -> accepted -> waiting -> reading -> verified', async () => {
  const calls = []
  const opened = []
  const gates = {}
  let waitCalls = 0
  let promptCalls = 0
  let promptArgs = null
  let latestPrompt = null
  const rpc = async (method, args) => {
    calls.push({ method, args })
    if (method === 'session/create') return { sessionId: 'session-progress' }
    if (method === 'session/state') return { cursor: 5 }
    if (method === 'session/prompt') {
      promptCalls += 1
      promptArgs = args
      return new Promise((resolve) => { gates.resolvePrompt = resolve })
    }
    if (method === 'session/wait') {
      waitCalls += 1
      if (waitCalls === 1) {
        return new Promise((resolve) => { gates.resolveWait1 = resolve })
      }
      if (waitCalls === 2) {
        return new Promise((resolve) => { gates.resolveWait2 = resolve })
      }
      return {
        reason: 'idle',
        state: { cursor: 22 },
        output: {
          records: [
            toolCall(20),
            toolResult(21),
            assistantRecord(22),
          ],
          truncated: false,
        },
      }
    }
    if (method === 'session/events') {
      return new Promise((resolve) => {
        gates.resolveEvents = () => {
          const page = titleEvents(latestPrompt)
          resolve(page)
        }
      })
    }
    return {}
  }
  const bridge = createStudioExecutionBridge({
    pageId: 'titles',
    spaceId: 'space-test',
    rpc,
    checkSession,
    checkAvailability: async () => true,
    chatDock: { open: (value) => opened.push(value), getSnapshot: () => ({ target: { kind: 'session', sessionId: 'session-progress' } }) },
  })
  const snapshots = []
  bridge.subscribe(() => snapshots.push(bridge.getSnapshot()))
  await bridge.refreshAvailability()

  const pending = bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  await waitUntil(() => promptCalls === 1, 'session/prompt call')
  latestPrompt = promptArgs.request
  const submitting = bridge.getSnapshot()
  assert.equal(submitting.phase, 'running')
  assert.equal(submitting.message, '正在提交「爆款标题」任务…')
  assert.equal(submitting.message.includes('已提交'), false, 'must not claim submitted before the prompt resolves')
  assert.equal(submitting.message.includes('已受理'), false, 'must not claim accepted before the prompt resolves')
  assert.equal(submitting.steps.at(-1).id, 'submit-prompt')
  assert.equal(submitting.steps.some((step) => step.id === 'prompt-accepted'), false)

  gates.resolvePrompt({ accepted: true })
  await waitUntil(() => waitCalls === 1, 'first session/wait call')
  const accepted = bridge.getSnapshot()
  assert.equal(accepted.message, '已受理，等待回复…')
  assert.equal(accepted.phase, 'running')
  assert.equal(accepted.steps.at(-1).id, 'prompt-accepted')
  assert.equal(accepted.steps.at(-1).source, 'session/prompt')

  gates.resolveWait1({
    reason: 'timeout',
    state: { cursor: 20 },
    output: {
      records: [
        { event: { seq: 19, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'SUPER_SECRET_PROMPT' }] } } },
        toolCall(20),
      ],
      truncated: false,
    },
  })
  await waitUntil(() => waitCalls === 2, 'second session/wait call (timeout is continue-wait)')
  const timedOut = bridge.getSnapshot()
  assert.equal(timedOut.phase, 'running', 'timeout keeps the run running')
  assert.equal(timedOut.message, '官方仍在处理，继续等待回复…')
  assert.equal(timedOut.steps.some((step) => step.id === 'event:seq:20' && step.seq === 20), true)
  assert.equal(timedOut.steps.some((step) => step.id === 'event:seq:19'), false, 'user prompt events never become steps')
  assert.equal(timedOut.steps.some((step) => step.message.includes('SUPER_SECRET')), false)
  assert.equal(timedOut.steps.some((step) => step.message.includes('RAW_TOOL_ARGUMENT_SECRET')), false)
  assert.equal(timedOut.steps.filter((step) => step.id === 'waiting').length, 1)

  gates.resolveWait2({
    reason: 'timeout',
    state: { cursor: 20 },
    output: { records: [toolCall(20), toolResult(21)], truncated: false },
  })
  await waitUntil(() => waitCalls === 3, 'third session/wait call')
  await waitUntil(() => typeof gates.resolveEvents === 'function', 'session/events read')
  const reading = bridge.getSnapshot()
  assert.equal(reading.phase, 'running')
  assert.equal(reading.message, '已收到结果，正在核对…')
  assert.equal(reading.steps.filter((step) => step.id === 'event:seq:20').length, 1, 'repeated seq 20 is recorded once across wait chunks')
  assert.equal(reading.steps.filter((step) => step.id === 'waiting').length, 1, 'repeated timeouts add one waiting step')
  assert.equal(reading.steps.some((step) => step.id === 'event:seq:21' && step.message === '已收到工具结果'), true)
  assert.equal(reading.steps.some((step) => step.id === 'event:seq:22' && step.message === '已收到回复，正在核对'), true)
  assert.equal(reading.steps.at(-1).id, 'reading-events')

  gates.resolveEvents()
  const outcome = await pending
  assert.equal(outcome.status, 'completed')
  assert.equal(outcome.sessionId, 'session-progress')
  assert.equal(outcome.items.length, 3)
  assert.match(outcome.text, /通勤杯/)

  const final = bridge.getSnapshot()
  assert.equal(final.phase, 'completed')
  assert.equal(final.message, '校验通过，结果已回填')
  assert.equal(typeof final.finishedAt, 'number')
  assert.deepEqual(stepIds(final), [
    'check-model',
    'create-session',
    'prepare-action',
    'submit-prompt',
    'prompt-accepted',
    'event:seq:20',
    'waiting',
    'event:seq:21',
    'event:seq:22',
    'reading-events',
    'verified',
  ])
  const verifiedStep = final.steps.at(-1)
  assert.equal(verifiedStep.source, 'verify')
  assert.equal(verifiedStep.phase, 'completed')
  assert.equal(new Set(stepIds(final)).size, final.steps.length)
  const timestamps = final.steps.map((step) => step.at)
  assert.equal(timestamps.every((at) => typeof at === 'number' && Number.isFinite(at)), true)
  assert.deepEqual([...timestamps].sort((a, b) => a - b), timestamps, 'step timestamps are monotonic')
  const serialized = JSON.stringify(final.steps)
  for (const secret of ['SUPER_SECRET', 'RAW_TOOL_ARGUMENT_SECRET', 'RAW_TOOL_RESULT_SECRET', 'RAW_ASSISTANT_TEXT_SECRET', '通勤保温杯']) {
    assert.equal(serialized.includes(secret), false, `step list must not contain ${secret}`)
  }

  const promptIndex = snapshots.findIndex((snap) => snap.message === '正在提交「爆款标题」任务…')
  const acceptedIndex = snapshots.findIndex((snap) => snap.message === '已受理，等待回复…')
  const waitingIndex = snapshots.findIndex((snap) => snap.message === '官方仍在处理，继续等待回复…')
  const readingIndex = snapshots.findIndex((snap) => snap.message === '已收到结果，正在核对…')
  const completedIndex = snapshots.findIndex((snap) => snap.message === '校验通过，结果已回填')
  assert.ok(promptIndex >= 0 && promptIndex < acceptedIndex && acceptedIndex < waitingIndex
    && waitingIndex < readingIndex && readingIndex < completedIndex)
  for (const snapshot of snapshots.slice(0, acceptedIndex)) {
    assert.equal(snapshot.message.includes('已受理') || snapshot.message.includes('已提交'), false)
  }
  for (const snapshot of snapshots) {
    const ids = stepIds(snapshot)
    assert.equal(new Set(ids).size, ids.length, 'no snapshot may contain duplicate step ids')
  }

  assert.equal(calls.filter((call) => call.method === 'session/create').length, 1)
  assert.equal(calls.filter((call) => call.method === 'session/prompt').length, 1)
  assert.equal(calls.filter((call) => call.method === 'session/wait').length, 3)
  assert.equal(calls.filter((call) => call.method === 'session/events').length, 1)
  assert.equal(calls.filter((call) => call.method === 'session/cancel').length, 0)
  assert.equal(opened.length, 0, 'a completed run never auto-opens the right dock')
})

test('repeated wait timeouts keep waiting without resending the prompt or duplicating steps', async () => {
  const calls = []
  let waitCalls = 0
  let promptRequest = null
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', checkSession, checkAvailability: async () => true,
    rpc: async (method, args) => {
      calls.push({ method, args })
      if (method === 'session/create') return { sessionId: 'session-timeout' }
      if (method === 'session/state') return { cursor: 1 }
      if (method === 'session/prompt') { promptRequest = args.request; return { accepted: true } }
      if (method === 'session/events') return titleEvents(promptRequest)
      if (method === 'session/wait') {
        waitCalls += 1
        if (waitCalls <= 3) return { reason: 'timeout', state: { cursor: 1 }, output: { records: [toolCall(7)], truncated: false } }
        return { reason: 'idle', state: { cursor: 9 }, output: { records: [toolCall(7), toolResult(8)], truncated: false } }
      }
      return {}
    },
  })
  await bridge.refreshAvailability()
  const outcome = await bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(outcome.status, 'completed')
  assert.equal(waitCalls, 4, 'timeouts do not stop the wait loop')
  assert.equal(calls.filter((call) => call.method === 'session/prompt').length, 1, 'timeout never resends the prompt')
  assert.equal(calls.filter((call) => call.method === 'session/create').length, 1)
  const final = bridge.getSnapshot()
  assert.equal(final.steps.filter((step) => step.id === 'waiting').length, 1)
  assert.equal(final.steps.filter((step) => step.id === 'event:seq:7').length, 1)
  assert.equal(final.steps.filter((step) => step.id === 'event:seq:8').length, 1)
  assert.equal(final.phase, 'completed')
})

test('input-required is an explicit request for user action, not a failure, and never backfills', async () => {
  const calls = []
  const opened = []
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', checkSession, checkAvailability: async () => true,
    chatDock: { open: (value) => opened.push(value), getSnapshot: () => ({ target: { kind: 'session', sessionId: 'session-input' } }) },
    rpc: async (method, args) => {
      calls.push({ method, args })
      if (method === 'session/create') return { sessionId: 'session-input' }
      if (method === 'session/state') return { cursor: 3 }
      if (method === 'session/prompt') return { accepted: true }
      if (method === 'session/wait') {
        return { reason: 'input-required', state: { cursor: 6 }, output: { records: [toolCall(4), assistantRecord(5)], truncated: false } }
      }
      return {}
    },
  })
  await bridge.refreshAvailability()
  const outcome = await bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(outcome.status, 'processing')
  assert.equal(outcome.sessionId, 'session-input')
  assert.equal(outcome.items, undefined)
  assert.equal(outcome.text, undefined)
  assert.match(outcome.message, /原会话/)
  assert.match(outcome.message, /补充或确认/)
  assert.match(outcome.message, /尚未回填/)
  const snapshot = bridge.getSnapshot()
  assert.equal(snapshot.phase, 'processing')
  assert.equal(snapshot.message, outcome.message)
  assert.equal(snapshot.steps.at(-1).id, 'input-required')
  assert.equal(snapshot.steps.at(-1).phase, 'processing')
  assert.equal(snapshot.steps.some((step) => step.id === 'event:seq:4'), true)
  assert.equal(snapshot.steps.some((step) => step.id === 'reading-events'), false, 'input-required never pretends to verify a result')
  assert.equal(snapshot.steps.some((step) => step.id === 'verified'), false)
  assert.equal(calls.filter((call) => call.method === 'session/events').length, 0)
  assert.equal(calls.filter((call) => call.method === 'session/cancel').length, 0)
  assert.equal(calls.filter((call) => call.method === 'session/prompt').length, 1)
  assert.equal(opened.length, 0, 'the dock is not opened automatically')
})

test('cancellation reports only the cancel request and keeps prior steps and drafts intact', async () => {
  const calls = []
  const persisted = []
  let waitStarted = false
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', checkSession, checkAvailability: async () => true,
    persistRun: (run) => persisted.push(JSON.parse(JSON.stringify(run))),
    rpc: async (method, args, signal) => {
      calls.push({ method, args })
      if (method === 'session/create') return { sessionId: 'session-cancel' }
      if (method === 'session/state') return { cursor: 1 }
      if (method === 'session/prompt') return { accepted: true }
      if (method === 'session/wait') {
        waitStarted = true
        return await new Promise((_resolve, reject) => {
          const abort = () => reject(new Error('aborted'))
          if (signal?.aborted) abort()
          else signal?.addEventListener('abort', abort, { once: true })
        })
      }
      if (method === 'session/cancel') return { accepted: true }
      return {}
    },
  })
  await bridge.refreshAvailability()
  const pending = bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  await waitUntil(() => waitStarted, 'wait in flight')
  const beforeCancel = bridge.getSnapshot()
  assert.equal(beforeCancel.message, '已受理，等待回复…')
  assert.equal(beforeCancel.steps.length >= 5, true)
  bridge.cancelActive()
  const outcome = await pending
  assert.equal(outcome.status, 'cancelled')
  assert.equal(outcome.text, undefined)
  assert.equal(outcome.items, undefined)
  assert.match(outcome.error, /取消/)
  const snapshot = bridge.getSnapshot()
  assert.equal(snapshot.phase, 'cancelled')
  assert.notEqual(snapshot.phase, 'failed')
  assert.match(snapshot.message, /已发出取消请求/)
  assert.match(snapshot.message, /实际状态为准/)
  assert.match(snapshot.message, /草稿均保留/)
  assert.equal(snapshot.message.includes('已完成'), false)
  assert.equal(snapshot.message.includes('已回滚'), false)
  assert.equal(snapshot.steps.at(-1).id, 'cancel-requested')
  assert.equal(snapshot.steps.at(-1).phase, 'cancelled')
  assert.equal(snapshot.steps.slice(0, beforeCancel.steps.length).every((step, index) => step.id === beforeCancel.steps[index].id), true, 'cancel does not roll back recorded steps')
  assert.equal(snapshot.steps.some((step) => step.id === 'verified'), false)
  assert.equal(calls.filter((call) => call.method === 'session/cancel').length, 1)
  assert.deepEqual(calls.find((call) => call.method === 'session/cancel').args, { request: { sessionId: 'session-cancel' } })
  assert.equal(calls.filter((call) => call.method === 'session/prompt').length, 1)
  assert.equal(calls.filter((call) => call.method === 'session/events').length, 0)
  assert.equal(persisted.at(-1).status, 'cancelled')
})

test('verification failure keeps a clear error and never reports completion', async () => {
  const calls = []
  let promptRequest = null
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', checkSession, checkAvailability: async () => true,
    rpc: async (method, args) => {
      calls.push({ method, args })
      if (method === 'session/create') return { sessionId: 'session-invalid' }
      if (method === 'session/state') return { cursor: 2 }
      if (method === 'session/prompt') { promptRequest = args.request; return { accepted: true } }
      if (method === 'session/wait') {
        return { reason: 'idle', state: { cursor: 8 }, output: { records: [assistantRecord(7)], truncated: false } }
      }
      if (method === 'session/events') {
        const page = titleEvents(promptRequest)
        page.records[3].event.data.message.content[0].text = '{"titles":["仅一条"]}'
        return page
      }
      return {}
    },
  })
  await bridge.refreshAvailability()
  const outcome = await bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(outcome.status, 'failed')
  assert.equal(outcome.text, undefined)
  assert.equal(outcome.items, undefined)
  assert.match(outcome.error, /INVALID_OUTPUT/)
  const snapshot = bridge.getSnapshot()
  assert.equal(snapshot.phase, 'failed')
  assert.match(snapshot.message, /^执行失败：/)
  assert.match(snapshot.message, /INVALID_OUTPUT/)
  assert.equal(typeof snapshot.finishedAt, 'number')
  assert.equal(snapshot.steps.at(-1).id, 'failed')
  assert.match(snapshot.steps.at(-1).message, /^执行失败：/)
  assert.equal(snapshot.steps.some((step) => step.id === 'reading-events'), true)
  assert.equal(snapshot.steps.some((step) => step.id === 'verified'), false)
  assert.equal(snapshot.message.includes('已完成'), false)
  assert.equal(snapshot.message.includes('校验通过'), false)
  assert.equal(calls.filter((call) => call.method === 'session/prompt').length, 1)
  assert.equal(calls.filter((call) => call.method === 'session/events').length, 1)
  assert.equal(calls.filter((call) => call.method === 'session/cancel').length, 0)
})

test('resetSession clears steps together with the live run snapshot', async () => {
  let promptRequest = null
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', checkSession, checkAvailability: async () => true,
    rpc: async (method, args) => {
      if (method === 'session/create') return { sessionId: 'session-reset' }
      if (method === 'session/state') return { cursor: 0 }
      if (method === 'session/prompt') { promptRequest = args.request; return { accepted: true } }
      if (method === 'session/wait') return { reason: 'idle', state: { cursor: 5 }, output: { records: [], truncated: false } }
      if (method === 'session/events') return titleEvents(promptRequest)
      return {}
    },
  })
  await bridge.refreshAvailability()
  await bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.ok(bridge.getSnapshot().steps.length > 0)
  bridge.resetSession()
  assert.equal(bridge.getSnapshot().phase, 'idle')
  assert.deepEqual(bridge.getSnapshot().steps, [])
  assert.equal(bridge.getSnapshot().message, '')
})

test('event step summaries are allow-listed, ordered by seq and never copy raw event content', () => {
  const records = [
    { event: { seq: 19, type: 'user/message', data: { content: [{ type: 'text', text: 'SUPER_SECRET_PROMPT_AND_SKILL' }] } } },
    toolResult(21, 'call-1'),
    toolCall(20, 'codex_image_generate', 'call-1'),
    { event: { seq: 22, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'RAW_ASSISTANT_SECRET' }] } } } },
    { event: { seq: 23, type: 'tool/call', data: { callId: 'call-2', name: 'bad name with spaces' } } },
    { event: { seq: 24, type: 'tool/result', data: { message: { toolCallId: 'call-2', isError: true } } } },
  ]
  const steps = summarizeStudioEventSteps(records, 'session/wait')
  assert.deepEqual(steps.map((step) => step.key), ['seq:20', 'seq:21', 'seq:22', 'seq:23', 'seq:24'])
  assert.deepEqual(steps.map((step) => step.message), [
    '正在调用工具：codex_image_generate',
    '已收到工具结果',
    '已收到回复，正在核对',
    '正在调用工具',
    '工具返回错误，正在核对',
  ])
  assert.equal(steps.every((step) => step.source === 'session/wait'), true)
  const serialized = JSON.stringify(steps)
  assert.equal(serialized.includes('SUPER_SECRET'), false)
  assert.equal(serialized.includes('RAW_ASSISTANT_SECRET'), false)
  assert.equal(serialized.includes('RAW_TOOL'), false)
  assert.equal(serialized.includes('bad name'), false)

  const noSeq = summarizeStudioEventSteps([
    { type: 'tool/call', data: { callId: 'call-x', name: 'codex_image_generate' } },
    null, 'junk', { event: { type: 'turn/start' } },
  ], 'session/wait')
  assert.equal(noSeq.length, 1)
  assert.equal(noSeq[0].seq, null)
  assert.equal(noSeq[0].key, 'tool/call:call-x')
  assert.deepEqual(summarizeStudioEventSteps(null), [])
})

test('step text sanitizer collapses whitespace and bounds error summaries', () => {
  assert.equal(sanitizeStudioStepText('第一行\n\n第二行\t末尾', 100), '第一行 第二行 末尾')
  const bounded = sanitizeStudioStepText('错'.repeat(300), 40)
  assert.equal(bounded.length, 40)
  assert.equal(bounded.endsWith('…'), true)
  assert.equal(sanitizeStudioStepText(new Error('boom\nline'), 100), 'boom line')
})
