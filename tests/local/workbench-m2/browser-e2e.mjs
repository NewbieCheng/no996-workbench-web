/**
 * M2 QA · real-browser (headless Chrome via playwright-core) E2E for the
 * official DSH Web Client + Host bundles no996-workbench-memory and
 * no996-workbench-knowledge, with the offline QA probe fake model.
 *
 * No real model, no network, no real user profile/data. The conversation is
 * driven through the REAL native composer (model picked from the native model
 * menu -> fake provider `no996-probe`), then verified through:
 *  - input-area toggle [data-workbench-memory-toggle] (conversation.input.right)
 *  - native session right rail MemorySummary real evidence + pause button
 *  - pause/resume round trip synced between both controls and Host overview
 *  - main panel traces tab: native turns, carried chain, settings save
 * Raw probe captures, screenshots and summary.json go to .verify/m2-qa/.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2/browser-e2e.mjs
 */
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import {
  Checks,
  archiveEvidence,
  cleanupRunRoot,
  createRunRoot,
  installPlugins,
  knowledgePluginDir,
  launchHost,
  memoryPluginDir,
  readAutoState,
  readEvents,
  sleep,
  waitFor,
  writeControl,
} from './harness.mjs'

const chromeExecutable = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PROMPT_TEXT = '主图背景和产品位置有什么要求？请遵循主图风格规则。'
const REPLY_TEXT = '已按记忆与知识库资料处理主图规范。'
const RULE_TITLE = '主图风格规则'
const DOC_REL = '06-知识与方法论/主图规范.md'
const DOC_BODY = '主图规范：主图使用深色背景，产品居中。'

function redact(text) {
  return String(text ?? '')
    .replace(/(token=)[^&#\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/https?:\/\/[^\s"'<>]+/g, (value) => {
      try {
        const url = new URL(value)
        return `${url.protocol}//${url.host}/[REDACTED]`
      } catch {
        return '[URL]'
      }
    })
}

async function attr(locator, name) {
  try {
    return await locator.getAttribute(name)
  } catch {
    return null
  }
}

async function textOf(locator) {
  try {
    return (await locator.innerText()).replace(/\s+/g, ' ').trim()
  } catch {
    return ''
  }
}

async function hoverTooltip(page, locator) {
  await page.mouse.move(4, 4)
  await sleep(80)
  try {
    await locator.hover({ timeout: 5000 })
  } catch (err) {
    const dialogs = await page.locator('[role="dialog"]:visible').allInnerTexts().catch(() => [])
    throw new Error(`hover blocked by dialog=${JSON.stringify(dialogs)}: ${String(err?.message ?? err).slice(0, 300)}`)
  }
  const tip = page.locator('[role="tooltip"]:visible').last()
  await tip.waitFor({ state: 'visible', timeout: 4000 })
  const text = (await tip.innerText()).replace(/\s+/g, ' ').trim()
  await page.mouse.move(4, 4)
  await sleep(200)
  return text
}

const dirs = await createRunRoot('browser-e2e')
const checks = new Checks('browser-e2e', dirs.outputDir)
let ctxHost = null
let browser = null
let fatal = null
const pageErrors = []
const consoleErrors = []
const logLines = []
const log = (line) => logLines.push(`${new Date().toISOString()} ${line}`)

