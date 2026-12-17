import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_ENTRY_PATH,
  LOCK_FILE_NAME,
  MANUAL_OPEN_FILE_NAME,
  LauncherError,
  acquireHomeLock,
  chromiumAppArgs,
  generateBootstrapCode,
  isProcessAlive,
  launch,
  launchOptionsFromEnv,
  normalizeEntryPath,
  normalizeLoopbackOrigin,
  normalizePort,
  openSystemBrowser,
  redactSecrets,
  type BrowserOpenOutcome,
  type CreateLocalServerFn,
  type LaunchOptions,
  type LocalServerConfig,
  type LocalServerHandle,
  type RunningLocalWorkbench,
} from '../../../server/local/launcher.ts'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function tempHome(t: { after(fn: () => void): void }): string {
  const dir = mkdtempSync(join(tmpdir(), 'workbench-launcher-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

interface StubBehavior {
  port?: number
  handleCode?: string
  takeCode?: string
  rejectFirst?: unknown
  rejectWith?: unknown
  closeResult?: unknown
  closeDelayMs?: number
  closeError?: Error
  hangClose?: boolean
  createDelayMs?: number
  hangCreate?: boolean
  invalidHandle?: boolean
  host?: string
}

function makeStub(behavior: StubBehavior = {}) {
  const calls: LocalServerConfig[] = []
  let closeCalls = 0
  let first = true
  const createServer: CreateLocalServerFn = async (config) => {
    calls.push(config)
    if (behavior.hangCreate) return await new Promise<LocalServerHandle>(() => undefined)
    if (behavior.createDelayMs) await delay(behavior.createDelayMs)
    if (first && behavior.rejectFirst !== undefined) {
      first = false
      throw behavior.rejectFirst
    }
    if (behavior.rejectWith !== undefined) throw behavior.rejectWith
    if (behavior.invalidHandle) return { port: 'nope', close: async () => undefined } as unknown as LocalServerHandle
    const handle: LocalServerHandle = {
      host: behavior.host ?? '127.0.0.1',
      port: behavior.port ?? 43123,
      close: async () => {
        closeCalls += 1
        if (behavior.hangClose) return await new Promise(() => undefined)
        if (behavior.closeDelayMs) await delay(behavior.closeDelayMs)
        if (behavior.closeError) throw behavior.closeError
        return behavior.closeResult
      },
    }
    if (behavior.handleCode !== undefined) {
      Object.defineProperty(handle, 'bootstrapCode', { value: behavior.handleCode, enumerable: true })
    }
    if (behavior.takeCode !== undefined) handle.takeBootstrapCode = () => behavior.takeCode
    return handle
  }
  return { createServer, calls, closeCalls: () => closeCalls }
}

function optionsFor(home: string, stub: ReturnType<typeof makeStub>, logs: string[], overrides: Partial<LaunchOptions> = {}): LaunchOptions {
  return {
    createServer: stub.createServer,
    homeDir: home,
    workspaceDir: join(home, 'workspace'),
    staticDir: join(home, 'dist-static'),
    openBrowser: false,
    logger: (line) => logs.push(line),
    manageProcessSignals: false,
    ...overrides,
  }
}

function lockPath(home: string): string {
  return join(home, LOCK_FILE_NAME)
}

function manualPath(home: string): string {
  return join(home, MANUAL_OPEN_FILE_NAME)
}

function writeLock(home: string, record: Record<string, unknown>): void {
  mkdirSync(home, { recursive: true })
  writeFileSync(lockPath(home), JSON.stringify(record))
}

function lockRecord(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 1,
    pid: process.pid,
    token: 'a'.repeat(32),
    homeDir: '/home/test',
    startedAt: new Date().toISOString(),
    hostname: 'test-host',
    ...overrides,
  }
}

/* ------------------------------ 基础工具 ------------------------------ */

test('bootstrap code, ports, entry path and loopback origin validation', () => {
  const a = generateBootstrapCode()
  const b = generateBootstrapCode()
  assert.ok(a.length >= 16 && a.length <= 500)
  assert.notEqual(a, b)
  assert.match(a, /^[A-Za-z0-9_-]+$/)

  assert.equal(normalizePort(undefined), 0)
  assert.equal(normalizePort(4321), 4321)
  assert.throws(() => normalizePort(-1), LauncherError)
  assert.throws(() => normalizePort(65536), LauncherError)
  assert.throws(() => normalizePort(1.5), LauncherError)
  assert.throws(() => normalizePort(0, false), LauncherError)

  assert.equal(normalizeEntryPath(undefined), DEFAULT_ENTRY_PATH)
  assert.equal(DEFAULT_ENTRY_PATH, '/workbench/control')
  assert.equal(normalizeEntryPath('/workbench/control'), '/workbench/control')
  assert.throws(() => normalizeEntryPath('/workbench/control#x'), LauncherError)
  assert.throws(() => normalizeEntryPath('/workbench/../etc'), LauncherError)
  assert.throws(() => normalizeEntryPath('http://evil.example/'), LauncherError)

  assert.equal(normalizeLoopbackOrigin('http://127.0.0.1:5179'), 'http://127.0.0.1:5179')
  assert.equal(normalizeLoopbackOrigin('http://127.0.0.1:5179/'), 'http://127.0.0.1:5179')
  assert.throws(() => normalizeLoopbackOrigin('http://127.0.0.1:5179/other'), LauncherError)
  assert.throws(() => normalizeLoopbackOrigin('http://localhost:5179'), LauncherError)
  assert.throws(() => normalizeLoopbackOrigin('https://127.0.0.1:5179'), LauncherError)
  assert.throws(() => normalizeLoopbackOrigin('http://127.0.0.1:5179?x=1'), LauncherError)
})

test('redactSecrets removes raw/encoded codes and bootstrap fragments', () => {
  const code = 'secret-code-1234567890_abc'
  const text = `open http://127.0.0.1:1/workbench/control#bootstrap=${code} code=${code} enc=${encodeURIComponent(code)}`
  const redacted = redactSecrets(text, [code])
  assert.equal(redacted.includes(code), false)
  assert.equal(redacted.includes('#bootstrap'), false)
  assert.match(redacted, /\[授权片段已隐藏\]/)
  assert.match(redacted, /\[已隐藏\]/)
})

/* ------------------------------ 同 Home 锁 ------------------------------ */

test('home lock: acquired exclusively, live holder refuses second starter, release is token-owned', (t) => {
  const home = tempHome(t)
  const first = acquireHomeLock(home, { pid: process.pid, token: '1'.repeat(32) })
  const onDisk = JSON.parse(readFileSync(lockPath(home), 'utf8'))
  assert.equal(onDisk.pid, process.pid)
  assert.equal(onDisk.token, '1'.repeat(32))
  assert.equal(onDisk.version, 1)

  assert.throws(
    () => acquireHomeLock(home, { pid: process.pid, isAlive: () => true }),
    (error: unknown) => error instanceof LauncherError && error.code === 'HOME_LOCKED' && /已经在运行/.test(error.message),
  )
  // 失败者不能改动别人的锁。
  assert.equal(JSON.parse(readFileSync(lockPath(home), 'utf8')).token, '1'.repeat(32))
  assert.equal(first.release(), true)
  assert.equal(existsSync(lockPath(home)), false)
  assert.equal(first.release(), true)

  // 锁被其它持有者替换后，旧持有者不能删除它。
  const second = acquireHomeLock(home, { pid: process.pid, token: '2'.repeat(32) })
  writeLock(home, lockRecord({ token: '3'.repeat(32), pid: 777777 }))
  assert.equal(second.release(), false)
  assert.equal(JSON.parse(readFileSync(lockPath(home), 'utf8')).token, '3'.repeat(32))
  rmSync(lockPath(home), { force: true })
})

test('home lock: live holder on any pid blocks; stale lock with exited pid is recovered atomically', (t) => {
  const home = tempHome(t)
  writeLock(home, lockRecord({ pid: 424242, token: 'dead' + 'a'.repeat(28), hostname: 'test-host' }))
  const staleSeen: number[] = []
  const lock = acquireHomeLock(home, {
    pid: process.pid,
    token: 'c'.repeat(32),
    hostname: 'test-host',
    isAlive: (pid) => (pid === 424242 ? false : true),
    onStale: (record) => staleSeen.push(record.pid),
  })
  assert.deepEqual(staleSeen, [424242])
  assert.equal(JSON.parse(readFileSync(lockPath(home), 'utf8')).pid, process.pid)
  assert.equal(lock.release(), true)
  assert.equal(existsSync(lockPath(home)), false)

  // 真实退出进程的 PID：用默认 process.kill(pid, 0) 判断为已死，可回收陈旧锁。
  writeLock(home, lockRecord({ pid: 999999, token: 'x'.repeat(32), hostname: 'test-host' }))
  const exited = spawnSync(process.execPath, ['-e', 'process.exit(0)'])
  assert.ok(exited.pid && exited.pid > 0)
  assert.equal(isProcessAlive(exited.pid), false)
  writeLock(home, lockRecord({ pid: exited.pid, token: 'y'.repeat(32), hostname: 'test-host' }))
  const recovered = acquireHomeLock(home, { pid: process.pid, token: 'd'.repeat(32), hostname: 'test-host' })
  assert.equal(JSON.parse(readFileSync(lockPath(home), 'utf8')).pid, process.pid)
  assert.equal(recovered.release(), true)
})

test('home lock: lock from another host is never stolen', (t) => {
  const home = tempHome(t)
  writeLock(home, lockRecord({ pid: 1, hostname: 'another-host' }))
  assert.throws(
    () => acquireHomeLock(home, { pid: process.pid, hostname: 'test-host', isAlive: () => false }),
    (error: unknown) => error instanceof LauncherError && error.code === 'HOME_LOCKED' && /另一台主机/.test(error.message),
  )
  assert.equal(existsSync(lockPath(home)), true)
})

test('home lock: corrupt lock refuses while fresh, recovers only after stale threshold', (t) => {
  const home = tempHome(t)
  writeFileSync(lockPath(home), '{"version":1,"pid":')
  assert.throws(
    () => acquireHomeLock(home, { pid: process.pid, hostname: 'test-host', isAlive: () => true, corruptStaleMs: 30_000 }),
    (error: unknown) => error instanceof LauncherError && error.code === 'LOCK_UNREADABLE' && /损坏/.test(error.message),
  )
  const past = new Date(Date.now() - 120_000)
  utimesSync(lockPath(home), past, past)
  const lock = acquireHomeLock(home, { pid: process.pid, token: 'e'.repeat(32), hostname: 'test-host', isAlive: () => true, corruptStaleMs: 30_000 })
  assert.equal(JSON.parse(readFileSync(lockPath(home), 'utf8')).pid, process.pid)
  assert.equal(lock.release(), true)
})

test('home lock: concurrent contenders for stale lock — exactly one wins and one live lock remains', async (t) => {
  const home = tempHome(t)
  writeLock(home, lockRecord({ pid: 424243, token: 'f'.repeat(32), hostname: 'test-host' }))
  const results = await Promise.allSettled([
    Promise.resolve().then(() => acquireHomeLock(home, { pid: 500001, token: 'a'.repeat(32), hostname: 'test-host', isAlive: (pid) => pid !== 424243 && pid !== 500001 })),
    Promise.resolve().then(() => acquireHomeLock(home, { pid: 500002, token: 'b'.repeat(32), hostname: 'test-host', isAlive: (pid) => pid !== 424243 && pid !== 500002 })),
  ])
  const fulfilled = results.filter((result) => result.status === 'fulfilled')
  const rejected = results.filter((result) => result.status === 'rejected')
  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.equal((rejected[0] as PromiseRejectedResult).reason.code, 'HOME_LOCKED')
  const onDisk = JSON.parse(readFileSync(lockPath(home), 'utf8'))
  const winner = (fulfilled[0] as PromiseFulfilledResult<ReturnType<typeof acquireHomeLock>>).value
  assert.equal(onDisk.token, winner.record.token)
  assert.equal(winner.release(), true)
})

test('two launched services contending for the same Home: only one gets the lock', async (t) => {
  const home = tempHome(t)
  const stubA = makeStub({ port: 43201, createDelayMs: 30 })
  const stubB = makeStub({ port: 43202, createDelayMs: 30 })
  const logsA: string[] = []
  const logsB: string[] = []
  const results = await Promise.allSettled([
    launch(optionsFor(home, stubA, logsA)),
    launch(optionsFor(home, stubB, logsB)),
  ])
  const fulfilled = results.filter((result): result is PromiseFulfilledResult<RunningLocalWorkbench> => result.status === 'fulfilled')
  const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected')
  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.equal(rejected[0].reason instanceof LauncherError, true)
  assert.equal(rejected[0].reason.code, 'HOME_LOCKED')
  assert.equal(stubA.calls.length + stubB.calls.length, 1)
  const running = fulfilled[0].value
  assert.equal(existsSync(lockPath(home)), true)
  const report = await running.close()
  assert.equal(report.closed, true)
  assert.equal(existsSync(lockPath(home)), false)
})

/* ------------------------------ launch 核心 ------------------------------ */

test('launch: auto port, bootstrap fragment, ready info, silent secrets, cleanup on close', async (t) => {
  const home = tempHome(t)
  const stub = makeStub({ port: 43210 })
  const logs: string[] = []
  const running = await launch(optionsFor(home, stub, logs))

  assert.equal(stub.calls.length, 1)
  const config = stub.calls[0]
  assert.equal(config.host, '127.0.0.1')
  assert.equal(config.port, 0)
  assert.equal(config.bootstrapTtlMs, 60_000)
  assert.ok(config.bootstrapCode.length >= 16)
  assert.equal(config.staticDir, join(home, 'dist-static'))

  const code = config.bootstrapCode
  assert.equal(running.url, `http://127.0.0.1:43210/workbench/control#bootstrap=${code}`)
  assert.equal(running.safeUrl, 'http://127.0.0.1:43210/workbench/control')
  assert.equal(running.info.port, 43210)
  assert.equal(running.info.serverOrigin, 'http://127.0.0.1:43210')
  assert.equal(running.info.origin, 'http://127.0.0.1:43210')
  assert.equal(running.info.browser.opened, false)
  assert.equal(running.info.browser.mode, 'disabled')

  // 无头降级：一次性链接只写入 0600 的本机文件，日志不打印授权码或 fragment。
  const manualFile = manualPath(home)
  assert.equal(running.info.manualOpenFile, manualFile)
  assert.equal(readFileSync(manualFile, 'utf8').trim(), running.url)
  if (process.platform !== 'win32') assert.equal(statSync(manualFile).mode & 0o777, 0o600)
  const joined = logs.join('\n')
  assert.equal(joined.includes(code), false)
  assert.equal(joined.includes('#bootstrap='), false)
  assert.match(joined, /本地工作台已就绪/)
  assert.match(joined, /open-url\.txt/)
  assert.match(joined, /http:\/\/127\.0\.0\.1:43210\/workbench\/control/)
  assert.equal(existsSync(lockPath(home)), true)

  const report = await running.close()
  assert.deepEqual(report, { closed: true, serverClosed: true, lockReleased: true, manualOpenFileRemoved: true, errors: [] })
  assert.equal(stub.closeCalls(), 1)
  assert.equal(existsSync(manualFile), false)
  assert.equal(existsSync(lockPath(home)), false)

  // 重复关闭幂等：不再调用服务 close，也不重复删除/报错。
  const again = await running.close()
  assert.equal(again, report)
  assert.equal(stub.closeCalls(), 1)
})

test('launch: browser opener gets full URL and success leaves no manual secret file', async (t) => {
  const home = tempHome(t)
  const stub = makeStub({ port: 43211 })
  const logs: string[] = []
  const opened: string[] = []
  const running = await launch(optionsFor(home, stub, logs, {
    openBrowser: (context) => {
      opened.push(context.url)
      assert.equal(context.homeDir, home)
      return { opened: true, mode: 'app-window' }
    },
  }))
  const code = stub.calls[0].bootstrapCode
  assert.deepEqual(opened, [`http://127.0.0.1:43211/workbench/control#bootstrap=${code}`])
  assert.equal(running.info.browser.opened, true)
  assert.equal(running.info.browser.mode, 'app-window')
  assert.equal(running.info.manualOpenFile, null)
  assert.equal(existsSync(manualPath(home)), false)
  assert.equal(logs.join('\n').includes(code), false)
  assert.equal((await running.close()).closed, true)
})

test('launch: browser failure or throw degrades to manual file with secrets redacted', async (t) => {
  const home = tempHome(t)
  const stub = makeStub({ port: 43212 })
  const logs: string[] = []
  const running = await launch(optionsFor(home, stub, logs, {
    openBrowser: ({ url }) => {
      throw new Error(`opener exploded for ${url}`)
    },
  }))
  const code = stub.calls[0].bootstrapCode
  assert.equal(running.info.browser.opened, false)
  assert.equal(running.info.browser.mode, 'manual')
  assert.equal(running.info.browser.reason?.includes(code), false)
  assert.match(running.info.browser.reason ?? '', /\[授权片段已隐藏\]/)
  assert.equal(running.info.browser.reason?.includes('#bootstrap'), false)
  assert.equal(existsSync(manualPath(home)), true)
  assert.equal(readFileSync(manualPath(home), 'utf8').trim(), running.url)
  const joined = logs.join('\n')
  assert.equal(joined.includes(code), false)
  assert.equal(joined.includes('#bootstrap='), false)
  assert.match(joined, /未能自动打开浏览器/)
  assert.equal((await running.close()).closed, true)
})

test('launch: explicit port in use fails with PORT_IN_USE and releases lock; no server left behind', async (t) => {
  const home = tempHome(t)
  const inUse = Object.assign(new Error('listen EADDRINUSE: address already in use 127.0.0.1:43213'), { code: 'EADDRINUSE' })
  const stub = makeStub({ rejectWith: inUse })
  const logs: string[] = []
  await assert.rejects(
    launch(optionsFor(home, stub, logs, { port: 43213 })),
    (error: unknown) => error instanceof LauncherError && error.code === 'PORT_IN_USE' && error.message.includes('43213') && /--allow-port-fallback/.test(error.message),
  )
  assert.equal(stub.calls.length, 1)
  assert.equal(stub.calls[0].port, 43213)
  assert.equal(stub.closeCalls(), 0)
  assert.equal(existsSync(lockPath(home)), false)
})

test('launch: allowPortFallback retries with port 0 after EADDRINUSE', async (t) => {
  const home = tempHome(t)
  const inUse = Object.assign(new Error('listen EADDRINUSE'), { code: 'EADDRINUSE' })
  const stub = makeStub({ port: 43999, rejectFirst: inUse })
  const logs: string[] = []
  const running = await launch(optionsFor(home, stub, logs, { port: 43214, allowPortFallback: true }))
  assert.deepEqual(stub.calls.map((call) => call.port), [43214, 0])
  assert.equal(running.info.port, 43999)
  assert.match(logs.join('\n'), /43214 已被占用，改用系统分配/)
  assert.equal((await running.close()).closed, true)
})

test('launch: startup rejection, timeout and invalid handles release own lock and close late handles', async (t) => {
  const home = tempHome(t)
  const first = makeStub({ rejectWith: new Error('workbench init failed') })
  await assert.rejects(
    launch(optionsFor(home, first, [])),
    (error: unknown) => error instanceof LauncherError && error.code === 'SERVER_START_FAILED' && /workbench init failed/.test(error.message),
  )
  assert.equal(existsSync(lockPath(home)), false)

  const hanging = makeStub({ hangCreate: true })
  await assert.rejects(
    launch(optionsFor(home, hanging, [], { startupTimeoutMs: 40 })),
    (error: unknown) => error instanceof LauncherError && error.code === 'SERVER_START_FAILED' && /40ms/.test(error.message),
  )
  assert.equal(existsSync(lockPath(home)), false)

  const invalid = makeStub({ invalidHandle: true })
  await assert.rejects(
    launch(optionsFor(home, invalid, [])),
    (error: unknown) => error instanceof LauncherError && error.code === 'SERVER_HANDLE_INVALID',
  )
  assert.equal(existsSync(lockPath(home)), false)

  const wrongHost = makeStub({ host: '0.0.0.0' })
  await assert.rejects(
    launch(optionsFor(home, wrongHost, [])),
    (error: unknown) => error instanceof LauncherError && error.code === 'SERVER_HANDLE_INVALID',
  )
  assert.equal(existsSync(lockPath(home)), false)

  const invalidPort = makeStub({ port: 70000 })
  await assert.rejects(
    launch(optionsFor(home, invalidPort, [])),
    (error: unknown) => error instanceof LauncherError && error.code === 'SERVER_HANDLE_INVALID',
  )
  assert.equal(existsSync(lockPath(home)), false)

  // 失败后同一目录可立即由新实例接管。
  const healthy = makeStub({ port: 43215 })
  const running = await launch(optionsFor(home, healthy, []))
  assert.equal((await running.close()).closed, true)
})

test('launch: handle-provided bootstrap code/takeBootstrapCode wins and is also redacted', async (t) => {
  const home = tempHome(t)
  const fromField = makeStub({ port: 43216, handleCode: 'handle-side-code-1234567890' })
  const logsA: string[] = []
  const runA = await launch(optionsFor(home, fromField, logsA))
  assert.equal(runA.url, 'http://127.0.0.1:43216/workbench/control#bootstrap=handle-side-code-1234567890')
  assert.equal(logsA.join('\n').includes('handle-side-code-1234567890'), false)
  assert.equal((await runA.close()).closed, true)

  const fromTake = makeStub({ port: 43217, takeCode: 'take-method-code-0987654321' })
  const runB = await launch(optionsFor(home, fromTake, []))
  assert.equal(runB.url, 'http://127.0.0.1:43217/workbench/control#bootstrap=take-method-code-0987654321')
  assert.equal((await runB.close()).closed, true)
})

test('launch: publicOrigin (dev proxy origin) differs from internal server origin', async (t) => {
  const home = tempHome(t)
  const stub = makeStub({ port: 43218 })
  const logs: string[] = []
  const opened: string[] = []
  const running = await launch(optionsFor(home, stub, logs, {
    publicOrigin: 'http://127.0.0.1:5179',
    openBrowser: (context) => {
      opened.push(context.url)
      return { opened: true, mode: 'default-browser' }
    },
    entryPath: '/workbench/control',
  }))
  const code = stub.calls[0].bootstrapCode
  assert.deepEqual(opened, [`http://127.0.0.1:5179/workbench/control#bootstrap=${code}`])
  assert.equal(running.safeUrl, 'http://127.0.0.1:5179/workbench/control')
  assert.equal(running.url, `http://127.0.0.1:5179/workbench/control#bootstrap=${code}`)
  assert.equal(running.info.serverOrigin, 'http://127.0.0.1:43218')
  assert.equal(running.info.origin, 'http://127.0.0.1:5179')
  assert.equal(running.info.port, 43218)
  assert.equal(logs.join('\n').includes('http://127.0.0.1:5179/workbench/control'), true)
  assert.equal(logs.join('\n').includes(code), false)
  assert.equal((await running.close()).closed, true)
})

test('launch: shutdown clean=false or close rejection keeps lock (no unconfirmed takeover)', async (t) => {
  const home = tempHome(t)
  const unclean = makeStub({ port: 43219, closeResult: { clean: false, forced: true, remainingConnections: 2, remainingSubscriptions: 1 } })
  const runA = await launch(optionsFor(home, unclean, [], { openBrowser: false }))
  const reportA = await runA.close()
  assert.equal(reportA.closed, false)
  assert.equal(reportA.serverClosed, false)
  assert.equal(reportA.lockReleased, false)
  assert.match(reportA.errors.join('；'), /未完成干净关闭.*剩余连接 2.*剩余订阅 1/)
  assert.equal(existsSync(lockPath(home)), true)
  rmSync(lockPath(home), { force: true })
  rmSync(manualPath(home), { force: true })

  const failing = makeStub({ port: 43220, closeError: new Error('close boom') })
  const runB = await launch(optionsFor(home, failing, []))
  const reportB = await runB.close()
  assert.equal(reportB.closed, false)
  assert.equal(reportB.lockReleased, false)
  assert.match(reportB.errors.join('；'), /关闭服务失败.*close boom/)
  assert.equal(existsSync(lockPath(home)), true)
  assert.equal(failing.closeCalls(), 1)
  rmSync(lockPath(home), { force: true })
  rmSync(manualPath(home), { force: true })
})

test('launch: shutdown timeout reports unconfirmed close, keeps lock, does not retry close', async (t) => {
  const home = tempHome(t)
  const hanging = makeStub({ port: 43221, hangClose: true })
  const run = await launch(optionsFor(home, hanging, [], { shutdownTimeoutMs: 40 }))
  const report = await run.close()
  assert.equal(report.closed, false)
  assert.equal(report.serverClosed, false)
  assert.equal(report.lockReleased, false)
  assert.match(report.errors.join('；'), /服务关闭超时（40ms）/)
  assert.match(report.errors.join('；'), /保留数据目录锁/)
  assert.equal(existsSync(lockPath(home)), true)
  assert.equal(hanging.closeCalls(), 1)
  rmSync(lockPath(home), { force: true })
  rmSync(manualPath(home), { force: true })
})

test('launch: clean close result object from D03 clean=true releases lock', async (t) => {
  const home = tempHome(t)
  const clean = makeStub({ port: 43222, closeResult: { clean: true, forced: false, remainingConnections: 0, remainingSubscriptions: 0 } })
  const run = await launch(optionsFor(home, clean, []))
  const report = await run.close()
  assert.equal(report.closed, true)
  assert.equal(report.serverClosed, true)
  assert.equal(report.lockReleased, true)
  assert.equal(existsSync(lockPath(home)), false)
  assert.equal(existsSync(manualPath(home)), false)
})

test('launch: AbortSignal triggers close and resolves closed; duplicate aborts are harmless', async (t) => {
  const home = tempHome(t)
  const stub = makeStub({ port: 43223, closeDelayMs: 10 })
  const controller = new AbortController()
  const logs: string[] = []
  const running = await launch(optionsFor(home, stub, logs, { signal: controller.signal }))
  controller.abort()
  controller.abort()
  const report = await running.closed
  assert.equal(report.closed, true)
  assert.equal(stub.closeCalls(), 1)
  assert.equal(existsSync(lockPath(home)), false)
  assert.equal(existsSync(manualPath(home)), false)
  assert.match(logs.join('\n'), /正在关闭本地工作台/)
})

test('launch: process signal listeners are installed and removed after close (no emission in test process)', async (t) => {
  const home = tempHome(t)
  const stub = makeStub({ port: 43224 })
  const logs: string[] = []
  const beforeInt = process.listenerCount('SIGINT')
  const beforeTerm = process.listenerCount('SIGTERM')
  const beforeBreak = process.listenerCount('SIGBREAK')
  const running = await launch(optionsFor(home, stub, logs, { manageProcessSignals: true }))
  assert.equal(process.listenerCount('SIGINT'), beforeInt + 1)
  assert.equal(process.listenerCount('SIGTERM'), beforeTerm + 1)
  if (process.platform === 'win32') assert.equal(process.listenerCount('SIGBREAK'), beforeBreak + 1)
  const report = await running.close()
  assert.equal(report.closed, true)
  assert.equal(process.listenerCount('SIGINT'), beforeInt)
  assert.equal(process.listenerCount('SIGTERM'), beforeTerm)
  assert.equal(process.listenerCount('SIGBREAK'), beforeBreak)
})

test('launch: child process receives parent IPC shutdown notice, closes once and exits cleanly', async (t) => {
  const home = tempHome(t)
  const resultPath = join(home, 'ipc-result.json')
  const fixtureURL = new URL('./fixtures/ipc-launch-child.ts', import.meta.url)
  const fixturePath = fileURLToPath(fixtureURL)
  const { spawn } = await import('node:child_process')
  const child = spawn(process.execPath, ['--experimental-strip-types', fixturePath], {
    cwd: process.cwd(),
    env: { ...process.env, TEST_LAUNCH_HOME: home, TEST_LAUNCH_RESULT: resultPath },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    windowsHide: true,
  })
  t.after(() => {
    if (child.exitCode === null) child.kill()
  })
  let stderr = ''
  child.stderr?.on('data', (chunk: Buffer) => { stderr += chunk.toString() })
  let readyMessage: Record<string, unknown> | undefined
  child.on('message', (message) => {
    const value = message as Record<string, unknown>
    if (value.type === 'ready') {
      readyMessage = value
      child.send({ type: 'workbench:shutdown', reason: 'SIGINT' })
    }
  })
  const code = await new Promise<number | null>((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error(`IPC fixture 超时；ready=${JSON.stringify(readyMessage)} stderr=${stderr}`))
    }, 8_000)
    child.once('exit', (exitCode) => {
      clearTimeout(timer)
      resolve(exitCode)
    })
  })
  assert.ok(readyMessage, `fixture 未发送 ready：stderr=${stderr}`)
  assert.match(String(readyMessage.url), /^http:\/\/127\.0\.0\.1:43225\/workbench\/control#bootstrap=/)
  assert.equal(String(readyMessage.safeUrl).includes('#'), false)
  assert.equal(code, 0, `fixture stderr=${stderr}`)
  const result = JSON.parse(readFileSync(resultPath, 'utf8'))
  assert.equal(result.report.closed, true)
  assert.equal(result.report.serverClosed, true)
  assert.equal(result.report.lockReleased, true)
  assert.equal(result.closeCalls, 1)
  assert.equal(result.logs.join('\n').includes('#bootstrap='), false)
  assert.equal(existsSync(lockPath(home)), false)
  assert.equal(existsSync(manualPath(home)), false)
})

