import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer as createNetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  DEFAULT_VITE_PORT,
  HELP_TEXT,
  LOCAL_SERVER_DIR,
  LOCAL_STATIC_DIR,
  REPO_ROOT,
  REQUIRED_PROJECT_FILES,
  SCRIPT_PATH,
  StartLocalError,
  buildLocalProject,
  checkToolchain,
  getFreeLoopbackPort,
  parseCliArgs,
  resolveSupervisedExitCode,
  runCli,
  runDevMode,
  shouldReexec,
  superviseChild,
  validateLocalArtifacts,
  validateServerArtifacts,
  validateStaticArtifacts,
} from '../../../scripts/start-local.mjs'
import { isSupportedNode } from '../../../scripts/local-node.mjs'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitFor(predicate: () => boolean, timeoutMs = 6_000, label = 'condition'): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (predicate()) return
    await delay(10)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

function tempDir(t: { after(fn: () => void): void }, prefix = 'workbench-start-local-'): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

function writeFileAt(root: string, relativePath: string, content = ''): string {
  const full = join(root, relativePath)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

function makeFakeRepo(t: { after(fn: () => void): void }, { withProjectNode = true } = {}): string {
  const root = tempDir(t, 'workbench-fake-repo-')
  for (const relativePath of REQUIRED_PROJECT_FILES) {
    writeFileAt(root, relativePath, '// fixture\n')
  }
  if (withProjectNode) writeFileAt(root, 'node_modules/node/bin/node.exe', 'fake-node-binary')
  return root
}

const VALID_HTML = [
  '<!doctype html>',
  '<html lang="zh-CN">',
  '<head>',
  '  <meta charset="UTF-8" />',
  '  <meta name="workbench-entry" content="local-workbench" />',
  '  <script type="module" crossorigin src="/workbench/assets/local-abc123.js"></script>',
  '  <link rel="icon" href="/workbench/brand/logo-symbol-color.svg" />',
  '</head>',
  '<body>',
  '  <div id="root"></div>',
  '</body>',
  '</html>',
].join('\n')

function writeBuiltArtifacts(repoRoot: string, { includeMain = true, html = VALID_HTML } = {}): void {
  const staticDir = join(repoRoot, LOCAL_STATIC_DIR)
  mkdirSync(join(staticDir, 'assets'), { recursive: true })
  mkdirSync(join(staticDir, 'brand'), { recursive: true })
  writeFileSync(join(staticDir, 'assets', 'local-abc123.js'), 'console.log("local entry")')
  writeFileSync(join(staticDir, 'brand', 'logo-symbol-color.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  writeFileSync(join(staticDir, 'index.html'), html)
  const serverDir = join(repoRoot, LOCAL_SERVER_DIR)
  writeFileAt(repoRoot, `${LOCAL_SERVER_DIR}/server/local/launcher.js`, '// compiled launcher\n')
  if (includeMain) writeFileAt(repoRoot, `${LOCAL_SERVER_DIR}/server/local/main.js`, '// compiled main\n')
}

class FakeChild extends EventEmitter {
  pid = 4321
  exitCode: number | null = null
  signalCode: string | null = null
  connected = true
  sent: Array<Record<string, unknown>> = []
  autoExitOnSend: boolean
  exitOnSendCode: number

  constructor({ autoExitOnSend = true, exitOnSendCode = 0 } = {}) {
    super()
    this.autoExitOnSend = autoExitOnSend
    this.exitOnSendCode = exitOnSendCode
  }

  send(message: Record<string, unknown>, callback?: (error?: Error | null) => void): boolean {
    this.sent.push(message)
    callback?.(null)
    if (this.autoExitOnSend) setTimeout(() => this.exit(this.exitOnSendCode), 0)
    return true
  }

  exit(code: number | null, signal: string | null = null): void {
    if (this.exitCode !== null || this.signalCode !== null) return
    this.exitCode = code
    this.signalCode = signal
    this.emit('exit', code, signal)
  }

  kill(): boolean {
    this.exit(null, 'SIGTERM')
    return true
  }
}

/* ------------------------------ 参数解析 ------------------------------ */

test('parseCliArgs: start/dev/build-only and explicit options', () => {
  assert.deepEqual(parseCliArgs([]), {
    dev: false, buildOnly: false, noOpen: false, allowPortFallback: false, port: undefined, home: undefined, help: false,
  })
  const full = parseCliArgs(['--dev', '--no-open', '--port', '5288', '--home', 'relative-data'])
  assert.equal(full.dev, true)
  assert.equal(full.noOpen, true)
  assert.equal(full.port, 5288)
  assert.equal(full.home, join(process.cwd(), 'relative-data'))
  assert.equal(parseCliArgs(['--port=0']).port, 0)
  assert.equal(parseCliArgs(['--home=C:\\data\\home']).home, 'C:\\data\\home')
  assert.equal(parseCliArgs(['--build-only']).buildOnly, true)
  assert.equal(parseCliArgs(['--help']).help, true)
  assert.throws(() => parseCliArgs(['--port', 'abc']), (error: unknown) => error instanceof StartLocalError && error.code === 'INVALID_ARGS')
  assert.throws(() => parseCliArgs(['--port', '70000']), StartLocalError)
  assert.throws(() => parseCliArgs(['--port']), StartLocalError)
  assert.throws(() => parseCliArgs(['--unknown']), (error: unknown) => error instanceof StartLocalError && /未知参数/.test(error.message))
  assert.throws(() => parseCliArgs(['--dev', '--build-only']), StartLocalError)
  assert.throws(() => parseCliArgs(['--build-only', '--port', '1234']), StartLocalError)
  assert.throws(() => parseCliArgs(['--home', '']), StartLocalError)
})

/* ------------------------------ 工具链预检 ------------------------------ */

test('checkToolchain: prefers project-pinned Node, accepts compatible current Node, rejects with versions and instructions', (t) => {
  const repo = makeFakeRepo(t)
  const winVersion = () => ({ status: 0, stdout: 'v24.22.3\n' })
  const withProject = checkToolchain({
    repoRoot: repo,
    currentVersion: '24.20.0',
    execPath: 'C:\\system\\node.exe',
    platform: 'win32',
    spawnSyncFn: winVersion,
  })
  assert.equal(withProject.fromProject, true)
  assert.equal(withProject.version, '24.22.3')
  assert.equal(withProject.nodePath, join(repo, 'node_modules', 'node', 'bin', 'node.exe'))

  assert.throws(
    () => checkToolchain({
      repoRoot: repo,
      currentVersion: '24.20.0',
      execPath: 'C:\\system\\node.exe',
      platform: 'win32',
      spawnSyncFn: () => ({ status: 0, stdout: 'v24.20.0\n' }),
    }),
    (error: unknown) => error instanceof StartLocalError
      && error.code === 'NODE_UNSUPPORTED'
      && /24\.20\.0/.test(error.message)
      && /24\.22\.3/.test(error.message)
      && /npm install/.test(error.message),
  )

  rmSync(join(repo, 'node_modules', 'node'), { recursive: true, force: true })
  assert.throws(
    () => checkToolchain({
      repoRoot: repo,
      currentVersion: '24.20.0',
      execPath: 'C:\\system\\node.exe',
      platform: 'win32',
      spawnSyncFn: winVersion,
    }),
    (error: unknown) => error instanceof StartLocalError
      && error.code === 'NODE_UNSUPPORTED'
      && /24\.20\.0/.test(error.message)
      && /\^24\.22\.3 \|\| >=26\.13\.1/.test(error.message)
      && /npm install/.test(error.message),
  )

  const compatibleCurrent = checkToolchain({
    repoRoot: repo,
    currentVersion: '26.13.1',
    execPath: 'C:\\system\\node.exe',
    platform: 'win32',
    spawnSyncFn: winVersion,
  })
  assert.equal(compatibleCurrent.fromProject, false)
  assert.equal(compatibleCurrent.nodePath, 'C:\\system\\node.exe')
  assert.equal(compatibleCurrent.version, '26.13.1')

  rmSync(join(repo, 'node_modules', 'vite', 'bin', 'vite.js'))
  assert.throws(
    () => checkToolchain({
      repoRoot: repo,
      currentVersion: '24.22.3',
      execPath: 'C:\\system\\node.exe',
      platform: 'win32',
      spawnSyncFn: winVersion,
    }),
    (error: unknown) => error instanceof StartLocalError
      && error.code === 'MISSING_DEPENDENCIES'
      && /vite\/bin\/vite\.js/.test(error.message)
      && /npm install/.test(error.message)
      && /不会自动联网安装/.test(error.message),
  )
})

test('supported Node boundaries and project-node re-exec decision', () => {
  assert.equal(isSupportedNode('24.20.0'), false)
  assert.equal(isSupportedNode('24.22.2'), false)
  assert.equal(isSupportedNode('24.22.3'), true)
  assert.equal(isSupportedNode('24.99.0'), true)
  assert.equal(isSupportedNode('25.1.0'), false)
  assert.equal(isSupportedNode('26.13.0'), false)
  assert.equal(isSupportedNode('26.13.1'), true)
  assert.equal(isSupportedNode('27.0.0'), true)

  const projectNode = join(REPO_ROOT, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
  assert.equal(shouldReexec({ fromProject: true, nodePath: projectNode }, 'C:\\elsewhere\\node.exe', {}), true)
  assert.equal(shouldReexec({ fromProject: true, nodePath: projectNode }, 'C:\\elsewhere\\node.exe', { WORKBENCH_NODE_REEXEC: '1' }), false)
  assert.equal(shouldReexec({ fromProject: true, nodePath: projectNode }, projectNode, {}), false)
  assert.equal(shouldReexec({ fromProject: false, nodePath: 'C:\\system\\node.exe' }, 'C:\\system\\node.exe', {}), false)
})

/* ------------------------------ 构建调用 ------------------------------ */

test('buildLocalProject: orders tsc then Vite with the pinned Node and local config', () => {
  const calls: Array<Record<string, unknown>> = []
  const runCommand = (call: Record<string, unknown>) => {
    calls.push(call)
    return { status: 0 }
  }
  const repo = join(tmpdir(), 'workbench-build-fake')
  const built = buildLocalProject({ repoRoot: repo, nodePath: 'C:\\node\\node.exe', env: { A: '1' }, runCommand, log: () => undefined })
  assert.equal(built.serverDir, join(repo, 'dist', 'local-server'))
  assert.equal(built.staticDir, join(repo, 'dist', 'local-workbench'))
  assert.equal(calls.length, 2)
  assert.equal(calls[0].command, 'C:\\node\\node.exe')
  assert.deepEqual(calls[0].args, ['scripts/build-server.mjs'])
  assert.equal(calls[0].cwd, repo)
  assert.deepEqual(calls[0].env, { A: '1' })
  assert.equal(calls[1].command, 'C:\\node\\node.exe')
  assert.deepEqual(calls[1].args, [join(repo, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', 'vite.local.config.ts', '--mode', 'local-workbench'])
  assert.equal(calls[1].cwd, repo)
})

test('buildLocalProject: build failures stop before spawning and report exit code', () => {
  const calls: Array<Record<string, unknown>> = []
  assert.throws(
    () => buildLocalProject({
      repoRoot: join(tmpdir(), 'workbench-build-fake'),
      nodePath: 'node.exe',
      runCommand: (call: Record<string, unknown>) => { calls.push(call); return { status: 2, signal: null } },
    }),
    (error: unknown) => error instanceof StartLocalError && error.code === 'BUILD_FAILED' && /服务端构建失败（退出码 2）/.test(error.message),
  )
  assert.equal(calls.length, 1)

  const calls2: Array<Record<string, unknown>> = []
  assert.throws(
    () => buildLocalProject({
      repoRoot: join(tmpdir(), 'workbench-build-fake'),
      nodePath: 'node.exe',
      runCommand: (call: Record<string, unknown>) => {
        calls2.push(call)
        return calls2.length === 1 ? { status: 0 } : { status: null, signal: 'SIGTERM' }
      },
    }),
    (error: unknown) => error instanceof StartLocalError && error.code === 'BUILD_FAILED' && /本地前端构建失败（被信号 SIGTERM 终止）/.test(error.message),
  )
  assert.equal(calls2.length, 2)

  assert.throws(
    () => buildLocalProject({
      repoRoot: join(tmpdir(), 'workbench-build-fake'),
      nodePath: 'node.exe',
      runCommand: () => ({ error: new Error('spawn ENOENT') }),
    }),
    (error: unknown) => error instanceof StartLocalError && error.code === 'BUILD_FAILED' && /无法启动/.test(error.message),
  )
})

/* ------------------------------ 产物校验 ------------------------------ */

test('artifact validation: valid output passes and unbuilt output reports actionable problems', (t) => {
  const repo = tempDir(t, 'workbench-artifacts-')
  writeBuiltArtifacts(repo)
  const ok = validateLocalArtifacts({ repoRoot: repo })
  assert.equal(ok.staticDir, join(repo, 'dist', 'local-workbench'))
  assert.equal(ok.serverDir, join(repo, 'dist', 'local-server'))

  const unbuilt = tempDir(t, 'workbench-artifacts-unbuilt-')
  assert.throws(
    () => validateLocalArtifacts({ repoRoot: unbuilt }),
    (error: unknown) => error instanceof StartLocalError
      && error.code === 'ARTIFACT_INVALID'
      && /index\.html/.test(error.message)
      && /main\.js/.test(error.message),
  )
})

test('static artifact validation catches old entry, missing assets, inline scripts and wrong base', (t) => {
  const make = (html: string, { asset = true, leftover = false } = {}) => {
    const dir = tempDir(t, 'workbench-static-')
    mkdirSync(join(dir, 'assets'), { recursive: true })
    mkdirSync(join(dir, 'brand'), { recursive: true })
    writeFileSync(join(dir, 'brand', 'logo-symbol-color.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>')
    if (asset) writeFileSync(join(dir, 'assets', 'local-abc123.js'), '')
    if (leftover) writeFileSync(join(dir, 'local.html'), '')
    writeFileSync(join(dir, 'index.html'), html)
    return dir
  }
  assert.deepEqual(validateStaticArtifacts({ staticDir: make(VALID_HTML) }), [])

  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML, { asset: false }) }).join('\n'), /引用的资源不存在：\/workbench\/assets\/local-abc123\.js/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML, { leftover: true }) }).join('\n'), /残留 local\.html/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML.replace('workbench-entry', 'other-marker')) }).join('\n'), /缺少本地工作台入口标记|并非本地入口|缺少本地工作台入口标记/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML.replace('name="workbench-entry" content="local-workbench"', 'name="workbench-entry" content="old-web"')) }).join('\n'), /缺少本地工作台入口标记/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML.replace('<div id="root"></div>', '<div id="app"></div>')) }).join('\n'), /缺少 #root/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML.replace('</head>', '<script>window.__boot = 1</script></head>')) }).join('\n'), /内联脚本/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML.replaceAll('/workbench/assets/', '/assets/')) }).join('\n'), /base \/workbench\/ 之外|未引用 \/workbench\/assets/)
  assert.match(validateStaticArtifacts({ staticDir: make(VALID_HTML.replace('</head>', '<script src="https://cdn.example.com/x.js"></script></head>')) }).join('\n'), /外部脚本/)
})

