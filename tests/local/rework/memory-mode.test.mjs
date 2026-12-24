/**
 * 记忆 UI 用户模式 / 开发者模式契约。
 *
 * Covers the pure mode-tab helper, storage fallback rules, SSR differences
 * between the user and developer overview, default-user MemoryPanel SSR
 * (PageHeader + settings gear), and source/built hooks. Reuses small local
 * stubs for shared UI/official primitives; no Host, network or browser runs.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const CLIENT_DIR = 'plugins/workbench-memory/src/client'
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const render = (Component, props = {}) => renderToStaticMarkup(React.createElement(Component, props))

function memoryClientSources() {
  const files = []
  const walk = (rel) => {
    for (const entry of readdirSync(resolve(repoRoot, rel), { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`
      if (entry.isDirectory()) walk(child)
      else if (entry.name.endsWith('.tsx')) files.push(child)
    }
  }
  walk(CLIENT_DIR)
  return files.sort()
}

const UI_STUB = [
  "import * as React from 'react'",
  'const h = React.createElement',
  'function attrs(props) {',
  '  const out = {}',
  '  for (const [key, value] of Object.entries(props || {})) {',
  "    if (['children', 'icon', 'action', 'footer', 'hint', 'title', 'inputData', 'triggerData', 'label', 'value', 'onChange', 'options'].includes(key)) continue",
  "    if (key.startsWith('data-') || key.startsWith('aria-') || ['id', 'role', 'className', 'disabled', 'type'].includes(key)) out[key] = value",
  '  }',
  '  return out',
  '}',
  "export function PageShell({ className = '', children, ...rest }) { return h('div', { ...attrs(rest), className: ('wb-page wb-ui ' + className).trim() }, children) }",
  "export function PageBody({ className = '', children, ...rest }) { return h('main', { ...attrs(rest), className: ('wb-page__body ' + className).trim() }, children) }",
  'export function PageHeader({ title, titleId, tabs, activeTab, actions, back }) {',
  '  const children = []',
  "  if (back) children.push(h('button', { key: 'back', type: 'button', className: 'wb-topbar__back', 'data-stub-back': back.label }, '‹'))",
  "  children.push(h('h1', { key: 'title', className: 'wb-topbar__title', id: titleId }, title))",
  '  if (Array.isArray(tabs)) {',
  "    children.push(h('div', { key: 'tabs', className: 'wb-topbar__tabs', role: 'tablist' }, tabs.map((tab) => h('button', {",
  "      key: tab.key, type: 'button', role: 'tab', 'aria-selected': tab.key === activeTab,",
  "      className: 'wb-topbar__tab' + (tab.key === activeTab ? ' is-active' : ''),",
  '      ...attrs(tab.data || {}),',
  "    }, tab.label, tab.count !== undefined && tab.count !== null ? h('span', { key: 'count', className: 'wb-tab__count' + (tab.hot ? ' is-hot' : '') }, String(tab.count)) : null))))",
  '  }',
  "  if (actions) children.push(h('div', { key: 'actions', className: 'wb-topbar__actions' }, actions))",
  "  return h('header', { className: 'wb-topbar' }, h('div', { className: 'wb-topbar__row' }, children))",
  '}',
  "export function SideSheet({ children, footer, title, ...rest }) { return h('div', { ...attrs(rest), className: 'wb-sheet' }, title ? h('h2', null, title) : null, children, footer) }",
  "export function SearchField({ value, onChange, placeholder, ariaLabel, inputData, className = '' }) { return h('div', { className: ('wb-search ' + className).trim() }, h('input', { type: 'search', value: value ?? '', placeholder, 'aria-label': ariaLabel, ...attrs(inputData || {}), onChange })) }",
  "export function Select({ label, value, ariaLabel, triggerData, options = [] }) { return h('div', { ...attrs(triggerData || {}), className: 'wb-select', 'data-stub-label': label || '', 'data-stub-value': String(value ?? ''), 'aria-label': ariaLabel }, options.map((option) => h('span', { key: option.value }, option.label))) }",
  "export function Input({ label, value, onChange, inputData, containerClassName = '', ...rest }) { return h('div', { className: ('wb-field ' + containerClassName).trim() }, label ? h('label', null, label) : null, h('input', { type: rest.type || 'text', value: value ?? '', onChange, 'aria-label': rest['aria-label'], ...attrs(inputData || {}) })) }",
  "export function TextArea({ label, value, onChange, rows, ...rest }) { return h('div', { className: 'wb-field' }, label ? h('label', null, label) : null, h('textarea', { value: value ?? '', rows, ...attrs(rest), onChange })) }",
  "export function Button({ children, icon, loading, variant = 'ghost', size = 'md', className = '', ...rest }) { return h('button', { type: 'button', ...attrs(rest), className: ('wb-btn wb-btn--' + variant + ' ' + className).trim(), 'data-stub-button': '' }, icon || loading ? h('span', { className: 'wb-btn__icon' }, icon) : null, h('span', { className: 'wb-btn__label' }, children)) }",
  "export function IconButton({ label, icon, variant = 'ghost', size = 'md', className = '', ...rest }) { return h('button', { type: 'button', ...attrs(rest), className: ('wb-btn wb-btn--icon ' + className).trim(), 'aria-label': label, 'data-stub-icon-button': '' }, h('span', { className: 'wb-btn__icon' }, icon)) }",
  "export function Pressable({ children, className = '', ...rest }) { return h('button', { type: 'button', ...attrs(rest), className: ('wb-pressable ' + className).trim() }, children) }",
  "export function Switch({ checked, onChange, label, disabled, className = '' }) { return h('button', { type: 'button', role: 'switch', 'aria-checked': checked ? 'true' : 'false', 'aria-label': label, disabled, className: ('wb-switch ' + className).trim(), 'data-stub-switch': '', onClick: () => onChange && onChange(!checked) }) }",
  "export function Chip({ children, tone, ...rest }) { return h('span', { ...attrs(rest), className: 'wb-chip wb-chip--' + (tone || 'neutral') }, children) }",
  "export function Banner({ children, tone, action, ...rest }) { return h('div', { ...attrs(rest), className: 'wb-banner wb-banner--' + (tone || 'info') }, children, action) }",
  "export function EmptyState({ title, hint, icon, action, compact, ...rest }) { return h('div', { ...attrs(rest), className: 'wb-empty' + (compact ? ' wb-empty--compact' : '') }, icon || null, h('span', { className: 'wb-empty__title' }, title), h('span', { className: 'wb-empty__hint' }, hint), action || null) }",
  "export function InfoHelp({ children, label, ...rest }) { return h('span', { ...attrs(rest), className: 'wb-infohelp', 'aria-label': label }, children) }",
  "export function SkeletonRows({ rows, ...rest }) { return h('div', { ...attrs(rest), 'data-stub-skeleton-rows': String(rows ?? '') }) }",
  "export function Skeleton() { return h('span', { 'data-stub-skeleton': '' }) }",
  "export function StatsStrip({ items = [] }) { return h('div', { className: 'wb-stats', 'data-stub-stats-strip': '' }, items.map((item) => h('button', { key: item.key, type: 'button', ...attrs(item.data || {}) }, h('span', null, item.label), h('span', null, String(item.value))))) }",
  "export function NavRow({ icon, title, hint, count, onClick, data, className = '', ...rest }) { return h('button', { type: 'button', ...attrs(rest), ...(data || {}), className: ('wb-navrow ' + className).trim(), onClick }, icon || null, h('span', { className: 'wb-navrow__main' }, h('span', { className: 'wb-navrow__title' }, title), h('span', { className: 'wb-navrow__hint' }, hint)), h('span', { className: 'wb-navrow__count' }, String(count))) }",
  "export function Segmented({ value, options = [], onChange, ariaLabel }) { return h('div', { className: 'wb-seg', 'aria-label': ariaLabel }, options.map((option) => h('button', { key: option.value, type: 'button', 'aria-selected': option.value === value, ...attrs(option.data || {}), onClick: () => onChange(option.value) }, option.label))) }",
  'export function acquireSharedStyle() { return function release() {} }',
].join('\n')

const PRIMITIVES_STUB = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "function icon(name) { return function StubIcon(props) { return h('svg', { 'data-stub-icon': name, 'aria-hidden': 'true', width: (props && props.size) || 16, height: (props && props.size) || 16 }) } }",
  "export const IconChevronLeftOutlineRegular = icon('chevron-left')",
  "export const IconClockOutlineRegular = icon('clock')",
  "export const IconCloseOutlineRegular = icon('close')",
  "export const IconDatabaseOutlineRegular = icon('database')",
  "export const IconEditOutlineRegular = icon('edit')",
  "export const IconFolderOpenOutlineRegular = icon('folder-open')",
  "export const IconPauseOutlineRegular = icon('pause')",
  "export const IconPlayOutlineRegular = icon('play')",
  "export const IconPlusOutlineRegular = icon('plus')",
  "export const IconRefreshOutlineRegular = icon('refresh')",
  "export const IconRightUpOutlineRegular = icon('right-up')",
  "export const IconSearchOutlineRegular = icon('search')",
  "export const IconSlidersTwoOutlineRegular = icon('sliders')",
  "export const IconSparkleRegular = icon('sparkle')",
  "export const IconUserOutlineRegular = icon('user')",
  "export const IconWarningOutlineRegular = icon('warning')",
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props && props.label }, props && props.children) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': props && props.checked ? 'true' : 'false', 'aria-label': props && props.label, disabled: props && props.disabled, 'data-stub-switch': '' }) }",
].join('\n')

const stubPlugin = {
  name: 'memory-mode-stubs',
  setup(buildApi) {
    buildApi.onResolve({ filter: /shared\/workbench-ui\/client\/ui(\.tsx)?$/ }, () => ({ path: 'stub-ui', namespace: 'memory-mode-stub' }))
    buildApi.onResolve({ filter: /^\.\/ui(\.tsx)?$/ }, (args) => {
      if (String(args.importer).replace(/\\/g, '/').endsWith('shared/workbench-ui/client/ui-mode.tsx')) {
        return { path: 'stub-ui', namespace: 'memory-mode-stub' }
      }
      return undefined
    })
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'stub-primitives', namespace: 'memory-mode-stub' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'memory-mode-stub' }, (args) => ({
      contents: args.path === 'stub-ui' ? UI_STUB : PRIMITIVES_STUB,
      loader: 'js',
    }))
  },
}

async function loadModule(relative) {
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
    plugins: [stubPlugin],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const overviewModule = await loadModule(`${CLIENT_DIR}/overview.tsx`)
const uiModeModule = await loadModule('shared/workbench-ui/client/ui-mode.tsx')
const clientEntry = await loadModule(`${CLIENT_DIR}/index.tsx`)

const SAMPLE_MODEL = {
  ready: true,
  documents: [],
  categoryCounts: { profile: 1, preference: 2, business: 1, experience: 1, uncategorized: 0 },
  entries: 5,
  archived: 1,
  caseStat: { available: true, count: 1 },
  pending: 2,
  updates: {
    available: true,
    items: [
      {
        id: 'a1',
        kind: 'document.updated',
        kindLabel: '修改记忆',
        summary: '修改了标题',
        at: '2026-12-19T10:00:00Z',
        documentId: 'm1',
        documentTitle: '偏好',
        actor: 'user',
      },
    ],
  },
  recentDocuments: [],
  templates: [],
}

const overviewProps = (model = SAMPLE_MODEL) => ({
  model,
  canCreate: true,
  onStartCreate() {},
  onOpenEntries() {},
  onOpenCases() {},
  onOpenPending() {},
  onOpenCategory() {},
  onOpenUpdates() {},
})

const decodeEscapes = (text) => text
  .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

/* --------------------------------- tests --------------------------------- */

