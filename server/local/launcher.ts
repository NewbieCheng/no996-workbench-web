/**
 * D07 本地工作台启动器核心：唯一数据目录锁、回环端口、一次性 bootstrap 授权 URL、
 * 浏览器打开/无头降级、信号关闭与资源释放。
 *
 * 本模块不创建模型实例、不装配 Runtime（由 D02–D04 负责），也不实现 HTTP/WS（由 D03 负责）。
 * D08 的 `server/local/main.ts` 构造好业务端口后用注入的 `createServer` 回调调用 `launch()`。
 * 浏览器端只拿到 `http://127.0.0.1:<port>/workbench/control#bootstrap=<一次性码>`；
 * 授权码只进 URL fragment 与（浏览器无法自动打开时的）本机 0600 权限文件，不写入日志。
 */
import { spawn as nodeSpawn, type SpawnOptions } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from 'node:fs'
import { hostname as osHostname } from 'node:os'
import { join, resolve } from 'node:path'

export const LOOPBACK_HOST = '127.0.0.1' as const
export const DEFAULT_ENTRY_PATH = '/workbench/control'
export const DEFAULT_BOOTSTRAP_TTL_MS = 60_000
export const DEFAULT_STARTUP_TIMEOUT_MS = 30_000
export const DEFAULT_SHUTDOWN_TIMEOUT_MS = 15_000
export const DEFAULT_OPEN_TIMEOUT_MS = 5_000
export const LOCK_FILE_NAME = 'local.lock'
export const MANUAL_OPEN_FILE_NAME = 'open-url.txt'
export const BROWSER_PROFILE_DIR_NAME = 'browser-profile'
export const ENV = {
  port: 'WORKBENCH_LOCAL_PORT',
  portFallback: 'WORKBENCH_LOCAL_PORT_FALLBACK',
  noOpen: 'WORKBENCH_NO_OPEN',
  devOrigin: 'WORKBENCH_DEV_ORIGIN',
  homeDir: 'WORKBENCH_LOCAL_HOME',
  entryPath: 'WORKBENCH_ENTRY_PATH',
  shutdownTimeoutMs: 'WORKBENCH_SHUTDOWN_TIMEOUT_MS',
} as const

export type LauncherErrorCode =
  | 'INVALID_OPTIONS'
  | 'HOME_LOCKED'
  | 'LOCK_UNREADABLE'
  | 'PORT_IN_USE'
  | 'SERVER_START_FAILED'
  | 'SERVER_HANDLE_INVALID'
  | 'BROWSER_FAILED'

export class LauncherError extends Error {
  readonly code: LauncherErrorCode
  readonly details: Record<string, unknown>

  constructor(code: LauncherErrorCode, message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.name = 'LauncherError'
    this.code = code
    this.details = details
  }
}

/* -------------------------------------------------------------------------- */
/* 通用小工具                                                                  */
/* -------------------------------------------------------------------------- */

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

/** 从日志、错误消息中抹掉一次性授权码及 fragment，避免任何输出泄露凭据。 */
export function redactSecrets(text: string, secrets: ReadonlyArray<string> = []): string {
  let out = String(text)
  for (const secret of secrets) {
    if (!secret) continue
    out = out.split(secret).join('[已隐藏]')
    const encoded = encodeURIComponent(secret)
    if (encoded !== secret) out = out.split(encoded).join('[已隐藏]')
  }
  return out.replace(/#bootstrap=[^\s"'<>]+/g, '[授权片段已隐藏]')
}

export function defaultLogger(line: string): void {
  process.stdout.write(`${line}\n`)
}

function errnoCode(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code
    return typeof code === 'string' ? code : undefined
  }
  return undefined
}

function safeUnlink(path: string): boolean {
  try {
    unlinkSync(path)
    return true
  } catch (error) {
    return errnoCode(error) === 'ENOENT'
  }
}

/* -------------------------------------------------------------------------- */
/* 端口、入口路径、Origin 校验                                                  */
/* -------------------------------------------------------------------------- */

export function normalizePort(value: number | undefined, allowZero = true): number {
  const port = value ?? 0
  if (!Number.isInteger(port) || port < 0 || port > 65535 || (!allowZero && port === 0)) {
    throw new LauncherError('INVALID_OPTIONS', `端口无效：${String(value)}（应为 ${allowZero ? '0–65535' : '1–65535'} 的整数）`)
  }
  return port
}

export function normalizeEntryPath(value: string | undefined): string {
  const candidate = value === undefined || value.trim() === '' ? DEFAULT_ENTRY_PATH : value.trim()
  if (
    !candidate.startsWith('/')
    || candidate.includes('//')
    || candidate.includes('..')
    || /[?#\s"'<>\\^`{|}]/.test(candidate)
    || !/^\/[A-Za-z0-9\-._~/]*$/.test(candidate)
  ) {
    throw new LauncherError('INVALID_OPTIONS', `本地入口路径无效：${JSON.stringify(value)}`)
  }
  return candidate
}

export function normalizeLoopbackOrigin(value: string): string {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new LauncherError('INVALID_OPTIONS', `本地来源地址无效：${JSON.stringify(value)}`)
  }
  if (
    parsed.protocol !== 'http:'
    || parsed.hostname !== LOOPBACK_HOST
    || parsed.username !== ''
    || parsed.password !== ''
    || !['', '/'].includes(parsed.pathname)
    || parsed.search !== ''
    || parsed.hash !== ''
  ) {
    throw new LauncherError('INVALID_OPTIONS', `只接受本机回环 HTTP 来源（http://127.0.0.1:<port>），收到：${JSON.stringify(value)}`)
  }
  return parsed.origin
}

