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
import { writeProfileBundleSelection } from '../../../server/workbench-app/bundle-registration.ts'
import type { OfficialPluginAddRunner } from '../../../server/workbench-app/bundle-registration.ts'
import type { OfficialHost, OfficialHostStartOptions } from '../../../server/native/index.ts'
import type { SpaceStartRequest } from '../../../shared/space-contract.ts'
import { SystemOverviewSchema } from '../../../shared/system-contract.ts'
import { readSystemOverview } from '../../../server/business/system-overview.ts'

const MEMORY_ID = 'no996-workbench-memory'
const KNOWLEDGE_ID = 'no996-workbench-knowledge'
const TEAM_PRESETS_ID = 'no996-workbench-team-presets'
const CODEX_ID = 'no996-codex-subscription'
const VIDEO_ID = 'no996-video-editor'
const MANAGED_BUNDLE_IDS = [MEMORY_ID, KNOWLEDGE_ID, TEAM_PRESETS_ID, CODEX_ID, VIDEO_ID] as const
const MANAGED_BUNDLE_PACKAGES = [MEMORY_ID, KNOWLEDGE_ID, TEAM_PRESETS_ID, 'dsh-codex-subscription', '@newbiecheng/dsh-no996-editor'] as const

function managedDirs(root: string): string[] {
  return [
    resolve(root, 'plugins/workbench-memory'),
    resolve(root, 'plugins/workbench-knowledge'),
    resolve(root, 'plugins/workbench-team-presets'),
    resolve(root, 'node_modules/dsh-codex-subscription'),
    resolve(root, 'node_modules/@newbiecheng/dsh-no996-editor'),
  ]
}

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

