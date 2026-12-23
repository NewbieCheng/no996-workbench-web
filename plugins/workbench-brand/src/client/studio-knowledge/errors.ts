/**
 * Typed errors for the brand-side Knowledge/Memory same-origin clients.
 *
 * The documented `{ error: { code, message, action } }` envelope is mapped
 * without ever placing raw response text into the error.
 */
export class StudioKnowledgeError extends Error {
  status: number
  code: string
  action: string | null

  constructor(message: string, status: number, code = 'UNKNOWN', action: string | null = null) {
    super(message)
    this.name = 'StudioKnowledgeError'
    this.status = status
    this.code = code
    this.action = action
  }
}

export class StudioMemoryError extends Error {
  status: number
  code: string
  action: string | null

  constructor(message: string, status: number, code = 'UNKNOWN', action: string | null = null) {
    super(message)
    this.name = 'StudioMemoryError'
    this.status = status
    this.code = code
    this.action = action
  }
}

export interface ClientError extends Error {
  status: number
  code: string
  action: string | null
}

export type ClientErrorFactory = (message: string, status: number, code: string, action?: string | null) => ClientError

export function createKnowledgeError(
  message: string,
  status: number,
  code: string,
  action: string | null = null,
): StudioKnowledgeError {
  return new StudioKnowledgeError(message, status, code, action)
}

export function createMemoryError(
  message: string,
  status: number,
  code: string,
  action: string | null = null,
): StudioMemoryError {
  return new StudioMemoryError(message, status, code, action)
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function fallbackHttpMessage(status: number): string {
  switch (status) {
    case 400:
      return '请求参数不合法，请检查后重试。'
    case 401:
      return '未授权或登录已失效，请重新连接当前空间。'
    case 403:
      return '当前身份无权访问该数据。'
    case 404:
      return '接口未挂载或目标不存在。'
    case 409:
      return '数据已发生变化，请刷新后重试。'
    case 413:
      return '内容超过大小上限。'
    case 423:
      return '当前为只读模式，不能修改数据。'
    default:
      return `请求失败（HTTP ${status}）`
  }
}

export function mapHttpFailure(status: number, payload: unknown, make: ClientErrorFactory): ClientError {
  let code = `HTTP_${status}`
  let message = fallbackHttpMessage(status)
  let action: string | null = null
  if (isRecord(payload) && isRecord(payload.error)) {
    const envelope = payload.error
    if (typeof envelope.code === 'string' && envelope.code.trim().length > 0) {
      code = envelope.code.trim().slice(0, 80)
    }
    if (typeof envelope.message === 'string' && envelope.message.trim().length > 0) {
      message = envelope.message.trim().slice(0, 500)
    }
    if (typeof envelope.action === 'string' && envelope.action.trim().length > 0) {
      action = envelope.action.trim().slice(0, 80)
    }
  }
  return make(message, status, code, action)
}

export function normalizeRequestFailure(error: unknown, make: ClientErrorFactory): ClientError {
  if (error instanceof StudioKnowledgeError || error instanceof StudioMemoryError) {
    return error
  }
  if (isRecord(error)) {
    const status = typeof error.status === 'number' && Number.isFinite(error.status) ? error.status : null
    if (status !== null) {
      const payload = error.body !== undefined ? error.body : error.payload
      if (payload !== undefined) return mapHttpFailure(status, payload, make)
      if (typeof error.code === 'string' && error.code.length > 0) {
        const message = typeof error.message === 'string' && error.message.length > 0
          ? error.message.slice(0, 500)
          : fallbackHttpMessage(status)
        const action = typeof error.action === 'string' ? error.action.slice(0, 80) : null
        return make(message, status, error.code.slice(0, 80), action)
      }
    }
  }
  return make('无法连接到当前空间的服务，请确认官方 Host 仍在运行。', 0, 'NETWORK_ERROR', 'retry')
}
