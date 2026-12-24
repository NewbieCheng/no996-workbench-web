/**
 * 每个 Space 的 Host 地址分配。
 *
 * 真实联调结论（2026-12-19，lead/native-base）：官方 Web Client/connection 的信任栅栏会
 * 拒绝从控制面 `http://127.0.0.1:<control-port>` 到 `http://127.0.0.2:<host-port>` 的跨站
 * 整页导航（控制页→官方 Host 带认证入口被 403 forbidden；Node fetch 或直接打开 127.0.0.2
 * 正常 303→200）。官方 token auth 支持“同一 hostname、不同 port authority”：每个 authority
 * 有独立的 Cookie 名称（同 hostname 上限 17 个 authority），浏览器 origin（含 localStorage）
 * 也按 scheme+host+port 隔离。因此默认模式 `same-host`：所有空间统一使用 127.0.0.1，
 * 仅由官方 Host 监听不同端口区分 authority/origin，不做控制面到另一 loopback IP 的跳转。
 *
 * 仍保留显式 `per-space-ip` 分配工具（127.0.0.2、127.0.0.3…）供实验/测试：
 * 该模式下 Cookie 天然按 host 隔离，但真实浏览器跳转需另行通过官方信任栅栏验证。
 */

export const CONTROL_LOOPBACK_HOST = '127.0.0.1' as const
export type SpaceLoopbackHostMode = 'same-host' | 'per-space-ip'

export interface LoopbackHostOptions {
  /** 默认 same-host：全部空间用 127.0.0.1 + 独立端口 authority；per-space-ip 为显式实验模式。 */
  readonly mode?: SpaceLoopbackHostMode
}

/** 任意 127/8 单播回环字面量（含控制面/官方 Host 共用的 127.0.0.1）；不接受主机名 localhost。 */
export function isLoopbackHost(host: string): boolean {
  if (typeof host !== 'string') return false
  const parts = host.split('.')
  if (parts.length !== 4 || parts[0] !== '127') return false
  const octets = parts.map((part) => (/^(0|[1-9]\d{0,2})$/.test(part) ? Number(part) : Number.NaN))
  if (octets.some((value) => !Number.isSafeInteger(value) || value < 0 || value > 255)) return false
  // 末位 0/255 在部分栈上是网络/广播地址，不作为单播 loopback 候选。
  return octets[3] !== 0 && octets[3] !== 255
}

/** 空间实例允许的回环地址：默认 127.0.0.1（不同端口=不同 authority），也接受 127/8 其它单播地址。 */
export function isValidSpaceLoopbackHost(host: string): boolean {
  return isLoopbackHost(host)
}

/** 按稳定顺序枚举 per-space-ip 候选：127.0.0.2–254、127.0.1.1–254、…、127.255.255.1–254。 */
export function* spaceLoopbackCandidates(): Generator<string> {
  for (let second = 0; second <= 255; second += 1) {
    for (let third = 0; third <= 255; third += 1) {
      for (let fourth = 1; fourth <= 254; fourth += 1) {
        const host = `127.${second}.${third}.${fourth}`
        // 只用于 per-space-ip：跳过控制面常用的 127.0.0.1。
        if (host !== CONTROL_LOOPBACK_HOST && isLoopbackHost(host)) yield host
      }
    }
  }
}

/** per-space-ip：返回尚未被任何已登记空间占用的最小候选；解除挂载仍占用，避免旧 Cookie 被复用。 */
export function nextLoopbackHost(used: Iterable<string>): string {
  const taken = new Set(used)
  for (const host of spaceLoopbackCandidates()) {
    if (!taken.has(host)) return host
  }
  throw new Error('LOOPBACK_POOL_EXHAUSTED')
}

export function loopbackOrigin(host: string, port: number): string {
  if (!isLoopbackHost(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('INVALID_LOOPBACK_ORIGIN')
  }
  return `http://${host}:${port}`
}
