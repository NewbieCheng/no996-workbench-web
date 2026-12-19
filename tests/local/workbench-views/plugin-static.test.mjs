import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { SUPER_PAGES, SUPER_NAV_GROUPS, superPagesForGroup } from '../../../src/features/super-workbench/model.ts'
import {
  collectSuperPageRegistrations,
  resolveSuperPageContent,
} from '../../../src/features/super-workbench/page-contract.ts'

const ROOT = resolve(import.meta.dirname, '../../..')
const PLUGIN = join(ROOT, 'plugins/workbench-views')
const CLIENT_SRC = join(PLUGIN, 'src/client')
const read = (...parts) => readFileSync(join(...parts), 'utf8')
const pkg = JSON.parse(read(PLUGIN, 'package.json'))
const artifact = read(PLUGIN, 'lib/client.js')
const clientSource = read(CLIENT_SRC, 'index.tsx')
const registrySource = read(CLIENT_SRC, 'registry-shim.ts')
const routerSource = read(CLIENT_SRC, 'router-shim.tsx')
const themeSource = read(CLIENT_SRC, 'theme-shim.ts')
const bridgeCss = read(CLIENT_SRC, 'bridge.css')
const hostSource = read(PLUGIN, 'src/index.js')
const buildScript = read(PLUGIN, 'scripts/build-client.mjs')
const patchYml = read(PLUGIN, 'cordis.patch.yml')
const adapterSource = read(ROOT, 'server/workbench-app/adapter.ts')
const shell = read(ROOT, 'src/features/super-workbench/SuperWorkbenchPreview.tsx')
const shellModel = read(ROOT, 'src/features/super-workbench/shell-model.ts')
const rootBuildScript = read(ROOT, 'scripts/build-workbench.mjs')
const rootStartScript = read(ROOT, 'scripts/start-workbench.mjs')

const OWNER_COUNTS = { ui02: 9, ui05: 9, ui06: 9 }
const EXPECTED_IDS = [
  'control', 'space', 'group', 'team', 'roles', 'architecture', 'projects', 'tasks', 'review',
  'persona', 'archive', 'product-hub', 'position', 'titles', 'video-script', 'live-script',
  'xiaohongshu', 'wechat-article',
  'panels', 'product-images', 'posters', 'poster-remake', 'detail-page', 'moments', 'voice',
  'digital-human', 'extension',
].sort()
const REMOVED_IDS = [
  'index', 'graph', 'shelf',
  'chat', 'memory', 'scope', 'proposals', 'knowledge', 'corpus', 'styles', 'manuals',
  'settings', 'models', 'permissions', 'plugins', 'automations',
]
const REMOVED_DIRS = ['ui03', 'ui04', 'ui07']

function registerIds() {
  const base = join(ROOT, 'src/features/super-workbench-pages')
  const result = new Map()
  for (const dir of readdirSync(base).filter((name) => /^ui\d+$/.test(name)).sort()) {
    const source = read(base, dir, 'register.tsx')
    // Only the default `defineSuperPages(...)` export is the registration list;
    // some owners (ui05) also export a named constant with the same page ids.
    const defaultExport = source.slice(source.lastIndexOf('export default defineSuperPages'))
    const ids = [...defaultExport.matchAll(/pageId:\s*'([^']+)'/g)].map((match) => match[1])
    result.set(dir, ids)
  }
  return result
}

