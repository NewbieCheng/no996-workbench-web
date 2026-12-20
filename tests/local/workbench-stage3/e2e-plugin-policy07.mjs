/**
 * 第 07 步 · 按空间插件策略控制页 UI 的真实浏览器 E2E（真实官方 Host + headless Chrome）。
 *
 * 覆盖：
 * - 控制页卡片“插件策略”开关、5 个复选框、中文标签+id、保存消息/面板保持；
 * - A 停用品牌/记忆 → 停止并重新进入 → 官方 Host 不再加载品牌首页/记忆入口，记忆 API 不可用；
 * - B 默认全部启用、品牌首页/记忆入口/空间切换器/Stage3 状态隔离；
 * - 回控制页重新勾选 A 并保存 → 再次停止进入 → 品牌首页与记忆入口恢复；
 * - `.spaces-registry.json` 与 `state/plugin-policy.json` 持久化落盘。
 *
 * 仅使用临时 dataRoot 与合成数据，不读取个人 profile/凭据、不调用真实模型。
 * 运行：
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-plugin-policy07.mjs
 */
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/plugin-policy-ui-07/e2e')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const dataRoot = resolve(outDir, 'data')
const logs = []
const assertions = []
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PLUGINS = [
  { id: 'no996-workbench-brand', zh: '不加班品牌/首页' },
  { id: 'no996-workbench-memory', zh: '记忆' },
  { id: 'no996-workbench-knowledge', zh: '知识库' },
  { id: 'no996-workbench-business', zh: '业务域' },
  { id: 'no996-workbench-team-presets', zh: '团队岗位预设' },
]
const DEFAULT_SPACE_LABEL = '默认工作区'
const NEW_SPACE_LABEL = '空间B'

function redact(text) {
  return String(text).replace(/([?&](?:token|code|bootstrap)=)[^&\s"'<>]+/gi, '$1[REDACTED]')
}
function log(...args) {
  const line = args.map((arg) => typeof arg === 'string' ? redact(arg) : redact(JSON.stringify(arg))).join(' ')
  logs.push(line)
  console.log(line)
}
function check(name, condition, detail = '') {
  const record = { name, ok: Boolean(condition), detail: redact(detail) }
  assertions.push(record)
  log(condition ? 'PASS' : 'FAIL', name, detail ? redact(String(detail)).slice(0, 700) : '')
  if (!condition) throw new Error(`ASSERT_FAILED ${name} ${detail}`)
}
function safeUrl(url) {
  try {
    const parsed = new URL(url)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return redact(String(url).slice(0, 200))
  }
}

const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: 'e2e-plugin-policy07-bootstrap-0123456789abcdef',
  autoEnter: true,
  onEvent: (event) => log('EVENT', event),
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', {
  defaultSpaceId: service.defaultSpaceId,
  plugins: service.pluginSummary.rows.map((row) => row.id),
  managedBundles: service.pluginSummary.managedBundles,
  startupMs: Date.now() - startedAt,
})

let browser = null
let closed = false
let page = null
let controlSessionToken = ''
const pageErrors = []
const badResponses = []
const requestFailures = []
const origins = {}

function registrySnapshot() {
  return JSON.parse(readFileSync(resolve(dataRoot, '.spaces-registry.json'), 'utf8'))
}
function registrySpace(spaceId) {
  const registry = registrySnapshot()
  return registry.spaces.find((space) => space.id === spaceId)
}
function policyStateFile(spaceId) {
  return resolve(dataRoot, 'spaces', spaceId, 'state', 'plugin-policy.json')
}
function readPolicyState(spaceId) {
  const file = policyStateFile(spaceId)
  if (!existsSync(file)) return null
  return JSON.parse(readFileSync(file, 'utf8'))
}

function spaceCard(label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return page.locator('article.space-card').filter({
    has: page.locator('h3').filter({ hasText: new RegExp(`^${escaped}$`) }),
  }).first()
}
async function spaceIdOf(label) {
  const card = spaceCard(label)
  await card.waitFor({ state: 'visible', timeout: 20000 })
  return card.locator('[data-plugin-policy-toggle]').first().getAttribute('data-plugin-policy-toggle')
}

async function waitOnControlPage(reason) {
  await page.waitForFunction((origin) => location.origin === origin, controlOrigin, { timeout: 30000 })
  await page.waitForSelector('#workspace-ui', { state: 'visible', timeout: 20000 })
  await page.waitForSelector('#create-form', { timeout: 15000 })
  await page.waitForFunction(() => document.querySelectorAll('article.space-card').length > 0, null, { timeout: 20000 })
  // 普通返回控制页应停留在选择页（不能意外 autoEnter 到空间）。
  await page.waitForTimeout(1100)
  check(`control chooser stays on control origin (${reason})`, new URL(page.url()).origin === controlOrigin, safeUrl(page.url()))
  controlSessionToken = await page.evaluate(() => {
    try { return JSON.parse(sessionStorage.getItem('no996.control.session.v1') || '{}').token || '' } catch { return '' }
  })
  check(`control tab keeps its loopback session (${reason})`, typeof controlSessionToken === 'string' && controlSessionToken.length > 0, `tokenLength=${controlSessionToken.length}`)
}

