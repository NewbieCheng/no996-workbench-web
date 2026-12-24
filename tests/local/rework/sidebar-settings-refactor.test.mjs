/**
 * D4 sidebar container & settings editor refactor guard.
 *
 * Covers three layers without touching real host data:
 *   1. Pure models: layout re-exports, drag/search helpers, tab preference,
 *      and the NavEditor draft rules (order, grouping, collapse, add, hints).
 *   2. SSR of the controlled sidebar chrome and the embedded/modal editor,
 *      checking preserved data hooks, ARIA attributes and visible content.
 *   3. Browser behavior of the mounted SidebarRoot and NavEditor draft/save
 *      flow with synthetic hosts (no network, no real space storage).
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const loadTs = (relative) => import(pathToFileURL(resolve(repoRoot, relative)).href)

const SIDEBAR_CLIENT = 'plugins/workbench-sidebar/src/client'
const BRAND_SIDEBAR = 'plugins/workbench-brand/src/client/sidebar'
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const model = await loadTs(`${SIDEBAR_CLIENT}/model.ts`)
const layout = await loadTs(`${SIDEBAR_CLIENT}/sidebar/layout-model.ts`)
const drag = await loadTs(`${SIDEBAR_CLIENT}/sidebar/drag.ts`)
const search = await loadTs(`${SIDEBAR_CLIENT}/sidebar/search.ts`)
const config = await loadTs(`${SIDEBAR_CLIENT}/sidebar/sidebar-config.ts`)
const nav = await loadTs(`${BRAND_SIDEBAR}/nav.ts`)
const navControllerModule = await loadTs(`${BRAND_SIDEBAR}/nav-controller.ts`)
const editorModel = await loadTs(`${BRAND_SIDEBAR}/nav-editor/editor-model.ts`)

const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    map,
    getItem(key) { return map.has(key) ? map.get(key) : null },
    setItem(key, value) { map.set(key, String(value)) },
    removeItem(key) { map.delete(key) },
    clear() { map.clear() },
  }
}

function syntheticCatalog() {
  return {
    groups: [
      { id: 'panels', label: '工具与面板', order: 20 },
      { id: 'core', label: '业务导航', order: 10 },
      { id: 'content', label: '内容创作', order: 30 },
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
      {
        id: 'test.optional-2',
        label: '第二可选入口',
        description: '第二个可选业务页',
        defaultGroup: 'content',
        defaultOrder: 60,
        icon: 'studio',
        optional: true,
      },
    ],
  }
}

function sidebarPanels() {
  return [
    { id: 'no996.workbench', order: 10, label: '总控台' },
    { id: 'no996.agents', order: 20, label: '我的团队' },
    { id: 'no996.studio.posters', order: 140, label: '模板海报' },
    { id: 'no996.studio.product-position', order: 150, label: '产品定位' },
    { id: 'no996-memory', order: 200, label: '记忆' },
    { id: 'no996.dept.legal-review', order: 360, label: '合规审核' },
    { id: 'no996.plugins', order: 300, label: '插件' },
    { id: 'third-party-crm', order: 400, label: '客户看板' },
  ]
}

const primitivesStub = {
  name: 'ssr-primitives-stub',
  setup(builder) {
    builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'stub',
    }))
    builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      loader: 'js',
      contents: [
        'export const Tooltip = ({ children }) => children ?? null;',
        'export const Modal = () => null;',
        'export const Switch = () => null;',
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

async function loadNodeModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(module, module.exports, require)
  return module.exports
}

/* ------------------------------------------------------------------ */
/* 1. Pure models                                                      */
/* ------------------------------------------------------------------ */

