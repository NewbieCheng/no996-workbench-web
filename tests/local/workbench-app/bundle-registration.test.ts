import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import {
  DEFAULT_PLUGIN_ADD_TIMEOUT_MS,
  OFFICIAL_WEB_PROFILE,
  WORKBENCH_BUNDLE_PLUGIN_IDS,
  ensureManagedBundles,
  inspectProfileBundle,
  resetProfileHomeLocksForTests,
  runOfficialPluginAdd,
  sanitizeProcessOutput,
  writeProfileBundleSelection,
} from '../../../server/workbench-app/bundle-registration.ts'
import type {
  BundleRegistrationOutcome,
  ManagedBundleEntry,
  ManagedBundleEvent,
  OfficialPluginAddRunner,
} from '../../../server/workbench-app/bundle-registration.ts'

const MEMORY_ID = 'no996-workbench-memory'
const KNOWLEDGE_ID = 'no996-workbench-knowledge'

async function createFixturePlugin(root: string, packageName: string): Promise<string> {
  const dir = join(root, 'plugins', packageName)
  await mkdir(join(dir, 'lib'), { recursive: true })
  await writeFile(join(dir, 'package.json'), JSON.stringify({
    name: packageName,
    version: '0.1.0',
    private: true,
    type: 'module',
    main: './lib/host.js',
    exports: {
      '.': './lib/host.js',
      './client': './lib/client.js',
      './cordis.patch.yml': './cordis.patch.yml',
      './package.json': './package.json',
    },
    dsh: { manifestVersion: 1, bundle: { patch: './cordis.patch.yml' } },
  }, null, 2))
  await writeFile(join(dir, 'lib', 'host.js'), 'export function apply() {}\n')
  await writeFile(join(dir, 'lib', 'client.js'), 'export function apply() {}\n')
  await writeFile(join(dir, 'cordis.patch.yml'), `- insert:\n    - id: ${packageName}\n      name: ./lib/host.js\n`)
  return dir
}

function profileDirOf(dshHome: string): string {
  return join(dshHome, 'profiles', OFFICIAL_WEB_PROFILE)
}

function readProfilePackage(dshHome: string): Record<string, unknown> | null {
  const path = join(profileDirOf(dshHome), 'package.json')
  if (!existsSync(path)) return null
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
}

function readBundles(dshHome: string): string[] {
  const manifest = readProfilePackage(dshHome) as { dsh?: { profile?: { bundles?: string[] } } } | null
  return manifest?.dsh?.profile?.bundles ?? []
}

function readDependencies(dshHome: string): Record<string, string> {
  const manifest = readProfilePackage(dshHome) as { dependencies?: Record<string, string> } | null
  return manifest?.dependencies ?? {}
}

/** 用临时目录 + junction 模拟官方 `dsh plugin --profile web add` 的落盘结果（仅登记单测用）。 */
function installBundlesLikeCli(dshHome: string, pluginDirs: readonly string[]): void {
  const profileDir = profileDirOf(dshHome)
  mkdirSync(profileDir, { recursive: true })
  const manifestPath = join(profileDir, 'package.json')
  const manifest = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        name?: string
        private?: boolean
        dependencies?: Record<string, string>
        dsh?: { profile?: { bundles?: string[] } }
      }
    : {
        name: 'dsh-profile-web',
        private: true,
        dependencies: {},
        dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'] } },
      }
  manifest.dependencies ??= {}
  manifest.dsh ??= {}
  manifest.dsh.profile ??= {}
  const bundles = manifest.dsh.profile.bundles ??= ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app']
  for (const dir of pluginDirs) {
    const absolute = resolve(dir)
    const pkg = JSON.parse(readFileSync(join(absolute, 'package.json'), 'utf8')) as { name: string }
    manifest.dependencies[pkg.name] = `link:${absolute}`
    if (!bundles.includes(pkg.name)) bundles.push(pkg.name)
    const linkPath = join(profileDir, 'node_modules', ...pkg.name.split('/'))
    mkdirSync(dirname(linkPath), { recursive: true })
    rmSync(linkPath, { recursive: true, force: true })
    symlinkSync(absolute, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
}

function createStubCli(options: { fail?: boolean; delayMs?: number; output?: string } = {}) {
  const calls: string[][] = []
  const runAdd: OfficialPluginAddRunner = async ({ dshHome, pluginDirs }) => {
    calls.push([...pluginDirs])
    if (options.delayMs !== undefined) await new Promise((resolveDelay) => setTimeout(resolveDelay, options.delayMs))
    if (options.fail === true) {
      return { ok: false, exitCode: 1, timedOut: false, output: options.output ?? 'simulated failure' }
    }
    installBundlesLikeCli(dshHome, pluginDirs)
    return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
  }
  return { calls, runAdd }
}

async function withTempRoot(prefix: string, task: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), prefix))
  try {
    await task(root)
  } finally {
    resetProfileHomeLocksForTests()
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}

function outcomeMap(outcomes: readonly BundleRegistrationOutcome[]): Map<string, BundleRegistrationOutcome> {
  return new Map(outcomes.map((outcome) => [outcome.id, outcome]))
}