test('server artifact validation requires launcher and (unless optional) main', (t) => {
  const repo = tempDir(t, 'workbench-server-artifacts-')
  writeFileAt(repo, 'dist/local-server/server/local/launcher.js')
  assert.match(validateServerArtifacts({ serverDir: join(repo, 'dist', 'local-server') }).join('\n'), /缺少本地服务入口产物.*main\.js/)
  assert.deepEqual(validateServerArtifacts({ serverDir: join(repo, 'dist', 'local-server'), requireMain: false }), [])
  writeFileAt(repo, 'dist/local-server/server/local/main.js')
  assert.deepEqual(validateServerArtifacts({ serverDir: join(repo, 'dist', 'local-server') }), [])
})

/* ------------------------------ 子进程监督 ------------------------------ */

const FAKE_SERVICE = fileURLToPath(new URL('./fixtures/fake-service.mjs', import.meta.url))

test('superviseChild: IPC shutdown notice gracefully stops the child, duplicate signals stay idempotent', async (t) => {
  const dir = tempDir(t, 'workbench-supervise-')
  const pidFile = join(dir, 'pid')
  const marker = join(dir, 'marker')
  const signals = new EventEmitter()
  const logs: string[] = []
  const promise = superviseChild({
    command: process.execPath,
    args: [FAKE_SERVICE],
    cwd: REPO_ROOT,
    env: { ...process.env, FAKE_SERVICE_PID_FILE: pidFile, FAKE_SERVICE_MARKER: marker },
    log: (line: string) => logs.push(line),
    shutdownWaitMs: 5_000,
    signalProcess: signals,
  })
  await waitFor(() => existsSync(pidFile), 6_000, 'fake service pid file')
  signals.emit('SIGINT')
  signals.emit('SIGINT')
  const result = await promise
  assert.equal(result.code, 0)
  assert.equal(result.shutdownRequested, true)
  assert.equal(result.timedOut, false)
  assert.deepEqual(JSON.parse(readFileSync(marker, 'utf8')), { reason: 'SIGINT' })
  const pid = Number(readFileSync(pidFile, 'utf8'))
  await waitFor(() => !isAlive(pid), 3_000, 'fake service exit')
  const text = logs.join('\n')
  assert.match(text, /收到 SIGINT，通知本地服务优雅关闭/)
  assert.match(text, /正在等待本地服务退出（已收到 SIGINT）/)
  assert.match(text, /本地服务已退出/)
})