test('model facade re-exports the extracted layout model with identical rules', () => {
  for (const key of [
    'SIDEBAR_BUCKETS',
    'createEmptyLayout',
    'resolveGroupedPanels',
    'movePanelItem',
    'toggleBucketCollapsed',
    'parseSidebarLayout',
    'readSidebarLayout',
    'writeSidebarLayout',
    'markExtensionSeen',
  ]) {
    assert.equal(model[key], layout[key], `model.ts must re-export layout.${key}`)
  }
  const entries = sidebarPanels()
  const emptyLayout = model.createEmptyLayout()
  const grouped = model.resolveGroupedPanels(entries, emptyLayout)
  assert.deepEqual(grouped.core.map((entry) => entry.id), ['no996.workbench', 'no996-memory'])
  assert.deepEqual(grouped.content.map((entry) => entry.id), ['no996.studio.posters'])
  assert.deepEqual(
    grouped.extensions.map((entry) => entry.id),
    ['no996.plugins', 'no996.studio.product-position', 'third-party-crm'],
  )

  const moved = model.movePanelItem(entries, emptyLayout, 'no996.studio.posters', 'core', 'no996.workbench', 'after')
  assert.deepEqual(moved.bucketItems.core.slice(0, 3), ['no996.workbench', 'no996.studio.posters', 'no996-memory'])
  assert.equal(moved.customized, true)
  assert.equal(model.movePanelItem(entries, moved, 'x', 'extensions', 'x'), moved, 'self-move is a no-op')

  const collapsed = model.toggleBucketCollapsed(emptyLayout, 'content')
  assert.deepEqual(collapsed.collapsedBuckets, ['content'])
  assert.equal(model.toggleBucketCollapsed(collapsed, 'core'), collapsed, 'core is not collapsible')
  const movedIntoCollapsed = model.movePanelItem(entries, { ...collapsed, customized: true }, 'no996.studio.posters', 'content', null)
  assert.equal(movedIntoCollapsed.collapsedBuckets.includes('content'), false, 'dropping into a bucket expands it')

  const roundTrip = model.parseSidebarLayout(JSON.parse(JSON.stringify(moved)))
  assert.deepEqual(roundTrip, moved)
  const legacy = model.parseSidebarLayout({
    version: 1,
    bucketItems: { panels: ['no996.workbench', 'no996.workbench', '  ', 'stale'] },
    collapsedBuckets: ['core', 'extensions', 'stale-group'],
    customized: true,
  })
  assert.deepEqual(legacy.bucketItems.core, ['no996.workbench', 'stale'])
  assert.deepEqual(legacy.collapsedBuckets, ['core', 'extensions'])
  assert.equal(legacy.customized, true)
})

test('drag and search helpers keep boundary and wraparound semantics', () => {
  assert.equal(drag.dropPositionAt(109, 100, 20), 'before')
  assert.equal(drag.dropPositionAt(110, 100, 20), 'after', 'exact midpoint drops after the row')
  assert.equal(drag.dropPositionAt(131, 100, 20), 'after')
  assert.equal(drag.resolveDraggedId('active', 'payload'), 'active')
  assert.equal(drag.resolveDraggedId(null, 'payload'), 'payload')
  assert.equal(drag.resolveDraggedId(null, ''), null)

  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  assert.equal(drag.adjacentMoveTarget(items, 'a', -1), null)
  assert.equal(drag.adjacentMoveTarget(items, 'a', 1)?.id, 'b')
  assert.equal(drag.adjacentMoveTarget(items, 'c', 1), null)
  assert.equal(drag.adjacentMoveTarget(items, 'missing', 1), null)

  assert.equal(search.normalizeSearchQuery('  Posters '), 'posters')
  assert.equal(search.matchesSearchQuery('', '任意字段'), true)
  assert.equal(search.matchesSearchQuery('创作', '内容创作', '其他'), true)
  assert.equal(search.matchesSearchQuery('插件', '公众号', '插件拓展'), true)
  assert.equal(search.matchesSearchQuery('missing', '内容创作', '插件拓展'), false)
  assert.equal(search.stepSearchIndex(0, 0, 1), 0)
  assert.equal(search.stepSearchIndex(0, 3, -1), 2)
  assert.equal(search.stepSearchIndex(2, 3, 1), 0)
  assert.equal(search.stepSearchIndex(5, 3, 1), 0, 'out-of-range current index normalizes first')
})

