/**
 * Pure Node/SSR contract tests for the shared controlled Checkbox and the
 * stable workbench-ui facade. No browser or Playwright instance is launched.
 *
 * Run: node --experimental-strip-types --test tests/local/rework/workbench-ui-checkbox.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const sharedDir = 'shared/workbench-ui/client'
const uiDir = 'shared/workbench-ui/client/ui'
const read = (rel) => readFile(join(repoRoot, rel), 'utf8')
const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')
const h = React.createElement

const moduleFiles = ['config.ts', 'model.ts', 'base.tsx', 'forms.tsx', 'layout.tsx', 'overlays.tsx', 'menu.tsx']
const expectedRuntimeExports = [
  'SHARED_CSS', 'acquireSharedStyle',
  'PageShell', 'PageHeader', 'PageBody',
  'Button', 'IconButton', 'Pressable', 'Segmented',
  'SearchField', 'Input', 'TextArea', 'Checkbox', 'Switch', 'Select',
  'MenuButton', 'StatsStrip', 'NavRow',
  'Dialog', 'ConfirmDialog', 'SideSheet',
  'Chip', 'Banner', 'EmptyState', 'Skeleton', 'SkeletonRows', 'InfoHelp',
].sort()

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
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': Boolean(props.checked), 'aria-label': props.label, disabled: props.disabled, 'data-stub-switch': '1' }) }",
  "export function Modal(props) { return h('div', { 'data-stub-modal': props.open ? 'open' : 'closed', 'data-modal-title': props.title, className: props.className }, props.children, props.footer || null) }",
].join('\n')

const reactStubSource = [
  'const noop = () => {}',
  "export function forwardRef(render) { return { $$typeof: 'wb.forward_ref', render } }",
  "export const Fragment = 'Fragment'",
  'export const useCallback = (fn) => fn',
  'export const useEffect = noop',
  "export const useId = () => 'wb-auto-id'",
  'export const useMemo = (fn) => fn()',
  'export const useRef = (value) => ({ current: value })',
  'export const useState = (value) => [value, noop]',
  'export const useSyncExternalStore = (subscribe, getSnapshot) => getSnapshot()',
  'export const useLayoutEffect = noop',
  'export const createContext = (value) => ({ Provider: "Provider", value })',
  'export const useContext = (context) => context.value',
  'export const createElement = (type, props, ...children) => ({ type, props: { ...(props || {}), children: children.length <= 1 ? children[0] : children } })',
].join('\n')

const jsxRuntimeSource = [
  "export const Fragment = 'Fragment'",
  'export function jsx(type, props) { return { type, props: props || {} } }',
  'export const jsxs = jsx',
  'export const jsxDEV = jsx',
].join('\n')

const reactDomStubSource = 'export function createPortal(children) { return children }\n'

function stubPlugin({ reactStubs = false } = {}) {
  return {
    name: reactStubs ? 'workbench-ui-checkbox-react-stub' : 'workbench-ui-checkbox-primitives-stub',
    setup(buildApi) {
      buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'wb-checkbox-primitives' }))
      buildApi.onLoad({ filter: /.*/, namespace: 'wb-checkbox-primitives' }, () => ({ contents: primitivesSource, loader: 'js', resolveDir: repoRoot }))
      if (!reactStubs) return
      buildApi.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'wb-checkbox-react' }))
      buildApi.onResolve({ filter: /^react\/jsx-runtime$/ }, () => ({ path: 'jsx-runtime', namespace: 'wb-checkbox-react' }))
      buildApi.onResolve({ filter: /^react-dom$/ }, () => ({ path: 'react-dom', namespace: 'wb-checkbox-react' }))
      buildApi.onLoad({ filter: /^react$/, namespace: 'wb-checkbox-react' }, () => ({ contents: reactStubSource, loader: 'js' }))
      buildApi.onLoad({ filter: /^jsx-runtime$/, namespace: 'wb-checkbox-react' }, () => ({ contents: jsxRuntimeSource, loader: 'js' }))
      buildApi.onLoad({ filter: /^react-dom$/, namespace: 'wb-checkbox-react' }, () => ({ contents: reactDomStubSource, loader: 'js' }))
    },
  }
}

