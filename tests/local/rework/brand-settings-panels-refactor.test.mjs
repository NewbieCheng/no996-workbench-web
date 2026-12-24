/**
 * E3 refactor contract tests for brand settings sections and sidebar panels.
 * Offline only: synthetic snapshots, pure model checks, and React SSR through
 * in-memory bundles. No DSH launch, no network, no model calls, no credentials.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (relativePath) => readFileSync(resolve(repoRoot, relativePath), 'utf8')
const loadTs = (relativePath) => import(pathToFileURL(resolve(repoRoot, relativePath)).href)
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const providersModel = await loadTs('plugins/workbench-brand/src/client/providers/panels/providers-model.ts')
const extensionsConfig = await loadTs('plugins/workbench-brand/src/client/providers/panels/extensions-config.ts')
const extensionsModel = await loadTs('plugins/workbench-brand/src/client/providers/panels/extensions-model.ts')
const agentsConfig = await loadTs('plugins/workbench-brand/src/client/sidebar/panels/agents-config.ts')
const agentsModel = await loadTs('plugins/workbench-brand/src/client/sidebar/panels/agents-model.ts')
const toolsModel = await loadTs('plugins/workbench-brand/src/client/sidebar/panels/tools-model.ts')
const projectsModel = await loadTs('plugins/workbench-brand/src/client/sidebar/panels/projects-model.ts')
const aboutContent = await loadTs('plugins/workbench-brand/src/client/sidebar/panels/about-content.ts')
const providersApi = await loadTs('plugins/workbench-brand/src/client/stage3/providers-api.ts')

const ENTRY_FILES = [
  'plugins/workbench-brand/src/client/providers/ProvidersSection.tsx',
  'plugins/workbench-brand/src/client/providers/ExtensionsSettingsSection.tsx',
  'plugins/workbench-brand/src/client/sidebar/AgentsPanel.tsx',
  'plugins/workbench-brand/src/client/sidebar/ToolsPanel.tsx',
  'plugins/workbench-brand/src/client/sidebar/ProjectsPanel.tsx',
  'plugins/workbench-brand/src/client/sidebar/AboutFooterAction.tsx',
]
const PANEL_FILES = [
  'plugins/workbench-brand/src/client/providers/panels/providers-model.ts',
  'plugins/workbench-brand/src/client/providers/panels/ProviderGlyph.tsx',
  'plugins/workbench-brand/src/client/providers/panels/useProviderOverview.ts',
  'plugins/workbench-brand/src/client/providers/panels/extensions-config.ts',
  'plugins/workbench-brand/src/client/providers/panels/extensions-model.ts',
  'plugins/workbench-brand/src/client/providers/panels/ExtensionsChrome.tsx',
  'plugins/workbench-brand/src/client/providers/panels/ExtensionsRows.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/agents-config.ts',
  'plugins/workbench-brand/src/client/sidebar/panels/agents-model.ts',
  'plugins/workbench-brand/src/client/sidebar/panels/AgentsCards.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/tools-model.ts',
  'plugins/workbench-brand/src/client/sidebar/panels/ToolsCards.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/projects-model.ts',
  'plugins/workbench-brand/src/client/sidebar/panels/ProjectsCards.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/about-content.ts',
  'plugins/workbench-brand/src/client/sidebar/panels/AboutDialog.tsx',
]

const componentCache = new Map()
const primitivesStub = {
  name: 'brand-settings-primitives-stub',
  setup(builder) {
    builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'brand-settings-stub',
    }))
    builder.onLoad({ filter: /.*/, namespace: 'brand-settings-stub' }, () => ({
      loader: 'js',
      contents: [
        'export const Tooltip = ({ children }) => children ?? null;',
        'export const Switch = () => null;',
        'export const Modal = () => null;',
        'export const IconCheckOutlineRegular = () => null;',
        'export const IconChevronDownOutlineRegular = () => null;',
        'export const IconChevronLeftOutlineRegular = () => null;',
        'export const IconChevronRightOutlineRegular = () => null;',
        'export const IconCloseOutlineRegular = () => null;',
        'export const IconInfoOutlineRegular = () => null;',
        'export const IconSearchOutlineRegular = () => null;',
        'export const IconWarningOutlineRegular = () => null;',
      ].join('\n'),
    }))
  },
}

async function loadComponent(relativeEntry) {
  if (!componentCache.has(relativeEntry)) {
    const result = await build({
      entryPoints: [resolve(repoRoot, relativeEntry)],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      target: 'node20',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      external: ['react', 'react/jsx-runtime'],
      plugins: [primitivesStub],
      logLevel: 'silent',
    })
    const code = result.outputFiles[0].text
    const module = { exports: {} }
    new Function('require', 'module', 'exports', code)(require, module, module.exports)
    componentCache.set(relativeEntry, module.exports)
  }
  return componentCache.get(relativeEntry)
}

const render = (Component, props = {}) => renderToStaticMarkup(React.createElement(Component, props))

function baseOverview(overrides = {}) {
  return {
    liveRoutes: [],
    directory: [],
    defaultSelection: null,
    routableProviders: [],
    groups: [],
    failures: [],
    sources: { live: { ok: true }, directory: { ok: true }, catalog: { ok: true } },
    ...overrides,
  }
}

const SAMPLE_TEMPLATES = [
  {
    id: 't1',
    name: '模板一',
    tagline: '真实标语',
    description: '说明',
    roles: [
      { id: 'r1', name: '总指挥', presetId: 'p-lead', lead: true, reviewer: false },
      { id: 'r2', name: '文案岗', presetId: 'p-copy', lead: false, reviewer: false },
    ],
  },
]