test('default managed bundle ids cover memory, knowledge, stage-3 team presets, codex, and video editor', () => {
  assert.deepEqual([...WORKBENCH_BUNDLE_PLUGIN_IDS], [MEMORY_ID, KNOWLEDGE_ID, 'no996-workbench-team-presets', 'no996-codex-subscription', 'no996-video-editor'])
  assert.equal(DEFAULT_PLUGIN_ADD_TIMEOUT_MS, 120_000)
})

test('real official CLI registers both fixture bundles into an isolated space profile once', async () => {
  await withTempRoot('no996-bundle-real-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const calls: { dirs: string[]; timeoutMs: number; dshHome: string }[] = []
    const runner: OfficialPluginAddRunner = async (input) => {
      calls.push({ dirs: [...input.pluginDirs], timeoutMs: input.timeoutMs, dshHome: input.dshHome })
      return runOfficialPluginAdd(input)
    }
    const events: ManagedBundleEvent[] = []
    const first = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      disableAll: false,
      timeoutMs: 120_000,
      runAdd: runner,
      onEvent: (event) => events.push(event),
    })

    assert.equal(calls.length, 1)
    assert.deepEqual([...calls[0].dirs].sort(), [memoryDir, knowledgeDir].sort())
    assert.equal(calls[0].timeoutMs, 120_000)
    assert.equal(calls[0].dshHome, resolve(dshHome))
    assert.deepEqual(first.map((outcome) => [outcome.id, outcome.action, outcome.installed, outcome.enabled, outcome.overlayFallback]), [
      [MEMORY_ID, 'added', true, true, false],
      [KNOWLEDGE_ID, 'added', true, true, false],
    ])
    assert.deepEqual(events.map((event) => [event.type, event.id]).sort(), [
      ['bundle-registered', KNOWLEDGE_ID],
      ['bundle-registered', MEMORY_ID],
    ])

    // 官方「已安装」依据：profile package.json 的 dependencies + dsh.profile.bundles + 可解析 node_modules 链接。
    const dependencies = readDependencies(dshHome)
    // 官方 CLI 在 Windows 上也把 link: 路径写成正斜杠，按实际格式归一化比较。
    const memoryLink = resolve(memoryDir).replace(/\\/g, '/')
    const knowledgeLink = resolve(knowledgeDir).replace(/\\/g, '/')
    assert.equal(dependencies[MEMORY_ID], `link:${memoryLink}`)
    assert.equal(dependencies[KNOWLEDGE_ID], `link:${knowledgeLink}`)
    const bundles = readBundles(dshHome)
    assert.ok(bundles.includes('@deepseek-ai/dsh-base'))
    assert.ok(bundles.includes('@deepseek-ai/dsh-web-app'))
    assert.ok(bundles.includes(MEMORY_ID))
    assert.ok(bundles.includes(KNOWLEDGE_ID))
    const profileDir = profileDirOf(dshHome)
    assert.equal(await realpath(join(profileDir, 'node_modules', MEMORY_ID)), await realpath(memoryDir))
    assert.equal(await realpath(join(profileDir, 'node_modules', KNOWLEDGE_ID)), await realpath(knowledgeDir))
    const memoryState = inspectProfileBundle(profileDir, entries[0])
    assert.equal(memoryState.installed, true)
    assert.equal(memoryState.enabled, true)
    assert.equal(memoryState.linkValid, true)

    // 幂等：已登记且链接健康时不重复调用官方 CLI，也不改写选择状态。
    const second = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      disableAll: false,
      runAdd: runner,
    })
    assert.equal(calls.length, 1)
    assert.deepEqual(second.map((outcome) => [outcome.id, outcome.action, outcome.installed, outcome.enabled]), [
      [MEMORY_ID, 'none', true, true],
      [KNOWLEDGE_ID, 'none', true, true],
    ])

    // 链接失效时官方 CLI 重新 add 可修复（真实 pnpm 落盘，不依赖 stub）。
    await rm(join(profileDir, 'node_modules', KNOWLEDGE_ID), { recursive: true, force: true })
    const repaired = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      disableAll: false,
      runAdd: runner,
    })
    assert.equal(calls.length, 2)
    assert.deepEqual(calls[1].dirs, [knowledgeDir])
    const repairedMap = outcomeMap(repaired)
    assert.equal(repairedMap.get(KNOWLEDGE_ID)?.action, 'repaired')
    assert.equal(repairedMap.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(repairedMap.get(KNOWLEDGE_ID)?.enabled, true)
    assert.equal(repairedMap.get(MEMORY_ID)?.action, 'none')
    assert.equal(await realpath(join(profileDir, 'node_modules', KNOWLEDGE_ID)), await realpath(knowledgeDir))
  })
})

