/**
 * 第 07 步补验 · 真实浏览器边界（真实官方 Host + headless Chrome）。
 *
 * 覆盖：
 * 1) 同一控制面下双标签页：tab1 通过控制页表单新建空间 B，观察 tab2 是否自动刷新，reload 后可见；
 * 2) 双标签并发/交错保存 A 的插件策略：陈旧草稿最后写入胜出、Promise.all 同时保存两个不同合法策略，
 *    校验响应合法/磁盘完整/两页 reload 后一致，无 500/损坏/临时文件残留；
 * 3) 空间 B 的官方侧栏宽栏 / 56px rail 下空间切换触发器可见可点、弹层打开/Escape 关闭、恢复宽栏；
 * 4) A 仅停用知识库：品牌首页仍在、知识库入口消失、API 非 200、项目面板打不开知识库；恢复后入口/API/面板恢复且模板数据保留；
 * 5) A 同时停用业务域 + 团队预设：协作/业务 API 404、profile 不含团队预设 bundle、overlay 不含 business；
 *    恢复后 API 200、profile/overlay 恢复且模板数据保留。
 *
 * 仅使用临时 dataRoot、合成策略数据、无模型调用/真实凭据；未使用外网。
 * 运行：
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-policy-boundaries07.mjs
 */
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/policy-boundaries-ui07/e2e')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const dataRoot = resolve(outDir, 'data')
const logs = []
const assertions = []
const screenshots = []
const serviceEvents = []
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
  return String(text)
    .replace(/([?&](?:token|code|bootstrap)=)[^&\\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/g, 'Bearer [REDACTED]')
}
function log(...args) {
  const line = args.map((arg) => typeof arg === 'string' ? redact(arg) : redact(JSON.stringify(arg))).join(' ')
  logs.push(line)
  console.log(line)
}
function check(name, condition, detail = '') {
  const record = { name, ok: Boolean(condition), detail: redact(detail).slice(0, 1800) }
  assertions.push(record)
  log(condition ? 'PASS' : 'FAIL', name, record.detail)
  if (!condition) throw new Error(`ASSERT_FAILED ${name} ${record.detail}`)
}
function safeUrl(url) {
  try {
    const parsed = new URL(url)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return redact(String(url).slice(0, 220))
  }
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: 'e2e-policy-boundaries07-bootstrap-0123456789abcdef',
  autoEnter: true,
  onEvent: (event) => {
    serviceEvents.push(event)
    log('EVENT', event)
  },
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
let page2 = null
const pageErrors = []
const badResponses = []
const requestFailures = []
const origins = {}

function attach(targetPage, tag) {
  targetPage.on('pageerror', (error) => pageErrors.push({ tag, error: redact(String(error)).slice(0, 500) }))
  targetPage.on('response', (response) => {
    if (response.status() >= 400) badResponses.push({ tag, url: safeUrl(response.url()), status: response.status() })
  })
  targetPage.on('requestfailed', (request) => {
    const failure = request.failure()
    requestFailures.push({ tag, url: safeUrl(request.url()), error: failure ? failure.errorText : 'unknown' })
  })
}
async function shot(targetPage, name) {
  await targetPage.screenshot({ path: resolve(outDir, name) })
  screenshots.push(name)
  log('SCREENSHOT', { name })
}

function registrySnapshot() {
  return JSON.parse(readFileSync(resolve(dataRoot, '.spaces-registry.json'), 'utf8'))
}
function registrySpace(spaceId) {
  return registrySnapshot().spaces.find((space) => space.id === spaceId)
}
function policyStateFile(spaceId) {
  return resolve(dataRoot, 'spaces', spaceId, 'state', 'plugin-policy.json')
}
function readPolicyState(spaceId) {
  const file = policyStateFile(spaceId)
  if (!existsSync(file)) return null
  return JSON.parse(readFileSync(file, 'utf8'))
}
function profilePath(spaceId) {
  return resolve(dataRoot, 'spaces', spaceId, 'dsh-home', 'profiles', 'web', 'package.json')
}
function readProfile(spaceId) {
  return JSON.parse(readFileSync(profilePath(spaceId), 'utf8'))
}
function overlayPath(spaceId) {
  return resolve(dataRoot, 'spaces', spaceId, 'workbench', '.runtime', spaceId, 'plugins.patch.yml')
}
function readOverlay(spaceId) {
  const file = overlayPath(spaceId)
  return existsSync(file) ? readFileSync(file, 'utf8') : ''
}
function tempArtifacts() {
  return readdirSync(dataRoot).filter((name) => name.endsWith('.tmp') || name.includes('.lock') || name.endsWith('.swp'))
}
function eventsSince(index) {
  return serviceEvents.slice(index)
}

function spaceCard(targetPage, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return targetPage.locator('article.space-card').filter({
    has: targetPage.locator('h3').filter({ hasText: new RegExp(`^${escaped}$`) }),
  }).first()
}
async function spaceIdOf(targetPage, label) {
  const card = spaceCard(targetPage, label)
  await card.waitFor({ state: 'visible', timeout: 20000 })
  return card.locator('[data-plugin-policy-toggle]').first().getAttribute('data-plugin-policy-toggle')
}
async function cardLabels(targetPage) {
  return targetPage.evaluate(() => [...document.querySelectorAll('article.space-card h3')].map((node) => node.textContent))
}

async function waitOnControlPage(targetPage, tag, reason) {
  await targetPage.waitForFunction((origin) => location.origin === origin, controlOrigin, { timeout: 30000 })
  await targetPage.waitForSelector('#workspace-ui', { state: 'visible', timeout: 20000 })
  await targetPage.waitForSelector('#create-form', { timeout: 15000 })
  await targetPage.waitForFunction(() => document.querySelectorAll('article.space-card').length > 0, null, { timeout: 20000 })
  await targetPage.waitForTimeout(1100)
  check(`control tab ${tag} stays on control origin (${reason})`, new URL(targetPage.url()).origin === controlOrigin, safeUrl(targetPage.url()))
}
async function gotoControl(targetPage, tag, reason) {
  let lastError = null
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await targetPage.goto(service.controlUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
      log('CONTROL_GOTO', {
        tag, attempt, reason,
        status: response ? response.status() : null,
        here: safeUrl(targetPage.url()),
        pageErrors: pageErrors.slice(-2),
      })
      if (!response || response.status() < 400) {
        await waitOnControlPage(targetPage, tag, reason)
        return response
      }
      lastError = new Error(`control navigation HTTP ${response.status()}`)
    } catch (error) {
      lastError = error
      log('CONTROL_NAV_FAIL', { tag, attempt, reason, error: redact(String(error)).slice(0, 400), currentUrl: safeUrl(targetPage.url()) })
    }
    await sleep(700)
  }
  throw lastError || new Error(`control navigation failed (${reason})`)
}