export function generateBootstrapCode(): string {
  // 32 字节 → 43 个 base64url 字符，满足 shared BootstrapRequestSchema 的 16–500 长度限制。
  return randomBytes(32).toString('base64url')
}

export function validateBootstrapCode(code: unknown): string {
  if (typeof code !== 'string' || code.length < 16 || code.length > 500) {
    throw new LauncherError('SERVER_HANDLE_INVALID', '服务返回的 bootstrap 授权码为空或长度不合法')
  }
  return code
}

/* -------------------------------------------------------------------------- */
/* 同 Home 独占锁                                                              */
/* -------------------------------------------------------------------------- */

export interface HomeLockRecord {
  version: 1
  pid: number
  token: string
  homeDir: string
  startedAt: string
  hostname: string
}

export interface HomeLock {
  readonly filePath: string
  readonly record: HomeLockRecord
  /** 只删除令牌与 PID 都属于本次持有的锁；可重复调用。 */
  release(): boolean
}

export interface AcquireHomeLockOptions {
  pid?: number
  token?: string
  hostname?: string
  now?: () => number
  /** 判断同主机 PID 是否仍存活；测试可注入。 */
  isAlive?: (pid: number) => boolean
  /** 无法解析的锁文件超过此时长才可按陈旧锁回收（正常写入是原子的，不会产生半截文件）。 */
  corruptStaleMs?: number
  maxAttempts?: number
  onStale?: (record: HomeLockRecord) => void
}

export function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // EPERM 表示进程存在但无权发信号；ESRCH 才是不存在。
    return errnoCode(error) === 'EPERM'
  }
}

function parseLockRecord(raw: string): HomeLockRecord | null {
  try {
    const parsed = JSON.parse(raw) as Partial<HomeLockRecord> | null
    if (
      !parsed
      || typeof parsed !== 'object'
      || parsed.version !== 1
      || typeof parsed.pid !== 'number'
      || !Number.isInteger(parsed.pid)
      || parsed.pid <= 0
      || typeof parsed.token !== 'string'
      || parsed.token.length < 8
      || typeof parsed.startedAt !== 'string'
      || typeof parsed.hostname !== 'string'
    ) {
      return null
    }
    return parsed as HomeLockRecord
  } catch {
    return null
  }
}

