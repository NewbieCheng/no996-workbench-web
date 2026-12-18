import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import {
  ACTIONS,
  API_PREFIX,
  BootstrapRequestSchema,
  BootstrapResponseSchema,
  CreateConversationRequestSchema,
  CreateConversationResultSchema,
  ERROR_CODES,
  EventTicketRequestSchema,
  EventTicketResponseSchema,
  MAX_INPUT_CODE_POINTS,
  MAX_REQUEST_BYTES,
  ReceiptSchema,
  SnapshotSchema,
  StatusSchema,
  TurnRequestSchema,
  UuidSchema,
} from '../../shared/workbench-contract.ts'
import type {
  ErrorAction,
  ErrorCode,
  Failure,
  Receipt,
  RunState,
} from '../../shared/workbench-contract.ts'
import type { Scope, WorkbenchPort } from '../../shared/workbench-port.ts'
import { createLocalAccess } from './access.ts'
import { createEventsHub } from './events.ts'
import type { EventsHub } from './events.ts'
import { createStaticSite, sendFailure, sendJson } from './static.ts'
import type { StaticSite } from './static.ts'

/**
 * D03 — loopback HTTP/WS transport for the local workbench.
 *
 * The server only depends on WorkbenchPort (D04). It never creates a runtime,
 * never calls a model/SDK and never persists business state. All identity is
 * resolved from the verified request (loopback Host, exact Origin, Bearer/ticket)
 * and never from the request body.
 */

const LOOPBACK_HOST = '127.0.0.1' as const
const DEFAULT_BOOTSTRAP_TTL_MS = 60_000
const DEFAULT_ACCESS_TTL_MS = 8 * 60 * 60 * 1000
const DEFAULT_TICKET_TTL_MS = 15_000
const DEFAULT_SUBSCRIBE_TIMEOUT_MS = 5_000
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000
const DEFAULT_MAX_CONNECTIONS = 16
const DEFAULT_MAX_BUFFERED_BYTES = 1024 * 1024
const DEFAULT_SHUTDOWN_TIMEOUT_MS = 2_000
// Must match D04's default workspace id so the default wiring shares one scope.
const DEFAULT_WORKSPACE_ID = 'local-workbench'
const DEFAULT_PRINCIPAL_ID = 'local-owner'
const TERMINATE_GRACE_MS = 150

const TERMINAL_RUN_STATES: ReadonlySet<RunState> = new Set<RunState>([
  'completed',
  'failed',
  'unknown',
  'stopped',
])

interface FailureDefaults {
  status: number
  message: string
  action: ErrorAction
}

const FAILURE_DEFAULTS: Record<ErrorCode, FailureDefaults> = {
  LOCAL_AUTH_REQUIRED: {
    status: 401,
    message: '本地授权无效或已过期，请从本机启动入口重新进入',
    action: 'reconnect',
  },
  ORIGIN_DENIED: { status: 403, message: '请求来源未被本地工作台接受', action: 'none' },
  NOT_FOUND: { status: 404, message: '未找到对应的本地资源', action: 'none' },
  INVALID_INPUT: { status: 400, message: '请求内容不符合接口要求', action: 'review' },
  INPUT_TOO_LARGE: { status: 413, message: '输入内容超过本地工作台限制', action: 'review' },
  REQUEST_CONFLICT: { status: 409, message: '同一请求编号已用于不同内容', action: 'review' },
  BUSY: { status: 409, message: '当前有任务正在处理中', action: 'wait' },
  SETUP_REQUIRED: { status: 503, message: '订阅尚未配置，请按本机设置说明完成授权', action: 'setup' },
  SUBSCRIPTION_AUTH: { status: 503, message: '订阅授权不可用，请在原生设置页重新登录', action: 'setup' },
  MODEL_UNAVAILABLE: { status: 503, message: '当前模型暂不可用，请在原生设置页确认', action: 'setup' },
  QUOTA_EXHAUSTED: { status: 429, message: '订阅额度不足', action: 'wait' },
  RATE_LIMITED: { status: 429, message: '请求过于频繁，请稍后再试', action: 'wait' },
  STORAGE_UNAVAILABLE: { status: 503, message: '本地存储暂不可用', action: 'review' },
  RESUME_FAILED: { status: 503, message: '无法恢复上次会话', action: 'review' },
  OUTCOME_UNKNOWN: { status: 503, message: '本次结果尚未确认，请先核对后再操作', action: 'review' },
  RUNTIME_FAILED: { status: 503, message: '运行服务暂时不可用', action: 'reconnect' },
  INTERNAL_ERROR: { status: 500, message: '本地服务处理请求失败', action: 'review' },
}

