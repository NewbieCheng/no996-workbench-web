/**
 * P2T regression evidence for the explicit "按当前架构派工" flow.
 *
 * Pure tests import the real compiler/routing/page-entry modules directly.
 * Browser tests bundle and mount the real Stage3Home with synthetic RPC
 * responses and a synthetic `uiWorkspace.openSession`: no real DSH Host, no
 * model, no external network, no repository build artifacts required.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test, { after, before } from 'node:test'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'
import {
  DISPATCH_LIMITS,
  compileTeamDispatch,
  compileTeamDispatchInstruction,
  previewTeamDispatch,
  validateTeamDispatchInput,
} from '../../../plugins/workbench-brand/src/client/stage3/dispatchInstruction.ts'
import { resolveAgentEntry } from '../../../plugins/workbench-brand/src/client/stage3/agentRouting.ts'
import {
  BUSINESS_PAGE_EVENT,
  PAGE_ID_ALIASES,
  PAGE_TABS,
  businessPageLabel,
  normalizeBusinessPageId,
  openBusinessPage,
  relatedPagesForRole,
} from '../../../plugins/workbench-brand/src/client/stage3/boardEntries.ts'

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

function sectionLines(text, start, end) {
  const lines = text.split('\n')
  const from = lines.findIndex(line => line === start)
  const to = lines.findIndex((line, index) => index > from && line === end)
  assert.ok(from >= 0, `missing section ${start}`)
  assert.ok(to > from, `missing section ${end}`)
  return lines.slice(from + 1, to).filter(line => line.trim().length > 0)
}

/* -------------------------------------------------------------------------- */
/* 1. Pure compiler                                                            */
/* -------------------------------------------------------------------------- */

test('compileTeamDispatchInstruction emits context, checklist and only authorized non-isolated references', () => {
  const rawInstruction = [
    '为通勤杯写 3 条标题，突出轻便和防漏。',
    '草稿路径 C:\\Users\\alice\\Desktop\\brief.md 不要发给团队。',
    '临时接口 http://127.0.0.1:17257/local/v1/stage3/batch/preview 也不要出现。',
    '备份在 ~/.local/share/draft.json，file:///tmp/secret.txt，token=sk-abcdefghijklmnopqrstuvwxyz123456。',
  ].join('\n')
  const input = {
    instruction: rawInstruction,
    architecture: 'delivery',
    project: '通勤杯新品',
    pageId: 'product-position',
    pageLabel: '产品定位',
    action: '生成定位草案',
    templateName: '电商上新',
    roleName: '文案专员',
    references: [
      { label: '商品资料', detail: '容量 450ml，重量 280g', authorized: true },
    ],
    deliverables: ['3 条标题', '封面文案'],
    acceptance: ['每条不超过 20 字', '不使用绝对化用语'],
  }
  const text = compileTeamDispatchInstruction(input)
  assert.equal(typeof text, 'string')
  assert.equal(text, compileTeamDispatchInstruction(input), 'compiler is pure and deterministic')

  // Architecture, roles and dependency order.
  assert.ok(text.includes('完整交付（delivery）'))
  assert.ok(text.includes('先策划，再撰写文案和产品图文字方案，最后独立审核'))
  for (const step of ['planner', 'text', 'image', 'review']) assert.ok(text.includes(`（${step}）`), `missing step ${step}`)
  assert.ok(text.includes('1. 策划专员（planner）'))
  assert.ok(text.includes('（可先行）'))
  assert.ok(text.includes('2. 文案专员（text）'))
  assert.ok(text.includes('（前置：策划专员）'))
  assert.ok(text.includes('4. 独立审核（review）'))
  assert.ok(text.includes('（前置：文案专员、视觉专员）'))

  // Context and instruction.
  assert.ok(text.includes('收件人：团队主管'))
  assert.ok(text.includes('- 项目：通勤杯新品'))
  assert.ok(text.includes('- 页面：产品定位'))
  assert.ok(text.includes('- 页面标识：product-hub'))
  assert.ok(text.includes('- 动作：生成定位草案'))
  assert.ok(text.includes('- 模板参考：电商上新（仅作背景，不改变收件人）'))
  assert.ok(text.includes('- 岗位参考：文案专员（仅作背景参考，不改变收件人；收件人始终是团队主管）'))
  assert.ok(text.includes('为通勤杯写 3 条标题，突出轻便和防漏。'))

  // Deliverables, acceptance and authorized references.
  assert.deepEqual(sectionLines(text, '四、交付物', '五、验收清单'), ['1. 3 条标题', '2. 封面文案'])
  assert.deepEqual(sectionLines(text, '五、验收清单', '六、授权参考资料'), ['- [ ] 每条不超过 20 字', '- [ ] 不使用绝对化用语'])
  // The references section is the last section, so read it directly.
  const refLines = text.slice(text.indexOf('六、授权参考资料')).split('\n').slice(1).filter(Boolean)
  assert.deepEqual(refLines, ['1. 「商品资料」：容量 450ml，重量 280g'])

  // Local paths, loopback endpoints and secret-like tokens are stripped.
  for (const leaked of ['C:\\Users', 'alice', 'Desktop\\brief.md', '127.0.0.1', '17257', '/local/v1', '~/.local', 'file:///tmp', 'secret.txt', 'sk-abcdefghijklmnopqrstuvwxyz123456']) {
    assert.ok(!text.includes(leaked), `leaked ${leaked}`)
  }
  assert.ok(text.includes('[已省略本地路径]'))
  assert.ok(text.includes('[已省略敏感信息]'))
  assert.ok(!text.includes('\u0000'))
})