async function controlToken(targetPage) {
  return targetPage.evaluate(() => {
    try { return JSON.parse(sessionStorage.getItem('no996.control.session.v1') || '{}').token || '' } catch { return '' }
  })
}
async function controlApiSpaces(targetPage) {
  const token = await controlToken(targetPage)
  return targetPage.evaluate(async (bearer) => {
    const response = await fetch('/local/v1/spaces', {
      headers: { Authorization: `Bearer ${bearer}`, Accept: 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
    })
    return { status: response.status, json: await response.json().catch(() => null) }
  }, token)
}
async function controlSummary(targetPage, spaceId) {
  const listed = await controlApiSpaces(targetPage)
  if (listed.status !== 200 || listed.json?.ok !== true) throw new Error(`control spaces API failed: ${listed.status}`)
  return listed.json.value.spaces.find((view) => view.summary.id === spaceId)
}

async function openPolicyPanel(targetPage, spaceId) {
  const toggle = targetPage.locator(`[data-plugin-policy-toggle="${spaceId}"]`)
  await toggle.waitFor({ state: 'visible', timeout: 15000 })
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  const panel = targetPage.locator(`[data-plugin-policy-panel="${spaceId}"]`)
  await panel.waitFor({ state: 'visible', timeout: 10000 })
  return panel
}
async function policyStates(targetPage, spaceId) {
  const states = {}
  for (const plugin of PLUGINS) {
    states[plugin.id] = await targetPage.locator(`[data-plugin-policy-checkbox="${plugin.id}"][data-plugin-policy-space="${spaceId}"]`).isChecked()
  }
  return states
}
function sameState(actual, expected) {
  return PLUGINS.every((plugin) => actual[plugin.id] === expected[plugin.id])
}
function allEnabled(bool) {
  return Object.fromEntries(PLUGINS.map((plugin) => [plugin.id, bool]))
}
function stateFromDisabled(disabledIds) {
  return Object.fromEntries(PLUGINS.map((plugin) => [plugin.id, !disabledIds.includes(plugin.id)]))
}
async function setPolicy(targetPage, spaceId, disabledIds) {
  await openPolicyPanel(targetPage, spaceId)
  for (const plugin of PLUGINS) {
    const box = targetPage.locator(`[data-plugin-policy-checkbox="${plugin.id}"][data-plugin-policy-space="${spaceId}"]`)
    const desired = !disabledIds.includes(plugin.id)
    if ((await box.isChecked()) !== desired) await box.setChecked(desired)
  }
}
async function savePolicy(targetPage, tag, spaceId, label, expectedDisabled) {
  const panel = targetPage.locator(`[data-plugin-policy-panel="${spaceId}"]`)
  const save = panel.locator(`[data-plugin-policy-save="${spaceId}"]`)
  await save.waitFor({ state: 'visible', timeout: 10000 })
  const [response] = await Promise.all([
    targetPage.waitForResponse((res) => {
      if (res.request().method() !== 'POST') return false
      return new URL(res.url()).origin === controlOrigin && new URL(res.url()).pathname === `/local/v1/spaces/${spaceId}/plugin-policy`
    }, { timeout: 30000 }),
    save.click(),
  ])
  const requestBody = response.request().postDataJSON()
  const json = await response.json().catch(() => null)
  const message = targetPage.locator(`[data-plugin-policy-message="${spaceId}"]`)
  await message.waitFor({ state: 'visible', timeout: 15000 })
  const messageText = await message.innerText()
  const messageKind = await message.getAttribute('data-kind')
  const messageRole = await message.getAttribute('role')
  const result = {
    tag, label, spaceId,
    status: response.status(),
    requestBody,
    responseDisabled: json?.value?.disabledPlugins,
    restartRequired: json?.value?.restartRequired,
    revision: json?.value?.space?.summary?.revision,
    error: json?.error ?? null,
    messageText, messageKind, messageRole,
    json,
  }
  log('POLICY_POST', result)
  check(`policy save response is valid 200 with canonical disabledPlugins (${label})`,
    response.status() === 200 && json?.ok === true
      && Array.isArray(json.value?.disabledPlugins)
      && typeof json.value?.restartRequired === 'boolean'
      && JSON.stringify(json.value.disabledPlugins) === JSON.stringify(expectedDisabled)
      && JSON.stringify(requestBody) === JSON.stringify({ disabledPlugins: expectedDisabled }),
    JSON.stringify({ status: result.status, requestBody, responseDisabled: result.responseDisabled, restartRequired: result.restartRequired, revision: result.revision, error: result.error }))
  check(`policy save message is an ok status with restart suffix (${label})`,
    /(停用|启用|启用\/停用)已保存/.test(messageText)
      && messageText.includes(json.value.restartRequired === true ? '当前空间正在运行，请停止后重新进入使其生效' : '下次启动生效')
      && messageKind === 'ok' && messageRole === 'status',
    JSON.stringify({ messageText, messageKind, messageRole, restartRequired: result.restartRequired }))
  return result
}

async function stopSpaceIfRunning(targetPage, tag, label) {
  const card = spaceCard(targetPage, label)
  const stopButton = card.getByRole('button', { name: '停止', exact: true })
  if ((await stopButton.count()) === 0) {
    log('STOP_SKIPPED_NOT_RUNNING', { tag, label, cardText: (await card.innerText()).slice(0, 220) })
    return false
  }
  const spaceId = await spaceIdOf(targetPage, label)
  const [response] = await Promise.all([
    targetPage.waitForResponse((res) => {
      if (res.request().method() !== 'POST') return false
      return new URL(res.url()).origin === controlOrigin && new URL(res.url()).pathname === `/local/v1/spaces/${spaceId}/stop`
    }, { timeout: 30000 }),
    stopButton.first().click(),
  ])
  const json = await response.json().catch(() => null)
  check(`stop ${label} succeeds before restart (${tag})`, response.status() === 200 && json?.ok === true,
    JSON.stringify({ status: response.status(), error: json?.error ?? null }))
  await targetPage.waitForFunction(({ label, spaceId }) => {
    const card = [...document.querySelectorAll('article.space-card')].find((el) => el.querySelector('h3')?.textContent === label)
    if (!card) return false
    const buttons = [...card.querySelectorAll('button')].map((button) => button.textContent)
    return buttons.includes('仅启动') && !buttons.includes('停止') && Boolean(card.querySelector(`[data-plugin-policy-toggle="${spaceId}"]`))
  }, { label, spaceId }, { timeout: 30000 })
  await targetPage.waitForTimeout(300)
  return true
}
async function clickEnterFromCard(targetPage, label) {
  const card = spaceCard(targetPage, label)
  const enter = card.getByRole('button', { name: /进入空间|回到该空间/ }).first()
  await enter.waitFor({ state: 'visible', timeout: 15000 })
  await enter.click()
}

async function waitBrandHome(targetPage, requireStage3 = true) {
  await targetPage.waitForFunction((origin) => location.origin !== origin, controlOrigin, { timeout: 90000 })
  await targetPage.waitForFunction(() => document.title === '不加班 AI 工作台', null, { timeout: 45000 })
  if (requireStage3) {
    await targetPage.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  } else {
    await targetPage.waitForSelector('[data-stage3-root]', { timeout: 20000 }).catch(() => null)
  }
  await targetPage.waitForTimeout(1200)
}
async function collectHome(targetPage) {
  return targetPage.evaluate(() => ({
    title: document.title,
    origin: location.origin,
    hasBrandRoot: Boolean(document.querySelector('[data-no996-brand-root]')),
    hasBrandMark: Boolean(document.querySelector('[data-no996-brand-mark], [data-no996-mark], .no996-brand-mark')),
    hasStage3Root: Boolean(document.querySelector('[data-stage3-root]')),
    hasS3Class: Boolean(document.querySelector('.no996-s3')),
    knowledgeNavButtons: document.querySelectorAll('nav button[aria-label="知识库"]').length,
    memoryNavButtons: document.querySelectorAll('nav button[aria-label="记忆"]').length,
    bodyText: (document.body.innerText || '').slice(0, 2200),
  }))
}
async function hostFetch(targetPage, path, options = {}) {
  return targetPage.evaluate(async ({ path, method, body }) => {
    const init = { method: method || 'GET', cache: 'no-store', credentials: 'same-origin', headers: { accept: 'application/json' } }
    if (body !== undefined) {
      init.headers['content-type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    try {
      const response = await fetch(path, init)
      const text = await response.text()
      let json = null
      try { json = JSON.parse(text) } catch { /* non-JSON response */ }
      return { status: response.status, text: text.replace(/\s+/g, ' ').slice(0, 320), json }
    } catch (error) {
      return { status: 0, error: String(error), text: '' }
    }
  }, { path, method: options.method || 'GET', body: options.body })
}
async function exactTextCount(targetPage, text) {
  return targetPage.getByText(text, { exact: true }).count()
}
async function sidebarSnapshot(targetPage) {
  return targetPage.evaluate(() => {
    const toggle = document.querySelector('[data-sidebar-toggle]')
    if (!toggle) return null
    let root = toggle
    while (root && root.getBoundingClientRect().height < 500) root = root.parentElement
    const columnRect = root?.getBoundingClientRect()
    const toggleRect = toggle.getBoundingClientRect()
    const frame = document.querySelector('[data-rightbar-collapsed]')
    const switcherRoot = document.querySelector('[data-no996-space-switcher-root]')
    const trigger = document.querySelector('[data-no996-space-switch]')
    const triggerRect = trigger?.getBoundingClientRect()
    return {
      toggleLabel: toggle.getAttribute('aria-label'),
      toggleFocused: document.activeElement === toggle,
      toggleRect: { x: toggleRect.x, y: toggleRect.y, width: toggleRect.width, height: toggleRect.height },
      sidebarWidth: columnRect ? columnRect.width : -1,
      sidebarLeft: columnRect ? columnRect.left : -1,
      sidebarRight: columnRect ? columnRect.right : -1,
      rootClass: root?.className ?? null,
      frameColumns: frame ? getComputedStyle(frame).gridTemplateColumns : null,
      frameSidebarCollapsed: frame?.hasAttribute('data-sidebar-collapsed') ?? null,
      switcherClass: switcherRoot?.className ?? null,
      triggerVisible: Boolean(trigger && triggerRect.width > 0 && triggerRect.height > 0),
      trigger: trigger ? {
        label: trigger.getAttribute('aria-label'),
        title: trigger.getAttribute('title'),
        text: trigger.textContent,
        state: trigger.getAttribute('data-no996-space-switch-state'),
        spaceLabel: trigger.getAttribute('data-no996-space-label'),
        expanded: trigger.getAttribute('aria-expanded'),
        rect: { x: triggerRect.x, y: triggerRect.y, width: triggerRect.width, height: triggerRect.height },
      } : null,
    }
  })
}

try {
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  page = await context.newPage()
  attach(page, 'tab1')

  // ===== 1) tab1 经 bootstrap 进入 A（品牌首页），采纳品牌整案交付组模板 =====
  let bootOk = false
  for (let attempt = 1; attempt <= 2 && !bootOk; attempt += 1) {
    try {
      const bootResponse = await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
      log('BOOTSTRAP_GOTO', { attempt, status: bootResponse ? bootResponse.status() : null })
      await page.waitForFunction((origin) => location.origin !== origin, controlOrigin, { timeout: 90000 })
      await page.waitForSelector('[data-stage3-root]', { timeout: 60000 })
      await page.waitForFunction(() => document.title === '不加班 AI 工作台', null, { timeout: 30000 })
      await page.waitForTimeout(1000)
      bootOk = true
    } catch (bootError) {
      log('BOOTSTRAP_GOTO_FAIL', { attempt, error: redact(String(bootError)).slice(0, 400), currentUrl: safeUrl(page.url()) })
      if (attempt === 2) throw bootError
      await sleep(700)
    }
  }
  origins.aBaseline = new URL(page.url()).origin
  const baselineA = await collectHome(page)
  check('A baseline renders brand home (title, brand root/mark, stage3 root)',
    baselineA.title === '不加班 AI 工作台' && baselineA.hasStage3Root && baselineA.hasBrandRoot && baselineA.hasBrandMark,
    JSON.stringify(baselineA).slice(0, 600))
  await page.locator('[data-stage3-action="toggle-architectures"]').click({ timeout: 20000 })
  await page.locator('[data-stage3-template-card="brand-delivery"]').click({ timeout: 15000 })
  await page.locator('[data-stage3-action="adopt"]').waitFor({ state: 'visible', timeout: 15000 })
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 15000 })
  const adoptedA = await hostFetch(page, '/local/v1/stage3/state')
  check('A adopts stage3 template brand-delivery before policy changes',
    adoptedA.status === 200 && adoptedA.json?.adoptedTemplateId === 'brand-delivery',
    JSON.stringify(adoptedA).slice(0, 300))
  await shot(page, '01-a-baseline-adopted.png')

  // ===== 2) 打开第二个控制页标签；tab1 表单新建 B，观察 tab2 是否需要 reload =====
  await gotoControl(page, 'tab1', 'after A baseline adopt')
  const spaceIdA = await spaceIdOf(page, DEFAULT_SPACE_LABEL)
  check('tab1 control page lists A with canonical policy toggle', typeof spaceIdA === 'string' && spaceIdA.length > 0, `spaceIdA=${spaceIdA}`)

  page2 = await context.newPage()
  attach(page2, 'tab2')
  const tab2Response = await page2.goto(`${service.controlUrl}#space=`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  log('CONTROL_GOTO', { tag: 'tab2', attempt: 1, reason: 'initial second control tab', status: tab2Response ? tab2Response.status() : null, here: safeUrl(page2.url()) })
  await waitOnControlPage(page2, 'tab2', 'initial open with #space=')
  const tab2InitialLabels = await cardLabels(page2)
  check('tab2 opens as a second control tab on same origin and lists existing A',
    tab2InitialLabels.length === 1 && tab2InitialLabels[0] === DEFAULT_SPACE_LABEL,
    JSON.stringify(tab2InitialLabels))
  const token1 = await controlToken(page)
  const token2 = await controlToken(page2)
  check('both control tabs hold their own non-empty loopback session token',
    token1.length > 0 && token2.length > 0,
    JSON.stringify({ token1Length: token1.length, token2Length: token2.length, distinct: token1 !== token2 }))

  await page.fill('#space-label', NEW_SPACE_LABEL)
  const [createResponse] = await Promise.all([
    page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).origin === controlOrigin && new URL(res.url()).pathname === '/local/v1/spaces', { timeout: 30000 }),
    page.locator('#create-form button[type="submit"]').click(),
  ])
  const createJson = await createResponse.json()
  check('tab1 creates space B via real control page form',
    createResponse.status() === 201 && createJson?.ok === true && createJson.value?.space?.summary?.label === NEW_SPACE_LABEL,
    JSON.stringify({ status: createResponse.status(), ok: createJson?.ok, label: createJson?.value?.space?.summary?.label }))
  await page.waitForSelector(`article.space-card h3:text-is("${NEW_SPACE_LABEL}")`, { timeout: 15000 })
  await page.waitForTimeout(500)
  const spaceIdB = await spaceIdOf(page, NEW_SPACE_LABEL)
  check('space B has a distinct id and empty disabledPlugins',
    spaceIdB !== spaceIdA && JSON.stringify(createJson.value?.space?.summary?.disabledPlugins) === JSON.stringify([]),
    JSON.stringify({ spaceIdA, spaceIdB, disabledPlugins: createJson.value?.space?.summary?.disabledPlugins }))
  const tab1LabelsAfterCreate = await cardLabels(page)

  await page2.waitForTimeout(1100)
  const tab2LabelsBeforeReload = await cardLabels(page2)
  log('TAB2_EXTERNAL_CREATE_OBSERVATION', {
    tab1LabelsAfterCreate,
    tab2LabelsBeforeReload,
    autoRefreshed: tab2LabelsBeforeReload.includes(NEW_SPACE_LABEL),
    note: '控制页没有轮询/推送；tab2 不自动出现 tab1 新建的 B，需要 reload/goto 重新读取 GET /local/v1/spaces',
  })
  await shot(page, '02-tab1-created-b.png')
  await gotoControl(page2, 'tab2', 'reload after tab1 created B')
  const tab2LabelsAfterReload = await cardLabels(page2)
  check('tab2 sees space B created by tab1 after reload (no auto-sync observed)',
    tab2LabelsAfterReload.includes(DEFAULT_SPACE_LABEL) && tab2LabelsAfterReload.includes(NEW_SPACE_LABEL),
    JSON.stringify({ beforeReload: tab2LabelsBeforeReload, afterReload: tab2LabelsAfterReload, autoRefreshedBeforeReload: tab2LabelsBeforeReload.includes(NEW_SPACE_LABEL) }))

  // ===== 3a) 双标签陈旧草稿：tab2 先保存 memory-only，tab1 再保存旧草稿 brand-only =====
  await openPolicyPanel(page, spaceIdA)
  const tab1InitialA = await policyStates(page, spaceIdA)
  check('tab1 A policy panel opens with all five boxes checked before concurrency tests',
    sameState(tab1InitialA, allEnabled(true)), JSON.stringify(tab1InitialA))
  await page.locator(`[data-plugin-policy-checkbox="no996-workbench-brand"][data-plugin-policy-space="${spaceIdA}"]`).uncheck()
  const tab1DraftA = await policyStates(page, spaceIdA)
  check('tab1 holds unsaved draft with only brand unchecked',
    sameState(tab1DraftA, stateFromDisabled(['no996-workbench-brand'])), JSON.stringify(tab1DraftA))

  await openPolicyPanel(page2, spaceIdA)
  const tab2InitialA = await policyStates(page2, spaceIdA)
  check('tab2 A policy panel also opens from persisted all-enabled summary',
    sameState(tab2InitialA, allEnabled(true)), JSON.stringify(tab2InitialA))
  await setPolicy(page2, spaceIdA, ['no996-workbench-memory'])
  const saveTab2First = await savePolicy(page2, 'tab2', spaceIdA, 'tab2-memory-only', ['no996-workbench-memory'])
  check('tab2 first save reports running space restartRequired=true', saveTab2First.restartRequired === true)
  const registryAfterTab2 = registrySpace(spaceIdA)
  const summaryAfterTab2 = await controlSummary(page2, spaceIdA)
  check('disk and GET summary hold tab2 memory-only policy before tab1 stale save',
    JSON.stringify(registryAfterTab2?.disabledPlugins) === JSON.stringify(['no996-workbench-memory'])
      && JSON.stringify(summaryAfterTab2?.summary?.disabledPlugins) === JSON.stringify(['no996-workbench-memory']),
    JSON.stringify({ disk: registryAfterTab2?.disabledPlugins, summary: summaryAfterTab2?.summary?.disabledPlugins }))

  const tab1StaleBeforeSave = await policyStates(page, spaceIdA)
  const tab1ToggleDuringStale = await page.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText()
  check('tab1 UI still shows its old unsaved draft (brand off, memory on) while tab2 saved server-side',
    sameState(tab1StaleBeforeSave, stateFromDisabled(['no996-workbench-brand'])),
    JSON.stringify({ tab1StaleBeforeSave, tab1ToggleDuringStale, serverDisabled: ['no996-workbench-memory'] }))
  await shot(page2, '03-tab2-saved-memory-only.png')

  const saveTab1Stale = await savePolicy(page, 'tab1', spaceIdA, 'tab1-stale-brand-only', ['no996-workbench-brand'])
  check('tab1 stale save reports running space restartRequired=true', saveTab1Stale.restartRequired === true)
  const registryAfterStale = registrySpace(spaceIdA)
  const summaryAfterStaleTab2 = await controlSummary(page2, spaceIdA)
  check('last write wins: tab1 stale brand-only replaces tab2 memory-only (no merge/partial state)',
    JSON.stringify(registryAfterStale?.disabledPlugins) === JSON.stringify(['no996-workbench-brand'])
      && JSON.stringify(summaryAfterStaleTab2?.summary?.disabledPlugins) === JSON.stringify(['no996-workbench-brand']),
    JSON.stringify({ disk: registryAfterStale?.disabledPlugins, summaryFromTab2: summaryAfterStaleTab2?.summary?.disabledPlugins }))
  check('no temp/lock artifacts after sequential cross-tab policy writes', tempArtifacts().length === 0, JSON.stringify(tempArtifacts()))
  await shot(page, '04-tab1-stale-save-won.png')

  await gotoControl(page, 'tab1', 'reload tab1 after stale save')
  await gotoControl(page2, 'tab2', 'reload tab2 after stale save')
  await openPolicyPanel(page, spaceIdA)
  await openPolicyPanel(page2, spaceIdA)
  const statesAfterStaleTab1 = await policyStates(page, spaceIdA)
  const statesAfterStaleTab2 = await policyStates(page2, spaceIdA)
  check('after reload both tabs show last-writer brand-only policy consistently',
    sameState(statesAfterStaleTab1, stateFromDisabled(['no996-workbench-brand']))
      && sameState(statesAfterStaleTab2, stateFromDisabled(['no996-workbench-brand'])),
    JSON.stringify({ tab1: statesAfterStaleTab1, tab2: statesAfterStaleTab2 }))
  const toggleTextsAfterStale = {
    tab1: await page.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText(),
    tab2: await page2.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText(),
  }
  check('after reload both tabs toggle labels show 已停用 1 项',
    toggleTextsAfterStale.tab1.includes('已停用 1 项') && toggleTextsAfterStale.tab2.includes('已停用 1 项'),
    JSON.stringify(toggleTextsAfterStale))

  // ===== 3b) 双标签同时点击保存两个不同合法策略 =====
  const targetTab1 = ['no996-workbench-memory', 'no996-workbench-knowledge']
  const targetTab2 = ['no996-workbench-brand', 'no996-workbench-business']
  await setPolicy(page, spaceIdA, targetTab1)
  await setPolicy(page2, spaceIdA, targetTab2)
  const draftsBeforeConcurrent = {
    tab1: await policyStates(page, spaceIdA),
    tab2: await policyStates(page2, spaceIdA),
  }
  check('both tabs hold distinct valid drafts before simultaneous save',
    sameState(draftsBeforeConcurrent.tab1, stateFromDisabled(targetTab1))
      && sameState(draftsBeforeConcurrent.tab2, stateFromDisabled(targetTab2)),
    JSON.stringify(draftsBeforeConcurrent))
  log('CONCURRENT_SAVE_START', { tab1Target: targetTab1, tab2Target: targetTab2 })
  const [concurrent1, concurrent2] = await Promise.all([
    savePolicy(page, 'tab1', spaceIdA, 'tab1-concurrent', targetTab1),
    savePolicy(page2, 'tab2', spaceIdA, 'tab2-concurrent', targetTab2),
  ])
  check('concurrent saves both return restartRequired=true with distinct revisions',
    concurrent1.restartRequired === true && concurrent2.restartRequired === true
      && typeof concurrent1.revision === 'number' && typeof concurrent2.revision === 'number'
      && concurrent1.revision !== concurrent2.revision,
    JSON.stringify({ tab1Revision: concurrent1.revision, tab2Revision: concurrent2.revision }))
  const winnerIsTab1 = concurrent1.revision > concurrent2.revision
  const winnerTarget = winnerIsTab1 ? targetTab1 : targetTab2
  const registryAfterConcurrent = registrySpace(spaceIdA)
  const summaryAfterConcurrent = await controlSummary(page2, spaceIdA)
  check('concurrent race leaves one complete legal canonical policy on disk and in GET summary',
    JSON.stringify(registryAfterConcurrent?.disabledPlugins) === JSON.stringify(winnerTarget)
      && JSON.stringify(summaryAfterConcurrent?.summary?.disabledPlugins) === JSON.stringify(winnerTarget)
      && (JSON.stringify(registryAfterConcurrent?.disabledPlugins) === JSON.stringify(targetTab1)
        || JSON.stringify(registryAfterConcurrent?.disabledPlugins) === JSON.stringify(targetTab2)),
    JSON.stringify({ winner: winnerIsTab1 ? 'tab1' : 'tab2', expected: winnerTarget, disk: registryAfterConcurrent?.disabledPlugins, summary: summaryAfterConcurrent?.summary?.disabledPlugins, revisions: { tab1: concurrent1.revision, tab2: concurrent2.revision } }))
  check('no temp/lock artifacts after simultaneous policy saves', tempArtifacts().length === 0, JSON.stringify(tempArtifacts()))
  log('CONCURRENT_SAVE_RESULT', {
    winner: winnerIsTab1 ? 'tab1' : 'tab2',
    finalDisabled: registryAfterConcurrent?.disabledPlugins,
    revisions: { tab1: concurrent1.revision, tab2: concurrent2.revision },
  })

  await gotoControl(page, 'tab1', 'reload tab1 after concurrent save')
  await gotoControl(page2, 'tab2', 'reload tab2 after concurrent save')
  await openPolicyPanel(page, spaceIdA)
  await openPolicyPanel(page2, spaceIdA)
  const finalStatesConcurrent1 = await policyStates(page, spaceIdA)
  const finalStatesConcurrent2 = await policyStates(page2, spaceIdA)
  check('after reload both tabs converge on the same final concurrent policy state',
    sameState(finalStatesConcurrent1, stateFromDisabled(winnerTarget))
      && sameState(finalStatesConcurrent2, stateFromDisabled(winnerTarget)),
    JSON.stringify({ expected: stateFromDisabled(winnerTarget), tab1: finalStatesConcurrent1, tab2: finalStatesConcurrent2 }))
  const concurrentToggleTexts = {
    tab1: await page.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText(),
    tab2: await page2.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText(),
  }
  check('after reload both tabs show the same disabled count for the final policy',
    concurrentToggleTexts.tab1 === concurrentToggleTexts.tab2 && concurrentToggleTexts.tab1.includes(`已停用 ${winnerTarget.length} 项`),
    JSON.stringify(concurrentToggleTexts))
  await shot(page, '05-tab1-concurrent-final.png')
  await shot(page2, '05-tab2-concurrent-final.png')

  // ===== 4) B 空间：宽栏 / rail 下空间切换触发器 + 弹层 =====
  await clickEnterFromCard(page, NEW_SPACE_LABEL)
  await waitBrandHome(page)
  origins.b = new URL(page.url()).origin
  const landingB = await collectHome(page)
  check('B default-enabled renders brand home on distinct official Host origin',
    landingB.title === '不加班 AI 工作台' && landingB.hasStage3Root && landingB.hasBrandRoot && landingB.hasBrandMark
      && landingB.origin !== controlOrigin && landingB.origin !== origins.aBaseline,
    JSON.stringify({ origin: landingB.origin, title: landingB.title, hasStage3Root: landingB.hasStage3Root }))
  await page.waitForSelector('[data-no996-space-switch][data-no996-space-switch-state="ready"]', { timeout: 20000 })
  const railWide = await sidebarSnapshot(page)
  check('B wide sidebar shows space switcher label 空间B and readable 当前空间 text',
    railWide?.sidebarWidth >= 270 && railWide?.switcherClass?.includes('is-wide')
      && railWide.trigger?.state === 'ready' && railWide.trigger?.spaceLabel === NEW_SPACE_LABEL
      && railWide.trigger?.label?.includes(NEW_SPACE_LABEL)
      && railWide.trigger?.text?.includes('当前空间') && railWide.trigger?.text?.includes(NEW_SPACE_LABEL)
      && railWide.trigger?.rect?.width > 200 && railWide.trigger?.rect?.height >= 40,
    JSON.stringify(railWide).slice(0, 900))
  await shot(page, '06-b-sidebar-wide.png')

  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(700)
  const railCollapsed = await sidebarSnapshot(page)
  check('clicking official sidebar toggle collapses B sidebar 280→56 rail',
    railCollapsed?.sidebarWidth >= 54 && railCollapsed?.sidebarWidth <= 58
      && railCollapsed?.toggleLabel === '打开侧边栏' && railCollapsed?.frameSidebarCollapsed === true
      && railCollapsed?.switcherClass?.includes('is-rail'),
    JSON.stringify(railCollapsed).slice(0, 900))
  check('B rail keeps space switcher trigger visible/clickable as 38x38 icon with aria-label containing 空间B',
    railCollapsed?.triggerVisible === true
      && Math.abs((railCollapsed.trigger?.rect?.width ?? 0) - 38) <= 0.6
      && Math.abs((railCollapsed.trigger?.rect?.height ?? 0) - 38) <= 0.6
      && railCollapsed.trigger?.state === 'ready'
      && railCollapsed.trigger?.spaceLabel === NEW_SPACE_LABEL
      && railCollapsed.trigger?.label?.includes(NEW_SPACE_LABEL)
      && railCollapsed.trigger?.label?.includes('切换工作空间')
      && (railCollapsed.trigger?.text ?? '').trim() === '',
    JSON.stringify(railCollapsed?.trigger))
  check('official sidebar toggle keeps focus after collapsing', railCollapsed?.toggleFocused === true)
  await shot(page, '07-b-sidebar-rail.png')

  await page.locator('[data-no996-space-switch]').click()
  await page.waitForSelector('[data-no996-space-switch-dialog]', { timeout: 10000 })
  const railDialog = await page.evaluate(() => {
    const dialog = document.querySelector('[data-no996-space-switch-dialog]')
    const trigger = document.querySelector('[data-no996-space-switch]')
    const rect = dialog?.getBoundingClientRect()
    return {
      role: dialog?.getAttribute('role'),
      ariaLabel: dialog?.getAttribute('aria-label'),
      text: (dialog?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 500),
      expanded: trigger?.getAttribute('aria-expanded'),
      bounds: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom } : null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    }
  })
  check('B rail trigger opens a visible dialog naming current backend space 空间B',
    railDialog.role === 'dialog' && railDialog.ariaLabel === '切换工作空间' && railDialog.expanded === 'true'
      && railDialog.text.includes('当前后台空间') && railDialog.text.includes(NEW_SPACE_LABEL)
      && railDialog.text.includes(spaceIdB)
      && railDialog.bounds !== null && railDialog.bounds.width > 0 && railDialog.bounds.height > 0
      && railDialog.bounds.x >= 0 && railDialog.bounds.y >= 0
      && railDialog.bounds.right <= railDialog.viewport.width && railDialog.bounds.bottom <= railDialog.viewport.height,
    JSON.stringify(railDialog))
  await shot(page, '08-b-rail-dialog.png')
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-no996-space-switch-dialog]', { state: 'detached', timeout: 10000 })
  const railAfterEsc = await page.evaluate(() => ({
    expanded: document.querySelector('[data-no996-space-switch]')?.getAttribute('aria-expanded'),
    focusOnTrigger: document.activeElement === document.querySelector('[data-no996-space-switch]'),
    hasDialog: Boolean(document.querySelector('[data-no996-space-switch-dialog]')),
  }))
  check('Escape closes B rail dialog and returns focus to the space switcher trigger',
    railAfterEsc.expanded === 'false' && railAfterEsc.focusOnTrigger === true && railAfterEsc.hasDialog === false,
    JSON.stringify(railAfterEsc))

  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(700)
  const railRestored = await sidebarSnapshot(page)
  check('clicking official toggle restores B wide sidebar and trigger still shows 空间B',
    railRestored?.sidebarWidth >= 270 && railRestored?.toggleLabel === '收起侧边栏'
      && railRestored?.switcherClass?.includes('is-wide') && railRestored?.triggerVisible === true
      && railRestored.trigger?.label?.includes(NEW_SPACE_LABEL)
      && railRestored.trigger?.text?.includes('当前空间') && railRestored.trigger?.text?.includes(NEW_SPACE_LABEL)
      && railRestored.trigger?.rect?.width > 200,
    JSON.stringify(railRestored).slice(0, 900))
  await shot(page, '09-b-sidebar-wide-restored.png')

  // ===== 5) A 仅停用知识库：管理入口/API/项目面板不可用；恢复 =====
  await gotoControl(page, 'tab1', 'after B rail checks')
  await openPolicyPanel(page, spaceIdA)
  await setPolicy(page2, spaceIdA, ['no996-workbench-knowledge'])
  const saveKnowledgeOff = await savePolicy(page2, 'tab2', spaceIdA, 'knowledge-off', ['no996-workbench-knowledge'])
  check('knowledge-off save reports running space restartRequired=true', saveKnowledgeOff.restartRequired === true)
  const tab1UiBeforeReloadKnowledge = await policyStates(page, spaceIdA)
  log('TAB1_EXTERNAL_POLICY_OBSERVATION', {
    note: 'tab2 保存 knowledge-off 后，tab1 尚未 reload 时仍显示其旧草稿/旧服务端快照；reload 后应更新',
    tab1UiBeforeReloadKnowledge,
    serverDisabled: ['no996-workbench-knowledge'],
  })
  await gotoControl(page, 'tab1', 'reload after external tab2 knowledge-off save')
  await openPolicyPanel(page, spaceIdA)
  const tab1UiAfterReloadKnowledge = await policyStates(page, spaceIdA)
  check('tab1 after reload reflects tab2 external save: only knowledge unchecked',
    sameState(tab1UiAfterReloadKnowledge, stateFromDisabled(['no996-workbench-knowledge'])),
    JSON.stringify(tab1UiAfterReloadKnowledge))
  const registryBeforeKnowledgeStop = registrySpace(spaceIdA)
  check('registry holds knowledge-only policy before restart',
    JSON.stringify(registryBeforeKnowledgeStop?.disabledPlugins) === JSON.stringify(['no996-workbench-knowledge']),
    JSON.stringify(registryBeforeKnowledgeStop?.disabledPlugins))

  const eventsBeforeKnowledgeEntry = serviceEvents.length
  const stoppedKnowledge = await stopSpaceIfRunning(page, 'tab1', DEFAULT_SPACE_LABEL)
  check('A explicitly stopped before applying knowledge-off policy', stoppedKnowledge === true, `stopped=${stoppedKnowledge}`)
  await clickEnterFromCard(page, DEFAULT_SPACE_LABEL)
  await waitBrandHome(page)
  const knowledgeOffHome = await collectHome(page)
  const knowledgeExactOff = await exactTextCount(page, '知识库')
  const memoryExactOff = await exactTextCount(page, '记忆')
  const knowledgeApiOff = await hostFetch(page, '/api/workbench-knowledge/projects')
  const memoryApiOff = await hostFetch(page, '/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  const stage3Off = await hostFetch(page, '/local/v1/stage3/state')
  const knowledgePolicyState = readPolicyState(spaceIdA)
  const knowledgeProfile = readProfile(spaceIdA)
  const knowledgeOverlay = readOverlay(spaceIdA)
  const knowledgeEvents = eventsSince(eventsBeforeKnowledgeEntry)
  log('A_KNOWLEDGE_DISABLED', {
    origin: knowledgeOffHome.origin,
    title: knowledgeOffHome.title,
    hasBrandRoot: knowledgeOffHome.hasBrandRoot,
    hasBrandMark: knowledgeOffHome.hasBrandMark,
    hasStage3Root: knowledgeOffHome.hasStage3Root,
    knowledgeExactOff, memoryExactOff,
    knowledgeNavButtons: knowledgeOffHome.knowledgeNavButtons,
    memoryNavButtons: knowledgeOffHome.memoryNavButtons,
    knowledgeApi: { status: knowledgeApiOff.status, excerpt: knowledgeApiOff.text.slice(0, 120) },
    memoryApiStatus: memoryApiOff.status,
    stage3Status: stage3Off.status,
    adoptedTemplateId: stage3Off.json?.adoptedTemplateId,
    policyState: knowledgePolicyState,
    bundles: knowledgeProfile?.dsh?.profile?.bundles,
    dependencies: Object.keys(knowledgeProfile?.dependencies ?? {}),
    overlayHasBusiness: knowledgeOverlay.includes('no996-workbench-business'),
  })
  check('A knowledge disabled still renders brand home (title, brand root/mark, stage3 root)',
    knowledgeOffHome.title === '不加班 AI 工作台' && knowledgeOffHome.hasBrandRoot && knowledgeOffHome.hasBrandMark && knowledgeOffHome.hasStage3Root,
    JSON.stringify({ title: knowledgeOffHome.title, hasBrandRoot: knowledgeOffHome.hasBrandRoot, hasStage3Root: knowledgeOffHome.hasStage3Root }))
  check('A knowledge disabled removes the 知识库 sidebar entry (exact text 0, nav button 0) and keeps 首页/记忆',
    knowledgeExactOff === 0 && knowledgeOffHome.knowledgeNavButtons === 0
      && memoryExactOff >= 1 && knowledgeOffHome.memoryNavButtons >= 1
      && (await exactTextCount(page, '首页')) >= 1,
    JSON.stringify({ knowledgeExactOff, knowledgeNavButtons: knowledgeOffHome.knowledgeNavButtons, memoryExactOff, memoryNavButtons: knowledgeOffHome.memoryNavButtons, homeExact: await exactTextCount(page, '首页') }))
  check('A knowledge disabled makes /api/workbench-knowledge/projects unavailable (non-200; observed 404)',
    knowledgeApiOff.status === 404,
    JSON.stringify({ status: knowledgeApiOff.status, excerpt: knowledgeApiOff.text.slice(0, 180) }))
  check('A knowledge disabled keeps memory API 200 and stage3 template data intact (brand-delivery)',
    memoryApiOff.status === 200 && stage3Off.status === 200 && stage3Off.json?.adoptedTemplateId === 'brand-delivery',
    JSON.stringify({ memoryStatus: memoryApiOff.status, stage3Status: stage3Off.status, adoptedTemplateId: stage3Off.json?.adoptedTemplateId }))
  check('A knowledge disabled persists state/plugin-policy.json with knowledge and profile excludes bundle while dependencies remain',
    Boolean(knowledgePolicyState) && knowledgePolicyState.version === 1
      && JSON.stringify(knowledgePolicyState.policyDisabled) === JSON.stringify(['no996-workbench-knowledge'])
      && Array.isArray(knowledgeProfile?.dsh?.profile?.bundles)
      && !knowledgeProfile.dsh.profile.bundles.includes('no996-workbench-knowledge')
      && knowledgeProfile.dsh.profile.bundles.includes('no996-workbench-memory')
      && knowledgeProfile.dsh.profile.bundles.includes('no996-workbench-team-presets')
      && typeof knowledgeProfile.dependencies?.['no996-workbench-knowledge'] === 'string'
      && knowledgeOverlay.includes('no996-workbench-brand') && knowledgeOverlay.includes('no996-workbench-business'),
    JSON.stringify({ policyState: knowledgePolicyState, bundles: knowledgeProfile?.dsh?.profile?.bundles, dependencies: Object.keys(knowledgeProfile?.dependencies ?? {}) }))
  check('A knowledge disabled emits bundle-disabled for knowledge on restart',
    knowledgeEvents.some((event) => event?.type === 'bundle-disabled' && String(event.detail).includes('no996-workbench-knowledge') && String(event.detail).includes('disabled-by-option')),
    JSON.stringify(knowledgeEvents.slice(0, 12)))
  await shot(page, '10-a-knowledge-disabled.png')

  // 打开「项目」面板确认知识库不可用、打开知识库面板失败且不崩溃
  await page.locator('nav button[aria-label="项目"]').click()
  await page.waitForSelector('[data-no996-sidebar-panel="projects"]', { timeout: 15000 })
  await page.waitForSelector('[data-no996-sidebar-panel="projects"][data-no996-side-state="error"]', { timeout: 20000 })
  const projectsOff = await page.evaluate(() => {
    const root = document.querySelector('[data-no996-sidebar-panel="projects"]')
    return {
      state: root?.getAttribute('data-no996-side-state'),
      errorText: root?.querySelector('[data-no996-side-error="projects"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 260) ?? '',
      hasRetry: Boolean(root?.querySelector('[data-no996-side-retry="projects"]')),
    }
  })
  await page.locator('[data-no996-sidebar-panel="projects"] [data-no996-side-action="open-knowledge"]').click()
  await page.waitForSelector('[data-no996-sidebar-panel="projects"] [data-no996-side-error="navigation"]', { timeout: 10000 })
  const navErrorOff = await page.evaluate(() => ({
    text: document.querySelector('[data-no996-sidebar-panel="projects"] [data-no996-side-error="navigation"]')?.textContent?.replace(/\s+/g, ' ').slice(0, 260) ?? '',
    stillProjects: Boolean(document.querySelector('[data-no996-sidebar-panel="projects"]')),
    knowledgePanel: Boolean(document.querySelector('[data-workbench-knowledge-panel]')),
  }))
  check('A knowledge disabled: projects panel shows knowledge-unavailable state, and 打开知识库面板 fails safely',
    projectsOff.state === 'error' && projectsOff.hasRetry
      && navErrorOff.stillProjects === true && navErrorOff.knowledgePanel === false
      && navErrorOff.text.includes('知识库面板当前不可用'),
    JSON.stringify({ projectsOff, navErrorOff }))
  await shot(page, '11-a-knowledge-disabled-projects-error.png')

  // 恢复知识库
  await gotoControl(page, 'tab1', 'after A knowledge-disabled facts')
  await openPolicyPanel(page, spaceIdA)
  const stateBeforeKnowledgeRestore = await policyStates(page, spaceIdA)
  check('control page reload after knowledge-disabled run still shows persisted knowledge unchecked',
    sameState(stateBeforeKnowledgeRestore, stateFromDisabled(['no996-workbench-knowledge'])), JSON.stringify(stateBeforeKnowledgeRestore))
  await setPolicy(page, spaceIdA, [])
  const eventsBeforeKnowledgeRestoreEntry = serviceEvents.length
  const saveKnowledgeOn = await savePolicy(page, 'tab1', spaceIdA, 'knowledge-on', [])
  check('knowledge restore save reports running space restartRequired=true', saveKnowledgeOn.restartRequired === true)
  check('registry clears disabledPlugins after knowledge restore save',
    JSON.stringify(registrySpace(spaceIdA)?.disabledPlugins) === JSON.stringify([]),
    JSON.stringify(registrySpace(spaceIdA)?.disabledPlugins))

  await gotoControl(page2, 'tab2', 'reload tab2 after tab1 knowledge restore')
  await openPolicyPanel(page2, spaceIdA)
  const tab2AfterKnowledgeRestore = await policyStates(page2, spaceIdA)
  const tab2ToggleAfterKnowledgeRestore = await page2.locator(`[data-plugin-policy-toggle="${spaceIdA}"]`).innerText()
  check('tab2 after reload sees all five boxes checked following tab1 knowledge restore',
    sameState(tab2AfterKnowledgeRestore, allEnabled(true)) && tab2ToggleAfterKnowledgeRestore === '插件策略',
    JSON.stringify({ states: tab2AfterKnowledgeRestore, toggle: tab2ToggleAfterKnowledgeRestore }))

  const eventsBeforeKnowledgeOnEntry = serviceEvents.length
  await gotoControl(page2, 'tab2', 'before stopping A after knowledge restore')
  const stoppedKnowledgeRestore = await stopSpaceIfRunning(page2, 'tab2', DEFAULT_SPACE_LABEL)
  check('A explicitly stopped before applying knowledge restore', stoppedKnowledgeRestore === true, `stopped=${stoppedKnowledgeRestore}`)
  await clickEnterFromCard(page2, DEFAULT_SPACE_LABEL)
  await waitBrandHome(page2)
  const knowledgeOnHome = await collectHome(page2)
  const knowledgeExactOn = await exactTextCount(page2, '知识库')
  const memoryExactOn = await exactTextCount(page2, '记忆')
  const knowledgeApiOn = await hostFetch(page2, '/api/workbench-knowledge/projects')
  const memoryApiOn = await hostFetch(page2, '/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  const stage3On = await hostFetch(page2, '/local/v1/stage3/state')
  const knowledgePolicyRestored = readPolicyState(spaceIdA)
  const knowledgeProfileRestored = readProfile(spaceIdA)
  const knowledgeEventsRestored = eventsSince(eventsBeforeKnowledgeOnEntry)
  log('A_KNOWLEDGE_RESTORED', {
    origin: knowledgeOnHome.origin,
    title: knowledgeOnHome.title,
    hasBrandRoot: knowledgeOnHome.hasBrandRoot,
    hasStage3Root: knowledgeOnHome.hasStage3Root,
    knowledgeExactOn, memoryExactOn,
    knowledgeNavButtons: knowledgeOnHome.knowledgeNavButtons,
    memoryNavButtons: knowledgeOnHome.memoryNavButtons,
    knowledgeApi: { status: knowledgeApiOn.status, excerpt: knowledgeApiOn.text.slice(0, 140) },
    memoryApiStatus: memoryApiOn.status,
    stage3Status: stage3On.status,
    adoptedTemplateId: stage3On.json?.adoptedTemplateId,
    policyState: knowledgePolicyRestored,
    bundles: knowledgeProfileRestored?.dsh?.profile?.bundles,
  })
  check('A knowledge restored renders brand home and 知识库 sidebar entry again',
    knowledgeOnHome.title === '不加班 AI 工作台' && knowledgeOnHome.hasStage3Root && knowledgeOnHome.hasBrandRoot
      && knowledgeExactOn >= 1 && knowledgeOnHome.knowledgeNavButtons >= 1
      && memoryExactOn >= 1 && memoryOnHomeSafe(knowledgeOnHome),
    JSON.stringify({ title: knowledgeOnHome.title, knowledgeExactOn, knowledgeNavButtons: knowledgeOnHome.knowledgeNavButtons, memoryExactOn, memoryNavButtons: knowledgeOnHome.memoryNavButtons }))
  check('A knowledge restored API 200 returns projects and memory API 200',
    knowledgeApiOn.status === 200 && Array.isArray(knowledgeApiOn.json?.projects)
      && memoryApiOn.status === 200,
    JSON.stringify({ knowledgeStatus: knowledgeApiOn.status, knowledgeBody: knowledgeApiOn.text.slice(0, 160), memoryStatus: memoryApiOn.status }))
  check('A knowledge restored keeps adopted template brand-delivery data intact',
    stage3On.status === 200 && stage3On.json?.adoptedTemplateId === 'brand-delivery',
    JSON.stringify({ status: stage3On.status, adoptedTemplateId: stage3On.json?.adoptedTemplateId }))
  check('A knowledge restored clears policyDisabled and reinstates bundle in official profile',
    Boolean(knowledgePolicyRestored) && JSON.stringify(knowledgePolicyRestored.policyDisabled) === JSON.stringify([])
      && Array.isArray(knowledgeProfileRestored?.dsh?.profile?.bundles)
      && knowledgeProfileRestored.dsh.profile.bundles.includes('no996-workbench-knowledge'),
    JSON.stringify({ policyState: knowledgePolicyRestored, bundles: knowledgeProfileRestored?.dsh?.profile?.bundles }))
  check('A knowledge restored emits bundle-enabled with policy-restored',
    knowledgeEventsRestored.some((event) => event?.type === 'bundle-enabled' && String(event.detail).includes('no996-workbench-knowledge') && String(event.detail).includes('policy-restored')),
    JSON.stringify(knowledgeEventsRestored.slice(0, 12)))
  await shot(page2, '12-a-knowledge-restored.png')

  // 真实点击 知识库 入口，打开主面板
  await page2.locator('nav button[aria-label="知识库"]').click()
  await page2.waitForSelector('[data-workbench-knowledge-panel]', { state: 'visible', timeout: 20000 })
  check('A knowledge restored: clicking 知识库 opens the knowledge main panel',
    await page2.locator('[data-workbench-knowledge-panel]').isVisible())
  await shot(page2, '13-a-knowledge-restored-panel.png')

  // ===== 6) A 停用业务域 + 团队预设：业务 API 404、overlay/官方 profile 移除；恢复 =====
  origins.aKnowledgeRestored = new URL(page2.url()).origin
  await gotoControl(page2, 'tab2', 'before disabling business + team-presets')
  await openPolicyPanel(page2, spaceIdA)
  await setPolicy(page2, spaceIdA, ['no996-workbench-business', 'no996-workbench-team-presets'])
  const eventsBeforeBizOffEntry = serviceEvents.length
  const saveBizOff = await savePolicy(page2, 'tab2', spaceIdA, 'business-team-presets-off', ['no996-workbench-business', 'no996-workbench-team-presets'])
  check('business+team-presets disable save reports running space restartRequired=true', saveBizOff.restartRequired === true)
  const stoppedBiz = await stopSpaceIfRunning(page2, 'tab2', DEFAULT_SPACE_LABEL)
  check('A explicitly stopped before applying business+team-presets-off policy', stoppedBiz === true, `stopped=${stoppedBiz}`)
  await clickEnterFromCard(page2, DEFAULT_SPACE_LABEL)
  await waitBrandHome(page2, false)
  origins.aBizDisabled = new URL(page2.url()).origin
  const bizOffHome = await collectHome(page2)
  const collabOff = await hostFetch(page2, '/local/v1/collaboration/state')
  const stage3ApiOff = await hostFetch(page2, '/local/v1/stage3/state')
  const capabilitiesOff = await hostFetch(page2, '/local/v1/capabilities/catalog')
  const systemOff = await hostFetch(page2, '/local/v1/system/overview')
  const knowledgeApiWhileBizOff = await hostFetch(page2, '/api/workbench-knowledge/projects')
  const memoryApiWhileBizOff = await hostFetch(page2, '/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  const bizOffPolicyState = readPolicyState(spaceIdA)
  const bizOffProfile = readProfile(spaceIdA)
  const bizOffOverlay = readOverlay(spaceIdA)
  const bizOffEvents = eventsSince(eventsBeforeBizOffEntry)
  log('A_BUSINESS_TEAM_DISABLED', {
    origin: bizOffHome.origin,
    title: bizOffHome.title,
    hasBrandRoot: bizOffHome.hasBrandRoot,
    hasBrandMark: bizOffHome.hasBrandMark,
    hasStage3Root: bizOffHome.hasStage3Root,
    knowledgeNavButtons: bizOffHome.knowledgeNavButtons,
    memoryNavButtons: bizOffHome.memoryNavButtons,
    knowledgeExact: await exactTextCount(page2, '知识库'),
    memoryExact: await exactTextCount(page2, '记忆'),
    collaboration: { status: collabOff.status, excerpt: collabOff.text.slice(0, 140) },
    stage3: { status: stage3ApiOff.status, excerpt: stage3ApiOff.text.slice(0, 100) },
    capabilitiesStatus: capabilitiesOff.status,
    systemStatus: systemOff.status,
    knowledgeApiStatus: knowledgeApiWhileBizOff.status,
    memoryApiStatus: memoryApiWhileBizOff.status,
    policyState: bizOffPolicyState,
    bundles: bizOffProfile?.dsh?.profile?.bundles,
    dependencies: Object.keys(bizOffProfile?.dependencies ?? {}),
    overlayHasBusiness: bizOffOverlay.includes('no996-workbench-business'),
    overlayHasBrand: bizOffOverlay.includes('no996-workbench-brand'),
    bodyStart: bizOffHome.bodyText.slice(0, 280),
  })
  check('A business+team-presets disabled still has brand title and brand/stage3 root rendered',
    bizOffHome.title === '不加班 AI 工作台' && bizOffHome.hasBrandRoot && bizOffHome.hasStage3Root,
    JSON.stringify({ title: bizOffHome.title, hasBrandRoot: bizOffHome.hasBrandRoot, hasStage3Root: bizOffHome.hasStage3Root, bodyStart: bizOffHome.bodyText.slice(0, 180) }))
  check('A business disabled: /local/v1/collaboration/state and other business APIs return 404',
    collabOff.status === 404 && stage3ApiOff.status === 404 && capabilitiesOff.status === 404 && systemOff.status === 404,
    JSON.stringify({ collaboration: collabOff.status, stage3: stage3ApiOff.status, capabilities: capabilitiesOff.status, system: systemOff.status, collabExcerpt: collabOff.text.slice(0, 100) }))
  check('A business+team-presets disabled keeps knowledge & memory APIs 200 and their sidebar entries',
    knowledgeApiWhileBizOff.status === 200 && memoryApiWhileBizOff.status === 200
      && bizOffHome.knowledgeNavButtons >= 1 && bizOffHome.memoryNavButtons >= 1,
    JSON.stringify({ knowledgeStatus: knowledgeApiWhileBizOff.status, memoryStatus: memoryApiWhileBizOff.status, knowledgeNav: bizOffHome.knowledgeNavButtons, memoryNav: bizOffHome.memoryNavButtons }))
  check('A team-presets disabled: state/plugin-policy.json records team-presets and profile excludes its bundle while deps remain',
    Boolean(bizOffPolicyState) && bizOffPolicyState.version === 1
      && JSON.stringify(bizOffPolicyState.policyDisabled) === JSON.stringify(['no996-workbench-team-presets'])
      && Array.isArray(bizOffProfile?.dsh?.profile?.bundles)
      && !bizOffProfile.dsh.profile.bundles.includes('no996-workbench-team-presets')
      && bizOffProfile.dsh.profile.bundles.includes('no996-workbench-knowledge')
      && bizOffProfile.dsh.profile.bundles.includes('no996-workbench-memory')
      && typeof bizOffProfile.dependencies?.['no996-workbench-team-presets'] === 'string'
      && typeof bizOffProfile.dependencies?.['no996-workbench-knowledge'] === 'string'
      && typeof bizOffProfile.dependencies?.['no996-workbench-memory'] === 'string',
    JSON.stringify({ policyState: bizOffPolicyState, bundles: bizOffProfile?.dsh?.profile?.bundles, dependencies: Object.keys(bizOffProfile?.dependencies ?? {}) }))
  check('A business disabled: runtime overlay drops business row but keeps brand; plugin-skipped and bundle-disabled events emitted',
    !bizOffOverlay.includes('no996-workbench-business') && bizOffOverlay.includes('no996-workbench-brand')
      && bizOffEvents.some((event) => event?.type === 'plugin-skipped' && String(event.detail).includes('no996-workbench-business') && String(event.detail).includes('disabled'))
      && bizOffEvents.some((event) => event?.type === 'bundle-disabled' && String(event.detail).includes('no996-workbench-team-presets') && String(event.detail).includes('disabled-by-option')),
    JSON.stringify({ overlay: bizOffOverlay.slice(0, 400), events: bizOffEvents.slice(0, 16) }))
  await shot(page2, '14-a-business-team-disabled.png')

  // 业务域停用但知识库仍启用：项目面板 readable 且能打开知识库
  await page2.locator('nav button[aria-label="项目"]').click()
  await page2.waitForSelector('[data-no996-sidebar-panel="projects"]', { timeout: 15000 })
  await page2.waitForSelector('[data-no996-sidebar-panel="projects"][data-no996-side-state="ready"]', { timeout: 20000 })
  await page2.locator('[data-no996-sidebar-panel="projects"] [data-no996-side-action="open-knowledge"]').click()
  await page2.waitForSelector('[data-workbench-knowledge-panel]', { state: 'visible', timeout: 20000 })
  check('A business disabled (knowledge enabled): projects panel is ready and opens knowledge panel',
    await page2.locator('[data-no996-sidebar-panel="projects"]').count() === 0
      && await page2.locator('[data-workbench-knowledge-panel]').isVisible())

  // 恢复业务域 + 团队预设
  await gotoControl(page2, 'tab2', 'after A business+team disabled facts')
  await openPolicyPanel(page2, spaceIdA)
  const stateBeforeBizRestore = await policyStates(page2, spaceIdA)
  check('control page reload after business+team-presets disabled still shows persisted unchecked boxes',
    sameState(stateBeforeBizRestore, stateFromDisabled(['no996-workbench-business', 'no996-workbench-team-presets'])),
    JSON.stringify(stateBeforeBizRestore))
  await setPolicy(page2, spaceIdA, [])
  const eventsBeforeBizOnEntry = serviceEvents.length
  const saveBizOn = await savePolicy(page2, 'tab2', spaceIdA, 'business-team-presets-on', [])
  check('business+team-presets restore save reports running space restartRequired=true', saveBizOn.restartRequired === true)
  const stoppedBizRestore = await stopSpaceIfRunning(page2, 'tab2', DEFAULT_SPACE_LABEL)
  check('A explicitly stopped before applying business+team-presets restore', stoppedBizRestore === true, `stopped=${stoppedBizRestore}`)
  await clickEnterFromCard(page2, DEFAULT_SPACE_LABEL)
  await waitBrandHome(page2)
  origins.aBizRestored = new URL(page2.url()).origin
  const bizOnHome = await collectHome(page2)
  const collabOn = await hostFetch(page2, '/local/v1/collaboration/state')
  const stage3ApiOn = await hostFetch(page2, '/local/v1/stage3/state')
  const capabilitiesOn = await hostFetch(page2, '/local/v1/capabilities/catalog')
  const knowledgeApiAfterBizOn = await hostFetch(page2, '/api/workbench-knowledge/projects')
  const memoryApiAfterBizOn = await hostFetch(page2, '/api/workbench-memory/brain/snapshot', { method: 'POST', body: {} })
  const bizOnPolicyState = readPolicyState(spaceIdA)
  const bizOnProfile = readProfile(spaceIdA)
  const bizOnOverlay = readOverlay(spaceIdA)
  const bizOnEvents = eventsSince(eventsBeforeBizOnEntry)
  log('A_BUSINESS_TEAM_RESTORED', {
    origin: bizOnHome.origin,
    title: bizOnHome.title,
    hasBrandRoot: bizOnHome.hasBrandRoot,
    hasStage3Root: bizOnHome.hasStage3Root,
    knowledgeNavButtons: bizOnHome.knowledgeNavButtons,
    memoryNavButtons: bizOnHome.memoryNavButtons,
    collaborationStatus: collabOn.status,
    collaborationExcerpt: collabOn.text.slice(0, 140),
    stage3Status: stage3ApiOn.status,
    capabilitiesStatus: capabilitiesOn.status,
    knowledgeApiStatus: knowledgeApiAfterBizOn.status,
    memoryApiStatus: memoryApiAfterBizOn.status,
    adoptedTemplateId: stage3ApiOn.json?.adoptedTemplateId,
    policyState: bizOnPolicyState,
    bundles: bizOnProfile?.dsh?.profile?.bundles,
    overlayHasBusiness: bizOnOverlay.includes('no996-workbench-business'),
    events: bizOnEvents.slice(0, 12),
  })
  check('A business+team-presets restored renders brand home and both APIs return 200',
    bizOnHome.title === '不加班 AI 工作台' && bizOnHome.hasStage3Root && bizOnHome.hasBrandRoot
      && collabOn.status === 200 && stage3ApiOn.status === 200 && capabilitiesOn.status === 200
      && knowledgeApiAfterBizOn.status === 200 && memoryApiAfterBizOn.status === 200,
    JSON.stringify({ collab: collabOn.status, stage3: stage3ApiOn.status, capabilities: capabilitiesOn.status, knowledge: knowledgeApiAfterBizOn.status, memory: memoryApiAfterBizOn.status, stage3Excerpt: stage3ApiOn.text.slice(0, 120) }))
  check('A restored adopted template brand-delivery data persisted across disable/restore',
    stage3ApiOn.json?.adoptedTemplateId === 'brand-delivery',
    JSON.stringify({ adoptedTemplateId: stage3ApiOn.json?.adoptedTemplateId }))
  check('A restored clears policyDisabled, reinstates team-presets bundle and restores business overlay row',
    Boolean(bizOnPolicyState) && JSON.stringify(bizOnPolicyState.policyDisabled) === JSON.stringify([])
      && Array.isArray(bizOnProfile?.dsh?.profile?.bundles)
      && bizOnProfile.dsh.profile.bundles.includes('no996-workbench-team-presets')
      && bizOnProfile.dsh.profile.bundles.includes('no996-workbench-knowledge')
      && bizOnProfile.dsh.profile.bundles.includes('no996-workbench-memory')
      && bizOnOverlay.includes('no996-workbench-business') && bizOnOverlay.includes('no996-workbench-brand'),
    JSON.stringify({ policyState: bizOnPolicyState, bundles: bizOnProfile?.dsh?.profile?.bundles, overlay: bizOnOverlay.slice(0, 300) }))
  check('A team-presets restored emits bundle-enabled policy-restored',
    bizOnEvents.some((event) => event?.type === 'bundle-enabled' && String(event.detail).includes('no996-workbench-team-presets') && String(event.detail).includes('policy-restored')),
    JSON.stringify(bizOnEvents.slice(0, 16)))
  await shot(page2, '15-a-business-team-restored.png')

  // ===== 7) 汇总观察与关闭服务后 A/B Host 释放 =====
  const knowledgeExactFinal = await exactTextCount(page2, '知识库')
  log('FINAL_OBSERVATIONS', {
    pageErrors: pageErrors.length,
    pageErrorsList: pageErrors.slice(0, 6),
    badResponses: badResponses.length,
    badResponseSummary: badResponses.slice(-20),
    requestFailures: requestFailures.length,
    knowledgeExactFinal,
    knowledgeNavFinal: await page2.locator('nav button[aria-label="知识库"]').count(),
    memoryExactFinal: await exactTextCount(page2, '记忆'),
    adoptedTemplateFinal: stage3ApiOn.json?.adoptedTemplateId,
    memoryDocumentWrite: '未在本次边界脚本中写入记忆文档；仅验证记忆入口/API 200 与插件策略/模板数据保留',
  })

  const inspectA = await service.manager.inspect(spaceIdA)
  const inspectB = await service.manager.inspect(spaceIdB)
  const pidA = inspectA.ok ? inspectA.value.pid : null
  const pidB = inspectB.ok ? inspectB.value.pid : null
  log('BEFORE_CLOSE', { a: origins.aBizRestored, b: origins.b, pidA, pidB })
  await browser.close()
  browser = null
  await service.close()
  closed = true
  async function waitHostClosed(origin, pid) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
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
      await sleep(200)
    }
    return false
  }
  const aClosed = await waitHostClosed(origins.aBizRestored, pidA)
  const bClosed = await waitHostClosed(origins.b, pidB)
  check('closed service releases restored A Host', aClosed === true, JSON.stringify({ origin: origins.aBizRestored, pidA }))
  check('closed service releases B Host', bClosed === true, JSON.stringify({ origin: origins.b, pidB }))

  const passed = assertions.filter((item) => item.ok).length
  const failed = assertions.length - passed
  log('ALL_OK', { assertions: assertions.length, passed, failed })
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({
    ok: true,
    assertions,
    assertionCount: assertions.length,
    passed,
    failed,
    origins,
    spaces: { a: spaceIdA, b: spaceIdB },
    screenshots,
    observations: {
      tab2AutoRefreshedAfterCreate: tab2LabelsBeforeReload.includes(NEW_SPACE_LABEL),
      concurrentWinner: winnerIsTab1 ? 'tab1' : 'tab2',
      concurrentFinalDisabled: registryAfterConcurrent?.disabledPlugins,
    },
    pageErrors,
    badResponses,
    requestFailures,
    logs,
  }, null, 2))
} catch (error) {
  log('E2E_FAILED', redact(String(error?.stack || error)))
  const passed = assertions.filter((item) => item.ok).length
  const failed = assertions.length - passed
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({
    ok: false,
    error: redact(String(error?.stack || error)),
    assertions,
    assertionCount: assertions.length,
    passed,
    failed,
    origins,
    screenshots,
    pageErrors,
    badResponses,
    requestFailures,
    logs,
  }, null, 2))
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
}

function memoryOnHomeSafe(home) {
  return home.memoryNavButtons >= 1
}
