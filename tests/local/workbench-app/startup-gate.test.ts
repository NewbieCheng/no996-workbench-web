import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createSpaceManager } from '../../../server/spaces/index.ts'
import { createSpaceControlPlane, type SpaceControlPlane } from '../../../server/control/index.ts'
import { createOfficialRuntimeFactory } from '../../../server/workbench-app/adapter.ts'
import { writeProfileBundleSelection } from '../../../server/workbench-app/bundle-registration.ts'
import type { OfficialPluginAddRunner } from '../../../server/workbench-app/bundle-registration.ts'
import type { OfficialHost, OfficialHostStartOptions } from '../../../server/native/index.ts'
import type {
  ControlResult,
  SpaceInstance,
  SpaceManager,
  SpaceStartRequest,
} from '../../../shared/space-contract.ts'
import { createFakeLauncher } from '../control/fake-host.ts'

const MEMORY_ID = 'no996-workbench-memory'
const KNOWLEDGE_ID = 'no996-workbench-knowledge'
const TEAM_PRESETS_ID = 'no996-workbench-team-presets'
const CODEX_ID = 'no996-codex-subscription'
const VIDEO_ID = 'no996-video-editor'
const MANAGED_PACKAGE_NAMES = [
  MEMORY_ID,
  KNOWLEDGE_ID,
  TEAM_PRESETS_ID,
  'dsh-codex-subscription',
  '@newbiecheng/dsh-no996-editor',
] as const

function value<T>(result: ControlResult<T>): T {
  assert.equal(result.ok, true, result.ok === false ? `${result.error.code} ${result.error.message}` : '')
  return (result as { ok: true; value: T }).value
}

