/**
 * P1.1 显式集成测试：真实启动项目内官方 @deepseek-ai/dsh 0.4.0-alpha.1 Web。
 * 运行：
 *   node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/native/official-host.integration.ts
 * 全部临时数据只创建在 .verify/p1-native/integration-* 下，结束即删除；不调用模型、不读取真实用户 .dsh。
 */
import assert from 'node:assert/strict'
import { existsSync, linkSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { OfficialHostError, startOfficialHost, type OfficialHost } from '../../../server/native/index.ts'

const repoRoot = resolve(process.cwd())
const runRoot = resolve(repoRoot, '.verify', 'p1-native', `integration-${process.pid}-${randomUUID().slice(0, 8)}`)
const fixtures = resolve(repoRoot, 'tests/local/native/fixtures')
const overlayPatch = join(fixtures, 'overlay-probe.patch.yml')
const onboardingPatch = join(fixtures, 'onboarding-suppress.patch.yml')
const brokenPatch = join(fixtures, 'broken.patch.yml')
const nodeExecutable = join(repoRoot, process.platform === 'win32' ? 'node_modules/node/bin/node.exe' : 'node_modules/node/bin/node')
const lockFileName = '.no996-native-host.lock'

mkdirSync(runRoot, { recursive: true })
process.on('exit', () => {
  try {
    rmSync(runRoot, { recursive: true, force: true })
  } catch {
    // best effort for its own temp root only
  }
})

function rootsFor(name: string): { dshHome: string; workspaceDir: string } {
  const root = join(runRoot, name)
  return { dshHome: join(root, 'dsh-home'), workspaceDir: join(root, 'workspace') }
}

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function samePath(a: string, b: string): boolean {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

async function exchangeLoginForRoot(origin: string, loginUrl: string): Promise<{ loginStatus: number; cookie: boolean; rootStatus: number; body: string }> {
  const login = await fetch(loginUrl, { redirect: 'manual' })
  const setCookie = login.headers.get('set-cookie') ?? ''
  const cookie = setCookie.split(';')[0]
  const root = await fetch(origin + '/', { headers: { cookie }, redirect: 'manual' })
  const body = await root.text()
  return { loginStatus: login.status, cookie: cookie.startsWith('dsh-auth-') && cookie.includes('='), rootStatus: root.status, body }
}

async function expectAsyncHostError(promise: Promise<unknown>, code: string): Promise<OfficialHostError> {
  let captured: unknown
  await assert.rejects(promise, (error: unknown) => {
    captured = error
    return true
  })
  assert.ok(captured instanceof OfficialHostError, `expected OfficialHostError, got ${String(captured)}`)
  assert.equal(captured.code, code)
  return captured
}

test('cold start on empty DSH_HOME: auto profile, overlays, auth exchange, redaction, stop', async () => {
  const { dshHome, workspaceDir } = rootsFor('cold-start')
  assert.equal(existsSync(dshHome), false, 'dshHome must start absent/empty')
  assert.equal(existsSync(workspaceDir), false, 'workspaceDir must start absent')
  const callbackEntries: string[] = []
  const host = await startOfficialHost({
    repoRoot,
    dshHome,
    workspaceDir,
    // Deliberately pass a relative patch and an absolute patch: both must reach CLI as absolute paths.
    patches: [onboardingPatch, 'tests/local/native/fixtures/overlay-probe.patch.yml'],
    onLog: (entry) => { callbackEntries.push(entry.line) },
  })
  try {
    assert.equal(host.version, '0.4.0-alpha.1')
    assert.equal(host.host, '127.0.0.1')
    assert.match(host.origin, /^http:\/\/127\.0\.0\.1:\d+$/)
    assert.ok(host.port > 0 && host.port <= 65535)
    assert.ok(Number.isInteger(host.pid) && host.pid > 0)
    assert.ok(new URL(host.loginUrl).origin === host.origin)
    assert.ok(new URL(host.loginUrl).searchParams.has('token'))
    assert.equal(host.origin.includes('token'), false)
    assert.equal(host.origin.includes('@'), false)
    assert.equal(host.stopped, false)
    assert.equal(host.exited, false)

    // Credential never leaks via serialization, handles, callback, getLogs, or error summaries.
    const token = new URL(host.loginUrl).searchParams.get('token') ?? ''
    const encodedToken = /[?&]token=([^&#]*)/u.exec(host.loginUrl)?.[1] ?? ''
    assert.ok(token.length >= 16)
    const logs = host.getLogs()
    const logText = logs.map((entry) => entry.line).join('\n')
    assert.equal(logText.includes(token), false)
    assert.equal(logText.includes(encodedToken), false)
    assert.equal(logText.includes(host.loginUrl), false)
    assert.equal(logText.includes('loginUrl'), false)
    assert.ok(logText.includes(`dsh web: ${host.origin}/?token=[REDACTED]`), 'redacted startup line must be present')
    assert.equal(callbackEntries.join('\n').includes(token), false)
    assert.equal(callbackEntries.join('\n').includes(encodedToken), false)
    const serialized = JSON.stringify(host)
    assert.equal(serialized.includes(token), false)
    assert.equal(serialized.includes('loginUrl'), false)
    assert.equal(serialized.includes('token'), false)
    assert.ok(serialized.includes(host.origin))
    assert.equal(String(host).includes(token), false)
    assert.equal(Object.keys(host).includes('loginUrl'), false)
    assert.equal(host.toJSON().origin, host.origin)

    // Project-local overlay plugin resolved by official loader; child cwd is workspaceDir.
    const overlayLine = logs.find((entry) => entry.line.includes('p1-native-overlay: loaded p1-native-probe-ok'))
    assert.ok(overlayLine, 'project-local overlay plugin marker must appear in stdout logs')
    const marker = /cwd=(.+)$/u.exec(overlayLine.line)?.[1] ?? ''
    assert.ok(samePath(marker, workspaceDir), 'child process cwd must be workspaceDir')

    // Empty DSH_HOME was auto-initialized with the shipped web profile by the official CLI.
    const profileDir = join(dshHome, 'profiles', 'web')
    assert.ok(existsSync(join(profileDir, 'cordis.patch.yml')), 'web profile patch file must be auto-created')
    const profileManifest = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8')) as { dsh?: { profile?: { bundles?: string[] } } }
    const bundles = profileManifest.dsh?.profile?.bundles ?? []
    assert.ok(bundles.includes('@deepseek-ai/dsh-base'))
    assert.ok(bundles.includes('@deepseek-ai/dsh-web-app'))
    assert.ok(existsSync(join(dshHome, 'storages', 'workspace.json')), 'official workspace storage must be initialized in the isolated home')
    assert.ok(existsSync(join(dshHome, lockFileName)), 'own lock file exists while running')

    // Auth exchange: login URL -> 303 + cookie; cookie -> index 200; no cookie -> 401; protected /api also 401.
    const exchange = await exchangeLoginForRoot(host.origin, host.loginUrl)
    assert.equal(exchange.loginStatus, 303)
    assert.equal(exchange.cookie, true)
    assert.equal(exchange.rootStatus, 200)
    assert.ok(exchange.body.length > 10_000)
    assert.ok(exchange.body.includes('id="root"') || exchange.body.includes("id='root'"))
    const noCookie = await fetch(host.origin + '/', { redirect: 'manual' })
    assert.equal(noCookie.status, 401)
    const apiNoCookie = await fetch(host.origin + '/api/__p1_native_probe__', { redirect: 'manual' })
    assert.equal(apiNoCookie.status, 401)
    const loginAgain = await fetch(host.loginUrl, { redirect: 'manual' })
    const freshCookie = (loginAgain.headers.get('set-cookie') ?? '').split(';')[0]
    const apiWithCookie = await fetch(host.origin + '/api/__p1_native_probe__', { headers: { cookie: freshCookie }, redirect: 'manual' })
    assert.equal(apiWithCookie.status, 404, 'authenticated request reaches the API router')

    const pid = host.pid
    const stopResult = await host.stop({ graceMs: 2000 })
    assert.equal(stopResult.stopped, true)
    assert.equal(stopResult.alreadyExited, false)
    assert.equal(stopResult.elapsedMs >= 0, true)
    assert.equal(isPidAlive(pid), false, 'child pid must be gone after stop')
    assert.equal(existsSync(join(dshHome, lockFileName)), false, 'lock must be released after stop')
    await assert.rejects(fetch(host.origin + '/', { redirect: 'manual' }))
    assert.equal(host.stopped, true)
    assert.equal(host.exited, true)
    assert.ok(host.exitInfo !== null)
    const waitInfo = await host.waitForExit(1000)
    assert.deepEqual(waitInfo, host.exitInfo)
    const secondStop = await host.stop()
    assert.equal(secondStop.stopped, true)
    assert.equal(secondStop.alreadyExited, true)
    assert.equal(secondStop.exitCode, host.exitInfo?.code ?? null)
  } finally {
    if (!host.exited) await host.stop({ graceMs: 2000 })
  }
})

test('same DSH_HOME rejects a second live instance without disturbing the first, then allows restart after stop', async () => {
  const { dshHome, workspaceDir } = rootsFor('same-home')
  const secondWorkspace = join(runRoot, 'same-home', 'workspace-2')
  const host = await startOfficialHost({ repoRoot, dshHome, workspaceDir })
  let restarted: OfficialHost | null = null
  try {
    const conflict = await expectAsyncHostError(startOfficialHost({ repoRoot, dshHome, workspaceDir: secondWorkspace }), 'DSH_HOME_IN_USE')
    // The lock records the live launcher (this process), not the child pid.
    assert.equal(conflict.details.pid, process.pid)
    assert.equal(existsSync(secondWorkspace), false, 'rejected instance must not create its workspace')
    assert.equal(host.exited, false)
    const exchange = await exchangeLoginForRoot(host.origin, host.loginUrl)
    assert.equal(exchange.rootStatus, 200)
    const overlay = await host.stop({ graceMs: 2000 })
    assert.equal(overlay.stopped, true)
    assert.equal(existsSync(join(dshHome, lockFileName)), false)

    // Restart on the already-initialized isolated HOME after the lock was released.
    restarted = await startOfficialHost({ repoRoot, dshHome, workspaceDir: secondWorkspace })
    assert.notEqual(restarted.pid, host.pid)
    const restartedExchange = await exchangeLoginForRoot(restarted.origin, restarted.loginUrl)
    assert.equal(restartedExchange.rootStatus, 200)
  } finally {
    if (!host.exited) await host.stop({ graceMs: 2000 })
    if (restarted !== null && !restarted.exited) await restarted.stop({ graceMs: 2000 })
  }
})

test('two instances with separate exclusive homes run concurrently; listener is loopback-only', async () => {
  const a = rootsFor('parallel-a')
  const b = rootsFor('parallel-b')
  const [hostA, hostB] = await Promise.all([
    startOfficialHost({ repoRoot, ...a }),
    startOfficialHost({
      repoRoot,
      ...b,
      maxLogLines: 1,
      // A throwing consumer callback must not crash or destabilize the host.
      onLog: () => { throw new Error('listener failure should be isolated') },
    }),
  ])
  try {
    assert.equal(hostA.origin === hostB.origin, false)
    assert.equal(hostA.port === hostB.port, false)
    assert.notEqual(hostA.pid, hostB.pid)
    assert.ok(hostB.getLogs().length <= 1, 'maxLogLines bounds the in-memory log buffer')
    const [ea, eb] = await Promise.all([
      exchangeLoginForRoot(hostA.origin, hostA.loginUrl),
      exchangeLoginForRoot(hostB.origin, hostB.loginUrl),
    ])
    assert.equal(ea.rootStatus, 200)
    assert.equal(eb.rootStatus, 200)
    const [sa, sb] = await Promise.all([hostA.stop({ graceMs: 2000 }), hostB.stop({ graceMs: 2000 })])
    assert.equal(sa.stopped, true)
    assert.equal(sb.stopped, true)
    assert.equal(isPidAlive(hostA.pid), false)
    assert.equal(isPidAlive(hostB.pid), false)
    assert.equal(existsSync(join(a.dshHome, lockFileName)), false)
    assert.equal(existsSync(join(b.dshHome, lockFileName)), false)
  } finally {
    await Promise.all([hostA, hostB].map(async (host) => { if (!host.exited) await host.stop({ graceMs: 2000 }) }))
  }
})

test('startup timeout returns structured error, reaps the child and releases the lock', async () => {
  const { dshHome, workspaceDir } = rootsFor('timeout')
  // Use the real CLI with an impossibly short budget; it must be terminated, never left running.
  const error = await expectAsyncHostError(startOfficialHost({
    repoRoot,
    dshHome,
    workspaceDir,
    startupTimeoutMs: 120,
    stopTimeoutMs: 4000,
  }), 'STARTUP_TIMEOUT')
  assert.equal(typeof error.details.pid, 'number')
  if (typeof error.details.pid === 'number') assert.equal(isPidAlive(error.details.pid), false, 'timed-out child must be reaped')
  assert.equal(existsSync(join(dshHome, lockFileName)), false, 'timed-out start must release the lock')
  assert.ok(Array.isArray(error.details.logs))
  assert.equal(error.details.cleanupError, undefined)
  assert.equal(JSON.stringify(error).includes('token='), false)
})

test('broken overlay exits before announcing a URL and reports EARLY_EXIT with redacted diagnostics', async () => {
  const { dshHome, workspaceDir } = rootsFor('early-exit')
  const error = await expectAsyncHostError(startOfficialHost({
    repoRoot,
    dshHome,
    workspaceDir,
    patches: [brokenPatch],
    startupTimeoutMs: 30_000,
  }), 'EARLY_EXIT')
  assert.notEqual(error.details.exitCode, 0)
  assert.ok(typeof error.details.exitCode === 'number' || error.details.exitCode === null)
  if (typeof error.details.pid === 'number') assert.equal(isPidAlive(error.details.pid), false, 'exited child must be gone')
  assert.equal(existsSync(join(dshHome, lockFileName)), false, 'early exit must release the lock')
  assert.ok((error.details.logs ?? []).length > 0, 'diagnostics must retain redacted stdout/stderr')
  const text = JSON.stringify(error)
  assert.equal(/token=(?!\[REDACTED\])/u.test(text), false)
  assert.equal(/loginUrl/u.test(text), false)
})

test('missing repo/CLI dependencies fail with structured codes before spawning', async () => {
  const missingRepo = join(runRoot, 'missing-repo')
  const dirs = rootsFor('missing-tools')
  await expectAsyncHostError(startOfficialHost({ repoRoot: missingRepo, ...dirs }), 'REPO_NOT_FOUND')

  const fakeRepo = join(runRoot, 'fake-repo')
  mkdirSync(fakeRepo, { recursive: true })
  const noNode = await expectAsyncHostError(startOfficialHost({ repoRoot: fakeRepo, ...dirs }), 'NODE_NOT_FOUND')
  assert.ok(noNode.message.includes('Node'))
  assert.equal(existsSync(dirs.dshHome), false, 'failed validation must not create dshHome')

  const fakeNodeDir = join(fakeRepo, 'node_modules', 'node', 'bin')
  mkdirSync(fakeNodeDir, { recursive: true })
  try {
    linkSync(nodeExecutable, join(fakeNodeDir, process.platform === 'win32' ? 'node.exe' : 'node'))
  } catch {
    // Hard links are unavailable on some filesystems; NODE_NOT_FOUND above still covers fake-repo rejection.
    return
  }
  await expectAsyncHostError(startOfficialHost({ repoRoot: fakeRepo, ...dirs }), 'CLI_NOT_FOUND')
  assert.equal(existsSync(dirs.dshHome), false, 'failed validation must not create dshHome')
})