test('compiler rejects missing instruction and unauthorized/isolated reference selections', () => {
  assert.deepEqual(validateTeamDispatchInput({ instruction: '   ', architecture: 'quick' }), ['请填写工作指令。'])
  assert.throws(
    () => compileTeamDispatchInstruction({ instruction: ' \n\t ', architecture: 'quick' }),
    error => error instanceof Error && error.message.includes('请填写工作指令。'),
  )
  assert.throws(
    () => compileTeamDispatchInstruction({
      instruction: '写标题', architecture: 'quick',
      references: [{ label: '内部价目表', detail: '成本 10 元', authorized: false }],
    }),
    error => error instanceof Error && error.message.includes('尚未授权'),
  )
  assert.throws(
    () => compileTeamDispatchInstruction({
      instruction: '写标题', architecture: 'quick',
      references: [{ label: '客户名单', detail: '仅主管可见', authorized: true, isolated: true }],
    }),
    error => error instanceof Error && error.message.includes('需要隔离'),
  )
  const issues = validateTeamDispatchInput({
    instruction: '写标题', architecture: 'parallel',
    references: [{ label: '未授权', authorized: false }, { label: '隔离资料', authorized: true, isolated: true }],
  })
  assert.ok(issues.some(issue => issue.includes('尚未授权')))
  assert.ok(issues.some(issue => issue.includes('需要隔离')))

  // Length and list limits are enforced, not silently truncated for dispatch.
  assert.ok(validateTeamDispatchInput({ instruction: 'a'.repeat(DISPATCH_LIMITS.instruction + 1), architecture: 'quick' }).length > 0)
  assert.ok(validateTeamDispatchInput({
    instruction: '写标题', architecture: 'quick',
    deliverables: Array.from({ length: DISPATCH_LIMITS.deliverables + 1 }, (_, index) => `交付 ${index}`),
  }).some(issue => issue.includes('交付物最多')))

  // Lenient preview never throws and only previews authorized references.
  const preview = previewTeamDispatch({
    instruction: '', architecture: 'parallel',
    references: [
      { label: '公开商品资料', detail: '容量 450ml', authorized: true },
      { label: '未授权资料', authorized: false },
    ],
  })
  assert.ok(preview.text.includes('（尚未填写工作指令）'))
  assert.ok(preview.text.includes('「公开商品资料」：容量 450ml'))
  assert.ok(!preview.text.includes('未授权资料'))
  assert.equal(preview.usedDefaultDeliverables, true)
  assert.equal(preview.usedDefaultAcceptance, true)
})

test('architecture defaults keep quick/parallel/delivery tasks unique and non-duplicated', () => {
  const expected = { quick: 1, parallel: 2, delivery: 4 }
  for (const [architecture, count] of Object.entries(expected)) {
    const compiled = compileTeamDispatch({ instruction: `执行 ${architecture} 任务`, architecture })
    assert.doesNotMatch(compiled.text, /实际图片附件|图片成果须核对|生成并提交实际图片|codex_image_generate|openfilm-video-editing/)
    if (architecture === 'quick') assert.match(compiled.text, /文本创作/)
    else assert.match(compiled.text, /产品图文字方案/)
    const deliverables = sectionLines(compiled.text, '四、交付物', '五、验收清单')
    assert.equal(deliverables.length, count, `${architecture} deliverable count`)
    assert.equal(new Set(deliverables).size, count, `${architecture} deliverables must not duplicate`)
    deliverables.forEach((line, index) => assert.ok(line.startsWith(`${index + 1}. `)))
    const acceptance = sectionLines(compiled.text, '五、验收清单', '六、授权参考资料')
    assert.equal(new Set(acceptance).size, acceptance.length, `${architecture} acceptance checklist must not duplicate`)
    assert.equal(compiled.text.split(`执行 ${architecture} 任务`).length - 1, 1, 'instruction appears once')
    assert.equal(compiled.usedDefaultDeliverables, true)
    assert.equal(compiled.usedDefaultAcceptance, true)
  }
  const delivery = compileTeamDispatch({ instruction: '新品发布：海报与视频剪辑的文字策划', architecture: 'delivery' })
  assert.doesNotMatch(delivery.text, /codex_image_generate|openfilm-video-editing|实际图片附件/)
  assert.ok(delivery.text.includes('独立审核须逐项列出通过项与返工项'))
})

/* -------------------------------------------------------------------------- */
/* 2. Pure recipient resolution                                                */
/* -------------------------------------------------------------------------- */

