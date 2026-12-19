/**
 * M2 QA offline probe (test double, modeled on tests/local/workbench-m2-probe).
 *
 * Adds to the existing probe fixture:
 *  - control.holdMs: keep the fake adapter busy after the Host has admitted
 *    the turn, so overview can be polled while the turn is in flight;
 *  - control.toolName / control.toolArgs: let the fake model call a real
 *    official tool (e.g. filesystem `read`) once, then answer after tool/result;
 *  - control.toolValue for the harmless `probe_echo` tool.
 *
 * NO996_PROBE_OUT must point at an isolated output directory. Never prints or
 * stores credentials.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'

export const name = 'no996-m2-qa-probe'
export const inject = ['llm', 'tools']

const PROVIDER = 'no996-probe'
const MODEL = 'm2-probe-v1'
const TOOL_NAME = 'probe_echo'
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms))

export function apply(ctx) {
  const outDir = process.env.NO996_PROBE_OUT
  if (typeof outDir !== 'string' || outDir.length === 0) {
    throw new Error('no996-m2-qa-probe: NO996_PROBE_OUT is required')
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
      console.error('no996-m2-qa-probe: failed to append evidence: ' + String(error))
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
    return content.filter((block) => block && block.type === 'text').map((block) => block.text).join('')
  }

  class QaProbeAdapter extends LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: 'No996 M2 QA Probe (offline test double)' }
    }

    listModels(provider) {
      return Promise.resolve([
        {
          provider,
          id: MODEL,
          name: 'M2 Probe Deterministic',
          description: 'Offline fake model for native Host request/event QA; never calls a network.',
        },
      ])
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
      const conversation =
        options.purpose === undefined &&
        Array.isArray(options.tools) &&
        options.tools.some((tool) => tool.name === TOOL_NAME)
      const last = options.messages[options.messages.length - 1]
      const snapshot = {
        capturedAt: new Date().toISOString(),
        index,
        note: 'Exact GenerateOptions received by the registered LlmAdapter.stream (final adapter boundary).',
        topLevelKeys: Object.keys(options).sort(),
        provider: options.provider,
        model: options.model,
        ...(options.purpose === undefined ? {} : { purpose: options.purpose }),
        ...(options.system === undefined ? {} : { system: options.system }),
        ...(options.sessionId === undefined ? {} : { sessionId: options.sessionId }),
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
        label: typeof control.label === 'string' ? control.label : null,
        snapshotFile,
      })

      if (!conversation) {
        const auxText = typeof control.auxText === 'string' ? control.auxText : 'probe-auxiliary-text'
        yield* plainTextChunks(auxText)
        return
      }

      const holdMs = typeof control.holdMs === 'number' && control.holdMs > 0 ? Math.min(control.holdMs, 30_000) : 0
      if (holdMs > 0) await sleep(holdMs)

      if (control.fail === true) {
        throw new Error('no996-m2-qa-probe: forced failure for test')
      }

      const toolName =
        typeof control.toolName === 'string' && control.toolName.length > 0
          ? control.toolName
          : control.tool === true
            ? TOOL_NAME
            : null
      if (toolName !== null && last?.role !== 'tool') {
        yield* toolCallChunks(index, control, toolName)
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

  function* toolCallChunks(index, control, toolName) {
    const id = 'probe-call-' + index
    let raw
    if (control.toolArgs !== undefined) {
      raw = JSON.stringify(control.toolArgs)
    } else if (toolName === TOOL_NAME) {
      const value = typeof control.toolValue === 'string' ? control.toolValue : 'probe-tool-argument'
      raw = JSON.stringify({ value })
    } else {
      raw = '{}'
    }
    yield { type: 'block-start', index: 0, blockType: 'tool-call' }
    yield { type: 'tool-call-delta', index: 0, id, name: toolName, argumentsDelta: raw }
    yield {
      type: 'block-end',
      index: 0,
      block: { type: 'tool-call', id, name: toolName, arguments: raw },
    }
    yield { type: 'usage', usage: { inputTokens: 64, outputTokens: 12 } }
    yield { type: 'finish', reason: { kind: 'tool-calls' } }
  }

  ctx.llm.registerAdapter([PROVIDER], new QaProbeAdapter())
  record({ kind: 'plugin-load', plugin: name, provider: PROVIDER, model: MODEL })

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
        properties: { echoed: { type: 'string' }, marker: { type: 'string' } },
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
    })
  })

  ctx.on('system-prompt/assemble', async (assembly, context, next) => {
    const control = readControl()
    const session = context.session ?? context.agent?.session
    const targetId = typeof control.sessionId === 'string' ? control.sessionId : null
    const matches = session !== undefined && targetId !== null && session.id === targetId
    record({
      kind: 'system-prompt-assemble',
      sessionId: session?.id ?? null,
      turnStep: control.label ?? null,
      matchesProbeSession: matches,
      beforeContexts: assembly.contexts.map((entry) => ({ name: entry.name, chars: entry.text?.length ?? 0 })),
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
