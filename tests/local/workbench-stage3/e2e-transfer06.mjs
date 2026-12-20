/**
 * Stage 3 / step 06 real-browser E2E for the event-driven island `transfer`.
 *
 * Real: temporary dataRoot/HOME, real official DSH Web Host
 * (startWorkbenchService, port 0, bootstrapped once), real brand client bundle
 * (`plugins/workbench-brand/lib/client.js`), real stage3 template/adopt routes,
 * real first-version island (`Island`/`mountStage`) in headless Chrome.
 *
 * Synthetic test double (clearly not a real team/run/model):
 * - `/api/session/projections` is fulfilled by page.route with synthetic
 *   official Agent Teams tasks/members and per-child agentPreset values; the
 *   test mutates that synthetic official snapshot between the poll cycles.
 * - One deliberately injected projection RPC failure verifies that a failed
 *   refresh neither fabricates a transfer nor resets the owner baseline.
 * - `/api/subagents/prompt` is observed only; zero calls are expected.
 * No real model call, no credentials, no external network.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-transfer06.mjs
 */
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/transfer06')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const tempRoot = mkdtempSync(join(tmpdir(), 'no996-transfer06-'))
const dataRoot = join(tempRoot, 'data')
const tempHome = join(tempRoot, 'home')
mkdirSync(dataRoot, { recursive: true })
mkdirSync(tempHome, { recursive: true })

const logs = []
const assertions = []
const screenshots = []
const syntheticProjectionNote = 'SYNTHETIC /api/session/projections responses injected via page.route and mutated between real 4s poll cycles (official Host and first-version island are real, but no real Agent Teams team/model/run exists). No model prompts.'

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

const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: `e2e-transfer06-${randomBytes(12).toString('hex')}`,
  autoEnter: true,
  envForSpace: () => ({ HOME: tempHome, USERPROFILE: tempHome }),
  onEvent: (event) => {
    if (event?.type === 'error' || event?.type === 'bundle-failed') log('SERVICE_EVENT', event)
  },
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', {
  defaultSpaceId: service.defaultSpaceId,
  startupMs: Date.now() - startedAt,
  projection: syntheticProjectionNote,
})

