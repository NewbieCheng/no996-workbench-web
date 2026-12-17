#!/usr/bin/env node
/**
 * D07 统一启动器（npm start / npm run dev:local / npm run build:local）。
 *
 * 职责：
 * 1. 预检兼容 Node 与项目依赖；需要时用项目内锁定的 Node 重新执行本脚本；不自动联网安装。
 * 2. 构建本地服务端（tsc → dist/local-server）与本地前端（Vite → dist/local-workbench），并校验产物标记。
 * 3. 启动 server/local/main.js（D08 总装）或开发模式下的 Vite + 本地服务；只作为父进程监督生命周期，
 *    不在此进程里重建模型适配器。
 * 4. Ctrl+C / SIGTERM：通过 IPC 通知本地服务优雅关闭，有限等待并如实报告退出码；不强杀不属于自己的 DSH 进程。
 */
import { spawn, spawnSync } from 'node:child_process'
import {
  existsSync,
  readFileSync,
  realpathSync,
} from 'node:fs'
import { createServer as createNetServer } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isSupportedNode } from './local-node.mjs'

export const SCRIPT_PATH = fileURLToPath(import.meta.url)
export const REPO_ROOT = resolve(dirname(SCRIPT_PATH), '..')
export const SUPPORTED_NODE_RANGE = '^24.22.3 || >=26.13.1'
export const DEFAULT_VITE_PORT = 5179
export const DEFAULT_SHUTDOWN_WAIT_MS = 20_000
export const LOCAL_STATIC_DIR = 'dist/local-workbench'
export const LOCAL_SERVER_DIR = 'dist/local-server'
export const LOCAL_ENTRY_MARKER = 'workbench-entry'
export const LOCAL_ENTRY_MARKER_VALUE = 'local-workbench'

const IPC_SHUTDOWN_TYPE = 'workbench:shutdown'

/** scripts/start-local.mjs 启动子进程所需的最小资源清单（不包含任何模型/订阅依赖）。 */
export const REQUIRED_PROJECT_FILES = [
  'scripts/local-node.mjs',
  'scripts/build-server.mjs',
  'vite.local.config.ts',
  'local.html',
  'tsconfig.local.json',
  'node_modules/vite/bin/vite.js',
  'node_modules/typescript/bin/tsc',
  'node_modules/@vitejs/plugin-react/package.json',
  'node_modules/@tailwindcss/vite/package.json',
  'node_modules/react/package.json',
  'node_modules/react-dom/package.json',
  'node_modules/zod/package.json',
  'node_modules/ws/package.json',
]

export class StartLocalError extends Error {
  constructor(code, message, details = {}) {
    super(message)
    this.name = 'StartLocalError'
    this.code = code
    this.details = details
  }
}

export const HELP_TEXT = [
  '不加班 AI 工作台 · 本地启动器',
  '',
  '用法：',
  '  npm start                         构建并启动本地工作台（自动选择回环端口）',
  '  npm run dev:local                 开发模式：Vite 热更新 + 同一本地 Node 服务',
  '  npm run build:local               只构建本地前端与服务端产物后退出',
  '',
  '选项：',
  '  --dev                 开发模式。Vite 仅监听 127.0.0.1（默认 5179，被占用时自动顺延），',
  '                        /local/v1 由 Vite 仅转发到本机回环的本地服务；不启动旧 8897/8898 服务。',
  '  --build-only          只构建服务端（dist/local-server）与本地前端（dist/local-workbench）并校验产物。',
  '  --port <n>            指定工作台入口端口。缺省自动选择空闲回环端口；显式端口被占用时报错。',
  '  --allow-port-fallback 显式端口被占用时自动改用系统分配的其他回环端口。',
  '  --no-open             不自动打开浏览器（无头环境）；一次性入口写入 <数据目录>/open-url.txt，',
  '                        日志只提示文件路径，不打印授权码。',
  '  --home <dir>          覆盖工作台数据目录（写入 WORKBENCH_LOCAL_HOME 交给本地服务）。',
  '  -h, --help            显示本帮助。',
  '',
  '环境变量：',
  '  WORKBENCH_LOCAL_PORT             等价于 --port',
  '  WORKBENCH_LOCAL_PORT_FALLBACK=1  等价于 --allow-port-fallback',
  '  WORKBENCH_NO_OPEN=1              等价于 --no-open',
  '  WORKBENCH_LOCAL_HOME             等价于 --home',
  '  WORKBENCH_SHUTDOWN_TIMEOUT_MS    优雅关闭等待上限（默认 15000）',
  '',
  '说明：首次运行前请确保已执行 npm install；本脚本不会自动联网安装或替换 Node。',
].join('\n')

