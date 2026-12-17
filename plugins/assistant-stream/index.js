/**
 * Read-only Cordis observer for the workbench runtime.
 *
 * The official DSH SDK launches this profile as a child process. This plugin
 * listens only to the process-local `agent/assistant-stream` event and sends
 * normalized text-delta fragments to the workbench-owned loopback bridge named
 * by the environment. It never writes to stdout (stdout belongs to JSON-RPC),
 * never registers tools/services, never mutates agents, and never forwards
 * reasoning, tool arguments, replay state, or raw provider events.
 */
import { connect } from 'node:net'

/** Stable Cordis plugin name. */
export const name = 'workbench-assistant-stream'

export const STREAM_URL_ENV = 'WORKBENCH_ASSISTANT_STREAM_URL'
export const STREAM_TOKEN_ENV = 'WORKBENCH_ASSISTANT_STREAM_TOKEN'
const PROTOCOL_VERSION = 1
const MIN_TOKEN_LENGTH = 32
const MAX_TOKEN_LENGTH = 256
const MAX_PENDING_WRITE_BYTES = 512 * 1024
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost'])

/**
 * Parse and validate the loopback endpoint and temporary token from env.
 * Returns null when the workbench did not configure the bridge for this launch.
 */
export function readEndpoint(env = process.env) {
  const rawUrl = typeof env?.[STREAM_URL_ENV] === 'string' ? env[STREAM_URL_ENV].trim() : ''
  const token = typeof env?.[STREAM_TOKEN_ENV] === 'string' ? env[STREAM_TOKEN_ENV].trim() : ''
  if (rawUrl.length === 0 || token.length < MIN_TOKEN_LENGTH || token.length > MAX_TOKEN_LENGTH) return null
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    return null
  }
  if (url.protocol !== 'tcp:') return null
  const rawHost = url.hostname
  const host = rawHost === '[::1]' ? '::1' : rawHost === 'localhost' ? '127.0.0.1' : rawHost
  if (!LOOPBACK_HOSTS.has(host)) return null
  const port = Number(url.port)
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null
  return { host, port, token }
}

export function buildHello(token) {
  return { v: PROTOCOL_VERSION, type: 'hello', token }
}

function isNonNegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0
}

function idOf(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : undefined
}

/**
 * Convert one trusted in-process frame into the minimal wire message.
 * Returns null for every non-text frame: reasoning, tool-call, block, usage,
 * finish/replay and raw chunks are never serialized.
 */
export function buildWireFrame(agent, frame) {
  if (!agent || typeof agent !== 'object' || !frame || typeof frame !== 'object') return null
  const sessionId = idOf(agent.session?.id)
  const agentId = idOf(agent.id)
  const attemptId = idOf(frame.attemptId)
  if (sessionId === undefined || agentId === undefined || attemptId === undefined) return null
  if (!isNonNegativeInteger(frame.revision)) return null

  if (frame.type === 'start') {
    if (!isNonNegativeInteger(frame.turn) || !isNonNegativeInteger(frame.step)) return null
    return {
      v: PROTOCOL_VERSION,
      type: 'start',
      sessionId,
      agentId,
      attemptId,
      revision: frame.revision,
      turn: frame.turn,
      step: frame.step,
    }
  }

  if (frame.type === 'chunk') {
    if (!isNonNegativeInteger(frame.index)) return null
    const chunk = frame.chunk
    if (!chunk || typeof chunk !== 'object' || chunk.type !== 'text-delta') return null
    if (typeof chunk.text !== 'string' || chunk.text.length === 0) return null
    return {
      v: PROTOCOL_VERSION,
      type: 'chunk',
      sessionId,
      agentId,
      attemptId,
      revision: frame.revision,
      index: frame.index,
      text: chunk.text,
    }
  }

  if (frame.type === 'end') {
    if (!isNonNegativeInteger(frame.index)) return null
    const outcome = frame.outcome
    let normalized
    if (outcome && typeof outcome === 'object' && outcome.kind === 'abandoned') {
      normalized = { kind: 'abandoned' }
    } else if (
      outcome &&
      typeof outcome === 'object' &&
      outcome.kind === 'committed' &&
      (outcome.eventType === 'assistant/message' || outcome.eventType === 'assistant/attempt')
    ) {
      normalized = { kind: 'committed', eventType: outcome.eventType }
    } else {
      return null
    }
    return {
      v: PROTOCOL_VERSION,
      type: 'end',
      sessionId,
      agentId,
      attemptId,
      revision: frame.revision,
      index: frame.index,
      outcome: normalized,
    }
  }

  return null
}

/**
 * Mount the observer. Without workbench bridge environment variables this is a
 * silent no-op, so loading the patch in another profile cannot affect it.
 */
export function apply(ctx) {
  const endpoint = readEndpoint()
  if (endpoint === null) return

  let socket
  try {
    socket = connect({ host: endpoint.host, port: endpoint.port })
  } catch {
    return
  }
  socket.setNoDelay(true)

  let connected = false
  let usable = true
  const writeRaw = (message) => {
    if (!usable || socket.destroyed || !socket.writable) return
    let line
    try {
      line = `${JSON.stringify(message)}\n`
    } catch {
      return
    }
    if (socket.writableLength + line.length > MAX_PENDING_WRITE_BYTES) {
      usable = false
      try {
        socket.destroy()
      } catch {}
      return
    }
    try {
      socket.write(line)
    } catch {
      usable = false
      try {
        socket.destroy()
      } catch {}
    }
  }
  const send = (message) => {
    if (connected && usable) writeRaw(message)
  }

  socket.on('connect', () => {
    connected = true
    writeRaw(buildHello(endpoint.token))
  })
  socket.on('error', () => {
    usable = false
  })
  socket.on('close', () => {
    usable = false
    connected = false
  })

  const disposeListener = ctx.on(
    'agent/assistant-stream',
    ({ agent, frame }) => {
      try {
        const message = buildWireFrame(agent, frame)
        if (message !== null) send(message)
      } catch {
        // A read-only observer must never disturb the agent or runtime.
      }
    },
    { global: true },
  )

  if (typeof ctx.effect === 'function') {
    ctx.effect(
      () => () => {
        usable = false
        connected = false
        try {
          disposeListener?.()
        } catch {}
        try {
          socket.destroy()
        } catch {}
      },
      'workbench-assistant-stream: loopback socket',
    )
  }
}
