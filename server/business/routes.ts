import type { IncomingMessage, ServerResponse } from 'node:http'
import type { SystemOverview } from '../../shared/system-contract.ts'

const MAX_BODY_BYTES = 64 * 1024
const API = '/local/v1'

export interface BusinessRouteResult {
  status: number
  body: unknown
}

export interface BusinessRouteRequest {
  method: string
  path: string
  body: unknown
}

/** Domain adapters are supplied by the business Host plugin. */
export interface BusinessRouteBackend {
  systemOverview(): SystemOverview
  capabilityCatalog?: () => BusinessRouteResult | Promise<BusinessRouteResult>
  panelRoute?: (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
  teamRoute?: (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
  deliverableRoute?: (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
  stage3Route?: (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
  collaborationRoute?: (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
  deliveryRoute?: (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
  v2Route?: (request: BusinessRouteRequest) => BusinessRouteResult | Promise<BusinessRouteResult | null> | null
}

class BodyError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function readBoundedJson(req: IncomingMessage, allowEmpty: boolean): Promise<unknown> {
  return new Promise((resolveBody, rejectBody) => {
    const lengthHeader = req.headers['content-length']
    let expected: number | null = null
    if (typeof lengthHeader === 'string' && /^\d+$/.test(lengthHeader)) {
      expected = Number(lengthHeader)
      if (!Number.isSafeInteger(expected) || expected > MAX_BODY_BYTES) {
        rejectBody(new BodyError(413, '请求内容超过工作台限制'))
        return
      }
    }
    const mediaType =
      typeof req.headers['content-type'] === 'string'
        ? req.headers['content-type'].split(';', 1)[0].trim().toLowerCase()
        : null
    if (expected === 0 && allowEmpty) {
      resolveBody(undefined)
      return
    }
    if (mediaType !== 'application/json') {
      rejectBody(new BodyError(400, '请求必须使用 application/json'))
      return
    }
    const chunks: Buffer[] = []
    let total = 0
    let done = false
    const finish = (fn: () => void): void => {
      if (done) return
      done = true
      clearTimeout(timer)
      fn()
    }
    const timer = setTimeout(() => {
      finish(() => rejectBody(new BodyError(408, '读取请求体超时')))
      try {
        req.destroy()
      } catch {
        // already gone
      }
    }, 10_000)
    timer.unref?.()
    req.on('data', (chunk: Buffer | string) => {
      if (done) return
      const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
      total += buffer.byteLength
      if (total > MAX_BODY_BYTES) {
        finish(() => rejectBody(new BodyError(413, '请求内容超过工作台限制')))
        return
      }
      chunks.push(buffer)
    })
    req.on('end', () => {
      finish(() => {
        if (total === 0) {
          if (allowEmpty) resolveBody(undefined)
          else rejectBody(new BodyError(400, '请求体不能为空'))
          return
        }
        try {
          const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, total))
          resolveBody(JSON.parse(text) as unknown)
        } catch {
          rejectBody(new BodyError(400, '请求体不是有效的 JSON 文本'))
        }
      })
    })
    req.on('error', () => finish(() => rejectBody(new BodyError(400, '读取请求体失败'))))
    req.on('aborted', () => finish(() => rejectBody(new BodyError(400, '请求已中断'))))
  })
}

function writeJson(res: ServerResponse, status: number, body: unknown): void {
  const raw = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Length', String(Buffer.byteLength(raw)))
  res.end(raw)
}

function failureBody(code: string, message: string, action = 'review'): { error: { code: string; message: string; action: string } } {
  return { error: { code, message, action } }
}

function errorStatus(code: string): number {
  switch (code) {
    case 'INVALID_INPUT':
      return 400
    case 'NOT_FOUND':
      return 404
    case 'REQUEST_CONFLICT':
    case 'BUSY':
      return 409
    case 'INPUT_TOO_LARGE':
      return 413
    case 'RATE_LIMITED':
    case 'QUOTA_EXHAUSTED':
      return 429
    case 'STORAGE_UNAVAILABLE':
    case 'RUNTIME_FAILED':
      return 503
    default:
      return 500
  }
}

/**
 * Handles authenticated business routes. Official Host authentication,
 * Host/Origin fence and owner Peer checks happen before this dispatcher.
 * Only business domains served by the new business Host plugin are mounted.
 */
export function createBusinessRouteHandler(input: {
  backend: BusinessRouteBackend
}): (context: {
  req: IncomingMessage
  res: ServerResponse
  method: string
  path: string
}) => Promise<boolean> {
  const { backend } = input
  const known = /^\/local\/v1\/(?:system\/overview|capabilities\/catalog|panels(?:\/|$)|team(?:\/|$)|deliverables(?:\/|$)|stage3(?:\/|$)|collaboration(?:\/|$)|studio-deliveries(?:\/|$)|v2(?:\/|$))/

  return async (context) => {
    const { req, res, method, path } = context
    if (!known.test(path)) return false

    try {
      const isPostLike = method === 'POST'
      const body = isPostLike ? await readBoundedJson(req, false) : undefined

      if (path === `${API}/system/overview`) {
        if (method !== 'GET') {
          writeJson(res, 405, failureBody('INVALID_INPUT', '不支持的请求方法'))
          return true
        }
        writeJson(res, 200, backend.systemOverview())
        return true
      }

      if (path === `${API}/capabilities/catalog`) {
        if (method !== 'POST' && method !== 'GET') {
          writeJson(res, 405, failureBody('INVALID_INPUT', '不支持的请求方法'))
          return true
        }
        if (!backend.capabilityCatalog) {
          writeJson(res, 503, failureBody('STORAGE_UNAVAILABLE', '当前工作台未提供能力目录'))
          return true
        }
        const cap = await backend.capabilityCatalog()
        writeJson(res, cap.status, cap.body)
        return true
      }

      let result: BusinessRouteResult | null = null
      if (path.startsWith(`${API}/panels`)) {
        result = backend.panelRoute ? await backend.panelRoute({ method, path, body }) : null
      } else if (path.startsWith(`${API}/team`)) {
        result = backend.teamRoute ? await backend.teamRoute({ method, path, body }) : null
      } else if (path.startsWith(`${API}/deliverables`)) {
        result = backend.deliverableRoute ? await backend.deliverableRoute({ method, path, body }) : null
      } else if (path.startsWith(`${API}/stage3`)) {
        result = backend.stage3Route ? await backend.stage3Route({ method, path, body }) : null
      } else if (path.startsWith(`${API}/collaboration`)) {
        result = backend.collaborationRoute
          ? await backend.collaborationRoute({ method, path, body })
          : null
      } else if (path.startsWith(`${API}/studio-deliveries`)) {
        result = backend.deliveryRoute
          ? await backend.deliveryRoute({ method, path, body })
          : null
      } else if (path.startsWith(`${API}/v2`)) {
        result = backend.v2Route
          ? await backend.v2Route({ method, path, body })
          : null
      }
      if (!result) {
        writeJson(res, 404, failureBody('NOT_FOUND', '未找到对应的业务功能入口', 'none'))
        return true
      }
      writeJson(res, result.status, result.body)
      return true
    } catch (error) {
      const record = error !== null && typeof error === 'object' ? (error as Record<string, unknown>) : {}
      if (error instanceof BodyError) {
        writeJson(res, error.status, failureBody(error.status === 413 ? 'INPUT_TOO_LARGE' : 'INVALID_INPUT', error.message))
        return true
      }
      const code = typeof record.code === 'string' ? record.code : 'INTERNAL_ERROR'
      const safeMessage =
        typeof record.message === 'string' && record.message.length > 0 && !/[/\\]/.test(record.message)
          ? record.message.slice(0, 300)
          : '本地服务处理请求失败'
      const action = typeof record.action === 'string' ? record.action : 'review'
      const status = typeof record.status === 'number' && record.status >= 400 && record.status <= 599
        ? record.status
        : errorStatus(code)
      if (status >= 500 && code === 'INTERNAL_ERROR') {
        try {
          console.error('[workbench-business] route failure')
        } catch {
          // ignore
        }
      }
      writeJson(res, status, failureBody(code, safeMessage, action))
      return true
    }
  }
}
