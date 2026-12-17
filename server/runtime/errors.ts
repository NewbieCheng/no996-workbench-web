/**
 * Map SDK, provider, and turn-end failures onto the public Failure contract.
 * Raw provider text is used only for classification and never returned to the
 * browser or written to diagnostics.
 */
import type { ErrorAction, ErrorCode, Failure } from '../../shared/workbench-contract.ts'

export type RuntimeStage = 'start' | 'run' | 'resume' | 'stop' | 'open' | 'close'

export function makeFailure(code: ErrorCode, message: string, action: ErrorAction): Failure {
  return { code, message, action }
}

export class RuntimeError extends Error {
  readonly failure: Failure
  /** Mirrors the shared WorkbenchError shape so callers can normalize thrown failures. */
  readonly code: Failure['code']
  readonly action: Failure['action']

  constructor(failure: Failure) {
    super(failure.message)
    this.name = 'RuntimeError'
    this.failure = failure
    this.code = failure.code
    this.action = failure.action
  }
}

export function outcomeUnknownFailure(): Failure {
  return makeFailure(
    'OUTCOME_UNKNOWN',
    '无法确认本次请求是否已经完成，请先核对再决定是否继续。',
    'review',
  )
}

export function classifyErrorMessage(text: string, stage: RuntimeStage): Failure {
  if (stage === 'resume') {
    return makeFailure('RESUME_FAILED', '无法恢复该会话，请核对会话绑定与工作台配置。', 'review')
  }
  const lower = text.toLowerCase()

  if (
    /quota.{0,40}(exhaust|exceed|insufficient|limit|depleted)|insufficient.{0,20}quota|usage limit|out of quota|credit.{0,20}(exhaust|insufficient)|account_quota/.test(
      lower,
    )
  ) {
    return makeFailure('QUOTA_EXHAUSTED', '订阅额度可能已用尽，请在订阅设置中核对用量后再决定是否继续。', 'review')
  }
  if (
    /not signed in|sign[- ]?in|login required|unauthori[sz]ed|authentication|invalid_grant|token.{0,20}(expired|invalid)|missing[_ ]?credential|invalid[_ ]?credential|no credential|credentials are unavailable|oauth.{0,20}(fail|expired|invalid)|\b401\b|\b403\b|account_sign_in_required|account_token_invalid|auth_failed/.test(
      lower,
    )
  ) {
    return makeFailure('SUBSCRIPTION_AUTH', 'Codex 订阅尚未授权或授权已失效，请重新完成订阅登录。', 'setup')
  }
  if (
    /has no configured model|unknown[_ ]model|unknown model|model.{0,30}(not found|not available|unavailable|unsupported|does not exist)|no models? (available|configured)|model[_ ]?unsupported|empty or incompatible model catalog/.test(
      lower,
    )
  ) {
    return makeFailure(
      'MODEL_UNAVAILABLE',
      '所选模型当前不可用，请登录后在订阅设置中确认可用模型并更新配置。',
      'setup',
    )
  }
  if (/rate.?limit|rate_limit|too many requests|throttl|\b429\b|http_429/.test(lower)) {
    return makeFailure('RATE_LIMITED', '请求过于频繁，请稍后再试。', 'wait')
  }
  if (
    /no adapter|unknown provider|provider.{0,30}(not (registered|found|configured))|plugin.{0,30}(not (installed|found)|missing)|no configured provider|unsupported option|invalid config|invalid_config|discovery_failed/.test(
      lower,
    )
  ) {
    return makeFailure('SETUP_REQUIRED', 'Codex 订阅插件尚未正确配置，请运行订阅设置向导。', 'setup')
  }
  return makeFailure('RUNTIME_FAILED', '运行时请求失败，请稍后重试或查看本机诊断。', 'review')
}

