/**
 * Browser regression for the §9.5 minimal main paths on the four creative
 * restored studios (moments, wechat-article, xiaohongshu, video-script).
 * Uses a loopback bundle server, an in-memory StudioStorage and a fake
 * execution adapter only; no DSH process, model, clipboard API or network is
 * involved.
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { prepareStudioAction } from '../../../plugins/workbench-brand/src/client/studios/studio-action.ts'
import { scriptsDomain } from '../../../shared/studio-domains/scripts.ts'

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

window.__configureMain = (options = {}) => {
  const pageId = options.pageId
  const calls = { submits: [], notify: [], aborted: 0 }
  const state = { revision: 0, draft: null, history: [], runs: [] }
  window.__studioTest = {
    pageId,
    calls,
    state,
    nextBehavior: 'result',
    nextOutcome: null,
    outcomeQueue: [],
  }
  const snapshot = () => ({
    scope: { pageId, projectId: null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: clone(state.runs),
    available: true,
  })
  const storage = {
    id: 'browser-memory-mainpath-storage',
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
        projectId: null,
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
        projectId: null,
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
  const adapter = options.noAdapter ? null : {
    id: 'browser-fake-mainpath-adapter',
    status: () => ({ state: 'ready' }),
    async submit(input, submitOptions) {
      calls.submits.push({
        input: clone(input),
        timeoutMs: submitOptions && submitOptions.timeoutMs,
        hasSignal: Boolean(submitOptions && submitOptions.signal instanceof AbortSignal),
      })
      if (window.__studioTest.nextBehavior === 'wait') {
        return await new Promise((resolveOutcome) => {
          submitOptions.signal.addEventListener('abort', () => {
            calls.aborted += 1
            resolveOutcome({ status: 'cancelled' })
          }, { once: true })
        })
      }
      if (Array.isArray(window.__studioTest.outcomeQueue) && window.__studioTest.outcomeQueue.length > 0) {
        return clone(window.__studioTest.outcomeQueue.shift())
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
    spaceId: 'mainpath-space',
    projectId: null,
    products: options.products || [],
    personas: options.personas || [],
    materials: options.materials || [],
    studioStorage: storage,
    executionTimeoutMs: 55000,
    ...(options.noAdapter ? {} : { execution: adapter }),
  }
  if (options.prefill) context.prefill = options.prefill
  if (root) {
    root.unmount()
    root = null
  }
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Studio.StudioHost, { pageId, context, actions }))
}

window.__unmountMain = () => {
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
        sourcefile: 'studio-mainpaths-harness.tsx',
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
    window.__copied = ''
    window.__fetchCalls = 0
    const originalFetch = window.fetch
    window.fetch = function patchedFetch(...args) {
      window.__fetchCalls += 1
      return originalFetch.apply(this, args)
    }
    try {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (text) => {
            window.__copied = String(text)
          },
        },
      })
    } catch {
      // The copy assertions will surface any environment without a stub.
    }
  })
  const page = await context.newPage()
  const errors = []
  const requests = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('request', (request) => requests.push(request.url()))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configureMain === 'function')
  return { context, page, errors, requests }
}

async function stateOf(page) {
  return await page.evaluate(() => window.__studioTest)
}

async function setOutcome(page, outcome) {
  await page.evaluate((value) => {
    window.__studioTest.nextOutcome = value
  }, outcome)
}

async function setOutcomeQueue(page, outcomes) {
  await page.evaluate((value) => {
    window.__studioTest.outcomeQueue = value
  }, outcomes)
}

async function waitText(page, needle, timeout = 5000) {
  await page.waitForFunction((value) => document.body.innerText.includes(value), needle, { timeout })
}

async function waitEnabled(page, selector, timeout = 5000) {
  await page.waitForFunction((value) => {
    const element = document.querySelector(value)
    return Boolean(element) && !element.disabled
  }, selector, { timeout })
}

test('P3 moments: one material input generates a daily/opinion pair; editing and adopting keep the schedule on regenerate', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate((options) => window.__configureMain(options), { pageId: 'moments' })
    await page.waitForSelector('[data-moments-idea-input]')
    const info = await page.evaluate(() => {
      const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const now = new Date()
      const day = now.getDay()
      const diff = day === 0 ? -6 : 1 - day
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff)
      const dates = Array.from({ length: 7 }, (_, index) => key(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)))
      return { today: key(now), weekStart: dates[0], weekEnd: dates[6] }
    })
    // New prototype: two placeholder version cards, no schedule before generation.
    assert.equal(await page.locator('.mm-contentCard').count(), 2)
    assert.match(await page.locator('.mm-contentCard').first().innerText(), /日常分享/)
    assert.match(await page.locator('.mm-contentCard').last().innerText(), /观点表达/)
    assert.equal(await page.locator('.mm-planItem').count(), 0)
    assert.equal((await stateOf(page)).calls.submits.length, 0, 'mount must not submit')

    const idea = '今天把一件重复的小事整理成了固定步骤，省下几分钟。'
    await page.fill('[data-moments-idea-input]', idea)
    await waitEnabled(page, '[data-moments-primary]')
    assert.equal(await page.locator('[data-moments-primary]').innerText(), '生成朋友圈文案')

    const daily = { date: info.today, topic: '固定步骤', body: '把重复的小事写成三步，下次照着做就行。' }
    const opinion = { date: info.today, topic: '为什么只留一个输入框', body: '我发现，做工具最难的一步，是忍住不往里面加功能。' }
    const completed = (post, receiptId) => ({
      status: 'completed',
      receiptId,
      sessionId: 'sess-day-1',
      turn: 1,
      seq: 3,
      items: [{ text: JSON.stringify(post) }],
    })
    await setOutcomeQueue(page, [completed(daily, 'run-day-1'), completed(opinion, 'run-day-2')])
    await page.locator('[data-moments-primary]').click()
    await waitText(page, '已生成日常分享与观点表达两版')
    // AI results enter the shared review queue first; applying them writes the draft.
    await page.getByRole('button', { name: /采用可应用项/ }).click()
    await waitText(page, daily.body)
    assert.deepEqual(await page.locator('.mm-contentCard__body').allInnerTexts(), [daily.body, opinion.body])

    let snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 2, 'one click submits moments:day twice, once per version')
    const [dailySubmit, opinionSubmit] = snap.calls.submits.map((call) => call.input)
    for (const submit of [dailySubmit, opinionSubmit]) {
      assert.equal(submit.pageId, 'moments')
      assert.equal(submit.actionId, 'moments:day')
      assert.equal(submit.mode, 'generate')
      assert.equal(submit.form.topic, idea)
      assert.equal(submit.params.date, info.today)
      assert.equal(submit.params.weekStart, info.weekStart)
      assert.equal(submit.params.weekEnd, info.weekEnd)
      assert.equal(submit.params.dayPlan, '[]')
    }
    assert.equal(dailySubmit.params.copyTopic, `【日常分享版】${idea}`)
    assert.equal(opinionSubmit.params.copyTopic, `【观点表达版】${idea}`)
    const prepared = prepareStudioAction(dailySubmit)
    assert.equal(prepared.fields.topic, idea)
    assert.equal(prepared.fields.date, info.today)
    assert.equal(prepared.fields.weekStart, info.weekStart)
    assert.equal(prepared.fields.weekEnd, info.weekEnd)
    assert.deepEqual(scriptsDomain['moments:day'].validate(daily, prepared.fields).map(JSON.parse), [daily])

    await page.waitForFunction(() => window.__studioTest.state.draft?.data?.candidates?.length === 2)
    snap = await stateOf(page)
    assert.equal(snap.state.draft.data.idea, idea)
    assert.deepEqual(
      snap.state.draft.data.candidates.map((candidate) => [candidate.kind, candidate.body]),
      [['daily', daily.body], ['opinion', opinion.body]],
    )
    assert.deepEqual(snap.state.draft.data.schedules, [])

    // Edit the daily card, then adopt it: only adopted versions enter the schedule.
    await page.locator('.mm-contentCard').first().getByRole('button', { name: '编辑' }).click()
    await page.fill('.mm-contentCard textarea[aria-label="日常分享正文（编辑中）"]', '这是我手动改写后的朋友圈正文。')
    await page.locator('.mm-contentCard').first().getByRole('button', { name: '完成编辑' }).click()
    assert.equal(await page.locator('.mm-contentCard__body').first().innerText(), '这是我手动改写后的朋友圈正文。')

    await page.getByRole('checkbox', { name: '采纳日常分享' }).check()
    await page.waitForSelector('.mm-planItem')
    assert.equal(await page.locator('.mm-planItem').count(), 1)
    assert.match(await page.locator('.mm-planItem').first().innerText(), /这是我手动改写后的朋友圈正文/)
    assert.match(
      await page.locator('.mm-planItem input[type="date"]').inputValue(),
      /^\d{4}-\d{2}-\d{2}$/,
    )
    assert.equal(await page.locator('.mm-planItem input[aria-label="日常分享时间建议"]').inputValue(), '20:00')
    await page.waitForFunction(() => window.__studioTest.state.draft?.data?.schedules?.length === 1)
    snap = await stateOf(page)
    assert.equal(snap.state.draft.data.schedules[0].kind, 'daily')
    assert.equal(snap.state.draft.data.schedules[0].body, '这是我手动改写后的朋友圈正文。')

    // Regenerate （换一批）: the new pair replaces the candidates but the
    // adopted schedule entry survives with its manual text.
    const daily2 = { date: info.today, topic: '新一版日常', body: '今天想记一笔，先把这件小事记下来。' }
    const opinion2 = { date: info.today, topic: '新一版观点', body: '有个感受想听听大家的看法。' }
    await setOutcomeQueue(page, [completed(daily2, 'run-day-3'), completed(opinion2, 'run-day-4')])
    await page.getByRole('button', { name: '换一批', exact: true }).click()
    await page.waitForFunction(() => document.body.innerText.includes('今天想记一笔'))
    await page.getByRole('button', { name: /采用可应用项/ }).click()
    await page.waitForFunction((text) => document.body.innerText.includes(text), daily2.body)
    assert.deepEqual(await page.locator('.mm-contentCard__body').allInnerTexts(), [daily2.body, opinion2.body])
    assert.equal(await page.locator('.mm-planItem').count(), 1)
    assert.match(await page.locator('.mm-planItem').first().innerText(), /这是我手动改写后的朋友圈正文/)
    snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 4)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('P4 wechat-article: default idea generates an article; existing body edits, switches theme color and copies without AI', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate((options) => window.__configureMain(options), {
      pageId: 'wechat-article',
      products: [{ id: 'p1', label: '合成保温杯', version: 'v1' }],
      personas: [{ id: 'r1', label: '合成人设' }],
      materials: [{ id: 'm1', label: '合成素材' }],
    })
    await page.waitForSelector('.wx-work')
    assert.equal(await page.getByRole('button', { name: '输入想法', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getByRole('button', { name: '已有正文', exact: true }).getAttribute('aria-pressed'), 'false')
    const generateButton = page.locator('.wx-prepActions [data-studio-action="generate"]')
    assert.match(await generateButton.innerText(), /生成公众号文章/)
    assert.equal(await generateButton.isDisabled(), true, 'idea mode requires a topic')
    assert.equal((await stateOf(page)).calls.submits.length, 0)

    const topic = '雨天通勤如何收纳湿雨衣'
    await page.fill('.wx-prep [data-studio-field="topic"]', topic)
    await waitEnabled(page, '.wx-prepActions [data-studio-action="generate"]')
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-wx-1',
      sessionId: 'sess-wx-1',
      turn: 1,
      seq: 4,
      items: [
        { text: '湿雨衣收纳三步' },
        { text: '先沥水，再收进防水袋。\n\n## 回家后\n\n及时晾干。' },
      ],
    })
    await generateButton.click()
    // The completed generation is now a reviewable candidate: the untouched
    // current draft stays visible until the user explicitly applies it.
    await page.waitForSelector('[data-studio-candidate-review]')
    const reviewText = await page.locator('[data-studio-candidate-review]').innerText()
    assert.match(reviewText, /湿雨衣收纳三步/)
    assert.match(reviewText, /先沥水，再收进防水袋/)
    assert.equal(
      await page.locator('.no996-article-title').innerText(),
      topic,
      'the preview keeps the old topic-derived heading until the candidate is applied',
    )
    await page.click('[data-candidate-apply]')
    // Applying the candidate updates the preview; the title/body editor only
    // appears after 编辑.
    await page.waitForFunction(() => document.querySelector('.no996-article-title')?.textContent?.includes('湿雨衣收纳三步'))
    assert.match(await page.locator('.no996-wechat-paper').innerText(), /先沥水，再收进防水袋/)
    assert.equal(await page.locator('.no996-wechat-editor [data-studio-field="title"]').count(), 0)
    await page.getByRole('button', { name: '编辑', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('.no996-wechat-editor [data-studio-field="title"]')?.value === '湿雨衣收纳三步')
    assert.match(await page.locator('.no996-wechat-editor [data-studio-field="body"]').inputValue(), /先沥水，再收进防水袋/)
    let snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 1)
    const submit = snap.calls.submits[0].input
    assert.equal(submit.actionId, 'wechat-article:generate')
    assert.equal(submit.mode, 'generate')
    assert.equal(submit.form.topic, topic)
    assert.equal(submit.params.contentMode, 'article')
    const prepared = prepareStudioAction(submit)
    assert.equal(prepared.fields.topic, topic)
    assert.equal(prepared.fields.contentMode, 'article')

    // Remount without any AI adapter or usable topic: existing-body mode must stay fully local.
    await page.evaluate(() => {
      window.__copied = ''
    })
    await page.evaluate((options) => window.__configureMain(options), { pageId: 'wechat-article', noAdapter: true })
    await page.waitForSelector('.wx-work')
    await page.getByRole('button', { name: '已有正文', exact: true }).click()
    await page.waitForSelector('.wx-bodyCompose')
    assert.equal(await page.locator('[data-studio-action="generate"]').count(), 0)
    const title = '已有文章标题'
    const body = '第一段已有正文。\n\n## 小标题\n\n第二段已有正文。'
    await page.fill('.wx-bodyCompose [data-studio-field="title"]', title)
    await page.fill('.wx-bodyCompose [data-studio-field="body"]', body)
    const rich = await page.locator('.no996-wechat-paper').innerText()
    assert.match(rich, /第一段已有正文/)
    assert.match(rich, /小标题/)
    assert.match(rich, /第二段已有正文/)
    assert.match(await page.locator('.wx-bodyCompose').innerText(), /手动编辑不会调用 AI 改写或覆盖内容/)

    // Theme color is now an inline dot row in the preview toolbar (no drawer).
    await page.locator('.ssc-theme-dot[aria-label="排版风格：热情红"]').click()
    await page.waitForSelector('[data-theme="red"]')
    await page.getByRole('button', { name: '复制纯文本', exact: true }).click()
    await page.waitForFunction(() => typeof window.__copied === 'string' && window.__copied.length > 0)
    assert.equal(await page.evaluate(() => window.__copied), `${title}\n\n${body}`)
    snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 0, 'existing-body mode must never submit an AI request')
    assert.equal(await page.evaluate(() => window.__fetchCalls), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('P5 xiaohongshu: topic-only original generation, honest text outline, and reference mode requires reference', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate((options) => window.__configureMain(options), {
      pageId: 'xiaohongshu',
      products: [{ id: 'p1', label: '合成保温杯', version: 'v1' }],
      personas: [{ id: 'r1', label: '合成人设' }],
      materials: [{ id: 'm1', label: '合成参考素材' }],
    })
    await page.waitForSelector('.xhs-workspace')
    assert.equal(await page.getByRole('tab', { name: '标题正文', exact: true }).getAttribute('aria-selected'), 'true')
    assert.equal(await page.locator('.xhs-cover, .xhs-thumb, .xhs-page-card').count(), 0, 'no fake carousel without real images')
    assert.equal(await page.locator('[data-studio-field="topic"]').count(), 1)
    assert.equal(await page.locator('.xhs-editor [data-studio-field="title"]').count(), 1)
    assert.equal((await stateOf(page)).calls.submits.length, 0)

    const generateButton = page.locator('.xhs-actions [data-studio-action="generate"]')
    assert.equal(await generateButton.isDisabled(), true)
    const topic = '一个人也能做的周末收纳'
    await page.fill('.xhs-pane--form [data-studio-field="topic"]', topic)
    await waitEnabled(page, '.xhs-actions [data-studio-action="generate"]')
    const first = { title: '周末收纳三步法', content: '先清空，再分类，最后贴上标签。', summary: '周末收纳的简单步骤', tags: ['收纳', '周末'] }
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-xhs-1',
      sessionId: 'sess-xhs-1',
      turn: 1,
      seq: 5,
      items: [first.title, first.content, first.summary, ...first.tags].map((text) => ({ text })),
    })
    await generateButton.click()
    await page.waitForFunction(() => document.querySelector('.xhs-editor [data-studio-field="title"]')?.value === '周末收纳三步法')
    assert.match(await page.locator('.xhs-editor [data-studio-field="body"]').inputValue(), /先清空/)
    let snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 1)
    const submit = snap.calls.submits[0].input
    assert.equal(submit.actionId, 'xiaohongshu:generate')
    assert.equal(submit.mode, 'generate')
    assert.equal(submit.form.topic, topic)
    assert.equal(submit.product, null, 'a topic alone must generate without a selected product reference')
    assert.equal(submit.params.contentMode, 'image_text')
    assert.equal(submit.params.referenceText, '')
    assert.equal(submit.materials, undefined)
    const prepared = prepareStudioAction(submit)
    assert.equal(prepared.fields.topic, topic)
    assert.equal(prepared.fields.contentMode, 'image_text')
    assert.doesNotMatch(await page.locator('.xhs-pane--preview').innerText(), /已生成图片|图片已生成/)

    await page.getByRole('tab', { name: '配图大纲', exact: true }).click()
    await page.waitForSelector('.xhs-pages--outline')
    const outlineView = await page.locator('.xhs-pages--outline').innerText()
    assert.match(outlineView, /配图大纲/)
    assert.match(outlineView, /未生成图片/)
    assert.match(outlineView, /不展示封面或 3:4 翻页/)
    assert.equal(await page.locator('.xhs-cover, .xhs-thumb, .xhs-page-card').count(), 0)
    await page.getByRole('tab', { name: '标题正文', exact: true }).click()

    await page.getByRole('button', { name: '参考创作', exact: true }).click()
    await page.waitForSelector('.no996-benchmark')
    const wizardPrimary = page.locator('.no996-benchmark__actions [data-studio-action="generate"]')
    assert.equal(await wizardPrimary.isDisabled(), true, 'reference mode must wait for a pasted or selected reference')
    assert.match(await wizardPrimary.getAttribute('title'), /参考/)
    await page.locator('.xhs-refCompose button[role="combobox"][aria-label="添加参考素材"]').click()
    await page.locator('[role="option"]', { hasText: '合成参考素材' }).click()
    await waitEnabled(page, '.no996-benchmark__actions [data-studio-action="generate"]')
    assert.match(await page.locator('.xhs-refCompose').innerText(), /合成参考素材/)
    await page.locator('.xhs-refCompose button[aria-label="取消素材引用：合成参考素材"]').click()
    await page.waitForFunction(
      () => document.querySelector('.no996-benchmark__actions [data-studio-action="generate"]')?.disabled === true,
    )
    const referenceText = '参考笔记正文：他人的身份与经历仅用于学习结构。'
    await page.fill('.xhs-refCompose textarea[data-studio-field="reference"]', referenceText)
    await waitEnabled(page, '.no996-benchmark__actions [data-studio-action="generate"]')
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-xhs-2',
      items: ['参考后新标题', '参考后新正文', '参考后新摘要', '新标签'].map((text) => ({ text })),
    })
    page.once('dialog', (dialog) => {
      void dialog.accept()
    })
    await wizardPrimary.click()
    await page.waitForFunction(() => window.__studioTest.state.draft?.data?.title === '参考后新标题')
    snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 2)
    const referenceSubmit = snap.calls.submits[1].input
    assert.equal(referenceSubmit.actionId, 'xiaohongshu:generate')
    assert.equal(referenceSubmit.form.topic, topic)
    assert.equal(referenceSubmit.params.referenceText, referenceText)
    const referencePrepared = prepareStudioAction(referenceSubmit)
    assert.equal(referencePrepared.fields.referenceText, referenceText)
    assert.match(await page.locator('.no996-benchmark').innerText(), /参考创作/)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('P6 video-script: topic-only oral script without product ref, spoken-only prompter/copy, and reference gating', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate((options) => window.__configureMain(options), {
      pageId: 'video-script',
      products: [{ id: 'p1', label: '合成保温杯', version: 'v1' }],
      personas: [{ id: 'r1', label: '合成人设' }],
    })
    await page.waitForSelector('.slr-root--video')
    assert.equal((await stateOf(page)).calls.submits.length, 0)
    const primary = page.locator('[data-script-primary]')
    assert.equal(await primary.isDisabled(), true)
    const topic = '通勤保温杯为什么值得买'
    await page.fill('.slr-box__input', topic)
    await waitEnabled(page, '[data-script-primary]')

    const segments = [
      { name: '通勤痛点', purpose: '点名赶时间的人群', spoken: '早上赶时间，水还没喝就凉了。', visual: '展示空杯与冷咖啡' },
      { name: '解决办法', purpose: '给出可执行方案', spoken: '换成保温杯，出门前装好热水。', visual: '装入热水并盖上杯盖' },
    ]
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-video-1',
      sessionId: 'sess-video-1',
      turn: 1,
      seq: 6,
      items: segments.map((segment) => ({ text: JSON.stringify(segment) })),
    })
    await primary.click()
    await page.waitForFunction(() => document.querySelectorAll('.slr-script-block').length === 2)
    assert.match(await page.locator('.slr-result').innerText(), /早上赶时间/)
    let snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 1)
    const submit = snap.calls.submits[0].input
    assert.equal(submit.actionId, 'video-script:generate')
    assert.equal(submit.mode, 'generate')
    assert.equal(submit.form.topic, topic)
    assert.equal(submit.product, null, 'not choosing a product reference must not block oral script generation')
    assert.equal(submit.form.productRefId, '')
    assert.equal(submit.params.durationSec, '60')
    const prepared = prepareStudioAction(submit)
    assert.equal(prepared.fields.topic, topic)
    assert.equal(prepared.fields.durationSec, '60')
    assert.deepEqual(scriptsDomain['video-script:generate'].validate({ segments }, prepared.fields).map(JSON.parse), segments)

    await page.evaluate(() => {
      window.__copied = ''
    })
    await page.getByRole('button', { name: '复制正文', exact: true }).click()
    await page.waitForFunction(() => window.__copied.length > 0)
    const spokenCopy = await page.evaluate(() => window.__copied)
    assert.equal(spokenCopy, '早上赶时间，水还没喝就凉了。\n\n换成保温杯，出门前装好热水。')
    assert.equal(spokenCopy.includes('展示空杯与冷咖啡'), false)
    assert.equal(spokenCopy.includes('画面'), false)
    assert.equal(spokenCopy.includes('点名赶时间的人群'), false)

    await page.getByRole('button', { name: '全屏提词器', exact: true }).click()
    await page.waitForSelector('.slr-prompter')
    const prompterText = await page.locator('.slr-prompter').innerText()
    assert.match(prompterText, /早上赶时间/)
    assert.match(prompterText, /换成保温杯/)
    assert.equal(prompterText.includes('展示空杯与冷咖啡'), false)
    assert.equal(prompterText.includes('点名赶时间的人群'), false)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.slr-prompter', { state: 'detached' })

    await page.locator('.slr-modes button').filter({ hasText: '爆款复刻' }).click()
    await page.waitForSelector('.slr-breakdown-view')
    assert.equal(await page.locator('[data-script-primary]').isDisabled(), true, 'reference mode waits for a pasted reference')
    assert.match(await page.locator('[data-script-primary]').getAttribute('title'), /参考/)
    const referenceText = '参考稿原句：某人的独特经历与数字 12345'
    await page.fill('textarea[aria-label="参考口播全文"]', referenceText)
    await waitEnabled(page, '[data-script-primary]')
    const nextSegments = [
      { name: '新开场', purpose: '引入', spoken: '新的口播一', visual: '新画面一' },
      { name: '新结尾', purpose: '收束', spoken: '新的口播二', visual: '新画面二' },
    ]
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-video-2',
      items: nextSegments.map((segment) => ({ text: JSON.stringify(segment) })),
    })
    page.once('dialog', (dialog) => {
      void dialog.accept()
    })
    await page.locator('[data-script-primary]').click()
    await page.waitForFunction(() => window.__studioTest.state.draft?.data?.segments?.[0]?.spoken === '新的口播一')
    snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 2)
    const referenceSubmit = snap.calls.submits[1].input
    assert.equal(referenceSubmit.actionId, 'video-script:generate')
    assert.equal(referenceSubmit.params.refCompetitor, referenceText)
    const referencePrepared = prepareStudioAction(referenceSubmit)
    assert.equal(referencePrepared.fields.refCompetitor, referenceText)

    await page.getByRole('button', { name: '全屏提词器', exact: true }).click()
    await page.waitForSelector('.slr-prompter')
    const referencePrompter = await page.locator('.slr-prompter').innerText()
    assert.match(referencePrompter, /新的口播一/)
    assert.equal(referencePrompter.includes('参考稿原句'), false)
    assert.equal(referencePrompter.includes('新画面一'), false)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.slr-prompter', { state: 'detached' })
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('P6 live-script stays on the shared flow and keeps interaction cues in its teleprompter', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.evaluate((options) => window.__configureMain(options), {
      pageId: 'live-script',
      products: [{ id: 'p1', label: '合成护手霜', version: 'v1' }],
    })
    await page.waitForSelector('.slr-root--live')
    await page.fill('.slr-box__input', '秋冬护手霜直播')
    await waitEnabled(page, '.slr-box__go')
    const segments = [
      { name: '开场', purpose: '暖场', spoken: '欢迎来到直播间。', action: '挥手互动' },
      { name: '促单', purpose: '成交', spoken: '现在下单更划算。', action: '展示福利牌' },
    ]
    await setOutcome(page, {
      status: 'completed',
      receiptId: 'run-live-1',
      items: segments.map((segment) => ({ text: JSON.stringify(segment) })),
    })
    await page.locator('.slr-box__go').click()
    await page.waitForFunction(() => document.querySelectorAll('.slr-tl__block').length === 2)
    const snap = await stateOf(page)
    assert.equal(snap.calls.submits.length, 1)
    const submit = snap.calls.submits[0].input
    assert.equal(submit.actionId, 'live-script:generate')
    assert.equal(submit.form.topic, '秋冬护手霜直播')
    assert.equal(submit.params.interactionNodes, '3')
    assert.equal(submit.params.refCompetitor, '')
    assert.equal(await page.locator('.slr-ref-box').count(), 0)
    const prepared = prepareStudioAction(submit)
    assert.equal(prepared.fields.topic, '秋冬护手霜直播')
    assert.deepEqual(scriptsDomain['live-script:generate'].validate({ segments }, prepared.fields).map(JSON.parse), segments)

    await page.getByRole('button', { name: '全屏提词器', exact: true }).first().click()
    await page.waitForSelector('.slr-prompter')
    const prompterText = await page.locator('.slr-prompter').innerText()
    assert.match(prompterText, /欢迎来到直播间/)
    assert.match(prompterText, /互动与动作：/)
    assert.match(prompterText, /挥手互动/)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.slr-prompter', { state: 'detached' })
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
