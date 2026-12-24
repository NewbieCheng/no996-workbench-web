/**
 * No996 Workbench Knowledge — error type, HTTP JSON envelopes and the single
 * error→response mapping shared by every route and the bootstrap job.
 */
import { MAX_BODY_BYTES } from './config.js'

export function sendJson(response, status, body) {
  if (response.writableEnded || response.destroyed) return
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

export function sendError(response, status, code, message, action = 'none') {
  sendJson(response, status, { error: { code, message, action } })
}

export function readBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let size = 0
    let settled = false
    request.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        settled = true
        rejectBody(Object.assign(new Error('request body too large'), { code: 'BODY_TOO_LARGE' }))
        try { request.resume() } catch { /* ignore */ }
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (settled) return
      settled = true
      resolveBody(Buffer.concat(chunks))
    })
    request.on('error', (error) => {
      if (settled) return
      settled = true
      rejectBody(Object.assign(new Error('request body unreadable'), { code: 'BODY_READ_ERROR', cause: error }))
    })
  })
}

const ROOT_MESSAGES = {
  DATA_ROOT_REQUIRED: '请填写知识库目录',
  DATA_ROOT_NOT_ABSOLUTE: '知识库目录必须是绝对路径',
  DATA_ROOT_UNSAFE: '知识库目录不能是系统盘根、用户主目录或 Host 数据目录',
  DATA_ROOT_CONFLICT_MEMORY: '知识库目录不能与 MyBrain 或记忆引擎目录重叠',
  DATA_ROOT_UNCONFIGURED: '尚未配置知识库目录',
  SETTINGS_WRITE_FAILED: '无法保存知识库设置',
}

export function rootMessage(code) {
  return ROOT_MESSAGES[code] ?? '知识库目录不可用'
}

/* ------------------------------ KnowledgeError --------------------------- */

export class KnowledgeError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

/* --------------------------- bridge error helpers ------------------------ */

const BRIDGE_REASON_MESSAGES = {
  DATA_ROOT_UNCONFIGURED: '知识库尚未配置数据目录',
  DATA_ROOT_REQUIRED: '知识库目录未配置',
  DATA_ROOT_NOT_ABSOLUTE: '知识库目录必须是绝对路径',
  DATA_ROOT_UNSAFE: '知识库目录不可用',
  DATA_ROOT_CONFLICT_MEMORY: '知识库目录与记忆存储冲突',
  ROOT_MISSING: '知识库根目录当前不可用',
  NOT_INITIALIZED: '知识库尚未初始化',
  LIBRARY_LOCKED: '知识库正被另一个实例写入，当前实例为只读',
  LIBRARY_DISPOSED: '知识库服务已停用',
  LIBRARY_UNAVAILABLE: '知识库当前不可用',
  LOAD_FAILED: '知识库加载失败',
  OFFER_FAILED: '归集写入失败，请稍后重试',
}

export function bridgeReasonMessage(code) {
  return BRIDGE_REASON_MESSAGES[code] || '知识库当前不可用'
}

export function bridgeReasonStatus(code) {
  if (code === 'LIBRARY_LOCKED') return 423
  if (code === 'ROOT_MISSING' || code === 'NOT_INITIALIZED') return 409
  return 503
}

export function bridgeOfferRejected(code, message, status) {
  const error = { code: String(code || 'OFFER_FAILED'), message: String(message || bridgeReasonMessage('OFFER_FAILED')) }
  if (Number.isInteger(status)) error.status = status
  return { ok: false, duplicate: false, status: 'rejected', error }
}

/* ----------------------------- route error map --------------------------- */

/**
 * Translate any thrown route error into the public JSON error envelope without
 * echoing request bodies, credentials, absolute paths or stack traces.
 * KnowledgeError instances keep their status/code/message; filesystem codes map
 * to fixed safe messages; anything else collapses to INTERNAL_ERROR.
 */
export function sendRouteError(response, error) {
  if (response.writableEnded || response.destroyed) return
  if (!response.headersSent) {
    if (error instanceof KnowledgeError) {
      if (error.suggestedTarget !== undefined) {
        sendJson(response, error.status, { error: { code: error.code, message: error.message, action: 'chooseTarget', suggestedTarget: error.suggestedTarget } })
      } else {
        sendError(response, error.status, error.code, error.message)
      }
    } else if (error?.code === 'ENOENT') sendError(response, 404, 'NOT_FOUND', '目标不存在')
    else if (error?.code === 'EACCES' || error?.code === 'EPERM') sendError(response, 403, 'ACCESS_DENIED', '没有访问该路径的权限')
    else if (error?.code === 'ENOTDIR' || error?.code === 'EISDIR') sendError(response, 400, 'INVALID_PATH', '资源路径无效')
    else if (error?.code === 'EEXIST') sendError(response, 409, 'ALREADY_EXISTS', '目标已存在')
    else sendError(response, 500, 'INTERNAL_ERROR', '知识库处理请求失败，请稍后重试')
  } else {
    try { response.end() } catch { /* ignore */ }
  }
}