/** Classify a structured `LlmFailure.code` from a committed turn-end error. */
export function failureFromTurnErrorCode(code: string): Failure | null {
  switch (code.toUpperCase()) {
    case 'QUOTA':
    case 'ACCOUNT_QUOTA':
      return makeFailure('QUOTA_EXHAUSTED', '订阅额度可能已用尽，请在订阅设置中核对用量后再决定是否继续。', 'review')
    case 'RATE_LIMIT':
    case 'HTTP_429':
      return makeFailure('RATE_LIMITED', '请求过于频繁，请稍后再试。', 'wait')
    case 'AUTH':
    case 'ACCOUNT_SIGN_IN_REQUIRED':
    case 'ACCOUNT_TOKEN_INVALID':
    case 'INVALID_CREDENTIAL':
    case 'MISSING_CREDENTIAL':
    case 'NO_CREDENTIAL_STORE':
    case 'HTTP_401':
    case 'HTTP_403':
      return makeFailure('SUBSCRIPTION_AUTH', 'Codex 订阅尚未授权或授权已失效，请重新完成订阅登录。', 'setup')
    case 'UNKNOWN_MODEL':
    case 'MODEL_UNSUPPORTED':
      return makeFailure(
        'MODEL_UNAVAILABLE',
        '所选模型当前不可用，请登录后在订阅设置中确认可用模型并更新配置。',
        'setup',
      )
    case 'NO_ADAPTER':
    case 'INVALID_CATALOG':
    case 'INVALID_CONFIG':
    case 'DISCOVERY_FAILED':
    case 'NO_DISCOVERY':
      return makeFailure('SETUP_REQUIRED', 'Codex 订阅插件尚未正确配置，请运行订阅设置向导。', 'setup')
    case 'EMPTY_RESPONSE':
      return makeFailure('RUNTIME_FAILED', '模型未返回可显示的内容。', 'review')
    case 'CONTEXT_WINDOW_EXCEEDED':
      return makeFailure('INPUT_TOO_LARGE', '输入超出模型上下文限制，请缩短后重试。', 'none')
    case 'ABORTED':
      return makeFailure('RUNTIME_FAILED', '本轮已中断，未产生可用回复。', 'review')
    case 'CONTENT_REFUSED':
      return makeFailure('RUNTIME_FAILED', '模型未给出可显示的回答。', 'review')
    case 'TIMEOUT':
    case 'TRANSPORT':
    case 'STREAM_CLOSED':
    case 'SERVER':
    case 'PI_AI_ERROR':
    case 'MALFORMED_RESPONSE':
    case 'INVALID_RESPONSE':
    case 'INVALID_REQUEST':
    case 'UNSUPPORTED_CONTENT':
    case 'UNSUPPORTED_REASONING_EFFORT':
    case 'UNKNOWN':
      return makeFailure('RUNTIME_FAILED', '模型未完成本轮回复。', 'review')
    default:
      return null
  }
}

function errorName(error: unknown): string {
  if (error instanceof Error) return error.name
  if (error !== null && typeof error === 'object' && typeof (error as { name?: unknown }).name === 'string') {
    return (error as { name: string }).name
  }
  return ''
}

export function safeErrorName(error: unknown): string {
  const name = errorName(error)
  return /^[A-Za-z0-9_]{1,60}$/.test(name) ? name : 'Error'
}

export function safeRpcCode(error: unknown): number | undefined {
  if (error === null || typeof error !== 'object') return undefined
  const code = (error as { code?: unknown }).code
  return typeof code === 'number' && Number.isFinite(code) ? code : undefined
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (error !== null && typeof error === 'object') {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return ''
}

export interface StartClassification {
  state: 'setup_required' | 'unavailable'
  error: Failure
}

export function classifyStartError(error: unknown): StartClassification {
  const name = errorName(error)
  if (name === 'TransportClosedError' || name === 'RequestTimeoutError' || name === 'SdkProtocolError') {
    return {
      state: 'unavailable',
      error: makeFailure('RUNTIME_FAILED', '无法启动本地 DSH 运行时，请查看本机诊断后重试。', 'review'),
    }
  }
  const failure = classifyErrorMessage(errorText(error), 'start')
  return {
    state:
      failure.code === 'SETUP_REQUIRED' || failure.code === 'SUBSCRIPTION_AUTH' || failure.code === 'MODEL_UNAVAILABLE'
        ? 'setup_required'
        : 'unavailable',
    error: failure,
  }
}

export interface RunErrorClassification {
  kind: 'failed' | 'unknown'
  error: Failure
}

export function classifyRunError(error: unknown): RunErrorClassification {
  const name = errorName(error)
  if (name === 'TransportClosedError' || name === 'RequestTimeoutError' || name === 'SdkProtocolError') {
    return { kind: 'unknown', error: outcomeUnknownFailure() }
  }
  if (name === 'JsonRpcResponseError') {
    return { kind: 'failed', error: classifyErrorMessage(errorText(error), 'run') }
  }
  // An unexpected error after dispatch cannot prove that no model work happened.
  return { kind: 'unknown', error: outcomeUnknownFailure() }
}
