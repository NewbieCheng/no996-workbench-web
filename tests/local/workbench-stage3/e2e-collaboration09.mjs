/**
 * Stage 3 / step 09 real-browser E2E for collaboration delivery references and
 * independent review records.
 *
 * Real: temporary workbench data root / home, real official DSH Web Host
 * (startWorkbenchService, port 0, one-time bootstrap), real business Host
 * routes `/local/v1/collaboration/{state,deliveries,reviews}` + real persistence
 * to `<dataRoot>/spaces/space-main/workbench/stage3/collaboration.json`.
 *
 * Synthetic test double (clearly not a real team/run/model):
 * - `/api/session/projections` is fulfilled by page.route with synthetic
 *   official Agent Teams tasks/members and per-child agentPreset values.
 * - `/api/subagents/prompt` is observed only; zero calls are expected.
 * - One deliberately injected 500 on POST /local/v1/collaboration/deliveries
 *   verifies UI failure feedback + input retention + retry; all other
 *   collaboration 4xx/5xx responses come from the real business service.
 * No real model call, no real credentials, no external network.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-collaboration09.mjs
 */
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/collab-ui09')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const tempRoot = mkdtempSync(join(tmpdir(), 'no996-collab-ui09-'))
const dataRoot = join(tempRoot, 'data')
const tempHome = join(tempRoot, 'home')
mkdirSync(dataRoot, { recursive: true })
mkdirSync(tempHome, { recursive: true })

const logs = []
const assertions = []
const screenshots = []
const syntheticProjectionNote = 'SYNTHETIC /api/session/projections responses injected via page.route (official Host is real, but no real Agent Teams team/model/run exists). Business collaboration records are real HTTP requests to the real business plugin.'

function log(...args) {
  const line = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')
  logs.push(line)
  console.log(line)
}

function check(name, condition, detail = '') {
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail)
  assertions.push({ name, ok: Boolean(condition), detail: text.slice(0, 2400) })
  if (!condition) throw new Error(`ASSERT_FAILED ${name} ${text}`)
}

function sortedKeys(object) {
  return Object.keys(object).sort()
}

function relativePosix(path) {
  return path.split('\\').join('/')
}

function parseRgb(value) {
  const match = String(value || '').match(/rgba?\(([^)]+)\)/)
  if (!match) return null
  const parts = match[1].split(/[,\s/]+/).filter(Boolean).map(Number)
  if (parts.length < 3 || parts.slice(0, 3).some((n) => !Number.isFinite(n))) return null
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] === undefined ? 1 : parts[3] }
}

function luminance(rgb) {
  const channel = (value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
}

function contrastRatio(foreground, background) {
  const a = parseRgb(foreground)
  const b = parseRgb(background)
  if (!a || !b) return null
  const la = luminance(a)
  const lb = luminance(b)
  return Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100
}

const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: `e2e-collab09-${randomBytes(12).toString('hex')}`,
  autoEnter: true,
  envForSpace: () => ({ HOME: tempHome, USERPROFILE: tempHome }),
  onEvent: (event) => {
    if (event?.type === 'error' || event?.type === 'bundle-failed') log('SERVICE_EVENT', event)
  },
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', {
  defaultSpaceId: service.defaultSpaceId,
  plugins: service.pluginSummary.rows.map((row) => row.id),
  startupMs: Date.now() - startedAt,
  projection: syntheticProjectionNote,
})

const collabStateFile = join(dataRoot, 'spaces', 'space-main', 'workbench', 'stage3', 'collaboration.json')
const readDisk = () => {
  const raw = readFileSync(collabStateFile, 'utf8')
  return { raw, json: JSON.parse(raw) }
}