test('superviseChild: unexpected child crash propagates its exit code without claiming shutdown', async () => {
  const signals = new EventEmitter()
  const logs: string[] = []
  const result = await superviseChild({
    command: process.execPath,
    args: [FAKE_SERVICE, '--crash'],
    cwd: REPO_ROOT,
    env: { ...process.env, FAKE_SERVICE_EXIT_CODE: '3' },
    log: (line: string) => logs.push(line),
    shutdownWaitMs: 5_000,
    signalProcess: signals,
  })
  assert.equal(result.code, 3)
  assert.equal(result.shutdownRequested, false)
  assert.equal(result.timedOut, false)
  assert.equal(resolveSupervisedExitCode(result), 3)
})

test('superviseChild: shutdown timeout reports unconfirmed exit and never force-kills', async (t) => {
  const dir = tempDir(t, 'workbench-supervise-timeout-')
  const pidFile = join(dir, 'pid')
  const signals = new EventEmitter()
  const logs: string[] = []
  const promise = superviseChild({
    command: process.execPath,
    args: [FAKE_SERVICE, '--ignore-shutdown'],
    cwd: REPO_ROOT,
    env: { ...process.env, FAKE_SERVICE_PID_FILE: pidFile },
    log: (line: string) => logs.push(line),
    shutdownWaitMs: 150,
    signalProcess: signals,
  })
  t.after(() => {
    try {
      const pid = Number(readFileSync(pidFile, 'utf8'))
      if (pid > 0 && isAlive(pid)) process.kill(pid)
    } catch {
      // ignore cleanup failures
    }
  })
  await waitFor(() => existsSync(pidFile), 6_000, 'fake service pid file')
  const pid = Number(readFileSync(pidFile, 'utf8'))
  let settled = false
  void promise.then(() => { settled = true })
  signals.emit('SIGINT')
  await delay(400)
  // 到点后：服务仍在运行、Promise 未落定、日志明确说明没有强杀。
  assert.equal(isAlive(pid), true)
  assert.equal(settled, false)
  const text = logs.join('\n')
  assert.match(text, /等待本地服务退出超时（150ms）/)
  assert.match(text, /不会强行结束/)
  assert.match(text, /请查看上方服务输出或稍候/)
  // 清理测试自有的假服务，监督函数才能拿到真实退出状态。
  process.kill(pid)
  const result = await promise
  assert.equal(result.timedOut, true)
  assert.equal(result.shutdownRequested, true)
  assert.equal(isAlive(pid), false)
  assert.match(logs.join('\n'), /本地服务最终退出/)
})

