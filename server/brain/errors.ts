import type { BrainErrorAction, BrainErrorBody, BrainErrorCode } from '../../shared/brain-contract.ts'

export class BrainError extends Error {
  readonly code: BrainErrorCode
  readonly action: BrainErrorAction
  readonly status: number
  constructor(code: BrainErrorCode, message: string, action: BrainErrorAction = 'none') {
    super(message)
    this.name = 'BrainError'
    this.code = code
    this.action = action
    this.status = brainStatusFor(code)
  }
}

export function brainStatusFor(code: BrainErrorCode): number {
  switch (code) {
    case 'INVALID_INPUT':
      return 400
    case 'NOT_FOUND':
      return 404
    case 'REQUEST_CONFLICT':
      return 409
    case 'STORAGE_UNAVAILABLE':
      return 503
    case 'INTERNAL_ERROR':
    default:
      return 500
  }
}

export function toErrorBody(code: BrainErrorCode, message: string, action: BrainErrorAction = 'none'): BrainErrorBody {
  return { error: { code, message, action } }
}

export function invalid(message: string): BrainError {
  return new BrainError('INVALID_INPUT', message, 'none')
}
export function notFound(message = '请求的记忆不存在或已永久删除'): BrainError {
  return new BrainError('NOT_FOUND', message, 'none')
}
export function conflict(message: string, action: BrainErrorAction = 'review'): BrainError {
  return new BrainError('REQUEST_CONFLICT', message, action)
}
export function storageUnavailable(message = '记忆库暂时不可用，请稍后重试'): BrainError {
  return new BrainError('STORAGE_UNAVAILABLE', message, 'wait')
}
export function corrupted(message = '记忆库状态文件损坏或无法读取，已停止读写以保护现有数据'): BrainError {
  return new BrainError('STORAGE_UNAVAILABLE', message, 'wait')
}
