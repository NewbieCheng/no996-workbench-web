/**
 * P1.1 · 官方 DSH Web 0.3.0-rc.4 独立启动器（不修改官方源码/安装产物）。
 *
 * 每个实例只使用调用方显式给出的专用 `dshHome` 与 `workspaceDir`：
 * - 子进程环境强制 `DSH_HOME=dshHome`，并剔除继承的 `DSH_*`（含 `DSH_WEB_URL` 等运行时值）；
 * - 启动输出里的登录 URL 只保存在内存句柄中；日志、回调、错误与可序列化摘要一律不含 token；
 * - 同一 `dshHome` 通过锁文件拒绝第二个实例；不同 home 可并行；
 * - 停止时只回收本实例启动的进程（POSIX 进程组 / Windows `taskkill /T /F <pid>`）。
 *
 * 该模块不调用模型、不读取真实用户 profile、不写入官方包目录。
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import { isIP } from 'node:net'
import { StringDecoder } from 'node:string_decoder'
import { currentProcessStartedAt, pidMatchesStartSync } from '../process-identity.ts'

export const REDACTED = '[REDACTED]'
export const OFFICIAL_HOST_DEFAULTS = Object.freeze({
  host: '127.0.0.1',
  port: 0,
  startupTimeoutMs: 60_000,
  stopTimeoutMs: 5_000,
  maxLogLines: 200,
  maxLogLineLength: 16_000,
})
const LOCK_FILE_NAME = '.no996-native-host.lock'
const CLI_RELATIVE = 'node_modules/@deepseek-ai/dsh/lib/bin.js'
const CLI_PACKAGE_RELATIVE = 'node_modules/@deepseek-ai/dsh/package.json'

export type OfficialHostErrorCode =
  | 'INVALID_OPTIONS'
  | 'REPO_NOT_FOUND'
  | 'UNSAFE_PATH'
  | 'INVALID_PATH'
  | 'PATH_CONFLICT'
  | 'CLI_NOT_FOUND'
  | 'NODE_NOT_FOUND'
  | 'PATCH_NOT_FOUND'
  | 'UNSAFE_HOST'
  | 'UNSAFE_ENV'
  | 'DSH_HOME_IN_USE'
  | 'LOCK_FAILED'
  | 'SPAWN_FAILED'
  | 'STARTUP_TIMEOUT'
  | 'EARLY_EXIT'
  | 'BAD_STARTUP_URL'
  | 'STOP_TIMEOUT'

export type OfficialHostLogStream = 'stdout' | 'stderr'

export interface RedactedLogLine {
  readonly stream: OfficialHostLogStream
  readonly line: string
  readonly elapsedMs: number
  readonly truncated?: boolean
}

export interface OfficialHostErrorDetails {
  exitCode?: number | null
  signal?: string | null
  logs?: readonly RedactedLogLine[]
  pid?: number
  port?: number
  path?: string
  code?: string | number
  cleanupError?: { code: string; message: string }
}

/** 结构化错误：`message` 与 `details` 只含脱敏内容，不含登录 URL/token。 */
export class OfficialHostError extends Error {
  readonly code: OfficialHostErrorCode
  readonly details: OfficialHostErrorDetails

  constructor(code: OfficialHostErrorCode, message: string, details: OfficialHostErrorDetails = {}) {
    super(message)
    this.name = 'OfficialHostError'
    this.code = code
    this.details = details
  }

  toJSON(): { name: string; code: OfficialHostErrorCode; message: string; details: OfficialHostErrorDetails } {
    return { name: this.name, code: this.code, message: this.message, details: this.details }
  }
}

export interface OfficialHostStartOptions {
  /** 包含 node_modules/@deepseek-ai/dsh 与 node_modules/node 的项目根目录。 */
  readonly repoRoot: string
  /** 本空间独占的可写数据根；必须绝对、专用，拒绝真实用户 home/盘根等。 */
  readonly dshHome: string
  /** 子进程 cwd；必须绝对、专用，且与 dshHome 互不包含。 */
  readonly workspaceDir: string
  /** 追加的官方 loader overlay（`--patch`）。相对路径按 repoRoot 解析，传给 CLI 时始终为绝对路径。 */
  readonly patches?: readonly string[]
  /** 回环监听端口；0（默认）由系统自动分配。 */
  readonly port?: number
  /** 回环监听地址字面量；默认 127.0.0.1。 */
  readonly host?: string
  /** 额外显式环境变量。不能覆盖 `DSH_HOME`（由 dshHome 强制注入）；不允许 `DSH_WEB_URL`。 */
  readonly env?: Readonly<Record<string, string | undefined>>
  readonly startupTimeoutMs?: number
  /** stop() 未指定 graceMs 时的预算。 */
  readonly stopTimeoutMs?: number
  readonly onLog?: (entry: RedactedLogLine) => void
  /** 内存中保留的脱敏日志尾部条数；默认 200。 */
  readonly maxLogLines?: number
  /** 单行日志上限（超出会分段并标记 truncated）；默认 16000。 */
  readonly maxLogLineLength?: number
}

export interface OfficialHostStopOptions {
  /** POSIX: SIGTERM 后等待升级 SIGKILL 的时长；Windows 无优雅信号，仅作回收等待预算。 */
  readonly graceMs?: number
}

export interface OfficialHostStopResult {
  readonly stopped: boolean
  readonly alreadyExited: boolean
  readonly exitCode: number | null
  readonly signal: string | null
  readonly forced: boolean
  readonly elapsedMs: number
}

export interface OfficialHostExitInfo {
  readonly code: number | null
  readonly signal: string | null
  readonly at: number
}

export interface OfficialHostSummary {
  readonly origin: string
  readonly port: number
  readonly host: string
  readonly pid: number
  readonly version: string
  readonly stopped: boolean
  readonly exited: boolean
}