test('official CLI runner ignores inherited DSH_HOME and writes only the explicit space home', async () => {
  await withTempRoot('no996-bundle-env-', async (root) => {
    const pluginDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const targetHome = join(root, 'target-home')
    const sentinelHome = join(root, 'sentinel-home')
    const previous = process.env.DSH_HOME
    process.env.DSH_HOME = sentinelHome
    try {
      const result = await runOfficialPluginAdd({
        repoRoot: process.cwd(),
        dshHome: targetHome,
        pluginDirs: [pluginDir],
        timeoutMs: 120_000,
      })
      assert.equal(result.ok, true, result.output)
      assert.equal(result.exitCode, 0)
      assert.equal(existsSync(join(targetHome, 'profiles', 'web', 'package.json')), true)
      assert.equal(existsSync(join(sentinelHome, 'profiles')), false)
    } finally {
      if (previous === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = previous
    }
  })
})

test('disabled option still installs the bundle but leaves it out of dsh.profile.bundles', async () => {
  await withTempRoot('no996-bundle-disabled-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const cli = createStubCli()
    const events: ManagedBundleEvent[] = []
    const outcomes = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries: [
        { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
        { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
      ],
      disabledIds: [KNOWLEDGE_ID],
      disableAll: false,
      runAdd: cli.runAdd,
      onEvent: (event) => events.push(event),
    })
    assert.equal(cli.calls.length, 1)
    const map = outcomeMap(outcomes)
    assert.deepEqual(map.get(KNOWLEDGE_ID), {
      id: KNOWLEDGE_ID,
      packageName: KNOWLEDGE_ID,
      action: 'added',
      installed: true,
      enabled: false,
      overlayFallback: false,
      reason: 'disabled-by-option',
    })
    assert.deepEqual(map.get(MEMORY_ID), {
      id: MEMORY_ID,
      packageName: MEMORY_ID,
      action: 'added',
      installed: true,
      enabled: true,
      overlayFallback: false,
    })
    const bundles = readBundles(dshHome)
    assert.equal(bundles.includes(KNOWLEDGE_ID), false)
    assert.equal(bundles.includes(MEMORY_ID), true)
    const dependencies = readDependencies(dshHome)
    assert.equal(dependencies[KNOWLEDGE_ID], `link:${resolve(knowledgeDir)}`)
    assert.equal(existsSync(join(profileDirOf(dshHome), 'node_modules', KNOWLEDGE_ID, 'package.json')), true)
    assert.ok(events.some((event) => event.type === 'bundle-disabled' && event.id === KNOWLEDGE_ID && event.detail === 'disabled-by-option'))
    assert.ok(events.some((event) => event.type === 'bundle-registered' && event.id === KNOWLEDGE_ID && event.detail === 'added:disabled'))
  })
})

test('user-disabled bundle stays disabled across restarts and disabledIds only deselects without deleting data', async () => {
  await withTempRoot('no996-bundle-persist-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const cli = createStubCli()
    await ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd })
    assert.equal(cli.calls.length, 1)
    // 模拟用户在官方「插件 → 已安装」停用知识库：官方只移出 dsh.profile.bundles。
    assert.equal(writeProfileBundleSelection(profileDirOf(dshHome), KNOWLEDGE_ID, false), true)
    assert.equal(writeProfileBundleSelection(profileDirOf(dshHome), KNOWLEDGE_ID, false), false)
    const dataFile = join(dshHome, 'space-data-sentinel.txt')
    writeFileSync(dataFile, 'keep me', 'utf8')

    const restarted = await ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd })
    assert.equal(cli.calls.length, 1)
    const restartedMap = outcomeMap(restarted)
    assert.equal(restartedMap.get(KNOWLEDGE_ID)?.enabled, false)
    assert.equal(restartedMap.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(restartedMap.get(MEMORY_ID)?.enabled, true)

    const events: ManagedBundleEvent[] = []
    const disabledMemory = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [MEMORY_ID],
      disableAll: false,
      runAdd: cli.runAdd,
      onEvent: (event) => events.push(event),
    })
    assert.equal(cli.calls.length, 1)
    const disabledMap = outcomeMap(disabledMemory)
    assert.equal(disabledMap.get(MEMORY_ID)?.enabled, false)
    assert.equal(disabledMap.get(MEMORY_ID)?.installed, true)
    assert.equal(disabledMap.get(MEMORY_ID)?.action, 'none')
    assert.equal(disabledMap.get(MEMORY_ID)?.reason, 'disabled-by-option')
    assert.deepEqual(events.map((event) => event.type), ['bundle-disabled'])
    assert.deepEqual(readBundles(dshHome), ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'])
    assert.deepEqual(Object.keys(readDependencies(dshHome)).sort(), [KNOWLEDGE_ID, MEMORY_ID].sort())
    assert.equal(readFileSync(dataFile, 'utf8'), 'keep me')

    // 去掉 disabledPlugins 后也不自动重新启用已停用的包（尊重官方 UI 的持久选择）。
    const plain = await ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd })
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(plain.map((outcome) => [outcome.id, outcome.installed, outcome.enabled]), [
      [MEMORY_ID, true, false],
      [KNOWLEDGE_ID, true, false],
    ])
  })
})