async function buildUi(options = {}) {
  const result = await build({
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
    external: options.reactStubs ? [] : ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [stubPlugin(options)],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(
    requireFromRepo,
    module,
    module.exports,
  )
  return module.exports
}

const ui = await buildUi()
const stubUi = await buildUi({ reactStubs: true })
const render = (element) => renderToStaticMarkup(element)

function collectElements(node, predicate, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) {
    for (const child of node) collectElements(child, predicate, out)
    return out
  }
  if (typeof node !== 'object') return out
  if (predicate(node)) out.push(node)
  if (node.props && node.props.children !== undefined) collectElements(node.props.children, predicate, out)
  return out
}

/* ----------------------------------- SSR ---------------------------------- */

test('SSR: Checkbox renders controlled, disabled-aware, label-associated markup without native select', () => {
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
      'data-legal-checkbox': 'platform',
    }),
    h(ui.Checkbox, {
      id: 'adCheck',
      label: '广告营销合规',
      checked: false,
      onChange: () => {},
    }),
    h(ui.Checkbox, {
      id: 'medical',
      label: '大健康专项审核',
      checked: false,
      onChange: () => {},
      disabled: true,
    }),
    h(ui.Select, {
      ariaLabel: '审核范围',
      value: 'all',
      options: [{ value: 'all', label: '全部' }],
      onChange: () => {},
    }),
  ))

  assert.equal((html.match(/<label class="wb-checkbox[^"]*" for="(?:platformCheck|adCheck|medical)">/g) ?? []).length, 3, 'all three labels point at their inputs')
  assert.ok(html.includes('<label class="wb-checkbox" for="platformCheck">'))
  assert.ok(html.includes('<label class="wb-checkbox" for="adCheck">'))
  assert.ok(html.includes('<label class="wb-checkbox is-disabled" for="medical">'))
  assert.ok(html.includes('<span class="wb-checkbox__label">平台内容合规</span>'))
  assert.ok(html.includes('<span class="wb-checkbox__label">广告营销合规</span>'))
  assert.ok(html.includes('<span class="wb-checkbox__label">大健康专项审核</span>'))
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 3)
  assert.equal((html.match(/class="wb-checkbox__input"/g) ?? []).length, 3)
  assert.ok(/<input[^>]*id="platformCheck"[^>]*checked=""/.test(html), 'checked state renders on the controlled input')
  assert.equal(/<input[^>]*id="adCheck"[^>]*checked=""/.test(html), false, 'unchecked state omits checked')
  assert.ok(/<input[^>]*id="medical"[^>]*disabled=""/.test(html), 'disabled state is forwarded to the native input')
  assert.ok(html.includes('name="scope"'))
  assert.ok(html.includes('value="platform"'))
  assert.ok(html.includes('data-legal-checkbox="platform"'))
  assert.ok(html.includes('aria-describedby="external-hint platformCheck-hint platformCheck-error"'))
  assert.ok(html.includes('aria-invalid="true"'))
  assert.ok(html.includes('aria-required="true"'))
  assert.ok(html.includes('<p id="platformCheck-hint" class="wb-field__hint">本地预审不会上传</p>'))
  assert.ok(html.includes('<p id="platformCheck-error" class="wb-field__error" role="alert">请先确认审核范围</p>'))
  assert.ok(html.includes('class="wb-field wb-checkbox-field has-error"'))
  assert.equal((html.match(/class="wb-field wb-checkbox-field"/g) ?? []).length, 2)
  assert.equal(/<select[\s>]|<option[\s>]/.test(html), false, 'Checkbox and closed Select render no native select/option')
  assert.ok(html.includes('role="combobox"'))
  assert.equal(html.includes('role="checkbox"'), false, 'native checkbox semantics are kept instead of a custom role')
})

