import {
  EventFrameSchema,
  ResyncFrameSchema,
  type EventFrame,
  type EventTicketResponse,
  type Failure,
} from '../../../shared/workbench-contract.ts'
import type { WebSocketLike } from './client.ts'
import { fallbackFailure, toFailure } from './errors.ts'

export type ConnectionPhase =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'offline'
  | 'auth-required'

export interface ConnectionState {
  phase: ConnectionPhase
  attempt: number
  nextRetryMs: number | null
  failure: Failure | null
  conversationId: string | null
}

export const IDLE_CONNECTION: ConnectionState = {
  phase: 'idle',
  attempt: 0,
  nextRetryMs: null,
  failure: null,
  conversationId: null,
}

export const RECONNECT_BACKOFF_MS = [500, 1_000, 2_000, 4_000, 8_000] as const

export interface TimerApi {
  setTimeout(callback: () => void, ms: number): unknown
  clearTimeout(handle: unknown): void
}

export const defaultTimers: TimerApi = {
  setTimeout: (callback, ms) => globalThis.setTimeout(callback, ms),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof globalThis.setTimeout>),
}

/** 订阅器只需要换票、取同源 WS 地址和创建 socket；便于测试替身。 */
export interface EventsChannel {
  createEventTicket(conversationId: string, signal?: AbortSignal): Promise<EventTicketResponse>
  getEventsUrl(): string | null
  openWebSocket(url: string): WebSocketLike
}

export interface EventsSubscriberHandlers {
  onFrame(frame: EventFrame): 'ok' | 'resync'
  onResync(): void
  onConnectionChange(state: ConnectionState): void
}

function connectionFailure(): Failure {
  return { ...fallbackFailure('RUNTIME_FAILED'), action: 'reconnect' }
}

/**
 * 单会话事件订阅器：先 HTTP 换一次性票，连上同源 WS 后发 subscribe 首帧。
 * WS 消息只接受 EventFrame 或 `{type:'resync'}`，拒绝其它控制帧。
 * 断线按 0.5/1/2/4/8 秒退避重连；连续失败转 offline，仅由用户手动重连。
 */
export class LocalEventsSubscriber {
  private readonly channel: EventsChannel
  private readonly handlers: EventsSubscriberHandlers
  private readonly timers: TimerApi
  private epoch = 0
  private socket: WebSocketLike | null = null
  private timer: unknown = null
  private ticketController: AbortController | null = null
  private cursor = 0
  private conversationId: string | null = null
  private attempt = 0
  private closed = true

  constructor(
    channel: EventsChannel,
    handlers: EventsSubscriberHandlers,
    timers: TimerApi = defaultTimers,
  ) {
    this.channel = channel
    this.handlers = handlers
    this.timers = timers
  }

  getCursor(): number {
    return this.cursor
  }

  getConversationId(): string | null {
    return this.conversationId
  }

  /** 关闭旧连接并从 afterSeq 重新订阅（换会话或 resync 后调用）。 */
  subscribe(conversationId: string, afterSeq: number): void {
    this.halt(false)
    this.epoch += 1
    this.conversationId = conversationId
    this.cursor = afterSeq
    this.attempt = 0
    this.closed = false
    const epoch = this.epoch
    this.emitConnection({
      phase: 'connecting',
      attempt: 0,
      nextRetryMs: null,
      failure: null,
      conversationId,
    })
    void this.connect(epoch)
  }

  /** 关闭订阅并清理计时器/换票请求；不改变服务端轮次。 */
  close(): void {
    this.halt(true)
  }

  /** 用户显式点击“重新连接”：重置退避次数，沿用当前游标重新换票连接。 */
  manualReconnect(): void {
    if (!this.conversationId) return
    this.halt(false)
    this.epoch += 1
    this.attempt = 0
    this.closed = false
    const epoch = this.epoch
    this.emitConnection({
      phase: 'connecting',
      attempt: 0,
      nextRetryMs: null,
      failure: null,
      conversationId: this.conversationId,
    })
    void this.connect(epoch)
  }

  private halt(emitIdle: boolean): void {
    this.closed = true
    this.epoch += 1
    if (this.timer !== null) {
      this.timers.clearTimeout(this.timer)
      this.timer = null
    }
    this.ticketController?.abort()
    this.ticketController = null
    const socket = this.socket
    this.socket = null
    if (socket) this.detachAndClose(socket)
    if (emitIdle) {
      this.emitConnection({ ...IDLE_CONNECTION })
    }
  }

  private detachAndClose(socket: WebSocketLike): void {
    socket.onopen = null
    socket.onmessage = null
    socket.onclose = null
    socket.onerror = null
    try {
      socket.close(1000)
    } catch {
      // 已关闭的 socket 再次 close 可能抛错，忽略即可。
    }
  }

  private emitConnection(state: ConnectionState): void {
    this.handlers.onConnectionChange(state)
  }

