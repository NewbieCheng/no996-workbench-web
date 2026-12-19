#!/usr/bin/env node
/**
 * M2 native probe runner.
 *
 * Launches the real official @deepseek-ai/dsh 0.3.0-rc.4 Web Host through
 * server/native with:
 *   - a brand-new OS-temp DSH_HOME and workspace (never the real ~/.dsh);
 *   - the project-local probe overlay (fake LlmAdapter, no network, no fees);
 *   - an isolated evidence directory containing full final GenerateOptions
 *     snapshots and the observed event stream.
 *
 * Run from the repository root:
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2-probe/probe-host.mjs
 * Optional evidence parent directory:
 *   ... probe-host.mjs --out .verify/m2-native-probe
 *
 * No login token, cookie, API key, or real profile data is printed or written
 * to the evidence directory.
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startOfficialHost } from '../../../server/native/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const patchFile = join(here, 'probe.patch.yml')
const PROVIDER = 'no996-probe'
const MODEL = 'm2-probe-v1'
const TOOL_NAME = 'probe_echo'

const MEMORY_MARKER = 'M2_PROBE_MEM_RETIRED_ALPHA_7f3a'
const STABLE_MARKER = 'M2_PROBE_MEM_STABLE_BETA_9c2d'
const PROMPTS = {
  1: 'M2_PROBE_USER_R1: answer with the deterministic probe reply',
  2: 'M2_PROBE_USER_R2: second turn after the memory context was removed',
  3: 'M2_PROBE_USER_R3: third turn with no dynamic contexts at all',
  4: 'M2_PROBE_USER_R4: fourth turn requesting the echo tool',
}
const STABLE_CONTEXT = {
  name: 'probe:stable',
  text: 'M2_PROBE_MEM_STABLE_BETA_9c2d literal={{model}} {{not_a_variable}}',
  interpolate: false,
}
const MEMORY_CONTEXT = {
  name: 'probe:memory',
  text: 'M2_PROBE_MEM_RETIRED_ALPHA_7f3a user-confirmed preference; this reference must be withdrawn',
  interpolate: false,
}
const TOOL_ARGUMENT = 'M2_PROBE_ECHO_ARG_4a1b'
const CLEARED_TEXT = '<system-reminder>\nCurrent runtime context: none. Earlier runtime-context snapshots no longer apply.\n</system-reminder>'

function parseArgs(argv) {
  let outParent = null
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out') {
      outParent = argv[i + 1]
      i += 1
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('usage: probe-host.mjs [--out <evidence-parent-directory>]')
      process.exit(0)
    } else {
      throw new Error('unknown argument: ' + argv[i])
    }
  }
  return { outParent }
}

const delay = (ms) => new Promise(resolveDelay => setTimeout(resolveDelay, ms))

function textOf(content) {
  if (!Array.isArray(content)) return ''
  return content.filter(block => block && block.type === 'text').map(block => block.text).join('')
}

function loadJsonLines(file) {
  if (!existsSync(file)) return []
  const entries = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.trim() === '') continue
    try {
      entries.push(JSON.parse(line))
    } catch {
      // A line still being appended can be ignored until the next poll.
    }
  }
  return entries
}

function short(value, max = 240) {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > max ? text.slice(0, max) + '…' : text
}

async function main() {
  const { outParent } = parseArgs(process.argv.slice(2))
  const startedAt = new Date().toISOString()
  if (outParent !== null) mkdirSync(resolve(outParent), { recursive: true })
  const runRoot = mkdtempSync(join(outParent === null ? tmpdir() : resolve(outParent), 'no996-m2-probe-'))
  const dshHome = join(runRoot, 'dsh-home')
  const workspaceDir = join(runRoot, 'workspace')
  const evidenceDir = join(runRoot, 'evidence')
  const requestsDir = join(evidenceDir, 'requests')
  const eventsFile = join(evidenceDir, 'events.jsonl')
  const controlFile = join(evidenceDir, 'control.json')
  mkdirSync(workspaceDir, { recursive: true })
  mkdirSync(evidenceDir, { recursive: true })

  console.log('runRoot: ' + runRoot)
  console.log('evidenceDir: ' + evidenceDir)

  const hostLog = []
  let host = null
  let summary = null

  function writeControl(state) {
    const tempFile = controlFile + '.tmp-' + process.pid
    writeFileSync(tempFile, JSON.stringify(state, null, 2))
    renameSync(tempFile, controlFile)
  }

  function readRequests() {
    if (!existsSync(requestsDir)) return []
    return readdirSync(requestsDir)
      .filter(name => /^\d{4}\.json$/.test(name))
      .sort()
      .map(name => JSON.parse(readFileSync(join(requestsDir, name), 'utf8')))
  }

  try {
    writeControl({
      sessionId: null, contexts: [], tool: false, label: 'init',
      reply: 'probe-init', auxText: 'M2 Probe Title',
    })

    host = await startOfficialHost({
      repoRoot,
      dshHome,
      workspaceDir,
      patches: [patchFile],
      env: {
        NO996_PROBE_OUT: evidenceDir,
        NO996_TELEMETRY_DISABLED: '1',
      },
      startupTimeoutMs: 120_000,
      onLog: (entry) => {
        hostLog.push(entry.line)
        if (hostLog.length > 120) hostLog.shift()
      },
    })
    console.log('host started: version=' + host.version + ' origin=' + host.origin)

    // Owner login exchange. Cookie stays in memory and is never printed/written.
    const login = await fetch(host.loginUrl, { redirect: 'manual' })
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]
    assert.ok(cookie.startsWith('dsh-auth-'), 'official login exchange must return an auth cookie')

    const origin = host.origin
    async function rpc(method, args) {
      const rpcId = randomUUID()
      const res = await fetch(origin + '/api/' + method, {
        method: 'POST',
        headers: { origin, cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
      })
      const text = await res.text()
      let body = null
      try { body = JSON.parse(text) } catch { /* handled below */ }
      if (!res.ok) throw new Error('RPC ' + method + ' HTTP ' + res.status + ': ' + short(text, 600))
      if (body === null || body.type !== 'server-response' || body.rpcId !== rpcId) {
        throw new Error('RPC ' + method + ' returned an unexpected envelope: ' + short(text, 600))
      }
      if (body.result?.ok !== true) {
        throw new Error('RPC ' + method + ' failed: ' + short(body.result?.error ?? body.result, 1200))
      }
      return body.result.value
    }

    const created = await rpc('session/create', { request: { cwd: workspaceDir } })
    const sessionId = created.sessionId
    assert.equal(typeof sessionId, 'string')
    console.log('session/create: sessionId=' + sessionId + ' agentPreset=' + String(created.agentPreset ?? '(none)'))

    writeControl({
      sessionId, contexts: [], tool: false, label: 'selected', reply: 'probe-selected',
      auxText: 'M2 Probe Title',
    })
    const selected = await rpc('session/selectModel', {
      request: { sessionId, provider: PROVIDER, model: MODEL },
    })
    assert.equal(selected?.selected?.provider, PROVIDER)
    assert.equal(selected?.selected?.model, MODEL)
    console.log('session/selectModel: ' + PROVIDER + '/' + MODEL)

    async function waitForTurnEnd(turn, timeoutMs = 30_000) {
      const deadline = Date.now() + timeoutMs
      while (Date.now() < deadline) {
        const entries = loadJsonLines(eventsFile)
        const ended = entries.find(entry => entry.kind === 'session-event'
          && entry.sessionId === sessionId
          && entry.event?.type === 'turn/end'
          && entry.event?.data?.turn === turn)
        if (ended !== undefined) {
          await delay(150)
          return ended.event
        }
        const failure = entries.find(entry => entry.kind === 'agent-event'
          && entry.eventType === 'agent/error'
          && entry.turn === turn)
        if (failure !== undefined) throw new Error('agent/error while waiting for turn ' + turn + ': ' + failure.error)
        if (host.exited) throw new Error('Host exited while waiting for turn ' + turn)
        await delay(50)
      }
      const recent = loadJsonLines(eventsFile).slice(-12).map(entry => entry.kind + ':' + (entry.eventType ?? entry.event?.type ?? ''))
      throw new Error('timed out waiting for turn/end turn=' + turn + '; recent evidence: ' + recent.join(', '))
    }

    async function ask(round, control) {
      writeControl({ sessionId, auxText: 'M2 Probe Title', ...control })
      const requestId = randomUUID()
      const accepted = await rpc('session/prompt', {
        request: { requestId, sessionId, mode: 'queue', content: [{ type: 'text', text: PROMPTS[round] }] },
      })
      assert.equal(accepted?.accepted, true)
      const turnEnd = await waitForTurnEnd(round)
      return { requestId, turn: round, turnEnd }
    }

    const round1 = await ask(1, {
      label: 'round1', tool: false, reply: 'M2_PROBE_REPLY_R1', contexts: [MEMORY_CONTEXT, STABLE_CONTEXT],
    })
    console.log('round 1 turn/end: ' + JSON.stringify(round1.turnEnd.data.reason))

    const round2 = await ask(2, {
      label: 'round2', tool: false, reply: 'M2_PROBE_REPLY_R2', contexts: [STABLE_CONTEXT],
    })
    console.log('round 2 turn/end: ' + JSON.stringify(round2.turnEnd.data.reason))

    const round3 = await ask(3, {
      label: 'round3', tool: false, reply: 'M2_PROBE_REPLY_R3', contexts: [],
    })
    console.log('round 3 turn/end: ' + JSON.stringify(round3.turnEnd.data.reason))

    const round4 = await ask(4, {
      label: 'round4', tool: true, reply: 'M2_PROBE_REPLY_R4', toolValue: TOOL_ARGUMENT, contexts: [],
    })
    console.log('round 4 turn/end: ' + JSON.stringify(round4.turnEnd.data.reason))
    await delay(500)

    // -----------------------------------------------------------------
    // Derive assertions and a compact summary from the captured evidence.
    // -----------------------------------------------------------------
    const events = loadJsonLines(eventsFile)
    const requests = readRequests()
    const sessionEvents = events
      .filter(entry => entry.kind === 'session-event' && entry.sessionId === sessionId)
      .map(entry => entry.event)
    const conversationRequests = requests.filter(request => request.purpose === undefined
      && Array.isArray(request.tools)
      && request.tools.some(tool => tool.name === TOOL_NAME))
    const auxiliaryRequests = requests.filter(request => !conversationRequests.includes(request))

    assert.equal(conversationRequests.length, 5, 'four text/tool turns should produce five conversation model calls')
    for (const request of conversationRequests) {
      assert.equal(request.provider, PROVIDER)
      assert.equal(request.model, MODEL)
      assert.ok(!Object.hasOwn(request, 'system'), 'loop-built request leaves GenerateOptions.system undefined')
      assert.ok(request.topLevelKeys.includes('signal'), 'adapter boundary still carries the abort signal key')
      assert.ok(request.topLevelKeys.includes('toolHistory'), 'adapter boundary carries folded toolHistory')
    }

    function runtimeContextMessages(request) {
      return request.messages
        .filter(message => message.role === 'user' && message.source?.kind === 'runtime-context')
        .map(message => ({
          id: message.id,
          form: message.source.form,
          sourceKind: message.source.kind,
          sections: message.source.sections,
          text: textOf(message.content),
        }))
    }

    // Each request is tied to its round by the LAST durable human prompt in
    // that request (earlier rounds stay in the accumulated history).
    function requestsForRound(round) {
      return conversationRequests.filter((request) => {
        const human = request.messages.filter(message => message.role === 'user' && message.source?.kind === 'user')
        return human.length > 0 && textOf(human.at(-1).content).includes(PROMPTS[round])
      })
    }
    const r1Requests = requestsForRound(1)
    const r2Requests = requestsForRound(2)
    const r3Requests = requestsForRound(3)
    const r4Requests = requestsForRound(4)
    assert.equal(r1Requests.length, 1)
    assert.equal(r2Requests.length, 1)
    assert.equal(r3Requests.length, 1)
    assert.equal(r4Requests.length, 2)
    const r1 = r1Requests[0]
    const r2 = r2Requests[0]
    const r3 = r3Requests[0]
    const r4First = r4Requests.find(request => request.messages.at(-1)?.role !== 'tool')
    const r4Final = r4Requests.find(request => request.messages.at(-1)?.role === 'tool')
    assert.ok(r4First !== undefined && r4Final !== undefined)

    // Round 1: the first snapshot contains both probe contexts, combined with
    // the built-in required contexts of the real Host.
    const r1Contexts = runtimeContextMessages(r1)
    assert.equal(r1Contexts.length, 1)
    const r1Names = r1Contexts[0].sections.map(section => section.name)
    assert.deepEqual(r1Names.slice(-2), ['probe:memory', 'probe:stable'], 'probe contexts are appended after built-in contexts in arrival order')
    assert.ok(r1Names.includes('working-directory:current'), 'real Host also contributes built-in required contexts')
    assert.equal(r1Contexts[0].form, 'snapshot')
    assert.deepEqual(Object.keys(r1Contexts[0].sections.at(-1)).sort(), ['name', 'text'], 'source.sections persists only name and text; interpolate is dropped after rendering')
    assert.ok(r1Contexts[0].text.startsWith('<system-reminder>\nThe following information describes your current session:\n\n'))
    assert.ok(r1Contexts[0].text.includes(MEMORY_MARKER))
    assert.ok(r1Contexts[0].text.includes('literal={{model}} {{not_a_variable}}'), 'interpolate:false keeps double braces literal')
    assert.ok(r1.messages.some(message => message.source?.kind === 'time-context' && message.role === 'user'), 'other native user-role reminders can follow runtime-context')
    const runtimeContextEvent1 = sessionEvents.find(event => event.type === 'user/message' && event.data.source?.kind === 'runtime-context')
    assert.ok(runtimeContextEvent1 !== undefined)
    assert.equal(runtimeContextEvent1.surfaceOp, 'append')
    assert.equal(runtimeContextEvent1.data.source.form, 'snapshot')
    assert.equal(runtimeContextEvent1.data.id, r1Contexts[0].id)

    // Round 2: a snapshot with only the remaining context is admitted, but the
    // old snapshot is still a user message in the final request history.
    const r2Contexts = runtimeContextMessages(r2)
    assert.equal(r2Contexts.length, 2)
    assert.equal(r2Contexts[0].id, r1Contexts[0].id, 'earlier snapshot identity is retained in later history')
    assert.notEqual(r2Contexts[1].id, r2Contexts[0].id, 'a changed snapshot is a new durable user message')
    assert.deepEqual(r2Contexts[1].sections.map(section => section.name).filter(name => name.startsWith('probe:')), ['probe:stable'])
    assert.ok(!r2Contexts[1].text.includes(MEMORY_MARKER), 'new current snapshot does not contain the removed memory')
    assert.ok(r2Contexts[1].text.includes('It replaces earlier versions of this context'))
    assert.ok(r2Contexts[1].text.includes('literal={{model}} {{not_a_variable}}'))
    assert.ok(r2Contexts[0].text.includes(MEMORY_MARKER), 'the earlier admitted snapshot still contains the memory')
    assert.ok(JSON.stringify(r2.messages).includes(MEMORY_MARKER), 'old memory remains in round 2 final request history')

    // Round 3: withdrawing all probe contexts admits a newer replacement
    // snapshot with no probe:* sections. Native built-in contexts remain, so
    // the runtime's wholly-empty CLEARED branch is not reached on the real Host.
    const r3Contexts = runtimeContextMessages(r3)
    assert.equal(r3Contexts.length, 3)
    assert.deepEqual(r3Contexts[2].sections.map(section => section.name).filter(name => name.startsWith('probe:')), [])
    assert.ok(r3Contexts[2].sections.some(section => section.name === 'working-directory:current'))
    assert.ok(r3Contexts[2].text.includes('It replaces earlier versions of this context'))
    assert.ok(!r3Contexts[2].text.includes(MEMORY_MARKER))
    assert.ok(!r3Contexts[2].text.includes(STABLE_MARKER))
    assert.notEqual(r3Contexts[2].text, CLEARED_TEXT, 'built-in contexts keep the snapshot non-empty')
    assert.equal(r3Contexts[2].id, runtimeContextMessages(r3).at(-1).id)
    assert.notEqual(r3Contexts[2].id, r2Contexts[1].id)
    assert.ok(JSON.stringify(r3.messages).includes(MEMORY_MARKER), 'old memory remains in round 3 final request history')
    assert.ok(JSON.stringify(r3.messages).includes(STABLE_MARKER), 'old stable context remains in round 3 final request history')

    // Round 4: tool schema, tool call/result events, final model call after tool.
    assert.ok(r4First.tools.some(tool => tool.name === TOOL_NAME))
    const echoTool = r4First.tools.find(tool => tool.name === TOOL_NAME)
    assert.deepEqual(echoTool.parameters.required, ['value'])
    const toolCallEvent = sessionEvents.find(event => event.type === 'tool/call')
    const toolResultEvent = sessionEvents.find(event => event.type === 'tool/result')
    assert.ok(toolCallEvent !== undefined && toolResultEvent !== undefined)
    assert.equal(toolCallEvent.data.name, TOOL_NAME)
    assert.equal(toolCallEvent.data.turn, 4)
    assert.equal(toolCallEvent.data.step, 1)
    assert.equal(toolCallEvent.data.arguments, JSON.stringify({ value: TOOL_ARGUMENT }))
    assert.equal(toolResultEvent.data.turn, 4)
    assert.equal(toolResultEvent.data.step, 1)
    assert.equal(toolResultEvent.data.message.role, 'tool')
    assert.equal(toolResultEvent.data.message.toolCallId, toolCallEvent.data.callId)
    assert.equal(toolResultEvent.data.message.isError, false)
    assert.ok(textOf(toolResultEvent.data.message.content).includes(TOOL_ARGUMENT))
    assert.deepEqual(toolResultEvent.data.meta, { probeMeta: 'probe-tool-meta-ok' })
    assert.ok(!Object.hasOwn(toolResultEvent.data, 'error'))
    const finalToolMessage = r4Final.messages.at(-1)
    assert.equal(finalToolMessage.role, 'tool')
    assert.equal(finalToolMessage.toolCallId, toolCallEvent.data.callId)
    assert.ok(textOf(finalToolMessage.content).includes(TOOL_ARGUMENT))
    assert.equal(r4First.messages.at(-1).role, 'user', 'first model call of tool round ends with the human prompt')
    assert.ok(textOf(r4First.messages.at(-1).content).includes(PROMPTS[4]))
    assert.equal(r4Final.messages.length, r4First.messages.length + 2, 'tool round adds the assistant tool-call message and the tool result')
    assert.equal(runtimeContextMessages(r4First).length, 3)
    assert.equal(runtimeContextMessages(r4Final).length, 3, 'unchanged contexts are not re-admitted on the next step of the same turn')
    assert.deepEqual(runtimeContextMessages(r4Final).map(message => message.id), runtimeContextMessages(r4First).map(message => message.id))
    assert.equal(toolResultEvent.sourceEventSeqs.length, 1)
    assert.equal(toolResultEvent.sourceEventSeqs[0], toolCallEvent.seq)
    assert.equal(toolResultEvent.surfaceOp, 'append')
    assert.ok(!Object.hasOwn(toolCallEvent, 'surfaceOp'), 'tool/call is log-only and has no surface marker')

    // Assistant messages and turn endings.
    const assistantMessages = sessionEvents.filter(event => event.type === 'assistant/message')
    assert.equal(assistantMessages.length, 5, 'three text replies plus the tool-call step and its final text reply')
    const toolCallAssistant = assistantMessages.find(event => event.data.message.content.some(block => block.type === 'tool-call'))
    assert.ok(toolCallAssistant !== undefined)
    assert.equal(toolCallAssistant.data.message.content.find(block => block.type === 'tool-call').id, toolCallEvent.data.callId)
    assert.equal(toolCallAssistant.data.message.content.find(block => block.type === 'tool-call').name, TOOL_NAME)
    assert.equal(toolCallAssistant.data.message.source.provider, PROVIDER)
    const finalAssistant = assistantMessages.find(event => event.data.turn === 4 && event.data.step === 2)
    assert.ok(finalAssistant !== undefined)
    assert.deepEqual(finalAssistant.data.message.content, [{ type: 'text', text: 'M2_PROBE_REPLY_R4' }])
    assert.equal(finalAssistant.data.usage.inputTokens, 64)
    assert.equal(finalAssistant.data.stream[0].type, 'chunk')
    assert.equal(finalAssistant.data.stream[0].chunk.type, 'block-start')
    assert.ok(finalAssistant.data.stream.some(record => record.type === 'text-chunks' && record.texts.join('') === 'M2_PROBE_REPLY_R4'))
    assert.equal(finalAssistant.data.stream.at(-1).chunk.type, 'finish')
    const toolCallAssistantEvent = events.find(entry => entry.kind === 'session-event' && entry.event === toolCallAssistant)
    const toolResultAssistantEvent = events.find(entry => entry.kind === 'session-event' && entry.event === finalAssistant)
    assert.ok(toolCallAssistantEvent !== undefined && toolResultAssistantEvent !== undefined)
    const toolCallRecord = events.find(entry => entry.kind === 'session-event' && entry.event === toolCallEvent)
    const toolResultRecord = events.find(entry => entry.kind === 'session-event' && entry.event === toolResultEvent)
    const adapterFirstRecord = events.find(entry => entry.kind === 'adapter-request' && entry.index === r4First.index)
    const adapterFinalRecord = events.find(entry => entry.kind === 'adapter-request' && entry.index === r4Final.index)
    assert.ok(toolCallRecord && toolResultRecord && adapterFirstRecord && adapterFinalRecord)
    assert.ok(events.indexOf(adapterFirstRecord) < events.indexOf(toolCallAssistantEvent))
    assert.ok(events.indexOf(toolCallAssistantEvent) < events.indexOf(toolCallRecord))
    assert.ok(events.indexOf(toolCallRecord) < events.indexOf(toolResultRecord))
    assert.ok(events.indexOf(toolResultRecord) < events.indexOf(toolResultAssistantEvent))
    assert.ok(events.indexOf(toolResultRecord) < events.indexOf(adapterFinalRecord), 'tool result is committed before the next model call')
    assert.ok(events.indexOf(adapterFinalRecord) < events.indexOf(toolResultAssistantEvent), 'final model call precedes its assistant/message')
    for (const round of [round1, round2, round3, round4]) {
      assert.deepEqual(round.turnEnd.data.reason, { kind: 'completed' })
    }
    const turnEnds = sessionEvents.filter(event => event.type === 'turn/end')
    assert.deepEqual(turnEnds.map(event => event.data.turn), [1, 2, 3, 4])
    assert.deepEqual(turnEnds.map(event => event.data.reason), [
      { kind: 'completed' }, { kind: 'completed' }, { kind: 'completed' }, { kind: 'completed' },
    ])

    // Ordering evidence for the first turn (global evidence log order).
    const claimed1 = events.find(entry => entry.kind === 'agent-event' && entry.eventType === 'agent/inbox/claimed' && entry.turn === 1)
    const assemble1 = events.find(entry => entry.kind === 'system-prompt-assemble' && entry.matchesProbeSession === true)
    const preStep1 = events.find(entry => entry.kind === 'agent-pre-step' && entry.turn === 1 && entry.agentSessionId === sessionId)
    const adapterFirst = events.find(entry => entry.kind === 'adapter-request' && entry.index === r1.index)
    assert.ok(claimed1 && assemble1 && preStep1 && adapterFirst)
    const position = item => events.indexOf(item)
    assert.ok(position(claimed1) < position(assemble1), 'inbox claim precedes assembly')
    assert.ok(position(assemble1) < position(preStep1), 'assembly precedes pre-step decision')
    assert.ok(position(preStep1) < position(adapterFirst), 'pre-step precedes adapter request')
    const runtimeContextRecord1 = events.find(entry => entry.kind === 'session-event' && entry.event === runtimeContextEvent1)
    const assistantEvent1 = sessionEvents.find(event => event.type === 'assistant/message')
    const assistantRecord1 = events.find(entry => entry.kind === 'session-event' && entry.event === assistantEvent1)
    assert.ok(runtimeContextRecord1 && assistantRecord1)
    assert.ok(position(runtimeContextRecord1) < position(adapterFirst), 'runtime-context user/message is committed before the model call')
    assert.ok(position(adapterFirst) < position(assistantRecord1), 'adapter request is captured before its assistant/message is committed')
    assert.equal(claimed1.messageText, PROMPTS[1])
    assert.equal(claimed1.messageSource.kind, 'user')
    assert.equal(typeof claimed1.messageId, 'string')
    assert.equal(claimed1.agentId, sessionId)
    assert.equal(claimed1.agentSessionId, sessionId)
    assert.equal(claimed1.messageId, r1.messages.find(message => message.source?.kind === 'user').id, 'claimed message id is the durable user message id in the final request')
    assert.equal(assemble1.header.isSeeded, false)
    assert.equal(assemble1.headerParentSession, null)
    assert.equal(assemble1.header.agentPreset, 'standard')
    assert.equal(assemble1.sessionIsAgentSession, true)
    assert.equal(assemble1.scopeIsAgent, true)
    assert.equal(assemble1.signalIsAbortSignal, true)
    assert.equal(assemble1.signalAborted, false)
    assert.equal(assemble1.sessionId, sessionId, 'assemble context session is the probe session')
    assert.equal(assemble1.header.id, sessionId)
    assert.equal(assemble1.agentId, sessionId)
    assert.equal(assemble1.toolNames, null, 'system-prompt/assemble presentation has sections/contexts/variables; tools are not on PromptPresentation')
    assert.ok(assemble1.beforeContexts.some(entry => entry.name === 'working-directory:current'), 'real assembled contexts are present before probe injection')
    assert.ok(preStep1.modelSelection.provider === PROVIDER && preStep1.modelSelection.model === MODEL)

    const eventTypeSequence = []
    for (const entry of events) {
      if (entry.kind === 'session-event' && entry.sessionId === sessionId) eventTypeSequence.push('session:' + entry.event.type)
      else if (entry.kind === 'agent-event') eventTypeSequence.push('agent:' + entry.eventType)
      else if (entry.kind === 'system-prompt-assemble') eventTypeSequence.push('probe:system-prompt/assemble' + (entry.matchesProbeSession ? '' : ':other'))
      else if (entry.kind === 'agent-pre-step') eventTypeSequence.push('probe:agent/pre-step')
      else if (entry.kind === 'adapter-request') eventTypeSequence.push('probe:adapter-request#' + entry.index + (entry.conversation ? '' : ':aux'))
    }

    const roundSummary = (prefix, request, contexts) => ({
      promptMarker: PROMPTS[prefix],
      requestIndex: request.index,
      messageCount: request.messages.length,
      messageRoles: request.messages.map(message => message.role + (message.source?.kind ? ':' + message.source.kind : '')),
      runtimeContextMessages: contexts,
      finalRequestContainsRetiredMemory: JSON.stringify(request.messages).includes(MEMORY_MARKER),
      finalRequestContainsStableContext: JSON.stringify(request.messages).includes(STABLE_MARKER),
    })

    summary = {
      ok: true,
      startedAt,
      finishedAt: new Date().toISOString(),
      dshVersion: host.version,
      runRoot,
      evidenceDir,
      sessionId,
      rpc: {
        'session/create': created,
        'session/selectModel': selected,
        'session/prompt': 'accepted 4 times (one per turn)',
      },
      requests: {
        total: requests.length,
        conversation: conversationRequests.length,
        auxiliary: auxiliaryRequests.length,
        conversationIndices: conversationRequests.map(request => request.index),
        auxiliaryRequests: auxiliaryRequests.map(request => ({
          index: request.index, purpose: request.purpose ?? null, topLevelKeys: request.topLevelKeys,
          messageRoles: request.messages.map(message => message.role), systemPresent: Object.hasOwn(request, 'system'),
        })),
      },
      eventTypeSequenceForSession: eventTypeSequence,
      evidence: {
        events: eventsFile,
        control: controlFile,
        requests: requestsDir,
      },
      rounds: {
        1: roundSummary(1, r1, r1Contexts),
        2: roundSummary(2, r2, r2Contexts),
        3: roundSummary(3, r3, r3Contexts),
        4: {
          promptMarker: PROMPTS[4],
          requests: [r4First.index, r4Final.index],
          toolCall: toolCallEvent,
          toolResult: toolResultEvent,
          assistantMessages: assistantMessages.map(event => ({
            turn: event.data.turn, step: event.data.step,
            content: event.data.message.content.map(block => block.type === 'text' ? { type: 'text', text: block.text } : block),
            hasUsage: Object.hasOwn(event.data, 'usage'),
          })),
          turnEnd: round4.turnEnd,
        },
      },
      findings: {
        finalRequestObservedAtAdapterBoundary: true,
        contextInterpolateFalsePreservedLiteralText: true,
        newerSnapshotSupersedesEarlierVersionTextually: true,
        retiredMemoryStillPresentInNextTurnFinalRequest: JSON.stringify(r2.messages).includes(MEMORY_MARKER),
        retiredMemoryStillPresentAfterClearedSnapshot: JSON.stringify(r3.messages).includes(MEMORY_MARKER),
        runtimeContextMessageCountsByRound: { round1: r1Contexts.length, round2: r2Contexts.length, round3: r3Contexts.length },
        runtimeContextSectionsPersistOnlyNameText: true,
        runtimeContextSnapshotAlsoCarriesBuiltInContexts: true,
        pureClearedSnapshotReachedOnRealHost: false,
        unchangedContextsNotReAdmittedOnToolStep: true,
      },
    }
    writeFileSync(join(evidenceDir, 'summary.json'), JSON.stringify(summary, null, 2))
    console.log('assertions: PASS')
    console.log('files: events=' + eventsFile + ' summary=' + join(evidenceDir, 'summary.json') + ' requests=' + requestsDir)
    console.log('requests: total=' + requests.length + ' conversation=' + conversationRequests.length + ' auxiliary=' + auxiliaryRequests.length)
    console.log('rounds request indices: r1=' + r1.index + ' r2=' + r2.index + ' r3=' + r3.index + ' r4=' + r4First.index + ',' + r4Final.index)
    console.log('retired memory in next turn final request: ' + summary.findings.retiredMemoryStillPresentInNextTurnFinalRequest)
    console.log('event sequence: ' + eventTypeSequence.join(' > '))
  } finally {
    if (host !== null && !host.exited) {
      try {
        const stopped = await host.stop({ graceMs: 3000 })
        console.log('host stopped: ' + JSON.stringify(stopped))
      } catch (error) {
        console.error('host stop failed: ' + String(error))
      }
    }
    if (summary === null && hostLog.length > 0) {
      console.error('--- last redacted host log lines ---')
      for (const line of hostLog.slice(-30)) console.error(line)
    }
  }
}

main().catch((error) => {
  console.error('probe failed: ' + (error?.stack ?? String(error)))
  process.exitCode = 1
})