test('resolveAgentEntry returns only truthful root/member targets and never falls back to root', () => {
  const roles = [
    { id: 'lead', name: '团队主管', lead: true },
    { id: 'good', name: '文案专员' },
    { id: 'once', name: '一次成员' },
    { id: 'unknown-mode', name: '未知模式成员' },
    { id: 'ended', name: '已结束成员' },
    { id: 'gone', name: '消失成员' },
    { id: 'cross-member', name: '跨根成员' },
    { id: 'cross-binding', name: '跨根绑定' },
    { id: 'unbound', name: '预览岗位' },
    { id: 'preview-bound', name: '预览绑定岗位' },
    { id: 'stale', name: '过期成员' },
  ]
  const bound = {
    lead: { id: 'root-1', label: '主会话', mode: 'continuable' },
    good: { id: 'child-good', name: '文案专员', mode: 'continuable', agentPreset: 'no996-text' },
    once: { id: 'child-once', name: '一次成员', mode: 'one-shot' },
    'unknown-mode': { id: 'child-unknown', name: '未知模式成员' },
    ended: { id: 'child-ended', name: '已结束成员', mode: 'continuable', status: 'ended' },
    gone: { id: 'child-gone', name: '消失成员', mode: 'continuable' },
    'cross-member': { id: 'child-cross', name: '跨根成员', mode: 'continuable', parentSessionId: 'root-other' },
    'cross-binding': { id: 'child-cross-binding', name: '跨根绑定', mode: 'continuable' },
    'preview-bound': { id: 'child-preview-bound', name: '预览绑定岗位', mode: 'continuable' },
    stale: { id: 'child-stale', name: '过期成员', mode: 'continuable' },
  }
  const visible = ['child-good', 'child-once', 'child-unknown', 'child-ended', 'child-cross', 'child-cross-binding', 'child-preview-bound', 'child-stale']
  const options = { visibleMemberIds: visible }
  const noFallback = (result, expectedReason) => {
    assert.ok(result, 'entry exists')
    assert.equal(result.sessionTarget, null, `${result.role.id} must not expose a target`)
    assert.notEqual(result.sessionTarget, 'root-1')
    assert.equal(result.isRootTarget, false)
    assert.equal(result.isContinuable, false)
    assert.equal(result.recipientLabel, null)
    assert.equal(result.reason, expectedReason)
    assert.ok(result.unavailableReason && result.unavailableReason.length > 0)
  }

  // Lead maps to the current root and is explicitly labelled as the team lead.
  const lead = resolveAgentEntry('lead', roles, bound, 'root-1', options)
  assert.equal(lead.sessionTarget, 'root-1')
  assert.equal(lead.isLead, true)
  assert.equal(lead.isRootTarget, true)
  assert.equal(lead.isContinuable, false)
  assert.equal(lead.recipientLabel, '团队主管')
  assert.equal(lead.reason, null)
  assert.equal(lead.unavailableReason, null)
  assert.equal(lead.agentId, 'root-1')

  // A visible, bound, same-root continuable member is the only direct child target.
  const good = resolveAgentEntry('good', roles, bound, 'root-1', options)
  assert.deepEqual(good.sessionTarget, { parentSessionId: 'root-1', childSessionId: 'child-good', mode: 'continuable' })
  assert.equal(good.isLead, false)
  assert.equal(good.isContinuable, true)
  assert.equal(good.isRootTarget, false)
  assert.equal(good.recipientLabel, '文案专员')
  assert.equal(good.reason, null)

  noFallback(resolveAgentEntry('once', roles, bound, 'root-1', options), 'non-continuable')
  assert.equal(resolveAgentEntry('once', roles, bound, 'root-1', options).unavailableReason, '该成员不可续聊，请由主管处理')
  noFallback(resolveAgentEntry('unknown-mode', roles, bound, 'root-1', options), 'non-continuable')
  noFallback(resolveAgentEntry('ended', roles, bound, 'root-1', options), 'vanished')
  noFallback(resolveAgentEntry('gone', roles, bound, 'root-1', options), 'vanished')
  noFallback(resolveAgentEntry('stale', roles, bound, 'root-1', { ...options, staleMemberIds: ['child-stale'] }), 'vanished')
  noFallback(resolveAgentEntry('unbound', roles, bound, 'root-1', options), 'unbound')
  noFallback(resolveAgentEntry('unbound', roles, bound, 'root-1', { ...options, preview: true }), 'preview')
  noFallback(resolveAgentEntry('preview-bound', roles, bound, 'root-1', { ...options, preview: true }), 'preview')
  noFallback(resolveAgentEntry('cross-member', roles, bound, 'root-1', options), 'cross-root')
  noFallback(resolveAgentEntry('cross-binding', roles, bound, 'root-1', { ...options, boundRootSessionId: 'root-other' }), 'cross-root')
  noFallback(resolveAgentEntry('lead', roles, bound, '', options), 'root-unavailable')
  noFallback(resolveAgentEntry('good', roles, bound, '', options), 'root-unavailable')
  assert.equal(resolveAgentEntry('does-not-exist', roles, bound, 'root-1', options), null)
})

/* -------------------------------------------------------------------------- */
/* 3. Pure business page alias normalization                                   */
/* -------------------------------------------------------------------------- */

