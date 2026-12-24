/**
 * 产品中心 P2 浏览器回归（合成 adapter，不调用真实模型）。
 *
 * 验证：无六章定位也能完成三步确认；卖点必须有描述与依据；8 条新候选可读且默认突出首选；
 * 卖点变更与上游变更都会使独立卖点确认失效为待复核/上游已更新。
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

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Studio from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null
const clone = (value) => JSON.parse(JSON.stringify(value))

window.__configureProductHub = (options = {}) => {
  const calls = { submits: [], notify: [] }
  const state = { revision: 0, draft: null, history: [] }
  const snapshot = () => ({
    scope: { pageId: 'product-hub', projectId: null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: [],
    available: true,
  })
  const storage = {
    id: 'browser-product-hub-selling-points-storage',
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
    id: 'browser-product-hub-selling-points-adapter',
    status: () => ({ state: 'ready' }),
    async submit(input) {
      calls.submits.push(clone(input))
      if (input.actionId === 'product-hub:generate') {
        return {
          status: 'completed', receiptId: 'run-gen', sessionId: 'sess-gen', turn: 1, seq: 3,
          items: (options.generateItems || []).map((text) => ({ text })),
        }
      }
      return { status: 'failed', error: '本测试不调用该动作' }
    },
  }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
    openSession: () => true,
  }
  window.__productHubTest = { calls, state }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Studio.StudioHost, {
    pageId: 'product-hub',
    context: {
      spaceId: 'browser-space',
      projectId: null,
      // 默认给一个宿主产品：跳过首次自动导入种子（本测试聚焦卖点确认流）；
      // 种子自动导入由逻辑单测覆盖，手动入口在空列表可见。
      products: options.products || [{ id: 'browser-p1', label: '浏览器测试产品' }],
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
      stdin: { contents: HARNESS_ENTRY, resolveDir: repoRoot, loader: 'tsx', sourcefile: 'product-hub-selling-points-harness.tsx' },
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
  await page.waitForSelector('[data-redesign-page="product-hub"]')
  return { page, errors }
}

async function confirmFirstTwoStagesManually(page) {
  // 阶段详情在弹窗中：先点第一张成果卡打开阶段 1。
  await page.click('[data-product-summary-open="0"]')
  await page.waitForSelector('[data-product-stage-dialog="0"]')
  await page.locator('[data-product-stage="0"] button', { hasText: '直接手写本阶段' }).click()
  await page.waitForSelector('textarea[data-product-doc="knowledge"]')
  await page.click('[data-product-confirm="0"]')
  // 确认后弹窗切到阶段 2。
  await page.waitForSelector('[data-product-stage-dialog="1"]')
  await page.waitForSelector('[data-product-stage="1"]')
  await page.locator('[data-product-stage="1"] button', { hasText: '直接手写本阶段' }).click()
  await page.waitForSelector('textarea[data-product-doc="insights"]')
  await page.click('[data-product-confirm="1"]')
  await page.waitForSelector('[data-product-stage-dialog="2"]')
  await page.waitForSelector('[data-product-stage="2"]')
}

test('selling points can be confirmed without positioning; edits and upstream changes invalidate', async () => {
  if (setupError) { assert.fail(String(setupError)) }
  const context = await browser.newContext()
  try {
    const { page, errors } = await openPage(context, {})
    await confirmFirstTwoStagesManually(page)

    // 深入定位已删除：无生成入口、无折叠区、无章节。
    assert.equal(await page.locator('[data-product-position-generate]').count(), 0)
    assert.equal(await page.locator('[data-product-more-positioning]').count(), 0)
    assert.equal(await page.locator('[data-product-sub="selling-points"]').count(), 1)
    assert.match(await page.locator('[data-product-stage-chip="2"]').innerText(), /待生成/)
    assert.equal(await page.locator('[data-product-confirm="2"]').isDisabled(), true)

    // 只有描述、没有依据不能确认。
    await page.locator('[data-product-sub="selling-points"] button', { hasText: '添加卖点' }).click()
    await page.fill('input[aria-label="核心卖点 1 描述"]', '陶瓷内胆不串味')
    assert.equal(await page.locator('[data-product-confirm="2"]').isDisabled(), true)
    assert.match(await page.locator('[data-product-selling-points-chip]').innerText(), /待补充依据/)
    await page.fill('input[aria-label="核心卖点 1 依据"]', '检测报告 GB 4806 合格')
    assert.equal(await page.locator('[data-product-confirm="2"]').isDisabled(), false)
    await page.click('[data-product-confirm="2"]')
    await page.waitForSelector('[data-product-stage="2"][data-product-stage-state="confirmed"]')
    assert.match(await page.locator('[data-product-stage-chip="2"]').innerText(), /已确认/)
    assert.match(await page.locator('[data-product-analysis-progress]').innerText(), /3\/3 已确认/)
    assert.match(await page.locator('[data-product-profile-state]').innerText(), /三步分析已确认/)
    assert.match(await page.locator('[data-product-stage3-hint]').innerText(), /核心卖点已由你确认/)
    assert.equal(await page.locator('[data-product-position-chapter]').count(), 0, '没有生成六章定位')

    await page.waitForFunction(() => window.__productHubTest.state.draft?.data?.analysis?.sellingPointsConfirmed === true)
    const saved = await page.evaluate(() => window.__productHubTest.state.draft.data)
    assert.equal(saved.analysis.position, null)
    assert.equal(saved.analysis.positionConfirmed, false)
    assert.equal(saved.analysis.sellingPointsConfirmed, true)
    assert.equal(saved.analysis.sellingPointsConfirmation.points.length, 1)
    assert.ok(saved.analysis.sellingPointsConfirmation.upstream.knowledge.length > 0)
    assert.ok(saved.analysis.sellingPointsConfirmation.upstream.insights.length > 0)

    // 改卖点 → 确认失效为“已变更 · 待复核”，可重新确认。
    await page.fill('input[aria-label="核心卖点 1 依据"]', '检测报告 GB 4806 合格（补充实测）')
    await page.waitForSelector('[data-product-stage="2"][data-product-stage-state="awaiting-confirm"]')
    assert.match(await page.locator('[data-product-selling-points-chip]').innerText(), /已变更 · 待复核/)
    assert.equal(await page.locator('[data-product-confirm="2"]').isDisabled(), false)
    await page.click('[data-product-confirm="2"]')
    await page.waitForSelector('[data-product-stage="2"][data-product-stage-state="confirmed"]')

    // 改上游母文档 → 第三卡标“上游已更新”，三步完成状态回退（先关阶段弹窗再点第一张卡）。
    await page.click('button[aria-label="关闭阶段详情"]')
    await page.click('[data-product-summary-open="0"]')
    await page.waitForSelector('[data-product-stage-dialog="0"]')
    await page.locator('textarea[data-product-doc="knowledge"]').fill('# 更新后的母文档\n\n陶瓷内胆，450ml。')
    await page.waitForFunction(() => {
      const chip = document.querySelector('[data-product-summary-chip="2"]')
      return chip && /上游已更新/.test(chip.textContent || '')
    })
    assert.equal(await page.locator('[data-product-summary="2"]').getAttribute('data-product-summary-state'), 'warn')
    assert.match(await page.locator('[data-product-profile-state]').innerText(), /上游已更新 · 待复核/)
    await page.waitForFunction(() => {
      const data = window.__productHubTest.state.draft?.data
      return data && data.analysis && data.analysis.sellingPointsConfirmed === false && data.analysis.sellingPointsStale === true
    })
    const invalidated = await page.evaluate(() => window.__productHubTest.state.draft.data)
    assert.equal(invalidated.analysis.sellingPointsConfirmed, false)
    assert.equal(invalidated.analysis.sellingPointsStale, true)
    assert.equal(invalidated.analysis.positionConfirmed, false)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('eight AI candidates stay readable, show the first by default and can be adopted', async () => {
  if (setupError) { assert.fail(String(setupError)) }
  const generateItems = Array.from({ length: 8 }, (_, index) => `建议：卖点候选${index + 1}\n原文：依据片段${index + 1}`)
  const context = await browser.newContext()
  try {
    const { page, errors } = await openPage(context, { generateItems })
    await confirmFirstTwoStagesManually(page)
    await page.click('[data-product-generate="2"]')
    await page.waitForSelector('[data-product-candidates="8"]')
    const firstVisible = await page.locator('[data-product-candidates] [data-product-candidate]:visible').count()
    assert.equal(firstVisible, 1, '默认只露出首选候选')
    assert.equal(await page.locator('[data-product-more-candidates]').evaluate((node) => node.open), false)
    assert.match(await page.locator('[data-product-candidates]').innerText(), /AI 候选卖点 1（首选）/)
    await page.locator('[data-product-more-candidates] summary').click()
    assert.equal(await page.locator('[data-product-candidates] [data-product-candidate]:visible').count(), 8)
    await page.locator('[data-product-candidates] button', { hasText: '采用所选（8）' }).click()
    await page.waitForSelector('[data-product-selling-points="8"]')
    const submit = await page.evaluate(() => window.__productHubTest.calls.submits[0])
    assert.equal(submit.actionId, 'product-hub:generate')
    assert.equal(await page.locator('[data-product-confirm="2"]').isDisabled(), false)
    await page.click('[data-product-confirm="2"]')
    await page.waitForSelector('[data-product-stage="2"][data-product-stage-state="confirmed"]')
    assert.equal(await page.locator('[data-product-position-chapter]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
