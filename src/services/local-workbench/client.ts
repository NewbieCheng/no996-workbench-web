import { z, type ZodType } from 'zod'
import {
  BootstrapRequestSchema,
  BootstrapResponseSchema,
  CreateConversationRequestSchema,
  CreateConversationResultSchema,
  ErrorBodySchema,
  EventTicketRequestSchema,
  EventTicketResponseSchema,
  MAX_INPUT_CODE_POINTS,
  ReceiptSchema,
  SnapshotSchema,
  StatusSchema,
  TurnRequestSchema,
  type BootstrapResponse,
  type CreateConversationResult,
  type EventTicketResponse,
  type Failure,
  type Receipt,
  type Snapshot,
  type Status,
  type TurnRequest,
} from '../../../shared/workbench-contract.ts'
import { LocalApiError, fallbackFailure, type LocalApiErrorOptions } from './errors.ts'
import { readBootstrapFragment } from './fragment.ts'
import {
  ConversationArchiveRequestSchema,
  ConversationListRequestSchema,
  ConversationListResponseSchema,
  ConversationMutationResponseSchema,
  ConversationRenameRequestSchema,
  ConversationSelectRequestSchema,
  ConversationTranscriptRequestSchema,
  ConversationTranscriptResponseSchema,
  type ConversationListRequest,
  type ConversationListResponse,
  type ConversationMutationResponse,
  type ConversationTranscriptRequest,
  type ConversationTranscriptResponse,
} from '../../../shared/conversation-contract.ts'

export interface FetchLike {
  (input: string, init?: RequestInit): Promise<Response>
}

/** 只依赖浏览器 WebSocket 的最小事件接口，便于用假实现测试。 */
export interface WebSocketLike {
  readonly readyState?: number
  onopen: ((event: unknown) => void) | null
  onmessage: ((event: { data: unknown }) => void) | null
  onclose: ((event: unknown) => void) | null
  onerror: ((event: unknown) => void) | null
  send(data: string): void
  close(code?: number, reason?: string): void
}

export interface LocationLike {
  hash: string
  pathname: string
  search: string
  href: string
}

export interface HistoryLike {
  replaceState(data: unknown, unused: string, url?: string | URL | null): void
}

export interface LocalWorkbenchClientOptions {
  fetch?: FetchLike
  createWebSocket?: (url: string) => WebSocketLike
  location?: LocationLike | null
  history?: HistoryLike | null
  /** 默认为同源相对路径 `/local/v1`，不写死主机、端口或代理。 */
  apiBase?: string
  requestTimeoutMs?: number
  bootstrapTimeoutMs?: number
}

interface RequestOptions {
  method: 'GET' | 'POST'
  path: string
  body?: unknown
  auth?: boolean
  signal?: AbortSignal
  timeoutMs?: number
}

function codepointLength(value: string): number {
  return Array.from(value).length
}

function failureForHttpStatus(status: number): Failure {
  switch (status) {
    case 400:
    case 405:
      return fallbackFailure('INVALID_INPUT')
    case 401:
      return fallbackFailure('LOCAL_AUTH_REQUIRED')
    case 403:
      return fallbackFailure('ORIGIN_DENIED')
    case 404:
      return fallbackFailure('NOT_FOUND')
    case 409:
      return { ...fallbackFailure('REQUEST_CONFLICT'), action: 'wait' }
    case 413:
      return fallbackFailure('INPUT_TOO_LARGE')
    case 429:
      return { ...fallbackFailure('RATE_LIMITED'), action: 'wait' }
    case 503:
      return { ...fallbackFailure('RUNTIME_FAILED'), action: 'reconnect' }
    default:
      return { ...fallbackFailure('INTERNAL_ERROR'), action: 'reconnect' }
  }
}

function localInputFailure(body: unknown): LocalApiError {
  if (
    body !== null &&
    typeof body === 'object' &&
    typeof (body as { text?: unknown }).text === 'string' &&
    codepointLength((body as { text: string }).text) > MAX_INPUT_CODE_POINTS
  ) {
    return new LocalApiError(
      { ...fallbackFailure('INPUT_TOO_LARGE'), message: `输入超过 ${MAX_INPUT_CODE_POINTS} 个字符的上限，请缩短后再发送。` },
      { kind: 'local' },
    )
  }
  return new LocalApiError(fallbackFailure('INVALID_INPUT'), { kind: 'local' })
}

