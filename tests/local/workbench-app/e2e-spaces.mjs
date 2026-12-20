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
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('电商上新公司'), null, { timeout: 30000 })
  await page.waitForTimeout(600)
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
  check('A landing is the stage-3 workbench home', landing.text.includes('电商上新公司') && landing.text.includes('平面指挥') && landing.text.includes('3D 工位'))
  check('A sidebar memory entry present', landing.hasMemoryEntry)
  check('A preview views entry is not in production sidebar', landing.hasPreviewEntry === false)
  // Stage 09: homepage read-only model/subscription summary from official RPCs.
  await page.waitForSelector('[data-no996-providers-home][data-providers-status="ready"]', { timeout: 20000 })
  const homeProviders = await page.evaluate(() => {
    const el = document.querySelector('[data-no996-providers-home]')
    return {
      status: el?.getAttribute('data-providers-status'),
      provider: el?.getAttribute('data-providers-default-provider'),
      model: el?.getAttribute('data-providers-default-model'),
      live: el?.getAttribute('data-providers-live-count'),
      routable: el?.getAttribute('data-providers-routable-count'),
      text: el?.textContent,
      compat: [...el?.querySelectorAll('.no996-providers-home__sub') ?? []].map((node) => node.textContent),
    }
  })
  check('09 homepage summary reads official provider state without claiming authorization', homeProviders.status === 'ready' && typeof homeProviders.provider === 'string' && homeProviders.provider.length > 0 && Number(homeProviders.live) >= 1 && homeProviders.routable === '0' && homeProviders.text?.includes('默认配置名') && homeProviders.text?.includes('没有该模型的可路由项') && homeProviders.compat?.join('|').includes('Codex 订阅') && homeProviders.compat?.join('|').includes('OpenCode Go') && homeProviders.compat?.join('|').includes('豆包工作'), JSON.stringify(homeProviders).slice(0, 600))
  log('PROVIDERS_HOME', homeProviders)
  // Stage 09: inspect the additive read-only providers settings section on a separate tab so
  // the primary tab's navigation state remains representative of a normal user session.
  const settingsPage = await context.newPage()
  await settingsPage.goto(originA + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await settingsPage.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await settingsPage.waitForSelector('[data-no996-providers-home][data-providers-status="ready"]', { timeout: 20000 })
  await settingsPage.waitForTimeout(800)
  await settingsPage.getByText('更多', { exact: true }).last().click()
  await settingsPage.waitForTimeout(450)
  const settingsMenuEntry = settingsPage.getByText('设置', { exact: true }).last()
  check('09 official More menu exposes Settings entry', (await settingsMenuEntry.count()) > 0)
  await settingsMenuEntry.click()
  await settingsPage.getByText('模型与订阅', { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 })
  await settingsPage.getByText('模型与订阅', { exact: true }).first().click()
  await settingsPage.waitForSelector('[data-no996-providers-root][data-providers-status="ready"]', { timeout: 20000 })
  await settingsPage.waitForTimeout(350)
  const providersPanel = await settingsPage.evaluate(() => {
    const root = document.querySelector('[data-no996-providers-root]')
    const subs = [...document.querySelectorAll('[data-providers-subscription]')].map((el) => ({
      id: el.getAttribute('data-providers-subscription'),
      compat: el.getAttribute('data-providers-compat'),
      live: el.getAttribute('data-providers-live-route'),
      directory: el.getAttribute('data-providers-directory-entry'),
      auth: el.getAttribute('data-providers-auth-state'),
      text: el.textContent,
    }))
    return {
      status: root?.getAttribute('data-providers-status'),
      source: root?.getAttribute('data-providers-source'),
      provider: root?.getAttribute('data-providers-default-provider'),
      model: root?.getAttribute('data-providers-default-model'),
      liveCount: root?.getAttribute('data-providers-live-count'),
      routableCount: root?.getAttribute('data-providers-routable-count'),
      text: root?.textContent,
      subs,
    }
  })
  await settingsPage.screenshot({ path: resolve(outDir, '02a-providers-settings-readonly.png') })
  check('09 providers section reads official state and marks static compatibility without claiming auth', providersPanel.status === 'ready' && providersPanel.source === 'official' && providersPanel.provider === 'deepseek-official' && providersPanel.model === 'deepseek-flash' && providersPanel.liveCount === '2' && providersPanel.routableCount === '0' && providersPanel.subs.length === 3 && providersPanel.subs.every((sub) => sub.compat === 'user-local-confirmed-static' && sub.auth === 'not-exposed' && sub.text?.includes('兼容性：用户本机实测默认通过（静态登记）') && sub.text?.includes('官方公开接口未暴露')) && providersPanel.subs.find((sub) => sub.id === 'codex-subscription')?.directory === 'true' && providersPanel.subs.find((sub) => sub.id === 'opencode-go')?.live === 'false' && providersPanel.subs.find((sub) => sub.id === 'doubao-work')?.live === 'false' && providersPanel.text?.includes('仅为默认配置名') && providersPanel.text?.includes('不在这里登录'), JSON.stringify(providersPanel).slice(0, 700))
  await settingsPage.locator('[data-providers-refresh]').click()
  await settingsPage.waitForSelector('[data-no996-providers-root][data-providers-status="ready"]', { timeout: 15000 })
  const settingsOverflow = await settingsPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  check('09 providers settings panel has no horizontal document overflow at 1440px', settingsOverflow)
  log('PROVIDERS_SETTINGS', { status: providersPanel.status, subs: providersPanel.subs.map((s) => ({ id: s.id, live: s.live, directory: s.directory })) })
  await settingsPage.close()
  // Stage 07: in-space footer action reads sanitized context, confirms leaving, then opens the control chooser.
  await page.waitForSelector('[data-no996-space-switch=""]', { timeout: 15000 })
  await page.waitForSelector('[data-no996-space-switch][data-no996-space-switch-state="ready"]', { timeout: 15000 })
  const spaceSwitchReady = await page.evaluate(() => {
    const el = document.querySelector('[data-no996-space-switch]')
    return { state: el?.getAttribute('data-no996-space-switch-state'), id: el?.getAttribute('data-no996-space-id'), label: el?.getAttribute('data-no996-space-label'), text: el?.textContent }
  })
  check('07 space switcher shows the real current space from the space context route', spaceSwitchReady.id === 'space-main' && spaceSwitchReady.label === '默认工作区' && spaceSwitchReady.text?.includes('默认工作区'), JSON.stringify(spaceSwitchReady))
  await page.locator('[data-no996-space-switch]').click()
  await page.waitForSelector('[data-no996-space-switch-dialog]')
  await page.locator('[data-no996-space-action="switch"]').click()
  await page.waitForSelector('[data-no996-space-confirm]')
  await page.locator('[data-no996-space-confirm-cancel]').click()
  await page.waitForTimeout(250)
  check('07 space switcher cancel keeps the user on the same space origin without leaving', new URL(page.url()).origin === originA && (await page.locator('[data-no996-space-confirm]').count()) === 0 && (await page.locator('[data-no996-space-switch-dialog]').count()) === 1)
  await page.locator('[data-no996-space-action="switch"]').click()
  await page.waitForSelector('[data-no996-space-confirm]')
  await page.screenshot({ path: resolve(outDir, '01j-space-switcher-confirm.png') })
  await page.locator('[data-no996-space-confirm-continue]').click()
  await page.waitForFunction((origin) => location.origin === origin, controlOrigin, { timeout: 30000 })
  await page.waitForSelector('#create-form', { timeout: 15000 })
  await page.waitForTimeout(600)
  const chooserAfterSwitch = await page.evaluate(() => ({ visible: !document.getElementById('workspace-ui').hidden, notice: document.getElementById('notice').textContent, cards: document.querySelectorAll('article.space-card').length }))
  check('07 space switcher opens the control chooser and does not auto-enter another space', chooserAfterSwitch.visible && chooserAfterSwitch.cards >= 1 && chooserAfterSwitch.notice.includes('请选择要进入的工作空间'), JSON.stringify(chooserAfterSwitch))
  await page.locator('article.space-card:has-text("默认工作区") button:has-text("进入空间"), article.space-card:has-text("默认工作区") button:has-text("回到该空间")').first().click()
  await page.waitForFunction((origin) => location.origin === origin, originA, { timeout: 30000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 30000 })
  await page.waitForTimeout(1000)
  log('SPACE_SWITCH_A', { ready: spaceSwitchReady, chooser: chooserAfterSwitch })
  // Stage 3: five architectures, preview/adopt separation, three shared views, real persisted adoption.
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  const archCards = await page.locator('[data-stage3-template-card]').count()
  check('stage3 exposes five architecture previews', archCards === 5, `cards=${archCards}`)
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 10000 })
  const previewState = await page.evaluate(() => ({
    badge: document.querySelector('[data-stage3-adoption]')?.getAttribute('data-stage3-adoption'),
    roleCount: document.querySelectorAll('[data-stage3-role-node]').length,
    selected: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
  }))
  check('stage3 switch architecture only previews', previewState.badge === 'preview' && previewState.roleCount === 7 && previewState.selected === 'commander', JSON.stringify(previewState))
  const beforeAdopt = await page.evaluate(async () => (await (await fetch('/local/v1/stage3/state')).json()).adoptedTemplateId)
  check('stage3 preview does not persist an adopted template', beforeAdopt === null, `adopted=${beforeAdopt}`)
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 10000 })
  await page.waitForTimeout(500)
  const afterAdopt = await page.evaluate(async () => (await (await fetch('/local/v1/stage3/state')).json()))
  check('stage3 adopt persists the selected template and seven role presets', afterAdopt.adoptedTemplateId === 'brand-delivery' && afterAdopt.presetIds.length === 7 && new Set(afterAdopt.presetIds).size === 7, JSON.stringify({ adopted: afterAdopt.adoptedTemplateId, presets: afterAdopt.presetIds?.length }))
  await page.screenshot({ path: resolve(outDir, '01b-stage3-adopted-plane.png') })

  // Switch templates preview again, then verify three views share role selection.
  await page.locator('[data-stage3-role-node="copywriter"] button[aria-label^="选择岗位"]').click()
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-group]')
  const groupRecipient = await page.getAttribute('[data-stage3-recipient]', 'data-stage3-recipient')
  check('stage3 group view shares the selected role', groupRecipient === 'copywriter', `recipient=${groupRecipient}`)
  await page.locator('[data-stage3-group-member="independent-reviewer"]').click()
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island]')
  await page.waitForTimeout(1400)
  await page.screenshot({ path: resolve(outDir, '01c-stage3-island.png') })
  const islandRender = await page.evaluate(() => ({
    canvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    fallback: !!document.querySelector('[data-stage3-island-fallback]'),
    tags: [...document.querySelectorAll('.home-island__tag')].map((x) => ({ id: x.getAttribute('data-member-id'), status: x.getAttribute('data-status'), pressed: x.getAttribute('aria-pressed') })),
    selectedRole: document.querySelector('[data-stage3-detail] h2')?.textContent,
  }))
  check('stage3 island renders seven role-labelled preview seats or explicit fallback', islandRender.fallback || (islandRender.tags.length === 7 && islandRender.tags.every((t) => t.status === 'preset-preview')), JSON.stringify(islandRender).slice(0, 600))
  if (!islandRender.fallback) {
    check('stage3 island selection is shared with the role detail', islandRender.selectedRole === '独立审核岗' && islandRender.tags.some((t) => t.id === 'preset-preview:independent-reviewer' && t.pressed === 'true'), JSON.stringify(islandRender).slice(0, 500))
    await page.locator('.home-island__tag[data-member-id="preset-preview:copywriter"]').click()
    await page.waitForTimeout(400)
  } else {
    await page.locator('[data-stage3-island-seat="copywriter"]').click()
  }
  const syncedRole = await page.evaluate(() => document.querySelector('[data-stage3-detail] h2')?.textContent)
  check('stage3 selecting another seat updates shared selected role', syncedRole === '文案岗', `role=${syncedRole}`)
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  const planeSelected = await page.getAttribute('[data-stage3-role-node][data-stage3-selected="true"]', 'data-stage3-role-node')
  check('stage3 returning to plane keeps the shared selected role', planeSelected === 'copywriter', `selected=${planeSelected}`)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 30000 })
  const reloaded = await page.evaluate(() => ({ title: document.querySelector('.no996-s3__title')?.textContent, adopted: document.querySelector('[data-stage3-adoption]')?.getAttribute('data-stage3-adoption'), text: document.body.innerText }))
  check('stage3 adopted template survives a page reload and stays adopted', reloaded.title?.includes('品牌整案交付组') && reloaded.adopted === 'adopted', JSON.stringify({ title: reloaded.title, adopted: reloaded.adopted }))
  check('stage3 real-mode empty board is explicit, not fabricated progress', reloaded.text.includes('原生') && reloaded.text.includes('0 个真实任务'))
  log('STAGE3', { preview: previewState, adopted: afterAdopt.adoptedTemplateId, islandCanvas: islandRender.canvas, islandFallback: islandRender.fallback, islandTags: islandRender.tags.length })

  // Stage 3/08: keyboard mode tabs, dark theme attribute, narrow viewport and 3D controls.
  await page.locator('[data-stage3-mode-tab="plane"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(200)
  const keyboardMode = await page.evaluate(() => ({
    selected: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
    focused: document.activeElement?.getAttribute('data-stage3-mode-tab'),
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
  }))
  check('stage3 mode tabs support arrow-key activation and focus', keyboardMode.selected === 'island' && keyboardMode.focused === 'island' && keyboardMode.mode === 'island', JSON.stringify(keyboardMode))
  await page.keyboard.press('Home')
  await page.waitForTimeout(150)
  const homeMode = await page.getAttribute('[data-stage3-mode-tab][aria-selected="true"]', 'data-stage3-mode-tab')
  check('stage3 mode tabs support Home key', homeMode === 'plane', `mode=${homeMode}`)
  const lightBg = await page.evaluate(() => getComputedStyle(document.querySelector('.no996-s3')).backgroundColor)
  await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
  await page.waitForTimeout(350)
  const darkStyle = await page.evaluate(() => ({
    bg: getComputedStyle(document.querySelector('.no996-s3')).backgroundColor,
    detailBg: getComputedStyle(document.querySelector('[data-stage3-detail]')).backgroundColor,
    detailText: getComputedStyle(document.querySelector('[data-stage3-detail]')).color,
  }))
  await page.screenshot({ path: resolve(outDir, '01d-stage3-dark.png') })
  check('stage3 has a dark theme style layer using official dark attribute', darkStyle.bg !== lightBg, JSON.stringify({ lightBg, darkStyle }).slice(0, 400))
  await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
  await page.waitForTimeout(250)
  await page.setViewportSize({ width: 820, height: 900 })
  await page.waitForTimeout(400)
  const narrow = await page.evaluate(() => ({
    viewport: window.innerWidth,
    docScroll: document.documentElement.scrollWidth,
    bodyScroll: document.body.scrollWidth,
    rootRight: document.querySelector('[data-stage3-root]')?.getBoundingClientRect().right,
    stageRight: document.querySelector('.no996-s3__stage')?.getBoundingClientRect().right,
    visibleModes: [...document.querySelectorAll('[data-stage3-mode-tab]')].filter((el) => el.getBoundingClientRect().width > 0).length,
  }))
  await page.screenshot({ path: resolve(outDir, '01e-stage3-narrow-820.png') })
  check('stage3 narrow 820px has no horizontal document overflow and keeps mode tabs visible', narrow.viewport === 820 && narrow.docScroll <= 821 && narrow.bodyScroll <= 821 && narrow.visibleModes === 3, JSON.stringify(narrow))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(300)
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 15000 })
  await page.waitForTimeout(900)
  const canvasBox = await page.locator('.no996-s3-island__canvas canvas').boundingBox()
  check('stage3 3D canvas has a visible rendering box', Boolean(canvasBox && canvasBox.width > 300 && canvasBox.height > 240), JSON.stringify(canvasBox))
  if (canvasBox) {
    await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(canvasBox.x + canvasBox.width / 2 + 70, canvasBox.y + canvasBox.height / 2 + 16, { steps: 8 })
    await page.mouse.up()
  }
  await page.locator('[data-stage3-island-zoom-in]').click()
  await page.locator('[data-stage3-island-zoom-out]').click()
  await page.locator('[data-stage3-island-reset]').click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: resolve(outDir, '01f-stage3-island-controls.png') })
  check('stage3 3D drag, zoom and reset controls keep the live canvas mounted', await page.evaluate(() => document.querySelectorAll('.no996-s3-island__canvas canvas').length === 1), 'canvas count changed')

  // Forced no-WebGL context in a separate page: explicit fallback list stays usable.
  const fallbackPage = await context.newPage()
  await fallbackPage.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function patchedGetContext(type, ...rest) {
      if (String(type).startsWith('webgl')) return null
      return original.call(this, type, ...rest)
    }
  })
  await fallbackPage.goto(originA + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await fallbackPage.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await fallbackPage.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 30000 })
  await fallbackPage.locator('[data-stage3-mode-tab="island"]').click()
  await fallbackPage.waitForSelector('[data-stage3-island-fallback]', { timeout: 12000 })
  await fallbackPage.waitForSelector('[data-stage3-island-seat="copywriter"]', { timeout: 20000 })
  const fallbackSeats = await fallbackPage.locator('[data-stage3-island-seat]').count()
  await fallbackPage.locator('[data-stage3-island-seat="copywriter"]').click()
  const fallbackRole = await fallbackPage.locator('[data-stage3-detail] h2').textContent()
  await fallbackPage.screenshot({ path: resolve(outDir, '01g-stage3-island-webgl-fallback.png') })
  check('stage3 forced no-WebGL shows seven keyboard-usable seats and keeps role detail synced', fallbackSeats === 7 && fallbackRole === '文案岗', JSON.stringify({ fallbackSeats, fallbackRole }))
  await fallbackPage.close()

  // Synthetic official projection response (client binding test only, clearly not a real team run):
  // real member/task rendering, one matched role, one unassigned member, empty seats remain empty.
  const projectionPage = await context.newPage()
  const syntheticProjection = {
    values: {
      agentTeam: {
        enabled: true,
        tasks: [
          { id: 'task-1', revision: 3, subject: '重写新品标题', description: '需引用品牌事实，不得夸大。', status: 'in_progress', ownerId: 'child-copy', ownerName: 'copywriter', blockedBy: [], writeScopes: ['copy.md'] },
          { id: 'task-2', revision: 1, subject: '核对卖点证据', description: '独立审核：标注来源与缺项。', status: 'completed', ownerId: null, ownerName: null, blockedBy: [], writeScopes: [] },
        ],
      },
      subagentCatalog: [
        { id: 'child-copy', name: 'copywriter', label: '文案岗', mode: 'continuable' },
        { id: 'child-extra', name: 'xiaowang', label: '小王', mode: 'continuable' },
      ],
    },
  }
  await projectionPage.route('**/api/session/projections', async (route) => {
    const requestBody = route.request().postDataJSON()
    const sessionId = requestBody?.payload?.args?.request?.sessionId
    const value = sessionId === 'child-copy'
      ? { values: { agentPreset: 'no996-brand-copywriter' } }
      : sessionId === 'child-extra'
        ? { values: { agentPreset: 'no996-brand-unassigned-role' } }
        : syntheticProjection
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ type: 'server-response', rpcId: requestBody.rpcId, result: { ok: true, value } }),
    })
  })
  const capturedPrompts = []
  await projectionPage.route('**/api/subagents/prompt', async (route) => {
    const requestBody = route.request().postDataJSON()
    capturedPrompts.push(requestBody?.payload?.args)
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ type: 'server-response', rpcId: requestBody.rpcId, result: { ok: true, value: { messageId: 'synthetic-receipt-0001' } } }),
    })
  })
  await projectionPage.goto(originA + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await projectionPage.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await projectionPage.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 20000 })
  const projected = await projectionPage.evaluate(() => ({
    taskCount: document.querySelector('[data-stage3-task-count]')?.getAttribute('data-stage3-task-count'),
    taskStatuses: [...document.querySelectorAll('[data-stage3-task-id]')].map((el) => el.getAttribute('data-stage3-task-status')),
    copyNode: document.querySelector('[data-stage3-role-node="copywriter"] small')?.textContent,
    unassigned: document.querySelector('[data-stage3-unassigned-members]')?.textContent,
    sample: !!document.querySelector('[data-stage3-sample-task]'),
  }))
  check('stage3 synthetic official projection renders real tasks/members without sample progress', projected.taskCount === '2' && projected.taskStatuses.join(',') === 'in_progress,completed' && projected.copyNode?.includes('文案岗') && projected.unassigned?.includes('小王') && projected.sample === false, JSON.stringify(projected))
  await projectionPage.locator('[data-stage3-role-node="copywriter"] button[aria-label^="选择岗位"]').click()
  await projectionPage.locator('[data-stage3-mode-tab="island"]').click()
  await projectionPage.waitForTimeout(1200)
  const projectedIsland = await projectionPage.evaluate(() => ({
    tags: [...document.querySelectorAll('.home-island__tag')].map((el) => ({ id: el.getAttribute('data-member-id'), status: el.getAttribute('data-status'), pressed: el.getAttribute('aria-pressed') })),
    empty: [...document.querySelectorAll('.home-island [data-empty-seat]')].map((el) => el.getAttribute('data-empty-seat')),
  }))
  check('stage3 synthetic real member sits in its mapped seat and unmatched seats stay empty', projectedIsland.tags.length === 1 && projectedIsland.tags[0]?.id === 'child-copy' && projectedIsland.tags[0]?.status === 'member' && projectedIsland.tags[0]?.pressed === 'true' && projectedIsland.empty.length === 6, JSON.stringify(projectedIsland).slice(0, 500))
  await projectionPage.locator('[data-stage3-mode-tab="group"]').click()
  await projectionPage.waitForSelector('[data-stage3-group]')
  const projectedGroup = await projectionPage.evaluate(() => ({
    recipient: document.querySelector('[data-stage3-recipient]')?.textContent,
    handoffs: document.querySelectorAll('[data-stage3-handoff-task]').length,
    text: document.querySelector('[data-stage3-group]')?.textContent,
  }))
  check('stage3 synthetic group view shows task handoffs and selected member without fake chat', projectedGroup.handoffs === 2 && projectedGroup.recipient?.includes('文案岗') && projectedGroup.text?.includes('需引用品牌事实'), JSON.stringify(projectedGroup).slice(0, 500))
  await projectionPage.screenshot({ path: resolve(outDir, '01h-stage3-group-projected.png') })
  await projectionPage.locator('[data-stage3-targeted-input]').fill('请把标题改短，并引用任务版本和证据来源。')
  await projectionPage.locator('[data-stage3-targeted-delivery]').selectOption('steer')
  await projectionPage.locator('[data-stage3-targeted-send]').click()
  await projectionPage.waitForSelector('[data-stage3-targeted-receipt="synthetic-receipt-0001"]', { timeout: 10000 })
  const targetedUi = await projectionPage.evaluate(() => ({
    receipt: document.querySelector('[data-stage3-targeted-receipt]')?.getAttribute('data-stage3-targeted-receipt'),
    text: document.querySelector('[data-stage3-targeted-receipt]')?.textContent,
    target: document.querySelector('[data-stage3-targeted]')?.getAttribute('data-stage3-targeted-member'),
    input: document.querySelector('[data-stage3-targeted-input]')?.value,
  }))
  const targetedPayload = capturedPrompts[0]?.request
  check('stage3 targeted modification calls official subagents/prompt only for the explicitly selected member and shows real receipt', targetedUi.receipt === 'synthetic-receipt-0001' && targetedUi.target === 'child-copy' && targetedUi.input === '' && capturedPrompts.length === 1 && targetedPayload?.childSessionId === 'child-copy' && targetedPayload?.delivery === 'steer' && targetedPayload?.content?.[0]?.type === 'text' && targetedPayload?.content?.[0]?.text.includes('请把标题改短') && typeof targetedPayload?.requestId === 'string' && targetedPayload.requestId.length > 8, JSON.stringify({ targetedUi, targetedPayload }).slice(0, 700))
  await projectionPage.screenshot({ path: resolve(outDir, '01i-stage3-targeted-receipt.png') })
  await projectionPage.close()
  log('STAGE3_EXTENDED', { keyboardMode, darkStyle, narrow, canvasBox, fallbackSeats, fallbackRole, projected, projectedIslandTags: projectedIsland.tags.length, projectedGroupTasks: projectedGroup.handoffs, targetedReceipt: targetedUi.receipt })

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
  try {
    await page.goto(service.controlUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  } catch (navError) {
    log('CONTROL_NAV_FAIL', { error: String(navError).slice(0, 300), currentUrl: page.url(), badResponses: [...badResponses].slice(-4), body: await page.locator('body').innerText().catch(() => '') })
    throw navError
  }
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
  await page.evaluate((url) => { window.location.href = url }, service.controlUrl)
  await page.waitForFunction((origin) => location.origin === origin, controlOrigin, { timeout: 30000 })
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
