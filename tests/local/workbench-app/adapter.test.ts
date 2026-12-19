import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  DEFAULT_WORKBENCH_PLUGINS,
  createOfficialRuntimeFactory,
  discoverPluginRows,
  renderPluginOverlay,
  resolveDefaultDataRoot,
} from '../../../server/workbench-app/adapter.ts'
import type { RuntimeAdapterEvent } from '../../../server/workbench-app/adapter.ts'
import type { OfficialHost, OfficialHostStartOptions } from '../../../server/native/index.ts'
import type { SpaceStartRequest } from '../../../shared/space-contract.ts'
import { SystemOverviewSchema } from '../../../shared/system-contract.ts'
import { readSystemOverview } from '../../../server/business/system-overview.ts'

const MEMORY_ID = 'no996-workbench-memory'
const KNOWLEDGE_ID = 'no996-workbench-knowledge'

test('discoverPluginRows skips disabled/missing/unbuilt plugins without guessing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-app-adapter-'))
  try {
    const specs = [
      { id: 'brand', dir: 'plugins/brand' },
      { id: 'views', dir: 'plugins/views' },
      { id: 'memory', dir: 'plugins/memory' },
      { id: 'business', dir: 'plugins/business' },
    ]
    await mkdir(join(root, 'plugins', 'brand', 'src'), { recursive: true })
    await writeFile(join(root, 'plugins', 'brand', 'package.json'), JSON.stringify({ name: '@no996/brand', main: 'src/index.js', dsh: { bundle: { patch: './cordis.patch.yml' } } }))
    await writeFile(join(root, 'plugins', 'brand', 'src', 'index.js'), 'export function apply() {}\n')
    await writeFile(join(root, 'plugins', 'brand', 'cordis.patch.yml'), '- insert: []\n')
    await mkdir(join(root, 'plugins', 'views', 'src'), { recursive: true })
    // views 有清单但入口/补丁未构建：应跳过
    await writeFile(join(root, 'plugins', 'views', 'package.json'), JSON.stringify({ name: '@no996/views', main: 'src/index.js' }))
    await mkdir(join(root, 'plugins', 'business'), { recursive: true })
    await writeFile(join(root, 'plugins', 'business', 'package.json'), JSON.stringify({ name: 'business', main: './index.js' }))
    await writeFile(join(root, 'plugins', 'business', 'index.js'), 'export function apply() {}\n')
    await writeFile(join(root, 'plugins', 'business', 'cordis.patch.yml'), '- insert: []\n')

    const found = discoverPluginRows(root, specs, ['memory'])
    assert.deepEqual(found.rows.map((row) => row.id), ['brand', 'business'])
    assert.equal(found.rows[0].hostEntry, resolve(root, 'plugins', 'brand', 'src', 'index.js'))
    assert.equal(found.rows[0].patchPaths.length, 1)
    assert.deepEqual(found.skipped.map((item) => [item.id, item.reason]), [
      ['views', 'not-built-or-missing-entry'],
      ['memory', 'disabled'],
    ])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('renderPluginOverlay emits absolute quoted host entry paths and escapes single quotes', () => {
  const text = renderPluginOverlay([
    { id: 'brand', dir: '/tmp/brand', hostEntry: 'C:/work/it\'s-brand/src/index.js', patchPaths: [], packageName: 'brand' },
    { id: 'memory', dir: '/tmp/memory', hostEntry: 'C:/work/memory/lib/host.js', patchPaths: [], packageName: 'memory' },
  ])
  assert.match(text, /^- insert:\n/m)
  assert.ok(text.includes("C:/work/it''s-brand/src/index.js"))
  assert.ok(text.includes("'C:/work/memory/lib/host.js'"))
  assert.equal(text.includes('\r\n'), false)
})

test('default plugin list names the four production workbench plugins in stable order and excludes the dev views preview', () => {
  assert.deepEqual(DEFAULT_WORKBENCH_PLUGINS.map((item) => item.id), [
    'no996-workbench-brand',
    'no996-workbench-memory',
    'no996-workbench-knowledge',
    'no996-workbench-business',
  ])
  assert.equal(DEFAULT_WORKBENCH_PLUGINS.some((item) => item.id === 'no996-workbench-views'), false)
  assert.equal(DEFAULT_WORKBENCH_PLUGINS.some((item) => item.dir === 'plugins/workbench-views'), false)
})

test('dev preview package is loaded only through explicit pluginSpecs and never in defaults', async () => {
  // The real plugin directory stays discoverable/built for explicit dev acceptance.
  const realPreview = discoverPluginRows(process.cwd(), [
    { id: 'no996-workbench-views', dir: 'plugins/workbench-views' },
  ], [])
  assert.deepEqual(realPreview.rows.map((row) => row.id), ['no996-workbench-views'])
  assert.deepEqual(realPreview.skipped, [])

  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-preview-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const cli = createStubRegistrar()
    const captures: CapturedHostStart[] = []
    const explicitSpecs = [
      ...DEFAULT_WORKBENCH_PLUGINS,
      { id: 'no996-workbench-views', dir: 'plugins/workbench-views' },
    ]
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      pluginSpecs: explicitSpecs,
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
    })
    assert.deepEqual(factory.pluginSummary.rows.map((row) => row.id), [
      'no996-workbench-brand',
      MEMORY_ID,
      KNOWLEDGE_ID,
      'no996-workbench-business',
      'no996-workbench-views',
    ])
    assert.deepEqual([...factory.pluginSummary.managedBundles], [MEMORY_ID, KNOWLEDGE_ID])
    const instance = await factory.runtimeFactory.start(spaceRequest(root, 'space-preview'))
    assert.deepEqual(captures[0].overlayIds, [
      'no996-workbench-brand',
      'no996-workbench-business',
      'no996-workbench-views',
    ])
    // The preview sits in the runtime overlay only; it is never registered as a managed official bundle.
    assert.deepEqual(cli.calls[0], [
      resolve(root, 'plugins/workbench-memory'),
      resolve(root, 'plugins/workbench-knowledge'),
    ])
    await instance.close()

    // The default factory on the same fixture must not load the preview package.
    const capturesDefault: CapturedHostStart[] = []
    const defaultFactory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: createStubRegistrar().runPluginAdd,
      startHost: createFakeHostLauncher(capturesDefault),
    })
    assert.equal(defaultFactory.pluginSummary.rows.some((row) => row.id === 'no996-workbench-views'), false)
    const defaultInstance = await defaultFactory.runtimeFactory.start(spaceRequest(root, 'space-default'))
    assert.deepEqual(capturesDefault[0].overlayIds, ['no996-workbench-brand', 'no996-workbench-business'])
    await defaultInstance.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('resolveDefaultDataRoot prefers explicit env and chooses product-owned roots', () => {
  assert.equal(resolveDefaultDataRoot({ WORKBENCH_HOME: 'C:/data/no996-test' }, 'win32'), resolve('C:/data/no996-test'))
  assert.equal(resolveDefaultDataRoot({ LOCALAPPDATA: 'C:/Users/tester/AppData/Local' }, 'win32'), resolve('C:/Users/tester/AppData/Local', 'No996Workbench'))
  assert.equal(resolveDefaultDataRoot({ HOME: '/home/tester' }, 'linux'), resolve('/home/tester', '.no996-workbench'))
})