test('package manifest targets the official DSH 0.3.0-rc.4 Web client contract and marks the package as a dev preview', () => {
  assert.equal(pkg.name, '@no996/workbench-views')
  assert.equal(pkg.private, true)
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'src/index.js')
  assert.equal(pkg.exports['.'], './src/index.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh.manifestVersion, 1)
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.manifestVersion, 1, 'manifestVersion must stay 1')
  assert.ok(pkg.engines.dsh.includes('0.3.0-rc.4'))
  assert.ok(pkg.engines.dsh.includes('<0.4.0-0'))
  assert.match(pkg.description, /\b27\b/, 'manifest description must name the 27 retained preview assets')
  assert.doesNotMatch(pkg.description, /43|42/, 'manifest description must not advertise the removed 43/42 views')
  assert.match(pkg.description, /Not part of the production default|not part of the production default|Development-only|development-only/)
  for (const file of ['lib/client.js', 'src/index.js', 'cordis.patch.yml', 'README.md']) {
    assert.ok(pkg.files.includes(file), `files must ship ${file}`)
  }
  assert.ok(existsSync(join(PLUGIN, 'lib/client.js')))
  assert.ok(existsSync(join(PLUGIN, 'README.md')))
  const requiredInject = [
    '@deepseek-ai/dsh-client-ui-renderer',
    '@deepseek-ai/dsh-client-ui-theme',
    '@deepseek-ai/dsh-client-ui-layout',
    '@deepseek-ai/dsh-client-ui-sidebar',
    '@deepseek-ai/dsh-client-ui-conversation',
  ]
  for (const name of requiredInject) {
    assert.ok(pkg.dsh.client.inject.includes(name), `dsh.client.inject must include ${name}`)
    const manifest = join(ROOT, 'node_modules', name, 'package.json')
    assert.ok(existsSync(manifest), `${name} must be an installed official client package`)
    assert.equal(JSON.parse(readFileSync(manifest, 'utf8')).version, '0.3.0-rc.4')
  }
  assert.ok(pkg.scripts.build.includes('build-client.mjs'))
  assert.ok(pkg.scripts['build:client'].includes('build-client.mjs'))
  assert.ok(pkg.devDependencies.esbuild)
})

