/**
 * Controlled history reader: readable work/session labels are rendered without
 * exposing an internal session identifier as the visible title. Pure SSR, no
 * browser, storage, model, Host or network.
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
const readerPath = resolve(
  repoRoot,
  'plugins/workbench-brand/src/client/studios/restored/shared/history/reader.tsx',
)

const bundled = await build({
  entryPoints: [readerPath],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  jsx: 'automatic',
  loader: { '.css': 'text' },
  // The official primitives package resolves through its browser bundle in the
  // real Host; keep it external in this pure Node test and inject minimal stubs
  // below instead of loading any GUI or browser runtime.
  external: ['react', 'react/jsx-runtime', 'react-dom', 'lucide-react', '@deepseek-ai/*'],
  logLevel: 'silent',
})
const loaded = { exports: {} }
const tooltip = ({ children }) => React.createElement(React.Fragment, null, children)
const primitiveStub = new Proxy({ Tooltip: tooltip }, {
  get(target, key) {
    if (typeof key !== 'string') return undefined
    if (key in target) return target[key]
    return (props) => React.createElement('span', { 'data-test-primitive': key, ...props })
  },
})
const localRequire = (id) => id.startsWith('@deepseek-ai/') ? primitiveStub : require(id)
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(localRequire, loaded, loaded.exports)
const { HistoryReader } = loaded.exports

const entry = {
  id: 'h-1',
  pageId: 'wechat-article',
  projectId: 'p-1',
  title: '第一杯春茶',
  savedAt: 1_780_000_000_000,
  revision: 3,
  data: { title: '第一杯春茶' },
  source: { kind: 'ai', sessionId: 'private-session-42', turn: 2 },
}

test('history reader names the work and conversation without making session ID the label', () => {
  const html = renderToStaticMarkup(React.createElement(HistoryReader, {
    pageLabel: '公众号',
    entry,
    preview: [],
    onRestore() {},
    onDelete() {},
    onContinue() {},
  }))
  assert.match(html, /data-history-work-label="公众号 · 第一杯春茶"/)
  assert.match(html, /data-history-conversation="公众号 · 第一杯春茶 · 主对话"/)
  assert.match(html, /公众号 · 第一杯春茶 · 主对话 · 第 2 轮/)
  assert.ok(!html.includes('>private-session-42<'), 'internal session ID must not be visible text')
  assert.match(html, /继续对话/, 'existing action label stays stable for keyboard and tests')
  assert.match(html, /原始会话/, 'provenance keeps its existing heading')
})

test('manual entry without a session does not fabricate a conversation label', () => {
  const html = renderToStaticMarkup(React.createElement(HistoryReader, {
    pageLabel: '海报',
    entry: { ...entry, source: { kind: 'manual' } },
    preview: [],
    onRestore() {},
    onDelete() {},
  }))
  assert.ok(!html.includes('data-history-conversation='))
  assert.match(html, /data-history-work-label="海报 · 第一杯春茶"/)
  assert.ok(!html.includes('继续对话'))
})
