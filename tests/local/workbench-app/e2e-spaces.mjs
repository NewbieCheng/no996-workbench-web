import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/lead-p1/e2e-spaces')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const dataRoot = resolve(outDir, 'data')
const logs = []
const assertions = []
function log(...args) { const line = args.map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' '); logs.push(line); console.log(line) }
function check(name, condition, detail = '') { assertions.push({ name, ok: Boolean(condition), detail }); if (!condition) throw new Error(`ASSERT_FAILED ${name} ${detail}`) }
const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root, dataRoot, port: 0, bootstrapCode: 'e2e-spaces-bootstrap-0123456789abcdef', autoEnter: true,
  onEvent: (event) => log('EVENT', event),
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', { controlUrl: service.controlUrl, defaultSpaceId: service.defaultSpaceId, plugins: service.pluginSummary.rows.map((r) => r.id), startupMs: Date.now() - startedAt })
let browser
let closed = false
try {
  browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = []
  const badResponses = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 500)))
  page.on('response', (r) => { if (r.status() >= 400) badResponses.push({ url: r.url().replace(/\?.*$/, '').replace(/http:\/\/127\.0\.0\.1:(\d+)/, 'http://127.0.0.1:<port>'), status: r.status() }) })

  // 1) 首启：控制面自动换票 → 默认空间官方 Host（平面指挥）
  const t0 = Date.now()
  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForTimeout(1500)
  const originA = new URL(page.url()).origin
  const landingMs = Date.now() - t0
  const landing = await page.evaluate(() => ({
    title: document.title, text: document.body.innerText.slice(0, 3000),
    dialogs: document.querySelectorAll('[role="dialog"], dialog, [aria-modal="true"]').length,
    hasBrandMark: !!document.querySelector('[data-no996-mark], .no996-brand-mark, svg[class*="no996"]'),
    hasMemoryEntry: /\u8bb0\u5fc6/.test(document.body.innerText),
    hasPreviewEntry: /(\u5168\u90e8\u89c6\u56fe|\u5de5\u4f5c\u53f0\u89c6\u56fe)/.test(document.body.innerText),
  }))
  await page.screenshot({ path: resolve(outDir, '01-space-a-landing.png') })
  check('A landing title is brand', landing.title === '不加班 AI 工作台')
  check('A landing has no blocking dialog', landing.dialogs === 0, `dialogs=${landing.dialogs}`)
  check('A landing is plane command', landing.text.includes('平面指挥') && landing.text.includes('把今天的工作'))
  check('A sidebar memory entry present', landing.hasMemoryEntry)
  check('A preview views entry is not in production sidebar', landing.hasPreviewEntry === false)
  const businessA = await page.evaluate(async () => {
    const overview = await fetch('/local/v1/system/overview')
    const catalog = await fetch('/local/v1/capabilities/catalog')
    return { overview: overview.status, catalog: catalog.status, overviewJson: await overview.text().then((t) => t.slice(0, 160)), catalogJson: await catalog.text().then((t) => t.slice(0, 160)) }
  })
  check('A business host system overview 200', businessA.overview === 200, `status=${businessA.overview}`)
  check('A business host capability catalog 200', businessA.catalog === 200, `status=${businessA.catalog}`)
  log('BUSINESS_A', businessA)
  log('LANDING_A', { originA, landingMs, title: landing.title, dialogs: landing.dialogs })

  // 2) 在 A 的记忆插件写入一条真实测试记忆
  await page.getByText('记忆', { exact: true }).last().click()
  await page.waitForSelector('button:has-text("新建记忆")', { timeout: 15000 })
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: /新建记忆/ }).first().click()
  await page.locator('input[placeholder="一句话说明这条记忆"]').fill('空间A私有测试记忆')
  await page.locator('textarea[placeholder^="记忆内容"]').fill('仅属于空间 A 的隔离测试内容，不应在空间 B 出现。')
  await page.screenshot({ path: resolve(outDir, '02-space-a-memory-editor.png') })
  await page.getByRole('button', { name: '保存记忆' }).click()
  await page.waitForFunction(() => document.body.innerText.includes('空间A私有测试记忆') && !document.body.innerText.includes('保存中'), null, { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(1000)
  const memA = await page.evaluate(async () => {
    const r = await fetch('/api/workbench-memory/brain/snapshot', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: '{}' })
    const text = await r.text()
    return { status: r.status, containsTitle: text.includes('空间A私有测试记忆'), length: text.length, bodyText: document.body.innerText.slice(0, 2500) }
  })
  await page.screenshot({ path: resolve(outDir, '03-space-a-memory-saved.png') })
  check('A memory API is 200', memA.status === 200, `status=${memA.status}`)
  check('A memory persisted to A data root', memA.containsTitle, JSON.stringify(memA).slice(0, 500))
  const snapshotAFile = resolve(dataRoot, 'spaces', 'space-main', 'workbench', 'MyBrain')
  log('MEMORY_A', { status: memA.status, containsTitle: memA.containsTitle, expectedRoot: snapshotAFile })

  // 3) 回控制面新建空间 B 并进入
  await page.goto(service.controlUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('#create-form', { timeout: 15000 })
  await page.waitForTimeout(1200)
  const controlRestored = await page.evaluate(() => document.body.innerText.includes('默认工作区') && !!document.querySelector('article.space-card'))
  check('control page restores authorized session after returning', controlRestored)
  await page.fill('#space-label', '空间B')
  await page.locator('#create-form button[type="submit"]').click()
  await page.waitForSelector('article.space-card:has-text("空间B")', { timeout: 15000 })
  await page.screenshot({ path: resolve(outDir, '04-control-two-spaces.png') })
  const tB = Date.now()
  await page.locator('article.space-card:has-text("空间B") button:has-text("进入空间")').click()
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForTimeout(1500)
  const originB = new URL(page.url()).origin
  const landingB = await page.evaluate(() => ({ title: document.title, text: document.body.innerText.slice(0, 1800) }))
  await page.screenshot({ path: resolve(outDir, '05-space-b-landing.png') })
  check('B is a distinct official Host authority', originB !== originA && originB !== controlOrigin, `${originA} vs ${originB}`)
  check('B landing title is brand', landingB.title === '不加班 AI 工作台')
  check('B landing has no A memory title', !landingB.text.includes('空间A私有测试记忆'))

  // 4) 在 B 打开记忆插件：必须空库且不含 A 标题
  await page.getByText('记忆', { exact: true }).last().click()
  await page.waitForSelector('button:has-text("新建记忆")', { timeout: 15000 })
  await page.waitForTimeout(1500)
  const memB = await page.evaluate(async () => {
    const r = await fetch('/api/workbench-memory/brain/snapshot', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: '{}' })
    const text = await r.text()
    return { status: r.status, containsTitle: text.includes('空间A私有测试记忆'), length: text.length, bodyText: document.body.innerText.slice(0, 2200) }
  })
  await page.screenshot({ path: resolve(outDir, '06-space-b-memory-empty.png') })
  check('B memory API is 200', memB.status === 200, `status=${memB.status}`)
  check('B memory does not expose A private record', !memB.containsTitle && !memB.bodyText.includes('空间A私有测试记忆'))
  check('B memory starts empty', memB.bodyText.includes('共 0 条'), memB.bodyText.slice(0, 500))
  log('MEMORY_B', { status: memB.status, containsTitle: memB.containsTitle, hasZero: memB.bodyText.includes('共 0 条') })

  // 5) 回到控制面，再切回 A：原实例仍运行、A 记忆仍在
  await page.goto(service.controlUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('article.space-card', { timeout: 15000 })
  await page.waitForTimeout(1000)
  const cards = await page.locator('article.space-card').allInnerTexts()
  log('CONTROL_CARDS_RETURN', cards.map((c) => c.slice(0, 120)))
  const aStillRunning = cards.some((c) => c.includes('默认工作区') && c.includes('运行中'))
  log('A_STILL_RUNNING_CARD', { aStillRunning })
  await page.locator('article.space-card:has-text("默认工作区") button:has-text("进入空间"), article.space-card:has-text("默认工作区") button:has-text("回到该空间")').first().click()
  await page.waitForFunction((origin) => location.origin === origin, originA, { timeout: 30000 })
  await page.waitForTimeout(2500)
  const backA = await page.evaluate(() => ({ title: document.title, origin: location.origin, text: document.body.innerText.slice(0, 1800) }))
  log('BACK_TO_A', { origin: backA.origin, title: backA.title, bodyStart: backA.text.slice(0, 120) })
  check('A→B→A returns to original A Host origin', backA.origin === originA)
  // A 记忆仍可读（重新进入记忆面板）
  await page.getByText('记忆', { exact: true }).last().click()
  await page.waitForSelector('button:has-text("新建记忆")', { timeout: 15000 })
  await page.waitForTimeout(1500)
  const memA2 = await page.evaluate(async () => {
    const r = await fetch('/api/workbench-memory/brain/snapshot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    const text = await r.text()
    return { status: r.status, containsTitle: text.includes('空间A私有测试记忆'), bodyText: document.body.innerText.slice(0, 1500) }
  })
  await page.screenshot({ path: resolve(outDir, '07-space-a-returned-memory.png') })
  check('A memory persists after B→A switch', memA2.status === 200 && memA2.containsTitle)

  const cookies = await context.cookies()
  const authCookies = cookies.filter((c) => c.name.startsWith('dsh-auth-'))
  check('two distinct official Host cookies coexist by authority', authCookies.length >= 2 && new Set(authCookies.map((c) => c.name)).size === authCookies.length, `count=${authCookies.length}`)
  log('COOKIES', { count: authCookies.length, names: authCookies.map((c) => c.name).map((n) => n.slice(0, 12) + '…') })
  log('ERRORS', { pageErrors: errors, badResponses: badResponses.filter((x) => x.status !== 401) })

  // 6) 关闭服务后两官方 Host 均释放
  await browser.close()
  browser = null
  const insA = await service.manager.inspect('space-main')
  const spaces = await service.manager.list()
  const bId = spaces.value?.find((s) => s.label === '空间B')?.id
  const insB = bId ? await service.manager.inspect(bId) : null
  const pidA = insA.ok ? insA.value.pid : null
  const pidB = insB?.ok ? insB.value.pid : null
  log('BEFORE_CLOSE', { a: insA.ok ? insA.value.endpoint?.origin : null, b: insB?.ok ? insB.value.endpoint?.origin : null, pidA, pidB })
  await service.close()
  closed = true
  async function waitHostClosed(origin, pid) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      let alive = false
      try { await fetch(origin + '/', { signal: AbortSignal.timeout(400) }); alive = true } catch { alive = false }
      let procAlive = false
      if (typeof pid === 'number') { try { process.kill(pid, 0); procAlive = true } catch { procAlive = false } }
      if (!alive && !procAlive) return true
      await new Promise((r) => setTimeout(r, 200))
    }
    return false
  }
  const aClosed = await waitHostClosed(originA, pidA)
  const bClosed = await waitHostClosed(originB, pidB)
  check('closed service stops A Host', aClosed)
  check('closed service stops B Host', bClosed)
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({ ok: true, landingMs, assertions, logs }, null, 2))
  log('ALL_OK', { landingMs, assertions: assertions.length })
} catch (error) {
  log('E2E_FAILED', String(error?.stack || error).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]'))
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({ ok: false, error: String(error?.stack || error).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]'), assertions, logs }, null, 2))
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
}
