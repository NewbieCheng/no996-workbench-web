/**
 * 多空间本地控制面 HTTP 服务器（只做空间管理 + 受控入口跳转）。
 *
 * 边界（用户决定）：
 * - 只监听 127.0.0.1 的显式端口（测试可传 0），不静默换端口、不监听局域网/公网；
 * - 只提供静态启动/选择页与 /local/v1 空间管理 API；绝不反向代理 /api、WS、聊天、模型，
 *   不建第二 WebSocket，不转发官方 Host 的任何请求；
 * - 控制面自身认证：一次性 bootstrap（URL fragment）→ 同源换 Bearer access token；
 *   全部 API 校验精确 Host、精确 Origin（非安全方法必须带同源 Origin）、Bearer，
 *   拒绝 Sec-Fetch-Site 跨站、不返回任何 CORS 头。
 * - 空间实例与其认证入口由注入的 SpaceManager / 官方 Host 启动器提供；入口 URL 只在
 *   activate 本次响应出现，不写入日志/磁盘/列表。
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { Socket } from 'node:net'
import type {
  ControlSessionValue,
  SpaceEntryLauncher,
  SpaceManager,
} from '../../shared/space-contract.ts'
import { createControlAuth, type ControlAuth } from './auth.ts'
import { createSpaceControlPlane, type SpaceControlPlane } from './plane.ts'
import { CONTROL_PAGE_CSS, CONTROL_PAGE_HTML, CONTROL_PAGE_JS } from './page.ts'

export const CONTROL_HOST = '127.0.0.1' as const
export const DEFAULT_CONTROL_PORT = 40986
const DEFAULT_MAX_REQUEST_BYTES = 16 * 1024
const DEFAULT_SHUTDOWN_TIMEOUT_MS = 2_000
const MAX_REQUEST_TIMEOUT_MS = 15_000

const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
const API_CSP = "default-src 'none'; frame-ancestors 'none'"

export interface ControlServerOptions {
  /** 注入的空间内核（真实 manager 或测试 fake）；控制面不直接读写空间目录。 */
  readonly manager: SpaceManager
  /** 可选：官方 Host 认证入口签发器；缺省使用 SpaceManager.issueEntry（运行实例自身）。 */
  readonly launcher?: SpaceEntryLauncher
  /** 显式监听端口；固定候选 40986 或测试 0（由系统分配）。 */
  readonly port: number
  /** 仅允许 127.0.0.1。 */
  readonly host?: '127.0.0.1'
  /** 可选固定 bootstrap code（>=16 字符），测试用；默认 CSPRNG 生成。 */
  readonly bootstrapCode?: string
  readonly bootstrapTtlMs?: number
  readonly accessTtlMs?: number
  readonly now?: () => number
  readonly windowIdFactory?: () => string
  readonly onUnexpectedError?: (error: unknown) => void
  readonly maxRequestBytes?: number
  readonly shutdownTimeoutMs?: number
}

export interface ControlServerHandle {
  readonly host: '127.0.0.1'
  readonly port: number
  /** 控制面 origin，例如 http://127.0.0.1:40986 */
  readonly origin: string
  /** 控制面静态入口，例如 http://127.0.0.1:40986/ */
  readonly url: string
  /** 启动器首次打开的受控入口（code 在 fragment，不出现在请求/日志）。 */
  readonly bootstrapUrl: string
  readonly bootstrapExpiresAt: string
  /** 重新签发一次性入口；auto=true 时附加 &auto=1 让静态页换票后直达默认空间。 */
  issueBootstrapUrl(options?: { readonly auto?: boolean }): { readonly url: string; readonly expiresAt: string }
  readonly plane: SpaceControlPlane
  /** 幂等：撤销令牌、释放控制面租约/pin、关闭监听与连接。不调用 manager.shutdown()。 */
  close(): Promise<void>
}

interface ApiError {
  readonly code: import('../../shared/space-contract.ts').ControlErrorCode
  readonly message: string
}

