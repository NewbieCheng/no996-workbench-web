/**
 * 官方 Host 入口与端点的纯校验逻辑。
 *
 * 控制面不代理官方 Host：activate 只把 launcher/实例签发的一次性入口 URL 交给发起窗口。
 * 为避免把浏览器送到控制面自己或别的 origin，这里强制入口 URL 必须落在该空间实例的
 * loopback origin 上；官方 Host 的 token 可在 query 或 fragment（native-host 当前用 query），
 * 但凭据不落盘、不进日志、不进 list/get 摘要。
 */
import type { ControlEntryGrant, SpaceEndpoint } from '../../shared/space-contract.ts'
import { isValidSpaceLoopbackHost, loopbackOrigin } from '../spaces/loopback.ts'

export function isValidSpaceEndpoint(value: unknown): value is SpaceEndpoint {
  if (value === null || typeof value !== 'object') return false
  const endpoint = value as Partial<SpaceEndpoint>
  if (typeof endpoint.host !== 'string' || !isValidSpaceLoopbackHost(endpoint.host)) return false
  if (typeof endpoint.port !== 'number' || !Number.isInteger(endpoint.port) || endpoint.port < 1 || endpoint.port > 65535) return false
  if (typeof endpoint.origin !== 'string') return false
  return endpoint.origin === loopbackOrigin(endpoint.host, endpoint.port)
}

export type EntryValidation =
  | { readonly ok: true; readonly value: ControlEntryGrant }
  | { readonly ok: false; readonly message: string }

export function validateEntryGrant(grant: unknown, endpoint: SpaceEndpoint): EntryValidation {
  if (grant === null || typeof grant !== 'object') return { ok: false, message: '官方 Host 未返回认证入口。' }
  const candidate = grant as { url?: unknown; expiresAt?: unknown }
  if (typeof candidate.url !== 'string' || candidate.url.length === 0 || candidate.url.length > 4096) {
    return { ok: false, message: '官方 Host 返回的认证入口无效。' }
  }
  let parsed: URL
  try {
    parsed = new URL(candidate.url)
  } catch {
    return { ok: false, message: '官方 Host 返回的认证入口无法解析。' }
  }
  if (parsed.protocol !== 'http:') return { ok: false, message: '官方 Host 入口必须使用本机回环 HTTP。' }
  if (parsed.username !== '' || parsed.password !== '') return { ok: false, message: '官方 Host 入口不得携带 URL 用户信息。' }
  if (parsed.hostname !== endpoint.host || parsed.port !== String(endpoint.port) || parsed.origin !== endpoint.origin) {
    return { ok: false, message: '官方 Host 入口 origin 与目标空间实例不一致，已拒绝跳转。' }
  }
  if (candidate.expiresAt !== undefined && candidate.expiresAt !== null
    && (typeof candidate.expiresAt !== 'string' || candidate.expiresAt.length > 100)) {
    return { ok: false, message: '官方 Host 入口的过期时间格式无效。' }
  }
  return {
    ok: true,
    value: {
      url: candidate.url,
      expiresAt: typeof candidate.expiresAt === 'string' ? candidate.expiresAt : null,
    },
  }
}