async function gotoControl(reason) {
  try {
    const response = await page.goto(service.controlUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
    log('CONTROL_GOTO', {
      reason,
      status: response ? response.status() : null,
      here: safeUrl(page.url()),
      badResponses: badResponses.slice(-4),
      pageErrors: pageErrors.slice(-2),
    })
  } catch (navError) {
    log('CONTROL_NAV_FAIL', {
      reason,
      error: String(navError).slice(0, 400),
      currentUrl: safeUrl(page.url()),
      badResponses: badResponses.slice(-6),
      pageErrors: pageErrors.slice(-3),
      body: await page.locator('body').innerText().catch(() => '').then((text) => text.slice(0, 900)),
    })
    throw navError
  }
  await waitOnControlPage(reason)
}

async function controlApiSpaces() {
  return page.evaluate(async (token) => {
    const response = await fetch('/local/v1/spaces', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
    })
    return { status: response.status, json: await response.json() }
  }, controlSessionToken)
}
async function controlSummary(spaceId) {
  const listed = await controlApiSpaces()
  if (listed.status !== 200 || listed.json?.ok !== true) throw new Error(`control spaces API failed: ${listed.status}`)
  return listed.json.value.spaces.find((view) => view.summary.id === spaceId)
}

async function openPolicyPanel(spaceId) {
  const toggle = page.locator(`[data-plugin-policy-toggle="${spaceId}"]`)
  await toggle.waitFor({ state: 'visible', timeout: 15000 })
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  const panel = page.locator(`[data-plugin-policy-panel="${spaceId}"]`)
  await panel.waitFor({ state: 'visible', timeout: 10000 })
  check(`policy toggle reports aria-expanded=true (${spaceId})`, (await page.getAttribute(`[data-plugin-policy-toggle="${spaceId}"]`, 'aria-expanded')) === 'true')
  return panel
}
async function policyCheckboxStates(panel) {
  const states = {}
  for (const plugin of PLUGINS) {
    states[plugin.id] = await panel.locator(`[data-plugin-policy-checkbox="${plugin.id}"]`).isChecked()
  }
  return states
}
function sameState(actual, expected) {
  return PLUGINS.every((plugin) => actual[plugin.id] === expected[plugin.id])
}
function allEnabled(bool) {
  return Object.fromEntries(PLUGINS.map((plugin) => [plugin.id, bool]))
}

async function clickSaveAndAwaitMessage(spaceId, expectedDisabled) {
  const panel = page.locator(`[data-plugin-policy-panel="${spaceId}"]`)
  const save = panel.locator(`[data-plugin-policy-save="${spaceId}"]`)
  await save.waitFor({ state: 'visible', timeout: 10000 })
  check(`policy save button is enabled before click (${spaceId})`, !(await save.isDisabled()))
  const [response] = await Promise.all([
    page.waitForResponse((res) => {
      if (res.request().method() !== 'POST') return false
      return new URL(res.url()).origin === controlOrigin && new URL(res.url()).pathname === `/local/v1/spaces/${spaceId}/plugin-policy`
    }, { timeout: 30000 }),
    save.click(),
  ])
  const requestBody = response.request().postDataJSON()
  const json = await response.json()
  log('POLICY_POST', {
    spaceId,
    status: response.status(),
    ok: json?.ok,
    requestBody,
    disabledPlugins: json?.value?.disabledPlugins,
    restartRequired: json?.value?.restartRequired,
  })
  check(`plugin-policy POST succeeds with strict body (${spaceId})`,
    response.status() === 200 && json?.ok === true
      && Array.isArray(json.value?.disabledPlugins)
      && typeof json.value?.restartRequired === 'boolean'
      && JSON.stringify(requestBody) === JSON.stringify({ disabledPlugins: expectedDisabled }))
  check(`plugin-policy POST returns the exact canonical disabled ids (${spaceId})`,
    JSON.stringify(json.value.disabledPlugins) === JSON.stringify(expectedDisabled), JSON.stringify(json.value.disabledPlugins))
  const message = page.locator(`[data-plugin-policy-message="${spaceId}"]`)
  await message.waitFor({ state: 'visible', timeout: 15000 })
  const messageText = await message.innerText()
  const expectedSuffix = json.value.restartRequired === true
    ? '已保存；当前空间正在运行，请停止后重新进入使其生效'
    : '已保存；下次启动生效'
  check(`policy save message explains restart requirement (${spaceId})`,
    messageText.includes(expectedSuffix) && /(停用|启用|启用\/停用)已保存/.test(messageText),
    JSON.stringify({ messageText, restartRequired: json.value.restartRequired }))
  check(`policy save message is rendered as status (${spaceId})`,
    (await message.getAttribute('data-kind')) === 'ok' && (await message.getAttribute('role')) === 'status')
  const noticeText = await page.locator('#notice').innerText()
  check(`global notice repeats the saved policy outcome (${spaceId})`, noticeText.includes('已保存') && noticeText.includes(expectedSuffix), noticeText)
  return { json, messageText, panel, save }
}

