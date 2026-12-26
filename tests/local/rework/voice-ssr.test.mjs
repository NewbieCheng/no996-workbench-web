/**
 * 配音工坊的纯 Node SSR 契约：共享控件已接入，草稿/试听禁用语义与
 * 无伪造音频边界保持不变。无浏览器、无网络、无真实模型或 Host。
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

const PAGE = 'plugins/workbench-brand/src/client/studios/restored/voice.tsx'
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
  name: 'voice-ssr-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'voice-ssr' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'voice-ssr' }, () => ({ contents: primitivesSource, loader: 'js', resolveDir: repoRoot }))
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

test('voice page keeps shared controls, draft fields and honest audio placeholders', () => {
  assert.equal(typeof page.RestoredVoiceStudio, 'function')
  const html = renderToStaticMarkup(
    React.createElement(page.RestoredVoiceStudio, { context: { spaceId: 'test-space' }, injectStyle: false }),
  )
  assert.ok(html.includes('data-studio-page="voice"'))
  assert.ok(html.includes('配音工坊'))
  assert.ok(html.includes('aria-label="配音文稿"'))
  assert.ok(html.includes('class="wb-textarea"'))
  assert.ok(html.includes('rv-ms-textarea'))
  assert.ok(html.includes('data-voice-primary=""'))
  assert.ok(html.includes('data-voice-handoff=""'))
  assert.ok(html.includes('data-voice-run-state="idle"'))
  assert.ok(html.includes('data-no-audio="true"'))
  assert.ok(html.includes('aria-label="试听（待接入音频合成）"'))
  assert.match(html, /<button[^>]*class="[^"]*\bwb-pressable rv-player-play\b[^"]*"[^>]*disabled=""/)
  assert.ok(html.includes('role="combobox"') && html.includes('wb-select'))
  assert.equal((html.match(/type="range"/g) ?? []).length, 3)
  assert.ok(html.includes('wb-checkbox') === false)
  assert.equal(/<(audio|video|img)\b/i.test(html), false)
  assert.equal(/(已生成音频|合成成功|试听成功)/.test(html), false)
})

test('voice source imports only the shared UI facade, not legacy control wrappers', () => {
  const source = read(PAGE)
  assert.ok(source.includes("from '../../../../../../shared/workbench-ui/client/ui.tsx'"))
  for (const token of ['RestoredSelect', 'RestoredTopbarButton', 'RestoredTopbarStatus']) {
    assert.equal(source.includes(token), false, `voice.tsx still references ${token}`)
  }
  assert.equal(/<button\b|<input\b|<textarea\b|<select\b/.test(source), false)
})