/* -------------------------------------------------------------------------- */
/* 参数解析                                                                    */
/* -------------------------------------------------------------------------- */

export function parseCliArgs(argv) {
  const options = {
    dev: false,
    buildOnly: false,
    noOpen: false,
    allowPortFallback: false,
    port: undefined,
    home: undefined,
    help: false,
  }
  const readPort = (raw) => {
    if (raw === undefined || !/^\d{1,5}$/.test(String(raw))) {
      throw new StartLocalError('INVALID_ARGS', '--port 需要 0–65535 的整数（省略则自动选择端口）。')
    }
    const port = Number(raw)
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new StartLocalError('INVALID_ARGS', '--port 需要 0–65535 的整数（省略则自动选择端口）。')
    }
    return port
  }
  const readValue = (arg, index, flag) => {
    const eq = arg.indexOf('=')
    if (eq > 0) return { value: arg.slice(eq + 1), consumed: 0 }
    const nextValue = argv[index + 1]
    if (nextValue === undefined || nextValue.startsWith('--')) {
      throw new StartLocalError('INVALID_ARGS', `${flag} 需要一个参数值。`)
    }
    return { value: nextValue, consumed: 1 }
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = String(argv[i])
    if (arg === '--dev') options.dev = true
    else if (arg === '--build-only') options.buildOnly = true
    else if (arg === '--no-open' || arg === '--headless') options.noOpen = true
    else if (arg === '--allow-port-fallback') options.allowPortFallback = true
    else if (arg === '--help' || arg === '-h') options.help = true
    else if (arg === '--port' || arg.startsWith('--port=')) {
      const read = readValue(arg, i, '--port')
      options.port = readPort(read.value)
      i += read.consumed
    } else if (arg === '--home' || arg.startsWith('--home=')) {
      const read = readValue(arg, i, '--home')
      if (read.value.trim() === '') throw new StartLocalError('INVALID_ARGS', '--home 需要一个非空目录。')
      options.home = resolve(read.value.trim())
      i += read.consumed
    } else {
      throw new StartLocalError('INVALID_ARGS', `未知参数：${arg}。使用 --help 查看可用选项。`)
    }
  }
  if (options.dev && options.buildOnly) {
    throw new StartLocalError('INVALID_ARGS', '--dev 与 --build-only 不能同时使用。')
  }
  if (options.buildOnly && (options.noOpen || options.allowPortFallback || options.port !== undefined || options.home !== undefined)) {
    throw new StartLocalError('INVALID_ARGS', '--build-only 只做构建，不能与端口/打开浏览器/数据目录选项同时使用。')
  }
  return options
}

/* -------------------------------------------------------------------------- */
/* Node 与依赖预检                                                             */
/* -------------------------------------------------------------------------- */

function sameExecutable(a, b) {
  try {
    const left = realpathSync.native ? realpathSync.native(a) : realpathSync(a)
    const right = realpathSync.native ? realpathSync.native(b) : realpathSync(b)
    return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
  } catch {
    const left = resolve(a)
    const right = resolve(b)
    return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
  }
}

export function projectNodeCandidates(repoRoot = REPO_ROOT, platform = process.platform) {
  return platform === 'win32'
    ? [join(repoRoot, 'node_modules', 'node', 'bin', 'node.exe')]
    : [join(repoRoot, 'node_modules', 'node', 'bin', 'node')]
}

/**
 * 预检 Node 与依赖：
 * - 项目内已安装锁定的 node（node_modules/node）时优先使用它，并确认其版本满足 engines；
 * - 项目内未安装时，允许当前进程 Node 自身满足 engines（不自动联网）；
 * - 不满足时给出实际版本与安装动作后停止。
 */
