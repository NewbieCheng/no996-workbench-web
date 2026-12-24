/**
 * Stage 3 step 08 remaining real-browser boundary probe.
 *
 * Covers:
 *  A. Official Settings -> Appearance real clicks (light / dark / follow-system)
 *     and brand workbench computed styles + contrast in all three views.
 *  B. Official sidebar rail collapse/expand at 1440, manual expand at 820,
 *     drawer opener at <768 and narrow viewports (<560) in all three views.
 *  C. Real WebGL2 context loss via WEBGL_lose_context.loseContext(), restoreContext()
 *     observation, static fallback and UI recovery, plus unmount/remount resource counts.
 *
 * Uses a temporary data root + port 0 real official Host + headless Chrome.
 * /api/session/projections is intercepted with a clearly SYNTHETIC projection
 * (not real Agent Teams data). No real model, credential or external network is used.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-theme08.mjs
 */
import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/theme08')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const dataRoot = mkdtempSync(join(tmpdir(), 'no996-theme08-'))
const logs = []
const assertions = []
const screenshots = []
const styleSnapshots = {}
const syntheticProjectionNote = 'SYNTHETIC official /api/session/projections responses injected by page.route; not a real Agent Teams run and not real team/task data.'

function log(...args) {
  const line = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')
  logs.push(line)
  console.log(line)
}

function check(name, condition, detail = '') {
  const ok = Boolean(condition)
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail)
  assertions.push({ name, ok, detail: text.slice(0, 2400) })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${text.slice(0, 900)}`}`)
  return ok
}

function parseRgb(value) {
  const m = String(value ?? '').match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return null
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }
}
function linearChannel(channel) {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
function luminanceOfRgb(rgb) {
  if (!rgb) return null
  return 0.2126 * linearChannel(rgb.r) + 0.7152 * linearChannel(rgb.g) + 0.0722 * linearChannel(rgb.b)
}
function round4(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 10000) / 10000 : value
}
function colorDistance(a, b) {
  if (!a || !b) return null
  return Math.round(Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b) * 10) / 10
}

const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: `e2e-theme08-${randomBytes(12).toString('hex')}`,
  autoEnter: true,
  onEvent: (event) => { if (event?.type === 'error') log('SERVICE_EVENT', event) },
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', {
  defaultSpaceId: service.defaultSpaceId,
  plugins: service.pluginSummary.rows.map((row) => row.id),
  startupMs: Date.now() - startedAt,
  projection: syntheticProjectionNote,
})

let browser = null
let closed = false
const summary = {
  ok: false,
  syntheticProjectionNote,
  assertions,
  screenshots,
  styleSnapshots,
  logs,
}