test('memoryTabsForMode: user keeps daily tabs, developer exposes full management tabs', () => {
  const { MEMORY_TABS, memoryDefaultTab, memoryInitialTab, memoryTabsForMode } = overviewModule
  assert.deepEqual(MEMORY_TABS.map((tab) => tab.key), ['overview', 'memories', 'proposals', 'traces', 'settings'])
  assert.deepEqual(MEMORY_TABS.map((tab) => tab.label), ['AI 对我的了解', '条目', '等待我确认', '自动记忆', '设置'])
  assert.ok(MEMORY_TABS.every((tab) => tab.data && tab.data['data-nwm-tab'] === tab.key), 'every full tab keeps data-nwm-tab')

  assert.equal(memoryDefaultTab('user'), 'traces')
  assert.equal(memoryDefaultTab('developer'), 'overview')
  assert.equal(memoryInitialTab('user', null), 'traces')
  assert.equal(memoryInitialTab('developer', null), 'overview')
  assert.equal(memoryInitialTab('user', 'pending'), 'proposals', 'explicit pending intent wins over the user default')
  assert.equal(memoryInitialTab('developer', 'provenance'), 'traces', 'explicit provenance intent wins over the developer default')
  assert.equal(memoryInitialTab('user', 'setup'), 'settings')

  const userTabs = memoryTabsForMode('user', 2)
  assert.deepEqual(userTabs.map((tab) => tab.key), ['overview', 'proposals', 'traces'])
  assert.deepEqual(userTabs.map((tab) => tab.label), ['AI 对我的了解', '等待我确认', '自动记忆'])
  assert.equal(userTabs[1].count, 2)
  assert.equal(userTabs[1].hot, true)
  assert.ok(userTabs.every((tab) => tab.key !== 'memories' && tab.key !== 'settings'))
  assert.deepEqual(userTabs[0].data, { 'data-nwm-tab': 'overview' })
  assert.deepEqual(userTabs[2].data, { 'data-nwm-tab': 'traces' })

  const userNoPending = memoryTabsForMode('user', 0)
  assert.equal(userNoPending[1].count, undefined)
  assert.equal(userNoPending[1].hot, false)
  const userNullPending = memoryTabsForMode('user', null)
  assert.equal(userNullPending[1].count, undefined)

  const devTabs = memoryTabsForMode('developer', 3)
  assert.deepEqual(devTabs.map((tab) => tab.key), ['overview', 'memories', 'proposals', 'traces', 'settings'])
  assert.deepEqual(devTabs.map((tab) => tab.label), ['AI 对我的了解', '条目', '等待我确认', '自动记忆', '设置'])
  assert.equal(devTabs[2].count, 3)
  assert.equal(devTabs[2].hot, true)
  assert.deepEqual(devTabs[4].data, { 'data-nwm-tab': 'settings', 'data-nwm-open-settings': '' })
  assert.equal(memoryTabsForMode('developer', 0)[2].count, undefined)
})