let browser
let closed = false
try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  let page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  const badResponses = []
  const transferConsoleLogs = []
  const watchPage = (target, collectTransferLogs = true) => {
    target.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 800)))
    target.on('console', (message) => {
      const text = message.text()
      if (message.type() === 'error' && !/favicon\.ico/i.test(text)) consoleErrors.push(text.slice(0, 500))
      if (collectTransferLogs && text.includes('[no996-stage3] owner transfer observed')) transferConsoleLogs.push(text.slice(0, 800))
    })
    target.on('response', (response) => {
      const url = new URL(response.url())
      if (response.status() >= 400 && url.pathname !== '/favicon.ico') {
        badResponses.push({ method: response.request().method(), path: url.pathname, status: response.status() })
      }
    })
  }
  watchPage(page)

  const screenshot = async (name) => {
    const relative = `.verify/phase3/transfer06/${name}`
    await page.screenshot({ path: resolve(outDir, name) })
    screenshots.push(relative)
    log('SCREENSHOT', relative)
    return relative
  }

  // ---------- Synthetic official projection fixture ----------
  const childPresets = {
    'child-copy': 'no996-brand-copywriter',
    'child-reviewer': 'no996-brand-independent-reviewer',
    'child-extra': 'no996-unmapped-preset',
    'child-broken': null,
  }
  const world = {
    enabled: true,
    failRoot: false,
    members: [
      { id: 'child-copy', name: 'copywriter', label: '小文', mode: 'continuable' },
      { id: 'child-reviewer', name: 'reviewer', label: '小审', mode: 'continuable' },
      { id: 'child-extra', name: 'intern', label: '未映射成员', mode: 'continuable' },
      { id: 'child-broken', name: 'detached', label: '无预设投影', mode: 'continuable' },
    ],
    tasks: [
      {
        id: 'task-1', revision: 3, subject: '重写新品标题', description: '需引用品牌事实，不得夸大。',
        status: 'in_progress', ownerId: 'child-copy', ownerName: 'copywriter', blockedBy: [], writeScopes: ['copy.md'],
      },
      {
        id: 'task-2', revision: 1, subject: '核对卖点证据', description: '独立审核：标注来源与缺项。',
        status: 'pending', ownerId: null, ownerName: null, blockedBy: [], writeScopes: ['evidence.md'],
      },
      {
        id: 'task-3', revision: 2, subject: '独立审核首轮', description: '核对事实、一致性与版本。',
        status: 'in_progress', ownerId: 'child-reviewer', ownerName: 'reviewer', blockedBy: [], writeScopes: ['review.md'],
      },
    ],
  }
  const taskById = (id) => world.tasks.find((task) => task.id === id)
  function reassign(id, ownerId, ownerName, revision, extra = {}) {
    const task = taskById(id)
    task.ownerId = ownerId
    task.ownerName = ownerName
    task.revision = revision
    Object.assign(task, extra)
  }

  let rootProjectionRequests = 0
  let rootProjectionResponses = 0
  const projectionRequestLog = []
  const capturedProjectionSessionIds = []
  const handleProjectionRoute = async (route) => {
    const requestBody = route.request().postDataJSON()
    const sessionId = requestBody?.payload?.args?.request?.sessionId ?? null
    capturedProjectionSessionIds.push(sessionId)
    const fulfill = (result) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ type: 'server-response', rpcId: requestBody.rpcId, result }),
    })
    if (sessionId && Object.prototype.hasOwnProperty.call(childPresets, sessionId)) {
      const preset = childPresets[sessionId]
      await fulfill({ ok: true, value: preset ? { values: { agentPreset: preset } } : { values: {} } })
      return
    }
    rootProjectionRequests += 1
    const snapshot = JSON.parse(JSON.stringify({ tasks: world.tasks, members: world.members }))
    projectionRequestLog.push({
      n: rootProjectionRequests,
      at: new Date().toISOString(),
      fail: world.failRoot,
      ownerByTask: snapshot.tasks.map((task) => `${task.id}:${task.ownerId ?? 'null'}@rev${task.revision}`),
    })
    if (world.failRoot) {
      await fulfill({ ok: false, error: { code: 'INJECTED_REFRESH_FAILURE', message: '合成故障：本次投影刷新失败（不是真实模型/团队错误）' } })
      rootProjectionResponses += 1
      return
    }
    await fulfill({
      ok: true,
      value: {
        values: {
          agentTeam: { enabled: world.enabled, tasks: snapshot.tasks },
          subagentCatalog: snapshot.members,
        },
      },
    })
    rootProjectionResponses += 1
  }
  await page.route('**/api/session/projections', handleProjectionRoute)
  let promptCalls = 0
  await page.route('**/api/subagents/prompt', async (route) => {
    promptCalls += 1
    const requestBody = route.request().postDataJSON()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ type: 'server-response', rpcId: requestBody.rpcId, result: { ok: true, value: { messageId: 'unexpected-prompt-in-transfer-e2e' } } }),
    })
  })

  async function waitForNextProjectionPoll(settleMs = 650) {
    const target = rootProjectionRequests + 1
    const deadline = Date.now() + 15000
    while (rootProjectionRequests < target) {
      if (Date.now() > deadline) throw new Error(`timed out waiting for 4s projection poll (requests=${rootProjectionRequests}, target=${target})`)
      await page.waitForTimeout(40)
    }
    await page.waitForTimeout(settleMs)
    return rootProjectionRequests
  }

  async function readTransferUi() {
    return page.evaluate(() => {
      const rootEl = document.querySelector('[data-stage3-root]')
      const attr = (name) => rootEl?.getAttribute(name) ?? null
      const status = document.querySelector('[data-stage3-transfer-status]')
      const pendingNote = document.querySelector('[data-stage3-transfer-pending-note]')
      const selectedTab = document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')
      const probe = window.__transfer06
      return {
        pending: attr('data-stage3-transfer-pending'),
        pendingSeq: attr('data-stage3-transfer-pending-seq'),
        pendingFrom: attr('data-stage3-transfer-pending-from'),
        pendingTo: attr('data-stage3-transfer-pending-to'),
        pendingTask: attr('data-stage3-transfer-pending-task'),
        accepted: attr('data-stage3-transfer-accepted'),
        from: attr('data-stage3-transfer-from'),
        to: attr('data-stage3-transfer-to'),
        seq: attr('data-stage3-transfer-seq'),
        task: attr('data-stage3-transfer-task'),
        fromRole: attr('data-stage3-transfer-from-role'),
        toRole: attr('data-stage3-transfer-to-role'),
        statusText: status?.textContent ?? null,
        statusSeq: status?.getAttribute('data-stage3-transfer-status-seq') ?? null,
        statusRole: status?.getAttribute('role') ?? null,
        statusLive: status?.getAttribute('aria-live') ?? null,
        pendingNoteText: pendingNote?.textContent ?? null,
        pendingNoteRole: pendingNote?.getAttribute('role') ?? null,
        pendingNoteLive: pendingNote?.getAttribute('aria-live') ?? null,
        modeTab: selectedTab?.getAttribute('data-stage3-mode-tab') ?? null,
        hasIsland: Boolean(document.querySelector('[data-stage3-island]')),
        hasCanvas: Boolean(document.querySelector('[data-stage3-island] canvas')),
        hasFallback: Boolean(document.querySelector('[data-stage3-island-fallback]')),
        teamState: document.querySelector('[data-stage3-team-state]')?.getAttribute('data-stage3-team-state') ?? null,
        probe: probe ? JSON.parse(JSON.stringify({
          acceptedHistory: probe.acceptedHistory,
          acceptedRemoved: probe.acceptedRemoved,
          packetVisibleSince: probe.packetVisibleSince,
          packetVisibleSamples: probe.packetVisibleSamples,
          packetTransformCount: probe.packetTransforms.length,
        })) : null,
      }
    })
  }

  async function resetPacketProbe() {
    await page.evaluate(() => {
      const probe = window.__transfer06
      if (!probe) return
      probe.packetVisibleSince = false
      probe.packetVisibleSamples = 0
      probe.packetTransforms = []
    })
  }

  async function readGroupTask(id) {
    return page.evaluate((taskId) => {
      const row = document.querySelector(`[data-stage3-handoff-task="${taskId}"]`)
      return { exists: Boolean(row), text: row?.textContent ?? '' }
    }, id)
  }

  async function readHandoffOrder() {
    return page.evaluate(() => [...document.querySelectorAll('[data-stage3-handoff-task]')].map((el) => el.getAttribute('data-stage3-handoff-task')))
  }

  // ---------- 1) Boot, adopt brand-delivery, record an initial baseline ----------
  const t0 = Date.now()
  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 30000 })
  await page.waitForSelector('[data-stage3-task-id="task-1"]', { timeout: 20000 })
  const originA = new URL(page.url()).origin
  log('BOOT', { originA, title: await page.title(), startupMs: Date.now() - startedAt })

  await page.evaluate(() => {
    const probe = {
      acceptedHistory: [],
      acceptedRemoved: 0,
      sawAccepted: false,
      lastSeenAcceptedSeq: null,
      packetVisibleSince: false,
      packetVisibleSamples: 0,
      packetTransforms: [],
    }
    window.__transfer06 = probe
    const snapshotRoot = () => {
      const rootEl = document.querySelector('[data-stage3-root]')
      const accepted = rootEl?.getAttribute('data-stage3-transfer-accepted') === 'true'
      const seq = rootEl?.getAttribute('data-stage3-transfer-seq') ?? null
      if (accepted && seq) {
        probe.sawAccepted = true
        if (seq !== probe.lastSeenAcceptedSeq) {
          probe.lastSeenAcceptedSeq = seq
          probe.acceptedHistory.push({
            seq,
            from: rootEl.getAttribute('data-stage3-transfer-from'),
            to: rootEl.getAttribute('data-stage3-transfer-to'),
            task: rootEl.getAttribute('data-stage3-transfer-task'),
            roleFrom: rootEl.getAttribute('data-stage3-transfer-from-role'),
            roleTo: rootEl.getAttribute('data-stage3-transfer-to-role'),
            at: performance.now(),
          })
        }
      } else if (probe.sawAccepted) {
        probe.acceptedRemoved += 1
        probe.sawAccepted = false
        probe.lastSeenAcceptedSeq = null
      }
    }
    const observer = new MutationObserver(snapshotRoot)
    observer.observe(document.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        'data-stage3-transfer-accepted', 'data-stage3-transfer-seq', 'data-stage3-transfer-from',
        'data-stage3-transfer-to', 'data-stage3-transfer-task', 'data-stage3-transfer-from-role',
        'data-stage3-transfer-to-role',
      ],
      childList: true,
    })
    // Test-side sampler only: proves the original island envelope element was
    // actually moved by the ported stage animation (not a product timer).
    setInterval(() => {
      const packet = document.querySelector('.home-island__letter')
      if (packet && packet.hidden === false) {
        probe.packetVisibleSince = true
        probe.packetVisibleSamples += 1
        const transform = packet.style.transform || ''
        if (transform && probe.packetTransforms[probe.packetTransforms.length - 1] !== transform) probe.packetTransforms.push(transform)
      }
    }, 25)
  })

  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-template-card="brand-delivery"]', { timeout: 10000 })
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 10000 })
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 15000 })
  const adopted = await page.evaluate(async () => (await (await fetch('/local/v1/stage3/state')).json()))
  check('brand-delivery template is adopted through the real stage3 route',
    adopted.adoptedTemplateId === 'brand-delivery' && adopted.presetIds?.length === 7,
    JSON.stringify({ adopted: adopted.adoptedTemplateId, presets: adopted.presetIds?.length }))

  // First successful projection under brand-delivery = initial baseline.
  await waitForNextProjectionPoll(900)
  await page.waitForFunction(() => document.querySelector('[data-stage3-task-id="task-1"]')?.textContent?.includes('负责人：copywriter'), null, { timeout: 5000 })
  const initialUi = await readTransferUi()
  check('initial projection shows task-1 owned by copywriter and emits no pending/accepted transfer',
    initialUi.pending === null && initialUi.accepted === null && initialUi.probe?.acceptedHistory.length === 0
    && transferConsoleLogs.length === 0
    && capturedProjectionSessionIds.includes('child-copy') && capturedProjectionSessionIds.includes('child-reviewer'),
    JSON.stringify({ initialUi, captured: [...new Set(capturedProjectionSessionIds)], projection: syntheticProjectionNote }))

  await waitForNextProjectionPoll(900)
  const unchangedUi = await readTransferUi()
  check('unchanged official projection refresh emits no transfer',
    unchangedUi.pending === null && unchangedUi.accepted === null && unchangedUi.probe?.acceptedHistory.length === 0 && transferConsoleLogs.length === 0,
    JSON.stringify({ unchangedUi }))

  // ---------- 2) Real owner change while in plane view: pending, not accepted ----------
  reassign('task-1', 'child-reviewer', 'reviewer', 4)
  await waitForNextProjectionPoll(350)
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-pending="true"]', { timeout: 5000 })
  const pending1 = await readTransferUi()
  check('owner change copywriter->independent-reviewer emits pending transfer seq 1 with member ids and task id',
    pending1.pending === 'true' && pending1.pendingSeq === '1' && pending1.pendingFrom === 'child-copy'
    && pending1.pendingTo === 'child-reviewer' && pending1.pendingTask === 'task-1',
    JSON.stringify(pending1))
  check('detected transfer is NOT marked accepted and has no accepted from/to/seq before entering 3D',
    pending1.accepted === null && pending1.from === null && pending1.to === null && pending1.seq === null
    && pending1.statusText === null && pending1.probe?.acceptedHistory.length === 0
    && pending1.modeTab === 'plane' && !pending1.hasIsland,
    JSON.stringify({ pending: pending1 }))
  check('pending note is a polite live status naming both template role names and says it is not yet shown',
    pending1.pendingNoteRole === 'status' && pending1.pendingNoteLive === 'polite'
    && typeof pending1.pendingNoteText === 'string'
    && pending1.pendingNoteText.includes('文案岗') && pending1.pendingNoteText.includes('独立审核岗')
    && pending1.pendingNoteText.includes('→') && pending1.pendingNoteText.includes('尚未'),
    JSON.stringify({ note: pending1.pendingNoteText }))
  await screenshot('00-plane-pending-seq1.png')

  await waitForNextProjectionPoll(900)
  const pendingHeld = await readTransferUi()
  check('next unchanged refresh keeps the same pending seq 1 without consuming it or emitting again in plane view',
    pendingHeld.pending === 'true' && pendingHeld.pendingSeq === '1' && pendingHeld.accepted === null
    && pendingHeld.probe?.acceptedHistory.length === 0 && transferConsoleLogs.length === 1,
    JSON.stringify({ pendingHeld, transferConsoleLogs }))

  // ---------- 3) Enter 3D: Island accepts seq 1 and drives the original envelope ----------
  await resetPacketProbe()
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island]', { timeout: 10000 })
  await page.waitForFunction(() => {
    const rootEl = document.querySelector('[data-stage3-root]')
    return rootEl?.getAttribute('data-stage3-transfer-accepted') === 'true' && rootEl?.getAttribute('data-stage3-transfer-seq') === '1'
  }, null, { timeout: 10000 })
  const accepted1 = await readTransferUi()
  check('entering 3D makes the island accept seq 1 with exact from/to/task/seq and role attributes',
    accepted1.accepted === 'true' && accepted1.from === 'child-copy' && accepted1.to === 'child-reviewer'
    && accepted1.seq === '1' && accepted1.task === 'task-1'
    && accepted1.fromRole === 'copywriter' && accepted1.toRole === 'independent-reviewer'
    && accepted1.pending === null && accepted1.pendingSeq === null && accepted1.modeTab === 'island',
    JSON.stringify(accepted1))
  check('accepted aria-live status uses template role names (not member labels) and is marked accepted only now',
    accepted1.statusRole === 'status' && accepted1.statusLive === 'polite' && accepted1.statusSeq === '1'
    && accepted1.statusText === '已观测任务交接：文案岗 → 独立审核岗',
    JSON.stringify({ statusText: accepted1.statusText, role: accepted1.statusRole, live: accepted1.statusLive }))
  check('real WebGL island canvas is mounted when accepted (not the fallback list)',
    accepted1.hasIsland === true && accepted1.hasCanvas === true && accepted1.hasFallback === false,
    JSON.stringify({ hasIsland: accepted1.hasIsland, hasCanvas: accepted1.hasCanvas, hasFallback: accepted1.hasFallback }))
  check('accepted history and detection logs each record exactly one event for seq 1',
    accepted1.probe?.acceptedHistory.length === 1 && accepted1.probe.acceptedHistory[0].seq === '1'
    && accepted1.probe.acceptedHistory[0].from === 'child-copy' && accepted1.probe.acceptedHistory[0].to === 'child-reviewer'
    && transferConsoleLogs.length === 1 && transferConsoleLogs[0].includes('"seq":1') && transferConsoleLogs[0].includes('"taskId":"task-1"'),
    JSON.stringify({ history: accepted1.probe?.acceptedHistory, transferConsoleLogs }))

  await page.waitForFunction(() => window.__transfer06?.packetVisibleSince === true, null, { timeout: 5000 })
  await page.waitForTimeout(260)
  await screenshot('01-transfer-envelope-island.png')
  const animating = await readTransferUi()
  await page.waitForTimeout(1500)
  await screenshot('02-transfer-accepted-island.png')
  check('original island envelope (.home-island__letter) actually moved for the accepted transfer',
    animating.probe?.packetVisibleSince === true && animating.probe.packetVisibleSamples >= 3
    && animating.probe.packetTransformCount >= 2,
    JSON.stringify({ packetVisibleSince: animating.probe?.packetVisibleSince, samples: animating.probe?.packetVisibleSamples, uniqueTransforms: animating.probe?.packetTransformCount }))

  // ---------- 4) Leave/return + role reselection: no replay, no new seq ----------
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForSelector('[data-stage3-mode="plane"]', { timeout: 5000 })
  const leftIsland = await readTransferUi()
  check('leaving 3D keeps accepted seq 1 and does not create a pending event',
    leftIsland.accepted === 'true' && leftIsland.seq === '1' && leftIsland.from === 'child-copy' && leftIsland.to === 'child-reviewer'
    && leftIsland.pending === null && leftIsland.probe?.acceptedHistory.length === 1 && !leftIsland.hasIsland,
    JSON.stringify(leftIsland))

  const selectedBefore = await page.evaluate(() => document.querySelector('[data-stage3-detail] h2')?.textContent ?? '')
  await page.locator('[data-stage3-role-node="copywriter"] .no996-s3-node__main').click()
  await page.locator('[data-stage3-role-node="content-supervisor"] .no996-s3-node__main').click()
  await page.waitForTimeout(250)
  const selectedAfter = await page.evaluate(() => document.querySelector('[data-stage3-detail] h2')?.textContent ?? '')
  const afterReselect = await readTransferUi()
  check('selecting a different role in plane view does not emit or consume a transfer',
    selectedBefore !== selectedAfter && selectedAfter === '内容主管'
    && afterReselect.accepted === 'true' && afterReselect.seq === '1' && afterReselect.pending === null
    && afterReselect.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify({ selectedBefore, selectedAfter, afterReselect }))

  await resetPacketProbe()
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island] canvas', { timeout: 10000 })
  await page.waitForTimeout(2100)
  const returned = await readTransferUi()
  check('re-entering 3D does not replay the envelope or re-accept the same seq (accepted is not reset)',
    returned.accepted === 'true' && returned.seq === '1' && returned.pending === null
    && returned.probe?.acceptedHistory.length === 1 && returned.probe.acceptedRemoved === 0
    && returned.probe.packetVisibleSince === false && transferConsoleLogs.length === 1,
    JSON.stringify({ returned, transferConsoleLogs }))
  await screenshot('03-return-island-no-replay.png')

  // ---------- 5) Same-owner revision/subject and task reorder: no transfer ----------
  reassign('task-1', 'child-reviewer', 'reviewer', 5, { subject: '重写新品标题（修订）' })
  await waitForNextProjectionPoll(650)
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-handoff-task="task-1"]', { timeout: 8000 })
  await page.waitForFunction(() => document.querySelector('[data-stage3-handoff-task="task-1"]')?.textContent?.includes('rev 5'), null, { timeout: 5000 })
  const revUi = await readTransferUi()
  const revTask = await readGroupTask('task-1')
  check('same-owner revision/subject change emits no transfer while the projection really updated',
    revTask.text.includes('负责人：reviewer') && revTask.text.includes('修订 rev 5') && revTask.text.includes('重写新品标题（修订）')
    && revUi.accepted === 'true' && revUi.seq === '1' && revUi.pending === null
    && revUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify({ revTask, revUi }))

  world.tasks.reverse()
  await waitForNextProjectionPoll(650)
  const reorderedUi = await readTransferUi()
  const handoffOrder = await readHandoffOrder()
  check('task-list reorder emits no transfer and the group handoff list follows the projection order',
    handoffOrder.join(',') === 'task-3,task-2,task-1'
    && reorderedUi.accepted === 'true' && reorderedUi.seq === '1' && reorderedUi.pending === null
    && reorderedUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify({ handoffOrder, reorderedUi }))

  // ---------- 6) none -> owner and owner -> none: no transfer ----------
  reassign('task-2', 'child-reviewer', 'reviewer', 2)
  await waitForNextProjectionPoll(300)
  await page.waitForFunction(() => {
    const row = document.querySelector('[data-stage3-handoff-task="task-2"]')
    return row?.textContent?.includes('负责人：reviewer') && row?.textContent?.includes('rev 2')
  }, null, { timeout: 5000 })
  const assignedUi = await readTransferUi()
  check('owner none->independent-reviewer emits no transfer (task really shows reviewer/rev 2)',
    assignedUi.pending === null && assignedUi.accepted === 'true' && assignedUi.seq === '1'
    && assignedUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify(assignedUi))

  reassign('task-2', null, null, 3)
  await waitForNextProjectionPoll(300)
  await page.waitForFunction(() => {
    const row = document.querySelector('[data-stage3-handoff-task="task-2"]')
    return row?.textContent?.includes('负责人：未认领') && row?.textContent?.includes('rev 3')
  }, null, { timeout: 5000 })
  const unassignedUi = await readTransferUi()
  check('owner independent-reviewer->none emits no transfer (task really shows unclaimed/rev 3)',
    unassignedUi.pending === null && unassignedUi.accepted === 'true' && unassignedUi.seq === '1'
    && unassignedUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify(unassignedUi))

  // ---------- 7) Unmapped members / missing agentPreset: no transfer ----------
  reassign('task-1', 'child-extra', 'intern', 6)
  await waitForNextProjectionPoll(300)
  await page.waitForFunction(() => document.querySelector('[data-stage3-handoff-task="task-1"]')?.textContent?.includes('负责人：intern'), null, { timeout: 5000 })
  const unmappedUi = await readTransferUi()
  check('owner change to a member whose preset matches no template role emits no transfer',
    unmappedUi.pending === null && unmappedUi.accepted === 'true' && unmappedUi.seq === '1'
    && unmappedUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify(unmappedUi))

  reassign('task-1', 'child-broken', 'detached', 7)
  await waitForNextProjectionPoll(300)
  await page.waitForFunction(() => document.querySelector('[data-stage3-handoff-task="task-1"]')?.textContent?.includes('负责人：detached'), null, { timeout: 5000 })
  const brokenUi = await readTransferUi()
  check('owner change to a member whose child projection has no agentPreset emits no transfer',
    brokenUi.pending === null && brokenUi.accepted === 'true' && brokenUi.seq === '1'
    && brokenUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify(brokenUi))

  reassign('task-1', 'child-copy', 'copywriter', 8)
  await waitForNextProjectionPoll(300)
  await page.waitForFunction(() => {
    const row = document.querySelector('[data-stage3-handoff-task="task-1"]')
    return row?.textContent?.includes('负责人：copywriter') && row?.textContent?.includes('rev 8')
  }, null, { timeout: 5000 })
  const fromUnmappedUi = await readTransferUi()
  check('owner change from an unmapped member to a mapped one emits no transfer',
    fromUnmappedUi.pending === null && fromUnmappedUi.accepted === 'true' && fromUnmappedUi.seq === '1'
    && fromUnmappedUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1,
    JSON.stringify(fromUnmappedUi))

  // ---------- 8) Failed refresh: no fabrication, baseline kept, recovery emits seq 2 ----------
  world.failRoot = true
  reassign('task-1', 'child-reviewer', 'reviewer', 9)
  await waitForNextProjectionPoll(300)
  await page.waitForSelector('[data-stage3-team-state="error"]', { timeout: 8000 })
  const failedUi = await readTransferUi()
  const errorLine = await page.evaluate(() => document.querySelector('[data-stage3-team-state]')?.textContent ?? '')
  check('failed projection refresh shows the error state and neither fabricates a transfer nor resets the baseline',
    failedUi.pending === null && failedUi.accepted === 'true' && failedUi.seq === '1'
    && failedUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 1
    && errorLine.includes('读取原生团队投影失败') && errorLine.includes('合成故障：本次投影刷新失败'),
    JSON.stringify({ failedUi, errorLine: errorLine.slice(0, 300) }))

  world.failRoot = false
  await waitForNextProjectionPoll(350)
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-pending="true"][data-stage3-transfer-pending-seq="2"]', { timeout: 5000 })
  const recoveredUi = await readTransferUi()
  check('after the refresh recovers, the real owner change since the last good snapshot emits pending seq 2 exactly once',
    recoveredUi.pending === 'true' && recoveredUi.pendingSeq === '2' && recoveredUi.pendingFrom === 'child-copy'
    && recoveredUi.pendingTo === 'child-reviewer' && recoveredUi.pendingTask === 'task-1'
    && recoveredUi.accepted === 'true' && recoveredUi.seq === '1'
    && recoveredUi.probe?.acceptedHistory.length === 1 && transferConsoleLogs.length === 2
    && transferConsoleLogs[1].includes('"seq":2') && transferConsoleLogs[1].includes('"taskId":"task-1"'),
    JSON.stringify({ recoveredUi, transferConsoleLogs }))

  await resetPacketProbe()
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island] canvas', { timeout: 10000 })
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-accepted="true"][data-stage3-transfer-seq="2"]', { timeout: 10000 })
  await page.waitForFunction(() => window.__transfer06?.packetVisibleSince === true, null, { timeout: 5000 })
  await page.waitForTimeout(260)
  await screenshot('04-second-transfer-seq2-island.png')
  await page.waitForTimeout(1400)
  const accepted2 = await readTransferUi()
  check('entering 3D accepts seq 2 monotonically, updates the status and replays the original envelope for the new seq',
    accepted2.accepted === 'true' && accepted2.seq === '2' && accepted2.from === 'child-copy' && accepted2.to === 'child-reviewer'
    && accepted2.task === 'task-1' && accepted2.pending === null
    && accepted2.statusText === '已观测任务交接：文案岗 → 独立审核岗' && accepted2.statusSeq === '2'
    && accepted2.probe?.acceptedHistory.length === 2 && accepted2.probe.acceptedHistory[1].seq === '2'
    && accepted2.probe.packetVisibleSince === true && accepted2.probe.packetTransformCount >= 2
    && accepted2.probe.acceptedRemoved === 0,
    JSON.stringify({ accepted2 }))

  // ---------- 9) Two simultaneous owner changes: deterministic lowest taskId, seq 3 ----------
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-handoff-task]', { timeout: 8000 })
  const beforeMulti = await readTransferUi()
  reassign('task-1', 'child-copy', 'copywriter', 10)
  reassign('task-3', 'child-copy', 'copywriter', 3)
  world.tasks.reverse() // [task-3, task-2, task-1]; order must not decide the winner
  await waitForNextProjectionPoll(350)
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-pending="true"][data-stage3-transfer-pending-seq="3"]', { timeout: 5000 })
  const multiPending = await readTransferUi()
  check('two owner changes in one snapshot emit one transfer for the lowest taskId (task-1) with seq 3',
    beforeMulti.accepted === 'true' && beforeMulti.seq === '2'
    && multiPending.pending === 'true' && multiPending.pendingSeq === '3' && multiPending.pendingTask === 'task-1'
    && multiPending.pendingFrom === 'child-reviewer' && multiPending.pendingTo === 'child-copy'
    && multiPending.accepted === 'true' && multiPending.seq === '2'
    && multiPending.probe?.acceptedHistory.length === 2 && transferConsoleLogs.length === 3
    && transferConsoleLogs[2].includes('"seq":3') && transferConsoleLogs[2].includes('"taskId":"task-1"'),
    JSON.stringify({ multiPending, transferConsoleLogs }))

  await resetPacketProbe()
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island] canvas', { timeout: 10000 })
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-accepted="true"][data-stage3-transfer-seq="3"]', { timeout: 10000 })
  await page.waitForFunction(() => window.__transfer06?.packetVisibleSince === true, null, { timeout: 5000 })
  await page.waitForTimeout(260)
  await screenshot('05-multitask-seq3-island.png')
  await page.waitForTimeout(1400)
  const accepted3 = await readTransferUi()
  check('entering 3D accepts the multi-task transfer seq 3 with independent-reviewer -> copywriter role names and animation',
    accepted3.accepted === 'true' && accepted3.seq === '3' && accepted3.task === 'task-1'
    && accepted3.from === 'child-reviewer' && accepted3.to === 'child-copy'
    && accepted3.fromRole === 'independent-reviewer' && accepted3.toRole === 'copywriter'
    && accepted3.statusText === '已观测任务交接：独立审核岗 → 文案岗' && accepted3.pending === null
    && accepted3.probe?.acceptedHistory.length === 3 && accepted3.probe.acceptedHistory[2].seq === '3'
    && accepted3.probe.packetVisibleSince === true && accepted3.probe.packetTransformCount >= 2,
    JSON.stringify({ accepted3 }))

  // ---------- 10) Live owner change while already in 3D: accepted once with seq 4 ----------
  await resetPacketProbe()
  reassign('task-3', 'child-reviewer', 'reviewer', 4)
  await waitForNextProjectionPoll(350)
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-accepted="true"][data-stage3-transfer-seq="4"]', { timeout: 6000 })
  await page.waitForFunction(() => window.__transfer06?.packetVisibleSince === true, null, { timeout: 5000 })
  await page.waitForTimeout(260)
  await screenshot('06-live-transfer-seq4-island.png')
  await page.waitForTimeout(1400)
  const liveAccepted = await readTransferUi()
  check('owner change observed while already in 3D is accepted once as seq 4 with a new envelope',
    liveAccepted.accepted === 'true' && liveAccepted.seq === '4' && liveAccepted.task === 'task-3'
    && liveAccepted.from === 'child-copy' && liveAccepted.to === 'child-reviewer'
    && liveAccepted.fromRole === 'copywriter' && liveAccepted.toRole === 'independent-reviewer'
    && liveAccepted.statusText === '已观测任务交接：文案岗 → 独立审核岗' && liveAccepted.pending === null
    && liveAccepted.probe?.acceptedHistory.length === 4 && liveAccepted.probe.acceptedHistory[3].seq === '4'
    && liveAccepted.probe.packetVisibleSince === true && liveAccepted.probe.packetTransformCount >= 2
    && liveAccepted.probe.acceptedRemoved === 0 && transferConsoleLogs.length === 4,
    JSON.stringify({ liveAccepted, transferConsoleLogs }))

  await waitForNextProjectionPoll(900)
  const settledUi = await readTransferUi()
  check('subsequent unchanged refreshes keep accepted seq 4 and emit no further transfer',
    settledUi.accepted === 'true' && settledUi.seq === '4' && settledUi.pending === null
    && settledUi.probe?.acceptedHistory.length === 4 && transferConsoleLogs.length === 4,
    JSON.stringify(settledUi))

  // ---------- 11) Preview-template switch clears pending/accepted and resets the baseline ----------
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForSelector('[data-stage3-mode="plane"]', { timeout: 5000 })
  reassign('task-1', 'child-reviewer', 'reviewer', 11)
  await waitForNextProjectionPoll(350)
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-pending="true"][data-stage3-transfer-pending-seq="5"]', { timeout: 5000 })
  const beforeTemplate = await readTransferUi()
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-template-card="ecommerce-launch"]', { timeout: 8000 })
  await page.locator('[data-stage3-template-card="ecommerce-launch"]').click()
  await page.waitForFunction(() => !document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 8000 })
  await page.waitForTimeout(250)
  const otherTemplate = await readTransferUi()
  check('switching the preview template clears the old pending event and accepted status instead of leaking them',
    beforeTemplate.pending === 'true' && beforeTemplate.pendingSeq === '5' && beforeTemplate.accepted === 'true' && beforeTemplate.seq === '4'
    && otherTemplate.pending === null && otherTemplate.accepted === null
    && otherTemplate.probe?.acceptedHistory.length === 4 && transferConsoleLogs.length === 5,
    JSON.stringify({ beforeTemplate, otherTemplate, transferConsoleLogs }))

  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-template-card="brand-delivery"]', { timeout: 8000 })
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 8000 })
  await waitForNextProjectionPoll(900)
  const backToBrand = await readTransferUi()
  check('first refresh after returning to the template is only a new baseline (no cross-template false transfer)',
    backToBrand.pending === null && backToBrand.accepted === null
    && backToBrand.probe?.acceptedHistory.length === 4 && transferConsoleLogs.length === 5,
    JSON.stringify({ backToBrand, transferConsoleLogs }))
  const finalProbe = await readTransferUi()

  // ---------- 12) Forced no-WebGL page: fallback list must never accept a pending event ----------
  await page.close()
  page = await context.newPage()
  watchPage(page, false)
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function patchedGetContext(type, ...rest) {
      if (String(type).startsWith('webgl')) return null
      return original.call(this, type, ...rest)
    }
  })
  await page.route('**/api/session/projections', handleProjectionRoute)
  await page.goto(originA + '/', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'), null, { timeout: 30000 })
  await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 30000 })
  // One full poll after the adopted template/projection state settled = fresh baseline.
  await waitForNextProjectionPoll(900)
  const fallbackInitial = await readTransferUi()
  check('fresh page with forced no-WebGL boots adopted brand-delivery with a clean transfer baseline',
    fallbackInitial.pending === null && fallbackInitial.accepted === null && fallbackInitial.teamState === 'enabled',
    JSON.stringify({ fallbackInitial }))

  reassign('task-1', 'child-copy', 'copywriter', 12)
  await waitForNextProjectionPoll(350)
  await page.waitForSelector('[data-stage3-root][data-stage3-transfer-pending="true"][data-stage3-transfer-pending-seq="1"]', { timeout: 5000 })
  const fallbackPending = await readTransferUi()
  check('fresh page detects the real owner change as pending seq 1 with member ids (per-page monotonic sequence)',
    fallbackPending.pending === 'true' && fallbackPending.pendingSeq === '1' && fallbackPending.pendingTask === 'task-1'
    && fallbackPending.pendingFrom === 'child-reviewer' && fallbackPending.pendingTo === 'child-copy'
    && fallbackPending.accepted === null && fallbackPending.teamState === 'enabled',
    JSON.stringify({ fallbackPending }))

  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island-fallback]', { timeout: 10000 })
  await page.waitForTimeout(1900)
  const fallbackFinal = await readTransferUi()
  const fallbackSeatCount = await page.locator('[data-stage3-island-seat]').count()
  await screenshot('07-fallback-pending-not-accepted.png')
  check('forced no-WebGL fallback renders seven seats and leaves the pending transfer unaccepted (never claims playback)',
    fallbackFinal.hasFallback === true && fallbackFinal.hasCanvas === false && fallbackSeatCount === 7
    && fallbackFinal.pending === 'true' && fallbackFinal.pendingSeq === '1'
    && fallbackFinal.accepted === null && fallbackFinal.from === null && fallbackFinal.to === null
    && fallbackFinal.seq === null && fallbackFinal.statusText === null
    && typeof fallbackFinal.pendingNoteText === 'string' && fallbackFinal.pendingNoteText.includes('尚未'),
    JSON.stringify({ fallbackFinal, fallbackSeatCount }))

  // ---------- 13) Hygiene ----------
  check('no page errors during the whole real-browser flow', pageErrors.length === 0, JSON.stringify(pageErrors).slice(0, 1200))
  check('no console errors (favicon excluded)', consoleErrors.length === 0, JSON.stringify(consoleErrors).slice(0, 1200))
  check('no HTTP error responses occurred (the injected refresh failure used the official RPC error envelope)', badResponses.length === 0, JSON.stringify(badResponses))
  check('no model prompts were sent during the transfer flow', promptCalls === 0, `promptCalls=${promptCalls}`)
  check('detection log contains exactly five observed owner transfers with monotonic seq 1..5',
    transferConsoleLogs.length === 5
    && transferConsoleLogs.map((line) => JSON.parse(line.slice(line.indexOf('{'))).seq).join(',') === '1,2,3,4,5',
    JSON.stringify(transferConsoleLogs))

  const summary = {
    ok: true,
    syntheticProjectionNote,
    startedAt,
    originA,
    assertionCount: assertions.length,
    assertions,
    screenshots,
    projectionRequestLog,
    rootProjectionRequests,
    rootProjectionResponses,
    capturedProjectionSessionIds: [...new Set(capturedProjectionSessionIds)],
    transferConsoleLogs,
    finalUiWithoutProbe: { ...finalProbe, probe: undefined },
    finalProbe: finalProbe.probe,
    promptCalls,
    pageErrors,
    consoleErrors,
    badResponses,
    logs,
  }
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify(summary, null, 2))
  writeFileSync(resolve(outDir, 'e2e-transfer06.log'), `${logs.join('\n')}\n`)
  log('ALL_OK', {
    assertions: assertions.length,
    screenshots: screenshots.length,
    syntheticProjection: true,
    promptCalls,
    rootProjectionRequests,
    transferConsoleLogs: transferConsoleLogs.length,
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
    writeFileSync(resolve(outDir, 'e2e-transfer06.log'), `${logs.join('\n')}\n`)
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
  try { writeFileSync(resolve(outDir, 'e2e-transfer06.log'), `${logs.join('\n')}\n`) } catch { /* best effort */ }
}
