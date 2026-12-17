/**
 * Workbench-owned loopback bridge and projector for the read-only assistant
 * stream observer plugin (`plugins/assistant-stream/`).
 *
 * The bridge listens only on 127.0.0.1 with a fresh per-harness temporary
 * token, never uses stdout, and accepts only normalized text-delta events for
 * the bound root session/agent. The projector orders and de-duplicates by
 * `attemptId + revision + index`; any lost connection or protocol gap degrades
 * to the authoritative SDK `RunResult` instead of inventing text.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer, type Server, type Socket } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RuntimeDelta } from '../../shared/runtime-port.ts'

export const ASSISTANT_STREAM_URL_ENV = 'WORKBENCH_ASSISTANT_STREAM_URL'
export const ASSISTANT_STREAM_TOKEN_ENV = 'WORKBENCH_ASSISTANT_STREAM_TOKEN'
export const ASSISTANT_STREAM_PROTOCOL_VERSION = 1
export const ASSISTANT_STREAM_PATCH_RELATIVE = join('plugins', 'assistant-stream', 'cordis.patch.yml')

const LOOPBACK_HOST = '127.0.0.1'
const MAX_HELLO_LINE = 4 * 1024
const MAX_EVENT_LINE = 512 * 1024
const MAX_TEXT_LENGTH = 256 * 1024
const MAX_ID_LENGTH = 200

export type AssistantStreamEndOutcome =
  | { kind: 'committed'; eventType: 'assistant/message' | 'assistant/attempt' }
  | { kind: 'abandoned' }

export type AssistantStreamWireEvent =
  | {
      type: 'start'
      sessionId: string
      agentId: string
      attemptId: string
      revision: number
      turn: number
      step: number
    }
  | {
      type: 'chunk'
      sessionId: string
      agentId: string
      attemptId: string
      revision: number
      index: number
      text: string
    }
  | {
      type: 'end'
      sessionId: string
      agentId: string
      attemptId: string
      revision: number
      index: number
      outcome: AssistantStreamEndOutcome
    }

export type AssistantStreamProtocolError =
  | 'invalid_hello'
  | 'unauthorized'
  | 'oversized'
  | 'malformed'

export interface AssistantStreamBridgeCallbacks {
  onEvent?: (event: AssistantStreamWireEvent) => void
  onAuthenticated?: () => void
  onDisconnect?: () => void
  onProtocolError?: (reason: AssistantStreamProtocolError) => void
}

export interface AssistantStreamBridge {
  readonly url: string
  readonly token: string
  readonly authenticated: boolean
  readonly closed: boolean
  close(): Promise<void>
}

function searchUpForPatch(startDir: string, maxDepth: number): string | undefined {
  let directory = resolve(startDir)
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const candidate = join(directory, ASSISTANT_STREAM_PATCH_RELATIVE)
    if (existsSync(candidate)) return candidate
    const parent = dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  return undefined
}

/**
 * Locate the project-owned Cordis patch from source, compiled output, or the
 * process working directory. Missing patch means the adapter stays in final mode.
 */