/** 已就绪的官方 Web Host 句柄。loginUrl 是原型上的 getter，不参与 JSON.stringify/Object.keys。 */
export interface OfficialHost {
  /** 不含凭据的 `http(s)://host:port`。 */
  readonly origin: string
  readonly port: number
  readonly host: string
  readonly pid: number
  /** 官方 @deepseek-ai/dsh 包版本（读取项目内 package.json，不启动额外进程）。 */
  readonly version: string
  /** 含一次性 launch token 的登录 URL：只在内存返回，禁止打印/落盘。 */
  readonly loginUrl: string
  readonly stopped: boolean
  readonly exited: boolean
  readonly exitInfo: OfficialHostExitInfo | null
  /** 返回脱敏日志副本。 */
  getLogs(): readonly RedactedLogLine[]
  /** 等待退出；超时返回 null。默认预算为 stopTimeoutMs。 */
  waitForExit(timeoutMs?: number): Promise<OfficialHostExitInfo | null>
  /** 幂等停止并等待进程退出/锁释放。 */
  stop(options?: OfficialHostStopOptions): Promise<OfficialHostStopResult>
  toJSON(): OfficialHostSummary
}

// ---------------------------------------------------------------------------
// Redaction
// ---------------------------------------------------------------------------

const QUERY_SECRET_RE = /([?&](?:token|access_token|refresh_token|auth|auth_token|api_key|apikey|key|secret|password|passwd|credential)=)[^&#\s"'<>]*/gi
const USERINFO_RE = /(https?:\/\/)[^/\s:@]+(?::[^/\s@]*)?@/gi
const AUTH_HEADER_RE = /((?:proxy-)?authorization\s*:\s*(?:bearer|basic)\s+)[^\s]+/gi
const BEARER_RE = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi
const COOKIE_HEADER_RE = /\b((?:set-)?cookie\s*:\s*)[^\r\n]+/gi
const ANSI_RE = /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><~]/g
const SECRET_ENV_KEY_RE = /(?:TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|API_KEY|APIKEY|ACCESS_KEY|PRIVATE_KEY)/i

function stripAnsi(text: string): string {
  return text.replace(ANSI_RE, '')
}

/** 脱敏器：按已知密钥值（原样/URL 编码）与常见凭据形态替换。 */
export class Redactor {
  #secrets = new Set<string>()

  constructor(secrets: Iterable<string> = []) {
    for (const secret of secrets) this.addSecret(secret)
  }

