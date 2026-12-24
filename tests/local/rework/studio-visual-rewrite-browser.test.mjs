/**
 * Browser regression proof for local rewrite on the restored visual pages:
 * target selection in the completed-result candidate area, direct adapter
 * rewrite submissions, completed-only target updates, explicit adoption with
 * AI source metadata, provenance/stale notices and text-only output honesty.
 * No DSH process, model, real network or host storage is used.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { visualUiStub } from './visual-ui-stub.mjs'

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
import {
  RestoredDetailPageStudio,
  RestoredProductImagesStudio,
  RestoredPostersStudio,
  RestoredPosterRemakeStudio,
} from './plugins/workbench-brand/src/client/studios/restored/visual-studios.tsx'

let root = null
const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value))

window.__configureVisual = (options = {}) => {
  if (root) {
    root.unmount()
    root = null
  }
  const pageId = options.pageId || 'detail-page'
  const projectId = options.projectId ?? 'proj-visual'
  const calls = { submits: [], submitOptions: [], storage: [], handoff: [], notify: [] }
  const outcomes = []
  const state = { revision: 0, draft: null, history: [], runs: [] }
  window.__visualTest = { calls, state, outcomes, snapshots: 0 }
  const snapshot = () => ({
    scope: { pageId, projectId },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: clone(state.runs),
    available: true,
  })
  const storage = {
    id: 'browser-memory-visual-studio-storage',
    async snapshot() {
      window.__visualTest.snapshots += 1
      return snapshot()
    },
    async saveDraft(input) {
      calls.storage.push({ type: 'saveDraft', input: clone(input) })
      if (input.expectedRevision !== undefined && input.expectedRevision !== state.revision) {
        const error = new Error('草稿已更新')
        error.code = 'REQUEST_CONFLICT'
        throw error
      }
      state.revision += 1
      state.draft = {
        id: input.draftId,
        pageId,
        projectId,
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
      calls.storage.push({ type: 'saveVersion', input: clone(input) })
      state.revision += 1
      state.history.unshift({
        id: 'version-' + state.revision,
        pageId,
        projectId,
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
      calls.storage.push({ type: 'deleteVersion', input: clone(input) })
      state.history = state.history.filter((item) => item.id !== input.id)
      state.revision += 1
      return snapshot()
    },
    async clearHistory(input) {
      calls.storage.push({ type: 'clearHistory', input: clone(input) })
      state.history = []
      state.revision += 1
      return snapshot()
    },
    async saveRun(input) {
      calls.storage.push({ type: 'saveRun', input: clone(input) })
      const index = state.runs.findIndex((item) => item.runId === input.run.runId)
      if (index === -1) state.runs.unshift(clone(input.run))
      else state.runs[index] = { ...state.runs[index], ...clone(input.run) }
      return snapshot()
    },
  }
  const adapter = {
    id: 'browser-visual-adapter',
    status: () => ({ state: options.adapterState || 'ready' }),
    async submit(input, submitOptions) {
      calls.submits.push(clone(input))
      calls.submitOptions.push({
        timeoutMs: submitOptions?.timeoutMs,
        hasSignal: submitOptions?.signal instanceof AbortSignal,
      })
      const next = outcomes.shift()
      if (!next) throw new Error('missing synthetic visual outcome')
      if (next && next.__hang) {
        return await new Promise((resolve, reject) => {
          const signal = submitOptions?.signal
          const onAbort = () => {
            calls.aborted = (calls.aborted || 0) + 1
            if (next.__abortError) reject(new DOMException('Aborted', 'AbortError'))
            else resolve({ status: 'cancelled', error: '已取消本次执行。' })
          }
          if (signal?.aborted) onAbort()
          else signal?.addEventListener('abort', onAbort, { once: true })
        })
      }
      return clone(next)
    },
  }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
    bringToConversation: async (handoff) => {
      calls.handoff.push(clone(handoff))
      return true
    },
    openSession: () => true,
    referenceResult: async () => 'referenced',
  }
  const components = {
    'detail-page': RestoredDetailPageStudio,
    'product-images': RestoredProductImagesStudio,
    posters: RestoredPostersStudio,
    'poster-remake': RestoredPosterRemakeStudio,
  }
  const Component = components[pageId] || RestoredDetailPageStudio
  const props = {
    context: {
      spaceId: 'browser-space',
      projectId,
      execution: adapter,
      executionTimeoutMs: 4321,
      studioStorage: storage,
    },
    actions,
  }
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Component, props))
}

window.__queueVisualOutcome = (outcome) => { window.__visualTest.outcomes.push(outcome) }
window.__unmountVisual = () => {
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
      stdin: { contents: HARNESS_ENTRY, resolveDir: repoRoot, loader: 'tsx', sourcefile: 'studio-visual-rewrite-harness.tsx' },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      plugins: [visualUiStub()],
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
  try { await browser?.close() } finally { if (server) await new Promise((resolveClose) => server.close(resolveClose)) }
})

async function openPage(t) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configureVisual === 'function')
  return { context, page, errors }
}

function queueOutcome(page, outcome) {
  return page.evaluate((next) => window.__queueVisualOutcome(next), outcome)
}

function candidateValues(page) {
  return page.evaluate(() => Object.fromEntries(
    Array.from(document.querySelectorAll('[data-visual-candidate-input]'))
      .map((el) => [el.getAttribute('data-visual-candidate-input'), el.value]),
  ))
}

function waitCandidate(page, key, value) {
  return page.waitForFunction(([candidateKey, candidateValue]) => {
    const el = document.querySelector(`[data-visual-candidate-input="${candidateKey}"]`)
    return el && el.value === candidateValue
  }, [key, value])
}

function waitSubmits(page, count) {
  return page.waitForFunction((expected) => window.__visualTest.calls.submits.length === expected, count)
}

function waitRightText(page, text) {
  return page.waitForFunction((needle) => document.querySelector('.rv-pane--right')?.textContent?.includes(needle), text)
}

async function readDetailLeft(page) {
  return await page.evaluate(() => ({
    product: document.querySelector('input[placeholder^="例如：轻量陶瓷保温杯"]')?.value,
    titles: Array.from(document.querySelectorAll('input[placeholder="本屏标题"]')).map((el) => el.value),
    copies: Array.from(document.querySelectorAll('textarea[placeholder="本屏核心文案 / 画面要求"]')).map((el) => el.value),
    roles: Array.from(document.querySelectorAll('.rv-screenCard [data-rv-role]')).map((el) => el.getAttribute('data-rv-role')),
    needsImage: Array.from(document.querySelectorAll('.rv-screenCard input[type=checkbox]')).map((el) => el.checked),
  }))
}

test('visual detail-page local rewrite updates only the target candidate and persists AI source on adopt', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => window.__configureVisual({ pageId: 'detail-page' }))
    await page.waitForSelector('[data-studio-page="detail-page"]')
    await page.locator('[data-visual-open-legacy]').click()
    await page.waitForSelector('.rv-pane--right')
    await page.waitForTimeout(60)
    await page.fill('input[placeholder^="例如：轻量陶瓷保温杯"]', '合成测试保温杯')
    await page.getByRole('button', { name: '加一屏', exact: true }).click()
    await page.getByRole('button', { name: '加一屏', exact: true }).click()
    const titles = page.locator('input[placeholder="本屏标题"]')
    const copies = page.locator('textarea[placeholder="本屏核心文案 / 画面要求"]')
    await titles.nth(0).fill('原标题1')
    await titles.nth(1).fill('原标题2')
    await copies.nth(0).fill('原本文案1')
    await copies.nth(1).fill('原本文案2')

    const detailPlan = [
      '第 1 屏 首屏主视觉',
      '标题：AI标题1',
      '文案：AI文案1',
      '第 2 屏 卖点分屏',
      '标题：AI标题2',
      '文案：AI文案2',
    ].join('\n')
    await queueOutcome(page, {
      status: 'completed',
      text: detailPlan,
      items: ['AI标题1','AI文案1','AI标题2','AI文案2',detailPlan].map(text=>({text})),
      attachments: [{ name: 'detail-proof.png' }],
      receiptId: 'gen-r1',
      sessionId: 'gen-s1',
      turn: 1,
      seq: 5,
    })
    await page.getByRole('button', { name: '生成文字方案', exact: true }).click()
    await waitCandidate(page, 'screen:0:title', 'AI标题1')
    await waitSubmits(page, 1)
    const initialCandidates = {
      'screen:0:title': 'AI标题1',
      'screen:0:copy': 'AI文案1',
      'screen:1:title': 'AI标题2',
      'screen:1:copy': 'AI文案2',
      aiPlan: detailPlan,
    }
    assert.deepEqual(await candidateValues(page), initialCandidates)
    assert.equal(await page.locator('[data-visual-rewrite-target]').count(), 5, 'rewrite button on each screen field and plan')
    const rightBefore = await page.locator('.rv-pane--right').innerText()
    assert.match(rightBefore, /仅文字方案/)
    assert.doesNotMatch(rightBefore, /真实附件引用|detail-proof\.png/)
    assert.equal(await page.locator('.rv-pane--right img').count(), 0)
    const generateInput = await page.evaluate(() => window.__visualTest.calls.submits[0])
    assert.equal(generateInput.mode, 'generate')
    assert.equal(generateInput.pageId, 'detail-page')
    assert.equal(await page.evaluate(() => window.__visualTest.calls.handoff.length), 0)

    const leftBefore = await readDetailLeft(page)
    assert.deepEqual(leftBefore, {
      product: '合成测试保温杯',
      titles: ['原标题1', '原标题2'],
      copies: ['原本文案1', '原本文案2'],
      roles: ['custom', 'custom'],
      needsImage: [true, true],
    })

    await page.locator('[data-visual-candidate-input="screen:0:title"]').fill('待改写标题')
    assert.deepEqual(await readDetailLeft(page), leftBefore, 'candidate edit must not touch left form')
    const stableCandidates = { ...initialCandidates, 'screen:0:title': '待改写标题' }

    const nonMutating = [
      {
        label: 'pending rewrite',
        outcome: { status: 'processing', message: '等待确认XYZ', receiptId: 'pnd-1', sessionId: 'pnd-s' },
        panelText: '等待确认XYZ',
      },
      {
        label: 'failed rewrite',
        outcome: { status: 'failed', error: '模拟失败XYZ', message: '模型不可用XYZ', receiptId: 'fail-1', sessionId: 'fail-s' },
        panelText: '模拟失败XYZ',
      },
      {
        label: 'cancelled rewrite',
        outcome: { status: 'cancelled', error: '已取消XYZ', receiptId: 'cancel-1' },
        panelText: '已取消XYZ',
      },
      {
        label: 'empty completed rewrite',
        outcome: { status: 'completed', text: '   ', items: [{ id: 'empty-1', text: '  ' }], message: '空结果消息XYZ', receiptId: 'empty-1' },
        panelText: '缺少完整的文字方案回执',
      },
    ]
    let expectedSubmits = 1
    for (const scenario of nonMutating) {
      await queueOutcome(page, scenario.outcome)
      await page.locator('[data-visual-rewrite-target="screen:1:copy"]').click()
      expectedSubmits += 1
      await waitSubmits(page, expectedSubmits)
      await waitRightText(page, scenario.panelText)
      assert.deepEqual(await candidateValues(page), stableCandidates, scenario.label + ': candidates must stay unchanged')
      assert.deepEqual(await readDetailLeft(page), leftBefore, scenario.label + ': left form must stay unchanged')
      assert.equal(await page.locator('[data-visual-rewrite-target="screen:1:copy"]').count(), 1)
      assert.equal((await page.evaluate(() => window.__visualTest.state.history.length)), 0, scenario.label + ': no version saved')
      const valuesText = JSON.stringify(await candidateValues(page))
      assert.equal(valuesText.includes('模型不可用XYZ'), false)
      assert.equal(valuesText.includes('模拟失败XYZ'), false)
      assert.equal(valuesText.includes('空结果消息XYZ'), false)
    }

    await queueOutcome(page, {
      status: 'completed',
      text: '标题：改写后的标题',
      items: [{ id: 'rw1', text: '改写后的标题' }],
      receiptId: 'rw-r1',
      sessionId: 'rw-s1',
      turn: 2,
      seq: 9,
    })
    await page.locator('[data-visual-rewrite-target="screen:0:title"]').click()
    await waitCandidate(page, 'screen:0:title', '改写后的标题')
    expectedSubmits += 1
    await waitSubmits(page, expectedSubmits)
    const rewriteInput = await page.evaluate(() => window.__visualTest.calls.submits.at(-1))
    const rewriteOptions = await page.evaluate(() => window.__visualTest.calls.submitOptions.at(-1))
    assert.equal(rewriteInput.mode, 'rewrite')
    assert.equal(rewriteInput.pageId, 'detail-page')
    assert.equal(rewriteInput.presetId, undefined)
    assert.equal(rewriteInput.actionId, 'detail-page:rewrite')
    assert.equal(rewriteInput.methodId, 'detail-page')
    assert.equal(rewriteInput.targetItemId, 'screen:0:title')
    assert.equal(rewriteInput.targetText, '待改写标题')
    for (const field of ['form', 'product', 'persona', 'goal', 'goalLabel', 'platform', 'params', 'projectId', 'spaceId', 'targetItemId', 'targetText']) {
      assert.ok(Object.prototype.hasOwnProperty.call(rewriteInput, field), 'rewrite input missing field ' + field)
    }
    assert.equal(rewriteInput.params.action, undefined)
    assert.equal(rewriteInput.projectId, 'proj-visual')
    assert.equal(rewriteInput.spaceId, 'browser-space')
    assert.equal(rewriteInput.goal, 'standard')
    assert.equal(rewriteInput.goalLabel, '标准转化结构')
    assert.equal(rewriteInput.form.productText, '合成测试保温杯')
    assert.equal(rewriteInput.form.params.screens.includes('原标题1'), true)
    assert.equal(rewriteOptions.timeoutMs, 4321)
    assert.equal(rewriteOptions.hasSignal, true)
    assert.equal('items' in rewriteInput, false, 'rewrite must not use legacy handoff fields')
    assert.equal('draftText' in rewriteInput, false)

    const afterRewriteCandidates = {
      'screen:0:title': '改写后的标题',
      'screen:0:copy': 'AI文案1',
      'screen:1:title': 'AI标题2',
      'screen:1:copy': 'AI文案2',
      aiPlan: detailPlan,
    }
    assert.deepEqual(await candidateValues(page), afterRewriteCandidates, 'only screen:0:title candidate changes')
    assert.deepEqual(await readDetailLeft(page), leftBefore, 'rewrite must not auto-adopt into the left form')
    const rightAfterRewrite = await page.locator('.rv-pane--right').innerText()
    assert.match(rightAfterRewrite, /局部改写/)
    assert.doesNotMatch(rightAfterRewrite, /detail-proof\.png/, 'unverified attachment never shown')
    assert.equal((await page.evaluate(() => window.__visualTest.state.history.length)), 0, 'rewrite completion alone does not save a version')

    await page.getByRole('button', { name: '采用到创作', exact: true }).click()
    await page.waitForFunction(() => {
      const testState = window.__visualTest.state
      return testState.history[0]?.source?.runId === 'rw-r1' && testState.draft?.source?.runId === 'rw-r1'
    })
    const persisted = await page.evaluate(() => window.__visualTest.state)
    const expectedSource = { kind: 'manual', runId: 'rw-r1', sessionId: 'rw-s1', turn: 2, seq: 9 }
    assert.deepEqual(persisted.history[0].source, expectedSource)
    assert.deepEqual(persisted.draft.source, expectedSource)
    assert.match(persisted.history[0].summary, /局部改写/)
    assert.match(persisted.draft.summary, /局部改写/)
    assert.equal(persisted.history[0].data.screens[0].title, '改写后的标题')
    assert.equal(persisted.history[0].data.screens[0].copy, 'AI文案1')
    assert.equal(persisted.history[0].data.screens[1].title, 'AI标题2')
    assert.equal(persisted.history[0].data.productText, '合成测试保温杯')
    const leftAfter = await readDetailLeft(page)
    assert.equal(leftAfter.titles[0], '改写后的标题')
    assert.equal(leftAfter.copies[0], 'AI文案1')
    assert.equal(leftAfter.titles[1], 'AI标题2')
    assert.equal(leftAfter.product, '合成测试保温杯')
    assert.deepEqual(leftAfter.roles, leftBefore.roles)
    assert.deepEqual(leftAfter.needsImage, leftBefore.needsImage)
    assert.equal((await page.evaluate(() => window.__visualTest.calls.handoff.length)), 0, 'no handoff used for generation/rewrite')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('visual product-images local rewrite updates only extra and shows provenance plus stale notice', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate(() => window.__configureVisual({ pageId: 'product-images' }))
    await page.waitForSelector('[data-studio-page="product-images"]')
    await page.locator('[data-visual-open-legacy]').click()
    await page.waitForSelector('.rv-pane--right')
    const referenceHonesty = await page.locator('[data-visual-ref-honesty]').first().innerText()
    assert.match(referenceHonesty, /只支持文字参考说明/)
    assert.match(referenceHonesty, /仅记录文件名，不会上传/)
    assert.equal(await page.getByRole('button', { name: '记图名', exact: true }).count(), 1)
    await page.locator('input[type="file"][accept="image/*"]').first().setInputFiles({
      name: '合成参考图.png', mimeType: 'image/png', buffer: Buffer.from('synthetic-name-only-not-an-image'),
    })
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-studio-page="product-images"] .rv-refItemText')).some((node) => node.textContent === '参考图名（未上传）：合成参考图.png'))
    assert.equal(await page.locator('[data-studio-page="product-images"] img[src^="blob:"], [data-studio-page="product-images"] img[src^="data:"]').count(), 0, 'selecting a local filename must not create an image preview or pretend the file is attached')
    await page.waitForTimeout(60)
    await page.fill('input[placeholder^="例如：哑光陶瓷保温杯"]', '合成产品')
    await page.getByRole('button', { name: '整体主图（产品全貌）', exact: true }).click()
    await page.fill('input[placeholder^="例如：柔和侧光、浅灰背景"]', '手写要求')

    const plan = [
      '必须保留的特征：杯身LOGO不变',
      '补充要求：柔和侧光',
      '文字方案：棚拍主图，突出杯身质感',
    ].join('\n')
    await queueOutcome(page, {
      status: 'completed',
      text: plan,
      items: ['杯身LOGO不变','柔和侧光',plan].map(text=>({text})),
      receiptId: 'gen-pi',
      sessionId: 'pi-s1',
      turn: 1,
      seq: 2,
    })
    await page.getByRole('button', { name: '生成文字方案', exact: true }).click()
    await waitCandidate(page, 'keepFeatures', '杯身LOGO不变')
    await waitSubmits(page, 1)
    assert.deepEqual(await candidateValues(page), {
      keepFeatures: '杯身LOGO不变',
      extra: '柔和侧光',
      aiPlan: plan,
    })
    const rightGenerate = await page.locator('.rv-pane--right').innerText()
    assert.match(rightGenerate, /仅文字方案/)
    assert.doesNotMatch(rightGenerate, /真实附件引用/)
    assert.equal(await page.locator('.rv-pane--right img').count(), 0, 'text result must not render fake images')

    await page.locator('[data-visual-candidate-input="extra"]').fill('旧补充要求')
    assert.equal(await page.locator('input[placeholder^="例如：柔和侧光、浅灰背景"]').inputValue(), '手写要求')

    await queueOutcome(page, {
      status: 'completed',
      text: '补充要求：改成暖光',
      items: [{ id: 'rw-pi-1', text: '改成暖光' }],
      receiptId: 'rw-pi',
      sessionId: 'pi-s2',
      turn: 3,
      seq: 7,
    })
    await page.locator('[data-visual-rewrite-target="extra"]').click()
    await waitCandidate(page, 'extra', '改成暖光')
    await waitSubmits(page, 2)
    const rewriteInput = await page.evaluate(() => window.__visualTest.calls.submits[1])
    const rewriteOptions = await page.evaluate(() => window.__visualTest.calls.submitOptions[1])
    assert.equal(rewriteInput.mode, 'rewrite')
    assert.equal(rewriteInput.pageId, 'product-images')
    assert.equal(rewriteInput.targetItemId, 'extra')
    assert.equal(rewriteInput.targetText, '旧补充要求')
    assert.equal(rewriteInput.actionId,'product-images:rewrite')
    assert.equal(rewriteInput.presetId,undefined)
    assert.equal(rewriteInput.form.productText, '合成产品')
    assert.equal(rewriteInput.goal, 'hero')
    assert.equal(rewriteInput.projectId, 'proj-visual')
    assert.equal(rewriteInput.spaceId, 'browser-space')
    for (const field of ['form', 'product', 'persona', 'goal', 'goalLabel', 'platform', 'params', 'projectId', 'spaceId']) {
      assert.ok(Object.prototype.hasOwnProperty.call(rewriteInput, field), 'product-images rewrite missing ' + field)
    }
    assert.equal(rewriteOptions.timeoutMs, 4321)
    assert.equal(rewriteOptions.hasSignal, true)

    assert.deepEqual(await candidateValues(page), {
      keepFeatures: '杯身LOGO不变',
      extra: '改成暖光',
      aiPlan: plan,
    })
    assert.equal(await page.locator('input[placeholder^="例如：柔和侧光、浅灰背景"]').inputValue(), '手写要求')
    assert.equal(await page.locator('input[placeholder^="例如：哑光陶瓷保温杯"]').inputValue(), '合成产品')
    const rightRewrite = await page.locator('.rv-pane--right').innerText()
    assert.match(rightRewrite, /局部改写/)
    assert.doesNotMatch(rightRewrite, /真实附件引用/)
    assert.equal(await page.locator('.rv-pane--right img').count(), 0)
    const provenance = await page.locator('[data-visual-result-source]').innerText()
    assert.match(provenance, /局部改写/)
    assert.match(provenance, /rw-pi/)

    await page.getByRole('button', { name: '采用到创作', exact: true }).click()
    await page.waitForFunction(() => {
      const testState = window.__visualTest.state
      return testState.history[0]?.source?.runId === 'rw-pi' && testState.draft?.source?.runId === 'rw-pi'
    })
    const persisted = await page.evaluate(() => window.__visualTest.state)
    const expectedSource = { kind: 'manual', runId: 'rw-pi', sessionId: 'pi-s2', turn: 3, seq: 7 }
    assert.deepEqual(persisted.history[0].source, expectedSource)
    assert.deepEqual(persisted.draft.source, expectedSource)
    assert.match(persisted.history[0].summary, /局部改写/)
    assert.match(persisted.draft.summary, /局部改写/)
    assert.equal(persisted.history[0].data.params.extra, '改成暖光')
    assert.equal(persisted.history[0].data.keepFeatures, '杯身LOGO不变')
    assert.equal(persisted.history[0].data.productText, '合成产品')
    assert.equal(persisted.history[0].data.composition, 'hero')
    assert.equal(await page.locator('input[placeholder^="例如：柔和侧光、浅灰背景"]').inputValue(), '改成暖光')
    assert.equal(await page.locator('textarea[placeholder^="例如：杯身 LOGO"]').inputValue(), '杯身LOGO不变')
    assert.equal(await page.locator('input[placeholder^="例如：哑光陶瓷保温杯"]').inputValue(), '合成产品')
    assert.match(await page.locator('.rv-chip.is-active').innerText(), /整体主图/)
    assert.equal(await page.locator('textarea[placeholder^="采用的 AI 文字方案"]').inputValue(), plan)

    await page.fill('input[placeholder^="例如：哑光陶瓷保温杯"]', '合成产品已变更')
    await page.waitForSelector('[data-visual-result-stale]')
    assert.match(await page.locator('[data-visual-result-stale]').innerText(), /左侧表单已变更/)
    assert.deepEqual(await candidateValues(page), {
      keepFeatures: '杯身LOGO不变',
      extra: '改成暖光',
      aiPlan: plan,
    })
    assert.match(await page.locator('[data-visual-result-source]').innerText(), /局部改写/)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