const ERROR_CODE_SET: ReadonlySet<string> = new Set<string>(ERROR_CODES)
const ACTION_SET: ReadonlySet<string> = new Set<string>(ACTIONS)

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface LocalServerOptions {
  /** Business port created by D04 (RuntimePort is already injected there). */
  workbench: WorkbenchPort
  /**
   * Optional extension for authenticated domain routes (brain, panels, team).
   * It runs after Host/Origin/Bearer/query checks and before the legacy routes.
   * Return true when the request was fully handled.
   */
  extraRoute?: (context: {
    req: IncomingMessage
    res: ServerResponse
    method: string
    path: string
    scope: Readonly<Scope>
  }) => Promise<boolean>
  /** Local frontend build output directory (contains index.html and assets). */
  staticDir: string
  /** Only loopback 127.0.0.1 is allowed. */
  host?: '127.0.0.1'
  /** Listen port; use 0 (default) to let the OS choose a free port. */
  port?: number
  /**
   * Optional fixed bootstrap code (>=16 chars). When omitted the server
   * generates one with a CSPRNG. A launcher may generate it and pass it in.
   */
  bootstrapCode?: string
  workspaceId?: string
  principalId?: string
  bootstrapTtlMs?: number
  accessTtlMs?: number
  ticketTtlMs?: number
  subscribeTimeoutMs?: number
  requestTimeoutMs?: number
  maxRequestBytes?: number
  maxConnections?: number
  maxBufferedBytes?: number
  shutdownTimeoutMs?: number
  /** Optional diagnostics hook; receives unexpected internal errors only. */
  onUnexpectedError?: (error: unknown) => void
}

export interface LocalServerBootstrap {
  code: string
  expiresAt: string
  /** Workbench URL with the code in the URL fragment (never in a query). */
  url: string
}

export interface LocalServerCloseResult {
  /** True only when every connection and subscription is confirmed released. */
  clean: boolean
  /** True when the deadline passed and the server had to force sockets closed. */
  forced: boolean
  remainingConnections: number
  remainingSubscriptions: number
}