type JsonRead =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly status: number; readonly error: ApiError }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function statusFor(code: ApiError['code']): number {
  switch (code) {
    case 'CONTROL_UNAUTHORIZED':
      return 401
    case 'CONTROL_ORIGIN_DENIED':
      return 403
    case 'CONTROL_INVALID_INPUT':
    case 'SPACE_INVALID_ID':
    case 'SPACE_INVALID_PLUGIN_POLICY':
      return 400
    case 'CONTROL_NOT_FOUND':
    case 'CONTROL_WINDOW_NOT_FOUND':
    case 'SPACE_NOT_FOUND':
      return 404
    case 'CONTROL_METHOD_NOT_ALLOWED':
      return 405
    case 'CONTROL_PAYLOAD_TOO_LARGE':
      return 413
    case 'CONTROL_STALE_EPOCH':
    case 'SPACE_ALREADY_EXISTS':
    case 'SPACE_LOCKED':
    case 'SPACE_LIMIT_REACHED':
    case 'SPACE_NOT_MOUNTED':
    case 'SPACE_LAST_MOUNT':
    case 'SPACE_IN_USE':
    case 'SPACE_BUSY':
    case 'SPACE_DIRECTORY_INVALID':
    case 'SPACE_STOPPED':
      return 409
    case 'CONTROL_ENTRY_FAILED':
    case 'SPACE_START_FAILED':
    case 'SPACE_STOP_FAILED':
    case 'SPACE_REGISTRY_FAILED':
      return 502
    case 'CONTROL_INTERNAL':
    case 'CONTROL_UNSUPPORTED':
    default:
      return 500
  }
}

function bearerToken(header: string | undefined): string | null {
  if (typeof header !== 'string') return null
  const match = /^Bearer ([A-Za-z0-9._~+/=-]{16,500})$/i.exec(header.trim())
  return match === null ? null : match[1]
}

function buildBootstrapUrl(origin: string, code: string, auto: boolean): string {
  return `${origin}/#bootstrap=${encodeURIComponent(code)}${auto ? '&auto=1' : ''}`
}