test('Host half is a minimal side-effect-free ESM row with a matching patch layer', () => {
  assert.match(hostSource, /export const name = 'no996-workbench-views'/)
  assert.match(hostSource, /export function apply\(\)\s*\{\s*\/\* Intentionally empty:[^*]*\*\/\s*\}/)
  assert.doesNotMatch(hostSource, /^\s*import\s/m, 'Host half must not import services or routes')
  assert.doesNotMatch(hostSource, /register\(|webServer|connection\.|fetch\(|setInterval|setTimeout/)
  assert.match(patchYml, /- insert:/)
  assert.match(patchYml, /id:\s*no996-workbench-views/)
  assert.match(patchYml, /name:\s*'@no996\/workbench-views'/)
})

test('lib/client.js is a single wrapped module using the official shared React externals', () => {
  assert.ok(statSync(join(PLUGIN, 'lib/client.js')).size > 300_000, 'bundle should carry the 27-asset preview shell and scoped CSS')
  assert.ok(artifact.startsWith('window.__ModuleLoader__.load('), 'wrapper must call __ModuleLoader__.load first')
  assert.ok(artifact.includes(`id: ${JSON.stringify(pkg.name)}`), 'wrapper id must equal the package name')
  assert.match(artifact, /factory:\s*\(require\)\s*=>\s*\{/)
  assert.ok(artifact.trimEnd().endsWith('return module.exports; } });'), 'wrapper must return module.exports and close')
  assert.ok(artifact.includes('require("react")'), 'react must stay external')
  assert.ok(artifact.includes('require("react-dom")'), 'react-dom (createPortal) must stay external')
  assert.ok(artifact.includes('require("react/jsx-runtime")'), 'jsx-runtime must stay external')
  assert.ok((artifact.match(/require\("react"\)/g) ?? []).length >= 1)
  assert.doesNotMatch(artifact, /react\.production|ReactSharedInternals|createRoot\s*\(/)
  for (const banned of ['<iframe', 'createRoot', 'import.meta.env', 'import.meta.glob']) {
    assert.equal(artifact.includes(banned), false, `bundle must not contain ${banned}`)
  }
})

test('only the 27 retained business preview assets remain, owned by ui02/ui05/ui06', () => {
  assert.equal(SUPER_PAGES.length, 27)
  assert.equal(new Set(SUPER_PAGES.map((page) => page.id)).size, 27)
  assert.deepEqual(SUPER_PAGES.map((page) => page.id).sort(), EXPECTED_IDS)
  for (const removed of REMOVED_IDS) {
    assert.equal(SUPER_PAGES.some((page) => page.id === removed), false, `${removed} must not remain in SUPER_PAGES`)
  }
  assert.deepEqual(SUPER_NAV_GROUPS.map((group) => group.id), ['home', 'agents', 'tools', 'projects'])
  assert.deepEqual(Object.keys(superPagesForGroupIds()).sort(), ['agents', 'home', 'projects', 'tools'])
  const grouped = SUPER_NAV_GROUPS.flatMap((group) => superPagesForGroup(group.id).map((page) => page.id))
  assert.equal(grouped.length, 27)
  assert.deepEqual([...grouped].sort(), EXPECTED_IDS)
  // Removed nav groups (chat / memory / knowledge / settings) must be gone from the rail labels too.
  for (const removed of ['chat', 'memory', 'knowledge', 'settings']) {
    assert.equal(Object.keys(railLabelKeys()).includes(removed), false, `rail labels must not keep removed group ${removed}`)
  }

  // Source owners: only ui02 / ui05 / ui06 directories exist; removed owners are fully deleted.
  const pagesBase = join(ROOT, 'src/features/super-workbench-pages')
  assert.deepEqual(readdirSync(pagesBase).sort(), ['ui02', 'ui05', 'ui06'])
  for (const dir of REMOVED_DIRS) {
    assert.equal(existsSync(join(pagesBase, dir)), false, `removed preview owner directory ${dir} must not exist`)
  }
  const byOwner = registerIds()
  assert.equal(byOwner.size, 3)
  const registered = []
  for (const [dir, ids] of byOwner) {
    assert.equal(ids.length, OWNER_COUNTS[dir], `${dir} registration count`)
    assert.equal(new Set(ids).size, ids.length, `${dir} duplicate page ids`)
    registered.push(...ids)
  }
  assert.equal(registered.length, 27)
  assert.deepEqual([...registered].sort(), EXPECTED_IDS, 'same-source register.tsx owners must cover exactly the 27 retained pages')

  for (const dir of Object.keys(OWNER_COUNTS)) {
    assert.match(registrySource, new RegExp(`import ${dir} from '\\.\\./\\.\\./\\.\\./\\.\\./src/features/super-workbench-pages/${dir}/register\\.tsx'`))
    assert.match(registrySource, new RegExp(`${dir}: \\{ default: ${dir} \\}`))
  }
  for (const removed of REMOVED_DIRS) {
    assert.doesNotMatch(registrySource, new RegExp(`from '[^']*/${removed}/register`), `registry-shim must not import removed owner ${removed}`)
    assert.doesNotMatch(registrySource, new RegExp(`${removed}: \\{ default:`), `registry-shim must not register removed owner ${removed}`)
    assert.equal(buildScript.includes(`${removed}.css`), false, `build script must not bundle removed CSS ${removed}.css`)
  }
  assert.match(registrySource, /collectSuperPageRegistrations/)
  assert.match(registrySource, /from '\.\.\/\.\.\/\.\.\/\.\.\/src\/features\/super-workbench\/page-contract\.ts'/)
  assert.match(clientSource, /import SuperWorkbenchPreview from '\.\.\/\.\.\/\.\.\/\.\.\/src\/features\/super-workbench\/SuperWorkbenchPreview\.tsx'/)
  assert.match(clientSource, /import \{ SUPER_PAGES \} from '\.\.\/\.\.\/\.\.\/\.\.\/src\/features\/super-workbench\/model\.ts'/)
  assert.match(clientSource, /const VIEW_COUNT = SUPER_PAGES\.length/)
  // No page component was copied under the plugin: only adapter/client files exist.
  const sourceFiles = readdirSync(CLIENT_SRC).sort()
  assert.deepEqual(sourceFiles, ['bridge.css', 'index.tsx', 'registry-shim.ts', 'router-shim.tsx', 'theme-shim.ts', 'virtual.d.ts'])
  assert.equal(sourceFiles.some((name) => /Page|Studio|View/.test(name)), false)
  // Shell preconditions for the honest offline labels and dev-only entry.
  assert.match(shell, /const pageId: SuperPageId = parseSuperPreviewSearch\(location\.search\) \?\? 'control'/)
  assert.match(shell, /const registry = useMemo\(\(\) => collectSuperPageRegistrations\(SUPER_PAGE_MODULES\), \[\]\)/)
  assert.match(shell, /preview: true as const/)
  assert.match(shell, /离线预览 · 未连接执行服务/)
  assert.match(shell, /设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据/)
  assert.match(shell, /overlayContainer: overlayHost/)
  assert.match(shell, /className="swb-overlay-host" ref=\{setOverlayHost\}/)
  assert.match(shell, /className="swb-assistant"/, 'offline shared-draft assistant stays available to retained pages')
  assert.match(shellModel, /home: '首页'[\s\S]*agents: '智能体'[\s\S]*tools: '工具'[\s\S]*projects: '项目'/)
  assert.match(buildScript, /UI 预览 · 布局/)
  assert.ok(artifact.includes('UI 预览 · 布局'), 'built shell must carry the visible UI 预览 badge')
  assert.ok(artifact.includes('离线预览 · 未连接执行服务'))
})

function superPagesForGroupIds() {
  return Object.fromEntries(SUPER_NAV_GROUPS.map((group) => [group.id, superPagesForGroup(group.id)]))
}

function railLabelKeys() {
  const match = /export const SUPER_RAIL_LABELS[^=]*=\s*\{([\s\S]*?)\}/.exec(shellModel)
  assert.ok(match, 'SUPER_RAIL_LABELS must exist')
  return Object.fromEntries([...match[1].matchAll(/([a-z]+):/g)].map((item) => [item[1], true]))
}

test('page-contract no longer special-cases a shell-owned index view', () => {
  const modules = {
    owner: {
      default: [
        { pageId: 'index', component: () => null },
        { pageId: 'control', component: () => null },
      ],
    },
  }
  const registry = collectSuperPageRegistrations(modules)
  assert.deepEqual([...registry.byPageId.keys()], ['control'])
  assert.equal(registry.issues.length, 1)
  assert.match(registry.issues[0], /未知页面 index/, 'index is now simply an unknown page id, not a shell-reserved route')
  const control = SUPER_PAGES.find((page) => page.id === 'control')
  assert.ok(control)
  assert.equal(resolveSuperPageContent(control, registry).kind, 'registered')
  assert.deepEqual(control.requiredCapabilities, ['page.read', 'reference.preview', 'draft.local'])
  const placeholderPage = SUPER_PAGES.find((page) => page.id === 'space')
  assert.ok(placeholderPage)
  assert.equal(resolveSuperPageContent(placeholderPage, registry).kind, 'placeholder')
})

test('shell removes index, fake-session and enlarged-assistant dead branches while keeping drafts and exit', () => {
  for (const banned of [
    'renderIndex',
    'openPage(\'index\')',
    'data-swb-view-count',
    '全部页面',
    '全部视图',
    'pageId === \'index\'',
    'sectionGroup.id === \'chat\'',
    'swb-session-preview',
    'swb-theme-group-empty',
    'assistantExpanded',
    'expandAssistant',
    'restoreAssistant',
    'swb-assistant-expanded',
    'swb-main-covered',
    'swb-index-button',
    'swb-count-badge',
  ]) {
    assert.equal(shell.includes(banned), false, `shell must not keep dead preview branch ${banned}`)
  }
  for (const banned of [
    'index: LayoutGrid',
    'chat: MessageCircle',
    'graph: Brain',
    'shelf: BookOpen',
    'settings: Settings',
    'automations: ListChecks',
  ]) {
    assert.equal(shell.includes(banned), false, `shell icon table must not keep removed page ${banned}`)
  }
  // Required abilities stay: shared draft editing, exit link, overlay portal host.
  assert.match(shell, /aria-label="助手草稿"/)
  assert.match(shell, /function renderAssistant\(\)/)
  assert.match(shell, /退出预览，回到现有工作台/)
  assert.match(shell, /assistant\.openPanel|openPanel: openAssistant/)
  assert.match(shell, /setOverlayHost/)
  // No removed preview copy may be bundled.
  for (const label of ['神经记忆图谱', '3D 书架', '开发索引', '新对话', '全部文档', '待确认提案', '项目资料与手册', '模型与服务', '插件管理', '自动化任务']) {
    assert.equal(artifact.includes(label), false, `removed preview copy must not be bundled: ${label}`)
  }
  for (const label of ['平面指挥', '小红书工坊', '采集与素材', '预览资产']) {
    assert.ok(artifact.includes(label), `retained preview copy missing from bundle: ${label}`)
  }
})

test('workbench-views is not a production default plugin, is explicitly dev-only, and root build skips it by default', () => {
  const listMatch = /export const DEFAULT_WORKBENCH_PLUGINS[^=]*=\s*\[([\s\S]*?)\]/.exec(adapterSource)
  assert.ok(listMatch, 'DEFAULT_WORKBENCH_PLUGINS must be declared')
  const listBody = listMatch[1]
  for (const id of ['no996-workbench-brand', 'no996-workbench-memory', 'no996-workbench-knowledge', 'no996-workbench-business']) {
    assert.ok(listBody.includes(`'${id}'`), `default plugin list must keep ${id}`)
  }
  assert.equal(listBody.includes('no996-workbench-views'), false, 'default plugin list must not contain no996-workbench-views')
  assert.equal(listBody.includes('workbench-views'), false, 'default plugin list must not reference plugins/workbench-views')
  assert.match(adapterSource, /pluginSpecs/, 'adapter must keep explicit pluginSpecs injection for dev acceptance')
  assert.match(adapterSource, /仅当调用方显式传入 pluginSpecs[\s\S]*开发验收/, 'adapter comment must document explicit dev-only loading')
  // Root build/start no longer build 43 views as a production default.
  assert.match(rootBuildScript, /workbench-views/)
  assert.match(rootBuildScript, /PREVIEW_ONLY_PLUGINS/)
  assert.equal(rootBuildScript.includes('43 视图'), false)
  assert.equal(rootStartScript.includes('43 视图'), false)
  assert.match(rootStartScript, /workbench-views 默认不构建/)
  // Plugin client entry: no 43 badge/banner/all-views production button wording.
  assert.equal(clientSource.includes('43'), false, 'client entry must not carry 43 copy')
  assert.equal(clientSource.includes('全部视图'), false, 'client entry must drop the 全部视图 production label')
  assert.equal(clientSource.includes('sidebar.panellist.trailing'), false, 'count badge slot must be removed')
  assert.equal(clientSource.includes('WorkbenchNavCount'), false)
  assert.match(clientSource, /label: \(\) => `不加班 · 预览资产（\$\{VIEW_COUNT\}）`/)
  assert.match(clientSource, /打开不加班 · 预览资产/)
  assert.match(clientSource, /离线 UI 预览/)
  assert.match(buildScript, /27 business preview assets|27 retained business preview assets/)
})

test('all shell/page CSS is scoped under [data-no996-views] and dark rules follow the official theme attribute', () => {
  const scope = '[data-no996-views]'
  for (const selector of [
    `${scope} .swb`,
    `${scope} .ui02`,
    `${scope} .ui05`,
    `${scope} .ui06`,
    ':is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb',
  ]) {
    assert.ok(artifact.includes(selector), `bundle CSS missing scoped selector: ${selector}`)
  }
  for (const removed of [
    `${scope} .u04`,
    `${scope} .u07`,
    '@keyframes no996-ui03-panel-in',
    'no996-ui03-panel-in',
    'ui07-',
  ]) {
    assert.equal(artifact.includes(removed), false, `bundle CSS must not retain removed owner style: ${removed}`)
  }
  assert.match(buildScript, /scoped under \[data-no996-views\]/)
  assert.match(buildScript, /body\[data-ds-dark-theme\]/)
  assert.match(buildScript, /unscoped CSS selector escaped the build guard/)
  assert.match(buildScript, /keyframes/)
  assert.equal(buildScript.includes('ui03.css'), false)
  assert.equal(buildScript.includes('ui04.css'), false)
  assert.equal(buildScript.includes('ui07.css'), false)
  // The bridge is appended outside the scoper and must already be scoped.
  const withoutComments = bridgeCss.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors = [...withoutComments.matchAll(/(^|\})\s*([^{}]+)\{/g)].map((match) => match[2].trim()).filter(Boolean)
  assert.ok(selectors.length >= 5)
  for (const selectorList of selectors) {
    for (const selector of selectorList.split(',').map((item) => item.trim())) {
      assert.ok(
        selector.includes('[data-no996-views]') || selector.startsWith('.no996-views-'),
        `bridge selector leaks outside plugin scope: ${selector}`,
      )
    }
  }
  assert.match(bridgeCss, /--foreground: var\(--dsw-alias-label-primary/)
  assert.match(bridgeCss, /--primary: var\(--dsw-alias-brand-primary/)
  assert.match(bridgeCss, /\.no996-views-portal-host[\s\S]*z-index: 12/)
  assert.equal(bridgeCss.includes('.no996-views-nav-count'), false, 'dead count badge style must be removed')
})

test('plugin does not add a second React root, iframe, network client, storage or status mutation', () => {
  assert.match(clientSource, /export const inject = \['slots', 'theme', 'layout'\]/)
  assert.match(clientSource, /createPortal\(/)
  assert.match(clientSource, /ctx\.slots\.inject\('main'/)
  assert.match(clientSource, /key: PANEL_ID/)
  assert.match(clientSource, /ctx\.slots\.inject\('sidebar\.panellist'/)
  assert.match(clientSource, /id: PANEL_ID/)
  assert.match(clientSource, /ctx\.slots\.inject\('shell\.overlay'/)
  assert.match(clientSource, /data-no996-views=""/)
  assert.match(clientSource, /style\.remove\(\)/)
  assert.match(clientSource, /resetNo996Router\(\)/)
  // Deliberate panel selection only: the legacy exit link and the explicit composer click.
  const selectCalls = clientSource.split('\n').filter((line) => line.includes('ctx.layout.selectPanel('))
  assert.equal(selectCalls.length, 2)
  assert.ok(selectCalls.some((line) => line.includes('setNo996ExitHandler')))
  assert.ok(selectCalls.some((line) => line.includes('onClick')))
  const applyBody = clientSource.slice(clientSource.indexOf('export function apply'))
  assert.equal(applyBody.includes('ctx.layout.selectPanel(') && /^\s*ctx\.layout\.selectPanel/m.test(applyBody), false, 'must not auto-select on apply')
  assert.doesNotMatch(clientSource, /document\.addEventListener|window\.addEventListener\(\s*['"](?!resize)/)
  for (const banned of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'document.cookie', 'StatusSchema', 'workbench-contract', '/api/', 'connection', 'remote']) {
    assert.equal(clientSource.includes(banned), false, `client entry must not reference ${banned}`)
    assert.equal(registrySource.includes(banned), false, `registry adapter must not reference ${banned}`)
    assert.equal(routerSource.includes(banned), false, `router adapter must not reference ${banned}`)
    assert.equal(themeSource.includes(banned), false, `theme adapter must not reference ${banned}`)
  }
  for (const banned of ['history.pushState', 'history.replaceState', 'location.href', 'location.assign', 'localStorage', 'sessionStorage', 'document.cookie']) {
    assert.equal(routerSource.includes(banned), false, `router adapter must stay in-memory and avoid ${banned}`)
  }
  assert.equal(artifact.includes('fetch('), false)
  assert.equal(artifact.includes('XMLHttpRequest'), false)
  assert.equal(artifact.includes('WebSocket'), false)
  assert.equal(artifact.includes('localStorage'), false)
  assert.equal(artifact.includes('sessionStorage'), false)
  assert.equal(artifact.includes('document.cookie'), false)
  assert.equal(artifact.includes('/api/'), false)
  assert.equal(artifact.includes('<iframe'), false)
  assert.equal(artifact.includes('createRoot'), false)
  assert.equal(artifact.includes('StatusSchema'), false)
  assert.equal(artifact.includes('workbench-contract'), false)
  // Teardown: theme bridge, in-memory route, portal host and style all registered under ctx.effect.
  assert.match(themeSource, /disconnectSource\?\.\(\)/)
  assert.match(routerSource, /export function resetNo996Router/)
  assert.match(clientSource, /element\.remove\(\)/)
  assert.match(clientSource, /observer\?\.disconnect\(\)/)
  assert.match(clientSource, /removeEventListener\('resize', schedule\)/)
})

test('README documents the dev-only package, 27 retained assets, build, integration and offline boundary', () => {
  const readme = read(PLUGIN, 'README.md')
  assert.match(readme, /@no996\/workbench-views/)
  assert.match(readme, /node scripts\/build-client\.mjs/)
  assert.match(readme, /\b27\b/)
  assert.match(readme, /UI 预览|离线预览/)
  assert.match(readme, /sidebar\.panellist/)
  assert.match(readme, /0\.3\.0-rc\.4/)
  assert.match(readme, /不.*真实|不发送|未接线|离线/)
  assert.match(readme, /不在生产默认插件列表|开发预览专用/)
  assert.match(readme, /ui02|UI-02/)
  assert.match(readme, /ui05|UI-05/)
  assert.match(readme, /ui06|UI-06/)
  assert.match(readme, /pluginSpecs/)
  assert.match(readme, /已移除[\s\S]*43[\s\S]*27|43 → 27/)
  assert.doesNotMatch(readme, /共 43|43 个视图清单|42 个业务预览/)
})