test('tab preference reads/writes safely and row badges stay static catalog config', () => {
  const previous = globalThis.localStorage
  const storage = memoryStorage()
  globalThis.localStorage = storage
  try {
    assert.equal(config.readActiveTab(), 'workbench')
    config.writeActiveTab('workspaces')
    assert.equal(storage.map.get(config.TAB_STORAGE_KEY), 'workspaces')
    assert.equal(config.readActiveTab(), 'workspaces')
    storage.setItem(config.TAB_STORAGE_KEY, 'unknown')
    assert.equal(config.readActiveTab(), 'workbench')
  } finally {
    if (previous === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previous
  }
  assert.deepEqual([...config.ROW_BADGES.entries()], [
    ['产品定位', 'new'],
    ['小红书工坊', 'beta'],
    ['公众号工坊', 'beta'],
    ['朋友圈运营', 'new'],
    ['采集与素材', 'beta'],
  ])
})

test('editor model preserves display order, optional add flow, grouping, collapse and move rules', () => {
  const catalog = syntheticCatalog()
  const defaults = nav.defaultNavPrefs(catalog)
  assert.deepEqual(editorModel.sortedEditorGroups(catalog.groups).map((group) => group.id), ['core', 'panels', 'content'])
  assert.deepEqual(
    editorModel.editorDisplayIds(defaults, catalog),
    ['no996.workbench', 'no996.agents', 'no996.projects', 'no996.tools'],
  )
  assert.deepEqual(
    editorModel.addableEditorEntries(catalog, defaults.shortcuts).map((entry) => entry.id),
    ['test.optional', 'test.optional-2'],
  )

  const added = editorModel.editorAddEntry(defaults, 'test.optional', catalog)
  assert.deepEqual(added.shortcuts, ['test.optional'])
  const displayAfterAdd = editorModel.editorDisplayIds(added, catalog)
  assert.ok(displayAfterAdd.includes('test.optional'))
  assert.equal(editorModel.editorAddEntry(added, 'no996.workbench', catalog).shortcuts.includes('no996.workbench'), false)
  const ordered = editorModel.editorOrderedEntries(displayAfterAdd, catalog)
  assert.deepEqual(ordered.map((entry) => entry.id), displayAfterAdd)

  // Moving the first entry up is a no-op that returns the same object.
  assert.equal(editorModel.moveEditorEntry(defaults, 'no996.workbench', -1, catalog), defaults)
  const movedDown = editorModel.moveEditorEntry(defaults, 'no996.workbench', 1, catalog)
  assert.deepEqual(editorModel.editorDisplayIds(movedDown, catalog), ['no996.agents', 'no996.workbench', 'no996.projects', 'no996.tools'])
  assert.deepEqual(
    editorModel.editorDisplayIds(editorModel.moveEditorEntry(movedDown, 'no996.workbench', -1, catalog), catalog),
    editorModel.editorDisplayIds(defaults, catalog),
  )

  // Drag onto a target inserts before it without disturbing non-display ids.
  const dropped = editorModel.dropEditorEntry(defaults, 'no996.projects', 'no996.agents', catalog)
  assert.deepEqual(editorModel.editorDisplayIds(dropped, catalog), ['no996.workbench', 'no996.projects', 'no996.agents', 'no996.tools'])
  assert.equal(editorModel.dropEditorEntry(defaults, 'no996.agents', 'no996.agents', catalog), defaults)
  assert.equal(editorModel.dropEditorEntry(defaults, 'missing', 'no996.agents', catalog), defaults)

  const baseOrdered = editorModel.editorOrderedEntries(editorModel.editorDisplayIds(defaults, catalog), catalog)
  assert.equal(baseOrdered.length, 4)
  const hidden = editorModel.editorHiddenToggle(defaults, 'no996.agents', true, catalog)
  assert.equal(editorModel.editorVisibleEntryCount(baseOrdered, hidden), baseOrdered.length - 1)
  const collapsed = editorModel.editorCollapsedToggle(defaults, 'core', true, catalog)
  assert.equal(editorModel.editorVisibleEntryCount(baseOrdered, collapsed), 1, 'collapsing core hides its three entries')
  const regrouped = editorModel.editorGroupChange(defaults, 'no996.projects', 'panels', catalog)
  assert.equal(regrouped.groupById['no996.projects'], 'panels')
  assert.equal(editorModel.editorGroupChange(regrouped, 'no996.projects', 'missing', catalog).groupById['no996.projects'], 'panels')
})

test('editor read hints and commit descriptions map every feedback state', () => {
  assert.match(editorModel.editorReadHint('corrupt'), /已损坏/)
  assert.match(editorModel.editorReadHint('error'), /读取本地偏好失败/)
  assert.match(editorModel.editorReadHint('unavailable'), /尚未就绪/)
  assert.equal(editorModel.editorReadHint('stored'), null)
  assert.equal(editorModel.editorReadHint('default'), null)
  assert.equal(editorModel.editorCommitDescribedBy(null, null), undefined)
  assert.equal(editorModel.editorCommitDescribedBy(null, 'notice'), 'notice')
  assert.equal(editorModel.editorCommitDescribedBy('error', 'notice'), 'error notice')
})

/* ------------------------------------------------------------------ */
/* 2. SSR                                                              */
/* ------------------------------------------------------------------ */

const sidebarBundle = await loadNodeModule(`${SIDEBAR_CLIENT}/SidebarRoot.tsx`)
const editorBundle = await loadNodeModule(`${BRAND_SIDEBAR}/NavEditor.tsx`)

function renderSidebar(overrides = {}) {
  const panels = overrides.panels ?? sidebarPanels()
  const props = {
    usePanels: (selector) => selector(panels),
    useInstalledBundles: (selector) => selector(overrides.bundles ?? []),
    usePanelInfo: (selector) => selector({ activePanelId: overrides.activePanelId ?? null }),
    useColorScheme: (selector) => selector('light'),
    renderSlot: (name, p) => React.createElement('span', { 'data-slot': name, 'data-wide': p?.wide ? '1' : undefined }),
    renderFactorySlot: () => null,
    sectionHookContext: {},
    toggleSidebar: () => {},
    selectPanel: () => {},
    ...overrides,
  }
  return renderToStaticMarkup(React.createElement(sidebarBundle.SidebarRoot, props))
}

test('SSR controlled sidebar keeps official skeleton, rows, buckets, spaces tab and footer hooks', () => {
  const wide = renderSidebar({ activePanelId: 'no996.studio.posters' })
  assert.ok(wide.includes('data-no996-l4-sidebar=""'))
  assert.ok(wide.includes('aria-label="导航"'))
  assert.ok(wide.includes('data-no996-bucket="core"'))
  assert.ok(wide.includes('data-no996-bucket="content"'))
  assert.ok(wide.includes('data-no996-bucket="extensions"'))
  assert.ok(wide.includes('data-no996-bucket="biz-review"'))
  assert.ok(wide.includes('data-no996-panel-id="no996.workbench"'))
  assert.ok(wide.includes('data-no996-panel-id="no996.studio.posters"'))
  assert.ok(wide.includes('aria-current="page"'))
  assert.ok(wide.includes('data-delivery-page-id="posters"'))
  assert.ok(wide.includes('no996-l4-bucket__collapse'))
  assert.ok(wide.includes('role="tabpanel"'))
  assert.ok(wide.includes('aria-label="超级对话"'))
  assert.ok(wide.includes('data-slot="sidebar.workspaces"'))
  assert.ok(wide.includes('data-slot="sidebar.settings"'))
  assert.ok(wide.includes('data-slot="sidebar.brand.mark"'))
  // The protected SidebarFooter mounts footer actions only inside the native
  // launcher menu portal, so they never appear in SSR; keep the real source
  // registration guarded instead of asserting impossible SSR markup.
  const sidebarFooterSource = read(`${SIDEBAR_CLIENT}/sidebar/SidebarFooter.tsx`)
  assert.ok(
    sidebarFooterSource.includes("renderSlot('sidebar.footer.action', { wide: true })"),
    'SidebarFooter still registers the footer action slot in the menu',
  )
  assert.ok(sidebarFooterSource.includes('menu && createPortal('), 'footer actions mount only after the launcher menu opens')
  assert.equal(wide.includes('恢复默认排序'), false, 'reset only appears for customized layouts')
  assert.equal(wide.includes('data-sidebar-collapsed'), false)

  const rail = renderSidebar({ collapsed: true })
  assert.ok(rail.includes('class="no996-l4-sidebar is-rail"'))
  assert.ok(rail.includes('data-sidebar-collapsed=""'))
  assert.ok(rail.includes('data-sidebar-toggle="true"'))
  assert.ok(rail.includes('aria-label="展开侧边栏"'))
  assert.equal(rail.includes('data-slot="sidebar.workspaces"'), false, 'rail does not render the wide workspaces tab')
})

test('SSR embedded and modal NavEditor render controlled sections, optional add list and footer hooks', () => {
  const catalog = syntheticCatalog()
  const navA = new navControllerModule.NavController({
    storage: memoryStorage(),
    catalog,
    loadSpace: async () => ({ spaceId: 'space-a', label: '空间 A', controlOrigin: 'http://127.0.0.1:40986' }),
  })
  const embedded = renderToStaticMarkup(React.createElement(editorBundle.SidebarSettingsSection, { nav: navA }))
  assert.ok(embedded.includes('data-no996-sidebar-settings=""'))
  assert.ok(embedded.includes('data-no996-nav-editor="embedded"'))
  assert.ok(embedded.includes('自定义侧栏'))
  assert.ok(embedded.includes('data-no996-nav-group="core"'))
  assert.ok(embedded.includes('data-no996-nav-group="panels"'))
  assert.ok(embedded.includes('data-no996-nav-item="no996.workbench"'))
  assert.ok(embedded.includes('data-no996-nav-drag="no996.workbench"'))
  assert.ok(embedded.includes('data-no996-nav-group-pick="no996.workbench"'))
  assert.ok(embedded.includes('aria-label="在侧栏显示「总控台」"'))
  assert.ok(embedded.includes('data-no996-nav-add="test.optional"'))
  assert.equal(embedded.includes('data-no996-nav-item="test.optional"'), false, 'unadded optional entries stay in add list only')
  assert.ok(embedded.includes('data-no996-nav-action="reset"'))
  assert.ok(embedded.includes('data-no996-nav-action="cancel"'))
  assert.ok(embedded.includes('data-no996-nav-action="done"'))
  assert.equal(embedded.includes('data-no996-nav-close'), false, 'close button is modal-only')
  assert.equal(embedded.includes('data-no996-nav-dirty'), false)
  assert.equal(embedded.includes('data-no996-nav-space-status'), false, 'idle snapshot renders no loading status')

  const modal = renderToStaticMarkup(React.createElement(editorBundle.NavEditor, { nav: navA, mode: 'modal' }))
  assert.ok(modal.includes('data-no996-nav-editor="modal"'))
  assert.ok(modal.includes('data-no996-nav-close=""'))
  assert.ok(modal.includes('aria-label="关闭自定义侧栏"'))
  navA.dispose()
})

test('SSR NavEditor surfaces corrupt-read hint and space errors from the controller snapshot', async () => {
  const catalog = syntheticCatalog()
  const storage = memoryStorage()
  const key = nav.navStorageKey('space-corrupt')
  storage.setItem(key, '{not-json')
  const corruptNav = new navControllerModule.NavController({
    storage,
    catalog,
    loadSpace: async () => ({ spaceId: 'space-corrupt', label: '损坏空间', controlOrigin: 'http://127.0.0.1:40986' }),
  })
  await corruptNav.refreshSpace()
  const corruptMarkup = renderToStaticMarkup(React.createElement(editorBundle.NavEditor, { nav: corruptNav, mode: 'embedded' }))
  assert.ok(corruptMarkup.includes('data-no996-nav-read-hint=""'))
  assert.match(corruptMarkup, /本地保存的侧栏偏好已损坏/)
  corruptNav.dispose()

  const failingNav = new navControllerModule.NavController({
    storage: memoryStorage(),
    catalog,
    loadSpace: async () => { throw new Error('宿主未就绪') },
  })
  await failingNav.refreshSpace()
  const errorMarkup = renderToStaticMarkup(React.createElement(editorBundle.NavEditor, { nav: failingNav, mode: 'embedded' }))
  assert.ok(errorMarkup.includes('data-no996-nav-space-error=""'))
  assert.match(errorMarkup, /读取当前空间标识失败：宿主未就绪/)
  assert.ok(errorMarkup.includes('重试读取空间信息'))
  failingNav.dispose()

  const loadingNav = new navControllerModule.NavController({
    storage: memoryStorage(),
    catalog,
    loadSpace: () => new Promise(() => {}),
  })
  void loadingNav.refreshSpace()
  const loadingMarkup = renderToStaticMarkup(React.createElement(editorBundle.NavEditor, { nav: loadingNav, mode: 'embedded' }))
  assert.ok(loadingMarkup.includes('data-no996-nav-space-status="loading"'))
  assert.ok(loadingMarkup.includes('正在读取当前空间标识…'))
  loadingNav.dispose()
})

/* ------------------------------------------------------------------ */
/* 3. Browser behavior                                                 */
/* ------------------------------------------------------------------ */

let server = null
let baseUrl = ''
let browser = null
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SidebarRoot } from './${SIDEBAR_CLIENT}/SidebarRoot.tsx'
import { NavController } from './${BRAND_SIDEBAR}/nav-controller.ts'
import { SidebarSettingsSection } from './${BRAND_SIDEBAR}/NavEditor.tsx'