test('superviseChild: spawn failure is reported as exit code 1, and exit code mapping handles signals', async () => {
  const logs: string[] = []
  const results = await superviseChild({
    command: join(tmpdir(), 'definitely-missing-workbench-binary.exe'),
    args: [],
    cwd: process.cwd(),
    env: process.env,
    log: (line: string) => logs.push(line),
    shutdownWaitMs: 500,
    signalProcess: new EventEmitter(),
  })
  assert.equal(results.code, 1)
  assert.ok(results.error)
  assert.match(logs.join('\n'), /无法启动本地服务进程/)

  assert.equal(resolveSupervisedExitCode({ code: 0, signal: null }), 0)
  assert.equal(resolveSupervisedExitCode({ code: 4, signal: null }), 4)
  assert.equal(resolveSupervisedExitCode({ code: null, signal: 'SIGINT' }), 130)
  assert.equal(resolveSupervisedExitCode({ code: null, signal: 'SIGTERM' }), 143)
  assert.equal(resolveSupervisedExitCode({ code: null, signal: null }), 1)
  assert.equal(resolveSupervisedExitCode(null), 1)
})

/* ------------------------------ 开发模式 ------------------------------ */

function makeFakeDevServer(port: number | null = 5201, { listenError = null as Error | null } = {}) {
  const state = { config: null as Record<string, any> | null, closeCalls: 0, listenCalls: 0 }
  const createDevServer = async (config: Record<string, any>) => {
    state.config = config
    return {
      listen: async () => {
        state.listenCalls += 1
        if (listenError) throw listenError
      },
      httpServer: { address: () => (port === null ? null : { port }) },
      close: async () => { state.closeCalls += 1 },
    }
  }
  return { createDevServer, state }
}

