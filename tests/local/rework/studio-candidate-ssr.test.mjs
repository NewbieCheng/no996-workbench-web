/**
 * SSR contract for the shared candidate review component. Real React render;
 * UI controls stubbed; no network, host or model calls.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const result = await build({
  entryPoints: [resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/shared/candidate/review.tsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  jsx: 'automatic',
  loader: { '.css': 'text' },
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
  plugins: [visualUiStub()],
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'silent',
})
const module = { exports: {} }
new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
const { StudioCandidateReview } = module.exports

const noop = () => {}
const items = [
  { id: 'ready', title: '改写候选', targetLabel: '第 2 条 · 改写目标', beforeText: '旧标题', afterText: '新标题', status: 'ready' },
  { id: 'conflict', title: '改写候选', targetLabel: '第 1 条 · 改写目标', beforeText: '旧标题一', afterText: '候选一', status: 'conflict', note: '目标标题在执行期间被手改' },
  { id: 'stale', title: '改写候选', targetLabel: '原改写目标已不存在', beforeText: '旧标题二', afterText: '候选二', status: 'stale' },
  { id: 'fresh', title: '新增候选', targetLabel: '新增标题候选', afterText: '全新标题', status: 'ready' },
]

test('candidate review renders compare rows, honest statuses and only valid actions', () => {
  const html = renderToStaticMarkup(React.createElement(StudioCandidateReview, {
    items, onApply: noop, onDiscard: noop, onApplyAll: noop, onDiscardAll: noop, onSaveAsNew: noop,
  }))
  for (const expected of [
    'AI 候选 · 4 条', '可应用', '目标已手改', '目标已不可用', '旧标题', '新标题',
    '原内容', '候选新内容', '新增候选', '采用可应用项（2）', '放弃全部候选', '另存为新条',
    '目标标题在执行期间被手改', 'data-studio-candidate-review',
  ]) {
    assert.ok(html.includes(expected), `review missing ${expected}`)
  }
  // Conflict/stale rows cannot be applied directly; they only expose save-as-new/discard.
  assert.match(html, /data-candidate-id="conflict"[\s\S]*?data-candidate-save-new="conflict"/)
  assert.match(html, /data-candidate-id="stale"[\s\S]*?data-candidate-save-new="stale"/)
  // All-prepared action is excluded from the template (not a real control here).
  assert.ok(!html.includes('data-studio-action-send'))
})

test('empty review renders nothing and single ready item hides bulk apply', () => {
  assert.equal(renderToStaticMarkup(React.createElement(StudioCandidateReview, {
    items: [], onApply: noop, onDiscard: noop, onApplyAll: noop, onDiscardAll: noop,
  })), '')
  const single = renderToStaticMarkup(React.createElement(StudioCandidateReview, {
    items: [items[0]], onApply: noop, onDiscard: noop, onApplyAll: noop,
  }))
  assert.ok(single.includes('采用'))
  assert.equal(single.includes('采用可应用项'), false)
  assert.equal(single.includes('另存为新条'), false)
  assert.equal(single.includes('放弃全部候选'), false)
})