export async function createControlServer(options: ControlServerOptions): Promise<ControlServerHandle> {
  if (!isRecord(options)) throw new TypeError('createControlServer requires an options object')
  const manager = options.manager
  if (manager === undefined || typeof manager !== 'object') throw new TypeError('manager is required')
  if (!Number.isInteger(options.port) || options.port < 0 || options.port > 65535) {
    throw new TypeError('port must be an integer from 0 to 65535 (use 0 only in tests)')
  }
  if (options.host !== undefined && options.host !== CONTROL_HOST) {
    throw new Error('control server only listens on 127.0.0.1')
  }
  if (options.bootstrapCode !== undefined) {
    if (typeof options.bootstrapCode !== 'string' || options.bootstrapCode.length < 16 || options.bootstrapCode.length > 500) {
      throw new TypeError('bootstrapCode must be a string of 16 to 500 characters')
    }
  }
  const now = options.now ?? Date.now
  const maxRequestBytes = Math.max(256, Math.floor(options.maxRequestBytes ?? DEFAULT_MAX_REQUEST_BYTES))
  const shutdownTimeoutMs = Math.max(50, Math.floor(options.shutdownTimeoutMs ?? DEFAULT_SHUTDOWN_TIMEOUT_MS))
  const onUnexpectedError = options.onUnexpectedError ?? (() => undefined)

  const auth: ControlAuth = createControlAuth({
    now,
    ...(options.bootstrapTtlMs === undefined ? {} : { bootstrapTtlMs: options.bootstrapTtlMs }),
    ...(options.accessTtlMs === undefined ? {} : { accessTtlMs: options.accessTtlMs }),
  })
  const plane = createSpaceControlPlane({
    manager,
    ...(options.launcher === undefined ? {} : { launcher: options.launcher }),
    ...(options.now === undefined ? {} : { now: options.now }),
    ...(options.windowIdFactory === undefined ? {} : { windowIdFactory: options.windowIdFactory }),
  })
  const initialBootstrap = auth.issueBootstrapCode(
    options.bootstrapCode === undefined ? undefined : { code: options.bootstrapCode },
  )

  let origin = ''
  let expectedHost = ''
  let bootstrapUrl = ''
  let bootstrapExpiresAt = initialBootstrap.expiresAt

  function headers(extra: Record<string, string>): Record<string, string> {
    return {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      ...extra,
    }
  }

  function writePayload(
    res: ServerResponse,
    method: string,
    status: number,
    contentType: string,
    body: string,
    extraHeaders: Record<string, string> = {},
  ): void {
    if (res.headersSent) {
      res.end()
      return
    }
    res.writeHead(status, headers({
      'Content-Type': contentType,
      'Content-Length': String(Buffer.byteLength(body)),
      ...extraHeaders,
    }))
    if (method === 'HEAD') res.end()
    else res.end(body)
  }

  function sendJson(res: ServerResponse, method: string, status: number, payload: unknown): void {
    writePayload(res, method, status, 'application/json; charset=utf-8', JSON.stringify(payload), {
      'Content-Security-Policy': API_CSP,
    })
  }

  function sendError(res: ServerResponse, method: string, status: number, code: ApiError['code'], message: string): void {
    sendJson(res, method, status, { ok: false, error: { code, message } satisfies ApiError })
  }

  function readBody(req: IncomingMessage): Promise<{ readonly ok: true; readonly buffer: Buffer } | { readonly ok: false; readonly tooLarge: boolean }> {
    return new Promise((resolveRead) => {
      let size = 0
      let tooLarge = false
      const chunks: Buffer[] = []
      req.on('data', (chunk: Buffer) => {
        if (tooLarge) return
        size += chunk.length
        if (size > maxRequestBytes) {
          tooLarge = true
          chunks.length = 0
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        resolveRead(tooLarge ? { ok: false, tooLarge: true } : { ok: true, buffer: Buffer.concat(chunks) })
      })
      req.on('error', () => resolveRead({ ok: false, tooLarge: false }))
    })
  }

  function hasRequestBody(req: IncomingMessage): boolean {
    const transferEncoding = req.headers['transfer-encoding']
    if (transferEncoding !== undefined) return true
    const length = req.headers['content-length']
    if (length === undefined) return false
    const parsed = Number(length)
    return Number.isFinite(parsed) && parsed > 0
  }

  async function readJson(req: IncomingMessage, optional: boolean): Promise<JsonRead> {
    if (!hasRequestBody(req)) {
      if (optional) return { ok: true, value: {} }
      return { ok: false, status: 400, error: { code: 'CONTROL_INVALID_INPUT', message: '请求体必须为 JSON 对象。' } }
    }
    const contentType = String(req.headers['content-type'] ?? '').toLowerCase()
    if (!contentType.startsWith('application/json')) {
      return { ok: false, status: 400, error: { code: 'CONTROL_INVALID_INPUT', message: '请求必须使用 application/json。' } }
    }
    const body = await readBody(req)
    if (!body.ok) {
      return body.tooLarge
        ? { ok: false, status: 413, error: { code: 'CONTROL_PAYLOAD_TOO_LARGE', message: '请求内容超过本地控制面限制。' } }
        : { ok: false, status: 400, error: { code: 'CONTROL_INVALID_INPUT', message: '无法读取请求内容。' } }
    }
    if (body.buffer.length === 0) {
      if (optional) return { ok: true, value: {} }
      return { ok: false, status: 400, error: { code: 'CONTROL_INVALID_INPUT', message: '请求体不能为空。' } }
    }
    try {
      const parsed: unknown = JSON.parse(body.buffer.toString('utf8'))
      if (isRecord(parsed)) return { ok: true, value: parsed }
      return { ok: false, status: 400, error: { code: 'CONTROL_INVALID_INPUT', message: '请求体必须为 JSON 对象。' } }
    } catch {
      return { ok: false, status: 400, error: { code: 'CONTROL_INVALID_INPUT', message: '请求体不是合法 JSON。' } }
    }
  }

  function sendReadFailure(res: ServerResponse, method: string, read: Extract<JsonRead, { ok: false }>): void {
    sendError(res, method, read.status, read.error.code, read.error.message)
  }

  async function handleApi(req: IncomingMessage, res: ServerResponse, method: string, pathname: string): Promise<void> {
    const originHeader = req.headers.origin
    const originMatches = typeof originHeader === 'string' && originHeader.toLowerCase() === origin.toLowerCase()
    if (originHeader !== undefined && !originMatches) {
      sendError(res, method, 403, 'CONTROL_ORIGIN_DENIED', '请求来源未被本地空间入口接受。')
      return
    }
    const safeMethod = method === 'GET' || method === 'HEAD'
    if (!safeMethod && !originMatches) {
      sendError(res, method, 403, 'CONTROL_ORIGIN_DENIED', '非只读请求必须来自同源控制页。')
      return
    }
    const fetchSite = req.headers['sec-fetch-site']
    if (typeof fetchSite === 'string' && fetchSite.toLowerCase() !== 'same-origin') {
      sendError(res, method, 403, 'CONTROL_ORIGIN_DENIED', '拒绝跨站请求。')
      return
    }

    // 唯一不要求 Bearer 的 API：一次性 bootstrap 换 access token（POST 已要求同源 Origin）。
    if (pathname === '/local/v1/control/session') {
      if (method !== 'POST') {
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 POST。')
        return
      }
      const read = await readJson(req, false)
      if (!read.ok) return sendReadFailure(res, method, read)
      const code = isRecord(read.value) ? read.value.code : undefined
      const grant = auth.exchangeBootstrapCode(code)
      if (grant === null) {
        sendError(res, method, 401, 'CONTROL_UNAUTHORIZED', '入口授权无效或已过期，请从本机启动器重新打开入口。')
        return
      }
      const value: ControlSessionValue = grant
      sendJson(res, method, 200, { ok: true, value })
      return
    }

    // 本机回环便捷重入：控制面只监听 127.0.0.1，且非安全方法已经通过精确 Host/Origin
    // 与 Sec-Fetch-Site 同源校验。直接在任意本机浏览器/内嵌面板打开控制页时，可重新
    // 取得控制面会话并进入已挂载空间，不再依赖容易丢失的一次性入口链接。
    if (pathname === '/local/v1/control/reenter') {
      if (method !== 'POST') {
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 POST。')
        return
      }
      const read = await readJson(req, true)
      if (!read.ok) return sendReadFailure(res, method, read)
      const issued = auth.issueBootstrapCode()
      const grant = auth.exchangeBootstrapCode(issued.code)
      if (grant === null) {
        sendError(res, method, 500, 'CONTROL_INTERNAL', '无法重新建立本地入口会话。')
        return
      }
      const value: ControlSessionValue = grant
      sendJson(res, method, 200, { ok: true, value })
      return
    }

    const token = bearerToken(req.headers.authorization)
    if (!auth.verifyAccessToken(token)) {
      sendError(res, method, 401, 'CONTROL_UNAUTHORIZED', '本地入口授权无效或已过期。')
      return
    }

    if (pathname === '/local/v1/health') {
      if (method !== 'GET' && method !== 'HEAD') {
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 GET。')
        return
      }
      sendJson(res, method, 200, {
        ok: true,
        value: { service: 'no996-space-control', version: 1, time: new Date(now()).toISOString() },
      })
      return
    }

    const rawSegments = pathname.split('/').filter((segment) => segment.length > 0)
    let segments: string[]
    try {
      segments = rawSegments.map((segment) => decodeURIComponent(segment))
    } catch {
      sendError(res, method, 400, 'CONTROL_INVALID_INPUT', '请求路径无效。')
      return
    }

    if (segments.length === 3 && segments[0] === 'local' && segments[1] === 'v1' && segments[2] === 'spaces') {
      if (method === 'GET' || method === 'HEAD') {
        const result = await plane.listSpaces()
        if (result.ok) sendJson(res, method, 200, result)
        else sendJson(res, method, statusFor(result.error.code), result)
        return
      }
      if (method === 'POST') {
        const read = await readJson(req, false)
        if (!read.ok) return sendReadFailure(res, method, read)
        const body = read.value as Record<string, unknown>
        const result = await plane.createSpace({
          label: body.label as string,
          ...(body.id === undefined ? {} : { id: body.id as string }),
        })
        sendJson(res, method, result.ok ? 201 : statusFor(result.error.code), result)
        return
      }
      sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 GET 或 POST。')
      return
    }

    if (segments.length === 5 && segments[0] === 'local' && segments[1] === 'v1' && segments[2] === 'spaces') {
      const spaceId = segments[3]
      const action = segments[4]
      if (action !== 'activate' && action !== 'start' && action !== 'stop' && action !== 'unmount'
        && action !== 'remount' && action !== 'mount' && action !== 'plugin-policy') {
        sendError(res, method, 404, 'CONTROL_NOT_FOUND', '未找到对应的本地空间接口。')
        return
      }
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST')
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '该接口只支持 POST。')
        return
      }
      if (action === 'activate') {
        const read = await readJson(req, false)
        if (!read.ok) return sendReadFailure(res, method, read)
        const body = read.value as Record<string, unknown>
        const result = await plane.activate({
          spaceId,
          windowId: body.windowId as string,
          expectedEpoch: body.expectedEpoch as number,
          ...(body.workspaceRef === undefined ? {} : { workspaceRef: body.workspaceRef as string | null }),
          ...(body.sessionId === undefined ? {} : { sessionId: body.sessionId as string | null }),
        })
        sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
        return
      }
      if (action === 'plugin-policy') {
        const read = await readJson(req, false)
        if (!read.ok) return sendReadFailure(res, method, read)
        const body = read.value as Record<string, unknown>
        const keys = Object.keys(body)
        if (keys.some((key) => key !== 'disabledPlugins') || !Array.isArray(body.disabledPlugins)
          || body.disabledPlugins.some((item) => typeof item !== 'string')) {
          sendError(res, method, 400, 'CONTROL_INVALID_INPUT', '插件策略请求体必须为 { disabledPlugins: string[] }，不允许其他字段。')
          return
        }
        const result = await plane.updatePluginPolicy(spaceId, { disabledPlugins: body.disabledPlugins })
        sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
        return
      }
      const read = await readJson(req, true)
      if (!read.ok) return sendReadFailure(res, method, read)
      if (action === 'start') {
        const result = await plane.startSpace(spaceId)
        sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
        return
      }
      if (action === 'stop') {
        const result = await plane.stopSpace(spaceId)
        sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
        return
      }
      if (action === 'unmount') {
        const result = await plane.unmountSpace(spaceId)
        sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
        return
      }
      // remount / mount
      const result = await plane.mountSpace(spaceId)
      sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
      return
    }

    if (segments.length === 3 && segments[0] === 'local' && segments[1] === 'v1' && segments[2] === 'windows') {
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST')
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 POST。')
        return
      }
      const read = await readJson(req, true)
      if (!read.ok) return sendReadFailure(res, method, read)
      const body = read.value as Record<string, unknown>
      const result = await plane.registerWindow(
        body.windowId === undefined ? {} : { windowId: body.windowId as string },
      )
      sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
      return
    }

    if (segments.length === 4 && segments[0] === 'local' && segments[1] === 'v1' && segments[2] === 'windows') {
      const windowId = segments[3]
      if (method !== 'GET' && method !== 'HEAD') {
        res.setHeader('Allow', 'GET')
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 GET。')
        return
      }
      const result = await plane.getWindow(windowId)
      sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
      return
    }

    if (segments.length === 5 && segments[0] === 'local' && segments[1] === 'v1' && segments[2] === 'windows'
      && segments[4] === 'binding') {
      const windowId = segments[3]
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST')
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '只支持 POST。')
        return
      }
      const read = await readJson(req, false)
      if (!read.ok) return sendReadFailure(res, method, read)
      const body = read.value as Record<string, unknown>
      const result = await plane.updateBinding(windowId, {
        epoch: body.epoch as number,
        ...(body.workspaceRef === undefined ? {} : { workspaceRef: body.workspaceRef as string | null }),
        ...(body.sessionId === undefined ? {} : { sessionId: body.sessionId as string | null }),
      })
      sendJson(res, method, result.ok ? 200 : statusFor(result.error.code), result)
      return
    }

    sendError(res, method, 404, 'CONTROL_NOT_FOUND', '未找到对应的本地空间接口。')
  }

  async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const method = (req.method ?? 'GET').toUpperCase()
    const rawUrl = req.url ?? '/'
    if (!rawUrl.startsWith('/') || rawUrl.startsWith('//')) {
      sendError(res, method, 400, 'CONTROL_INVALID_INPUT', '请求目标无效。')
      return
    }
    let parsed: URL
    try {
      parsed = new URL(rawUrl, origin)
    } catch {
      sendError(res, method, 400, 'CONTROL_INVALID_INPUT', '请求目标无效。')
      return
    }
    // 入口可能尚未完成 listen 回调（正常请求不会发生）。
    if (expectedHost === '') {
      sendError(res, method, 503, 'CONTROL_INTERNAL', '本地空间入口尚未就绪。')
      return
    }
    // Host 精确校验（DNS rebinding 防护）；不接受无端口/其他主机名。
    const hostHeader = req.headers.host
    if (typeof hostHeader !== 'string' || hostHeader.toLowerCase() !== expectedHost.toLowerCase()) {
      sendError(res, method, 403, 'CONTROL_ORIGIN_DENIED', 'Host 校验失败。')
      return
    }
    if (req.headers.upgrade !== undefined) {
      sendError(res, method, 426, 'CONTROL_METHOD_NOT_ALLOWED', '本地空间入口不提供 WebSocket 或代理升级。')
      return
    }
    const pathname = parsed.pathname

    if (pathname === '/' || pathname === '/index.html' || pathname === '/control/app.js'
      || pathname === '/control/app.css') {
      if (method !== 'GET' && method !== 'HEAD') {
        res.setHeader('Allow', 'GET')
        sendError(res, method, 405, 'CONTROL_METHOD_NOT_ALLOWED', '静态入口只支持 GET。')
        return
      }
      // 允许从官方 Host 手动导航回来（无 Origin）；若带 Origin 则必须同源。
      const originHeader = req.headers.origin
      if (originHeader !== undefined && (typeof originHeader !== 'string' || originHeader.toLowerCase() !== origin.toLowerCase())) {
        sendError(res, method, 403, 'CONTROL_ORIGIN_DENIED', '请求来源未被本地空间入口接受。')
        return
      }
      if (pathname === '/control/app.js') {
        writePayload(res, method, 200, 'text/javascript; charset=utf-8', CONTROL_PAGE_JS)
      } else if (pathname === '/control/app.css') {
        writePayload(res, method, 200, 'text/css; charset=utf-8', CONTROL_PAGE_CSS)
      } else {
        // Direct browser navigation to `/`: skip the intermediate loading page completely
        // by activating the default mounted space server-side and issuing a 302 redirect
        // straight to the space Host entry URL (falls back to CONTROL_PAGE_HTML on error).
        const wantsHtml = typeof req.headers.accept === 'string' && req.headers.accept.includes('text/html')
        if (pathname === '/' && (req.url ?? '') === '/' && wantsHtml) {
          try {
            const listed = await plane.listSpaces()
            const list = listed.ok ? listed.value.spaces : []
            const target = list.find((s) => s.summary.mounted && s.summary.id === 'space-main')
              ?? list.find((s) => s.summary.mounted)
            if (target) {
              const win = await plane.registerWindow()
              if (win.ok) {
                const activated = await plane.activate({
                  spaceId: target.summary.id,
                  windowId: win.value.window.windowId,
                  expectedEpoch: win.value.window.epoch,
                })
                if (activated.ok && activated.value.entry?.url) {
                  res.writeHead(302, {
                    Location: activated.value.entry.url,
                    'Cache-Control': 'no-store',
                    'Referrer-Policy': 'no-referrer',
                    'X-Content-Type-Options': 'nosniff',
                  })
                  res.end()
                  return
                }
              }
            }
          } catch {
            // Fall through to CONTROL_PAGE_HTML fallback below.
          }
        }
        writePayload(res, method, 200, 'text/html; charset=utf-8', CONTROL_PAGE_HTML, {
          'Content-Security-Policy': PAGE_CSP,
        })
      }
      return
    }

    if (pathname === '/local/v1' || pathname.startsWith('/local/v1/')) {
      await handleApi(req, res, method, pathname)
      return
    }

    sendError(res, method, 404, 'CONTROL_NOT_FOUND', '未找到对应资源；本地空间入口不代理 /api 或官方 Host 请求。')
  }

  const sockets = new Set<Socket>()
  const server: Server = createServer((req, res) => {
    void handleRequest(req, res).catch((error: unknown) => {
      try {
        onUnexpectedError(error)
      } catch {
        // 诊断钩子失败不影响安全响应。
      }
      if (res.headersSent) {
        res.destroy()
        return
      }
      try {
        sendError(res, (req.method ?? 'GET').toUpperCase(), 500, 'CONTROL_INTERNAL', '本地空间入口处理请求失败，请重试。')
      } catch {
        res.destroy()
      }
    })
  })
  server.requestTimeout = MAX_REQUEST_TIMEOUT_MS
  server.headersTimeout = MAX_REQUEST_TIMEOUT_MS
  // Browsers may reuse an idle keep-alive socket just as it ages out. Keep it
  // alive longer than the ordinary navigation gap and never turn an already
  // reset client socket into an HTTP 400 that the browser attributes to its
  // next request on the same connection.
  server.keepAliveTimeout = 65_000
  server.maxHeadersCount = 64
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })
  server.on('upgrade', (_req, socket) => {
    try {
      socket.write('HTTP/1.1 426 Upgrade Required\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
    } catch {
      // ignore
    }
    socket.destroy()
  })
  server.on('clientError', (error, socket) => {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
    if (code === 'ECONNRESET' || code === 'EPIPE' || code === 'ETIMEDOUT' || !socket.writable) {
      socket.destroy()
      return
    }
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
  })

  await new Promise<void>((resolveListen, rejectListen) => {
    const onError = (error: unknown): void => {
      server.off('listening', onListening)
      rejectListen(error)
    }
    const onListening = (): void => {
      server.off('error', onError)
      resolveListen()
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen({ host: CONTROL_HOST, port: options.port, exclusive: true })
  })

  const address = server.address()
  if (address === null || typeof address === 'string') {
    server.close()
    throw new Error('control server did not bind a TCP loopback port')
  }
  const boundPort = address.port
  origin = `http://${CONTROL_HOST}:${boundPort}`
  expectedHost = `${CONTROL_HOST}:${boundPort}`
  bootstrapUrl = buildBootstrapUrl(origin, initialBootstrap.code, false)

  let closePromise: Promise<void> | null = null
  const handle: ControlServerHandle = {
    host: CONTROL_HOST,
    port: boundPort,
    origin,
    url: `${origin}/`,
    bootstrapUrl,
    bootstrapExpiresAt,
    issueBootstrapUrl(opts?: { readonly auto?: boolean }) {
      const grant = auth.issueBootstrapCode()
      return { url: buildBootstrapUrl(origin, grant.code, opts?.auto === true), expiresAt: grant.expiresAt }
    },
    plane,
    close() {
      if (closePromise !== null) return closePromise
      closePromise = (async () => {
        auth.revokeAll()
        await plane.dispose().catch(() => undefined)
        await new Promise<void>((resolveClose) => {
          let settled = false
          const finish = (): void => {
            if (settled) return
            settled = true
            clearTimeout(timer)
            resolveClose()
          }
          const timer = setTimeout(() => {
            for (const socket of sockets) socket.destroy()
            try {
              server.closeAllConnections?.()
            } catch {
              // ignore
            }
            finish()
          }, shutdownTimeoutMs)
          timer.unref?.()
          server.close(() => finish())
          try {
            server.closeIdleConnections?.()
          } catch {
            // ignore
          }
        })
      })()
      return closePromise
    },
  }
  return handle
}