test('runDevMode: server build only, Vite loopback HMR with scoped /local/v1 proxy, IPC shutdown and cleanup', async (t) => {
  const repo = makeFakeRepo(t)
  writeBuiltArtifacts(repo, { includeMain: true })
  // 开发模式不需要静态前端构建产物：即使没有 index.html 也应可启动。
  rmSync(join(repo, LOCAL_STATIC_DIR), { recursive: true, force: true })
  const buildCalls: Array<Record<string, any>> = []
  const runCommand = (call: Record<string, any>) => { buildCalls.push(call); return { status: 0 } }
  const { createDevServer, state } = makeFakeDevServer(5201)
  const child = new FakeChild()
  let spawnCall: Record<string, any> | undefined
  const spawnFn = (command: string, args: string[], options: Record<string, unknown>) => {
    spawnCall = { command, args, options }
    return child
  }
  const signals = new EventEmitter()
  const logs: string[] = []
  const promise = runDevMode({
    options: { dev: true, noOpen: true, home: '/data/home', port: 5288, buildOnly: false, allowPortFallback: false },
    repoRoot: repo,
    nodePath: 'C:\\node\\node.exe',
    env: { WORKBENCH_LOCAL_PORT_FALLBACK: '1', KEEP_ME: '1' },
    log: (line: string) => logs.push(line),
    runCommand,
    createDevServer,
    getFreePort: async () => 45000,
    shutdownWaitMs: 3_000,
    signalProcess: signals,
    spawnFn,
  })
  await waitFor(() => spawnCall !== undefined, 3_000, 'dev child spawn')
  signals.emit('SIGINT')
  const code = await promise
  assert.equal(code, 0)
  assert.equal(buildCalls.length, 1)
  assert.deepEqual(buildCalls[0].args, ['scripts/build-server.mjs'])
  const config = state.config
  assert.ok(config)
  assert.equal(config.configFile, join(repo, 'vite.local.config.ts'))
  assert.equal(config.server.host, '127.0.0.1')
  assert.equal(config.server.port, 5288)
  assert.equal(config.server.strictPort, false)
  const proxy = config.server.proxy['/local/v1']
  assert.equal(proxy.target, 'http://127.0.0.1:45000')
  assert.equal(proxy.changeOrigin, true)
  assert.equal(proxy.ws, true)
  assert.equal(proxy.rewriteWsOrigin, true)
  assert.deepEqual(proxy.headers, { origin: 'http://127.0.0.1:45000' })
  assert.equal(config.server.proxy['/api'], undefined)
  assert.equal(config.server.proxy['/v1'], undefined)
  assert.equal(spawnCall?.command, 'C:\\node\\node.exe')
  assert.deepEqual(spawnCall?.args, [join(repo, 'dist', 'local-server', 'server', 'local', 'main.js')])
  assert.equal(spawnCall?.options.cwd, repo)
  assert.equal(spawnCall?.options.env.WORKBENCH_DEV_ORIGIN, 'http://127.0.0.1:5201')
  assert.equal(spawnCall?.options.env.WORKBENCH_LOCAL_PORT, '45000')
  assert.equal(spawnCall?.options.env.WORKBENCH_NO_OPEN, '1')
  assert.equal(spawnCall?.options.env.WORKBENCH_LOCAL_HOME, '/data/home')
  assert.equal(spawnCall?.options.env.WORKBENCH_LOCAL_PORT_FALLBACK, undefined)
  assert.equal(spawnCall?.options.env.KEEP_ME, '1')
  assert.equal(child.sent.length, 1)
  assert.equal(child.sent[0].type, 'workbench:shutdown')
  assert.equal(child.sent[0].reason, 'SIGINT')
  assert.equal(state.closeCalls, 1)
  assert.match(logs.join('\n'), /Vite 开发服务器（HMR）已监听 http:\/\/127\.0\.0\.1:5201\/workbench\//)
})

test('runDevMode: defaults to prepared dev port 5179; Vite listen failure and child crash propagate codes and close Vite', async (t) => {
  const repo = makeFakeRepo(t)
  writeBuiltArtifacts(repo)
  const runCommand = () => ({ status: 0 })

  // 默认端口 + 子进程立即崩溃（退出码 5）
  const good = makeFakeDevServer(5202)
  let spawnCount = 0
  let childPid: number | null = null
  const crashSpawn = () => {
    spawnCount += 1
    const child = new FakeChild()
    setTimeout(() => child.exit(5), 20)
    return child
  }
  const crashCode = await runDevMode({
    options: { dev: true, noOpen: false, port: undefined },
    repoRoot: repo,
    nodePath: 'node.exe',
    env: {},
    log: () => undefined,
    runCommand,
    createDevServer: good.createDevServer,
    getFreePort: async () => 45001,
    shutdownWaitMs: 1_000,
    signalProcess: new EventEmitter(),
    spawnFn: crashSpawn,
  })
  assert.equal(crashCode, 5)
  assert.equal(spawnCount, 1)
  assert.equal(good.state.config?.server.port, DEFAULT_VITE_PORT)
  assert.equal(good.state.closeCalls, 1)

  // Vite 监听失败：关闭已创建的 dev server，不启动子进程，错误可定位。
  const failing = makeFakeDevServer(5203, { listenError: new Error('listen EADDRINUSE') })
  let spawned = false
  await assert.rejects(
    runDevMode({
      options: { dev: true, noOpen: false, port: 5179 },
      repoRoot: repo,
      nodePath: 'node.exe',
      env: {},
      log: () => undefined,
      runCommand,
      createDevServer: failing.createDevServer,
      getFreePort: async () => 45002,
      shutdownWaitMs: 1_000,
      signalProcess: new EventEmitter(),
      spawnFn: () => { spawned = true; return new FakeChild() },
    }),
    (error: unknown) => error instanceof StartLocalError && error.code === 'DEV_SERVER_FAILED' && /EADDRINUSE/.test(error.message),
  )
  assert.equal(spawned, false)
  assert.equal(failing.state.closeCalls, 1)

  // 监听后未报告端口：同样清理并报错。
  const noPort = makeFakeDevServer(null)
  await assert.rejects(
    runDevMode({
      options: { dev: true, noOpen: false, port: 5179 },
      repoRoot: repo,
      nodePath: 'node.exe',
      env: {},
      log: () => undefined,
      runCommand,
      createDevServer: noPort.createDevServer,
      getFreePort: async () => 45003,
      shutdownWaitMs: 1_000,
      signalProcess: new EventEmitter(),
      spawnFn: () => new FakeChild(),
    }),
    (error: unknown) => error instanceof StartLocalError && error.code === 'DEV_SERVER_FAILED',
  )
  assert.equal(noPort.state.closeCalls, 1)
  void childPid
})

/* ------------------------------ runCli 全链路（假构建/假子进程） ------------------------------ */

function makeCliDeps(t: { after(fn: () => void): void }, repo: string, overrides: Record<string, unknown> = {}) {
  const buildCalls: Array<Record<string, any>> = []
  const logs: string[] = []
  const signals = new EventEmitter()
  const child = new FakeChild()
  let spawnCalls: Array<Record<string, any>> = []
  const deps: Record<string, any> = {
    repoRoot: repo,
    currentVersion: '24.20.0',
    execPath: 'C:\\system\\node.exe',
    platform: 'win32',
    exists: existsSync,
    spawnSyncFn: () => ({ status: 0, stdout: 'v24.22.3\n' }),
    disableReexec: true,
    runCommand: (call: Record<string, any>) => {
      buildCalls.push(call)
      writeBuiltArtifacts(repo)
      return { status: 0 }
    },
    spawnFn: (command: string, args: string[], options: Record<string, unknown>) => {
      spawnCalls.push({ command, args, options })
      return child
    },
    signalProcess: signals,
    shutdownWaitMs: 2_000,
    log: (line: string) => logs.push(line),
    ...overrides,
  }
  return { deps, buildCalls, logs, signals, child, spawnCalls: () => spawnCalls }
}

test('runCli production: builds both targets, spawns compiled main with env, forwards IPC shutdown, exits 0', async (t) => {
  const repo = makeFakeRepo(t)
  const fake = makeCliDeps(t, repo)
  const home = join(repo, 'data-home')
  const promise = runCli(['--no-open', '--port', '4321', '--home', home], fake.deps)
  await waitFor(() => fake.spawnCalls().length === 1, 3_000, 'main spawn')
  fake.signals.emit('SIGINT')
  const code = await promise
  assert.equal(code, 0)
  assert.equal(fake.buildCalls.length, 2)
  const spawnCall = fake.spawnCalls()[0]
  assert.equal(spawnCall.command, join(repo, 'node_modules', 'node', 'bin', 'node.exe'))
  assert.deepEqual(spawnCall.args, [join(repo, 'dist', 'local-server', 'server', 'local', 'main.js')])
  assert.equal(spawnCall.options.cwd, repo)
  assert.deepEqual(spawnCall.options.stdio, ['inherit', 'inherit', 'inherit', 'ipc'])
  assert.equal(spawnCall.options.env.WORKBENCH_NO_OPEN, '1')
  assert.equal(spawnCall.options.env.WORKBENCH_LOCAL_PORT, '4321')
  assert.equal(spawnCall.options.env.WORKBENCH_LOCAL_HOME, home)
  assert.equal(fake.child.sent.length, 1)
  assert.equal(fake.child.sent[0].type, 'workbench:shutdown')
  assert.equal(fake.child.sent[0].reason, 'SIGINT')
  const logged = fake.logs.join('\n')
  assert.match(logged, /Node 24\.22\.3（项目内锁定版本）/)
  assert.match(logged, /构建本地服务端/)
  assert.match(logged, /构建本地前端/)
  assert.match(logged, /构建完成，启动本地服务/)
  // CLI 自身从不创建/删除数据目录与锁（由 main/launcher 负责）；构建失败路径尤其不能触碰。
  assert.equal(existsSync(home), false)
})

test('runCli: build failure and invalid artifacts return clear errors without spawning the service or touching data', async (t) => {
  const home = join(tempDir(t), 'untouched-home')
  const failing = makeCliDeps(t, makeFakeRepo(t), {
    runCommand: () => ({ status: 2, signal: null }),
  })
  await assert.rejects(
    runCli(['--build-only'], failing.deps),
    (error: unknown) => error instanceof StartLocalError && error.code === 'BUILD_FAILED' && /退出码 2/.test(error.message),
  )
  assert.equal(failing.spawnCalls().length, 0)

  const badArtifacts = makeCliDeps(t, makeFakeRepo(t), {
    runCommand: () => ({ status: 0 }),
  })
  await assert.rejects(
    runCli(['--home', home], badArtifacts.deps),
    (error: unknown) => error instanceof StartLocalError && error.code === 'ARTIFACT_INVALID' && /构建产物校验失败/.test(error.message),
  )
  assert.equal(badArtifacts.spawnCalls().length, 0)
  assert.equal(existsSync(home), false)
})

test('runCli --build-only: builds and validates without spawning; missing main is rejected', async (t) => {
  const repo = makeFakeRepo(t)
  const fake = makeCliDeps(t, repo)
  const code = await runCli(['--build-only'], fake.deps)
  assert.equal(code, 0)
  assert.equal(fake.buildCalls.length, 2)
  assert.equal(fake.spawnCalls().length, 0)
  assert.match(fake.logs.join('\n'), /本地构建完成：dist\/local-workbench（index\.html \+ assets）与 dist\/local-server/)

  const repoMissingMain = makeFakeRepo(t)
  const fakeMissing = makeCliDeps(t, repoMissingMain, {
    runCommand: (call: Record<string, any>) => {
      fakeMissing.buildCalls.push(call)
      writeBuiltArtifacts(repoMissingMain, { includeMain: false })
      return { status: 0 }
    },
  })
  await assert.rejects(
    runCli(['--build-only'], fakeMissing.deps),
    (error: unknown) => error instanceof StartLocalError && error.code === 'ARTIFACT_INVALID' && /main\.js/.test(error.message),
  )
})

test('runCli: help bypasses preflight; re-exec under mismatched Node delegates with guard env', async (t) => {
  const helpLogs: string[] = []
  let preflighted = false
  const helpCode = await runCli(['--help'], {
    repoRoot: makeFakeRepo(t),
    log: (line: string) => helpLogs.push(line),
    spawnSyncFn: () => { preflighted = true; return { status: 0 } },
    runCommand: () => { preflighted = true; return { status: 0 } },
  })
  assert.equal(helpCode, 0)
  assert.equal(preflighted, false)
  assert.equal(helpLogs.join('\n'), HELP_TEXT)

  const repo = makeFakeRepo(t)
  const reexecCalls: Array<Record<string, any>> = []
  const logs: string[] = []
  const code = await runCli(['--build-only', '--port', '1234'].slice(0, 1), {
    repoRoot: repo,
    currentVersion: '24.20.0',
    execPath: 'C:\\system\\node.exe',
    platform: 'win32',
    exists: existsSync,
    spawnSyncFn: (command: string, args: string[], options: Record<string, any>) => {
      if (args.length === 1 && args[0] === '--version') return { status: 0, stdout: 'v24.22.3\n' }
      reexecCalls.push({ command, args, options })
      return { status: 7 }
    },
    runCommand: () => { throw new Error('runCommand must not run in re-exec parent') },
    log: (line: string) => logs.push(line),
  })
  assert.equal(code, 7)
  assert.equal(reexecCalls.length, 1)
  assert.equal(reexecCalls[0].command, join(repo, 'node_modules', 'node', 'bin', 'node.exe'))
  assert.deepEqual(reexecCalls[0].args, [SCRIPT_PATH, '--build-only'])
  assert.equal(reexecCalls[0].options.env.WORKBENCH_NODE_REEXEC, '1')
  assert.match(logs.join('\n'), /切换到项目内 Node 24\.22\.3/)
})

test('runCli dev: delegates to Vite dev mode with the same service entry', async (t) => {
  const repo = makeFakeRepo(t)
  writeBuiltArtifacts(repo)
  const { createDevServer, state } = makeFakeDevServer(5204)
  const child = new FakeChild()
  let spawnArgs: string[] = []
  const signals = new EventEmitter()
  const logs: string[] = []
  const promise = runCli(['--dev', '--no-open'], {
    repoRoot: repo,
    currentVersion: '24.20.0',
    execPath: 'C:\\system\\node.exe',
    platform: 'win32',
    exists: existsSync,
    spawnSyncFn: (command: string, args: string[]) => (args[0] === '--version' ? { status: 0, stdout: 'v24.22.3\n' } : { status: 0 }),
    disableReexec: true,
    runCommand: () => ({ status: 0 }),
    createDevServer,
    getFreePort: async () => 45010,
    shutdownWaitMs: 2_000,
    signalProcess: signals,
    spawnFn: (_command: string, args: string[]) => { spawnArgs = args; return child },
    log: (line: string) => logs.push(line),
  })
  await waitFor(() => spawnArgs.length > 0, 3_000, 'dev spawn')
  signals.emit('SIGINT')
  const code = await promise
  assert.equal(code, 0)
  assert.deepEqual(spawnArgs, [join(repo, 'dist', 'local-server', 'server', 'local', 'main.js')])
  assert.equal(state.config?.server.port, DEFAULT_VITE_PORT)
  assert.equal(state.config?.server.proxy['/local/v1'].target, 'http://127.0.0.1:45010')
  assert.equal(state.closeCalls, 1)
})

/* ------------------------------ 真实本机回环/CLI 冒烟 ------------------------------ */

test('real project toolchain: project-pinned Node 24.22.3 satisfies engines', () => {
  const check = checkToolchain({ repoRoot: REPO_ROOT })
  assert.equal(check.fromProject, true)
  assert.equal(isSupportedNode(check.version), true)
  assert.equal(check.version, '24.22.3')
  assert.match(check.nodePath, /node_modules[\\/]node[\\/]bin[\\/]node(\.exe)?$/)
})

test('getFreeLoopbackPort returns a bindable loopback port', async () => {
  const port = await getFreeLoopbackPort()
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535)
  const server = createNetServer()
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => resolve())
  })
  const address = server.address()
  assert.equal(typeof address === 'object' && address ? address.port : 0, port)
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

test('scripts/start-local.mjs real CLI: --help exits 0; unknown flag exits 1 with stderr; entry point runs only when invoked', () => {
  const help = spawnSync(process.execPath, [SCRIPT_PATH, '--help'], { cwd: REPO_ROOT, encoding: 'utf8', windowsHide: true })
  assert.equal(help.status, 0)
  assert.match(help.stdout, /用法：/)
  assert.match(help.stdout, /--build-only/)
  assert.match(help.stdout, /--allow-port-fallback/)
  assert.equal(help.stderr, '')

  const bad = spawnSync(process.execPath, [SCRIPT_PATH, '--not-a-real-flag'], { cwd: REPO_ROOT, encoding: 'utf8', windowsHide: true })
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /未知参数/)
  const again = spawnSync(process.execPath, [SCRIPT_PATH, '--dev', '--build-only'], { cwd: REPO_ROOT, encoding: 'utf8', windowsHide: true })
  assert.equal(again.status, 1)
  assert.match(again.stderr, /不能同时使用/)
})