  private async connect(epoch: number): Promise<void> {
    if (this.closed || epoch !== this.epoch || !this.conversationId) return
    const conversationId = this.conversationId
    this.ticketController = new AbortController()
    const ticketSignal = this.ticketController.signal
    let ticket: EventTicketResponse
    try {
      ticket = await this.channel.createEventTicket(conversationId, ticketSignal)
    } catch (error) {
      if (this.closed || epoch !== this.epoch || ticketSignal.aborted) return
      this.ticketController = null
      const failure = toFailure(error)
      if (failure.code === 'LOCAL_AUTH_REQUIRED' || failure.code === 'ORIGIN_DENIED') {
        this.emitConnection({
          phase: 'auth-required',
          attempt: 0,
          nextRetryMs: null,
          failure,
          conversationId,
        })
        return
      }
      this.scheduleRetry(epoch, failure)
      return
    }
    if (this.closed || epoch !== this.epoch) return
    this.ticketController = null

    let url: string | null = null
    try {
      url = this.channel.getEventsUrl()
    } catch {
      url = null
    }
    if (!url) {
      this.scheduleRetry(epoch, {
        ...connectionFailure(),
        message: '无法确定本地实时连接地址。',
      })
      return
    }

    let socket: WebSocketLike
    try {
      socket = this.channel.openWebSocket(url)
    } catch {
      this.scheduleRetry(epoch, {
        ...connectionFailure(),
        message: '无法建立本地实时连接。',
      })
      return
    }
    this.socket = socket
    let opened = false

    socket.onopen = () => {
      if (this.closed || epoch !== this.epoch || this.socket !== socket) return
      opened = true
      this.attempt = 0
      this.emitConnection({
        phase: 'live',
        attempt: 0,
        nextRetryMs: null,
        failure: null,
        conversationId,
      })
      try {
        socket.send(
          JSON.stringify({
            type: 'subscribe',
            ticket: ticket.ticket,
            conversationId,
            afterSeq: this.cursor,
          }),
        )
      } catch {
        this.dropSocketAndRetry(epoch, socket, {
          ...connectionFailure(),
          message: '无法发送实时订阅请求。',
        })
      }
    }

    socket.onmessage = (event) => {
      if (!opened || this.closed || epoch !== this.epoch || this.socket !== socket) return
      this.handleMessage(epoch, event.data)
    }

    socket.onerror = () => {
      this.dropSocketAndRetry(epoch, socket, {
        ...connectionFailure(),
        message: '本地实时连接出现错误。',
      })
    }

    socket.onclose = () => {
      this.dropSocketAndRetry(epoch, socket, {
        ...connectionFailure(),
        message: '本地实时连接已断开。',
      })
    }
  }

  private handleMessage(epoch: number, data: unknown): void {
    if (typeof data !== 'string') {
      this.triggerResync(epoch)
      return
    }
    let parsedJson: unknown
    try {
      parsedJson = JSON.parse(data)
    } catch {
      this.triggerResync(epoch)
      return
    }
    const resync = ResyncFrameSchema.safeParse(parsedJson)
    if (resync.success) {
      this.triggerResync(epoch)
      return
    }
    const parsedFrame = EventFrameSchema.safeParse(parsedJson)
    if (!parsedFrame.success) {
      this.triggerResync(epoch)
      return
    }
    const frame = parsedFrame.data
    if (frame.conversationId !== this.conversationId) return
    if (frame.seq <= this.cursor) return
    if (frame.seq !== this.cursor + 1) {
      this.triggerResync(epoch)
      return
    }
    this.cursor = frame.seq
    let result: 'ok' | 'resync' = 'ok'
    try {
      result = this.handlers.onFrame(frame)
    } catch {
      result = 'resync'
    }
    if (result === 'resync') this.triggerResync(epoch)
  }

  private triggerResync(epoch: number): void {
    if (this.closed || epoch !== this.epoch) return
    const conversationId = this.conversationId
    this.epoch += 1
    this.clearTimer()
    this.ticketController?.abort()
    this.ticketController = null
    const socket = this.socket
    this.socket = null
    if (socket) this.detachAndClose(socket)
    this.emitConnection({
      phase: 'connecting',
      attempt: this.attempt,
      nextRetryMs: null,
      failure: null,
      conversationId,
    })
    this.handlers.onResync()
  }

  private dropSocketAndRetry(epoch: number, socket: WebSocketLike, failure: Failure): void {
    if (this.closed || epoch !== this.epoch || this.socket !== socket) return
    this.socket = null
    this.detachAndClose(socket)
    this.scheduleRetry(epoch, failure)
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      this.timers.clearTimeout(this.timer)
      this.timer = null
    }
  }

  private scheduleRetry(epoch: number, failure: Failure): void {
    if (this.closed || epoch !== this.epoch) return
    const conversationId = this.conversationId
    if (this.attempt >= RECONNECT_BACKOFF_MS.length) {
      this.emitConnection({
        phase: 'offline',
        attempt: this.attempt,
        nextRetryMs: null,
        failure: {
          ...connectionFailure(),
          message: '与本地服务的实时连接已中断，自动重连已停止，请手动重新连接。',
        },
        conversationId,
      })
      return
    }
    const delay = RECONNECT_BACKOFF_MS[this.attempt]
    this.attempt += 1
    this.emitConnection({
      phase: 'reconnecting',
      attempt: this.attempt,
      nextRetryMs: delay,
      failure,
      conversationId,
    })
    this.timer = this.timers.setTimeout(() => {
      this.timer = null
      if (!this.closed && epoch === this.epoch) void this.connect(epoch)
    }, delay)
  }
}