  addSecret(value: string | null | undefined): void {
    if (typeof value !== 'string' || value.length === 0) return
    if (this.#secrets.size >= 64) return
    this.#secrets.add(value)
    if (value.length >= 4) {
      try {
        this.#secrets.add(encodeURIComponent(value))
        this.#secrets.add(new URLSearchParams({ v: value }).toString().slice(2))
      } catch {
        // ignore malformed surrogates
      }
    }
  }

  redact(input: string): string {
    let out = input
      .replace(QUERY_SECRET_RE, `$1${REDACTED}`)
      .replace(USERINFO_RE, `$1${REDACTED}@`)
      .replace(AUTH_HEADER_RE, `$1${REDACTED}`)
      .replace(BEARER_RE, `$1 ${REDACTED}`)
      .replace(COOKIE_HEADER_RE, `$1${REDACTED}`)
    const ordered = [...this.#secrets].filter((secret) => secret.length > 0).sort((a, b) => b.length - a.length)
    for (const secret of ordered) {
      if (out.includes(secret)) out = out.split(secret).join(REDACTED)
    }
    return out
  }
}

/** 纯函数脱敏（测试与外部日志复用）：不记录 URL token、Bearer/Basic、Cookie 或显式密钥值。 */
export function redactSecrets(text: string, secrets: Iterable<string> = []): string {
  return new Redactor(secrets).redact(text)
}

// ---------------------------------------------------------------------------
// Path / environment validation
// ---------------------------------------------------------------------------

function compareKey(pathValue: string): string {
  const resolved = resolve(pathValue)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function isSameOrInside(child: string, parent: string): boolean {
  const rel = relative(compareKey(parent), compareKey(child))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

function errorCode(error: unknown): string | undefined {
  return error !== null && typeof error === 'object' && 'code' in error
    ? String((error as { code?: unknown }).code)
    : undefined
}

/** 解析已存在前缀的真实路径并保留尚不存在的后缀（防止 symlink/junction 绕过）。 */
function canonicalizePath(input: string): string {
  let current = resolve(input)
  const missing: string[] = []
  for (;;) {
    try {
      const real = realpathSync.native(current)
      if (missing.length > 0) {
        const stats = statSync(real)
        if (!stats.isDirectory()) {
          throw new OfficialHostError('INVALID_PATH', 'A path ancestor exists but is not a directory', { path: input })
        }
        return join(real, ...missing.reverse())
      }
      return real
    } catch (error) {
      if (error instanceof OfficialHostError) throw error
      if (errorCode(error) !== 'ENOENT') {
        throw new OfficialHostError('INVALID_PATH', `Cannot resolve path: ${errorCode(error) ?? 'unknown error'}`, { path: input })
      }
      const parent = dirname(current)
      if (parent === current) {
        throw new OfficialHostError('INVALID_PATH', 'Path has no existing ancestor', { path: input })
      }
      missing.push(basename(current))
      current = parent
    }
  }
}

export interface DedicatedDirectoryInput {
  readonly repoRoot: string
  readonly dshHome: string
  readonly workspaceDir: string
}

export interface DedicatedDirectoryResult {
  readonly repoRoot: string
  readonly dshHome: string
  readonly workspaceDir: string
}

/**
 * 校验仓库根和两个专用数据目录，返回规范化绝对路径（不创建目录）。
 * 拒绝：盘根、真实用户 home、home 的敏感子目录（只放行 os.tmpdir() 的专用子目录，
 * 以及明确命名的产品数据根 `No996Workbench`（%LOCALAPPDATA%/%APPDATA%）和 `~/.no996-workbench` 内的目录）、
 * 仓库根本身/其祖先、node_modules/.git、dshHome 与 workspaceDir 重叠。
 */
export function resolveDedicatedDirectories(input: DedicatedDirectoryInput): DedicatedDirectoryResult {
  if (input === null || typeof input !== 'object') {
    throw new OfficialHostError('INVALID_OPTIONS', 'Options object is required')
  }
  const { repoRoot: rawRepoRoot, dshHome: rawDshHome, workspaceDir: rawWorkspaceDir } = input
  if (typeof rawRepoRoot !== 'string' || rawRepoRoot.trim() === '') {
    throw new OfficialHostError('INVALID_OPTIONS', 'repoRoot must be a non-empty path')
  }
  if (typeof rawDshHome !== 'string' || rawDshHome.trim() === '' || !isAbsolute(rawDshHome)) {
    throw new OfficialHostError('INVALID_OPTIONS', 'dshHome must be an absolute path')
  }
  if (typeof rawWorkspaceDir !== 'string' || rawWorkspaceDir.trim() === '' || !isAbsolute(rawWorkspaceDir)) {
    throw new OfficialHostError('INVALID_OPTIONS', 'workspaceDir must be an absolute path')
  }
  let repoRoot: string
  try {
    repoRoot = canonicalizePath(rawRepoRoot)
  } catch (error) {
    if (error instanceof OfficialHostError) throw error
    throw new OfficialHostError('REPO_NOT_FOUND', 'repoRoot does not exist', { path: rawRepoRoot })
  }
  if (!existsSync(repoRoot) || !statSync(repoRoot).isDirectory()) {
    throw new OfficialHostError('REPO_NOT_FOUND', 'repoRoot does not exist or is not a directory', { path: rawRepoRoot })
  }
  const dshHome = canonicalizePath(rawDshHome)
  const workspaceDir = canonicalizePath(rawWorkspaceDir)
  for (const [label, dir] of [['dshHome', dshHome], ['workspaceDir', workspaceDir]] as const) {
    if (existsSync(dir) && !statSync(dir).isDirectory()) {
      throw new OfficialHostError('INVALID_PATH', `${label} exists but is not a directory`, { path: dir })
    }
  }

  const tempDir = canonicalizePath(tmpdir())
  const homes = new Set<string>()
  for (const candidate of [homedir(), process.env.HOME, process.env.USERPROFILE]) {
    if (typeof candidate === 'string' && candidate.trim() !== '' && isAbsolute(candidate)) {
      try {
        homes.add(canonicalizePath(candidate))
      } catch {
        // ignore unresolvable ambient home candidates
      }
    }
  }
  const homeSensitive = ['.dsh', '.ssh', '.gnupg', '.aws', '.azure', '.kube', 'Desktop', 'Documents', 'Downloads', 'Pictures', 'Videos', 'Music', 'AppData']
  // 唯一允许位于真实 home/AppData 下的产品专用数据根（仍须是带此精确名称的专用目录）。
  const productRoots = new Set<string>()
  const addProductRoot = (candidate: string | undefined): void => {
    if (typeof candidate !== 'string' || candidate.trim() === '' || !isAbsolute(candidate)) return
    try {
      productRoots.add(canonicalizePath(candidate))
    } catch {
      // ignore unresolvable candidate
    }
  }
  addProductRoot(process.env.LOCALAPPDATA === undefined ? undefined : join(process.env.LOCALAPPDATA, 'No996Workbench'))
  addProductRoot(process.env.APPDATA === undefined ? undefined : join(process.env.APPDATA, 'No996Workbench'))
  for (const home of homes) {
    addProductRoot(join(home, '.no996-workbench'))
    addProductRoot(join(home, 'AppData', 'Local', 'No996Workbench'))
    addProductRoot(join(home, 'AppData', 'Roaming', 'No996Workbench'))
  }
  const productRootList = [...productRoots]

  for (const [label, dir] of [['dshHome', dshHome], ['workspaceDir', workspaceDir]] as const) {
    if (compareKey(dir) === compareKey(parse(dir).root)) {
      throw new OfficialHostError('UNSAFE_PATH', `${label} must not be a filesystem/drive root`, { path: dir })
    }
    if (compareKey(dir) === compareKey(tempDir) || isSameOrInside(tempDir, dir)) {
      throw new OfficialHostError('UNSAFE_PATH', `${label} must be a dedicated subdirectory, not the shared temp root or its ancestor`, { path: dir })
    }
    const insideDedicatedTemp = isSameOrInside(dir, tempDir)
    const insideProductRoot = productRootList.some((root) => isSameOrInside(dir, root))
    if (!insideDedicatedTemp && !insideProductRoot) {
      for (const home of homes) {
        if (compareKey(home) === compareKey(parse(home).root)) continue
        if (compareKey(dir) === compareKey(home) || isSameOrInside(home, dir)) {
          throw new OfficialHostError('UNSAFE_PATH', `${label} must not be the real user home or contain it`, { path: dir })
        }
        for (const name of homeSensitive) {
          if (isSameOrInside(dir, join(home, name))) {
            throw new OfficialHostError('UNSAFE_PATH', `${label} must not point inside a real user data directory`, { path: dir })
          }
        }
      }
    }
    if (compareKey(dir) === compareKey(repoRoot) || isSameOrInside(repoRoot, dir)) {
      throw new OfficialHostError('UNSAFE_PATH', `${label} must not be the project root or contain it`, { path: dir })
    }
    for (const blocked of ['node_modules', '.git']) {
      if (isSameOrInside(dir, join(repoRoot, blocked))) {
        throw new OfficialHostError('UNSAFE_PATH', `${label} must not point inside ${blocked}`, { path: dir })
      }
    }
  }
  if (compareKey(dshHome) === compareKey(workspaceDir) || isSameOrInside(dshHome, workspaceDir) || isSameOrInside(workspaceDir, dshHome)) {
    throw new OfficialHostError('PATH_CONFLICT', 'dshHome and workspaceDir must be separate, non-nested directories')
  }
  return { repoRoot, dshHome, workspaceDir }
}

export interface PreparedEnvironment {
  readonly env: Record<string, string>
  readonly secrets: string[]
}

/**
 * 构造子进程环境：继承当前环境但剔除所有 `DSH_*`，合并显式 env，最后强制写入 `DSH_HOME=dshHome`。
 * 显式 env 不能覆盖 `DSH_HOME` 为其他值，也不能提供 `DSH_WEB_URL`。
 */
export function buildChildEnvironment(
  baseEnv: Readonly<Record<string, string | undefined>>,
  explicitEnv: Readonly<Record<string, string | undefined>> | undefined,
  dshHome: string,
): PreparedEnvironment {
  const env: Record<string, string> = {}
  const secrets: string[] = []
  const collect = (key: string, value: string): void => {
    if (SECRET_ENV_KEY_RE.test(key) && value.length >= 6) secrets.push(value)
  }
  for (const [key, value] of Object.entries(baseEnv)) {
    if (typeof value !== 'string') continue
    if (/^DSH_/i.test(key)) continue
    env[key] = value
    collect(key, value)
  }
  if (explicitEnv !== undefined) {
    for (const [key, value] of Object.entries(explicitEnv)) {
      if (value === undefined) continue
      if (key === '' || key.includes('=') || key.includes('\u0000')) {
        throw new OfficialHostError('UNSAFE_ENV', 'Explicit environment contains an invalid variable name')
      }
      if (typeof value !== 'string') {
        throw new OfficialHostError('UNSAFE_ENV', `Explicit environment value for ${key} must be a string`)
      }
      const upper = key.toUpperCase()
      if (upper === 'DSH_HOME') {
        if (compareKey(value) !== compareKey(dshHome)) {
          throw new OfficialHostError('UNSAFE_ENV', 'DSH_HOME cannot be overridden; it is forced from dshHome')
        }
        continue
      }
      if (upper === 'DSH_WEB_URL') {
        throw new OfficialHostError('UNSAFE_ENV', 'DSH_WEB_URL cannot be supplied; it is a runtime credential-bearing value')
      }
      env[key] = value
      collect(key, value)
    }
  }
  // Inherited DSH_* were skipped above; explicit non-reserved DSH_* (e.g. DSH_TELEMETRY_DISABLED) stay.
  env.DSH_HOME = dshHome
  return { env, secrets: [...new Set(secrets)] }
}

function validateLoopbackHost(host: string): void {
  const version = isIP(host)
  let loopback = false
  if (version === 4) loopback = host.split('.')[0] === '127'
  else if (version === 6) {
    try {
      loopback = new URL(`http://[${host}]/`).hostname === '[::1]'
    } catch {
      loopback = false
    }
  }
  if (!loopback) {
    throw new OfficialHostError('UNSAFE_HOST', 'host must be a loopback IP literal (127.0.0.0/8 or ::1)')
  }
}

function validateTimeout(name: string, value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > 600_000) {
    throw new OfficialHostError('INVALID_OPTIONS', `${name} must be a positive number of milliseconds (max 600000)`)
  }
  return Math.floor(value)
}

interface PreparedLaunch {
  readonly repoRoot: string
  readonly dshHome: string
  readonly workspaceDir: string
  readonly nodePath: string
  readonly cliPath: string
  readonly version: string
  readonly patches: string[]
  readonly host: string
  readonly port: number
  readonly startupTimeoutMs: number
  readonly stopTimeoutMs: number
  readonly maxLogLines: number
  readonly maxLogLineLength: number
  readonly env: Record<string, string>
  readonly initialSecrets: string[]
  readonly args: string[]
  readonly onLog?: (entry: RedactedLogLine) => void
}

function ensureDedicatedDirectory(label: string, dir: string): void {
  try {
    mkdirSync(dir, { recursive: true })
  } catch (error) {
    const code = errorCode(error)
    throw new OfficialHostError('INVALID_PATH', `Cannot create ${label}${code === undefined ? '' : ` (${code})`}`, { path: dir, code })
  }
}

function readPackageVersion(cliPackageJson: string): string {
  try {
    const parsed: unknown = JSON.parse(readFileSync(cliPackageJson, 'utf8'))
    if (parsed !== null && typeof parsed === 'object' && 'version' in parsed && typeof parsed.version === 'string') {
      return parsed.version
    }
  } catch {
    // version is diagnostic only
  }
  return 'unknown'
}

function prepareLaunch(options: OfficialHostStartOptions): PreparedLaunch {
  if (options === null || typeof options !== 'object') {
    throw new OfficialHostError('INVALID_OPTIONS', 'Options object is required')
  }
  const dirs = resolveDedicatedDirectories(options)
  const { repoRoot, dshHome, workspaceDir } = dirs

  const nodeRelative = process.platform === 'win32' ? 'node_modules/node/bin/node.exe' : 'node_modules/node/bin/node'
  const nodePath = join(repoRoot, nodeRelative)
  if (!existsSync(nodePath) || !statSync(nodePath).isFile()) {
    throw new OfficialHostError('NODE_NOT_FOUND', 'Project Node executable was not found', { path: nodePath })
  }
  const cliPath = join(repoRoot, CLI_RELATIVE)
  if (!existsSync(cliPath) || !statSync(cliPath).isFile()) {
    throw new OfficialHostError('CLI_NOT_FOUND', 'Official @deepseek-ai/dsh CLI was not found under repoRoot', { path: cliPath })
  }

  const rawPatches = options.patches ?? []
  if (!Array.isArray(rawPatches)) {
    throw new OfficialHostError('INVALID_OPTIONS', 'patches must be an array of file paths')
  }
  const patches: string[] = []
  for (const rawPatch of rawPatches) {
    if (typeof rawPatch !== 'string' || rawPatch.trim() === '') {
      throw new OfficialHostError('INVALID_OPTIONS', 'Each patch entry must be a non-empty path')
    }
    // Relative patch paths resolve from repoRoot; the CLI always receives an absolute path.
    const absolute = isAbsolute(rawPatch) ? resolve(rawPatch) : resolve(repoRoot, rawPatch)
    let stats
    try {
      stats = statSync(absolute)
    } catch {
      throw new OfficialHostError('PATCH_NOT_FOUND', 'Patch overlay file was not found', { path: absolute })
    }
    if (!stats.isFile()) {
      throw new OfficialHostError('PATCH_NOT_FOUND', 'Patch overlay path is not a regular file', { path: absolute })
    }
    patches.push(absolute)
  }

  const host = options.host ?? OFFICIAL_HOST_DEFAULTS.host
  if (typeof host !== 'string') throw new OfficialHostError('UNSAFE_HOST', 'host must be a loopback IP literal')
  validateLoopbackHost(host)
  const port = options.port ?? OFFICIAL_HOST_DEFAULTS.port
  if (typeof port !== 'number' || !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new OfficialHostError('INVALID_OPTIONS', 'port must be an integer between 0 and 65535')
  }
  const startupTimeoutMs = validateTimeout('startupTimeoutMs', options.startupTimeoutMs, OFFICIAL_HOST_DEFAULTS.startupTimeoutMs)
  const stopTimeoutMs = validateTimeout('stopTimeoutMs', options.stopTimeoutMs, OFFICIAL_HOST_DEFAULTS.stopTimeoutMs)
  const maxLogLines = options.maxLogLines ?? OFFICIAL_HOST_DEFAULTS.maxLogLines
  if (typeof maxLogLines !== 'number' || !Number.isInteger(maxLogLines) || maxLogLines < 1 || maxLogLines > 10_000) {
    throw new OfficialHostError('INVALID_OPTIONS', 'maxLogLines must be an integer between 1 and 10000')
  }
  const maxLogLineLength = options.maxLogLineLength ?? OFFICIAL_HOST_DEFAULTS.maxLogLineLength
  if (typeof maxLogLineLength !== 'number' || !Number.isInteger(maxLogLineLength) || maxLogLineLength < 128) {
    throw new OfficialHostError('INVALID_OPTIONS', 'maxLogLineLength must be an integer >= 128')
  }
  if (options.onLog !== undefined && typeof options.onLog !== 'function') {
    throw new OfficialHostError('INVALID_OPTIONS', 'onLog must be a function')
  }
  const preparedEnv = buildChildEnvironment(process.env, options.env, dshHome)

  // Global launcher flags MUST precede `--profile web`; overlay paths are absolute, cwd is workspaceDir.
  const args: string[] = []
  for (const patch of patches) args.push('--patch', patch)
  args.push('--profile', 'web', '--no-open', '--host', host, '--port', String(port))

  return {
    repoRoot,
    dshHome,
    workspaceDir,
    nodePath,
    cliPath,
    version: readPackageVersion(join(repoRoot, CLI_PACKAGE_RELATIVE)),
    patches,
    host,
    port,
    startupTimeoutMs,
    stopTimeoutMs,
    maxLogLines,
    maxLogLineLength,
    env: preparedEnv.env,
    initialSecrets: preparedEnv.secrets,
    args,
    onLog: options.onLog,
  }
}

// ---------------------------------------------------------------------------
// Home lock
// ---------------------------------------------------------------------------

interface LockRecord {
  pid: number
  nonce: string
  createdAt: string
  startedAt?: number
}

function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return errorCode(error) === 'EPERM'
  }
}

function acquireHomeLock(dshHome: string): { path: string; nonce: string } {
  const lockPath = join(dshHome, LOCK_FILE_NAME)
  const nonce = randomUUID()
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const fd = openSync(lockPath, 'wx', 0o600)
      try {
        const record: LockRecord = { pid: process.pid, nonce, createdAt: new Date().toISOString(), startedAt: currentProcessStartedAt() }
        writeFileSync(fd, JSON.stringify(record))
      } finally {
        closeSync(fd)
      }
      return { path: lockPath, nonce }
    } catch (error) {
      const code = errorCode(error)
      if (code !== 'EEXIST') {
        throw new OfficialHostError('LOCK_FAILED', `Cannot create DSH_HOME lock (${code ?? 'unknown'})`, { path: lockPath })
      }
      let record: unknown
      try {
        record = JSON.parse(readFileSync(lockPath, 'utf8'))
      } catch {
        throw new OfficialHostError('DSH_HOME_IN_USE', 'DSH_HOME is locked by another native host (unreadable lock record)', { path: lockPath })
      }
      const pid = record !== null && typeof record === 'object' && 'pid' in record
        ? (record as { pid?: unknown }).pid
        : undefined
      const recordedStart = record !== null && typeof record === 'object' && 'startedAt' in record
        ? (record as { startedAt?: unknown }).startedAt
        : undefined
      if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0) {
        throw new OfficialHostError('DSH_HOME_IN_USE', 'DSH_HOME is locked by another native host', { path: lockPath })
      }
      const pidLive = isPidAlive(pid)
      const sameOwner = pidLive && (typeof recordedStart !== 'number' || !Number.isFinite(recordedStart) || recordedStart <= 0
        || pidMatchesStartSync(pid, recordedStart))
      if (sameOwner) {
        throw new OfficialHostError('DSH_HOME_IN_USE', `DSH_HOME is already in use by pid ${pid}`, { pid })
      }
      // Stale lock from a dead process or a reused PID: remove and retry.
      try {
        unlinkSync(lockPath)
      } catch (unlinkError) {
        if (errorCode(unlinkError) !== 'ENOENT') {
          throw new OfficialHostError('LOCK_FAILED', 'Cannot clear stale DSH_HOME lock', { path: lockPath })
        }
      }
    }
  }
  throw new OfficialHostError('LOCK_FAILED', 'Could not acquire DSH_HOME lock after retries', { path: lockPath })
}

