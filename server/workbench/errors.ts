import { FailureSchema } from '../../shared/workbench-contract.ts'
import type { ErrorAction, ErrorCode, Failure } from '../../shared/workbench-contract.ts'

export interface FailureDefaults {
  status: number
  action: ErrorAction
  message: string
}

/**
 * Canonical, browser-safe failure defaults. Raw exceptions and runtime error
 * payloads are never forwarded as display text; only contract Failure values
 * (already validated) or these whitelisted messages leave the workbench.
 */
export const FAILURE_DEFAULTS: Record<ErrorCode, FailureDefaults> = {
  LOCAL_AUTH_REQUIRED: { status: 401, action: 'reconnect', message: '需要从本机工作台入口重新授权' },
  ORIGIN_DENIED: { status: 403, action: 'none', message: '请求来源不被允许' },
  NOT_FOUND: { status: 404, action: 'none', message: '未找到对应记录' },
  INVALID_INPUT: { status: 400, action: 'none', message: '输入内容不符合要求' },
  INPUT_TOO_LARGE: { status: 413, action: 'none', message: '输入内容超过大小限制' },
  REQUEST_CONFLICT: { status: 409, action: 'review', message: '同一请求标识已用于不同内容' },
  BUSY: { status: 409, action: 'wait', message: '当前有任务正在进行，请等待完成或先停止' },
  SETUP_REQUIRED: { status: 503, action: 'setup', message: '尚未完成本地模型配置' },
  SUBSCRIPTION_AUTH: { status: 503, action: 'setup', message: '订阅授权不可用，请在本机完成授权' },
  MODEL_UNAVAILABLE: { status: 503, action: 'setup', message: '所选模型当前不可用' },
  QUOTA_EXHAUSTED: { status: 429, action: 'none', message: '订阅额度不足' },
  RATE_LIMITED: { status: 429, action: 'wait', message: '请求过于频繁，请稍后再试' },
  STORAGE_UNAVAILABLE: { status: 503, action: 'review', message: '本地工作台数据暂时无法读写' },
  RESUME_FAILED: { status: 503, action: 'review', message: '无法恢复原有原生会话' },
  OUTCOME_UNKNOWN: { status: 503, action: 'review', message: '运行结果未能确认，请核对后重启本地工作台' },
  RUNTIME_FAILED: { status: 503, action: 'review', message: '运行服务暂时不可用' },
  INTERNAL_ERROR: { status: 500, action: 'review', message: '本地工作台处理失败' },
}

const ERROR_CODE_SET = new Set<string>(Object.keys(FAILURE_DEFAULTS))

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && ERROR_CODE_SET.has(value)
}

export function failureFor(code: ErrorCode, message?: string, action?: ErrorAction): Failure {
  const base = FAILURE_DEFAULTS[code]
  return {
    code,
    message: message ?? base.message,
    action: action ?? base.action,
  }
}

export class WorkbenchError extends Error {
  readonly code: ErrorCode
  readonly action: ErrorAction
  readonly status: number
  readonly failure: Failure

  constructor(failure: Failure, status?: number) {
    super(failure.message)
    this.name = 'WorkbenchError'
    this.code = failure.code
    this.action = failure.action
    this.status = status ?? FAILURE_DEFAULTS[failure.code].status
    this.failure = failure
  }
}

export function workbenchError(code: ErrorCode, message?: string, action?: ErrorAction): WorkbenchError {
  const failure = failureFor(code, message, action)
  return new WorkbenchError(failure, FAILURE_DEFAULTS[code].status)
}

/** Accept only a contract-valid Failure coming back from the runtime adapter. */
export function normalizeFailure(value: unknown, fallback: ErrorCode): Failure {
  const parsed = FailureSchema.safeParse(value)
  if (parsed.success) return parsed.data
  return failureFor(fallback)
}

/**
 * Convert a thrown value to a safe WorkbenchError. Known contract error codes
 * keep their code but use the canonical public message/action; everything else
 * collapses to the supplied fallback so raw diagnostics never leak.
 */
export function normalizeThrown(error: unknown, fallback: ErrorCode): WorkbenchError {
  if (error instanceof WorkbenchError) return error
  if (error && typeof error === 'object') {
    const code = (error as { code?: unknown }).code
    if (isErrorCode(code)) return workbenchError(code)
  }
  return workbenchError(fallback)
}

export function storageCorruptionError(): WorkbenchError {
  return workbenchError(
    'STORAGE_UNAVAILABLE',
    '本地工作台数据损坏或无法读取，已停止写入，请保留原数据文件并核对',
  )
}
