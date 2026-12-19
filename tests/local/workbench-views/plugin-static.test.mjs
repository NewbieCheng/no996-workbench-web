import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { SUPER_PAGES, SUPER_NAV_GROUPS, superPagesForGroup } from '../../../src/features/super-workbench/model.ts'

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

test('package manifest targets the official DSH 0.3.0-rc.4 Web client contract', () => {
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
  assert.ok(statSync(join(PLUGIN, 'lib/client.js')).size > 300_000, 'bundle should carry the 43-view shell and scoped CSS')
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

test('all 43 destinations are present and all 42 business pages come from the existing register.tsx owners', () => {
  assert.equal(SUPER_PAGES.length, 43)
  assert.equal(new Set(SUPER_PAGES.map((page) => page.id)).size, 43)
  const indexPages = SUPER_PAGES.filter((page) => page.id === 'index').map((page) => page.id)
  assert.deepEqual(indexPages, ['index'])
  const business = SUPER_PAGES.filter((page) => page.id !== 'index').map((page) => page.id)
  assert.equal(business.length, 42)
  const grouped = SUPER_NAV_GROUPS.flatMap((group) => superPagesForGroup(group.id).map((page) => page.id))
  assert.equal(grouped.length, 42)
  assert.deepEqual([...grouped].sort(), [...business].sort())

  const byOwner = registerIds()
  assert.equal(byOwner.size, 6)
  const expectedCounts = { ui02: 9, ui03: 1, ui04: 9, ui05: 9, ui06: 9, ui07: 5 }
  const registered = []
  for (const [dir, ids] of byOwner) {
    assert.equal(ids.length, expectedCounts[dir], `${dir} registration count`)
    assert.equal(new Set(ids).size, ids.length, `${dir} duplicate page ids`)
    registered.push(...ids)
  }
  assert.equal(registered.length, 42)
  assert.deepEqual([...registered].sort(), [...business].sort(), 'same-source register.tsx owners must cover every business page')
  assert.deepEqual([...registered, 'index'].sort(), SUPER_PAGES.map((page) => page.id).sort())

  for (const dir of Object.keys(expectedCounts)) {
    assert.match(registrySource, new RegExp(`import ${dir} from '\\.\\./\\.\\./\\.\\./\\.\\./src/features/super-workbench-pages/${dir}/register\\.tsx'`))
    assert.match(registrySource, new RegExp(`${dir}: \\{ default: ${dir} \\}`))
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
  // Shell preconditions for the 43 count, index status and honest offline labels.
  const shell = read(ROOT, 'src/features/super-workbench/SuperWorkbenchPreview.tsx')
  assert.match(shell, /data-swb-view-count=\{SUPER_PAGES\.length\}/)
  assert.match(shell, /共 \{SUPER_PAGES\.length\} 个视图/)
  assert.match(shell, /const registry = useMemo\(\(\) => collectSuperPageRegistrations\(SUPER_PAGE_MODULES\), \[\]\)/)
  assert.match(shell, /preview: true as const/)
  assert.match(shell, /离线预览 · 未连接执行服务/)
  assert.match(shell, /设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据/)
  assert.match(buildScript, /UI 预览 · 布局/)
  assert.ok(artifact.includes('UI 预览 · 布局'), 'built shell must carry the visible UI 预览 badge')
  assert.ok(artifact.includes('离线预览 · 未连接执行服务'))
})

test('all shell/page CSS is scoped under [data-no996-views] and dark rules follow the official theme attribute', () => {
  const scope = '[data-no996-views]'
  for (const selector of [
    `${scope} .swb`,
    `${scope} .ui02`,
    `${scope} .u04`,
    `${scope} .u07`,
    ':is(html.dark, body[data-ds-dark-theme]) [data-no996-views] .swb',
    '@keyframes no996-ui03-panel-in',
  ]) {
    assert.ok(artifact.includes(selector), `bundle CSS missing scoped selector: ${selector}`)
  }
  assert.equal(artifact.includes('@keyframes ui03-panel-in'), false, 'keyframes must be renamed with the no996- prefix')
  assert.match(buildScript, /scoped under \[data-no996-views\]/)
  assert.match(buildScript, /body\[data-ds-dark-theme\]/)
  assert.match(buildScript, /unscoped CSS selector escaped the build guard/)
  assert.match(buildScript, /keyframes/)
  // The bridge is appended outside the scoper and must already be scoped.
  const withoutComments = bridgeCss.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors = [...withoutComments.matchAll(/(^|\})\s*([^{}]+)\{/g)].map((match) => match[2].trim()).filter(Boolean)
  assert.ok(selectors.length >= 6)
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

test('README documents the package, build, integration and offline-preview boundary', () => {
  const readme = read(PLUGIN, 'README.md')
  assert.match(readme, /@no996\/workbench-views/)
  assert.match(readme, /node scripts\/build-client\.mjs/)
  assert.match(readme, /43/)
  assert.match(readme, /UI 预览|离线预览/)
  assert.match(readme, /sidebar\.panellist/)
  assert.match(readme, /0\.3\.0-rc\.4/)
  assert.match(readme, /不.*真实|不发送|未接线|离线/)
})
