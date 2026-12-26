/**
 * 返工 01 外壳、品牌与可定制侧栏：离线单元与静态边界测试。
 * 不启动 DSH、不联网、不调用真实模型、不读写真实用户数据。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (relativePath) => readFileSync(resolve(repoRoot, relativePath), 'utf8')
const loadTs = (relativePath) => import(pathToFileURL(resolve(repoRoot, relativePath)).href)

const nav = await loadTs('plugins/workbench-brand/src/client/sidebar/nav.ts')
const controllerModule = await loadTs('plugins/workbench-brand/src/client/sidebar/nav-controller.ts')
const spaceContext = await loadTs('plugins/workbench-brand/src/client/shell/space-context.ts')
const sidebarContext = await loadTs('plugins/workbench-brand/src/client/shell/sidebar-context.ts')

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    map,
    getItem(key) { return map.has(key) ? map.get(key) : null },
    setItem(key, value) { map.set(key, String(value)) },
  }
}

function syntheticCatalog() {
  return {
    groups: [
      { id: 'core', label: '业务导航', order: 10 },
      { id: 'panels', label: '工具与面板', order: 20 },
    ],
    entries: [
      ...nav.NAV_CATALOG.entries.filter((entry) =>
        ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'].includes(entry.id)),
      {
        id: 'test.optional',
        label: '可选入口',
        description: '仅用于合同测试的可选业务页',
        defaultGroup: 'panels',
        defaultOrder: 50,
        icon: 'panels',
        optional: true,
      },
    ],
  }
}

test('品牌资产使用 main 原版 SVG 几何，不重画也不出现版别字样', () => {
  const art = read('plugins/workbench-brand/src/client/shell/brand-logo.tsx')
  const views = read('plugins/workbench-brand/src/client/views.tsx')
  const css = read('plugins/workbench-brand/src/client/brand.css')
  const index = read('plugins/workbench-brand/src/client/index.tsx')
  const publicSymbol = read('public/brand/logo-symbol-color.svg')
  const symbolPath = publicSymbol.match(/<path[^>]*\bd="([^"]+)"/)?.[1]
  assert.ok(symbolPath && symbolPath.startsWith('M '), 'existing public symbol SVG must contain original path data')

  // Original viewBoxes from main:public/desktop/apps/shell/public/brand/*.svg
  assert.ok(art.includes('viewBox="0 0 1559 356"'), 'horizontal color lockup viewBox')
  assert.ok(art.includes('viewBox="0 0 1898 470"'), 'dark lockup viewBox')
  assert.ok(art.includes('viewBox="0 0 884 836"'), 'color symbol viewBox')
  assert.ok(art.includes('viewBox="-8.22 0 1039.44 983"'), 'white symbol viewBox')
  // Original path geometry (not redrawn letterforms).
  assert.ok(art.includes('M 466 148 L 466 167'), 'original light horizontal lockup path')
  assert.ok(art.includes('M 1378 396 L 1364 417'), 'original dark lockup path')
  assert.ok(art.includes(symbolPath), 'existing public symbol path copied verbatim')
  assert.ok(art.includes('fill="#FF7200"'), 'original white/orange symbol accent')

  for (const [name, source] of [['views.tsx', views], ['brand.css', css], ['index.tsx', index], ['brand-logo.tsx', art]]) {
    assert.equal(source.includes('网页版'), false, `${name} must not contain 网页版`)
    assert.equal(source.includes('桌面版'), false, `${name} must not contain 桌面版`)
    assert.equal(source.includes('AI 工作台'), false, `${name} must not contain the old AI 工作台 pill`)
  }
  assert.equal(views.includes('no996-brand-name__tag'), false, 'brand tag pill removed')
  assert.equal(views.includes('LegacyWorkbenchHome'), false, 'old admin marketing home removed')
  assert.equal(views.includes('旧管理后台式'), false)
  assert.equal(css.includes('.no996-wb__hero'), false, 'legacy hero styles removed')
  assert.equal(css.includes(':root'), false, 'must not rewrite root theme variables')
  assert.ok(css.includes('data-sidebar-collapsed'), 'collapsed rail swaps horizontal lockup for symbol')
  assert.ok(css.includes('[data-sidebar-collapsed] .no996-brand-mark__symbol'), 'symbol shown when collapsed')
  assert.ok(css.includes('body[data-ds-dark-theme]'), 'dark theme chooses dark lockup')
})

test('导航模型默认目录、显隐、排序、分组、恢复默认与新增项合并', () => {
  const catalog = syntheticCatalog()
  const defaults = nav.defaultNavPrefs(catalog)
  assert.deepEqual(defaults.orderedIds, ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools', 'test.optional'])
  assert.deepEqual(defaults.groupById, {
    'no996.workbench': 'core',
    'no996.agents': 'core',
    'no996.projects': 'core',
    'no996.tools': 'panels',
    'test.optional': 'panels',
  })
  assert.deepEqual(defaults.hiddenBusinessIds, ['test.optional'], 'optional entries start hidden')
  assert.deepEqual(defaults.collapsedIds, [])
  assert.deepEqual(defaults.shortcuts, [])
  assert.deepEqual(nav.visibleNavIds(defaults, catalog), ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'])

  // 隐藏/恢复单项
  const hidden = nav.setNavHidden(defaults, 'no996.tools', true, catalog)
  assert.deepEqual(nav.visibleNavIds(hidden, catalog), ['no996.workbench', 'no996.agents', 'no996.projects'])
  assert.deepEqual(nav.visibleNavIds(nav.setNavHidden(hidden, 'no996.tools', false, catalog), catalog), ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'])

  // 排序：把「总控台」后移 /「我的项目」上移均可逆
  const moved = nav.moveNavId(defaults, 'no996.workbench', 1, catalog)
  assert.deepEqual(moved.orderedIds.slice(0, 3), ['no996.agents', 'no996.workbench', 'no996.projects'])
  assert.deepEqual(nav.moveNavId(moved, 'no996.workbench', -1, catalog).orderedIds, defaults.orderedIds)
  assert.deepEqual(nav.reorderNavIds(defaults, ['no996.projects', 'no996.workbench', 'stale-id', 'no996.projects'], catalog).orderedIds.slice(0, 2), ['no996.projects', 'no996.workbench'])

  // 移到分组与折叠：组收起时隐藏组内入口，展开后恢复
  const regrouped = nav.setNavGroup(defaults, 'no996.projects', 'panels', catalog)
  assert.equal(regrouped.groupById['no996.projects'], 'panels')
  assert.equal(nav.setNavGroup(regrouped, 'no996.projects', 'missing-group', catalog).groupById['no996.projects'], 'panels')
  const collapsed = nav.setNavGroupCollapsed(defaults, 'core', true, catalog)
  assert.deepEqual(nav.visibleNavIds(collapsed, catalog), ['no996.tools'])
  assert.deepEqual(nav.visibleNavIds(nav.setNavGroupCollapsed(collapsed, 'core', false, catalog), catalog), ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'])
  assert.equal(nav.navHiddenReason(collapsed, 'no996.agents', catalog), 'group')
  assert.equal(nav.navHiddenReason(hidden, 'no996.tools', catalog), 'hidden')

  // 添加可选入口：只引用现有条目、唯一快捷方式、不复制
  const added = nav.addNavEntry(defaults, 'test.optional', catalog)
  assert.deepEqual(added.shortcuts, ['test.optional'])
  assert.equal(added.hiddenBusinessIds.includes('test.optional'), false)
  assert.ok(nav.visibleNavIds(added, catalog).includes('test.optional'))
  assert.deepEqual(nav.addNavEntry(added, 'test.optional', catalog).shortcuts, ['test.optional'], 'adding twice never duplicates')
  assert.deepEqual(nav.addNavEntry(added, 'no996.workbench', catalog).shortcuts, ['test.optional'], 'only optional entries can be added')
})

test('偏好的新条目追加、旧 ID 跳过、损坏重置与严格校验', () => {
  const catalog = syntheticCatalog()
  const stored = {
    version: 1,
    orderedIds: ['stale.old', 'no996.projects', 'no996.workbench', 'no996.workbench'],
    groupById: { 'no996.projects': 'core', 'stale.old': 'core', __proto__: 'core' },
    collapsedIds: ['core', 'stale-group'],
    hiddenBusinessIds: ['stale.old', 'no996.agents'],
    shortcuts: ['no996.workbench'],
  }
  const parsed = nav.parseNavPrefs(stored, catalog)
  assert.ok(parsed)
  assert.equal(parsed.orderedIds[0], 'no996.projects', 'valid stored order preserved')
  assert.equal(parsed.orderedIds.includes('stale.old'), false, 'stale id skipped')
  assert.ok(parsed.orderedIds.includes('no996.agents'), 'new catalog entry appended')
  assert.ok(parsed.orderedIds.includes('test.optional'), 'new optional entry appended')
  assert.equal(parsed.orderedIds.filter((id) => id === 'no996.workbench').length, 1, 'duplicates collapsed')
  assert.equal(parsed.groupById['test.optional'], 'panels', 'new entry uses default group')
  assert.equal(parsed.groupById['no996.projects'], 'core', 'valid group kept')
  assert.deepEqual(parsed.collapsedIds, ['core'], 'stale group skipped')
  assert.deepEqual(parsed.hiddenBusinessIds, ['no996.agents'], 'stale hidden id skipped')
  assert.deepEqual(parsed.shortcuts, ['no996.workbench'])

  for (const damaged of [null, undefined, {}, { version: 2 }, { version: 1, orderedIds: 'x' }, { version: 1, orderedIds: [1] }, { version: 1, groupById: null }, { version: 1, hiddenBusinessIds: {} }]) {
    assert.equal(nav.parseNavPrefs(damaged, catalog), null, `damaged value rejected: ${JSON.stringify(damaged)}`)
  }

  const withProto = JSON.parse('{"version":1,"orderedIds":["no996.workbench"],"groupById":{"__proto__":"core"}}')
  assert.equal(nav.parseNavPrefs(withProto, catalog), null, 'prototype keys rejected')
})

test('偏好按稳定空间 ID 隔离，读取损坏/异常不损坏旧数据', () => {
  const storage = memoryStorage()
  assert.equal(nav.navStorageKey(''), null)
  assert.equal(nav.navStorageKey(null), null)
  assert.equal(nav.navStorageKey('space/a b'), 'no996.nav.v1:space%2Fa%20b')

  const keyA = nav.navStorageKey('space-a')
  const keyB = nav.navStorageKey('space-b')
  const prefsA = nav.moveNavId(nav.defaultNavPrefs(), 'no996.workbench', 1)
  const writeA = nav.writeNavPrefs(storage, 'space-a', prefsA)
  assert.equal(writeA.ok, true)
  const readA = nav.readNavPrefs(storage, 'space-a')
  assert.equal(readA.source, 'stored')
  assert.deepEqual(readA.prefs.orderedIds, prefsA.orderedIds)
  const readB = nav.readNavPrefs(storage, 'space-b')
  assert.equal(readB.source, 'default')
  assert.deepEqual(readB.prefs.orderedIds, nav.defaultNavPrefs().orderedIds)
  assert.notEqual(keyA, keyB)

  storage.setItem(keyB, '{not-json')
  const corrupt = nav.readNavPrefs(storage, 'space-b')
  assert.equal(corrupt.source, 'corrupt')
  assert.deepEqual(corrupt.prefs.orderedIds, nav.defaultNavPrefs().orderedIds)
  assert.equal(storage.getItem(keyB), '{not-json', 'damaged record left intact until explicit save')

  const brokenRead = { getItem() { throw new Error('denied') }, setItem() {} }
  const readError = nav.readNavPrefs(brokenRead, 'space-a')
  assert.equal(readError.source, 'error')
  assert.deepEqual(readError.prefs.orderedIds, nav.defaultNavPrefs().orderedIds)

  const before = storage.getItem(keyA)
  const failingWrite = { getItem: storage.getItem, setItem() { throw new Error('quota') } }
  const failed = nav.writeNavPrefs(failingWrite, 'space-a', nav.defaultNavPrefs())
  assert.equal(failed.ok, false)
  assert.match(failed.error, /保存失败/)
  assert.equal(storage.getItem(keyA), before, 'failed write did not clobber stored preference')
  assert.equal(nav.writeNavPrefs(null, 'space-a', prefsA).ok, false)
  assert.equal(nav.writeNavPrefs(storage, null, prefsA).ok, false)
})

test('NavController 按空间恢复/保存，保存失败保留旧状态，弹层与卸载清理', async () => {
  const storage = memoryStorage()
  const space = (spaceId, label = spaceId) => async () => ({ spaceId, label, controlOrigin: 'http://127.0.0.1:40986' })
  const navA = new controllerModule.NavController({ storage, loadSpace: space('space-a', '空间 A'), catalog: syntheticCatalog() })
  const events = []
  const unsubscribe = navA.subscribe(() => events.push(navA.getSnapshot()))
  await navA.refreshSpace()
  assert.equal(navA.getSnapshot().spaceId, 'space-a')
  assert.equal(navA.getSnapshot().spaceStatus, 'ready')
  assert.deepEqual(navA.visibleIds(), ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'])
  assert.ok(events.length >= 2)

  const moved = nav.moveNavId(navA.getSnapshot().prefs, 'no996.workbench', 1, navA.catalog)
  const hidden = nav.setNavHidden(moved, 'no996.projects', true, navA.catalog)
  const saved = navA.commit(hidden)
  assert.equal(saved.ok, true)
  assert.deepEqual(navA.visibleIds(), ['no996.agents', 'no996.workbench', 'no996.tools'])
  assert.equal(navA.visibleIds().includes('no996.projects'), false)

  // Space B starts from its own defaults and cannot see A's order/hidden state.
  const navB = new controllerModule.NavController({ storage, loadSpace: space('space-b', '空间 B'), catalog: syntheticCatalog() })
  await navB.refreshSpace()
  assert.deepEqual(navB.visibleIds(), ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'])
  assert.deepEqual(navB.getSnapshot().prefs.orderedIds, nav.defaultNavPrefs(syntheticCatalog()).orderedIds)

  // Back to A: the stored per-space preference is restored.
  const navAReloaded = new controllerModule.NavController({ storage, loadSpace: space('space-a', '空间 A'), catalog: syntheticCatalog() })
  await navAReloaded.refreshSpace()
  assert.equal(navAReloaded.getSnapshot().readSource, 'stored')
  assert.equal(navAReloaded.visibleIds().includes('no996.projects'), false)
  assert.equal(navAReloaded.getSnapshot().prefs.orderedIds[0], 'no996.agents')

  // A failed write keeps the committed state and reports an error (draft is caller-owned).
  const failing = memoryStorage()
  const navFail = new controllerModule.NavController({
    storage: { getItem: failing.getItem, setItem() { throw new Error('quota') } },
    loadSpace: space('space-a'),
  })
  await navFail.refreshSpace()
  const committedBefore = navFail.getSnapshot().prefs
  const writeFailed = navFail.commit(nav.setNavHidden(committedBefore, 'no996.tools', true, navFail.catalog))
  assert.equal(writeFailed.ok, false)
  assert.equal(navFail.getSnapshot().prefs, committedBefore, 'failed save leaves committed prefs object untouched')

  // Editor modal opening/closing notifies subscribers without touching prefs.
  navA.openEditor()
  assert.equal(navA.getSnapshot().modalOpen, true)
  navA.closeEditor()
  assert.equal(navA.getSnapshot().modalOpen, false)

  // Unavailable space context: commit fails honestly; retry after context resolves works.
  let failLoad = true
  const navRetry = new controllerModule.NavController({
    storage,
    catalog: syntheticCatalog(),
    loadSpace: async () => {
      if (failLoad) throw new Error('宿主未就绪')
      return { spaceId: 'space-r', label: '空间 R', controlOrigin: 'http://127.0.0.1:40986' }
    },
  })
  await navRetry.refreshSpace()
  assert.equal(navRetry.getSnapshot().spaceStatus, 'error')
  assert.match(navRetry.getSnapshot().spaceError, /宿主未就绪/)
  assert.equal(navRetry.commit(nav.defaultNavPrefs()).ok, false)
  failLoad = false
  await navRetry.refreshSpace()
  assert.equal(navRetry.getSnapshot().spaceStatus, 'ready')
  assert.equal(navRetry.commit(nav.defaultNavPrefs()).ok, true)

  // Disposal aborts an in-flight load and rejects later commits.
  let capturedSignal = null
  const navDispose = new controllerModule.NavController({
    storage,
    catalog: syntheticCatalog(),
    loadSpace: (signal) => {
      capturedSignal = signal
      return new Promise(() => {})
    },
  })
  void navDispose.refreshSpace()
  navDispose.dispose()
  assert.equal(capturedSignal?.aborted, true, 'dispose aborts pending space context request')
  assert.equal(navDispose.commit(nav.defaultNavPrefs()).ok, false)

  unsubscribe()
  navA.dispose()
  navB.dispose()
  navAReloaded.dispose()
  navFail.dispose()
  navRetry.dispose()
})

test('空间上下文只保留白名单字段，拒绝无协议/带路径或凭据的控制面地址', () => {
  const parsed = spaceContext.parseSpaceContext({
    ok: true,
    spaceId: 'space-a',
    label: ' 空间 A ',
    controlOrigin: 'http://127.0.0.1:40986',
    token: 'must-not-expose',
    extra: { nested: true },
  })
  assert.deepEqual(Object.keys(parsed).sort(), ['controlOrigin', 'label', 'spaceId'])
  assert.deepEqual(parsed, { spaceId: 'space-a', label: '空间 A', controlOrigin: 'http://127.0.0.1:40986' })
  assert.equal(parsed.token, undefined)

  assert.throws(() => spaceContext.parseSpaceContext({ ok: true, spaceId: 'x', controlOrigin: 'javascript:alert(1)' }))
  assert.throws(() => spaceContext.parseSpaceContext({ ok: true, spaceId: 'x', controlOrigin: 'http://127.0.0.1:40986/path' }))
  assert.throws(() => spaceContext.parseSpaceContext({ ok: true, spaceId: 'x', controlOrigin: 'http://user:pass@127.0.0.1:40986' }))
  assert.throws(() => spaceContext.parseSpaceContext({ ok: true, spaceId: '', controlOrigin: 'http://127.0.0.1:40986' }))
  assert.throws(() => spaceContext.parseSpaceContext({ ok: false, error: { message: '未授权' } }), /未授权/)
})

test('侧栏空白右键识别只命中非交互区域', () => {
  const makeTarget = ({ sidebar = true, interactive = false }) => ({
    closest(selector) {
      if (selector === '[data-slot="sidebar"]') return sidebar ? {} : null
      if (selector.includes('button') || selector.includes('input')) return interactive ? {} : null
      return null
    },
  })
  assert.equal(sidebarContext.isSidebarContextTarget(makeTarget({ sidebar: true, interactive: false })), true)
  assert.equal(sidebarContext.isSidebarContextTarget(makeTarget({ sidebar: true, interactive: true })), false)
  assert.equal(sidebarContext.isSidebarContextTarget(makeTarget({ sidebar: false, interactive: false })), false)
  assert.equal(sidebarContext.isSidebarContextTarget(null), false)
  assert.equal(sidebarContext.isSidebarContextTarget({}), false)
})

test('壳层注册、文案与设置入口边界：不替换官方侧栏/工作区/root，卸载即恢复', () => {
  const index = read('plugins/workbench-brand/src/client/index.tsx')
  const navSource = read('plugins/workbench-brand/src/client/sidebar/nav.ts')
  const editor = read('plugins/workbench-brand/src/client/sidebar/NavEditor.tsx')
  const switcherCss = read('plugins/workbench-brand/src/client/stage3/space-switcher.css')

  for (const label of ['总控台', '我的团队', '我的项目', '我的面板']) {
    assert.ok(navSource.includes(label), `default business nav label present: ${label}`)
  }
  for (const forbidden of ['工作台入口', '不加班品牌', '模型与订阅']) {
    assert.equal(index.includes(forbidden), false, `old entry/label removed from index: ${forbidden}`)
  }
  assert.ok(index.includes("from './shell/brand-logo.tsx'"), 'uses original brand art module')
  assert.ok(index.includes('new NavController()'), 'constructs space-scoped nav controller')
  assert.ok(index.includes('nav.visibleIds()'), 'registers panellist rows from committed preferences')
  assert.ok(index.includes('isSidebarContextTarget'), 'blank sidebar context menu opens editor')
  assert.ok(index.includes("id: 'no996-brand'") && index.includes("label: () => '自定义侧栏'"), 'settings section label')
  assert.ok(
    index.includes('EXTENSIONS_SECTION_ID') &&
    index.includes('EXTENSIONS_SECTION_LABEL') &&
    index.includes('EXTENSIONS_SECTION_ORDER'),
    'extensions settings section uses exported contract',
  )
  assert.equal(index.includes("id: 'no996-providers'"), false, 'retired models settings section is not registered')
  assert.equal(index.includes('模型与订阅'), false)

  // Must never shadow official root/sidebar/sidebar.workspaces — re-declaring sidebar
  // children throws SlotOwnershipError and disables the entire plugin at runtime.
  for (const forbidden of ["name: 'root'", "name: 'sidebar'", "name: 'sidebar.workspaces'"]) {
    assert.equal(index.includes(forbidden), false, `must not re-register official slot: ${forbidden}`)
  }
  assert.ok(index.includes('platformIconForPanelId'), 'sidebar panel list uses official color platform SVGs')
  assert.ok(index.includes("name: 'sidebar.brand.mark'"), 'sidebar brand mark slot registered')
  assert.ok(index.includes("name: 'conversation.hero.brand.mark'"), 'hero brand mark slot registered')
  assert.ok(index.includes('AboutFooterAction'), 'about footer action registered beside native settings')
  assert.equal(index.includes('no996-space-switch'), false, 'space switcher registration removed')

  // L4 PATCH-01 sidebar fork checks.
  const l4Index = read('plugins/workbench-sidebar/src/client/index.tsx')
  const l4Root = read('plugins/workbench-sidebar/src/client/SidebarRoot.tsx')
  const l4Footer = read('plugins/workbench-sidebar/src/client/sidebar/SidebarFooter.tsx')
  const l4Css = read('plugins/workbench-sidebar/src/client/sidebar.css')
  assert.ok(l4Index.includes("name: 'sidebar'"), 'L4 fork owns sidebar slot')
  assert.ok(l4Index.includes('SIDEBAR_SECTION_INJECT'), 'L4 fork passes native sectionScroller inject')
  assert.ok(l4Root.includes('onDragStart') && l4Root.includes('onDrop'), 'L4 fork supports drag-and-drop')
  assert.ok(l4Root.includes('SidebarFooter') && l4Footer.includes('恢复默认排序'), 'L4 footer provides reset layout button')
  assert.ok(l4Css.includes('prefers-reduced-motion'), 'L4 sidebar CSS respects reduced motion')
  assert.equal(l4Css.includes(':root'), false, 'L4 sidebar CSS must not touch :root')
  assert.equal(switcherCss.includes('order: 2'), false, 'stale flex order inversion removed')

  // Design-kit tokens stay scoped; page actions come from the shared UI button.
  const kitTokensCss = read('plugins/workbench-brand/src/client/design-kit/tokens.css')
  const sharedTokensCss = read('shared/workbench-ui/client/tokens.css')
  const sharedUiConfig = read('shared/workbench-ui/client/ui/config.ts')
  assert.equal(kitTokensCss.includes(':root'), false, 'design-kit/tokens.css must not touch :root')
  assert.ok(kitTokensCss.includes('body[data-ds-dark-theme]'), 'design-kit/tokens.css supports dark mode')
  assert.ok(sharedTokensCss.includes('prefers-reduced-motion'), 'shared workbench-ui tokens respect reduced motion')
  for (const variant of ['primary', 'secondary']) {
    assert.ok(sharedUiConfig.includes(`'${variant}'`), `shared button includes variant ${variant}`)
  }
  for (const tone of ['neutral', 'danger']) {
    assert.ok(sharedUiConfig.includes(`'${tone}'`), `shared button includes tone ${tone}`)
  }

  // CSS hygiene for new shell/nav styles.
  for (const file of [
    'plugins/workbench-brand/src/client/brand.css',
    'plugins/workbench-brand/src/client/sidebar/nav.css',
    'plugins/workbench-brand/src/client/sidebar/layered-sidebar.css',
    'plugins/workbench-brand/src/client/stage3/space-switcher.css',
  ]) {
    const css = read(file)
    assert.equal(css.includes(':root'), false, `${file} must not touch :root`)
    assert.ok(css.includes('prefers-reduced-motion'), `${file} respects reduced motion`)
  }
  assert.ok(read('plugins/workbench-brand/src/client/sidebar/nav.css').includes('@media (max-width: 560px)'), 'editor narrow layout')
})

test('L4 侧栏主题走官方 ctx.theme 且框架样式使用稳定选择器', () => {
  const l4Index = read('plugins/workbench-sidebar/src/client/index.tsx')
  const l4Root = read('plugins/workbench-sidebar/src/client/SidebarRoot.tsx')
  const l4Css = read('plugins/workbench-sidebar/src/client/sidebar.css')

  assert.equal(l4Root.includes("setAttribute('data-ds-dark-theme'"), false, 'SidebarRoot must not mutate data-ds-dark-theme directly')
  assert.equal(l4Index.includes("setAttribute('data-ds-dark-theme'"), false, 'sidebar index must not mutate data-ds-dark-theme directly')
  assert.ok(l4Index.includes('ctx.theme.setTheme'), 'sidebar index delegates theme changes to official ctx.theme.setTheme')

  assert.equal(l4Css.includes('#root > div'), false, 'sidebar CSS must not use brittle #root > div selectors')
  assert.equal(l4Css.includes('style*="col-resize"'), false, 'sidebar CSS must not match non-inline col-resize style')
  assert.equal(l4Css.includes('#f4f2ee'), false, 'sidebar CSS must not hardcode beige #f4f2ee')
  assert.ok(l4Css.includes('[data-side="sidebar"]'), 'sidebar CSS hides drag handle via [data-side="sidebar"]')
  assert.ok(l4Css.includes('border-top-left-radius: 16px'), 'sidebar CSS rounds AppFrame center column top-left corner')
})