function releaseHomeLock(lock: { path: string; nonce: string }): void {
  try {
    const record: unknown = JSON.parse(readFileSync(lock.path, 'utf8'))
    if (record !== null && typeof record === 'object' && 'nonce' in record && (record as { nonce?: unknown }).nonce === lock.nonce) {
      unlinkSync(lock.path)
    }
  } catch {
    // Already released or removed by a recovering parent; never delete another owner's lock.
  }
}

// ---------------------------------------------------------------------------
// Running host
// ---------------------------------------------------------------------------

interface ParsedStartupUrl {
  readonly url: URL
  readonly token: string
  readonly encodedToken: string
}

function parseStartupLine(rawLine: string): string | null {
  const clean = stripAnsi(rawLine).replace(/\r$/u, '')
  const match = /^dsh web:\s+(https?:\/\/\S+)\s*$/u.exec(clean)
  return match === null ? null : match[1]
}

function extractEncodedToken(url: URL): string {
  const match = /[?&]token=([^&#]*)/u.exec(url.search)
  return match === null ? '' : match[1]
}

function parseLoopbackUrl(rawUrl: string, prepared: PreparedLaunch): ParsedStartupUrl {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web announced a malformed startup URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web announced a non-HTTP startup URL')
  }
  if (url.username !== '' || url.password !== '') {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web startup URL unexpectedly carries URL userinfo')
  }
  const hostname = url.hostname.startsWith('[') && url.hostname.endsWith(']') ? url.hostname.slice(1, -1) : url.hostname
  const ipVersion = isIP(hostname)
  const isLoopback = (ipVersion === 4 && hostname.split('.')[0] === '127')
    || (ipVersion === 6 && (hostname === '::1' || (() => { try { return new URL(`http://[${hostname}]/`).hostname === '[::1]' } catch { return false } })()))
  if (!isLoopback) {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web startup URL is not a loopback origin')
  }
  if (url.pathname !== '/' || url.hash !== '') {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web startup URL has an unexpected path or fragment')
  }
  const tokens = url.searchParams.getAll('token')
  if (tokens.length !== 1 || tokens[0] === '') {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web startup URL is missing its credential token')
  }
  if ([...url.searchParams.keys()].some((key) => key !== 'token')) {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web startup URL carries unexpected query parameters')
  }
  const actualPort = Number(url.port === '' ? (url.protocol === 'https:' ? 443 : 80) : url.port)
  if (url.port === '') {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web startup URL has no explicit port')
  }
  if (prepared.port !== 0 && prepared.port !== actualPort) {
    throw new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web listened on a different port than requested', { port: actualPort })
  }
  const encodedToken = extractEncodedToken(url)
  return { url, token: tokens[0], encodedToken }
}

function appendStartupLogs(error: OfficialHostError, logs: readonly RedactedLogLine[]): OfficialHostError {
  error.details.logs = logs.map((entry) => ({ ...entry }))
  return error
}

class OfficialHostHandle implements OfficialHost {
  readonly #prepared: PreparedLaunch
  readonly #child: ChildProcess
  readonly #redactor: Redactor
  readonly #logs: RedactedLogLine[] = []
  readonly #lock: { path: string; nonce: string }
  readonly #startedAt: number
  readonly #readyPromise: Promise<void>
  #readyResolve!: () => void
  #readyReject!: (error: unknown) => void
  #exitPromise: Promise<OfficialHostExitInfo> | null = null
  #exitResolve: ((info: OfficialHostExitInfo) => void) | null = null
  #exitInfo: OfficialHostExitInfo | null = null
  #startupSettled = false
  #startupTimer: ReturnType<typeof setTimeout> | null = null
  #loginUrl = ''
  #origin = ''
  #port = 0
  #stopPromise: Promise<OfficialHostStopResult> | null = null
  #forced = false
  #spawnError: OfficialHostError | null = null

  constructor(prepared: PreparedLaunch) {
    this.#prepared = prepared
    this.#redactor = new Redactor(prepared.initialSecrets)
    this.#startedAt = Date.now()
    this.#readyPromise = new Promise<void>((resolveReady, rejectReady) => {
      this.#readyResolve = resolveReady
      this.#readyReject = rejectReady
    })
    // Avoid unhandled rejection while the constructor is still setting up.
    void this.#readyPromise.catch(() => {})

    ensureDedicatedDirectory('dshHome', prepared.dshHome)
    this.#lock = acquireHomeLock(prepared.dshHome)
    try {
      ensureDedicatedDirectory('workspaceDir', prepared.workspaceDir)
    } catch (error) {
      releaseHomeLock(this.#lock)
      throw error
    }

    let child: ChildProcess
    try {
      child = spawn(prepared.nodePath, [prepared.cliPath, ...prepared.args], {
        cwd: prepared.workspaceDir,
        env: prepared.env,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        detached: process.platform !== 'win32',
      })
    } catch (error) {
      releaseHomeLock(this.#lock)
      const detail = errorCode(error)
      throw new OfficialHostError('SPAWN_FAILED', `Failed to spawn official DSH CLI${detail === undefined ? '' : ` (${detail})`}`, {
        code: detail,
      })
    }
    this.#child = child
    this.#exitPromise = new Promise<OfficialHostExitInfo>((resolveExit) => {
      this.#exitResolve = resolveExit
    })

    this.#attachStream(child.stdout, 'stdout')
    this.#attachStream(child.stderr, 'stderr')

    child.once('error', (error) => {
      const code = errorCode(error)
      const spawnError = new OfficialHostError('SPAWN_FAILED', `Failed to spawn official DSH CLI${code === undefined ? '' : ` (${code})`}`, {
        code,
      })
      this.#spawnError = spawnError
      this.#abortStartup(spawnError)
      if (child.pid === undefined) {
        this.#markExited({ code: null, signal: null, at: Date.now() })
      }
    })
    child.once('close', (code, signal) => {
      // 'close' fires after stdout/stderr streams have ended, so diagnostics are complete here.
      this.#markExited({ code: code ?? null, signal: signal ?? null, at: Date.now() })
    })

    this.#startupTimer = setTimeout(() => {
      this.#abortStartup(new OfficialHostError('STARTUP_TIMEOUT', `Official DSH Web did not announce its startup URL within ${prepared.startupTimeoutMs} ms`, {
        pid: typeof child.pid === 'number' ? child.pid : undefined,
        logs: this.getLogs(),
      }))
    }, prepared.startupTimeoutMs)
    this.#startupTimer.unref?.()
  }

  static async start(prepared: PreparedLaunch): Promise<OfficialHostHandle> {
    const handle = new OfficialHostHandle(prepared)
    try {
      await handle.#readyPromise
      return handle
    } catch (error) {
      // Make sure a failed start never leaks the lock or child process.
      if (!handle.#exitInfo) {
        try {
          await handle.#terminate(handle.#prepared.stopTimeoutMs)
        } catch {
          // preserve the original error
        }
      }
      handle.#releaseLock()
      throw error
    }
  }

  get origin(): string { return this.#origin }
  get port(): number { return this.#port }
  get host(): string { return this.#prepared.host }
  get pid(): number { return this.#child.pid ?? 0 }
  get version(): string { return this.#prepared.version }
  get loginUrl(): string { return this.#loginUrl }
  get stopped(): boolean { return this.#exitInfo !== null }
  get exited(): boolean { return this.#exitInfo !== null }
  get exitInfo(): OfficialHostExitInfo | null {
    return this.#exitInfo === null ? null : { ...this.#exitInfo }
  }

  getLogs(): readonly RedactedLogLine[] {
    return this.#logs.map((entry) => ({ ...entry }))
  }

  toJSON(): OfficialHostSummary {
    return {
      origin: this.origin,
      port: this.port,
      host: this.host,
      pid: this.pid,
      version: this.version,
      stopped: this.stopped,
      exited: this.exited,
    }
  }

  toString(): string {
    return `OfficialHost(${this.origin || 'not-ready'}, pid=${String(this.pid)})`
  }

  #attachStream(stream: NodeJS.ReadableStream | null, kind: OfficialHostLogStream): void {
    if (stream === null) return
    const decoder = new StringDecoder('utf8')
    let buffer = ''
    const emitLine = (raw: string, truncated: boolean): void => {
      this.#handleLine(kind, raw, truncated)
    }
    stream.on('data', (chunk: Buffer | string) => {
      buffer += typeof chunk === 'string' ? chunk : decoder.write(chunk)
      let newline = buffer.indexOf('\n')
      while (newline >= 0) {
        const rawLine = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        emitLine(rawLine, false)
        newline = buffer.indexOf('\n')
      }
      if (buffer.length > this.#prepared.maxLogLineLength) {
        const piece = buffer.slice(0, this.#prepared.maxLogLineLength)
        buffer = buffer.slice(this.#prepared.maxLogLineLength)
        emitLine(piece, true)
      }
    })
    stream.on('end', () => {
      buffer += decoder.end()
      if (buffer.length > 0) {
        emitLine(buffer, false)
        buffer = ''
      }
    })
    stream.on('error', () => {
      // A closed pipe during stop is expected; never let it become an unhandled stream error.
    })
  }

  #handleLine(kind: OfficialHostLogStream, rawLine: string, truncated: boolean): void {
    const clean = stripAnsi(rawLine).replace(/\r$/u, '')
    const announcedUrl = kind === 'stdout' && !this.#startupSettled ? parseStartupLine(clean) : null
    if (announcedUrl !== null) {
      try {
        const parsed = parseLoopbackUrl(announcedUrl, this.#prepared)
        this.#loginUrl = parsed.url.href
        this.#origin = parsed.url.origin
        this.#port = Number(parsed.url.port)
        this.#redactor.addSecret(parsed.token)
        this.#redactor.addSecret(parsed.encodedToken)
      } catch (error) {
        const failure = error instanceof OfficialHostError
          ? error
          : new OfficialHostError('BAD_STARTUP_URL', 'Official DSH Web announced an invalid startup URL')
        this.#appendLog(kind, clean, truncated)
        this.#abortStartup(appendStartupLogs(failure, this.getLogs()))
        return
      }
    }
    this.#appendLog(kind, clean, truncated)
    if (announcedUrl !== null && !this.#startupSettled) {
      this.#startupSettled = true
      if (this.#startupTimer !== null) {
        clearTimeout(this.#startupTimer)
        this.#startupTimer = null
      }
      this.#readyResolve()
    }
  }

  #appendLog(kind: OfficialHostLogStream, clean: string, truncated: boolean): void {
    const redacted = this.#redactor.redact(clean)
    const entry: RedactedLogLine = {
      stream: kind,
      line: redacted,
      elapsedMs: Date.now() - this.#startedAt,
      ...(truncated ? { truncated: true } : {}),
    }
    this.#logs.push(entry)
    while (this.#logs.length > this.#prepared.maxLogLines) this.#logs.shift()
    if (this.#prepared.onLog !== undefined) {
      try {
        this.#prepared.onLog({ ...entry })
      } catch {
        // Listener failures must never crash or destabilize the host.
      }
    }
  }

  #releaseLock(): void {
    releaseHomeLock(this.#lock)
  }

  #markExited(info: OfficialHostExitInfo): void {
    if (this.#exitInfo !== null) {
      if (this.#exitResolve !== null) {
        this.#exitResolve(this.#exitInfo)
        this.#exitResolve = null
      }
      return
    }
    this.#exitInfo = info
    if (this.#exitResolve !== null) {
      this.#exitResolve(info)
      this.#exitResolve = null
    }
    if (this.#startupTimer !== null) {
      clearTimeout(this.#startupTimer)
      this.#startupTimer = null
    }
    this.#releaseLock()
    if (!this.#startupSettled) {
      this.#startupSettled = true
      const suffix = info.signal === null ? '' : `, signal ${info.signal}`
      this.#readyReject(new OfficialHostError(
        'EARLY_EXIT',
        `Official DSH Web exited before announcing its startup URL (exit code ${String(info.code)}${suffix})`,
        {
          exitCode: info.code,
          signal: info.signal,
          pid: typeof this.#child.pid === 'number' ? this.#child.pid : undefined,
          logs: this.getLogs(),
        },
      ))
    }
  }

  #abortStartup(error: OfficialHostError): void {
    if (this.#startupSettled) return
    this.#startupSettled = true
    if (this.#startupTimer !== null) {
      clearTimeout(this.#startupTimer)
      this.#startupTimer = null
    }
    void (async () => {
      try {
        await this.#terminate(this.#prepared.stopTimeoutMs)
        this.#releaseLock()
      } catch (cleanupError) {
        if (cleanupError instanceof OfficialHostError) {
          error.details.cleanupError = { code: cleanupError.code, message: cleanupError.message }
        }
      } finally {
        this.#readyReject(error)
      }
    })()
  }

  #signalTree(posixSignal: NodeJS.Signals): void {
    const pid = this.#child.pid
    if (typeof pid !== 'number' || pid <= 0) return
    try {
      // detached POSIX child is its own process-group leader
      process.kill(-pid, posixSignal)
    } catch {
      try {
        this.#child.kill(posixSignal)
      } catch {
        // already gone
      }
    }
  }

  #killTreeWindows(pid: number): Promise<void> {
    const systemRoot = process.env.SystemRoot ?? process.env.windir ?? 'C:\\Windows'
    const candidate = join(systemRoot, 'System32', 'taskkill.exe')
    const executable = existsSync(candidate) ? candidate : 'taskkill'
    return new Promise((resolveKill) => {
      let settled = false
      const done = (): void => {
        if (settled) return
        settled = true
        clearTimeout(guard)
        resolveKill()
      }
      const guard = setTimeout(done, 5_000)
      guard.unref?.()
      let killer: ChildProcess
      try {
        killer = spawn(executable, ['/PID', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
      } catch {
        done()
        return
      }
      killer.once('error', done)
      killer.once('close', () => {
        // Fallback only for this child handle; never signal by PID after taskkill.
        try {
          if (this.#exitInfo === null && this.#child.pid === pid) this.#child.kill('SIGKILL')
        } catch {
          // already terminated
        }
        done()
      })
    })
  }

  #waitForExitWithin(ms: number): Promise<OfficialHostExitInfo | null> {
    if (this.#exitInfo !== null) return Promise.resolve({ ...this.#exitInfo })
    const exitPromise = this.#exitPromise
    if (exitPromise === null) return Promise.resolve(null)
    return new Promise((resolveWait) => {
      let done = false
      const timer = setTimeout(() => {
        if (done) return
        done = true
        resolveWait(null)
      }, Math.max(0, ms))
      timer.unref?.()
      void exitPromise.then((info) => {
        if (done) return
        done = true
        clearTimeout(timer)
        resolveWait({ ...info })
      })
    })
  }

  async #terminate(graceMs: number, hardWaitMs = this.#prepared.stopTimeoutMs): Promise<OfficialHostExitInfo> {
    if (this.#exitInfo !== null) return { ...this.#exitInfo }
    const pid = this.#child.pid
    if (typeof pid !== 'number' || pid <= 0) {
      const waited = await this.#waitForExitWithin(500)
      if (waited !== null) return waited
      if (this.#spawnError !== null) throw this.#spawnError
      throw new OfficialHostError('SPAWN_FAILED', 'Official DSH CLI process was not created')
    }
    if (process.platform === 'win32') {
      // Node cannot deliver SIGTERM/SIGINT gracefully on Windows; terminate only our own process tree.
      this.#forced = true
      await this.#killTreeWindows(pid)
      let exit = await this.#waitForExitWithin(Math.max(2_000, graceMs))
      if (exit === null) {
        try {
          if (this.#child.pid === pid) this.#child.kill('SIGKILL')
        } catch {
          // already gone
        }
        exit = await this.#waitForExitWithin(Math.max(2_000, hardWaitMs))
      }
      if (exit === null) {
        throw new OfficialHostError('STOP_TIMEOUT', `Official DSH Web process ${pid} did not exit after termination`, { pid })
      }
      return exit
    }
    this.#signalTree('SIGTERM')
    let exit = await this.#waitForExitWithin(graceMs)
    if (exit === null) {
      this.#forced = true
      this.#signalTree('SIGKILL')
      exit = await this.#waitForExitWithin(Math.max(2_000, hardWaitMs))
    }
    if (exit === null) {
      throw new OfficialHostError('STOP_TIMEOUT', `Official DSH Web process ${pid} did not exit after SIGKILL`, { pid })
    }
    return exit
  }

  async waitForExit(timeoutMs?: number): Promise<OfficialHostExitInfo | null> {
    if (timeoutMs !== undefined && (typeof timeoutMs !== 'number' || !Number.isFinite(timeoutMs) || timeoutMs < 0)) {
      throw new OfficialHostError('INVALID_OPTIONS', 'timeoutMs must be a non-negative number')
    }
    return this.#waitForExitWithin(timeoutMs ?? this.#prepared.stopTimeoutMs)
  }

  async stop(options: OfficialHostStopOptions = {}): Promise<OfficialHostStopResult> {
    const graceMs = options.graceMs ?? this.#prepared.stopTimeoutMs
    if (typeof graceMs !== 'number' || !Number.isFinite(graceMs) || graceMs < 0 || graceMs > 600_000) {
      throw new OfficialHostError('INVALID_OPTIONS', 'graceMs must be a non-negative number (max 600000)')
    }
    if (this.#exitInfo !== null) {
      this.#releaseLock()
      return {
        stopped: true,
        alreadyExited: true,
        exitCode: this.#exitInfo.code,
        signal: this.#exitInfo.signal,
        forced: false,
        elapsedMs: 0,
      }
    }
    if (this.#stopPromise !== null) return this.#stopPromise
    this.#stopPromise = (async (): Promise<OfficialHostStopResult> => {
      const startedAt = Date.now()
      const exit = await this.#terminate(graceMs)
      this.#releaseLock()
      return {
        stopped: true,
        alreadyExited: false,
        exitCode: exit.code,
        signal: exit.signal,
        forced: this.#forced,
        elapsedMs: Date.now() - startedAt,
      }
    })()
    try {
      return await this.#stopPromise
    } catch (error) {
      this.#stopPromise = null
      throw error
    }
  }
}

/**
 * 启动官方 DSH Web（`--profile web --no-open --host <loopback> --port <port>`），等待并解析启动 URL。
 * 成功时返回内存句柄；失败时抛出脱敏的 OfficialHostError，且已回收子进程与锁。
 */
export async function startOfficialHost(options: OfficialHostStartOptions): Promise<OfficialHost> {
  const prepared = prepareLaunch(options)
  return OfficialHostHandle.start(prepared)
}