/**
 * 同源本地工作台客户端。
 * - 只请求相对 `/local/v1`；授权令牌只保存在当前页面实例内存；
 * - 不接受模型、Key、cwd、tools 等控制字段（调用方只能传契约里的业务参数）；
 * - 所有响应按 shared/workbench-contract.ts 严格校验，不把原始异常透出给界面。
 */
export class LocalWorkbenchClient {
  private readonly options: LocalWorkbenchClientOptions
  private readonly fetchImpl: FetchLike
  private readonly apiBase: string
  private readonly requestTimeoutMs: number
  private readonly bootstrapTimeoutMs: number
  private accessToken: string | null = null
  private tokenExpiresAt: string | null = null
  /** 首次打开或刷新后，允许先用同源 HttpOnly 会话 Cookie 访问；收到 401 后关闭。 */
  private cookieFallbackAllowed = true
  private pendingBootstrap: Promise<void> | null = null

  constructor(options: LocalWorkbenchClientOptions = {}) {
    this.options = options
    this.apiBase = (options.apiBase ?? '/local/v1').replace(/\/$/, '')
    this.requestTimeoutMs = options.requestTimeoutMs ?? 15_000
    this.bootstrapTimeoutMs = options.bootstrapTimeoutMs ?? 10_000
    const injectedFetch = options.fetch
    this.fetchImpl =
      injectedFetch ??
      ((input, init) => {
        if (typeof globalThis.fetch !== 'function') {
          return Promise.reject(new Error('fetch unavailable'))
        }
        return globalThis.fetch(input, init)
      })
  }

  private resolveLocation(): LocationLike | null {
    if (this.options.location !== undefined) return this.options.location
    return typeof globalThis.location !== 'undefined' ? (globalThis.location as unknown as LocationLike) : null
  }

  private resolveHistory(): HistoryLike | null {
    if (this.options.history !== undefined) return this.options.history
    if (typeof globalThis.history !== 'undefined' && typeof globalThis.history.replaceState === 'function') {
      return {
        replaceState: (data, unused, url) => globalThis.history.replaceState(data, unused, url),
      }
    }
    return null
  }

  hasToken(): boolean {
    return this.accessToken !== null
  }

  clearToken(): void {
    this.accessToken = null
    this.tokenExpiresAt = null
  }

  /** 只读诊断用：不暴露令牌本身；返回当前实例内存中的过期时间。 */
  getTokenExpiresAt(): string | null {
    return this.tokenExpiresAt
  }

  /** 从当前地址栏 fragment 读取一次性授权码，立即清理 fragment 后再交换。 */
  async bootstrapFromLocation(): Promise<boolean> {
    const location = this.resolveLocation()
    if (!location) return false
    const { code, cleanedHash } = readBootstrapFragment(location.hash)
    if (code === null) {
      // 一次性码已被本页面的首次交换消费、但交换仍在进行（如 StrictMode 重新挂载）：
      // 等待同一交换完成，不重复读取/打印授权码。
      if (this.pendingBootstrap) {
        await this.pendingBootstrap
        return true
      }
      return false
    }
    const history = this.resolveHistory()
    if (history) {
      try {
        history.replaceState(null, '', `${location.pathname}${location.search}${cleanedHash}`)
      } catch {
        // 地址栏清理失败不阻断本次一次性交换；错误响应不会回显 code。
      }
    }
    if (code === '') {
      throw new LocalApiError(
        { ...fallbackFailure('LOCAL_AUTH_REQUIRED'), message: '授权入口无效或已过期，请从本机启动入口重新进入工作台。' },
        { kind: 'http', status: 401 },
      )
    }
    const pending = this.bootstrap(code).then(() => undefined)
    this.pendingBootstrap = pending
    try {
      await pending
      return true
    } finally {
      if (this.pendingBootstrap === pending) this.pendingBootstrap = null
    }
  }

