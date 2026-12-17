import type { ErrorAction, ErrorBody, ErrorCode } from '../../shared/workbench-contract.ts'

export type PanelErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'REQUEST_CONFLICT' | 'STORAGE_UNAVAILABLE'

interface PanelErrorDefaults {
  readonly status: number
  readonly errorCode: ErrorCode
  readonly action: ErrorAction
  readonly message: string
}

const DEFAULTS: Readonly<Record<PanelErrorCode, PanelErrorDefaults>> = {
  INVALID_INPUT: { status: 400, errorCode: 'INVALID_INPUT', action: 'none', message: '输入内容不符合要求' },
  NOT_FOUND: { status: 404, errorCode: 'NOT_FOUND', action: 'none', message: '未找到对应记录' },
  REQUEST_CONFLICT: { status: 409, errorCode: 'REQUEST_CONFLICT', action: 'review', message: '记录已变化或请求标识冲突，请重新读取后再操作' },
  STORAGE_UNAVAILABLE: { status: 503, errorCode: 'STORAGE_UNAVAILABLE', action: 'review', message: '本地面板数据暂时无法读写' },
}

function cleanMessage(message: string | undefined, fallback: string): string {
  const text = typeof message === 'string' && message.trim() !== '' ? message.trim() : fallback
  return [...text].slice(0, 500).join('')
}

/** Contract-safe error raised by panel storage, service and routes. */
export class PanelError extends Error {
  readonly code: PanelErrorCode
  readonly action: ErrorAction
  readonly status: number
  readonly errorCode: ErrorCode

  constructor(code: PanelErrorCode, message?: string) {
    const defaults = DEFAULTS[code]
    super(cleanMessage(message, defaults.message))
    this.name = 'PanelError'
    this.code = code
    this.action = defaults.action
    this.status = defaults.status
    this.errorCode = defaults.errorCode
  }
}

export function isPanelError(value: unknown): value is PanelError {
  return value instanceof PanelError
}

export function panelErrorBody(code: PanelErrorCode, message?: string): ErrorBody {
  const defaults = DEFAULTS[code]
  return {
    error: {
      code: defaults.errorCode,
      message: cleanMessage(message, defaults.message),
      action: defaults.action,
    },
  }
}

export interface PanelRouteFailure {
  status: number
  body: ErrorBody
}

/** Convert any thrown value into an ErrorBody-compatible response; internals never leak. */
export function panelErrorResponse(error: unknown): PanelRouteFailure {
  if (error instanceof PanelError) {
    return { status: error.status, body: panelErrorBody(error.code, error.message) }
  }
  return {
    status: 500,
    body: { error: { code: 'INTERNAL_ERROR', message: '面板服务处理失败', action: 'review' } },
  }
}

interface ZodIssueLike {
  path: readonly (string | number | symbol)[]
  message: string
}

/** Compact, user-safe summary of a Zod validation failure (first two issues). */
export function formatZodMessage(error: { issues: readonly ZodIssueLike[] }): string {
  const issues = Array.isArray(error?.issues) ? error.issues : []
  const parts = issues.slice(0, 2).map((issue) => {
    const path = issue.path.map((segment: string | number | symbol) => String(segment)).join('.')
    return path === '' ? issue.message : `${path}: ${issue.message}`
  })
  const text = parts.length > 0 ? `输入不符合要求：${parts.join('；')}` : '输入不符合要求'
  return [...text].slice(0, 480).join('')
}
