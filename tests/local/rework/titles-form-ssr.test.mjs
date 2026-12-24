/**
 * SSR contract for the extracted TitlesForm:
 * the "改写所选标题" action only renders when the selected title exists and
 * the host AI execution adapter is ready.
 *
 * Offline only: esbuild in-memory bundle + react-dom/server, no browser.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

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
  'export function Modal(props) {',
  "  if (!props.open) return null",
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
  'export function Switch(props) { return h(DshSwitch, props) }',
  'function DshSwitch(props) { return h(\'input\', { type: \'checkbox\', checked: Boolean(props.checked), disabled: props.disabled, \'aria-label\': props.label, readOnly: true }) }',
].join('\n')

const primitivesStub = {
  name: 'titles-form-ssr-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'titles-form-ssr',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'titles-form-ssr' }, () => ({
      contents: primitivesSource,
      loader: 'js',
      resolveDir: repoRoot,
    }))
  },
}

async function loadModule(relativePath) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relativePath)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const { TitlesForm } = await loadModule('plugins/workbench-brand/src/client/studios/restored/titles/components/TitlesForm.tsx')
const { getStudioMethodConfig } = await loadModule('plugins/workbench-brand/src/client/studios/presets.ts')
const method = getStudioMethodConfig('titles')

const baseProps = {
  uid: 'titles-ssr',
  method,
  audience: '上班族',
  topic: '早八通勤穿搭',
  platform: '小红书',
  toneIntensity: 50,
  supplement: '',
  productRefId: '',
  personaRefId: '',
  goal: method.defaultGoal,
  count: '5',
  productOptions: [{ value: '', label: '不引用产品' }],
  personaOptions: [{ value: '', label: '不引用人设' }],
  countOptions: [{ value: '3', label: '3 条' }, { value: '5', label: '5 条' }, { value: '8', label: '8 条' }],
  detailsOpen: false,
  detailsId: 'titles-ssr-details',
  filledDetailCount: 0,
  productsCount: 0,
  personasCount: 0,
  persistAlert: null,
  runState: 'idle',
  runMessage: '',
  handoffState: 'idle',
  handoffAvailable: true,
  canHandoff: true,
  studioReady: false,
  primaryLabel: '生成爆款标题',
  primaryDisabled: false,
  primaryTitle: undefined,
  selectedId: 'title-1',
  onCompositionStart() {},
  onCompositionEnd() {},
  onToggleDetails() {},
  onAudienceChange() {},
  onTopicChange() {},
  onPlatformChange() {},
  onToneChange() {},
  onSupplementChange() {},
  onProductChange() {},
  onPersonaChange() {},
  onGoalChange() {},
  onCountChange() {},
  onApplyExample() {},
  onResetForm() {},
  onSubmit() {},
  onGenerateRewrite() {},
  onCancelRun() {},
  onHandoff() {},
}

function render(overrides = {}) {
  return renderToStaticMarkup(React.createElement(TitlesForm, { ...baseProps, ...overrides }))
}

test('rewrite-selected button is hidden while AI execution is not ready', () => {
  const notReady = render({ studioReady: false, selectedId: 'title-1' })
  assert.equal(notReady.includes('改写所选标题'), false)
  assert.ok(notReady.includes('data-titles-primary=""'))
  assert.ok(notReady.includes('生成爆款标题'))
})

test('rewrite-selected button renders only when ready and a title is selected', () => {
  const readyWithSelection = render({ studioReady: true, selectedId: 'title-1' })
  assert.ok(readyWithSelection.includes('改写所选标题'))
  assert.ok(readyWithSelection.includes('class="wb-btn wb-btn--ghost tl-btn"'))
  assert.ok(readyWithSelection.includes('data-titles-primary=""'))

  const readyWithoutSelection = render({ studioReady: true, selectedId: null })
  assert.equal(readyWithoutSelection.includes('改写所选标题'), false)

  const notReadyWithoutSelection = render({ studioReady: false, selectedId: null })
  assert.equal(notReadyWithoutSelection.includes('改写所选标题'), false)
})
