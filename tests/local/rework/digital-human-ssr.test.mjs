/**
 * 数字人的纯 Node SSR 契约：共享控件已接入，肖像合规勾选、草稿字段与
 * 未接入能力的禁用说明保持诚实。无浏览器、无网络、无真实模型或 Host。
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

const PAGE = 'plugins/workbench-brand/src/client/studios/restored/digital-human.tsx'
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
  name: 'digital-human-ssr-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'digital-human-ssr' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'digital-human-ssr' }, () => ({ contents: primitivesSource, loader: 'js', resolveDir: repoRoot }))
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

test('digital-human page keeps shared controls, timeline and honest preview placeholders', () => {
  assert.equal(typeof page.RestoredDigitalHumanStudio, 'function')
  const html = renderToStaticMarkup(
    React.createElement(page.RestoredDigitalHumanStudio, { context: { spaceId: 'test-space' }, injectStyle: false }),
  )
  assert.ok(html.includes('data-studio-page="digital-human"'))
  assert.ok(html.includes('数字人'))
  assert.ok(html.includes('aria-label="第 1 段台词"'))
  assert.ok(html.includes('class="wb-textarea rdh-script-textareaField"'))
  assert.ok(html.includes('rdh-script-textarea'))
  assert.ok(html.includes('data-rdh-primary=""'))
  assert.ok(html.includes('data-rdh-handoff=""'))
  assert.ok(html.includes('data-rdh-run-state="idle"'))
  assert.ok(html.includes('data-authorized="false"'))
  assert.ok(html.includes('data-source-ready="false"'))
  assert.ok(html.includes('wb-checkbox__input'))
  assert.ok(html.includes('待授权'))
  assert.ok(html.includes('上传人物视频（待接入）'))
  assert.ok(html.includes('aria-label="增加口播段"'))
  assert.ok(html.includes('wb-icon-btn rdh-icon-btn'))
  assert.ok(html.includes('role="combobox"') && html.includes('wb-select'))
  assert.equal(/<(audio|video|img)\b/i.test(html), false)
  assert.equal(/(已生成视频|合成成功|上传成功)/.test(html), false)
})

test('digital-human source imports only the shared UI facade, not legacy control wrappers', () => {
  const source = read(PAGE)
  assert.ok(source.includes("from '../../../../../../shared/workbench-ui/client/ui.tsx'"))
  for (const token of ['RestoredSelect', 'RestoredTopbarButton', 'RestoredTopbarStatus']) {
    assert.equal(source.includes(token), false, `digital-human.tsx still references ${token}`)
  }
  assert.equal(/<button\b|<input\b|<textarea\b|<select\b/.test(source), false)
})