const catalog = {
  groups: [
    { id: 'core', label: '业务导航', order: 10 },
    { id: 'panels', label: '工具与面板', order: 20 },
  ],
  entries: [
    { id: 'no996.workbench', label: '总控台', description: '总控台', defaultGroup: 'core', defaultOrder: 10, icon: 'control' },
    { id: 'no996.agents', label: '我的团队', description: '我的团队', defaultGroup: 'core', defaultOrder: 20, icon: 'team' },
    { id: 'no996.projects', label: '我的项目', description: '我的项目', defaultGroup: 'core', defaultOrder: 30, icon: 'projects' },
    { id: 'no996.tools', label: '我的面板', description: '我的面板', defaultGroup: 'panels', defaultOrder: 40, icon: 'panels' },
    { id: 'test.optional', label: '可选入口', description: '可选业务页', defaultGroup: 'panels', defaultOrder: 50, icon: 'panels', optional: true },
  ],
}

const panels = [
  { id: 'no996.workbench', order: 10, label: '总控台' },
  { id: 'no996-memory', order: 200, label: '记忆' },
  { id: 'no996.studio.product-hub', order: 120, label: '产品中心' },
  { id: 'no996.studio.posters', order: 140, label: '模板海报' },
  { id: 'third-party-crm', order: 400, label: '客户看板' },
]

