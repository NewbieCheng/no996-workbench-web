import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Scope, WorkbenchPort } from '../../shared/workbench-port.ts'
import {
  ConversationArchiveRequestSchema,
  ConversationListRequestSchema,
  ConversationRenameRequestSchema,
  ConversationSelectRequestSchema,
  ConversationTranscriptRequestSchema,
} from '../../shared/conversation-contract.ts'
import type { SystemOverview } from '../../shared/system-contract.ts'

const MAX_BODY_BYTES = 64 * 1024
const API = '/local/v1'

export interface DomainRouteResult {
  status: number
  body: unknown
}

export interface DomainRouteRequest {
  method: string
  path: string
  body: unknown
}

/**
 * Domain adapters are supplied by main.ts. Keeping them as closures here avoids
 * coupling the transport layer to service construction or tests.
 */
export interface DomainRouteBackend {
  systemOverview(): SystemOverview
  brainRoute?: (request: DomainRouteRequest) => Promise<DomainRouteResult | null>
  panelRoute?: (request: DomainRouteRequest) => Promise<DomainRouteResult | null>
  teamRoute?: (request: DomainRouteRequest) => Promise<DomainRouteResult | null>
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
        rejectBody(new BodyError(413, '请求内容超过本地工作台限制'))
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
        finish(() => rejectBody(new BodyError(413, '请求内容超过本地工作台限制')))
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

function parseStrict<T>(
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } },
  value: unknown,
): T | null {
  const parsed = schema.safeParse(value)
  return parsed.success ? parsed.data : null
}

function requireConversationDirectory(
  workbench: WorkbenchPort,
): workbench is WorkbenchPort &
  Required<
    Pick<
      WorkbenchPort,
      'listConversations' | 'selectConversation' | 'renameConversation' | 'archiveConversation' | 'getTranscript'
    >
  > {
  return (
    typeof workbench.listConversations === 'function' &&
    typeof workbench.selectConversation === 'function' &&
    typeof workbench.renameConversation === 'function' &&
    typeof workbench.archiveConversation === 'function' &&
    typeof workbench.getTranscript === 'function'
  )
}

/**
 * Handles authenticated extra routes. Loopback Host, exact Origin, Bearer token,
 * single access scope and the no-query rule have already been verified in http.ts.
 */
export function createDomainRouteHandler(input: {
  workbench: WorkbenchPort
  backend: DomainRouteBackend
}): (context: {
  req: IncomingMessage
  res: ServerResponse
  method: string
  path: string
  scope: Readonly<Scope>
}) => Promise<boolean> {
  const { workbench, backend } = input
  const known =
    /^\/local\/v1\/(?:system\/overview|conversation-list|conversation-transcript|conversations\/[^/]+\/(?:select|rename|archive)|brain(?:\/|$)|panels(?:\/|$)|team(?:\/|$))/

  return async (context) => {
    const { req, res, method, path } = context
    const scope: Scope = { workspaceId: context.scope.workspaceId, principalId: context.scope.principalId }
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

      if (path === `${API}/conversation-list`) {
        if (method !== 'POST') {
          writeJson(res, 405, failureBody('INVALID_INPUT', '不支持的请求方法'))
          return true
        }
        if (!requireConversationDirectory(workbench)) {
          writeJson(res, 503, failureBody('STORAGE_UNAVAILABLE', '当前工作台未提供会话目录能力'))
          return true
        }
        const request = parseStrict(ConversationListRequestSchema, body)
        if (!request) {
          writeJson(res, 400, failureBody('INVALID_INPUT', '会话列表请求不符合要求'))
          return true
        }
        const result = await workbench.listConversations(scope, request)
        writeJson(res, 200, result)
        return true
      }

      if (path === `${API}/conversation-transcript`) {
        if (method !== 'POST') {
          writeJson(res, 405, failureBody('INVALID_INPUT', '不支持的请求方法'))
          return true
        }
        if (!requireConversationDirectory(workbench)) {
          writeJson(res, 503, failureBody('STORAGE_UNAVAILABLE', '当前工作台未提供原文读取能力'))
          return true
        }
        const request = parseStrict(ConversationTranscriptRequestSchema, body)
        if (!request) {
          writeJson(res, 400, failureBody('INVALID_INPUT', '原文读取请求不符合要求'))
          return true
        }
        writeJson(res, 200, await workbench.getTranscript(scope, request))
        return true
      }

      const conversationMatch = /^\/local\/v1\/conversations\/([^/]+)\/(select|rename|archive)$/.exec(path)
      if (conversationMatch) {
        if (method !== 'POST') {
          writeJson(res, 405, failureBody('INVALID_INPUT', '不支持的请求方法'))
          return true
        }
        if (!requireConversationDirectory(workbench)) {
          writeJson(res, 503, failureBody('STORAGE_UNAVAILABLE', '当前工作台未提供会话目录能力'))
          return true
        }
        const conversationId = conversationMatch[1] ?? ''
        const action = conversationMatch[2]
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversationId)) {
          writeJson(res, 404, failureBody('NOT_FOUND', '未找到对应会话'))
          return true
        }
        if (action === 'select') {
          const request = parseStrict(ConversationSelectRequestSchema, body)
          if (!request) throw Object.assign(new Error('会话选择请求不符合要求'), { code: 'INVALID_INPUT' })
          writeJson(res, 200, await workbench.selectConversation(scope, conversationId, request))
          return true
        }
        if (action === 'rename') {
          const request = parseStrict(ConversationRenameRequestSchema, body)
          if (!request) throw Object.assign(new Error('会话重命名请求不符合要求'), { code: 'INVALID_INPUT' })
          writeJson(res, 200, await workbench.renameConversation(scope, conversationId, request))
          return true
        }
        const request = parseStrict(ConversationArchiveRequestSchema, body)
        if (!request) throw Object.assign(new Error('会话归档请求不符合要求'), { code: 'INVALID_INPUT' })
        writeJson(res, 200, await workbench.archiveConversation(scope, conversationId, request))
        return true
      }

      let result: DomainRouteResult | null = null
      if (path.startsWith(`${API}/brain`)) {
        result = backend.brainRoute ? await backend.brainRoute({ method, path, body }) : null
      } else if (path.startsWith(`${API}/panels`)) {
        result = backend.panelRoute ? await backend.panelRoute({ method, path, body }) : null
      } else if (path.startsWith(`${API}/team`)) {
        result = backend.teamRoute ? await backend.teamRoute({ method, path, body }) : null
      }
      if (!result) {
        writeJson(res, 404, failureBody('NOT_FOUND', '未找到对应的本地功能入口', 'none'))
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
        typeof record.message === 'string' && record.message.length > 0 && !/[\\/]/.test(record.message)
          ? record.message.slice(0, 300)
          : '本地服务处理请求失败'
      const action = typeof record.action === 'string' ? record.action : 'review'
      const status = typeof record.status === 'number' && record.status >= 400 && record.status <= 599
        ? record.status
        : errorStatus(code)
      if (status >= 500 && code === 'INTERNAL_ERROR') {
        try {
          console.error('[local-workbench] domain route failure')
        } catch {
          // ignore
        }
      }
      writeJson(res, status, failureBody(code, safeMessage, action))
      return true
    }
  }
}