async function createBundlePlugin(root: string, dir: string, packageName: string): Promise<void> {
  const pluginDir = join(root, dir)
  await mkdir(join(pluginDir, 'lib'), { recursive: true })
  await writeFile(join(pluginDir, 'package.json'), JSON.stringify({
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
  await writeFile(join(pluginDir, 'lib', 'host.js'), 'export function apply() {}\n')
  await writeFile(join(pluginDir, 'lib', 'client.js'), 'export function apply() {}\n')
  await writeFile(join(pluginDir, 'cordis.patch.yml'), `- insert:\n    - id: ${packageName}\n      name: ./lib/host.js\n`)
}

/** 与官方 `dsh plugin --profile web add` 等价的最小落盘夹具（仅用 junction/symlink，不启动真实 CLI）。 */
function installBundlesLikeCli(dshHome: string, pluginDirs: readonly string[]): void {
  const profileDir = join(dshHome, 'profiles', 'web')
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
    mkdirSync(join(linkPath, '..'), { recursive: true })
    rmSync(linkPath, { recursive: true, force: true })
    symlinkSync(absolute, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
}

interface GateHarness {
  readonly root: string
  readonly memoryDir: string
  readonly calls: string[][]
  readonly hostStarts: { readonly spaceId: string | undefined }[]
  readonly manager: SpaceManager
  readonly plane: SpaceControlPlane
  failAll: boolean
  failPath: string | null
  dshHomeOf(spaceId: string): string
  close(): Promise<void>
}

async function createGateHarness(): Promise<GateHarness> {
  const root = await mkdtemp(join(tmpdir(), 'no996-startup-gate-'))
  await createBundlePlugin(root, 'plugins/workbench-memory', MEMORY_ID)
  await createBundlePlugin(root, 'plugins/workbench-knowledge', KNOWLEDGE_ID)
  await createBundlePlugin(root, 'plugins/workbench-team-presets', TEAM_PRESETS_ID)
  await createBundlePlugin(root, 'node_modules/dsh-codex-subscription', 'dsh-codex-subscription')
  await createBundlePlugin(root, 'node_modules/@newbiecheng/dsh-no996-editor', '@newbiecheng/dsh-no996-editor')
  const basePatch = join(root, 'base.patch.yml')
  await writeFile(basePatch, '- insert: []\n')
  const memoryDir = resolve(root, 'plugins/workbench-memory')

  const calls: string[][] = []
  const state: { failAll: boolean; failPath: string | null } = { failAll: false, failPath: null }
  const runPluginAdd: OfficialPluginAddRunner = async ({ dshHome, pluginDirs }) => {
    calls.push([...pluginDirs])
    if (state.failAll) {
      return { ok: false, exitCode: 1, timedOut: false, output: `EACCES linking ${dshHome}\\profiles\\web (${root})` }
    }
    if (state.failPath !== null && pluginDirs.some((dir) => resolve(dir) === state.failPath)) {
      return { ok: false, exitCode: 1, timedOut: false, output: 'simulated repair failure' }
    }
    installBundlesLikeCli(dshHome, pluginDirs)
    return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
  }

  const hostStarts: { readonly spaceId: string | undefined }[] = []
  const startHost = async (input: OfficialHostStartOptions): Promise<OfficialHost> => {
    hostStarts.push({ spaceId: input.env?.NO996_SPACE_ID })
    let stopped = false
    return {
      origin: 'http://127.0.0.1:43123',
      port: 43123,
      host: '127.0.0.1',
      pid: 4321,
      version: '0.3.0-rc.4',
      get loginUrl() { return 'http://127.0.0.1:43123/?token=test-only' },
      get stopped() { return stopped },
      get exited() { return stopped },
      exitInfo: null,
      getLogs: () => [],
      waitForExit: async () => null,
      async stop() {
        stopped = true
        return { stopped: true, alreadyExited: false, exitCode: null, signal: null, forced: false, elapsedMs: 0 }
      },
      toJSON: () => ({
        origin: 'http://127.0.0.1:43123',
        port: 43123,
        host: '127.0.0.1',
        pid: 4321,
        version: '0.3.0-rc.4',
        stopped,
        exited: stopped,
      }),
    }
  }

  const factory = createOfficialRuntimeFactory({
    repoRoot: root,
    basePatches: [basePatch],
    runPluginAdd,
    startHost,
  })
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: {
      start(request: SpaceStartRequest): Promise<SpaceInstance> {
        return factory.runtimeFactory.start(request)
      },
    },
    idleTtlMs: 60_000,
    activityProbe: async () => ({ activeTasks: 0, pendingApprovals: 0 }),
  })
  const launcher = createFakeLauncher()
  const plane = createSpaceControlPlane({ manager, launcher: launcher.launcher })
  return {
    root,
    memoryDir,
    calls,
    hostStarts,
    manager,
    plane,
    get failAll() { return state.failAll },
    set failAll(next: boolean) { state.failAll = next },
    get failPath() { return state.failPath },
    set failPath(next: string | null) { state.failPath = next },
    dshHomeOf(spaceId) { return join(root, 'spaces', spaceId, 'dsh-home') },
    async close() {
      await plane.dispose().catch(() => undefined)
      await manager.shutdown().catch(() => undefined)
      await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    },
  }
}

function readProfileBundles(dshHome: string): string[] {
  const manifest = JSON.parse(readFileSync(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8')) as {
    dsh: { profile: { bundles: string[] } }
  }
  return manifest.dsh.profile.bundles
}

test('control plane activates normally when required bundles register and enables all five by default', async () => {
  const h = await createGateHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    const activated = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }))
    assert.equal(activated.binding.epoch, 1)
    assert.equal(new URL(activated.entry.url).origin, 'http://127.0.0.1:43123')
    assert.equal(h.hostStarts.length, 1)
    const info = value(await h.manager.inspect('space-a'))
    assert.equal(info.running, true)
    assert.equal(info.state, 'ready')
    const bundles = readProfileBundles(h.dshHomeOf('space-a'))
    for (const packageName of MANAGED_PACKAGE_NAMES) {
      assert.ok(bundles.includes(packageName), `expected ${packageName} enabled by default`)
    }
  } finally {
    await h.close()
  }
})