let root = null
const calls = { selectPanel: [], toggleSidebar: 0, openPlugins: 0, nativeSettings: 0, openSplit: [], toggleSplit: 0 }
window.__calls = calls

export function mountSidebar() {
  root?.unmount()
  const host = document.getElementById('root')
  root = createRoot(host)
  root.render(React.createElement(SidebarRoot, {
    usePanels: (selector) => selector(panels),
    useInstalledBundles: (selector) => selector([]),
    usePanelInfo: (selector) => selector({ activePanelId: null }),
    useColorScheme: (selector) => selector('light'),
    renderSlot: (name, props) => React.createElement('span', { 'data-slot': name, 'data-wide': props?.wide ? '1' : undefined }, name),
    renderFactorySlot: () => null,
    sectionHookContext: {},
    toggleSidebar: () => { calls.toggleSidebar += 1 },
    selectPanel: (id) => { calls.selectPanel.push(id) },
    openPluginsPanel: () => { calls.openPlugins += 1 },
    openNativeSettings: () => { calls.nativeSettings += 1 },
    openSplitChat: (destination) => { calls.openSplit.push(destination) },
    toggleSplitChat: () => { calls.toggleSplit += 1 },
  }))
}

export async function mountEditor(spaceReady = true) {
  root?.unmount()
  const storage = {
    map: new Map(),
    getItem(key) { return this.map.has(key) ? this.map.get(key) : null },
    setItem(key, value) { if (this.failWrites) throw new Error('存储写入失败：配额不足'); this.map.set(key, String(value)) },
  }
  window.__editorStorage = storage
  const nav = new NavController({
    storage,
    catalog,
    loadSpace: async () => {
      if (!spaceReady) throw new Error('宿主未就绪')
      return { spaceId: 'space-a', label: '空间 A', controlOrigin: 'http://127.0.0.1:40986' }
    },
  })
  window.__nav = nav
  await nav.refreshSpace()
  const host = document.getElementById('root')
  root = createRoot(host)
  root.render(React.createElement(SidebarSettingsSection, { nav }))
}

