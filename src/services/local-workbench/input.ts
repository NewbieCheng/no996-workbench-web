import { MAX_INPUT_CODE_POINTS } from '../../../shared/workbench-contract.ts'

export interface InputValidationOk {
  ok: true
}
export interface InputValidationFailure {
  ok: false
  code: 'INVALID_INPUT' | 'INPUT_TOO_LARGE'
  message: string
}

export type InputValidation = InputValidationOk | InputValidationFailure

export function countCodePoints(text: string): number {
  return Array.from(text).length
}

/** 与服务端契约一致：纯文本非空白、按 Unicode 码点不超过上限；不截断、不重塑用户换行。 */
export function validateInputText(text: string): InputValidation {
  if (text.trim().length === 0) {
    return { ok: false, code: 'INVALID_INPUT', message: '请输入要发送的内容。' }
  }
  const length = countCodePoints(text)
  if (length > MAX_INPUT_CODE_POINTS) {
    return {
      ok: false,
      code: 'INPUT_TOO_LARGE',
      message: `输入已超过 ${MAX_INPUT_CODE_POINTS} 个字符上限（当前 ${length} 字），请缩短后再发送。`,
    }
  }
  return { ok: true }
}

export interface EnterKeyInfo {
  key: string
  shiftKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  isComposing?: boolean
  /** 某些输入法在组合结束时报告 keyCode 229。 */
  keyCode?: number
  repeat?: boolean
}

/**
 * Enter 提交、Shift+Enter 换行；输入法组合期间（compositionstart..end / isComposing / 229）
 * 与按住重复都不提交，让输入法先上屏候选词。
 */
export function shouldSubmitOnEnter(info: EnterKeyInfo): boolean {
  if (info.key !== 'Enter') return false
  if (info.shiftKey || info.ctrlKey || info.metaKey || info.altKey) return false
  if (info.isComposing || info.keyCode === 229) return false
  if (info.repeat) return false
  return true
}

export function createRequestId(): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }
  const bytes = new Uint8Array(16)
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    cryptoApi.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