test('required bundle failure blocks control-plane activation with a readable retryable error, then recovers', async () => {
  const h = await createGateHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    h.failAll = true
    const failed = await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 })
    assert.equal(failed.ok, false)
    if (failed.ok) throw new Error('expected activation failure')
    assert.equal(failed.error.code, 'SPACE_START_FAILED')
    assert.match(failed.error.message, /工作台核心插件暂不可用/)
    assert.match(failed.error.message, /记忆/)
    assert.match(failed.error.message, /知识库/)
    assert.match(failed.error.message, /registration-cli-failed/)
    assert.equal(failed.error.message.includes(h.root), false)
    assert.equal(failed.error.message.includes(join(h.root, 'spaces')), false)
    // 窗口停在安全选择并记录可读原因；不产生假成功或半启动 Host。
    assert.equal(failed.window?.status, 'safe-selection')
    assert.equal(failed.window?.active, null)
    assert.equal(failed.window?.lastError?.code, 'SPACE_START_FAILED')
    assert.equal(failed.window?.lastError?.message, failed.error.message)
    assert.equal(h.hostStarts.length, 0)
    const info = value(await h.manager.inspect('space-a'))
    assert.equal(info.running, false)
    assert.equal(info.state, 'error')
    assert.equal(info.leaseCount, 0)

    // 显式 start 也返回同样的可读错误，而不是静默成功。
    const startFailed = await h.plane.startSpace('space-a')
    assert.equal(startFailed.ok, false)
    if (startFailed.ok) throw new Error('expected start failure')
    assert.equal(startFailed.error.code, 'SPACE_START_FAILED')
    assert.match(startFailed.error.message, /工作台核心插件暂不可用/)
    assert.equal(h.hostStarts.length, 0)

    // 后端重试并可恢复：下一次激活重新尝试登记后成功进入。
    h.failAll = false
    const recovered = value(await h.plane.activate({
      spaceId: 'space-a',
      windowId: 'window-one',
      expectedEpoch: failed.window?.epoch ?? 1,
    }))
    assert.equal(recovered.window.status, 'bound')
    assert.equal(recovered.window.lastError, null)
    assert.equal(h.hostStarts.length, 1)
    const infoAfter = value(await h.manager.inspect('space-a'))
    assert.equal(infoAfter.running, true)
    assert.equal(infoAfter.state, 'ready')
    const bundles = readProfileBundles(h.dshHomeOf('space-a'))
    for (const packageName of MANAGED_PACKAGE_NAMES) {
      assert.ok(bundles.includes(packageName), `expected ${packageName} enabled after recovery`)
    }
  } finally {
    await h.close()
  }
})

test('user-disabled required bundle with broken link is tolerated by the control plane and stays disabled', async () => {
  const h = await createGateHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }))
    value(await h.plane.stopSpace('space-a'))
    const profileDir = join(h.dshHomeOf('space-a'), 'profiles', 'web')
    assert.equal(writeProfileBundleSelection(profileDir, MEMORY_ID, false), true)
    rmSync(join(profileDir, 'node_modules', MEMORY_ID), { recursive: true, force: true })
    h.failPath = h.memoryDir

    value(await h.plane.registerWindow({ windowId: 'window-two' }))
    const activated = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-two', expectedEpoch: 0 }))
    assert.equal(activated.window.status, 'bound')
    assert.equal(h.hostStarts.length, 2)
    const bundles = readProfileBundles(h.dshHomeOf('space-a'))
    assert.equal(bundles.includes(MEMORY_ID), false, 'user disable must be preserved')
    for (const packageName of MANAGED_PACKAGE_NAMES.slice(1)) {
      assert.ok(bundles.includes(packageName), `expected ${packageName} still enabled`)
    }
  } finally {
    await h.close()
  }
})
