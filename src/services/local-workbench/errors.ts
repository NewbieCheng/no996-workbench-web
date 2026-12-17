import type { ErrorCode, ErrorAction, Failure } from '../../../shared/workbench-contract.ts'

/**
 * 公开、可展示的错误文案。服务端 Failure.message 本身也是白名单文案；
 * 客户端只在拿不到服务端 Failure 时用这里的兜底，不把底层异常原文透出。
 */
export const FAILURE_FALLBACK_MESSAGES: Record<ErrorCode, string> = {
  LOCAL_AUTH_REQUIRED: '本地访问授权无效或已过期，请从本机启动入口重新进入工作台。',
  ORIGIN_DENIED: '请求来源校验未通过，已拒绝本次操作。',
  NOT_FOUND: '没有找到对应的会话或运行记录。',
  INVALID_INPUT: '输入内容无效，请修改后再试。',
  INPUT_TOO_LARGE: '输入超过了长度限制，请缩短后再发送。',
  REQUEST_CONFLICT: '该请求标识已用于不同的内容，请重新编辑后再发送。',
  BUSY: '当前会话还有正在进行的轮次，请等待完成或先停止它。',
  SETUP_REQUIRED: '本地工作台尚未完成订阅配置。',
  SUBSCRIPTION_AUTH: '订阅授权未完成或已失效，需要在本机原生设置页重新登录。',
  MODEL_UNAVAILABLE: '当前选择的模型不可用，请在本机原生设置页重新选择可用模型。',
  QUOTA_EXHAUSTED: '订阅额度可能不足或已受限，请在本机原生设置页核对用量与重置窗口。',
  RATE_LIMITED: '模型服务暂时限制了请求频率，请稍后再由你手动重试。',
  STORAGE_UNAVAILABLE: '本地工作台存储暂时不可写，已停止自动推进。',
  RESUME_FAILED: '恢复上一次原生会话失败，没有自动创建替代会话。',
  OUTCOME_UNKNOWN: '本次请求的结果暂时无法确认，请先核对当前会话，不要立即重复发送。',
  RUNTIME_FAILED: '本地模型服务暂时无法正常运行。',
  INTERNAL_ERROR: '本地工作台服务内部出现异常。',
}

const KNOWN_CODES = new Set<string>([
  'LOCAL_AUTH_REQUIRED',
  'ORIGIN_DENIED',
  'NOT_FOUND',
  'INVALID_INPUT',
  'INPUT_TOO_LARGE',
  'REQUEST_CONFLICT',
  'BUSY',
  'SETUP_REQUIRED',
  'SUBSCRIPTION_AUTH',
  'MODEL_UNAVAILABLE',
  'QUOTA_EXHAUSTED',
  'RATE_LIMITED',
  'STORAGE_UNAVAILABLE',
  'RESUME_FAILED',
  'OUTCOME_UNKNOWN',
  'RUNTIME_FAILED',
  'INTERNAL_ERROR',
])

export function fallbackFailure(code: ErrorCode, action: ErrorAction = 'none'): Failure {
  return { code, message: FAILURE_FALLBACK_MESSAGES[code], action }
}

/** 只接受已知错误码；未知码统一归为 INTERNAL_ERROR，不把上游私有码漏到页面。 */
export function normalizeFailureCode(code: string): ErrorCode {
  return KNOWN_CODES.has(code) ? (code as ErrorCode) : 'INTERNAL_ERROR'
}

export type LocalApiErrorKind = 'transport' | 'http' | 'invalid-response' | 'local'

export interface LocalApiErrorOptions {
  status?: number
  kind?: LocalApiErrorKind
  cause?: unknown
}

export class LocalApiError extends Error {
  readonly failure: Failure
  readonly status: number
  readonly kind: LocalApiErrorKind

  constructor(failure: Failure, options: LocalApiErrorOptions = {}) {
    super(failure.message)
    this.name = 'LocalApiError'
    this.failure = failure
    this.status = options.status ?? 0
    this.kind = options.kind ?? 'local'
  }

  /** 网络中断、超时等未收到确定性 HTTP 回执的失败：结果可能已经发生。 */
  get uncertain(): boolean {
    return this.kind === 'transport' || this.kind === 'invalid-response'
  }
}

export function toFailure(error: unknown): Failure {
  if (error instanceof LocalApiError) return error.failure
  return fallbackFailure('INTERNAL_ERROR')
}

/** 把任意 catch 到的东西转成对用户可展示的 Failure（不泄露原始异常文本）。 */
export function asLocalApiError(error: unknown): LocalApiError {
  if (error instanceof LocalApiError) return error
  return new LocalApiError(fallbackFailure('INTERNAL_ERROR'), { kind: 'local' })
}