test('CLI failure never fakes registration or falls back to a second Host source', async () => {
  await withTempRoot('no996-bundle-fail-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const secretOutput = `\u001b[31mEACCES\u001b[0m cannot link ${dshHome}\\profiles\\web (${process.cwd()})`
    const cli = createStubCli({ fail: true, output: secretOutput })
    const events: ManagedBundleEvent[] = []
    const outcomes = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries: [
        { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
        { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
      ],
      disabledIds: [MEMORY_ID],
      disableAll: false,
      retryDelayMs: 0,
      runAdd: cli.runAdd,
      onEvent: (event) => events.push(event),
    })
    // 1 batch attempt + 2 per-entry fallback retries when batch fails
    assert.equal(cli.calls.length, 3)
    assert.equal(cli.calls[0].length, 2)
    assert.equal(cli.calls[1].length, 1)
    assert.equal(cli.calls[2].length, 1)
    const map = outcomeMap(outcomes)
    const failedEvents = events.filter((event) => event.type === 'bundle-failed')
    const detailFor = (id: string) => failedEvents.find((event) => event.id === id)?.detail ?? ''
    assert.equal(failedEvents.length, 2)
    assert.deepEqual(map.get(MEMORY_ID), {
      id: MEMORY_ID,
      packageName: MEMORY_ID,
      action: 'failed',
      installed: false,
      enabled: false,
      overlayFallback: false,
      reason: detailFor(MEMORY_ID),
      failureCode: 'registration-cli-failed',
      ignoredFailure: 'policy-disabled',
    })
    assert.deepEqual(map.get(KNOWLEDGE_ID), {
      id: KNOWLEDGE_ID,
      packageName: KNOWLEDGE_ID,
      action: 'failed',
      installed: false,
      enabled: false,
      overlayFallback: false,
      reason: detailFor(KNOWLEDGE_ID),
      failureCode: 'registration-cli-failed',
    })
    assert.ok(detailFor(MEMORY_ID).includes('<DSH_HOME>'))
    assert.ok(detailFor(MEMORY_ID).includes('<REPO_ROOT>'))
    assert.equal(detailFor(MEMORY_ID).includes(dshHome), false)
    assert.equal(detailFor(MEMORY_ID).includes(process.cwd()), false)
    // 没有伪造 profile 或依赖；事件中的绝对路径均已脱敏为占位符。
    assert.equal(existsSync(join(dshHome, 'profiles')), false)
    assert.equal(sanitizeProcessOutput('\u001b[32m ok \r\n\t yes\u001b[0m'), 'ok yes')
  })
})

test('transient registration failure is retried once, succeeds, and emits no bundle-failed event', async () => {
  await withTempRoot('no996-bundle-retry-ok-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const dshHome = join(root, 'space-home')
    let calls = 0
    const runAdd: OfficialPluginAddRunner = async (input) => {
      calls += 1
      if (calls === 1) return { ok: false, exitCode: 1, timedOut: false, output: 'temporary profile lock' }
      installBundlesLikeCli(input.dshHome, input.pluginDirs)
      return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
    }
    const events: ManagedBundleEvent[] = []
    const outcomes = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries: [{ id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir }],
      disabledIds: [],
      disableAll: false,
      retryDelayMs: 0,
      runAdd,
      onEvent: (event) => events.push(event),
    }))
    assert.equal(calls, 2)
    assert.equal(outcomes.get(MEMORY_ID)?.action, 'added')
    assert.equal(outcomes.get(MEMORY_ID)?.enabled, true)
    assert.equal(events.some((event) => event.type === 'bundle-failed'), false)
    assert.ok(events.some((event) => event.type === 'bundle-registered' && event.id === MEMORY_ID))
    assert.equal(readBundles(dshHome).includes(MEMORY_ID), true)
  })
})

test('persistent failure stops at bounded maxAttempts and never fakes registration', async () => {
  await withTempRoot('no996-bundle-retry-cap-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const dshHome = join(root, 'space-home')
    const calls: string[][] = []
    const runAdd: OfficialPluginAddRunner = async ({ pluginDirs }) => {
      calls.push([...pluginDirs])
      return { ok: false, exitCode: null, timedOut: true, output: 'profile lock timeout' }
    }
    const outcomes = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries: [{ id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir }],
      disabledIds: [],
      disableAll: false,
      maxAttempts: 3,
      retryDelayMs: 0,
      runAdd,
    }))
    assert.equal(calls.length, 3)
    assert.equal(outcomes.get(MEMORY_ID)?.action, 'failed')
    assert.equal(outcomes.get(MEMORY_ID)?.installed, false)
    assert.equal(outcomes.get(MEMORY_ID)?.failureCode, 'registration-timeout')
    assert.equal(existsSync(join(dshHome, 'profiles')), false)
  })
})

test('failed repair of a user-disabled bundle is marked ignoredFailure and preserves the disabled selection', async () => {
  await withTempRoot('no996-bundle-user-disabled-fail-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const dshHome = join(root, 'space-home')
    const entry = { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir }
    const installCli = createStubCli()
    await ensureManagedBundles({
      repoRoot: process.cwd(), dshHome, entries: [entry], disabledIds: [], disableAll: false, retryDelayMs: 0, runAdd: installCli.runAdd,
    })
    // 用户通过官方 UI 停用，随后链接损坏且重装失败：不应被重新启用，也不应视为必须阻断启动的失败。
    assert.equal(writeProfileBundleSelection(profileDirOf(dshHome), MEMORY_ID, false), true)
    rmSync(join(profileDirOf(dshHome), 'node_modules', MEMORY_ID), { recursive: true, force: true })
    const failCli = createStubCli({ fail: true, output: 'disk unavailable' })
    const outcomes = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(), dshHome, entries: [entry], disabledIds: [], disableAll: false, retryDelayMs: 0, runAdd: failCli.runAdd,
    }))
    assert.equal(failCli.calls.length, 2)
    assert.equal(outcomes.get(MEMORY_ID)?.action, 'failed')
    assert.equal(outcomes.get(MEMORY_ID)?.enabled, false)
    assert.equal(outcomes.get(MEMORY_ID)?.failureCode, 'registration-cli-failed')
    assert.equal(outcomes.get(MEMORY_ID)?.ignoredFailure, 'user-disabled')
    assert.equal(readBundles(dshHome).includes(MEMORY_ID), false)
  })
})

