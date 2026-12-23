/**
 * 产品中心自由输入识别的浏览器行为测试（合成 adapter，不调用真实模型）。
 *
 * 验证：点识别只通过 StudioHost 的 execution adapter 提交 product-hub:extract；
 * 候选先展示、默认未勾选，未确认前草稿不变；勾选确认后只写入所选字段并保留
 * 原始输入；取消与切换产品后的迟到结果不会回填到草稿。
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
const SOURCE = [
  '产品名称：晨雾保温杯',
  '容量：450ml 陶瓷内胆',
  '日常价 129 元，活动价 99 元。',
  '检测报告：GB 4806 食品接触检测合格',
  '卖点：陶瓷内胆不串味，杯盖可拆洗。',
].join('\n')
const EXTRACT_JSON = JSON.stringify({
  fields: [
    { field: 'name', value: '晨雾保温杯', quote: '产品名称：晨雾保温杯' },
    { field: 'specs', value: '450ml 陶瓷内胆', quote: '容量：450ml 陶瓷内胆' },
    { field: 'sellingPoint', value: '陶瓷内胆不串味', quote: '陶瓷内胆不串味' },
  ],
})

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Studio from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null
const clone = (value) => JSON.parse(JSON.stringify(value))

window.__configureProductHub = (options = {}) => {
  const calls = { submits: [], notify: [], aborted: 0 }
  const state = { revision: 0, draft: null, history: [] }
  let resolvePending = null
  const snapshot = () => ({
    scope: { pageId: 'product-hub', projectId: null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: [],
    available: true,
  })
  const storage = {
    id: 'browser-product-hub-storage',
    async snapshot() { return snapshot() },
    async saveDraft(input) {
      state.revision += 1
      state.draft = {
        id: input.draftId, pageId: 'product-hub', projectId: null, title: input.title,
        updatedAt: Date.now(), revision: state.revision, data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      }
      return snapshot()
    },
    async saveVersion(input) {
      state.revision += 1
      state.history.unshift({
        id: 'version-' + state.revision, pageId: 'product-hub', projectId: null, title: input.title,
        summary: input.summary, savedAt: Date.now(), updatedAt: Date.now(), revision: state.revision,
        data: clone(input.data), ...(input.source ? { source: clone(input.source) } : {}),
      })
      return snapshot()
    },
    async deleteVersion() { return snapshot() },
    async clearHistory() { return snapshot() },
  }
  const adapter = {
    id: 'browser-product-hub-adapter',
    status: () => ({ state: 'ready' }),
    async submit(input, submitOptions) {
      calls.submits.push(clone(input))
      if (options.deferred && input.actionId === 'product-hub:extract') {
        return await new Promise((resolvePromise, rejectPromise) => {
          resolvePending = () => resolvePromise(clone(options.result))
          if (options.rejectOnAbort !== false) {
            submitOptions.signal.addEventListener('abort', () => {
              calls.aborted += 1
              rejectPromise(new Error('aborted'))
            }, { once: true })
          }
        })
      }
      return clone(options.result || { status: 'completed', receiptId: 'run-1', sessionId: 'session-1', turn: 1, seq: 7, items: [{ text: options.resultText }] })
    },
  }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
    openSession: () => true,
  }
  window.__productHubTest = {
    calls, state,
    resolvePending: () => { if (resolvePending) resolvePending() },
  }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Studio.StudioHost, {
    pageId: 'product-hub',
    context: {
      spaceId: 'browser-space',
      projectId: null,
      products: options.products || [],
      execution: adapter,
      studioStorage: storage,
    },
    actions,
  }))
}
`

let server
let baseUrl
let browser
let setupError

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: { contents: HARNESS_ENTRY, resolveDir: repoRoot, loader: 'tsx', sourcefile: 'product-hub-next-harness.tsx' },
      bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', jsx: 'automatic',
      loader: { '.css': 'text' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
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
  if (browser) await browser.close().catch(() => {})
  if (server) await new Promise((resolveClose) => server.close(resolveClose))
})

async function openPage(context, configure) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configureProductHub === 'function')
  await page.evaluate((options) => window.__configureProductHub(options), configure)
  await page.waitForSelector('textarea[aria-label="自由输入产品资料"]')
  return { page, errors }
}

test('free input extraction: candidates stay unconfirmed, only selected fields apply, raw input stays', async () => {
  if (setupError) { assert.fail(String(setupError)) }
  const context = await browser.newContext()
  try {
    const { page, errors } = await openPage(context, {
      result: { status: 'completed', receiptId: 'run-ex', sessionId: 'session-ex', turn: 1, seq: 9, items: [{ text: EXTRACT_JSON }] },
    })
    await page.fill('textarea[aria-label="自由输入产品资料"]', SOURCE)
    await page.click('[data-product-extract]')
    await page.waitForSelector('[data-product-extract-candidates]')

    const submit = await page.evaluate(() => window.__productHubTest.calls.submits[0])
    assert.equal(submit.pageId, 'product-hub')
    assert.equal(submit.actionId, 'product-hub:extract')
    assert.equal(submit.mode, 'generate')
    assert.equal(submit.form.productText, SOURCE, 'free input must be sent verbatim as productText')
    assert.equal('materials' in submit, false)

    // 识别返回后、确认前：草稿里的产品名仍为空；3 个候选全部未勾选；每条带原文依据。
    assert.equal(await page.inputValue('input[placeholder="例如：轻量陶瓷保温杯 450ml"]'), '')
    assert.equal(await page.locator('[data-extract-candidate]').count(), 3)
    assert.equal(await page.locator('[data-extract-candidate] input[type="checkbox"]:checked').count(), 0)
    assert.equal(await page.locator('[data-extract-quote]').count(), 3)
    assert.match(await page.locator('[data-extract-candidate="name"]').innerText(), /产品名称：晨雾保温杯/)

    // 只勾选“产品名称”，确认后只写入名称；规格、卖点未被选中，不写入。
    await page.locator('[data-extract-candidate="name"] input[type="checkbox"]').check()
    assert.match(await page.locator('[data-product-extract-apply]').innerText(), /确认写入所选（1）/)
    await page.click('[data-product-extract-apply]')
    await page.waitForFunction(() => document.querySelector('input[placeholder="例如：轻量陶瓷保温杯 450ml"]')?.value === '晨雾保温杯')
    assert.equal(await page.inputValue('textarea[placeholder="材质、容量、重量、颜色等客观事实"]'), '')
    assert.equal(await page.locator('[data-extract-candidate="name"]').count(), 0)
    assert.equal(await page.locator('[data-extract-candidate]').count(), 2)
    assert.equal(await page.inputValue('textarea[aria-label="自由输入产品资料"]'), SOURCE, 'raw input must stay after confirming fields')

    // 草稿已保存且保留原始输入；历史版本里记录了用户确认，没有把未选中的字段写进去。
    await page.waitForFunction(() => window.__productHubTest.state.draft?.data?.name === '晨雾保温杯')
    const saved = await page.evaluate(() => window.__productHubTest.state.draft.data)
    assert.equal(saved.name, '晨雾保温杯')
    assert.equal(saved.specs, '')
    assert.equal(saved.sellingPoints.length, 0)
    assert.equal(saved.intake.text, SOURCE)
    assert.equal(saved.intake.lastAccepted.fields.length, 1)
    assert.equal(saved.intake.lastAccepted.fields[0].quote, '产品名称：晨雾保温杯')
    const history = await page.evaluate(() => window.__productHubTest.state.history[0]?.data)
    assert.ok(history, 'confirming candidates should save a business history version')
    assert.equal(history.name, '晨雾保温杯')

    // 放弃剩余候选：不改动已有字段，原始输入保留。
    await page.click('[data-product-extract-dismiss]')
    assert.equal(await page.locator('[data-product-extract-candidates]').count(), 0)
    assert.equal(await page.inputValue('input[placeholder="例如：轻量陶瓷保温杯 450ml"]'), '晨雾保温杯')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('cancelled extraction does not write candidates', async () => {
  if (setupError) { assert.fail(String(setupError)) }
  const context = await browser.newContext()
  try {
    const { page, errors } = await openPage(context, {
      deferred: true,
      result: { status: 'completed', receiptId: 'run-late', sessionId: 'session-late', turn: 1, seq: 10, items: [{ text: EXTRACT_JSON }] },
    })
    await page.fill('textarea[aria-label="自由输入产品资料"]', SOURCE)
    await page.click('[data-product-extract]')
    await page.waitForSelector('[data-product-extract-cancel]')
    assert.equal(await page.locator('[data-product-extract]').isDisabled(), true)
    await page.click('[data-product-extract-cancel]')
    await page.waitForFunction(() => (document.querySelector('[data-product-extract-candidates]') === null))
    assert.match(await page.locator('[data-product-extract-state]').innerText(), /已取消/)
    assert.equal(await page.inputValue('input[placeholder="例如：轻量陶瓷保温杯 450ml"]'), '')
    assert.equal(await page.locator('[data-extract-candidate]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('switching product while extraction is pending discards the late result', async () => {
  if (setupError) { assert.fail(String(setupError)) }
  const context = await browser.newContext()
  try {
    const { page, errors } = await openPage(context, {
      products: [{ id: 'p1', label: '甲产品', version: 'v1' }, { id: 'p2', label: '乙产品', version: 'v1' }],
      deferred: true,
      rejectOnAbort: false,
      result: { status: 'completed', receiptId: 'run-switch', sessionId: 'session-switch', turn: 1, seq: 11, items: [{ text: EXTRACT_JSON }] },
    })
    await page.locator('tr', { hasText: '甲产品' }).click()
    await page.waitForFunction(() => document.querySelector('input[placeholder="例如：轻量陶瓷保温杯 450ml"]')?.value === '甲产品')
    await page.fill('textarea[aria-label="自由输入产品资料"]', SOURCE)
    await page.click('[data-product-extract]')
    await page.waitForFunction(() => window.__productHubTest.calls.submits.length === 1)
    // 切到另一款产品；然后让旧请求的 Promise 才完成。
    await page.locator('tr', { hasText: '乙产品' }).click()
    await page.waitForFunction(() => document.querySelector('input[placeholder="例如：轻量陶瓷保温杯 450ml"]')?.value === '乙产品')
    await page.evaluate(() => window.__productHubTest.resolvePending())
    await page.waitForTimeout(120)
    assert.equal(await page.locator('[data-product-extract-candidates]').count(), 0)
    assert.equal(await page.locator('[data-extract-candidate]').count(), 0)
    assert.equal(await page.inputValue('textarea[aria-label="自由输入产品资料"]'), '')
    assert.equal(await page.inputValue('input[placeholder="例如：轻量陶瓷保温杯 450ml"]'), '乙产品')
    const draft = await page.evaluate(() => window.__productHubTest.state.draft)
    assert.equal(draft, null, 'late result must not save a draft for the newly selected product')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
