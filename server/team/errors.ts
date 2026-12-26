/**
 * Failures raised by the team service and their HTTP status mapping. Failure
 * bodies reuse the workbench `{ code, message, action }` shape so the local
 * server glue can serialize them consistently.
 */
import { ACTIONS as FAILURE_ACTIONS, ERROR_CODES } from '../../shared/workbench-contract.ts'
import type { ErrorAction, ErrorCode, Failure } from '../../shared/workbench-contract.ts'

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  LOCAL_AUTH_REQUIRED: 401,
  ORIGIN_DENIED: 403,
  NOT_FOUND: 404,
  INVALID_INPUT: 400,
  INPUT_TOO_LARGE: 413,
  REQUEST_CONFLICT: 409,
  BUSY: 409,
  SETUP_REQUIRED: 503,
  SUBSCRIPTION_AUTH: 503,
  MODEL_UNAVAILABLE: 503,
  QUOTA_EXHAUSTED: 429,
  RATE_LIMITED: 429,
  STORAGE_UNAVAILABLE: 503,
  RESUME_FAILED: 503,
  OUTCOME_UNKNOWN: 503,
  RUNTIME_FAILED: 503,
  INTERNAL_ERROR: 500,
}

const DEFAULT_MESSAGE: Record<ErrorCode, string> = {
  LOCAL_AUTH_REQUIRED: '本地授权无效或已过期',
  ORIGIN_DENIED: '请求来源未被本地工作台接受',
  NOT_FOUND: '未找到对应的本地资源',
  INVALID_INPUT: '请求内容不符合接口要求',
  INPUT_TOO_LARGE: '输入内容超过本地工作台限制',
  REQUEST_CONFLICT: '同一请求编号已用于不同内容',
  BUSY: '当前有任务正在处理中',
  SETUP_REQUIRED: '订阅尚未配置，请按本机设置说明完成授权',
  SUBSCRIPTION_AUTH: '订阅授权不可用，请在原生设置页重新登录',
  MODEL_UNAVAILABLE: '当前模型暂不可用，请在原生设置页确认',
  QUOTA_EXHAUSTED: '订阅额度不足',
  RATE_LIMITED: '请求过于频繁，请稍后再试',
  STORAGE_UNAVAILABLE: '本地存储暂不可用',
  RESUME_FAILED: '无法恢复上次会话',
  OUTCOME_UNKNOWN: '本次结果尚未确认，请先核对后再操作',
  RUNTIME_FAILED: '运行服务暂时不可用',
  INTERNAL_ERROR: '本地服务处理请求失败',
}

const ACTIONS: ReadonlySet<string> = new Set(FAILURE_ACTIONS)
const ERROR_CODE_SET: ReadonlySet<string> = new Set(ERROR_CODES)

export class TeamServiceError extends Error {
  readonly status: number
  readonly failure: Failure

  constructor(failure: Failure, status?: number) {
    super(failure.message)
    this.name = 'TeamServiceError'
    this.failure = failure
    this.status = status ?? (STATUS_BY_CODE as Readonly<Record<string, number>>)[failure.code] ?? 500
  }
}

export function teamFailureOf(
  code: ErrorCode,
  action: ErrorAction = 'review',
  message?: string,
): Failure {
  return {
    code,
    message: message ?? DEFAULT_MESSAGE[code],
    action,
  }
}

export function teamError(
  code: ErrorCode,
  action: ErrorAction = 'review',
  message?: string,
  status?: number,
): TeamServiceError {
  return new TeamServiceError(teamFailureOf(code, action, message), status)
}

export function statusForCode(code: ErrorCode): number {
  return STATUS_BY_CODE[code]
}

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && ERROR_CODE_SET.has(value)
}

function isAction(value: unknown): value is ErrorAction {
  return typeof value === 'string' && ACTIONS.has(value)
}

/**
 * Convert any thrown value (including a workbench `submitTurn` error) into a
 * safe `{ code, message, action }` failure without leaking raw messages.
 */
export function normalizeTeamError(error: unknown): { status: number; failure: Failure } {
  if (error instanceof TeamServiceError) {
    return { status: error.status, failure: error.failure }
  }
  const candidate = error !== null && typeof error === 'object'
    ? (error as { code?: unknown; action?: unknown; status?: unknown; failure?: unknown })
    : undefined
  if (candidate !== undefined && isErrorCode(candidate.code)) {
    const code = candidate.code
    const explicitStatus = typeof candidate.status === 'number' && Number.isInteger(candidate.status)
      ? candidate.status
      : undefined
    const failure = teamFailureOf(code, isAction(candidate.action) ? candidate.action : 'review')
    return { status: explicitStatus ?? STATUS_BY_CODE[code], failure }
  }
  if (candidate !== undefined && candidate.failure !== null && typeof candidate.failure === 'object') {
    const inner = candidate.failure as { code?: unknown; action?: unknown; message?: unknown }
    if (isErrorCode(inner.code)) {
      return {
        status: STATUS_BY_CODE[inner.code],
        failure: teamFailureOf(
          inner.code,
          isAction(inner.action) ? inner.action : 'review',
          typeof inner.message === 'string' && inner.message.length <= 500 && inner.message.length > 0
            ? inner.message
            : undefined,
        ),
      }
    }
  }
  return { status: 500, failure: teamFailureOf('INTERNAL_ERROR', 'review') }
}