let browser
let closed = false
try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  const resourceConsoleErrors = []
  const badResponses = []
  const collabResponses = []
  const expectedBad = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 800)))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/favicon\.ico/i.test(message.text())) {
      const text = message.text()
      if (/^Failed to load resource: the server responded with a status of \d+/.test(text)) {
        resourceConsoleErrors.push(text.slice(0, 140))
      } else {
        consoleErrors.push(text.slice(0, 500))
      }
    }
  })
  page.on('response', (response) => {
    const url = new URL(response.url())
    const entry = { method: response.request().method(), path: url.pathname, status: response.status() }
    if (url.pathname.startsWith('/local/v1/collaboration/')) collabResponses.push(entry)
    if (response.status() >= 400 && url.pathname !== '/favicon.ico') badResponses.push(entry)
  })

  const screenshot = async (name) => {
    const relative = `.verify/phase3/collab-ui09/${name}`
    await page.screenshot({ path: resolve(outDir, name) })
    screenshots.push(relative)
    return relative
  }

  // ---------- Synthetic official projection fixture ----------
  let projectionTasksReady = false
  const syntheticTasks = [
    {
      id: 'task-1', revision: 3, subject: '重写新品标题', description: '需引用品牌事实，不得夸大。',
      status: 'in_progress', ownerId: 'child-copy', ownerName: 'copywriter', blockedBy: [], writeScopes: ['copy.md'],
    },
    {
      id: 'task-2', revision: 1, subject: '核对卖点证据', description: '独立审核：标注来源与缺项。',
      status: 'completed', ownerId: 'child-review', ownerName: 'independent-reviewer', blockedBy: [], writeScopes: ['evidence.md'],
    },
  ]
  const syntheticMembers = [
    { id: 'child-copy', name: 'copywriter', label: '文案岗', mode: 'continuable' },
    { id: 'child-review', name: 'reviewer', label: '独立审核岗', mode: 'continuable' },
  ]
  const syntheticPresetByChild = {
    'child-copy': 'no996-brand-copywriter',
    'child-review': 'no996-brand-independent-reviewer',
  }
  const capturedProjectionSessionIds = []
  await page.route('**/api/session/projections', async (route) => {
    const requestBody = route.request().postDataJSON()
    const sessionId = requestBody?.payload?.args?.request?.sessionId
    capturedProjectionSessionIds.push(sessionId ?? null)
    const value = syntheticPresetByChild[sessionId]
      ? { values: { agentPreset: syntheticPresetByChild[sessionId] } }
      : {
          values: {
            agentTeam: { enabled: true, tasks: projectionTasksReady ? syntheticTasks : [] },
            subagentCatalog: syntheticMembers,
          },
        }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        type: 'server-response',
        rpcId: requestBody.rpcId,
        result: { ok: true, value },
      }),
    })
  })
  let promptCalls = 0
  await page.route('**/api/subagents/prompt', async (route) => {
    promptCalls += 1
    const requestBody = route.request().postDataJSON()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        type: 'server-response',
        rpcId: requestBody.rpcId,
        result: { ok: true, value: { messageId: 'unexpected-prompt-in-collab-e2e' } },
      }),
    })
  })

  async function readState() {
    return page.evaluate(async () => {
      const response = await fetch('/local/v1/collaboration/state', { headers: { accept: 'application/json' } })
      const text = await response.text()
      let body = null
      try { body = JSON.parse(text) } catch { body = null }
      return { status: response.status, body }
    })
  }
  async function directPost(path, body) {
    return page.evaluate(async ({ path, body }) => {
      const response = await fetch(path, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      const text = await response.text()
      let parsed = null
      try { parsed = JSON.parse(text) } catch { parsed = null }
      return { status: response.status, body: parsed }
    }, { path, body })
  }
  function expectBad(method, path, status) {
    expectedBad.push({ method, path, status })
  }
  async function scrollPanelTop() {
    await page.locator('[data-no996-collab-root]').evaluate((element) => {
      element.scrollIntoView({ block: 'start', inline: 'nearest' })
    })
    await page.waitForTimeout(250)
  }
  async function groupTaskSnapshot() {
    return page.evaluate(() => {
      const row = document.querySelector('[data-stage3-handoff-task="task-1"]')
      return {
        exists: Boolean(row),
        text: row?.textContent ?? '',
        statusClass: row?.querySelector('.no996-s3-status')?.className ?? '',
        handoffs: [...document.querySelectorAll('[data-stage3-handoff-task]')].map((el) => el.getAttribute('data-stage3-handoff-task')),
      }
    })
  }

  // ---------- 1) Boot official Host, adopt brand-delivery, open group view ----------
  const t0 = Date.now()
  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 30000 })
  const originA = new URL(page.url()).origin
  log('BOOT', { originA, title: await page.title(), startupMs: Date.now() - startedAt })
  check('fresh isolated workspace boots the real official Host and brand workbench',
    originA !== controlOrigin && (await page.title()) === '不加班 AI 工作台')
  check('synthetic official projection fixture is active with bound members (not a real team)',
    capturedProjectionSessionIds.includes('child-copy') && capturedProjectionSessionIds.includes('child-review'),
    JSON.stringify({ captured: [...new Set(capturedProjectionSessionIds)], projection: syntheticProjectionNote }))

  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-template-card="brand-delivery"]', { timeout: 10000 })
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 10000 })
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 15000 })
  const adopted = await page.evaluate(async () => (await (await fetch('/local/v1/stage3/state')).json()))
  check('brand-delivery template is adopted through the real stage3 route', adopted.adoptedTemplateId === 'brand-delivery' && adopted.presetIds?.length === 7, JSON.stringify({ adopted: adopted.adoptedTemplateId, presets: adopted.presetIds?.length }))

  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-group]', { timeout: 10000 })
  await page.waitForSelector('[data-no996-collab-root][data-collab-status="ready"]', { timeout: 20000 })
  await page.waitForTimeout(300)
  const initial = await page.evaluate(() => {
    const root = document.querySelector('[data-no996-collab-root]')
    return {
      status: root?.getAttribute('data-collab-status'),
      attrs: {
        deliveryCount: root?.getAttribute('data-collab-delivery-count'),
        approvedCount: root?.getAttribute('data-collab-approved-count'),
        returnedCount: root?.getAttribute('data-collab-returned-count'),
        openReworkCount: root?.getAttribute('data-collab-open-rework-count'),
      },
      summaryValues: [...document.querySelectorAll('[data-collab-summary-value]')].map((el) => ({
        key: el.closest('[data-collab-summary]')?.getAttribute('data-collab-summary'),
        value: el.getAttribute('data-collab-summary-value'),
        text: el.textContent,
      })),
      empty: document.querySelector('[data-collab-empty]')?.textContent ?? '',
      rootText: root?.textContent ?? '',
      loading: Boolean(document.querySelector('[data-collab-loading]')),
      selectRoleOptions: [...document.querySelectorAll('[data-stage3-group-member]')].map((el) => el.getAttribute('data-stage3-group-member')),
    }
  })
  check('collaboration panel loads real empty state and zero summary on mount',
    initial.status === 'ready'
    && initial.attrs.deliveryCount === '0' && initial.attrs.approvedCount === '0'
    && initial.attrs.returnedCount === '0' && initial.attrs.openReworkCount === '0'
    && initial.summaryValues.length === 4
    && initial.summaryValues.every((item) => item.value === '0' && item.text === '0')
    && !initial.loading
    && initial.empty.includes('还没有交付引用或独立审核记录')
    && initial.rootText.includes('官方任务仍只读') && initial.rootText.includes('模型写任务只走官方工具')
    && initial.rootText.includes('不自动发布') && initial.rootText.includes('不修改官方任务'),
    JSON.stringify(initial).slice(0, 1600))
  check('group view still exposes all seven shared-role member chips', initial.selectRoleOptions.length === 7 && initial.selectRoleOptions.includes('copywriter'), JSON.stringify(initial.selectRoleOptions))

  // Missing task guard while the synthetic projection has zero tasks.
  await page.locator('[data-stage3-group-member="copywriter"]').click()
  await page.waitForFunction(() => document.querySelector('[data-collab-author-role]')?.getAttribute('data-collab-author-role') === 'copywriter')
  const noTaskGuard = await page.evaluate(() => ({
    authorRole: document.querySelector('[data-collab-author-role]')?.getAttribute('data-collab-author-role'),
    authorMember: document.querySelector('[data-collab-author-member]')?.getAttribute('data-collab-author-member'),
    createDisabled: document.querySelector('[data-collab-create-delivery]')?.disabled,
    taskSelectDisabled: document.querySelector('[data-collab-task-select]')?.disabled,
    reason: document.querySelector('[data-collab-create-disabled-reason]')?.textContent ?? '',
    taskOptions: document.querySelectorAll('[data-collab-task-option]').length,
  }))
  check('missing real tasks disables delivery creation with an explicit reason',
    noTaskGuard.authorRole === 'copywriter' && noTaskGuard.authorMember === 'child-copy'
    && noTaskGuard.createDisabled === true && noTaskGuard.taskSelectDisabled === true
    && noTaskGuard.taskOptions === 0 && noTaskGuard.reason.includes('没有可引用的真实任务'),
    JSON.stringify(noTaskGuard))

  // Flip the synthetic official projection to expose tasks; Stage3Home's normal read-only polling picks it up.
  projectionTasksReady = true
  await page.waitForSelector('[data-collab-task-option="task-1"]', { state: 'attached', timeout: 15000 })
  await page.waitForSelector('[data-collab-task-option="task-2"]', { state: 'attached', timeout: 15000 })
  const taskOptionTexts = await page.locator('[data-collab-task-option]').evaluateAll((options) => options.map((option) => ({
    value: option.value,
    text: option.textContent,
    revision: option.getAttribute('data-collab-task-revision'),
  })))
  await page.locator('[data-collab-task-select]').selectOption('task-1')
  await page.waitForFunction(() => document.querySelector('[data-collab-task-select]')?.value === 'task-1')
  const boundSessionId = await page.locator('[data-stage3-bound-session]').getAttribute('data-stage3-bound-session')
  const formBasics = await page.evaluate(() => ({
    authorRole: document.querySelector('[data-collab-author-role]')?.getAttribute('data-collab-author-role'),
    authorMember: document.querySelector('[data-collab-author-member]')?.getAttribute('data-collab-author-member'),
    authorText: document.querySelector('[data-collab-author]')?.textContent ?? '',
    taskRevision: document.querySelector('[data-collab-task-revision]')?.getAttribute('data-collab-task-revision'),
    createDisabled: document.querySelector('[data-collab-create-delivery]')?.disabled,
    detailTitle: document.querySelector('[data-stage3-detail] h2')?.textContent,
    selectedChip: document.querySelector('[data-stage3-group-member][aria-pressed="true"]')?.getAttribute('data-stage3-group-member'),
  }))
  check('real bound session id is present and task options show synthetic subject + revision',
    typeof boundSessionId === 'string' && boundSessionId.length > 0
    && taskOptionTexts.length === 2
    && taskOptionTexts.find((item) => item.value === 'task-1')?.text.includes('重写新品标题')
    && taskOptionTexts.find((item) => item.value === 'task-1')?.text.includes('rev 3')
    && taskOptionTexts.find((item) => item.value === 'task-1')?.revision === '3',
    JSON.stringify({ boundSessionId, taskOptionTexts }))
  check('selected copywriter role/member author and taskRevision are wired into the form',
    formBasics.authorRole === 'copywriter' && formBasics.authorMember === 'child-copy'
    && formBasics.authorText.includes('文案岗') && formBasics.taskRevision === '3'
    && formBasics.createDisabled === false && formBasics.detailTitle === '文案岗'
    && formBasics.selectedChip === 'copywriter',
    JSON.stringify(formBasics))
  const taskBefore = await groupTaskSnapshot()
  check('official projection tasks show task-1 in_progress rev 3 before any business write',
    taskBefore.exists && taskBefore.handoffs.join(',') === 'task-1,task-2'
    && taskBefore.text.includes('进行中') && taskBefore.text.includes('修订 rev 3')
    && taskBefore.text.includes('重写新品标题') && taskBefore.text.includes('需引用品牌事实')
    && taskBefore.statusClass.includes('is-in_progress'),
    JSON.stringify(taskBefore))
  await scrollPanelTop()
  await screenshot('00-empty-ready-1440.png')

  // ---------- 2) Create round-1 delivery reference via UI ----------
  const round1Note = '第一轮交付引用：仅登记引用，不改官方任务。'
  const round1Evidence = 'ref://task-1/rev3/copy-draft-v1\nhttps://evidence.example/round1/ref-2'
  await page.locator('[data-collab-note]').fill(round1Note)
  await page.locator('[data-collab-evidence-refs]').fill(round1Evidence)
  await page.locator('[data-collab-deliverable-id]').fill('deliverable-ref-001')
  await page.locator('[data-collab-deliverable-version]').fill('2')
  const createFormText = await page.locator('[data-collab-create-form]').textContent()
  check('creation form explains deliverable/evidence fields are references only',
    createFormText.includes('仅引用') && createFormText.includes('不复制正文')
    && createFormText.includes('不验证附件或回执存在'),
    createFormText.slice(0, 800))

  const beforeCreateCount = collabResponses.filter((item) => item.path === '/local/v1/collaboration/deliveries' && item.status >= 400).length
  await page.locator('[data-collab-create-delivery]').click()
  await page.waitForSelector('[data-collab-feedback][data-collab-last-action="delivery-created"]', { timeout: 15000 })
  await page.waitForFunction(() => document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-delivery-count') === '1', null, { timeout: 10000 })
  await page.waitForTimeout(300)
  const stateAfterRound1 = await readState()
  const s1 = stateAfterRound1.body
  const id1 = s1.deliveries[0]?.id
  check('round-1 delivery POST returns 201 and state persists full truthful fields',
    stateAfterRound1.status === 200 && stateAfterRound1.body.version === 1
    && s1.deliveries.length === 1 && s1.reviews.length === 0 && s1.events.length === 1
    && typeof id1 === 'string' && id1.startsWith('cdl_')
    && s1.deliveries[0].templateId === 'brand-delivery'
    && s1.deliveries[0].roleId === 'copywriter' && s1.deliveries[0].memberId === 'child-copy'
    && s1.deliveries[0].rootSessionId === boundSessionId
    && s1.deliveries[0].taskId === 'task-1' && s1.deliveries[0].taskRevision === 3
    && s1.deliveries[0].round === 1 && s1.deliveries[0].reworkOfDeliveryId === undefined
    && s1.deliveries[0].note === round1Note
    && JSON.stringify(s1.deliveries[0].evidenceRefs) === JSON.stringify(['ref://task-1/rev3/copy-draft-v1', 'https://evidence.example/round1/ref-2'])
    && s1.deliveries[0].deliverableId === 'deliverable-ref-001' && s1.deliveries[0].deliverableVersion === 2
    && typeof s1.deliveries[0].createdAt === 'string'
    && typeof s1.events[0].id === 'string' && s1.events[0].id.startsWith('cev_')
    && s1.events[0].type === 'delivery-created' && s1.events[0].deliveryId === id1
    && s1.summary.deliveryCount === 1 && s1.summary.approvedCount === 0
    && s1.summary.returnedCount === 0 && s1.summary.openReworkCount === 0,
    JSON.stringify(s1).slice(0, 1800))
  const forbiddenDeliveryKeys = ['status', 'published', 'publication', 'accepted', 'body', 'content', 'taskStatus', 'officialTask']
  check('delivery record has no fabricated status/published/body/task fields',
    forbiddenDeliveryKeys.every((key) => !(key in s1.deliveries[0])),
    JSON.stringify(sortedKeys(s1.deliveries[0])))
  check('POST /local/v1/collaboration/deliveries recorded 201 in real browser network',
    collabResponses.some((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/deliveries' && item.status === 201))

  const round1Ui = await page.evaluate((deliveryId) => {
    const root = document.querySelector('[data-no996-collab-root]')
    const card = document.querySelector(`[data-collab-delivery="${deliveryId}"]`)
    return {
      rootAttrs: {
        deliveryCount: root?.getAttribute('data-collab-delivery-count'),
        approvedCount: root?.getAttribute('data-collab-approved-count'),
        returnedCount: root?.getAttribute('data-collab-returned-count'),
        openReworkCount: root?.getAttribute('data-collab-open-rework-count'),
      },
      empty: Boolean(document.querySelector('[data-collab-empty]')),
      cardCount: document.querySelectorAll('[data-collab-delivery]').length,
      cardRound: card?.getAttribute('data-collab-delivery-round'),
      cardStatus: card?.getAttribute('data-collab-delivery-status'),
      cardTask: card?.getAttribute('data-collab-delivery-task'),
      cardText: card?.textContent ?? '',
      reviewCount: card?.querySelectorAll('[data-collab-review]').length,
      noteValue: document.querySelector('[data-collab-note]')?.value,
      evidenceValue: document.querySelector('[data-collab-evidence-refs]')?.value,
      deliverableIdValue: document.querySelector('[data-collab-deliverable-id]')?.value,
      deliverableVersionValue: document.querySelector('[data-collab-deliverable-version]')?.value,
      reworkHintMode: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-mode'),
      reworkHintText: document.querySelector('[data-collab-rework-hint]')?.textContent ?? '',
      feedback: document.querySelector('[data-collab-feedback]')?.textContent ?? '',
      lastAction: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action'),
      lastDelivery: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-delivery'),
    }
  }, id1)
  check('round-1 card renders truthful pending status, refs, note and summary-derived attrs',
    round1Ui.rootAttrs.deliveryCount === '1' && round1Ui.rootAttrs.approvedCount === '0'
    && round1Ui.rootAttrs.returnedCount === '0' && round1Ui.rootAttrs.openReworkCount === '0'
    && round1Ui.empty === false && round1Ui.cardCount === 1
    && round1Ui.cardRound === '1' && round1Ui.cardStatus === 'pending' && round1Ui.cardTask === 'task-1'
    && round1Ui.cardText.includes(round1Note)
    && round1Ui.cardText.includes('ref://task-1/rev3/copy-draft-v1')
    && round1Ui.cardText.includes('https://evidence.example/round1/ref-2')
    && round1Ui.cardText.includes('deliverable-ref-001') && round1Ui.cardText.includes('版本 2')
    && round1Ui.cardText.includes('文案岗') && round1Ui.cardText.includes('child-copy')
    && round1Ui.cardText.includes('待独立审核') && round1Ui.cardText.includes('尚无独立审核记录')
    && round1Ui.reviewCount === 0
    && !round1Ui.cardText.includes('独立审核通过（业务记录') && !round1Ui.cardText.includes('已退回（旧轮锁定）')
    && round1Ui.lastAction === 'delivery-created' && round1Ui.lastDelivery === id1
    && round1Ui.feedback.includes('未修改官方任务') && round1Ui.feedback.includes('未自动发布'),
    JSON.stringify(round1Ui).slice(0, 1800))
  check('successful creation clears the form and shows rework-aware hint while round 1 is not returned',
    round1Ui.noteValue === '' && round1Ui.evidenceValue === ''
    && round1Ui.deliverableIdValue === '' && round1Ui.deliverableVersionValue === ''
    && round1Ui.reworkHintMode === 'awaiting-return'
    && round1Ui.reworkHintText.includes('第 1 轮') && round1Ui.reworkHintText.includes('ROUND_NOT_OPEN'),
    JSON.stringify({ noteValue: round1Ui.noteValue, evidenceValue: round1Ui.evidenceValue, reworkHintMode: round1Ui.reworkHintMode, reworkHintText: round1Ui.reworkHintText }))
  check('persisted business file has exactly the four disk keys and no summary/published/status',
    existsSync(collabStateFile)
    && JSON.stringify(sortedKeys(readDisk().json)) === JSON.stringify(['deliveries', 'events', 'reviews', 'version'])
    && readDisk().json.deliveries.length === 1 && readDisk().json.reviews.length === 0
    && !readDisk().raw.includes('"summary"') && !readDisk().raw.includes('"published"') && !readDisk().raw.includes('"status"'),
    JSON.stringify(sortedKeys(readDisk().json)))
  const taskAfterRound1 = await groupTaskSnapshot()
  check('creating a business delivery does not change official projection tasks or send model prompts',
    JSON.stringify(taskAfterRound1) === JSON.stringify(taskBefore) && promptCalls === 0,
    JSON.stringify({ before: taskBefore, after: taskAfterRound1, promptCalls }))
  await scrollPanelTop()
  await screenshot('01-round1-created.png')

  // ---------- 3) Real 409 ROUND_NOT_OPEN from the real service, displayed inline ----------
  const prematureNote = '第二轮尚未开放（预期被真实服务拒绝）'
  const prematureEvidence = 'ref://task-1/round2/should-not-be-saved'
  await page.locator('[data-collab-note]').fill(prematureNote)
  await page.locator('[data-collab-evidence-refs]').fill(prematureEvidence)
  const badBeforePremature = collabResponses.filter((item) => item.path === '/local/v1/collaboration/deliveries' && item.status >= 400).length
  await page.locator('[data-collab-create-delivery]').click()
  await page.waitForSelector('[data-collab-create-error][data-collab-error-kind="server"]', { timeout: 10000 })
  const prematureError = await page.evaluate(() => {
    const error = document.querySelector('[data-collab-create-error]')
    return {
      code: error?.getAttribute('data-collab-error-code'),
      status: error?.getAttribute('data-collab-error-status'),
      text: error?.textContent ?? '',
      note: document.querySelector('[data-collab-note]')?.value,
      evidence: document.querySelector('[data-collab-evidence-refs]')?.value,
      deliveryCount: document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-delivery-count'),
      lastAction: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action'),
    }
  })
  check('real 409 ROUND_NOT_OPEN is shown with server code/message and form input is preserved',
    prematureError.code === 'ROUND_NOT_OPEN' && prematureError.status === '409'
    && prematureError.text.includes('ROUND_NOT_OPEN') && prematureError.text.includes('上一轮交付尚未被退回')
    && prematureError.note === prematureNote && prematureError.evidence === prematureEvidence
    && prematureError.deliveryCount === '1' && prematureError.lastAction === 'delivery-created'
    && collabResponses.filter((item) => item.path === '/local/v1/collaboration/deliveries' && item.status === 409).length >= 1
    && collabResponses.filter((item) => item.path === '/local/v1/collaboration/deliveries' && item.status >= 400).length === badBeforePremature + 1,
    JSON.stringify({ prematureError, badBeforePremature }).slice(0, 1400))
  expectBad('POST', '/local/v1/collaboration/deliveries', 409)
  const stateAfterPremature = (await readState()).body
  check('failed creation leaves real state, disk and summary unchanged (no fake success)',
    stateAfterPremature.deliveries.length === 1 && stateAfterPremature.reviews.length === 0
    && stateAfterPremature.events.length === 1 && readDisk().json.deliveries.length === 1,
    JSON.stringify({ deliveries: stateAfterPremature.deliveries.length, events: stateAfterPremature.events.length }))

  // ---------- 4) Self-review protections: UI excludes author + real backend rejects ----------
  const reviewCard = page.locator(`[data-collab-delivery="${id1}"]`)
  const reviewerOptions = await reviewCard.locator('[data-collab-reviewer-role] option').evaluateAll((options) => options.map((option) => ({
    value: option.value, text: option.textContent, disabled: option.disabled,
  })))
  const reviewFormInitial = await page.evaluate((deliveryId) => {
    const card = document.querySelector(`[data-collab-delivery="${deliveryId}"]`)
    return {
      formExists: Boolean(card?.querySelector('[data-collab-review-form]')),
      selectedRole: card?.querySelector('[data-collab-reviewer-role]')?.value,
      memberAttr: card?.querySelector('[data-collab-reviewer-member]')?.getAttribute('data-collab-reviewer-member'),
      memberText: card?.querySelector('[data-collab-reviewer-member]')?.textContent ?? '',
      approveDisabled: card?.querySelector('[data-collab-approve]')?.disabled,
      returnDisabled: card?.querySelector('[data-collab-return]')?.disabled,
      options: [...(card?.querySelectorAll('[data-collab-reviewer-option]') ?? [])].map((option) => ({
        value: option.getAttribute('data-collab-reviewer-option'),
        member: option.getAttribute('data-collab-reviewer-option-member'),
      })),
    }
  }, id1)
  check('UI reviewer options exclude the author role/member and never default-select a reviewer',
    reviewFormInitial.formExists
    && reviewerOptions.some((option) => option.value === 'independent-reviewer')
    && !reviewerOptions.some((option) => option.value === 'copywriter')
    && !reviewerOptions.some((option) => option.text.includes('文案岗'))
    && reviewFormInitial.options.length === 1 && reviewFormInitial.options[0].value === 'independent-reviewer'
    && reviewFormInitial.options[0].member === 'child-review'
    && reviewFormInitial.selectedRole === '' && reviewFormInitial.memberAttr === ''
    && reviewFormInitial.approveDisabled === true && reviewFormInitial.returnDisabled === true,
    JSON.stringify({ reviewerOptions, reviewFormInitial }).slice(0, 1500))

  const selfSameRole = await directPost('/local/v1/collaboration/reviews', {
    deliveryId: id1, reviewerRoleId: 'copywriter', reviewerMemberId: 'child-copy', decision: 'approved', reasons: [],
  })
  check('real backend rejects author role/member self review with 409 SELF_REVIEW_FORBIDDEN',
    selfSameRole.status === 409 && selfSameRole.body?.error?.code === 'SELF_REVIEW_FORBIDDEN'
    && typeof selfSameRole.body?.error?.message === 'string' && selfSameRole.body.error.message.length > 0
    && selfSameRole.body?.error?.action === 'review',
    JSON.stringify(selfSameRole))
  expectBad('POST', '/local/v1/collaboration/reviews', 409)
  const selfSameMember = await directPost('/local/v1/collaboration/reviews', {
    deliveryId: id1, reviewerRoleId: 'independent-reviewer', reviewerMemberId: 'child-copy', decision: 'returned', reasons: ['测试自审'],
  })
  check('real backend rejects same author member under another role with 409 SELF_REVIEW_FORBIDDEN',
    selfSameMember.status === 409 && selfSameMember.body?.error?.code === 'SELF_REVIEW_FORBIDDEN',
    JSON.stringify(selfSameMember))
  expectBad('POST', '/local/v1/collaboration/reviews', 409)
  const blankReturn = await directPost('/local/v1/collaboration/reviews', {
    deliveryId: id1, reviewerRoleId: 'independent-reviewer', reviewerMemberId: 'child-review', decision: 'returned', reasons: ['   '],
  })
  check('real backend rejects returned review without real reasons with 400 RETURN_REASONS_REQUIRED',
    blankReturn.status === 400 && blankReturn.body?.error?.code === 'RETURN_REASONS_REQUIRED'
    && blankReturn.body?.error?.action === 'review',
    JSON.stringify(blankReturn))
  expectBad('POST', '/local/v1/collaboration/reviews', 400)
  const afterSelfAttempts = (await readState()).body
  check('self-review / blank-return backend rejections leave state unchanged',
    afterSelfAttempts.reviews.length === 0 && afterSelfAttempts.events.length === 1
    && readDisk().json.reviews.length === 0,
    JSON.stringify({ reviews: afterSelfAttempts.reviews.length, events: afterSelfAttempts.events.length }))

  // ---------- 5) Return flow: local empty-reason guard, then real 201 returned ----------
  await reviewCard.locator('[data-collab-reviewer-role]').selectOption('independent-reviewer')
  await page.waitForFunction((deliveryId) => document.querySelector(`[data-collab-delivery="${deliveryId}"] [data-collab-reviewer-member]`)?.getAttribute('data-collab-reviewer-member') === 'child-review', id1)
  const reviewerSelection = await page.evaluate((deliveryId) => {
    const card = document.querySelector(`[data-collab-delivery="${deliveryId}"]`)
    return {
      memberAttr: card?.querySelector('[data-collab-reviewer-member]')?.getAttribute('data-collab-reviewer-member'),
      memberText: card?.querySelector('[data-collab-reviewer-member]')?.textContent ?? '',
      roleValue: card?.querySelector('[data-collab-reviewer-role]')?.value,
      approveDisabled: card?.querySelector('[data-collab-approve]')?.disabled,
      returnDisabled: card?.querySelector('[data-collab-return]')?.disabled,
    }
  }, id1)
  check('explicit reviewer selection resolves the real bound independent-reviewer member',
    reviewerSelection.roleValue === 'independent-reviewer' && reviewerSelection.memberAttr === 'child-review'
    && reviewerSelection.memberText.includes('独立审核岗') && reviewerSelection.memberText.includes('child-review')
    && reviewerSelection.approveDisabled === false && reviewerSelection.returnDisabled === false,
    JSON.stringify(reviewerSelection))

  const reviewPostsBeforeEmptyClick = collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/reviews').length
  await reviewCard.locator('[data-collab-return]').click()
  await page.waitForSelector(`[data-collab-review-error="${id1}"]`, { timeout: 5000 })
  const emptyReasonUi = await page.evaluate((deliveryId) => {
    const card = document.querySelector(`[data-collab-delivery="${deliveryId}"]`)
    const error = card?.querySelector('[data-collab-review-error]')
    return {
      role: error?.getAttribute('role'),
      kind: error?.getAttribute('data-collab-error-kind'),
      text: error?.textContent ?? '',
      cardStatus: card?.getAttribute('data-collab-delivery-status'),
      noteValue: document.querySelector('[data-collab-note]')?.value,
    }
  }, id1)
  const reviewPostsAfterEmptyClick = collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/reviews').length
  check('empty-reason return is blocked in the UI with role=alert and sends no request',
    emptyReasonUi.role === 'alert' && emptyReasonUi.kind === 'local'
    && emptyReasonUi.text.includes('退回审核必须至少填写一条原因')
    && emptyReasonUi.cardStatus === 'pending'
    && reviewPostsAfterEmptyClick === reviewPostsBeforeEmptyClick,
    JSON.stringify({ emptyReasonUi, before: reviewPostsBeforeEmptyClick, after: reviewPostsAfterEmptyClick }))
  const stateAfterEmptyClick = (await readState()).body
  check('empty-reason UI block leaves state/disk unchanged',
    stateAfterEmptyClick.reviews.length === 0 && readDisk().json.reviews.length === 0)

  const returnReasons = ['标题夸大功效，缺少来源引用', '请补充禁用词核对与证据。']
  await reviewCard.locator('[data-collab-review-reasons]').fill(returnReasons.join('\n'))
  await reviewCard.locator('[data-collab-return]').click()
  await page.waitForSelector('[data-collab-feedback][data-collab-last-action="review-returned"]', { timeout: 15000 })
  await page.waitForFunction(() => {
    const root = document.querySelector('[data-no996-collab-root]')
    return root?.getAttribute('data-collab-returned-count') === '1'
      && root?.getAttribute('data-collab-open-rework-count') === '1'
  }, null, { timeout: 10000 })
  await page.waitForTimeout(300)
  const stateAfterReturn = await readState()
  const sr = stateAfterReturn.body
  const reviewReturn = sr.reviews[0]
  check('return POST 201 persists returned review, reasons, lock state and truthful summary',
    stateAfterReturn.status === 200 && sr.deliveries.length === 1 && sr.reviews.length === 1 && sr.events.length === 2
    && typeof reviewReturn.id === 'string' && reviewReturn.id.startsWith('crv_')
    && reviewReturn.deliveryId === id1 && reviewReturn.templateId === 'brand-delivery'
    && reviewReturn.reviewerRoleId === 'independent-reviewer' && reviewReturn.reviewerMemberId === 'child-review'
    && reviewReturn.decision === 'returned' && reviewReturn.round === 1
    && JSON.stringify(reviewReturn.reasons) === JSON.stringify(returnReasons)
    && !('published' in reviewReturn) && !('status' in reviewReturn)
    && sr.events[1].type === 'review-returned' && sr.events[1].reviewId === reviewReturn.id
    && sr.summary.deliveryCount === 1 && sr.summary.approvedCount === 0
    && sr.summary.returnedCount === 1 && sr.summary.openReworkCount === 1,
    JSON.stringify(sr).slice(0, 1600))
  check('POST /local/v1/collaboration/reviews recorded 201 in real browser network',
    collabResponses.some((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/reviews' && item.status === 201))

  const returnedUi = await page.evaluate((deliveryId) => {
    const root = document.querySelector('[data-no996-collab-root]')
    const card = document.querySelector(`[data-collab-delivery="${deliveryId}"]`)
    const review = card?.querySelector('[data-collab-review]')
    return {
      rootAttrs: {
        deliveryCount: root?.getAttribute('data-collab-delivery-count'),
        approvedCount: root?.getAttribute('data-collab-approved-count'),
        returnedCount: root?.getAttribute('data-collab-returned-count'),
        openReworkCount: root?.getAttribute('data-collab-open-rework-count'),
      },
      cardStatus: card?.getAttribute('data-collab-delivery-status'),
      reworkState: card?.getAttribute('data-collab-rework-state'),
      reworkStateNote: card?.querySelector('[data-collab-rework-state-note]')?.textContent ?? '',
      reviewId: review?.getAttribute('data-collab-review'),
      reviewDecision: review?.getAttribute('data-collab-review-decision'),
      reviewRole: review?.getAttribute('data-collab-review-reviewer-role'),
      reviewMember: review?.getAttribute('data-collab-review-reviewer-member'),
      cardText: card?.textContent ?? '',
      locked: Boolean(card?.querySelector('[data-collab-review-locked]')),
      approveCount: card?.querySelectorAll('[data-collab-approve]').length,
      returnCount: card?.querySelectorAll('[data-collab-return]').length,
      reviewFormCount: card?.querySelectorAll('[data-collab-review-form]').length,
      feedback: document.querySelector('[data-collab-feedback]')?.textContent ?? '',
      lastAction: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action'),
      lastReview: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-review'),
      reworkHintMode: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-mode'),
      reworkHintRound: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-round'),
      reworkHintOf: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-of'),
      reworkHintText: document.querySelector('[data-collab-rework-hint]')?.textContent ?? '',
    }
  }, id1)
  check('returned UI shows review reasons, summary returned=1/openRework=1 and locks old round review',
    returnedUi.rootAttrs.deliveryCount === '1' && returnedUi.rootAttrs.approvedCount === '0'
    && returnedUi.rootAttrs.returnedCount === '1' && returnedUi.rootAttrs.openReworkCount === '1'
    && returnedUi.cardStatus === 'returned' && returnedUi.reworkState === 'open'
    && returnedUi.reworkStateNote.includes('待返工') && returnedUi.reworkStateNote.includes('第 2 轮')
    && returnedUi.reviewId === reviewReturn.id && returnedUi.reviewDecision === 'returned'
    && returnedUi.reviewRole === 'independent-reviewer' && returnedUi.reviewMember === 'child-review'
    && returnedUi.cardText.includes('退回返工') && returnedUi.cardText.includes('独立审核岗')
    && returnedUi.cardText.includes('child-review') && returnedUi.cardText.includes(returnReasons[0])
    && returnedUi.cardText.includes(returnReasons[1])
    && returnedUi.locked === true && returnedUi.approveCount === 0 && returnedUi.returnCount === 0
    && returnedUi.reviewFormCount === 0
    && returnedUi.lastAction === 'review-returned' && returnedUi.lastReview === reviewReturn.id
    && returnedUi.feedback.includes('未修改官方任务') && returnedUi.feedback.includes('未发布')
    && returnedUi.reworkHintMode === 'rework' && returnedUi.reworkHintRound === '2' && returnedUi.reworkHintOf === id1
    && returnedUi.reworkHintText.includes('第 2 轮返工') && returnedUi.reworkHintText.includes('自动关联上一轮退回记录') && returnedUi.reworkHintText.includes(id1),
    JSON.stringify(returnedUi).slice(0, 2000))
  check('persisted disk after return has two events and zero fabricated review status fields',
    readDisk().json.reviews.length === 1 && readDisk().json.events.length === 2
    && !('published' in readDisk().json.reviews[0]) && !('status' in readDisk().json.reviews[0]),
    JSON.stringify(sortedKeys(readDisk().json.reviews[0])))

  // Real backend lock checks: another independent reviewer cannot approve a returned delivery;
  // the same reviewer is rejected earlier by the duplicate rule.
  const oldDeliveryApprove = await directPost('/local/v1/collaboration/reviews', {
    deliveryId: id1, reviewerRoleId: 'commander', reviewerMemberId: 'synthetic-other-reviewer-01', decision: 'approved', reasons: [],
  })
  check('real backend locks returned old delivery with 409 DELIVERY_RETURNED for a fresh reviewer',
    oldDeliveryApprove.status === 409 && oldDeliveryApprove.body?.error?.code === 'DELIVERY_RETURNED'
    && oldDeliveryApprove.body?.error?.action === 'review',
    JSON.stringify(oldDeliveryApprove))
  expectBad('POST', '/local/v1/collaboration/reviews', 409)
  const sameReviewerAfterReturn = await directPost('/local/v1/collaboration/reviews', {
    deliveryId: id1, reviewerRoleId: 'independent-reviewer', reviewerMemberId: 'child-review', decision: 'approved', reasons: [],
  })
  check('real backend rejects repeated reviewer decision on returned delivery with 409 DUPLICATE_REVIEW',
    sameReviewerAfterReturn.status === 409 && sameReviewerAfterReturn.body?.error?.code === 'DUPLICATE_REVIEW',
    JSON.stringify(sameReviewerAfterReturn))
  expectBad('POST', '/local/v1/collaboration/reviews', 409)
  const afterReturnLockAttempts = (await readState()).body
  check('returned-delivery lock attempts leave state at one returned review',
    afterReturnLockAttempts.reviews.length === 1 && afterReturnLockAttempts.reviews[0].decision === 'returned'
    && afterReturnLockAttempts.summary.returnedCount === 1 && afterReturnLockAttempts.summary.openReworkCount === 1,
    JSON.stringify(afterReturnLockAttempts.summary))
  await scrollPanelTop()
  await page.locator(`[data-collab-delivery="${id1}"]`).evaluate((element) => element.scrollIntoView({ block: 'start', inline: 'nearest' }))
  await page.waitForTimeout(200)
  await screenshot('02-round1-returned.png')

  // ---------- 6) Create round-2 rework: one injected 500 failure (retention + retry), then real 201 ----------
  await scrollPanelTop()
  let injectDeliveryFailure = true
  await page.route('**/local/v1/collaboration/deliveries', async (route) => {
    if (injectDeliveryFailure && route.request().method() === 'POST') {
      injectDeliveryFailure = false
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'TEST_STORAGE_UNAVAILABLE', message: '测试注入：协作存储暂时不可用，本次未写入记录', action: 'retry' },
        }),
      })
      return
    }
    await route.continue()
  })
  const round2Note = '第二轮返工交付：补充来源引用后再审。'
  const round2Evidence = 'ref://task-1/round2/copy-v2\nref://task-1/round2/forbidden-words-check'
  await page.locator('[data-collab-note]').fill(round2Note)
  await page.locator('[data-collab-evidence-refs]').fill(round2Evidence)
  const round2Before = (await readState()).body
  await page.locator('[data-collab-create-delivery]').click()
  await page.waitForSelector('[data-collab-create-error][data-collab-error-code="TEST_STORAGE_UNAVAILABLE"]', { timeout: 10000 })
  const injectedFailureUi = await page.evaluate(() => {
    const error = document.querySelector('[data-collab-create-error]')
    return {
      text: error?.textContent ?? '',
      kind: error?.getAttribute('data-collab-error-kind'),
      status: error?.getAttribute('data-collab-error-status'),
      note: document.querySelector('[data-collab-note]')?.value,
      evidence: document.querySelector('[data-collab-evidence-refs]')?.value,
      lastAction: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action'),
      deliveryCount: document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-delivery-count'),
      returnedCount: document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-returned-count'),
      openReworkCount: document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-open-rework-count'),
    }
  })
  check('injected 500 is displayed truthfully with code/message, preserves inputs and does not fake success',
    injectedFailureUi.kind === 'server' && injectedFailureUi.status === '500'
    && injectedFailureUi.text.includes('TEST_STORAGE_UNAVAILABLE') && injectedFailureUi.text.includes('测试注入：协作存储暂时不可用')
    && injectedFailureUi.note === round2Note && injectedFailureUi.evidence === round2Evidence
    && injectedFailureUi.lastAction === 'review-returned'
    && injectedFailureUi.deliveryCount === '1' && injectedFailureUi.returnedCount === '1' && injectedFailureUi.openReworkCount === '1',
    JSON.stringify(injectedFailureUi).slice(0, 1200))
  expectBad('POST', '/local/v1/collaboration/deliveries', 500)
  const afterInjectedFailure = (await readState()).body
  check('injected failure leaves real state and disk at round-1 returned only',
    afterInjectedFailure.deliveries.length === 1 && afterInjectedFailure.reviews.length === 1
    && afterInjectedFailure.events.length === 2 && readDisk().json.deliveries.length === 1
    && JSON.stringify(afterInjectedFailure) === JSON.stringify(round2Before))

  // Retry with the preserved form content; now the real route handles it.
  await page.locator('[data-collab-create-delivery]').click()
  await page.waitForFunction(() => document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-delivery-count') === '2', null, { timeout: 15000 })
  await page.waitForFunction(() => document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action') === 'delivery-created', null, { timeout: 10000 })
  await page.waitForTimeout(300)
  const stateAfterRound2 = await readState()
  const s2 = stateAfterRound2.body
  const id2 = s2.deliveries[1]?.id
  const delivery2 = s2.deliveries[1]
  check('retrying the preserved rework form creates round 2 automatically with reworkOfDeliveryId=round1',
    stateAfterRound2.status === 200 && s2.deliveries.length === 2 && s2.deliveries[0].id === id1
    && typeof id2 === 'string' && id2 !== id1 && id2.startsWith('cdl_')
    && delivery2.round === 2 && delivery2.reworkOfDeliveryId === id1
    && delivery2.taskId === 'task-1' && delivery2.taskRevision === 3
    && delivery2.templateId === 'brand-delivery' && delivery2.roleId === 'copywriter' && delivery2.memberId === 'child-copy'
    && delivery2.rootSessionId === boundSessionId && delivery2.note === round2Note
    && JSON.stringify(delivery2.evidenceRefs) === JSON.stringify(['ref://task-1/round2/copy-v2', 'ref://task-1/round2/forbidden-words-check'])
    && delivery2.deliverableId === undefined && delivery2.deliverableVersion === undefined
    && forbiddenDeliveryKeys.every((key) => !(key in delivery2))
    && s2.reviews.length === 1
    && s2.summary.deliveryCount === 2 && s2.summary.approvedCount === 0
    && s2.summary.returnedCount === 1 && s2.summary.openReworkCount === 0,
    JSON.stringify(s2).slice(0, 2000))
  check('round-2 creation appends delivery-created + rework-opened events without rewriting old events',
    s2.events.length === 4
    && s2.events[0].type === 'delivery-created' && s2.events[0].deliveryId === id1
    && s2.events[1].type === 'review-returned' && s2.events[1].reviewId === reviewReturn.id
    && s2.events[2].type === 'delivery-created' && s2.events[2].deliveryId === id2 && s2.events[2].round === 2
    && s2.events[3].type === 'rework-opened' && s2.events[3].deliveryId === id2
    && s2.events[3].reworkOfDeliveryId === id1 && s2.events[3].round === 2,
    JSON.stringify(s2.events))
  check('round-2 persistence on disk contains two deliveries, one review and four events under four keys',
    JSON.stringify(sortedKeys(readDisk().json)) === JSON.stringify(['deliveries', 'events', 'reviews', 'version'])
    && readDisk().json.deliveries.length === 2 && readDisk().json.reviews.length === 1 && readDisk().json.events.length === 4,
    JSON.stringify(sortedKeys(readDisk().json)))

  const round2Ui = await page.evaluate(({ deliveryId1, deliveryId2 }) => {
    const root = document.querySelector('[data-no996-collab-root]')
    const card1 = document.querySelector(`[data-collab-delivery="${deliveryId1}"]`)
    const card2 = document.querySelector(`[data-collab-delivery="${deliveryId2}"]`)
    return {
      rootAttrs: {
        deliveryCount: root?.getAttribute('data-collab-delivery-count'),
        approvedCount: root?.getAttribute('data-collab-approved-count'),
        returnedCount: root?.getAttribute('data-collab-returned-count'),
        openReworkCount: root?.getAttribute('data-collab-open-rework-count'),
      },
      order: [...document.querySelectorAll('[data-collab-delivery]')].map((el) => el.getAttribute('data-collab-delivery')),
      card1Status: card1?.getAttribute('data-collab-delivery-status'),
      card1ReworkState: card1?.getAttribute('data-collab-rework-state'),
      card1Text: card1?.textContent ?? '',
      card2Round: card2?.getAttribute('data-collab-delivery-round'),
      card2Status: card2?.getAttribute('data-collab-delivery-status'),
      card2ReworkOf: card2?.getAttribute('data-collab-rework-of'),
      card2Text: card2?.textContent ?? '',
      noteValue: document.querySelector('[data-collab-note]')?.value,
      evidenceValue: document.querySelector('[data-collab-evidence-refs]')?.value,
      reworkHintMode: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-mode'),
      reworkHintRound: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-round'),
      reworkHintText: document.querySelector('[data-collab-rework-hint]')?.textContent ?? '',
      lastAction: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action'),
      lastDelivery: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-delivery'),
    }
  }, { deliveryId1: id1, deliveryId2: id2 })
  check('round-2 card renders as pending rework linked to round-1; old round now shows rework created',
    round2Ui.rootAttrs.deliveryCount === '2' && round2Ui.rootAttrs.approvedCount === '0'
    && round2Ui.rootAttrs.returnedCount === '1' && round2Ui.rootAttrs.openReworkCount === '0'
    && JSON.stringify(round2Ui.order) === JSON.stringify([id1, id2])
    && round2Ui.card1Status === 'returned' && round2Ui.card1ReworkState === 'created'
    && round2Ui.card1Text.includes('已有第 2 轮返工交付') && round2Ui.card1Text.includes(id2)
    && round2Ui.card2Round === '2' && round2Ui.card2Status === 'pending' && round2Ui.card2ReworkOf === id1
    && round2Ui.card2Text.includes('返工自上一轮退回交付') && round2Ui.card2Text.includes(id1)
    && round2Ui.card2Text.includes(round2Note) && round2Ui.card2Text.includes('ref://task-1/round2/copy-v2')
    && round2Ui.card2Text.includes('待独立审核') && round2Ui.card2Text.includes('尚无独立审核记录')
    && round2Ui.noteValue === '' && round2Ui.evidenceValue === ''
    && round2Ui.reworkHintMode === 'awaiting-return' && round2Ui.reworkHintRound === '3'
    && round2Ui.reworkHintText.includes('第 2 轮') && round2Ui.reworkHintText.includes('ROUND_NOT_OPEN')
    && round2Ui.lastAction === 'delivery-created' && round2Ui.lastDelivery === id2,
    JSON.stringify(round2Ui).slice(0, 2200))
  const taskAfterRound2 = await groupTaskSnapshot()
  check('round-2 rework still does not change official projection tasks or send prompts',
    JSON.stringify(taskAfterRound2) === JSON.stringify(taskBefore) && promptCalls === 0,
    JSON.stringify({ promptCalls, handoffs: taskAfterRound2.handoffs }))
  await scrollPanelTop()
  await page.locator(`[data-collab-delivery="${id2}"]`).evaluate((element) => element.scrollIntoView({ block: 'start', inline: 'nearest' }))
  await page.waitForTimeout(200)
  await screenshot('03-round2-created.png')

  // ---------- 7) Independent approval on round-2 delivery ----------
  const round2Card = page.locator(`[data-collab-delivery="${id2}"]`)
  await page.waitForSelector(`[data-collab-delivery="${id2}"] [data-collab-review-form]`, { timeout: 10000 })
  const round2Options = await round2Card.locator('[data-collab-reviewer-role] option').evaluateAll((options) => options.map((option) => ({ value: option.value, text: option.textContent })))
  check('round-2 review UI also excludes the author and offers only the bound independent reviewer',
    round2Options.some((option) => option.value === 'independent-reviewer')
    && !round2Options.some((option) => option.value === 'copywriter')
    && !round2Options.some((option) => option.text.includes('文案岗')),
    JSON.stringify(round2Options))
  await round2Card.locator('[data-collab-reviewer-role]').selectOption('independent-reviewer')
  await page.waitForFunction((deliveryId) => document.querySelector(`[data-collab-delivery="${deliveryId}"] [data-collab-reviewer-member]`)?.getAttribute('data-collab-reviewer-member') === 'child-review', id2)
  const approveReason = '已核对来源引用与禁用词，交付引用一致，独立审核通过。'
  await round2Card.locator('[data-collab-review-reasons]').fill(approveReason)
  await round2Card.locator('[data-collab-approve]').click()
  await page.waitForSelector('[data-collab-feedback][data-collab-last-action="review-approved"]', { timeout: 15000 })
  await page.waitForFunction(() => {
    const root = document.querySelector('[data-no996-collab-root]')
    return root?.getAttribute('data-collab-approved-count') === '1'
      && root?.getAttribute('data-collab-returned-count') === '1'
      && root?.getAttribute('data-collab-open-rework-count') === '0'
  }, null, { timeout: 10000 })
  await page.waitForTimeout(350)
  const stateAfterApprove = await readState()
  const sa = stateAfterApprove.body
  const reviewApproved = sa.reviews[1]
  check('independent approval POST 201 records approved review on round 2 with correct summary',
    stateAfterApprove.status === 200 && sa.deliveries.length === 2 && sa.reviews.length === 2
    && typeof reviewApproved.id === 'string' && reviewApproved.id.startsWith('crv_') && reviewApproved.id !== reviewReturn.id
    && reviewApproved.deliveryId === id2 && reviewApproved.templateId === 'brand-delivery'
    && reviewApproved.reviewerRoleId === 'independent-reviewer' && reviewApproved.reviewerMemberId === 'child-review'
    && reviewApproved.decision === 'approved' && reviewApproved.round === 2
    && JSON.stringify(reviewApproved.reasons) === JSON.stringify([approveReason])
    && !('published' in reviewApproved) && !('status' in reviewApproved)
    && sa.deliveries[0].id === id1 && sa.deliveries[1].id === id2
    && sa.summary.deliveryCount === 2 && sa.summary.approvedCount === 1
    && sa.summary.returnedCount === 1 && sa.summary.openReworkCount === 0,
    JSON.stringify({ summary: sa.summary, reviewApproved }).slice(0, 1500))
  check('approval appends review-approved event and keeps prior events immutable',
    sa.events.length === 5 && sa.events[4].type === 'review-approved'
    && sa.events[4].reviewId === reviewApproved.id && sa.events[4].deliveryId === id2
    && sa.events[4].round === 2 && sa.events[4].taskId === 'task-1'
    && sa.events[0].id === s1.events[0].id && sa.events[1].id === sr.events[1].id
    && sa.events[2].id === s2.events[2].id && sa.events[3].id === s2.events[3].id,
    JSON.stringify(sa.events))
  check('disk after approval has two reviews/five events and no published/task-status mutation fields',
    readDisk().json.reviews.length === 2 && readDisk().json.events.length === 5
    && !readDisk().raw.includes('"published"') && !readDisk().raw.includes('"status"'),
    JSON.stringify(sortedKeys(readDisk().json)))

  const approvedUi = await page.evaluate(({ deliveryId1, deliveryId2 }) => {
    const root = document.querySelector('[data-no996-collab-root]')
    const card1 = document.querySelector(`[data-collab-delivery="${deliveryId1}"]`)
    const card2 = document.querySelector(`[data-collab-delivery="${deliveryId2}"]`)
    const review2 = card2?.querySelector(`[data-collab-review-decision="approved"]`)
    return {
      rootAttrs: {
        deliveryCount: root?.getAttribute('data-collab-delivery-count'),
        approvedCount: root?.getAttribute('data-collab-approved-count'),
        returnedCount: root?.getAttribute('data-collab-returned-count'),
        openReworkCount: root?.getAttribute('data-collab-open-rework-count'),
      },
      card1Status: card1?.getAttribute('data-collab-delivery-status'),
      card1ReworkState: card1?.getAttribute('data-collab-rework-state'),
      card2Status: card2?.getAttribute('data-collab-delivery-status'),
      card2Text: card2?.textContent ?? '',
      review2Id: review2?.getAttribute('data-collab-review'),
      review2Role: review2?.getAttribute('data-collab-review-reviewer-role'),
      review2Member: review2?.getAttribute('data-collab-review-reviewer-member'),
      review2Text: review2?.textContent ?? '',
      approveDisabled: card2?.querySelector('[data-collab-approve]')?.disabled,
      returnDisabled: card2?.querySelector('[data-collab-return]')?.disabled,
      reviewerDisabled: card2?.querySelector('[data-collab-reviewer-role]')?.disabled,
      disabledReason: card2?.querySelector('[data-collab-review-disabled-reason]')?.textContent ?? '',
      remainingReviewerOptions: card2 ? [...card2.querySelectorAll('[data-collab-reviewer-option]')].map((option) => option.getAttribute('data-collab-reviewer-option')) : [],
      feedback: document.querySelector('[data-collab-feedback]')?.textContent ?? '',
      lastAction: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-action'),
      lastDelivery: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-delivery'),
      lastReview: document.querySelector('[data-collab-feedback]')?.getAttribute('data-collab-last-review'),
    }
  }, { deliveryId1: id1, deliveryId2: id2 })
  check('approved round-2 UI shows business-record approval, truthful summary and disables duplicate review',
    approvedUi.rootAttrs.deliveryCount === '2' && approvedUi.rootAttrs.approvedCount === '1'
    && approvedUi.rootAttrs.returnedCount === '1' && approvedUi.rootAttrs.openReworkCount === '0'
    && approvedUi.card1Status === 'returned' && approvedUi.card1ReworkState === 'created'
    && approvedUi.card2Status === 'approved'
    && approvedUi.review2Id === reviewApproved.id && approvedUi.review2Role === 'independent-reviewer'
    && approvedUi.review2Member === 'child-review'
    && approvedUi.review2Text.includes('独立审核通过（业务记录，非发布）')
    && approvedUi.review2Text.includes('独立审核岗') && approvedUi.review2Text.includes('child-review')
    && approvedUi.review2Text.includes(approveReason)
    && approvedUi.card2Text.includes('独立审核通过（业务记录，非发布）')
    && approvedUi.card2Text.includes('不发布')
    && approvedUi.approveDisabled === true && approvedUi.returnDisabled === true
    && approvedUi.reviewerDisabled === true && approvedUi.disabledReason.includes('另一位已启动成员')
    && approvedUi.remainingReviewerOptions.length === 0
    && approvedUi.lastAction === 'review-approved' && approvedUi.lastDelivery === id2
    && approvedUi.lastReview === reviewApproved.id
    && approvedUi.feedback.includes('仅为业务记录') && approvedUi.feedback.includes('不代表老板验收'),
    JSON.stringify(approvedUi).slice(0, 2200))
  check('POST /local/v1/collaboration/reviews recorded exactly two 201 creations so far',
    collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/reviews' && item.status === 201).length === 2)
  const taskAfterApprove = await groupTaskSnapshot()
  check('no automatic publication / official task mutation / model prompt after approval',
    JSON.stringify(taskAfterApprove) === JSON.stringify(taskBefore) && promptCalls === 0
    && !readDisk().raw.includes('published'),
    JSON.stringify({ taskBefore, taskAfterApprove, promptCalls }))
  await scrollPanelTop()
  await screenshot('04-round2-approved.png')
  await page.locator(`[data-collab-delivery="${id2}"]`).evaluate((element) => element.scrollIntoView({ block: 'start', inline: 'nearest' }))
  await page.waitForTimeout(200)
  await screenshot('04b-round2-approved-card.png')

  // ---------- 8) Real backend duplicate decision after approval ----------
  const duplicateAfterApprove = await directPost('/local/v1/collaboration/reviews', {
    deliveryId: id2, reviewerRoleId: 'independent-reviewer', reviewerMemberId: 'child-review', decision: 'approved', reasons: [],
  })
  check('real backend rejects duplicate reviewer decision on approved round 2 with 409 DUPLICATE_REVIEW',
    duplicateAfterApprove.status === 409 && duplicateAfterApprove.body?.error?.code === 'DUPLICATE_REVIEW'
    && duplicateAfterApprove.body?.error?.action === 'review',
    JSON.stringify(duplicateAfterApprove))
  expectBad('POST', '/local/v1/collaboration/reviews', 409)
  const afterDuplicate = (await readState()).body
  check('duplicate rejection leaves two deliveries/two reviews/five events unchanged',
    afterDuplicate.deliveries.length === 2 && afterDuplicate.reviews.length === 2 && afterDuplicate.events.length === 5
    && JSON.stringify(afterDuplicate.summary) === JSON.stringify(sa.summary),
    JSON.stringify({ summary: afterDuplicate.summary, reviews: afterDuplicate.reviews.length }))

  // ---------- 9) Keyboard/focus, dark theme tokens, narrow 820px layout ----------
  const controls = await page.evaluate(() => {
    const root = document.querySelector('[data-no996-collab-root]')
    return [...root.querySelectorAll('button, select, textarea, input')].map((element) => ({
      tag: element.tagName,
      text: (element.getAttribute('data-collab-create-delivery') !== null ? 'create'
        : element.getAttribute('data-collab-approve') ? 'approve'
          : element.getAttribute('data-collab-return') ? 'return'
            : element.getAttribute('data-collab-task-select') !== null ? 'task-select'
              : element.getAttribute('data-collab-note') !== null ? 'note'
                : element.getAttribute('data-collab-evidence-refs') !== null ? 'evidence'
                  : element.getAttribute('data-collab-reviewer-role') !== null ? 'reviewer-role'
                    : element.getAttribute('data-collab-review-reasons') !== null ? 'reasons'
                      : element.tagName.toLowerCase()),
      tabIndex: element.tabIndex,
      disabled: element.disabled === true,
      type: element.getAttribute('type'),
    }))
  })
  check('all collaboration controls are native keyboard-focusable form controls (no positive tabindex traps)',
    controls.length >= 10
    && controls.every((item) => ['BUTTON', 'SELECT', 'TEXTAREA', 'INPUT'].includes(item.tag) && item.tabIndex >= 0)
    && controls.filter((item) => item.tag === 'BUTTON').every((item) => item.type === 'button' || item.type === 'submit'),
    JSON.stringify(controls).slice(0, 1400))
  await page.locator('[data-collab-create-delivery]').focus()
  const focusStyle = await page.evaluate(() => {
    const element = document.activeElement
    const style = getComputedStyle(element)
    return {
      isCreate: element?.hasAttribute('data-collab-create-delivery') === true,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
    }
  })
  check('focused collaboration button shows an explicit visible focus outline',
    focusStyle.isCreate && focusStyle.outlineStyle !== 'none'
    && parseFloat(focusStyle.outlineWidth) >= 2 && focusStyle.outlineColor !== 'rgba(0, 0, 0, 0)',
    JSON.stringify(focusStyle))

  const themeSnapshot = () => page.evaluate(() => {
    const pick = (selector) => {
      const element = document.querySelector(selector)
      if (!element) return null
      const style = getComputedStyle(element)
      return { bg: style.backgroundColor, color: style.color }
    }
    return {
      root: pick('[data-no996-collab-root]'),
      card: pick('[data-collab-delivery]'),
      note: pick('[data-collab-note]'),
      metric: pick('.no996-collab__metric'),
      badge: pick('[data-collab-delivery-status-badge]'),
      review: pick('[data-collab-review]'),
      locked: pick('[data-collab-review-locked]'),
    }
  })
  const lightTheme = await themeSnapshot()
  await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
  await page.waitForTimeout(350)
  const darkTheme = await themeSnapshot()
  const darkContrastRoot = contrastRatio(darkTheme.root.color, darkTheme.root.bg)
  const darkContrastNote = contrastRatio(darkTheme.note.color, darkTheme.note.bg)
  const lightContrastRoot = contrastRatio(lightTheme.root.color, lightTheme.root.bg)
  check('dark theme tokens change panel/card/input surfaces and keep readable contrast',
    darkTheme.root.bg !== lightTheme.root.bg && darkTheme.root.color !== lightTheme.root.color
    && darkTheme.card.bg !== lightTheme.card.bg && darkTheme.note.bg !== lightTheme.note.bg
    && darkTheme.note.color !== lightTheme.note.color
    && darkTheme.metric.bg !== lightTheme.metric.bg && darkTheme.badge.bg !== lightTheme.badge.bg
    && lightContrastRoot !== null && lightContrastRoot >= 7
    && darkContrastRoot !== null && darkContrastRoot >= 7
    && darkContrastNote !== null && darkContrastNote >= 7,
    JSON.stringify({ lightTheme, darkTheme, lightContrastRoot, darkContrastRoot, darkContrastNote }).slice(0, 2000))
  await scrollPanelTop()
  await screenshot('05-dark-theme-1440.png')
  await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
  await page.waitForTimeout(250)
  await page.setViewportSize({ width: 820, height: 900 })
  await page.waitForTimeout(450)
  await scrollPanelTop()
  const narrow = await page.evaluate(() => {
    const root = document.querySelector('[data-no996-collab-root]')
    const group = document.querySelector('[data-stage3-group]')
    const rect = root.getBoundingClientRect()
    const overflowing = [...root.querySelectorAll('*')].filter((element) => {
      const box = element.getBoundingClientRect()
      return box.width > 1 && (box.right > innerWidth + 1 || box.left < -1)
    }).slice(0, 6).map((element) => ({ tag: element.tagName, cls: String(element.className || '').slice(0, 60), text: (element.textContent || '').slice(0, 30) }))
    return {
      viewport: innerWidth,
      docScroll: document.documentElement.scrollWidth,
      bodyScroll: document.body.scrollWidth,
      rootScroll: root.scrollWidth,
      rootClient: root.clientWidth,
      rootRect: { left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) },
      groupScroll: group.scrollWidth,
      groupClient: group.clientWidth,
      overflowing,
      visibleCards: document.querySelectorAll('[data-collab-delivery]').length,
      createVisible: Boolean(document.querySelector('[data-collab-create-delivery]')?.getBoundingClientRect().width),
    }
  })
  check('820px narrow viewport has no horizontal document/panel overflow and keeps panel content usable',
    narrow.viewport === 820 && narrow.docScroll <= 821 && narrow.bodyScroll <= 821
    && narrow.rootScroll <= narrow.rootClient + 1
    && narrow.rootRect.right <= 821 && narrow.rootRect.left >= -1 && narrow.rootRect.width > 600
    && narrow.groupScroll <= narrow.groupClient + 1
    && narrow.overflowing.length === 0 && narrow.visibleCards === 2 && narrow.createVisible,
    JSON.stringify(narrow).slice(0, 1600))
  await screenshot('06-narrow-820.png')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(350)

  // ---------- 10) Page reload retains persisted deliveries/reviews/events (projection mock still active) ----------
  const stateBeforeReload = await readState()
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForFunction((origin) => location.origin === origin, originA, { timeout: 30000 })
  await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 30000 })
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-no996-collab-root][data-collab-status="ready"]', { timeout: 20000 })
  await page.waitForFunction(() => document.querySelector('[data-no996-collab-root]')?.getAttribute('data-collab-delivery-count') === '2', null, { timeout: 15000 })
  await page.waitForSelector('[data-collab-task-option="task-1"]', { state: 'attached', timeout: 15000 })
  await page.waitForTimeout(350)
  const stateAfterReload = await readState()
  check('page reload keeps the same two deliveries/two reviews/five events from the real persisted state',
    stateAfterReload.status === 200
    && JSON.stringify(stateAfterReload.body.deliveries.map((item) => item.id)) === JSON.stringify([id1, id2])
    && JSON.stringify(stateAfterReload.body.reviews.map((item) => item.id)) === JSON.stringify([reviewReturn.id, reviewApproved.id])
    && JSON.stringify(stateAfterReload.body.events.map((item) => item.id)) === JSON.stringify(sa.events.map((item) => item.id))
    && JSON.stringify(stateAfterReload.body) === JSON.stringify(stateBeforeReload.body),
    JSON.stringify({ before: stateBeforeReload.body.summary, after: stateAfterReload.body.summary }).slice(0, 900))
  const reloadUi = await page.evaluate(({ deliveryId1, deliveryId2 }) => {
    const root = document.querySelector('[data-no996-collab-root]')
    const card1 = document.querySelector(`[data-collab-delivery="${deliveryId1}"]`)
    const card2 = document.querySelector(`[data-collab-delivery="${deliveryId2}"]`)
    return {
      rootAttrs: {
        deliveryCount: root?.getAttribute('data-collab-delivery-count'),
        approvedCount: root?.getAttribute('data-collab-approved-count'),
        returnedCount: root?.getAttribute('data-collab-returned-count'),
        openReworkCount: root?.getAttribute('data-collab-open-rework-count'),
      },
      order: [...document.querySelectorAll('[data-collab-delivery]')].map((el) => el.getAttribute('data-collab-delivery')),
      statuses: [...document.querySelectorAll('[data-collab-delivery]')].map((el) => el.getAttribute('data-collab-delivery-status')),
      reviewCount: document.querySelectorAll('[data-collab-review]').length,
      reviewDecisions: [...document.querySelectorAll('[data-collab-review]')].map((el) => el.getAttribute('data-collab-review-decision')),
      card1Text: card1?.textContent ?? '',
      card2Text: card2?.textContent ?? '',
      feedbackCount: document.querySelectorAll('[data-collab-feedback]').length,
      authorRole: document.querySelector('[data-collab-author-role]')?.getAttribute('data-collab-author-role'),
      createDisabled: document.querySelector('[data-collab-create-delivery]')?.disabled,
      disabledReason: document.querySelector('[data-collab-create-disabled-reason]')?.textContent ?? '',
    }
  }, { deliveryId1: id1, deliveryId2: id2 })
  check('reloaded UI shows both persisted deliveries/reviews and the summary 2/1/1/0',
    reloadUi.rootAttrs.deliveryCount === '2' && reloadUi.rootAttrs.approvedCount === '1'
    && reloadUi.rootAttrs.returnedCount === '1' && reloadUi.rootAttrs.openReworkCount === '0'
    && JSON.stringify(reloadUi.order) === JSON.stringify([id1, id2])
    && JSON.stringify(reloadUi.statuses) === JSON.stringify(['returned', 'approved'])
    && reloadUi.reviewCount === 2 && JSON.stringify(reloadUi.reviewDecisions) === JSON.stringify(['returned', 'approved'])
    && reloadUi.card1Text.includes(returnReasons[0]) && reloadUi.card2Text.includes(approveReason)
    && reloadUi.feedbackCount === 0,
    JSON.stringify(reloadUi).slice(0, 1800))
  check('after reload default unbound lead role cannot create: action disabled with explicit member reason',
    reloadUi.authorRole === 'commander' && reloadUi.createDisabled === true
    && reloadUi.disabledReason.includes('总指挥') && reloadUi.disabledReason.includes('已绑定成员'),
    JSON.stringify({ authorRole: reloadUi.authorRole, createDisabled: reloadUi.createDisabled, disabledReason: reloadUi.disabledReason }))
  const taskAfterReload = await groupTaskSnapshot()
  check('official projection tasks remain unchanged after reload (task-1 in_progress rev 3)',
    JSON.stringify(taskAfterReload) === JSON.stringify(taskBefore),
    JSON.stringify(taskAfterReload))

  await page.locator('[data-stage3-group-member="copywriter"]').click()
  await page.waitForFunction(() => document.querySelector('[data-collab-author-member]')?.getAttribute('data-collab-author-member') === 'child-copy')
  await page.waitForFunction(() => document.querySelector('[data-collab-task-select]')?.value === 'task-1', null, { timeout: 5000 })
  const reloadAuthorHint = await page.evaluate(() => ({
    authorRole: document.querySelector('[data-collab-author-role]')?.getAttribute('data-collab-author-role'),
    authorMember: document.querySelector('[data-collab-author-member]')?.getAttribute('data-collab-author-member'),
    createDisabled: document.querySelector('[data-collab-create-delivery]')?.disabled,
    hintMode: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-mode'),
    hintRound: document.querySelector('[data-collab-rework-hint]')?.getAttribute('data-collab-rework-round'),
    hintText: document.querySelector('[data-collab-rework-hint]')?.textContent ?? '',
  }))
  check('after reload selecting copywriter restores author/task and shows round-2-approved awaiting-return hint',
    reloadAuthorHint.authorRole === 'copywriter' && reloadAuthorHint.authorMember === 'child-copy'
    && reloadAuthorHint.createDisabled === false
    && reloadAuthorHint.hintMode === 'awaiting-return' && reloadAuthorHint.hintRound === '3'
    && reloadAuthorHint.hintText.includes('第 2 轮') && reloadAuthorHint.hintText.includes('ROUND_NOT_OPEN'),
    JSON.stringify(reloadAuthorHint))
  await scrollPanelTop()
  await screenshot('07-after-reload.png')

  // ---------- 11) Final hygiene + exact expected error accounting ----------
  const finalState = (await readState()).body
  check('final state unchanged after reload/read-only UI checks',
    JSON.stringify(finalState) === JSON.stringify(sa), JSON.stringify(finalState.summary))
  check('no page errors during the whole real-browser flow', pageErrors.length === 0, JSON.stringify(pageErrors).slice(0, 1200))
  check('no unexpected console errors (favicon excluded)', consoleErrors.length === 0, JSON.stringify(consoleErrors).slice(0, 1200))
  check('browser resource console logs correspond only to deliberate expected non-2xx responses',
    resourceConsoleErrors.length === badResponses.length,
    JSON.stringify({ resourceConsoleErrors, badResponses }).slice(0, 1400))
  check('no model prompts sent during collaboration flow', promptCalls === 0, `promptCalls=${promptCalls}`)
  const badKey = (item) => `${item.method} ${item.path} ${item.status}`
  const expectedCounts = new Map()
  for (const item of expectedBad) expectedCounts.set(badKey(item), (expectedCounts.get(badKey(item)) ?? 0) + 1)
  const actualCounts = new Map()
  for (const item of badResponses) actualCounts.set(badKey(item), (actualCounts.get(badKey(item)) ?? 0) + 1)
  const unexpectedBad = [...actualCounts.entries()].filter(([key, count]) => (expectedCounts.get(key) ?? 0) < count)
  const missingExpected = [...expectedCounts.entries()].filter(([key, count]) => (actualCounts.get(key) ?? 0) < count)
  check('all non-2xx responses are only the deliberate real-service rejections plus one injected 500',
    unexpectedBad.length === 0 && missingExpected.length === 0,
    JSON.stringify({ unexpectedBad, missingExpected, badResponses, expectedBad }).slice(0, 2000))
  const collabSummary = {
    deliveries201: collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/deliveries' && item.status === 201).length,
    deliveriesBad: collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/deliveries' && item.status >= 400).length,
    reviews201: collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/reviews' && item.status === 201).length,
    reviewsBad: collabResponses.filter((item) => item.method === 'POST' && item.path === '/local/v1/collaboration/reviews' && item.status >= 400).length,
    stateGets: collabResponses.filter((item) => item.method === 'GET' && item.path === '/local/v1/collaboration/state' && item.status === 200).length,
  }
  check('real collaboration network counts match the scripted flow',
    collabSummary.deliveries201 === 2 && collabSummary.deliveriesBad === 2
    && collabSummary.reviews201 === 2 && collabSummary.reviewsBad === 6 && collabSummary.stateGets >= 2,
    JSON.stringify(collabSummary))

  const summary = {
    ok: true,
    syntheticProjectionNote,
    startedAt,
    originA,
    boundSessionId,
    assertionCount: assertions.length,
    assertions,
    screenshots,
    collaborationFileRelative: 'spaces/space-main/workbench/stage3/collaboration.json',
    finalState,
    expectedBad,
    badResponses,
    collabResponsesSummary: collabSummary,
    capturedProjectionSessionIds: [...new Set(capturedProjectionSessionIds)],
    promptCalls,
    pageErrors,
    consoleErrors,
    resourceConsoleErrors,
    lightTheme,
    darkTheme,
    contrast: { lightRoot: lightContrastRoot, darkRoot: darkContrastRoot, darkNote: darkContrastNote },
    narrow,
    focusStyle,
    logs,
  }
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify(summary, null, 2))
  writeFileSync(resolve(outDir, 'e2e-collaboration09.log'), `${logs.join('\n')}\n`)
  log('ALL_OK', {
    assertions: assertions.length,
    screenshots: screenshots.length,
    syntheticProjection: true,
    promptCalls,
    expectedBad: expectedBad.length,
    summary: finalState.summary,
    contrast: summary.contrast,
    narrow: { docScroll: narrow.docScroll, rootScroll: narrow.rootScroll, rootClient: narrow.rootClient },
  })
  await browser.close()
  browser = null
  await service.close()
  closed = true
} catch (error) {
  const safeError = String(error?.stack || error).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]')
  log('E2E_FAILED', safeError)
  try {
    writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({ ok: false, error: safeError, assertionCount: assertions.length, assertions, screenshots, logs }, null, 2))
    writeFileSync(resolve(outDir, 'e2e-collaboration09.log'), `${logs.join('\n')}\n`)
  } catch { /* best effort */ }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
  let cleanupError = null
  for (let attempt = 0; attempt < 20 && existsSync(tempRoot); attempt += 1) {
    try {
      rmSync(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 })
      cleanupError = null
    } catch (error) {
      cleanupError = String(error?.message || error).slice(0, 300)
    }
    if (existsSync(tempRoot)) await new Promise((resolveWait) => setTimeout(resolveWait, 250))
  }
  log('TEMP_CLEANED', { removed: !existsSync(tempRoot), error: cleanupError })
  try { writeFileSync(resolve(outDir, 'e2e-collaboration09.log'), `${logs.join('\n')}\n`) } catch { /* best effort */ }
}