export function checkToolchain({
  repoRoot = REPO_ROOT,
  currentVersion = process.versions.node,
  execPath = process.execPath,
  platform = process.platform,
  exists = existsSync,
  spawnSyncFn = spawnSync,
  requiredFiles = REQUIRED_PROJECT_FILES,
} = {}) {
  const candidates = platform === 'win32'
    ? projectNodeCandidates(repoRoot, platform)
    : [join(repoRoot, 'node_modules', 'node', 'bin', 'node'), join(repoRoot, 'node_modules', 'node', 'bin', 'node.exe')]
  const projectNode = candidates.find((candidate) => exists(candidate))
  let nodePath = execPath
  let version = currentVersion
  let fromProject = false

  if (projectNode) {
    const result = spawnSyncFn(projectNode, ['--version'], { encoding: 'utf8', windowsHide: true })
    if (result?.error || result?.status !== 0) {
      throw new StartLocalError(
        'NODE_UNSUPPORTED',
        `项目内 Node（${projectNode}）无法执行：${result?.error?.message ?? result?.stderr ?? `退出码 ${result?.status}`}。请运行 npm install 重新安装锁定依赖。`,
      )
    }
    version = String(result.stdout ?? '').trim().replace(/^v/, '')
    nodePath = projectNode
    fromProject = true
    if (!isSupportedNode(version)) {
      throw new StartLocalError(
        'NODE_UNSUPPORTED',
        `项目内 Node 版本 ${version} 不满足要求 ${SUPPORTED_NODE_RANGE}（${projectNode}）。请运行 npm install 重新安装 package.json 锁定的 Node 24.22.3；本脚本不会自动联网安装或替换 Node。`,
      )
    }
  } else if (!isSupportedNode(currentVersion)) {
    throw new StartLocalError(
      'NODE_UNSUPPORTED',
      `当前 Node 版本 ${currentVersion} 不满足要求 ${SUPPORTED_NODE_RANGE}，且未找到项目内 Node（${join(repoRoot, 'node_modules', 'node', 'bin', platform === 'win32' ? 'node.exe' : 'node')}）。请在项目根目录运行 npm install（会安装锁定的 Node 24.22.3），或改用满足 ${SUPPORTED_NODE_RANGE} 的 Node；本脚本不会自动联网安装或替换 Node。`,
    )
  }

  const missing = requiredFiles.filter((relativePath) => !exists(join(repoRoot, relativePath)))
  if (missing.length > 0) {
    throw new StartLocalError(
      'MISSING_DEPENDENCIES',
      `缺少本地运行/构建依赖：\n${missing.map((item) => `  - ${item}`).join('\n')}\n请在项目根目录运行 npm install 后再启动；本脚本不会自动联网安装依赖。`,
      { missing },
    )
  }

  return { nodePath, version, fromProject, execPath, currentVersion }
}

export function shouldReexec(check, execPath = process.execPath, env = process.env) {
  if (!check?.fromProject) return false
  if (env?.WORKBENCH_NODE_REEXEC === '1') return false
  return !sameExecutable(check.nodePath, execPath)
}

/* -------------------------------------------------------------------------- */
/* 构建与产物校验                                                              */
/* -------------------------------------------------------------------------- */

export function defaultRunCommand({ command, args, cwd, env, stdio = 'inherit' }) {
  return spawnSync(command, args, { cwd, env, stdio, windowsHide: true })
}

function ensureBuildOk(result, label) {
  if (result?.error) {
    throw new StartLocalError('BUILD_FAILED', `${label}无法启动：${result.error.message}`)
  }
  if (result?.status !== 0) {
    const reason = result?.status === null ? `被信号 ${result?.signal ?? '未知'} 终止` : `退出码 ${result.status}`
    throw new StartLocalError('BUILD_FAILED', `${label}失败（${reason}）。未启动本地服务，也未改动数据目录或锁。`)
  }
}

export function buildServerProject({ repoRoot = REPO_ROOT, nodePath, env = process.env, log = () => {}, runCommand = defaultRunCommand } = {}) {
  if (!nodePath) throw new StartLocalError('BUILD_FAILED', '缺少用于构建的 Node 可执行文件。')
  log('构建本地服务端（tsc → dist/local-server）…')
  const result = runCommand({
    command: nodePath,
    args: ['scripts/build-server.mjs'],
    cwd: repoRoot,
    env,
  })
  ensureBuildOk(result, '服务端构建')
  return join(repoRoot, LOCAL_SERVER_DIR)
}

export function buildLocalFrontend({ repoRoot = REPO_ROOT, nodePath, env = process.env, log = () => {}, runCommand = defaultRunCommand } = {}) {
  if (!nodePath) throw new StartLocalError('BUILD_FAILED', '缺少用于构建的 Node 可执行文件。')
  log('构建本地前端（Vite → dist/local-workbench）…')
  const viteBin = join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js')
  const result = runCommand({
    command: nodePath,
    // 不能使用 --mode local：Vite 把 .local 后缀当作环境文件限定符，会拒绝名为 local 的模式。
    args: [viteBin, 'build', '--config', 'vite.local.config.ts', '--mode', 'local-workbench'],
    cwd: repoRoot,
    env,
  })
  ensureBuildOk(result, '本地前端构建')
  return join(repoRoot, LOCAL_STATIC_DIR)
}

