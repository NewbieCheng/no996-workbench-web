/**
 * P1 建立人设真浏览器回归（合成 adapter，无宿主/模型/真实存储）：
 * 验证 persona:intro 的 12 条有序 items 回填、来源区分、待补充拒绝、
 * 三页签只渲染当前组 4 项、点页签不确认不重跑、逐组确认自动进入下一组与已全部确认。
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

let server = null
let baseUrl = ''
let browser = null
let bundleCode = ''
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import RestoredPersonaStudio from './plugins/workbench-brand/src/client/studios/restored/persona.tsx'

let root = null

window.__mountPersona = (opts) => {
  const calls = { submits: [], notify: [], aborted: 0 }
  window.__personaCalls = calls
  const adapter = {
    id: 'persona-browser-synthetic-adapter',
    status: () => ({ state: 'ready' }),
    submit: (input, options) => {
      calls.submits.push({
        pageId: input.pageId,
        actionId: input.actionId,
        methodId: input.methodId,
        topic: input.form?.topic,
        params: input.params,
      })
      options.signal.addEventListener('abort', () => { calls.aborted += 1 })
      return new Promise((resolveSubmit) => {
        const timer = setTimeout(() => resolveSubmit(opts.outcome), opts.delayMs ?? 0)
        options.signal.addEventListener('abort', () => {
          clearTimeout(timer)
          resolveSubmit(opts.outcome)
        })
      })
    },
  }
  const context = { spaceId: 'persona-browser-space', execution: adapter }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
  }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(RestoredPersonaStudio, { context, actions, injectStyle: true }))
}

window.__unmountPersona = () => {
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
        sourcefile: 'persona-intro-browser-harness.tsx',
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
    bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>persona test</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
        return
      }
      if (request.url?.startsWith('/api/') || request.url?.startsWith('/local/')) {
        response.writeHead(503, { 'content-type': 'application/json; charset=utf-8' })
        response.end(JSON.stringify({ error: '测试空间未绑定知识库/记忆服务' }))
        return
      }
      response.writeHead(404)
      response.end('not found')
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

async function openPersona(t) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport: { width: 1360, height: 960 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mountPersona === 'function')
  return { context, page, errors }
}

async function mountWithOutcome(page, outcome, delayMs = 0) {
  await page.evaluate(({ outcome: result, delayMs: delay }) => {
    window.__mountPersona({ outcome: result, delayMs: delay })
  }, { outcome, delayMs })
  await page.waitForSelector('[data-persona-view="home"]')
  await page.waitForSelector('[data-persona-intro-input]')
}

const INTRO_ITEMS = [
  '茶叶零售',
  '茶店店长',
  '春茶礼盒',
  '原产地直采',
  '25-40 岁',
  '100-300 元/次',
  '杭州',
  '附近上班族',
  '日常口粮茶',
  '怕买到陈茶',
  '想喝到新鲜春茶',
  '不懂怎么保存',
]

async function runIntro(page, intro) {
  await page.fill('[data-persona-intro-input]', intro)
  await page.click('[data-persona-generate]')
  await page.waitForFunction(() => {
    const status = document.querySelector('.persona-intro-card__status')
    const button = document.querySelector('[data-persona-generate]')
    return Boolean(status?.textContent?.includes('已生成 12 项人设档案') && button && !button.disabled)
  })
  // AI results only enter the candidate queue; explicitly apply them to the draft.
  await page.waitForSelector('[data-studio-candidate-review]')
  await page.click('[data-candidate-apply-all]')
  await page.waitForFunction(() => !document.querySelector('[data-studio-candidate-review]'))
}

test('合成适配器返回 12 条合法 items：来源区分、页签切换不确认不重跑、逐组确认自动下一组直至全部确认', async (t) => {
  const session = await openPersona(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await mountWithOutcome(page, {
      status: 'completed',
      receiptId: 'r-persona-ok',
      items: INTRO_ITEMS.map((text) => ({ text })),
    })
    const intro = '我是茶店店长，主要帮附近上班族选春茶礼盒，店在杭州。'
    await runIntro(page, intro)

    const calls = await page.evaluate(() => window.__personaCalls)
    assert.equal(calls.submits.length, 1)
    assert.equal(calls.submits[0].actionId, 'persona:intro')
    assert.equal(calls.submits[0].pageId, 'persona')
    assert.match(calls.submits[0].params.conversation, /茶店店长/)
    const statusText = await page.locator('.persona-intro-card__status').innerText()
    assert.match(statusText, /已生成 12 项人设档案/)

    // 首屏只渲染第一组 4 项，三组页签都在。
    assert.equal(await page.locator('[data-persona-field]').count(), 4)
    assert.equal(await page.locator('[data-persona-intro-group]').count(), 1)
    assert.equal(await page.locator('[data-persona-intro-group="0"]').count(), 1)
    assert.deepEqual(
      await page.locator('[data-persona-field]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-persona-field'))),
      ['所属行业', '职业身份', '核心产品/服务', '业务特色'],
    )
    assert.deepEqual(
      await page.locator('[data-persona-intro-tab]').evaluateAll((nodes) => nodes.map((node) => node.textContent.replace(/\s+/g, ' ').trim())),
      ['个人基础信息已确认 0/4已填写 4/4', '目标用户画像已确认 0/4已填写 4/4', '用户特征已确认 0/4已填写 4/4'],
    )

    // 回填值与来源：有依据标来自你的描述；无依据标补全示例 · 待确认。
    const field = (label) => page.locator(`[data-persona-field="${label}"]`)
    assert.match(await field('所属行业').innerText(), /茶叶零售/)
    assert.match(await field('所属行业').innerText(), /补全示例 · 待确认/)
    assert.match(await field('职业身份').innerText(), /茶店店长/)
    assert.match(await field('职业身份').innerText(), /来自你的描述/)
    assert.equal(await field('职业身份').locator('.persona-field-source.is-user').count(), 1)
    assert.match(await field('核心产品/服务').innerText(), /春茶礼盒/)
    assert.match(await field('核心产品/服务').innerText(), /来自你的描述/)
    assert.match(await field('业务特色').innerText(), /原产地直采/)
    assert.match(await field('业务特色').innerText(), /补全示例 · 待确认/)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 0 \/ 12/)

    // 点第二个页签：只渲染该组 4 项，不确认、不重跑。
    await page.click('[data-persona-intro-tab="1"]')
    await page.waitForSelector('[data-persona-intro-group="1"]')
    assert.equal(await page.locator('[data-persona-intro-group]').count(), 1)
    assert.deepEqual(
      await page.locator('[data-persona-field]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-persona-field'))),
      ['年龄段', '客户单次消费水平', '地域', '职业特征'],
    )
    assert.equal(await page.getAttribute('[data-persona-intro-tab="1"]', 'aria-selected'), 'true')
    assert.equal(await page.getAttribute('[data-persona-intro-tab="0"]', 'aria-selected'), 'false')
    assert.match(await field('地域').innerText(), /杭州/)
    assert.match(await field('地域').innerText(), /来自你的描述/)
    assert.match(await field('年龄段').innerText(), /补全示例 · 待确认/)
    assert.equal(await page.locator('[data-persona-field]').count(), 4)
    assert.equal(await page.locator('[data-persona-confirm-group-index="0"]').count(), 0)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1, '点页签不得重跑模型')
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 0 \/ 12/, '点页签不得确认')

    // 点第三个页签同样只展示该组 4 项。
    await page.click('[data-persona-intro-tab="2"]')
    await page.waitForSelector('[data-persona-intro-group="2"]')
    assert.deepEqual(
      await page.locator('[data-persona-field]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-persona-field'))),
      ['现状', '困扰', '需求', '障碍'],
    )
    assert.equal(await page.locator('[data-persona-field]').count(), 4)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 0 \/ 12/)

    // 回到第一组确认：自动进入下一组（页签 2），不重跑、不写知识库/记忆。
    await page.click('[data-persona-intro-tab="0"]')
    await page.waitForSelector('[data-persona-intro-group="0"]')
    await page.click('[data-persona-confirm-group]')
    await page.waitForSelector('[data-persona-intro-group="1"]')
    assert.equal(await page.getAttribute('[data-persona-intro-tab="1"]', 'aria-selected'), 'true')
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 4 \/ 12/)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1)
    assert.equal(await page.locator('[data-persona-all-confirmed]').count(), 0)

    // 第二组确认：自动进入末组。
    await page.click('[data-persona-confirm-group]')
    await page.waitForSelector('[data-persona-intro-group="2"]')
    assert.equal(await page.getAttribute('[data-persona-intro-tab="2"]', 'aria-selected'), 'true')
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 8 \/ 12/)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1)
    assert.equal(await page.locator('[data-persona-all-confirmed]').count(), 0)

    // 末组确认：12 项全确认后才显示「已全部确认」，确认按钮禁用。
    await page.click('[data-persona-confirm-group]')
    await page.waitForSelector('[data-persona-all-confirmed]')
    assert.equal(await page.locator('[data-persona-all-confirmed]').count(), 1)
    assert.equal((await page.locator('[data-persona-all-confirmed]').innerText()).trim(), '已全部确认')
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 12 \/ 12/)
    assert.equal(await page.isDisabled('[data-persona-confirm-group]'), true)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1)
    // 无业务存储时保存只提示未保存，不写知识库/MyBrain，也不破坏当前档案。
    const notify = (await page.evaluate(() => window.__personaCalls)).notify
    assert.ok(notify.some((item) => item.tone === 'success' && item.message.includes('12 项信息均已确认')))
    assert.equal(errors.length, 0, `页面不应有未捕获错误：${errors.join(' | ')}`)
  } finally {
    await context.close()
  }
})

test('待补充值不计确认、不标来自用户，确认本组被中文提示拒绝；手改补全后再确认通过', async (t) => {
  const session = await openPersona(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const pendingItems = [...INTRO_ITEMS]
    pendingItems[0] = '茶店店长'
    pendingItems[1] = '待补充：缺少身份证据'
    pendingItems[2] = '春茶礼盒'
    await mountWithOutcome(page, { status: 'completed', receiptId: 'r-persona-pending', items: pendingItems.map((text) => ({ text })) })
    await runIntro(page, '我是茶店店长，卖春茶礼盒。')

    const field = (label) => page.locator(`[data-persona-field="${label}"]`)
    assert.equal(await field('职业身份').locator('.persona-field-tag').innerText(), '待补充')
    assert.equal(await field('职业身份').locator('.persona-field-source').count(), 0, '待补充不得展示来源为来自用户')
    assert.match(await field('职业身份').innerText(), /待补充：缺少身份证据/)
    assert.match(await field('所属行业').innerText(), /来自你的描述/)
    assert.match(await field('核心产品/服务').innerText(), /来自你的描述/)
    assert.match(await field('业务特色').innerText(), /补全示例 · 待确认/)
    // 待补充不计已填写/已确认：第一组 3/4 已填写，总体已确认 0/12。
    assert.match(await page.locator('[data-persona-intro-tab="0"]').innerText(), /已确认 0\/4/)
    assert.match(await page.locator('[data-persona-intro-tab="0"]').innerText(), /已填写 3\/4/)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 0 \/ 12/)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已填写 11 \/ 12/)

    // 直接确认本组：被拒绝并给出中文提示，停在第一组且未确认任何一项。
    await page.click('[data-persona-confirm-group]')
    await page.waitForFunction(() => window.__personaCalls.notify.some((item) => item.message.includes('请先补齐本组再确认')))
    const warning = (await page.evaluate(() => window.__personaCalls.notify)).find((item) => item.message.includes('请先补齐本组再确认'))
    assert.match(warning.message, /请先补齐本组再确认/)
    assert.match(warning.message, /职业身份/)
    assert.match(warning.message, /待补充/)
    assert.equal(await page.locator('[data-persona-intro-group="0"]').count(), 1)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 0 \/ 12/)

    // 点编辑弹窗把待补充改为真实值：确认此项后可正常确认本组并自动进入下一组。
    await page.click('[data-persona-field="职业身份"] [data-persona-field-edit]')
    await page.waitForSelector('[data-persona-field-editor]')
    await page.fill('[data-persona-field-editor]', '茶店店长')
    await page.click('.persona-create-form button:has-text("确认此项")')
    await page.waitForFunction(() => document.querySelector('[data-persona-field="职业身份"] .persona-field-tag')?.textContent === '已确认')
    assert.match(await field('职业身份').innerText(), /来自你的描述/)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 1 \/ 12/)
    await page.click('[data-persona-confirm-group]')
    await page.waitForSelector('[data-persona-intro-group="1"]')
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 4 \/ 12/)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1)
    assert.equal(errors.length, 0, `页面不应有未捕获错误：${errors.join(' | ')}`)
  } finally {
    await context.close()
  }
})

test('生成在途切换到新建空白人设后，迟到结果不得覆盖新草稿', async (t) => {
  const session = await openPersona(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await mountWithOutcome(page, {
      status: 'completed',
      receiptId: 'r-persona-switch',
      items: INTRO_ITEMS.map((text) => ({ text })),
    }, 800)
    // 新建空白草稿会确认替换当前内容；测试内自动接受。
    page.on('dialog', (dialog) => { void dialog.accept() })
    await page.fill('[data-persona-intro-input]', '我是茶店店长，卖春茶礼盒。')
    await page.click('[data-persona-generate]')
    // 生成尚未返回时切换到空白人设：原请求结果必须作废。
    await page.click('[data-persona-new]')
    await page.waitForFunction(() => {
      const input = document.querySelector('[data-persona-intro-input]')
      const button = document.querySelector('[data-persona-generate]')
      return input && input.value === '' && button && !button.disabled
    })
    // 等待原延迟结果到达：新草稿仍应为空白，不得被旧结果回填。
    await page.waitForTimeout(1500)
    assert.equal((await page.evaluate(() => window.__personaCalls)).submits.length, 1)
    assert.equal(await page.inputValue('[data-persona-intro-input]'), '')
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已确认 0 \/ 12/)
    assert.match(await page.locator('.persona-archive-card__progress').innerText(), /已填写 0 \/ 12/)
    const field = (label) => page.locator(`[data-persona-field="${label}"]`)
    assert.match(await field('所属行业').innerText(), /尚未填写/)
    assert.equal((await field('所属行业').innerText()).includes('茶叶零售'), false)
    assert.match(await page.locator('[data-persona-generate]').innerText(), /AI 补全人设/)
    assert.equal(errors.length, 0, `页面不应有未捕获错误：${errors.join(' | ')}`)
  } finally {
    await context.close()
  }
})