test('board entries normalize legacy ids to canonical Studio ids before any event or hook', () => {
  assert.deepEqual(PAGE_ID_ALIASES, { 'product-position': 'product-hub', position: 'product-hub', 'template-posters': 'posters' })
  const canonical = ['product-hub', 'product-images', 'posters', 'poster-remake', 'detail-page', 'titles', 'video-script', 'live-script', 'xiaohongshu', 'wechat-article', 'moments', 'voice', 'digital-human']
  for (const id of canonical) assert.ok(Object.hasOwn(PAGE_TABS, id), `missing canonical page ${id}`)
  for (const stale of ['product-position', 'template-posters']) {
    assert.equal(Object.hasOwn(PAGE_TABS, stale), false, `${stale} must not stay in PAGE_TABS`)
    assert.equal(normalizeBusinessPageId(stale), PAGE_ID_ALIASES[stale])
    assert.equal(businessPageLabel(stale), PAGE_TABS[PAGE_ID_ALIASES[stale]])
  }
  assert.equal(normalizeBusinessPageId(' position '), 'product-hub')
  assert.equal(normalizeBusinessPageId('unknown-page'), 'unknown-page')
  assert.equal(businessPageLabel('position'), '产品中心')
  assert.equal(businessPageLabel('posters'), '模板海报')

  // Role recommendations already carry canonical ids and matching labels.
  const posterRole = { id: 'poster-design', name: '海报设计', duty: '制作主视觉海报' }
  const planRole = { id: 'product-planning', name: '产品策划', duty: '产品定位与卖点研究' }
  const posterPages = relatedPagesForRole(posterRole)
  const planPages = relatedPagesForRole(planRole)
  assert.ok(posterPages.some(page => page.pageId === 'posters'))
  assert.ok(!posterPages.some(page => page.pageId === 'template-posters'))
  assert.ok(planPages.some(page => page.pageId === 'product-hub'))
  assert.ok(!planPages.some(page => page.pageId === 'product-position'))
  for (const pages of [posterPages, planPages]) {
    assert.ok(pages.length <= 4)
    assert.equal(new Set(pages.map(page => page.pageId)).size, pages.length)
    for (const page of pages) {
      assert.ok(Object.hasOwn(PAGE_TABS, page.pageId))
      assert.equal(page.label, PAGE_TABS[page.pageId])
    }
  }

  const originalWindow = globalThis.window
  try {
    const dispatched = []
    const hooked = []
    let listener = null
    const fakeWindow = {
      CustomEvent: class FakeCustomEvent {
        constructor(type, init = {}) { this.type = type; this.detail = init.detail; this.cancelable = Boolean(init.cancelable); this.defaultPrevented = false }
        preventDefault() { if (this.cancelable) this.defaultPrevented = true }
      },
      dispatchEvent(event) {
        dispatched.push(event)
        if (listener) listener(event)
        return !event.defaultPrevented
      },
    }
    globalThis.window = fakeWindow
    const context = { roleId: 'copywriter', templateId: 'ecommerce-launch', source: 'node' }
    // No listener: event is observed but unhandled; the optional hook is tried with canonical detail.
    assert.equal(openBusinessPage('product-position', context), false)
    assert.equal(dispatched.length, 1)
    assert.equal(dispatched[0].type, BUSINESS_PAGE_EVENT)
    assert.deepEqual(dispatched[0].detail, { pageId: 'product-hub', ...context })
    fakeWindow.__no996OpenBusinessPage = (detail) => { hooked.push(detail); return true }
    assert.equal(openBusinessPage('template-posters', context), true)
    assert.deepEqual(hooked, [{ pageId: 'posters', ...context }])

    // The real Studio event listener accepts canonical ids from board entries and prevents default.
    listener = (event) => { if (event.detail.pageId === 'product-hub') event.preventDefault() }
    assert.equal(openBusinessPage('product-position', context), true)
    assert.equal(dispatched.at(-1).detail.pageId, 'product-hub')
    listener = null
  } finally {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }
})

/* -------------------------------------------------------------------------- */
/* 4. Real Stage3Home browser interaction (synthetic RPC + uiWorkspace)        */
/* -------------------------------------------------------------------------- */

let browser
let bundleCode
let setupError