test('SSR MemoryOverview: user mode is concise; developer mode keeps StatsStrip and technical counts', () => {
  const { MemoryOverview } = overviewModule
  const userHtml = render(MemoryOverview, overviewProps())
  assert.ok(userHtml.includes('data-nwm-overview=""'))
  assert.ok(userHtml.includes('data-nwm-mode="user"'))
  assert.ok(userHtml.includes('AI 已记住 5 条信息'))
  assert.ok(userHtml.includes('按分类查看和修改记忆，让 AI 了解你的习惯和业务。'))
  assert.ok(userHtml.includes('有 2 条建议等你确认'))
  assert.ok(userHtml.includes('data-nwm-stat="pending"'))
  assert.ok(userHtml.includes('data-nwm-stat="entries"'))
  assert.ok(userHtml.includes('全部记忆'))
  for (const copy of [
    '关于我',
    '我的身份、经历和个人定位',
    '我的偏好',
    '我喜欢的表达方式和工作习惯',
    '我的业务',
    '我的产品、客户和业务规则',
    '我的经验',
    '值得复用的方法和案例',
    '记忆更新记录',
    '查看新增、修改和确认记录',
  ]) {
    assert.ok(userHtml.includes(copy), `user overview shows friendly category copy: ${copy}`)
  }
  for (const key of ['profile', 'preference', 'business', 'experience']) {
    assert.ok(userHtml.includes(`data-nwm-category="${key}"`), `overview keeps category hook ${key}`)
  }
  assert.ok(userHtml.includes('data-nwm-entry="updates"'))
  assert.equal(userHtml.includes('wb-stats'), false, 'user overview hides StatsStrip')
  assert.equal(userHtml.includes('data-stub-stats-strip'), false)
  assert.equal(userHtml.includes('记忆条目'), false, 'user overview hides technical stat labels')
  assert.equal(userHtml.includes('优秀案例'), false, 'user overview hides case audit count')

  const devHtml = render(MemoryOverview, { ...overviewProps(), mode: 'developer' })
  assert.ok(devHtml.includes('data-nwm-mode="developer"'))
  assert.ok(devHtml.includes('wb-stats'))
  assert.ok(devHtml.includes('data-stub-stats-strip'))
  assert.ok(devHtml.includes('data-nwm-stat="entries"'))
  assert.ok(devHtml.includes('data-nwm-stat="pending"'))
  assert.ok(devHtml.includes("data-nwm-stat=\"cases\""))
  assert.ok(devHtml.includes('记忆条目'))
  assert.ok(devHtml.includes('待确认'))
  assert.ok(devHtml.includes('优秀案例'))
  assert.ok(devHtml.includes('AI 已记住 5 条信息'), 'developer overview may keep the plain heading too')
  assert.equal(devHtml.includes('nwm-pending-link'), false, 'developer overview keeps pending in StatsStrip only')

  const emptyHtml = render(MemoryOverview, overviewProps({
    ...SAMPLE_MODEL,
    entries: 0,
    pending: 0,
    archived: 0,
    categoryCounts: { profile: 0, preference: 0, business: 0, experience: 0, uncategorized: 0 },
  }))
  assert.ok(emptyHtml.includes('还没有正式记忆'))
  assert.ok(emptyHtml.includes('新建第一条记忆'))
  assert.equal(emptyHtml.includes('有 0 条建议等你确认'), false)
})

