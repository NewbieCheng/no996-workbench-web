/**
 * H1 · shared/workbench-ui/client/ui.tsx split regression tests.
 *
 * Protects the responsibility split and its public contract:
 *  - pure config/model layer: class mappings, popup geometry, select option /
 *    keyboard / type-ahead mapping and skeleton sizing (no React/DOM/host)
 *  - stable facade: every previous runtime export and type re-export remains,
 *    ui.tsx and every ./ui/* module stay within the reviewable size budget
 *  - SSR: shared shell, custom combobox and controls render accessible markup
 *    with the same classes, data-* hooks, aria wiring and no native select
 *    (including the controlled Checkbox added for shared form usage)
 *  - browser behavior: Select combobox pointer/keyboard/type-ahead, MenuButton
 *    roving focus/Escape, SideSheet focus trap/Escape/scrim, and the
 *    reference-counted shared stylesheet singleton
 *
 * Run: node --experimental-strip-types --test tests/local/rework/workbench-ui-refactor.test.mjs
 */
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import {
  bannerClassName,
  buttonClassName,
  chipClassName,
  cssDimension,
  enabledOptionIndexes,
  initialActiveOptionIndex,
  matchTypeaheadOption,
  menuPopupStyle,
  moveActiveOptionIndex,
  nextTypeaheadQuery,
  segmentedClassName,
  segmentedItemClassName,
  segmentedVariantClassName,
  selectMenuStyle,
  skeletonRowWidth,
  skeletonStyle,
} from '../../../shared/workbench-ui/client/ui/model.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const sharedDir = 'shared/workbench-ui/client'
const uiDir = 'shared/workbench-ui/client/ui'
const read = (rel) => readFile(join(repoRoot, rel), 'utf8')
const lineCount = (text) => text.split('\n').length

const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

const moduleFiles = ['config.ts', 'model.ts', 'base.tsx', 'forms.tsx', 'layout.tsx', 'overlays.tsx', 'menu.tsx']
const runtimeExports = [
  'SHARED_CSS', 'acquireSharedStyle',
  'PageShell', 'PageHeader', 'PageBody',
  'Button', 'IconButton', 'Pressable', 'Segmented',
  'SearchField', 'Input', 'TextArea', 'Checkbox', 'CheckboxGroup', 'Switch', 'Select',
  'MenuButton', 'StatsStrip', 'NavRow',
  'Dialog', 'ConfirmDialog', 'SideSheet',
  'Chip', 'Banner', 'EmptyState', 'Skeleton', 'SkeletonRows', 'InfoHelp',
].sort()
const facadeOwned = ['PageShell', 'PageHeader', 'PageBody', 'Button', 'IconButton', 'Pressable', 'Segmented', 'SearchField', 'Input', 'TextArea', 'Checkbox', 'CheckboxGroup', 'MenuButton', 'StatsStrip', 'NavRow', 'Dialog', 'ConfirmDialog', 'SideSheet', 'Chip', 'Banner', 'EmptyState', 'Skeleton', 'SkeletonRows', 'InfoHelp']

/* --------------------------- shared esbuild plumbing ----------------------- */

const iconNames = [
  'IconCheckOutlineRegular',
  'IconChevronDownOutlineRegular',
  'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular',
  'IconCloseOutlineRegular',
  'IconInfoOutlineRegular',
  'IconSearchOutlineRegular',
  'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...iconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Modal(props) { return h('div', { 'data-stub-modal': props.open ? 'open' : 'closed', 'data-modal-title': props.title, className: props.className }, props.children, props.footer || null) }",
].join('\n')

const primitivesStubPlugin = {
  name: 'workbench-ui-primitives-stub',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'workbench-ui-stub' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'workbench-ui-stub' }, () => ({ contents: primitivesSource, loader: 'js', resolveDir: repoRoot }))
  },
}