const HARNESS_ENTRY = `
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { Stage3Home } from './plugins/workbench-brand/src/client/stage3/Stage3Home.tsx'
import stage3Css from './plugins/workbench-brand/src/client/stage3/stage3.css'

const style = document.createElement('style')
style.textContent = stage3Css
document.head.appendChild(style)

window.__mountDispatchHome = (options = {}) => {
  window.__openTargets = []
  const host = document.getElementById('home')
  const root = createRoot(host)
  window.__homeRoot = root
  const props = {
    spaceId: 'browser-space',
    openConversation: () => { window.__openTargets.push('openConversation') },
    openPlugins: () => {},
    uiWorkspace: { openSession: (target) => { window.__openTargets.push(target) } },
  }
  if (options.dispatchContext) props.dispatchContext = options.dispatchContext
  root.render(React.createElement(Stage3Home, props))
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error('Chrome not found at ' + CHROME_PATH)
      return
    }
    const result = await build({
      stdin: { contents: HARNESS_ENTRY, resolveDir: process.cwd(), loader: 'tsx', sourcefile: 'studio-team-dispatch-harness.tsx' },
      bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', jsx: 'automatic',
      loader: { '.css': 'text', '.webp': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    })
    bundleCode = result.outputFiles[0].text
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  await browser?.close()
})

const QUICK_MOUNT_CONTEXT = {
  project: '通勤杯新品',
  pageId: 'product-position',
  pageLabel: '产品定位',
  action: '写标题',
  templateName: '电商上新',
  roleName: '文案专员',
  references: [
    { label: '商品资料', detail: '容量 450ml', authorized: true },
    { label: '内部成本', detail: '成本 12 元', authorized: false },
    { label: '隔离客单', detail: '仅主管可见', authorized: true, isolated: true },
  ],
}

function createMockState(options = {}) {
  return {
    rootId: 'lead-id',
    newRootId: 'lead-new',
    projection: { agentPreset: 'no996-team-lead', enabled: true, tasks: [], members: [], ...(options.projection || {}) },
    batchCalls: [],
    rpcCalls: [],
    errors: [],
    batchMode: 'ok',
    holdConfirm: false,
    releaseConfirm: null,
  }
}

const planDigest = 'c'.repeat(64)
function assertBatchCalls(state, plan, instruction, confirmed = true) {
  const rows = buildStudioBatchTemplate(plan, {
    topic: instruction, draftText: instruction,
    criteria: '核对表达是否清楚、是否夸大事实；只给出审核意见，不改写原文。',
  })
  const body = { rows, leadSessionId: state.rootId }
  const expected = [{ method: 'POST', path: '/local/v1/stage3/batch/preview', body }]
  if (confirmed) {
    const clientMutationId = state.batchCalls[1]?.body.clientMutationId
    assert.match(clientMutationId, /\S/)
    expected.push({ method: 'POST', path: '/local/v1/stage3/batch/confirm', body: { ...body, planDigest, clientMutationId } })
  }
  assert.deepEqual(state.batchCalls, expected)
}

function labelForStep(name) {
  return { creator: '文本创作', planner: '策划专员', text: '文案专员', image: '视觉专员', review: '独立审核' }[name] || name
}

function presetForStep(name) {
  if (name === 'review') return 'no996-review'
  return 'no996-text'
}

function acceptedProjection(body) {
  const names = body.rows.map(row => row.rowId)
  return {
    agentPreset: 'no996-team-lead',
    enabled: true,
    tasks: names.map((name, index) => ({ id: 'task-' + (index + 1), revision: 1, subject: labelForStep(name), status: 'pending', ownerId: 'child-' + name })),
    members: names.map(name => ({ id: 'child-' + name, name, label: labelForStep(name), mode: 'continuable', agentPreset: presetForStep(name) })),
  }
}

async function installMock(page, state) {
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.href === 'http://127.0.0.1/') {
      return route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><style></style><main id="home" style="height:100vh;container:no996-stage / inline-size"></main></body></html>',
      })
    }
    if (url.origin !== 'http://127.0.0.1') return route.abort()
    if (url.pathname === '/local/v1/stage3/batch/preview' || url.pathname === '/local/v1/stage3/batch/confirm') {
      const body = request.postDataJSON()
      state.batchCalls.push({ method: request.method(), path: url.pathname, body })
      if (url.pathname.endsWith('/preview')) {
        const valid = state.batchMode !== 'blocked'
        const issues = valid ? [] : [{ code: 'TEST_BLOCKED', message: '预览未通过，缺少审核能力。' }]
        return route.fulfill({ json: { ok: true, data: { valid, planDigest, issues } } })
      }
      if (state.holdConfirm) {
        await new Promise(resolve => { state.releaseConfirm = resolve })
        state.holdConfirm = false
      }
      if (state.batchMode === '409') {
        return route.fulfill({ status: 409, json: { ok: false, error: { message: '工作群已有内容或正在启动，请刷新查看，勿重复执行。' } } })
      }
      const next = acceptedProjection(body)
      state.projection = next
      const rows = body.rows.map(({ rowId, actionId }, index) => ({
        rowId, actionId, memberId: next.members[index].id, taskId: next.tasks[index].id,
      }))
      if (state.batchMode === 'invalid') delete rows[0].taskId
      return route.fulfill({
        json: {
          ok: true,
          data: {
            status: 'accepted', rootSessionId: body.leadSessionId, rows,
            planDigest: body.planDigest, clientMutationId: body.clientMutationId,
          },
        },
      })
    }
    if (url.pathname.startsWith('/api/')) {
      const { rpcId, method, payload } = request.postDataJSON()
      const args = payload?.args ?? {}
      state.rpcCalls.push({ method, args })
      let value = null
      if (method === 'session/create') {
        value = { sessionId: state.newRootId, agentPreset: args.request?.agentPreset }
      } else if (method === 'session/projections') {
        const sessionId = args.request?.sessionId
        if (sessionId === state.rootId) {
          value = {
            values: {
              agentPreset: state.projection.agentPreset,
              agentTeam: { enabled: state.projection.enabled, tasks: state.projection.tasks },
              subagentCatalog: state.projection.members,
            },
          }
        } else {
          value = { values: { agentPreset: 'no996-text' } }
        }
      } else if (method === 'agentTeams/setEnabled') {
        if (args.agentId === state.rootId) state.projection.enabled = args.enabled !== false
        value = true
      }
      return route.fulfill({ json: { type: 'server-response', rpcId, result: { ok: true, value } } })
    }
    return route.abort()
  })
}

async function openApp(t, options = {}) {
  if (setupError) {
    t.skip(`browser harness unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 1360, height: 940 } })
  const page = await context.newPage()
  const state = createMockState(options)
  page.on('pageerror', error => state.errors.push(String(error)))
  await installMock(page, state)
  await page.goto('http://127.0.0.1/')
  await page.evaluate(({ plan }) => {
    localStorage.clear()
    localStorage.setItem('no996:team:root:browser-space', 'lead-id')
    if (plan) localStorage.setItem('no996:team:root:browser-space:default', plan)
  }, { plan: options.plan || null })
  await page.addScriptTag({ content: bundleCode })
  await page.evaluate(mountOptions => window.__mountDispatchHome(mountOptions), options.mount || {})
  await page.locator('[data-stage3-mode-tab]').first().waitFor()
  await page.locator('[data-stage3-team-state="ready"]').waitFor()
  return { context, page, state }
}