test('ui-mode storage: missing/blocked/invalid values fall back to user, developer round-trips', () => {
  const { parseUiMode, readUiMode, writeUiMode, uiModeStorageKey } = uiModeModule
  const key = uiModeStorageKey('memory')
  assert.equal(key, 'no996.workbench.ui-mode.memory.v1')
  assert.equal(parseUiMode(undefined), 'user')
  assert.equal(parseUiMode(null), 'user')
  assert.equal(parseUiMode(''), 'user')
  assert.equal(parseUiMode('user'), 'user')
  assert.equal(parseUiMode('developer'), 'developer')
  assert.equal(parseUiMode('admin'), 'user')

  assert.equal(readUiMode(key, null), 'user')
  assert.equal(readUiMode(key, { getItem: () => null }), 'user', 'no stored mode defaults to user')
  assert.equal(readUiMode(key, { getItem: () => 'developer' }), 'developer')
  assert.equal(readUiMode(key, { getItem: () => 'broken' }), 'user')
  assert.equal(
    readUiMode(key, { getItem: () => { throw new Error('storage blocked') } }),
    'user',
    'throwing storage falls back to user',
  )

  const originalWindow = globalThis.window
  try {
    globalThis.window = { get localStorage() { throw new Error('denied') } }
    assert.equal(readUiMode(key), 'user', 'unavailable browser localStorage falls back to user')
  } finally {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }

  const written = []
  writeUiMode(key, 'developer', { setItem: (name, value) => written.push([name, value]) })
  assert.deepEqual(written, [[key, 'developer']])
  writeUiMode(key, 'unexpected', { setItem: (name, value) => written.push([name, value]) })
  assert.deepEqual(written.at(-1), [key, 'user'])
  assert.doesNotThrow(() => writeUiMode(key, 'developer', { setItem: () => { throw new Error('quota') } }))
})