async function stopSpaceIfRunning(label) {
  const card = spaceCard(label)
  const stopButton = card.getByRole('button', { name: '停止', exact: true })
  if ((await stopButton.count()) === 0) {
    log('STOP_SKIPPED_NOT_RUNNING', { label, cardText: (await card.innerText()).slice(0, 220) })
    return false
  }
  const spaceId = await spaceIdOf(label)
  const [response] = await Promise.all([
    page.waitForResponse((res) => {
      if (res.request().method() !== 'POST') return false
      return new URL(res.url()).origin === controlOrigin && new URL(res.url()).pathname === `/local/v1/spaces/${spaceId}/stop`
    }, { timeout: 30000 }),
    stopButton.first().click(),
  ])
  const json = await response.json().catch(() => null)
  check(`stop ${label} succeeds before restart`, response.status() === 200 && json?.ok === true,
    JSON.stringify({ status: response.status(), error: json?.error ?? null }))
  await page.waitForFunction(({ label, spaceId }) => {
    const card = [...document.querySelectorAll('article.space-card')].find((el) => el.querySelector('h3')?.textContent === label)
    if (!card) return false
    const buttons = [...card.querySelectorAll('button')].map((button) => button.textContent)
    return buttons.includes('仅启动') && !buttons.includes('停止')
      && Boolean(card.querySelector(`[data-plugin-policy-toggle="${spaceId}"]`))
  }, { label, spaceId }, { timeout: 30000 })
  await page.waitForTimeout(300)
  return true
}

async function clickEnterFromCard(label) {
  const card = spaceCard(label)
  const enter = card.getByRole('button', { name: /进入空间|回到该空间/ }).first()
  await enter.waitFor({ state: 'visible', timeout: 15000 })
  await enter.click()
}