function writeExclusiveFile(path: string, content: string): void {
  const fd = openSync(path, 'wx', 0o600)
  try {
    writeSync(fd, content)
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}

/**
 * 以原子方式获取 `<homeDir>/local.lock`：
 * - 锁内容完整落盘后才通过硬链接出现在最终路径（读取者不会看到半截记录）；
 * - 已存在且同主机 PID 存活：拒绝，绝不抢锁；
 * - 已存在且 PID 已退出：先把陈旧锁改名移走再重试，多个竞争启动者只有一个能赢得新锁；
 * - 既存锁无法解析：默认拒绝并要求人工确认，只有明显过期（崩溃残留）才按陈旧处理。
 */
export function acquireHomeLock(homeDir: string, options: AcquireHomeLockOptions = {}): HomeLock {
  const resolvedHome = resolve(homeDir)
  mkdirSync(resolvedHome, { recursive: true })
  const lockPath = join(resolvedHome, LOCK_FILE_NAME)
  const pid = options.pid ?? process.pid
  const token = options.token ?? randomBytes(16).toString('hex')
  const hostname = options.hostname ?? osHostname()
  const now = options.now ?? (() => Date.now())
  const isAlive = options.isAlive ?? isProcessAlive
  const corruptStaleMs = options.corruptStaleMs ?? 30_000
  const maxAttempts = options.maxAttempts ?? 8
  const record: HomeLockRecord = {
    version: 1,
    pid,
    token,
    homeDir: resolvedHome,
    startedAt: new Date(now()).toISOString(),
    hostname,
  }
  const serialized = `${JSON.stringify(record)}\n`
  const tempPath = join(resolvedHome, `.local.lock.${pid}.${token}.tmp`)

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    writeExclusiveFile(tempPath, serialized)
    let linked = false
    let linkError: unknown
    try {
      // 硬链接创建是原子的：目标已存在时失败（EEXIST），不会覆盖别人的锁。
      linkSync(tempPath, lockPath)
      linked = true
    } catch (error) {
      linkError = error
    } finally {
      safeUnlink(tempPath)
    }
    if (linked) {
      let released = false
      return {
        filePath: lockPath,
        record,
        release(): boolean {
          if (released) return true
          try {
            const raw = readFileSync(lockPath, 'utf8')
            const current = parseLockRecord(raw)
            if (!current || current.token !== record.token || current.pid !== record.pid) return false
            unlinkSync(lockPath)
            released = true
            return true
          } catch (error) {
            if (errnoCode(error) === 'ENOENT') {
              released = true
              return true
            }
            return false
          }
        },
      }
    }

    const code = errnoCode(linkError)
    if (code !== 'EEXIST') {
      // 个别文件系统不支持硬链接：退回 O_EXCL 独占创建（仍能拒绝并发持有者）。
      if (code === 'EPERM' || code === 'ENOSYS' || code === 'EOPNOTSUPP' || code === 'ENOTSUP' || code === 'EXDEV') {
        try {
          writeExclusiveFile(lockPath, serialized)
          let released = false
          return {
            filePath: lockPath,
            record,
            release(): boolean {
              if (released) return true
              try {
                const current = parseLockRecord(readFileSync(lockPath, 'utf8'))
                if (!current || current.token !== record.token || current.pid !== record.pid) return false
                unlinkSync(lockPath)
                released = true
                return true
              } catch (error) {
                if (errnoCode(error) === 'ENOENT') {
                  released = true
                  return true
                }
                return false
              }
            },
          }
        } catch (exclusiveError) {
          if (errnoCode(exclusiveError) !== 'EEXIST') {
            throw new LauncherError('HOME_LOCKED', `无法创建数据目录锁 ${lockPath}：${errorMessage(exclusiveError)}`)
          }
        }
      } else {
        throw new LauncherError('HOME_LOCKED', `无法创建数据目录锁 ${lockPath}：${errorMessage(linkError)}`)
      }
    }

    // 目标已存在或并发竞争失败：读取当前持有者并判断是否可安全回收。
    let raw: string
    try {
      raw = readFileSync(lockPath, 'utf8')
    } catch (error) {
      if (errnoCode(error) === 'ENOENT') continue
      throw new LauncherError('LOCK_UNREADABLE', `无法读取数据目录锁 ${lockPath}：${errorMessage(error)}`)
    }
    const existing = parseLockRecord(raw)
    if (!existing) {
      let ageMs = 0
      try {
        ageMs = now() - statSync(lockPath).mtimeMs
      } catch (error) {
        if (errnoCode(error) === 'ENOENT') continue
      }
      if (ageMs < corruptStaleMs) {
        throw new LauncherError(
          'LOCK_UNREADABLE',
          `数据目录锁文件损坏或格式未知，无法确认持有者：${lockPath}。请确认没有其他工作台实例在运行后手动删除该文件再重试。`,
          { lockPath },
        )
      }
      // 明显过期的损坏锁：按陈旧锁尝试移走。
    } else {
      if (existing.hostname !== hostname) {
        throw new LauncherError(
          'HOME_LOCKED',
          `工作台数据目录 ${resolvedHome} 已被另一台主机（${existing.hostname}）上的实例锁定（PID ${existing.pid}）。不会自动抢占。`,
          { pid: existing.pid, hostname: existing.hostname, lockPath },
        )
      }
      if (isAlive(existing.pid)) {
        throw new LauncherError(
          'HOME_LOCKED',
          `工作台已经在运行：数据目录 ${resolvedHome} 被 PID ${existing.pid}（启动于 ${existing.startedAt}）持有。同一数据目录同时只允许一个服务进程；请先关闭已有实例。`,
          { pid: existing.pid, startedAt: existing.startedAt, lockPath },
        )
      }
      options.onStale?.(existing)
    }

    // 把陈旧锁移到唯一路径再删除；rename 失败（ENOENT）说明别的启动者已先处理，重试即可。
    const stalePath = join(resolvedHome, `.local.lock.stale.${process.pid}.${randomBytes(4).toString('hex')}`)
    try {
      renameSync(lockPath, stalePath)
    } catch (error) {
      const renameCode = errnoCode(error)
      if (renameCode === 'ENOENT' || renameCode === 'EPERM' || renameCode === 'EBUSY' || renameCode === 'EACCES') continue
      throw new LauncherError('HOME_LOCKED', `无法清理陈旧的数据目录锁 ${lockPath}：${errorMessage(error)}`)
    }
    safeUnlink(stalePath)
    // 回到循环开头重新竞争创建锁。
  }

  throw new LauncherError('HOME_LOCKED', `无法获取工作台数据目录锁 ${lockPath}：多次尝试均与其他启动者竞争失败，请稍后重试。`, { lockPath })
}

/* -------------------------------------------------------------------------- */
/* 浏览器打开与无头降级                                                        */
/* -------------------------------------------------------------------------- */

export type BrowserOpenMode = 'app-window' | 'default-browser' | 'manual' | 'disabled'

export interface BrowserOpenOutcome {
  opened: boolean
  mode: BrowserOpenMode
  reason?: string
}

export interface BrowserOpenContext {
  /** 含一次性 bootstrap fragment 的完整 URL；仅用于传给浏览器，不得记录。 */
  url: string
  homeDir: string
  env: NodeJS.ProcessEnv
  platform: NodeJS.Platform
}

export type BrowserOpener = (context: BrowserOpenContext) => BrowserOpenOutcome | Promise<BrowserOpenOutcome>

interface SpawnedLike {
  once(event: string, listener: (...args: unknown[]) => void): unknown
  unref?: () => void
  kill?: () => unknown
}

export interface BrowserOpenDeps {
  platform?: NodeJS.Platform
  env?: NodeJS.ProcessEnv
  exists?: (path: string) => boolean
  spawn?: (command: string, args: string[], options: SpawnOptions) => SpawnedLike
  mkdir?: (path: string) => void
  timeoutMs?: number
}

function spawnDetached(
  spawnFn: (command: string, args: string[], options: SpawnOptions) => SpawnedLike,
  command: string,
  args: string[],
  timeoutMs: number,
): Promise<{ ok: boolean; reason?: string }> {
  return new Promise((resolvePromise) => {
    let settled = false
    let child: SpawnedLike | undefined
    const done = (result: { ok: boolean; reason?: string }) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolvePromise(result)
    }
    const timer = setTimeout(() => {
      try {
        child?.unref?.()
      } catch {
        // ignore
      }
      done({ ok: true })
    }, timeoutMs)
    timer.unref?.()
    try {
      child = spawnFn(command, args, {
        stdio: 'ignore',
        detached: true,
        windowsHide: true,
      })
    } catch (error) {
      done({ ok: false, reason: `无法启动 ${command}：${errorMessage(error)}` })
      return
    }
    child.once('spawn', () => {
      try {
        child?.unref?.()
      } catch {
        // ignore
      }
      done({ ok: true })
    })
    child.once('error', (error: unknown) => {
      done({ ok: false, reason: `${command} 启动失败：${errorMessage(error)}` })
    })
  })
}