test('entries delegate to panels modules, keep public exports, and panels stay read-only', () => {
  for (const file of [...ENTRY_FILES, ...PANEL_FILES]) {
    assert.equal(existsSync(resolve(repoRoot, file)), true, `missing ${file}`)
  }
  for (const entry of ENTRY_FILES) {
    assert.ok(read(entry).includes('./panels/'), `${entry} must delegate to ./panels/`)
  }

  const panelSources = (() => {
    const files = new Set(PANEL_FILES)
    for (const dir of [
      'plugins/workbench-brand/src/client/providers/panels',
      'plugins/workbench-brand/src/client/sidebar/panels',
    ]) {
      for (const name of readdirSync(resolve(repoRoot, dir))) {
        if (/\.(ts|tsx)$/.test(name)) files.add(`${dir}/${name}`)
      }
    }
    return [...files].map((file) => read(file)).join('\n')
  })()
  for (const forbidden of [
    'fetch(', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'document.cookie',
    'credentials/', 'settings/describe', 'settings/mutate', 'settings/update',
    'discoverModels', 'session/prompt', 'subagents/prompt', 'window.open',
    'dangerouslySetInnerHTML', 'postMessage', 'SAMPLE_', 'mockProjects', 'sampleProjects',
    'fakeMembers', 'fakeTasks',
  ]) {
    assert.equal(panelSources.includes(forbidden), false, `panels must not contain ${forbidden}`)
  }
  for (const entry of ENTRY_FILES) {
    assert.equal(/\bfetch\s*\(/.test(read(entry)), false, `${entry} keeps network reads out of direct entry`)
  }

  const providersSource = read(ENTRY_FILES[0])
  for (const needle of [
    "PROVIDERS_SECTION_ID = 'no996-providers'",
    "PROVIDERS_SECTION_LABEL = '模型接入'",
    'PROVIDERS_SECTION_ORDER = 11',
    'export function ProvidersHomeSummary(): null',
  ]) {
    assert.ok(providersSource.includes(needle), `ProvidersSection keeps ${needle}`)
  }
  const extensionsSource = read(ENTRY_FILES[1])
  for (const needle of [
    'EXTENSIONS_SECTION_ID', "EXTENSIONS_SECTION_LABEL = '预装与扩展插件'", 'EXTENSIONS_SECTION_ORDER = 11',
    'export { OPTIONAL_PLUGINS_META, PREINSTALLED_PLUGINS_META }', 'export type { BundleStatusLite }',
    'export function ExtensionsSettingsIcon',
  ]) {
    assert.ok(extensionsSource.includes(needle), `ExtensionsSettingsSection keeps ${needle}`)
  }
  for (const [index, symbol] of [
    [2, 'export function AgentsPanel'],
    [3, 'export function ToolsPanel'],
    [4, 'export function ProjectsPanel'],
    [5, 'export function AboutFooterAction'],
  ]) {
    assert.ok(read(ENTRY_FILES[index]).includes(symbol), `${ENTRY_FILES[index]} exports ${symbol}`)
  }
})

test('provider models map honest read-only states and keep facts whitelisted', () => {
  const present = { state: 'present' }
  const absent = { state: 'absent' }
  const unknown = { state: 'unknown' }
  assert.equal(providersModel.checkChipLabel(present, 'live'), 'live 路由已见')
  assert.equal(providersModel.checkChipLabel(absent, 'live'), '未见 live 路由')
  assert.equal(providersModel.checkChipLabel(unknown, 'live'), 'live 路由未知')
  assert.equal(providersModel.checkChipLabel(present, 'directory'), '目录可见')
  assert.equal(providersModel.checkChipLabel(absent, 'directory'), '目录未见')
  assert.equal(providersModel.checkChipLabel(unknown, 'directory'), '目录未知')
  assert.equal(providersModel.checkChipLabel(present, 'catalog'), '目录有模型')
  assert.equal(providersModel.checkChipLabel(absent, 'catalog'), '目录未列模型')
  assert.equal(providersModel.checkChipLabel(unknown, 'catalog'), '目录模型未知')

  assert.equal(providersModel.providerStatusText(true, null, null), '正在读取官方只读接口…')
  assert.equal(providersModel.providerStatusText(false, null, null), '尚未读取官方模型状态。')
  assert.equal(providersModel.providerStatusText(false, '脱敏错误', null), '无法读取官方模型状态：脱敏错误')
  const ready = baseOverview()
  assert.match(providersModel.providerStatusText(false, null, ready), /^已读取官方只读状态；/)
  assert.match(providersModel.providerStatusText(true, null, ready), /正在刷新/)
  const partial = baseOverview({
    sources: { live: { ok: true }, directory: { ok: false, error: 'synthetic' }, catalog: { ok: true } },
  })
  assert.match(providersModel.providerStatusText(false, null, partial), /部分失败/)
  const failed = baseOverview({
    sources: { live: { ok: false, error: '401' }, directory: { ok: false, error: '500' }, catalog: { ok: false, error: 'timeout' } },
  })
  assert.match(providersModel.providerStatusText(false, null, failed), /全部失败/)
  assert.equal(providersApi.overviewStatus(partial), 'partial')
  assert.equal(providersApi.overviewStatus(failed), 'error')

  const status = providersApi.providerStatuses(partial).find((row) => row.id === 'opencode-go')
  assert.deepEqual(providersModel.providerRouteFacts(status).map((fact) => fact.key), ['live', 'directory', 'catalog'])
  const readiness = providersModel.providerReadinessFacts(status)
  assert.deepEqual(readiness.map((fact) => fact.key), [
    'default', 'installed', 'configured', 'credential', 'availability', 'authorization', 'quota', 'compatibility',
  ])
  const byKey = Object.fromEntries(readiness.map((fact) => [fact.key, fact.text]))
  assert.match(byKey.credential, /不读取、不展示凭据/)
  assert.match(byKey.installed, /不判断已安装或未安装/)
  assert.match(byKey.availability, /未验证/)
  assert.match(byKey.compatibility, /静态登记/)
  assert.equal(JSON.stringify(readiness).includes('额度可用'), false, 'never claims quota availability')
})

test('ProvidersSection SSR still loads via panels hook/glyph and keeps read-only honesty', async () => {
  const mod = await loadComponent('plugins/workbench-brand/src/client/providers/ProvidersSection.tsx')
  assert.equal(mod.PROVIDERS_SECTION_ID, 'no996-providers')
  assert.equal(mod.PROVIDERS_SECTION_LABEL, '模型接入')
  assert.equal(mod.PROVIDERS_SECTION_ORDER, 11)
  assert.equal(mod.ProvidersHomeSummary(), null)

  const loadingHtml = render(mod.ProvidersSection)
  assert.ok(loadingHtml.includes('data-no996-providers-root'))
  assert.ok(loadingHtml.includes('data-providers-status="loading"'))
  for (const name of ['Codex 订阅', 'OpenCode Go', '豆包工作']) assert.ok(loadingHtml.includes(name))
  assert.ok(loadingHtml.includes('正在读取官方只读接口'))
  assert.ok(loadingHtml.includes('官方公开接口未暴露'))
  assert.ok(loadingHtml.includes('静态登记'))
  assert.equal(loadingHtml.includes('data-providers-detail='), false)

  const partial = baseOverview({
    liveRoutes: [{ id: 'dsh-opencode-go', name: 'OpenCode Go' }],
    defaultSelection: { provider: 'dsh-opencode-go', model: 'model-1' },
    routableProviders: ['dsh-opencode-go'],
    groups: [{ id: 'dsh-opencode-go', name: 'OpenCode Go', models: [{ id: 'model-1', name: 'Model 1', badge: 'text' }] }],
    sources: { live: { ok: true }, directory: { ok: false, error: 'synthetic directory failure' }, catalog: { ok: true } },
  })
  const html = render(mod.ProvidersSection, { snapshot: partial, initialExpanded: 'opencode-go' })
  assert.ok(html.includes('data-providers-status="partial"'))
  assert.ok(html.includes('data-providers-subscription="opencode-go"'))
  assert.ok(html.includes('data-providers-detail="opencode-go"'))
  assert.ok(html.includes('data-providers-fact="live"'))
  assert.ok(html.includes('data-providers-fact="credential"'))
  assert.ok(html.includes('data-providers-fact="compatibility"'))
  assert.ok(html.includes('data-providers-glyph="opencode-go"'))
  assert.ok(html.includes('data-providers-provider-errors="opencode-go"'))
  assert.ok(html.includes('Model 1'))
  assert.ok(html.includes('model-1'))
  assert.ok(html.includes('synthetic directory failure'))
  assert.ok(html.includes('不保证调用成功') || html.includes('不代表调用一定成功'))
})

test('extension config/model separates static catalog from live bundle state', () => {
  assert.deepEqual(extensionsConfig.PREINSTALLED_PLUGINS_META.map((item) => item.name), [
    'dsh-codex-subscription',
    'no996-workbench-memory',
    'no996-workbench-knowledge',
    '@newbiecheng/dsh-no996-editor',
    'no996-workbench-team-presets',
  ])
  assert.deepEqual(extensionsConfig.OPTIONAL_PLUGINS_META.map((item) => item.name), ['dsh-opencode-go'])
  assert.equal(extensionsConfig.PREINSTALLED_PLUGINS_META.find((item) => item.name === '@newbiecheng/dsh-no996-editor').panelId, 'no996-openfilm')

  const bundles = [
    { name: 'dsh-codex-subscription', installed: true, enabled: true },
    { name: 'dsh-opencode-go', installed: true, enabled: false },
    { name: '@deepseek-ai/dsh-client-ui-sidebar', installed: true, enabled: true },
    { name: 'no996-workbench-brand', installed: true, enabled: true },
    { name: 'third-party-crm', installed: false, enabled: false },
    { name: 'third-party-crm', installed: true, enabled: false },
    { name: '@acme/studio', installed: true, enabled: true, version: '1.0.0' },
  ]
  assert.deepEqual(extensionsModel.userInstalledBundles(bundles).map((item) => item.name), ['third-party-crm', '@acme/studio'])
  assert.equal(extensionsModel.pluginVersionLabel('dsh-codex-subscription', '3.4.0'), 'dsh-codex-subscription@3.4.0')
  assert.equal(extensionsModel.pluginVersionLabel('dsh-opencode-go'), 'dsh-opencode-go')

  const live = { name: 'dsh-codex-subscription', installed: true, enabled: true, version: '3.4.0' }
  assert.deepEqual(extensionsModel.preinstalledRowState(undefined, false, false, 0), { stateLabel: '受管预装', active: false })
  assert.deepEqual(extensionsModel.preinstalledRowState(undefined, true, true, 0), { stateLabel: '读取中…', active: false })
  assert.deepEqual(extensionsModel.preinstalledRowState(undefined, true, true, 3), { stateLabel: '待登记 / 未安装', active: false })
  assert.deepEqual(extensionsModel.preinstalledRowState(undefined, false, true, 3), { stateLabel: '待登记 / 未安装', active: false })
  assert.deepEqual(extensionsModel.preinstalledRowState({ name: live.name, installed: true, enabled: false }, false, true, 3), {
    stateLabel: '已安装（未启用）', active: false,
  })
  assert.deepEqual(extensionsModel.preinstalledRowState(live, false, true, 3), { stateLabel: '已启用', active: true })
  assert.equal(extensionsModel.optionalRowState(undefined), '可选')
  assert.equal(extensionsModel.optionalRowState({ name: 'dsh-opencode-go', installed: true, enabled: false }), '已安装')
  assert.equal(extensionsModel.optionalRowState({ name: 'dsh-opencode-go', installed: true, enabled: true }), '已自行启用')
})

test('ExtensionsSettingsSection SSR and controlled rows preserve official navigation and state labels', async () => {
  const mod = await loadComponent('plugins/workbench-brand/src/client/providers/ExtensionsSettingsSection.tsx')
  assert.equal(mod.EXTENSIONS_SECTION_ID, 'no996-extensions-guide')
  assert.equal(mod.EXTENSIONS_SECTION_LABEL, '预装与扩展插件')
  assert.equal(mod.EXTENSIONS_SECTION_ORDER, 11)
  assert.equal(typeof mod.ExtensionsSettingsIcon, 'function')
  assert.equal(mod.PREINSTALLED_PLUGINS_META.length, 5)

  const noLoader = render(mod.ExtensionsSettingsSection, {
    openOfficialPlugins: () => {},
    openOfficialModels: () => {},
    openPanel: () => {},
  })
  assert.ok(noLoader.includes('data-no996-extensions-settings'))
  assert.ok(noLoader.includes('预装与扩展插件'))
  assert.ok(noLoader.includes('工作台不负责模型接入，也不保管密钥'))
  assert.ok(noLoader.includes('data-ext-open-plugins'))
  assert.ok(noLoader.includes('data-ext-open-models'))
  assert.ok(noLoader.includes('打开「插件」管理'))
  assert.ok(noLoader.includes('前往官方「模型」设置'))
  for (const item of extensionsConfig.PREINSTALLED_PLUGINS_META) {
    assert.ok(noLoader.includes(`data-ext-plugin-row="${item.name}"`), `missing row ${item.name}`)
  }
  assert.ok(noLoader.includes('data-ext-optional-row="dsh-opencode-go"'))
  assert.ok(noLoader.includes('受管预装'))
  assert.ok(noLoader.includes('可选'))
  assert.equal(noLoader.includes('data-ext-open-plugins'), true)

  const loading = render(mod.ExtensionsSettingsSection, { listBundles: async () => [] })
  assert.ok(loading.includes('刷新中…'))
  assert.ok(loading.includes('读取中…'))
  assert.equal(loading.includes('data-ext-open-plugins'), false, 'missing callbacks render no fake official navigation')

  const rows = await loadComponent('plugins/workbench-brand/src/client/providers/panels/ExtensionsRows.tsx')
  const preinstalled = render(rows.PreinstalledPluginRow, {
    item: extensionsConfig.PREINSTALLED_PLUGINS_META[0],
    live: { name: 'dsh-codex-subscription', version: '3.4.0', installed: true, enabled: true },
    loading: false,
    hasLoader: true,
    bundleCount: 1,
    onOpenPanel: () => {},
  })
  assert.ok(preinstalled.includes('data-ext-plugin-row="dsh-codex-subscription"'))
  assert.ok(preinstalled.includes('dsh-codex-subscription@3.4.0'))
  assert.ok(preinstalled.includes('已启用'))
  const optional = render(rows.OptionalPluginRow, {
    item: extensionsConfig.OPTIONAL_PLUGINS_META[0],
    live: { name: 'dsh-opencode-go', installed: true, enabled: false },
    copied: true,
    onCopy: () => {},
  })
  assert.ok(optional.includes('data-ext-optional-row="dsh-opencode-go"'))
  assert.ok(optional.includes('已安装'))
  assert.ok(optional.includes('已复制'))
  const userRow = render(rows.UserInstalledBundleRow, {
    bundle: { name: 'third-party-crm', version: '2.0.0', installed: true, enabled: false },
  })
  assert.ok(userRow.includes('third-party-crm@2.0.0'))
  assert.ok(userRow.includes('未启用'))
})

test('agents config/model keep exact presetId matching and honest empty states', () => {
  assert.equal(agentsConfig.ACTIVE_CAPABILITY_PRESETS.length, 9)
  assert.deepEqual(agentsConfig.ACTIVE_CAPABILITY_PRESETS.map((item) => item.id), [
    'no996-team-lead', 'no996-advisor', 'no996-dispatcher', 'no996-business', 'no996-product-ops',
    'no996-text', 'no996-image', 'no996-review', 'openfilm-video-editing',
  ])
  assert.ok(agentsConfig.ACTIVE_CAPABILITY_PRESETS.every((item) => item.name && item.role && item.summary && item.badge))

  assert.equal(agentsModel.agentsStatusText({
    bootLoading: true, bootError: null, adoptedTemplate: null, templates: [], roleTotal: 0,
  }), '正在读取当前空间的组织模板与采用状态…')
  assert.equal(agentsModel.agentsStatusText({
    bootLoading: false, bootError: '失败', adoptedTemplate: null, templates: [], roleTotal: 0,
  }), '组织模板与采用状态读取失败，可使用下方重试。')
  assert.equal(agentsModel.agentsStatusText({
    bootLoading: false, bootError: null, adoptedTemplate: SAMPLE_TEMPLATES[0], templates: SAMPLE_TEMPLATES, roleTotal: 2,
  }), '当前已采用：模板一 · 2 个岗位预设')
  assert.equal(agentsModel.agentsStatusText({
    bootLoading: false, bootError: null, adoptedTemplate: null, templates: SAMPLE_TEMPLATES, roleTotal: 2,
  }), '共 1 套组织模板 · 2 个岗位预设；当前空间尚未采用模板')
  assert.equal(agentsModel.agentsStatusText({
    bootLoading: false, bootError: null, adoptedTemplate: null, templates: [], roleTotal: 0,
  }), '当前空间没有返回组织模板')
  assert.equal(agentsModel.adoptedTagLabel(null), '未采用')
  assert.equal(agentsModel.adoptedTagLabel(SAMPLE_TEMPLATES[0]), '已采用')

  assert.equal(agentsModel.memberPresetLabel({ agentPreset: 'p-copy' }, SAMPLE_TEMPLATES), '模板一 · 文案岗')
  assert.equal(agentsModel.memberPresetLabel({ agentPreset: '文案岗' }, SAMPLE_TEMPLATES), '未映射到当前岗位预设（文案岗）')
  assert.equal(agentsModel.memberPresetLabel({ agentPreset: 'p-unknown' }, SAMPLE_TEMPLATES), '未映射到当前岗位预设（p-unknown）')
  assert.equal(agentsModel.memberPresetLabel({}, SAMPLE_TEMPLATES), '官方投影未提供岗位预设标识（agentPreset 缺失）')
  assert.equal(agentsModel.taskOwnerMeta({ status: 'in_progress', ownerName: '张三' }), '进行中 · 负责人 张三')
  assert.equal(agentsModel.taskOwnerMeta({ status: 'completed' }), '已完成')
  assert.equal(agentsModel.taskOwnerMeta({}), '状态未知')
})

test('AgentsPanel SSR keeps shell markers and cards map adopted/member/task states', async () => {
  const mod = await loadComponent('plugins/workbench-brand/src/client/sidebar/AgentsPanel.tsx')
  assert.equal(typeof mod.AgentsPanel, 'function')
  const loadingHtml = render(mod.AgentsPanel, { openWorkbench: () => {}, openConversation: () => {} })
  assert.ok(loadingHtml.includes('data-no996-sidebar-panel="agents"'))
  assert.ok(loadingHtml.includes('data-no996-side-state="loading"'))
  assert.ok(loadingHtml.includes('aria-label="不加班 · 智能体概览"'))
  assert.ok(loadingHtml.includes('正在读取当前空间的组织模板与采用状态…'))
  assert.ok(loadingHtml.includes('data-no996-side-action="open-workbench"'))
  assert.ok(loadingHtml.includes('data-no996-side-action="open-conversation"'))
  assert.ok(loadingHtml.includes('data-no996-side-templates="9"'))
  assert.ok(loadingHtml.includes('9 项预设'))
  for (const preset of agentsConfig.ACTIVE_CAPABILITY_PRESETS) {
    assert.ok(loadingHtml.includes(`data-no996-side-preset="${preset.id}"`), `missing preset ${preset.id}`)
  }
  assert.ok(loadingHtml.includes('data-no996-side-team="unbound"'))
  assert.ok(loadingHtml.includes('数据来自官方'))

  const cards = await loadComponent('plugins/workbench-brand/src/client/sidebar/panels/AgentsCards.tsx')
  const adoptedHtml = render(cards.AdoptedTemplateCard, {
    bootLoading: false,
    bootError: null,
    adopted: { adoptedTemplateId: 't1', updatedAt: '2026-12-19T10:00:00.000Z', presetIds: ['p-lead', 'p-copy'] },
    adoptedTemplate: SAMPLE_TEMPLATES[0],
    onOpenWorkbench: () => {},
  })
  assert.ok(adoptedHtml.includes('data-no996-side-adopted="t1"'))
  assert.ok(adoptedHtml.includes('data-no996-side-adopted-name="t1"'))
  assert.ok(adoptedHtml.includes('已采用'))
  assert.ok(adoptedHtml.includes('模板一'))
  assert.ok(adoptedHtml.includes('已登记预设 ID'))
  assert.ok(adoptedHtml.includes('采用更新时间'))

  const missingHtml = render(cards.AdoptedTemplateCard, {
    bootLoading: false, bootError: null,
    adopted: { adoptedTemplateId: 'gone-template', updatedAt: null, presetIds: [] },
    adoptedTemplate: null, onOpenWorkbench: () => {},
  })
  assert.ok(missingHtml.includes('data-no996-side-adopted-missing=""'))
  assert.ok(missingHtml.includes('gone-template'))
  assert.equal(missingHtml.includes('示例'), false)

  const emptyHtml = render(cards.AdoptedTemplateCard, {
    bootLoading: false, bootError: null, adopted: null, adoptedTemplate: null, onOpenWorkbench: () => {},
  })
  assert.ok(emptyHtml.includes('data-no996-side-adopted-empty=""'))
  assert.ok(emptyHtml.includes('data-no996-side-action="adopt-in-home"'))

  const errorHtml = render(cards.AdoptedTemplateCard, {
    bootLoading: false, bootError: '读取失败', adopted: null, adoptedTemplate: null, onOpenWorkbench: () => {},
  })
  assert.ok(errorHtml.includes('暂时无法读取采用状态'))

  const projectionHtml = render(cards.TeamProjectionSnapshot, {
    projection: {
      enabled: true,
      members: [
        { id: 'm1', label: '成员甲', agentPreset: 'p-copy' },
        { id: 'm2', agentPreset: 'p-unknown' },
      ],
      tasks: [
        { id: 'task-1', subject: '真实任务', status: 'in_progress', ownerName: '张三' },
        { id: 'task-2', status: 'completed' },
      ],
    },
    templates: SAMPLE_TEMPLATES,
    memberNavError: '无法打开成员会话',
    onOpenMember: () => {},
  })
  assert.ok(projectionHtml.includes('data-no996-side-team="enabled"'))
  assert.ok(projectionHtml.includes('data-no996-side-member="m1"'))
  assert.ok(projectionHtml.includes('data-no996-side-member-preset="p-copy"'))
  assert.ok(projectionHtml.includes('模板一 · 文案岗'))
  assert.ok(projectionHtml.includes('未映射到当前岗位预设（p-unknown）'))
  assert.ok(projectionHtml.includes('data-no996-side-open-member="m1"'))
  assert.ok(projectionHtml.includes('真实任务'))
  assert.ok(projectionHtml.includes('进行中 · 负责人 张三'))
  assert.ok(projectionHtml.includes('data-no996-side-task-status="completed"'))
  assert.ok(projectionHtml.includes('role="alert"'))
  assert.ok(projectionHtml.includes('无法打开成员会话'))
  assert.ok(projectionHtml.includes('不显示进度百分比'))

  const customPresets = render(cards.CapabilityPresetsCard, { presets: agentsConfig.ACTIVE_CAPABILITY_PRESETS.slice(0, 2) })
  assert.ok(customPresets.includes('data-no996-side-templates="2"'))
  assert.ok(customPresets.includes('2 项预设'))
})

test('tools model keeps tri-state unknown and preview-only catalog states honest', () => {
  const catalog = {
    generatedAt: '2026-12-19T13:00:00.000Z',
    textReady: true,
    imageReady: false,
    teamObservedReady: false,
    items: [
      { id: 'cap-a', title: '文本能力', category: 'text', availability: 'ready', reason: '', slotKey: 'draft' },
      { id: 'cap-b', title: '预览能力', category: 'image', availability: 'preview_only', reason: '尚未接线', slotKey: '' },
    ],
  }
  const overview = {
    product: '不加班 AI 工作台',
    architecture: 'official-dsh-web',
    dshVersion: null,
    nodeVersion: '24.22.3',
    subscriptionNote: '',
    observedAt: '2026-12-19T13:00:00.000Z',
    plugins: [{ id: 'p1', name: '插件一', kind: 'tool', version: null, installed: true, enabled: null, connected: false, statusLabel: '', detail: '', readOnly: true }],
  }
  assert.equal(toolsModel.toolsStateAttr(true, null, null), 'loading')
  assert.equal(toolsModel.toolsStateAttr(false, catalog, overview), 'ready')
  assert.equal(toolsModel.toolsStateAttr(false, catalog, null), 'partial')
  assert.equal(toolsModel.toolsStateAttr(false, null, overview), 'partial')
  assert.equal(toolsModel.toolsStateAttr(false, null, null), 'error')
  assert.equal(toolsModel.toolsStatusText(true, null, null), '正在读取能力目录与系统自述…')
  assert.equal(toolsModel.toolsStatusText(false, catalog, overview), '已读取能力目录（2 项）与系统自述（1 个插件条目）')
  assert.match(toolsModel.toolsStatusText(false, catalog, null), /部分读取失败/)
  assert.match(toolsModel.toolsStatusText(false, null, null), /均读取失败/)

  assert.equal(toolsModel.capabilityTone('ready'), 'ok')
  assert.equal(toolsModel.capabilityTone('needs_setup'), 'warn')
  assert.equal(toolsModel.capabilityTone('preview_only'), 'quiet')
  assert.equal(toolsModel.capabilityTone('unknown'), 'quiet')
  assert.equal(toolsModel.capabilityCountsAttr(null), '')
  assert.equal(toolsModel.capabilityCountsAttr({ total: 4, ready: 1, needsSetup: 1, previewOnly: 1, other: 1 }), '4:1:1:1:1')
  assert.equal(toolsModel.capabilityCountsText({ total: 4, ready: 1, needsSetup: 1, previewOnly: 1, other: 1 }), '可用 1 · 待配置 1 · 仅预览（未接线） 1 · 未知 1')
  assert.equal(toolsModel.capabilityCountsText(null), '可用 0 · 待配置 0 · 仅预览（未接线） 0 · 未知 0')
  assert.equal(toolsModel.capabilityMeta(catalog.items[0]), '文本 · 输出槽 draft')
  assert.equal(toolsModel.capabilityMeta(catalog.items[1]), '图片')

  assert.equal(toolsModel.pluginTone(true), 'ok')
  assert.equal(toolsModel.pluginTone(false), 'quiet')
  assert.equal(toolsModel.pluginTone(null), 'warn')
  assert.equal(toolsModel.pluginEnabledTag({ enabled: true }), '自述已启用')
  assert.equal(toolsModel.pluginEnabledTag({ enabled: false }), '自述已停用')
  assert.equal(toolsModel.pluginEnabledTag({ enabled: null }), '未知')
  assert.equal(toolsModel.pluginEnabledAttr({ enabled: null }), '未知')
  assert.equal(toolsModel.pluginMeta(overview.plugins[0]), 'tool · 版本未知 · 安装：是 · 连接：否')
  const facts = toolsModel.systemOverviewFacts({ ...overview, product: '', dshVersion: '0.3.0-rc.4' })
  assert.deepEqual(facts.map((fact) => fact.key), ['product', 'architecture', 'dshVersion', 'nodeVersion', 'observedAt', 'subscriptionNote'])
  assert.equal(facts.find((fact) => fact.key === 'product').value, '未提供')
  assert.equal(facts.find((fact) => fact.key === 'dshVersion').value, '0.3.0-rc.4')
  assert.equal(facts.find((fact) => fact.key === 'subscriptionNote').value, '未提供说明')
})

test('ToolsPanel SSR and cards keep read-only catalog/system boundaries and retry hooks', async () => {
  const mod = await loadComponent('plugins/workbench-brand/src/client/sidebar/ToolsPanel.tsx')
  assert.equal(typeof mod.ToolsPanel, 'function')
  const loadingHtml = render(mod.ToolsPanel, { openPlugins: () => {}, openWorkbench: () => {} })
  assert.ok(loadingHtml.includes('data-no996-sidebar-panel="tools"'))
  assert.ok(loadingHtml.includes('data-no996-side-state="loading"'))
  assert.ok(loadingHtml.includes('aria-label="不加班 · 工具与能力概览"'))
  assert.ok(loadingHtml.includes('正在读取能力目录与系统自述…'))
  assert.ok(loadingHtml.includes('data-no996-side-capabilities="loading"'))
  assert.ok(loadingHtml.includes('data-no996-side-overview="loading"'))
  assert.ok(loadingHtml.includes('正在读取能力目录…'))
  assert.ok(loadingHtml.includes('正在读取系统自述…'))
  assert.ok(loadingHtml.includes('data-no996-side-action="open-plugins"'))
  assert.ok(loadingHtml.includes('data-no996-side-action="open-workbench"'))

  const cards = await loadComponent('plugins/workbench-brand/src/client/sidebar/panels/ToolsCards.tsx')
  const catalog = {
    generatedAt: '2026-12-19T13:00:00.000Z',
    textReady: true,
    imageReady: false,
    teamObservedReady: false,
    items: [
      { id: 'cap-a', title: '文本能力', category: 'text', availability: 'ready', reason: '', slotKey: 'draft' },
      { id: 'cap-b', title: '预览能力', category: 'image', availability: 'preview_only', reason: '尚未接线', slotKey: '' },
    ],
  }
  const overview = {
    product: '不加班 AI 工作台',
    architecture: 'official-dsh-web',
    dshVersion: null,
    nodeVersion: '24.22.3',
    subscriptionNote: '官方设置维护',
    observedAt: '2026-12-19T13:00:00.000Z',
    plugins: [{ id: 'p1', name: '插件一', kind: 'tool', version: null, installed: true, enabled: null, connected: false, statusLabel: '说明', detail: '详情', readOnly: true }],
  }
  const catalogHtml = render(cards.CapabilityCatalogCard, { catalog, catalogError: null, loading: false, onRetry: () => {} })
  assert.ok(catalogHtml.includes('data-no996-side-capabilities="ready"'))
  assert.ok(catalogHtml.includes('data-no996-side-capability="cap-a"'))
  assert.ok(catalogHtml.includes('data-no996-side-availability="ready"'))
  assert.ok(catalogHtml.includes('data-no996-side-category="image"'))
  assert.ok(catalogHtml.includes('data-no996-side-capability-counts="2:1:0:1:0"'))
  assert.ok(catalogHtml.includes('文本 · 输出槽 draft'))
  assert.ok(catalogHtml.includes('图片'))
  assert.ok(catalogHtml.includes('尚未接线'))
  assert.ok(catalogHtml.includes('不提供执行按钮'))

  const previewOnly = render(cards.CapabilityCatalogCard, {
    catalog: { ...catalog, items: [catalog.items[1]] }, catalogError: null, loading: false, onRetry: () => {},
  })
  assert.ok(previewOnly.includes('data-no996-side-capabilities-warning=""'))
  assert.ok(previewOnly.includes('仅预览（未接线）'))
  assert.ok(previewOnly.includes('data-no996-side-capability-counts="1:0:0:1:0"'))

  const emptyCatalog = render(cards.CapabilityCatalogCard, {
    catalog: { ...catalog, items: [] }, catalogError: null, loading: false, onRetry: () => {},
  })
  assert.ok(emptyCatalog.includes('data-no996-side-capabilities-empty=""'))

  const catalogError = render(cards.CapabilityCatalogCard, {
    catalog: null, catalogError: '能力目录失败', loading: true, onRetry: () => {},
  })
  assert.ok(catalogError.includes('data-no996-side-capabilities="error"'))
  assert.ok(catalogError.includes('data-no996-side-error="capabilities"'))
  assert.ok(catalogError.includes('data-no996-side-retry="tools"'))
  assert.ok(catalogError.includes('能力目录失败'))
  assert.ok(catalogError.includes('role="alert"'))

  const overviewHtml = render(cards.SystemOverviewCard, { overview, overviewError: null, loading: false, onRetry: () => {} })
  assert.ok(overviewHtml.includes('data-no996-side-overview="ready"'))
  assert.ok(overviewHtml.includes('data-no996-side-plugin="p1"'))
  assert.ok(overviewHtml.includes('data-no996-side-plugin-enabled="未知"'))
  assert.ok(overviewHtml.includes('tool · 版本未知 · 安装：是 · 连接：否'))
  assert.ok(overviewHtml.includes('官方设置维护'))
  assert.ok(overviewHtml.includes('不等同于官方插件管理页的实时启停'))

  const overviewError = render(cards.SystemOverviewCard, {
    overview: null, overviewError: '系统自述失败', loading: false, onRetry: () => {},
  })
  assert.ok(overviewError.includes('data-no996-side-overview="error"'))
  assert.ok(overviewError.includes('data-no996-side-error="overview"'))
  assert.ok(overviewError.includes('data-no996-side-retry="tools"'))
  const emptyOverview = render(cards.SystemOverviewCard, {
    overview: { ...overview, plugins: [] }, overviewError: null, loading: false, onRetry: () => {},
  })
  assert.ok(emptyOverview.includes('data-no996-side-plugins-empty=""'))
})

test('projects model and cards preserve real summaries, delivery confirmation and honest failures', () => {
  assert.equal(projectsModel.projectsStatusText(true, false, 0), '正在读取知识库项目摘要…')
  assert.equal(projectsModel.projectsStatusText(false, true, 0), '知识库项目摘要读取失败，可使用下方重试。')
  assert.equal(projectsModel.projectsStatusText(false, false, 2), '共 2 个真实项目（来自知识库只读摘要）')
  assert.equal(projectsModel.projectCategoryTag({ category: '04-业务项目' }), '04-业务项目')
  assert.equal(projectsModel.projectCategoryTag({ category: '' }), '知识库项目')
  assert.deepEqual(projectsModel.projectFactRows({ owner: '', goal: '目标文本', next: '' }), [
    { key: 'owner', label: '负责人', value: '待补充' },
    { key: 'goal', label: '目标', value: '目标文本' },
    { key: 'next', label: '下一步', value: '待补充' },
  ])
  assert.match(projectsModel.deliveryStatusLabel({
    name: '交付.md', rel: 'a/交付.md', exists: true, updatedAt: '2026-12-19T10:00:00.000Z',
  }), /^文件当前存在于库中 · 更新于 \d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
  assert.equal(projectsModel.deliveryStatusLabel({ name: '交付.md', rel: 'a/交付.md', exists: false, updatedAt: null }), '文件当前不在库中')
  assert.equal(projectsModel.deliveryDraftWarning(0), null)
  assert.equal(projectsModel.deliveryDraftWarning(2), '有 2 个新增或更新文件待人工确认，不自动替换正式交付。')
})

test('ProjectsPanel SSR and controlled cards keep read-only knowledge ownership without samples', async () => {
  const mod = await loadComponent('plugins/workbench-brand/src/client/sidebar/ProjectsPanel.tsx')
  assert.equal(typeof mod.ProjectsPanel, 'function')
  const loadingHtml = render(mod.ProjectsPanel, { openKnowledge: () => {}, openWorkbench: () => {} })
  assert.ok(loadingHtml.includes('data-no996-sidebar-panel="projects"'))
  assert.ok(loadingHtml.includes('data-no996-side-state="loading"'))
  assert.ok(loadingHtml.includes('aria-label="不加班 · 项目概览"'))
  assert.ok(loadingHtml.includes('正在读取知识库项目摘要…'))
  assert.ok(loadingHtml.includes('data-no996-side-action="open-knowledge"'))
  assert.ok(loadingHtml.includes('data-no996-side-action="open-workbench"'))
  assert.ok(loadingHtml.includes('项目详情在哪里继续'))
  assert.ok(loadingHtml.includes('no996.workbench-knowledge'))
  assert.ok(loadingHtml.includes('不会在本页伪造'))
  assert.equal(loadingHtml.includes('data-no996-side-projects-empty'), false)
  assert.ok(loadingHtml.includes('本页只读'))

  const cards = await loadComponent('plugins/workbench-brand/src/client/sidebar/panels/ProjectsCards.tsx')
  const errorHtml = render(cards.ProjectsSummaryBody, {
    data: null, loading: false,
    loadError: { message: '读取知识库项目摘要失败', hint: '知识库插件可能已在本空间停用' },
    onRetry: () => {}, onOpenKnowledge: () => {},
  })
  assert.ok(errorHtml.includes('data-no996-side-error="projects"'))
  assert.ok(errorHtml.includes('data-no996-side-retry="projects"'))
  assert.ok(errorHtml.includes('role="alert"'))
  assert.ok(errorHtml.includes('知识库插件可能已在本空间停用'))

  const loadingBody = render(cards.ProjectsSummaryBody, {
    data: null, loading: true, loadError: null, onRetry: () => {}, onOpenKnowledge: () => {},
  })
  assert.ok(loadingBody.includes('role="status"'))
  assert.ok(loadingBody.includes('正在读取知识库项目摘要…'))

  const emptyHtml = render(cards.ProjectsSummaryBody, {
    data: { projects: [], revision: 1 }, loading: false, loadError: null, onRetry: () => {}, onOpenKnowledge: () => {},
  })
  assert.ok(emptyHtml.includes('data-no996-side-projects-count="0"'))
  assert.ok(emptyHtml.includes('data-no996-side-projects-empty=""'))
  assert.ok(emptyHtml.includes('data-no996-side-action="empty-open-knowledge"'))
  assert.ok(emptyHtml.includes('本页不会显示示例项目'))

  const populated = render(cards.ProjectsSummaryBody, {
    data: {
      revision: 7,
      projects: [
        {
          id: 'p1', name: '真实项目', category: '04-业务项目', owner: '张三', goal: '目标文本', next: '',
          delivery: { name: '交付.md', rel: '04-业务项目/真实项目/05-成果与交付/交付.md', exists: true, updatedAt: '2026-12-19T10:00:00.000Z' },
          draftCount: 2,
        },
        { id: 'p2', name: '无交付项目', category: '', owner: '', goal: '', next: '', delivery: null, draftCount: 0 },
      ],
    },
    loading: false,
    loadError: null,
    onRetry: () => {},
    onOpenKnowledge: () => {},
  })
  assert.ok(populated.includes('data-no996-side-projects-count="2"'))
  assert.ok(populated.includes('data-no996-side-project="p1"'))
  assert.ok(populated.includes('data-no996-side-project="p2"'))
  assert.ok(populated.includes('data-no996-side-delivery="04-业务项目/真实项目/05-成果与交付/交付.md"'))
  assert.ok(populated.includes('最新交付（人工确认）'))
  assert.ok(populated.includes('文件当前存在于库中'))
  assert.ok(populated.includes('有 2 个新增或更新文件待人工确认，不自动替换正式交付。'))
  assert.ok(populated.includes('data-no996-side-delivery="none"'))
  assert.ok(populated.includes('尚未人工确认最新交付。'))
  assert.ok(populated.includes('知识库项目'))
  assert.ok(populated.includes('待补充'))

  const guideHtml = render(cards.ProjectsGuideCard)
  assert.ok(guideHtml.includes('无法定位到某个具体项目'))
  assert.ok(guideHtml.includes('no996.workbench-knowledge'))
})

test('about content and SSR keep the footer trigger, dialog copy and close paths', async () => {
  assert.equal(aboutContent.ABOUT_TRIGGER_LABEL, '关于我们')
  assert.deepEqual(aboutContent.ABOUT_META_ROWS, [
    { label: '品牌', value: '今天不加班 AI' },
    { label: '外观', value: '浅色 / 深色双模式' },
  ])
  assert.match(aboutContent.ABOUT_DESCRIPTION, /官方 DSH Web 原生对话/)
  assert.equal(/https?:\/\//.test(aboutContent.ABOUT_DESCRIPTION), false)

  const mod = await loadComponent('plugins/workbench-brand/src/client/sidebar/AboutFooterAction.tsx')
  assert.equal(typeof mod.AboutFooterAction, 'function')
  const wide = render(mod.AboutFooterAction, { wide: true })
  assert.ok(wide.includes('data-no996-about-trigger=""'))
  assert.ok(wide.includes('aria-label="关于我们"'))
  assert.ok(wide.includes('title="关于我们"'))
  assert.ok(wide.includes('<span>关于我们</span>'))
  assert.equal(wide.includes('role="dialog"'), false)
  const narrow = render(mod.AboutFooterAction, { wide: false })
  assert.ok(narrow.includes('data-no996-about-trigger=""'))
  assert.equal(narrow.includes('<span>关于我们</span>'), false)
  assert.equal(narrow.includes('role="dialog"'), false)

  const dialog = await loadComponent('plugins/workbench-brand/src/client/sidebar/panels/AboutDialog.tsx')
  assert.equal(typeof dialog.InfoIcon, 'function')
  const html = render(dialog.AboutDialog, { onClose: () => {} })
  assert.ok(html.includes('no996-about__backdrop'))
  assert.ok(html.includes('role="dialog"'))
  assert.ok(html.includes('aria-modal="true"'))
  assert.ok(html.includes('aria-label="关于我们"'))
  assert.ok(html.includes('aria-label="关闭关于我们"'))
  assert.ok(html.includes('面向内容创作、电商视觉与团队协作的 AI 工作台'))
  assert.ok(html.includes('今天不加班 AI'))
  assert.ok(html.includes('浅色 / 深色双模式'))
  assert.ok(html.includes('知道了'))
})