test('SSR MemoryPanel: default user mode renders PageHeader with settings gear', () => {
  const registrations = []
  const ctx = {
    effect(fn) {
      return fn()
    },
    slots: {
      inject(name, cb) {
        return cb()
      },
      register(meta, component) {
        registrations.push({ meta, component })
        return () => {}
      },
    },
    layout: {
      selectPanel() {},
    },
    inject(services, cb) {
      cb({
        effect(fn) {
          return fn()
        },
        sessionPanelActivities: {
          register() {
            return () => {}
          },
        },
      })
    },
  }
  clientEntry.apply(ctx)
  const main = registrations.find((entry) => entry.meta.name === 'main')
  assert.ok(main && typeof main.component === 'function')
  const html = render(main.component)
  assert.ok(html.includes('data-workbench-memory-panel=""'))
  assert.ok(html.includes('data-nwm-ui-mode="user"'), 'default SSR mode is user')
  assert.ok(html.includes('<header class="wb-topbar"'), 'PageHeader renders')
  assert.ok(html.includes('class="wb-topbar__title" id="nwm-title">记忆</h1>'))
  assert.ok(html.includes('aria-label="记忆设置"'), 'settings gear button renders')
  assert.ok(html.includes('data-nwm-open-settings=""'), 'settings gear carries its hook in default user SSR')
  assert.ok(html.includes('data-nwm-overview-loading=""'))
  assert.equal(html.includes('data-nwm-tab="memories"'), false)
  assert.equal(html.includes('data-nwm-tab="settings"'), false)
})