try {
  if (!existsSync(chromeExecutable)) throw new Error(`Chrome executable not found: ${chromeExecutable} (set CHROME_PATH)`)
  const profile = await installPlugins(dirs, [memoryPluginDir, knowledgePluginDir])
  const bundles = profile.dsh?.profile?.bundles ?? []
  checks.check('browser profile bundles include memory + knowledge', bundles.includes('no996-workbench-memory') && bundles.includes('no996-workbench-knowledge'), { bundles })

  ctxHost = await launchHost(dirs, { generation: 1 })
  await writeControl(ctxHost.probeOut, {
    sessionId: null,
    contexts: [],
    reply: REPLY_TEXT,
    holdMs: 1500,
    auxText: 'M2 浏览器实测会话',
  })

  // ---- seed real formal memory + knowledge docs over official authenticated routes ----
  const seed = await ctxHost.memory('/brain/document/save', {
    method: 'POST',
    body: {
      type: 'preference',
      title: RULE_TITLE,
      body: '主图使用浅色背景，产品居中，不添加大段促销文字。',
      scope: 'workspace',
      privacy: 'internal',
      tags: ['主图', '视觉', '风格规则'],
      revisionNote: 'browser e2e seed',
    },
  })
  checks.equal('seed MyBrain rule through Host route 200', seed.status, 200)
  const preview = await ctxHost.knowledge('/bootstrap/preview', { method: 'POST', body: { dataRoot: dirs.knowledgeRoot } })
  checks.equal('knowledge bootstrap preview 200', preview.status, 200)
  const confirm = await ctxHost.knowledge('/bootstrap/confirm', {
    method: 'POST',
    body: { dataRoot: dirs.knowledgeRoot, subdirs: (preview.json?.dirs ?? []).map((d) => d.name) },
  })
  checks.equal('knowledge bootstrap confirm 200', confirm.status, 200)
  const docRes = await ctxHost.knowledge('/document/create', {
    method: 'POST',
    body: { dir: '06-知识与方法论', name: '主图规范', content: `# 主图规范\n\n${DOC_BODY}\n` },
  })
  checks.equal('seed knowledge doc 200', docRes.status, 200)
  await ctxHost.knowledge('/sync', { method: 'POST', body: {} })
  const ovSeed = (await ctxHost.memory('/auto/overview')).json
  checks.equal('overview knowledgeAvailable true', ovSeed?.knowledgeAvailable, true)
  checks.equal('overview nativeTurnInjection true', ovSeed?.nativeTurnInjection, true)

  // ---- real browser ---------------------------------------------------------
  browser = await chromium.launch({ executablePath: chromeExecutable, headless: true, args: ['--no-sandbox'] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 400)))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 400))
  })
  page.on('dialog', (dialog) => { void dialog.accept().catch(() => {}) })
  const screenshot = async (name) => {
    try {
      await page.screenshot({ path: join(dirs.outputDir, name) })
    } catch (error) {
      log(`screenshot ${name} failed: ${String(error)}`)
    }
  }

  await page.goto(ctxHost.host.loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  log('login page loaded')
  // Let the official client finish booting (plugins, session list, preview
  // notice), then dismiss the first-run preview notice if it is shown.
  // While that notice is open the rest of the document is inert.
  await sleep(8000)
  let dismissedNotice = false
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const notice = page.getByRole('button', { name: '继续', exact: true }).first()
    if (await notice.isVisible().catch(() => false)) {
      await notice.click()
      dismissedNotice = true
      await sleep(900)
    } else {
      break
    }
  }
  log(dismissedNotice ? 'dismissed preview notice' : 'no preview notice shown')

  // ---- 1. Composer input-area Memory toggle is REALLY mounted ---------------
  const toggle = page.locator('[data-workbench-memory-toggle]').first()
  await toggle.waitFor({ state: 'visible', timeout: 40_000 })
  checks.equal('input-area memory toggle registered exactly once', await page.locator('[data-workbench-memory-toggle]').count(), 1)
  checks.equal('input toggle initial data-nwm-auto-state enabled', await attr(toggle, 'data-nwm-auto-state'), 'enabled')
  checks.equal('input toggle initial aria-pressed false', await attr(toggle, 'aria-pressed'), 'false')
  checks.equal('input toggle initial connection connected', await attr(toggle, 'data-nwm-connection'), 'connected')
  checks.equal('input toggle is icon-only (no visible state text)', (await textOf(toggle)).trim(), '')
  checks.equal('input toggle renders brain svg', await toggle.locator('svg[data-nwm-brain]').count(), 1)
  checks.equal('input toggle has no native browser title tooltip', await attr(toggle, 'title'), null)
  const enabledTooltip = await hoverTooltip(page, toggle)
  checks.check('input toggle uses the native DSH tooltip with concise enabled copy', enabledTooltip === '记忆已开启 · 点击暂停', `tooltip=${enabledTooltip}`)
  checks.check('input toggle aria-label still announces connected state', /记忆已开启/.test(await attr(toggle, 'aria-label') || ''), await attr(toggle, 'aria-label'))
  const enabledColor = await toggle.evaluate((el) => getComputedStyle(el).color)
  log(`input toggle initial: svg | color=${enabledColor} | label=${await attr(toggle, 'aria-label')}`)

  // ---- 2. Pick the offline fake model from the native model menu -----------
  const modelButton = page.getByRole('button', { name: /请选择模型|M2 Probe Deterministic/ }).first()
  await modelButton.waitFor({ state: 'visible', timeout: 15_000 })
  await modelButton.click()
  const modelMenu = page.locator('[role="menu"]').first()
  await modelMenu.waitFor({ state: 'visible', timeout: 8000 })
  await modelMenu.getByText('M2 Probe Deterministic', { exact: false }).first().click()
  await sleep(700)
  const modelButtonText = await textOf(page.getByRole('button', { name: /M2 Probe|请选择模型|Probe/ }).first())
  checks.check('model menu selected offline probe model', modelButtonText.includes('M2 Probe Deterministic'), modelButtonText)
  log(`model button now: ${modelButtonText}`)

  // ---- 3. Send a real turn through the native composer ----------------------
  const composer = page.locator('[data-composer-input="true"]').first()
  await composer.waitFor({ state: 'visible', timeout: 10_000 })
  await composer.click()
  await composer.fill(PROMPT_TEXT)
  await sleep(300)
  const sendButton = page.locator('button[aria-label="发送消息"]').first()
  await sendButton.waitFor({ state: 'visible', timeout: 5000 })
  checks.equal('send button enabled after typing', await sendButton.isEnabled(), true)
  await sendButton.click()
  log('clicked send')

  // The reply text is streamed from the offline fake model into the native chat.
  await page.getByText(REPLY_TEXT, { exact: false }).first().waitFor({ state: 'visible', timeout: 30_000 })
  log('reply visible in native chat')
  await waitFor(
    async () => {
      const events = await readEvents(ctxHost.probeOut)
      return events.some((entry) => entry.kind === 'session-event' && entry.event?.type === 'turn/end')
    },
    { timeout: 15_000, interval: 80, label: 'probe turn/end' },
  )
  const ovTurn = await waitFor(
    async () => {
      const res = await ctxHost.memory('/auto/overview')
      const row = (res.json?.turns ?? []).find((turn) => turn.status === 'completed' && turn.endedAt)
      return row ? { row, overview: res.json } : null
    },
    { timeout: 12_000, interval: 100, label: 'overview completed turn' },
  )
  const row1 = ovTurn.row
  const sessionId = row1.sessionId
  log(`browser turn completed session=${sessionId} turnKey=${row1.turnKey} kinds=${(row1.items ?? []).map((item) => `${item.kind}:${item.stage}`).join(',')}`)
  checks.check('browser-driven turn recalled memory and carried it', (row1.items ?? []).some((item) => item.kind === 'memory' && item.title === RULE_TITLE && item.stage === 'carried'), row1.items)
  checks.check('browser-driven turn recalled knowledge and carried it', (row1.items ?? []).some((item) => item.kind === 'knowledge' && item.rel === DOC_REL && item.stage === 'carried'), row1.items)
  checks.equal('browser-driven turn status completed', row1.status, 'completed')
  checks.equal('browser-driven turn recall outcome assembled', row1.recallOutcome, 'assembled')
  checks.check('browser-driven turn generated short note', Boolean(row1.noteId), row1.noteId)
  const turnKey = row1.turnKey
  await sleep(600)
  await screenshot('01-native-session-turn.png')

  // ---- 4. Open native right rail -> MemorySummary real evidence + pause -----
  // The native session panel toggle may already be open; otherwise open it.
  let summary = page.locator('[data-workbench-memory-summary]').first()
  if ((await page.locator('[data-workbench-memory-summary]').count()) === 0) {
    const openRight = page.getByRole('button', { name: /打开右侧边栏|展开右侧边栏/ }).first()
    if (await openRight.count()) {
      await openRight.click()
      log('clicked open right sidebar')
    }
  }
  await summary.waitFor({ state: 'visible', timeout: 15_000 })
  await page.waitForFunction(
    () => document.querySelector('[data-workbench-memory-summary]')?.getAttribute('data-nwm-side-state') === 'ready',
    null,
    { timeout: 20_000 },
  )
  checks.check('right rail memory summary mounted in native session panel', (await page.locator('[data-workbench-memory-summary]').count()) >= 1)
  checks.equal('right rail memory summary state ready', await attr(summary, 'data-nwm-side-state'), 'ready')
  const summaryText = await textOf(summary)
  log(`right rail summary text: ${summaryText.slice(0, 900)}`)
  const memorySection = page.locator('[data-session-panel-section="no996.memory.summary"]').first()
  checks.check('right rail renders native memory activity section', (await memorySection.count()) === 1)
  checks.check('right rail memory activity uses native compact rows', (await memorySection.locator('[data-activity-item]').count()) >= 3, await textOf(memorySection))
  checks.check('right rail memory section names auto memory + scope + pending', /自动记忆/.test(await textOf(memorySection)) && /会话记忆作用域/.test(await textOf(memorySection)) && /待审提案/.test(await textOf(memorySection)), await textOf(memorySection))
  const recallSection = page.locator('[data-session-panel-section="memory-recall"]').first()
  checks.check('right rail renders native recall activity section', (await recallSection.count()) === 1)
  checks.check('right rail recall section lists carried items', (await recallSection.locator('[data-activity-item]').count()) >= 2, await textOf(recallSection))
  const recallRow = recallSection.locator('[data-activity-item]').first()
  await recallRow.locator('button').first().click()
  const recallDetail = recallSection.locator('[data-nwm-side="recall-item"]').first()
  await recallDetail.waitFor({ state: 'visible', timeout: 5000 })
  checks.check('right rail recall row expands to native drawer details', /阶段/.test(await textOf(recallDetail)) && /已实际携带|已组装|已检索/.test(await textOf(recallDetail)), await textOf(recallDetail))
  const runSection = page.locator('[data-session-panel-section="memory-run"]').first()
  checks.check('right rail renders native run activity section', (await runSection.count()) === 1)
  const runRow = runSection.locator('[data-activity-item]').first()
  await runRow.locator('button').first().click()
  const autoTurn = runSection.locator('[data-nwm-side="auto-turn"]').first()
  await autoTurn.waitFor({ state: 'visible', timeout: 5000 })
  await autoTurn.scrollIntoViewIfNeeded()
  await screenshot('02a-run-turn-expanded.png')
  checks.check('right rail shows real latest native turn', (await autoTurn.count()) >= 1)
  if (await autoTurn.count()) {
    checks.equal('right rail auto-turn turn-key matches Host turn', await attr(autoTurn, 'data-nwm-turn-key'), turnKey)
    checks.equal('right rail auto-turn status completed', await attr(autoTurn, 'data-nwm-auto-status'), 'completed')
    checks.equal('right rail auto-turn outcome assembled', await attr(autoTurn, 'data-nwm-auto-outcome'), 'assembled')
    const countText = async (stage) => Number(await textOf(autoTurn.locator(`[data-nwm-count="${stage}"]`).first()))
    const cRetrieved = await countText('retrieved')
    const cAssembled = await countText('assembled')
    const cCarried = await countText('carried')
    log(`right rail chain counts retrieved=${cRetrieved} assembled=${cAssembled} carried=${cCarried}`)
    checks.check('right rail chain retrieved count >= 2', cRetrieved >= 2, cRetrieved)
    checks.check('right rail chain assembled count >= 2', cAssembled >= 2, cAssembled)
    checks.check('right rail chain carried count >= 2 (not counting assembled as carried)', cCarried >= 2 && cCarried <= cAssembled, { cRetrieved, cAssembled, cCarried })
    const memItem = autoTurn.locator('[data-nwm-auto-item="memory"]').first()
    checks.check('right rail lists carried memory item', (await memItem.count()) === 1, await textOf(memItem))
    checks.equal('right rail memory item stage carried', await attr(memItem, 'data-nwm-item-stage'), 'carried')
    checks.check('right rail memory item title present', (await textOf(memItem)).includes(RULE_TITLE), await textOf(memItem))
    const kbItems = autoTurn.locator('[data-nwm-auto-item="knowledge"]')
    const kbTexts = await kbItems.allInnerTexts()
    log(`right rail knowledge items: ${JSON.stringify(kbTexts.map((text) => text.replace(/\s+/g, ' ').slice(0, 120)))}`)
    checks.check('right rail lists carried knowledge item(s)', (await kbItems.count()) >= 1, kbTexts.length)
    checks.check('right rail carries the seeded 主图规范 knowledge item', kbTexts.some((text) => text.includes('主图规范') && text.includes(DOC_REL)), kbTexts.map((text) => text.replace(/\s+/g, ' ').slice(0, 120)))
    checks.check('right rail 主图规范 item stage is carried', (await autoTurn.locator('[data-nwm-auto-item="knowledge"][data-nwm-item-stage="carried"]').allInnerTexts()).some((text) => text.includes('主图规范')), kbTexts.length)
  }
  const pauseButton = summary.locator('[data-nwm-side="pause"] [data-nwm-side-action="pause"]').first()
  checks.check('right rail pause button exists', (await pauseButton.count()) === 1)
  checks.equal('right rail pause button initially enabled', await pauseButton.isEnabled(), true)
  checks.equal('right rail pause button initial aria-pressed false', await attr(pauseButton, 'aria-pressed'), 'false')
  checks.check('right rail pause button initial aria-label 暂停本次', /暂停本次/.test(await attr(pauseButton, 'aria-label') || ''), await attr(pauseButton, 'aria-label'))
  checks.equal('right rail pause button uses native DSH icon tooltip', await hoverTooltip(page, pauseButton), '暂停本次')
  await screenshot('02-right-rail-real-evidence.png')

  // ---- 5. Pause from right rail -> shared state syncs input toggle ----------
  await pauseButton.click()
  await page.waitForFunction(
    () => {
      const btn = document.querySelector('[data-workbench-memory-summary] [data-nwm-side="pause"] [data-nwm-side-action="pause"]')
      const input = document.querySelector('[data-workbench-memory-toggle]')
      return btn?.getAttribute('aria-pressed') === 'true' && input?.getAttribute('aria-pressed') === 'true'
    },
    null,
    { timeout: 8000 },
  )
  await sleep(500)
  checks.equal('after right-rail pause: pause button aria-pressed true', await attr(pauseButton, 'aria-pressed'), 'true')
  checks.check('after right-rail pause: pause button aria-label 恢复本轮', /恢复本轮/.test(await attr(pauseButton, 'aria-label') || ''), await attr(pauseButton, 'aria-label'))
  checks.equal('after right-rail pause: pause button native tooltip switches to 恢复本轮', await hoverTooltip(page, pauseButton), '恢复本轮')
  checks.equal('after right-rail pause: input toggle aria-pressed true', await attr(toggle, 'aria-pressed'), 'true')
  checks.equal('after right-rail pause: input toggle data-nwm-auto-state paused', await attr(toggle, 'data-nwm-auto-state'), 'paused')
  const pausedTooltip = await hoverTooltip(page, toggle)
  checks.check('after right-rail pause: input toggle native tooltip says paused', pausedTooltip === '记忆已暂停 · 点击恢复', `tooltip=${pausedTooltip}`)
  checks.check('after right-rail pause: input toggle still icon-only', (await textOf(toggle)).trim() === '', await textOf(toggle))
  const pausedColor = await toggle.evaluate((el) => getComputedStyle(el).color)
  checks.check('after right-rail pause: brain color changes for paused state', pausedColor !== enabledColor, `${enabledColor} -> ${pausedColor}`)
  checks.equal('after right-rail pause: summary exposes paused marker', await attr(summary, 'data-nwm-paused'), 'true')
  const autoRow = memorySection.locator('[data-activity-item="auto"]').first()
  if ((await attr(autoRow, 'data-expanded')) !== 'true') {
    await autoRow.locator('button').first().click()
    await sleep(250)
  }
  const pausedNote = autoRow.locator('[data-nwm-side="paused"]').first()
  checks.check('after right-rail pause: paused note visible in summary', (await pausedNote.count()) === 1 && (await textOf(pausedNote)).includes('已暂停'), await textOf(pausedNote))
  const ovPaused = (await ctxHost.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionId)}`)).json
  checks.equal('after right-rail pause: Host overview paused true', ovPaused?.paused, true)
  await screenshot('03-paused-synced.png')
  // Polling stability: both controls must stay paused across at least one 2s poll cycle.
  await sleep(2600)
  checks.equal('pause persisted after 2.6s: input toggle aria-pressed true', await attr(toggle, 'aria-pressed'), 'true')
  const pausedTooltipLater = await hoverTooltip(page, toggle)
  checks.check('pause persisted after 2.6s: input toggle native tooltip still paused', pausedTooltipLater === '记忆已暂停 · 点击恢复', `tooltip=${pausedTooltipLater}`)
  checks.equal('pause persisted after 2.6s: pause button aria-pressed true', await attr(pauseButton, 'aria-pressed'), 'true')
  const ovPaused2 = (await ctxHost.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionId)}`)).json
  checks.equal('pause persisted after 2.6s: Host overview paused true', ovPaused2?.paused, true)
  const statePaused = await readAutoState(dirs)
  checks.check('pause persisted in auto-state pendingPauses', Boolean(statePaused?.pendingPauses?.[sessionId]), statePaused?.pendingPauses ?? null)
  await screenshot('04-paused-stable.png')

  // ---- 6. Resume from the input-area toggle -> right rail syncs back --------
  await toggle.click()
  await page.waitForFunction(
    () => {
      const input = document.querySelector('[data-workbench-memory-toggle]')
      const btn = document.querySelector('[data-workbench-memory-summary] [data-nwm-side="pause"] [data-nwm-side-action="pause"]')
      return input?.getAttribute('aria-pressed') === 'false' && btn?.getAttribute('aria-pressed') === 'false'
    },
    null,
    { timeout: 8000 },
  )
  await sleep(500)
  checks.equal('after input resume: input toggle aria-pressed false', await attr(toggle, 'aria-pressed'), 'false')
  checks.equal('after input resume: input toggle data-nwm-auto-state enabled', await attr(toggle, 'data-nwm-auto-state'), 'enabled')
  const resumedTooltip = await hoverTooltip(page, toggle)
  checks.check('after input resume: input toggle native tooltip says enabled again', resumedTooltip === '记忆已开启 · 点击暂停', `tooltip=${resumedTooltip}`)
  checks.equal('after input resume: brain color restored to connected', await toggle.evaluate((el) => getComputedStyle(el).color), enabledColor)
  checks.equal('after input resume: pause button aria-pressed false', await attr(pauseButton, 'aria-pressed'), 'false')
  checks.check('after input resume: pause button aria-label 暂停本次', /暂停本次/.test(await attr(pauseButton, 'aria-label') || ''), await attr(pauseButton, 'aria-label'))
  checks.equal('after input resume: summary paused marker cleared', await attr(summary, 'data-nwm-paused'), 'false')
  checks.equal('after input resume: paused note removed', await autoRow.locator('[data-nwm-side="paused"]').count(), 0)
  const ovResumed = (await ctxHost.memory(`/auto/overview?sessionId=${encodeURIComponent(sessionId)}`)).json
  checks.equal('after input resume: Host overview paused false', ovResumed?.paused, false)
  const stateResumed = await readAutoState(dirs)
  checks.check('after input resume: pendingPauses cleared in auto-state', !stateResumed?.pendingPauses?.[sessionId], stateResumed?.pendingPauses ?? null)
  await sleep(2600)
  checks.equal('resume persisted after 2.6s: input toggle aria-pressed false', await attr(toggle, 'aria-pressed'), 'false')
  checks.equal('resume persisted after 2.6s: pause button aria-pressed false', await attr(pauseButton, 'aria-pressed'), 'false')
  await screenshot('05-resumed-synced.png')

  // ---- 7. Main panel: sidebar entry -> traces tab -> native turns + settings -
  // Close the native right rail first so its "记忆" section header does not
  // collide with the single sidebar entry when querying by role/name.
  const closeRight = page.getByRole('button', { name: '收起右侧边栏', exact: true }).first()
  if (await closeRight.isVisible().catch(() => false)) {
    await closeRight.click()
    await sleep(500)
  }
  const memoryNamedButtons = page.getByRole('button', { name: '记忆', exact: true })
  const namedInfo = await memoryNamedButtons.evaluateAll((els) =>
    els.map((el) => ({
      text: (el.innerText || '').replace(/\s+/g, ' ').trim(),
      ariaLabel: el.getAttribute('aria-label'),
      cls: String(el.className).slice(0, 80),
      inSummary: Boolean(el.closest('[data-workbench-memory-summary]')),
      inSessionPanel: Boolean(el.closest('[data-session-panel]')),
      inMainPanel: Boolean(el.closest('[data-workbench-memory-panel]')),
      parentAttrs: (() => {
        const out = []
        let node = el.parentElement
        for (let i = 0; i < 5 && node; i += 1, node = node.parentElement) {
          const attrs = [...node.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'role' || a.name === 'aria-label').map((a) => `${a.name}=${a.value}`).join(',')
          out.push(`${node.tagName}:${attrs}`)
        }
        return out
      })(),
    })),
  )
  log(`buttons named 记忆: ${JSON.stringify(namedInfo)}`)
  const sidebarIndex = namedInfo.findIndex((item) => !item.inSummary && !item.inSessionPanel && !item.inMainPanel)
  checks.check('a single non-panel sidebar button is named exactly 记忆', namedInfo.filter((item) => !item.inSummary && !item.inSessionPanel && !item.inMainPanel).length === 1, namedInfo)
  checks.check('sidebar 记忆 entry found', sidebarIndex >= 0, namedInfo)
  const sidebarEntry = memoryNamedButtons.nth(Math.max(0, sidebarIndex))
  await sidebarEntry.click()
  const panel = page.locator('[data-workbench-memory-panel]').first()
  await panel.waitFor({ state: 'visible', timeout: 15_000 })
  // The landing is the overview-first index; open the entries workspace before switching tabs.
  await panel.locator('[data-nwm-stat="entries"]').click()
  await panel.locator('[data-nwm-tab="traces"]').click()
  const autoSection = panel.locator('[data-workbench-memory-auto]').first()
  await autoSection.waitFor({ state: 'visible', timeout: 15_000 })
  await panel.locator('[data-workbench-memory-auto-settings]').first().waitFor({ state: 'visible', timeout: 10_000 })
  await waitFor(async () => (await autoSection.locator('li[data-auto-turn-key]').count()) >= 1, { timeout: 12_000, interval: 120, label: 'main panel native turn rows' })
  const panelText = await textOf(panel)
  log(`main panel traces text: ${panelText.slice(0, 1100)}`)
  checks.equal('main panel no stale 召回执行器未挂载 wording', panelText.includes('召回执行器未挂载'), false)
  checks.equal('main panel no stale 自动召回未接入 wording', panelText.includes('自动召回未接入'), false)
  const policy = panel.locator('[data-nwm-auto-policy]').first()
  checks.check('main panel native policy shows 原生每轮注入', (await textOf(policy)).includes('原生每轮注入'), await textOf(policy))
  checks.check('main panel native status online wording', (await textOf(policy.locator('[data-nwm-native-status]').first())).includes('在线'), await textOf(policy))
  checks.check('main panel paused state shows 原生链路运行中', (await textOf(policy.locator('[data-nwm-paused-state]').first())).includes('原生链路运行中'), await textOf(policy))
  checks.check('main panel policy lists 自动召回设置：开启', (await textOf(policy)).includes('自动召回设置：开启'), await textOf(policy))

  const firstTurnRow = autoSection.locator(`li[data-auto-turn-key="${turnKey}"]`).first()
  checks.check('main panel lists the browser native turn key', (await firstTurnRow.count()) === 1)
  if (await firstTurnRow.count()) {
    checks.equal('main panel turn row status completed', await attr(firstTurnRow, 'data-nwm-auto-status'), 'completed')
    checks.equal('main panel turn row outcome assembled', await attr(firstTurnRow, 'data-nwm-auto-outcome'), 'assembled')
    const rowText = await textOf(firstTurnRow)
    log(`main panel turn row text: ${rowText.slice(0, 700)}`)
    checks.check('main panel turn row shows carried chain count', Number(await textOf(firstTurnRow.locator('[data-nwm-count="carried"]').first())) >= 2, await textOf(firstTurnRow.locator('[data-nwm-auto-chain]').first()))
    checks.check('main panel turn row lists memory item carried', (await firstTurnRow.locator('[data-nwm-auto-item="memory"][data-nwm-item-stage="carried"]').count()) >= 1, rowText)
    checks.check('main panel memory item shows rule title', rowText.includes(RULE_TITLE), rowText.slice(0, 300))
    checks.check('main panel turn row shows aggregate not_requested', (await attr(firstTurnRow.locator('[data-nwm-aggregate-state]').first(), 'data-nwm-aggregate-state')) === 'not_requested', await textOf(firstTurnRow.locator('[data-nwm-turn-aggregate]').first()))
  }

  // Settings card reflects real overview settings; save a change and see it persist.
  const settingsCard = panel.locator('[data-workbench-memory-auto-settings]').first()
  const autoRecallBox = settingsCard.locator('[data-nwm-auto-setting="autoRecall"]').first()
  const shortNotesBox = settingsCard.locator('[data-nwm-auto-setting="shortNotes"]').first()
  const autoAggregateBox = settingsCard.locator('[data-nwm-auto-setting="autoAggregate"]').first()
  const autoRecallSwitch = autoRecallBox.locator('[role="switch"]').first()
  const shortNotesSwitch = shortNotesBox.locator('[role="switch"]').first()
  const autoAggregateSwitch = autoAggregateBox.locator('[role="switch"]').first()
  const retentionInput = settingsCard.locator('[data-nwm-auto-setting="retentionDays"]').first()
  checks.equal('settings autoRecall default checked', await autoRecallSwitch.getAttribute('aria-checked'), 'true')
  checks.equal('settings shortNotes default checked', await shortNotesSwitch.getAttribute('aria-checked'), 'true')
  checks.equal('settings autoAggregate default unchecked', await autoAggregateSwitch.getAttribute('aria-checked'), 'false')
  checks.equal('settings retentionDays default 7', await retentionInput.inputValue(), '7')
  await autoAggregateSwitch.click()
  await retentionInput.fill('9')
  await settingsCard.locator('[data-nwm-action="save-auto-settings"]').click()
  await panel.locator('[data-nwm-auto-settings-notice]').first().waitFor({ state: 'visible', timeout: 8000 })
  const notice = await textOf(panel.locator('[data-nwm-auto-settings-notice]').first())
  checks.check('settings save notice 自动记忆设置已保存。', notice.includes('自动记忆设置已保存'), notice)
  const ovSaved = await waitFor(
    async () => {
      const res = await ctxHost.memory('/auto/overview')
      return res.json?.settings?.autoAggregate === true && res.json?.settings?.retentionDays === 9 ? res.json : null
    },
    { timeout: 8000, interval: 100, label: 'auto settings persisted' },
  )
  checks.equal('saved settings autoAggregate true via Host overview', ovSaved?.settings?.autoAggregate, true)
  checks.equal('saved settings retentionDays 9 via Host overview', ovSaved?.settings?.retentionDays, 9)
  checks.equal('saved settings aggregateEnabled still false (session gate separate)', ovSaved?.aggregateEnabled, false)
  checks.equal('settings checkbox autoAggregate stays checked after refresh', await autoAggregateSwitch.getAttribute('aria-checked'), 'true')
  checks.equal('settings retentionDays stays 9 after refresh', await retentionInput.inputValue(), '9')
  await sleep(400)
  await screenshot('06-main-panel-traces-settings.png')

  // ---- 8. Browser health -----------------------------------------------------
  checks.equal('no page errors', pageErrors.length, 0, pageErrors.slice(0, 5))
  checks.equal('no console errors', consoleErrors.length, 0, consoleErrors.slice(0, 5))
  checks.note('browser session url pathname', await page.evaluate(() => location.pathname))
} catch (error) {
  fatal = error
  checks.check('browser e2e ran to completion without fatal error', false, redact(String(error?.stack ?? error)).slice(0, 1800))
  try {
    if (browser) {
      const pages = browser.contexts().flatMap((ctx) => ctx.pages())
      if (pages[0]) await pages[0].screenshot({ path: join(dirs.outputDir, 'failure.png') })
      if (pages[0]) await writeFile(join(dirs.outputDir, 'failure-page-text.txt'), await pages[0].innerText('body').catch(() => ''), 'utf8')
    }
  } catch {
    // best-effort failure evidence
  }
} finally {
  if (browser) await browser.close().catch(() => {})
  if (ctxHost) await ctxHost.stop().catch(() => {})
  try {
    await writeFile(join(dirs.outputDir, 'browser.log'), logLines.join('\n') + '\n', 'utf8')
    await archiveEvidence(dirs.outputDir, {
      gens: ctxHost ? [[ctxHost.probeOut, 'probe-gen1']] : [],
      extraFiles: { [join(dirs.dataRoot, 'workbench', 'memory-engine', 'auto-state.json')]: 'auto-state.json' },
    })
  } catch {
    // evidence archive is best-effort
  }
  const summary = await checks.write({
    runRoot: dirs.runRoot,
    fatal: fatal ? redact(String(fatal?.message ?? fatal)) : null,
    pageErrors,
    consoleErrors,
  })
  console.log(`[browser-e2e] passed=${summary.passed} failed=${summary.failed} evidence=${dirs.outputDir}`)
  if (checks.failed.length > 0) console.error('FAILED CHECKS:', checks.failed.map((item) => item.name).join(' | '))
  await cleanupRunRoot(dirs.runRoot)
}
if (checks.failed.length > 0 || fatal) process.exitCode = 1