test('disableAll never registers fresh bundles and deselects existing ones while keeping dependencies', async () => {
  await withTempRoot('no996-bundle-baseline-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const freshHome = join(root, 'fresh-home')
    const freshCli = createStubCli()
    const fresh = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome: freshHome,
      entries,
      disabledIds: [],
      disableAll: true,
      runAdd: freshCli.runAdd,
    })
    assert.equal(freshCli.calls.length, 0)
    assert.equal(existsSync(join(freshHome, 'profiles')), false)
    assert.deepEqual(fresh.map((outcome) => [outcome.id, outcome.action, outcome.installed, outcome.enabled, outcome.overlayFallback, outcome.reason]), [
      [MEMORY_ID, 'none', false, false, false, 'baseline'],
      [KNOWLEDGE_ID, 'none', false, false, false, 'baseline'],
    ])

    const reusedHome = join(root, 'reused-home')
    const cli = createStubCli()
    await ensureManagedBundles({ repoRoot: process.cwd(), dshHome: reusedHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd })
    assert.equal(cli.calls.length, 1)
    const events: ManagedBundleEvent[] = []
    const baseline = await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome: reusedHome,
      entries,
      disabledIds: [],
      disableAll: true,
      runAdd: cli.runAdd,
      onEvent: (event) => events.push(event),
    })
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(baseline.map((outcome) => [outcome.id, outcome.action, outcome.installed, outcome.enabled, outcome.overlayFallback, outcome.reason]), [
      [MEMORY_ID, 'none', true, false, false, 'baseline'],
      [KNOWLEDGE_ID, 'none', true, false, false, 'baseline'],
    ])
    assert.deepEqual(readBundles(reusedHome), ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'])
    assert.deepEqual(Object.keys(readDependencies(reusedHome)).sort(), [KNOWLEDGE_ID, MEMORY_ID].sort())
    assert.equal(existsSync(join(profileDirOf(reusedHome), 'node_modules', MEMORY_ID, 'package.json')), true)
    assert.deepEqual(events.map((event) => [event.type, event.id, event.detail]).sort(), [
      ['bundle-disabled', KNOWLEDGE_ID, 'baseline'],
      ['bundle-disabled', MEMORY_ID, 'baseline'],
    ])
  })
})

test('broken node_modules link triggers official re-add only for that plugin and is repaired', async () => {
  await withTempRoot('no996-bundle-repair-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const cli = createStubCli()
    await ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd })
    assert.equal(cli.calls.length, 1)
    const knowledgeLink = join(profileDirOf(dshHome), 'node_modules', KNOWLEDGE_ID)
    rmSync(knowledgeLink, { recursive: true, force: true })
    assert.equal(inspectProfileBundle(profileDirOf(dshHome), entries[1]).linkValid, false)

    const repaired = await ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd })
    assert.equal(cli.calls.length, 2)
    assert.deepEqual(cli.calls[1], [knowledgeDir])
    const map = outcomeMap(repaired)
    assert.equal(map.get(KNOWLEDGE_ID)?.action, 'repaired')
    assert.equal(map.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(map.get(KNOWLEDGE_ID)?.enabled, true)
    assert.equal(map.get(MEMORY_ID)?.action, 'none')
    assert.equal(inspectProfileBundle(profileDirOf(dshHome), entries[1]).linkValid, true)
  })
})

test('first install enables a newly linked package, repair preserves a manual disable', async () => {
  await withTempRoot('no996-bundle-selection-', async (root) => {
    const dshHome = join(root, 'space-home')
    const profile = profileDirOf(dshHome)
    const pluginDir = await createFixturePlugin(root, MEMORY_ID)
    const entries = [{ id: MEMORY_ID, packageName: MEMORY_ID, pluginDir }]
    const input = { repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false }
    const cli = createStubCli()
    const first = await ensureManagedBundles({ ...input, runAdd: async args => {
      const installed = await cli.runAdd(args)
      writeProfileBundleSelection(profile, MEMORY_ID, false)
      return installed
    } })
    assert.equal(first[0].enabled, true)
    writeProfileBundleSelection(profile, MEMORY_ID, false)
    rmSync(join(profile, 'node_modules', MEMORY_ID), { recursive: true, force: true })
    const repaired = await ensureManagedBundles({ ...input, runAdd: cli.runAdd })
    assert.equal(repaired[0].action, 'repaired')
    assert.equal(repaired[0].enabled, false)
  })
})

test('concurrent registration for the same DSH_HOME serializes and invokes the official CLI once', async () => {
  await withTempRoot('no996-bundle-concurrent-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const cli = createStubCli({ delayMs: 40 })
    const [first, second] = await Promise.all([
      ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd }),
      ensureManagedBundles({ repoRoot: process.cwd(), dshHome, entries, disabledIds: [], disableAll: false, runAdd: cli.runAdd }),
    ])
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(first.map((outcome) => outcome.action), ['added', 'added'])
    assert.deepEqual(second.map((outcome) => outcome.action), ['none', 'none'])
    assert.deepEqual(second.map((outcome) => outcome.enabled), [true, true])
  })
})