export function findAssistantStreamPatch(
  moduleDir: string = dirname(fileURLToPath(import.meta.url)),
  cwd: string = process.cwd(),
): string | undefined {
  return searchUpForPatch(moduleDir, 12) ?? searchUpForPatch(cwd, 6)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function boundedId(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_ID_LENGTH ? value : undefined
}

function nonNegativeInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

/** Parse and strictly normalize one framed event, dropping unknown fields. */
export function parseAssistantStreamEvent(value: unknown): AssistantStreamWireEvent | null {
  if (!isRecord(value)) return null
  if (value.v !== ASSISTANT_STREAM_PROTOCOL_VERSION) return null
  const sessionId = boundedId(value.sessionId)
  const agentId = boundedId(value.agentId)
  const attemptId = boundedId(value.attemptId)
  const revision = nonNegativeInteger(value.revision)
  if (
    sessionId === undefined ||
    agentId === undefined ||
    attemptId === undefined ||
    revision === undefined
  ) {
    return null
  }

  if (value.type === 'start') {
    const turn = nonNegativeInteger(value.turn)
    const step = nonNegativeInteger(value.step)
    if (turn === undefined || step === undefined) return null
    return { type: 'start', sessionId, agentId, attemptId, revision, turn, step }
  }
  if (value.type === 'chunk') {
    const index = nonNegativeInteger(value.index)
    if (index === undefined) return null
    if (typeof value.text !== 'string' || value.text.length > MAX_TEXT_LENGTH) return null
    return { type: 'chunk', sessionId, agentId, attemptId, revision, index, text: value.text }
  }
  if (value.type === 'end') {
    const index = nonNegativeInteger(value.index)
    if (index === undefined) return null
    const outcome = value.outcome
    if (!isRecord(outcome)) return null
    if (outcome.kind === 'abandoned') {
      return { type: 'end', sessionId, agentId, attemptId, revision, index, outcome: { kind: 'abandoned' } }
    }
    if (
      outcome.kind === 'committed' &&
      (outcome.eventType === 'assistant/message' || outcome.eventType === 'assistant/attempt')
    ) {
      return {
        type: 'end',
        sessionId,
        agentId,
        attemptId,
        revision,
        index,
        outcome: { kind: 'committed', eventType: outcome.eventType },
      }
    }
    return null
  }
  return null
}

/** Return the token from a valid hello line, or undefined for any malformed hello. */
export function readHelloToken(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined
  if (value.v !== ASSISTANT_STREAM_PROTOCOL_VERSION || value.type !== 'hello') return undefined
  return typeof value.token === 'string' && value.token.length > 0 && value.token.length <= 1024
    ? value.token
    : undefined
}

export function tokensMatch(provided: unknown, expected: string): boolean {
  if (typeof provided !== 'string') return false
  const actual = Buffer.from(provided, 'utf8')
  const wanted = Buffer.from(expected, 'utf8')
  if (actual.length !== wanted.length) {
    // Keep a fixed-cost comparison on the expected value even for wrong lengths.
    timingSafeEqual(wanted, wanted)
    return false
  }
  return timingSafeEqual(actual, wanted)
}

/**
 * Start a loopback bridge. The server is listening before this resolves, so the
 * returned URL/token can be placed in the child environment immediately.
 */
export async function createAssistantStreamBridge(
  callbacks: AssistantStreamBridgeCallbacks = {},
): Promise<AssistantStreamBridge> {
  const token = randomBytes(32).toString('hex')
  const sockets = new Set<Socket>()
  let authenticated = false
  let authenticatedSocket: Socket | undefined
  let closed = false
  let closePromise: Promise<void> | undefined
  let server: Server

  try {
    server = createServer()
  } catch (error) {
    throw error
  }

  await new Promise<void>((resolveListening, rejectListening) => {
    const onError = (error: Error): void => {
      server.off('listening', onListening)
      rejectListening(error)
    }
    const onListening = (): void => {
      server.off('error', onError)
      resolveListening()
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(0, LOOPBACK_HOST)
  })

  const address = server.address()
  const port = typeof address === 'object' && address !== null ? address.port : 0
  if (!Number.isInteger(port) || port <= 0) {
    await new Promise<void>((resolveClose) => server.close(() => resolveClose()))
    throw new Error('assistant stream bridge did not obtain a loopback port')
  }
  const url = `tcp://${LOOPBACK_HOST}:${port}`

  const protocolError = (reason: AssistantStreamProtocolError): void => {
    try {
      callbacks.onProtocolError?.(reason)
    } catch {
      // Diagnostics must never affect transport behavior.
    }
  }

  server.on('connection', (socket: Socket) => {
    if (closed) {
      socket.destroy()
      return
    }
    sockets.add(socket)
    socket.setNoDelay(true)
    socket.setEncoding('utf8')
    socket.setTimeout(5_000, () => {
      if (!authed) socket.destroy()
    })

    let authed = false
    let buffer = ''
    let failed = false

    const fail = (reason: AssistantStreamProtocolError): void => {
      if (failed) return
      failed = true
      protocolError(reason)
      socket.destroy()
    }

    socket.on('data', (chunk: string | Buffer) => {
      if (failed || socket.destroyed) return
      buffer += typeof chunk === 'string' ? chunk : chunk.toString('utf8')
      for (;;) {
        const newline = buffer.indexOf('\n')
        if (newline < 0) {
          const limit = authed ? MAX_EVENT_LINE : MAX_HELLO_LINE
          if (buffer.length > limit) fail('oversized')
          return
        }
        const rawLine = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        if (!authed && rawLine.length > MAX_HELLO_LINE) {
          fail('oversized')
          return
        }
        if (authed && rawLine.length > MAX_EVENT_LINE) {
          fail('oversized')
          return
        }
        const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine

        if (!authed) {
          let hello: unknown
          try {
            hello = JSON.parse(line)
          } catch {
            fail('invalid_hello')
            return
          }
          const provided = readHelloToken(hello)
          if (provided === undefined) {
            fail('invalid_hello')
            return
          }
          if (!tokensMatch(provided, token)) {
            fail('unauthorized')
            return
          }
          if (authenticated) {
            fail('unauthorized')
            return
          }
          authed = true
          authenticated = true
          authenticatedSocket = socket
          socket.setTimeout(0)
          for (const other of sockets) {
            if (other !== socket) {
              try {
                other.destroy()
              } catch {
                // Best-effort rejection of pending unauthenticated sockets.
              }
            }
          }
          try {
            callbacks.onAuthenticated?.()
          } catch {
            // Diagnostics must never affect transport behavior.
          }
          continue
        }

        if (line.length === 0) continue
        let parsed: unknown
        try {
          parsed = JSON.parse(line)
        } catch {
          fail('malformed')
          return
        }
        const event = parseAssistantStreamEvent(parsed)
        if (event === null) {
          fail('malformed')
          return
        }
        try {
          callbacks.onEvent?.(event)
        } catch {
          // The consumer cannot break bridge framing.
        }
      }
    })

    socket.on('error', () => {
      // 'close' below is the single cleanup edge.
    })
    socket.on('close', () => {
      sockets.delete(socket)
      if (authed) {
        authed = false
        if (authenticatedSocket === socket) {
          authenticatedSocket = undefined
          authenticated = false
        }
        if (!closed) {
          try {
            callbacks.onDisconnect?.()
          } catch {
            // Diagnostics must never affect transport behavior.
          }
        }
      }
    })
  })

  server.on('error', () => {
    if (closed) return
    const wasAuthenticated = authenticated
    authenticated = false
    authenticatedSocket = undefined
    for (const socket of sockets) {
      try {
        socket.destroy()
      } catch {
        // Best effort.
      }
    }
    if (wasAuthenticated) {
      try {
        callbacks.onDisconnect?.()
      } catch {
        // Diagnostics must never affect transport behavior.
      }
    }
  })

  const close = (): Promise<void> => {
    if (closePromise !== undefined) return closePromise
    closePromise = (async () => {
      closed = true
      authenticated = false
      authenticatedSocket = undefined
      for (const socket of sockets) {
        try {
          socket.destroy()
        } catch {
          // Best effort.
        }
      }
      await new Promise<void>((resolveClose) => {
        try {
          server.close(() => resolveClose())
        } catch {
          resolveClose()
        }
      })
    })()
    return closePromise
  }

  return {
    url,
    token,
    get authenticated() {
      return authenticated
    },
    get closed() {
      return closed
    },
    close,
  }
}

export interface AssistantStreamProjectorOptions {
  /** Bound root native session; the root agent id is the same SessionId. */
  nativeSessionId: string
  onDelta: (delta: RuntimeDelta) => void
  maxReorderBuffer?: number
  onDegrade?: () => void
}

export interface AssistantStreamProjector {
  accept(event: AssistantStreamWireEvent): void
  disconnect(): void
  finish(): void
  readonly degraded: boolean
}

/**
 * Project normalized events into append/replace deltas for one active run.
 * Only chunks accepted by the bridge are ever turned into `append`; terminal
 * outcomes only either keep the preview or clear it with `replace: ''`.
 */
export function createAssistantStreamProjector(options: AssistantStreamProjectorOptions): AssistantStreamProjector {
  const rootId = options.nativeSessionId
  const maxBuffer = options.maxReorderBuffer ?? 128
  const buffered = new Map<number, string>()
  let activeAttempt: string | undefined
  let activeRevision = -1
  let nextIndex = 0
  let emitted = false
  let degraded = false
  let finished = false

  const emit = (delta: RuntimeDelta): void => {
    try {
      options.onDelta(delta)
    } catch {
      // The consumer cannot break projector state.
    }
  }
  const clearPreview = (): void => {
    if (!emitted) return
    emitted = false
    emit({ kind: 'replace', text: '' })
  }
  const degrade = (): void => {
    if (degraded) return
    clearPreview()
    buffered.clear()
    activeAttempt = undefined
    activeRevision = -1
    nextIndex = 0
    degraded = true
    try {
      options.onDegrade?.()
    } catch {
      // Diagnostics must never affect projection.
    }
  }
  const flushBuffered = (): void => {
    while (buffered.has(nextIndex)) {
      const text = buffered.get(nextIndex) ?? ''
      buffered.delete(nextIndex)
      nextIndex += 1
      if (text.length > 0) {
        emitted = true
        emit({ kind: 'append', text })
      }
    }
  }

  function accept(event: AssistantStreamWireEvent): void {
    if (finished || degraded) return
    // Only the bound root agent/session may contribute live text. Subagent and
    // unrelated session frames are ignored without affecting the preview.
    if (event.sessionId !== rootId || event.agentId !== rootId) return

    if (event.type === 'start') {
      if (activeAttempt !== undefined && activeAttempt === event.attemptId && activeRevision === event.revision) return
      if (activeAttempt !== undefined) clearPreview()
      activeAttempt = event.attemptId
      activeRevision = event.revision
      nextIndex = 0
      buffered.clear()
      return
    }

    if (event.type === 'chunk') {
      if (activeAttempt === undefined || event.attemptId !== activeAttempt || event.revision !== activeRevision) return
      if (event.index < nextIndex) return
      if (buffered.has(event.index)) return
      if (event.index - nextIndex > maxBuffer) {
        degrade()
        return
      }
      if (event.index === nextIndex) {
        if (event.text.length > 0) {
          emitted = true
          emit({ kind: 'append', text: event.text })
        }
        nextIndex += 1
        flushBuffered()
      } else {
        buffered.set(event.index, event.text)
        if (buffered.size > maxBuffer) degrade()
      }
      return
    }

    if (event.type === 'end') {
      if (activeAttempt === undefined || event.attemptId !== activeAttempt || event.revision !== activeRevision) return
      activeAttempt = undefined
      activeRevision = -1
      nextIndex = 0
      buffered.clear()
      if (event.outcome.kind === 'abandoned' || event.outcome.eventType === 'assistant/attempt') {
        // Discard the temporary segment. A failed/retried attempt must not leave
        // partial prose in the answer; the SDK RunResult remains authoritative.
        emitted = false
        emit({ kind: 'replace', text: '' })
      }
    }
  }

  function disconnect(): void {
    if (finished || degraded) return
    clearPreview()
    buffered.clear()
    activeAttempt = undefined
    activeRevision = -1
    nextIndex = 0
    degraded = true
  }

  function finish(): void {
    finished = true
    buffered.clear()
    activeAttempt = undefined
    activeRevision = -1
    emitted = false
  }

  return {
    accept,
    disconnect,
    finish,
    get degraded() {
      return degraded
    },
  }
}