export function buildLocalProject(options = {}) {
  const repoRoot = options.repoRoot ?? REPO_ROOT
  const serverDir = buildServerProject({ ...options, repoRoot })
  const staticDir = buildLocalFrontend({ ...options, repoRoot })
  return { serverDir, staticDir }
}

export function serverEntryPath(repoRoot = REPO_ROOT) {
  return join(repoRoot, LOCAL_SERVER_DIR, 'server', 'local', 'main.js')
}

/** 校验编译后的本地服务产物。requireMain=true 时要求 D08 的 main.js 存在。 */
export function validateServerArtifacts({ serverDir, requireMain = true } = {}) {
  const problems = []
  const launcherJs = join(serverDir, 'server', 'local', 'launcher.js')
  if (!existsSync(launcherJs)) problems.push(`缺少服务端产物：${launcherJs}`)
  if (requireMain) {
    const mainJs = join(serverDir, 'server', 'local', 'main.js')
    if (!existsSync(mainJs)) {
      problems.push(`缺少本地服务入口产物：${mainJs}（server/local/main.ts 尚未提供或未编译；由 D08 总装负责）`)
    }
  }
  return problems
}

/** 校验本地前端构建产物：必须是带本地标记的 index.html，且引用的 /workbench/assets/* 资源真实存在。 */
export function validateStaticArtifacts({ staticDir } = {}) {
  const problems = []
  const indexPath = join(staticDir, 'index.html')
  let html = ''
  try {
    html = readFileSync(indexPath, 'utf8')
  } catch {
    problems.push(`缺少本地前端入口产物：${indexPath}`)
    return problems
  }
  if (existsSync(join(staticDir, 'local.html'))) {
    problems.push(`构建目录仍残留 local.html：${join(staticDir, 'local.html')}（本地入口应只输出 index.html）`)
  }
  const markerPattern = new RegExp(`<meta[^>]*name=["']${LOCAL_ENTRY_MARKER}["'][^>]*content=["']${LOCAL_ENTRY_MARKER_VALUE}["']|<meta[^>]*content=["']${LOCAL_ENTRY_MARKER_VALUE}["'][^>]*name=["']${LOCAL_ENTRY_MARKER}["']`)
  if (!markerPattern.test(html)) {
    problems.push(`index.html 缺少本地工作台入口标记（<meta name="${LOCAL_ENTRY_MARKER}" content="${LOCAL_ENTRY_MARKER_VALUE}">），可能不是本地入口构建产物`)
  }
  if (!/<div id="root">\s*<\/div>/.test(html)) {
    problems.push('index.html 缺少 #root 挂载点')
  }
  if (/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html)) {
    problems.push('index.html 含内联脚本，不符合本地 CSP（script-src self）')
  }
  const refs = [...html.matchAll(/\b(?:src|href)="(\/workbench\/[^"#?]+)"/g)].map((match) => match[1])
  const scriptRefs = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"[^>]*>/g)].map((match) => match[1])
  if (!scriptRefs.some((ref) => ref.startsWith('/workbench/assets/') && ref.endsWith('.js'))) {
    problems.push('index.html 未引用 /workbench/assets/*.js 构建入口脚本')
  }
  for (const ref of new Set([...refs, ...scriptRefs])) {
    if (!ref.startsWith('/workbench/')) {
      problems.push(`index.html 引用了 base /workbench/ 之外的资源：${ref}`)
      continue
    }
    const relativePath = ref.slice('/workbench/'.length)
    if (!existsSync(join(staticDir, relativePath))) {
      problems.push(`index.html 引用的资源不存在：${ref}`)
    }
  }
  if (/<script[^>]*\bsrc="(?:https?:)?\/\//i.test(html)) {
    problems.push('index.html 引用了外部脚本，不符合本地同源要求')
  }
  return problems
}

export function validateLocalArtifacts({ repoRoot = REPO_ROOT, staticDir, serverDir, requireMain = true } = {}) {
  const resolvedStatic = staticDir ?? join(repoRoot, LOCAL_STATIC_DIR)
  const resolvedServer = serverDir ?? join(repoRoot, LOCAL_SERVER_DIR)
  const problems = [
    ...validateStaticArtifacts({ staticDir: resolvedStatic }),
    ...validateServerArtifacts({ serverDir: resolvedServer, requireMain }),
  ]
  if (problems.length > 0) {
    throw new StartLocalError('ARTIFACT_INVALID', `构建产物校验失败：\n${problems.map((item) => `  - ${item}`).join('\n')}`)
  }
  return { staticDir: resolvedStatic, serverDir: resolvedServer }
}

/* -------------------------------------------------------------------------- */
/* 子进程监督：IPC 优雅关闭 + 有限等待，不强杀                                        */
/* -------------------------------------------------------------------------- */

export function resolveSupervisedExitCode(result) {
  if (!result) return 1
  if (typeof result.code === 'number') return result.code
  if (result.signal) {
    const signalCode = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 }[result.signal]
    return signalCode ?? 1
  }
  return 1
}