test('SSR: legacy Button/Input/TextArea/Select contracts remain compatible', () => {
  const html = render(h('div', null,
    h(ui.Button, { type: 'submit', loading: true, disabled: true, 'data-action': 'save' }, '保存'),
    h(ui.Button, { variant: 'outline', icon: h('span', { 'data-icon': 'plus' }), 'aria-label': '添加' }),
    h(ui.Input, {
      label: '邮箱',
      id: 'email-input',
      type: 'email',
      autoComplete: 'off',
      placeholder: 'you@example.com',
      'aria-label': '邮箱地址',
      'data-field': 'email',
      hint: '仅本地使用',
    }),
    h(ui.TextArea, {
      label: '备注',
      id: 'notes-input',
      rows: 3,
      maxLength: 120,
      placeholder: '可选',
      'aria-label': '备注内容',
      'data-field': 'notes',
      defaultValue: '草稿',
    }),
    h(ui.Select, {
      ariaLabel: '范围',
      label: '范围',
      value: 'all',
      options: [{ value: 'all', label: '全部' }, { value: 'open', label: '待处理' }],
      onChange: () => {},
      triggerData: { 'data-scope': 'all' },
    }),
  ))

  assert.ok(html.includes('type="submit"'), 'Button forwards an explicit submit type')
  assert.ok(html.includes('disabled="" data-action="save"'))
  assert.ok(html.includes('<span class="wb-spinner" aria-hidden="true"></span>'))
  assert.ok(html.includes('<span class="wb-btn__label">保存</span>'))
  assert.ok(html.includes('class="wb-btn wb-btn--outline wb-btn--icon"'))
  assert.ok(html.includes('<span class="wb-btn__icon" aria-hidden="true"><span data-icon="plus"></span></span>'))
  assert.ok(html.includes('aria-label="添加"'))
  assert.ok(html.includes('<label class="wb-field__label" for="email-input">邮箱</label>'))
  assert.ok(html.includes('class="wb-input__el"'))
  assert.ok(html.includes('type="email"'))
  assert.ok(html.includes('autoComplete="off"'))
  assert.ok(html.includes('placeholder="you@example.com"'))
  assert.ok(html.includes('aria-label="邮箱地址"'))
  assert.ok(html.includes('data-field="email"'))
  assert.ok(html.includes('<p class="wb-field__hint">仅本地使用</p>'))
  assert.ok(html.includes('<label class="wb-field__label" for="notes-input">备注</label>'))
  assert.ok(html.includes('rows="3"'))
  assert.ok(html.includes('maxLength="120"'))
  assert.ok(html.includes('placeholder="可选"'))
  assert.ok(html.includes('aria-label="备注内容"'))
  assert.ok(html.includes('data-field="notes"'))
  assert.ok(html.includes('>草稿</textarea>'))
  assert.ok(html.includes('role="combobox"'))
  assert.ok(html.includes('aria-haspopup="listbox"'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.ok(html.includes('data-scope="all"'))
  assert.equal(/<select[\s>]|<option[\s>]/.test(html), false)
})

/* ---------------------------- controlled behavior ------------------------- */

test('controlled behavior (pure Node probe): onChange emits booleans, rest attrs/ref wire, auto id links label', () => {
  const calls = []
  const tree = stubUi.Checkbox.render({
    id: 'platformCheck',
    name: 'scope',
    checked: true,
    disabled: false,
    onChange: (next) => { calls.push(next) },
    label: '平台内容合规',
    hint: '提示',
    error: '错误',
    'aria-describedby': 'external-hint',
    'aria-label': '平台内容合规选项',
    autoFocus: true,
    tabIndex: 0,
    'data-legal-checkbox': 'platform',
  }, null)

  const root = tree
  assert.equal(root.type, 'div')
  assert.equal(root.props.className, 'wb-field wb-checkbox-field has-error')
  const labels = collectElements(tree, (node) => node.type === 'label')
  assert.equal(labels.length, 1)
  assert.equal(labels[0].props.htmlFor, 'platformCheck')
  assert.equal(labels[0].props.className, 'wb-checkbox')
  const inputs = collectElements(tree, (node) => node.type === 'input')
  assert.equal(inputs.length, 1)
  const input = inputs[0]
  assert.equal(input.props.type, 'checkbox')
  assert.equal(input.props.id, 'platformCheck')
  assert.equal(input.props.name, 'scope')
  assert.equal(input.props.checked, true)
  assert.equal(input.props.disabled, false)
  assert.equal(input.props.autoFocus, true)
  assert.equal(input.props.tabIndex, 0)
  assert.equal(input.props['aria-label'], '平台内容合规选项')
  assert.equal(input.props['aria-describedby'], 'external-hint platformCheck-hint platformCheck-error')
  assert.equal(input.props['aria-invalid'], true)
  assert.equal(input.props['data-legal-checkbox'], 'platform')
  assert.equal(typeof input.props.onChange, 'function')

  input.props.onChange({ currentTarget: { checked: false }, target: { checked: false } })
  assert.deepEqual(calls, [false], 'unchecking emits the next boolean state, not a ChangeEvent')
  input.props.onChange({ currentTarget: { checked: true }, target: { checked: true } })
  assert.deepEqual(calls, [false, true])
  assert.equal(calls.every((value) => typeof value === 'boolean'), true)
  assert.equal(collectElements(tree, (node) => node.type === 'input')[0].props.checked, true, 'the input stays controlled by props.checked')

  const disabledTree = stubUi.Checkbox.render({
    id: 'medical',
    label: '大健康专项审核',
    checked: false,
    onChange: () => { throw new Error('disabled checkboxes must not emit changes') },
    disabled: true,
  }, null)
  const disabledLabel = collectElements(disabledTree, (node) => node.type === 'label')[0]
  const disabledInput = collectElements(disabledTree, (node) => node.type === 'input')[0]
  assert.equal(disabledLabel.props.className, 'wb-checkbox is-disabled')
  assert.equal(disabledInput.props.disabled, true)
  assert.equal(disabledInput.props.checked, false)
  assert.equal(disabledInput.props.id, 'medical')
  assert.equal(disabledInput.props['aria-describedby'], undefined)
  assert.equal(disabledInput.props['aria-invalid'], undefined)

  const autoTree = stubUi.Checkbox.render({
    label: '自动 ID',
    checked: false,
    onChange: () => {},
  }, null)
  const autoLabel = collectElements(autoTree, (node) => node.type === 'label')[0]
  const autoInput = collectElements(autoTree, (node) => node.type === 'input')[0]
  assert.equal(autoInput.props.id, 'wb-auto-id')
  assert.equal(autoLabel.props.htmlFor, 'wb-auto-id')
})

/* -------------------------- single source & facade ------------------------- */

test('source: Checkbox has one implementation, one stylesheet and stable facade exports', async () => {
  const uiSource = await read(`${sharedDir}/ui.tsx`)
  const tokens = await read(`${sharedDir}/tokens.css`)
  const moduleSources = Object.fromEntries(
    await Promise.all(moduleFiles.map(async (file) => [file, await read(`${uiDir}/${file}`)])),
  )
  const formsSource = moduleSources['forms.tsx']
  const allTsx = [uiSource, ...Object.values(moduleSources)]

  assert.equal((formsSource.match(/export const Checkbox = forwardRef/g) ?? []).length, 1, 'forms.tsx owns the single Checkbox implementation')
  assert.equal((formsSource.match(/export type WbCheckboxProps =/g) ?? []).length, 1)
  for (const [file, source] of Object.entries({ 'ui.tsx': uiSource, ...moduleSources })) {
    if (file === 'forms.tsx') continue
    assert.equal(/export\s+(?:const|function)\s+Checkbox(?:\s*=\s*forwardRef|\s*\()/.test(source), false, `${file} does not define a second Checkbox`)
  }
  assert.ok(/import\s*\{[\s\S]*Checkbox as CheckboxImpl[\s\S]*\}\s*from\s*'\.\/ui\/forms\.tsx'/.test(uiSource), 'facade imports Checkbox from forms.tsx')
  assert.ok(uiSource.includes('export const Checkbox = CheckboxImpl'), 'facade re-exports the stable const binding')
  assert.ok(/export type \{[^}]*\bWbCheckboxProps\b[^}]*\}\s*from\s*'\.\/ui\/forms\.tsx'/.test(uiSource), 'facade re-exports WbCheckboxProps')
  assert.equal(uiSource.includes('export function Checkbox'), false, 'facade does not re-implement Checkbox')

  for (const [index, source] of allTsx.entries()) {
    assert.equal(source.includes('.wb-checkbox__input'), false, `TSX source #${index} does not embed Checkbox CSS`)
    assert.equal(/<(?:select|option)(?=[\s>])/.test(source), false, `TSX source #${index} has no native select/option markup`)
  }
  assert.ok(tokens.includes('.wb-checkbox__input:checked::after'), 'tokens.css owns checkbox visual state')
  assert.equal(ui.SHARED_CSS, tokens, 'SHARED_CSS is sourced from tokens.css without a second copy')
  assert.equal((ui.SHARED_CSS.match(/\/\* -+ checkbox -+ \*\//g) ?? []).length, 1, 'checkbox stylesheet block appears once')
  assert.equal((ui.SHARED_CSS.match(/^\.wb-checkbox__input \{/gm) ?? []).length, 1, 'checkbox base rule appears once')

  const cssStart = tokens.indexOf('/* ------------------------------ checkbox')
  const cssEnd = tokens.indexOf('.wb-input {', cssStart)
  assert.ok(cssStart >= 0 && cssEnd > cssStart, 'checkbox CSS block exists between fields and inputs')
  const checkboxCss = tokens.slice(cssStart, cssEnd)
  assert.ok(checkboxCss.includes('.wb-checkbox .wb-checkbox__input:focus-visible'), 'keyboard focus-visible ring is scoped to the checkbox input')
  assert.ok(checkboxCss.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(checkboxCss.includes('transition: none'))
  assert.ok(checkboxCss.includes('var(--wb-accent)') && checkboxCss.includes('var(--wb-surface)') && checkboxCss.includes('var(--wb-focus)'), 'checkbox uses semantic tokens')
  assert.equal(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(checkboxCss), false, 'checkbox CSS has no hardcoded colors')
  assert.equal(/\b(?:body|html)\b|:root/.test(checkboxCss), false, 'checkbox CSS never targets document roots')
  assert.equal(checkboxCss.includes('!important'), false)

  assert.deepEqual(Object.keys(ui).sort(), expectedRuntimeExports, 'real React SSR bundle exposes the complete stable export list')
  assert.deepEqual(Object.keys(stubUi).sort(), expectedRuntimeExports, 'stub bundle exposes the same facade')
  for (const name of [
    'SHARED_CSS', 'acquireSharedStyle', 'PageShell', 'PageHeader', 'PageBody',
    'Button', 'IconButton', 'Pressable', 'Segmented', 'SearchField', 'Input', 'TextArea', 'Checkbox',
    'Select', 'MenuButton', 'StatsStrip', 'NavRow', 'Dialog', 'ConfirmDialog', 'SideSheet',
    'Chip', 'Banner', 'EmptyState', 'Skeleton', 'SkeletonRows', 'InfoHelp',
  ]) {
    assert.ok(ui[name] !== undefined, `facade export ${name} stays available`)
  }
  assert.equal(typeof ui.Checkbox.render, 'function')
  assert.equal(typeof stubUi.Checkbox.render, 'function')
})