async function waitOfficialBrandHome() {
  await page.waitForFunction((origin) => location.origin !== origin, controlOrigin, { timeout: 90000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForFunction(() => document.title === '不加班 AI 工作台', null, { timeout: 30000 })
  await page.waitForTimeout(1200)
}

async function collectBrandEvidence() {
  return page.evaluate(() => ({
    title: document.title,
    origin: location.origin,
    hasBrandRoot: Boolean(document.querySelector('[data-no996-brand-root]')),
    hasBrandMark: Boolean(document.querySelector('[data-no996-brand-mark], [data-no996-mark], .no996-brand-mark')),
    hasStage3Root: Boolean(document.querySelector('[data-stage3-root]')),
    hasS3Class: Boolean(document.querySelector('.no996-s3')),
    bodyText: (document.body.innerText || '').slice(0, 2200),
  }))
}

async function memorySnapshotStatus() {
  return page.evaluate(async () => {
    const response = await fetch('/api/workbench-memory/brain/snapshot', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: '{}',
    })
    const text = await response.text()
    return { status: response.status, excerpt: text.replace(/\s+/g, ' ').slice(0, 240) }
  })
}

async function stage3State() {
  return page.evaluate(async () => {
    const response = await fetch('/local/v1/stage3/state')
    return { status: response.status, json: await response.json().catch(() => null) }
  })
}

try {
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  page = await context.newPage()
  page.on('pageerror', (error) => pageErrors.push(redact(String(error)).slice(0, 500)))
  page.on('response', (response) => {
    if (response.status() >= 400) badResponses.push({ url: safeUrl(response.url()), status: response.status() })
  })
  page.on('requestfailed', (request) => {
    const failure = request.failure()
    requestFailures.push({ url: safeUrl(request.url()), error: failure ? failure.errorText : 'unknown' })
  })

  // ===== 1) 首次经启动器进入默认空间 A，记录全启用基线与 Stage3 adopted 状态 =====
  try {
    const bootResponse = await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
    log('BOOTSTRAP_GOTO', { status: bootResponse ? bootResponse.status() : null })
  } catch (bootError) {
    log('BOOTSTRAP_GOTO_FAIL', {
      error: String(bootError).slice(0, 400),
      currentUrl: safeUrl(page.url()),
      badResponses: badResponses.slice(-6),
      pageErrors: pageErrors.slice(-3),
      body: await page.locator('body').innerText().catch(() => '').then((text) => text.slice(0, 900)),
    })
    throw bootError
  }
  await page.waitForFunction((origin) => location.origin !== origin, controlOrigin, { timeout: 90000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 60000 })
  await page.waitForFunction(() => document.title === '不加班 AI 工作台', null, { timeout: 30000 })
  await page.waitForTimeout(1000)
  origins.aBaseline = new URL(page.url()).origin
  const baselineA = await collectBrandEvidence()
  check('A full-enable baseline shows brand home and title', baselineA.title === '不加班 AI 工作台' && baselineA.hasStage3Root && baselineA.hasBrandRoot && baselineA.hasBrandMark, JSON.stringify(baselineA).slice(0, 500))

  // 在 A 采纳一个 Stage3 模板，用于证明 B 的 Stage3 状态是隔离的（B 应为 null）。
  await page.locator('[data-stage3-action="toggle-architectures"]').click({ timeout: 20000 })
  await page.locator('[data-stage3-template-card="brand-delivery"]').click({ timeout: 15000 })
  await page.locator('[data-stage3-action="adopt"]').waitFor({ state: 'visible', timeout: 15000 })
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 15000 })
  const adoptedA = await stage3State()
  check('A adopts stage3 template brand-delivery before policy change', adoptedA.status === 200 && adoptedA.json?.adoptedTemplateId === 'brand-delivery', JSON.stringify(adoptedA).slice(0, 300))
  await page.screenshot({ path: resolve(outDir, '01-space-a-default-enabled.png') })
  log('BASELINE_A', { ...baselineA, bodyText: undefined, adopted: adoptedA.json?.adoptedTemplateId })

  // ===== 2) 回控制页，对 A 展开插件策略并停用 brand + memory =====
  await gotoControl('after A baseline')
  const spaceIdA = await spaceIdOf(DEFAULT_SPACE_LABEL)
  check('control page lists space A with canonical card toggle', typeof spaceIdA === 'string' && spaceIdA.length > 0, `spaceIdA=${spaceIdA}`)

  let panelA = await openPolicyPanel(spaceIdA)
  const noteText = await panelA.locator('.policy-note').innerText()
  check('policy panel explains scope/profile/restart/no-delete semantics',
    noteText.includes('停用只影响此空间')
      && noteText.includes('记忆/团队预设官方 profile 将不再启用')
      && noteText.includes('运行中的空间需停止并重新进入后生效')
      && noteText.includes('不影响其他空间')
      && noteText.includes('不删数据'),
    noteText)
  const checkboxCount = await panelA.locator('[data-plugin-policy-checkbox]').count()
  check('policy panel renders exactly five plugin checkboxes', checkboxCount === 5, `count=${checkboxCount}`)
  const optionTexts = await panelA.locator('.policy-option').allInnerTexts()
  check('each checkbox label shows Chinese suggestion plus canonical plugin id',
    optionTexts.length === 5 && PLUGINS.every((plugin) =>
      optionTexts.some((text) => text.includes(plugin.id) && text.includes(plugin.zh))),
    JSON.stringify(optionTexts))
  const initialA = await policyCheckboxStates(panelA)
  check('space A policy opens with all five checkboxes checked', sameState(initialA, allEnabled(true)), JSON.stringify(initialA))
  await page.screenshot({ path: resolve(outDir, '02-control-policy-a-open.png'), fullPage: true })
  const lightColors = await page.evaluate(() => ({
    panel: getComputedStyle(document.querySelector('.policy-panel')).backgroundColor,
    card: getComputedStyle(document.querySelector('article.space-card')).backgroundColor,
    text: getComputedStyle(document.querySelector('.policy-option-text')).color,
  }))
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(250)
  const darkColors = await page.evaluate(() => ({
    panel: getComputedStyle(document.querySelector('.policy-panel')).backgroundColor,
    card: getComputedStyle(document.querySelector('article.space-card')).backgroundColor,
    text: getComputedStyle(document.querySelector('.policy-option-text')).color,
  }))
  check('policy panel follows the existing control-page dark color scheme variables',
    darkColors.panel !== lightColors.panel && darkColors.card !== lightColors.card && darkColors.text !== lightColors.text,
    JSON.stringify({ lightColors, darkColors }))
  await page.screenshot({ path: resolve(outDir, '02b-control-policy-a-dark.png'), fullPage: true })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.waitForTimeout(200)
  log('POLICY_DARK_MODE', { lightColors, darkColors })

  const brandBox = panelA.locator('[data-plugin-policy-checkbox="no996-workbench-brand"]')
  const memoryBox = panelA.locator('[data-plugin-policy-checkbox="no996-workbench-memory"]')
  await brandBox.uncheck()
  await memoryBox.uncheck()
  const expectedDisabledA = ['no996-workbench-brand', 'no996-workbench-memory']
  check('unchecked boxes reflect pending user choice before saving',
    !(await brandBox.isChecked()) && !(await memoryBox.isChecked())
      && (await panelA.locator('[data-plugin-policy-checkbox="no996-workbench-knowledge"]').isChecked()),
    JSON.stringify(await policyCheckboxStates(panelA)))

  const save1 = await clickSaveAndAwaitMessage(spaceIdA, expectedDisabledA)
  panelA = save1.panel
  check('after saving, A policy panel stays expanded and checked state is not reset',
    (await page.getAttribute(`[data-plugin-policy-toggle="${spaceIdA}"]`, 'aria-expanded')) === 'true'
      && (await panelA.isVisible())
      && sameState(await policyCheckboxStates(panelA), {
        'no996-workbench-brand': false,
        'no996-workbench-memory': false,
        'no996-workbench-knowledge': true,
        'no996-workbench-business': true,
        'no996-workbench-team-presets': true,
      }),
    JSON.stringify(await policyCheckboxStates(panelA)))
  const toggleLabelA = await page.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText()
  check('card toggle reflects saved disabled count', toggleLabelA.includes('插件策略') && toggleLabelA.includes('已停用 2 项'), toggleLabelA)
  const apiAfterSave1 = await controlSummary(spaceIdA)
  check('GET /local/v1/spaces projects exact persisted disabledPlugins on A',
    JSON.stringify(apiAfterSave1?.summary?.disabledPlugins) === JSON.stringify(expectedDisabledA),
    JSON.stringify(apiAfterSave1?.summary?.disabledPlugins))
  const registryAfterSave1 = registrySpace(spaceIdA)
  check('.spaces-registry.json persists A disabledPlugins immediately after save',
    JSON.stringify(registryAfterSave1?.disabledPlugins) === JSON.stringify(expectedDisabledA),
    JSON.stringify(registryAfterSave1?.disabledPlugins))
  await page.screenshot({ path: resolve(outDir, '03-control-policy-a-saved.png'), fullPage: true })
  log('SAVE_1', { spaceIdA, message: save1.messageText, restartRequired: save1.json.value.restartRequired, disabled: save1.json.value.disabledPlugins })

  // ===== 3) 停止 A 并重新进入：brand/memory 不再加载 =====
  const stoppedA1 = await stopSpaceIfRunning(DEFAULT_SPACE_LABEL)
  check('A running space was explicitly stopped before applying the new policy', stoppedA1 === true, `stopped=${stoppedA1}`)
  await clickEnterFromCard(DEFAULT_SPACE_LABEL)
  await page.waitForFunction((origin) => location.origin !== origin, controlOrigin, { timeout: 90000 })
  await page.waitForSelector('#root', { timeout: 30000 })
  await page.waitForFunction(() => (document.querySelector('#root')?.childElementCount ?? 0) > 0, null, { timeout: 30000 }).catch(() => {})
  await page.waitForTimeout(4500)
  origins.aDisabled = new URL(page.url()).origin
  const disabledA = await page.evaluate(() => {
    const leafHits = (needle) => [...document.querySelectorAll('body *')]
      .filter((element) => element.children.length === 0 && (element.textContent || '').trim() === needle)
      .map((element) => ({
        tag: element.tagName,
        cls: String(element.className || '').slice(0, 100),
        html: String(element.outerHTML || '').replace(/\s+/g, ' ').slice(0, 220),
      }))
    return {
      title: document.title,
      origin: location.origin,
      hasBrandRoot: Boolean(document.querySelector('[data-no996-brand-root]')),
      hasBrandMark: Boolean(document.querySelector('[data-no996-brand-mark], [data-no996-mark], .no996-brand-mark')),
      hasStage3Root: Boolean(document.querySelector('[data-stage3-root], .no996-s3')),
      ownMemoryDom: document.querySelectorAll('[class*="nwm-"]').length,
      rootChildren: document.querySelector('#root')?.childElementCount ?? 0,
      bodyText: (document.body.innerText || '').slice(0, 3000),
      homeHits: leafHits('首页'),
      memoryHits: leafHits('记忆'),
    }
  })
  const homeExactCount = await page.getByText('首页', { exact: true }).count()
  const memoryExactCount = await page.getByText('记忆', { exact: true }).count()
  const memoryDisabled = await memorySnapshotStatus()
  const evidenceDisabledA = { ...disabledA, homeExactCount, memoryExactCount, memory: memoryDisabled, bodyText: undefined }
  log('A_DISABLED', evidenceDisabledA)
  check('A after restart no longer loads brand root/mark or stage3 home',
    !disabledA.hasBrandRoot && !disabledA.hasBrandMark && !disabledA.hasStage3Root,
    JSON.stringify({ hasBrandRoot: disabledA.hasBrandRoot, hasBrandMark: disabledA.hasBrandMark, hasStage3Root: disabledA.hasStage3Root }))
  check('A after restart title is not the brand workbench title',
    disabledA.title !== '不加班 AI 工作台', `title=${JSON.stringify(disabledA.title)}`)
  check('A after restart has no own 首页 sidebar entry (exact text count 0)',
    homeExactCount === 0 && disabledA.homeHits.length === 0, `count=${homeExactCount} bodyStart=${JSON.stringify(disabledA.bodyText.slice(0, 160))}`)
  check('A after restart memory API is unavailable (non-200)',
    memoryDisabled.status !== 200, JSON.stringify(memoryDisabled))
  check('A after restart has no plugin-owned memory UI entry or DOM',
    disabledA.ownMemoryDom === 0 && !disabledA.memoryHits.some((hit) => /no996|nwm|workbench-memory/i.test(hit.cls + hit.html)),
    JSON.stringify({ ownMemoryDom: disabledA.ownMemoryDom, memoryHits: disabledA.memoryHits, memoryExactCount }))
  await page.screenshot({ path: resolve(outDir, '04-space-a-disabled-brand-memory.png') })
  const policyStateDisabled = readPolicyState(spaceIdA)
  check('A state/plugin-policy.json tracks only policy-disabled managed bundle (memory)',
    Boolean(policyStateDisabled) && policyStateDisabled.version === 1
      && JSON.stringify(policyStateDisabled.policyDisabled) === JSON.stringify(['no996-workbench-memory']),
    JSON.stringify(policyStateDisabled))
  const registryStillDisabled = registrySpace(spaceIdA)
  check('.spaces-registry.json still holds A disabled policy after restart',
    JSON.stringify(registryStillDisabled?.disabledPlugins) === JSON.stringify(expectedDisabledA),
    JSON.stringify(registryStillDisabled?.disabledPlugins))

  // ===== 4) 回控制页，新建空间 B 并进入：默认全启用、状态隔离 =====
  await gotoControl('after A disabled run')
  await page.fill('#space-label', NEW_SPACE_LABEL)
  const [createResponse] = await Promise.all([
    page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).origin === controlOrigin && new URL(res.url()).pathname === '/local/v1/spaces', { timeout: 30000 }),
    page.locator('#create-form button[type="submit"]').click(),
  ])
  const createJson = await createResponse.json()
  check('create space B via real control page form succeeds',
    createResponse.status() === 201 && createJson?.ok === true && createJson.value?.space?.summary?.label === NEW_SPACE_LABEL,
    JSON.stringify({ status: createResponse.status(), ok: createJson?.ok, label: createJson?.value?.space?.summary?.label }))
  await page.waitForSelector(`article.space-card h3:text-is("${NEW_SPACE_LABEL}")`, { timeout: 15000 })
  await page.waitForTimeout(500)
  const spaceIdB = await spaceIdOf(NEW_SPACE_LABEL)
  check('space B gets a distinct id with empty disabledPlugins',
    spaceIdB !== spaceIdA && JSON.stringify(createJson.value?.space?.summary?.disabledPlugins) === JSON.stringify([]),
    JSON.stringify({ spaceIdB, disabledPlugins: createJson.value?.space?.summary?.disabledPlugins }))
  // B 的策略面板默认 5 项全勾选；A 的持久策略不串到 B。
  let panelB = await openPolicyPanel(spaceIdB)
  check('space B policy panel starts with all five checkboxes checked', sameState(await policyCheckboxStates(panelB), allEnabled(true)), JSON.stringify(await policyCheckboxStates(panelB)))
  await page.screenshot({ path: resolve(outDir, '05-control-two-spaces-and-b-policy.png'), fullPage: true })
  await page.locator(`[data-plugin-policy-toggle="${spaceIdB}"]`).click()
  await page.waitForTimeout(250)

  await clickEnterFromCard(NEW_SPACE_LABEL)
  await waitOfficialBrandHome()
  origins.b = new URL(page.url()).origin
  const landingB = await collectBrandEvidence()
  check('space B is a distinct official Host authority', landingB.origin === origins.b && origins.b !== controlOrigin && origins.b !== origins.aBaseline && origins.b !== origins.aDisabled, `${origins.b}`)
  check('B default-enabled still renders brand home, title and brand mark',
    landingB.title === '不加班 AI 工作台' && landingB.hasStage3Root && landingB.hasBrandRoot && landingB.hasBrandMark,
    JSON.stringify(landingB).slice(0, 500))
  await page.waitForSelector('[data-no996-space-switch][data-no996-space-switch-state="ready"]', { timeout: 20000 })
  const spaceSwitcher = await page.evaluate(() => {
    const node = document.querySelector('[data-no996-space-label]')
    return {
      label: node?.getAttribute('data-no996-space-label') ?? null,
      state: document.querySelector('[data-no996-space-switch]')?.getAttribute('data-no996-space-switch-state') ?? null,
      text: node?.textContent ?? '',
    }
  })
  check('B sidebar footer space switcher reads current space label 空间B',
    spaceSwitcher.state === 'ready' && spaceSwitcher.label === NEW_SPACE_LABEL && spaceSwitcher.text.includes(NEW_SPACE_LABEL),
    JSON.stringify(spaceSwitcher))
  const memoryEntryB = await page.getByText('记忆', { exact: true }).count()
  check('B retains the plugin-owned memory sidebar entry', memoryEntryB > 0, `exactCount=${memoryEntryB}`)
  await page.screenshot({ path: resolve(outDir, '06-space-b-default-enabled.png') })
  // 真实点击 B 的记忆入口，确认记忆插件面板加载（新建记忆按钮）。
  await page.getByText('记忆', { exact: true }).last().click()
  await page.waitForSelector('button:has-text("新建记忆")', { timeout: 20000 })
  const memoryInB = await memorySnapshotStatus()
  check('B memory plugin is active and its snapshot API is 200', memoryInB.status === 200, JSON.stringify({ status: memoryInB.status }))
  const stateB = await stage3State()
  check('B stage3 state is isolated and has adoptedTemplateId null',
    stateB.status === 200 && stateB.json?.adoptedTemplateId === null,
    JSON.stringify({ status: stateB.status, adoptedTemplateId: stateB.json?.adoptedTemplateId, aAdopted: adoptedA.json?.adoptedTemplateId }))
  log('B_ENABLED', { origin: origins.b, ...landingB, bodyText: undefined, spaceSwitcher, memoryExactCount: memoryEntryB, memoryStatus: memoryInB.status, adoptedB: stateB.json?.adoptedTemplateId })

  // ===== 5) 回控制页，重新启用 A 的 brand + memory 并保存 =====
  await gotoControl('after B run')
  const reloadedToggleA = page.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`)
  await reloadedToggleA.focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector(`[data-plugin-policy-panel="${spaceIdA}"]`, { state: 'visible', timeout: 10000 })
  const reloadedPanelA = await openPolicyPanel(spaceIdA)
  check('policy toggle expands through real keyboard Enter and exposes aria-expanded=true',
    (await page.getAttribute(`[data-plugin-policy-toggle="${spaceIdA}"]`, 'aria-expanded')) === 'true'
      && (await reloadedPanelA.isVisible()),
    `activeElement=${await page.evaluate(() => document.activeElement?.getAttribute('data-plugin-policy-toggle') ?? document.activeElement?.tagName)}`)
  const reloadedStateA = await policyCheckboxStates(reloadedPanelA)
  check('reloaded control page initializes A checkboxes from persisted summary (brand+memory unchecked, rest checked)',
    sameState(reloadedStateA, {
      'no996-workbench-brand': false,
      'no996-workbench-memory': false,
      'no996-workbench-knowledge': true,
      'no996-workbench-business': true,
      'no996-workbench-team-presets': true,
    }),
    JSON.stringify(reloadedStateA))

  const reloadedBrand = reloadedPanelA.locator('[data-plugin-policy-checkbox="no996-workbench-brand"]')
  const reloadedMemory = reloadedPanelA.locator('[data-plugin-policy-checkbox="no996-workbench-memory"]')
  await reloadedBrand.check()
  await reloadedMemory.check()
  const save2 = await clickSaveAndAwaitMessage(spaceIdA, [])
  const panelA2 = save2.panel
  check('after restoring, A policy panel stays open and all five checkboxes remain checked',
    (await page.getAttribute(`[data-plugin-policy-toggle="${spaceIdA}"]`, 'aria-expanded')) === 'true'
      && (await panelA2.isVisible())
      && sameState(await policyCheckboxStates(panelA2), allEnabled(true)),
    JSON.stringify(await policyCheckboxStates(panelA2)))
  const apiAfterRestore = await controlSummary(spaceIdA)
  check('GET /local/v1/spaces shows A disabledPlugins cleared after restore',
    JSON.stringify(apiAfterRestore?.summary?.disabledPlugins) === JSON.stringify([]),
    JSON.stringify(apiAfterRestore?.summary?.disabledPlugins))
  const registryAfterRestore = registrySnapshot()
  const registryA = registryAfterRestore.spaces.find((space) => space.id === spaceIdA)
  const registryB = registryAfterRestore.spaces.find((space) => space.id === spaceIdB)
  check('.spaces-registry.json persists A cleared and B empty disabledPlugins',
    JSON.stringify(registryA?.disabledPlugins) === JSON.stringify([])
      && JSON.stringify(registryB?.disabledPlugins) === JSON.stringify([]),
    JSON.stringify({ a: registryA?.disabledPlugins, b: registryB?.disabledPlugins }))
  await page.screenshot({ path: resolve(outDir, '08-control-policy-a-restored.png'), fullPage: true })
  log('SAVE_2', { spaceIdA, message: save2.messageText, restartRequired: save2.json.value.restartRequired, disabled: save2.json.value.disabledPlugins })

  // ===== 6) 停止 A 再进入：brand 首页与 memory 入口恢复 =====
  const stoppedA2 = await stopSpaceIfRunning(DEFAULT_SPACE_LABEL)
  check('A running space was explicitly stopped before applying restored policy', stoppedA2 === true, `stopped=${stoppedA2}`)
  await clickEnterFromCard(DEFAULT_SPACE_LABEL)
  await waitOfficialBrandHome()
  origins.aRestored = new URL(page.url()).origin
  const restoredA = await collectBrandEvidence()
  const memoryEntryA = await page.getByText('记忆', { exact: true }).count()
  const memoryRestored = await memorySnapshotStatus()
  const stateARestored = await stage3State()
  log('A_RESTORED', {
    origin: origins.aRestored,
    title: restoredA.title,
    hasBrandRoot: restoredA.hasBrandRoot,
    hasBrandMark: restoredA.hasBrandMark,
    hasStage3Root: restoredA.hasStage3Root,
    memoryExactCount: memoryEntryA,
    memoryStatus: memoryRestored.status,
    adoptedTemplateId: stateARestored.json?.adoptedTemplateId,
    bodyStart: restoredA.bodyText.slice(0, 200),
  })
  check('A restored renders brand home (data-stage3-root, brand root, title, brand mark)',
    restoredA.title === '不加班 AI 工作台' && restoredA.hasStage3Root && restoredA.hasBrandRoot && restoredA.hasBrandMark,
    JSON.stringify(restoredA).slice(0, 500))
  check('A restored has the plugin-owned memory sidebar entry and working memory API',
    memoryEntryA > 0 && memoryRestored.status === 200,
    JSON.stringify({ memoryEntryA, memoryStatus: memoryRestored.status }))
  await page.screenshot({ path: resolve(outDir, '09-space-a-restored.png') })
  // 真实点击恢复后的记忆入口，确认面板加载。
  await page.getByText('记忆', { exact: true }).last().click()
  await page.waitForSelector('button:has-text("新建记忆")', { timeout: 20000 })
  const policyStateRestored = readPolicyState(spaceIdA)
  check('A state/plugin-policy.json is cleared after restored bundle policy takes effect',
    Boolean(policyStateRestored) && policyStateRestored.version === 1
      && JSON.stringify(policyStateRestored.policyDisabled) === JSON.stringify([]),
    JSON.stringify(policyStateRestored))
  check('A previously adopted stage3 template persisted across disable/restore restarts',
    stateARestored.status === 200 && stateARestored.json?.adoptedTemplateId === 'brand-delivery',
    JSON.stringify({ status: stateARestored.status, adopted: stateARestored.json?.adoptedTemplateId }))
  log('A_RESTORED_MEMORY_PANEL', { newMemoryButton: true })
  log('PAGE_ERRORS', { count: pageErrors.length, errors: pageErrors.slice(0, 5) })
  log('BAD_RESPONSES', { count: badResponses.length, responses: badResponses.slice(-12) })
  log('REQUEST_FAILURES', { count: requestFailures.length, failures: requestFailures.slice(-8) })

  // ===== 7) 关闭服务后 A/B 官方 Host 均停止 =====
  const inspectA = await service.manager.inspect(spaceIdA)
  const inspectB = await service.manager.inspect(spaceIdB)
  const pidA = inspectA.ok ? inspectA.value.pid : null
  const pidB = inspectB.ok ? inspectB.value.pid : null
  log('BEFORE_CLOSE', { a: inspectA.ok ? inspectA.value.endpoint?.origin : null, b: inspectB.ok ? inspectB.value.endpoint?.origin : null, pidA, pidB })
  await browser.close()
  browser = null
  await service.close()
  closed = true
  async function waitHostClosed(origin, pid) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      let reachable = false
      try {
        await fetch(origin + '/', { signal: AbortSignal.timeout(400) })
        reachable = true
      } catch {
        reachable = false
      }
      let processAlive = false
      if (typeof pid === 'number') {
        try { process.kill(pid, 0); processAlive = true } catch { processAlive = false }
      }
      if (!reachable && !processAlive) return true
      await new Promise((done) => setTimeout(done, 200))
    }
    return false
  }
  const aClosed = await waitHostClosed(origins.aRestored, pidA)
  const bClosed = await waitHostClosed(origins.b, pidB)
  check('closed service stops restored A Host', aClosed)
  check('closed service stops B Host', bClosed)

  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({
    ok: true,
    assertions,
    assertionCount: assertions.length,
    passed: assertions.filter((item) => item.ok).length,
    origins,
    spaces: { a: spaceIdA, b: spaceIdB },
    screenshots: [
      '01-space-a-default-enabled.png',
      '02-control-policy-a-open.png',
      '02b-control-policy-a-dark.png',
      '03-control-policy-a-saved.png',
      '04-space-a-disabled-brand-memory.png',
      '05-control-two-spaces-and-b-policy.png',
      '06-space-b-default-enabled.png',
      '08-control-policy-a-restored.png',
      '09-space-a-restored.png',
    ],
    logs,
  }, null, 2))
  log('ALL_OK', { assertions: assertions.length, passed: assertions.filter((item) => item.ok).length })
} catch (error) {
  log('E2E_FAILED', redact(String(error?.stack || error)))
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({
    ok: false,
    error: redact(String(error?.stack || error)),
    assertions,
    assertionCount: assertions.length,
    passed: assertions.filter((item) => item.ok).length,
    origins,
    logs,
  }, null, 2))
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
}
