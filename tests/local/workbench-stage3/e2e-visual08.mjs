/**
 * Stage 3 step 08 real-browser visual/interaction probe.
 *
 * Uses a temporary data root + port 0 official DSH Web Host + headless Chromium.
 * Official /api/session/projections is intercepted to return a clearly SYNTHETIC
 * projection response for visual coverage of member/task states. It is not a real
 * Agent Teams run and must never be reported as one.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-visual08.mjs
 */
import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('.')
const outDir = resolve('.verify/phase3/visual08')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const dataRoot = mkdtempSync(join(tmpdir(), 'no996-visual08-'))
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
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail)
  assertions.push({ name, ok: Boolean(condition), detail: text.slice(0, 1800) })
  if (!condition) throw new Error(`ASSERT_FAILED ${name} ${text}`)
}

const mod = await import(pathToFileURL(resolve('server/workbench-app/index.ts')).href)
const startedAt = Date.now()
const service = await mod.startWorkbenchService({
  repoRoot: root,
  dataRoot,
  port: 0,
  bootstrapCode: `e2e-visual08-${randomBytes(12).toString('hex')}`,
  autoEnter: true,
  onEvent: (event) => {
    if (event?.type === 'error') log('SERVICE_EVENT', event)
  },
})
const controlOrigin = new URL(service.controlUrl).origin
log('STARTED', {
  defaultSpaceId: service.defaultSpaceId,
  plugins: service.pluginSummary.rows.map((row) => row.id),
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
  const page = await context.newPage()
  const pageErrors = []
  const consoleErrors = []
  const badResponses = []
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 600)))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/favicon\.ico/i.test(message.text())) {
      consoleErrors.push(message.text().slice(0, 400))
    }
  })
  page.on('response', (response) => {
    if (response.status() < 400) return
    const url = response.url().replace(/\?.*$/, '').replace(/http:\/\/127\.0\.0\.1:\d+/, 'http://127.0.0.1:<port>')
    if (!/favicon\.ico/.test(url)) badResponses.push({ url, status: response.status() })
  })

  const screenshot = async (name) => {
    const relative = `.verify/phase3/visual08/${name}`
    await page.screenshot({ path: resolve(outDir, name) })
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
      body: JSON.stringify({
        type: 'server-response',
        rpcId: requestBody.rpcId,
        result: { ok: true, value },
      }),
    })
  })

  // ---------- Browser-side helpers ----------
  async function resetScroll() {
    await page.evaluate(() => {
      let el = document.querySelector('[data-stage3-root]')
      while (el) {
        try {
          if (el.scrollTop) el.scrollTop = 0
        } catch { /* ignore */ }
        el = el.parentElement
      }
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0
      window.scrollTo(0, 0)
    })
    await page.waitForTimeout(180)
  }

  async function scrollIntoView(selector) {
    const locator = page.locator(selector).first()
    await locator.evaluate((element) => {
      element.scrollIntoView({ block: 'center', inline: 'nearest' })
    })
    await page.waitForTimeout(200)
  }

  const viewportState = () => page.evaluate(() => {
    const box = (el) => {
      if (!el) return null
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      return {
        x: Math.round(rect.x * 10) / 10,
        y: Math.round(rect.y * 10) / 10,
        left: Math.round(rect.left * 10) / 10,
        top: Math.round(rect.top * 10) / 10,
        width: Math.round(rect.width * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
        right: Math.round(rect.right * 10) / 10,
        bottom: Math.round(rect.bottom * 10) / 10,
        visible: style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0,
        inViewport: rect.width > 0 && rect.height > 0 && rect.left >= -1 && rect.top >= -1
          && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1,
      }
    }
    const rootEl = document.querySelector('[data-stage3-root]')
    const detail = document.querySelector('[data-stage3-detail]')
    const scrollers = []
    let el = rootEl
    while (el) {
      const style = getComputedStyle(el)
      if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(style.overflowY)) {
        scrollers.push({
          tag: el.tagName,
          cls: String(el.className || '').slice(0, 80),
          scrollTop: el.scrollTop,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        })
      }
      el = el.parentElement
    }
    return {
      viewport: [innerWidth, innerHeight],
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      root: rootEl ? {
        ...box(rootEl),
        scrollWidth: rootEl.scrollWidth,
        clientWidth: rootEl.clientWidth,
        scrollHeight: rootEl.scrollHeight,
        clientHeight: rootEl.clientHeight,
      } : null,
      stage: box(document.querySelector('.no996-s3__stage')),
      scrollers,
      detail: detail ? {
        ...box(detail),
        scrollWidth: detail.scrollWidth,
        clientWidth: detail.clientWidth,
        h2: detail.querySelector('h2')?.textContent ?? '',
        headText: detail.querySelector('.no996-s3-detail__head p')?.textContent ?? '',
      } : null,
    }
  })

  const tabsState = () => page.evaluate(() => {
    const wrap = document.querySelector('.no996-s3__modes')
    const wrapRect = wrap?.getBoundingClientRect()
    const sessionBar = document.querySelector('.no996-s3__sessionBar')
    const sbRect = sessionBar?.getBoundingClientRect()
    const rectInfo = (rect) => rect ? {
      x: Math.round(rect.x * 10) / 10,
      y: Math.round(rect.y * 10) / 10,
      width: Math.round(rect.width * 10) / 10,
      height: Math.round(rect.height * 10) / 10,
      right: Math.round(rect.right * 10) / 10,
      bottom: Math.round(rect.bottom * 10) / 10,
    } : null
    return {
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      wrap: rectInfo(wrapRect),
      sessionBar: rectInfo(sbRect),
      tabs: [...document.querySelectorAll('[data-stage3-mode-tab]')].map((tab) => ({
        id: tab.getAttribute('data-stage3-mode-tab'),
        selected: tab.getAttribute('aria-selected'),
        tabIndex: tab.tabIndex,
        rect: rectInfo(tab.getBoundingClientRect()),
      })),
      focused: document.activeElement?.getAttribute?.('data-stage3-mode-tab') ?? null,
    }
  })

  function assertTabs(tag, tabs, expectedMode) {
    check(`${tag} has three visible non-overlapping mode tabs`, tabs.tabs.length === 3
      && tabs.tabs.every((tab) => tab.rect.width > 0 && tab.rect.height > 0 && tab.rect.x >= 0 && tab.rect.right <= tabs.wrap.x + tabs.wrap.width + 1)
      && tabs.wrap.y >= 0 && tabs.wrap.bottom <= 900
      && tabs.tabs.every((tab) => Math.abs(tab.rect.y - tabs.tabs[0].rect.y) <= 1), JSON.stringify(tabs))
    let noOverlap = true
    for (let i = 1; i < tabs.tabs.length; i += 1) {
      if (tabs.tabs[i].rect.x < tabs.tabs[i - 1].rect.right - 0.5) noOverlap = false
    }
    check(`${tag} mode tabs do not wrap or overlap each other`, noOverlap, JSON.stringify(tabs.tabs))
    if (tabs.sessionBar) {
      const sameRow = !(tabs.sessionBar.bottom <= tabs.wrap.y + 1 || tabs.sessionBar.y >= tabs.wrap.bottom - 1)
      const separated = !sameRow || tabs.sessionBar.x >= tabs.wrap.right - 1 || tabs.sessionBar.right <= tabs.wrap.x + 1
      check(`${tag} mode tabs do not overlap the session bar`, separated, JSON.stringify({ wrap: tabs.wrap, sessionBar: tabs.sessionBar }))
    }
    const active = tabs.tabs.filter((tab) => tab.selected === 'true')
    check(`${tag} mode tabs expose the active mode and roving tabindex`, active.length === 1
      && active[0].id === expectedMode && active[0].tabIndex === 0
      && tabs.tabs.filter((tab) => tab.selected !== 'true').every((tab) => tab.tabIndex === -1)
      && tabs.mode === expectedMode, JSON.stringify(tabs))
  }

  async function setMode(mode) {
    await page.locator(`[data-stage3-mode-tab="${mode}"]`).click()
    await page.waitForFunction((expected) => document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode') === expected, mode, { timeout: 12000 })
    await page.waitForTimeout(mode === 'island' ? 1100 : 420)
  }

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
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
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
        if (!element) {
          items.push({ ...spec, missing: true })
          continue
        }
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
        night: currentMode === 'island' && island ? getComputedStyle(island).getPropertyValue('--night').trim() : null,
      }
      return { mode: currentMode, items, surfaces }
    }, { specs, mode })
  }

  // ---------- Land + adopt + synthetic projection assertion ----------
  const t0 = Date.now()
  await page.goto(service.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForFunction((origin) => location.origin !== origin && document.title === '不加班 AI 工作台', controlOrigin, { timeout: 90000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 45000 })
  const originA = new URL(page.url()).origin
  const landingMs = Date.now() - t0
  await page.waitForTimeout(1200)
  check('fresh workspace lands on the brand workbench home', page.url().startsWith(originA) && (await page.title()) === '不加班 AI 工作台')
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
  await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 25000 })
  await page.waitForFunction(() => document.querySelectorAll('[data-stage3-task-id]').length === 3, null, { timeout: 20000 })
  check('synthetic official projection fixture is active (explicitly not real team data)', true, syntheticProjectionNote)

  // Adopt via real UI once; the probe uses endpoint state truthfully.
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-template-card="brand-delivery"]')
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'))
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 15000 })
  await page.waitForTimeout(500)
  const adopted = await page.evaluate(async () => (await (await fetch('/local/v1/stage3/state')).json()))
  check('brand-delivery template is adopted through the real UI for the fixture', adopted.adoptedTemplateId === 'brand-delivery' && adopted.presetIds?.length === 7, JSON.stringify({ adopted: adopted.adoptedTemplateId, presets: adopted.presetIds?.length }))

  // Select the copywriter role; synthetic agentPreset matches it to child-copy.
  await page.locator('[data-stage3-role-node="copywriter"] button[aria-label^="选择岗位"]').click()
  await page.waitForFunction(() => document.querySelector('[data-stage3-detail] h2')?.textContent === '文案岗')
  await page.waitForSelector('[data-stage3-open-selected-member="child-copy"]', { timeout: 10000 })
  check('synthetic projection binds copywriter role to child-copy member and shows three synthetic tasks', await page.locator('[data-stage3-role-node="copywriter"] small').first().textContent()
    .then((text) => text?.includes('成员 文案岗') === true)
    && await page.locator('[data-stage3-task-id]').count() === 3
    && capturedProjectionSessionIds.includes('child-copy'), JSON.stringify({ captured: [...new Set(capturedProjectionSessionIds)] }).slice(0, 400))
  log('SYNTHETIC_PROJECTION', {
    note: syntheticProjectionNote,
    capturedSessions: [...new Set(capturedProjectionSessionIds)],
    tasks: 3,
    matchedMembers: ['child-copy', 'child-review'],
    unassignedMembers: ['child-extra'],
  })

  // ---------- Sidebar collapse / restore at 1440 light ----------
  const sidebarSnapshot = () => page.evaluate(() => {
    const toggle = document.querySelector('[data-sidebar-toggle]')
    if (!toggle) return null
    let root = toggle
    while (root && root.getBoundingClientRect().height < 500) root = root.parentElement
    let column = root?.parentElement
    while (column && column !== document.body && (column.getBoundingClientRect().width < 30 || column.getBoundingClientRect().height < 500)) {
      column = column.parentElement
    }
    const columnRect = column?.getBoundingClientRect()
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
      frameColumns: frame ? getComputedStyle(frame).gridTemplateColumns : null,
      frameSidebarCollapsed: frame?.hasAttribute('data-sidebar-collapsed') ?? null,
      switcherClass: switcherRoot?.className ?? null,
      trigger: trigger ? {
        label: trigger.getAttribute('aria-label'),
        title: trigger.getAttribute('title'),
        text: trigger.textContent,
        state: trigger.getAttribute('data-no996-space-switch-state'),
        rect: { x: triggerRect.x, y: triggerRect.y, width: triggerRect.width, height: triggerRect.height },
      } : null,
    }
  })

  const sidebarWide = await sidebarSnapshot()
  check('official sidebar starts wide at 1440 with current space label and trigger', sidebarWide?.sidebarWidth >= 270
    && sidebarWide.toggleLabel === '收起侧边栏'
    && sidebarWide.switcherClass?.includes('is-wide')
    && sidebarWide.trigger?.rect.width > 200 && sidebarWide.trigger?.rect.height >= 40
    && sidebarWide.trigger?.label?.includes('默认工作区')
    && sidebarWide.trigger?.text?.includes('当前空间') && sidebarWide.trigger?.text?.includes('默认工作区'), JSON.stringify(sidebarWide).slice(0, 900))
  await screenshot('sidebar-wide-1440-light.png')

  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(600)
  const sidebarRail = await sidebarSnapshot()
  check('real click on official sidebar toggle collapses to a 56px rail', sidebarRail?.sidebarWidth >= 54 && sidebarRail.sidebarWidth <= 58
    && sidebarRail.toggleLabel === '打开侧边栏' && sidebarRail.frameSidebarCollapsed === true
    && sidebarRail.switcherClass?.includes('is-rail'), JSON.stringify(sidebarRail).slice(0, 900))
  check('collapsed sidebar keeps SpaceSwitcher as an accessible 38px icon button', sidebarRail?.trigger?.rect.width === 38 && sidebarRail.trigger?.rect.height === 38
    && typeof sidebarRail.trigger?.label === 'string' && sidebarRail.trigger.label.includes('默认工作区')
    && sidebarRail.trigger?.state === 'ready' && sidebarRail.trigger?.text?.trim() === '', JSON.stringify(sidebarRail?.trigger))
  check('official sidebar toggle keeps focus after collapse', sidebarRail?.toggleFocused === true && sidebarRail?.toggleRect.width >= 28, JSON.stringify({ focused: sidebarRail?.toggleFocused, rect: sidebarRail?.toggleRect }))
  await screenshot('sidebar-rail-1440-light.png')

  // Keyboard Enter on the focused official toggle restores the wide sidebar.
  await page.keyboard.press('Enter')
  await page.waitForTimeout(600)
  const sidebarRestored = await sidebarSnapshot()
  check('keyboard Enter on focused toggle restores the wide sidebar and focus stays on the toggle', sidebarRestored?.sidebarWidth >= 270
    && sidebarRestored.switcherClass?.includes('is-wide')
    && sidebarRestored.trigger?.rect.width > 200 && sidebarRestored.trigger?.text?.includes('默认工作区')
    && sidebarRestored.toggleLabel === '收起侧边栏' && sidebarRestored.toggleFocused === true, JSON.stringify(sidebarRestored).slice(0, 900))

  // Collapse again, open rail SpaceSwitcher dialog, Escape must return focus to its trigger.
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(600)
  await page.locator('[data-no996-space-switch]').click()
  await page.waitForSelector('[data-no996-space-switch-dialog]')
  const railDialog = await page.evaluate(() => {
    const dialog = document.querySelector('[data-no996-space-switch-dialog]')
    const rect = dialog.getBoundingClientRect()
    return {
      text: dialog.textContent,
      role: dialog.getAttribute('role'),
      rect: { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
      viewport: [innerWidth, innerHeight],
    }
  })
  check('rail SpaceSwitcher opens a visible dialog from the 38px trigger', railDialog.role === 'dialog'
    && railDialog.rect.width > 200 && railDialog.rect.height > 150
    && railDialog.rect.x >= 0 && railDialog.rect.right <= 1440 && railDialog.rect.y >= 0 && railDialog.rect.bottom <= 900
    && railDialog.text.includes('当前后台空间') && railDialog.text.includes('默认工作区'), JSON.stringify(railDialog).slice(0, 700))
  await screenshot('space-dialog-rail-1440-light.png')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-no996-space-switch-dialog]'))
  await page.waitForTimeout(150)
  const focusAfterEscape = await page.evaluate(() => ({
    isTrigger: document.activeElement?.hasAttribute('data-no996-space-switch') === true,
    label: document.activeElement?.getAttribute('aria-label'),
  }))
  check('Escape closes the rail space dialog and returns focus to the trigger', focusAfterEscape.isTrigger === true && focusAfterEscape.label?.includes('默认工作区'), JSON.stringify(focusAfterEscape))
  await page.locator('[data-sidebar-toggle]').click()
  await page.waitForTimeout(600)
  const sidebarFinal = await sidebarSnapshot()
  check('real click restores the wide sidebar after dialog checks', sidebarFinal?.sidebarWidth >= 270 && sidebarFinal.switcherClass?.includes('is-wide'), JSON.stringify({ width: sidebarFinal?.sidebarWidth, cls: sidebarFinal?.switcherClass }))

  // ---------- Visual matrix: two viewports x light/dark x three views ----------
  async function keyboardChecks(theme, width) {
    const tag = `visual08 keyboard ${theme} ${width}`
    await resetScroll()
    // Start from group, wrap ArrowRight to plane, then cycle and use Home/End.
    await page.locator('[data-stage3-mode-tab="group"]').focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(280)
    let state = await tabsState()
    check(`${tag}: ArrowRight wraps group -> plane and moves real focus`, state.mode === 'plane' && state.focused === 'plane'
      && state.tabs.find((tab) => tab.id === 'plane')?.selected === 'true' && state.tabs.find((tab) => tab.id === 'plane')?.tabIndex === 0, JSON.stringify(state).slice(0, 900))
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode') === 'island', null, { timeout: 12000 })
    await page.waitForTimeout(750)
    state = await tabsState()
    check(`${tag}: ArrowRight switches plane -> island with focus on island tab`, state.mode === 'island' && state.focused === 'island'
      && state.tabs.find((tab) => tab.id === 'island')?.selected === 'true' && state.tabs.find((tab) => tab.id === 'island')?.tabIndex === 0, JSON.stringify(state).slice(0, 900))
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(350)
    state = await tabsState()
    check(`${tag}: ArrowRight switches island -> group with focus on group tab`, state.mode === 'group' && state.focused === 'group'
      && state.tabs.find((tab) => tab.id === 'group')?.selected === 'true', JSON.stringify(state).slice(0, 900))
    await page.keyboard.press('Home')
    await page.waitForTimeout(350)
    state = await tabsState()
    check(`${tag}: Home key switches to plane and focuses it`, state.mode === 'plane' && state.focused === 'plane'
      && state.tabs.find((tab) => tab.id === 'plane')?.selected === 'true', JSON.stringify(state).slice(0, 900))
    const focusStyle = await page.evaluate(() => {
      const tab = document.activeElement
      if (!tab) return null
      const style = getComputedStyle(tab)
      return { glyph: tab.getAttribute('data-stage3-mode-tab'), outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth, outlineColor: style.outlineColor }
    })
    log('KEYBOARD_FOCUS', { theme, width, focusStyle })
    await page.keyboard.press('End')
    await page.waitForTimeout(350)
    state = await tabsState()
    check(`${tag}: End key switches to group and focuses it`, state.mode === 'group' && state.focused === 'group'
      && state.tabs.find((tab) => tab.id === 'group')?.selected === 'true', JSON.stringify(state).slice(0, 900))

    // Real keyboard activation of a normal button (toggle architecture preview).
    const toggleArch = page.locator('[data-stage3-action="toggle-architectures"]')
    await toggleArch.focus()
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-stage3-architectures]', { timeout: 8000 })
    const opened = await page.evaluate(() => ({
      expanded: document.querySelector('[data-stage3-action="toggle-architectures"]')?.getAttribute('aria-expanded'),
      cards: document.querySelectorAll('[data-stage3-template-card]').length,
      focused: document.activeElement?.getAttribute('data-stage3-action'),
    }))
    check(`${tag}: Enter on focused button opens architecture previews`, opened.expanded === 'true' && opened.cards === 5 && opened.focused === 'toggle-architectures', JSON.stringify(opened))
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => !document.querySelector('[data-stage3-architectures]'), null, { timeout: 8000 })
    await page.waitForTimeout(250)
    const closed = await page.evaluate(() => ({
      expanded: document.querySelector('[data-stage3-action="toggle-architectures"]')?.getAttribute('aria-expanded'),
      cards: document.querySelectorAll('[data-stage3-template-card]').length,
    }))
    check(`${tag}: Enter on the same focused button closes architecture previews`, closed.expanded === 'false' && closed.cards === 0, JSON.stringify(closed))

    // Textarea is reachable, focusable, accepts keyboard input and stays un-sent.
    await scrollIntoView('[data-stage3-targeted-input]')
    const textarea = page.locator('[data-stage3-targeted-input]')
    await textarea.focus()
    const focusInfo = await page.evaluate(() => {
      const active = document.activeElement
      const rect = active?.getBoundingClientRect()
      return {
        isInput: active?.hasAttribute('data-stage3-targeted-input') === true,
        disabled: active?.disabled === true,
        inViewport: Boolean(rect && rect.width > 0 && rect.height > 0 && rect.top >= -1 && rect.bottom <= innerHeight + 1 && rect.left >= -1 && rect.right <= innerWidth + 1),
      }
    })
    check(`${tag}: targeted textarea is focusable and visible in viewport`, focusInfo.isInput && !focusInfo.disabled && focusInfo.inViewport, JSON.stringify(focusInfo))
    await page.keyboard.type('visual08-keyboard-input')
    const typed = await textarea.inputValue()
    check(`${tag}: targeted textarea receives typed characters`, typed === 'visual08-keyboard-input', JSON.stringify(typed))
    await textarea.fill('')
    await page.evaluate(() => document.activeElement?.blur())
    await resetScroll()
  }

  async function checkRail820(theme) {
    const tag = `visual08 sidebar-rail ${theme} 820`
    await resetScroll()
    await page.waitForTimeout(250)
    const info = await sidebarSnapshot()
    check(`${tag}: official sidebar auto-collapses to rail without manual toggle`, info?.sidebarWidth >= 54 && info.sidebarWidth <= 58
      && info.toggleLabel === '打开侧边栏' && info.frameSidebarCollapsed === true
      && info.switcherClass?.includes('is-rail')
      && info.trigger?.rect.width === 38 && info.trigger?.rect.height === 38
      && info.trigger?.label?.includes('默认工作区') && info.trigger?.state === 'ready', JSON.stringify(info).slice(0, 900))
    if (theme === 'dark') {
      await page.locator('[data-no996-space-switch]').click()
      await page.waitForSelector('[data-no996-space-switch-dialog]')
      const dialog = await page.evaluate(() => {
        const el = document.querySelector('[data-no996-space-switch-dialog]')
        const rect = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        const trigger = document.querySelector('[data-no996-space-switch]')
        const triggerStyle = trigger ? getComputedStyle(trigger) : null
        return {
          rect: { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
          bg: style.backgroundColor,
          color: style.color,
          triggerBg: triggerStyle?.backgroundColor,
          triggerColor: triggerStyle?.color,
          text: el.textContent.slice(0, 240),
        }
      })
      check(`${tag}: dark rail space dialog is visible inside 820 viewport and uses dark-surface colors`, dialog.rect.x >= 0 && dialog.rect.right <= 820
        && dialog.rect.y >= 0 && dialog.rect.bottom <= 900 && dialog.rect.width > 250
        && dialog.text.includes('默认工作区') && dialog.bg !== 'rgb(255, 255, 255)' && dialog.triggerBg !== 'rgb(255, 250, 245)', JSON.stringify(dialog).slice(0, 900))
      await screenshot('space-dialog-rail-820-dark.png')
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => !document.querySelector('[data-no996-space-switch-dialog]'), null, { timeout: 6000 })
      const focus = await page.evaluate(() => document.activeElement?.hasAttribute('data-no996-space-switch') === true)
      check(`${tag}: Escape closes dark rail dialog and returns focus to trigger`, focus === true)
      await resetScroll()
    }
  }

  async function verifyMode(theme, width, mode) {
    const tag = `visual08 ${mode} ${theme} ${width}`
    await setMode(mode)
    await resetScroll()
    const base = await viewportState()
    check(`${tag}: no horizontal document/body overflow`, base.docScrollWidth <= width + 1 && base.bodyScrollWidth <= width + 1,
      JSON.stringify({ viewport: base.viewport, docScrollWidth: base.docScrollWidth, bodyScrollWidth: base.bodyScrollWidth }))
    check(`${tag}: stage root fits inside viewport without internal horizontal overflow`, Boolean(base.root)
      && base.root.visible && base.root.width > 300 && base.root.right <= width + 1
      && base.root.scrollWidth <= base.root.clientWidth + 1, JSON.stringify(base.root))
    check(`${tag}: stage and detail are laid out inside viewport width`, Boolean(base.stage && base.detail)
      && base.stage.right <= width + 1 && base.stage.left >= 0
      && base.detail.right <= width + 1 && base.detail.left >= 0
      && base.detail.scrollWidth <= base.detail.clientWidth + 1, JSON.stringify({ stage: base.stage, detail: base.detail }))
    await resetScroll()
    const tabs = await tabsState()
    assertTabs(tag, tabs, mode)

    // Key region visibility + screenshots
    if (mode === 'plane') {
      const nodes = await page.locator('[data-stage3-role-node]').count()
      check(`${tag}: seven role nodes are rendered`, nodes === 7, `nodes=${nodes}`)
      const nodeIds = await page.locator('[data-stage3-role-node]').evaluateAll((els) => els.map((el) => el.getAttribute('data-stage3-role-node')))
      check(`${tag}: seven distinct brand-delivery roles present`, new Set(nodeIds).size === 7 && nodeIds.includes('copywriter') && nodeIds.includes('independent-reviewer'), JSON.stringify(nodeIds))
      let allNodesReachable = true
      const nodeReports = []
      for (const id of nodeIds) {
        await scrollIntoView(`[data-stage3-role-node="${id}"]`)
        const report = await page.evaluate((roleId) => {
          const node = document.querySelector(`[data-stage3-role-node="${roleId}"]`)
          const rect = node.getBoundingClientRect()
          const center = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
          return {
            id: roleId,
            rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height), right: Math.round(rect.right), bottom: Math.round(rect.bottom) },
            inViewport: rect.left >= -1 && rect.top >= -1 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1,
            hit: Boolean(center && (node === center || node.contains(center))),
            selected: node.getAttribute('data-stage3-selected') === 'true',
          }
        }, id)
        nodeReports.push(report)
        if (!report.inViewport || !report.hit || report.rect.width <= 0 || report.rect.height <= 0) allNodesReachable = false
      }
      check(`${tag}: every role node can be scrolled fully into the viewport and is hit-testable`, allNodesReachable, JSON.stringify(nodeReports).slice(0, 1400))
      const selectedNode = nodeReports.find((report) => report.id === 'copywriter')
      check(`${tag}: shared selected role is copywriter`, selectedNode?.selected === true && nodeReports.filter((report) => report.selected).length === 1, JSON.stringify(nodeReports.filter((r) => r.selected)))
      await scrollIntoView('[data-stage3-board]')
      const board = await page.evaluate(() => {
        const el = document.querySelector('[data-stage3-board]')
        const rect = el.getBoundingClientRect()
        return {
          inViewport: rect.top >= -1 && rect.bottom <= innerHeight + 1 && rect.left >= -1 && rect.right <= innerWidth + 1,
          count: document.querySelectorAll('[data-stage3-task-id]').length,
          firstVisible: (() => { const t = document.querySelector('[data-stage3-task-id]'); if (!t) return false; const r = t.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1 })(),
          text: el.textContent?.includes('重写新品标题') === true,
          legend: el.textContent?.includes('未映射岗位的成员：小王') === true,
        }
      })
      check(`${tag}: task board is visible with synthetic 3 task cards and unassigned-member legend`, board.inViewport && board.count === 3 && board.firstVisible && board.text && board.legend, JSON.stringify(board))
      await page.locator('[data-stage3-task-id]').last().evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
      await page.waitForTimeout(180)
      const lastTask = await page.evaluate(() => {
        const el = [...document.querySelectorAll('[data-stage3-task-id]')].at(-1)
        const list = el?.closest('.no996-s3-board__list')
        const rect = el?.getBoundingClientRect()
        const listRect = list?.getBoundingClientRect()
        return { text: el?.textContent?.includes('补齐详情页卖点') === true, inList: Boolean(rect && listRect && rect.top >= listRect.top - 1 && rect.bottom <= listRect.bottom + 1), inViewport: Boolean(rect && rect.top >= -1 && rect.bottom <= innerHeight + 1) }
      })
      check(`${tag}: last task card is reachable inside the board list`, lastTask.text && lastTask.inList && lastTask.inViewport, JSON.stringify(lastTask))
    }

    if (mode === 'island') {
      await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 12000 }).catch(() => {})
      await page.waitForTimeout(350)
      const island = await page.evaluate(() => {
        const container = document.querySelector('.no996-s3-island__canvas')
        const home = document.querySelector('.home-island')
        const canvas = document.querySelector('.no996-s3-island__canvas canvas')
        const fallback = document.querySelector('[data-stage3-island-fallback]')
        const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10, right: Math.round(r.right * 10) / 10, bottom: Math.round(r.bottom * 10) / 10 } }
        const tags = [...document.querySelectorAll('.home-island__tag')].map((el) => {
          const r = el.getBoundingClientRect()
          return {
            id: el.getAttribute('data-member-id'),
            status: el.getAttribute('data-status'),
            pressed: el.getAttribute('aria-pressed'),
            rect: rect(el),
            visible: getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0,
          }
        })
        return {
          container: rect(container), home: rect(home), canvas: rect(canvas), fallback: Boolean(fallback),
          homeCount: document.querySelectorAll('.home-island').length,
          canvasCount: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
          canvasAttr: canvas ? { width: canvas.width, height: canvas.height } : null,
          homePosition: home ? getComputedStyle(home).position : null,
          canvasStyle: canvas ? { width: getComputedStyle(canvas).width, height: getComputedStyle(canvas).height } : null,
          emptySeats: document.querySelectorAll('.home-island [data-empty-seat]').length,
          tags,
          nightVar: home ? getComputedStyle(home).getPropertyValue('--night').trim() : null,
        }
      })
      check(`${tag}: 3D island mounts a real WebGL canvas with the first-version sheet applied`, island.canvasCount === 1 && island.homeCount === 1 && !island.fallback
        && island.homePosition === 'absolute' && island.canvasStyle?.width === `${island.container.width}px` && island.canvasStyle?.height === `${island.container.height}px`, JSON.stringify(island).slice(0, 1300))
      check(`${tag}: canvas fills its 3D container within 2px and has a visible non-zero box`, Boolean(island.canvas && island.container)
        && island.canvas.width > 300 && island.canvas.height > 240
        && Math.abs(island.canvas.width - island.container.width) <= 2 && Math.abs(island.canvas.height - island.container.height) <= 2
        && Math.abs(island.canvas.x - island.container.x) <= 2 && Math.abs(island.canvas.y - island.container.y) <= 2
        && Math.abs(island.home.width - island.container.width) <= 2 && Math.abs(island.home.height - island.container.height) <= 2, JSON.stringify({ container: island.container, canvas: island.canvas, home: island.home, attr: island.canvasAttr }))
      check(`${tag}: synthetic projection shows two real-member tags and five empty seats`, island.tags.length === 2 && island.tags.some((t) => t.id === 'child-copy' && t.pressed === 'true') && island.tags.some((t) => t.id === 'child-review' && t.pressed === 'false') && island.emptySeats === 5, JSON.stringify(island.tags))

      await scrollIntoView('.no996-s3-island__canvas')
      const canvasInView = await page.evaluate(() => {
        const container = document.querySelector('.no996-s3-island__canvas')
        const canvas = document.querySelector('.no996-s3-island__canvas canvas')
        const cr = container.getBoundingClientRect()
        const vr = canvas?.getBoundingClientRect()
        const tags = [...document.querySelectorAll('.home-island__tag')].map((el) => {
          const r = el.getBoundingClientRect()
          const center = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          return {
            id: el.getAttribute('data-member-id'),
            insideContainer: r.left >= cr.left - 2 && r.right <= cr.right + 2 && r.top >= cr.top - 2 && r.bottom <= cr.bottom + 2,
            inViewport: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1,
            hit: Boolean(center && (el === center || el.contains(center))),
            rect: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) },
          }
        })
        return {
          containerInViewport: cr.left >= -1 && cr.right <= innerWidth + 1 && cr.top >= -1 && cr.bottom <= innerHeight + 1,
          canvasInViewport: Boolean(vr && vr.top >= -1 && vr.bottom <= innerHeight + 1 && vr.left >= -1 && vr.right <= innerWidth + 1),
          canvasRect: vr ? { x: Math.round(vr.x), y: Math.round(vr.y), width: Math.round(vr.width), height: Math.round(vr.height) } : null,
          tags,
        }
      })
      check(`${tag}: 3D container and canvas are fully scrollable into the viewport`, canvasInView.containerInViewport && canvasInView.canvasInViewport, JSON.stringify(canvasInView).slice(0, 1000))
      check(`${tag}: all rendered 3D member tags are visible, inside the canvas and hit-testable`, canvasInView.tags.length === 2 && canvasInView.tags.every((t) => t.insideContainer && t.inViewport && t.hit), JSON.stringify(canvasInView.tags))
      if (width === 1440) await screenshot(`island-${theme}-1440-canvas.png`)
    }

    if (mode === 'group') {
      const group = await page.evaluate(() => {
        const el = document.querySelector('[data-stage3-group]')
        const members = document.querySelectorAll('[data-stage3-group-member]').length
        const selected = document.querySelector('[data-stage3-group-member][aria-pressed="true"]')?.getAttribute('data-stage3-group-member')
        const recipient = document.querySelector('[data-stage3-recipient]')
        const handoffs = [...document.querySelectorAll('[data-stage3-handoff-task]')].map((n) => n.getAttribute('data-stage3-handoff-task'))
        const first = document.querySelector('[data-stage3-handoff-task]')
        const rect = first?.getBoundingClientRect()
        return {
          members, selected,
          recipientAttr: recipient?.getAttribute('data-stage3-recipient'),
          recipientText: recipient?.textContent,
          handoffs,
          firstInViewport: Boolean(rect && rect.width > 0 && rect.height > 0 && rect.top >= -1 && rect.bottom <= innerHeight + 1),
          groupVisible: Boolean(el && el.getBoundingClientRect().width > 300),
        }
      })
      check(`${tag}: group view shows seven role chips with copywriter selected`, group.groupVisible && group.members === 7 && group.selected === 'copywriter', JSON.stringify(group))
      check(`${tag}: recipient reflects copywriter member and three synthetic handoffs are present`, group.recipientAttr === 'copywriter' && group.recipientText?.includes('文案岗') && group.recipientText?.includes('成员 文案岗')
        && group.handoffs.length === 3 && group.handoffs.includes('task-1') && group.firstInViewport, JSON.stringify(group).slice(0, 800))
      await scrollIntoView('[data-stage3-handoff-task="task-3"]')
      const lastHandoff = await page.evaluate(() => {
        const el = document.querySelector('[data-stage3-handoff-task="task-3"]')
        const r = el.getBoundingClientRect()
        return { text: el.textContent, inViewport: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 }
      })
      check(`${tag}: last handoff card is fully scrollable into viewport`, lastHandoff.inViewport && lastHandoff.text.includes('补齐详情页卖点'), JSON.stringify({ inViewport: lastHandoff.inViewport }))
      await scrollIntoView('.no996-s3-group__members')
      const memberList = await page.evaluate(() => {
        const el = document.querySelector('.no996-s3-group__members')
        const r = el.getBoundingClientRect()
        return { inViewport: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }
      })
      check(`${tag}: group member list is visible without horizontal clipping`, memberList.inViewport && memberList.scrollWidth <= memberList.clientWidth + 1, JSON.stringify(memberList))
    }

    // Shared detail panel may be taller than the viewport once the targeted input is shown;
    // check horizontal fit and that its title, actions and textarea each scroll into view.
    await scrollIntoView('[data-stage3-detail] h2')
    const detail = await page.evaluate(() => {
      const el = document.querySelector('[data-stage3-detail]')
      const rect = el.getBoundingClientRect()
      const h2 = el.querySelector('h2')
      const h2Rect = h2?.getBoundingClientRect()
      return {
        rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height), right: Math.round(rect.right), bottom: Math.round(rect.bottom) },
        horizontalFit: rect.left >= -1 && rect.right <= innerWidth + 1 && rect.width > 240,
        scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
        h2: h2?.textContent,
        h2Visible: Boolean(h2Rect && h2Rect.width > 0 && h2Rect.height > 0 && h2Rect.top >= -1 && h2Rect.bottom <= innerHeight + 1),
        headText: el.querySelector('.no996-s3-detail__head p')?.textContent,
      }
    })
    check(`${tag}: detail panel fits viewport width without horizontal overflow`, detail.horizontalFit
      && detail.scrollWidth <= detail.clientWidth + 1 && detail.rect.width > 240 && detail.rect.x >= 0 && detail.rect.right <= width + 1, JSON.stringify(detail))
    check(`${tag}: shared detail shows copywriter title and matched member without overlapping tabs`, detail.h2 === '文案岗' && detail.h2Visible && detail.headText?.includes('已匹配成员：文案岗'), JSON.stringify(detail))
    await scrollIntoView('.no996-s3-detail__actions')
    const detailActions = await page.evaluate(() => {
      const el = document.querySelector('.no996-s3-detail__actions')
      const actionRect = el?.getBoundingClientRect()
      const button = el?.querySelector('button')
      const buttonRect = button?.getBoundingClientRect()
      const textarea = el?.querySelector('[data-stage3-targeted-input]')
      const textareaRect = textarea?.getBoundingClientRect()
      return {
        actionsVisible: Boolean(actionRect && actionRect.width > 0 && actionRect.height > 0 && actionRect.left >= -1 && actionRect.right <= innerWidth + 1),
        buttonVisible: Boolean(buttonRect && buttonRect.width > 0 && buttonRect.height > 0 && buttonRect.top >= -1 && buttonRect.bottom <= innerHeight + 1),
        textareaVisible: Boolean(textareaRect && textareaRect.width > 0 && textareaRect.height > 0 && textareaRect.top >= -1 && textareaRect.bottom <= innerHeight + 1 && textareaRect.left >= -1 && textareaRect.right <= innerWidth + 1),
      }
    })
    check(`${tag}: detail action button and targeted textarea scroll fully into viewport`, detailActions.actionsVisible && detailActions.buttonVisible && detailActions.textareaVisible, JSON.stringify(detailActions))

    // Style/contrast snapshot for this mode/theme.
    const styles = await collectStyles(mode)
    styleSnapshots[`${width}-${theme}-${mode}`] = styles
    const missing = styles.items.filter((item) => item.missing).map((item) => item.sel)
    check(`${tag}: all expected style probes resolve`, missing.length === 0, JSON.stringify(missing))
    if (theme === 'light') {
      const failures = styles.items.filter((item) => {
        const threshold = item.kind === 'primary' ? 4.5 : item.kind === 'secondary' ? 3.2 : 3.0
        return item.contrast < threshold
      })
      check(`${tag}: light surfaces have readable text contrast`, failures.length === 0, JSON.stringify(failures).slice(0, 1200))
      check(`${tag}: light root and card surfaces are light`, styles.surfaces.root.luminance > 0.7 && styles.surfaces.card.luminance > 0.7, JSON.stringify(styles.surfaces))
      if (mode === 'island') {
        check(`${tag}: light island uses daylight palette`, Number(styles.surfaces.night) <= 0.05, JSON.stringify(styles.surfaces))
      }
    } else {
      const failures = styles.items.filter((item) => item.contrast < 4.5)
      check(`${tag}: dark surfaces have readable text contrast >= 4.5`, failures.length === 0, JSON.stringify(failures).slice(0, 1600))
      check(`${tag}: dark root, detail and card surfaces are dark`, styles.surfaces.root.luminance <= 0.05
        && styles.surfaces.detail.luminance <= 0.08 && styles.surfaces.card.luminance <= 0.08, JSON.stringify(styles.surfaces))
      await resetScroll()
      await page.waitForTimeout(250)
      const light = styleSnapshots[`${width}-light-${mode}`]
      const surfaceChanged = styles.surfaces.root.rgba !== light.surfaces.root.rgba
        && styles.surfaces.detail.rgba !== light.surfaces.detail.rgba
        && styles.surfaces.card.rgba !== light.surfaces.card.rgba
      const titleChanged = styles.items.find((i) => i.sel === '.no996-s3__title')?.color !== light.items.find((i) => i.sel === '.no996-s3__title')?.color
      check(`${tag}: official dark attribute changes root/card backgrounds and title color`, surfaceChanged && titleChanged,
        JSON.stringify({ dark: styles.surfaces, light: light.surfaces, titleDark: styles.items.find((i) => i.sel === '.no996-s3__title')?.color, titleLight: light.items.find((i) => i.sel === '.no996-s3__title')?.color }))
      if (mode === 'group') {
        check(`${tag}: dark selected member chip is no longer white-on-white`, styles.items.find((i) => i.sel === '.no996-s3-memberChip.is-selected')?.contrast >= 7
          && styles.surfaces.selectedChip?.rgba !== light.surfaces.selectedChip?.rgba
          && styles.surfaces.selectedChip?.luminance <= 0.1, JSON.stringify({ dark: styles.surfaces.selectedChip, light: light.surfaces.selectedChip, contrast: styles.items.find((i) => i.sel === '.no996-s3-memberChip.is-selected')?.contrast }))
      }
      if (mode === 'island') {
        check(`${tag}: dark island switches to night palette`, Number(styles.surfaces.night) >= 0.9 && Number(light.surfaces.night) <= 0.05, JSON.stringify({ dark: styles.surfaces.night, light: light.surfaces.night }))
      }
    }

    // Primary screenshot at the top of the page for this mode/theme.
    await resetScroll()
    await page.waitForTimeout(300)
    await screenshot(`${mode}-${theme}-${width}.png`)
    if (width === 820 && theme === 'dark' && (mode === 'plane' || mode === 'group' || mode === 'island')) {
      await scrollIntoView('[data-stage3-detail] h2')
      await screenshot(`${mode}-dark-820-detail.png`)
    }
    if (width === 820 && theme === 'light' && mode === 'plane') {
      await scrollIntoView('[data-stage3-detail] h2')
      await screenshot('plane-light-820-detail.png')
    }
    await resetScroll()
    log('MODE_OK', { tag, doc: base.docScrollWidth, tabs: tabs.tabs.map((t) => `${t.id}:${t.rect.x},${t.rect.y},${t.rect.width}`), root: base.root ? { w: base.root.width, right: base.root.right } : null })
  }

  for (const width of [1440, 820]) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(650)
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') {
        await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
      } else {
        await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
      }
      await page.waitForTimeout(500)
      log('THEME_PASS_START', { width, theme })
      check(`${width} ${theme}: theme attribute matches requested pass`, (await page.evaluate(() => document.body.hasAttribute('data-ds-dark-theme'))) === (theme === 'dark'))
      await resetScroll()
      for (const mode of ['plane', 'island', 'group']) {
        await verifyMode(theme, width, mode)
      }
      if (width === 820) await checkRail820(theme)
      await keyboardChecks(theme, width)
      // Restore shared selected role and clean mode before next pass.
      await setMode('plane')
      await resetScroll()
      log('THEME_PASS_END', JSON.stringify({
        width, theme,
        minContrastDark: theme === 'dark' ? Math.min(...['plane', 'island', 'group'].flatMap((m) => styleSnapshots[`${width}-dark-${m}`].items.filter((i) => !i.missing).map((i) => i.contrast))) : undefined,
      }))
    }
  }

  // ---------- Reduced motion ----------
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
  await page.waitForTimeout(450)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(300)
  const motionPrefs = await page.evaluate(() => ({ reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }))
  check('prefers-reduced-motion: reduce is emulated and observed by the page', motionPrefs.reduce === true, JSON.stringify(motionPrefs))
  await setMode('plane')
  await resetScroll()
  const motionStyles = await page.evaluate(() => {
    function maxSeconds(value) {
      if (!value) return 0
      return Math.max(...String(value).split(',').map((part) => {
        const text = part.trim()
        if (text.endsWith('ms')) return Number.parseFloat(text) / 1000
        return Number.parseFloat(text)
      }).filter((n) => Number.isFinite(n)))
    }
    const selectors = ['.no996-s3', '.no996-s3__btn', '.no996-s3__btn--primary', '.no996-s3__mode', '.no996-s3-node__main', '.no996-s3__link', '.no996-s3__select', '.no996-space-switcher__trigger']
    const values = {}
    for (const sel of selectors) {
      const el = document.querySelector(sel)
      if (!el) { values[sel] = { missing: true }; continue }
      const style = getComputedStyle(el)
      values[sel] = {
        transitionDuration: style.transitionDuration,
        animationDuration: style.animationDuration,
        maxTransitionSeconds: maxSeconds(style.transitionDuration),
        maxAnimationSeconds: maxSeconds(style.animationDuration),
      }
    }
    return values
  })
  const motionFailures = Object.entries(motionStyles).filter(([, value]) => value.missing || value.maxTransitionSeconds > 0.0101 || value.maxAnimationSeconds > 0.0101)
  check('reduced motion: stage root/buttons/tabs/inputs/switcher transition and animation durations <= 0.01s', motionFailures.length === 0, JSON.stringify({ motionFailures, motionStyles }).slice(0, 1600))
  await setMode('island')
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 10000 })
  await page.waitForTimeout(1100)
  const motionIsland = await page.evaluate(() => {
    function maxSeconds(value) {
      if (!value) return 0
      return Math.max(...String(value).split(',').map((part) => {
        const text = part.trim()
        if (text.endsWith('ms')) return Number.parseFloat(text) / 1000
        return Number.parseFloat(text)
      }).filter((n) => Number.isFinite(n)))
    }
    const tags = [...document.querySelectorAll('.home-island__tag')].map((el) => {
      const style = getComputedStyle(el)
      return { transition: style.transitionDuration, animation: style.animationDuration, maxTransitionSeconds: maxSeconds(style.transitionDuration), maxAnimationSeconds: maxSeconds(style.animationDuration) }
    })
    return {
      canvasCount: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
      reduceMatches: matchMedia('(prefers-reduced-motion: reduce)').matches,
      tags,
    }
  })
  check('reduced motion: first-version island keeps its canvas and its tags have no long CSS transitions/animations', motionIsland.canvasCount === 1 && motionIsland.reduceMatches
    && motionIsland.tags.length === 2 && motionIsland.tags.every((tag) => tag.maxTransitionSeconds <= 0.0101 && tag.maxAnimationSeconds <= 0.0101), JSON.stringify(motionIsland))

  // Observe first-version JS animation loop: count rAF callbacks in reduce vs normal.
  await page.evaluate(() => {
    window.__visual08Raf = 0
    const original = window.requestAnimationFrame.bind(window)
    window.__visual08RafOriginal = original
    window.requestAnimationFrame = (callback) => original((time) => {
      window.__visual08Raf += 1
      return callback(time)
    })
    // Trigger a fresh invalidation through the public zoom control; reduced motion should settle.
    document.querySelector('[data-stage3-island-zoom-in]')?.click()
  })
  await page.waitForTimeout(900)
  const countBeforeReduce = await page.evaluate(() => window.__visual08Raf)
  await page.waitForTimeout(700)
  const countAfterReduce = await page.evaluate(() => window.__visual08Raf)
  const reduceDelta = countAfterReduce - countBeforeReduce
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForTimeout(500)
  const normalBefore = await page.evaluate(() => window.__visual08Raf)
  await page.waitForTimeout(700)
  const normalAfter = await page.evaluate(() => window.__visual08Raf)
  const normalDelta = normalAfter - normalBefore
  log('REDUCED_MOTION_JS_RAF', { reduceDelta, normalDelta })
  check('reduced motion stops the island continuous JS animation loop while normal motion resumes it', reduceDelta <= 5 && normalDelta >= 10, JSON.stringify({ reduceDelta, normalDelta }))
  await page.evaluate(() => { if (window.__visual08RafOriginal) window.requestAnimationFrame = window.__visual08RafOriginal })
  await setMode('plane')
  await resetScroll()

  // ---------- Resource release / remount ----------
  await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
  await page.waitForTimeout(350)
  const resource = { steps: [] }
  await setMode('plane')
  await resetScroll()
  const before = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
    detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
    homeIsland: document.querySelectorAll('.home-island').length,
    canvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
  }))
  resource.before = before
  check('resource baseline: plane view has no island DOM, copywriter selected', before.mode === 'plane' && before.selectedRole === 'copywriter' && before.detail === '文案岗'
    && before.homeIsland === 0 && before.canvas === 0 && before.selectedTab === 'plane', JSON.stringify(before))

  await setMode('island')
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 12000 })
  await page.waitForTimeout(900)
  const mounted = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    homeIsland: document.querySelectorAll('.home-island').length,
    canvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id'),
    detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
    selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
  }))
  resource.mounted = mounted
  check('resource: switching to 3D mounts one island/canvas and keeps copywriter selection', mounted.mode === 'island' && mounted.homeIsland === 1 && mounted.canvas === 1
    && mounted.selectedTag === 'child-copy' && mounted.detail === '文案岗' && mounted.selectedTab === 'island', JSON.stringify(mounted))
  // Attach a real listener before unmount; observe whether forceContextLoss emits an event (recorded, not required).
  await page.evaluate(() => {
    window.__visual08CtxLost = 0
    const canvas = document.querySelector('.no996-s3-island__canvas canvas')
    canvas?.addEventListener('webglcontextlost', () => { window.__visual08CtxLost += 1 })
  })
  await setMode('plane')
  await page.waitForFunction(() => document.querySelectorAll('.home-island').length === 0
    && document.querySelectorAll('.no996-s3-island__canvas canvas').length === 0
    && document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode') === 'plane', null, { timeout: 8000 })
  await page.waitForTimeout(500)
  const unmountedToPlane = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    homeIsland: document.querySelectorAll('.home-island').length,
    canvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    selectedRole: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node'),
    detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
    selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
    ctxLostEvents: window.__visual08CtxLost ?? null,
  }))
  resource.unmountedToPlane = unmountedToPlane
  check('resource: returning to plane unmounts island DOM and canvas (counts 0) and keeps shared selection/tabs', unmountedToPlane.mode === 'plane'
    && unmountedToPlane.homeIsland === 0 && unmountedToPlane.canvas === 0 && unmountedToPlane.selectedRole === 'copywriter'
    && unmountedToPlane.detail === '文案岗' && unmountedToPlane.selectedTab === 'plane', JSON.stringify(unmountedToPlane))

  await setMode('group')
  const inGroup = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    homeIsland: document.querySelectorAll('.home-island').length,
    canvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    recipient: document.querySelector('[data-stage3-recipient]')?.getAttribute('data-stage3-recipient'),
    detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
    selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
  }))
  resource.inGroup = inGroup
  check('resource: group view also has no island/canvas DOM and retains shared selection', inGroup.mode === 'group' && inGroup.homeIsland === 0 && inGroup.canvas === 0
    && inGroup.recipient === 'copywriter' && inGroup.detail === '文案岗' && inGroup.selectedTab === 'group', JSON.stringify(inGroup))

  await setMode('island')
  await page.waitForSelector('.no996-s3-island__canvas canvas', { timeout: 12000 })
  await page.waitForTimeout(950)
  const remounted = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    homeIsland: document.querySelectorAll('.home-island').length,
    canvas: document.querySelectorAll('.no996-s3-island__canvas canvas').length,
    selectedTag: document.querySelector('.home-island__tag[aria-pressed="true"]')?.getAttribute('data-member-id'),
    tags: document.querySelectorAll('.home-island__tag').length,
    detail: document.querySelector('[data-stage3-detail] h2')?.textContent,
    selectedTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
  }))
  resource.remounted = remounted
  check('resource: switching back to 3D recreates one canvas/island with selection preserved', remounted.mode === 'island' && remounted.homeIsland === 1 && remounted.canvas === 1
    && remounted.selectedTag === 'child-copy' && remounted.tags === 2 && remounted.detail === '文案岗' && remounted.selectedTab === 'island', JSON.stringify(remounted))
  await scrollIntoView('.no996-s3-island__canvas')
  await screenshot('island-rebuilt-1440-light.png')
  await setMode('plane')
  log('RESOURCE_RELEASE', resource)

  // ---------- Final hygiene ----------
  const finalErrors = [...pageErrors]
  check('no page errors across the whole visual probe', finalErrors.length === 0, JSON.stringify(finalErrors))
  check('no unexpected failed responses (favicon excluded)', badResponses.length === 0, JSON.stringify(badResponses))
  check('no console errors besides favicon (if any)', consoleErrors.length === 0, JSON.stringify(consoleErrors))

  // Compact style summary for docs/report.
  const styleSummary = {}
  for (const [key, snapshot] of Object.entries(styleSnapshots)) {
    const present = snapshot.items.filter((item) => !item.missing)
    styleSummary[key] = {
      surfaces: snapshot.surfaces,
      minContrast: Math.min(...present.map((item) => item.contrast)),
      minItem: present.reduce((min, item) => (item.contrast < min.contrast ? item : min), present[0]),
      items: present.map(({ sel, label, kind, color, background, contrast }) => ({ sel, label, kind, color, background, contrast })),
    }
  }
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({
    ok: true,
    landingMs,
    syntheticProjectionNote,
    webglInfo,
    assertions,
    assertionCount: assertions.length,
    screenshots,
    styleSummary,
    resource,
    motion: { motionPrefs, motionStyles, motionIsland, reduceDelta, normalDelta },
    sidebar: { wide: sidebarWide, rail: sidebarRail, restored: sidebarRestored, focusAfterEscape },
    logs,
  }, null, 2))
  log('ALL_OK', { assertions: assertions.length, screenshots: screenshots.length, landingMs, minDarkContrast: Math.min(...Object.entries(styleSummary).filter(([key]) => key.includes('-dark-')).map(([, value]) => value.minContrast)) })
  await browser.close()
  browser = null
  await service.close()
  closed = true
} catch (error) {
  const safeError = String(error?.stack || error).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]')
  log('VISUAL08_FAILED', safeError)
  writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify({ ok: false, error: safeError, assertions, screenshots, styleSnapshots, logs }, null, 2))
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (!closed) await service.close().catch(() => {})
  try { rmSync(dataRoot, { recursive: true, force: true }) } catch { /* best effort temp cleanup */ }
}
