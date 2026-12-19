/**
 * M2 native probe plugin (offline-only, test double).
 *
 * Loaded through the project-local patch `probe.patch.yml` into an isolated
 * official DSH Web Host. It contributes:
 *  - fake LlmAdapter provider `no996-probe` (no network, no credentials);
 *  - a harmless `probe_echo` tool to exercise tool/call + tool/result;
 *  - a `system-prompt/assemble` listener that adds runtime contexts from a
 *    control file, so a test can add, change, and withdraw context between
 *    turns without restarting the Host;
 *  - JSONL evidence of the observed events and full GenerateOptions snapshots.
 *
 * NO996_PROBE_OUT must point at an isolated output directory. Never point it
 * at a real profile or user data directory.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'

export const name = 'no996-m2-probe'
export const inject = ['llm', 'tools']

const PROVIDER = 'no996-probe'
const MODEL = 'm2-probe-v1'
const TOOL_NAME = 'probe_echo'

export function apply(ctx) {
  const outDir = process.env.NO996_PROBE_OUT
  if (typeof outDir !== 'string' || outDir.length === 0) {
    throw new Error('no996-m2-probe: NO996_PROBE_OUT is required')
  }
  mkdirSync(outDir, { recursive: true })
  const requestsDir = join(outDir, 'requests')
  mkdirSync(requestsDir, { recursive: true })
  const eventsFile = join(outDir, 'events.jsonl')
  const controlFile = join(outDir, 'control.json')

  let requestSeq = 0

  function record(entry) {
    try {
      appendFileSync(eventsFile, JSON.stringify({ observedAt: new Date().toISOString(), ...entry }) + '\n')
    } catch (error) {
      console.error('no996-m2-probe: failed to append evidence: ' + String(error))
    }
  }

  function readControl() {
    try {
      if (!existsSync(controlFile)) return {}
      const parsed = JSON.parse(readFileSync(controlFile, 'utf8'))
      return parsed !== null && typeof parsed === 'object' ? parsed : {}
    } catch (error) {
      record({ kind: 'probe-warning', message: 'control read failed: ' + String(error) })
      return {}
    }
  }

  function textOf(content) {
    if (!Array.isArray(content)) return ''
    return content.filter(block => block && block.type === 'text').map(block => block.text).join('')
  }

  // ---------------------------------------------------------------------
  // Fake model: deterministic text, or one tool call followed by final text.
  // ---------------------------------------------------------------------
  class ProbeAdapter extends LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: 'No996 M2 Probe (offline test double)' }
    }

    listModels(provider) {
      return Promise.resolve([{
        provider,
        id: MODEL,
        name: 'M2 Probe Deterministic',
        description: 'Offline fake model for native Host request/event probes; never calls a network.',
      }])
    }

    resolveModel(provider, model) {
      return Promise.resolve({
        provider,
        id: model,
        name: 'M2 Probe Deterministic',
        context: { contextWindow: 128000 },
      })
    }

    async *stream(options) {
      const index = ++requestSeq
      const control = readControl()
      const conversation = options.purpose === undefined
        && Array.isArray(options.tools)
        && options.tools.some(tool => tool.name === TOOL_NAME)
      const last = options.messages[options.messages.length - 1]
      const snapshot = {
        capturedAt: new Date().toISOString(),
        index,
        note: 'Exact GenerateOptions received by the registered LlmAdapter.stream (final adapter boundary). signal/topLevel omitted; keys listed separately.',
        topLevelKeys: Object.keys(options).sort(),
        provider: options.provider,
        model: options.model,
        ...(options.purpose === undefined ? {} : { purpose: options.purpose }),
        ...(options.reasoningEffort === undefined ? {} : { reasoningEffort: options.reasoningEffort }),
        ...(options.system === undefined ? {} : { system: options.system }),
        ...(options.sessionId === undefined ? {} : { sessionId: options.sessionId }),
        ...(options.maxTokens === undefined ? {} : { maxTokens: options.maxTokens }),
        ...(options.temperature === undefined ? {} : { temperature: options.temperature }),
        ...(options.tools === undefined ? {} : { tools: options.tools }),
        ...(options.toolHistory === undefined ? {} : { toolHistory: options.toolHistory }),
        messages: options.messages,
      }
      const snapshotFile = join(requestsDir, String(index).padStart(4, '0') + '.json')
      writeFileSync(snapshotFile, JSON.stringify(snapshot, null, 2))
      record({
        kind: 'adapter-request',
        index,
        provider: options.provider,
        model: options.model,
        purpose: options.purpose ?? null,
        conversation,
        messageCount: options.messages.length,
        lastRole: last?.role ?? null,
        lastText: last ? textOf(last.content) : '',
        toolNames: Array.isArray(options.tools) ? options.tools.map(tool => tool.name) : null,
        control: { label: control.label ?? null, tool: control.tool === true, contexts: control.contexts ?? [] },
        snapshotFile,
      })

      if (!conversation) {
        // Auxiliary calls (for example session-title generation) always get
        // plain text. They are captured as evidence but never run tools.
        const auxText = typeof control.auxText === 'string' ? control.auxText : 'probe-auxiliary-text'
        yield* plainTextChunks(auxText)
        return
      }

      if (control.fail === true) {
        throw new Error('no996-m2-probe: forced failure for test')
      }

      if (control.tool === true && last?.role !== 'tool') {
        yield* toolCallChunks(index, control)
        return
      }

      const reply = typeof control.reply === 'string' ? control.reply : 'probe-reply'
      yield* plainTextChunks(reply)
    }
  }

  function* plainTextChunks(text) {
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'usage', usage: { inputTokens: 64, outputTokens: 8 } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }

  function* toolCallChunks(index, control) {
    const id = 'probe-call-' + index
    const value = typeof control.toolValue === 'string' ? control.toolValue : 'probe-tool-argument'
    const raw = JSON.stringify({ value })
    yield { type: 'block-start', index: 0, blockType: 'tool-call' }
    yield { type: 'tool-call-delta', index: 0, id, name: TOOL_NAME, argumentsDelta: raw }
    yield {
      type: 'block-end',
      index: 0,
      block: { type: 'tool-call', id, name: TOOL_NAME, arguments: raw },
    }
    yield { type: 'usage', usage: { inputTokens: 64, outputTokens: 12 } }
    yield { type: 'finish', reason: { kind: 'tool-calls' } }
  }

  ctx.llm.registerAdapter([PROVIDER], new ProbeAdapter())
  record({ kind: 'plugin-load', plugin: name, provider: PROVIDER, model: MODEL })

  // ---------------------------------------------------------------------
  // Harmless tool: echoes a string and carries an optional private meta.
  // ---------------------------------------------------------------------
  ctx.tools.register({
    name: TOOL_NAME,
    description: 'Offline probe tool. Echoes the supplied value and returns a fixed probe receipt. It performs no I/O.',
    parameters: {
      type: 'object',
      properties: { value: { type: 'string', description: 'Value to echo back.' } },
      required: ['value'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          echoed: { type: 'string' },
          marker: { type: 'string' },
        },
        required: ['echoed', 'marker'],
        additionalProperties: false,
      },
      render(_args, value) {
        return [{ type: 'text', text: JSON.stringify(value) }]
      },
      presentationMeta(_args, value) {
        return { probeMeta: value.marker }
      },
    },
    execute: async (args) => ({
      echoed: typeof args?.value === 'string' ? args.value : String(args?.value),
      marker: 'probe-tool-meta-ok',
    }),
  })

  // ---------------------------------------------------------------------
  // Event evidence. These listeners only observe; they never mutate events.
  // ---------------------------------------------------------------------
  ctx.on('session/event', (session, event) => {
    record({ kind: 'session-event', sessionId: session.id, event })
  })

  ctx.on('agent/inbox/claimed', (payload) => {
    record({
      kind: 'agent-event',
      eventType: 'agent/inbox/claimed',
      agentId: payload.agent.id,
      agentSessionId: payload.agent.session.id,
      turn: payload.turn,
      messageId: payload.message.id,
      messageText: textOf(payload.message.content),
      messageSource: payload.message.source,
      message: payload.message,
    })
  })

  ctx.on('agent/created', (payload) => {
    record({
      kind: 'agent-event',
      eventType: 'agent/created',
      agentId: payload.agent.id,
      agentSessionId: payload.agent.session.id,
      source: payload.source ?? null,
    })
  })

  ctx.on('agent/pre-step', async (payload, next) => {
    record({
      kind: 'agent-pre-step',
      agentId: payload.agent.id,
      agentSessionId: payload.agent.session.id,
      turn: payload.turn,
      step: payload.step,
      modelSelection: payload.modelSelection,
      messages: payload.messages.map(message => ({
        id: message.id,
        source: message.source,
        content: message.content,
      })),
      signalIsAbortSignal: payload.signal instanceof AbortSignal,
      signalAborted: payload.signal.aborted,
    })
    return next()
  })

  ctx.on('agent/turn-stopping', (payload) => {
    record({
      kind: 'agent-event',
      eventType: 'agent/turn-stopping',
      agentId: payload.agent.id,
      agentSessionId: payload.agent.session.id,
      turn: payload.turn,
    })
  })

  ctx.on('agent/error', (payload) => {
    record({
      kind: 'agent-event',
      eventType: 'agent/error',
      agentId: payload.agent.id,
      turn: payload.turn,
      step: payload.step,
      error: String(payload.error),
    })
  })

  // ---------------------------------------------------------------------
  // Dynamic runtime-context probe. `control.sessionId` scopes injection to
  // the single probe session; `control.contexts` is the full current set.
  // ---------------------------------------------------------------------
  ctx.on('system-prompt/assemble', async (assembly, context, next) => {
    const control = readControl()
    const session = context.session ?? context.agent?.session
    const targetId = typeof control.sessionId === 'string' ? control.sessionId : null
    const matches = session !== undefined && targetId !== null && session.id === targetId
    record({
      kind: 'system-prompt-assemble',
      sessionId: session?.id ?? null,
      agentId: context.agent?.id ?? null,
      sessionIsAgentSession: context.agent === undefined ? null : context.agent.session === session,
      header: session?.header ?? null,
      headerParentSession: session?.header?.parentSession ?? null,
      headerIsSeeded: session?.header?.isSeeded ?? null,
      scopePresent: context.scope !== undefined,
      scopeIsAgent: context.agent !== undefined && context.scope === context.agent,
      signalPresent: context.signal !== undefined,
      signalIsAbortSignal: context.signal instanceof AbortSignal,
      signalAborted: context.signal?.aborted ?? null,
      contextKeys: Object.keys(context).sort(),
      beforeContexts: assembly.contexts.map(entry => ({ ...entry })),
      sectionNames: assembly.sections.map(section => section.name),
      variableNames: Object.keys(assembly.variables).sort(),
      toolNames: Array.isArray(assembly.tools) ? assembly.tools.map(tool => tool.name).sort() : null,
      controlSessionId: targetId,
      matchesProbeSession: matches,
    })

    if (matches && Array.isArray(control.contexts)) {
      for (const entry of control.contexts) {
        if (entry === null || typeof entry !== 'object' || typeof entry.name !== 'string' || typeof entry.text !== 'string') continue
        assembly.contexts.push({
          name: entry.name,
          text: entry.text,
          ...(entry.interpolate === false ? { interpolate: false } : {}),
        })
      }
    }
    return next()
  })
}
