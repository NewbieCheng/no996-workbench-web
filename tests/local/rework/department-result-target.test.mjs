/**
 * 合规审核 / 商务提案 verified-result「指哪改」.
 *
 * Pure normalization, selection checks, draft boundaries, native-draft
 * orchestration and SSR with synthetic chat-dock/draft-writer stubs only.
 * No browser, network, model, real Host or user data is involved.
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
const DEPT = 'plugins/workbench-brand/src/client/studios/restored/department-studios/shared'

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
const stub = {
  name: 'department-target-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives', namespace: 'department-target-primitives',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'department-target-primitives' }, () => ({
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
    plugins: [stub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const targetDraft = await load(`${DEPT}/target-draft.ts`)
const handoff = await load(`${DEPT}/department-result-target-handoff.ts`)
const { DepartmentResultTargetField } = await load(`${DEPT}/DepartmentResultTargetField.tsx`)

const RESULT = '结论：当前稿件存在风险。\n\n建议：先核对绝对化用语，再由人工确认。'

function deps(overrides = {}) {
  const ops = []
  const calls = { open: [], writes: [], snapshots: 0 }
  const actions = {
    chatDock: {
      open(options) {
        ops.push('open')
        calls.open.push(options)
      },
      getSnapshot() {
        ops.push('snapshot')
        calls.snapshots += 1
        return { target: { kind: 'session', sessionId: 'session-verified' } }
      },
    },
    writeDraft(sessionId, text) {
      ops.push('write')
      calls.writes.push([sessionId, text])
      return true
    },
  }
  return {
    deps: {
      kind: 'legal-review',
      result: RESULT,
      sessionId: 'session-verified',
      busy: false,
      ...actions,
      ...overrides,
    },
    calls,
    ops,
  }
}

test('department result normalization preserves safe paragraphs and removes NUL', () => {
  assert.equal(
    targetDraft.normalizeDepartmentResultValue('\u0000 结论  \r\n\r\n\r\n建议\t \r\n'),
    '结论\n\n建议',
  )
  assert.equal(targetDraft.normalizeDepartmentResultValue(null), '')
  assert.equal(targetDraft.normalizeDepartmentResultValue(123), '')
  assert.deepEqual(
    targetDraft.normalizeDepartmentResultExcerpt('结论\n\n建议'),
    { text: '结论\n\n建议', truncated: false },
  )
})

test('department result excerpt bounds by Unicode code point and marks truncation', () => {
  const prefix = '⚖️'.repeat(4)
  const raw = `${prefix}${'核'.repeat(targetDraft.DEPARTMENT_RESULT_TARGET_EXCERPT_MAX)}`
  const out = targetDraft.normalizeDepartmentResultExcerpt(raw)
  assert.equal(out.truncated, true)
  assert.equal([...out.text].length, targetDraft.DEPARTMENT_RESULT_TARGET_EXCERPT_MAX + 1)
  assert.ok(out.text.startsWith('⚖️'))
  assert.ok(out.text.includes('核'))
  assert.ok(out.text.endsWith('…'))
  assert.equal(out.text.includes('\uFFFD'), false)
})

test('department result range reader accepts only valid forward offsets', () => {
  const readRange = targetDraft.readDepartmentResultRange
  assert.equal(readRange('abcdef', 1, 4), 'bcd')
  assert.equal(readRange('  abc  ', 0, 7), 'abc')
  assert.equal(readRange('abcdef', 4, 1), '')
  assert.equal(readRange('abcdef', -1, 2), '')
  assert.equal(readRange('abcdef', 0, 7), '')
  assert.equal(readRange('abcdef', 0, 0), '')
  assert.equal(readRange('abcdef', 1.5, 3), '')
  assert.equal(readRange(null, 0, 1), '')
})

test('department draft distinguishes legal and business boundaries plus selection scopes', () => {
  const legal = targetDraft.buildDepartmentResultTargetDraftText('legal-review', {
    excerpt: '建议：先核对绝对化用语', mode: 'selection',
  })
  assert.ok(legal.startsWith('〔指哪改｜合规审核 · AI 复核结果｜选段〕\n'))
  assert.ok(legal.includes('不改原稿、本地审核状态、填写草稿、历史记录或技能'))
  assert.ok(legal.includes('不自动重新审核、重新发送或改写其他内容'))
  assert.ok(legal.includes('原文：建议：先核对绝对化用语\n请只修改这里：'))
  const business = targetDraft.buildDepartmentResultTargetDraftText('business-brief', {
    excerpt: RESULT, mode: 'whole',
  })
  assert.ok(business.startsWith('〔指哪改｜商务提案 · 提案结果｜整条〕\n'))
  assert.ok(business.includes('不改填写草稿、历史记录或技能'))
  assert.ok(business.includes('不自动重新生成、重新发送或补写其他内容'))
  assert.ok(business.includes('原文：结论：当前稿件存在风险。\n\n建议'))
  const empty = targetDraft.buildDepartmentResultTargetDraftText('legal-review', { excerpt: ' \n', mode: 'whole' })
  assert.ok(empty.includes('原文：（无正文）'))
  assert.equal(targetDraft.departmentResultTargetTitle('legal-review'), '合规审核 · AI 复核结果')
  assert.equal(targetDraft.departmentResultTargetTitle('business-brief'), '商务提案 · 提案结果')
  assert.equal(targetDraft.isDepartmentPanelKind('legal-review'), true)
  assert.equal(targetDraft.isDepartmentPanelKind('other'), false)
})

test('selected legal result goes to its exact original session native draft only', async () => {
  const fixture = deps()
  const outcome = await handoff.handoffDepartmentResultTarget(fixture.deps, {
    excerpt: '建议：先核对绝对化用语', mode: 'selection',
  })
  assert.equal(outcome.ok, true)
  assert.match(outcome.message, /原会话原生输入框/)
  assert.match(outcome.message, /尚未发送/)
  assert.deepEqual(fixture.ops, ['open', 'snapshot', 'write'])
  assert.equal(fixture.calls.open.length, 1)
  assert.deepEqual(fixture.calls.open[0], {
    presentation: 'dock', target: 'session-verified', label: '合规审核 · AI 复核结果',
  })
  assert.equal(fixture.calls.writes.length, 1)
  const [sessionId, text] = fixture.calls.writes[0]
  assert.equal(sessionId, 'session-verified')
  assert.ok(text.startsWith('〔指哪改｜合规审核 · AI 复核结果｜选段〕\n'))
  assert.ok(text.includes('原文：建议：先核对绝对化用语\n请只修改这里：'))
  assert.ok(text.includes('不自动重新审核'))
  assert.equal(text.includes('当前稿件存在风险'), false, 'only the chosen excerpt crosses over')
  assert.equal(fixture.deps.result, RESULT, 'verified result is not rewritten')
})

test('whole business proposal goes to its trimmed exact session and preserves paragraphs', async () => {
  const fixture = deps({
    kind: 'business-brief',
    result: '合作摘要\n\n首步：确认渠道约束',
    sessionId: ' session-business ',
  })
  const ref = fixture.deps.chatDock
  fixture.deps.chatDock = {
    open: ref.open,
    getSnapshot: () => ({ target: { kind: 'session', sessionId: 'session-business' } }),
  }
  const outcome = await handoff.handoffDepartmentResultTarget(fixture.deps, {
    excerpt: '合作摘要\n\n首步：确认渠道约束', mode: 'whole',
  })
  assert.equal(outcome.ok, true)
  assert.deepEqual(fixture.calls.open[0], {
    presentation: 'dock', target: 'session-business', label: '商务提案 · 提案结果',
  })
  assert.deepEqual(fixture.calls.writes.map(([id]) => id), ['session-business'])
  const text = fixture.calls.writes[0][1]
  assert.ok(text.startsWith('〔指哪改｜商务提案 · 提案结果｜整条〕\n'))
  assert.ok(text.includes('原文：合作摘要\n\n首步：确认渠道约束\n请只修改这里：'))
})

test('busy, invalid kind, malformed target, missing session or missing host fail closed', async () => {
  const cases = [
    { override: { busy: true }, target: { excerpt: '建议', mode: 'selection' } },
    { override: { kind: 'video' }, target: { excerpt: '建议', mode: 'selection' } },
    { override: {}, target: null },
    { override: {}, target: { excerpt: '建议', mode: 'another' } },
    { override: {}, target: { excerpt: '   ', mode: 'selection' } },
    { override: { sessionId: '' }, target: { excerpt: '建议', mode: 'selection' } },
    { override: { chatDock: null }, target: { excerpt: '建议', mode: 'selection' } },
    { override: { writeDraft: undefined }, target: { excerpt: '建议', mode: 'selection' } },
  ]
  for (const item of cases) {
    const fixture = deps(item.override)
    const outcome = await handoff.handoffDepartmentResultTarget(fixture.deps, item.target)
    assert.equal(outcome.ok, false, JSON.stringify(item.target))
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixture.ops.length, 0)
  }
})

test('stale or empty results never open the chat or write a draft', async () => {
  for (const item of [
    { override: {}, target: { excerpt: '不存在的旧片段', mode: 'selection' } },
    { override: {}, target: { excerpt: '只有结论', mode: 'whole' } },
    { override: { result: '  \n ' }, target: { excerpt: '结论', mode: 'selection' } },
  ]) {
    const fixture = deps(item.override)
    const outcome = await handoff.handoffDepartmentResultTarget(fixture.deps, item.target)
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixture.ops.length, 0)
  }
})

test('opening failure, wrong session target or snapshot failure never writes the draft', async () => {
  for (const chatDock of [
    { open() { throw new Error('open failed') }, getSnapshot() { throw new Error('should not read') } },
    { open() {}, getSnapshot() { return { target: { kind: 'session', sessionId: 'other-session' } } } },
    { open() {}, getSnapshot() { return { target: null } } },
    { open() {}, getSnapshot() { throw new Error('snapshot failed') } },
  ]) {
    const fixture = deps({ chatDock })
    const outcome = await handoff.handoffDepartmentResultTarget(fixture.deps, {
      excerpt: '建议：先核对绝对化用语', mode: 'selection',
    })
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.equal(fixture.calls.writes.length, 0)
  }
})

test('native draft writer rejection or throw reports failure without claiming delivery', async () => {
  for (const writeDraft of [
    () => false,
    () => { throw new Error('synthetic writer failure') },
    () => 1,
  ]) {
    const fixture = deps({ writeDraft })
    const outcome = await handoff.handoffDepartmentResultTarget(fixture.deps, {
      excerpt: '建议：先核对绝对化用语', mode: 'selection',
    })
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /未接受这次修改说明/)
    assert.match(outcome.message, /尚未发送/)
    assert.deepEqual(fixture.ops, ['open', 'snapshot'])
  }
})

function renderField(overrides = {}) {
  return renderToStaticMarkup(React.createElement(DepartmentResultTargetField, {
    kind: 'legal-review', result: RESULT, targetDisabled: false, ...overrides,
  }))
}

test('SSR: verified result keeps original plain text and hides targeting without a host', () => {
  const html = renderField()
  assert.ok(html.includes('data-dept-result-target-field="legal-review"'))
  assert.ok(html.includes('class="dept-result-body"'))
  assert.ok(html.includes(RESULT))
  assert.equal(html.includes('data-dept-target-pick='), false)
  assert.equal(html.includes('data-dept-target-note='), false)
  assert.equal(html.includes('指哪改'), false)
})

test('SSR: targeting action shows its page-specific hint and disables for busy or empty result', () => {
  const handler = async () => ({ ok: true, message: 'ok' })
  for (const [kind, label, hint] of [
    ['legal-review', '指哪改：AI 复核结果', '不重新审核、不改原稿、不自动发送'],
    ['business-brief', '指哪改：提案结果', '不重新生成、不改草稿、不自动发送'],
  ]) {
    const html = renderField({ kind, onTarget: handler })
    const button = html.match(/<button\b[^>]*data-dept-target-pick=""[^>]*>/)?.[0] ?? ''
    assert.ok(button, kind)
    assert.equal(button.includes('disabled=""'), false, kind)
    assert.ok(button.includes(`aria-label="${label}"`), kind)
    assert.ok(html.includes(hint), kind)
    assert.ok(html.includes(RESULT))
    assert.equal(html.includes('data-dept-target-note='), false)
  }
  const busy = renderField({ onTarget: handler, targetDisabled: true })
  const busyButton = busy.match(/<button\b[^>]*data-dept-target-pick=""[^>]*>/)?.[0] ?? ''
  assert.ok(busyButton.includes('disabled=""'))
  const empty = renderField({ result: '', onTarget: handler })
  const emptyButton = empty.match(/<button\b[^>]*data-dept-target-pick=""[^>]*>/)?.[0] ?? ''
  assert.ok(emptyButton.includes('disabled=""'))
})

test('wiring: studio and session hook route target through the verified native-draft helper', () => {
  const studio = read('plugins/workbench-brand/src/client/studios/restored/DepartmentSkillStudio.tsx')
  assert.ok(studio.includes('DepartmentResultTargetField'))
  assert.ok(studio.includes('session.last?.sessionId && props.chatDock && props.writeDraft'))
  assert.ok(studio.includes('onTarget={canTargetResult ? session.targetResult : undefined}'))
  assert.ok(studio.includes('targetDisabled={session.busy}'))
  const hook = read(`${DEPT}/useDepartmentSession.ts`)
  assert.ok(hook.includes('handoffDepartmentResultTarget'))
  assert.ok(hook.includes('sessionId:last?.sessionId'))
  assert.ok(hook.includes('chatDock:props.chatDock'))
  assert.ok(hook.includes('writeDraft:props.writeDraft'))
  assert.ok(hook.includes('targetPending.current=true'))
  const orchestration = read(`${DEPT}/department-result-target-handoff.ts`)
  assert.equal(/nativeRpc|submitDepartmentRequest|submitStudioAction|fetch\(|window\.|document\./.test(orchestration), false)
  assert.equal(orchestration.includes('writeDraft(sessionId, draftText)'), true)
  const pure = read(`${DEPT}/target-draft.ts`)
  assert.doesNotMatch(pure, /from ['"]react|window\.|document\.|fetch\(/)
})
