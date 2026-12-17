import type { IncomingMessage, Server } from 'node:http'
import type { Duplex } from 'node:stream'
import WebSocket, { WebSocketServer } from 'ws'
import {
  API_PREFIX,
  EventFrameSchema,
  ResyncFrameSchema,
  WsSubscribeFrameSchema,
} from '../../shared/workbench-contract.ts'
import type { ErrorAction, ErrorCode, Failure } from '../../shared/workbench-contract.ts'
import type { Scope, WorkbenchPort } from '../../shared/workbench-port.ts'
import type { LocalAccess } from './access.ts'

/**
 * WebSocket event channel for one local server instance.
 *
 * One connection carries exactly one subscription:
 *   1. the upgrade must have the exact Host and Origin of this instance
 *   2. the first (and only accepted) frame must be a strict `subscribe` frame
 *   3. the ticket is single use, bound to this conversation and short lived
 *   4. every later frame from the client is a protocol violation
 *
 * D03 never interprets run state. It validates and forwards frames produced
 * by WorkbenchPort.subscribe and stops forwarding as soon as the socket or the
 * subscription goes away.
 */

export const EVENTS_PATH = `${API_PREFIX}/events`
const DEFAULT_SUBSCRIBE_TIMEOUT_MS = 5_000
const DEFAULT_MAX_CONNECTIONS = 16
const DEFAULT_MAX_BUFFERED_BYTES = 1024 * 1024
const DEFAULT_MAX_PAYLOAD_BYTES = 16 * 1024
const CLOSE_GRACE_MS = 1_000
const TERMINATE_GRACE_MS = 50

export interface EventsHubOptions {
  server: Server
  workbench: WorkbenchPort
  scope: Scope
  access: LocalAccess
  /** Exact Host header value accepted on upgrade, e.g. 127.0.0.1:43123 */
  expectedHost: string
  /** Exact Origin header value accepted on upgrade. */
  expectedOrigin: string
  maxConnections?: number
  subscribeTimeoutMs?: number
  maxBufferedBytes?: number
  maxPayloadBytes?: number
}

export interface EventsHubState {
  connections: number
  subscriptions: number
}

export interface EventsHubCloseResult {
  clean: boolean
  forced: boolean
  remainingConnections: number
  remainingSubscriptions: number
}

export interface EventsHub {
  state(): EventsHubState
  close(timeoutMs: number): Promise<EventsHubCloseResult>
}

type ConnectionPhase = 'pending' | 'subscribing' | 'subscribed' | 'closing'

interface Connection {
  ws: WebSocket
  phase: ConnectionPhase
  closed: boolean
  timer: ReturnType<typeof setTimeout> | null
  unsubscribe: (() => void) | null
}

interface RejectDetails {
  status: number
  code: ErrorCode
  message: string
  action: ErrorAction
}

const STATUS_TEXT: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
}