window.__mountSidebar = mountSidebar
window.__mountEditor = mountEditor
window.__unmount = () => { root?.unmount(); root = null; window.__nav?.dispose() }
`

before(async () => {
  if (!existsSync(CHROME_PATH)) {
    setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  try {
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'sidebar-settings-refactor-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      plugins: [primitivesStub],
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>sidebar refactor</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

async function openPage(t) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mountSidebar === 'function')
  return { context, page, errors }
}

test('mounted sidebar keeps search, collapse, Alt+Arrow reorder, reset and tab persistence', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); window.__mountSidebar() })
    await page.waitForSelector('[data-no996-panel-id="no996.workbench"]')

    // Collapse/expand writes the layout and toggles aria-expanded/hidden/inert.
    const contentHeader = page.locator('[data-no996-bucket="content"] .no996-l4-bucket__header')
    assert.equal(await contentHeader.getAttribute('aria-expanded'), 'true')
    await contentHeader.click()
    assert.equal(await contentHeader.getAttribute('aria-expanded'), 'false')
    const collapse = page.locator('[data-no996-bucket="content"] .no996-l4-bucket__collapse')
    assert.equal(await collapse.getAttribute('aria-hidden'), 'true')
    assert.equal(await collapse.getAttribute('inert'), '')
    const storedAfterCollapse = await page.evaluate(() => JSON.parse(localStorage.getItem('no996.l4.sidebar.layout.v1')))
    assert.deepEqual(storedAfterCollapse.collapsedBuckets, ['content'])
    await contentHeader.click()
    assert.equal(await contentHeader.getAttribute('aria-expanded'), 'true')

    // Custom search with keyboard selection routes through selectPanel.
    const search = page.locator('.no996-l4-cmd__input')
    await search.click()
    await search.fill('模板')
    await page.waitForSelector('.no996-l4-cmd__panel')
    assert.match(await page.locator('.no996-l4-cmd__panel').innerText(), /模板海报/)
    await search.press('Enter')
    assert.deepEqual(await page.evaluate(() => window.__calls.selectPanel), ['no996.studio.posters'])
    assert.equal(await search.inputValue(), '')
    assert.equal(await page.locator('.no996-l4-cmd__panel').count(), 0, 'Enter closes search and clears query')

    // Ctrl+K reopens the command palette and focuses the input.
    await page.keyboard.press('Control+k')
    await page.waitForSelector('.no996-l4-cmd__panel')
    assert.equal(await search.evaluate((element) => document.activeElement === element), true)
    await search.press('Escape')
    assert.equal(await page.locator('.no996-l4-cmd__panel').count(), 0)

    // Alt+ArrowUp reorders "模板海报" before "产品中心"; reset appears and restores.
    const postersRow = page.locator('[data-no996-panel-id="no996.studio.posters"]')
    await postersRow.focus()
    await postersRow.press('Alt+ArrowUp')
    const contentIds = () => page.locator('[data-no996-bucket="content"] [data-no996-panel-id]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-no996-panel-id')))
    assert.deepEqual(await contentIds(), ['no996.studio.posters', 'no996.studio.product-hub'])
    const reset = page.locator('.no996-l4-resetIconBtn')
    await reset.waitFor()
    assert.equal(await reset.getAttribute('aria-label'), '恢复默认排序')
    await reset.click()
    assert.deepEqual(await contentIds(), ['no996.studio.product-hub', 'no996.studio.posters'])
    assert.equal(await page.locator('.no996-l4-resetIconBtn').count(), 0)

    // Workspaces tab switch persists to localStorage and toggles hidden.
    const trigger = page.locator('.no996-l4-viewSelect__trigger')
    await trigger.click()
    await page.getByRole('menuitemradio', { name: /超级对话/ }).click()
    assert.equal(await trigger.innerText().then((text) => text.includes('超级对话')), true)
    assert.equal(await page.evaluate(() => localStorage.getItem('no996.l4.sidebar.tab.v1')), 'workspaces')
    assert.equal(await page.locator('[data-sidebar-scrollport]').getAttribute('hidden'), '')
    assert.equal(await page.locator('.no996-l4-workspacesTab').getAttribute('hidden'), null)

    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('mounted NavEditor keeps draft on save failure, retries successfully, and discards on cancel', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => { localStorage.clear(); return window.__mountEditor().then(() => {}).catch(() => {}) })
    await page.waitForSelector('[data-no996-nav-editor="embedded"]')

    // Initial default render, then hide an entry and move it; draft remains local.
    const agents = page.locator('[data-no996-nav-item="no996.agents"]')
    await agents.locator('.no996-nav-editor__visibilityBtn').click()
    assert.equal(await page.locator('[data-no996-nav-dirty]').innerText(), '未保存')
    assert.equal(await page.locator('[data-no996-nav-notice]').count(), 0)
    assert.equal(await agents.locator('.no996-nav-editor__visibilityBtn').getAttribute('aria-checked'), 'false')
    assert.equal(await page.locator('[data-no996-workbench]').count(), 0)

    // Failed save keeps draft + committed state and surfaces the retry alert.
    await page.evaluate(() => { window.__editorStorage.failWrites = true })
    await page.locator('[data-no996-nav-action="done"]').click()
    await page.waitForSelector('[data-no996-nav-save-error]')
    assert.match(await page.locator('[data-no996-nav-save-error]').innerText(), /保存失败/)
    assert.match(await page.locator('[data-no996-nav-save-error]').innerText(), /草稿与当前生效布局均已保留/)
    assert.equal(await page.locator('[data-no996-nav-dirty]').count(), 1, 'draft still marked dirty')
    assert.equal(await page.locator('[data-no996-nav-item="no996.agents"] .no996-nav-editor__visibilityBtn').getAttribute('aria-checked'), 'false')
    assert.equal(await page.evaluate(() => window.__nav.getSnapshot().prefs.hiddenBusinessIds.includes('no996.agents')), false, 'committed prefs unchanged after failure')

    // Retry after storage recovers saves the same draft and clears the error.
    await page.evaluate(() => { window.__editorStorage.failWrites = false })
    await page.locator('[data-no996-nav-save-error] button').click()
    await page.waitForSelector('[data-no996-nav-notice]')
    assert.match(await page.locator('[data-no996-nav-notice]').innerText(), /已保存当前空间的侧栏布局/)
    assert.equal(await page.locator('[data-no996-nav-save-error]').count(), 0)
    assert.equal(await page.locator('[data-no996-nav-dirty]').count(), 0)
    assert.equal(await page.evaluate(() => window.__nav.getSnapshot().prefs.hiddenBusinessIds.includes('no996.agents')), true)

    // Cancel discards dirty changes back to the committed draft.
    await page.locator('[data-no996-nav-item="no996.projects"] .no996-nav-editor__visibilityBtn').click()
    assert.equal(await page.locator('[data-no996-nav-dirty]').count(), 1)
    await page.locator('[data-no996-nav-action="cancel"]').click()
    assert.equal(await page.locator('[data-no996-nav-dirty]').count(), 0)
    assert.equal(await page.locator('[data-no996-nav-item="no996.projects"] .no996-nav-editor__visibilityBtn').getAttribute('aria-checked'), 'true')

    // Add list, reset draft and keyboard-accessible move buttons.
    await page.locator('[data-no996-nav-add="test.optional"]').click()
    assert.equal(await page.locator('[data-no996-nav-item="test.optional"]').count(), 1)
    await page.locator('[data-no996-nav-action="reset"]').click()
    assert.match(await page.locator('[data-no996-nav-notice]').innerText(), /已恢复默认布局草稿/)
    assert.equal(await page.locator('[data-no996-nav-item="test.optional"]').count(), 0)
    assert.equal(await page.locator('[data-no996-nav-dirty]').count(), 1)

    // Group picker is a custom listbox and changes the entry's group in the draft.
    const pick = page.locator('[data-no996-nav-group-pick="no996.tools"]')
    await pick.click()
    await page.waitForSelector('[data-no996-nav-group-menu="no996.tools"]')
    assert.equal(await pick.getAttribute('aria-expanded'), 'true')
    const option = page.locator('[data-no996-nav-group-menu="no996.tools"] [role="option"]', { hasText: '业务导航' })
    await option.click()
    assert.equal(await page.locator('[data-no996-nav-item="no996.tools"]').getAttribute('data-no996-nav-entry-group'), 'core')
    assert.equal(await pick.getAttribute('aria-expanded'), 'false')

    // Save the draft including the regrouped entry.
    await page.locator('[data-no996-nav-action="done"]').click()
    await page.waitForSelector('[data-no996-nav-notice]')
    assert.equal(await page.evaluate(() => window.__nav.getSnapshot().prefs.groupById['no996.tools']), 'core')

    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
