/**
 * Offline contract tests for the official studio execution bridge and prompt
 * compiler. Uses only injected synthetic RPC; no DSH process or model call.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {checkSession,titleEvents} from './studio-host/title-fixture.mjs'

const recipes = await import('../../../plugins/workbench-brand/src/client/studios/studio-recipes.ts')
const bridgeModule = await import('../../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts')
const { getStudioRecipe } = recipes
import {prepareStudioAction} from '../../../plugins/workbench-brand/src/client/studios/studio-action.ts'
const { createStudioExecutionBridge } = bridgeModule

function baseInput(overrides = {}) {
  return {
    pageId: 'titles', presetId: 'no996-text', methodId: 'titles', mode: 'generate',
    actionId: overrides.pageId==='copy' ? 'copy:generate' : 'titles:generate',
    form: {
      topic: '通勤保温杯', productRefId: 'product-1', productText: '轻量 350ml',
      personaRefId: 'persona-1', personaText: '克制、具体', goal: '提升点击',
      platform: '小红书', params: { count: '3', audience: '上班族', nested: { a: 1 }, enabled: false, zero: 0 },
    },
    product: { id: 'product-1', label: '通勤杯' },
    persona: { id: 'persona-1', label: '观察员' },
    goal: 'high-open', goalLabel: '高点击', platform: '小红书',
    params: { count: '3', tone: '60', audience: '上班族' },
    projectId: null, spaceId: 'space-test',
    ...overrides,
  }
}

function nativeWaitRecord(seq, text) {
  return { event: { seq, type: 'assistant/message', data: { message: { role: 'assistant', content: [{ type: 'text', text }] } } } }
}

test('skill input uses the action whitelist, not extra fields or a caller-selected preset', () => {
  const {request,route}=prepareStudioAction(baseInput({presetId:'no996-image'}))
  assert.equal(route.presetId,'no996-text')
  assert.deepEqual(JSON.parse(request.split('\n')[1]).input,{
    topic:'通勤保温杯',productText:'轻量 350ml',personaText:'克制、具体',goal:'提升点击',platform:'小红书',count:'3',tone:'60',audience:'上班族',
  })
  assert.throws(()=>prepareStudioAction(baseInput({actionId:undefined})),/ACTION_UNKNOWN/)
  assert.throws(()=>prepareStudioAction(baseInput({actionId:'copy:generate'})),/ACTION_MISMATCH/)
  assert.throws(() => getStudioRecipe('unknown-page'), /未注册/)
})

test('bridge uses a fresh official session, one prompt, cursor wait, and verified result', async () => {
  const calls = []
  let waitCount = 0
  const opened = []
  const rpc = async (method, args) => {
    calls.push({ method, args })
    if (method === 'session/create') return { sessionId: 'session-fresh' }
    if (method === 'session/events') return titleEvents(calls.find(c=>c.method==='session/prompt').args.request)
    if (method === 'session/state') return { cursor: 5 }
    if (method === 'session/prompt') return { accepted: true }
    if (method === 'session/wait') {
      waitCount += 1
      if (waitCount === 1) return { reason: 'timeout', state: { cursor: 5 }, output: { records: [], truncated: false } }
      return {
        reason: 'idle', state: { cursor: 12 },
        output: { records: [nativeWaitRecord(12, '通勤杯：把轻便装进口袋，也把温度留在手里')], truncated: false },
      }
    }
    return {}
  }
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', rpc, checkSession,
    chatDock: { open: (value) => opened.push(value), getSnapshot: () => ({ target: { kind: 'session', sessionId: 'session-fresh' } }) },
    checkAvailability: async () => true,
  })
  assert.notEqual(bridge.adapter.status().state, 'ready', 'unknown availability must not claim ready')
  assert.equal(await bridge.refreshAvailability(), true)
  assert.equal(bridge.adapter.status().state, 'ready')
  assert.equal(typeof bridge.adapter.id, 'string')
  assert.ok(bridge.adapter.id.length > 0)

  const outcome = await bridge.adapter.submit(baseInput(), {
    signal: new AbortController().signal, timeoutMs: 30_000,
  })
  assert.equal(outcome.status, 'completed')
  assert.equal(outcome.sessionId, 'session-fresh')
  assert.equal(outcome.seq, 12)
  assert.match(outcome.text, /通勤杯/)
  assert.equal(outcome.items.length, 3)

  assert.equal(calls.filter((call) => call.method === 'session/create').length, 1)
  assert.deepEqual(calls.find((call) => call.method === 'session/create').args, { request: { agentPreset: 'no996-text' } })
  const prompts = calls.filter((call) => call.method === 'session/prompt')
  assert.equal(prompts.length, 1)
  assert.equal(prompts[0].args.request.sessionId, 'session-fresh')
  assert.equal(prompts[0].args.request.mode, 'queue')
  assert.match(prompts[0].args.request.content[0].text, /通勤保温杯/)
  assert.match(prompts[0].args.request.content[0].text, /^\/no996-studio-viral-titles\n/)
  assert.doesNotMatch(prompts[0].args.request.content[0].text,/请直接给出|skill_instructions/)
  const waits = calls.filter((call) => call.method === 'session/wait')
  assert.equal(waits.length, 2)
  for (const call of waits) {
    assert.equal(call.args.request.afterSeq, 5)
    assert.equal(call.args.request.maxMessages, 100)
  }
  assert.equal(opened.length, 0)
  bridge.openProcess()
  assert.equal(opened[0].target, 'session-fresh')
  assert.equal(bridge.getSnapshot().phase, 'completed')
  const inspection = await bridge.inspectSession('session-fresh')
  assert.equal(inspection.reachable, true)
  assert.equal(inspection.running, false)
  assert.equal(inspection.active, false)
  assert.equal(inspection.cursor, 5)
  assert.equal(inspection.waitingInput, false)
  assert.equal(calls.filter((call) => call.method === 'session/state').length, 2, 'inspection is read-only one state read')
  const unreachableBridge = createStudioExecutionBridge({
    pageId: 'titles',
    rpc: async (method) => {
      if (method === 'session/state') throw new Error('离线测试错误')
      return {}
    },
  })
  const unreachable = await unreachableBridge.inspectSession('session-gone')
  assert.equal(unreachable.reachable, false)
  assert.equal(unreachable.running, false)
  assert.match(unreachable.message, /离线测试错误/)
  const waitingBridge = createStudioExecutionBridge({
    pageId: 'titles',
    rpc: async (method) => {
      if (method === 'session/state') return { active: true, running: false, cursor: 12, pendingInput: [{ type: 'approval' }] }
      return {}
    },
  })
  const waiting = await waitingBridge.inspectSession('session-waiting')
  assert.equal(waiting.reachable, true)
  assert.equal(waiting.running, false)
  assert.equal(waiting.waitingInput, true)
  assert.equal(waiting.cursor, 12)
})

test('title bridge rejects missing tools, stale assets, fake claims and invalid outputs without fallback or Team',async()=>{
  for (const scenario of ['disabled','tool-missing','version','not-loaded','failed','bad-output']) {
    const calls=[]
    let prompt
    const bridge=createStudioExecutionBridge({
      pageId:'titles', checkAvailability:async()=>true,
      checkSession:async()=>{
        if (scenario==='disabled'||scenario==='tool-missing') throw Error(scenario)
        const pin=await checkSession()
        return scenario==='version'?{...pin,skill:{...pin.skill,version:'99'}}:pin
      },
      rpc:async(method,args)=>{
        calls.push(method)
        if(method==='session/create') return {sessionId:'synthetic'}
        if(method==='session/state') return {cursor:0}
        if(method==='session/prompt'){ prompt=args.request;return {accepted:true} }
        if(method==='session/wait') return {reason:'idle',output:{records:[nativeWaitRecord(12,'我已调用指定 Skill')]}}
        if(method==='session/events') {
          const page=titleEvents(prompt)
          if(scenario==='not-loaded') page.records.splice(2,1)
          if(scenario==='failed') page.records[2].event={type:'tool/result',seq:8,data:{error:true}}
          if(scenario==='bad-output') page.records[3].event.data.message.content[0].text='{"titles":["仅一条"]}'
          return page
        }
        throw Error('unexpected request')
      },
    })
    const outcome=await bridge.adapter.submit(baseInput(),{signal:new AbortController().signal,timeoutMs:30000})
    assert.equal(outcome.status,'failed',scenario)
    assert.equal(outcome.items,undefined)
    const expected=['session/create','session/state']
    if(['not-loaded','failed','bad-output'].includes(scenario)) expected.push('session/prompt','session/wait','session/events')
    assert.deepEqual(calls,expected,scenario)
  }
})

test('bridge keeps pending/cancel states honest and never invents result text', async () => {
  const {STUDIO_SKILLS}=await import('../../../shared/studio-skill-manifest.ts')
  const checkCopy=async()=>({...await checkSession(),skill:STUDIO_SKILLS.find(s=>s.actionId==='copy:generate')})
  const makeBridge = (waitResult, extra = {}) => {
    const calls = []
    const rpc = async (method, args) => {
      calls.push({ method, args })
      if (method === 'session/create') return { sessionId: 'session-pending' }
      if (method === 'session/state') return { cursor: 2 }
      if (method === 'session/wait') return typeof waitResult === 'function' ? waitResult(args, calls) : waitResult
      return {}
    }
    const bridge = createStudioExecutionBridge({
      pageId: 'copy', rpc, checkSession:checkCopy, checkAvailability: async () => true, ...extra,
    })
    return { bridge, calls }
  }

  const empty = makeBridge({ reason: 'idle', state: { cursor: 3 }, output: { records: [], truncated: false } })
  await empty.bridge.refreshAvailability()
  const emptyOutcome = await empty.bridge.adapter.submit(baseInput({ pageId: 'copy' }), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(emptyOutcome.status, 'failed')
  assert.equal(emptyOutcome.text, undefined)
  assert.notEqual(empty.bridge.getSnapshot().phase, 'completed')

  const inputRequired = makeBridge({ reason: 'input-required', state: { cursor: 3 }, output: { records: [], truncated: false } })
  await inputRequired.bridge.refreshAvailability()
  const inputOutcome = await inputRequired.bridge.adapter.submit(baseInput({ pageId: 'copy' }), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(inputOutcome.status, 'processing')
  assert.equal(inputOutcome.sessionId, 'session-pending')
  assert.equal(inputRequired.calls.filter((call) => call.method === 'session/cancel').length, 0)

  // Replace the RPC with an abort-aware wait to test explicit cancellation once.
  const rpcCalls = []
  const abortBridge = createStudioExecutionBridge({
    pageId: 'copy',
    checkSession:checkCopy,
    checkAvailability: async () => true,
    rpc: async (method, args, signal) => {
      rpcCalls.push({ method, args })
      if (method === 'session/create') return { sessionId: 'session-cancel' }
      if (method === 'session/state') return { cursor: 1 }
      if (method === 'session/wait') {
        return await new Promise((_resolve, reject) => {
          const abort = () => reject(new Error('aborted'))
          if (signal?.aborted) abort()
          else signal?.addEventListener('abort', abort, { once: true })
        })
      }
      return {}
    },
  })
  await abortBridge.refreshAvailability()
  const submitting = abortBridge.adapter.submit(baseInput({ pageId: 'copy' }), { signal: new AbortController().signal, timeoutMs: 30_000 })
  await new Promise((resolve) => setTimeout(resolve, 20))
  abortBridge.cancelActive()
  const cancelled = await submitting
  assert.equal(cancelled.status, 'cancelled')
  assert.equal(cancelled.text, undefined)
  assert.equal(abortBridge.getSnapshot().phase, 'cancelled')
  assert.equal(rpcCalls.filter((call) => call.method === 'session/cancel').length, 1)
})

test('bridge emits complete persisted run lifecycle records for host recovery', async () => {
  const runs = []
  let request
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', checkSession,
    checkAvailability: async () => true,
    rpc: async (method,args) => {
      if (method === 'session/create') return { sessionId: 'session-persist' }
      if (method === 'session/state') return { cursor: 2 }
      if (method === 'session/prompt') {request=args.request;return { accepted: true }}
      if (method === 'session/events') return titleEvents(request)
      if (method === 'session/wait') {
        return { reason: 'idle', output: { records: [nativeWaitRecord(4, '1. 合成标题甲\\n2. 合成标题乙')], truncated: false } }
      }
      return {}
    },
    persistRun: (run) => { runs.push(JSON.parse(JSON.stringify(run))) },
  })
  await bridge.refreshAvailability()
  const outcome = await bridge.adapter.submit(baseInput(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(outcome.status, 'completed')
  assert.ok(runs.length >= 3)
  const runId = runs[0].runId
  assert.equal(typeof runId, 'string')
  assert.ok(runId.length > 0)
  assert.equal(runs[0].status, 'running', 'the placeholder is persisted before the official session exists')
  assert.equal(runs[0].sessionId, null)
  assert.equal(runs[0].pageId, 'titles')
  assert.equal(runs[0].requestId, runId)
  assert.equal(typeof runs[0].startedAt, 'number')
  assert.ok(runs.some((run) => run.status === 'running' && run.sessionId === 'session-persist'))
  const last = runs[runs.length - 1]
  assert.equal(last.runId, runId, 'all lifecycle updates keep the same stable run id')
  assert.equal(last.status, 'completed')
  assert.equal(last.invocation.seq,8)
  assert.equal(last.validation,'passed')
  assert.match(last.inputDigest,/^[a-f0-9]{64}$/)
  assert.doesNotMatch(JSON.stringify(last),/通勤保温杯|通勤杯轻巧/)
  assert.equal(last.sessionId, 'session-persist')
  assert.equal(typeof last.finishedAt, 'number')
})