try {
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--enable-precise-memory-info'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  const consoleWarnings = []
  const badResponses = []
  const externalRequests = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 700)))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/favicon\.ico/i.test(message.text())) {
      consoleErrors.push(message.text().slice(0, 500))
    } else if (message.type() === 'warning') {
      consoleWarnings.push(message.text().slice(0, 300))
    }
  })
  page.on('response', (response) => {
    if (response.status() < 400) return
    const url = response.url().replace(/\?.*$/, '').replace(/http:\/\/127\.0\.0\.1:\d+/, 'http://127.0.0.1:<port>')
    if (!/favicon\.ico/.test(url)) badResponses.push({ url, status: response.status() })
  })
  page.on('request', (request) => {
    const url = request.url()
    if (!/^https?:/i.test(url)) return
    try {
      const host = new URL(url).hostname
      if (host !== '127.0.0.1' && host !== 'localhost') {
        externalRequests.push(url.replace(/\?.*$/, '').replace(/http:\/\/127\.0\.0\.1:\d+/, 'http://127.0.0.1:<port>'))
      }
    } catch { /* ignore */ }
  })

  const screenshot = async (name) => {
    await page.screenshot({ path: resolve(outDir, name) })
    const relative = `.verify/phase3/theme08/${name}`
    screenshots.push(relative)
    return relative
  }

  // ---------- Synthetic official projection fixture ----------
  const syntheticProjection = {
    values: {
      agentTeam: {
        enabled: true,
        tasks: [
          {
            id: 'task-1', revision: 3, subject: '重写新品标题', description: '需引用品牌事实，不得夸大。',
            status: 'in_progress', ownerId: 'child-copy', ownerName: 'copywriter', blockedBy: [], writeScopes: ['copy.md'],
          },
          {
            id: 'task-2', revision: 1, subject: '核对卖点证据', description: '独立审核：标注来源与缺项。',
            status: 'completed', ownerId: null, ownerName: null, blockedBy: [], writeScopes: [],
          },
          {
            id: 'task-3', revision: 2, subject: '补齐详情页卖点', description: '按审核意见补来源并标注版本。',
            status: 'pending', ownerId: 'child-review', ownerName: 'independent-reviewer', blockedBy: [], writeScopes: ['detail.md'],
          },
        ],
      },
      subagentCatalog: [
        { id: 'child-copy', name: 'copywriter', label: '文案岗', mode: 'continuable' },
        { id: 'child-review', name: 'reviewer', label: '独立审核岗', mode: 'continuable' },
        { id: 'child-extra', name: 'xiaowang', label: '小王', mode: 'continuable' },
      ],
    },
  }
  const syntheticPresetByChild = {
    'child-copy': 'no996-brand-copywriter',
    'child-review': 'no996-brand-independent-reviewer',
    'child-extra': 'no996-brand-unassigned-role',
  }
  const capturedProjectionSessionIds = []
  await page.route('**/api/session/projections', async (route) => {
    const requestBody = route.request().postDataJSON()
    const sessionId = requestBody?.payload?.args?.request?.sessionId
    capturedProjectionSessionIds.push(sessionId ?? null)
    const value = syntheticPresetByChild[sessionId]
      ? { values: { agentPreset: syntheticPresetByChild[sessionId] } }
      : syntheticProjection
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ type: 'server-response', rpcId: requestBody.rpcId, result: { ok: true, value } }),
    })
  })

  // ---------- Browser-side helpers ----------
  async function resetScroll() {
    await page.evaluate(() => {
      let el = document.querySelector('[data-stage3-root]')
      while (el) {
        try { if (el.scrollTop) el.scrollTop = 0 } catch { /* ignore */ }
        el = el.parentElement
      }
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0
      window.scrollTo(0, 0)
    })
    await page.waitForTimeout(180)
  }

  async function scrollIntoView(selector) {
    const locator = page.locator(selector).first()
    await locator.evaluate((element) => { element.scrollIntoView({ block: 'center', inline: 'nearest' }) })
    await page.waitForTimeout(220)
  }

  async function setMode(mode) {
    await page.locator(`[data-stage3-mode-tab="${mode}"]`).click()
    await page.waitForFunction((expected) => document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode') === expected, mode, { timeout: 12000 })
    await page.waitForTimeout(mode === 'island' ? 1050 : 420)
  }

  async function waitProjection() {
    await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 25000 })
    await page.waitForFunction(() => document.querySelectorAll('[data-stage3-task-id]').length === 3, null, { timeout: 20000 })
  }

  async function selectCopywriter() {
    await page.locator('[data-stage3-role-node="copywriter"] button[aria-label^="选择岗位"]').click()
    await page.waitForFunction(() => document.querySelector('[data-stage3-detail] h2')?.textContent === '文案岗', null, { timeout: 8000 })
    await page.waitForTimeout(280)
  }

  const layoutState = () => page.evaluate(() => {
    const r2 = (n) => Math.round(n * 10) / 10
    const roundRect = (rect) => ({
      x: r2(rect.x), y: r2(rect.y), left: r2(rect.left), top: r2(rect.top),
      right: r2(rect.right), bottom: r2(rect.bottom), width: r2(rect.width), height: r2(rect.height),
    })
    const info = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      return {
        ...roundRect(rect),
        visible: style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0,
        scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
        scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
        overflowX: style.overflowX,
      }
    }
    const descendantsBounds = (selector) => {
      const root = document.querySelector(selector)
      if (!root) return null
      const rootRect = root.getBoundingClientRect()
      let maxRight = -Infinity
      let minLeft = Infinity
      let widest = null
      for (const el of root.querySelectorAll('*')) {
        const r = el.getBoundingClientRect()
        const s = getComputedStyle(el)
        if (s.display === 'none' || s.visibility === 'hidden' || r.width <= 0 || r.height <= 0) continue
        if (r.right > maxRight) { maxRight = r.right; widest = el.tagName + '.' + String(el.className || '').slice(0, 60) }
        if (r.left < minLeft) minLeft = r.left
      }
      return {
        root: roundRect(rootRect),
        maxRight: r2(maxRight), minLeft: r2(minLeft), widest,
      }
    }
    const tabs = [...document.querySelectorAll('[data-stage3-mode-tab]')].map((tab) => {
      const rect = tab.getBoundingClientRect()
      return {
        id: tab.getAttribute('data-stage3-mode-tab'),
        role: tab.getAttribute('role'),
        selected: tab.getAttribute('aria-selected'),
        tabIndex: tab.tabIndex,
        ...roundRect(rect),
      }
    })
    const detail = document.querySelector('[data-stage3-detail]')
    const collab = document.querySelector('.no996-collab')
    return {
      viewport: [innerWidth, innerHeight],
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      root: info('[data-stage3-root]'),
      stage: info('.no996-s3__stage'),
      top: info('.no996-s3__top'),
      toolbar: info('.no996-s3__toolbar'),
      sessionBar: info('.no996-s3__sessionBar'),
      modesWrap: info('.no996-s3__modes'),
      tabs,
      detail: detail ? {
        ...info('[data-stage3-detail]'),
        h2: detail.querySelector('h2')?.textContent ?? '',
        headText: detail.querySelector('.no996-s3-detail__head p')?.textContent ?? '',
        descendants: descendantsBounds('[data-stage3-detail]'),
      } : null,
      targetedInput: info('[data-stage3-targeted-input]'),
      planeCanvas: info('.no996-s3-plane__canvas'),
      planeNodes: [...document.querySelectorAll('[data-stage3-role-node]')].map((el) => {
        const r = el.getBoundingClientRect()
        return { id: el.getAttribute('data-stage3-role-node'), selected: el.getAttribute('data-stage3-selected'), width: r2(r.width), right: r2(r.right) }
      }),
      islandCanvas: info('.no996-s3-island__canvas'),
      islandHome: info('.home-island'),
      islandCanvasEl: info('.no996-s3-island__canvas canvas'),
      group: info('[data-stage3-group]'),
      groupMembers: info('.no996-s3-group__members'),
      groupFeed: info('.no996-s3-group__feed'),
      collab: collab ? {
        ...info('.no996-collab'),
        status: collab.getAttribute('data-collab-status'),
        text: collab.innerText.slice(0, 400),
        descendants: descendantsBounds('.no996-collab'),
      } : null,
    }
  })

  function assertTabsContract(tag, state, expectedMode) {
    const tabs = state.tabs
    const active = tabs.filter((tab) => tab.selected === 'true')
    const wrap = state.modesWrap
    check(`${tag}: three mode tabs are rendered inside the mode strip without clipping`,
      tabs.length === 3
      && tabs.every((tab) => tab.role === 'tab' && tab.width > 0 && tab.height > 0
        && tab.left >= -1 && tab.right <= state.viewport[0] + 1
        && (!wrap || (tab.left >= wrap.left - 1 && tab.right <= wrap.right + 1 && tab.top >= wrap.top - 1 && tab.bottom <= wrap.bottom + 1)))
      && (!wrap || (wrap.left >= -1 && wrap.right <= state.viewport[0] + 1 && wrap.scrollWidth <= wrap.clientWidth + 1)),
      JSON.stringify({ tabs, wrap }))
    let noOverlap = true
    for (let i = 1; i < tabs.length; i += 1) {
      if (tabs[i].left < tabs[i - 1].right - 0.5) noOverlap = false
    }
    check(`${tag}: mode tabs do not overlap each other`, noOverlap, JSON.stringify(tabs))
    check(`${tag}: mode tabs expose one active tab with roving tabindex matching the stage`,
      active.length === 1 && active[0].id === expectedMode && active[0].tabIndex === 0
      && tabs.filter((tab) => tab.selected !== 'true').every((tab) => tab.tabIndex === -1)
      && state.mode === expectedMode, JSON.stringify({ mode: state.mode, tabs, active }))
  }

  function assertHorizontalFit(tag, state, width, mode) {
    const vw = width + 1
    check(`${tag}: document and body have no horizontal overflow`, state.docScrollWidth <= vw && state.bodyScrollWidth <= vw,
      JSON.stringify({ viewport: state.viewport, docScrollWidth: state.docScrollWidth, bodyScrollWidth: state.bodyScrollWidth }))
    const root = state.root
    check(`${tag}: stage root fits viewport width without internal horizontal overflow`,
      Boolean(root && root.visible && root.width > 250 && root.left >= -1 && root.right <= vw && root.scrollWidth <= root.clientWidth + 1),
      JSON.stringify(root))
    const stage = state.stage
    check(`${tag}: stage fits viewport width without internal horizontal overflow`,
      Boolean(stage && stage.visible && stage.left >= -1 && stage.right <= vw && stage.scrollWidth <= stage.clientWidth + 1),
      JSON.stringify(stage))
    for (const [name, item] of [['toolbar', state.toolbar], ['session bar', state.sessionBar]]) {
      if (!item) continue
      check(`${tag}: ${name} fits viewport width without internal horizontal overflow`,
        item.left >= -1 && item.right <= vw && item.scrollWidth <= item.clientWidth + 1, JSON.stringify(item))
    }
    const detail = state.detail
    check(`${tag}: shared detail panel fits viewport width and keeps copywriter detail`,
      Boolean(detail && detail.visible && detail.width > 220 && detail.left >= -1 && detail.right <= vw
        && detail.scrollWidth <= detail.clientWidth + 1
        && (!detail.descendants || (detail.descendants.maxRight <= vw && detail.descendants.minLeft >= -1))
        && detail.h2 === '文案岗' && detail.headText?.includes('已匹配成员：文案岗')),
      JSON.stringify(detail)?.slice(0, 1600))
    const input = state.targetedInput
    check(`${tag}: targeted input fits viewport width (not horizontally clipped)`,
      Boolean(input && input.width > 100 && input.left >= -1 && input.right <= vw), JSON.stringify(input))
    if (mode === 'plane') {
      const canvas = state.planeCanvas
      check(`${tag}: plane board canvas fits viewport width and seven role nodes are present`,
        Boolean(canvas && canvas.visible && canvas.left >= -1 && canvas.right <= vw && canvas.scrollWidth <= canvas.clientWidth + 1)
        && state.planeNodes.length === 7
        && state.planeNodes.every((node) => node.width > 0 && node.right <= vw),
        JSON.stringify({ canvas, nodes: state.planeNodes }))
    }
    if (mode === 'island') {
      const canvas = state.islandCanvas
      const canvasEl = state.islandCanvasEl
      const home = state.islandHome
      check(`${tag}: 3D canvas container and WebGL canvas fit viewport width`,
        Boolean(canvas && canvas.visible && canvas.width > 200 && canvas.height > 180 && canvas.left >= -1 && canvas.right <= vw && canvas.scrollWidth <= canvas.clientWidth + 1)
        && Boolean(home && home.width > 200 && home.left >= -1 && home.right <= vw)
        && Boolean(canvasEl && canvasEl.width > 200 && canvasEl.height > 180 && canvasEl.left >= -1 && canvasEl.right <= vw),
        JSON.stringify({ container: canvas, home, canvasEl }))
    }
    if (mode === 'group') {
      const group = state.group
      const members = state.groupMembers
      const feed = state.groupFeed
      const collab = state.collab
      check(`${tag}: group members/feed grid fits viewport width without horizontal overflow`,
        Boolean(group && group.visible && group.left >= -1 && group.right <= vw && group.scrollWidth <= group.clientWidth + 1)
        && Boolean(members && members.width > 150 && members.left >= -1 && members.right <= vw && members.scrollWidth <= members.clientWidth + 1)
        && Boolean(feed && feed.width > 150 && feed.left >= -1 && feed.right <= vw && feed.scrollWidth <= feed.clientWidth + 1),
        JSON.stringify({ group, members, feed }))
      check(`${tag}: collaboration panel is ready and fits viewport width without horizontal overflow`,
        Boolean(collab && collab.visible && collab.width > 220 && collab.left >= -1 && collab.right <= vw
          && collab.scrollWidth <= collab.clientWidth + 1 && collab.status === 'ready'
          && collab.text.includes('协作与复核')
          && collab.descendants && collab.descendants.maxRight <= vw && collab.descendants.minLeft >= -1),
        JSON.stringify(collab)?.slice(0, 1600))
    }
  }

  // ---------- Theme DOM / style helpers ----------
  async function captureThemeState() {
    const state = await page.evaluate(() => {
      const rootEl = document.querySelector('.no996-s3')
      const detail = document.querySelector('.no996-s3-detail')
      const title = document.querySelector('.no996-s3__title')
      const body = document.body
      const html = document.documentElement
      return {
        htmlAttrs: [...html.attributes].map((a) => `${a.name}=${a.value}`),
        bodyAttrs: [...body.attributes].map((a) => `${a.name}=${a.value}`),
        themeSource: html.getAttribute('data-ds-theme-source'),
        colorScheme: html.style.colorScheme,
        htmlClass: html.className,
        bodyDark: body.hasAttribute('data-ds-dark-theme'),
        bodyClass: body.className,
        brandPrimary: body.style.getPropertyValue('--dsw-alias-brand-primary').trim(),
        buttonPrimaryHover: body.style.getPropertyValue('--dsw-alias-button-primary-hover').trim(),
        rootBg: rootEl ? getComputedStyle(rootEl).backgroundColor : null,
        rootBgImage: rootEl ? getComputedStyle(rootEl).backgroundImage.slice(0, 200) : null,
        rootColor: rootEl ? getComputedStyle(rootEl).color : null,
        titleColor: title ? getComputedStyle(title).color : null,
        detailBg: detail ? getComputedStyle(detail).backgroundColor : null,
        detailColor: detail ? getComputedStyle(detail).color : null,
        detailH2: detail?.querySelector('h2')?.textContent ?? null,
        mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode') ?? null,
        titleText: title?.textContent ?? null,
      }
    })
    const rootRgb = parseRgb(state.rootBg)
    const detailRgb = parseRgb(state.detailBg)
    const titleRgb = parseRgb(state.titleColor)
    return {
      ...state,
      rootRgb,
      detailRgb,
      rootLuminance: round4(luminanceOfRgb(rootRgb)),
      detailLuminance: round4(luminanceOfRgb(detailRgb)),
      titleLuminance: round4(luminanceOfRgb(titleRgb)),
      rootDistanceFromOfficialDark: colorDistance(rootRgb, { r: 21, g: 21, b: 23 }),
    }
  }

  async function themeButtons() {
    return page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')]
      .filter((b) => /^(浅色|深色|跟随系统)$/.test(b.innerText.trim()))
      .map((b) => {
        const r = b.getBoundingClientRect()
        const c = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return {
          text: b.innerText.trim(),
          type: b.getAttribute('type'),
          pressed: b.getAttribute('aria-pressed'),
          className: b.className,
          width: Math.round(r.width), height: Math.round(r.height),
          hit: Boolean(c && (c === b || b.contains(c))),
        }
      }))
  }

  async function openSettings() {
    await page.locator('[aria-label="账号菜单"]').click()
    await page.waitForTimeout(480)
    await page.getByRole('menuitem', { name: /设置/ }).click()
    await page.waitForSelector('[role="dialog"] button:has-text("深色")', { timeout: 12000 })
    await page.waitForTimeout(480)
  }

  async function closeSettings() {
    const dialog = page.locator('[role="dialog"]').first()
    await dialog.getByRole('button', { name: '关闭', exact: true }).click()
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 6000 })
    await page.waitForTimeout(520)
  }

  // ---------- Contrast helpers ----------
  async function collectStyles(mode) {
    const specs = [
      { sel: '.no996-s3__eyebrow', kind: 'primary', label: '顶部说明' },
      { sel: '.no996-s3__title', kind: 'primary', label: '首页标题' },
      { sel: '.no996-s3__sub', kind: 'secondary', label: '副标题' },
      { sel: '.no996-s3__badge.is-adopted', kind: 'primary', label: '已采用徽标' },
      { sel: '.no996-s3__mode.is-active', kind: 'primary', label: '激活模式标签' },
      { sel: '.no996-s3__mode:not(.is-active)', kind: 'primary', label: '未激活模式标签' },
      { sel: '.no996-s3__topActions .no996-s3__btn--primary', kind: 'primary', label: '主操作按钮' },
      { sel: '.no996-s3__topActions .no996-s3__btn:not(.no996-s3__btn--primary)', kind: 'primary', label: '次操作按钮' },
      { sel: '.no996-s3-detail h2', kind: 'primary', label: '岗位详情标题' },
      { sel: '.no996-s3-detail__head p', kind: 'secondary', label: '岗位匹配状态' },
      { sel: '.no996-s3-detail__avatar', kind: 'decor', label: '详情头像字' },
      { sel: '.no996-s3-detail__section p', kind: 'primary', label: '职责与交接正文' },
      { sel: '.no996-s3-detail li', kind: 'primary', label: '详情列表' },
      { sel: '.no996-s3-tag', kind: 'primary', label: '岗位标签' },
      { sel: '.no996-s3-detail h3', kind: 'muted', label: '详情小标题' },
      { sel: '.no996-s3-detail .no996-s3__muted', kind: 'muted', label: '详情辅助说明' },
      { sel: '.no996-s3__stateLine', kind: 'primary', label: '团队状态行' },
      { sel: '.no996-s3-target__input', kind: 'primary', label: '定向输入框' },
      { sel: '.no996-s3-target__note', kind: 'muted', label: '定向说明' },
    ]
    if (mode === 'plane') {
      specs.push(
        { sel: '.no996-s3-node__avatar', kind: 'decor', label: '岗位头像字' },
        { sel: '.no996-s3-node__text strong', kind: 'primary', label: '岗位名称' },
        { sel: '.no996-s3-node__text small', kind: 'secondary', label: '岗位成员状态' },
        { sel: '.no996-s3-node__open', kind: 'primary', label: '岗位对话按钮' },
        { sel: '.no996-s3-board__head small', kind: 'secondary', label: '任务板副标题' },
        { sel: '.no996-s3-board__legend', kind: 'muted', label: '任务板图例' },
        { sel: '.no996-s3__counter', kind: 'secondary', label: '任务计数' },
        { sel: '.no996-s3__warn', kind: 'primary', label: '未映射成员提示' },
        { sel: '.no996-s3-task strong', kind: 'primary', label: '任务标题' },
        { sel: '.no996-s3-task p', kind: 'primary', label: '任务描述' },
        { sel: '.no996-s3-task__meta', kind: 'muted', label: '任务元信息' },
        { sel: '.no996-s3-status.is-in_progress', kind: 'primary', label: '进行中状态徽标' },
      )
    }
    if (mode === 'island') {
      specs.push(
        { sel: '.no996-s3-island__bar small', kind: 'secondary', label: '小岛说明' },
        { sel: '.no996-s3-island__legend', kind: 'secondary', label: '小岛图例' },
        { sel: '.home-island__tag:not([aria-pressed="true"])', kind: 'primary', label: '3D 未选中成员名牌' },
        { sel: '.home-island__tag[aria-pressed="true"]', kind: 'primary', label: '3D 选中成员名牌' },
      )
    }
    if (mode === 'group') {
      specs.push(
        { sel: '.no996-s3-memberChip.is-selected', kind: 'primary', label: '工作群选中成员' },
        { sel: '.no996-s3-memberChip.is-selected small', kind: 'secondary', label: '工作群选中成员状态' },
        { sel: '.no996-s3-memberChip.is-selected .no996-s3-node__avatar', kind: 'decor', label: '工作群选中成员头像' },
        { sel: '.no996-s3-memberChip:not(.is-selected)', kind: 'primary', label: '工作群未选中成员' },
        { sel: '.no996-s3-memberChip:not(.is-selected) small', kind: 'muted', label: '工作群未选中成员状态' },
        { sel: '.no996-s3-recipient', kind: 'primary', label: '当前 Recipient 徽标' },
        { sel: '.no996-s3-group__feed .no996-s3-board__head small', kind: 'secondary', label: '工作群说明' },
        { sel: '.no996-s3-handoff strong', kind: 'primary', label: '交接任务标题' },
        { sel: '.no996-s3-handoff p', kind: 'secondary', label: '交接任务正文' },
        { sel: '.no996-s3-group__feed .no996-s3-status', kind: 'primary', label: '交接状态徽标' },
        { sel: '.no996-s3-group__note', kind: 'muted', label: '工作群底部提示' },
        { sel: '.no996-collab__eyebrow', kind: 'primary', label: '协作面板眉标' },
        { sel: '.no996-collab__title', kind: 'primary', label: '协作面板标题' },
        { sel: '.no996-collab__desc', kind: 'secondary', label: '协作面板说明' },
        { sel: '.no996-collab__subhead', kind: 'primary', label: '协作表单小标题' },
        { sel: '.no996-collab__label', kind: 'secondary', label: '协作作者标签' },
        { sel: '.no996-collab__input', kind: 'primary', label: '协作输入框' },
        { sel: '.no996-collab__select', kind: 'primary', label: '协作任务选择' },
        { sel: '.no996-collab__btn--primary', kind: 'primary', label: '登记交付引用按钮' },
        { sel: '.no996-collab__listTitle', kind: 'primary', label: '协作记录列表标题' },
        { sel: '.no996-collab__empty strong', kind: 'primary', label: '协作记录空态标题' },
        { sel: '.no996-collab__empty span', kind: 'secondary', label: '协作记录空态说明' },
        { sel: '.no996-collab__metric span', kind: 'secondary', label: '协作指标标签' },
      )
    }
    return page.evaluate(({ specs: list, mode: currentMode }) => {
      function parseColor(value) {
        if (!value) return { r: 0, g: 0, b: 0, a: 0 }
        const text = String(value).trim()
        if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
        const rgb = text.match(/^rgba?\((.+)\)$/)
        if (rgb) {
          const parts = rgb[1].split(/[,\s/]+/).filter(Boolean).map(Number)
          return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] === undefined ? 1 : parts[3] }
        }
        const srgb = text.match(/^color\(srgb\s+([^)]+)\)$/)
        if (srgb) {
          const split = srgb[1].split('/')
          const channels = split[0].trim().split(/\s+/).map(Number)
          const alpha = split[1] === undefined ? 1 : Number(split[1].trim())
          return { r: channels[0] * 255, g: channels[1] * 255, b: channels[2] * 255, a: alpha }
        }
        return { r: 0, g: 0, b: 0, a: 0 }
      }
      function linear(channel) {
        const c = channel / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      function luminance(color) {
        return 0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b)
      }
      function composite(fg, bg) {
        return {
          r: fg.r * fg.a + bg.r * (1 - fg.a),
          g: fg.g * fg.a + bg.g * (1 - fg.a),
          b: fg.b * fg.a + bg.b * (1 - fg.a),
          a: 1,
        }
      }
      function effectiveBackground(element) {
        const layers = []
        let node = element
        while (node) {
          const color = parseColor(getComputedStyle(node).backgroundColor)
          if (color.a > 0) layers.push(color)
          node = node.parentElement
        }
        let out = { r: 255, g: 255, b: 255, a: 1 }
        for (let i = layers.length - 1; i >= 0; i -= 1) out = composite(layers[i], out)
        return out
      }
      function rgbaText(color) {
        return `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`
      }
      const items = []
      for (const spec of list) {
        const element = document.querySelector(spec.sel)
        if (!element) { items.push({ ...spec, missing: true }); continue }
        const style = getComputedStyle(element)
        const fg = parseColor(style.color)
        const bg = effectiveBackground(element)
        const l1 = luminance(fg)
        const l2 = luminance(bg)
        const contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
        items.push({
          ...spec,
          color: rgbaText(fg),
          background: rgbaText(bg),
          contrast: Math.round(contrast * 100) / 100,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
        })
      }
      function bgOf(selector) {
        const element = document.querySelector(selector)
        if (!element) return null
        const color = effectiveBackground(element)
        return { rgba: rgbaText(color), luminance: Math.round(luminance(color) * 10000) / 10000 }
      }
      const island = document.querySelector('.home-island')
      const surfaces = {
        root: bgOf('.no996-s3'),
        detail: bgOf('.no996-s3-detail'),
        card: bgOf(currentMode === 'plane' ? '.no996-s3-board' : currentMode === 'island' ? '.no996-s3-island' : '.no996-s3-group__feed'),
        tabs: bgOf('.no996-s3__modes'),
        activeTab: bgOf('.no996-s3__mode.is-active'),
        selectedChip: currentMode === 'group' ? bgOf('.no996-s3-memberChip.is-selected') : null,
        collab: currentMode === 'group' ? bgOf('.no996-collab') : null,
        night: currentMode === 'island' && island ? getComputedStyle(island).getPropertyValue('--night').trim() : null,
      }
      return { mode: currentMode, items, surfaces }
    }, { specs, mode })
  }

  function assertContrast(tag, styles, theme) {
    const missing = styles.items.filter((item) => item.missing).map((item) => item.sel)
    check(`${tag}: all expected style probes resolve`, missing.length === 0, JSON.stringify(missing))
    const present = styles.items.filter((item) => !item.missing)
    if (theme === 'dark') {
      const failures = present.filter((item) => item.contrast < 4.5)
      check(`${tag}: dark surfaces have readable text contrast >= 4.5`, failures.length === 0, JSON.stringify(failures).slice(0, 1800))
      const surfaces = styles.surfaces
      check(`${tag}: dark root/detail/card surfaces are dark`, Boolean(surfaces.root && surfaces.detail && surfaces.card)
        && surfaces.root.luminance <= 0.05 && surfaces.detail.luminance <= 0.08 && surfaces.card.luminance <= 0.08,
        JSON.stringify(surfaces))
      if (styles.mode === 'island') {
        check(`${tag}: dark 3D island switches to night palette`, Number(surfaces.night) >= 0.9, JSON.stringify(surfaces))
      }
      if (styles.mode === 'group') {
        const selected = present.find((item) => item.sel === '.no996-s3-memberChip.is-selected')
        check(`${tag}: dark selected member chip is dark-surface based and readable >= 7`,
          Boolean(surfaces.selectedChip && surfaces.selectedChip.luminance <= 0.1 && selected && selected.contrast >= 7),
          JSON.stringify({ selectedChip: surfaces.selectedChip, contrast: selected?.contrast, collab: surfaces.collab }))
        check(`${tag}: dark collaboration panel surface is dark`, Boolean(surfaces.collab && surfaces.collab.luminance <= 0.08), JSON.stringify(surfaces.collab))
      }
      const min = present.reduce((low, item) => (item.contrast < low.contrast ? item : low), present[0])
      log('CONTRAST_DARK', { tag, minContrast: min.contrast, minLabel: min.label, minSel: min.sel, items: present.length })
      return { minContrast: min.contrast, minLabel: min.label, minSel: min.sel, itemCount: present.length }
    }
    const failures = present.filter((item) => {
      const threshold = item.kind === 'primary' ? 4.5 : item.kind === 'secondary' ? 3.2 : 3.0
      return item.contrast < threshold
    })
    check(`${tag}: light surfaces have readable text contrast (primary>=4.5, secondary>=3.2, muted/decor>=3.0)`, failures.length === 0, JSON.stringify(failures).slice(0, 1800))
    const surfaces = styles.surfaces
    check(`${tag}: light root and card surfaces are light`, Boolean(surfaces.root && surfaces.card)
      && surfaces.root.luminance > 0.7 && surfaces.card.luminance > 0.7, JSON.stringify(surfaces))
    if (styles.mode === 'island') {
      check(`${tag}: light 3D island uses daylight palette`, Number(surfaces.night) <= 0.05, JSON.stringify(surfaces))
    }
    const min = present.reduce((low, item) => (item.contrast < low.contrast ? item : low), present[0])
    const primaryItems = present.filter((item) => item.kind === 'primary')
    const minPrimary = primaryItems.reduce((low, item) => (item.contrast < low.contrast ? item : low), primaryItems[0])
    log('CONTRAST_LIGHT', { tag, minContrast: min.contrast, minLabel: min.label, minSel: min.sel, minPrimaryContrast: minPrimary?.contrast, minPrimaryLabel: minPrimary?.label, itemCount: present.length })
    return { minContrast: min.contrast, minLabel: min.label, minSel: min.sel, minPrimaryContrast: minPrimary?.contrast, itemCount: present.length }
  }

  function styleSummaryOf(styles) {
    const present = styles.items.filter((item) => !item.missing)
    return {
      mode: styles.mode,
      surfaces: styles.surfaces,
      minContrast: present.length ? Math.min(...present.map((item) => item.contrast)) : null,
      items: present.map(({ sel, label, kind, color, background, contrast }) => ({ sel, label, kind, color, background, contrast })),
    }
  }

  // ---------- Land + adopt + synthetic fixture ----------
  const t0 = Date.now()
  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  const originA = new URL(page.url()).origin
  const landingMs = Date.now() - t0
  await page.waitForTimeout(1200)
  check('fresh workspace lands on the brand workbench home', page.url().startsWith(originA) && (await page.title()) === '不加班 AI 工作台', page.url().replace(/http:\/\/127\.0\.0\.1:\d+/, 'http://127.0.0.1:<port>'))
  const webglInfo = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return null
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      vendor: debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      renderer: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      version: gl.getParameter(gl.VERSION),
      userAgent: navigator.userAgent,
    }
  })
  log('WEBGL_INFO', webglInfo)

  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-template-card="brand-delivery"]')
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'))
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 15000 })
  await page.waitForTimeout(450)
  const adopted = await page.evaluate(async () => (await (await fetch('/local/v1/stage3/state')).json()))
  check('brand-delivery template is adopted through the real UI for the synthetic fixture', adopted.adoptedTemplateId === 'brand-delivery' && adopted.presetIds?.length === 7, JSON.stringify({ adopted: adopted.adoptedTemplateId, presets: adopted.presetIds?.length }))
  await waitProjection()
  await selectCopywriter()
  check('synthetic official projection fixture is active and matched to copywriter (explicitly not real team data)',
    capturedProjectionSessionIds.includes('child-copy')
    && (await page.locator('[data-stage3-task-id]').count()) === 3
    && (await page.locator('[data-stage3-role-node="copywriter"] small').first().textContent())?.includes('成员 文案岗') === true,
    JSON.stringify({ captured: [...new Set(capturedProjectionSessionIds)], note: syntheticProjectionNote }).slice(0, 800))
  log('SYNTHETIC_PROJECTION', { note: syntheticProjectionNote, tasks: 3, matchedMembers: ['child-copy', 'child-review'], unassignedMembers: ['child-extra'] })

  // ---------- 00. Light baseline in all three views ----------
  const baselineTheme = await captureThemeState()
  check('initial official theme is system/light with no dark attribute', baselineTheme.themeSource === 'system' && baselineTheme.bodyDark === false && baselineTheme.colorScheme === 'light' && baselineTheme.rootLuminance > 0.7, JSON.stringify(baselineTheme).slice(0, 900))
  const baselineStyles = {}
  for (const mode of ['plane', 'island', 'group']) {
    await setMode(mode)
    await resetScroll()
    const state = await layoutState()
    assertTabsContract(`baseline light 1440 ${mode}`, state, mode)
    assertHorizontalFit(`baseline light 1440 ${mode}`, state, 1440, mode)
    const styles = await collectStyles(mode)
    baselineStyles[mode] = styles
    styleSnapshots[`baseline-light-1440-${mode}`] = styleSummaryOf(styles)
    assertContrast(`baseline light 1440 ${mode}`, styles, 'light')
    await screenshot(`theme00-light-${mode}-1440.png`)
  }
  await setMode('plane')
  await resetScroll()

  // ---------- 01. Official Settings -> Appearance real clicks ----------
  const themeStates = { initial: baselineTheme }
  await openSettings()
  const beforeButtons = await themeButtons()
  const dialogInfo = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]')
    const r = dialog?.getBoundingClientRect()
    return {
      role: dialog?.getAttribute('role'),
      ariaLabel: dialog?.getAttribute('aria-label'),
      rect: r ? { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) } : null,
      textHasGeneral: dialog?.innerText.includes('通用设置') === true,
      textHasAppearance: dialog?.innerText.includes('外观') === true,
    }
  })
  themeStates.settingsBefore = { dialog: dialogInfo, buttons: beforeButtons }
  check('official Settings opens the real dialog containing General/Appearance', dialogInfo.role === 'dialog' && dialogInfo.textHasGeneral && dialogInfo.textHasAppearance, JSON.stringify(dialogInfo))
  check('official Appearance exposes three real clickable controls: 浅色 / 深色 / 跟随系统',
    beforeButtons.length === 3
    && ['浅色', '深色', '跟随系统'].every((label) => beforeButtons.some((b) => b.text === label && b.width > 20 && b.height > 20 && b.hit))
    && beforeButtons.find((b) => b.text === '跟随系统')?.pressed === 'true',
    JSON.stringify(beforeButtons))

  // Real click: dark.
  await page.locator('[role="dialog"]').getByRole('button', { name: '深色', exact: true }).click()
  await page.waitForFunction(() => document.body.hasAttribute('data-ds-dark-theme') && document.documentElement.getAttribute('data-ds-theme-source') === 'dark', null, { timeout: 8000 })
  await page.waitForTimeout(650)
  const darkInSettings = await captureThemeState()
  const darkButtons = await themeButtons()
  themeStates.darkInSettings = { ...darkInSettings, buttons: darkButtons }
  check('real click on official 深色 toggles official dark attribute and theme source', darkInSettings.bodyDark === true && darkInSettings.themeSource === 'dark' && darkInSettings.colorScheme === 'dark', JSON.stringify({ themeSource: darkInSettings.themeSource, colorScheme: darkInSettings.colorScheme, bodyDark: darkInSettings.bodyDark, htmlAttrs: darkInSettings.htmlAttrs, bodyAttrs: darkInSettings.bodyAttrs }).slice(0, 1200))
  check('official 深色 button becomes pressed and others unpressed', darkButtons.find((b) => b.text === '深色')?.pressed === 'true'
    && darkButtons.filter((b) => b.text !== '深色').every((b) => b.pressed === 'false'), JSON.stringify(darkButtons))
  check('official dark theme changes brand token variables and the dark root background behind settings', darkInSettings.brandPrimary !== baselineTheme.brandPrimary
    && darkInSettings.rootBg !== baselineTheme.rootBg && darkInSettings.rootLuminance <= 0.05,
    JSON.stringify({ lightBrand: baselineTheme.brandPrimary, darkBrand: darkInSettings.brandPrimary, lightRoot: baselineTheme.rootBg, darkRoot: darkInSettings.rootBg, luminance: darkInSettings.rootLuminance }))
  await screenshot('theme01-settings-dark-1440.png')
  await closeSettings()
  const darkHome = await captureThemeState()
  themeStates.darkHome = darkHome
  check('closing official Settings keeps the dark theme applied to the homepage', darkHome.bodyDark === true && darkHome.themeSource === 'dark' && darkHome.colorScheme === 'dark' && darkHome.rootBg === darkInSettings.rootBg, JSON.stringify({ rootBg: darkHome.rootBg, titleColor: darkHome.titleColor, themeSource: darkHome.themeSource }))
  check('real official dark click changes root/detail surfaces and title text colors',
    darkHome.rootBg !== baselineTheme.rootBg && darkHome.detailBg !== baselineTheme.detailBg
    && darkHome.titleColor !== baselineTheme.titleColor && darkHome.rootColor !== baselineTheme.rootColor
    && darkHome.rootLuminance <= 0.05 && darkHome.detailLuminance <= 0.08 && darkHome.titleLuminance > 0.5,
    JSON.stringify({ light: { rootBg: baselineTheme.rootBg, detailBg: baselineTheme.detailBg, title: baselineTheme.titleColor }, dark: { rootBg: darkHome.rootBg, detailBg: darkHome.detailBg, title: darkHome.titleColor, rootLum: darkHome.rootLuminance, detailLum: darkHome.detailLuminance } }))
  check('dark root background is the official dark base rgb(21,21,23) within tolerance 6', darkHome.rootDistanceFromOfficialDark !== null && darkHome.rootDistanceFromOfficialDark <= 6, JSON.stringify({ rootBg: darkHome.rootBg, distance: darkHome.rootDistanceFromOfficialDark }))

  // Dark matrix in all three views.
  const darkStyles = {}
  for (const mode of ['plane', 'island', 'group']) {
    await setMode(mode)
    await resetScroll()
    const state = await layoutState()
    assertTabsContract(`dark 1440 ${mode}`, state, mode)
    assertHorizontalFit(`dark 1440 ${mode}`, state, 1440, mode)
    const styles = await collectStyles(mode)
    darkStyles[mode] = styles
    styleSnapshots[`theme-dark-1440-${mode}`] = styleSummaryOf(styles)
    assertContrast(`dark 1440 ${mode}`, styles, 'dark')
    check(`dark 1440 ${mode}: root/detail/card/title colors differ from baseline light`,
      styles.surfaces.root.rgba !== baselineStyles[mode].surfaces.root.rgba
      && styles.surfaces.detail.rgba !== baselineStyles[mode].surfaces.detail.rgba
      && styles.surfaces.card.rgba !== baselineStyles[mode].surfaces.card.rgba
      && styles.items.find((i) => i.sel === '.no996-s3__title')?.color !== baselineStyles[mode].items.find((i) => i.sel === '.no996-s3__title')?.color,
      JSON.stringify({ dark: styles.surfaces, light: baselineStyles[mode].surfaces }))
    await screenshot(`theme02-dark-${mode}-1440.png`)
  }
  await setMode('plane')
  await resetScroll()

  // Reload persistence for official theme preference.
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 30000 })
  await waitProjection()
  await page.waitForTimeout(900)
  const reloaded = await captureThemeState()
  themeStates.reloadedDark = reloaded
  const reloadedExtra = await page.evaluate(() => ({
    selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node') ?? null,
    adopted: document.querySelector('[data-stage3-adoption]')?.getAttribute('data-stage3-adoption') ?? null,
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode') ?? null,
    titleText: document.querySelector('.no996-s3__title')?.textContent ?? null,
  }))
  check('official dark preference and adopted template survive a real page reload', reloaded.themeSource === 'dark' && reloaded.bodyDark === true && reloaded.colorScheme === 'dark'
    && reloaded.rootBg === darkHome.rootBg && reloadedExtra.adopted === 'adopted' && reloadedExtra.titleText?.includes('品牌整案交付组'),
    JSON.stringify({ reloaded: { themeSource: reloaded.themeSource, bodyDark: reloaded.bodyDark, rootBg: reloaded.rootBg, extra: reloadedExtra } }))
  log('RELOAD_DARK', { reloaded: { themeSource: reloaded.themeSource, bodyDark: reloaded.bodyDark, rootBg: reloaded.rootBg, titleColor: reloaded.titleColor }, extra: reloadedExtra })
  await selectCopywriter()
  await screenshot('theme03-dark-reloaded-1440.png')
  await openSettings()
  const reloadedButtons = await themeButtons()
  check('official Appearance shows 深色 still selected after reload', reloadedButtons.find((b) => b.text === '深色')?.pressed === 'true', JSON.stringify(reloadedButtons))

  // Real click: light.
  await page.locator('[role="dialog"]').getByRole('button', { name: '浅色', exact: true }).click()
  await page.waitForFunction(() => !document.body.hasAttribute('data-ds-dark-theme') && document.documentElement.getAttribute('data-ds-theme-source') === 'light', null, { timeout: 8000 })
  await page.waitForTimeout(650)
  const lightInSettings = await captureThemeState()
  const lightButtons = await themeButtons()
  themeStates.lightInSettings = { ...lightInSettings, buttons: lightButtons }
  check('real click on official 浅色 removes the dark attribute and sets theme source light', lightInSettings.bodyDark === false && lightInSettings.themeSource === 'light' && lightInSettings.colorScheme === 'light', JSON.stringify({ themeSource: lightInSettings.themeSource, colorScheme: lightInSettings.colorScheme, bodyDark: lightInSettings.bodyDark }))
  check('official 浅色 button becomes pressed and others unpressed', lightButtons.find((b) => b.text === '浅色')?.pressed === 'true'
    && lightButtons.filter((b) => b.text !== '浅色').every((b) => b.pressed === 'false'), JSON.stringify(lightButtons))
  await screenshot('theme04-settings-light-1440.png')
  await closeSettings()
  const lightRestoredHome = await captureThemeState()
  themeStates.lightRestoredHome = lightRestoredHome
  check('closing Settings restores the light homepage: surfaces, text color and brand tokens match the baseline',
    lightRestoredHome.bodyDark === false && lightRestoredHome.themeSource === 'light' && lightRestoredHome.colorScheme === 'light'
    && lightRestoredHome.rootBg === baselineTheme.rootBg && lightRestoredHome.titleColor === baselineTheme.titleColor
    && lightRestoredHome.detailBg === baselineTheme.detailBg && lightRestoredHome.brandPrimary === baselineTheme.brandPrimary,
    JSON.stringify({ baseline: { rootBg: baselineTheme.rootBg, title: baselineTheme.titleColor, detail: baselineTheme.detailBg, brand: baselineTheme.brandPrimary }, restored: { rootBg: lightRestoredHome.rootBg, title: lightRestoredHome.titleColor, detail: lightRestoredHome.detailBg, brand: lightRestoredHome.brandPrimary } }))

  const restoredStyles = {}
  for (const mode of ['plane', 'island', 'group']) {
    await setMode(mode)
    await resetScroll()
    const state = await layoutState()
    assertTabsContract(`restored light 1440 ${mode}`, state, mode)
    assertHorizontalFit(`restored light 1440 ${mode}`, state, 1440, mode)
    const styles = await collectStyles(mode)
    restoredStyles[mode] = styles
    styleSnapshots[`theme-light-restored-1440-${mode}`] = styleSummaryOf(styles)
    assertContrast(`restored light 1440 ${mode}`, styles, 'light')
    check(`restored light 1440 ${mode}: computed surfaces/colors match baseline light`,
      styles.surfaces.root.rgba === baselineStyles[mode].surfaces.root.rgba
      && styles.surfaces.detail.rgba === baselineStyles[mode].surfaces.detail.rgba
      && styles.surfaces.card.rgba === baselineStyles[mode].surfaces.card.rgba
      && styles.items.find((i) => i.sel === '.no996-s3__title')?.color === baselineStyles[mode].items.find((i) => i.sel === '.no996-s3__title')?.color,
      JSON.stringify({ restored: styles.surfaces, baseline: baselineStyles[mode].surfaces }))
    if (mode === 'group') {
      check('restored light 1440 group: selected chip and collaboration surface match baseline',
        styles.surfaces.selectedChip?.rgba === baselineStyles.group.surfaces.selectedChip?.rgba
        && styles.surfaces.collab?.rgba === baselineStyles.group.surfaces.collab?.rgba,
        JSON.stringify({ restored: { chip: styles.surfaces.selectedChip, collab: styles.surfaces.collab }, baseline: { chip: baselineStyles.group.surfaces.selectedChip, collab: baselineStyles.group.surfaces.collab } }))
    }
    await screenshot(`theme05-light-${mode}-1440.png`)
  }
  await setMode('plane')
  await resetScroll()

  // Bonus: real click 跟随系统 + Playwright emulateMedia (OS color scheme), no body/localStorage tampering.
  await openSettings()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(450)
  const systemDarkBeforeClick = await captureThemeState()
  themeStates.systemDarkBeforeFollowClick = systemDarkBeforeClick
  check('with explicit 浅色 selected, emulated dark OS scheme alone does not override the explicit preference', systemDarkBeforeClick.themeSource === 'light' && systemDarkBeforeClick.bodyDark === false, JSON.stringify({ source: systemDarkBeforeClick.themeSource, bodyDark: systemDarkBeforeClick.bodyDark }))
  await page.locator('[role="dialog"]').getByRole('button', { name: '跟随系统', exact: true }).click()
  await page.waitForFunction(() => document.body.hasAttribute('data-ds-dark-theme') && document.documentElement.getAttribute('data-ds-theme-source') === 'system', null, { timeout: 8000 })
  await page.waitForTimeout(600)
  const followDark = await captureThemeState()
  const followDarkButtons = await themeButtons()
  themeStates.followSystemDark = { ...followDark, buttons: followDarkButtons }
  check('real click on official 跟随系统 follows emulated dark OS scheme and applies dark tokens', followDark.themeSource === 'system' && followDark.bodyDark === true && followDark.rootLuminance <= 0.05 && followDarkButtons.find((b) => b.text === '跟随系统')?.pressed === 'true', JSON.stringify({ themeSource: followDark.themeSource, bodyDark: followDark.bodyDark, rootBg: followDark.rootBg, buttons: followDarkButtons }))
  await screenshot('theme06-follow-system-dark-1440.png')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.waitForFunction(() => !document.body.hasAttribute('data-ds-dark-theme') && document.documentElement.getAttribute('data-ds-theme-source') === 'system', null, { timeout: 8000 })
  await page.waitForTimeout(600)
  const followLight = await captureThemeState()
  themeStates.followSystemLight = followLight
  check('changing OS media back to light updates the follow-system page back to light tokens', followLight.themeSource === 'system' && followLight.bodyDark === false && followLight.rootBg === baselineTheme.rootBg, JSON.stringify({ themeSource: followLight.themeSource, bodyDark: followLight.bodyDark, rootBg: followLight.rootBg }))
  await page.locator('[role="dialog"]').getByRole('button', { name: '浅色', exact: true }).click()
  await page.waitForFunction(() => document.documentElement.getAttribute('data-ds-theme-source') === 'light' && !document.body.hasAttribute('data-ds-dark-theme'), null, { timeout: 8000 })
  await page.waitForTimeout(500)
  themeStates.finalExplicitLight = await captureThemeState()
  check('final official click restores explicit 浅色 preference before sidebar/narrow checks', themeStates.finalExplicitLight.themeSource === 'light' && themeStates.finalExplicitLight.bodyDark === false && themeStates.finalExplicitLight.rootBg === baselineTheme.rootBg, JSON.stringify({ source: themeStates.finalExplicitLight.themeSource, rootBg: themeStates.finalExplicitLight.rootBg }))
  await closeSettings()
  await page.waitForTimeout(400)

  // ---------- Sidebar snapshots (official rail / drawer) ----------
  const sidebarSnapshot = () => page.evaluate(() => {
    const r2 = (n) => Math.round(n * 10) / 10
    const col = document.querySelector('[class*="sidebarCol"]')
    const frame = col?.closest('[class*="_frame"]') ?? document.querySelector('[class*="_frame"]')
    const rectOf = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      return {
        x: r2(r.x), y: r2(r.y), left: r2(r.left), top: r2(r.top), right: r2(r.right), bottom: r2(r.bottom),
        width: r2(r.width), height: r2(r.height), display: s.display, visibility: s.visibility, opacity: s.opacity, transform: s.transform,
      }
    }
    const hitOf = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return false
      const c = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return Boolean(c && (c === el || el.contains(c)))
    }
    const toggle = document.querySelector('[data-sidebar-toggle]')
    const opener = document.querySelector('[data-sidebar-opener]')
    const trigger = document.querySelector('[data-no996-space-switch]')
    const switcherRoot = document.querySelector('[data-no996-space-switcher-root]')
    const drawerDialog = document.querySelector('[role="dialog"][aria-label]')
    const mask = document.querySelector('[data-sidebar-mask]')
    const active = document.activeElement
    return {
      viewport: [innerWidth, innerHeight],
      frame: frame ? { className: frame.className, drawer: frame.hasAttribute('data-sidebar-drawer'), collapsed: frame.hasAttribute('data-sidebar-collapsed'), sidebarCollapsedAttr: frame.getAttribute('data-sidebar-collapsed'), instant: frame.hasAttribute('data-sidebar-instant') } : null,
      col: rectOf(col),
      toggle: toggle ? { label: toggle.getAttribute('aria-label'), ...rectOf(toggle), hit: hitOf(toggle) } : null,
      opener: opener ? { label: opener.getAttribute('aria-label'), ...rectOf(opener), hit: hitOf(opener) } : null,
      switcherClass: switcherRoot?.className ?? null,
      trigger: trigger ? { label: trigger.getAttribute('aria-label'), text: trigger.textContent, state: trigger.getAttribute('data-no996-space-switch-state'), expanded: trigger.getAttribute('aria-expanded'), ...rectOf(trigger), hit: hitOf(trigger) } : null,
      drawerDialog: drawerDialog ? { role: drawerDialog.getAttribute('role'), ariaModal: drawerDialog.getAttribute('aria-modal'), ariaLabel: drawerDialog.getAttribute('aria-label'), ...rectOf(drawerDialog) } : null,
      mask: mask ? { ...rectOf(mask), pointerEvents: getComputedStyle(mask).pointerEvents } : null,
      active: active ? {
        tag: active.tagName,
        label: active.getAttribute('aria-label'),
        isToggle: active.hasAttribute('data-sidebar-toggle'),
        isOpener: active.hasAttribute('data-sidebar-opener'),
        isSwitch: active.hasAttribute('data-no996-space-switch'),
        inDrawer: drawerDialog ? drawerDialog.contains(active) : null,
      } : null,
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
    }
  })

  const switchDialogSnapshot = () => page.evaluate(() => {
    const d = document.querySelector('[data-no996-space-switch-dialog]')
    if (!d) return null
    const r = d.getBoundingClientRect()
    const buttons = [...d.querySelectorAll('button')].map((b) => {
      const br = b.getBoundingClientRect()
      const c = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2)
      return {
        action: b.getAttribute('data-no996-space-action') ?? b.getAttribute('aria-label') ?? b.innerText.trim().slice(0, 30),
        left: Math.round(br.left * 10) / 10, top: Math.round(br.top * 10) / 10,
        right: Math.round(br.right * 10) / 10, bottom: Math.round(br.bottom * 10) / 10,
        hit: Boolean(c && (c === b || b.contains(c))),
      }
    })
    return {
      role: d.getAttribute('role'),
      ariaLabel: d.getAttribute('aria-label'),
      x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10,
      width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10,
      right: Math.round(r.right * 10) / 10, bottom: Math.round(r.bottom * 10) / 10,
      inViewport: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      scrollWidth: d.scrollWidth, clientWidth: d.clientWidth,
      text: d.innerText,
      buttons,
      focusedInside: d.contains(document.activeElement),
    }
  })

  // ---------- 02. 1440 sidebar collapse / rail / space dialog / restore ----------
  const narrowResults = { sidebar1440: {}, rail820: {}, responsive: {}, drawer390: {} }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(600)
  await setMode('plane')
  await resetScroll()
  const wide1440 = await sidebarSnapshot()
  narrowResults.sidebar1440.wide = wide1440
  check('1440 light: official sidebar starts wide at 280px with accessible wide SpaceSwitcher',
    wide1440.frame?.collapsed === false && wide1440.col?.width >= 270 && wide1440.col.width <= 290
    && wide1440.toggle?.label === '收起侧边栏' && wide1440.toggle?.hit === true
    && wide1440.switcherClass?.includes('is-wide')
    && wide1440.trigger?.width > 200 && wide1440.trigger?.height >= 40
    && wide1440.trigger?.label?.includes('默认工作区') && wide1440.trigger?.state === 'ready'
    && wide1440.trigger?.text?.includes('当前空间') && wide1440.trigger?.text?.includes('默认工作区'),
    JSON.stringify(wide1440).slice(0, 1400))
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(650)
  const rail1440 = await sidebarSnapshot()
  narrowResults.sidebar1440.rail = rail1440
  check('1440 light: real click on official sidebar toggle collapses to 56px rail and keeps focus on toggle',
    rail1440.frame?.collapsed === true && rail1440.col?.width >= 54 && rail1440.col.width <= 58
    && rail1440.toggle?.label === '打开侧边栏' && rail1440.toggle?.hit === true
    && rail1440.active?.isToggle === true && rail1440.active?.label === '打开侧边栏',
    JSON.stringify(rail1440).slice(0, 1400))
  check('1440 light rail: SpaceSwitcher stays an accessible 38x38 icon trigger with space name',
    rail1440.switcherClass?.includes('is-rail') === true
    && rail1440.trigger?.width === 38 && rail1440.trigger?.height === 38
    && rail1440.trigger?.state === 'ready' && rail1440.trigger?.hit === true
    && rail1440.trigger?.label?.includes('默认工作区') && rail1440.trigger?.text?.trim() === '',
    JSON.stringify({ switcherClass: rail1440.switcherClass, trigger: rail1440.trigger }).slice(0, 1000))
  await screenshot('sidebar-rail-1440.png')
  // Open the rail SpaceSwitcher dialog via real click.
  await page.locator('[data-no996-space-switch]').click()
  await page.waitForSelector('[data-no996-space-switch-dialog]', { timeout: 6000 })
  await page.waitForTimeout(250)
  const railDialog1440 = await switchDialogSnapshot()
  narrowResults.sidebar1440.railDialog = railDialog1440
  check('1440 light rail: SpaceSwitcher dialog is accessible, fully inside viewport, not horizontally clipped',
    railDialog1440.role === 'dialog' && railDialog1440.ariaLabel === '切换工作空间'
    && railDialog1440.inViewport && railDialog1440.width > 250 && railDialog1440.height > 150
    && railDialog1440.scrollWidth <= railDialog1440.clientWidth + 1
    && railDialog1440.text.includes('当前后台空间') && railDialog1440.text.includes('默认工作区')
    && railDialog1440.text.includes('只切换后台工作空间')
    && railDialog1440.buttons.length >= 3 && railDialog1440.buttons.every((b) => b.left >= -1 && b.right <= 1441 && b.top >= -1 && b.bottom <= 901 && b.hit),
    JSON.stringify(railDialog1440).slice(0, 1500))
  await screenshot('space-dialog-rail-1440.png')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-no996-space-switch-dialog]'), null, { timeout: 6000 })
  await page.waitForTimeout(250)
  const afterRailEscape = await sidebarSnapshot()
  narrowResults.sidebar1440.afterEscape = afterRailEscape
  check('1440 light rail: Escape closes the space dialog and returns focus to its 38px trigger',
    afterRailEscape.frame?.collapsed === true && afterRailEscape.active?.isSwitch === true
    && afterRailEscape.active?.label?.includes('默认工作区'), JSON.stringify(afterRailEscape.active))
  // Real click on the rail toggle restores wide sidebar and focus lands on it.
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(650)
  const restored1440 = await sidebarSnapshot()
  narrowResults.sidebar1440.restored = restored1440
  check('1440 light: real click on rail toggle restores the wide sidebar and wide SpaceSwitcher',
    restored1440.frame?.collapsed === false && restored1440.col?.width >= 270
    && restored1440.switcherClass?.includes('is-wide') === true
    && restored1440.trigger?.width > 200 && restored1440.trigger?.text?.includes('默认工作区')
    && restored1440.toggle?.label === '收起侧边栏', JSON.stringify(restored1440).slice(0, 1200))
  await screenshot('sidebar-restored-1440.png')

  // ---------- 03. 820 rail: auto-collapsed then manual expand via official toggle ----------
  await page.setViewportSize({ width: 820, height: 900 })
  await page.waitForTimeout(850)
  await setMode('plane')
  await resetScroll()
  const auto820 = await sidebarSnapshot()
  narrowResults.rail820.auto = auto820
  check('820 light: official sidebar auto-collapses to a 56px rail with visible 打开侧边栏 toggle and 38px trigger',
    auto820.frame?.drawer === false && auto820.frame?.collapsed === true
    && auto820.col?.width >= 54 && auto820.col.width <= 58
    && auto820.toggle?.label === '打开侧边栏' && auto820.toggle?.hit === true
    && auto820.switcherClass?.includes('is-rail') === true
    && auto820.trigger?.width === 38 && auto820.trigger?.height === 38 && auto820.trigger?.hit === true
    && auto820.trigger?.label?.includes('默认工作区') && auto820.trigger?.state === 'ready'
    && auto820.docScrollWidth <= 821,
    JSON.stringify(auto820).slice(0, 1400))
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(700)
  const expanded820 = await sidebarSnapshot()
  narrowResults.rail820.expanded = expanded820
  const layout820expanded = await layoutState()
  check('820 light: real click on official toggle manually expands the rail to 280px wide sidebar',
    expanded820.frame?.drawer === false && expanded820.frame?.collapsed === false
    && expanded820.col?.width >= 270 && expanded820.col.width <= 290
    && expanded820.toggle?.label === '收起侧边栏'
    && expanded820.switcherClass?.includes('is-wide') === true
    && expanded820.trigger?.width > 200 && expanded820.trigger?.text?.includes('当前空间')
    && expanded820.trigger?.text?.includes('默认工作区')
    && expanded820.docScrollWidth <= 821,
    JSON.stringify(expanded820).slice(0, 1400))
  assertTabsContract('820 light manual-expanded sidebar', layout820expanded, 'plane')
  assertHorizontalFit('820 light manual-expanded sidebar', layout820expanded, 820, 'plane')
  await screenshot('sidebar-expanded-820.png')
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(700)
  const recollapsed820 = await sidebarSnapshot()
  narrowResults.rail820.recollapsed = recollapsed820
  check('820 light: real click again collapses back to the 56px rail and 38px SpaceSwitcher',
    recollapsed820.frame?.drawer === false && recollapsed820.frame?.collapsed === true
    && recollapsed820.col?.width >= 54 && recollapsed820.col.width <= 58
    && recollapsed820.toggle?.label === '打开侧边栏'
    && recollapsed820.switcherClass?.includes('is-rail') === true
    && recollapsed820.trigger?.width === 38 && recollapsed820.trigger?.height === 38,
    JSON.stringify(recollapsed820).slice(0, 1200))
  await resetScroll()

  // ---------- 04. 700px drawer-breakpoint check + narrow <560 viewports (480 / 390) ----------
  await page.setViewportSize({ width: 700, height: 900 })
  await page.waitForTimeout(850)
  await setMode('plane')
  await resetScroll()
  const layout700 = await layoutState()
  assertTabsContract('700 light plane', layout700, 'plane')
  assertHorizontalFit('700 light plane', layout700, 700, 'plane')
  const side700 = await sidebarSnapshot()
  narrowResults.responsive['700-sidebar'] = side700
  check('700 light (drawer breakpoint <768): official sidebar is a hidden drawer with a real 28px hit-testable opener',
    side700.frame?.drawer === true && side700.frame?.collapsed === true
    && Boolean(side700.col && side700.col.x <= -270 && side700.col.visibility === 'hidden')
    && side700.opener?.label === '打开侧边栏' && side700.opener?.width === 28 && side700.opener?.height === 28 && side700.opener?.hit === true
    && side700.toggle?.hit === false && side700.docScrollWidth <= 701 && side700.bodyScrollWidth <= 701,
    JSON.stringify(side700).slice(0, 1500))

  for (const [width, height] of [[480, 800], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(850)
    for (const mode of ['plane', 'island', 'group']) {
      await setMode(mode)
      await resetScroll()
      const state = await layoutState()
      const tag = `${width}x${height} light ${mode}`
      narrowResults.responsive[`${width}-${mode}`] = {
        viewport: state.viewport,
        docScrollWidth: state.docScrollWidth,
        bodyScrollWidth: state.bodyScrollWidth,
        root: state.root && { x: state.root.x, right: state.root.right, width: state.root.width, scrollWidth: state.root.scrollWidth, clientWidth: state.root.clientWidth },
        stage: state.stage && { x: state.stage.x, right: state.stage.right, width: state.stage.width, scrollWidth: state.stage.scrollWidth, clientWidth: state.stage.clientWidth },
        detail: state.detail && { x: state.detail.x, right: state.detail.right, width: state.detail.width, scrollWidth: state.detail.scrollWidth, clientWidth: state.detail.clientWidth, h2: state.detail.h2, headText: state.detail.headText },
        collab: state.collab && { x: state.collab.x, right: state.collab.right, width: state.collab.width, scrollWidth: state.collab.scrollWidth, clientWidth: state.collab.clientWidth, status: state.collab.status, maxDescendantRight: state.collab.descendants?.maxRight },
        tabs: state.tabs.map((tab) => ({ id: tab.id, left: tab.left, right: tab.right, top: tab.top, bottom: tab.bottom, selected: tab.selected })),
        modesWrap: state.modesWrap && { left: state.modesWrap.left, right: state.modesWrap.right, scrollWidth: state.modesWrap.scrollWidth, clientWidth: state.modesWrap.clientWidth },
      }
      assertTabsContract(tag, state, mode)
      assertHorizontalFit(tag, state, width, mode)
      if (mode === 'plane') {
        await screenshot(`narrow-${width}-plane.png`)
      } else if (mode === 'island') {
        await scrollIntoView('.no996-s3-island__canvas')
        await screenshot(`narrow-${width}-island.png`)
        await resetScroll()
      } else {
        await screenshot(`narrow-${width}-group.png`)
        await scrollIntoView('.no996-collab')
        await screenshot(`narrow-${width}-group-collab.png`)
        await resetScroll()
      }
    }
  }

  // ---------- 05. 390x844 drawer open / space dialog / close + focus return ----------
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(850)
  await setMode('plane')
  await resetScroll()
  const drawerClosed390 = await sidebarSnapshot()
  narrowResults.drawer390.closed = drawerClosed390
  check('390x844 light: official sidebar is an auto-hidden drawer; only the 28px 打开侧边栏 opener is visible and hit-testable',
    drawerClosed390.frame?.drawer === true && drawerClosed390.frame?.collapsed === true
    && Boolean(drawerClosed390.col && drawerClosed390.col.x <= -270 && drawerClosed390.col.visibility === 'hidden')
    && drawerClosed390.opener?.label === '打开侧边栏' && drawerClosed390.opener?.width === 28 && drawerClosed390.opener?.height === 28 && drawerClosed390.opener?.hit === true
    && drawerClosed390.toggle?.hit === false && drawerClosed390.trigger?.hit === false
    && drawerClosed390.trigger?.visibility === 'hidden'
    && drawerClosed390.docScrollWidth <= 391 && drawerClosed390.bodyScrollWidth <= 391,
    JSON.stringify(drawerClosed390).slice(0, 1600))
  await screenshot('narrow-390-drawer-closed.png')
  await page.locator('[data-sidebar-opener]').click()
  await page.waitForTimeout(780)
  const drawerOpen390 = await sidebarSnapshot()
  narrowResults.drawer390.open = drawerOpen390
  check('390x844 light: real click on 打开侧边栏 opens the 280px overlay drawer with modal semantics and focus inside',
    drawerOpen390.frame?.drawer === true && drawerOpen390.frame?.collapsed === false
    && drawerOpen390.drawerDialog?.role === 'dialog' && drawerOpen390.drawerDialog?.ariaModal === 'true' && drawerOpen390.drawerDialog?.ariaLabel === '导航'
    && drawerOpen390.drawerDialog?.x >= 0 && drawerOpen390.drawerDialog?.right <= 390 && drawerOpen390.drawerDialog?.y >= 0 && drawerOpen390.drawerDialog?.bottom <= 844
    && drawerOpen390.drawerDialog?.width >= 270 && drawerOpen390.drawerDialog?.width <= 290
    && drawerOpen390.toggle?.label === '收起侧边栏' && drawerOpen390.toggle?.hit === true
    && drawerOpen390.mask?.opacity === '1' && drawerOpen390.mask?.pointerEvents === 'auto'
    && drawerOpen390.active?.inDrawer === true
    && drawerOpen390.switcherClass?.includes('is-wide') === true
    && drawerOpen390.trigger?.width > 200 && drawerOpen390.trigger?.hit === true
    && drawerOpen390.trigger?.text?.includes('当前空间') && drawerOpen390.trigger?.text?.includes('默认工作区')
    && drawerOpen390.trigger?.right <= 390 && drawerOpen390.docScrollWidth <= 391,
    JSON.stringify(drawerOpen390).slice(0, 1800))
  await screenshot('narrow-390-drawer-open.png')
  // Space dialog inside the open drawer fits the 390px viewport and remains operable.
  await page.locator('[data-no996-space-switch]').click()
  await page.waitForSelector('[data-no996-space-switch-dialog]', { timeout: 6000 })
  await page.waitForTimeout(250)
  const drawerSpaceDialog390 = await switchDialogSnapshot()
  narrowResults.drawer390.spaceDialog = drawerSpaceDialog390
  check('390x844 drawer: SpaceSwitcher dialog fits the 390px viewport and exposes accessible clickable controls',
    drawerSpaceDialog390.role === 'dialog' && drawerSpaceDialog390.ariaLabel === '切换工作空间'
    && drawerSpaceDialog390.inViewport && drawerSpaceDialog390.width >= 280 && drawerSpaceDialog390.width <= 320
    && drawerSpaceDialog390.scrollWidth <= drawerSpaceDialog390.clientWidth + 1
    && drawerSpaceDialog390.text.includes('当前后台空间') && drawerSpaceDialog390.text.includes('默认工作区')
    && drawerSpaceDialog390.buttons.length >= 3
    && drawerSpaceDialog390.buttons.every((b) => b.left >= -1 && b.right <= 391 && b.top >= -1 && b.bottom <= 845 && b.hit),
    JSON.stringify(drawerSpaceDialog390).slice(0, 1600))
  await screenshot('narrow-390-drawer-space-dialog.png')
  await page.locator('[data-no996-space-switch-dialog] [aria-label="关闭切换空间面板"]').click()
  await page.waitForFunction(() => !document.querySelector('[data-no996-space-switch-dialog]'), null, { timeout: 6000 })
  await page.waitForTimeout(260)
  const drawerAfterPopoverClose = await sidebarSnapshot()
  narrowResults.drawer390.afterPopoverClose = drawerAfterPopoverClose
  check('390x844 drawer: closing the space dialog returns focus to the SpaceSwitcher trigger and keeps the drawer open',
    drawerAfterPopoverClose.frame?.collapsed === false && drawerAfterPopoverClose.active?.isSwitch === true
    && drawerAfterPopoverClose.trigger?.expanded === 'false',
    JSON.stringify({ collapsed: drawerAfterPopoverClose.frame?.collapsed, active: drawerAfterPopoverClose.active, expanded: drawerAfterPopoverClose.trigger?.expanded }))
  // Real click on the in-drawer 收起侧边栏 toggle closes the drawer and returns focus to the opener.
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(780)
  const drawerClosedAfter390 = await sidebarSnapshot()
  narrowResults.drawer390.closedAfter = drawerClosedAfter390
  check('390x844 light: real click on 收起侧边栏 closes the drawer, hides the mask and returns focus to the 28px opener',
    drawerClosedAfter390.frame?.drawer === true && drawerClosedAfter390.frame?.collapsed === true
    && Boolean(drawerClosedAfter390.col && drawerClosedAfter390.col.x <= -270 && drawerClosedAfter390.col.visibility === 'hidden')
    && drawerClosedAfter390.mask?.opacity === '0' && drawerClosedAfter390.mask?.pointerEvents === 'none'
    && drawerClosedAfter390.opener?.hit === true
    && drawerClosedAfter390.active?.isOpener === true && drawerClosedAfter390.active?.label === '打开侧边栏'
    && drawerClosedAfter390.docScrollWidth <= 391,
    JSON.stringify(drawerClosedAfter390).slice(0, 1600))
  await screenshot('narrow-390-drawer-closed-after.png')

  // ---------- 06. Real WebGL2 context loss, restore request, fallback and UI recovery ----------
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(900)
  await setMode('plane')
  await resetScroll()
  const contextLost = { memoryNote: 'performance.memory is JS heap only (Chrome --enable-precise-memory-info); it is not GPU memory and was not forced to GC.' }
  const memorySample = () => page.evaluate(() => performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize, limit: performance.memory.jsHeapSizeLimit } : null)
  const heapSamples = {}
  heapSamples.planeBaseline = await memorySample()
  const prePlane = await page.evaluate(() => ({
    canvasAll: document.querySelectorAll('canvas').length,
    islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    homeIsland: document.querySelectorAll('.home-island').length,
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
    selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
    selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
    title: document.querySelector('.no996-s3__title')?.textContent,
  }))
  contextLost.prePlane = prePlane
  check('context baseline: plane view has zero canvases/islands, copywriter selected and page healthy',
    prePlane.canvasAll === 0 && prePlane.islandCanvas === 0 && prePlane.homeIsland === 0
    && prePlane.mode === 'plane' && prePlane.detail === '文案岗' && prePlane.selectedRole === 'copywriter'
    && prePlane.selectedTab === 'plane' && prePlane.title?.includes('品牌整案交付组'),
    JSON.stringify(prePlane))
  await screenshot('ctx01-plane-baseline-1440.png')

  await setMode('island')
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 12000 })
  await page.waitForTimeout(1250)
  const ctxPre = await page.evaluate(() => {
    const canvas = document.querySelector('.no996-s3-island__canvas canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    const ext = gl.getExtension('WEBGL_lose_context')
    window.__ctx08 = { canvas, gl, ext, lost: [], restored: [] }
    canvas.addEventListener('webglcontextlost', (event) => {
      window.__ctx08.lost.push({
        type: event.type, cancelable: event.cancelable, defaultPrevented: event.defaultPrevented,
        bubbles: event.bubbles, isTrusted: event.isTrusted, timeStamp: Math.round(event.timeStamp),
      })
    })
    canvas.addEventListener('webglcontextrestored', (event) => {
      window.__ctx08.restored.push({ type: event.type, isTrusted: event.isTrusted, timeStamp: Math.round(event.timeStamp) })
    })
    const r = canvas.getBoundingClientRect()
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      tags: document.querySelectorAll('.home-island__tag').length,
      selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id') ?? null,
      canvasAttr: { width: canvas.width, height: canvas.height },
      canvasRect: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) },
      glType: gl.constructor.name,
      version: gl.getParameter(gl.VERSION),
      renderer: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      isLost: gl.isContextLost(),
      extAvailable: Boolean(ext),
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize } : null,
    }
  })
  contextLost.pre = ctxPre
  heapSamples.islandMounted = await memorySample()
  log('CTX_PRE', ctxPre)
  check('real 3D view mounts exactly one WebGL2 canvas + island with two synthetic-member tags',
    ctxPre.canvasAll === 1 && ctxPre.islandCanvas === 1 && ctxPre.homeIsland === 1
    && ctxPre.tags === 2 && ctxPre.selectedTag === 'child-copy'
    && ctxPre.glType === 'WebGL2RenderingContext' && ctxPre.isLost === false
    && ctxPre.extAvailable === true && ctxPre.drawingBuffer[0] > 100 && ctxPre.drawingBuffer[1] > 100
    && ctxPre.canvasRect.width > 250 && ctxPre.canvasRect.height > 180,
    JSON.stringify(ctxPre).slice(0, 1500))
  await scrollIntoView('.no996-s3-island__canvas')
  await screenshot('ctx02-island-mounted-1440.png')

  const loseCall = await page.evaluate(() => {
    const { ext } = window.__ctx08
    if (!ext) return { called: false, reason: 'WEBGL_lose_context extension unavailable' }
    try {
      ext.loseContext()
      return { called: true, extAvailable: true }
    } catch (error) {
      return { called: false, error: String(error) }
    }
  })
  contextLost.loseCall = loseCall
  await page.waitForTimeout(1350)
  const afterLoss = await page.evaluate(() => {
    const { canvas, gl } = window.__ctx08
    const still = document.querySelector('.home-island__still')
    const images = still ? [...still.querySelectorAll('img')] : []
    const sr = still?.getBoundingClientRect()
    const bodyText = document.body.innerText
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      fallbackBanner: Boolean(document.querySelector('[data-stage3-island-fallback]')),
      tags: document.querySelectorAll('.home-island__tag').length,
      selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id') ?? null,
      oldConnected: canvas.isConnected,
      oldLost: gl.isContextLost(),
      events: { lost: window.__ctx08.lost, restored: window.__ctx08.restored },
      still: still ? {
        hidden: still.hidden,
        display: getComputedStyle(still).display,
        visibility: getComputedStyle(still).visibility,
        rect: sr ? { x: Math.round(sr.x), y: Math.round(sr.y), width: Math.round(sr.width), height: Math.round(sr.height) } : null,
        images: images.map((img) => ({ naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight, complete: img.complete, srcPrefix: (img.currentSrc || img.src).slice(0, 30) })),
      } : null,
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
      selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
      title: document.querySelector('.no996-s3__title')?.textContent,
      bodyTextHasTitle: bodyText.includes('品牌整案交付组'),
      bodyTextHasFallbackText: bodyText.includes('3D 渲染不可用'),
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize } : null,
    }
  })
  contextLost.afterLoss = afterLoss
  heapSamples.afterLoss = await memorySample()
  log('CTX_LOST', afterLoss)
  check('real loseContext() fires a trusted webglcontextlost event and triggers the island static fallback',
    loseCall.called === true && afterLoss.events.lost.length === 1
    && afterLoss.events.lost[0].isTrusted === true && afterLoss.events.lost[0].defaultPrevented === true
    && afterLoss.oldLost === true && afterLoss.oldConnected === false
    && afterLoss.canvasAll === 0 && afterLoss.islandCanvas === 0
    && afterLoss.homeIsland === 1 && afterLoss.mode === 'island' && afterLoss.detail === '文案岗'
    && afterLoss.selectedTag === 'child-copy' && afterLoss.tags === 2,
    JSON.stringify(afterLoss).slice(0, 1800))
  check('context loss does not leave a blank canvas: static still images are visible, loaded and app chrome remains',
    afterLoss.still !== null && afterLoss.still.hidden === false && afterLoss.still.display !== 'none' && afterLoss.still.visibility !== 'hidden'
    && afterLoss.still.rect !== null && afterLoss.still.rect.width > 300 && afterLoss.still.rect.height > 200
    && afterLoss.still.images.some((img) => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0)
    && afterLoss.fallbackBanner === false && afterLoss.bodyTextHasTitle === true,
    JSON.stringify({ still: afterLoss.still, fallbackBanner: afterLoss.fallbackBanner, bodyTextHasTitle: afterLoss.bodyTextHasTitle, bodyTextHasFallbackText: afterLoss.bodyTextHasFallbackText }).slice(0, 1600))
  check('context loss emits no page error and leaves the page usable', pageErrors.length === 0, JSON.stringify(pageErrors))
  await screenshot('ctx03-context-lost-fallback-1440.png')

  const restoreCall = await page.evaluate(() => {
    const { ext } = window.__ctx08
    if (!ext) return { called: false, reason: 'stored WEBGL_lose_context extension reference unavailable' }
    try {
      ext.restoreContext()
      return { called: true, extRetained: true }
    } catch (error) {
      return { called: false, error: String(error) }
    }
  })
  contextLost.restoreCall = restoreCall
  await page.waitForTimeout(1150)
  const afterRestore = await page.evaluate(() => {
    const { canvas, gl } = window.__ctx08
    const still = document.querySelector('.home-island__still')
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      oldConnected: canvas.isConnected,
      oldLost: gl.isContextLost(),
      events: { lost: window.__ctx08.lost, restored: window.__ctx08.restored },
      stillHidden: still?.hidden ?? null,
      stillDisplay: still ? getComputedStyle(still).display : null,
      getExtensionAfterLossType: gl.getExtension('WEBGL_lose_context') ? 'object' : 'null',
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
      selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id') ?? null,
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize } : null,
    }
  })
  contextLost.afterRestore = afterRestore
  heapSamples.afterRestore = await memorySample()
  log('CTX_RESTORE', { restoreCall, afterRestore })
  check('calling restoreContext() on the stored extension fires webglcontextrestored on the detached canvas and clears old GL lost state',
    restoreCall.called === true && afterRestore.events.restored.length === 1
    && afterRestore.oldLost === false && afterRestore.events.lost.length === 1,
    JSON.stringify({ restoreCall, afterRestore }).slice(0, 1500))
  check('after restoreContext the app does not reattach a canvas and keeps the visible static fallback (auto-restore not implemented)',
    afterRestore.canvasAll === 0 && afterRestore.islandCanvas === 0 && afterRestore.oldConnected === false
    && afterRestore.stillHidden === false && afterRestore.stillDisplay !== 'none'
    && afterRestore.mode === 'island' && afterRestore.detail === '文案岗' && afterRestore.selectedTag === 'child-copy',
    JSON.stringify(afterRestore).slice(0, 1500))
  await screenshot('ctx04-after-restore-request-1440.png')

  // Fallback still responds to real official controls (zoom + member tag selection).
  const zoomBefore = await page.evaluate(() => document.querySelector('.home-island__still')?.style.transform ?? null)
  await page.locator('[data-stage3-island-zoom-in]').click()
  await page.waitForTimeout(480)
  const zoomAfter = await page.evaluate(() => document.querySelector('.home-island__still')?.style.transform ?? null)
  check('static fallback remains interactive: official zoom-in control transforms the still island image', Boolean(zoomBefore && zoomAfter && zoomBefore !== zoomAfter), JSON.stringify({ zoomBefore, zoomAfter }))
  await page.locator('.home-island__tag[data-member-id="child-review"]').click()
  await page.waitForFunction(() => document.querySelector('[data-stage3-detail] h2')?.textContent === '独立审核岗', null, { timeout: 5000 })
  const fallbackOtherDetail = await page.evaluate(() => document.querySelector('[data-stage3-detail] h2')?.textContent)
  await page.locator('.home-island__tag[data-member-id="child-copy"]').click()
  await page.waitForFunction(() => document.querySelector('[data-stage3-detail] h2')?.textContent === '文案岗', null, { timeout: 5000 })
  check('static fallback keeps member tags clickable and preserves shared detail selection', fallbackOtherDetail === '独立审核岗', JSON.stringify({ fallbackOtherDetail }))

  // User recovery path: real UI switch to plane then back to 3D remounts a fresh canvas.
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForFunction(() => document.querySelectorAll('.home-island').length === 0 && document.querySelectorAll('canvas').length === 0, null, { timeout: 8000 })
  await page.waitForTimeout(750)
  const afterLossToPlane = await page.evaluate(() => {
    const { canvas } = window.__ctx08
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      oldConnected: canvas.isConnected,
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
      selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
      selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize } : null,
    }
  })
  contextLost.afterLossToPlane = afterLossToPlane
  check('after context loss, switching to plane unmounts the fallback island cleanly and preserves shared selection',
    afterLossToPlane.canvasAll === 0 && afterLossToPlane.homeIsland === 0 && afterLossToPlane.oldConnected === false
    && afterLossToPlane.mode === 'plane' && afterLossToPlane.detail === '文案岗'
    && afterLossToPlane.selectedRole === 'copywriter' && afterLossToPlane.selectedTab === 'plane',
    JSON.stringify(afterLossToPlane))
  await resetScroll()
  await setMode('island')
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 12000 })
  await page.waitForTimeout(1300)
  const recovered = await page.evaluate(() => {
    const canvas = document.querySelector('.no996-s3-island__canvas canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    const r = canvas.getBoundingClientRect()
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      tags: document.querySelectorAll('.home-island__tag').length,
      selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id') ?? null,
      sameCanvasAsLost: canvas === window.__ctx08.canvas,
      glType: gl.constructor.name,
      isLost: gl.isContextLost(),
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      canvasRect: { width: Math.round(r.width), height: Math.round(r.height) },
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize } : null,
    }
  })
  contextLost.recovered = recovered
  heapSamples.afterLossRemount = await memorySample()
  log('CTX_RECOVERED', recovered)
  check('user recovery works: real UI switch plane -> 3D mounts a brand-new healthy WebGL2 canvas and preserves selection',
    recovered.canvasAll === 1 && recovered.homeIsland === 1 && recovered.tags === 2 && recovered.selectedTag === 'child-copy'
    && recovered.sameCanvasAsLost === false && recovered.glType === 'WebGL2RenderingContext' && recovered.isLost === false
    && recovered.drawingBuffer[0] > 100 && recovered.drawingBuffer[1] > 100
    && recovered.mode === 'island' && recovered.detail === '文案岗',
    JSON.stringify(recovered).slice(0, 1500))
  await scrollIntoView('.no996-s3-island__canvas')
  await screenshot('ctx05-island-remounted-after-loss-1440.png')

  // ---------- 07. Resource release on unmount (fresh recovered canvas) + remount ----------
  const resourceRelease = { memoryNote: contextLost.memoryNote }
  const relPre = await page.evaluate(() => {
    const canvas = document.querySelector('.no996-s3-island__canvas canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    window.__rel08 = { canvas, gl, lost: [], restored: [] }
    canvas.addEventListener('webglcontextlost', (event) => {
      window.__rel08.lost.push({ type: event.type, cancelable: event.cancelable, defaultPrevented: event.defaultPrevented, isTrusted: event.isTrusted })
    })
    canvas.addEventListener('webglcontextrestored', (event) => {
      window.__rel08.restored.push({ type: event.type, isTrusted: event.isTrusted })
    })
    const r = canvas.getBoundingClientRect()
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      tags: document.querySelectorAll('.home-island__tag').length,
      selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id') ?? null,
      glType: gl.constructor.name,
      isLost: gl.isContextLost(),
      canvasRect: { width: Math.round(r.width), height: Math.round(r.height) },
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize } : null,
    }
  })
  resourceRelease.preUnmount = relPre
  heapSamples.beforeDispose = await memorySample()
  check('resource release baseline: remounted 3D view has one healthy WebGL2 canvas before unmount',
    relPre.canvasAll === 1 && relPre.islandCanvas === 1 && relPre.homeIsland === 1
    && relPre.tags === 2 && relPre.selectedTag === 'child-copy'
    && relPre.glType === 'WebGL2RenderingContext' && relPre.isLost === false
    && relPre.drawingBuffer[0] > 100 && relPre.drawingBuffer[1] > 100,
    JSON.stringify(relPre).slice(0, 1200))

  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForFunction(() => document.querySelectorAll('.home-island').length === 0 && document.querySelectorAll('canvas').length === 0, null, { timeout: 8000 })
  await page.waitForTimeout(900)
  const relAfter = await page.evaluate(() => {
    const { canvas, gl } = window.__rel08
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      oldConnected: canvas.isConnected,
      oldLost: gl.isContextLost(),
      events: { lost: window.__rel08.lost, restored: window.__rel08.restored },
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
      selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
      selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize } : null,
    }
  })
  resourceRelease.afterUnmount = relAfter
  heapSamples.afterDispose = await memorySample()
  log('RESOURCE_UNMOUNT', relAfter)
  check('switching away from 3D unmounts all canvases/islands (0) and loses the old context via dispose',
    relAfter.canvasAll === 0 && relAfter.islandCanvas === 0 && relAfter.homeIsland === 0
    && relAfter.oldConnected === false && relAfter.oldLost === true
    && relAfter.events.lost.length === 1 && relAfter.events.restored.length === 0
    && relAfter.mode === 'plane' && relAfter.detail === '文案岗' && relAfter.selectedRole === 'copywriter'
    && relAfter.selectedTab === 'plane',
    JSON.stringify(relAfter).slice(0, 1500))
  await screenshot('ctx07-plane-after-island-unmount-1440.png')

  await resetScroll()
  await setMode('island')
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 12000 })
  await page.waitForTimeout(1300)
  const relRemount = await page.evaluate(() => {
    const canvas = document.querySelector('.no996-s3-island__canvas canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    const r = canvas.getBoundingClientRect()
    return {
      canvasAll: document.querySelectorAll('canvas').length,
      islandCanvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      homeIsland: document.querySelectorAll('.home-island').length,
      tags: document.querySelectorAll('.home-island__tag').length,
      selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id') ?? null,
      sameCanvasAsOld: canvas === window.__rel08.canvas,
      glType: gl.constructor.name,
      isLost: gl.isContextLost(),
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      canvasRect: { width: Math.round(r.width), height: Math.round(r.height) },
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
      memory: performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize } : null,
    }
  })
  resourceRelease.afterRemount = relRemount
  heapSamples.afterRemount = await memorySample()
  log('RESOURCE_REMOUNT', relRemount)
  check('switching back to 3D creates one new healthy canvas/island (old canvas stays detached) and preserves selection',
    relRemount.canvasAll === 1 && relRemount.islandCanvas === 1 && relRemount.homeIsland === 1
    && relRemount.tags === 2 && relRemount.selectedTag === 'child-copy'
    && relRemount.sameCanvasAsOld === false && relRemount.glType === 'WebGL2RenderingContext'
    && relRemount.isLost === false && relRemount.drawingBuffer[0] > 100 && relRemount.drawingBuffer[1] > 100
    && relRemount.mode === 'island' && relRemount.detail === '文案岗',
    JSON.stringify(relRemount).slice(0, 1500))
  await scrollIntoView('.no996-s3-island__canvas')
  await screenshot('ctx06-island-remounted-after-dispose-1440.png')
  await setMode('plane')
  await resetScroll()

  // Record heap samples (informational only; JS heap is noisy and is not GPU memory).
  resourceRelease.heapSamples = heapSamples
  resourceRelease.heapNote = contextLost.memoryNote
  contextLost.heapSamples = heapSamples
  log('HEAP_SAMPLES', heapSamples)

  // ---------- Final hygiene ----------
  const finalErrors = [...pageErrors]
  check('no page errors across the entire theme08 probe', finalErrors.length === 0, JSON.stringify(finalErrors))
  check('no unexpected failed responses (favicon excluded)', badResponses.length === 0, JSON.stringify(badResponses))
  check('no console errors across the entire probe (favicon excluded)', consoleErrors.length === 0, JSON.stringify(consoleErrors))
  check('no external network requests observed (only loopback hosts)', externalRequests.length === 0, JSON.stringify(externalRequests))

  const failedAssertions = assertions.filter((item) => !item.ok)
  const ok = failedAssertions.length === 0
  summary.ok = ok
  summary.assertionCount = assertions.length
  summary.passedCount = assertions.length - failedAssertions.length
  summary.failedCount = failedAssertions.length
  summary.landingMs = landingMs
  summary.totalMs = Date.now() - startedAt
  summary.webglInfo = webglInfo
  summary.themeStates = themeStates
  summary.sidebarAndNarrow = narrowResults
  summary.contextLost = contextLost
  summary.resourceRelease = resourceRelease
  summary.heapSamples = heapSamples
  summary.pageErrors = pageErrors
  summary.consoleErrors = consoleErrors
  summary.consoleWarnings = consoleWarnings.slice(0, 20)
  summary.badResponses = badResponses
  summary.externalRequests = externalRequests
  summary.screenshotCount = screenshots.length
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify(summary, null, 2))
  if (!ok) {
    log('THEME08_FAILED', { failedCount: failedAssertions.length, failed: failedAssertions.map((item) => item.name).slice(0, 80) })
    process.exitCode = 1
  } else {
    log('ALL_OK', { assertions: assertions.length, screenshots: screenshots.length, landingMs, totalMs: Date.now() - startedAt })
  }
  await browser.close()
  browser = null
  await service.close()
  closed = true
} catch (error) {
  const safeError = String(error?.stack || error).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]')
  log('THEME08_ERROR', safeError)
  const failedAssertions = assertions.filter((item) => !item.ok)
  summary.ok = false
  summary.error = safeError
  summary.assertionCount = assertions.length
  summary.passedCount = assertions.length - failedAssertions.length
  summary.failedCount = failedAssertions.length
  summary.screenshotCount = screenshots.length
  try { writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify(summary, null, 2)) } catch { /* best effort */ }
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
  try { rmSync(dataRoot, { recursive: true, force: true }) } catch { /* best effort temp cleanup */ }
}