/**
 * 启动本地服务子进程并监督退出。
 * - 子进程通过 IPC 通道接收 `{type:'workbench:shutdown', reason}`；launcher.ts 监听该消息并执行优雅关闭。
 * - 父进程收到 SIGINT/SIGTERM 时只发送关闭通知并开始有限等待计时；绝不在 Windows 上用 kill('SIGINT')
 *   （Node 在 Windows 的非零信号等于强杀）。POSIX 上子进程通常同时收到终端信号，由 launcher 幂等处理。
 * - 计时到点但子进程仍未退出：打印未确认退出的提示，不强制结束，继续等待真实退出状态。
 * - 本函数不接触任何模型进程；只监督自己 spawn 的子进程。
 */
export function superviseChild({
  command,
  args = [],
  cwd,
  env,
  log = (line) => process.stdout.write(`${line}\n`),
  shutdownWaitMs = DEFAULT_SHUTDOWN_WAIT_MS,
  signalProcess = process,
  spawnFn = spawn,
  onShutdownSignal,
  platform = process.platform,
  useIpc = true,
} = {}) {
  return new Promise((resolvePromise) => {
    let child
    try {
      child = spawnFn(command, args, {
        cwd,
        env,
        stdio: useIpc ? ['inherit', 'inherit', 'inherit', 'ipc'] : ['inherit', 'inherit', 'inherit'],
        windowsHide: false,
      })
    } catch (error) {
      resolvePromise({ code: 1, signal: null, error, shutdownRequested: false, timedOut: false })
      return
    }

    let settled = false
    let shutdownRequested = false
    let timedOut = false
    let waitTimer = null

    const detachSignals = () => {
      try {
        signalProcess.off?.('SIGINT', onSigint)
        signalProcess.off?.('SIGTERM', onSigterm)
        signalProcess.off?.('SIGHUP', onSighup)
        signalProcess.off?.('SIGBREAK', onSigbreak)
      } catch {
        // ignore
      }
    }
    const finish = (result) => {
      if (settled) return
      settled = true
      if (waitTimer) clearTimeout(waitTimer)
      detachSignals()
      resolvePromise(result)
    }
    const isAlive = () => child && child.exitCode === null && child.signalCode === null
    const sendShutdown = (reason) => {
      if (!isAlive()) return false
      if (useIpc && child.connected && typeof child.send === 'function') {
        try {
          child.send({ type: IPC_SHUTDOWN_TYPE, reason }, (error) => {
            if (error) forwardSignal(reason)
          })
          return true
        } catch {
          // 回落到信号转发。
        }
      }
      return false
    }
    const forwardSignal = (reason) => {
      if (!isAlive()) return
      // Windows 上 Node 的 child.kill(非零信号) 等价 TerminateProcess（强杀），不用于优雅关闭。
      // 同一控制台的子进程会自行收到 CTRL_C_EVENT；其它情况依赖 IPC。
      if (platform === 'win32') return
      try {
        child.kill(reason === 'SIGTERM' ? 'SIGTERM' : 'SIGINT')
      } catch {
        // ignore
      }
    }
    const onSignal = (reason) => {
      if (shutdownRequested) {
        log(`正在等待本地服务退出（已收到 ${reason}）…`)
        return
      }
      shutdownRequested = true
      log(`收到 ${reason}，通知本地服务优雅关闭（等待上限 ${shutdownWaitMs}ms）…`)
      try {
        onShutdownSignal?.(reason)
      } catch {
        // ignore
      }
      const sent = sendShutdown(reason)
      if (!sent) forwardSignal(reason)
      waitTimer = setTimeout(() => {
        if (!isAlive()) return
        timedOut = true
        log(`等待本地服务退出超时（${shutdownWaitMs}ms）。不会强行结束非本进程所有的服务；请查看上方服务输出或稍候。`)
      }, shutdownWaitMs)
      waitTimer.unref?.()
    }
    const onSigint = () => onSignal('SIGINT')
    const onSigterm = () => onSignal('SIGTERM')
    const onSighup = () => onSignal('SIGHUP')
    const onSigbreak = () => onSignal('SIGBREAK')
    try {
      signalProcess.on?.('SIGINT', onSigint)
      signalProcess.on?.('SIGTERM', onSigterm)
      if (platform !== 'win32') signalProcess.on?.('SIGHUP', onSighup)
      // Windows 控制台 Ctrl+Break：与 Ctrl+C 走同一关闭路径。
      if (platform === 'win32') signalProcess.on?.('SIGBREAK', onSigbreak)
    } catch {
      // 测试替身可不实现事件方法。
    }

    child.once?.('error', (error) => {
      if (!child.pid) {
        log(`无法启动本地服务进程：${error?.message ?? String(error)}`)
        finish({ code: 1, signal: null, error, shutdownRequested, timedOut })
      }
    })
    child.once?.('exit', (code, signal) => {
      const shuttingDown = shutdownRequested
      if (shuttingDown && !timedOut && code === 0) log('本地服务已退出。')
      if (shuttingDown && timedOut) {
        log(`本地服务最终退出：${code !== null && code !== undefined ? `退出码 ${code}` : `信号 ${signal ?? '未知'}`}${code === 0 || signal ? '（超时后）' : ''}。`)
      }
      finish({ code: code ?? null, signal: signal ?? null, shutdownRequested: shuttingDown, timedOut })
    })
  })
}