const ssrBundle = await build({
  stdin: {
    contents: "export * from './shared/workbench-ui/client/ui.tsx'\n",
    resolveDir: repoRoot,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/server'],
  loader: { '.css': 'text' },
  plugins: [primitivesStubPlugin],
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'silent',
})
const ssrModule = { exports: {} }
new Function('require', 'module', 'exports', ssrBundle.outputFiles[0].text)(
  requireFromRepo,
  ssrModule,
  ssrModule.exports,
)
const ui = ssrModule.exports
const render = (element) => renderToStaticMarkup(element)
const h = React.createElement

/* ------------------------------- facade split ------------------------------ */

test('facade split: responsibility modules stay small, pure modules stay dependency-free', async () => {
  const uiSource = await read(`${sharedDir}/ui.tsx`)
  const modules = Object.fromEntries(await Promise.all(moduleFiles.map(async (file) => [file, await read(`${uiDir}/${file}`)])))

  assert.ok(lineCount(uiSource) <= 500, `ui.tsx stays within the 500-line module budget (actual ${lineCount(uiSource)})`)
  for (const [file, source] of Object.entries(modules)) {
    assert.ok(lineCount(source) <= 500, `${file} stays within the 500-line module budget (actual ${lineCount(source)})`)
    assert.equal(/from\s+['"](?:\.\.\/ui|\.\/ui)(?:\.tsx?)?['"]/.test(source), false, `${file} must not import the facade back`)
    assert.equal(source.includes('shared/workbench-ui/client/ui'), false, `${file} must not import the facade by package-style path`)
  }

  // config.ts is plain vocabulary/constants; model.ts only depends on config.
  const configImports = [...modules['config.ts'].matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])
  assert.deepEqual(configImports, [], 'config.ts has no imports')
  const modelImports = [...modules['model.ts'].matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])
  assert.deepEqual([...new Set(modelImports)], ['./config.ts'], 'model.ts only imports pure config')
  for (const file of ['config.ts', 'model.ts']) {
    assert.equal(/\b(?:document|window|localStorage|sessionStorage)\b/.test(modules[file]), false, `${file} has no DOM/window/persistence access`)
  }

  // ui.tsx keeps only the stylesheet singleton and Select (its markup is pinned
  // by the existing ui-v3-design-contract test); every other control is a
  // re-export from its responsibility module.
  for (const file of moduleFiles) {
    assert.ok(uiSource.includes(`./ui/${file}`), `ui.tsx delegates to ./ui/${file}`)
  }
  for (const name of facadeOwned) {
    assert.equal(new RegExp(`(?:export\\s+)?function\\s+${name}\\b`).test(uiSource), false, `ui.tsx does not re-implement ${name}`)
    assert.ok(new RegExp(`export const ${name} = ${name}Impl`).test(uiSource), `ui.tsx re-exports ${name} as a stable const binding`)
  }
  assert.ok(uiSource.includes('export function Select('), 'custom Select stays in the facade')
  assert.ok(uiSource.includes('export function acquireSharedStyle'), 'stylesheet singleton stays exported from the facade')
  assert.equal(/<select[\s>]|<option[\s>]/.test(uiSource), false, 'facade carries no native select/option tags anywhere')
})

/* ---------------------------------- model --------------------------------- */

test('model: class mappings keep shared classes, tone/status variants and icon-only buttons', () => {
  assert.equal(buttonClassName({ variant: 'secondary', size: 'md', iconOnly: false, className: '' }), 'wb-btn wb-btn--secondary')
  assert.equal(
    buttonClassName({ variant: 'primary', size: 'sm', iconOnly: true, className: 'extra' }),
    'wb-btn wb-btn--primary wb-btn--sm wb-btn--icon extra',
  )
  assert.equal(buttonClassName({ variant: 'secondary', tone: 'danger', size: 'sm', iconOnly: false }), 'wb-btn wb-btn--secondary wb-btn--danger wb-btn--sm')
  assert.equal(chipClassName('neutral'), 'wb-chip')
  assert.equal(chipClassName('accent', 'status'), 'wb-chip wb-chip--accent status')
  assert.equal(bannerClassName('warn'), 'wb-banner wb-banner--warn')
  assert.equal(bannerClassName('error', 'x'), 'wb-banner wb-banner--error x')
  assert.equal(segmentedClassName('md'), 'wb-seg')
  assert.equal(segmentedClassName('sm', 'extra'), 'wb-seg wb-seg--sm extra')
  assert.equal(segmentedItemClassName(true), 'wb-seg__item is-active')
  assert.equal(segmentedItemClassName(false), 'wb-seg__item')
  assert.equal(segmentedVariantClassName({}), '')
  assert.equal(segmentedVariantClassName({ appearance: 'default', mode: 'tabs', wrap: false }), '')
  assert.equal(segmentedVariantClassName({ appearance: 'toolbar' }), 'wb-seg--toolbar')
  assert.equal(segmentedVariantClassName({ mode: 'toggle' }), 'wb-seg--toggle')
  assert.equal(segmentedVariantClassName({ appearance: 'toolbar', mode: 'toggle', wrap: true }), 'wb-seg--toolbar wb-seg--toggle wb-seg--wrap')
})

test('model: Select popup geometry matches prior positioning, flipping, clamping and max-height rules', () => {
  const viewport = { width: 800, height: 600 }
  const rect = { left: 100, right: 260, top: 300, bottom: 332, width: 160 }

  assert.deepEqual(selectMenuStyle(rect, viewport, { align: 'start', minWidth: 176 }), {
    left: 100, width: 176, maxHeight: 260, top: 338, bottom: 'auto',
  })

  // Below 200px of space and more room above: flip and pin with a 6px gap.
  const lowRect = { left: 600, right: 740, top: 500, bottom: 532, width: 140 }
  assert.deepEqual(selectMenuStyle(lowRect, viewport, { align: 'end', minWidth: 176 }), {
    left: 564, width: 176, maxHeight: 300, top: 'auto', bottom: 106,
  })

  // A start-aligned popup near the right edge is clamped inside the viewport.
  const edgeRect = { left: 760, right: 800, top: 100, bottom: 120, width: 40 }
  assert.deepEqual(selectMenuStyle(edgeRect, { width: 400, height: 600 }, { align: 'start', minWidth: 176 }), {
    left: 216, width: 176, maxHeight: 300, top: 126, bottom: 'auto',
  })

  // Narrow viewports cap the width at viewport - 16 and keep the 8px gutter.
  assert.deepEqual(selectMenuStyle({ left: 0, right: 100, top: 50, bottom: 70, width: 100 }, { width: 150, height: 600 }, { align: 'start', minWidth: 176 }), {
    left: 8, width: 134, maxHeight: 300, top: 76, bottom: 'auto',
  })

  // Space below 120 would clamp the max-height floor at 120.
  assert.equal(selectMenuStyle({ left: 10, right: 60, top: 470, bottom: 590, width: 50 }, viewport, { align: 'start', minWidth: 176 }).maxHeight, 300)
})

test('model: MenuButton popup geometry keeps its width cap and 180px flip threshold', () => {
  const viewport = { width: 800, height: 600 }
  const rect = { left: 700, right: 760, top: 300, bottom: 330, width: 60 }

  assert.deepEqual(menuPopupStyle(rect, viewport, { align: 'end', menuWidth: 208 }), {
    left: 552, width: 208, maxHeight: 262, top: 336, bottom: 'auto',
  })
  assert.deepEqual(menuPopupStyle({ left: 100, right: 160, top: 300, bottom: 330, width: 60 }, viewport, { align: 'start', menuWidth: 208 }), {
    left: 100, width: 208, maxHeight: 262, top: 336, bottom: 'auto',
  })

  // With 170px below and 392px above, the 180px threshold flips upward.
  assert.deepEqual(menuPopupStyle({ left: 100, right: 160, top: 400, bottom: 422, width: 60 }, viewport, { align: 'start', menuWidth: 208 }), {
    left: 100, width: 208, maxHeight: 300, top: 'auto', bottom: 206,
  })
  // 190px below stays downward even though there is more room above.
  assert.deepEqual(menuPopupStyle({ left: 100, right: 160, top: 380, bottom: 402, width: 60 }, viewport, { align: 'start', menuWidth: 208 }), {
    left: 100, width: 208, maxHeight: 190, top: 408, bottom: 'auto',
  })
  // Narrow viewport: width caps and left edge respects the 8px gutter.
  assert.deepEqual(menuPopupStyle({ left: 150, right: 190, top: 40, bottom: 60, width: 40 }, { width: 200, height: 600 }, { align: 'end', menuWidth: 208 }), {
    left: 8, width: 184, maxHeight: 300, top: 66, bottom: 'auto',
  })
})

test('model: select option, keyboard and type-ahead mappings skip disabled rows and wrap', () => {
  const options = [
    { value: 'alpha', label: 'Alpha' },
    { value: 'beta', label: 'Beta', disabled: true },
    { value: 'gamma', label: 'Gamma' },
    { value: 'delta', label: 'Delta' },
  ]
  const enabled = enabledOptionIndexes(options)
  assert.deepEqual(enabled, [0, 2, 3])
  assert.equal(initialActiveOptionIndex(options, 2, enabled), 2)
  assert.equal(initialActiveOptionIndex(options, 1, enabled), 0, 'selected disabled option falls back to first enabled')
  assert.equal(initialActiveOptionIndex(options, -1, enabled), 0)
  assert.equal(initialActiveOptionIndex(options, -1, []), -1)

  assert.equal(moveActiveOptionIndex(enabled, 0, 1), 2, 'ArrowDown skips disabled beta')
  assert.equal(moveActiveOptionIndex(enabled, 3, 1), 0, 'ArrowDown wraps to the first enabled option')
  assert.equal(moveActiveOptionIndex(enabled, 0, -1), 3, 'ArrowUp wraps to the last enabled option')
  assert.equal(moveActiveOptionIndex(enabled, -1, 1), 0)
  assert.equal(moveActiveOptionIndex(enabled, -1, -1), 3)
  assert.equal(moveActiveOptionIndex([], 0, 1), null, 'no enabled options leave active index untouched')

  assert.equal(nextTypeaheadQuery('', 'G'), 'g')
  assert.equal(nextTypeaheadQuery('d', 'E'), 'de')
  assert.equal(matchTypeaheadOption(options, enabled, 'g'), 2)
  assert.equal(matchTypeaheadOption(options, enabled, 'a'), 0)
  assert.equal(matchTypeaheadOption(options, enabled, 'b'), undefined, 'disabled option is never matched by type-ahead')
  assert.equal(matchTypeaheadOption(options, enabled, 'zz'), undefined)
})

test('model: skeleton dimension mappings keep numeric px vs raw CSS strings and row width fallbacks', () => {
  assert.equal(cssDimension(12), '12px')
  assert.equal(cssDimension('2rem'), '2rem')
  assert.deepEqual(skeletonStyle({}), {})
  assert.deepEqual(skeletonStyle({ width: 80, height: 12, radius: 6 }), { width: '80px', height: '12px', borderRadius: '6px' })
  assert.deepEqual(skeletonStyle({ width: '50%', height: '1rem', radius: '50%' }), { width: '50%', height: '1rem', borderRadius: '50%' })

  assert.equal(skeletonRowWidth(0), '88%')
  assert.equal(skeletonRowWidth(1), '76%')
  assert.equal(skeletonRowWidth(2), '64%')
  assert.equal(skeletonRowWidth(10), '40%', 'row width never drops below 40%')
  assert.equal(skeletonRowWidth(0, [70, 50]), '70%')
  assert.equal(skeletonRowWidth(1, [70, 50]), '50%')
  assert.equal(skeletonRowWidth(2, [70, 50]), '64%', 'missing explicit width falls back to the default staircase')
})

/* ----------------------------------- SSR ---------------------------------- */

test('facade: bundled runtime exports match the complete pre-split export list', () => {
  assert.deepEqual(Object.keys(ui).sort(), runtimeExports)
  assert.equal(typeof ui.SHARED_CSS, 'string')
  assert.ok(ui.SHARED_CSS.includes('.wb-page'))
  assert.ok(ui.SHARED_CSS.includes('.wb-checkbox__input'), 'shared CSS carries the controlled Checkbox styles')
  assert.equal(typeof ui.acquireSharedStyle, 'function')
  for (const name of facadeOwned) {
    assert.ok(ui[name] !== undefined, `facade export ${name} is defined`)
  }
})

test('SSR: PageShell/PageHeader/PageBody keep shared classes, accessible tabs, back action and data hooks', () => {
  const html = render(h(
    ui.PageShell,
    { fill: true, className: 'extra', 'data-workbench-memory-panel': '', 'data-page': 'mem' },
    h(ui.PageHeader, {
      title: '记忆',
      titleId: 'nwm-title',
      activeTab: 'overview',
      onTabChange: () => {},
      tabsLabel: '记忆页签',
      back: { label: '返回设置', onClick: () => {}, data: { 'data-nwm-secondary-back': '' } },
      actions: h(ui.Button, { variant: 'primary', 'data-nwm-action': 'new-memory' }, '新建记忆'),
      tabs: [
        { key: 'overview', label: '总览', count: 3, hot: true, data: { 'data-nwm-tab': 'overview' } },
        { key: 'settings', label: '设置', count: 0, data: { 'data-nwm-tab': 'settings' } },
      ],
    }),
    h(ui.PageBody, { fill: true, className: 'body-extra', 'data-panel': 'overview' }, '正文'),
  ))

  assert.ok(html.includes('<div class="wb-page wb-ui wb-page--fill extra" data-workbench-memory-panel="" data-page="mem">'))
  assert.ok(html.includes('<header class="wb-topbar">'))
  assert.ok(html.includes('<h1 class="wb-topbar__title" id="nwm-title">记忆</h1>'))
  assert.ok(html.includes('class="wb-btn wb-btn--secondary wb-btn--sm wb-btn--icon wb-icon-btn wb-topbar__back"'), 'back action reuses IconButton classes')
  assert.ok(html.includes('aria-label="返回设置"'))
  assert.ok(html.includes('data-nwm-secondary-back=""'))
  assert.ok(html.includes('role="tablist" aria-label="记忆页签"'))
  assert.ok(html.includes('role="tab" aria-selected="true" tabindex="0" class="wb-topbar__tab is-active" data-nwm-tab="overview"'))
  assert.ok(html.includes('role="tab" aria-selected="false" tabindex="-1" class="wb-topbar__tab" data-nwm-tab="settings"'))
  assert.ok(html.includes('<span class="wb-tab__count is-hot">3</span>'))
  assert.ok(html.includes('<span class="wb-tab__count">0</span>'))
  assert.ok(html.includes('class="wb-topbar__actions"'))
  assert.ok(html.includes('data-nwm-action="new-memory"'))
  assert.ok(html.includes('class="wb-page__body wb-page__body--fill body-extra" data-panel="overview"'))
  assert.equal(/<select[\s>]|<option[\s>]/.test(html), false, 'shell renders no native select/option')
})

test('SSR: Select renders a custom combobox shell without native select/option elements', () => {
  const options = [
    { value: 'all', label: '全部' },
    { value: 'active', label: '启用中' },
    { value: 'archived', label: '已归档', disabled: true },
  ]
  const html = render(h('div', null,
    h(ui.Select, {
      ariaLabel: '范围筛选',
      label: '范围',
      value: 'all',
      options,
      onChange: () => {},
      triggerData: { 'data-nwm-field': 'scope' },
      menuData: { 'data-test-menu': 'yes' },
    }),
    h(ui.Select, {
      ariaLabel: '状态',
      label: '状态',
      variant: 'field',
      value: 'missing',
      placeholder: '请选择状态',
      options,
      onChange: () => {},
      hint: '仅用于筛选',
      error: '请选择状态',
      id: 'status-field',
      className: 'field-extra',
    }),
  ))

  assert.equal(/<select[\s>]/.test(html), false, 'no native select tag')
  assert.equal(/<option[\s>]/.test(html), false, 'no native option tag')
  assert.equal(html.includes('role="listbox"'), false, 'popup listbox only portals after opening')
  assert.equal(html.includes('data-wb-option'), false, 'option hook only exists while the menu is open')

  // Toolbar variant: combobox trigger + label/value/chevron spans.
  assert.ok(html.includes('<div class="wb-select-wrap">'))
  assert.ok(html.includes('<div class="wb-select-wrap wb-select-wrap--field">'), 'field variant wraps the trigger in the field modifier')
  assert.ok(html.includes('role="combobox"'))
  assert.ok(html.includes('aria-haspopup="listbox"'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.ok(html.includes('aria-label="范围筛选"'))
  assert.ok(html.includes('data-nwm-field="scope"'))
  assert.ok(html.includes('<span class="wb-select__label">范围</span>'))
  assert.ok(html.includes('<span class="wb-select__value">全部</span>'))
  assert.ok(html.includes('data-stub-icon="IconChevronDownOutlineRegular"'))
  assert.ok(html.includes('class="wb-select wb-select--sm"') === false, 'size defaults to md without sm modifier')

  // Field variant: label span wires aria-labelledby, placeholder class, hint/error.
  assert.ok(html.includes('<div class="wb-field has-error field-extra">'))
  assert.ok(html.includes('<span class="wb-field__label" id="status-field-label">状态</span>'))
  assert.ok(html.includes('aria-labelledby="status-field-label"'))
  assert.ok(html.includes('class="wb-select wb-select--field wb-select--placeholder"'))
  assert.ok(html.includes('<span class="wb-select__value">请选择状态</span>'))
  assert.ok(html.includes('<p class="wb-field__hint">仅用于筛选</p>'))
  assert.ok(html.includes('<p class="wb-field__error" role="alert">请选择状态</p>'))
})

test('SSR: base controls and form fields keep shared classes, aria wiring and stable hooks', () => {
  const html = render(h('div', null,
    h(ui.Button, { variant: 'primary', size: 'sm', loading: true, 'data-action': 'save' }, '保存'),
    h(ui.Button, { icon: h('span', { 'data-icon': 'plus' }), 'aria-label': '添加' }),
    h(ui.Pressable, { type: 'submit', className: 'row', 'data-nwm-row': 'm1' }, '行'),
    h(ui.IconButton, { label: '刷新', icon: h('span', { 'data-icon': 'refresh' }) }),
    h(ui.Segmented, {
      value: 'grid',
      ariaLabel: '视图',
      onChange: () => {},
      size: 'sm',
      options: [
        { value: 'grid', label: '网格', data: { 'data-view': 'grid' } },
        { value: 'list', label: '列表', disabled: true, title: '列表视图' },
      ],
    }),
    h(ui.SearchField, { value: '关键词', ariaLabel: '搜索记忆', placeholder: '搜索', inputData: { 'data-nwm-field': 'search' } }),
    h(ui.SearchField, { value: '非空但禁用清除', ariaLabel: '搜索无清除', allowClear: false }),
    h(ui.Input, { label: '标题', id: 'title-input', icon: h('span', { 'data-icon': 'edit' }), hint: '必填', error: '不能为空', containerClassName: 'field-wrap', 'data-nwm-field': 'title' }),
    h(ui.TextArea, { label: '正文', id: 'body-input', textareaClassName: 'textarea-el', defaultValue: '内容', hint: '支持 Markdown', error: '内容过长', 'data-nwm-field': 'body' }),
    h(ui.Chip, { tone: 'accent', title: '状态' }, '已启用'),
    h(ui.Chip, null, '中性'),
    h(ui.Banner, { tone: 'error', role: 'alert', action: h('span', { 'data-banner-action': '' }, '重试'), 'data-nwm-banner': 'error' }, '失败'),
    h(ui.Banner, { tone: 'info' }, '提示'),
    h(ui.EmptyState, { title: '暂无记忆', hint: '先写一条', icon: h('span', { 'data-icon': 'empty' }), action: h('span', { 'data-empty-action': '' }, '新建'), compact: true, className: 'empty-extra', 'data-nwm-overview-empty': '' }),
    h(ui.StatsStrip, {
      className: 'stats-extra',
      items: [
        { key: 'entries', value: 7, label: '条记忆', hint: '含全部', data: { 'data-nwm-stat': 'entries' } },
        { key: 'pending', value: 2, label: '待确认', onClick: () => {}, data: { 'data-nwm-stat': 'pending' } },
      ],
    }),
    h(ui.NavRow, { icon: h('span', { 'data-icon': 'chip' }), title: '偏好', hint: '分类', count: 4, data: { 'data-nwm-category': 'preference' } }),
    h(ui.NavRow, { icon: h('span', { 'data-icon': 'brain' }), title: '最近更新', onClick: () => {}, className: 'nav-extra', data: { 'data-nwm-entry': 'updates' } }),
    h(ui.Skeleton, { width: 80, height: 12, radius: 6 }),
    h(ui.SkeletonRows, { rows: 2, widths: [70, 50], label: '正在读取' }),
    h(ui.InfoHelp, { label: '说明' }, '记忆说明'),
  ))

  // Buttons.
  assert.ok(html.includes('class="wb-btn wb-btn--primary wb-btn--sm"'))
  assert.ok(html.includes('disabled="" data-action="save"'))
  assert.ok(html.includes('<span class="wb-spinner" aria-hidden="true"></span>'))
  assert.ok(html.includes('<span class="wb-btn__label">保存</span>'))
  assert.ok(html.includes('class="wb-btn wb-btn--secondary wb-btn--icon"'))
  assert.ok(html.includes('aria-label="添加"'))
  assert.ok(html.includes('<span class="wb-btn__icon" aria-hidden="true"><span data-icon="plus"></span></span>'))
  assert.ok(html.includes('class="wb-pressable row"'))
  assert.ok(html.includes('type="submit"'))
  assert.ok(html.includes('data-nwm-row="m1"'))
  assert.ok(html.includes('data-stub-tooltip="刷新"'))
  assert.ok(html.includes('class="wb-btn wb-btn--secondary wb-btn--icon wb-icon-btn"'))
  assert.ok(html.includes('aria-label="刷新"'))

  // Segmented.
  assert.ok(html.includes('class="wb-seg wb-seg--sm"'))
  assert.ok(html.includes('role="tablist" aria-label="视图"'))
  assert.ok(html.includes('role="tab" aria-selected="true" class="wb-seg__item is-active" data-view="grid"'))
  assert.ok(html.includes('role="tab" aria-selected="false" disabled="" title="列表视图" class="wb-seg__item"'))

  // SearchField / Input / TextArea.
  assert.ok(html.includes('class="wb-search"'))
  assert.ok(html.includes('class="wb-search__icon"'))
  assert.ok(html.includes('class="wb-search__input"'))
  assert.ok(html.includes('placeholder="搜索"'))
  assert.ok(html.includes('aria-label="搜索记忆"'))
  assert.ok(html.includes('spellcheck="false"'))
  assert.ok(html.includes('data-nwm-field="search"'))
  assert.ok(html.includes('value="关键词"'))
  assert.ok(html.includes('class="wb-search__clear" aria-label="清除搜索"'))
  assert.equal((html.match(/wb-search__clear/g) ?? []).length, 1, 'only the clear-enabled SearchField renders a clear button')
  assert.ok(html.includes('<label class="wb-field__label" for="title-input">标题</label>'))
  assert.ok(html.includes('<span class="wb-input__icon" aria-hidden="true"><span data-icon="edit"></span></span>'))
  assert.ok(html.includes('class="wb-field has-error field-wrap"'))
  assert.ok(html.includes('<p class="wb-field__hint">必填</p>'))
  assert.ok(html.includes('<p class="wb-field__error" role="alert">不能为空</p>'))
  assert.ok(html.includes('<label class="wb-field__label" for="body-input">正文</label>'))
  assert.ok(html.includes('class="wb-textarea"'))
  assert.ok(html.includes('<textarea id="body-input" class="textarea-el" data-nwm-field="body">内容</textarea>'))
  assert.ok(html.includes('<p class="wb-field__hint">支持 Markdown</p>'))
  assert.ok(html.includes('<p class="wb-field__error" role="alert">内容过长</p>'))

  // Chips / banners / empty state.
  assert.ok(html.includes('<span class="wb-chip wb-chip--accent" title="状态">已启用</span>'))
  assert.ok(html.includes('<span class="wb-chip">中性</span>'))
  assert.ok(html.includes('<div class="wb-banner wb-banner--error" role="alert" data-nwm-banner="error">'))
  assert.ok(html.includes('data-stub-icon="IconWarningOutlineRegular"'))
  assert.ok(html.includes('<span class="wb-banner__text">失败</span>'))
  assert.ok(html.includes('<span class="wb-banner__action"><span data-banner-action="">重试</span></span>'))
  assert.ok(html.includes('<div class="wb-banner wb-banner--info">'))
  assert.ok(html.includes('<div class="wb-empty wb-empty--compact empty-extra" data-nwm-overview-empty="">'))
  assert.ok(html.includes('<p class="wb-empty__title">暂无记忆</p>'))
  assert.ok(html.includes('<p class="wb-empty__hint">先写一条</p>'))
  assert.ok(html.includes('<div class="wb-empty__action"><span data-empty-action="">新建</span></div>'))

  // StatsStrip / NavRow / skeletons / help.
  assert.ok(html.includes('<div class="wb-stats stats-extra">'))
  assert.ok(html.includes('<div class="wb-stat" data-nwm-stat="entries">'))
  assert.ok(html.includes('<span class="wb-stat__value">7</span>'))
  assert.ok(html.includes('<span class="wb-stat__label">条记忆</span>'))
  assert.ok(html.includes('<span class="wb-stat__hint">含全部</span>'))
  assert.ok(html.includes('<button type="button" class="wb-stat" data-nwm-stat="pending">'))
  assert.ok(html.includes('<div class="wb-navrow" data-nwm-category="preference">'))
  assert.ok(html.includes('<span class="wb-navrow__count">4</span>'))
  assert.ok(html.includes('<span class="wb-navrow__chevron" aria-hidden="true">'))
  assert.ok(html.includes('data-stub-icon="IconChevronRightOutlineRegular"'))
  assert.ok(html.includes('<button type="button" class="wb-navrow nav-extra" data-nwm-entry="updates">'))
  assert.ok(html.includes('class="wb-skeleton" style="width:80px;height:12px;border-radius:6px" aria-hidden="true"'))
  assert.ok(html.includes('role="status" aria-live="polite" aria-label="正在读取" class="wb-skeleton-rows"'))
  assert.equal((html.match(/class="wb-skeleton wb-skeleton-row"/g) ?? []).length, 2)
  assert.ok(html.includes('style="width:70%"'))
  assert.ok(html.includes('style="width:50%"'))
  assert.ok(html.includes('<details class="wb-help">'))
  assert.ok(html.includes('<summary aria-label="说明">'))
  assert.ok(html.includes('<div class="wb-help__panel" role="note">记忆说明</div>'))
})

test('SSR: Checkbox renders a controlled native checkbox with label, hint, error and disabled wiring', () => {
  const html = render(h('div', null,
    h(ui.Checkbox, {
      id: 'platformCheck',
      name: 'scope',
      value: 'platform',
      label: '平台内容合规',
      hint: '本地预审不会上传',
      error: '请先确认审核范围',
      checked: true,
      onChange: () => {},
      'aria-describedby': 'external-hint',
      'aria-required': true,
      'data-nwm-checkbox': 'platform',
      className: 'legal-check',
      containerClassName: 'legal-check-field',
      inputClassName: 'legal-check-input',
    }),
    h(ui.Checkbox, {
      id: 'adCheck',
      label: '广告营销合规',
      checked: false,
      onChange: () => {},
      disabled: true,
    }),
  ))

  assert.ok(html.includes('class="wb-field wb-checkbox-field has-error legal-check-field"'))
  assert.ok(html.includes('<label class="wb-checkbox legal-check" for="platformCheck">'))
  assert.ok(html.includes('id="platformCheck"'))
  assert.ok(html.includes('type="checkbox"'))
  assert.ok(html.includes('name="scope"'))
  assert.ok(html.includes('value="platform"'))
  assert.ok(html.includes('class="wb-checkbox__input legal-check-input"'))
  assert.ok(html.includes('checked=""'))
  assert.ok(html.includes('aria-describedby="external-hint platformCheck-hint platformCheck-error"'))
  assert.ok(html.includes('aria-invalid="true"'))
  assert.ok(html.includes('aria-required="true"'))
  assert.ok(html.includes('data-nwm-checkbox="platform"'))
  assert.ok(html.includes('<span class="wb-checkbox__label">平台内容合规</span>'))
  assert.ok(html.includes('<p id="platformCheck-hint" class="wb-field__hint">本地预审不会上传</p>'))
  assert.ok(html.includes('<p id="platformCheck-error" class="wb-field__error" role="alert">请先确认审核范围</p>'))
  assert.ok(html.includes('class="wb-field wb-checkbox-field"'))
  assert.ok(html.includes('<label class="wb-checkbox is-disabled" for="adCheck">'))
  assert.ok(html.includes('disabled=""'))
  assert.ok(html.includes('<span class="wb-checkbox__label">广告营销合规</span>'))
  assert.equal((html.match(/checked=""/g) ?? []).length, 1, 'unchecked Checkbox omits the checked attribute')
  assert.equal(/<select[\s>]|<option[\s>]/.test(html), false, 'Checkbox renders no native select/option')
})

test('SSR: Dialog/ConfirmDialog forward modal chrome and SideSheet closed renders nothing', () => {
  const dialogHtml = render(h(ui.Dialog, {
    open: true,
    onClose: () => {},
    title: '确认操作',
    description: '不可撤销',
    size: 'lg',
    closeLabel: '关闭弹窗',
    className: 'dialog-extra',
    bodyClassName: 'dialog-body-extra',
    footer: h('span', { 'data-dialog-footer': '' }, '底部动作'),
  }, h('p', { 'data-dialog-content': '' }, '内容')))
  assert.ok(dialogHtml.includes('data-stub-modal="open"'))
  assert.ok(dialogHtml.includes('data-modal-title="确认操作"'))
  assert.ok(dialogHtml.includes('class="wb-dialog wb-dialog--lg dialog-extra"'))
  assert.ok(dialogHtml.includes('class="wb-ui wb-dialog__body dialog-body-extra"'))
  assert.ok(dialogHtml.includes('<p data-dialog-content="">内容</p>'))
  assert.ok(dialogHtml.includes('<div class="wb-ui wb-dialog__footer"><span data-dialog-footer="">底部动作</span></div>'))

  const confirmHtml = render(h(ui.ConfirmDialog, {
    open: true,
    onClose: () => {},
    onConfirm: () => {},
    title: '删除记忆',
    message: '删除后不可恢复',
    tone: 'danger',
    busy: true,
    confirmData: { 'data-confirm': 'delete' },
    cancelData: { 'data-cancel': 'delete' },
  }))
  assert.ok(confirmHtml.includes('data-modal-title="删除记忆"'))
  assert.ok(confirmHtml.includes('<p class="wb-dialog__message">删除后不可恢复</p>'))
  assert.ok(confirmHtml.includes('class="wb-btn wb-btn--secondary"') && confirmHtml.includes('disabled="" data-cancel="delete"'))
  assert.ok(confirmHtml.includes('class="wb-btn wb-btn--primary wb-btn--danger"') && confirmHtml.includes('disabled="" data-confirm="delete"'))
  assert.ok(confirmHtml.includes('wb-spinner'))

  assert.equal(render(h(ui.SideSheet, { open: false, onClose: () => {}, title: '详情' }, '内容')), '', 'closed SideSheet renders nothing')
})

test('SSR: closed MenuButton keeps accessible trigger attributes and tooltip wiring', () => {
  const icon = h('span', { 'data-icon': 'more' })
  const html = render(h('div', null,
    h(ui.MenuButton, {
      items: [{ key: 'copy', label: '复制', onSelect: () => {} }],
      icon,
      tooltip: '更多操作',
      triggerData: { 'data-nwm-action': 'more' },
    }),
    h(ui.MenuButton, {
      items: [{ key: 'edit', label: '编辑', onSelect: () => {} }],
      label: '编辑',
      variant: 'secondary',
    }),
  ))
  assert.equal(html.includes('role="menu"'), false, 'closed MenuButton renders no portal menu')
  assert.ok(html.includes('data-stub-tooltip="更多操作"'))
  assert.ok(html.includes('aria-haspopup="menu"'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.ok(html.includes('aria-label="更多操作"'))
  assert.ok(html.includes('data-nwm-action="more"'))
  assert.ok(html.includes('class="wb-btn wb-btn--secondary"'))
  assert.ok(html.includes('<span class="wb-btn__label">编辑</span>'))
  assert.equal((html.match(/aria-haspopup="menu"/g) ?? []).length, 2)
})

/* ------------------------------- SSR negative ------------------------------ */

test('source contract: shared modules never hand-roll native select/option markup', async () => {
  const sources = await Promise.all([
    read(`${sharedDir}/ui.tsx`),
    ...moduleFiles.map((file) => read(`${uiDir}/${file}`)),
  ])
  for (const source of sources) {
    assert.equal(/<(?:select|option)(?=[\s>])/.test(source), false, 'no native select/option markup')
  }
})

/* ------------------------------ browser behavior --------------------------- */

test('browser behavior: Select, MenuButton, SideSheet and shared stylesheet singleton', async (t) => {
  const browserBundle = (await build({
    stdin: {
      contents: [
        "import React, { useState } from 'react'",
        "import { createRoot } from 'react-dom/client'",
        "import { Button, Input, MenuButton, Select, SideSheet, acquireSharedStyle } from './shared/workbench-ui/client/ui.tsx'",
        'const events = []',
        'window.__wbUi = { events, acquireSharedStyle }',
        'function Harness() {',
        "  const [value, setValue] = useState('beta')",
        '  const [sheetOpen, setSheetOpen] = useState(false)',
        "  const [picked, setPicked] = useState('')",
        '  return (',
        '    <div>',
        '      <Select',
        '        ariaLabel="测试选择"',
        '        value={value}',
        "        options={[{ value: 'alpha', label: 'Alpha' }, { value: 'beta', label: 'Beta' }, { value: 'gamma', label: 'Gamma', disabled: true }, { value: 'delta', label: 'Delta' }]}",
        "        onChange={(next) => { events.push('select:' + next); setValue(next) }}",
        "        triggerData={{ 'data-test-select': 'main' }}",
        "        optionData={(option, index) => ({ 'data-test-option': option.value, 'data-test-index': index })}",
        '      />',
        '      <span data-test-value="select">{value}</span>',
        '      <MenuButton',
        "        items={[{ key: 'copy', label: '复制', onSelect: () => { events.push('menu:copy'); setPicked('copy') } }, { key: 'delete', label: '删除', danger: true, onSelect: () => { events.push('menu:delete'); setPicked('delete') } }]}",
        '        tooltip="更多操作"',
        "        triggerData={{ 'data-test-menu': 'main' }}",
        '      />',
        '      <span data-test-value="menu">{picked}</span>',
        '      <Button data-test-open-sheet="" onClick={() => setSheetOpen(true)}>打开详情</Button>',
        '      <SideSheet',
        '        open={sheetOpen}',
        "        onClose={() => { events.push('sheet:close'); setSheetOpen(false) }}",
        '        title="详情面板"',
        '        footer={<Button data-test-sheet-confirm="">确定</Button>}',
        '      >',
        '        <Input label="标题" data-test-sheet-input="" />',
        '      </SideSheet>',
        '    </div>',
        '  )',
        '}',
        "createRoot(document.getElementById('root')).render(<Harness />)",
      ].join('\n'),
      resolveDir: repoRoot,
      loader: 'tsx',
    },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    plugins: [primitivesStubPlugin],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })).outputFiles[0].text

  const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  const browser = await chromium.launch({
    executablePath: existsSync(chromePath) ? chromePath : undefined,
    headless: true,
  })
  const pageErrors = []
  const pages = []
  async function openHarness() {
    const page = await browser.newPage()
    pages.push(page)
    page.on('pageerror', (error) => pageErrors.push(String(error)))
    await page.setContent('<!doctype html><html><head></head><body><div id="root"></div></body></html>')
    await page.addScriptTag({ content: browserBundle })
    await page.waitForSelector('[data-test-select="main"]')
    return page
  }
  t.after(async () => {
    await Promise.all(pages.map((page) => page.close().catch(() => {})))
    await browser.close().catch(() => {})
  })

  try {
    /* ---------- stylesheet singleton: ref-counted, idempotent release ---------- */
    const page = await openHarness()
    const styleState = await page.evaluate(() => {
      const api = window.__wbUi
      const count = () => document.querySelectorAll('style[data-workbench-ui-shared]').length
      const node = () => document.querySelector('style[data-workbench-ui-shared]')
      const before = count()
      const releaseA = api.acquireSharedStyle()
      const releaseB = api.acquireSharedStyle()
      const acquired = {
        count: count(),
        refs: node()?.getAttribute('data-refs'),
        plugin: node()?.getAttribute('data-plugin'),
        cssLength: node()?.textContent?.length ?? 0,
        hasToken: node()?.textContent?.includes('--dsw-alias-brand-primary') ?? false,
      }
      releaseA()
      const afterReleaseA = { count: count(), refs: node()?.getAttribute('data-refs') }
      releaseA()
      const afterDoubleReleaseA = { count: count(), refs: node()?.getAttribute('data-refs') }
      releaseB()
      const afterReleaseB = count()
      const releaseC = api.acquireSharedStyle()
      const afterReacquire = { count: count(), refs: node()?.getAttribute('data-refs') }
      releaseC()
      return { before, acquired, afterReleaseA, afterDoubleReleaseA, afterReleaseB, afterReacquire, finalCount: count() }
    })
    assert.equal(styleState.before, 0, 'no shared stylesheet before first acquire')
    assert.equal(styleState.acquired.count, 1, 'acquiring twice still injects exactly one stylesheet')
    assert.equal(styleState.acquired.refs, '2')
    assert.equal(styleState.acquired.plugin, 'shared-workbench-ui')
    assert.ok(styleState.acquired.cssLength > 10000, 'injected stylesheet carries the real tokens CSS')
    assert.equal(styleState.acquired.hasToken, true)
    assert.deepEqual(styleState.afterReleaseA, { count: 1, refs: '1' })
    assert.deepEqual(styleState.afterDoubleReleaseA, { count: 1, refs: '1' }, 'double release is a no-op')
    assert.equal(styleState.afterReleaseB, 0, 'last release removes the shared stylesheet')
    assert.deepEqual(styleState.afterReacquire, { count: 1, refs: '1' })
    assert.equal(styleState.finalCount, 0)

    /* ---------- Select: pointer open/choose, focus restore, outside dismiss ---------- */
    assert.equal(await page.locator('select, option').count(), 0, 'harness renders no native select/option')
    const trigger = page.locator('[data-test-select="main"]')
    assert.equal(await trigger.getAttribute('role'), 'combobox')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    assert.ok((await trigger.textContent()).includes('Beta'))

    await trigger.click()
    await page.waitForSelector('[role="listbox"]')
    const listbox = page.locator('[role="listbox"]')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    assert.equal(await trigger.getAttribute('aria-controls'), await listbox.getAttribute('id'))
    assert.equal(await listbox.getAttribute('aria-label'), '测试选择')
    const listClasses = (await listbox.getAttribute('class')).split(/\s+/)
    assert.ok(listClasses.includes('wb-ui') && listClasses.includes('wb-select__menu'), 'listbox portals under .wb-ui.wb-select__menu')
    assert.equal(await page.evaluate(() => document.querySelector('[role="listbox"]')?.parentElement === document.body), true, 'listbox is portaled to document.body')
    const optionLocator = listbox.locator('[role="option"]')
    assert.equal(await optionLocator.count(), 4)
    assert.equal(await optionLocator.nth(0).getAttribute('data-wb-option'), 'alpha')
    assert.equal(await optionLocator.nth(1).getAttribute('aria-selected'), 'true')
    assert.equal(await optionLocator.nth(2).isDisabled(), true)
    assert.equal(await optionLocator.nth(0).getAttribute('data-test-option'), 'alpha')
    assert.ok((await optionLocator.nth(1).getAttribute('class')).includes('is-selected'))
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await optionLocator.nth(1).getAttribute('id'), 'active option starts at current selection')

    // Pointer-leave/outside pointerdown closes without changing the value.
    await page.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })))
    await page.waitForSelector('[role="listbox"]', { state: 'detached' })
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(await page.locator('[data-test-value="select"]').textContent(), 'beta')

    await trigger.click()
    await page.waitForSelector('[role="listbox"]')
    await page.locator('[role="option"]').nth(3).click()
    await page.waitForSelector('[role="listbox"]', { state: 'detached' })
    assert.equal(await page.locator('[data-test-value="select"]').textContent(), 'delta')
    assert.ok((await trigger.textContent()).includes('Delta'))
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-test-select')), 'main', 'choosing restores focus to trigger')
    assert.deepEqual(await page.evaluate(() => window.__wbUi.events), ['select:delta'])
    await page.mouse.move(0, 0)

    /* ---------- Select: arrow navigation skips disabled, Enter/Escape/type-ahead ---------- */
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await page.waitForSelector('[role="listbox"]')
    const kbOptions = page.locator('[role="option"]')
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await kbOptions.nth(3).getAttribute('id'), 'opening on selection delta')
    await page.keyboard.press('ArrowUp')
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await kbOptions.nth(1).getAttribute('id'), 'ArrowUp skips disabled gamma')
    assert.ok((await kbOptions.nth(1).getAttribute('class')).includes('is-active'))
    await page.keyboard.press('ArrowDown')
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await kbOptions.nth(3).getAttribute('id'), 'ArrowDown skips disabled gamma')

    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[role="listbox"]', { state: 'detached' })
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-test-select')), 'main', 'Escape restores trigger focus')
    assert.equal(await page.locator('[data-test-value="select"]').textContent(), 'delta', 'Escape keeps the value')
    assert.deepEqual(await page.evaluate(() => window.__wbUi.events), ['select:delta'])

    // Type-ahead while closed opens the menu on the matching enabled option.
    await page.keyboard.press('a')
    await page.waitForSelector('[role="listbox"]')
    assert.equal(await trigger.getAttribute('aria-activedescendant'), await page.locator('[role="option"]').nth(0).getAttribute('id'))
    await page.keyboard.press('Enter')
    await page.waitForSelector('[role="listbox"]', { state: 'detached' })
    assert.equal(await page.locator('[data-test-value="select"]').textContent(), 'alpha')
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-test-select')), 'main')
    assert.deepEqual(await page.evaluate(() => window.__wbUi.events), ['select:delta', 'select:alpha'])

    await page.close()

    /* ---------- MenuButton: auto-focus first item, roving arrows, Escape, click ---------- */
    const menuPage = await openHarness()
    const menuTrigger = menuPage.locator('[data-test-menu="main"]')
    assert.equal(await menuTrigger.getAttribute('aria-haspopup'), 'menu')
    assert.equal(await menuTrigger.getAttribute('aria-expanded'), 'false')
    assert.equal(await menuTrigger.getAttribute('aria-label'), '更多操作')
    await menuTrigger.click()
    await menuPage.waitForSelector('[role="menu"]')
    assert.equal(await menuTrigger.getAttribute('aria-expanded'), 'true')
    const menu = menuPage.locator('[role="menu"]')
    const menuClasses = (await menu.getAttribute('class')).split(/\s+/)
    assert.ok(menuClasses.includes('wb-ui') && menuClasses.includes('wb-menu'))
    assert.equal(await menu.getAttribute('aria-label'), '更多操作')
    assert.equal(await menuPage.evaluate(() => document.querySelector('[role="menu"]')?.parentElement === document.body), true)
    await menuPage.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem')
    assert.ok((await menuPage.evaluate(() => document.activeElement?.textContent ?? '')).includes('复制'))
    await menuPage.keyboard.press('ArrowDown')
    assert.ok((await menuPage.evaluate(() => document.activeElement?.textContent ?? '')).includes('删除'))
    assert.ok(((await menuPage.evaluate(() => document.activeElement?.className ?? ''))).includes('danger'))
    await menuPage.keyboard.press('ArrowUp')
    assert.ok((await menuPage.evaluate(() => document.activeElement?.textContent ?? '')).includes('复制'))
    await menuPage.keyboard.press('End')
    assert.ok((await menuPage.evaluate(() => document.activeElement?.textContent ?? '')).includes('删除'))
    await menuPage.keyboard.press('Home')
    assert.ok((await menuPage.evaluate(() => document.activeElement?.textContent ?? '')).includes('复制'))
    await menuPage.keyboard.press('Escape')
    await menuPage.waitForSelector('[role="menu"]', { state: 'detached' })
    assert.equal(await menuTrigger.getAttribute('aria-expanded'), 'false')
    assert.equal(await menuPage.evaluate(() => document.activeElement?.getAttribute('data-test-menu')), 'main', 'Escape restores menu trigger focus')
    assert.equal(await menuPage.locator('[data-test-value="menu"]').textContent(), '')

    await menuTrigger.click()
    await menuPage.waitForSelector('[role="menu"]')
    await menuPage.locator('[role="menuitem"]').first().click()
    await menuPage.waitForSelector('[role="menu"]', { state: 'detached' })
    assert.equal(await menuPage.locator('[data-test-value="menu"]').textContent(), 'copy')
    assert.deepEqual(await menuPage.evaluate(() => window.__wbUi.events), ['menu:copy'])
    await menuPage.close()

    /* ---------- SideSheet: portal, focus trap, Escape and scrim close, focus restore ---------- */
    const sheetPage = await openHarness()
    const openSheet = sheetPage.locator('[data-test-open-sheet]')
    await openSheet.focus()
    await openSheet.click()
    await sheetPage.waitForSelector('.wb-sheet')
    const sheet = sheetPage.locator('.wb-sheet')
    assert.equal(await sheet.getAttribute('role'), 'dialog')
    assert.equal(await sheet.getAttribute('aria-modal'), 'true')
    assert.equal(await sheet.getAttribute('aria-label'), '详情面板')
    assert.equal(await sheet.getAttribute('tabindex'), '-1')
    assert.ok((await sheet.getAttribute('style')).includes('--wb-sheet-width: 520px'))
    assert.ok((await sheetPage.locator('.wb-sheet-root').getAttribute('class')).split(/\s+/).includes('wb-ui'))
    assert.equal(await sheetPage.locator('.wb-sheet__title').textContent(), '详情面板')
    assert.equal(await sheetPage.locator('.wb-sheet__head button').getAttribute('aria-label'), '关闭')
    assert.ok((await sheetPage.locator('.wb-sheet__foot').textContent()).includes('确定'))
    assert.equal(await sheetPage.evaluate(() => document.querySelector('.wb-sheet-root')?.parentElement === document.body), true, 'sheet portals to body')
    await sheetPage.waitForFunction(() => document.activeElement?.getAttribute('role') === 'dialog')

    await sheetPage.keyboard.press('Shift+Tab')
    assert.equal(await sheetPage.evaluate(() => document.activeElement?.hasAttribute('data-test-sheet-confirm')), true, 'Shift+Tab from panel wraps to the last focusable')
    await sheetPage.keyboard.press('Tab')
    assert.equal(await sheetPage.evaluate(() => document.activeElement?.getAttribute('aria-label')), '关闭', 'Tab from last wraps to the first focusable')
    await sheetPage.keyboard.press('Shift+Tab')
    assert.equal(await sheetPage.evaluate(() => document.activeElement?.hasAttribute('data-test-sheet-confirm')), true)

    await sheetPage.locator('.wb-sheet__head button').focus()
    await sheetPage.keyboard.press('Escape')
    await sheetPage.waitForSelector('.wb-sheet', { state: 'detached' })
    assert.equal(await sheetPage.evaluate(() => document.activeElement?.hasAttribute('data-test-open-sheet')), true, 'Escape restores focus to opener')
    assert.deepEqual(await sheetPage.evaluate(() => window.__wbUi.events), ['sheet:close'])

    await openSheet.click()
    await sheetPage.waitForSelector('.wb-sheet')
    await sheetPage.evaluate(() => document.querySelector('.wb-sheet__scrim').click())
    await sheetPage.waitForSelector('.wb-sheet', { state: 'detached' })
    assert.equal(await sheetPage.evaluate(() => document.activeElement?.hasAttribute('data-test-open-sheet')), true, 'scrim close restores focus to opener')
    assert.deepEqual(await sheetPage.evaluate(() => window.__wbUi.events), ['sheet:close', 'sheet:close'])
    await sheetPage.close()

    assert.deepEqual(pageErrors, [], 'no uncaught page errors during behavior checks')
  } finally {
    await Promise.all(pages.map((page) => page.close().catch(() => {})))
    await browser.close().catch(() => {})
  }
})