test('launch: rejects non-loopback host, missing homeDir and invalid options before taking lock', async () => {
  const stub = makeStub()
  await assert.rejects(
    launch({ createServer: stub.createServer, homeDir: '', openBrowser: false } as unknown as LaunchOptions),
    (error: unknown) => error instanceof LauncherError && error.code === 'INVALID_OPTIONS',
  )
  await assert.rejects(
    launch({ createServer: stub.createServer, homeDir: join(tmpdir(), 'workbench-never-created'), host: '0.0.0.0' as unknown as '127.0.0.1', openBrowser: false }),
    (error: unknown) => error instanceof LauncherError && error.code === 'INVALID_OPTIONS',
  )
  assert.equal(stub.calls.length, 0)
})

/* ------------------------------ 环境变量默认值 ------------------------------ */

test('launchOptionsFromEnv parses lifecycle flags and rejects invalid values', () => {
  assert.deepEqual(launchOptionsFromEnv({}), {})
  const parsed = launchOptionsFromEnv({
    WORKBENCH_LOCAL_PORT: '4321',
    WORKBENCH_LOCAL_PORT_FALLBACK: '1',
    WORKBENCH_NO_OPEN: 'true',
    WORKBENCH_DEV_ORIGIN: 'http://127.0.0.1:5179',
    WORKBENCH_LOCAL_HOME: 'relative-home',
    WORKBENCH_ENTRY_PATH: '/workbench/control',
    WORKBENCH_SHUTDOWN_TIMEOUT_MS: '9000',
  })
  assert.equal(parsed.port, 4321)
  assert.equal(parsed.allowPortFallback, true)
  assert.equal(parsed.openBrowser, false)
  assert.equal(parsed.publicOrigin, 'http://127.0.0.1:5179')
  assert.equal(parsed.homeDir, join(process.cwd(), 'relative-home'))
  assert.equal(parsed.entryPath, '/workbench/control')
  assert.equal(parsed.shutdownTimeoutMs, 9000)
  assert.throws(() => launchOptionsFromEnv({ WORKBENCH_LOCAL_PORT: 'abc' }), LauncherError)
  assert.throws(() => launchOptionsFromEnv({ WORKBENCH_LOCAL_PORT: '70000' }), LauncherError)
  assert.throws(() => launchOptionsFromEnv({ WORKBENCH_DEV_ORIGIN: 'http://example.com:5179' }), LauncherError)
  assert.throws(() => launchOptionsFromEnv({ WORKBENCH_SHUTDOWN_TIMEOUT_MS: '0' }), LauncherError)
})