test('source and built client carry mode switch, gear and user/developer differences', () => {
  const [indexOnly, overviewSrc, modelSrc, css, built] = [
    read(`${CLIENT_DIR}/index.tsx`),
    read(`${CLIENT_DIR}/overview.tsx`),
    read(`${CLIENT_DIR}/overview-model.ts`),
    read(`${CLIENT_DIR}/panel.css`),
    read('plugins/workbench-memory/lib/client.js'),
  ]
  const indexSrc = [indexOnly, ...memoryClientSources().map((file) => read(file))].join('\n')
  assert.ok(indexSrc.includes('UiModeSwitch'))
  assert.ok(indexSrc.includes('useGlobalUiMode()'), 'memory panel follows the workbench-wide display mode')
  assert.equal(indexSrc.includes('useUiMode(uiModeStorageKey'), false, 'memory no longer owns a separate mode key')
  assert.ok(indexSrc.includes('scopeNote="全工作台共用这一显示偏好'), 'memory settings explains the shared scope truthfully')
  assert.ok(indexSrc.includes('data-nwm-ui-mode={uiMode}'))
  assert.ok(indexSrc.includes('label="记忆设置"') && indexSrc.includes('data-nwm-open-settings=""'))
  assert.ok(indexSrc.includes('function MemoryGearGlyph') && indexSrc.includes('data-nwm-gear'))
  assert.ok(indexSrc.includes('memoryTabsForMode(uiMode, overviewModel.pending)'))
  assert.ok(indexSrc.includes('<MemoryOverview') && indexSrc.includes('mode={uiMode}'))
  assert.ok(indexSrc.includes('showHeaderBack') && indexSrc.includes('data-nwm-header-back'))
  assert.ok(indexSrc.includes("event.key !== 'Escape'"))
  assert.ok(indexSrc.includes('<UiModeSwitch'))
  assert.ok(indexSrc.includes('mode={uiMode}') && indexSrc.includes('onChange={setUiMode}'))
  assert.ok(indexSrc.includes('nwm-settings--'))
  assert.equal(indexSrc.includes('打开自动记忆'), false, 'user settings no longer redirects to the traces page')
  assert.ok(indexSrc.includes('memoryInitialTab(uiMode, pendingIntent?.kind ?? null)'), 'first tab respects explicit intents before the mode default')
  assert.ok(indexSrc.includes('tabInteractedRef') && indexSrc.includes('initialTabSettledRef'), 'mode default is settled once and polling cannot steal the current tab')
  assert.ok(
    indexSrc.includes("effectiveTab === 'overview' || (uiMode === 'developer' && effectiveTab === 'memories')"),
    'header create button is limited to overview (and the developer entry manager)',
  )
  assert.ok(indexSrc.includes('AI 建议记住的内容') && indexSrc.includes('为什么建议记住这条？'))
  assert.ok(indexSrc.includes("isUpdate ? '更新' : '新建'") && indexSrc.includes('确认记住') && indexSrc.includes('不保存'))
  assert.ok(indexSrc.includes("uiMode === 'developer' && reviewedProposals.length > 0"), 'reviewed-proposal receipts stay developer-only')
  assert.ok(indexSrc.includes('checked={settingsForm.autoPropose}') && indexSrc.includes('buildAutoProposeSettingsPayload'))
  assert.ok(indexSrc.includes('已暂停生成新的记忆建议。之前保存的记忆和待确认建议都会保留。'))
  assert.ok(indexSrc.includes('data-nwm-learning-activities=""') && indexSrc.includes('data-nwm-learning-state={activity.state}'))
  assert.ok(indexSrc.includes('buildTurnUsageEvidence(turn)') && indexSrc.includes('aria-expanded={isOpen}'))
  assert.ok(indexSrc.includes('自动查找相关记忆') && indexSrc.includes('临时保存对话摘要') && indexSrc.includes('摘要保留天数'))
  assert.equal(indexSrc.match(/<AutoSettingsFormView/g)?.length, 2, 'advanced settings and the settings page share one form component')
  assert.ok(indexSrc.includes('data-nwm-mode-settings=""') && indexSrc.includes('<summary>显示模式</summary>'))
  assert.ok(indexSrc.includes('最近学习动态') && indexSrc.includes('记忆使用记录'))
  assert.ok(indexSrc.includes('<summary>高级设置</summary>') && indexSrc.includes('data-nwm-advanced=""'))
  assert.ok(indexSrc.includes('data-nwm-auto-traces="developer"') && indexSrc.includes('data-nwm-auto-traces="user"'))
  assert.ok(indexSrc.includes('召回 traces · 只读审计') && indexSrc.includes('会话作用域绑定 · 只读查询'))
  assert.ok(indexSrc.includes('data-nwm-settings-binding=""') && indexSrc.includes('data-nwm-settings-simple=""'))

  assert.ok(overviewSrc.includes('mode = \'user\''))
  assert.ok(overviewSrc.includes('AI 已记住 {entriesLabel} 条信息'))
  assert.ok(overviewSrc.includes('有 {pendingCount} 条建议等你确认'))
  assert.ok(overviewSrc.includes('memoryTabsForMode'))
  assert.ok(overviewSrc.includes('StatsStrip'))
  for (const label of ['关于我', '我的偏好', '我的业务', '我的经验']) {
    assert.ok(modelSrc.includes(`label: '${label}'`), `overview model carries ${label}`)
  }
  assert.equal(/<button\b|<select\b|<option\b|<input\b|<textarea\b/.test(indexSrc + overviewSrc), false, 'no native form controls/buttons in page TSX')
  for (const [name, source] of [['index.tsx', indexSrc], ['overview.tsx', overviewSrc], ['panel.css', css]]) {
    assert.equal(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(source), false, `${name} uses tokens, no raw colors`)
  }
  assert.ok(css.includes('.nwm-ov-head') && css.includes('.nwm-auto-intro') && css.includes('.nwm-fold'))

  const decoded = decodeEscapes(built)
  const attrs = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
  for (const marker of [
    'UiModeSwitch',
    'wb-mode-card',
    'data-wb-mode-switch',
    'no996.workbench.ui-mode.',
    '用户模式',
    '开发者模式',
    '使用模式',
    'AI 已记住',
    '等待我确认',
    'AI 对我的了解',
    '最近学习动态',
    '记忆使用记录',
    '高级设置',
  ]) {
    assert.ok(decoded.includes(marker), `built client carries ${marker}`)
  }
  for (const marker of ['data-nwm-ui-mode', 'data-nwm-open-settings', 'data-nwm-gear', 'data-nwm-tab', 'data-nwm-header-back', 'data-nwm-auto-traces', 'data-nwm-advanced']) {
    assert.ok(decoded.includes(marker) || attrs.includes(marker), `built client carries ${marker}`)
  }
  assert.ok(attrs.includes('data-nwm-open-settings=""'), 'built client keeps settings gear attribute hook')
  assert.equal(decoded.includes('我的记忆'), false)
})