test('readSystemOverview lists 记忆 and 知识库 as builtin plugins and stays schema-valid', () => {
  const overview = readSystemOverview({ repoRoot: process.cwd() })
  const parsed = SystemOverviewSchema.parse(overview)
  assert.deepEqual(parsed.plugins.map((plugin) => plugin.id), [
    'no996-workbench-brand',
    'no996-workbench-views',
    'no996-workbench-memory',
    'no996-workbench-knowledge',
    'no996-workbench-business',
  ])
  const memory = parsed.plugins.find((plugin) => plugin.id === 'no996-workbench-memory')
  const knowledge = parsed.plugins.find((plugin) => plugin.id === 'no996-workbench-knowledge')
  assert.equal(memory?.name, '记忆')
  assert.equal(memory?.kind, 'memory')
  assert.equal(knowledge?.name, '知识库')
  assert.equal(knowledge?.kind, 'tool')
  assert.equal(knowledge?.source, 'builtin')
  const views = parsed.plugins.find((plugin) => plugin.id === 'no996-workbench-views')
  assert.equal(views?.enabled, false)
  assert.match(views?.statusLabel ?? '', /27 个开发预览资产/)
})

// ---------------------------------------------------------------------------
// 工作台装配：受管 bundle 走官方 profile 登记，其余插件保持 runtime overlay
// ---------------------------------------------------------------------------