function windowsBrowserCandidates(env: NodeJS.ProcessEnv): string[] {
  const candidates: string[] = []
  const override = env.WORKBENCH_BROWSER_EXE
  if (override) candidates.push(override)
  const roots = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(
    (value): value is string => typeof value === 'string' && value.length > 0,
  )
  for (const root of roots) {
    candidates.push(join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'))
    candidates.push(join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'))
  }
  return candidates
}

/** 生成给 `--app` 使用的 Chromium 参数。使用工作台专属浏览器数据目录，不改用户默认浏览器配置。 */
export function chromiumAppArgs(url: string, homeDir: string): string[] {
  return [
    `--app=${url}`,
    `--user-data-dir=${join(resolve(homeDir), BROWSER_PROFILE_DIR_NAME)}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,960',
  ]
}

/**
 * 默认打开策略：
 * - Windows：优先用已安装的 Edge/Chrome 以 `--app=<url>` + 工作台专属浏览器数据目录打开独立应用式窗口；
 *   找不到或启动失败时退回系统默认浏览器（`cmd /c start`）；再失败则由上层写入手动打开文件。
 * - macOS：`open <url>`（系统默认浏览器）；Linux/其他：`xdg-open <url>`。
 * 不修改任何系统默认浏览器设置。
 */
export async function openSystemBrowser(
  context: BrowserOpenContext,
  deps: BrowserOpenDeps = {},
): Promise<BrowserOpenOutcome> {
  const platform = deps.platform ?? context.platform ?? process.platform
  const env = deps.env ?? context.env ?? process.env
  const exists = deps.exists ?? existsSync
  const spawnFn = deps.spawn ?? (nodeSpawn as unknown as (command: string, args: string[], options: SpawnOptions) => SpawnedLike)
  const mkdir = deps.mkdir ?? ((path: string) => mkdirSync(path, { recursive: true }))
  const timeoutMs = deps.timeoutMs ?? 1_500
  const reasons: string[] = []

  if (platform === 'win32') {
    const candidates = windowsBrowserCandidates(env)
    for (const candidate of candidates) {
      if (!exists(candidate)) continue
      try {
        mkdir(join(resolve(context.homeDir), BROWSER_PROFILE_DIR_NAME))
      } catch (error) {
        reasons.push(`无法创建浏览器数据目录：${errorMessage(error)}`)
        break
      }
      const result = await spawnDetached(spawnFn, candidate, chromiumAppArgs(context.url, context.homeDir), timeoutMs)
      if (result.ok) return { opened: true, mode: 'app-window' }
      reasons.push(result.reason ?? '浏览器进程未启动')
    }
    // 仅允许由启动器生成的安全 URL 字符进入 cmd 命令行；base64url 码和入口路径都不含 cmd 元字符。
    if (/^[A-Za-z0-9:/?#=&%._~-]+$/.test(context.url)) {
      const result = await spawnDetached(
        spawnFn,
        'cmd.exe',
        ['/d', '/s', '/c', `start "" "${context.url}"`],
        timeoutMs,
      )
      if (result.ok) return { opened: true, mode: 'default-browser' }
      reasons.push(result.reason ?? '默认浏览器启动失败')
    } else {
      reasons.push('URL 含不适用于命令行的字符')
    }
    return { opened: false, mode: 'manual', reason: reasons.join('；') || '没有可用的浏览器' }
  }

  const command = platform === 'darwin' ? 'open' : 'xdg-open'
  const result = await spawnDetached(spawnFn, command, [context.url], timeoutMs)
  if (result.ok) return { opened: true, mode: 'default-browser' }
  return { opened: false, mode: 'manual', reason: result.reason ?? `${command} 不可用` }
}

/* -------------------------------------------------------------------------- */
/* launch 注入接口                                                             */
/* -------------------------------------------------------------------------- */

/** 传给 D08 注入的 createServer 回调；字段与 D03 createLocalServer 的监听/授权参数对齐。 */
export interface LocalServerConfig {
  host: typeof LOOPBACK_HOST
  port: number
  staticDir: string
  bootstrapCode: string
  bootstrapTtlMs: number
}

/**
 * D03 `createLocalServer()` 返回句柄的最小结构；D03 的 `LocalServer` 可直接满足。
 * 传入的 bootstrapCode 正常会被 D03 采用；若句柄另有有效 bootstrapCode/takeBootstrapCode，以句柄为准。
 */
export interface LocalServerHandle {
  readonly host?: string
  readonly port: number
  readonly bootstrapCode?: string
  takeBootstrapCode?(): string | undefined
  /** 关闭 HTTP/WS 监听与连接；可返回 D03 的 LocalServerCloseResult（clean/remaining*）。 */
  close(): Promise<unknown> | unknown
}

export type CreateLocalServerFn = (config: LocalServerConfig) => Promise<LocalServerHandle> | LocalServerHandle

export interface LaunchOptions {
  createServer: CreateLocalServerFn
  homeDir: string
  workspaceDir?: string
  staticDir?: string
  host?: typeof LOOPBACK_HOST
  /** 0（默认）= 由操作系统分配回环端口；显式 1–65535 = 严格使用该端口。 */
  port?: number
  /** 显式端口被占用时是否自动回落到系统分配的新端口（默认 false，端口冲突报错）。 */
  allowPortFallback?: boolean
  entryPath?: string
  /** 浏览器打开的公开来源；仅 dev:local 经本机代理时与监听端口不同，默认等于服务实际来源。 */
  publicOrigin?: string
  /** true/缺省 = 系统浏览器（Windows 优先独立应用窗口）；false = 无头模式只写手动打开文件。 */
  openBrowser?: boolean | BrowserOpener
  bootstrapCode?: string
  bootstrapTtlMs?: number
  startupTimeoutMs?: number
  shutdownTimeoutMs?: number
  openTimeoutMs?: number
  logger?: (line: string) => void
  platform?: NodeJS.Platform
  env?: NodeJS.ProcessEnv
  /** 默认 true：监听 SIGINT/SIGTERM/SIGHUP 与父进程 IPC 关闭通知。测试可关。 */
  manageProcessSignals?: boolean
  isProcessAlive?: (pid: number) => boolean
  /** 外部中止信号；触发与 Ctrl+C 相同的优雅关闭流程。 */
  signal?: AbortSignal
  onReady?: (info: LaunchReadyInfo) => void
}

export interface LaunchReadyInfo {
  host: typeof LOOPBACK_HOST
  /** 服务实际监听端口（可能由系统分配）。 */
  port: number
  serverOrigin: string
  /** 浏览器可访问的公开来源（生产与 serverOrigin 相同；dev 模式下为 Vite 来源）。 */
  origin: string
  entryPath: string
  /** 不带授权码的安全地址，可打印进日志。 */
  safeUrl: string
  homeDir: string
  workspaceDir: string
  staticDir: string
  bootstrapTtlMs: number
  browser: BrowserOpenOutcome
  /** 浏览器未自动打开时，一次性打开链接写入的本机文件路径（不打印内容）。 */
  manualOpenFile: string | null
}

export interface ShutdownReport {
  /** 服务关闭已确认、锁已释放且无错误。 */
  closed: boolean
  serverClosed: boolean
  lockReleased: boolean
  manualOpenFileRemoved: boolean
  errors: string[]
}

export interface RunningLocalWorkbench {
  readonly info: LaunchReadyInfo
  /** 含一次性授权码的完整入口 URL；仅供程序内部/测试使用，不应写入日志。 */
  readonly url: string
  readonly safeUrl: string
  readonly closed: Promise<ShutdownReport>
  close(reason?: string): Promise<ShutdownReport>
}

/* -------------------------------------------------------------------------- */
/* 环境默认值（给 D08 main.ts 使用）                                            */
/* -------------------------------------------------------------------------- */

export interface LaunchEnvDefaults {
  port?: number
  allowPortFallback?: boolean
  openBrowser?: boolean
  publicOrigin?: string
  homeDir?: string
  entryPath?: string
  shutdownTimeoutMs?: number
}

/** 解析 scripts/start-local.mjs 传给 main 的环境变量；非法值直接报清晰错误。 */
export function launchOptionsFromEnv(env: NodeJS.ProcessEnv = process.env): LaunchEnvDefaults {
  const defaults: LaunchEnvDefaults = {}
  const portRaw = env[ENV.port]
  if (portRaw !== undefined && portRaw !== '') {
    if (!/^\d{1,5}$/.test(portRaw)) {
      throw new LauncherError('INVALID_OPTIONS', `环境变量 ${ENV.port} 无效：${JSON.stringify(portRaw)}（应为 0–65535 的整数）`)
    }
    defaults.port = normalizePort(Number(portRaw), true)
  }
  const fallbackRaw = env[ENV.portFallback]
  if (fallbackRaw === '1' || fallbackRaw === 'true') defaults.allowPortFallback = true
  const noOpen = env[ENV.noOpen]
  if (noOpen === '1' || noOpen === 'true') defaults.openBrowser = false
  const devOrigin = env[ENV.devOrigin]
  if (devOrigin !== undefined && devOrigin !== '') defaults.publicOrigin = normalizeLoopbackOrigin(devOrigin)
  const home = env[ENV.homeDir]
  if (home !== undefined && home.trim() !== '') defaults.homeDir = resolve(home.trim())
  const entry = env[ENV.entryPath]
  if (entry !== undefined && entry !== '') defaults.entryPath = normalizeEntryPath(entry)
  const shutdownRaw = env[ENV.shutdownTimeoutMs]
  if (shutdownRaw !== undefined && shutdownRaw !== '') {
    if (!/^\d{1,6}$/.test(shutdownRaw) || Number(shutdownRaw) < 1) {
      throw new LauncherError('INVALID_OPTIONS', `环境变量 ${ENV.shutdownTimeoutMs} 无效：${JSON.stringify(shutdownRaw)}`)
    }
    defaults.shutdownTimeoutMs = Number(shutdownRaw)
  }
  return defaults
}

/* -------------------------------------------------------------------------- */
/* launch 主流程                                                               */
/* -------------------------------------------------------------------------- */

interface TimeoutResult<T> {
  timedOut: boolean
  value?: T
  error?: unknown
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<TimeoutResult<T>> {
  return new Promise((resolvePromise) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      resolvePromise({ timedOut: true })
    }, ms)
    promise.then(
      (value) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolvePromise({ timedOut: false, value })
      },
      (error: unknown) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolvePromise({ timedOut: false, error })
      },
    )
  })
}

function isPortInUseError(error: unknown): boolean {
  return errnoCode(error) === 'EADDRINUSE' || /EADDRINUSE/.test(errorMessage(error))
}

async function bestEffortClose(handle: LocalServerHandle | undefined): Promise<void> {
  if (!handle || typeof handle.close !== 'function') return
  try {
    await handle.close()
  } catch {
    // 启动失败回滚时的尽力关闭；原始错误更重要。
  }
}

export async function launch(options: LaunchOptions): Promise<RunningLocalWorkbench> {
  if (!options || typeof options.createServer !== 'function') {
    throw new LauncherError('INVALID_OPTIONS', 'launch 需要注入 createServer 回调')
  }
  if (typeof options.homeDir !== 'string' || options.homeDir.trim() === '') {
    throw new LauncherError('INVALID_OPTIONS', 'launch 需要明确的工作台数据目录 homeDir')
  }
  const host = options.host ?? LOOPBACK_HOST
  if (host !== LOOPBACK_HOST) {
    throw new LauncherError('INVALID_OPTIONS', `只允许监听回环地址 ${LOOPBACK_HOST}，收到：${JSON.stringify(host)}`)
  }
  const requestedPort = normalizePort(options.port, true)
  const entryPath = normalizeEntryPath(options.entryPath)
  const homeDir = resolve(options.homeDir)
  const workspaceDir = resolve(options.workspaceDir ?? join(homeDir, 'workspace'))
  const staticDir = resolve(options.staticDir ?? join(process.cwd(), 'dist', 'local-workbench'))
  const bootstrapTtlMs = options.bootstrapTtlMs ?? DEFAULT_BOOTSTRAP_TTL_MS
  const startupTimeoutMs = options.startupTimeoutMs ?? DEFAULT_STARTUP_TIMEOUT_MS
  const shutdownTimeoutMs = options.shutdownTimeoutMs ?? DEFAULT_SHUTDOWN_TIMEOUT_MS
  const openTimeoutMs = options.openTimeoutMs ?? DEFAULT_OPEN_TIMEOUT_MS
  const logger = options.logger ?? defaultLogger
  const env = options.env ?? process.env
  const platform = options.platform ?? process.platform
  const publicOriginOption = options.publicOrigin === undefined ? undefined : normalizeLoopbackOrigin(options.publicOrigin)
  if (!Number.isFinite(bootstrapTtlMs) || bootstrapTtlMs <= 0) {
    throw new LauncherError('INVALID_OPTIONS', `bootstrapTtlMs 无效：${String(options.bootstrapTtlMs)}`)
  }

  const secrets: string[] = []
  const log = (line: string) => logger(redactSecrets(line, secrets))

  mkdirSync(homeDir, { recursive: true })
  const manualOpenFile = join(homeDir, MANUAL_OPEN_FILE_NAME)
  // 上一次运行遗留的手动链接（即使未过期也不应继续使用）。
  safeUnlink(manualOpenFile)

  let lock: HomeLock
  try {
    lock = acquireHomeLock(homeDir, { isAlive: options.isProcessAlive })
  } catch (error) {
    if (error instanceof LauncherError) throw error
    throw new LauncherError('HOME_LOCKED', `无法锁定工作台数据目录 ${homeDir}：${errorMessage(error)}`)
  }

  let initialCode: string
  try {
    initialCode = validateBootstrapCode(options.bootstrapCode ?? generateBootstrapCode())
  } catch (error) {
    lock.release()
    throw error
  }
  secrets.push(initialCode)

  let handle: LocalServerHandle | undefined
  let actualPort: number
  let resolvedCode: string
  try {
    /* ---------------------------- 1. 启动服务 ---------------------------- */
    let attemptPort = requestedPort
    let usedPortFallback = false
    let started: LocalServerHandle | undefined
    for (;;) {
      const config: LocalServerConfig = {
        host,
        port: attemptPort,
        staticDir,
        bootstrapCode: initialCode,
        bootstrapTtlMs,
      }
      const pending = Promise.resolve().then(() => options.createServer(config))
      const outcome = await withTimeout(pending, startupTimeoutMs)
      if (outcome.timedOut) {
        // 超时后若服务迟到就绪，立刻关闭它，避免遗留监听。
        pending.then((late) => bestEffortClose(late)).catch(() => undefined)
        throw new LauncherError(
          'SERVER_START_FAILED',
          `本地服务在 ${startupTimeoutMs}ms 内未完成启动握手。`,
          { timeoutMs: startupTimeoutMs },
        )
      }
      if (outcome.error !== undefined) {
        if (isPortInUseError(outcome.error)) {
          if (options.allowPortFallback && attemptPort !== 0 && !usedPortFallback) {
            usedPortFallback = true
            log(`端口 ${attemptPort} 已被占用，改用系统分配的回环端口（--allow-port-fallback）。`)
            attemptPort = 0
            continue
          }
          throw new LauncherError(
            'PORT_IN_USE',
            `端口 ${attemptPort} 已被占用。请关闭占用该端口的程序，或省略 --port 使用自动端口（也可加 --allow-port-fallback 自动改用其他端口）。`,
            { port: attemptPort },
          )
        }
        throw new LauncherError(
          'SERVER_START_FAILED',
          `本地服务启动失败：${redactSecrets(errorMessage(outcome.error), secrets)}`,
        )
      }
      started = outcome.value
      break
    }
    handle = started
    if (!handle || typeof handle !== 'object' || typeof handle.close !== 'function') {
      throw new LauncherError('SERVER_HANDLE_INVALID', 'createServer 未返回包含 close() 与 port 的有效句柄。')
    }
    if (handle.host !== undefined && handle.host !== LOOPBACK_HOST) {
      throw new LauncherError('SERVER_HANDLE_INVALID', `服务报告了非回环监听地址：${JSON.stringify(handle.host)}`)
    }
    try {
      actualPort = normalizePort(handle.port, false)
    } catch {
      throw new LauncherError('SERVER_HANDLE_INVALID', `服务返回了无效的监听端口：${JSON.stringify(handle.port)}`)
    }
    // 以服务实际注册的授权码为准（正常等于 launcher 传入值）。
    let fromHandle: string | undefined
    if (typeof handle.takeBootstrapCode === 'function') fromHandle = handle.takeBootstrapCode()
    else if (typeof handle.bootstrapCode === 'string' && handle.bootstrapCode.length >= 16) fromHandle = handle.bootstrapCode
    resolvedCode = validateBootstrapCode(fromHandle ?? initialCode)
    secrets.push(resolvedCode)

    const serverOrigin = `http://${LOOPBACK_HOST}:${actualPort}`
    const origin = publicOriginOption ?? serverOrigin
    const safeUrl = `${origin}${entryPath}`
    const url = `${safeUrl}#bootstrap=${encodeURIComponent(resolvedCode)}`

    /* ---------------------------- 2. 打开浏览器 --------------------------- */
    let browser: BrowserOpenOutcome
    if (options.openBrowser === false) {
      browser = { opened: false, mode: 'disabled', reason: '已禁用自动打开浏览器' }
    } else {
      const opener: BrowserOpener = typeof options.openBrowser === 'function' ? options.openBrowser : openSystemBrowser
      try {
        const openOutcome = await withTimeout(
          Promise.resolve().then(() => opener({ url, homeDir, env, platform })),
          openTimeoutMs,
        )
        if (openOutcome.timedOut) {
          browser = { opened: false, mode: 'manual', reason: `打开浏览器超时（${openTimeoutMs}ms）` }
        } else if (openOutcome.error !== undefined) {
          browser = { opened: false, mode: 'manual', reason: redactSecrets(errorMessage(openOutcome.error), secrets) }
        } else {
          const value = openOutcome.value
          browser = value && typeof value === 'object' && typeof value.opened === 'boolean'
            ? { opened: value.opened, mode: value.mode ?? (value.opened ? 'default-browser' : 'manual'), reason: value.reason }
            : { opened: false, mode: 'manual', reason: '浏览器打开器未返回有效结果' }
        }
      } catch (error) {
        browser = { opened: false, mode: 'manual', reason: redactSecrets(errorMessage(error), secrets) }
      }
      if (browser.reason !== undefined) browser.reason = redactSecrets(browser.reason, secrets)
    }

    const timers: NodeJS.Timeout[] = []
    let manualOpenWritten = false
    if (!browser.opened) {
      // 无头/无浏览器降级：把一次性入口写到仅当前用户可读的本机文件，日志只给路径不给码。
      try {
        writeFileSync(manualOpenFile, `${url}\n`, { encoding: 'utf8', mode: 0o600 })
        manualOpenWritten = true
        const expires = Math.max(1, Math.round(bootstrapTtlMs / 1000))
        log(
          `未能自动打开浏览器${browser.reason ? `（${browser.reason}）` : ''}。请在 ${expires} 秒内用本机浏览器打开文件：${manualOpenFile}（内容为一次性入口链接，请勿分享）。`,
        )
        const cleanupTimer = setTimeout(() => {
          try {
            if (manualOpenWritten) unlinkSync(manualOpenFile)
          } catch {
            // 已被关闭流程清理或已过期。
          }
        }, bootstrapTtlMs + 5_000)
        cleanupTimer.unref?.()
        timers.push(cleanupTimer)
      } catch (error) {
        browser = { ...browser, reason: `${browser.reason ?? '无法自动打开浏览器'}；写入手动打开文件失败：${redactSecrets(errorMessage(error), secrets)}` }
        log(`写入手动打开文件失败（${manualOpenFile}）：${redactSecrets(errorMessage(error), secrets)}`)
      }
    }

    const info: LaunchReadyInfo = {
      host,
      port: actualPort,
      serverOrigin,
      origin,
      entryPath,
      safeUrl,
      homeDir,
      workspaceDir,
      staticDir,
      bootstrapTtlMs,
      browser,
      manualOpenFile: manualOpenWritten ? manualOpenFile : null,
    }
    log(
      `本地工作台已就绪：${safeUrl}（监听 127.0.0.1:${actualPort}，数据目录 ${homeDir}，服务 PID ${process.pid}）`
      + (browser.opened ? '。关闭本终端/Ctrl+C 才会停止服务；仅关闭浏览器窗口不会停止。' : '。'),
    )

    /* ------------------------- 3. 关闭与信号接线 ------------------------- */
    let closePromise: Promise<ShutdownReport> | undefined
    let resolveClosed: (report: ShutdownReport) => void = () => undefined
    const closed = new Promise<ShutdownReport>((resolvePromise) => {
      resolveClosed = resolvePromise
    })
    let releaseAbortListener: (() => void) | undefined

    const runClose = async (reason: string): Promise<ShutdownReport> => {
      const errors: string[] = []
      log(reason ? `正在关闭本地工作台（${reason}）…` : '正在关闭本地工作台…')
      let serverConfirmed = false
      let resultValue: unknown
      let timedOut = false
      try {
        const outcome = await withTimeout(Promise.resolve().then(() => handle?.close()), shutdownTimeoutMs)
        if (outcome.timedOut) {
          timedOut = true
          errors.push(`服务关闭超时（${shutdownTimeoutMs}ms），未确认端口与连接已释放`)
        } else if (outcome.error !== undefined) {
          errors.push(`关闭服务失败：${redactSecrets(errorMessage(outcome.error), secrets)}`)
        } else {
          resultValue = outcome.value
          if (resultValue && typeof resultValue === 'object' && 'clean' in resultValue && (resultValue as { clean?: unknown }).clean === false) {
            const detail = resultValue as { remainingConnections?: unknown; remainingSubscriptions?: unknown }
            errors.push(
              `服务未完成干净关闭（剩余连接 ${String(detail.remainingConnections ?? '未知')}，剩余订阅 ${String(detail.remainingSubscriptions ?? '未知')}）`,
            )
          } else {
            serverConfirmed = true
          }
        }
      } catch (error) {
        errors.push(`关闭服务失败：${redactSecrets(errorMessage(error), secrets)}`)
      }

      let lockReleased = false
      if (serverConfirmed && !timedOut) {
        lockReleased = lock.release()
        if (!lockReleased) errors.push(`未能释放数据目录锁（可能已不属于本进程）：${lock.filePath}`)
      } else {
        errors.push('未确认服务已退出：保留数据目录锁文件，不释放该锁，由下次启动核对持有者 PID 后再回收')
      }

      let manualOpenFileRemoved = false
      try {
        if (existsSync(manualOpenFile)) unlinkSync(manualOpenFile)
        manualOpenFileRemoved = true
      } catch (error) {
        errors.push(`清理手动打开文件失败：${redactSecrets(errorMessage(error), secrets)}`)
      }
      for (const timer of timers) clearTimeout(timer)

      const report: ShutdownReport = {
        closed: serverConfirmed && lockReleased && errors.length === 0,
        serverClosed: serverConfirmed,
        lockReleased,
        manualOpenFileRemoved,
        errors,
      }
      log(
        report.closed
          ? '本地工作台已关闭：服务监听与数据目录锁已释放。'
          : `本地工作台关闭存在未确认项：${errors.join('；')}`,
      )
      return report
    }

    const close = (reason = ''): Promise<ShutdownReport> => {
      if (!closePromise) {
        closePromise = runClose(reason).then(
          (report) => {
            resolveClosed(report)
            return report
          },
          (error: unknown) => {
            // runClose 本身不预期抛错；保底保证 closed 总能落定。
            const report: ShutdownReport = {
              closed: false,
              serverClosed: false,
              lockReleased: false,
              manualOpenFileRemoved: false,
              errors: [`关闭流程异常：${redactSecrets(errorMessage(error), secrets)}`],
            }
            resolveClosed(report)
            return report
          },
        )
      }
      return closePromise
    }

    const onSignal = (signal: string) => {
      if (closePromise) {
        log(`已收到 ${signal}，关闭仍在进行，请稍候…`)
        return
      }
      void close(signal)
    }
    const onSigint = () => onSignal('SIGINT')
    const onSigterm = () => onSignal('SIGTERM')
    const onSighup = () => onSignal('SIGHUP')
    const onSigbreak = () => onSignal('SIGBREAK')
    const onIpcMessage = (message: unknown) => {
      // scripts/start-local.mjs 通过 IPC 转发父进程收到的 Ctrl+C / 终止信号。
      if (message && typeof message === 'object' && (message as { type?: unknown }).type === 'workbench:shutdown') {
        const rawReason = (message as { reason?: unknown }).reason
        const reason = typeof rawReason === 'string' && rawReason.length > 0 ? rawReason.slice(0, 40) : '父进程通知'
        onSignal(reason)
      }
    }
    const cleanupListeners = () => {
      process.off('SIGINT', onSigint)
      process.off('SIGTERM', onSigterm)
      process.off('SIGHUP', onSighup)
      process.off('SIGBREAK', onSigbreak)
      process.off('message', onIpcMessage)
      try {
        releaseAbortListener?.()
      } catch {
        // ignore
      }
      releaseAbortListener = undefined
    }
    if (options.manageProcessSignals !== false) {
      process.on('SIGINT', onSigint)
      process.on('SIGTERM', onSigterm)
      if (platform !== 'win32') process.on('SIGHUP', onSighup)
      // Windows 控制台的 Ctrl+Break 以 SIGBREAK 到达；与 Ctrl+C 一样触发优雅关闭。
      if (platform === 'win32') process.on('SIGBREAK', onSigbreak)
      if (typeof process.send === 'function') process.on('message', onIpcMessage)
    }
    if (options.signal) {
      if (options.signal.aborted) {
        void close('外部中止')
      } else {
        const abortListener = () => onSignal('外部中止')
        options.signal.addEventListener('abort', abortListener, { once: true })
        releaseAbortListener = () => options.signal?.removeEventListener('abort', abortListener)
      }
    }
    // 无论关闭是由信号、IPC 还是 running.close() 触发，落定后都移除监听，避免同一进程多次 launch 累积处理器。
    void closed.then(() => cleanupListeners())
    const running: RunningLocalWorkbench = {
      info,
      url,
      safeUrl,
      closed,
      close,
    }

    if (typeof options.onReady === 'function') {
      try {
        options.onReady(info)
      } catch (error) {
        log(`onReady 回调异常（不影响服务运行）：${redactSecrets(errorMessage(error), secrets)}`)
      }
    }
    return running
  } catch (error) {
    // 启动失败：释放本次已经拿到的资源后，把可定位的错误交回调用方。
    await bestEffortClose(handle)
    lock.release()
    if (error instanceof LauncherError) throw error
    throw new LauncherError('SERVER_START_FAILED', `启动本地工作台失败：${redactSecrets(errorMessage(error), secrets)}`)
  }
}
