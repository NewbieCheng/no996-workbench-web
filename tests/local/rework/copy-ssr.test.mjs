/**
 * 爆款文案的纯 Node SSR 契约：共享控件已接入，草稿字段、文案复制入口与
 * 未连接执行时的诚实提示保持不变。无浏览器、无网络、无真实模型或 Host。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const PAGE = 'plugins/workbench-brand/src/client/studios/restored/copy-studio.tsx'
const iconNames = [
  'IconCheckOutlineRegular', 'IconChevronDownOutlineRegular', 'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular', 'IconCloseOutlineRegular', 'IconInfoOutlineRegular',
  'IconSearchOutlineRegular', 'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...iconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': props.checked, disabled: props.disabled, className: props.className }, props.label || '') }",
  "export function Modal(props) { return props.open ? h('div', null, props.children) : null }",
].join('\n')
const primitivesStub = {
  name: 'copy-ssr-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'copy-ssr' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'copy-ssr' }, () => ({ contents: primitivesSource, loader: 'js', resolveDir: repoRoot }))
  },
}

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'node20',
    jsx: 'automatic', loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const page = await loadModule(PAGE)

test('copy page keeps shared controls, draft fields and honest unavailable-AI feedback', () => {
  assert.equal(typeof page.RestoredCopyStudio, 'function')
  const html = renderToStaticMarkup(
    React.createElement(page.RestoredCopyStudio, { context: { spaceId: 'test-space' }, injectStyle: false }),
  )
  assert.ok(html.includes('data-studio-page="copy"'))
  assert.ok(html.includes('爆款文案'))
  assert.ok(html.includes('立即生成'))
  assert.ok(html.includes('wb-btn--primary'))
  assert.ok(html.includes('wb-btn'))
  assert.ok(html.includes('placeholder="例如：秋冬哑光陶瓷保温杯，主打早八通勤"'))
  assert.equal(html.includes('rv-input'), false)
  assert.ok(html.includes('wb-input'))
  assert.equal(html.includes('rv-textareaField'), false)
  assert.equal(html.includes('rv-textarea'), false)
  assert.ok(html.includes('wb-textarea'))
  assert.ok(html.includes('role="combobox"') && html.includes('wb-select'))
  assert.ok(html.includes('写作目标'))
  assert.ok(html.includes('关联产品'))
  assert.ok(html.includes('关联人设'))
  assert.ok(html.includes('data-copy-adapter-reason=""'))
  assert.ok(html.includes('当前宿主未提供 AI 执行入口'))
  assert.equal(html.includes('rv-outputPre'), false)
  assert.equal(/(生成成功|已生成文案|复制成功)/.test(html), false)
})

test('copy source imports only the shared UI facade, not legacy control wrappers', () => {
  const source = read(PAGE)
  assert.ok(source.includes("from '../../../../../../shared/workbench-ui/client/ui.tsx'"))
  for (const token of ['RestoredSelect', 'RestoredTopbarButton', 'RestoredTopbarStatus']) {
    assert.equal(source.includes(token), false, `copy-studio.tsx still references ${token}`)
  }
  assert.equal(/<button\b|<input\b|<textarea\b|<select\b/.test(source), false)
  assert.ok(source.includes("from './shared/restored.tsx'"))
})