test('restoreIds re-enables only policy-disabled bundles and leaves user-disabled selections untouched', async () => {
  await withTempRoot('no996-bundle-restore-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const cli = createStubCli()

    // 首次登记时空间策略停用知识库：安装但移出 bundles，保留依赖/链接。
    const first = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(), dshHome, entries, disabledIds: [KNOWLEDGE_ID], disableAll: false, runAdd: cli.runAdd,
    }))
    assert.equal(first.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(first.get(KNOWLEDGE_ID)?.enabled, false)
    assert.equal(first.get(KNOWLEDGE_ID)?.reason, 'disabled-by-option')
    assert.equal(first.get(MEMORY_ID)?.enabled, true)
    assert.equal(existsSync(join(profileDirOf(dshHome), 'node_modules', KNOWLEDGE_ID, 'package.json')), true)
    assert.equal(cli.calls.length, 1)

    // 空间策略解除：只有 restoreIds 指定的、已安装且链接健康的 bundle 被重新启用。
    const restoreEvents: ManagedBundleEvent[] = []
    const restored = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      restoreIds: [KNOWLEDGE_ID],
      disableAll: false,
      runAdd: cli.runAdd,
      onEvent: (event) => restoreEvents.push(event),
    }))
    assert.equal(cli.calls.length, 1, 'restore only edits the selection; no official re-add needed')
    assert.equal(restored.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(restored.get(KNOWLEDGE_ID)?.enabled, true)
    assert.equal(restored.get(KNOWLEDGE_ID)?.action, 'none')
    assert.equal(restored.get(KNOWLEDGE_ID)?.reason, undefined)
    assert.equal(restored.get(MEMORY_ID)?.enabled, true)
    assert.deepEqual(restoreEvents.map((event) => [event.type, event.id, event.detail]), [
      ['bundle-enabled', KNOWLEDGE_ID, 'policy-restored'],
    ])
    assert.ok(readBundles(dshHome).includes(KNOWLEDGE_ID))
    assert.ok(readDependencies(dshHome)[KNOWLEDGE_ID], 'dependency retained after restore')

    // 用户通过官方 UI 停用记忆插件（已启用 → 移出 bundles），随后策略再禁用/解除知识库。
    assert.equal(writeProfileBundleSelection(profileDirOf(dshHome), MEMORY_ID, false), true)
    const userDisabled = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      restoreIds: [KNOWLEDGE_ID],
      disableAll: false,
      runAdd: cli.runAdd,
    }))
    assert.equal(userDisabled.get(MEMORY_ID)?.installed, true)
    assert.equal(userDisabled.get(MEMORY_ID)?.enabled, false, 'plain call or unrelated restore never re-enables a user-disabled bundle')
    assert.equal(userDisabled.get(KNOWLEDGE_ID)?.enabled, true)
    assert.equal(readBundles(dshHome).includes(MEMORY_ID), false)

    // 空间策略禁用知识库 + 记忆插件：策略只对仍启用的知识库产生 bundle-disabled 事件。
    const policyDisabledEvents: ManagedBundleEvent[] = []
    const disabledAgain = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [MEMORY_ID, KNOWLEDGE_ID],
      disableAll: false,
      runAdd: cli.runAdd,
      onEvent: (event) => policyDisabledEvents.push(event),
    }))
    assert.equal(disabledAgain.get(KNOWLEDGE_ID)?.enabled, false)
    assert.equal(disabledAgain.get(MEMORY_ID)?.enabled, false)
    assert.deepEqual(policyDisabledEvents.map((event) => [event.type, event.id, event.detail]), [
      ['bundle-disabled', KNOWLEDGE_ID, 'disabled-by-option'],
    ])
    assert.deepEqual(readBundles(dshHome), ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'])
    assert.deepEqual(Object.keys(readDependencies(dshHome)).sort(), [KNOWLEDGE_ID, MEMORY_ID].sort())

    // 策略解除且只恢复此前由策略停用的知识库：用户停用的记忆插件继续停用。
    const finalEvents: ManagedBundleEvent[] = []
    const final = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      restoreIds: [KNOWLEDGE_ID],
      disableAll: false,
      runAdd: cli.runAdd,
      onEvent: (event) => finalEvents.push(event),
    }))
    assert.equal(final.get(KNOWLEDGE_ID)?.enabled, true)
    assert.equal(final.get(MEMORY_ID)?.enabled, false)
    assert.deepEqual(finalEvents.map((event) => [event.type, event.id, event.detail]), [
      ['bundle-enabled', KNOWLEDGE_ID, 'policy-restored'],
    ])

    // restoreIds 在 baseline（disableAll）下无效：不能借恢复绕过全局总开关。
    const baselineEvents: ManagedBundleEvent[] = []
    const baseline = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      restoreIds: [KNOWLEDGE_ID],
      disableAll: true,
      runAdd: cli.runAdd,
      onEvent: (event) => baselineEvents.push(event),
    }))
    assert.equal(baseline.get(KNOWLEDGE_ID)?.enabled, false)
    assert.equal(baseline.get(KNOWLEDGE_ID)?.reason, 'baseline')
    assert.equal(baselineEvents.some((event) => event.type === 'bundle-enabled'), false)
    assert.deepEqual(readBundles(dshHome), ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'])
  })
})