async function waitUntil(predicate, timeout = 5000) {
  const started = Date.now()
  while (!predicate()) {
    if (Date.now() - started > timeout) throw new Error('waitUntil timed out')
    await new Promise(resolve => setTimeout(resolve, 10))
  }
}

async function switchMode(page, id, labelPattern) {
  if (id === 'team') {
    await page.locator('[data-stage3-more-trigger]').click()
    await page.locator('[data-stage3-mode-tab="team"]').click()
  } else {
    await page.locator('[data-stage3-mode-tab]').first().click()
    await page.getByRole('menuitemradio', { name: labelPattern }).click()
  }
  await page.waitForFunction(expected => document.querySelector('[data-stage3-root]')?.getAttribute('data-stage3-mode') === expected, id)
}

async function openDispatch(page) {
  await page.locator('[data-stage3-more-trigger]').click()
  await page.locator('[data-stage3-dispatch-open="more"]').click()
  await page.locator('[data-stage3-dispatch-dialog]').waitFor()
}

test('dispatch dialog opens without RPC, previews and confirms exactly once, and shows only real receipts', async (t) => {
  const session = await openApp(t, { plan: 'quick', mount: { dispatchContext: QUICK_MOUNT_CONTEXT } })
  if (!session) return
  const { context, page, state } = session
  try {
    // Root recipient truth is visible before dispatch and inside the dialog.
    const footerRecipient = page.locator('[data-stage3-composer-recipient]')
    await footerRecipient.waitFor()
    assert.equal(await footerRecipient.getAttribute('data-stage3-composer-recipient'), 'lead')
    assert.match(await footerRecipient.innerText(), /将发给：团队主管/)

    await openDispatch(page)
    const dialog = page.locator('[data-stage3-dispatch-dialog]')
    assert.equal(state.batchCalls.length, 0, 'opening the dialog must not preview or confirm a batch')
    assert.equal(state.rpcCalls.filter(call => call.method === 'session/create').length, 0)
    const recipientText = await page.locator('[data-stage3-dispatch-recipient]').innerText()
    assert.match(recipientText, /将发给：团队主管/)
    assert.match(recipientText, /当前架构：快速创作/)
    assert.match(recipientText, /类型：文本创作/)

    const confirm = page.locator('[data-stage3-dispatch-confirm]')
    assert.equal(await confirm.isDisabled(), true, 'empty instruction cannot be confirmed')
    await page.locator('[data-stage3-dispatch-instruction]').fill('为通勤杯写 3 条标题')
    // Context fields are prefilled from dispatchContext and editable.
    assert.equal(await page.locator('[data-stage3-dispatch-project]').inputValue(), '通勤杯新品')
    assert.equal(await page.locator('[data-stage3-dispatch-page]').inputValue(), '产品定位')
    assert.equal(await page.locator('[data-stage3-dispatch-action]').inputValue(), '写标题')
    assert.equal(await page.locator('[data-stage3-dispatch-reference="0"]').isChecked(), true)
    assert.equal(await page.locator('[data-stage3-dispatch-reference="1"]').isDisabled(), true)
    assert.equal(await page.locator('[data-stage3-dispatch-reference="1"]').isChecked(), false)
    assert.equal(await page.locator('[data-stage3-dispatch-reference="2"]').isDisabled(), true)

    const previewText = await page.locator('[data-stage3-dispatch-preview]').textContent()
    assert.match(previewText, /快速创作（quick）/)
    assert.match(previewText, /- 项目：通勤杯新品/)
    assert.match(previewText, /- 页面：产品定位/)
    assert.match(previewText, /- 页面标识：product-hub/)
    assert.match(previewText, /- 动作：写标题/)
    assert.match(previewText, /- 模板参考：电商上新/)
    assert.match(previewText, /- 岗位参考：文案专员/)
    assert.match(previewText, /为通勤杯写 3 条标题/)
    assert.match(previewText, /「商品资料」：容量 450ml/)
    assert.ok(!previewText.includes('内部成本'))
    assert.ok(!previewText.includes('隔离客单'))
    assert.match(previewText, /四、交付物/)
    assert.match(previewText, /五、验收清单/)
    assert.equal(await confirm.isDisabled(), false)
    assert.equal(state.batchCalls.length, 0, 'typing and local preview never dispatch')

    // Hold the response open so repeat clicks happen while the one request is pending.
    state.holdConfirm = true
    await confirm.click()
    await page.waitForFunction(() => document.querySelector('[data-stage3-dispatch-confirm]')?.disabled === true)
    await waitUntil(() => state.releaseConfirm !== null)
    assert.equal(await page.locator('[data-stage3-dispatch-instruction]').isDisabled(), true)
    await page.evaluate(() => {
      const button = document.querySelector('[data-stage3-dispatch-confirm]')
      button.click()
      button.click()
      button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
    await confirm.click({ force: true }).catch(() => {})
    await page.waitForTimeout(120)
    assertBatchCalls(state, 'quick', previewText)
    assert.equal(await page.getByText(/已受理 .* 项任务/).count(), 0)
    // No receipt before confirmation, even if preview succeeded.
    state.releaseConfirm()
    await dialog.waitFor({ state: 'detached' })
    const toast = page.locator('.no996-s3__toast').filter({ hasText: '已受理 1 项任务' })
    await toast.waitFor()
    assertBatchCalls(state, 'quick', previewText)
    assert.equal(state.rpcCalls.filter(call => call.method === 'session/create').length, 0)
    assert.deepEqual(state.errors, [])

    // The real receipt is persisted in memory and shown again on reopen.
    await openDispatch(page)
    const receipt = page.locator('[data-stage3-dispatch-last-receipt]')
    await receipt.waitFor()
    assert.match(await receipt.innerText(), /已受理 1 项任务（快速创作，任务 task-1）/)
    assert.equal(state.batchCalls.length, 2, 'reopening the dialog must not resend')
  } finally {
    await context.close()
  }
})

test('backend 409 is shown in the dispatch dialog without automatic retry or fake success', async (t) => {
  const session = await openApp(t, { plan: 'parallel' })
  if (!session) return
  const { context, page, state } = session
  try {
    await openDispatch(page)
    const dialog = page.locator('[data-stage3-dispatch-dialog]')
    await page.locator('[data-stage3-dispatch-instruction]').fill('写两条标题')
    const instruction = await page.locator('[data-stage3-dispatch-preview]').textContent()
    assert.match(instruction, /图文协作（parallel）/)
    assert.match(instruction, /产品图文字方案/)
    state.batchMode = '409'
    const confirm = page.locator('[data-stage3-dispatch-confirm]')
    await confirm.click()
    const errorBox = page.locator('[data-stage3-dispatch-error]')
    await errorBox.waitFor()
    const errorText = await errorBox.innerText()
    assert.match(errorText, /工作群已有内容或正在启动，请刷新查看，勿重复执行。/)
    assert.match(errorText, /系统不会自动重发/)
    assertBatchCalls(state, 'parallel', instruction)
    await page.waitForTimeout(450)
    assert.equal(state.batchCalls.length, 2, '409 must not trigger an automatic retry')
    assert.equal(await page.getByText(/已受理 .* 项任务/).count(), 0, '409 must not show a success receipt')
    await dialog.waitFor()
    assert.equal(await confirm.isDisabled(), false)
    assert.deepEqual(state.errors, [])
  } finally {
    await context.close()
  }
})

test('a blocked delivery preview sends no confirm and does not fabricate a receipt', async (t) => {
  const session = await openApp(t, { plan: 'delivery' })
  if (!session) return
  const { context, page, state } = session
  try {
    await openDispatch(page)
    await page.locator('[data-stage3-dispatch-instruction]').fill('为通勤杯写宣传文案并独立审核')
    const instruction = await page.locator('[data-stage3-dispatch-preview]').textContent()
    assert.match(instruction, /完整交付（delivery）/)
    state.batchMode = 'blocked'
    await page.locator('[data-stage3-dispatch-confirm]').click()
    await page.locator('[data-stage3-dispatch-error]').waitFor()
    assertBatchCalls(state, 'delivery', instruction, false)
    assert.equal(await page.locator('[data-stage3-dispatch-last-receipt]').count(), 0)
    assert.equal(await page.getByText(/已受理 .* 项任务/).count(), 0)
    assert.deepEqual(state.errors, [])
  } finally {
    await context.close()
  }
})

test('an accepted batch with a missing taskId is rejected as an error, never a success receipt', async (t) => {
  const session = await openApp(t, { plan: 'quick' })
  if (!session) return
  const { context, page, state } = session
  try {
    await openDispatch(page)
    await page.locator('[data-stage3-dispatch-instruction]').fill('写一篇宣传文案')
    const instruction = await page.locator('[data-stage3-dispatch-preview]').textContent()
    state.batchMode = 'invalid'
    await page.locator('[data-stage3-dispatch-confirm]').click()
    const errorBox = page.locator('[data-stage3-dispatch-error]')
    await errorBox.waitFor()
    const errorText = await errorBox.innerText()
    assert.match(errorText, /派工回执不完整/)
    assert.match(errorText, /系统不会自动重发/)
    assertBatchCalls(state, 'quick', instruction)
    await page.waitForTimeout(350)
    assert.equal(state.batchCalls.length, 2)
    assert.equal(await page.locator('[data-stage3-dispatch-last-receipt]').count(), 0)
    assert.equal(await page.getByText(/已受理 .* 项任务/).count(), 0)
    await page.locator('[data-stage3-dispatch-dialog]').waitFor()
    assert.deepEqual(state.errors, [])
  } finally {
    await context.close()
  }
})

test('work group states the real recipient, blocks non-continuable members without opening root, and keeps continuable member target', async (t) => {
  const session = await openApp(t, {
    plan: 'parallel',
    projection: {
      members: [
        { id: 'child-once', name: 'once', label: '一次写手', mode: 'one-shot', agentPreset: 'no996-text' },
        { id: 'child-good', name: 'good', label: '可续写手', mode: 'continuable', agentPreset: 'no996-text' },
      ],
      tasks: [],
    },
  })
  if (!session) return
  const { context, page, state } = session
  try {
    const openTargets = () => page.evaluate(() => window.__openTargets)
    assert.deepEqual(await openTargets(), [])
    assert.match(await page.locator('[data-stage3-composer-recipient]').innerText(), /将发给：团队主管/)

    await switchMode(page, 'group', /工作群/)
    await page.locator('[data-stage3-group]').waitFor()
    const recipientBar = page.locator('[data-stage3-group-recipient]')
    await recipientBar.waitFor()
    assert.equal(await recipientBar.getAttribute('data-stage3-group-recipient'), 'lead')
    assert.match(await recipientBar.innerText(), /将发给：团队主管/)
    assert.match(await recipientBar.innerText(), /@ 文本不会改派成员/)

    const nonContinuableRow = page.locator('[data-stage3-group-member="member-child-once"]')
    await nonContinuableRow.waitFor()
    assert.match(await nonContinuableRow.innerText(), /由主管处理/)
    await nonContinuableRow.click()
    await page.waitForFunction(() => document.querySelector('[data-stage3-group-unavailable]'))
    assert.equal(await recipientBar.getAttribute('data-stage3-group-recipient'), 'lead')
    const unavailableText = await recipientBar.innerText()
    assert.match(unavailableText, /将发给：团队主管/)
    assert.match(unavailableText, /该成员不可续聊，请由主管处理/)
    assert.match(unavailableText, /不会发给 一次写手/)
    assert.match(await page.locator('.no996-s3-wx__headInfo').innerText(), /该成员不可续聊，请由主管处理/)
    assert.deepEqual(await openTargets(), [], 'selecting a non-continuable member must not open anything')

    // Double click used to focus/route the composer; it must not open the root as if it were the member.
    await nonContinuableRow.dblclick()
    await page.waitForTimeout(100)
    assert.deepEqual(await openTargets(), [], 'double click must not open the root pretending to be the member')

    // Opening the side panel for a non-continuable focus only explains the block; it never sends/opens root.
    await page.getByRole('button', { name: '侧栏', exact: true }).click()
    await page.locator('.no996-s3__toast').filter({ hasText: '该成员不可续聊，请由主管处理' }).waitFor()
    assert.deepEqual(await openTargets(), [], 'non-continuable member must never silently open the root')

    // A visible, bound, continuable member is still opened through its official child target.
    await page.locator('[data-stage3-group-member="member-child-good"]').click()
    await page.waitForFunction(() => document.querySelector('[data-stage3-group-recipient]')?.getAttribute('data-stage3-group-recipient') === 'member')
    assert.match(await recipientBar.innerText(), /将发给：可续写手/)
    await page.getByRole('button', { name: '侧栏', exact: true }).click()
    await page.waitForFunction(() => window.__openTargets.length >= 1)
    assert.deepEqual((await openTargets())[0], { parentSessionId: 'lead-id', childSessionId: 'child-good', mode: 'continuable' })

    // Team view: unavailable member has no member-chat button and shows the reason label.
    await switchMode(page, 'team', null)
    await page.locator('[data-stage3-team-view]').waitFor()
    const onceArticle = page.locator('[data-stage3-team-role="member-child-once"]')
    await onceArticle.locator('.no996-s3-teamRole__head').click()
    const unavailableLabel = onceArticle.locator('[data-stage3-member-unavailable]')
    await unavailableLabel.waitFor()
    assert.equal((await unavailableLabel.innerText()).trim(), '该成员不可续聊，请由主管处理')
    assert.equal(await onceArticle.locator('[data-stage3-team-open-member]').count(), 0)
    assert.equal((await openTargets()).length, 1, 'expanding or inspecting the member must not open the root')

    const goodArticle = page.locator('[data-stage3-team-role="member-child-good"]')
    await goodArticle.locator('.no996-s3-teamRole__head').click()
    await goodArticle.locator('[data-stage3-team-open-member="child-good"]').click()
    await page.waitForFunction(() => window.__openTargets.length >= 2)
    assert.deepEqual((await openTargets())[1], { parentSessionId: 'lead-id', childSessionId: 'child-good', mode: 'continuable' })
    assert.ok((await openTargets()).every(target => target !== 'lead-id' && target !== 'root-1' && target !== 'openConversation'))
    assert.deepEqual(state.errors, [])
  } finally {
    await context.close()
  }
})
