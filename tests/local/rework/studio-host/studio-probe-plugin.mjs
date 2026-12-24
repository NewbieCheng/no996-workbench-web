/**
 * Offline deterministic LlmAdapter overlay for the studio execution-bridge
 * integration test. Loaded only into a fresh OS-temp DSH_HOME through
 * studio-probe.patch.yml; it never calls a network or a real model.
 *
 * The fake replies are derived only from the incoming prompt:
 * - titles studio gesture with JSON input -> N titles in a JSON object
 *   built from the topic field, so the test can prove the real
 *   structured prompt reached the registered adapter and came back through
 *   session/wait as real durable assistant text.
 * - ordinary-session probe prompt containing ORDINARY_CHECK -> fixed text.
 * - any other request -> fixed plain text.
 *
 * NO996_STUDIO_PROBE_OUT points at the evidence directory.
 */
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'
import { studioSkillBuild } from '../../../../scripts/studio-skills.mjs'

export const name = 'no996-studio-probe'
export const inject = ['llm','skills']

const PROVIDER = 'no996-studio-probe'
const MODEL = 'studio-probe-v1'
const SYNTHETIC_SOURCES = new Set(['runtime-context', 'skill-catalog', 'time-context', 'agent-instructions','skill-invocation'])

function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block && (block.type === 'text' || typeof block.text === 'string'))
    .map((block) => block.text ?? '')
    .join('')
}

function incomingText(options) {
  const messages = Array.isArray(options.messages) ? options.messages : []
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]
    if (message?.role !== 'user') continue
    if (SYNTHETIC_SOURCES.has(message.source?.kind)) continue
    return textOf(message.content)
  }
  return ''
}

function buildReply(incoming) {
  if (incoming.startsWith('/no996-studio-viral-titles\n')) {
    const {input:{topic,count}}=JSON.parse(incoming.split('\n')[1])
    return JSON.stringify({titles:Array.from({length:Number(count)},(_,i)=>`${topic} · 离线合成标题${i+1}`)})
  }
  if (incoming.includes('ORDINARY_CHECK')) return 'ORDINARY_SYNTHETIC_REPLY: 普通会话离线合成回复已返回。'
  return 'STUDIO_PROBE_PLAIN_REPLY: 离线合成回复。'
}

function* plainTextChunks(text) {
  yield { type: 'block-start', index: 0, blockType: 'text' }
  yield { type: 'text-delta', index: 0, text }
  yield { type: 'block-end', index: 0, block: { type: 'text', text } }
  yield { type: 'usage', usage: { inputTokens: 32, outputTokens: 16 } }
  yield { type: 'finish', reason: { kind: 'stop' } }
}

export function apply(ctx) {
  for (const skill of studioSkillBuild()) ctx.skills.register(skill)
  const outDir = process.env.NO996_STUDIO_PROBE_OUT
  if (typeof outDir !== 'string' || outDir.length === 0) {
    throw new Error('no996-studio-probe: NO996_STUDIO_PROBE_OUT is required')
  }
  mkdirSync(outDir, { recursive: true })
  const eventsFile = join(outDir, 'probe-events.jsonl')
  let requestSeq = 0

  function record(entry) {
    try {
      appendFileSync(eventsFile, JSON.stringify({ observedAt: new Date().toISOString(), ...entry }) + '\n')
    } catch (error) {
      console.error('no996-studio-probe: append evidence failed: ' + String(error))
    }
  }

  class StudioProbeAdapter extends LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: 'No996 Studio Probe (offline deterministic test double)' }
    }
    listModels(provider) {
      return Promise.resolve([{
        provider,
        id: MODEL,
        name: 'Studio Probe Deterministic',
        description: 'Offline fake model for studio execution bridge tests; never calls a network.',
      }])
    }
    resolveModel(provider, model) {
      return Promise.resolve({
        provider,
        id: model,
        name: 'Studio Probe Deterministic',
        context: { contextWindow: 128000 },
      })
    }
    async *stream(options) {
      const index = ++requestSeq
      const incoming = incomingText(options)
      const purpose = options.purpose
      const reply = purpose !== undefined ? 'Studio Probe Title' : buildReply(incoming)
      record({
        kind: 'adapter-request',
        index,
        provider: options.provider,
        model: options.model,
        ...(purpose === undefined ? {} : { purpose }),
        ...(options.sessionId === undefined ? {} : { sessionId: options.sessionId }),
        incomingText: incoming,
        reply,
        toolNames: Array.isArray(options.tools) ? options.tools.map((tool) => tool.name).sort() : [],
      })
      yield* plainTextChunks(reply)
    }
  }

  ctx.llm.registerAdapter([PROVIDER], new StudioProbeAdapter())
  record({ kind: 'plugin-load', plugin: name, provider: PROVIDER, model: MODEL })
}