test('real official CLI: policy disable deselects a freshly registered bundle and restoreIds re-enables it without re-adding', async () => {
  await withTempRoot('no996-bundle-real-policy-', async (root) => {
    const memoryDir = await createFixturePlugin(root, MEMORY_ID)
    const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const entries: ManagedBundleEntry[] = [
      { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
      { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
    ]
    const calls: string[][] = []
    const runner: OfficialPluginAddRunner = async (input) => {
      calls.push([...input.pluginDirs])
      return runOfficialPluginAdd(input)
    }

    const first = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [KNOWLEDGE_ID],
      disableAll: false,
      timeoutMs: 120_000,
      runAdd: runner,
    }))
    assert.equal(calls.length, 1)
    assert.deepEqual([...calls[0]].sort(), [memoryDir, knowledgeDir].sort())
    assert.equal(first.get(MEMORY_ID)?.installed, true)
    assert.equal(first.get(MEMORY_ID)?.enabled, true)
    assert.equal(first.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(first.get(KNOWLEDGE_ID)?.enabled, false)
    assert.equal(first.get(KNOWLEDGE_ID)?.reason, 'disabled-by-option')
    assert.equal(readBundles(dshHome).includes(MEMORY_ID), true)
    assert.equal(readBundles(dshHome).includes(KNOWLEDGE_ID), false)
    assert.equal(typeof readDependencies(dshHome)[KNOWLEDGE_ID], 'string')
    assert.equal(await realpath(join(profileDirOf(dshHome), 'node_modules', KNOWLEDGE_ID)), await realpath(knowledgeDir))

    const restoreEvents: ManagedBundleEvent[] = []
    const restored = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries,
      disabledIds: [],
      restoreIds: [KNOWLEDGE_ID],
      disableAll: false,
      timeoutMs: 120_000,
      runAdd: runner,
      onEvent: (event) => restoreEvents.push(event),
    }))
    assert.equal(calls.length, 1, 'restore only changes profile selection; official CLI is not needed')
    assert.equal(restored.get(KNOWLEDGE_ID)?.installed, true)
    assert.equal(restored.get(KNOWLEDGE_ID)?.enabled, true)
    assert.equal(restored.get(MEMORY_ID)?.enabled, true)
    assert.equal(readBundles(dshHome).includes(KNOWLEDGE_ID), true)
    assert.equal(typeof readDependencies(dshHome)[KNOWLEDGE_ID], 'string')
    assert.deepEqual(restoreEvents.map((event) => [event.type, event.id, event.detail]), [
      ['bundle-enabled', KNOWLEDGE_ID, 'policy-restored'],
    ])
  })
})

test('preserves user-installed npm registry bundle version without overwriting and still adds missing managed bundles', async () => {
  await withTempRoot('no996-bundle-npm-preserve-', async (root) => {
    const codexLocalDir = await createFixturePlugin(root, 'dsh-codex-subscription')
    const videoDir = await createFixturePlugin(root, '@newbiecheng/dsh-no996-editor')
    const dshHome = join(root, 'space-home')
    const profileDir = profileDirOf(dshHome)
    mkdirSync(join(profileDir, 'node_modules', 'dsh-codex-subscription'), { recursive: true })
    writeFileSync(
      join(profileDir, 'node_modules', 'dsh-codex-subscription', 'package.json'),
      JSON.stringify({ name: 'dsh-codex-subscription', version: '3.5.1' }, null, 2),
      'utf8',
    )
    writeFileSync(
      join(profileDir, 'package.json'),
      JSON.stringify({
        name: 'dsh-profile-web',
        private: true,
        dependencies: { 'dsh-codex-subscription': '3.5.1' },
        dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', 'dsh-codex-subscription'] } },
      }, null, 2),
      'utf8',
    )
    const cli = createStubCli()
    const outcomes = outcomeMap(await ensureManagedBundles({
      repoRoot: process.cwd(),
      dshHome,
      entries: [
        { id: 'no996-codex-subscription', packageName: 'dsh-codex-subscription', pluginDir: codexLocalDir },
        { id: 'no996-video-editor', packageName: '@newbiecheng/dsh-no996-editor', pluginDir: videoDir },
      ],
      disabledIds: [],
      disableAll: false,
      runAdd: cli.runAdd,
    }))
    // Only the missing video editor should be passed to the CLI; existing npm codex 3.5.1 stays untouched!
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(cli.calls[0], [videoDir])
    assert.equal(outcomes.get('no996-codex-subscription')?.action, 'none')
    assert.equal(outcomes.get('no996-codex-subscription')?.enabled, true)
    assert.equal(readDependencies(dshHome)['dsh-codex-subscription'], '3.5.1')
    assert.equal(outcomes.get('no996-video-editor')?.action, 'added')
    assert.equal(outcomes.get('no996-video-editor')?.enabled, true)
  })
})