interface CapturedHostStart {
  readonly patches: readonly string[]
  readonly overlayPath: string | null
  readonly overlayIds: readonly string[]
  readonly env: Readonly<Record<string, string | undefined>>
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

async function writeWorkbenchFixture(root: string): Promise<{ basePatch: string }> {
  await createBundlePlugin(root, 'plugins/workbench-brand', '@no996/workbench-brand')
  await createBundlePlugin(root, 'plugins/workbench-views', '@no996/workbench-views')
  await createBundlePlugin(root, 'plugins/workbench-memory', MEMORY_ID)
  await createBundlePlugin(root, 'plugins/workbench-knowledge', KNOWLEDGE_ID)
  await createBundlePlugin(root, 'plugins/workbench-business', 'no996-workbench-business')
  const basePatch = join(root, 'base.patch.yml')
  await writeFile(basePatch, '- insert: []\n')
  return { basePatch }
}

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

function createStubRegistrar(options: { fail?: boolean; output?: string } = {}) {
  const calls: string[][] = []
  const runPluginAdd = async (input: { dshHome: string; pluginDirs: readonly string[] }) => {
    calls.push([...input.pluginDirs])
    if (options.fail === true) {
      return { ok: false, exitCode: 1, timedOut: false, output: options.output ?? 'simulated failure' }
    }
    installBundlesLikeCli(input.dshHome, input.pluginDirs)
    return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
  }
  return { calls, runPluginAdd }
}

function createFakeHostLauncher(captures: CapturedHostStart[]) {
  return async (input: OfficialHostStartOptions): Promise<OfficialHost> => {
    const patches = [...(input.patches ?? [])]
    const overlayPath = patches.find((patch) => patch.endsWith('plugins.patch.yml')) ?? null
    const overlayText = overlayPath !== null && existsSync(overlayPath) ? readFileSync(overlayPath, 'utf8') : ''
    const overlayIds = [...overlayText.matchAll(/^\s*- id: (.+)$/gm)].map((match) => match[1].trim())
    captures.push({ patches, overlayPath, overlayIds, env: { ...(input.env ?? {}) } })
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
}

function spaceRequest(root: string, spaceId: string): SpaceStartRequest {
  const spaceDir = join(root, 'spaces', spaceId)
  return {
    spaceId,
    dshHome: join(spaceDir, 'dsh-home'),
    workspace: join(spaceDir, 'workspace'),
    workbench: join(spaceDir, 'workbench'),
    state: join(spaceDir, 'state'),
    signal: new AbortController().signal,
  }
}

test('adapter registers memory and knowledge as official bundles and keeps them out of the runtime overlay', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-bundle-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const cli = createStubRegistrar()
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    assert.deepEqual(factory.pluginSummary.rows.map((row) => row.id), [
      'no996-workbench-brand',
      MEMORY_ID,
      KNOWLEDGE_ID,
      'no996-workbench-business',
    ])
    assert.deepEqual([...factory.pluginSummary.managedBundles], [MEMORY_ID, KNOWLEDGE_ID])

    const request = spaceRequest(root, 'space-a')
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(cli.calls[0], [
      resolve(root, 'plugins/workbench-memory'),
      resolve(root, 'plugins/workbench-knowledge'),
    ])
    assert.equal(captures.length, 1)
    assert.deepEqual(captures[0].overlayIds, [
      'no996-workbench-brand',
      'no996-workbench-business',
    ])
    assert.ok(captures[0].patches.includes(basePatch))
    assert.equal(captures[0].patches.length, 2)
    const profileDir = join(request.dshHome, 'profiles', 'web')
    const profile = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>
      dsh: { profile: { bundles: string[] } }
    }
    assert.equal(profile.dependencies[MEMORY_ID], `link:${resolve(root, 'plugins/workbench-memory')}`)
    assert.equal(profile.dependencies[KNOWLEDGE_ID], `link:${resolve(root, 'plugins/workbench-knowledge')}`)
    assert.ok(profile.dsh.profile.bundles.includes(MEMORY_ID))
    assert.ok(profile.dsh.profile.bundles.includes(KNOWLEDGE_ID))
    assert.equal(realpathSync(join(profileDir, 'node_modules', MEMORY_ID)), realpathSync(join(root, 'plugins/workbench-memory')))
    assert.equal(captures[0].env.WORKBENCH_MEMORY_DATA_ROOT, request.workbench)
    const overlayEvents = events.filter((event) => event.type === 'plugin-overlay').map((event) => event.detail)
    assert.deepEqual(overlayEvents, [
      'no996-workbench-brand',
      'no996-workbench-business',
    ])
    assert.deepEqual(
      events.filter((event) => event.type === 'bundle-registered').map((event) => event.detail).sort(),
      [`${KNOWLEDGE_ID}:${KNOWLEDGE_ID}:added`, `${MEMORY_ID}:${MEMORY_ID}:added`],
    )
    await instance.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('adapter disabledPlugins installs the managed bundle but leaves it disabled and out of overlay', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-disabled-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const cli = createStubRegistrar()
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      disabledPlugins: [MEMORY_ID],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    // 兼容视图：disabled 的受管插件仍记为 skipped（不加载），但运行时仍会安装为停用 bundle。
    assert.deepEqual(factory.pluginSummary.rows.map((row) => row.id), [
      'no996-workbench-brand',
      KNOWLEDGE_ID,
      'no996-workbench-business',
    ])
    assert.deepEqual(factory.pluginSummary.skipped, [{ id: MEMORY_ID, reason: 'disabled' }])

    const request = spaceRequest(root, 'space-a')
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(cli.calls[0], [
      resolve(root, 'plugins/workbench-memory'),
      resolve(root, 'plugins/workbench-knowledge'),
    ])
    const profileDir = join(request.dshHome, 'profiles', 'web')
    const profile = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>
      dsh: { profile: { bundles: string[] } }
    }
    assert.equal(typeof profile.dependencies[MEMORY_ID], 'string')
    assert.equal(typeof profile.dependencies[KNOWLEDGE_ID], 'string')
    assert.equal(profile.dsh.profile.bundles.includes(MEMORY_ID), false)
    assert.equal(profile.dsh.profile.bundles.includes(KNOWLEDGE_ID), true)
    assert.equal(existsSync(join(profileDir, 'node_modules', MEMORY_ID, 'package.json')), true)
    assert.deepEqual(captures[0].overlayIds, [
      'no996-workbench-brand',
      'no996-workbench-business',
    ])
    assert.ok(events.some((event) => event.type === 'bundle-disabled' && event.detail === `${MEMORY_ID}:${MEMORY_ID}:disabled-by-option`))
    await instance.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('adapter registration failure falls back to overlay only for enabled bundles and reports sanitized failure', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-fail-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const request = spaceRequest(root, 'space-a')
    const cli = createStubRegistrar({ fail: true, output: `EACCES linking ${request.dshHome}\\profiles\\web` })
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      disabledPlugins: [MEMORY_ID],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(existsSync(join(request.dshHome, 'profiles', 'web', 'package.json')), false)
    assert.deepEqual(captures[0].overlayIds, [
      'no996-workbench-brand',
      KNOWLEDGE_ID,
      'no996-workbench-business',
    ])
    const failed = events.find((event) => event.type === 'bundle-failed')
    assert.ok(failed?.detail?.includes('<DSH_HOME>'))
    assert.equal(failed?.detail?.includes(request.dshHome), false)
    assert.ok(events.some((event) => event.type === 'plugin-skipped' && event.detail === `${MEMORY_ID}:bundle-registration-failed`))
    await instance.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('adapter disableAllPlugins never registers bundles, writes no overlay, and deselects existing registrations', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-baseline-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const cli = createStubRegistrar()
    const captures: CapturedHostStart[] = []
    const request = spaceRequest(root, 'space-baseline')
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      disableAllPlugins: true,
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
    })
    assert.deepEqual(factory.pluginSummary.rows, [])
    assert.equal(factory.pluginSummary.skipped.every((item) => item.reason === 'all-disabled'), true)
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(cli.calls.length, 0)
    assert.equal(existsSync(join(request.dshHome, 'profiles')), false)
    assert.deepEqual(captures[0].overlayIds, [])
    assert.equal(captures[0].overlayPath, null)
    assert.deepEqual(captures[0].patches, [basePatch])
    await instance.close()

    // 复用已登记过 bundle 的 HOME 时，baseline 仅取消选择、不删依赖/链接。
    installBundlesLikeCli(request.dshHome, [
      resolve(root, 'plugins/workbench-memory'),
      resolve(root, 'plugins/workbench-knowledge'),
    ])
    const captures2: CapturedHostStart[] = []
    const factory2 = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      disableAllPlugins: true,
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures2),
    })
    const instance2 = await factory2.runtimeFactory.start({ ...request, signal: new AbortController().signal })
    assert.equal(cli.calls.length, 0)
    assert.deepEqual(captures2[0].overlayIds, [])
    const manifest = JSON.parse(readFileSync(join(request.dshHome, 'profiles', 'web', 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>
      dsh: { profile: { bundles: string[] } }
    }
    assert.deepEqual(manifest.dsh.profile.bundles, ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'])
    assert.deepEqual(Object.keys(manifest.dependencies).sort(), [KNOWLEDGE_ID, MEMORY_ID].sort())
    await instance2.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