  async bootstrap(code: string): Promise<BootstrapResponse> {
    const parsed = BootstrapRequestSchema.safeParse({ code })
    if (!parsed.success) {
      this.clearToken()
      throw new LocalApiError(
        { ...fallbackFailure('LOCAL_AUTH_REQUIRED'), message: '授权入口无效或已过期，请从本机启动入口重新进入工作台。' },
        { kind: 'http', status: 401 },
      )
    }
    try {
      const response = await this.request(BootstrapResponseSchema, {
        method: 'POST',
        path: '/bootstrap',
        body: { code },
        auth: false,
        timeoutMs: this.bootstrapTimeoutMs,
      })
      this.accessToken = response.accessToken
      this.tokenExpiresAt = response.expiresAt
      this.cookieFallbackAllowed = false
      return response
    } catch (error) {
      this.clearToken()
      throw error
    }
  }

  getStatus(signal?: AbortSignal): Promise<Status> {
    return this.request(StatusSchema, { method: 'GET', path: '/status', signal })
  }

  /**
   * Typed helper for authenticated same-origin domain routes (brain, panels,
   * team, conversation metadata). Callers supply the strict response schema.
   * It shares the single in-memory access token and never accepts a token or
   * principal field from page code.
   */
  postDomain<S extends ZodType>(
    path: string,
    body: unknown,
    schema: S,
    signal?: AbortSignal,
    timeoutMs?: number,
  ): Promise<z.output<S>> {
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('?') || path.includes('#')) {
      return Promise.reject(localInputFailure(null))
    }
    return this.request(schema, { method: 'POST', path, body, signal, timeoutMs })
  }

  getDomain<S extends ZodType>(
    path: string,
    schema: S,
    signal?: AbortSignal,
    timeoutMs?: number,
  ): Promise<z.output<S>> {
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('?') || path.includes('#')) {
      return Promise.reject(localInputFailure(null))
    }
    return this.request(schema, { method: 'GET', path, signal, timeoutMs })
  }

  listConversations(
    input: ConversationListRequest = {},
    signal?: AbortSignal,
  ): Promise<ConversationListResponse> {
    if (!ConversationListRequestSchema.safeParse(input).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.postDomain('/conversation-list', input, ConversationListResponseSchema, signal)
  }

  selectConversation(
    conversationId: string,
    request: { requestId: string; expectedVersion: number },
    signal?: AbortSignal,
  ): Promise<ConversationMutationResponse> {
    if (!ConversationSelectRequestSchema.safeParse(request).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.postDomain(
      `/conversations/${encodeURIComponent(conversationId)}/select`,
      request,
      ConversationMutationResponseSchema,
      signal,
    )
  }

  renameConversation(
    conversationId: string,
    request: { requestId: string; expectedVersion: number; title: string },
    signal?: AbortSignal,
  ): Promise<ConversationMutationResponse> {
    if (!ConversationRenameRequestSchema.safeParse(request).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.postDomain(
      `/conversations/${encodeURIComponent(conversationId)}/rename`,
      request,
      ConversationMutationResponseSchema,
      signal,
    )
  }

  archiveConversation(
    conversationId: string,
    request: { requestId: string; expectedVersion: number; archived: boolean },
    signal?: AbortSignal,
  ): Promise<ConversationMutationResponse> {
    if (!ConversationArchiveRequestSchema.safeParse(request).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.postDomain(
      `/conversations/${encodeURIComponent(conversationId)}/archive`,
      request,
      ConversationMutationResponseSchema,
      signal,
    )
  }

  readConversationTranscript(
    request: ConversationTranscriptRequest,
    signal?: AbortSignal,
  ): Promise<ConversationTranscriptResponse> {
    if (!ConversationTranscriptRequestSchema.safeParse(request).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.postDomain(
      '/conversation-transcript',
      request,
      ConversationTranscriptResponseSchema,
      signal,
    )
  }

  createConversation(requestId: string, signal?: AbortSignal): Promise<CreateConversationResult> {
    const body = { requestId }
    if (!CreateConversationRequestSchema.safeParse(body).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.request(CreateConversationResultSchema, {
      method: 'POST',
      path: '/conversations',
      body,
      signal,
    })
  }

  submitTurn(conversationId: string, body: TurnRequest, signal?: AbortSignal): Promise<Receipt> {
    if (!TurnRequestSchema.safeParse(body).success) {
      return Promise.reject(localInputFailure(body))
    }
    return this.request(ReceiptSchema, {
      method: 'POST',
      path: `/conversations/${encodeURIComponent(conversationId)}/turns`,
      body,
      signal,
    })
  }

  stopRun(runId: string, signal?: AbortSignal): Promise<Receipt> {
    return this.request(ReceiptSchema, {
      method: 'POST',
      path: `/runs/${encodeURIComponent(runId)}/stop`,
      body: {},
      signal,
    })
  }

  getSnapshot(conversationId: string, signal?: AbortSignal): Promise<Snapshot> {
    return this.request(SnapshotSchema, {
      method: 'GET',
      path: `/conversations/${encodeURIComponent(conversationId)}`,
      signal,
    })
  }

  createEventTicket(conversationId: string, signal?: AbortSignal): Promise<EventTicketResponse> {
    const body = { conversationId }
    if (!EventTicketRequestSchema.safeParse(body).success) {
      return Promise.reject(localInputFailure(null))
    }
    return this.request(EventTicketResponseSchema, {
      method: 'POST',
      path: '/events-ticket',
      body,
      signal,
    })
  }

  /** 同源 WS 地址；无法从当前 location 推导时返回 null。 */
  getEventsUrl(): string | null {
    const location = this.resolveLocation()
    if (!location) return null
    try {
      const url = new URL(`${this.apiBase}/events`, location.href)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      return url.toString()
    } catch {
      return null
    }
  }

  openWebSocket(url: string): WebSocketLike {
    if (this.options.createWebSocket) return this.options.createWebSocket(url)
    if (typeof globalThis.WebSocket !== 'function') {
      throw new Error('WebSocket unavailable')
    }
    return new globalThis.WebSocket(url) as unknown as WebSocketLike
  }

  private async request<S extends ZodType>(schema: S, options: RequestOptions): Promise<z.output<S>> {
    const auth = options.auth !== false
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (options.body !== undefined) headers['Content-Type'] = 'application/json'
    if (auth) {
      if (this.accessToken) {
        headers.Authorization = `Bearer ${this.accessToken}`
      } else if (!this.cookieFallbackAllowed) {
        throw new LocalApiError(fallbackFailure('LOCAL_AUTH_REQUIRED'), { kind: 'local' })
      }
    }

    const controller = new AbortController()
    let timedOut = false
    const timeoutMs = options.timeoutMs ?? this.requestTimeoutMs
    const timeoutHandle = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    const externalSignal = options.signal
    const abortFromExternal = (): void => controller.abort()
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort()
      else externalSignal.addEventListener('abort', abortFromExternal, { once: true })
    }

    const url = `${this.apiBase}${options.path}`
    let response: Response
    try {
      response = await this.fetchImpl(url, {
        method: options.method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
        credentials: 'same-origin',
        cache: 'no-store',
      })
    } catch {
      throw new LocalApiError(
        {
          ...fallbackFailure('RUNTIME_FAILED'),
          message: timedOut
            ? '本地工作台服务响应超时。'
            : externalSignal?.aborted
              ? '请求已取消。'
              : '无法连接本地工作台服务，请确认本机服务仍在运行。',
          action: 'reconnect',
        },
        { kind: 'transport' },
      )
    } finally {
      clearTimeout(timeoutHandle)
      externalSignal?.removeEventListener('abort', abortFromExternal)
    }

    let rawText: string
    try {
      rawText = await response.text()
    } catch {
      throw new LocalApiError(
        { ...fallbackFailure('RUNTIME_FAILED'), action: 'reconnect' },
        { kind: 'transport', status: response.status },
      )
    }

    let parsedJson: unknown = undefined
    if (rawText !== '') {
      try {
        parsedJson = JSON.parse(rawText)
      } catch {
        parsedJson = undefined
      }
    }

    if (!response.ok) {
      if (response.status === 401 && auth) {
        this.clearToken()
        this.cookieFallbackAllowed = false
      }
      const errorBody = ErrorBodySchema.safeParse(parsedJson)
      if (errorBody.success) {
        throw new LocalApiError(errorBody.data.error, { kind: 'http', status: response.status })
      }
      throw new LocalApiError(failureForHttpStatus(response.status), {
        kind: 'http',
        status: response.status,
      })
    }

    const parsed = schema.safeParse(parsedJson)
    if (!parsed.success) {
      const failure: Failure = {
        ...fallbackFailure('INTERNAL_ERROR'),
        message: '本地服务返回了无法识别的响应。',
        action: 'reconnect',
      }
      const errorOptions: LocalApiErrorOptions = { kind: 'invalid-response', status: response.status }
      throw new LocalApiError(failure, errorOptions)
    }
    return parsed.data
  }
}
