/**
 * 第 07 步隔离探针：空间内官方 Host 页面 → 控制面受控整页跳转 → 目标空间 → 返回原空间。
 *
 * 只写 `.verify/phase3/spaces07/**` 临时数据；不改生产代码；不打印/落盘 token 或入口 URL。
 * 运行：node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-spaces07/spike-space-switch.mjs
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/spaces07')
mkdirSync(outDir, { recursive: true })
const dataRoot = resolve(outDir, 'data')
const envProbeRoot = resolve(outDir, 'env-probe')
rmSync(dataRoot, { recursive: true, force: true })
rmSync(envProbeRoot, { recursive: true, force: true })
const assertions = []
const logs = []
const timeline = []
let secretUrls = []
function redact(text) {
  let out = String(text)
  for (const s of secretUrls) out = out.split(s).join('[REDACTED]')
  out = out.replace(/([?&](?:token|code|bootstrap)=)[^&#\s"']+/gi, '$1[REDACTED]')
  return out
}
function log(...args) {
  const line = args.map((a) => typeof a === 'string' ? redact(a) : redact(JSON.stringify(a))).join(' ')
  logs.push(line)
  console.log(line)
}
function check(name, condition, detail = '') {
  const ok = Boolean(condition)
  assertions.push({ name, ok, detail: redact(detail) })
  log(ok ? 'PASS' : 'FAIL', name, detail ? `(${redact(detail)})` : '')
  if (!ok) throw new Error(`ASSERT_FAILED ${name} ${redact(detail)}`)
}
function safeOrigin(url) {
  try { return new URL(url).origin } catch { return 'invalid' }
}

const adapter = await import(pathToFileURL(resolve('server/workbench-app/adapter.ts')).href)
const app = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)

// ---------------------------------------------------------------------------
// A. 静态/运行时探针：adapter 启动官方 Host 时实际传入哪些 env 键（假 Host，不启动官方进程）
// ---------------------------------------------------------------------------
for (const dir of ['dshHome', 'workspace', 'workbench', 'state']) mkdirSync(resolve(envProbeRoot, dir), { recursive: true })
let capturedEnv = null
let capturedPatches = null
const { runtimeFactory } = adapter.createOfficialRuntimeFactory({
  repoRoot: root,
  bundlePluginIds: [],
  startHost: async (opts) => {
    capturedEnv = opts.env
    capturedPatches = opts.patches
    return {
      host: opts.host,
      port: 45678,
      pid: 4567,
      origin: `http://${opts.host}:45678`,
      loginUrl: `http://${opts.host}:45678/?token=probe-fake-launch-token-not-real`,
      stopped: false,
      async stop() { this.stopped = true },
    }
  },
  envForSpace: (request) => ({ PROBE_SPACE_ID: request.spaceId }),
})
const envController = new AbortController()
const envInstance = await runtimeFactory.start({
  spaceId: 'probe-space-a',
  dshHome: resolve(envProbeRoot, 'dshHome'),
  workspace: resolve(envProbeRoot, 'workspace'),
  workbench: resolve(envProbeRoot, 'workbench'),
  state: resolve(envProbeRoot, 'state'),
  signal: envController.signal,
})
await envInstance.close()
const envKeys = Object.keys(capturedEnv).sort()
log('ENV_KEYS', { keys: envKeys, patchCount: capturedPatches?.length })
check('adapter passes NO996_SPACE_ID to official Host', envKeys.includes('NO996_SPACE_ID'))
check('adapter passes space data-root env vars', ['NO996_WORKBENCH_DATA_ROOT', 'WORKBENCH_MEMORY_DATA_ROOT', 'WORKBENCH_DATA_ROOT'].every((k) => envKeys.includes(k)))
check('adapter passes envForSpace hook value', envKeys.includes('PROBE_SPACE_ID'))
check('adapter currently passes no control-plane URL env', !envKeys.some((k) => /CONTROL/i.test(k)), `keys=${envKeys.join(',')}`)
check('adapter env has no control-plane URL value', !Object.values(capturedEnv).some((v) => typeof v === 'string' && /\/local\/v1\/control|40986/.test(v)))

// ---------------------------------------------------------------------------
// B. 真实服务 + 真实官方 Host + Chromium（临时数据根）
// ---------------------------------------------------------------------------
const service = await app.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: 'spaces07-probe-bootstrap-0123456789abcdef',
  autoEnter: true,
  onEvent: (event) => log('EVENT', event),
})
const controlOrigin = new URL(service.controlUrl).origin
const spaceAId = service.defaultSpaceId ?? 'space-main'
const createdB = await service.manager.create({ label: '空间B' })
if (!createdB.ok) throw new Error(`create B failed: ${createdB.error.code}`)
const spaceBId = createdB.value.id
log('STARTED', { controlOrigin, spaceAId, spaceBId, defaultSpaceId: service.defaultSpaceId, plugins: service.pluginSummary.rows.map((r) => r.id) })

let browser
let closed = false
try {
  const chromePath = process.env.CHROME_PATH
  browser = await chromium.launch({
    ...(chromePath ? { executablePath: chromePath } : { channel: 'chrome' }),
    headless: true,
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const pageErrors = []
  const badResponses = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)))
  page.on('response', (r) => {
    if (r.status() >= 400) badResponses.push({ path: new URL(r.url()).pathname, status: r.status() })
  })
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) {
      const origin = safeOrigin(frame.url())
      timeline.push(origin)
      log('NAV', origin)
    }
  })

  // 1) 从控制面一次性入口进入空间 A（官方 Host）
  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForTimeout(1200)
  const originA = new URL(page.url()).origin
  log('SPACE_A', { originA, title: await page.title() })
  check('A is official Host origin distinct from control', originA !== controlOrigin && originA.startsWith('http://127.0.0.1:'))

  // A 侧写入一份仅属于 A 的业务状态（stage3 adoptedTemplateId）
  const adoptA = await page.evaluate(async () => {
    const r = await fetch('/local/v1/stage3/adopt', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ templateId: 'brand-delivery' }),
    })
    const body = await r.json().catch(() => null)
    return { status: r.status, adopted: body?.state?.adoptedTemplateId ?? body?.adoptedTemplateId ?? null }
  })
  log('SPACE_A_ADOPT', adoptA)
  check('A per-space business state writable', adoptA.status === 200 && adoptA.adopted === 'brand-delivery', JSON.stringify(adoptA))

  // 2) 空间内页面能否触达控制面 API：无 CORS / 跨站 Origin 被拒
  const sameOriginProbe = await page.evaluate(async () => {
    const results = {}
    for (const p of ['/local/v1/space/context', '/local/v1/control/spaces']) {
      try {
        const r = await fetch(p, { credentials: 'same-origin', redirect: 'manual' })
        results[p] = r.status
      } catch { results[p] = 'network-error' }
    }
    return results
  })
  log('HOST_SAME_ORIGIN_PROBES', sameOriginProbe)
  check('no same-origin control/space context route on official Host yet', Object.values(sameOriginProbe).every((s) => s !== 200), JSON.stringify(sameOriginProbe))

  const crossOriginBrowser = await page.evaluate(async (target) => {
    try {
      const r = await fetch(target, { credentials: 'include', mode: 'cors' })
      return { ok: true, status: r.status }
    } catch (error) {
      return { ok: false, error: String(error).slice(0, 160) }
    }
  }, `${controlOrigin}/local/v1/spaces`)
  log('CROSS_ORIGIN_FETCH_FROM_HOST', crossOriginBrowser)
  check('official Host page cannot read control API cross-origin (CORS absent)', crossOriginBrowser.ok === false)

  // 服务端边界：伪造来自 Host origin 的跨站请求到控制面
  const crossGet = await fetch(`${controlOrigin}/local/v1/spaces`, { headers: { Origin: originA, 'Sec-Fetch-Site': 'cross-site' } })
  const crossGetBody = await crossGet.json().catch(() => null)
  const corsHeader = crossGet.headers.get('access-control-allow-origin')
  log('CONTROL_CROSS_ORIGIN_GET', { status: crossGet.status, code: crossGetBody?.error?.code, acao: corsHeader })
  check('control API rejects cross-origin GET with 403 CONTROL_ORIGIN_DENIED', crossGet.status === 403 && crossGetBody?.error?.code === 'CONTROL_ORIGIN_DENIED')
  check('control API sends no access-control-allow-origin header', corsHeader === null)

  const crossReenter = await fetch(`${controlOrigin}/local/v1/control/reenter`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Origin: originA, 'Sec-Fetch-Site': 'cross-site' },
    body: '{}',
  })
  const crossReenterBody = await crossReenter.json().catch(() => null)
  log('CONTROL_CROSS_ORIGIN_REENTER', { status: crossReenter.status, code: crossReenterBody?.error?.code })
  check('reenter rejects cross-origin/cross-site POST (no CSRF/session mint from Host page)', crossReenter.status === 403 && crossReenterBody?.error?.code === 'CONTROL_ORIGIN_DENIED')

  // 3) 现有真实路径：从 A 页面整页跳到控制面（拟议 `#space=<B>` 深链 + 同标签页已有控制面
  //    sessionStorage）→ 控制页恢复会话并列出空间；当前忽略目标提示，不会自动进入 B。
  timeline.length = 0
  const deepLink = `${controlOrigin}/#space=${encodeURIComponent(spaceBId)}`
  await page.evaluate((url) => {
    const a = document.createElement('a')
    a.href = url
    a.textContent = 'probe-switch'
    a.id = 'probe-switch-link'
    document.body.appendChild(a)
    a.click()
  }, deepLink)
  await page.waitForSelector('article.space-card', { timeout: 30000 })
  await page.waitForTimeout(500)
  const controlState = await page.evaluate(() => ({
    origin: location.origin,
    cards: [...document.querySelectorAll('article.space-card')].map((c) => c.innerText.replace(/\s+/g, ' ').slice(0, 160)),
    hasSessionToken: (() => { try { const s = JSON.parse(sessionStorage.getItem('no996.control.session.v1') || 'null'); return typeof s?.token === 'string' && s.token.length >= 16 } catch { return false } })(),
    hash: location.hash,
  }))
  log('CONTROL_REENTERED', { origin: controlState.origin, cardCount: controlState.cards.length, hasSessionToken: controlState.hasSessionToken, hash: controlState.hash, timelineOrigins: timeline.map((o) => o) })
  check('top-level navigation from Host page to control page works without shared token', timeline.includes(controlOrigin) && controlState.origin === controlOrigin, timeline.join(' -> '))
  check('control page restores its own loopback session (no bootstrap fragment) in same tab', controlState.origin === controlOrigin && controlState.hasSessionToken && controlState.hash === '')
  check('control page lists both spaces', controlState.cards.length === 2 && controlState.cards.some((c) => c.includes('默认工作区')) && controlState.cards.some((c) => c.includes('空间B')))
  check('current control page ignores #space=<B> deep-link target (stays on selector, does not auto-enter B)', new URL(page.url()).origin === controlOrigin)

  // 3b) 新标签页/无 sessionStorage 时打开同一 `#space=<B>`：localReenter 成功但 autoEnter 只进默认空间 space-main(A)
  const page2 = await context.newPage()
  await page2.goto(deepLink, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page2.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page2.waitForTimeout(400)
  const freshTabOrigin = new URL(page2.url()).origin
  log('FRESH_TAB_DEEP_LINK', { landedOrigin: freshTabOrigin, expectedDefault: originA })
  check('fresh tab opening #space=<B> falls back to default space-main (A), not target B', freshTabOrigin === originA)
  await page2.close()

  // 5) 在控制页点击进入空间 B（受控整页跳转）
  const tB = Date.now()
  await page.locator('article.space-card:has-text("空间B") button:has-text("进入空间")').click()
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForTimeout(1000)
  const originB = new URL(page.url()).origin
  log('SPACE_B', { originB, switchMs: Date.now() - tB })
  check('B is its own official Host authority', originB !== originA && originB !== controlOrigin)
  const stateB = await page.evaluate(async () => {
    const r = await fetch('/local/v1/stage3/state', { credentials: 'same-origin' })
    const b = await r.json().catch(() => null)
    return { status: r.status, adopted: b?.adoptedTemplateId ?? null }
  })
  log('SPACE_B_STATE', stateB)
  check('B does not see A per-space state', stateB.status === 200 && stateB.adopted !== 'brand-delivery', JSON.stringify(stateB))

  // 6) 从 B 页面整页回控制页，再点回 A
  await page.evaluate((url) => { window.location.href = url }, service.controlUrl)
  await page.waitForSelector('article.space-card', { timeout: 30000 })
  await page.waitForTimeout(500)
  const returnOrigin = await page.evaluate(() => location.origin)
  check('returning from B Host page to control page keeps loopback session', returnOrigin === controlOrigin)
  await page.locator('article.space-card:has-text("默认工作区") button').filter({ hasText: /进入空间|回到该空间/ }).first().click()
  await page.waitForFunction((origin) => location.origin === origin && document.title === '不加班 AI 工作台', originA, { timeout: 90000 })
  await page.waitForTimeout(800)
  const backOrigin = new URL(page.url()).origin
  const stateA2 = await page.evaluate(async () => {
    const r = await fetch('/local/v1/stage3/state', { credentials: 'same-origin' })
    const b = await r.json().catch(() => null)
    return { status: r.status, adopted: b?.adoptedTemplateId ?? null }
  })
  log('BACK_TO_A', { backOrigin, stateA2 })
  check('A→B→A returns to original A Host origin', backOrigin === originA)
  check('A per-space state persists after returning from B', stateA2.status === 200 && stateA2.adopted === 'brand-delivery', JSON.stringify(stateA2))

  // 7) 双 Cookie 各自按 authority 共存
  const cookies = await context.cookies()
  const authCookies = cookies.filter((c) => c.name.startsWith('dsh-auth-'))
  log('COOKIES', { count: authCookies.length, names: authCookies.map((c) => c.name.slice(0, 18) + '…'), distinct: new Set(authCookies.map((c) => c.name)).size })
  check('two distinct official Host cookies coexist by authority', authCookies.length >= 2 && new Set(authCookies.map((c) => c.name)).size === authCookies.length)

  log('ERRORS', { pageErrors, badResponses: badResponses.filter((x) => x.status !== 401) })
  check('no page errors during probe', pageErrors.length === 0, pageErrors.join(' | '))

  await browser.close()
  browser = null
  const beforeClose = await service.manager.list()
  const runningBefore = beforeClose.ok ? beforeClose.value.filter((s) => s.state === 'ready').map((s) => s.id) : []
  log('BEFORE_CLOSE', { running: runningBefore })
  check('A and/or B Hosts were running before close', runningBefore.length >= 1)
  await service.close()
  closed = true
  async function waitPortClosed(origin) {
    for (let i = 0; i < 30; i += 1) {
      try {
        await fetch(`${origin}/`, { signal: AbortSignal.timeout(400) })
      } catch {
        return true
      }
      await new Promise((r) => setTimeout(r, 200))
    }
    return false
  }
  const aClosed = await waitPortClosed(originA)
  const bClosed = await waitPortClosed(originB)
  check('service.close stops A Host listener', aClosed)
  check('service.close stops B Host listener', bClosed)
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({ ok: true, assertions, logs, envKeys, timelineOrigins: timeline }, null, 2))
  log('ALL_OK', { assertions: assertions.length })
} catch (error) {
  log('SPIKE_FAILED', redact(error?.stack || error))
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({ ok: false, error: redact(error?.stack || error), assertions, logs }, null, 2))
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
}
