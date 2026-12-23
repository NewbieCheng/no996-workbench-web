/**
 * A1 copy pilot: restored 爆款标题 and 朋友圈 pages delegate to the shared
 * clipboard helper while keeping their own success/failure feedback.
 *
 * Browser tests mount the real StudioHost bundle with synthetic host actions.
 * navigator.clipboard and document.execCommand are stubbed in-page so each
 * copy path (success, rejection + fallback, degraded API, complete failure)
 * can be observed without real clipboard permissions, network or storage.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'

const clipboard = await import('../../../plugins/workbench-brand/src/client/studios/clipboard.ts')

let server = null
let baseUrl = ''
let browser = null
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { copyTextToClipboard } from './plugins/workbench-brand/src/client/studios/clipboard.ts'
import { RestoredTitlesStudio } from './plugins/workbench-brand/src/client/studios/restored/titles.tsx'
import { RestoredMomentsStudio } from './plugins/workbench-brand/src/client/studios/restored/moments.tsx'

let root = null

window.__copy = {
  mode: 'ok',
  fallback: 'ok',
  writes: [],
  rejects: 0,
  commands: [],
  fallbackValues: [],
  reset(mode, fallback) {
    this.mode = mode
    this.fallback = fallback
    this.writes = []
    this.rejects = 0
    this.commands = []
    this.fallbackValues = []
  },
}

Object.defineProperty(navigator, 'clipboard', {
  configurable: true,
  get() {
    const control = window.__copy
    if (!control || control.mode === 'none') return undefined
    return {
      writeText: async (text) => {
        if (control.mode === 'reject') {
          control.rejects += 1
          throw new Error('clipboard denied')
        }
        control.writes.push(text)
      },
    }
  },
})

document.execCommand = (command) => {
  const control = window.__copy
  control.commands.push(command)
  const areas = Array.from(document.querySelectorAll('textarea[readonly]'))
  const area = areas.find((node) => node.style.position === 'fixed')
  control.fallbackValues.push(area ? area.value : null)
  if (control.fallback === 'throw') throw new Error('execCommand denied')
  return control.fallback === 'ok'
}

window.__mount = (pageId) => {
  const calls = { notify: [], handoff: [] }
  window.__calls = calls
  if (!root) root = createRoot(document.getElementById('root'))
  const Page = pageId === 'titles' ? RestoredTitlesStudio : RestoredMomentsStudio
  root.render(React.createElement(Page, {
    key: pageId,
    context: { spaceId: 'copy-pilot-space', projectId: 'copy-pilot-project' },
    actions: {
      notify: (message, tone) => calls.notify.push({ message, tone }),
      bringToConversation: (value) => calls.handoff.push(value),
      onBack: () => {},
    },
  }))
}

window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}

window.__helperCopy = async (text) => {
  const result = await copyTextToClipboard(text)
  return {
    ...result,
    writes: window.__copy.writes.slice(),
    commands: window.__copy.commands.slice(),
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
        sourcefile: 'studio-copy-pilot-harness.tsx',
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
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>copy pilot</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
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
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mount === 'function')
  return { context, page, errors }
}

async function mount(page, pageId) {
  await page.evaluate((id) => {
    window.__unmount()
    window.__mount(id)
  }, pageId)
  await page.waitForSelector(`[data-studio-page="${pageId}"]`)
}

async function resetCopy(page, mode, fallback) {
  await page.evaluate(([nextMode, nextFallback]) => {
    window.__copy.reset(nextMode, nextFallback)
    window.__calls.notify.length = 0
  }, [mode, fallback])
}

async function readCopyState(page) {
  return page.evaluate(() => ({
    mode: window.__copy.mode,
    fallback: window.__copy.fallback,
    writes: window.__copy.writes.slice(),
    rejects: window.__copy.rejects,
    commands: window.__copy.commands.slice(),
    fallbackValues: window.__copy.fallbackValues.slice(),
    notify: window.__calls.notify.map((entry) => ({ message: entry.message, tone: entry.tone })),
    readonlyAreas: document.querySelectorAll('textarea[readonly]').length,
  }))
}

async function waitForNotify(page) {
  await page.waitForFunction(() => window.__calls.notify.length > 0)
}

async function addTitle(page, text) {
  const before = await page.locator('[data-title-item]').count()
  await page.fill('.tl-composer textarea', text)
  await page.locator('.tl-composer button[type="submit"]').click()
  await page.waitForFunction((count) => document.querySelectorAll('[data-title-item]').length === count, before + 1)
}

async function clickTitleCopy(page, index) {
  await page.locator('[data-title-item]').nth(index).locator('.tl-card__side button').first().click()
}

async function addMomentCopy(page, topic, body) {
  await page.fill('[aria-label="选题 / 主题"]', topic)
  await page.fill('[aria-label="朋友圈正文"]', body)
  await page.getByRole('button', { name: '添加文案草稿' }).click()
  await page.waitForSelector('[data-copy-item]')
}

async function clickMomentCopy(page) {
  await page.locator('[data-copy-item]').first().locator('.mm-contentCard__actions button').first().click()
}

test('blank copy requests are refused honestly and blank drafts cannot be queued', async (t) => {
  const empty = await clipboard.copyTextToClipboard('')
  assert.equal(empty.ok, false)
  assert.equal(empty.error, '没有可复制的内容。')
  const trimmedBlank = await clipboard.copyTextToClipboard('  \n\t  '.trim())
  assert.equal(trimmedBlank.ok, false)
  assert.equal(trimmedBlank.error, '没有可复制的内容。')

  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await mount(page, 'titles')
    await resetCopy(page, 'ok', 'ok')
    await page.fill('.tl-composer textarea', '   \n\t  ')
    await page.locator('.tl-composer button[type="submit"]').click()
    await waitForNotify(page)
    assert.deepEqual((await readCopyState(page)).notify, [
      { message: '请先输入一条标题草稿。', tone: 'info' },
    ])
    assert.equal(await page.locator('[data-title-item]').count(), 0)

    const blankHelper = await page.evaluate(() => window.__helperCopy('  \t\n '.trim()))
    assert.equal(blankHelper.ok, false)
    assert.match(blankHelper.error, /没有可复制的内容/)
    const titlesState = await readCopyState(page)
    assert.deepEqual(titlesState.writes, [])
    assert.deepEqual(titlesState.commands, [])
    assert.equal(titlesState.rejects, 0)

    await mount(page, 'moments')
    await resetCopy(page, 'ok', 'ok')
    await page.locator('.mm-resultsBar').getByRole('tab', { name: /当天文案/ }).click()
    await page.waitForSelector('[aria-label="朋友圈正文"]')
    await page.fill('[aria-label="朋友圈正文"]', '   \n\t  ')
    assert.equal(await page.getByRole('button', { name: '添加文案草稿' }).isDisabled(), true)
    await page.fill('[aria-label="朋友圈正文"]', '   \n\t  ')
    const momentsState = await readCopyState(page)
    assert.deepEqual(momentsState.writes, [])
    assert.deepEqual(momentsState.commands, [])
    assert.equal(await page.locator('[data-copy-item]').count(), 0)

    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('titles keeps trimmed copy, fallback, and honest failure feedback through the shared helper', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await mount(page, 'titles')
    await addTitle(page, '  带空格的标题  ')
    await addTitle(page, '拒绝后降级标题')
    await addTitle(page, '完全失败标题')
    assert.deepEqual(await page.locator('.tl-card__title').allTextContents(), [
      '带空格的标题',
      '拒绝后降级标题',
      '完全失败标题',
    ])

    // 1) navigator.clipboard success, clipboard receives trimmed text.
    await resetCopy(page, 'ok', 'ok')
    await clickTitleCopy(page, 0)
    await waitForNotify(page)
    let state = await readCopyState(page)
    assert.deepEqual(state.writes, ['带空格的标题'])
    assert.deepEqual(state.commands, [])
    assert.deepEqual(state.notify, [{ message: '已复制：带空格的标题', tone: 'success' }])
    await page.waitForFunction(() => document.querySelector('[data-title-item] .tl-card__side button')?.textContent?.includes('已复制'))

    // 2) copy-all keeps the numbered single-line format and trims the payload.
    await resetCopy(page, 'ok', 'ok')
    await page.getByRole('button', { name: '复制全部' }).click()
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.deepEqual(state.writes, ['1. 带空格的标题\n2. 拒绝后降级标题\n3. 完全失败标题'])
    assert.deepEqual(state.commands, [])
    assert.deepEqual(state.notify, [{ message: '已复制 3 条本地标题草稿。', tone: 'success' }])

    // 3) clipboard rejects -> hidden textarea + execCommand('copy') succeeds.
    await resetCopy(page, 'reject', 'ok')
    await clickTitleCopy(page, 1)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.equal(state.rejects, 1)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['拒绝后降级标题'])
    assert.deepEqual(state.notify, [{ message: '已复制：拒绝后降级标题', tone: 'success' }])
    assert.equal(state.readonlyAreas, 0)
    await page.waitForFunction(() => document.querySelectorAll('[data-title-item]')[1]?.querySelector('.tl-card__side button')?.textContent?.includes('已复制'))

    // 4) clipboard API missing -> degraded to execCommand fallback and still succeeds.
    await resetCopy(page, 'none', 'ok')
    await clickTitleCopy(page, 0)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.equal(state.rejects, 0)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['带空格的标题'])
    assert.deepEqual(state.notify, [{ message: '已复制：带空格的标题', tone: 'success' }])
    assert.equal(state.readonlyAreas, 0)

    // 5) clipboard rejects and execCommand returns false -> honest failure, no copied badge.
    await resetCopy(page, 'reject', 'false')
    await clickTitleCopy(page, 2)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.equal(state.rejects, 1)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['完全失败标题'])
    assert.deepEqual(state.notify, [{ message: '复制失败，请手动选取文字复制。', tone: 'error' }])
    assert.equal(state.readonlyAreas, 0)
    assert.equal((await page.locator('[data-title-item]').nth(2).locator('.tl-card__side button').first().textContent()).trim(), '复制')

    // 6) clipboard API missing and execCommand throws -> same honest failure with cleanup.
    await resetCopy(page, 'none', 'throw')
    await clickTitleCopy(page, 2)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['完全失败标题'])
    assert.deepEqual(state.notify, [{ message: '复制失败，请手动选取文字复制。', tone: 'error' }])
    assert.equal(state.readonlyAreas, 0)
    assert.equal((await page.locator('[data-title-item]').nth(2).locator('.tl-card__side button').first().textContent()).trim(), '复制')

    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('moments keeps trimmed copy, fallback, and honest failure feedback through the shared helper', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await mount(page, 'moments')
    await page.locator('.mm-resultsBar').getByRole('tab', { name: /当天文案/ }).click()
    await page.waitForSelector('[aria-label="朋友圈正文"]')
    await addMomentCopy(page, '  测试选题  ', '  第一行正文\n第二行  ')
    assert.equal(await page.locator('[data-copy-item] .mm-contentCard__body').first().textContent(), '第一行正文\n第二行')

    // 1) navigator.clipboard success.
    await resetCopy(page, 'ok', 'ok')
    await clickMomentCopy(page)
    await waitForNotify(page)
    let state = await readCopyState(page)
    assert.deepEqual(state.writes, ['第一行正文\n第二行'])
    assert.deepEqual(state.commands, [])
    assert.deepEqual(state.notify, [{ message: '已复制：测试选题', tone: 'success' }])

    // 2) clipboard rejects -> fallback succeeds.
    await resetCopy(page, 'reject', 'ok')
    await clickMomentCopy(page)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.equal(state.rejects, 1)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['第一行正文\n第二行'])
    assert.deepEqual(state.notify, [{ message: '已复制：测试选题', tone: 'success' }])
    assert.equal(state.readonlyAreas, 0)

    // 3) clipboard API missing -> degraded to execCommand and succeeds.
    await resetCopy(page, 'none', 'ok')
    await clickMomentCopy(page)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['第一行正文\n第二行'])
    assert.deepEqual(state.notify, [{ message: '已复制：测试选题', tone: 'success' }])
    assert.equal(state.readonlyAreas, 0)

    // 4) clipboard rejects and execCommand returns false -> honest failure.
    await resetCopy(page, 'reject', 'false')
    await clickMomentCopy(page)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.equal(state.rejects, 1)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['第一行正文\n第二行'])
    assert.deepEqual(state.notify, [{ message: '复制失败，请手动选取文字复制。', tone: 'error' }])
    assert.equal(state.readonlyAreas, 0)

    // 5) clipboard API missing and execCommand throws -> honest failure with cleanup.
    await resetCopy(page, 'none', 'throw')
    await clickMomentCopy(page)
    await waitForNotify(page)
    state = await readCopyState(page)
    assert.deepEqual(state.writes, [])
    assert.deepEqual(state.commands, ['copy'])
    assert.deepEqual(state.fallbackValues, ['第一行正文\n第二行'])
    assert.deepEqual(state.notify, [{ message: '复制失败，请手动选取文字复制。', tone: 'error' }])
    assert.equal(state.readonlyAreas, 0)

    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('both restored pages import the shared clipboard helper and no longer duplicate it', () => {
  for (const file of ['titles.tsx', 'moments.tsx']) {
    const source = read(`${RESTORED_DIR}/${file}`)
    assert.match(source, /import \{ copyTextToClipboard \} from '\.\.\/clipboard\.ts'/, `${file} must import the shared helper`)
    assert.equal(/\basync function copyText\b/.test(source), false, `${file} still defines its own copyText`)
    assert.equal(source.includes('navigator.clipboard'), false, `${file} still reads navigator.clipboard directly`)
    assert.equal(source.includes('execCommand'), false, `${file} still runs its own textarea fallback`)
    assert.match(source, /copyTextToClipboard\([^\n]*\.trim\(\)\)/, `${file} must pass trimmed text to the helper`)
    assert.match(source, /if \(!result\.ok\)/, `${file} must branch on the structured CopyResult.ok`)
    assert.ok(source.includes("notify(actions, '复制失败，请手动选取文字复制。', 'error')"), `${file} must keep its failure message`)
  }
})