test('inspectProfileBundle resolves a junction link to its real plugin target (Windows regression)', async (t) => {
  await withTempRoot('no996-bundle-junction-', async (root) => {
    const pluginDir = await createFixturePlugin(root, MEMORY_ID)
    const otherDir = await createFixturePlugin(root, KNOWLEDGE_ID)
    const dshHome = join(root, 'space-home')
    const profileDir = profileDirOf(dshHome)
    const entry: ManagedBundleEntry = { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir }
    mkdirSync(join(profileDir, 'node_modules'), { recursive: true })
    writeFileSync(
      join(profileDir, 'package.json'),
      JSON.stringify({
        name: 'dsh-profile-web',
        private: true,
        dependencies: { [MEMORY_ID]: `link:${pluginDir}` },
        dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', MEMORY_ID] } },
      }, null, 2),
      'utf8',
    )
    const linkPath = join(profileDir, 'node_modules', MEMORY_ID)
    try {
      // Windows 下官方 CLI 落盘的是 junction；JS 版 realpathSync 对 junction 返回链接自身，
      // 只有 realpathSync.native 返回真实目标——本用例即回归该误判（KB: bundle-registration-failed）。
      symlinkSync(pluginDir, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
    } catch (error) {
      // Windows 无权限创建 junction 时明确跳过（不把跳过当通过），其余环境必须建链成功。
      const code = (error as NodeJS.ErrnoException | undefined)?.code
      if (process.platform === 'win32' && (code === 'EPERM' || code === 'EACCES')) {
        t.skip(`cannot create junction without elevation (${code}); skipping junction regression`)
        return
      }
      throw error
    }

    const valid = inspectProfileBundle(profileDir, entry)
    assert.equal(valid.installed, true)
    assert.equal(valid.enabled, true)
    assert.equal(valid.linkValid, true)
    assert.ok(valid.linkTarget !== null)
    // linkTarget 必须指向真实插件目录（native 解析后），而非 profile 内的链接自身。
    const expectedReal = realpathSync.native(pluginDir)
    const normalize = (p: string) => (process.platform === 'win32' ? resolve(p).toLowerCase() : resolve(p))
    assert.equal(normalize(valid.linkTarget), normalize(expectedReal))

    // 用户停用（移出 dsh.profile.bundles）：仍 installed/linkValid，但 enabled=false，不被自动恢复。
    assert.equal(writeProfileBundleSelection(profileDir, MEMORY_ID, false), true)
    const userDisabled = inspectProfileBundle(profileDir, entry)
    assert.equal(userDisabled.installed, true)
    assert.equal(userDisabled.enabled, false)
    assert.equal(userDisabled.linkValid, true)

    // 损坏链接（指向另一插件目录，包名也不符）：linkValid=false，linkTarget 如实指向被指目标。
    rmSync(linkPath, { recursive: true, force: true })
    symlinkSync(otherDir, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
    const broken = inspectProfileBundle(profileDir, entry)
    assert.equal(broken.linkValid, false)
    assert.ok(broken.linkTarget !== null)
    assert.equal(normalize(broken.linkTarget), normalize(realpathSync.native(otherDir)))
  })

  test('one-time repair restore re-enables pre-fix removed bundles but respects later user disables', async () => {
    await withTempRoot('no996-bundle-repair-', async (root) => {
      const memoryDir = await createFixturePlugin(root, MEMORY_ID)
      const knowledgeDir = await createFixturePlugin(root, KNOWLEDGE_ID)
      const dshHome = join(root, 'space-home')
      const entries: ManagedBundleEntry[] = [
        { id: MEMORY_ID, packageName: MEMORY_ID, pluginDir: memoryDir },
        { id: KNOWLEDGE_ID, packageName: KNOWLEDGE_ID, pluginDir: knowledgeDir },
      ]
      const cli = createStubCli()
      const base = { repoRoot: process.cwd(), dshHome, entries, disabledIds: [] as string[], disableAll: false, runAdd: cli.runAdd }

      // 首次登记：安装并启用，恢复标记随之初始化（pending 为空）。
      const first = outcomeMap(await ensureManagedBundles(base))
      assert.equal(first.get(MEMORY_ID)?.enabled, true)
      assert.equal(existsSync(join(profileDirOf(dshHome), '.workbench-bundle-repair.json')), true)

      // 模拟修复前旧代码写出的受损 profile：包被移出 bundles 且没有恢复标记。
      assert.equal(writeProfileBundleSelection(profileDirOf(dshHome), MEMORY_ID, false), true)
      rmSync(join(profileDirOf(dshHome), '.workbench-bundle-repair.json'), { force: true })

      const repairEvents: ManagedBundleEvent[] = []
      const recovered = outcomeMap(await ensureManagedBundles({ ...base, onEvent: (event) => repairEvents.push(event) }))
      assert.equal(recovered.get(MEMORY_ID)?.enabled, true, 'pre-fix removed bundle is restored once')
      assert.ok(repairEvents.some((e) => e.type === 'bundle-enabled' && e.id === MEMORY_ID && e.detail === 'repair-restored'))
      assert.equal(recovered.get(KNOWLEDGE_ID)?.enabled, true)

      // 恢复后用户在官方 UI 停用：标记已存在且 pending 已清空，停用选择被尊重。
      assert.equal(writeProfileBundleSelection(profileDirOf(dshHome), MEMORY_ID, false), true)
      const again = outcomeMap(await ensureManagedBundles(base))
      assert.equal(again.get(MEMORY_ID)?.enabled, false, 'later user disable is respected')
      assert.equal(again.get(KNOWLEDGE_ID)?.enabled, true)
    })
  })
})