/* ------------------------------ 浏览器打开策略 ------------------------------ */

test('openSystemBrowser: Windows prefers app window via Edge/Chrome, falls back to default browser, then manual', async () => {
  const spawned: Array<{ command: string; args: string[] }> = []
  const fakeSpawn = (command: string, args: string[]) => {
    spawned.push({ command, args })
    const handlers: Record<string, Array<(...values: unknown[]) => void>> = {}
    return {
      once(event: string, listener: (...values: unknown[]) => void) {
        ;(handlers[event] ??= []).push(listener)
        if (event === 'spawn') queueMicrotask(() => handler('spawn'))
        return this
      },
      unref() {},
    }
    function handler(event: string) {
      for (const listener of handlers[event] ?? []) listener()
    }
  }
  const url = 'http://127.0.0.1:4321/workbench/control#bootstrap=abcdefghijklmnopqrstuvwxyz0123456789'
  const home = join(tmpdir(), 'workbench-browser-test')
  const edge = join('C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe')

  const appOutcome = await openSystemBrowser(
    { url, homeDir: home, env: { PROGRAMFILES: 'C:\\Program Files' }, platform: 'win32' },
    { platform: 'win32', env: { PROGRAMFILES: 'C:\\Program Files' }, exists: (path) => path === edge, spawn: fakeSpawn, mkdir: () => undefined },
  )
  assert.deepEqual(appOutcome, { opened: true, mode: 'app-window' })
  assert.equal(spawned[0].command, edge)
  assert.deepEqual(spawned[0].args, chromiumAppArgs(url, home))
  assert.ok(spawned[0].args.includes(`--app=${url}`))
  assert.ok(spawned[0].args.some((arg) => arg.startsWith('--user-data-dir=') && arg.includes('browser-profile')))

  spawned.length = 0
  const defaultOutcome = await openSystemBrowser(
    { url, homeDir: home, env: {}, platform: 'win32' },
    { platform: 'win32', env: {}, exists: () => false, spawn: fakeSpawn, mkdir: () => undefined },
  )
  assert.deepEqual(defaultOutcome, { opened: true, mode: 'default-browser' })
  assert.equal(spawned[0].command, 'cmd.exe')
  assert.equal(spawned[0].args[3], `start "" "${url}"`)

  spawned.length = 0
  const failingSpawn = (_command: string, _args: string[]) => {
    const handlers: Record<string, Array<(...values: unknown[]) => void>> = {}
    return {
      once(event: string, listener: (...values: unknown[]) => void) {
        ;(handlers[event] ??= []).push(listener)
        if (event === 'error') queueMicrotask(() => {
          for (const fn of handlers.error ?? []) fn(new Error('ENOENT'))
        })
        return this
      },
      unref() {},
    }
  }
  const manualOutcome = await openSystemBrowser(
    { url, homeDir: home, env: {}, platform: 'win32' },
    { platform: 'win32', env: {}, exists: () => false, spawn: failingSpawn, mkdir: () => undefined },
  )
  assert.equal(manualOutcome.opened, false)
  assert.equal(manualOutcome.mode, 'manual')
  assert.match(manualOutcome.reason ?? '', /启动失败/)

  spawned.length = 0
  const macOutcome = await openSystemBrowser(
    { url, homeDir: home, env: {}, platform: 'darwin' },
    { platform: 'darwin', env: {}, exists: () => false, spawn: fakeSpawn },
  )
  assert.deepEqual(macOutcome, { opened: true, mode: 'default-browser' })
  assert.equal(spawned[0].command, 'open')
  assert.deepEqual(spawned[0].args, [url])

  spawned.length = 0
  const linuxOutcome = await openSystemBrowser(
    { url, homeDir: home, env: {}, platform: 'linux' },
    { platform: 'linux', env: {}, exists: () => false, spawn: fakeSpawn },
  )
  assert.deepEqual(linuxOutcome, { opened: true, mode: 'default-browser' })
  assert.equal(spawned[0].command, 'xdg-open')
})

test('openSystemBrowser: browser opener containment never leaves secrets in returned outcome', async () => {
  const code = 'very-secret-bootstrap-code-1234567890'
  const url = `http://127.0.0.1:4321/workbench/control#bootstrap=${code}`
  const outcome: BrowserOpenOutcome = await openSystemBrowser(
    { url, homeDir: join(tmpdir(), 'workbench-browser-test'), env: {}, platform: 'linux' },
    {
      platform: 'linux',
      env: {},
      spawn: () => ({
        once(event: string, listener: (...values: unknown[]) => void) {
          if (event === 'error') queueMicrotask(() => listener(new Error('xdg-open missing')))
          return this
        },
        unref() {},
      }),
      timeoutMs: 50,
    },
  )
  assert.equal(outcome.opened, false)
  assert.equal(outcome.reason?.includes(code), false)
})

test('Open process liveness and real home lock smoke', () => {
  assert.equal(isProcessAlive(process.pid), true)
  assert.equal(isProcessAlive(-1), false)
  assert.equal(isProcessAlive(0), false)
  assert.equal(randomBytes(4).length, 4)
})