/* -------------------------------------------------------------------------- */
/* 开发模式与端口                                                              */
/* -------------------------------------------------------------------------- */

export function getFreeLoopbackPort() {
  return new Promise((resolvePromise, reject) => {
    const server = createNetServer()
    server.unref()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = address && typeof address === 'object' ? address.port : 0
      server.close((error) => {
        if (error) reject(error)
        else if (!port) reject(new StartLocalError('DEV_SERVER_FAILED', '无法分配本地服务的空闲回环端口。'))
        else resolvePromise(port)
      })
    })
  })
}

/**
 * 开发模式：Vite 开发服务器（HMR）只监听回环地址并独立于生产静态服务；浏览器页面与 /local/v1 同源，
 * Vite 仅把 /local/v1（含 WS）转发到本机回环的同一个本地 Node 服务，并把 Host/Origin 改写为该服务自己的来源
 * 以通过 D03 的严格同源检查。启动的 Node 子进程仍是 D08 的 main.js 与同一套授权边界。
 */
export async function runDevMode({
  options,
  repoRoot = REPO_ROOT,
  nodePath,
  env = process.env,
  log = (line) => process.stdout.write(`${line}\n`),
  runCommand = defaultRunCommand,
  createDevServer,
  getFreePort = getFreeLoopbackPort,
  shutdownWaitMs = DEFAULT_SHUTDOWN_WAIT_MS,
  viteCloseTimeoutMs = 3_000,
  signalProcess = process,
  spawnFn = spawn,
} = {}) {
  if (!nodePath) throw new StartLocalError('BUILD_FAILED', '缺少用于开发的 Node 可执行文件。')
  buildServerProject({ repoRoot, nodePath, env, log, runCommand })
  const serverDir = join(repoRoot, LOCAL_SERVER_DIR)
  const serverProblems = validateServerArtifacts({ serverDir, requireMain: true })
  if (serverProblems.length > 0) {
    throw new StartLocalError('ARTIFACT_INVALID', `构建产物校验失败：\n${serverProblems.map((item) => `  - ${item}`).join('\n')}`)
  }

  const apiPort = await getFreePort()
  const apiOrigin = `http://127.0.0.1:${apiPort}`
  let vite
  let viteClosed = false
  let viteClosing = false
  let shutdownSignalled = false
  const closeVite = async () => {
    if (viteClosed || !vite) return
    viteClosed = true
    viteClosing = true
    // Vite 的 esbuild 子进程若已随终端信号退出，vite.close() 可能一直等待；限时后交给 CLI 退出兜底，
    // 不因为开发工具的收尾挂起而谎报主服务/锁未释放（主服务与锁已由子进程独立确认）。
    let timer = null
    try {
      const outcome = await Promise.race([
        Promise.resolve()
          .then(() => vite.close())
          .then(() => ({ ok: true }), (error) => ({ ok: false, error })),
        new Promise((resolvePromise) => {
          timer = setTimeout(() => resolvePromise({ ok: false, timeout: true }), viteCloseTimeoutMs)
          timer.unref?.()
        }),
      ])
      if (outcome.timeout) {
        log(`Vite 开发服务器未在 ${viteCloseTimeoutMs}ms 内确认关闭；随本进程退出释放。`)
      } else if (!outcome.ok) {
        log(`关闭 Vite 开发服务器时出错：${outcome.error?.message ?? String(outcome.error)}`)
      }
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  // 开发服务器内嵌 Vite 时，终端 Ctrl+C / Ctrl+Break 也会同时终止 Vite 的 esbuild 服务子进程；
  // Vite 的 esbuild 客户端可能先于父进程的信号回调观察到子进程退出，从而抛出
  // "The service was stopped" / "The service is no longer running" 的未捕获异常/未处理拒绝。
  // 该错误只可能来自我们自己的开发工具子进程终止：忽略这条收尾噪声，让父进程按真实退出码收尾；
  // 其它未捕获异常/未处理拒绝仍按默认方式让进程失败（不会掩盖业务或本地服务的问题）。
  const isEsbuildShutdownNoise = (error) => {
    const message = String(error?.message ?? error ?? '')
    const stack = String(error?.stack ?? '')
    return /The service (?:was stopped|is no longer running)/i.test(message) && /esbuild/i.test(`${message}\n${stack}`)
  }
  const onUncaughtDuringDev = (error) => {
    if (isEsbuildShutdownNoise(error)) return
    process.stderr.write(`${error?.stack ?? String(error)}\n`)
    process.exit(1)
  }
  const onUnhandledRejectionDuringDev = (reason) => {
    if (isEsbuildShutdownNoise(reason)) return
    process.stderr.write(`${reason?.stack ?? String(reason)}\n`)
    process.exit(1)
  }
  const removeDevGuards = () => {
    process.off('uncaughtException', onUncaughtDuringDev)
    process.off('unhandledRejection', onUnhandledRejectionDuringDev)
  }
  process.on('uncaughtException', onUncaughtDuringDev)
  process.on('unhandledRejection', onUnhandledRejectionDuringDev)

  try {
    const factory = createDevServer ?? (async (inlineConfig) => {
      const viteModule = await import('vite')
      return viteModule.createServer(inlineConfig)
    })
    vite = await factory({
      configFile: join(repoRoot, 'vite.local.config.ts'),
      root: repoRoot,
      mode: 'development',
      server: {
        host: '127.0.0.1',
        port: options.port ?? DEFAULT_VITE_PORT,
        strictPort: false,
        proxy: {
          '/local/v1': {
            target: apiOrigin,
            changeOrigin: true,
            ws: true,
            rewriteWsOrigin: true,
            headers: { origin: apiOrigin },
          },
        },
      },
    })
    await vite.listen()
    const address = vite.httpServer?.address?.()
    const vitePort = address && typeof address === 'object' ? address.port : undefined
    if (!vitePort) throw new StartLocalError('DEV_SERVER_FAILED', 'Vite 开发服务器未报告监听端口。')
    const devOrigin = `http://127.0.0.1:${vitePort}`
    log(`Vite 开发服务器（HMR）已监听 ${devOrigin}/workbench/；/local/v1 仅转发到本机 ${apiOrigin}。`)
  } catch (error) {
    await closeVite()
    removeDevGuards()
    if (error instanceof StartLocalError) throw error
    throw new StartLocalError('DEV_SERVER_FAILED', `Vite 开发服务器启动失败：${error?.message ?? String(error)}`)
  }

  const address = vite.httpServer.address()
  const devOrigin = `http://127.0.0.1:${address.port}`
  const childEnv = {
    ...env,
    WORKBENCH_LOCAL_PORT: String(apiPort),
    WORKBENCH_DEV_ORIGIN: devOrigin,
  }
  if (options.noOpen) childEnv.WORKBENCH_NO_OPEN = '1'
  if (options.home !== undefined) childEnv.WORKBENCH_LOCAL_HOME = options.home
  if (env.WORKBENCH_LOCAL_PORT_FALLBACK) delete childEnv.WORKBENCH_LOCAL_PORT_FALLBACK

  let result
  try {
    result = await superviseChild({
      command: nodePath,
      args: [serverEntryPath(repoRoot)],
      cwd: repoRoot,
      env: childEnv,
      log,
      shutdownWaitMs,
      signalProcess,
      spawnFn,
      onShutdownSignal: () => {
        shutdownSignalled = true
        void closeVite()
      },
    })
  } finally {
    await closeVite()
    // 给 esbuild 客户端一个事件循环轮次报告关闭期噪声，再移除守护。
    await new Promise((resolve) => setImmediate(resolve))
    removeDevGuards()
  }
  return resolveSupervisedExitCode(result)
}

/* -------------------------------------------------------------------------- */
/* 生产启动与 CLI 入口                                                         */
/* -------------------------------------------------------------------------- */

export async function runCli(argv = process.argv.slice(2), deps = {}) {
  const repoRoot = deps.repoRoot ?? REPO_ROOT
  const env = deps.env ?? process.env
  const log = deps.log ?? ((line) => process.stdout.write(`${line}\n`))
  const platform = deps.platform ?? process.platform
  const options = parseCliArgs(argv)
  if (options.help) {
    log(HELP_TEXT)
    return 0
  }

  const execPath = deps.execPath ?? process.execPath
  const currentVersion = deps.currentVersion ?? process.versions.node
  const check = checkToolchain({
    repoRoot,
    currentVersion,
    execPath,
    platform,
    exists: deps.exists,
    spawnSyncFn: deps.spawnSyncFn,
  })

  if (deps.disableReexec !== true && shouldReexec(check, execPath, env)) {
    log(`当前 Node（${execPath}）不是项目锁定的 Node，切换到项目内 Node ${check.version} 重新执行…`)
    const result = (deps.spawnSyncFn ?? spawnSync)(check.nodePath, [SCRIPT_PATH, ...argv], {
      stdio: 'inherit',
      cwd: repoRoot,
      env: { ...env, WORKBENCH_NODE_REEXEC: '1' },
      windowsHide: true,
    })
    if (result?.error) {
      throw new StartLocalError('NODE_UNSUPPORTED', `无法切换到项目内 Node（${check.nodePath}）：${result.error.message}`)
    }
    if (result?.signal) return 1
    return result?.status ?? 1
  }
  log(`Node ${check.version}（${check.fromProject ? '项目内锁定版本' : '当前进程版本'}）`)

  const runCommand = deps.runCommand ?? defaultRunCommand
  if (options.buildOnly) {
    const built = buildLocalProject({ repoRoot, nodePath: check.nodePath, env, log, runCommand })
    validateLocalArtifacts({ ...built, requireMain: true })
    log('本地构建完成：dist/local-workbench（index.html + assets）与 dist/local-server。')
    return 0
  }

  if (options.dev) {
    return await runDevMode({
      options,
      repoRoot,
      nodePath: check.nodePath,
      env,
      log,
      runCommand,
      createDevServer: deps.createDevServer,
      getFreePort: deps.getFreePort,
      shutdownWaitMs: deps.shutdownWaitMs ?? DEFAULT_SHUTDOWN_WAIT_MS,
      signalProcess: deps.signalProcess,
      spawnFn: deps.spawnFn,
    })
  }

  const built = buildLocalProject({ repoRoot, nodePath: check.nodePath, env, log, runCommand })
  validateLocalArtifacts({ ...built, requireMain: true })

  const childEnv = { ...env }
  if (options.noOpen) childEnv.WORKBENCH_NO_OPEN = '1'
  if (options.port !== undefined) childEnv.WORKBENCH_LOCAL_PORT = String(options.port)
  if (options.allowPortFallback) childEnv.WORKBENCH_LOCAL_PORT_FALLBACK = '1'
  if (options.home !== undefined) childEnv.WORKBENCH_LOCAL_HOME = options.home

  log('构建完成，启动本地服务…')
  const result = await superviseChild({
    command: check.nodePath,
    args: [serverEntryPath(repoRoot)],
    cwd: repoRoot,
    env: childEnv,
    log,
    shutdownWaitMs: deps.shutdownWaitMs ?? DEFAULT_SHUTDOWN_WAIT_MS,
    signalProcess: deps.signalProcess,
    spawnFn: deps.spawnFn,
  })
  return resolveSupervisedExitCode(result)
}

function isEntryPoint() {
  const invoked = process.argv[1]
  if (!invoked) return false
  const left = resolve(invoked)
  const right = resolve(SCRIPT_PATH)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

export async function runMain(argv = process.argv.slice(2), deps = {}) {
  try {
    return await runCli(argv, deps)
  } catch (error) {
    const prefix = error instanceof StartLocalError ? '' : '启动失败：'
    process.stderr.write(`${prefix}${error?.message ?? String(error)}\n`)
    return 1
  }
}

if (isEntryPoint()) {
  const isDevInvocation = process.argv.slice(2).includes('--dev')
  const settle = (code) => {
    process.exitCode = code
    if (isDevInvocation) {
      // 结果已确定（子服务已退出并确认释放锁）之后，给开发期 Vite 的自有句柄（文件监听、esbuild、HMR）
      // 最多 300ms 正常收尾；若仍有残留句柄不让父进程悬挂，按同一结果码退出本监督进程。
      const timer = setTimeout(() => process.exit(code), 300)
      timer.unref?.()
    }
  }
  runMain().then(settle, (error) => {
    process.stderr.write(`启动失败：${error?.message ?? String(error)}\n`)
    settle(1)
  })
}