test('default plugin list names the eight production workbench plugins in stable order and excludes the dev views preview', () => {
  assert.deepEqual(DEFAULT_WORKBENCH_PLUGINS.map((item) => item.id), [
    'no996-workbench-sidebar',
    'no996-workbench-brand',
    'no996-workbench-memory',
    'no996-workbench-knowledge',
    'no996-workbench-business',
    'no996-workbench-team-presets',
    CODEX_ID,
    VIDEO_ID,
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
      TEAM_PRESETS_ID,
      CODEX_ID,
      VIDEO_ID,
      'no996-workbench-views',
    ])
    assert.deepEqual([...factory.pluginSummary.managedBundles], [...MANAGED_BUNDLE_IDS])
    const instance = await factory.runtimeFactory.start(spaceRequest(root, 'space-preview'))
    assert.deepEqual(captures[0].overlayIds, [
      'no996-workbench-brand',
      'no996-workbench-business',
      'no996-workbench-views',
    ])
    // The preview sits in the runtime overlay only; it is never registered as a managed official bundle.
    assert.deepEqual(cli.calls[0], managedDirs(root))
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
  readonly spaceId: string | undefined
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
  await createBundlePlugin(root, 'plugins/workbench-team-presets', TEAM_PRESETS_ID)
  await createBundlePlugin(root, 'node_modules/dsh-codex-subscription', 'dsh-codex-subscription')
  await createBundlePlugin(root, 'node_modules/@newbiecheng/dsh-no996-editor', '@newbiecheng/dsh-no996-editor')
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

function createStubRegistrar(options: { fail?: boolean; output?: string; delayMs?: number } = {}) {
  const calls: string[][] = []
  const runPluginAdd = async (input: { dshHome: string; pluginDirs: readonly string[] }) => {
    calls.push([...input.pluginDirs])
    if (options.delayMs !== undefined) await new Promise((done) => setTimeout(done, options.delayMs))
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
    captures.push({
      spaceId: input.env?.NO996_SPACE_ID,
      patches,
      overlayPath,
      overlayIds,
      env: { ...(input.env ?? {}) },
    })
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
      TEAM_PRESETS_ID,
      CODEX_ID,
      VIDEO_ID,
    ])
    assert.deepEqual([...factory.pluginSummary.managedBundles], [...MANAGED_BUNDLE_IDS])

    const request = spaceRequest(root, 'space-a')
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(cli.calls[0], managedDirs(root))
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
    assert.equal(typeof profile.dependencies['dsh-codex-subscription'], 'string')
    assert.equal(typeof profile.dependencies['@newbiecheng/dsh-no996-editor'], 'string')
    assert.ok(profile.dsh.profile.bundles.includes(MEMORY_ID))
    assert.ok(profile.dsh.profile.bundles.includes(KNOWLEDGE_ID))
    // 默认启用：全部 5 个默认预装受管核心 bundle 首次登记即启用。
    for (const packageName of MANAGED_BUNDLE_PACKAGES) {
      assert.ok(profile.dsh.profile.bundles.includes(packageName), `expected ${packageName} enabled by default`)
    }
    assert.equal(realpathSync(join(profileDir, 'node_modules', MEMORY_ID)), realpathSync(join(root, 'plugins/workbench-memory')))
    assert.equal(captures[0].env.WORKBENCH_MEMORY_DATA_ROOT, request.workbench)
    const overlayEvents = events.filter((event) => event.type === 'plugin-overlay').map((event) => event.detail)
    assert.deepEqual(overlayEvents, [
      'no996-workbench-brand',
      'no996-workbench-business',
    ])
    assert.deepEqual(
      events.filter((event) => event.type === 'bundle-registered').map((event) => event.detail).sort(),
      [
        `${KNOWLEDGE_ID}:${KNOWLEDGE_ID}:added`,
        `${MEMORY_ID}:${MEMORY_ID}:added`,
        `${TEAM_PRESETS_ID}:${TEAM_PRESETS_ID}:added`,
        `${CODEX_ID}:dsh-codex-subscription:added`,
        `${VIDEO_ID}:@newbiecheng/dsh-no996-editor:added`,
      ].sort(),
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
      TEAM_PRESETS_ID,
      CODEX_ID,
      VIDEO_ID,
    ])
    assert.deepEqual(factory.pluginSummary.skipped, [
      { id: 'no996-workbench-sidebar', reason: 'not-installed' },
      { id: MEMORY_ID, reason: 'disabled' },
    ])

    const request = spaceRequest(root, 'space-a')
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(cli.calls[0], managedDirs(root))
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

test('adapter blocks startup with readable sanitized error when a required managed bundle cannot register', async () => {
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
    await assert.rejects(
      () => factory.runtimeFactory.start(request),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.match(error.message, /工作台核心插件暂不可用/)
        assert.match(error.message, /知识库/)
        assert.match(error.message, /registration-cli-failed/)
        // 被策略停用的记忆不列入阻断原因，错误也只含固定 id/短码，不含路径。
        assert.equal(error.message.includes(`记忆（${MEMORY_ID}`), false)
        assert.equal(error.message.includes(request.dshHome), false)
        assert.equal(error.message.includes(root), false)
        return true
      },
    )
    assert.equal(captures.length, 0, 'host must not start for a half-broken space')
    assert.equal(existsSync(join(request.dshHome, 'profiles', 'web', 'package.json')), false)
    assert.equal(cli.calls.length, 6, 'one batch attempt + one bounded per-entry retry for five managed bundles')
    assert.deepEqual(cli.calls[0], managedDirs(root))
    const failed = events.filter((event) => event.type === 'bundle-failed')
    assert.ok(failed.some((event) => event.detail?.includes('<DSH_HOME>') === true))
    assert.equal(events.some((event) => event.detail?.includes(request.dshHome) === true), false)
    assert.ok(failed.some((event) => event.detail?.startsWith('startup-blocked:') === true))
    assert.ok(events.some((event) => event.type === 'plugin-skipped'
      && event.detail === `${KNOWLEDGE_ID}:bundle-registration-failed:registration-cli-failed`))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('adapter retries transient registration failure and starts normally once recovered', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-retry-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    let calls = 0
    const runAdd: OfficialPluginAddRunner = async (input) => {
      calls += 1
      if (calls === 1) return { ok: false, exitCode: 1, timedOut: false, output: 'temporary profile lock' }
      installBundlesLikeCli(input.dshHome, input.pluginDirs)
      return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
    }
    const captures: CapturedHostStart[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: runAdd,
      startHost: createFakeHostLauncher(captures),
    })
    const request = spaceRequest(root, 'space-retry')
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(calls, 6, 'failed batch is followed by one retry per managed bundle')
    assert.equal(captures.length, 1)
    const bundles = readProfileBundles(request.dshHome)
    for (const packageName of MANAGED_BUNDLE_PACKAGES) {
      assert.ok(bundles.includes(packageName), `expected ${packageName} enabled after retry`)
    }
    await instance.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('adapter blocks startup with sanitized reason when a required managed bundle is missing or unbuilt', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-missing-required-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    rmSync(join(root, 'plugins/workbench-memory'), { recursive: true, force: true })
    const cli = createStubRegistrar()
    const captures: CapturedHostStart[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
    })
    const request = spaceRequest(root, 'space-missing')
    await assert.rejects(
      () => factory.runtimeFactory.start(request),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.match(error.message, /工作台核心插件暂不可用/)
        assert.match(error.message, /记忆（no996-workbench-memory，not-installed/)
        assert.equal(error.message.includes(root), false)
        return true
      },
    )
    assert.equal(captures.length, 0)
    // 其余 4 个核心 bundle 仍正常登记（不因一个缺失而伪造或跳过其余登记）。
    assert.equal(cli.calls.length, 1)
    assert.deepEqual(cli.calls[0], managedDirs(root).slice(1))
    const bundles = readProfileBundles(request.dshHome)
    for (const packageName of MANAGED_BUNDLE_PACKAGES.slice(1)) {
      assert.ok(bundles.includes(packageName), `expected ${packageName} registered`)
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('adapter allows startup when a user-disabled required bundle is broken and cannot be repaired', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-user-disabled-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const request = spaceRequest(root, 'space-a')
    const firstCli = createStubRegistrar()
    const firstFactory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: firstCli.runPluginAdd,
      startHost: createFakeHostLauncher([]),
    })
    const first = await firstFactory.runtimeFactory.start(request)
    await first.close()
    const profileDir = join(request.dshHome, 'profiles', 'web')
    assert.equal(writeProfileBundleSelection(profileDir, MEMORY_ID, false), true)
    rmSync(join(profileDir, 'node_modules', MEMORY_ID), { recursive: true, force: true })

    const calls: string[][] = []
    const runAdd: OfficialPluginAddRunner = async (input) => {
      calls.push([...input.pluginDirs])
      if (input.pluginDirs.some((dir) => resolve(dir) === resolve(root, 'plugins/workbench-memory'))) {
        return { ok: false, exitCode: 1, timedOut: false, output: 'repair failed' }
      }
      installBundlesLikeCli(input.dshHome, input.pluginDirs)
      return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
    }
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: runAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    const instance = await factory.runtimeFactory.start({ ...request, signal: new AbortController().signal })
    assert.equal(calls.length, 2, 'broken user-disabled link is retried once, then tolerated')
    assert.equal(captures.length, 1)
    assert.deepEqual(captures[0].overlayIds, ['no996-workbench-brand', 'no996-workbench-business'])
    assert.equal(readProfileBundles(request.dshHome).includes(MEMORY_ID), false, 'user disable is preserved')
    assert.equal(readProfileBundles(request.dshHome).includes(KNOWLEDGE_ID), true)
    assert.ok(events.some((event) => event.type === 'plugin-skipped'
      && event.detail === `${MEMORY_ID}:bundle-registration-failed:registration-cli-failed`))
    await instance.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('optional non-core managed bundle failure does not block startup or core bundles', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-optional-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const optionalId = 'no996-workbench-optional'
    await createBundlePlugin(root, 'plugins/workbench-optional', 'no996-optional-extra')
    const optionalDir = resolve(root, 'plugins/workbench-optional')
    const calls: string[][] = []
    const runAdd: OfficialPluginAddRunner = async (input) => {
      calls.push([...input.pluginDirs])
      if (input.pluginDirs.some((dir) => resolve(dir) === optionalDir)) {
        return { ok: false, exitCode: 1, timedOut: false, output: 'optional broken' }
      }
      installBundlesLikeCli(input.dshHome, input.pluginDirs)
      return { ok: true, exitCode: 0, timedOut: false, output: 'registered' }
    }
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      pluginSpecs: [...DEFAULT_WORKBENCH_PLUGINS, { id: optionalId, dir: 'plugins/workbench-optional' }],
      bundlePluginIds: [optionalId],
      runPluginAdd: runAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    const request = spaceRequest(root, 'space-optional')
    const instance = await factory.runtimeFactory.start(request)
    assert.equal(captures.length, 1)
    assert.deepEqual(captures[0].overlayIds, ['no996-workbench-brand', 'no996-workbench-business'])
    const bundles = readProfileBundles(request.dshHome)
    for (const packageName of MANAGED_BUNDLE_PACKAGES) {
      assert.ok(bundles.includes(packageName), `expected required ${packageName} enabled`)
    }
    assert.equal(bundles.includes(optionalId), false)
    assert.ok(calls.some((dirs) => dirs.length === 1 && resolve(dirs[0]) === optionalDir))
    assert.ok(events.some((event) => event.type === 'plugin-skipped'
      && event.detail === `${optionalId}:bundle-registration-failed:registration-cli-failed`))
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
      resolve(root, 'plugins/workbench-team-presets'),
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
    assert.deepEqual(Object.keys(manifest.dependencies).sort(), [KNOWLEDGE_ID, MEMORY_ID, TEAM_PRESETS_ID].sort())
    await instance2.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

function readProfileBundles(dshHome: string): string[] {
  const manifest = JSON.parse(readFileSync(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8')) as {
    dependencies: Record<string, string>
    dsh: { profile: { bundles: string[] } }
  }
  return manifest.dsh.profile.bundles
}

function readProfileDependencies(dshHome: string): Record<string, string> {
  const manifest = JSON.parse(readFileSync(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8')) as {
    dependencies: Record<string, string>
  }
  return manifest.dependencies
}

test('per-space plugin policy isolates concurrent runtime overlays and managed bundle selections', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-space-policy-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const cli = createStubRegistrar({ delayMs: 20 })
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    const requestA: SpaceStartRequest = {
      ...spaceRequest(root, 'space-a'),
      disabledPlugins: ['no996-workbench-brand', MEMORY_ID],
    }
    // B 用包名别名指定 business；规范化为 canonical row id 后应只影响 B。
    const requestB: SpaceStartRequest = {
      ...spaceRequest(root, 'space-b'),
      disabledPlugins: ['@no996/workbench-business', KNOWLEDGE_ID],
    }
    const [instanceA, instanceB] = await Promise.all([
      factory.runtimeFactory.start(requestA),
      factory.runtimeFactory.start(requestB),
    ])
    const captureA = captures.find((item) => item.spaceId === 'space-a')
    const captureB = captures.find((item) => item.spaceId === 'space-b')
    assert.ok(captureA !== undefined && captureB !== undefined, 'each space starts its own host')
    assert.equal(captures.length, 2)
    assert.deepEqual(captureA.overlayIds, ['no996-workbench-business'])
    assert.deepEqual(captureB.overlayIds, ['no996-workbench-brand'])
    assert.notEqual(captureA.overlayPath, captureB.overlayPath)
    assert.ok(captureA.overlayPath?.startsWith(join(requestA.workbench, '.runtime')))
    assert.ok(captureB.overlayPath?.startsWith(join(requestB.workbench, '.runtime')))
    // 两个启动都结束后重读 overlay 文件，证明并发启动没有互相覆盖。
    const overlayTextA = readFileSync(captureA.overlayPath!, 'utf8')
    const overlayTextB = readFileSync(captureB.overlayPath!, 'utf8')
    assert.ok(overlayTextA.includes('no996-workbench-business'))
    assert.equal(overlayTextA.includes('no996-workbench-brand'), false)
    assert.equal(overlayTextA.includes(MEMORY_ID), false)
    assert.ok(overlayTextB.includes('no996-workbench-brand'))
    assert.equal(overlayTextB.includes('no996-workbench-business'), false)
    assert.equal(overlayTextB.includes(KNOWLEDGE_ID), false)

    // A 的受管 bundle：记忆停用；知识库/团队预设启用。B：知识库停用；记忆/团队预设启用。
    assert.equal(cli.calls.length, 2)
    for (const capture of [captureA, captureB]) {
      assert.equal(capture.overlayIds.some((id) => [MEMORY_ID, KNOWLEDGE_ID, TEAM_PRESETS_ID].includes(id)), false)
    }
    const bundlesA = readProfileBundles(requestA.dshHome)
    const bundlesB = readProfileBundles(requestB.dshHome)
    assert.equal(bundlesA.includes(MEMORY_ID), false)
    assert.equal(bundlesA.includes(KNOWLEDGE_ID), true)
    assert.equal(bundlesA.includes(TEAM_PRESETS_ID), true)
    assert.equal(bundlesB.includes(MEMORY_ID), true)
    assert.equal(bundlesB.includes(KNOWLEDGE_ID), false)
    assert.equal(bundlesB.includes(TEAM_PRESETS_ID), true)
    // 禁用只是移出选择；依赖、链接和空间数据保留。
    assert.equal(typeof readProfileDependencies(requestA.dshHome)[MEMORY_ID], 'string')
    assert.equal(typeof readProfileDependencies(requestB.dshHome)[KNOWLEDGE_ID], 'string')
    assert.equal(existsSync(join(requestA.dshHome, 'profiles', 'web', 'node_modules', MEMORY_ID, 'package.json')), true)
    assert.equal(existsSync(join(requestB.dshHome, 'profiles', 'web', 'node_modules', KNOWLEDGE_ID, 'package.json')), true)

    // 事件带正确的 spaceId，不串空间。
    assert.deepEqual(
      events.filter((event) => event.type === 'plugin-overlay' && event.spaceId === 'space-a').map((event) => event.detail),
      ['no996-workbench-business'],
    )
    assert.deepEqual(
      events.filter((event) => event.type === 'plugin-overlay' && event.spaceId === 'space-b').map((event) => event.detail),
      ['no996-workbench-brand'],
    )
    assert.ok(events.some((event) => event.spaceId === 'space-a' && event.type === 'bundle-disabled' && event.detail === `${MEMORY_ID}:${MEMORY_ID}:disabled-by-option`))
    assert.ok(events.some((event) => event.spaceId === 'space-b' && event.type === 'bundle-disabled' && event.detail === `${KNOWLEDGE_ID}:${KNOWLEDGE_ID}:disabled-by-option`))
    const overlayOrSkipped = (event: RuntimeAdapterEvent): boolean =>
      event.type === 'plugin-overlay' || event.type === 'plugin-skipped'
    assert.equal(events.some((event) => event.spaceId === 'space-a' && overlayOrSkipped(event)
      && event.detail?.includes(KNOWLEDGE_ID) === true), false)
    assert.equal(events.some((event) => event.spaceId === 'space-b' && overlayOrSkipped(event)
      && event.detail?.includes(MEMORY_ID) === true), false)
    // 同步 pluginSummary 保持全局默认基线（不代表每空间最终状态），不被空间策略污染。
    assert.deepEqual(factory.pluginSummary.rows.map((row) => row.id), [
      'no996-workbench-brand',
      MEMORY_ID,
      KNOWLEDGE_ID,
      'no996-workbench-business',
      TEAM_PRESETS_ID,
      CODEX_ID,
      VIDEO_ID,
    ])
    await instanceA.close()
    await instanceB.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('space policy disable persists across restarts, restore only re-enables policy-disabled bundles, and respects user-disabled bundles', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-space-restore-'))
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
    const request = spaceRequest(root, 'space-a')
    const policyStatePath = join(request.state, 'plugin-policy.json')

    // 1) 策略停用记忆：登记时安装但移出选择，记录由策略停用的 bundle。
    const first = await factory.runtimeFactory.start({ ...request, disabledPlugins: [MEMORY_ID] })
    assert.equal(existsSync(policyStatePath), true)
    assert.deepEqual(
      (JSON.parse(readFileSync(policyStatePath, 'utf8')) as { policyDisabled: string[] }).policyDisabled,
      [MEMORY_ID],
    )
    assert.equal(readProfileBundles(request.dshHome).includes(MEMORY_ID), false)
    assert.equal(readProfileBundles(request.dshHome).includes(KNOWLEDGE_ID), true)
    await first.close()
    assert.equal(cli.calls.length, 1)

    // 2) 重启仍是同一空间策略：保持停用、不重复调用 CLI、不误恢复。
    const beforeRestart = events.length
    const second = await factory.runtimeFactory.start({ ...request, disabledPlugins: [MEMORY_ID] })
    assert.equal(cli.calls.length, 1)
    assert.equal(readProfileBundles(request.dshHome).includes(MEMORY_ID), false)
    assert.deepEqual(
      (JSON.parse(readFileSync(policyStatePath, 'utf8')) as { policyDisabled: string[] }).policyDisabled,
      [MEMORY_ID],
    )
    assert.equal(events.slice(beforeRestart).some((event) => event.type === 'bundle-enabled'), false)
    await second.close()

    // 模拟用户通过官方「插件 → 已安装」停用知识库。
    const profileDir = join(request.dshHome, 'profiles', 'web')
    assert.equal(writeProfileBundleSelection(profileDir, KNOWLEDGE_ID, false), true)

    // 3) 空间策略解除：只恢复此前由策略停用的记忆；用户停用的知识库保持停用。
    const third = await factory.runtimeFactory.start({ ...request, disabledPlugins: [] })
    const bundlesAfterRestore = readProfileBundles(request.dshHome)
    assert.equal(bundlesAfterRestore.includes(MEMORY_ID), true)
    assert.equal(bundlesAfterRestore.includes(KNOWLEDGE_ID), false)
    assert.equal(bundlesAfterRestore.includes(TEAM_PRESETS_ID), true)
    assert.deepEqual(
      (JSON.parse(readFileSync(policyStatePath, 'utf8')) as { policyDisabled: string[] }).policyDisabled,
      [],
    )
    assert.ok(events.some((event) => event.spaceId === 'space-a' && event.type === 'bundle-enabled'
      && event.detail === `${MEMORY_ID}:${MEMORY_ID}:policy-restored`))
    assert.equal(events.some((event) => event.type === 'bundle-enabled' && event.detail?.includes(KNOWLEDGE_ID)), false)
    await third.close()

    // 4) 再停用团队预设：只移出团队预设；记忆保持启用、用户停用的知识库仍保持停用。
    const fourth = await factory.runtimeFactory.start({ ...request, disabledPlugins: [TEAM_PRESETS_ID] })
    assert.equal(readProfileBundles(request.dshHome).includes(TEAM_PRESETS_ID), false)
    assert.equal(readProfileBundles(request.dshHome).includes(MEMORY_ID), true)
    assert.equal(readProfileBundles(request.dshHome).includes(KNOWLEDGE_ID), false)
    assert.deepEqual(
      (JSON.parse(readFileSync(policyStatePath, 'utf8')) as { policyDisabled: string[] }).policyDisabled,
      [TEAM_PRESETS_ID],
    )
    await fourth.close()

    // 5) 再次解除：团队预设恢复启用；记忆仍启用；用户停用的知识库仍停用。
    const fifth = await factory.runtimeFactory.start({ ...request, disabledPlugins: [] })
    const finalBundles = readProfileBundles(request.dshHome)
    assert.equal(finalBundles.includes(TEAM_PRESETS_ID), true)
    assert.equal(finalBundles.includes(MEMORY_ID), true)
    assert.equal(finalBundles.includes(KNOWLEDGE_ID), false)
    assert.ok(events.some((event) => event.type === 'bundle-enabled' && event.detail === `${TEAM_PRESETS_ID}:${TEAM_PRESETS_ID}:policy-restored`))
    assert.equal(cli.calls.length, 1, 'all state transitions edit only profile bundles selection')
    await fifth.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('global disabledPlugins has priority and unions with per-space policy', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-global-union-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const cli = createStubRegistrar()
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      disabledPlugins: ['no996-workbench-brand', MEMORY_ID],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    // 同步基线摘要仍反映全局选项。
    assert.deepEqual(factory.pluginSummary.rows.map((row) => row.id), [
      KNOWLEDGE_ID,
      'no996-workbench-business',
      TEAM_PRESETS_ID,
      CODEX_ID,
      VIDEO_ID,
    ])
    assert.deepEqual(factory.pluginSummary.skipped, [
      { id: 'no996-workbench-sidebar', reason: 'not-installed' },
      { id: 'no996-workbench-brand', reason: 'disabled' },
      { id: MEMORY_ID, reason: 'disabled' },
    ])

    // A 没有空间级禁用：全局 brand 仍被排除，全局 memory 仍停用。
    const requestA = spaceRequest(root, 'space-a')
    const instanceA = await factory.runtimeFactory.start(requestA)
    const captureA = captures.find((item) => item.spaceId === 'space-a')!
    assert.deepEqual(captureA.overlayIds, ['no996-workbench-business'])
    assert.equal(readProfileBundles(requestA.dshHome).includes(MEMORY_ID), false)
    assert.equal(readProfileBundles(requestA.dshHome).includes(KNOWLEDGE_ID), true)
    assert.equal(readProfileBundles(requestA.dshHome).includes(TEAM_PRESETS_ID), true)
    await instanceA.close()

    // B 额外空间级禁用 knowledge 和 business：有效集合 = 全局 ∪ 空间 → overlay 为空、记忆与知识库都停用。
    const requestB: SpaceStartRequest = {
      ...spaceRequest(root, 'space-b'),
      disabledPlugins: [KNOWLEDGE_ID, 'no996-workbench-business'],
    }
    const instanceB = await factory.runtimeFactory.start(requestB)
    const captureB = captures.find((item) => item.spaceId === 'space-b')!
    assert.deepEqual(captureB.overlayIds, [])
    assert.equal(captureB.overlayPath, null)
    assert.deepEqual(captureB.patches, [basePatch])
    assert.equal(readProfileBundles(requestB.dshHome).includes(MEMORY_ID), false)
    assert.equal(readProfileBundles(requestB.dshHome).includes(KNOWLEDGE_ID), false)
    assert.equal(readProfileBundles(requestB.dshHome).includes(TEAM_PRESETS_ID), true)
    // 全局 brand 被排除的 skipped 事件在 A、B 两次启动里都报告；B 还额外报告 knowledge/business 的禁用。
    assert.ok(events.some((event) => event.spaceId === 'space-a' && event.type === 'plugin-skipped' && event.detail === 'no996-workbench-brand:disabled'))
    assert.ok(events.some((event) => event.spaceId === 'space-b' && event.type === 'plugin-skipped' && event.detail === 'no996-workbench-business:disabled'))
    assert.ok(events.some((event) => event.spaceId === 'space-b' && event.type === 'bundle-disabled'
      && event.detail === `${KNOWLEDGE_ID}:${KNOWLEDGE_ID}:disabled-by-option`))
    await instanceB.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('required bundle registration failure blocks both spaces under per-space policy with sanitized reasons', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-adapter-policy-fallback-'))
  try {
    const { basePatch } = await writeWorkbenchFixture(root)
    const captures: CapturedHostStart[] = []
    const events: RuntimeAdapterEvent[] = []
    const requestA: SpaceStartRequest = {
      ...spaceRequest(root, 'space-a'),
      disabledPlugins: [MEMORY_ID],
    }
    const cli = createStubRegistrar({ fail: true, output: `EACCES linking ${requestA.dshHome}\\profiles\\web` })
    const factory = createOfficialRuntimeFactory({
      repoRoot: root,
      basePatches: [basePatch],
      runPluginAdd: cli.runPluginAdd,
      startHost: createFakeHostLauncher(captures),
      onEvent: (event) => events.push(event),
    })
    const requestB = spaceRequest(root, 'space-b')
    await assert.rejects(
      () => factory.runtimeFactory.start(requestA),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.match(error.message, /工作台核心插件暂不可用/)
        assert.match(error.message, /知识库/)
        assert.match(error.message, /registration-cli-failed/)
        assert.equal(error.message.includes(`记忆（${MEMORY_ID}`), false)
        assert.equal(error.message.includes(requestA.dshHome), false)
        return true
      },
    )
    await assert.rejects(
      () => factory.runtimeFactory.start(requestB),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.match(error.message, /记忆（no996-workbench-memory，registration-cli-failed/)
        assert.equal(error.message.includes(requestA.dshHome), false)
        assert.equal(error.message.includes(root), false)
        return true
      },
    )
    assert.equal(captures.length, 0, 'no half-broken host starts in either space')
    assert.equal(cli.calls.length, 12, 'per space: one batch attempt + one per-entry retry for five bundles')
    assert.equal(existsSync(join(requestA.dshHome, 'profiles', 'web', 'package.json')), false)
    assert.equal(existsSync(join(requestB.dshHome, 'profiles', 'web', 'package.json')), false)
    assert.ok(events.some((event) => event.spaceId === 'space-a' && event.type === 'plugin-skipped'
      && event.detail === `${KNOWLEDGE_ID}:bundle-registration-failed:registration-cli-failed`))
    assert.ok(events.some((event) => event.spaceId === 'space-b' && event.type === 'plugin-skipped'
      && event.detail === `${MEMORY_ID}:bundle-registration-failed:registration-cli-failed`))
    assert.ok(events.some((event) => event.spaceId === 'space-a' && event.type === 'bundle-failed' && event.detail?.includes('<DSH_HOME>') === true))
    assert.equal(events.some((event) => event.detail?.includes(requestA.dshHome) === true), false)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
