/**
 * P4-19 图片生成门禁：公共常量、结果类型与运行时校验小工具。
 * 纯共享代码：零网络、零文件/凭据读取、零真实生图。
 */

export const IMAGE_GATE_VERSION = 1 as const
export const IMAGE_PRO_PAGES = ['product-images', 'posters', 'poster-remake', 'detail-page'] as const
export type ImageProPageId = (typeof IMAGE_PRO_PAGES)[number]
export const IMAGE_PLUGIN_PACKAGE = 'dsh-codex-subscription'
export const IMAGE_PLUGIN_VERSION_RANGE = Object.freeze({ minInclusive: '3.4.0', maxExclusive: '4.0.0' })
export const IMAGE_ADAPTER_CONTRACT_VERSION = '1'
export const IMAGE_RECEIPT_CONTRACT_VERSION = '1'
export const DEFAULT_IMAGE_COST_NOTICE =
  '按当前官方工具、订阅配额与所选尺寸计费；一次确认只授权当前一张，取消、超时或回执不明不会自动重发或续跑下一张。'

export type ImageGateResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly code: string; readonly message: string }
export type Result<T> = ImageGateResult<T>
export const pass = <T>(value: T): Result<T> => ({ ok: true, value })
export const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, code, message })

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
export const text = (value: unknown, label: string, max: number): Result<string> => {
  if (typeof value !== 'string') return fail('INVALID_FIELD', `${label} 必须是文字`)
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > max) return fail('INVALID_FIELD', `${label} 为空或超过 ${max} 字`)
  return pass(trimmed)
}
export const normalizeItem = (value: string) => value.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
export const ATTACHMENT_ID_RE = /^sha256:[0-9a-f]{64}$/i
export const IMAGE_MEDIA_RE = /^image\/(png|jpeg|webp|gif)$/i
