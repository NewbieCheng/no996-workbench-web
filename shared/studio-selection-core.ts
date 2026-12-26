/**
 * 选区基础校验、身份/资产校验与确定性摘要（内部共享，经 studio-selection.ts 对外）。
 * 纯 JS、无 DOM/网络/Node 依赖。
 */

import type {
  StudioAssetIdentity,
  StudioSelectionErrorCode,
  StudioSelectionIdentity,
  StudioSelectionIssue,
  StudioSelectionResult,
} from './studio-selection-types.ts'

export function ok<T>(value: T): StudioSelectionResult<T> {
  return { ok: true, value }
}

export function fail<T = never>(code: StudioSelectionErrorCode, message: string): StudioSelectionResult<T> {
  return { ok: false, error: { code, message } }
}

/* -------------------------------------------------------------------------- */
/* 基础校验与纯 JS 摘要                                                        */
/* -------------------------------------------------------------------------- */

export const EPSILON = 1e-9
const SCHEME_PREFIX_RE = /^(?:data|blob|javascript|vbscript|file):/i
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
export const TEXT_DIGEST_RE = /^fnv1a64:[0-9a-f]{16}$/

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isPositiveFinite(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

/** 稳定的引用字符串：非空、有长度上限、无控制字符、非 data:/blob: 等内嵌协议。 */
export function isRefString(value: unknown, maxLength: number): value is string {
  if (typeof value !== 'string') return false
  if (value.length === 0 || value.length > maxLength) return false
  if (value.trim().length === 0) return false
  if (CONTROL_CHAR_RE.test(value)) return false
  if (SCHEME_PREFIX_RE.test(value)) return false
  return true
}

function fnv1a64(text: string): string {
  let hash = 0xcbf29ce484222325n
  for (let i = 0; i < text.length; i += 1) {
    hash ^= BigInt(text.charCodeAt(i))
    hash = BigInt.asUintN(64, hash * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const record = value as Record<string, unknown>
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`
}

/**
 * 原文一致性摘要（FNV-1a 64 位，纯 JS，跨浏览器/Node 稳定）。
 * 只用于判断「这段原文还是不是当时那段」，不可当加密签名或授权凭据。
 */
export function digestText(text: string): string {
  if (typeof text !== 'string') return 'fnv1a64:invalid'
  return `fnv1a64:${fnv1a64(text)}`
}

export function round6(value: number): number {
  const rounded = Math.round(value * 1e6) / 1e6
  return rounded + 0
}

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

export function clampNumber(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

export function validateIdentity(identity: unknown): StudioSelectionResult<StudioSelectionIdentity> {
  if (!isRecord(identity)) return fail('INVALID_INPUT', '选区必须绑定作品、版本、会话与目标')
  const { documentId, baseRevision, versionId, sessionId, bindingVersion, targetId } = identity
  if (!isRefString(documentId, 256)) return fail('INVALID_INPUT', 'documentId 无效')
  if (!isNonNegativeInteger(baseRevision)) return fail('INVALID_INPUT', 'baseRevision 必须是非负整数')
  if (versionId !== undefined && !isRefString(versionId, 256)) return fail('INVALID_INPUT', 'versionId 无效')
  if (!isRefString(sessionId, 256)) return fail('INVALID_INPUT', 'sessionId 无效')
  if (!isNonNegativeInteger(bindingVersion)) return fail('INVALID_INPUT', 'bindingVersion 必须是非负整数')
  if (!isRefString(targetId, 256)) return fail('INVALID_INPUT', 'targetId 无效')
  const normalized: StudioSelectionIdentity = {
    documentId,
    baseRevision,
    sessionId,
    bindingVersion,
    targetId,
    ...(versionId === undefined ? {} : { versionId }),
  }
  return ok(normalized)
}

export function validateAsset(asset: unknown): StudioSelectionResult<StudioAssetIdentity> {
  if (!isRecord(asset)) return fail('INVALID_ASSET_REF', '缺少可信资产身份（assetRef/assetHash/原图宽高）')
  const { assetRef, assetHash, width, height } = asset
  if (!isRefString(assetRef, 512)) return fail('INVALID_ASSET_REF', 'assetRef 必须是稳定资产引用，不能是 data:/blob: 内嵌数据')
  if (!isRefString(assetHash, 256)) return fail('INVALID_ASSET_REF', 'assetHash 无效')
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) return fail('INVALID_ASSET_REF', '资产原图宽高必须为正整数')
  return ok({ assetRef, assetHash, width, height })
}

export function withSelectionId<T extends Record<string, unknown>>(core: T, explicit: unknown): StudioSelectionResult<T & { selectionId: string }> {
  if (explicit === undefined) {
    return ok({ ...core, selectionId: `sel_${fnv1a64(stableStringify(core))}` })
  }
  if (!isRefString(explicit, 128)) return fail('INVALID_INPUT', 'selectionId 无效')
  return ok({ ...core, selectionId: explicit })
}

export function optionalBoolean(value: unknown, label: string): StudioSelectionResult<boolean> {
  if (value === undefined) return ok(false)
  if (typeof value !== 'boolean') return fail('INVALID_INPUT', `${label} 必须是布尔值`)
  return ok(value)
}