function positiveInteger(value: number | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive integer`)
  }
  return value
}

function rejectUpgrade(socket: Duplex, details: RejectDetails): void {
  if (socket.destroyed) return
  const body = JSON.stringify({ error: { code: details.code, message: details.message, action: details.action } })
  const response = [
    `HTTP/1.1 ${details.status} ${STATUS_TEXT[details.status] ?? 'Error'}`,
    'Content-Type: application/json; charset=utf-8',
    `Content-Length: ${Buffer.byteLength(body)}`,
    'Cache-Control: no-store',
    'X-Content-Type-Options: nosniff',
    'X-Frame-Options: DENY',
    'Referrer-Policy: no-referrer',
    "Content-Security-Policy: default-src 'none'; frame-ancestors 'none'",
    'Connection: close',
    '',
    body,
  ].join('\r\n')
  try {
    socket.end(response)
  } catch {
    socket.destroy()
  }
}

function frameText(data: WebSocket.RawData, isBinary: boolean): string | null {
  if (isBinary) return null
  try {
    if (Array.isArray(data)) return Buffer.concat(data).toString('utf8')
    if (Buffer.isBuffer(data)) return data.toString('utf8')
    if (typeof data === 'string') return data
    return Buffer.from(data as ArrayBuffer).toString('utf8')
  } catch {
    return null
  }
}

function isWorkbenchFailure(error: unknown): error is Failure & { status?: number } {
  if (error === null || typeof error !== 'object') return false
  const value = error as { code?: unknown; message?: unknown; action?: unknown; status?: unknown }
  return (
    typeof value.code === 'string' &&
    typeof value.action === 'string' &&
    typeof value.message === 'string' &&
    (value.status === undefined || typeof value.status === 'number')
  )
}

async function waitFor(predicate: () => boolean, deadlineMs: number): Promise<boolean> {
  while (!predicate()) {
    const remaining = deadlineMs - Date.now()
    if (remaining <= 0) return false
    await new Promise<void>((resolveWait) => {
      setTimeout(resolveWait, Math.min(10, remaining))
    })
  }
  return true
}

export function createEventsHub(options: EventsHubOptions): EventsHub {
  const {
    server,
    workbench,
    scope,
    access,
    expectedHost,
    expectedOrigin,
  } = options
  const maxConnections = positiveInteger(options.maxConnections, DEFAULT_MAX_CONNECTIONS, 'maxConnections')
  const subscribeTimeoutMs = positiveInteger(
    options.subscribeTimeoutMs,
    DEFAULT_SUBSCRIBE_TIMEOUT_MS,
    'subscribeTimeoutMs',
  )
  const maxBufferedBytes = positiveInteger(options.maxBufferedBytes, DEFAULT_MAX_BUFFERED_BYTES, 'maxBufferedBytes')
  const maxPayloadBytes = positiveInteger(options.maxPayloadBytes, DEFAULT_MAX_PAYLOAD_BYTES, 'maxPayloadBytes')

  const wss = new WebSocketServer({
    noServer: true,
    perMessageDeflate: false,
    maxPayload: maxPayloadBytes,
    clientTracking: true,
  })
  wss.on('error', () => {
    // Socket-level failures are reported through the client socket's error/close events.
  })

  const connections = new Set<Connection>()
  let pendingSubscribes = 0
  let closing = false
  let closePromise: Promise<EventsHubCloseResult> | null = null

  function subscriptionCount(): number {
    let count = pendingSubscribes
    for (const connection of connections) {
      if (connection.unsubscribe) count += 1
    }
    return count
  }

  function isStopping(connection: Connection): boolean {
    return connection.closed || connection.phase === 'closing'
  }

  function clearTimer(connection: Connection): void {
    if (connection.timer) {
      clearTimeout(connection.timer)
      connection.timer = null
    }
  }

  function cleanupSubscription(connection: Connection): void {
    const unsubscribe = connection.unsubscribe
    if (!unsubscribe) return
    connection.unsubscribe = null
    try {
      unsubscribe()
    } catch {
      // Unsubscribe failures must not keep the socket or shutdown alive.
    }
  }

  function finishClose(connection: Connection): void {
    if (connection.closed) return
    connection.closed = true
    connection.phase = 'closing'
    clearTimer(connection)
    cleanupSubscription(connection)
    connections.delete(connection)
  }

  /** Policy/protocol close: send a close frame, then make sure the socket is gone. */
  function closeConnection(connection: Connection, code: number, reason: string): void {
    if (connection.phase === 'closing') return
    connection.phase = 'closing'
    clearTimer(connection)
    cleanupSubscription(connection)
    const ws = connection.ws
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close(code, reason)
        // Do not let an unresponsive peer keep the socket alive indefinitely.
        const killer = setTimeout(() => {
          if (!connection.closed) {
            try {
              ws.terminate()
            } catch {
              // already gone
            }
          }
        }, CLOSE_GRACE_MS)
        killer.unref?.()
      } else {
        ws.terminate()
      }
    } catch {
      try {
        ws.terminate()
      } catch {
        // already gone
      }
    }
  }

  /** Slow client: drop the queued frames immediately instead of buffering more. */
  function dropSlowConnection(connection: Connection): void {
    if (connection.phase === 'closing') return
    connection.phase = 'closing'
    clearTimer(connection)
    cleanupSubscription(connection)
    try {
      connection.ws.terminate()
    } catch {
      // already gone
    }
  }

  function emit(connection: Connection, conversationId: string, value: unknown): void {
    if (connection.closed || connection.phase === 'closing' || connection.phase === 'pending') return
    const ws = connection.ws
    if (ws.readyState !== WebSocket.OPEN) {
      cleanupSubscription(connection)
      return
    }

    let payload: string
    if (value !== null && typeof value === 'object' && (value as { type?: unknown }).type === 'resync') {
      const parsed = ResyncFrameSchema.safeParse(value)
      if (!parsed.success) {
        closeConnection(connection, 1011, 'invalid frame')
        return
      }
      payload = JSON.stringify(parsed.data)
    } else {
      const parsed = EventFrameSchema.safeParse(value)
      if (!parsed.success) {
        closeConnection(connection, 1011, 'invalid frame')
        return
      }
      if (parsed.data.conversationId !== conversationId) {
        closeConnection(connection, 1011, 'conversation mismatch')
        return
      }
      payload = JSON.stringify(parsed.data)
    }

    if (ws.bufferedAmount > maxBufferedBytes) {
      dropSlowConnection(connection)
      return
    }
    try {
      ws.send(payload, (error) => {
        if (error) cleanupSubscription(connection)
      })
    } catch {
      cleanupSubscription(connection)
      return
    }
    if (ws.bufferedAmount > maxBufferedBytes) dropSlowConnection(connection)
  }

  function handleSubscribe(connection: Connection, message: string): void {
    let frame: unknown
    try {
      frame = JSON.parse(message)
    } catch {
      closeConnection(connection, 1008, 'policy violation')
      return
    }
    const parsed = WsSubscribeFrameSchema.safeParse(frame)
    if (!parsed.success) {
      closeConnection(connection, 1008, 'policy violation')
      return
    }
    const { ticket, conversationId, afterSeq } = parsed.data
    // Consume only after shape validation; a ticket presented for a different
    // conversation is rejected without being consumed.
    if (!access.consumeEventTicket(ticket, conversationId)) {
      closeConnection(connection, 1008, 'policy violation')
      return
    }
    clearTimer(connection)
    connection.phase = 'subscribing'
    pendingSubscribes += 1
    let settled = false
    const settle = (): void => {
      if (settled) return
      settled = true
      pendingSubscribes -= 1
    }
    let pending: Promise<() => void>
    try {
      pending = Promise.resolve(
        workbench.subscribe(scope, conversationId, afterSeq, (value) => emit(connection, conversationId, value)),
      )
    } catch (error) {
      settle()
      if (isStopping(connection)) return
      closeConnection(connection, isWorkbenchFailure(error) && error.code === 'NOT_FOUND' ? 1008 : 1011, 'subscribe failed')
      return
    }
    pending.then(
      (unsubscribe) => {
        settle()
        if (typeof unsubscribe !== 'function') {
          if (!isStopping(connection)) closeConnection(connection, 1011, 'subscribe failed')
          return
        }
        if (isStopping(connection)) {
          try {
            unsubscribe()
          } catch {
            // ignore
          }
          return
        }
        connection.unsubscribe = unsubscribe
        if (connection.phase === 'subscribing') connection.phase = 'subscribed'
      },
      () => {
        settle()
        if (isStopping(connection)) return
        // NotFound and policy failures close with 1008; unexpected failures with 1011.
        closeConnection(connection, 1008, 'subscribe failed')
      },
    )
  }

  function onConnection(ws: WebSocket): void {
    const connection: Connection = {
      ws,
      phase: 'pending',
      closed: false,
      timer: null,
      unsubscribe: null,
    }
    connections.add(connection)
    connection.timer = setTimeout(() => {
      closeConnection(connection, 1008, 'subscribe timeout')
    }, subscribeTimeoutMs)
    connection.timer.unref?.()

    ws.on('message', (data, isBinary) => {
      if (connection.phase !== 'pending') {
        // Any message after the subscribe frame (including a second subscribe,
        // prompt text or a stop request) is rejected. WS cannot mutate state.
        closeConnection(connection, 1008, 'policy violation')
        return
      }
      const text = frameText(data, isBinary)
      if (text === null) {
        closeConnection(connection, 1008, 'policy violation')
        return
      }
      handleSubscribe(connection, text)
    })
    ws.on('error', () => {
      // 'close' always follows and performs cleanup.
    })
    ws.on('close', () => {
      finishClose(connection)
    })
  }

  function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): void {
    if (closing) {
      rejectUpgrade(socket, {
        status: 503,
        code: 'RUNTIME_FAILED',
        message: '本地服务正在关闭',
        action: 'reconnect',
      })
      return
    }
    const host = req.headers.host
    if (typeof host !== 'string' || host.toLowerCase() !== expectedHost.toLowerCase()) {
      rejectUpgrade(socket, {
        status: 403,
        code: 'ORIGIN_DENIED',
        message: '请求来源未被本地工作台接受',
        action: 'none',
      })
      return
    }
    const origin = req.headers.origin
    if (typeof origin !== 'string' || origin.toLowerCase() !== expectedOrigin.toLowerCase()) {
      rejectUpgrade(socket, {
        status: 403,
        code: 'ORIGIN_DENIED',
        message: '请求来源未被本地工作台接受',
        action: 'none',
      })
      return
    }
    if (req.url === undefined || !req.url.startsWith('/')) {
      rejectUpgrade(socket, { status: 400, code: 'INVALID_INPUT', message: '请求地址无效', action: 'review' })
      return
    }
    let url: URL
    try {
      url = new URL(req.url, expectedOrigin)
    } catch {
      rejectUpgrade(socket, { status: 400, code: 'INVALID_INPUT', message: '请求地址无效', action: 'review' })
      return
    }
    if (url.pathname !== EVENTS_PATH) {
      rejectUpgrade(socket, {
        status: 404,
        code: 'NOT_FOUND',
        message: '未找到对应的本地资源',
        action: 'none',
      })
      return
    }
    if (url.search !== '' || url.hash !== '') {
      rejectUpgrade(socket, {
        status: 400,
        code: 'INVALID_INPUT',
        message: 'WebSocket 地址不接受查询参数',
        action: 'review',
      })
      return
    }
    if (connections.size >= maxConnections) {
      rejectUpgrade(socket, {
        status: 503,
        code: 'RUNTIME_FAILED',
        message: '本地事件连接数已达上限，请稍后重试',
        action: 'reconnect',
      })
      return
    }
    try {
      wss.handleUpgrade(req, socket, head, (ws) => {
        onConnection(ws)
      })
    } catch {
      socket.destroy()
    }
  }

  server.on('upgrade', handleUpgrade)

  function state(): EventsHubState {
    return { connections: connections.size, subscriptions: subscriptionCount() }
  }

  function close(timeoutMs: number): Promise<EventsHubCloseResult> {
    if (closePromise) return closePromise
    closing = true
    closePromise = (async () => {
      const deadlineMs = Date.now() + Math.max(0, timeoutMs)
      for (const connection of [...connections]) {
        clearTimer(connection)
        cleanupSubscription(connection)
        if (connection.phase !== 'closing') connection.phase = 'closing'
        const ws = connection.ws
        try {
          if (ws.readyState === WebSocket.OPEN) ws.close(1001, 'server closing')
          else if (ws.readyState === WebSocket.CONNECTING) ws.terminate()
        } catch {
          try {
            ws.terminate()
          } catch {
            // already gone
          }
        }
      }
      let forced = false
      let drained = await waitFor(() => connections.size === 0, deadlineMs)
      if (!drained || connections.size > 0) {
        forced = true
        for (const connection of [...connections]) {
          try {
            connection.ws.terminate()
          } catch {
            // already gone
          }
        }
        drained = await waitFor(() => connections.size === 0, Date.now() + TERMINATE_GRACE_MS)
      }
      try {
        wss.close()
      } catch {
        // ignore
      }
      const remainingConnections = connections.size
      const remainingSubscriptions = subscriptionCount()
      return {
        clean: !forced && drained && remainingConnections === 0 && remainingSubscriptions === 0,
        forced,
        remainingConnections,
        remainingSubscriptions,
      }
    })()
    return closePromise
  }

  return { state, close }
}
