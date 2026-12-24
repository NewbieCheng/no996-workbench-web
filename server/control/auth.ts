/**
 * 控制面自己的最小本地认证（与官方 Host 的登录/ Cookie 完全独立）。
 *
 * - 启动时（或 launcher 重开标签时）签发一次性 bootstrap code，只放受控入口 URL fragment；
 * - 页面用同源 POST /local/v1/control/session 换取短时 access token（Bearer），code 一次性消费；
 * - 全部材料只在内存，服务重启/revokeAll 即失效；不写盘、不写日志。
 *
 * 官方 Host 的 Cookie/登录态不经过这里；这里也不替官方 Host 认证任何 /api 或 WS 请求。
 */
import { createHash, randomBytes } from 'node:crypto'

export const DEFAULT_CONTROL_BOOTSTRAP_TTL_MS = 120_000
export const DEFAULT_CONTROL_ACCESS_TTL_MS = 8 * 60 * 60 * 1000

export interface ControlAuthOptions {
  readonly now?: () => number
  readonly bootstrapTtlMs?: number
  readonly accessTtlMs?: number
}

export interface ControlBootstrapGrant {
  readonly code: string
  readonly expiresAt: string
}

export interface ControlAccessGrant {
  readonly accessToken: string
  readonly expiresAt: string
}

export interface ControlAuth {
  issueBootstrapCode(options?: { readonly code?: string }): ControlBootstrapGrant
  exchangeBootstrapCode(code: unknown): ControlAccessGrant | null
  verifyAccessToken(token: unknown): boolean
  revokeAll(): void
}

function positiveInteger(value: number | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback
  if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(`${name} must be a positive integer`)
  return value
}

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret, 'utf8').digest('base64url')
}

function randomSecret(): string {
  // 32 字节 -> 43 个 base64url 字符
  return randomBytes(32).toString('base64url')
}

function assertCodeShape(code: string): void {
  if (typeof code !== 'string' || code.length < 16 || code.length > 500) {
    throw new TypeError('control bootstrap code must be a string of 16 to 500 characters')
  }
}

function iso(ms: number): string {
  return new Date(ms).toISOString()
}

export function createControlAuth(options: ControlAuthOptions = {}): ControlAuth {
  const now = options.now ?? Date.now
  const bootstrapTtlMs = positiveInteger(options.bootstrapTtlMs, DEFAULT_CONTROL_BOOTSTRAP_TTL_MS, 'bootstrapTtlMs')
  const accessTtlMs = positiveInteger(options.accessTtlMs, DEFAULT_CONTROL_ACCESS_TTL_MS, 'accessTtlMs')

  const bootstrapCodes = new Map<string, { expiresAtMs: number }>()
  const accessTokens = new Map<string, { expiresAtMs: number }>()

  function prune(): void {
    const current = now()
    for (const [key, entry] of bootstrapCodes) {
      if (current >= entry.expiresAtMs) bootstrapCodes.delete(key)
    }
    for (const [key, entry] of accessTokens) {
      if (current >= entry.expiresAtMs) accessTokens.delete(key)
    }
  }

  function issueBootstrapCode(grantOptions?: { readonly code?: string }): ControlBootstrapGrant {
    prune()
    let code: string
    if (grantOptions?.code !== undefined) {
      assertCodeShape(grantOptions.code)
      code = grantOptions.code
    } else {
      code = randomSecret()
    }
    const expiresAtMs = now() + bootstrapTtlMs
    bootstrapCodes.set(hashSecret(code), { expiresAtMs })
    return { code, expiresAt: iso(expiresAtMs) }
  }

  function exchangeBootstrapCode(code: unknown): ControlAccessGrant | null {
    if (typeof code !== 'string' || code.length < 16 || code.length > 500) return null
    prune()
    const key = hashSecret(code)
    const entry = bootstrapCodes.get(key)
    if (entry === undefined) return null
    // 先消费再判过期：过期或重放都不能再次兑换。
    bootstrapCodes.delete(key)
    if (now() >= entry.expiresAtMs) return null
    const accessToken = randomSecret()
    const expiresAtMs = now() + accessTtlMs
    accessTokens.set(hashSecret(accessToken), { expiresAtMs })
    return { accessToken, expiresAt: iso(expiresAtMs) }
  }

  function verifyAccessToken(token: unknown): boolean {
    if (typeof token !== 'string' || token.length < 16 || token.length > 500) return false
    prune()
    const key = hashSecret(token)
    const entry = accessTokens.get(key)
    if (entry === undefined) return false
    if (now() >= entry.expiresAtMs) {
      accessTokens.delete(key)
      return false
    }
    return true
  }

  function revokeAll(): void {
    bootstrapCodes.clear()
    accessTokens.clear()
  }

  return { issueBootstrapCode, exchangeBootstrapCode, verifyAccessToken, revokeAll }
}
