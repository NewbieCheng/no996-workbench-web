/**
 * 「AI 素材整理」textarea targeting for the extension page.
 *
 * Pure normalization, selection, draft and handoff orchestration plus SSR
 * wiring tests with synthetic actions only. No browser, capture plugin, host
 * storage, upload, network, publishing or model is used.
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
const EXT = 'plugins/workbench-brand/src/client/studios/restored/extension'

const primitivesIconNames = [
  'IconCheckOutlineRegular', 'IconChevronDownOutlineRegular', 'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular', 'IconCloseOutlineRegular', 'IconInfoOutlineRegular',
  'IconSearchOutlineRegular', 'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...primitivesIconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': props.checked, disabled: props.disabled, className: props.className, onClick: () => props.onChange && props.onChange(!props.checked) }, props.label || '') }",
  'export function Modal(props) {',
  "  if (!props.open) return null",
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
].join('\n')
const primitivesStub = {
  name: 'extension-target-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives', namespace: 'extension-target-primitives',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'extension-target-primitives' }, () => ({
      contents: primitivesSource, loader: 'js', resolveDir: repoRoot,
    }))
  },
}

async function load(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'node20',
    jsx: 'automatic', loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const targetDraft = await load(`${EXT}/target-draft.ts`)
const targetHandoff = await load(`${EXT}/target-handoff.ts`)
const { OrganizedTextTargetField } = await load(`${EXT}/views/OrganizedTextTargetField.tsx`)
const { MaterialsPanel } = await load(`${EXT}/views/MaterialsPanel.tsx`)

const noop = () => {}
const deps = (overrides = {}) => ({
  actions: {
    bringToConversation: async () => true,
    notify: noop,
  },
  context: { projectId: 'p1', spaceId: 's1' },
  text: '第一段\n\n第二段',
  running: false,
  pending: false,
  handoffBusy: false,
  ...overrides,
})

test('extension organized note normalization preserves safe paragraphs and removes NUL', () => {
  const raw = '\u0000 第一段  \r\n\r\n\r\n第二段\t \r\n  '
  assert.equal(
    targetDraft.normalizeExtensionOrganizedTargetValue(raw),
    '第一段\n\n第二段',
  )
  assert.equal(targetDraft.normalizeExtensionOrganizedTargetValue(null), '')
  assert.equal(targetDraft.normalizeExtensionOrganizedTargetValue(42), '')
  assert.deepEqual(
    targetDraft.normalizeExtensionOrganizedTargetExcerpt(raw),
    { text: '第一段\n\n第二段', truncated: false },
  )
})

test('extension organized note excerpt bounds by Unicode code point and marks truncation', () => {
  const emojiPrefix = '😀'.repeat(3)
  const raw = `${emojiPrefix}${'文'.repeat(targetDraft.EXTENSION_ORGANIZED_TARGET_EXCERPT_MAX)}`
  const excerpt = targetDraft.normalizeExtensionOrganizedTargetExcerpt(raw)
  assert.equal(excerpt.truncated, true)
  assert.equal([...excerpt.text].length, targetDraft.EXTENSION_ORGANIZED_TARGET_EXCERPT_MAX + 1)
  assert.ok(excerpt.text.startsWith(`${emojiPrefix}文`))
  assert.ok(excerpt.text.endsWith('…'))
  assert.equal(excerpt.text.includes('\uFFFD'), false)
})

test('extension organized selection reader accepts only a valid forward range', () => {
  const readSel = targetDraft.readExtensionOrganizedSelection
  assert.equal(readSel('abcdef', 1, 4), 'bcd')
  assert.equal(readSel('  abc  ', 0, 7), 'abc')
  assert.equal(readSel('abcdef', 4, 1), '')
  assert.equal(readSel('abcdef', -1, 2), '')
  assert.equal(readSel('abcdef', 0, 7), '')
  assert.equal(readSel('abcdef', 0, 0), '')
  assert.equal(readSel('abcdef', 1.5, 3), '')
  assert.equal(readSel('abcdef', NaN, 3), '')
})

test('extension organized target draft distinguishes selection from whole note and states boundaries', () => {
  const selected = targetDraft.buildExtensionOrganizedTargetDraftText({
    excerpt: '第二段', mode: 'selection',
  })
  assert.ok(selected.startsWith('〔指哪改｜采集与素材 · 素材库 · AI 素材整理｜选段〕\n'))
  assert.ok(selected.includes('不改已勾选素材引用、AI 运行状态或历史版本'))
  assert.ok(selected.includes('不自动采集、抓取、上传或发布'))
  assert.ok(selected.includes('原文：第二段\n请只修改这里：'))
  const whole = targetDraft.buildExtensionOrganizedTargetDraftText({
    excerpt: '第一段\n\n第二段', mode: 'whole',
  })
  assert.ok(whole.includes('｜整段〕'))
  assert.ok(whole.includes('原文：第一段\n\n第二段\n请只修改这里：'))
  const empty = targetDraft.buildExtensionOrganizedTargetDraftText({ excerpt: '  ', mode: 'selection' })
  assert.ok(empty.includes('原文：（无正文）'))
})

test('extension organized handoff sends only a rewrite hint with stable item identity and context', async () => {
  const calls = []
  const result = await targetHandoff.handoffExtensionOrganizedTarget(deps({
    actions: {
      bringToConversation: async (payload) => { calls.push(payload); return true },
      notify: (message, tone) => calls.push({ message, tone }),
    },
  }), { excerpt: '第二段', mode: 'selection' })
  assert.equal(result.ok, true)
  assert.match(result.message, /尚未发送/)
  assert.equal(calls.length, 2)
  const [payload, notification] = calls
  assert.equal(payload.kind, 'no996-studio-handoff')
  assert.equal(payload.pageId, 'extension')
  assert.equal(payload.methodId, 'extension-organized-target')
  assert.equal(payload.mode, 'rewrite')
  assert.equal(payload.targetItemId, 'extension-organized-text')
  assert.deepEqual(payload.selectedItemIds, ['extension-organized-text'])
  assert.deepEqual(payload.items, [{ id: 'extension-organized-text', text: 'AI 素材整理：第二段' }])
  assert.equal(payload.projectId, 'p1')
  assert.equal(payload.spaceId, 's1')
  assert.ok(payload.draftText.includes('｜选段〕'))
  assert.ok(payload.draftText.includes('原文：第二段'))
  assert.equal(notification.tone, 'success')
  assert.match(notification.message, /尚未发送/)
})

test('extension organized handoff carries the whole note when no selection was made', async () => {
  const payloads = []
  const result = await targetHandoff.handoffExtensionOrganizedTarget(deps({
    text: '整段整理笔记\n第二段',
    actions: { bringToConversation: async (payload) => { payloads.push(payload); return true } },
  }), { excerpt: '整段整理笔记\n第二段', mode: 'whole' })
  assert.equal(result.ok, true)
  assert.equal(payloads.length, 1)
  assert.equal(payloads[0].mode, 'rewrite')
  assert.ok(payloads[0].draftText.includes('｜整段〕'))
  assert.ok(payloads[0].draftText.includes('整段整理笔记\n第二段'))
  assert.deepEqual(payloads[0].selectedItemIds, ['extension-organized-text'])
})

test('running, pending or busy handoff refuses before calling the host', async () => {
  let called = 0
  const actions = { bringToConversation: async () => { called += 1; return true } }
  for (const busy of [{ running: true }, { pending: true }, { handoffBusy: true }]) {
    const result = await targetHandoff.handoffExtensionOrganizedTarget(deps({ actions, ...busy }), {
      excerpt: '第二段', mode: 'selection',
    })
    assert.equal(result.ok, false)
    assert.match(result.message, /保持不变/)
  }
  assert.equal(called, 0)
})

test('missing host, malformed targets, empty text and stale selections fail closed', async () => {
  let called = 0
  const recording = { bringToConversation: async () => { called += 1; return true } }
  const noHost = await targetHandoff.handoffExtensionOrganizedTarget(deps({ actions: {} }), {
    excerpt: '第二段', mode: 'selection',
  })
  assert.equal(noHost.ok, false)
  assert.match(noHost.message, /未提供原生对话入口/)
  const cases = [
    { target: null, override: {} },
    { target: { excerpt: '第二段', mode: 'other' }, override: {} },
    { target: { excerpt: ' \n ', mode: 'selection' }, override: {} },
    { target: { excerpt: '第二段', mode: 'selection' }, override: { text: '   ' } },
    { target: { excerpt: '旧段', mode: 'selection' }, override: {} },
    { target: { excerpt: '第一段', mode: 'whole' }, override: {} },
  ]
  for (const item of cases) {
    const result = await targetHandoff.handoffExtensionOrganizedTarget(
      deps({ actions: recording, ...item.override }),
      item.target,
    )
    assert.equal(result.ok, false)
    assert.match(result.message, /未带入|保持不变/)
  }
  assert.equal(called, 0)
})

test('host rejection or throwing reports failure and never notifies success', async () => {
  const tones = []
  const actions = {
    bringToConversation: async () => false,
    notify: (_message, tone) => tones.push(tone),
  }
  const rejected = await targetHandoff.handoffExtensionOrganizedTarget(deps({ actions }), {
    excerpt: '第二段', mode: 'selection',
  })
  assert.equal(rejected.ok, false)
  assert.match(rejected.message, /保持不变/)
  assert.deepEqual(tones, ['info'])

  const thrown = await targetHandoff.handoffExtensionOrganizedTarget(deps({
    actions: {
      bringToConversation: async () => { throw new Error('synthetic host failure') },
      notify: (_message, tone) => tones.push(tone),
    },
  }), { excerpt: '第二段', mode: 'selection' })
  assert.equal(thrown.ok, false)
  assert.equal(thrown.message.includes('synthetic'), false)
  assert.deepEqual(tones, ['info', 'info'])
})

function renderField(overrides = {}) {
  return renderToStaticMarkup(React.createElement(OrganizedTextTargetField, {
    value: '手写整理笔记', maxLength: 20000, targetDisabled: false,
    onValueChange: noop, ...overrides,
  }))
}

test('SSR: organized text field keeps original controlled textarea and hides targeting by default', () => {
  const html = renderField()
  assert.ok(html.includes('data-rext-organized-text=""'))
  assert.ok(html.includes('rows="4"'))
  assert.ok(html.includes('maxLength="20000"'))
  assert.ok(html.includes('aria-label="AI 素材整理文本"'))
  assert.ok(html.includes('手写整理笔记'))
  assert.equal(html.includes('data-rext-organized-target='), false)
  assert.equal(html.includes('data-rext-organized-target-note='), false)
})

test('SSR: organized target action appears with callback and disables for empty or busy note', () => {
  const html = renderField({ onTarget: async () => ({ ok: true, message: 'ok' }) })
  assert.ok(html.includes('data-rext-organized-text=""'))
  const button = html.match(/<button\b[^>]*data-rext-organized-target=""[^>]*>/)?.[0] ?? ''
  assert.ok(button)
  assert.equal(button.includes('disabled=""'), false)
  assert.ok(button.includes('aria-label="指哪改：AI 素材整理文本"'))
  assert.ok(html.includes('选区或整段可带入原生对话改写；不自动发送。'))
  const disabled = renderField({
    targetDisabled: true, onTarget: async () => ({ ok: true, message: 'ok' }),
  })
  const disabledButton = disabled.match(/<button\b[^>]*data-rext-organized-target=""[^>]*>/)?.[0] ?? ''
  assert.ok(disabledButton.includes('disabled=""'))
  const empty = renderField({
    value: '', onTarget: async () => ({ ok: true, message: 'ok' }),
  })
  const emptyButton = empty.match(/<button\b[^>]*data-rext-organized-target=""[^>]*>/)?.[0] ?? ''
  assert.ok(emptyButton.includes('disabled=""'))
})

function renderMaterials(overrides = {}) {
  const common = {
    uid: 'u', materialsNoteId: 'u-note', materials: { entries: [], invalidCount: 0, duplicateCount: 0 },
    entries: [], visibleEntries: [], selectedKeys: new Set(), selectedCount: 0,
    activeEntry: null, activeEntryIndex: -1, activeSelected: false, query: '', onlySelected: false,
    viewMode: 'grid', organizedText: '手写整理笔记', runState: 'idle', runMessage: '',
    handoffState: 'idle', handoffMessage: '', studioReady: false, executionReason: '未配置模型',
    onOrganizedTextChange: noop, onQueryChange: noop, onOnlySelectedChange: noop,
    onViewModeChange: noop, onToggleSelected: noop, onClearSelection: noop, onOpenDetail: noop,
    onCloseDetail: noop, onSwitchToCapture: noop, onOrganize: noop, onAbort: noop, onHandoff: noop,
    ...overrides,
  }
  return renderToStaticMarkup(React.createElement(MaterialsPanel, common))
}

test('SSR: MaterialsPanel with handler exposes organized targeting and existing handoff stays present', () => {
  const handler = async () => ({ ok: true, message: 'ok' })
  const without = renderMaterials()
  assert.equal(without.includes('data-rext-organized-target='), false)
  assert.ok(without.includes('data-rext-organized-text=""'))
  assert.ok(without.includes('data-rext-handoff='))
  const html = renderMaterials({ onOrganizedTarget: handler })
  const button = html.match(/<button\b[^>]*data-rext-organized-target=""[^>]*>/)?.[0] ?? ''
  assert.ok(button)
  assert.equal(button.includes('disabled=""'), false)
  assert.ok(html.includes('data-rext-handoff='))
  assert.ok(html.includes('AI 整理素材（仅文本）'))
  assert.ok(html.includes('仅带到 AI 对话'))
  assert.equal(/(已采集|采集成功|上传成功|发布成功)/.test(html), false)
})

test('SSR: MaterialsPanel disables organized targeting during organize or material handoff', () => {
  const handler = async () => ({ ok: true, message: 'ok' })
  for (const overrides of [
    { runState: 'running' },
    { runState: 'pending' },
    { handoffState: 'sending' },
  ]) {
    const html = renderMaterials({ onOrganizedTarget: handler, ...overrides })
    const button = html.match(/<button\b[^>]*data-rext-organized-target=""[^>]*>/)?.[0] ?? ''
    assert.ok(button.includes('disabled=""'), JSON.stringify(overrides))
  }
})

test('wiring: extension entry passes target only with host handoff and hook guards overlapping work', () => {
  const entry = read(`${EXT.replace('/extension', '')}/extension.tsx`)
  assert.ok(entry.includes('pageActions.handleOrganizedTarget'))
  assert.ok(entry.includes("typeof actions?.bringToConversation === 'function'"))
  const hook = read(`${EXT}/hooks/use-extension-actions.ts`)
  assert.ok(hook.includes('handoffExtensionOrganizedTarget'))
  assert.ok(hook.includes('targetBusyRef.current = true'))
  assert.ok(hook.includes('runBusyRef.current = true'))
  assert.ok(hook.includes("runState === 'pending'"))
  const pure = read(`${EXT}/target-draft.ts`)
  assert.doesNotMatch(pure, /from ['"]react|document\.|window\.|fetch\(/)
})
