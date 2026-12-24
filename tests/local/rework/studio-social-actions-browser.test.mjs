/**
 * Browser regression for the text-only actions on xiaohongshu.tsx and
 * wechat-article.tsx: direct angle planning, explicit adoption, text-only
 * illustration outline, completion-only backfill, persistence and hydration.
 * Uses only a loopback bundle server, a fake execution adapter and in-memory
 * StudioStorage; no DSH process, model, or external network is involved.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server
let baseUrl
let browser
let setupError

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Studio from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null
const clone = (value) => JSON.parse(JSON.stringify(value))

window.__configureSocial = (options = {}) => {
  const pageId = options.pageId || 'xiaohongshu'
  const calls = { submits: [], notify: [], aborted: 0 }
  const state = { revision: 0, draft: null, history: [], runs: [] }
  if (options.seedDraft) {
    state.revision = 1
    state.draft = {
      id: pageId + ':current',
      pageId,
      projectId: options.projectId ?? null,
      title: 'hydration-seed',
      data: clone(options.seedDraft),
      revision: 1,
      updatedAt: Date.now(),
    }
  }
  window.__studioTest = {
    pageId,
    calls,
    state,
    nextBehavior: 'result',
    nextOutcome: null,
  }
  const snapshot = () => ({
    scope: { pageId, projectId: options.projectId ?? null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: clone(state.runs),
    available: true,
  })
  const storage = {
    id: 'browser-memory-social-storage',
    async snapshot() {
      return snapshot()
    },
    async saveDraft(input) {
      if (input.expectedRevision !== undefined && input.expectedRevision !== state.revision) {
        const error = new Error('草稿已更新')
        error.code = 'REQUEST_CONFLICT'
        throw error
      }
      state.revision += 1
      state.draft = {
        id: input.draftId,
        pageId,
        projectId: options.projectId ?? null,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        updatedAt: Date.now(),
        revision: state.revision,
        data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      }
      return snapshot()
    },
    async saveVersion(input) {
      state.revision += 1
      state.history.unshift({
        id: 'version-' + state.revision,
        pageId,
        projectId: options.projectId ?? null,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        savedAt: Date.now(),
        updatedAt: Date.now(),
        revision: state.revision,
        data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      })
      return snapshot()
    },
    async deleteVersion(input) {
      state.history = state.history.filter((item) => item.id !== input.id)
      state.revision += 1
      return snapshot()
    },
    async clearHistory() {
      state.history = []
      state.revision += 1
      return snapshot()
    },
    async saveRun(input) {
      const index = state.runs.findIndex((item) => item.runId === input.run.runId)
      if (index === -1) state.runs.unshift(clone(input.run))
      else state.runs[index] = { ...state.runs[index], ...clone(input.run) }
      return snapshot()
    },
  }
  const adapter = {
    id: 'browser-fake-adapter',
    status: () => ({ state: 'ready' }),
    async submit(input, submitOptions) {
      calls.submits.push({
        input: clone(input),
        timeoutMs: submitOptions && submitOptions.timeoutMs,
        hasSignal: submitOptions && submitOptions.signal instanceof AbortSignal,
        signalAlreadyAborted: Boolean(submitOptions && submitOptions.signal && submitOptions.signal.aborted),
      })
      if (window.__studioTest.nextBehavior === 'wait') {
        return await new Promise((resolveOutcome) => {
          submitOptions.signal.addEventListener('abort', () => {
            calls.aborted += 1
            resolveOutcome({ status: 'cancelled' })
          }, { once: true })
        })
      }
      return clone(window.__studioTest.nextOutcome)
    },
  }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
    bringToConversation: async () => true,
    openSession: () => true,
    referenceResult: async () => 'referenced',
  }
  const context = {
    spaceId: 'browser-social-space',
    projectId: options.projectId ?? null,
    products: [{ id: 'p1', label: '合成保温杯', version: 'v1' }],
    personas: [{ id: 'r1', label: '合成人设' }],
    materials: [{ id: 'm1', label: '合成素材' }],
    prefill: {
      topic: '通勤保温杯',
      goal: '获客',
      productRefId: 'p1',
      personaRefId: 'r1',
      productText: '350ml 轻量',
      personaText: '克制真诚',
      params: { extra: '保持简洁' },
    },
    executionTimeoutMs: 55000,
    execution: adapter,
    studioStorage: storage,
  }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Studio.StudioHost, { pageId, context, actions }))
}

window.__unmountSocial = () => {
  if (root) {
    root.unmount()
    root = null
  }
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'studio-social-actions-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end('<!doctype html><html lang="zh-CN"><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    baseUrl = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

async function openPage(t) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 1500, height: 1050 } })
  await context.addInitScript(() => {
    window.__storageTouches = 0
    window.__fetchCalls = 0
    for (const method of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) {
      const original = Storage.prototype[method]
      Storage.prototype[method] = function patchedStorage(...args) {
        window.__storageTouches += 1
        return original.apply(this, args)
      }
    }
    const originalFetch = window.fetch
    window.fetch = function patchedFetch(...args) {
      window.__fetchCalls += 1
      return originalFetch.apply(this, args)
    }
  })
  const page = await context.newPage()
  const errors = []
  const requests = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('request', (request) => requests.push(request.url()))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configureSocial === 'function')
  return { context, page, errors, requests }
}

async function stateOf(page) {
  return await page.evaluate(() => window.__studioTest.state)
}

async function setOutcome(page, outcome) {
  await page.evaluate((value) => {
    window.__studioTest.nextBehavior = 'result'
    window.__studioTest.nextOutcome = value
  }, outcome)
}

async function setWaitMode(page) {
  await page.evaluate(() => {
    window.__studioTest.nextBehavior = 'wait'
    window.__studioTest.nextOutcome = null
  })
}

async function waitText(page, needle, timeout = 5000) {
  await page.waitForFunction((value) => document.body.innerText.includes(value), needle, { timeout })
}

async function clickEnabled(page, selector) {
  await page.waitForFunction((value) => {
    const element = document.querySelector(value)
    return Boolean(element) && !element.disabled
  }, selector, { timeout: 5000 })
  await page.click(selector)
}

async function values(page, selector) {
  return await page.$$eval(selector, (elements) => elements.map((element) => element.value))
}

async function testPage(t, pageId, platform) {
  const label = pageId === 'xiaohongshu' ? 'xiaohongshu' : 'wechat-article'
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors, requests } = session
  try {
    await page.evaluate((id) => window.__configureSocial({ pageId: id }), pageId)
    const revealOptionalFields = async () => {
      await page.$$eval('details:not([open])', (items) => {
        for (const item of items) item.open = true
      })
    }
    await revealOptionalFields()
    await page.waitForSelector('[data-studio-action="angles"]')
    await page.waitForTimeout(100)
    const initial = await page.evaluate(() => window.__studioTest)
    assert.equal(initial.calls.submits.length, 0, 'mounting the page must not submit automatically')
    assert.equal(await page.getByRole('button', { name: 'AI 现场策划 3 个高赞切入点', exact: true }).isDisabled(), false)
    assert.equal(await page.locator('[data-studio-action="outline"]').isDisabled(), false)
    assert.equal(await page.locator('[data-studio-action="outline"]').innerText(), '配图文字大纲（仅文字，不生成图片）')

    const readMain = async () => ({
      topic: await page.inputValue('[data-studio-field="topic"]'),
      title: await page.locator('[data-studio-field="title"]').count()
        ? await page.inputValue('[data-studio-field="title"]') : '',
      body: await page.locator('[data-studio-field="body"]').count()
        ? await page.inputValue('[data-studio-field="body"]') : '',
    })
    const candidates = async () => await values(page, '[data-studio-field="angleCandidates"] textarea')
    const outlineBlocks = async () => await values(page, '[data-studio-field="outlineBlocks"] textarea')
    const original = await readMain()
    if (pageId === 'xiaohongshu') {
      await page.getByRole('tab', { name: '标题正文', exact: true }).click()
    }
    assert.equal(original.topic, '通勤保温杯')
    assert.equal(original.title, '')
    assert.equal(original.body, '')

    // Explicit angle click: pending, failed, cancelled, empty, and unparseable results leave state untouched.
    const angleButton = '[data-studio-action="angles"]'
    await setOutcome(page, { status: 'processing', message: '等待确认' })
    await clickEnabled(page, angleButton)
    await waitText(page, '任务尚未完成（处理中）')
    assert.deepEqual(await candidates(), [])
    assert.deepEqual(await readMain(), original)
    assert.equal((await stateOf(page)).history.length, 0)
    assert.equal((await stateOf(page)).draft, null)

    await setOutcome(page, { status: 'failed', message: '策划失败' })
    await clickEnabled(page, angleButton)
    await waitText(page, '执行失败：策划失败')
    assert.deepEqual(await candidates(), [])
    assert.deepEqual(await readMain(), original)
    assert.equal((await stateOf(page)).history.length, 0)
    assert.equal((await stateOf(page)).draft, null)

    await setWaitMode(page)
    await clickEnabled(page, angleButton)
    await page.waitForSelector('button:has-text("取消执行")')
    await page.click('button:has-text("取消执行")')
    await waitText(page, '已取消本次执行')
    assert.equal(await page.evaluate(() => window.__studioTest.calls.aborted), 1, 'cancel must abort the in-flight signal')
    assert.deepEqual(await candidates(), [])
    assert.deepEqual(await readMain(), original)
    assert.equal((await stateOf(page)).history.length, 0)
    assert.equal((await stateOf(page)).draft, null)

    await setOutcome(page, { status: 'completed', text: '' })
    await clickEnabled(page, angleButton)
    await waitText(page, '缺少经校验的候选内容')
    assert.deepEqual(await candidates(), [])
    assert.deepEqual(await readMain(), original)
    assert.equal((await stateOf(page)).history.length, 0)
    assert.equal((await stateOf(page)).draft, null)

    await setOutcome(page, { status: 'completed', text: '以下是 3 个高赞切入点：\n希望有帮助！' })
    await clickEnabled(page, angleButton)
    await waitText(page, '缺少经校验的候选内容')
    assert.deepEqual(await candidates(), [])
    assert.deepEqual(await readMain(), original)
    assert.equal((await stateOf(page)).history.length, 0)
    assert.equal((await stateOf(page)).draft, null)

    // Only the three validated items, never arbitrary assistant prose.
    const angles=['通勤痛点：早上赶时间水就凉了','干货清单：三步选对保温杯','拆洗步骤：杯盖边角怎么刷']
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-angle-1',
      items:angles.map(text=>({text})),
      sessionId: 'sess-angle-1',
      turn: 2,
      seq: 5,
      text: '好的，以下是切入点：\n1. 通勤痛点：早上赶时间水就凉了\n2. 干货清单：三步选对保温杯\n\n希望有帮助！',
    })
    await clickEnabled(page, angleButton)
    await page.waitForSelector('[data-studio-field="angleCandidates"]')
    await waitText(page, '已回填 3 个切入点候选')
    assert.deepEqual(await candidates(), angles)
    assert.match(await page.locator('[data-studio-count="angles"]').innerText(), /3\/3/)
    assert.deepEqual(await readMain(), original, 'completed candidates must not overwrite the main note')

    const angleSubmit = await page.evaluate(() => {
      const test = window.__studioTest
      return { submit: test.calls.submits[0], state: test.state }
    })
    assert.equal(angleSubmit.submit.timeoutMs, 55000)
    assert.equal(angleSubmit.submit.hasSignal, true)
    assert.equal(angleSubmit.submit.signalAlreadyAborted, false)
    const angleInput = angleSubmit.submit.input
    assert.equal(angleInput.pageId, pageId)
    assert.equal(angleInput.presetId, undefined)
    assert.equal(angleInput.actionId, `${pageId}:angles`)
    assert.equal(angleInput.methodId, pageId)
    assert.equal(angleInput.mode, 'generate')
    assert.equal(angleInput.params.instruction,undefined)
    assert.equal(angleInput.form.topic, '通勤保温杯')
    assert.equal(angleInput.form.productRefId, 'p1')
    assert.equal(angleInput.form.personaRefId, 'r1')
    assert.match(angleInput.form.productText, /合成保温杯.*350ml 轻量/)
    assert.match(angleInput.form.personaText, /合成人设.*克制真诚/)
    assert.equal(angleInput.form.goal, '获客')
    assert.equal(angleInput.form.platform, platform)
    assert.equal(angleInput.form.params.contentMode, pageId === 'wechat-article' ? 'article' : 'image_text')
    assert.equal(angleInput.form.params.expressionStyle, 'seeding')
    assert.equal(angleInput.form.params.imageCount,undefined)
    assert.equal(angleInput.form.params.extraParams,'保持简洁')
    assert.equal(angleInput.product?.id, 'p1')
    assert.equal(angleInput.persona?.id, 'r1')
    assert.equal(angleInput.projectId, null)
    assert.equal(angleInput.spaceId, 'browser-social-space')
    assert.equal(angleSubmit.state.history.length, 1)
    assert.equal(angleSubmit.state.history[0].source.kind, 'ai')
    assert.equal(angleSubmit.state.history[0].source.runId, 'run-angle-1')
    assert.equal(angleSubmit.state.history[0].source.sessionId, 'sess-angle-1')
    assert.equal(angleSubmit.state.history[0].source.turn, 2)
    assert.equal(angleSubmit.state.history[0].source.seq, 5)
    assert.equal(angleSubmit.state.history[0].data.angleCandidates.length, 3)
    assert.ok(angleSubmit.state.history[0].data.angleFingerprint)
    assert.equal(angleSubmit.state.draft.source.kind, 'ai')
    assert.equal(angleSubmit.state.draft.source.runId, 'run-angle-1')
    assert.equal(angleSubmit.state.draft.data.angleCandidates.length, 3)

    // Edit a candidate, adopt explicitly, and wait for the debounced manual draft.
    const adoptedAngle = '改写后的切入角度：通勤痛点升级'
    await page.fill('[data-studio-field="angle-candidate-1"]', adoptedAngle)
    assert.deepEqual(await candidates(), [adoptedAngle,...angles.slice(1)])
    assert.deepEqual(await readMain(), original, 'editing a candidate must not change the main note')
    assert.equal(await page.locator('[data-studio-field="angleCandidates"] [data-stale="true"]').count(), 0)
    await page.click('[data-studio-action="adopt-angle"]')
    await page.waitForFunction(
      (expected) => window.__studioTest.state.draft?.data?.topic === expected,
      adoptedAngle,
      { timeout: 4000 },
    )
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), adoptedAngle)
    assert.equal(await page.inputValue('[data-studio-field="title"]'), adoptedAngle)
    assert.equal(await page.inputValue('[data-studio-field="body"]'), '')
    assert.equal(await page.locator('[data-studio-field="angleCandidates"] [data-stale="true"]').count(), 1)
    const afterAdopt = await stateOf(page)
    assert.equal(afterAdopt.history.length, 1, 'adopt is a working-copy edit, not a new AI version')
    assert.equal(afterAdopt.draft.source.kind, 'manual')
    assert.equal(afterAdopt.draft.data.topic, adoptedAngle)
    assert.equal(afterAdopt.draft.data.angleCandidates[0], adoptedAngle)
    assert.equal(afterAdopt.draft.data.angleCandidates.length, 3)

    // Outline pending/failed leave the outline empty and history unchanged.
    const outlineButton = '[data-studio-action="outline"]'
    await setOutcome(page, { status: 'processing', message: '大纲排队中' })
    await clickEnabled(page, outlineButton)
    await waitText(page, '任务尚未完成（处理中）')
    assert.deepEqual(await outlineBlocks(), [])
    assert.equal((await stateOf(page)).history.length, 1)
    await setOutcome(page, { status: 'failed', message: '大纲失败' })
    await clickEnabled(page, outlineButton)
    await waitText(page, '执行失败：大纲失败')
    assert.deepEqual(await outlineBlocks(), [])
    assert.equal((await stateOf(page)).history.length, 1)

    // Completed outline: real text-only editable blocks, no body insertion, no image claim.
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-outline-1',
      items:['封面图：办公桌保温杯，竖版构图，文字「通勤热水自由」','痛点对比图：冷咖啡与冒热气保温杯','细节图：杯盖开合特写','场景图：地铁通勤包'].map(text=>({text})),
      sessionId: 'sess-outline-1',
      turn: 3,
      seq: 8,
      text: '配图文字大纲（仅文字，不生成图片）\n1. 封面图：办公桌保温杯，竖版构图，文字「通勤热水自由」\n2. 痛点对比图：冷咖啡与冒热气保温杯\n3. 细节图：杯盖开合特写\n4. 场景图：地铁通勤包\n\n以上仅为文字大纲，未生成图片。',
    })
    await clickEnabled(page, outlineButton)
    await page.waitForSelector('[data-studio-field="outlineBlocks"]')
    await waitText(page, '已回填 4 个配图文字大纲块')
    const blocks = await outlineBlocks()
    assert.equal(blocks.length, 4)
    assert.equal(blocks[0], '封面图：办公桌保温杯，竖版构图，文字「通勤热水自由」')
    assert.equal(blocks[3], '场景图：地铁通勤包')
    assert.match(await page.locator('[data-studio-field="outlineBlocks"]').innerText(), /仅文字大纲，不生成图片/)
    assert.match(await page.locator('[data-studio-count="outline"]').innerText(), /4\/5/)
    assert.ok(!(await page.evaluate(() => document.body.innerText)).match(/已生成图片|图片已生成/))
    assert.deepEqual(await readMain(), { topic: adoptedAngle, title: adoptedAngle, body: '' }, 'outline must not be inserted into the article body')
    const outlineState = await stateOf(page)
    assert.equal(outlineState.history.length, 2)
    assert.equal(outlineState.history[0].source.kind, 'ai')
    assert.equal(outlineState.history[0].source.runId, 'run-outline-1')
    assert.equal(outlineState.history[0].source.sessionId, 'sess-outline-1')
    assert.equal(outlineState.history[0].source.turn, 3)
    assert.equal(outlineState.history[0].data.outlineBlocks.length, 4)
    assert.equal(outlineState.history[0].data.angleCandidates.length, 3)
    assert.ok(outlineState.history[0].data.outlineFingerprint)
    assert.equal(outlineState.draft.source.kind, 'ai')
    assert.equal(outlineState.draft.data.outlineBlocks.length, 4)
    assert.equal(outlineState.draft.data.angleCandidates.length, 3)
    const outlineSubmit = await page.evaluate(() => window.__studioTest.calls.submits.at(-1))
    assert.equal(outlineSubmit.timeoutMs, 55000)
    assert.equal(outlineSubmit.hasSignal, true)
    const outlineInput = outlineSubmit.input
    assert.equal(outlineInput.pageId, pageId)
    assert.equal(outlineInput.mode, 'generate')
    assert.equal(outlineInput.actionId, `${pageId}:outline`)
    assert.equal(outlineInput.params.imageCount, pageId === 'wechat-article' ? '3' : '4')
    assert.equal(outlineInput.params.instruction, undefined)
    assert.equal(outlineInput.form.topic, adoptedAngle)
    assert.equal(outlineInput.form.platform, platform)
    assert.equal(outlineInput.product?.id, 'p1')

    // Outline blocks are editable; upstream body changes mark generated drafts stale.
    await page.fill('[data-studio-field="outline-block-1"]', '编辑后的封面大纲：暖色办公桌与保温杯')
    assert.equal((await outlineBlocks())[0], '编辑后的封面大纲：暖色办公桌与保温杯')
    assert.equal(await page.locator('[data-studio-field="outlineBlocks"] [data-stale="true"]').count(), 0)
    await page.fill('[data-studio-field="body"]', '这是更新后的正文内容，用来检测下游草稿是否过期。')
    await waitText(page, '已过期')
    assert.equal(await page.locator('[data-studio-field="outlineBlocks"] [data-stale="true"]').count(), 1)
    assert.equal(await page.locator('[data-studio-field="angleCandidates"] [data-stale="true"]').count(), 1)
    assert.equal((await outlineBlocks()).length, 4)

    // Regenerate outline after the body edit: replacement is fresh and persisted.
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-outline-2',
      items:['新封面：根据新正文重画','新示意图：重点信息','新结尾图：总结与行动提示'].map(text=>({text})),
      sessionId: 'sess-outline-2',
      turn: 4,
      seq: 9,
      text: '1. 新封面：根据新正文重画\n2. 新示意图：重点信息\n3. 新结尾图：总结与行动提示',
    })
    page.once('dialog',d=>d.accept())
    await clickEnabled(page, outlineButton)
    await waitText(page, '已回填 3 个配图文字大纲块')
    assert.deepEqual(await outlineBlocks(), ['新封面：根据新正文重画', '新示意图：重点信息', '新结尾图：总结与行动提示'])
    assert.equal(await page.locator('[data-studio-field="outlineBlocks"] [data-stale="true"]').count(), 0)
    const finalState = await stateOf(page)
    assert.equal(finalState.history.length, 3)
    assert.equal(finalState.history[0].source.runId, 'run-outline-2')
    assert.equal(finalState.draft.data.outlineBlocks.length, 3)
    assert.equal(finalState.draft.data.angleCandidates.length, 3)

    // Hydrate a fresh mount from the persisted draft snapshot.
    const persisted = finalState.draft.data
    await page.evaluate(({ id, data }) => {
      window.__unmountSocial()
      window.__configureSocial({ pageId: id, seedDraft: data })
    }, { id: pageId, data: persisted })
    await revealOptionalFields()
    if (pageId === 'xiaohongshu') {
      await page.getByRole('tab', { name: '标题正文', exact: true }).click()
    }
    await page.waitForSelector('[data-studio-field="angleCandidates"]')
    await page.waitForSelector('[data-studio-field="outlineBlocks"]')
    assert.deepEqual(await candidates(), [adoptedAngle,...angles.slice(1)])
    assert.deepEqual(await outlineBlocks(), ['新封面：根据新正文重画', '新示意图：重点信息', '新结尾图：总结与行动提示'])
    assert.deepEqual(await readMain(), {
      topic: adoptedAngle,
      title: adoptedAngle,
      body: '这是更新后的正文内容，用来检测下游草稿是否过期。',
    })
    assert.equal(await page.evaluate(() => window.__studioTest.calls.submits.length), 0, 'hydration must not submit automatically')
    assert.equal(await page.evaluate(() => window.__studioTest.state.history.length), 0, 'seeded hydration starts with only a draft')

    const spy = await page.evaluate(() => ({ fetches: window.__fetchCalls, storage: window.__storageTouches }))
    assert.equal(spy.fetches, 0, 'page must not call fetch; only the fake adapter is used')
    assert.equal(spy.storage, 0, 'page must not touch localStorage/sessionStorage')
    assert.ok(requests.length > 0 && requests.every((url) => url.startsWith(baseUrl)), 'only loopback bundle/page requests are allowed')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
}

test('xiaohongshu text-only angles and illustration outline use direct completion, explicit adoption and persistence', async (t) => {
  await testPage(t, 'xiaohongshu', '小红书')
})

test('wechat-article text-only angles and illustration outline use direct completion, explicit adoption and persistence', async (t) => {
  await testPage(t, 'wechat-article', '公众号')
})

test('公众号已有正文直接编辑并同步排版预览，不调用 AI 且切换输入方式保留正文', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => window.__configureSocial({ pageId: 'wechat-article' }))
    await page.getByRole('button', { name: '已有正文', exact: true }).click()
    const draft = '## 手工标题\n\n这是一段已有正文，不生成也能预览。'
    await page.fill('[data-studio-field="body"]', draft)
    assert.equal(await page.locator('[data-studio-field="body"]').count(), 1)
    assert.equal(await page.locator('.no996-preview-rich').innerText(), '手工标题\n\n这是一段已有正文，不生成也能预览。')
    assert.match(await page.locator('.wx-bodyCompose').innerText(), /不会调用 AI 改写或覆盖内容/)
    assert.equal(await page.locator('[data-studio-action="generate"]').count(), 0)
    await page.getByRole('button', { name: '排版设置', exact: true }).click()
    await page.getByRole('button', { name: '公众号排版', exact: true }).click()
    await page.getByRole('button', { name: '手机', exact: true }).click()
    assert.ok(await page.locator('.no996-wechat-phone').count() > 0)
    await page.getByRole('button', { name: '完成', exact: true }).click()
    await page.getByRole('button', { name: '输入想法', exact: true }).click()
    assert.equal(await page.inputValue('[data-studio-field="body"]'), draft)
    await page.getByRole('button', { name: '已有正文', exact: true }).click()
    assert.equal(await page.inputValue('[data-studio-field="body"]'), draft)
    assert.equal(await page.evaluate(() => window.__studioTest.calls.submits.length), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