export interface LocalServer {
  readonly host: '127.0.0.1'
  readonly port: number
  readonly origin: string
  readonly workbenchUrl: string
  readonly bootstrapCode: string
  readonly bootstrapUrl: string
  readonly bootstrapExpiresAt: string
  readonly scope: Readonly<Scope>
  /** Issue another single-use bootstrap code (new tab / reopen browser). */
  issueBootstrapCode(ttlMs?: number): LocalServerBootstrap
  /**
   * Stop accepting work, close event subscriptions and sockets, release the
   * port. Does NOT call workbench.close(): the orchestrator owns that order.
   * Idempotent: later calls return the same result.
   */
  close(): Promise<LocalServerCloseResult>
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function positiveInteger(value: number | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive integer`)
  }
  return value
}

function boundedString(value: unknown, fallback: string, name: string, maxLength = 200): string {
  if (value === undefined) return fallback
  if (typeof value !== 'string' || value.trim() === '' || value.length > maxLength) {
    throw new TypeError(`${name} must be a non-empty string of at most ${maxLength} characters`)
  }
  return value
}

function sanitizeMessage(message: unknown, fallback: string): string {
  if (typeof message !== 'string') return fallback
  const cleaned = message.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim()
  if (cleaned === '') return fallback
  return cleaned.slice(0, 500)
}

function hasWorkbenchShape(value: unknown): value is WorkbenchPort {
  if (value === null || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.status === 'function' &&
    typeof candidate.create === 'function' &&
    typeof candidate.snapshot === 'function' &&
    typeof candidate.submit === 'function' &&
    typeof candidate.stop === 'function' &&
    typeof candidate.subscribe === 'function'
  )
}

interface WorkbenchFailureLike extends Failure {
  status?: number
}

function isWorkbenchFailure(error: unknown): error is WorkbenchFailureLike {
  if (error === null || typeof error !== 'object') return false
  const candidate = error as Record<string, unknown>
  if (typeof candidate.code !== 'string' || !ERROR_CODE_SET.has(candidate.code)) return false
  if (typeof candidate.action !== 'string' || !ACTION_SET.has(candidate.action)) return false
  if (typeof candidate.message !== 'string') return false
  if (candidate.status !== undefined) {
    if (typeof candidate.status !== 'number' || !Number.isInteger(candidate.status)) return false
    if (candidate.status < 400 || candidate.status > 599) return false
  }
  return true
}

function parseOrThrow<T>(result: { success: true; data: T } | { success: false }): T {
  if (!result.success) {
    throw new HttpRequestError(500, 'INTERNAL_ERROR', {
      message: '本地服务返回了无法识别的数据',
      action: 'review',
    })
  }
  return result.data
}

function delay(ms: number): Promise<void> {
  return new Promise((resolveDelay) => {
    setTimeout(resolveDelay, Math.max(0, ms))
  })
}

async function waitFor(predicate: () => boolean, deadlineMs: number): Promise<boolean> {
  while (!predicate()) {
    const remaining = deadlineMs - Date.now()
    if (remaining <= 0) return false
    await delay(Math.min(10, remaining))
  }
  return true
}

class HttpRequestError extends Error {
  readonly status: number
  readonly code: ErrorCode
  readonly action: ErrorAction
  readonly dropConnection: boolean
  readonly allow: string | undefined

  constructor(
    status: number,
    code: ErrorCode,
    options: { message?: string; action?: ErrorAction; dropConnection?: boolean; allow?: string } = {},
  ) {
    const defaults = FAILURE_DEFAULTS[code]
    super(options.message ?? defaults.message)
    this.name = 'HttpRequestError'
    this.status = status
    this.code = code
    this.action = options.action ?? defaults.action
    this.dropConnection = options.dropConnection ?? false
    this.allow = options.allow
  }
}

function invalidInput(message = '请求内容不符合接口要求'): HttpRequestError {
  return new HttpRequestError(400, 'INVALID_INPUT', { message, action: 'review' })
}

function notFound(): HttpRequestError {
  return new HttpRequestError(404, 'NOT_FOUND', { action: 'none' })
}

function methodNotAllowed(allow: string): HttpRequestError {
  return new HttpRequestError(405, 'INVALID_INPUT', {
    message: '不支持的请求方法',
    action: 'review',
    allow,
  })
}

// ---------------------------------------------------------------------------
// Body reading
// ---------------------------------------------------------------------------

interface BodyOptions {
  maxBytes: number
  timeoutMs: number
  allowEmpty?: boolean
}

function readJsonBody(req: IncomingMessage, options: BodyOptions): Promise<unknown> {
  return new Promise((resolveBody, rejectBody) => {
    const contentTypeHeader = req.headers['content-type']
    const contentLengthHeader = req.headers['content-length']
    const hasTransferEncoding = req.headers['transfer-encoding'] !== undefined
    let expectedLength: number | null = null
    if (contentLengthHeader !== undefined) {
      if (typeof contentLengthHeader !== 'string' || !/^\d+$/.test(contentLengthHeader)) {
        rejectBody(invalidInput('请求头无效'))
        return
      }
      expectedLength = Number(contentLengthHeader)
      if (!Number.isSafeInteger(expectedLength)) {
        rejectBody(invalidInput('请求头无效'))
        return
      }
      if (expectedLength > options.maxBytes) {
        rejectBody(
          new HttpRequestError(413, 'INPUT_TOO_LARGE', {
            message: '请求内容超过本地工作台限制',
            action: 'review',
            dropConnection: true,
          }),
        )
        return
      }
    }

    const mediaType =
      typeof contentTypeHeader === 'string'
        ? contentTypeHeader.split(';', 1)[0].trim().toLowerCase()
        : null
    if (mediaType !== 'application/json') {
      if (
        options.allowEmpty === true &&
        contentTypeHeader === undefined &&
        (expectedLength === 0 || (expectedLength === null && !hasTransferEncoding))
      ) {
        resolveBody(undefined)
        return
      }
      rejectBody(invalidInput('请求必须使用 application/json'))
      return
    }
    const encodingHeader = req.headers['content-encoding']
    if (
      typeof encodingHeader === 'string' &&
      encodingHeader.trim() !== '' &&
      encodingHeader.trim().toLowerCase() !== 'identity'
    ) {
      rejectBody(invalidInput('不支持压缩的请求体'))
      return
    }

    const chunks: Buffer[] = []
    let total = 0
    let finished = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const cleanup = (): void => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('aborted', onAborted)
    }
    const fail = (error: HttpRequestError): void => {
      if (finished) return
      finished = true
      cleanup()
      try {
        req.pause()
      } catch {
        // ignore
      }
      rejectBody(error)
    }
    const onData = (chunk: Buffer | string): void => {
      if (finished) return
      const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
      total += buffer.byteLength
      if (total > options.maxBytes) {
        fail(
          new HttpRequestError(413, 'INPUT_TOO_LARGE', {
            message: '请求内容超过本地工作台限制',
            action: 'review',
            dropConnection: true,
          }),
        )
        return
      }
      chunks.push(buffer)
    }
    const onEnd = (): void => {
      if (finished) return
      finished = true
      cleanup()
      const buffer = Buffer.concat(chunks, total)
      if (buffer.byteLength === 0) {
        if (options.allowEmpty === true) resolveBody(undefined)
        else rejectBody(invalidInput('请求体不能为空'))
        return
      }
      let text: string
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
      } catch {
        rejectBody(invalidInput('请求体必须是 UTF-8 文本'))
        return
      }
      try {
        resolveBody(JSON.parse(text))
      } catch {
        rejectBody(invalidInput('请求体不是有效的 JSON'))
      }
    }
    const onError = (): void => {
      fail(invalidInput('读取请求体失败'))
    }
    const onAborted = (): void => {
      fail(invalidInput('请求已中断'))
    }

    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('aborted', onAborted)
    timer = setTimeout(() => {
      fail(
        new HttpRequestError(408, 'INVALID_INPUT', {
          message: '读取请求体超时',
          action: 'review',
          dropConnection: true,
        }),
      )
    }, options.timeoutMs)
    timer.unref?.()
  })
}

function parseTurnInput(raw: unknown): { requestId: string; text: string } {
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    const record = raw as Record<string, unknown>
    const keys = Object.keys(record)
    if (keys.every((key) => key === 'requestId' || key === 'text') && typeof record.text === 'string') {
      const codePoints = [...record.text].length
      if (codePoints > MAX_INPUT_CODE_POINTS) {
        throw new HttpRequestError(413, 'INPUT_TOO_LARGE', {
          message: `单条消息最多 ${MAX_INPUT_CODE_POINTS} 个字符`,
          action: 'review',
        })
      }
      if (record.text.trimStart().startsWith('/')) {
        throw new HttpRequestError(400, 'INVALID_INPUT', {
          message: '首版不支持命令输入，请发送普通文本',
          action: 'review',
        })
      }
    }
  }
  const parsed = TurnRequestSchema.safeParse(raw)
  if (!parsed.success) throw invalidInput('消息内容不符合接口要求')
  return parsed.data
}

// ---------------------------------------------------------------------------
// createLocalServer
// ---------------------------------------------------------------------------

export async function createLocalServer(options: LocalServerOptions): Promise<LocalServer> {
  if (options === null || typeof options !== 'object') {
    throw new TypeError('createLocalServer requires an options object')
  }
  const workbench = options.workbench
  if (!hasWorkbenchShape(workbench)) {
    throw new TypeError('workbench must implement the WorkbenchPort interface')
  }
  if (options.host !== undefined && options.host !== LOOPBACK_HOST) {
    throw new Error('host must be 127.0.0.1; the local server only listens on loopback')
  }
  const portOption = options.port ?? 0
  if (!Number.isInteger(portOption) || portOption < 0 || portOption > 65_535) {
    throw new TypeError('port must be an integer between 0 and 65535')
  }
  if (typeof options.staticDir !== 'string' || options.staticDir.trim() === '') {
    throw new TypeError('staticDir must be a non-empty path')
  }
  const staticDir = resolve(options.staticDir)
  const staticInfo = await stat(staticDir).catch((error: unknown) => {
    throw new Error(`staticDir is not available: ${(error as Error)?.message ?? 'unknown error'}`)
  })
  if (!staticInfo.isDirectory()) throw new Error('staticDir must be a directory')

  if (
    options.bootstrapCode !== undefined &&
    (typeof options.bootstrapCode !== 'string' ||
      options.bootstrapCode.length < 16 ||
      options.bootstrapCode.length > 500)
  ) {
    throw new TypeError('bootstrapCode must be a string of 16 to 500 characters')
  }

  const bootstrapTtlMs = positiveInteger(options.bootstrapTtlMs, DEFAULT_BOOTSTRAP_TTL_MS, 'bootstrapTtlMs')
  const accessTtlMs = positiveInteger(options.accessTtlMs, DEFAULT_ACCESS_TTL_MS, 'accessTtlMs')
  const ticketTtlMs = positiveInteger(options.ticketTtlMs, DEFAULT_TICKET_TTL_MS, 'ticketTtlMs')
  const subscribeTimeoutMs = positiveInteger(
    options.subscribeTimeoutMs,
    DEFAULT_SUBSCRIBE_TIMEOUT_MS,
    'subscribeTimeoutMs',
  )
  const requestTimeoutMs = positiveInteger(options.requestTimeoutMs, DEFAULT_REQUEST_TIMEOUT_MS, 'requestTimeoutMs')
  const maxRequestBytes = positiveInteger(options.maxRequestBytes, MAX_REQUEST_BYTES, 'maxRequestBytes')
  const maxConnections = positiveInteger(options.maxConnections, DEFAULT_MAX_CONNECTIONS, 'maxConnections')
  const maxBufferedBytes = positiveInteger(options.maxBufferedBytes, DEFAULT_MAX_BUFFERED_BYTES, 'maxBufferedBytes')
  const shutdownTimeoutMs = positiveInteger(options.shutdownTimeoutMs, DEFAULT_SHUTDOWN_TIMEOUT_MS, 'shutdownTimeoutMs')
  if (maxRequestBytes < 1024) throw new TypeError('maxRequestBytes must be at least 1024')
  const onUnexpectedError = options.onUnexpectedError

  const scope: Scope = Object.freeze({
    workspaceId: boundedString(options.workspaceId, DEFAULT_WORKSPACE_ID, 'workspaceId'),
    principalId: boundedString(options.principalId, DEFAULT_PRINCIPAL_ID, 'principalId'),
  })

  const access = createLocalAccess({ bootstrapTtlMs, accessTtlMs, ticketTtlMs })
  const initialBootstrap = access.issueBootstrapCode(
    options.bootstrapCode === undefined ? undefined : { code: options.bootstrapCode },
  )

  let boundPort = 0
  let origin = ''
  let expectedHost = ''
  let closing = false
  let closePromise: Promise<LocalServerCloseResult> | null = null
  let site: StaticSite | null = null
  let hub: EventsHub | null = null
  const sockets = new Set<import('node:net').Socket>()

  const bodyOptions = (allowEmpty = false): BodyOptions => ({
    maxBytes: maxRequestBytes,
    timeoutMs: requestTimeoutMs,
    allowEmpty,
  })

  function respondToError(req: IncomingMessage, res: ServerResponse, error: unknown): void {
    if (res.writableEnded) return
    let status: number
    let failure: Failure
    let dropConnection = false
    let allow: string | undefined

    if (error instanceof HttpRequestError) {
      status = error.status
      failure = {
        code: error.code,
        message: sanitizeMessage(error.message, FAILURE_DEFAULTS[error.code].message),
        action: error.action,
      }
      dropConnection = error.dropConnection
      allow = error.allow
    } else if (isWorkbenchFailure(error)) {
      status = error.status ?? FAILURE_DEFAULTS[error.code].status
      failure = {
        code: error.code,
        message: sanitizeMessage(error.message, FAILURE_DEFAULTS[error.code].message),
        action: error.action,
      }
    } else {
      try {
        onUnexpectedError?.(error)
      } catch {
        // Diagnostics must never break the response.
      }
      status = 500
      failure = {
        code: 'INTERNAL_ERROR',
        message: FAILURE_DEFAULTS.INTERNAL_ERROR.message,
        action: FAILURE_DEFAULTS.INTERNAL_ERROR.action,
      }
    }

    if (res.headersSent) {
      res.destroy()
      return
    }
    if (dropConnection) {
      res.setHeader('Connection', 'close')
      // Drain/discard the rest of the request body instead of resetting the socket
      // immediately: an early RST can make the client lose the 413/408 response.
      req.on('error', () => {})
      try {
        req.resume()
      } catch {
        // already gone
      }
      const killer = setTimeout(() => {
        try {
          req.destroy()
        } catch {
          // already gone
        }
      }, 1_000)
      killer.unref?.()
      const clearKiller = (): void => {
        clearTimeout(killer)
      }
      req.once('end', clearKiller)
      req.once('close', clearKiller)
    }
    sendFailure(res, status, failure, allow === undefined ? undefined : { Allow: allow })
  }

  async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      if (closing) {
        throw new HttpRequestError(503, 'RUNTIME_FAILED', {
          message: '本地服务正在关闭',
          action: 'reconnect',
          dropConnection: true,
        })
      }
      const method = req.method ?? ''
      const rawUrl = req.url
      if (typeof rawUrl !== 'string' || !rawUrl.startsWith('/')) {
        throw new HttpRequestError(400, 'INVALID_INPUT', { message: '请求地址无效', action: 'review' })
      }
      let url: URL
      try {
        url = new URL(rawUrl, origin)
      } catch {
        throw new HttpRequestError(400, 'INVALID_INPUT', { message: '请求地址无效', action: 'review' })
      }

      // Host check: exact loopback host and actual bound port (DNS rebinding guard).
      const hostHeader = req.headers.host
      if (typeof hostHeader !== 'string' || hostHeader.toLowerCase() !== expectedHost.toLowerCase()) {
        throw new HttpRequestError(403, 'ORIGIN_DENIED', { action: 'none' })
      }
      // Origin check: always verified when present; required for anything that is
      // not a same-origin-safe GET/HEAD (POST, WebSocket is checked in events.ts).
      const originHeader = req.headers.origin
      if (originHeader !== undefined) {
        if (typeof originHeader !== 'string' || originHeader.toLowerCase() !== origin.toLowerCase()) {
          throw new HttpRequestError(403, 'ORIGIN_DENIED', { action: 'none' })
        }
      } else if (method !== 'GET' && method !== 'HEAD') {
        throw new HttpRequestError(403, 'ORIGIN_DENIED', { action: 'none' })
      }

      const isApi = url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)
      if (!isApi) {
        if (!site) throw new HttpRequestError(503, 'RUNTIME_FAILED', { action: 'reconnect' })
        await site.handle(req, res, url)
        return
      }

      const path = url.pathname

      // ---- bootstrap: the only API route that does not need a Bearer token ----
      if (path === `${API_PREFIX}/bootstrap`) {
        if (method !== 'POST') throw methodNotAllowed('POST')
        if (url.search !== '') throw invalidInput('本地接口不接受查询参数')
        const rawBody = await readJsonBody(req, bodyOptions())
        const parsed = BootstrapRequestSchema.safeParse(rawBody)
        if (!parsed.success) {
          throw new HttpRequestError(400, 'INVALID_INPUT', {
            message: '授权码格式无效，请从本机启动入口重新进入',
            action: 'reconnect',
          })
        }
        const grant = access.exchangeBootstrapCode(parsed.data.code)
        if (!grant) {
          throw new HttpRequestError(401, 'LOCAL_AUTH_REQUIRED', {
            message: '本地授权码无效或已过期，请从本机启动入口重新进入',
            action: 'reconnect',
          })
        }
        const payload = parseOrThrow(
          BootstrapResponseSchema.safeParse({ accessToken: grant.accessToken, expiresAt: grant.expiresAt }),
        )
        // 同源 HttpOnly 会话 Cookie：仅用于当前浏览器窗口刷新后恢复本地会话，
        // 前端脚本不可读取；关闭浏览器或服务重启后自动失效。
        sendJson(res, 200, payload, {
          'Set-Cookie': `${sessionCookieName()}=${grant.accessToken}; Path=${API_PREFIX}; HttpOnly; SameSite=Strict`,
        })
        return
      }

      // ---- every other API route requires a valid instance access token ----
      const token = bearerToken(req.headers.authorization) ?? sessionCookieToken(req.headers.cookie)
      if (token === null || !access.verifyAccessToken(token)) {
        throw new HttpRequestError(401, 'LOCAL_AUTH_REQUIRED', {
          message: '缺少有效的本地授权，请从本机启动入口重新进入',
          action: 'reconnect',
        })
      }
      if (url.search !== '') throw invalidInput('本地接口不接受查询参数')

      if (options.extraRoute) {
        const handled = await options.extraRoute({
          req,
          res,
          method,
          path,
          scope,
        })
        if (handled) return
      }

      // ---- POST /conversations ----
      if (path === `${API_PREFIX}/conversations`) {
        if (method !== 'POST') throw methodNotAllowed('POST')
        const rawBody = await readJsonBody(req, bodyOptions())
        const parsed = CreateConversationRequestSchema.safeParse(rawBody)
        if (!parsed.success) throw invalidInput()
        const created = parseOrThrow(
          CreateConversationResultSchema.safeParse(await workbench.create(scope, parsed.data.requestId)),
        )
        sendJson(res, 201, created)
        return
      }

      // ---- GET /status ----
      if (path === `${API_PREFIX}/status`) {
        if (method !== 'GET') throw methodNotAllowed('GET')
        const status = parseOrThrow(StatusSchema.safeParse(await workbench.status(scope)))
        sendJson(res, 200, status)
        return
      }

      // ---- POST /events-ticket ----
      if (path === `${API_PREFIX}/events-ticket`) {
        if (method !== 'POST') throw methodNotAllowed('POST')
        const rawBody = await readJsonBody(req, bodyOptions())
        const parsed = EventTicketRequestSchema.safeParse(rawBody)
        if (!parsed.success) throw invalidInput()
        // Only issue a ticket for a conversation this scope can read. This keeps
        // unknown / other-workspace ids at the same 404 as other resources.
        await workbench.snapshot(scope, parsed.data.conversationId)
        const grant = access.issueEventTicket(parsed.data.conversationId)
        const payload = parseOrThrow(
          EventTicketResponseSchema.safeParse({ ticket: grant.ticket, expiresAt: grant.expiresAt }),
        )
        sendJson(res, 200, payload)
        return
      }

      // ---- GET /conversations/:id ----
      const conversationMatch = /^\/local\/v1\/conversations\/([^/]+)$/.exec(path)
      if (conversationMatch) {
        if (method !== 'GET') throw methodNotAllowed('GET')
        const conversationId = conversationMatch[1] ?? ''
        if (!UuidSchema.safeParse(conversationId).success) throw notFound()
        const snapshot = parseOrThrow(SnapshotSchema.safeParse(await workbench.snapshot(scope, conversationId)))
        if (snapshot.conversationId !== conversationId) {
          throw new HttpRequestError(500, 'INTERNAL_ERROR', {
            message: '本地服务返回了无法识别的数据',
            action: 'review',
          })
        }
        sendJson(res, 200, snapshot)
        return
      }

      // ---- POST /conversations/:id/turns ----
      const turnsMatch = /^\/local\/v1\/conversations\/([^/]+)\/turns$/.exec(path)
      if (turnsMatch) {
        if (method !== 'POST') throw methodNotAllowed('POST')
        const conversationId = turnsMatch[1] ?? ''
        if (!UuidSchema.safeParse(conversationId).success) throw notFound()
        const rawBody = await readJsonBody(req, bodyOptions())
        const turn = parseTurnInput(rawBody)
        const receipt: Receipt = parseOrThrow(
          ReceiptSchema.safeParse(await workbench.submit(scope, conversationId, turn)),
        )
        if (receipt.conversationId !== conversationId || receipt.requestId !== turn.requestId) {
          throw new HttpRequestError(500, 'INTERNAL_ERROR', {
            message: '本地服务返回了无法识别的数据',
            action: 'review',
          })
        }
        sendJson(res, 202, receipt)
        return
      }

      // ---- POST /runs/:id/stop ----
      const stopMatch = /^\/local\/v1\/runs\/([^/]+)\/stop$/.exec(path)
      if (stopMatch) {
        if (method !== 'POST') throw methodNotAllowed('POST')
        const runId = stopMatch[1] ?? ''
        if (!UuidSchema.safeParse(runId).success) throw notFound()
        const rawBody = await readJsonBody(req, bodyOptions(true))
        if (rawBody !== undefined) {
          if (rawBody === null || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
            throw invalidInput('停止请求只接受空对象')
          }
          if (Object.keys(rawBody as Record<string, unknown>).length !== 0) {
            throw invalidInput('停止请求只接受空对象')
          }
        }
        const receipt = parseOrThrow(ReceiptSchema.safeParse(await workbench.stop(scope, runId)))
        if (receipt.runId !== runId) {
          throw new HttpRequestError(500, 'INTERNAL_ERROR', {
            message: '本地服务返回了无法识别的数据',
            action: 'review',
          })
        }
        sendJson(res, TERMINAL_RUN_STATES.has(receipt.state) ? 200 : 202, receipt)
        return
      }

      // ---- WS-only endpoint hit with plain HTTP ----
      if (path === `${API_PREFIX}/events`) {
        throw methodNotAllowed('GET')
      }

      throw notFound()
    } catch (error) {
      respondToError(req, res, error)
    }
  }

  function bearerToken(header: string | string[] | undefined): string | null {
    if (typeof header !== 'string') return null
    const match = /^Bearer ([A-Za-z0-9._~+/=-]{16,500})$/i.exec(header.trim())
    return match?.[1] ?? null
  }

  function sessionCookieName(): string {
    return `no996_local_session_${boundPort}`
  }

  function sessionCookieToken(header: string | string[] | undefined): string | null {
    if (typeof header !== 'string') return null
    const name = sessionCookieName()
    for (const part of header.split(';')) {
      const eq = part.indexOf('=')
      if (eq < 0) continue
      if (part.slice(0, eq).trim() !== name) continue
      const value = part.slice(eq + 1).trim()
      return /^[A-Za-z0-9._~+/=-]{16,500}$/.test(value) ? value : null
    }
    return null
  }

  const server = createServer((req, res) => {
    handleRequest(req, res).catch((error: unknown) => {
      try {
        onUnexpectedError?.(error)
      } catch {
        // ignore
      }
      respondToError(req, res, error)
    })
  })
  server.maxHeadersCount = 100
  server.keepAliveTimeout = 5_000
  server.requestTimeout = Math.max(30_000, requestTimeoutMs * 3)
  server.headersTimeout = Math.min(20_000, server.requestTimeout)
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.once('close', () => {
      sockets.delete(socket)
    })
  })
  server.on('error', (error) => {
    try {
      onUnexpectedError?.(error)
    } catch {
      // ignore
    }
  })

  await new Promise<void>((resolveListen, rejectListen) => {
    const onError = (error: Error): void => {
      server.off('listening', onListening)
      rejectListen(error)
    }
    const onListening = (): void => {
      server.off('error', onError)
      resolveListen()
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(portOption, LOOPBACK_HOST)
  })

  const address = server.address()
  if (address === null || typeof address === 'string') {
    server.close()
    throw new Error('unable to resolve the bound loopback address')
  }
  boundPort = address.port
  origin = `http://${LOOPBACK_HOST}:${boundPort}`
  expectedHost = `${LOOPBACK_HOST}:${boundPort}`

  site = createStaticSite({ staticDir, origin })
  hub = createEventsHub({
    server,
    workbench,
    scope,
    access,
    expectedHost,
    expectedOrigin: origin,
    maxConnections,
    subscribeTimeoutMs,
    maxBufferedBytes,
  })

  const workbenchUrl = `${origin}/workbench/`

  function close(): Promise<LocalServerCloseResult> {
    if (closePromise) return closePromise
    closing = true
    access.revokeAll()
    const activeHub = hub
    closePromise = (async (): Promise<LocalServerCloseResult> => {
      const deadlineMs = Date.now() + shutdownTimeoutMs
      let forced = false
      let httpClosed = false
      const httpClosePromise = new Promise<void>((resolveClose) => {
        server.close(() => {
          httpClosed = true
          resolveClose()
        })
      })

      const eventsResult = activeHub
        ? await activeHub.close(Math.max(0, deadlineMs - Date.now()))
        : { clean: true, forced: false, remainingConnections: 0, remainingSubscriptions: 0 }
      if (eventsResult.forced) forced = true

      if (!httpClosed) await waitFor(() => httpClosed, deadlineMs)
      if (!httpClosed) {
        forced = true
        server.closeIdleConnections()
        server.closeAllConnections()
        await Promise.race([httpClosePromise, delay(TERMINATE_GRACE_MS)])
      }

      const remainingConnections = sockets.size
      const remainingSubscriptions = eventsResult.remainingSubscriptions
      return {
        clean: httpClosed && remainingConnections === 0 && remainingSubscriptions === 0 && !forced,
        forced,
        remainingConnections,
        remainingSubscriptions,
      }
    })()
    return closePromise
  }

  const workbenchHandle = Object.freeze({
    host: LOOPBACK_HOST,
    port: boundPort,
    origin,
    workbenchUrl,
    bootstrapCode: initialBootstrap.code,
    bootstrapUrl: `${workbenchUrl}#bootstrap=${encodeURIComponent(initialBootstrap.code)}`,
    bootstrapExpiresAt: initialBootstrap.expiresAt,
    scope,
    issueBootstrapCode(ttlMs?: number): LocalServerBootstrap {
      if (closing) throw new Error('local server is closing')
      const grant = access.issueBootstrapCode(ttlMs === undefined ? undefined : { ttlMs })
      return {
        code: grant.code,
        expiresAt: grant.expiresAt,
        url: `${workbenchUrl}#bootstrap=${encodeURIComponent(grant.code)}`,
      }
    },
    close,
  })

  return workbenchHandle
}

/**
 * Default in-memory scope identifiers. D08 main should pass the same
 * workspaceId/principalId it gave WorkbenchPort (or keep these defaults on
 * both sides) so persisted conversation bindings remain reachable after a
 * restart.
 */
export const LOCAL_SERVER_DEFAULT_SCOPE: Readonly<Scope> = Object.freeze({
  workspaceId: DEFAULT_WORKSPACE_ID,
  principalId: DEFAULT_PRINCIPAL_ID,
})
