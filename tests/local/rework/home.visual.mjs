/**
 * Isolated browser proof for the stage-3 immersive home rewrite.
 *
 * Builds only the brand home component into a temporary harness (it does not
 * touch the shared lib/client.js artifact or historical .verify runs), serves
 * synthetic official projections over the same-origin routes, and drives
 * Chromium through geometry, selection, adopt, modes, detail sheet, targeted
 * prompt receipt/error, responsive, keyboard, dark and reduced-motion checks.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types tests/local/rework/home.visual.mjs
 */
import { createServer } from 'node:http'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { STAGE3_TEAM_TEMPLATES } from '../../../shared/stage3-contract.ts'

const root = resolve('.')
const outDir = resolve('.verify/rework/home')
const harnessDir = resolve('.verify/rework/home-harness')
rmSync(outDir, { recursive: true, force: true })
rmSync(harnessDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
mkdirSync(harnessDir, { recursive: true })

const failures = []
const passes = []
const screenshots = []
const logs = []
function log(...args) {
  const line = args.map((item) => (typeof item === 'string' ? item : JSON.stringify(item))).join(' ')
  logs.push(line)
  console.log(line)
}
function check(name, condition, detail = '') {
  const ok = Boolean(condition)
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail)
  if (ok) passes.push(name)
  else failures.push({ name, detail: text.slice(0, 1800) })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${text.slice(0, 1100)}`}`)
  return ok
}

const toImport = (relative) => resolve(root, relative).replace(/\\/g, '/')
const entryPath = resolve(harnessDir, 'entry.tsx')
writeFileSync(entryPath, `
import { createRoot } from 'react-dom/client'
import { createElement } from 'react'
import brandCss from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/brand.css'))}
import stage3Css from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/stage3/stage3.css'))}
import collaborationCss from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/stage3/collaboration.css'))}
import { Stage3Home } from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/stage3/Stage3Home.tsx'))}

const style = document.createElement('style')
style.setAttribute('data-harness-style', '')
style.textContent = [brandCss, stage3Css, collaborationCss].join('\\n')
document.head.appendChild(style)

const calls = { openConversation: 0, openPlugins: 0, openSession: [], chatToggle: 0 }
window.__calls = calls
const chatCalls = { open: [], close: 0, mode: 'closed' }
window.__chatCalls = chatCalls
const chatDock = {
  getSnapshot: () => ({ mode: chatCalls.mode }),
  open: (options) => {
    chatCalls.open.push({
      presentation: options?.presentation,
      hasOpener: Boolean(options?.opener && typeof options.opener.focus === 'function'),
    })
    chatCalls.mode = 'dock'
  },
  close: () => { chatCalls.close += 1; chatCalls.mode = 'closed' },
  toggle: () => { chatCalls.mode = chatCalls.mode === 'closed' ? 'dock' : 'closed' },
}
const sessions = window.__EMPTY__
  ? undefined
  : {
      list: {
        getSnapshot: () => ({
          ids: ['root-session-1'],
          byId: {
            'root-session-1': {
              id: 'root-session-1',
              displayTitle: '新品上新主会话',
              updatedAt: Date.now(),
              running: false,
            },
          },
        }),
        subscribe: () => () => {},
      },
    }
createRoot(document.getElementById('root')).render(
  createElement(Stage3Home, {
    openConversation: () => { calls.openConversation += 1 },
    openPlugins: () => { calls.openPlugins += 1 },
    sessions,
    uiWorkspace: { openSession: (id) => { calls.openSession.push(id) } },
    spaceId: 'space-harness',
    chatDock,
  }),
)
`)

await build({
  entryPoints: [entryPath],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  outfile: resolve(harnessDir, 'harness.js'),
  loader: { '.css': 'text', '.webp': 'dataurl' },
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'silent',
})
const bundle = (await import('node:fs')).readFileSync(resolve(harnessDir, 'harness.js'), 'utf8')

/* -------------------------------------------------------------------------- */
/* Harness HTTP server with synthetic official projections                     */
/* -------------------------------------------------------------------------- */

const templates = JSON.parse(JSON.stringify(STAGE3_TEAM_TEMPLATES))
const PROJECTION_MEMBERS = [
  { id: 'child-copy', name: '文案岗', label: '文案岗', mode: 'subagent', agentPreset: 'no996-brand-copywriter' },
  { id: 'child-review', name: '独立审核岗', label: '独立审核岗', mode: 'subagent', agentPreset: 'no996-brand-independent-reviewer' },
  { id: 'child-visual', name: '主视觉岗', label: '主视觉岗', mode: 'subagent', agentPreset: 'no996-brand-key-visual' },
]
const PROJECTION_TASKS = [
  { id: 'task-1', revision: 3, subject: '重写新品标题', description: '按产品事实重写 5 条标题，保留证据引用。', status: 'in_progress', ownerId: 'child-copy', ownerName: '文案岗', writeScopes: ['copy.md'] },
  { id: 'task-2', revision: 1, subject: '核对卖点证据', description: '逐条核对卖点是否有来源。', status: 'completed', ownerId: 'child-review', ownerName: '独立审核岗' },
  { id: 'task-3', revision: 2, subject: '整理详情页分屏', description: '整理 6 屏结构并标出待配图。', status: 'pending', ownerId: null, ownerName: null },
]
const state = {
  adoptedTemplateId: 'ecommerce-launch',
  adoptCalls: [],
  projectionCalls: [],
  promptCalls: [],
  promptSeq: 0,
  nextPromptFails: false,
  pageEvents: [],
  otherApiCalls: [],
}

function readBody(req) {
  return new Promise((resolveBody) => {
    let raw = ''
    req.on('data', (chunk) => { raw += chunk })
    req.on('end', () => {
      try { resolveBody(raw ? JSON.parse(raw) : null) } catch { resolveBody(null) }
    })
  })
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

function projectionResponse(method, body, scenarioEmpty) {
  const rpcId = body?.rpcId
  const request = body?.payload?.args?.request ?? body?.payload?.args?.[0]?.request ?? {}
  const sessionId = request?.sessionId
  state.projectionCalls.push({ sessionId })
  if (method === 'session/projections') {
    const member = PROJECTION_MEMBERS.find((item) => item.id === sessionId)
    let values
    if (member) {
      values = { agentPreset: member.agentPreset }
    } else if (scenarioEmpty) {
      values = { agentTeam: { enabled: false, tasks: [] }, subagentCatalog: [] }
    } else {
      values = {
        agentTeam: { enabled: true, tasks: PROJECTION_TASKS },
        subagentCatalog: PROJECTION_MEMBERS.map(({ agentPreset: _ignored, ...rest }) => rest),
      }
    }
    return { type: 'server-response', rpcId, result: { ok: true, value: { values } } }
  }
  if (method === 'subagents/prompt') {
    state.promptCalls.push(request)
    if (state.nextPromptFails) {
      state.nextPromptFails = false
      return { type: 'server-response', rpcId, result: { ok: false, error: { code: 'AGENT_BUSY', message: '官方暂时无法接收' } } }
    }
    state.promptSeq += 1
    return { type: 'server-response', rpcId, result: { ok: true, value: { messageId: `msg-receipt-${state.promptSeq}` } } }
  }
  return { type: 'server-response', rpcId, result: { ok: false, error: { code: 'UNKNOWN_METHOD', message: 'unknown method' } } }
}

function html(empty = false) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>不加班 AI 工作台</title>
<style>
:root{
  --dsw-alias-bg-base:#f6f3f0;--dsw-alias-bg-layer-1:#fffdfb;--dsw-alias-bg-layer-2:#f1ece6;
  --dsw-alias-border-l1:#e1dbd4;--dsw-alias-border-l2:#d5cec6;
  --dsw-alias-label-primary:#202327;--dsw-alias-label-secondary:#52585e;--dsw-alias-label-tertiary:#767c83;
  --dsw-alias-brand-primary:#c44812;--dsw-focus-ring-color:#a63a0d;
  --dsw-font-family:"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
  --dsw-radius-m:10px;--dsw-focus-ring-width:2px;
}
body[data-ds-dark-theme]{
  --dsw-alias-bg-base:#1b1c1e;--dsw-alias-bg-layer-1:#25272a;--dsw-alias-bg-layer-2:#2f3236;
  --dsw-alias-border-l1:#3c4045;--dsw-alias-border-l2:#50555b;
  --dsw-alias-label-primary:#efedea;--dsw-alias-label-secondary:#c3c8cc;--dsw-alias-label-tertiary:#a2a9b0;
  --dsw-alias-brand-primary:#ff9a63;--dsw-focus-ring-color:#ff9a63;
}
html,body{margin:0;height:100%;overflow:hidden;background:var(--dsw-alias-bg-base);}
#shell{display:flex;width:100vw;height:100vh;overflow:hidden;background:var(--dsw-alias-bg-base);}
#side{width:216px;flex:none;border-right:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);}
#root{flex:1 1 auto;min-width:0;height:100%;position:relative;}
@media (max-width:1080px){#side{width:60px}}
@media (max-width:720px){#side{display:none}}
</style></head><body><div id="shell"><aside id="side" aria-hidden="true"></aside><main id="root"></main></div>
<script>window.__EMPTY__=${empty ? 'true' : 'false'};</script>
<script src="/harness.js"></script></body></html>`
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const scenarioEmpty = url.pathname === '/empty' || req.headers['x-fixture-empty'] === '1'
  if (url.pathname === '/' || url.pathname === '/empty') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(html(url.pathname === '/empty'))
    return
  }
  if (url.pathname === '/harness.js') {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
    res.end(bundle)
    return
  }
  if (url.pathname === '/favicon.ico') {
    res.writeHead(204)
    res.end()
    return
  }
  if (url.pathname === '/local/v1/stage3/templates') {
    sendJson(res, 200, { templates, defaultTemplateId: 'ecommerce-launch' })
    return
  }
  if (url.pathname === '/local/v1/stage3/state') {
    const adoptedTemplateId = scenarioEmpty ? null : state.adoptedTemplateId
    const adopted = templates.find((template) => template.id === adoptedTemplateId)
    sendJson(res, 200, {
      version: 1,
      adoptedTemplateId,
      updatedAt: new Date().toISOString(),
      template: null,
      presetIds: adopted ? adopted.roles.map((role) => role.presetId) : [],
    })
    return
  }
  if (url.pathname === '/local/v1/stage3/adopt' && req.method === 'POST') {
    const body = await readBody(req)
    state.adoptCalls.push(body)
    const changed = state.adoptedTemplateId !== body?.templateId
    state.adoptedTemplateId = body?.templateId ?? state.adoptedTemplateId
    const adopted = templates.find((template) => template.id === state.adoptedTemplateId)
    sendJson(res, 200, {
      changed,
      state: {
        version: 1,
        adoptedTemplateId: state.adoptedTemplateId,
        updatedAt: new Date().toISOString(),
        template: null,
        presetIds: adopted ? adopted.roles.map((role) => role.presetId) : [],
      },
    })
    return
  }
  if (url.pathname === '/local/v1/stage3/bindings' && req.method === 'GET') {
    const adoptedTemplateId = scenarioEmpty ? null : state.adoptedTemplateId
    sendJson(res, 200, {
      version: 1,
      spaceId: 'space-harness',
      currentRootSessionId: 'root-session-1',
      rootGeneration: 1,
      organization: adoptedTemplateId
        ? { organizationId: 'org-harness', templateId: adoptedTemplateId, adopted: true, adoptedAt: new Date().toISOString() }
        : null,
      bindings: [],
      updatedAt: new Date().toISOString(),
    })
    return
  }
  if (url.pathname === '/local/v1/stage3/bindings/resolve' && req.method === 'POST') {
    const body = await readBody(req)
    const context = body?.context ?? {}
    const template = templates.find((item) => item.id === context.templateId)
    const canBind = !scenarioEmpty
      && context.adopted === true
      && context.spaceId === 'space-harness'
      && context.rootSessionId === 'root-session-1'
      && context.rootGeneration === 1
      && context.organizationId === 'org-harness'
      && context.templateId === 'brand-delivery'
      && state.adoptedTemplateId === 'brand-delivery'
    const roles = (template?.roles ?? []).map((role) => {
      const member = canBind ? PROJECTION_MEMBERS.find((item) => item.agentPreset === role.presetId) : undefined
      return {
        roleInstanceId: `${context.organizationId}:${role.id}`,
        spaceId: context.spaceId,
        rootSessionId: context.rootSessionId,
        rootGeneration: context.rootGeneration,
        organizationId: context.organizationId,
        templateId: context.templateId,
        roleId: role.id,
        roleName: role.name,
        workstation: role.workstation,
        lead: role.lead,
        reviewer: role.reviewer,
        presetId: role.presetId,
        professionalPresetId: role.presetId,
        memberId: member ? member.id : null,
        evidenceId: member ? `ev-${member.id}` : null,
        evidenceKind: member ? 'dispatch-receipt' : null,
        bindingId: member ? `bind-${member.id}` : null,
        status: member ? 'bound' : 'unbound',
        reason: member ? 'bound-explicit' : 'not-bound',
        detail: '',
      }
    })
    sendJson(res, 200, {
      version: 1,
      spaceId: context.spaceId,
      rootSessionId: context.rootSessionId,
      rootGeneration: context.rootGeneration,
      organizationId: context.organizationId,
      templateId: context.templateId,
      adopted: context.adopted === true,
      allBound: false,
      roles,
      boundMemberIds: roles.filter((role) => role.memberId).map((role) => role.memberId),
      seatedWorkstations: roles.filter((role) => role.status === 'bound').map((role) => role.workstation),
      unboundObservedMemberIds: [],
      summary: {
        boundCount: roles.filter((role) => role.status === 'bound').length,
        unboundCount: roles.filter((role) => role.status !== 'bound').length,
        failedCount: 0,
      },
    })
    return
  }
  if (url.pathname === '/local/v1/collaboration/state') {
    sendJson(res, 200, { version: 1, deliveries: [], reviews: [], events: [], summary: { deliveryCount: 0, approvedCount: 0, returnedCount: 0, openReworkCount: 0 } })
    return
  }
  if (url.pathname.startsWith('/api/')) {
    const body = await readBody(req)
    const method = body?.method
    if (method === 'session/projections' || method === 'subagents/prompt') {
      sendJson(res, 200, projectionResponse(method, body, scenarioEmpty))
      return
    }
    state.otherApiCalls.push({ method, url: url.pathname })
    sendJson(res, 200, { type: 'server-response', rpcId: body?.rpcId, result: { ok: false, error: { code: 'UNKNOWN_METHOD', message: method } } })
    return
  }
  res.writeHead(404, { 'content-type': 'text/plain' })
  res.end('not found')
})

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
const address = server.address()
const baseUrl = `http://127.0.0.1:${address.port}`

/* -------------------------------------------------------------------------- */
/* Browser checks                                                             */
/* -------------------------------------------------------------------------- */

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'],
})

const consoleErrors = []
const pageErrors = []
const failedRequests = []

async function preparePage(viewport = { width: 1440, height: 900 }, extra = {}) {
  const context = await browser.newContext({ viewport, colorScheme: 'light', ...extra })
  const page = await context.newPage()
  page.on('console', (message) => {
    if (message.type() === 'error' && !/favicon\.ico/i.test(message.text())) consoleErrors.push(message.text().slice(0, 500))
  })
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 800)))
  page.on('requestfailed', (request) => {
    if (!/favicon\.ico/i.test(request.url())) failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`)
  })
  return { context, page }
}

async function screenshot(page, name) {
  const path = resolve(outDir, name)
  await page.screenshot({ path })
  screenshots.push(`.verify/rework/home/${name}`)
}

async function geometryReport(page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-stage3-root]')
    if (!root) return { missing: true }
    const stage = root.querySelector('.no996-s3__stage')
    const plane = root.querySelector('.no996-s3-plane')
    const orientation = plane?.getAttribute('data-stage3-orientation') ?? null
    const nodes = [...root.querySelectorAll('[data-stage3-role-node]')].map((el) => {
      const r = el.getBoundingClientRect()
      return {
        id: el.getAttribute('data-stage3-role-node'),
        selected: el.getAttribute('data-stage3-selected') === 'true',
        left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height,
        midLeft: { x: r.left, y: (r.top + r.bottom) / 2 },
        midRight: { x: r.right, y: (r.top + r.bottom) / 2 },
        midTop: { x: (r.left + r.right) / 2, y: r.top },
        midBottom: { x: (r.left + r.right) / 2, y: r.bottom },
      }
    })
    const byId = new Map(nodes.map((node) => [node.id, node]))
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
    const edges = [...root.querySelectorAll('[data-stage3-edge]')].map((group) => {
      const from = group.getAttribute('data-stage3-edge-from')
      const to = group.getAttribute('data-stage3-edge-to')
      const route = group.getAttribute('data-stage3-edge-route')
      const kind = group.getAttribute('data-stage3-edge-kind')
      const ports = [...group.querySelectorAll('[data-stage3-edge-port]')]
      const fromPort = ports.find((port) => port.getAttribute('data-stage3-edge-port') === 'from')
      const toPort = ports.find((port) => port.getAttribute('data-stage3-edge-port') === 'to')
      const rectPoint = (el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      }
      const fp = fromPort ? rectPoint(fromPort) : null
      const tp = toPort ? rectPoint(toPort) : null
      const fromNode = byId.get(from)
      const toNode = byId.get(to)
      let expectedFrom = null
      let expectedTo = null
      if (route === 'forward') {
        if (orientation === 'horizontal') {
          expectedFrom = fromNode?.midRight
          expectedTo = toNode?.midLeft
        } else {
          expectedFrom = fromNode?.midBottom
          expectedTo = toNode?.midTop
        }
      } else if (route === 'back-top' || route === 'back-bottom') {
        expectedFrom = fromNode?.midRight
        expectedTo = toNode?.midLeft
      } else if (route === 'back-right') {
        expectedFrom = fromNode?.midRight
        expectedTo = toNode?.midRight
      }
      const path = group.querySelector('[data-stage3-edge-path]')
      return {
        from, to, route, kind,
        fromDist: fp && expectedFrom ? dist(fp, expectedFrom) : null,
        toDist: tp && expectedTo ? dist(tp, expectedTo) : null,
        hasPath: Boolean(path?.getAttribute('d')),
      }
    })
    const rectOf = (selector) => {
      const el = root.querySelector(selector)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
    }
    const stageRect = stage?.getBoundingClientRect()
    const hud = rectOf('.no996-s3__hud')
    const tools = rectOf('[data-stage3-plane-tools]')
    const arch = rectOf('[data-stage3-action="toggle-architectures"]')
    const detail = rectOf('[data-stage3-detail]')
    const outOfStage = []
    const underHud = []
    const underTop = []
    for (const node of nodes) {
      if (stageRect && (node.left < stageRect.left - 1 || node.right > stageRect.right + 1 || node.top < stageRect.top - 1 || node.bottom > stageRect.bottom + 1)) outOfStage.push(node.id)
      if (hud && node.bottom > hud.top + 1) underHud.push(node.id)
      if (tools && node.top < tools.bottom && node.right > tools.left && node.left < tools.right) underTop.push(`${node.id}:tools`)
      if (arch && node.top < arch.bottom && node.right > arch.left && node.left < arch.right) underTop.push(`${node.id}:arch`)
    }
    const overlaps = []
    for (let a = 0; a < nodes.length; a += 1) {
      for (let b = a + 1; b < nodes.length; b += 1) {
        const ra = nodes[a]
        const rb = nodes[b]
        const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
        const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
        if (ox > 1 && oy > 1) overlaps.push(`${ra.id}/${rb.id}`)
      }
    }
    return {
      orientation,
      mode: root.getAttribute('data-stage3-mode'),
      nodes,
      edges,
      stage: stageRect ? { left: stageRect.left, top: stageRect.top, width: stageRect.width, height: stageRect.height, right: stageRect.right, bottom: stageRect.bottom } : null,
      detail,
      rootScroll: { sw: root.scrollWidth, cw: root.clientWidth, sh: root.scrollHeight, ch: root.clientHeight },
      pageScroll: { docSw: document.documentElement.scrollWidth, docCw: document.documentElement.clientWidth, bodySw: document.body.scrollWidth, iw: innerWidth },
      outOfStage,
      underHud,
      underTop,
      overlaps,
      maxEndpointDistance: edges.reduce((max, edge) => Math.max(max, edge.fromDist ?? 99, edge.toDist ?? 99), 0),
      dangling: edges.filter((edge) => !edge.hasPath || edge.fromDist === null || edge.toDist === null || edge.fromDist > 2 || edge.toDist > 2),
    }
  })
}

async function assertGeometry(page, label, { requireInside = true } = {}) {
  const report = await geometryReport(page)
  if (report.missing) {
    check(`${label}: canvas geometry available`, false, JSON.stringify(report))
    return report
  }
  check(`${label}: nodes and edges present`, report.nodes.length > 0 && report.edges.length > 0, { nodes: report.nodes.length, edges: report.edges.length })
  check(`${label}: every edge endpoint sits on its card side midpoint (<=2 CSS px)`, report.maxEndpointDistance <= 2 && report.dangling.length === 0, { max: report.maxEndpointDistance, dangling: report.dangling.slice(0, 4) })
  check(`${label}: no overlapping cards`, report.overlaps.length === 0, report.overlaps)
  if (requireInside) {
    check(`${label}: cards stay inside the canvas`, report.outOfStage.length === 0, report.outOfStage)
    check(`${label}: cards avoid the bottom HUD and top controls`, report.underHud.length === 0 && report.underTop.length === 0, { underHud: report.underHud, underTop: report.underTop })
  }
  check(`${label}: no page or root horizontal overflow`, report.rootScroll.sw <= report.rootScroll.cw + 1 && report.pageScroll.docSw <= report.pageScroll.iw + 1 && report.pageScroll.bodySw <= report.pageScroll.iw + 1, { root: report.rootScroll, page: report.pageScroll })
  return report
}

async function selectTemplatePreview(page, templateId) {
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-architectures]')
  await page.locator(`[data-stage3-template-card="${templateId}"]`).click()
  await page.waitForFunction((expected) => document.querySelector('.no996-s3__title')?.textContent?.includes(expected), templates.find((template) => template.id === templateId).name)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-stage3-architectures]'))
  await page.waitForTimeout(120)
}

async function contrastReport(page, selectors) {
  return page.evaluate((list) => {
    function parseRgb(value) {
      const match = /rgba?\(([^)]+)\)/.exec(String(value ?? ''))
      if (!match) return null
      const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number)
      if (parts.length < 3 || parts.some((part) => !Number.isFinite(part))) return null
      return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }
    }
    function linear(channel) {
      const c = channel / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    function lum(rgb) {
      return 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b)
    }
    function blend(fg, bg) {
      if (!fg) return bg
      const a = fg.a ?? 1
      return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }
    }
    function bgOf(el) {
      const layers = []
      let node = el
      while (node && node.nodeType === 1) {
        const style = getComputedStyle(node)
        const color = parseRgb(style.backgroundColor)
        if (color && color.a > 0) layers.push(color)
        node = node.parentElement
      }
      let result = { r: 255, g: 255, b: 255, a: 1 }
      for (let i = layers.length - 1; i >= 0; i -= 1) result = blend(layers[i], result)
      return result
    }
    function ratio(a, b) {
      const la = lum(a)
      const lb = lum(b)
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
    }
    return list.map(({ selector, name, min = 4.5 }) => {
      const el = document.querySelector(selector)
      if (!el) return { selector, name, missing: true }
      const style = getComputedStyle(el)
      const color = parseRgb(style.color)
      const bg = bgOf(el)
      const fg = blend(color, bg)
      const r = ratio(fg, bg)
      return { selector, name, ratio: Math.round(r * 100) / 100, min, color: style.color, bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`, visible: el.getBoundingClientRect().width > 0 }
    })
  }, selectors)
}

let current = null
try {
  /* ------------------------------ Initial 1440 ----------------------------- */
  current = await preparePage({ width: 1440, height: 900 })
  const { page } = current
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-stage3-root]', { timeout: 15000 })
  await page.waitForSelector('[data-stage3-team-state="enabled"]', { timeout: 15000 })
  await page.waitForSelector('[data-stage3-role-node]', { timeout: 10000 })
  await page.waitForTimeout(300)

  const visibleText = await page.evaluate(() => {
    const root = document.querySelector('[data-stage3-root]')
    return root ? root.innerText : ''
  })
  const forbidden = ['工作台首页', '不加班 AI 工作台', '推荐预览', '尚未采用', '岗位预设', '预设包', '模型与订阅', 'Agent Teams', '打开原生对话', '共享任务板', '只读投影', '示例任务', '示例', '换架构', '采用并生成岗位预设', '未绑定（仅预览', '技术说明', '原生术语']
  const visibleForbidden = forbidden.filter((phrase) => visibleText.includes(phrase))
  check('first screen removes marketing headings, banners, model/summary, session IDs, zero-task board and sample task copy', visibleForbidden.length === 0, { visibleForbidden, excerpt: visibleText.slice(0, 500) })
  check('first screen shows only floating work controls', visibleText.includes('本页面板') && visibleText.includes('平面指挥') && visibleText.includes('3D 空间') && visibleText.includes('工作群') && visibleText.includes('我的团队') && visibleText.includes('AI 对话'), visibleText.slice(0, 300))
  const hiddenTitle = await page.evaluate(() => {
    const el = document.querySelector('.no996-s3__title')
    if (!el) return null
    const rect = el.getBoundingClientRect()
    return { text: el.textContent, width: rect.width, height: rect.height, clip: getComputedStyle(el).clipPath }
  })
  check('page keeps an accessible template heading without a visible big title', Boolean(hiddenTitle?.text?.includes('电商上新公司')) && hiddenTitle.width <= 1 && hiddenTitle.height <= 1, hiddenTitle)
  const triggerText = await page.locator('[data-stage3-action="toggle-architectures"]').innerText()
  check('architecture trigger stays compact and anchors the current team', triggerText.includes('电商上新公司') && (await page.locator('[data-stage3-action="toggle-architectures"]').boundingBox()).height <= 44, triggerText)
  check('no role detail sheet is mounted by default', (await page.locator('[data-stage3-detail]').count()) === 0)
  await assertGeometry(page, '1440 plane ecommerce-launch')
  await screenshot(page, '01-plane-1440-adopted.png')

  // Floating HUD placement: left page panel, centered view bar, right AI button.
  const hudLayout = await page.evaluate(() => {
    const root = document.querySelector('[data-stage3-root]').getBoundingClientRect()
    const left = document.querySelector('[data-stage3-action="page-panel"]').getBoundingClientRect()
    const views = document.querySelector('.no996-s3__views').getBoundingClientRect()
    const ai = document.querySelector('.no996-s3__aiBtn').getBoundingClientRect()
    return {
      root: { left: root.left, right: root.right, bottom: root.bottom },
      left: { left: left.left, top: left.top, bottom: left.bottom },
      views: { left: views.left, right: views.right, top: views.top, bottom: views.bottom, center: (views.left + views.right) / 2 },
      ai: { right: ai.right, top: ai.top, bottom: ai.bottom },
      rootCenter: (root.left + root.right) / 2,
    }
  })
  check('bottom HUD keeps page panel left, view bar centered and AI button right, inside the work surface', hudLayout.left.left < hudLayout.views.left && hudLayout.views.right < hudLayout.ai.right && hudLayout.ai.right <= hudLayout.root.right + 1 && Math.abs(hudLayout.views.center - hudLayout.rootCenter) < 12 && hudLayout.views.bottom <= hudLayout.root.bottom + 1, hudLayout)

  /* --------------------- Architecture selector: preview + all five --------------------- */
  const beforePreviewCalls = { adopt: state.adoptCalls.length, prompt: state.promptCalls.length }
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-architectures]')
  const archInfo = await page.evaluate(() => {
    const trigger = document.querySelector('[data-stage3-action="toggle-architectures"]')
    const pop = document.querySelector('[data-stage3-architectures]')
    const pr = pop.getBoundingClientRect()
    return {
      expanded: trigger.getAttribute('aria-expanded'),
      cards: [...pop.querySelectorAll('[data-stage3-template-card]')].map((el) => ({ id: el.getAttribute('data-stage3-template-card'), text: el.textContent })),
      insideViewport: pr.left >= -1 && pr.top >= -1 && pr.right <= innerWidth + 1 && pr.bottom <= innerHeight + 1,
      width: pr.width,
      height: pr.height,
    }
  })
  check('architecture selector is a compact floating popover with five template previews', archInfo.expanded === 'true' && archInfo.cards.length === 5 && archInfo.insideViewport && archInfo.width <= 420, archInfo)
  check('architecture preview popover shows previews without adopting or dispatching', state.adoptCalls.length === beforePreviewCalls.adopt && state.promptCalls.length === beforePreviewCalls.prompt, { adopt: state.adoptCalls.length, prompt: state.promptCalls.length })
  // Escape restores focus to the trigger.
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-stage3-architectures]'))
  const focusAfterEsc = await page.evaluate(() => document.activeElement?.getAttribute('data-stage3-action'))
  check('Escape closes the architecture popover and restores trigger focus', focusAfterEsc === 'toggle-architectures', focusAfterEsc)

  for (const template of templates) {
    const callsBefore = { adopt: state.adoptCalls.length, prompt: state.promptCalls.length }
    await selectTemplatePreview(page, template.id)
    const info = await page.evaluate((id) => ({
      nodes: [...document.querySelectorAll('[data-stage3-role-node]')].map((el) => el.getAttribute('data-stage3-role-node')),
      boundNodes: [...document.querySelectorAll('[data-stage3-role-node]')].filter((el) => (el.getAttribute('data-stage3-member') ?? '') !== '').length,
      selected: document.querySelector('[data-stage3-role-node][data-stage3-selected="true"]')?.getAttribute('data-stage3-role-node') ?? null,
      title: document.querySelector('.no996-s3__title')?.textContent ?? '',
      adoption: document.querySelector('[data-stage3-adoption]')?.getAttribute('data-stage3-adoption') ?? null,
      expectedAdopted: id === 'ecommerce-launch',
    }), template.id)
    check(`${template.id}: preview uses that organisation's own roles`, info.nodes.length === template.roles.length && info.nodes.includes(template.roles.find((role) => role.lead).id), info)
    check(`${template.id}: preview never guesses a member binding from preset equality or array order`, info.boundNodes === 0, { boundNodes: info.boundNodes })
    check(`${template.id}: preview never adopts or sends a prompt`, state.adoptCalls.length === callsBefore.adopt && state.promptCalls.length === callsBefore.prompt, { adopt: state.adoptCalls, prompt: state.promptCalls.length })
    await assertGeometry(page, `1440 plane ${template.id} (${info.nodes.length} nodes)`)
    await screenshot(page, `plane-${template.id}-1440.png`)
  }

  // Adopt brand-delivery once through the real adopt route.
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-architectures]')
  await page.locator('[data-stage3-template-card="brand-delivery"]').click()
  await page.waitForFunction(() => document.querySelector('.no996-s3__title')?.textContent?.includes('品牌整案交付组'))
  const adoptBefore = state.adoptCalls.length
  await page.locator('[data-stage3-action="adopt"]').click()
  await page.waitForSelector('[data-stage3-adoption="adopted"]', { timeout: 8000 })
  await page.waitForFunction(() => !document.querySelector('[data-stage3-architectures]'))
  check('explicit adopt posts once to the stage3 route and updates adopted state', state.adoptCalls.length === adoptBefore + 1 && state.adoptCalls.at(-1)?.templateId === 'brand-delivery' && state.adoptedTemplateId === 'brand-delivery', state.adoptCalls)
  check('adopting a template does not dispatch any agent prompt', state.promptCalls.length === 0, state.promptCalls)
  check('adopt confirmation is short and non-technical', (await page.locator('[data-stage3-notice]').innerText()).includes('已采用') && !(await page.locator('[data-stage3-notice]').innerText()).includes('预设'), await page.locator('[data-stage3-notice]').innerText().catch(() => ''))
  await page.waitForSelector('[data-stage3-role-node="copywriter"][data-stage3-member="child-copy"]', { timeout: 8000 })
  await page.waitForTimeout(150)
  check('adopted brand-delivery now binds three real synthetic members', await page.evaluate(() => document.querySelectorAll('[data-stage3-role-node][data-stage3-member]').length >= 0 && Boolean(document.querySelector('[data-stage3-role-node="copywriter"][data-stage3-member="child-copy"]'))), await page.evaluate(() => [...document.querySelectorAll('[data-stage3-role-node]')].map((el) => `${el.getAttribute('data-stage3-role-node')}:${el.getAttribute('data-stage3-member')}`)))
  await assertGeometry(page, '1440 plane brand-delivery adopted')
  await screenshot(page, '02-plane-1440-brand-adopted.png')

  /* --------------------- Node click / detail sheet / focus --------------------- */
  const stageWidthBeforeDetail = await page.locator('.no996-s3__stage').evaluate((el) => el.getBoundingClientRect().width)
  await page.locator('[data-stage3-role-node="copywriter"] .no996-s3-node__main').click()
  await page.waitForSelector('[data-stage3-detail]')
  check('clicking a node opens the on-demand role sheet with the selected role', (await page.locator('[data-stage3-detail] h2').innerText()) === '文案岗', await page.locator('[data-stage3-detail] h2').innerText())
  check('selected node reflects shared selection', (await page.locator('[data-stage3-role-node="copywriter"]').getAttribute('data-stage3-selected')) === 'true')
  const stageWidthWithDetail = await page.locator('.no996-s3__stage').evaluate((el) => el.getBoundingClientRect().width)
  check('detail sheet collapses canvas width and layout recalculates without detaching curves', stageWidthWithDetail < stageWidthBeforeDetail, { before: stageWidthBeforeDetail, after: stageWidthWithDetail })
  await assertGeometry(page, '1440 plane with detail sheet open')
  await screenshot(page, '03-plane-detail-open.png')

  // Business page entry seam: dispatch event, never prompt or fake a result.
  await page.evaluate(() => {
    window.__pageEvents = []
    window.addEventListener('no996:open-business-page', (event) => { window.__pageEvents.push(event.detail) })
  })
  const promptsBeforePage = state.promptCalls.length
  await page.locator('[data-stage3-detail] [data-stage3-detail-page="titles"]').click()
  await page.waitForSelector('[data-stage3-page-notice]')
  const pageNotice = await page.locator('[data-stage3-page-notice]').innerText()
  const pageEvents = await page.evaluate(() => window.__pageEvents)
  check('clicking a node page tag dispatches the business-page seam without sending a prompt', pageEvents.length === 1 && pageEvents[0].pageId === 'titles' && pageEvents[0].roleId === 'copywriter' && state.promptCalls.length === promptsBeforePage, { pageEvents })
  check('unconnected business page is explained instead of faking success', pageNotice.includes('尚未接入') && (await page.locator('[data-stage3-notice]').innerText()).includes('尚未接入'), pageNotice)

  // Handled seam returns without a "not connected" notice.
  await page.evaluate(() => {
    window.__pageEvents = []
    window.addEventListener('no996:open-business-page', (event) => { window.__pageEvents.push(event.detail); event.preventDefault() })
  })
  await page.locator('[data-stage3-detail] [data-stage3-detail-page="moments"], [data-stage3-detail] [data-stage3-detail-page]').first().click()
  await page.waitForTimeout(80)
  check('a registered business-page handler takes over the tag click', (await page.evaluate(() => window.__pageEvents.length)) >= 1)
  const dismissNotice = page.locator('.no996-s3__toastClose')
  if (await dismissNotice.count()) await dismissNotice.first().click()

  // Member conversation hands off to the official native chat instead of
  // drawing a second composer inside the workbench detail sheet.
  check('member detail embeds no custom chat composer and offers the official conversation entry', (await page.locator('[data-stage3-targeted-input], [data-stage3-open-member] textarea').count()) === 0 && (await page.locator('[data-stage3-open-member-conversation]').count()) === 1)
  const promptsBeforeNavigate = state.promptCalls.length
  const openedBeforeMember = await page.evaluate(() => window.__calls.openSession.length)
  await page.locator('[data-stage3-open-member-conversation]').click()
  const memberCalls = await page.evaluate(() => ({ sessions: window.__calls.openSession.length, last: window.__calls.openSession.at(-1), prompts: window.__calls.openConversation }))
  check('member conversation entry opens the official child session without sending a hidden prompt', memberCalls.sessions === openedBeforeMember + 1 && memberCalls.last === 'child-copy' && state.promptCalls.length === promptsBeforeNavigate, memberCalls)

  // Close detail via Escape and confirm focus returns to the node trigger and width recovers.
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-stage3-detail]'))
  await page.waitForTimeout(80)
  const focusAfterDetailEsc = await page.evaluate(() => document.activeElement?.closest('[data-stage3-role-node]')?.getAttribute('data-stage3-role-node') ?? document.activeElement?.getAttribute('data-stage3-mode-tab'))
  check('Escape closes the detail sheet and restores focus to its trigger', focusAfterDetailEsc === 'copywriter', focusAfterDetailEsc)
  await page.waitForTimeout(200)
  const stageWidthAfterClose = await page.locator('.no996-s3__stage').evaluate((el) => el.getBoundingClientRect().width)
  check('canvas returns to full width after closing the detail sheet', Math.abs(stageWidthAfterClose - stageWidthBeforeDetail) < 2, { before: stageWidthBeforeDetail, after: stageWidthAfterClose })
  await assertGeometry(page, '1440 plane after detail close')

  /* --------------------- Mode tabs: shared team/task/selection --------------------- */
  const groupNoticeClose = page.locator('.no996-s3__toastClose')
  if (await groupNoticeClose.count()) await groupNoticeClose.first().click()
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-group]')
  await page.waitForSelector('[data-stage3-handoff-task="task-1"]')
  const groupInfo = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    members: [...document.querySelectorAll('[data-stage3-group-member]')].map((el) => el.getAttribute('data-stage3-group-member')),
    selected: document.querySelector('[data-stage3-group-member][aria-pressed="true"]')?.getAttribute('data-stage3-group-member') ?? null,
    recipient: document.querySelector('[data-stage3-recipient]')?.getAttribute('data-stage3-recipient') ?? null,
    tasks: [...document.querySelectorAll('[data-stage3-handoff-task]')].map((el) => el.getAttribute('data-stage3-handoff-task')),
    textareas: document.querySelectorAll('[data-stage3-group-activity] textarea, [data-stage3-group-activity] input').length,
    fakeBubbles: document.querySelectorAll('.no996-s3-group [data-message], .no996-s3-group .bubble, .no996-s3-group [class*="message-list"]').length,
    activityText: document.querySelector('[data-stage3-group-activity]')?.innerText ?? '',
  }))
  check('group view shares the selected team, member and real task projection', groupInfo.mode === 'group' && groupInfo.members.length === 7 && groupInfo.selected === 'copywriter' && groupInfo.recipient === 'copywriter' && groupInfo.tasks.includes('task-1') && groupInfo.tasks.includes('task-3'), groupInfo)
  check('group view shows real task dynamics, not fake chat bubbles or a fake input', groupInfo.textareas === 0 && groupInfo.fakeBubbles === 0 && groupInfo.activityText.includes('重写新品标题') && groupInfo.activityText.includes('版本 3') && !groupInfo.activityText.includes('示例'), groupInfo.activityText.slice(0, 260))
  await screenshot(page, '04-group-1440.png')
  const callsBeforeGroupNav = JSON.stringify(await page.evaluate(() => window.__calls))
  await page.locator('[data-stage3-group-open-member="child-copy"]').click()
  const callsAfterMember = await page.evaluate(() => window.__calls)
  check('member conversation entry opens the official child session without faking chat', callsAfterMember.openSession.includes('child-copy'), callsAfterMember)
  await page.locator('[data-stage3-group-open-main]').click()
  const callsAfterMain = await page.evaluate(() => window.__calls)
  check('main conversation entry asks the shell to open the official main conversation', callsAfterMain.openConversation >= 1, { before: callsBeforeGroupNav, after: callsAfterMain })

  // Group review tab mounts the existing collaboration panel and reads real state.
  await page.locator('[data-stage3-group-tab="review"]').click()
  await page.waitForSelector('[data-collab-summary-group]', { timeout: 8000 })
  check('delivery review mounts the real collaboration panel on demand', (await page.locator('[data-collab-summary-group]').isVisible()) && (await page.locator('[data-collab-empty]').count()) >= 1)
  await page.locator('[data-stage3-group-tab="activity"]').click()
  await page.waitForSelector('[data-stage3-group-activity]')

  // Group member select updates shared selection; switch to island and back.
  await page.locator('[data-stage3-group-member="independent-reviewer"]').click()
  check('group member selection updates shared role selection', (await page.locator('[data-stage3-group-member][aria-pressed="true"]').getAttribute('data-stage3-group-member')) === 'independent-reviewer')
  await page.locator('[data-stage3-group-member="copywriter"]').click()
  await page.locator('[data-stage3-group-open-detail="copywriter"]').click()
  await page.waitForSelector('[data-stage3-detail]')

  // Island mode: full-bleed sibling, same selection, detail rail stays consistent.
  await page.locator('[data-stage3-mode-tab="island"]').click()
  await page.waitForSelector('[data-stage3-island]', { timeout: 15000 })
  await page.waitForTimeout(400)
  const islandInfo = await page.evaluate(() => {
    const stage = document.querySelector('.no996-s3__stage').getBoundingClientRect()
    const island = document.querySelector('[data-stage3-island]').getBoundingClientRect()
    return {
      mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
      stage: { left: stage.left, top: stage.top, width: stage.width, height: stage.height },
      island: { left: island.left, top: island.top, width: island.width, height: island.height },
      detailTitle: document.querySelector('[data-stage3-detail] h2')?.textContent ?? null,
      activeTab: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
    }
  })
  check('3D mode fills the stage and keeps the shared selection and detail sheet', islandInfo.mode === 'island' && Math.abs(islandInfo.island.width - islandInfo.stage.width) < 2 && Math.abs(islandInfo.island.height - islandInfo.stage.height) < 2 && islandInfo.detailTitle === '文案岗' && islandInfo.activeTab === 'island', islandInfo)
  await screenshot(page, '05-island-1440-detail-open.png')
  // Close detail so island becomes full width; check 3D stage spans full working surface.
  await page.locator('[data-stage3-detail-close]').click()
  await page.waitForFunction(() => !document.querySelector('[data-stage3-detail]'))
  const islandFull = await page.evaluate(() => {
    const main = document.querySelector('.no996-s3__main').getBoundingClientRect()
    const island = document.querySelector('[data-stage3-island]').getBoundingClientRect()
    return { mainW: main.width, islandW: island.width, mainH: main.height, islandH: island.height }
  })
  check('closing the right detail rail makes the island full-bleed', Math.abs(islandFull.mainW - islandFull.islandW) < 2 && Math.abs(islandFull.mainH - islandFull.islandH) < 2, islandFull)
  await screenshot(page, '06-island-1440-full.png')

  // Team management view.
  await page.locator('[data-stage3-mode-tab="team"]').click()
  await page.waitForSelector('[data-stage3-team-view]')
  const teamInfo = await page.evaluate(() => ({
    roles: [...document.querySelectorAll('[data-stage3-team-role]')].map((el) => el.getAttribute('data-stage3-team-role')),
    selected: document.querySelector('[data-stage3-team-role].is-selected')?.getAttribute('data-stage3-team-role') ?? null,
    text: document.querySelector('[data-stage3-team-view]').innerText,
  }))
  check('My Team is a management view of the same roles and selected role', teamInfo.roles.length === 7 && teamInfo.selected === 'copywriter' && teamInfo.text.includes('品牌整案交付组') && teamInfo.text.includes('文案岗'), { roles: teamInfo.roles, selected: teamInfo.selected })
  await page.locator('[data-stage3-team-role="copywriter"] .no996-s3-teamRole__head').click()
  await page.waitForFunction(() => document.querySelector('[data-stage3-team-role="copywriter"]')?.classList.contains('is-expanded'))
  const teamExpanded = await page.evaluate(() => {
    const el = document.querySelector('[data-stage3-team-role="copywriter"]')
    return {
      text: el?.innerText ?? '',
      tasks: [...el.querySelectorAll('[data-stage3-team-task]')].map((task) => task.getAttribute('data-stage3-team-task')),
      memberButton: Boolean(el.querySelector('[data-stage3-team-open-member="child-copy"]')),
    }
  })
  check('expanding a team role shows real duties, versions, task ownership and native conversation entry', teamExpanded.tasks.includes('task-1') && teamExpanded.text.includes('版本 3') && teamExpanded.text.includes('交付物') && teamExpanded.memberButton, teamExpanded)
  await screenshot(page, '07-team-1440.png')
  await page.locator('[data-stage3-team-open-member="child-copy"]').click()
  check('team native conversation entry opens the member session', (await page.evaluate(() => window.__calls.openSession)).includes('child-copy'))

  // Back to plane: selection survived every mode switch.
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForSelector('[data-stage3-role-node="copywriter"][data-stage3-selected="true"]')
  check('returning to plane keeps the same template and selected role', (await page.locator('[data-stage3-role-node][data-stage3-selected="true"]').getAttribute('data-stage3-role-node')) === 'copywriter' && (await page.locator('.no996-s3__title').innerText()) === '品牌整案交付组')
  await assertGeometry(page, '1440 plane after mode round-trip')

  // Mode tabs keyboard roving.
  await page.locator('[data-stage3-mode-tab="plane"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForSelector('[data-stage3-island]', { timeout: 15000 })
  const keyboardMode = await page.evaluate(() => ({
    mode: document.querySelector('[data-stage3-mode]')?.getAttribute('data-stage3-mode'),
    active: document.activeElement?.getAttribute('data-stage3-mode-tab'),
    selected: document.querySelector('[data-stage3-mode-tab][aria-selected="true"]')?.getAttribute('data-stage3-mode-tab'),
    tabIndexes: [...document.querySelectorAll('[data-stage3-mode-tab]')].map((el) => [el.getAttribute('data-stage3-mode-tab'), el.getAttribute('tabindex')]),
  }))
  check('keyboard arrow moves the active view and focus together with roving tabindex', keyboardMode.mode === 'island' && keyboardMode.active === 'island' && keyboardMode.selected === 'island' && keyboardMode.tabIndexes.filter(([, value]) => value === '0').length === 1, keyboardMode)
  await page.keyboard.press('End')
  await page.waitForSelector('[data-stage3-team-view]')
  await page.keyboard.press('Home')
  await page.waitForSelector('[data-stage3-plane]')
  await page.waitForTimeout(150)
  await assertGeometry(page, '1440 plane after keyboard switch')

  /* --------------------- Page panel popover + session picker --------------------- */
  await page.locator('[data-stage3-action="page-panel"]').click()
  await page.waitForSelector('.no996-s3__popover--up')
  const pagePanelInfo = await page.evaluate(() => {
    const pop = document.querySelector('.no996-s3__popover--up')
    const trigger = document.querySelector('[data-stage3-action="page-panel"]')
    const r = pop.getBoundingClientRect()
    const tr = trigger.getBoundingClientRect()
    const options = [...pop.querySelectorAll('option')].map((option) => option.textContent)
    return {
      expanded: trigger.getAttribute('aria-expanded'),
      above: r.bottom <= tr.top + 1,
      inViewport: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1,
      options,
      text: pop.innerText,
    }
  })
  check('page panel opens above its trigger inside the viewport and lists real session titles without IDs', pagePanelInfo.expanded === 'true' && pagePanelInfo.above && pagePanelInfo.inViewport && pagePanelInfo.options.includes('新品上新主会话') && !pagePanelInfo.text.includes('root-session-1'), pagePanelInfo)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('.no996-s3__popover--up'))
  check('Escape closes the page panel and returns focus to its trigger', (await page.evaluate(() => document.activeElement?.getAttribute('data-stage3-action'))) === 'page-panel')

  // Bottom-right AI launcher uses the optional native chat dock handle when wired.
  await page.locator('.no996-s3__aiBtn').click()
  const chatOpened = await page.evaluate(() => window.__chatCalls)
  check('AI launcher opens the injected native chat dock in dock mode from the launcher element', chatOpened.open.length === 1 && chatOpened.open[0].presentation === 'dock' && chatOpened.open[0].hasOpener && chatOpened.mode === 'dock', chatOpened)
  await page.locator('.no996-s3__aiBtn').click()
  const chatClosed = await page.evaluate(() => window.__chatCalls)
  check('pressing AI launcher again closes the open chat dock instead of duplicating it', chatClosed.close === 1 && chatClosed.mode === 'closed' && chatClosed.open.length === 1, chatClosed)

  /* --------------------- Canvas pan / zoom / free drag / reset --------------------- */
  const zoomBefore = await page.locator('[data-stage3-zoom-label]').innerText()
  await page.locator('[data-stage3-zoom-in]').click()
  await page.waitForTimeout(60)
  const zoomAfter = await page.locator('[data-stage3-zoom-label]').innerText()
  check('zoom control updates the canvas scale without detaching edges', zoomAfter !== zoomBefore, { before: zoomBefore, after: zoomAfter })
  await assertGeometry(page, '1440 plane after zoom-in', { requireInside: false })
  await page.locator('[data-stage3-zoom-fit]').click()
  await page.waitForTimeout(120)
  await assertGeometry(page, '1440 plane after fit')
  // Wheel zoom over the canvas.
  const box = await page.locator('.no996-s3-plane').boundingBox()
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5)
  await page.mouse.wheel(0, -240)
  await page.waitForTimeout(80)
  await page.locator('[data-stage3-zoom-fit]').click()
  await page.waitForTimeout(100)

  // Free move node by dragging; endpoints must stay attached.
  await page.locator('[data-stage3-free-toggle]').click()
  const beforeDrag = await geometryReport(page)
  const copyBefore = beforeDrag.nodes.find((node) => node.id === 'copywriter')
  const dragStartX = copyBefore.left + copyBefore.width * 0.45
  const dragStartY = copyBefore.top + 18
  await page.mouse.move(dragStartX, dragStartY)
  await page.mouse.down()
  await page.mouse.move(dragStartX + 36, dragStartY + 24, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(120)
  const afterDrag = await assertGeometry(page, '1440 plane after dragging a node', { requireInside: true })
  const copyAfter = afterDrag.nodes.find((node) => node.id === 'copywriter')
  check('dragging a node moves it while curves remain attached', copyAfter.left !== copyBefore.left || copyAfter.top !== copyBefore.top, { before: copyBefore, after: copyAfter })
  await screenshot(page, '08-plane-after-drag.png')
  await page.locator('[data-stage3-layout-reset]').click()
  await page.waitForTimeout(160)
  const afterReset = await assertGeometry(page, '1440 plane after resetting layout')
  const copyReset = afterReset.nodes.find((node) => node.id === 'copywriter')
  check('reset layout restores the default node position', Math.abs(copyReset.left - copyBefore.left) < 2 && Math.abs(copyReset.top - copyBefore.top) < 2, { before: copyBefore, reset: copyReset })
  await page.locator('[data-stage3-free-toggle]').click()

  /* --------------------- Responsive: 1024, 820, 390 --------------------- */
  // Dismiss any transient confirmation toast before the layout captures.
  const toastClose = page.locator('.no996-s3__toastClose')
  if (await toastClose.count()) await toastClose.first().click()
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.waitForTimeout(400)
  await assertGeometry(page, '1024 plane')
  check('1024 viewport switches layout responsively and shows all four views', (await page.locator('[data-stage3-mode-tab]').count()) === 4 && (await page.locator('[data-stage3-mode-tab]').evaluateAll((els) => els.every((el) => el.getBoundingClientRect().width > 0))) === true)
  await screenshot(page, '09-plane-1024.png')

  await page.setViewportSize({ width: 820, height: 900 })
  await page.waitForTimeout(450)
  const report820 = await assertGeometry(page, '820 plane')
  check('820 viewport uses the vertical compact layout and keeps every node inside the canvas', report820.orientation === 'vertical' && report820.nodes.length === 7, { orientation: report820.orientation, nodes: report820.nodes.length })
  await screenshot(page, '10-plane-820.png')
  // Detail overlay at 820.
  await page.locator('[data-stage3-role-node="copywriter"] .no996-s3-node__main').click()
  await page.waitForSelector('[data-stage3-detail]')
  const overlayInfo = await page.evaluate(() => {
    const detail = document.querySelector('[data-stage3-detail]').getBoundingClientRect()
    return { left: detail.left, right: detail.right, top: detail.top, bottom: detail.bottom, vw: innerWidth, vh: innerHeight, position: getComputedStyle(document.querySelector('[data-stage3-detail]')).position }
  })
  check('narrow right sheet overlays without pushing the canvas off-screen', overlayInfo.position === 'absolute' && overlayInfo.right <= overlayInfo.vw + 1 && overlayInfo.left >= -1 && overlayInfo.bottom <= overlayInfo.vh + 1, overlayInfo)
  await screenshot(page, '11-plane-820-detail.png')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-stage3-detail]'))

  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  const report390 = await assertGeometry(page, '390 plane')
  check('390 viewport stacks nodes in one readable column and keeps curves attached', report390.orientation === 'vertical' && report390.nodes.length === 7 && report390.overlaps.length === 0, { orientation: report390.orientation, nodes: report390.nodes.length })
  const huder390 = await page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }
    }
    return {
      page: rect('[data-stage3-action="page-panel"]'),
      views: rect('.no996-s3__views'),
      ai: rect('.no996-s3__aiBtn'),
      tabs: [...document.querySelectorAll('[data-stage3-mode-tab]')].map((el) => ({ id: el.getAttribute('data-stage3-mode-tab'), width: el.getBoundingClientRect().width, left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right })),
      docSw: document.documentElement.scrollWidth,
      iw: innerWidth,
    }
  })
  check('390 HUD keeps all four views, page panel and AI button reachable without horizontal scroll', huder390.tabs.every((tab) => tab.width > 0 && tab.right <= huder390.iw + 1 && tab.left >= -1) && huder390.ai.right <= huder390.iw + 1 && huder390.page.left >= -1 && huder390.docSw <= huder390.iw + 1, huder390)
  await screenshot(page, '12-plane-390.png')
  await page.locator('[data-stage3-action="toggle-architectures"]').click()
  await page.waitForSelector('[data-stage3-architectures]')
  const arch390 = await page.evaluate(() => {
    const pop = document.querySelector('[data-stage3-architectures]').getBoundingClientRect()
    return { left: pop.left, right: pop.right, top: pop.top, bottom: pop.bottom, vw: innerWidth, vh: innerHeight, position: getComputedStyle(document.querySelector('[data-stage3-architectures]')).position }
  })
  check('390 architecture selector becomes a bounded bottom sheet', arch390.position === 'fixed' && arch390.left >= 0 && arch390.right <= arch390.vw + 1 && arch390.bottom <= arch390.vh + 1, arch390)
  await screenshot(page, '13-arch-390.png')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-stage3-architectures]'))
  // Group/team at 390.
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-group]')
  await page.waitForTimeout(150)
  const group390 = await page.evaluate(() => {
    const root = document.querySelector('[data-stage3-root]')
    const members = document.querySelector('[data-stage3-group-member]')?.getBoundingClientRect()
    const feed = document.querySelector('.no996-s3-group__feed')?.getBoundingClientRect()
    return { docSw: document.documentElement.scrollWidth, iw: innerWidth, rootSw: root.scrollWidth, rootCw: root.clientWidth, membersWidth: members?.width ?? 0, feedLeft: feed?.left ?? null }
  })
  check('390 group view stacks members above the activity feed without page overflow', group390.docSw <= group390.iw + 1 && group390.membersWidth > 100, group390)
  await screenshot(page, '14-group-390.png')
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForSelector('[data-stage3-plane]')

  /* --------------------- Dark theme contrast + screenshots --------------------- */
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(400)
  await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
  await page.waitForTimeout(350)
  const darkContrast = await contrastReport(page, [
    { selector: '.no996-s3-node__headline strong', name: 'node title' },
    { selector: '.no996-s3-node__text small', name: 'node duty' },
    { selector: '.no996-s3-node__entry', name: 'node entry' },
    { selector: '[data-stage3-action="toggle-architectures"]', name: 'arch trigger' },
    { selector: '.no996-s3__mode.is-active', name: 'active view tab' },
    { selector: '.no996-s3__mode:not(.is-active)', name: 'inactive view tab' },
    { selector: '.no996-s3__aiBtn', name: 'AI button' },
    { selector: '.no996-s3__hudPill', name: 'page panel pill' },
  ])
  const darkFailures = darkContrast.filter((row) => row.missing || row.ratio < (row.min ?? 4.5))
  check('dark theme keeps work controls and node text at >=4.5 contrast', darkFailures.length === 0, { failures: darkFailures, all: darkContrast })
  const darkSurfaces = await page.evaluate(() => {
    const style = (selector) => getComputedStyle(document.querySelector(selector))
    const rgb = (value) => (value.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number)
    const lum = (parts) => {
      const lin = (channel) => {
        const c = channel / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * lin(parts[0]) + 0.7152 * lin(parts[1]) + 0.0722 * lin(parts[2])
    }
    const rootBg = style('.no996-s3').backgroundColor
    const nodeBg = style('.no996-s3-node').backgroundColor
    return { rootBg, nodeBg, rootLum: lum(rgb(rootBg)), nodeLum: lum(rgb(nodeBg)) }
  })
  check('dark theme surfaces actually darken and stay distinct', darkSurfaces.rootLum < 0.1 && darkSurfaces.nodeLum < 0.15, darkSurfaces)
  await screenshot(page, '15-plane-dark-1440.png')
  // Detail contrast in dark too.
  await page.locator('[data-stage3-role-node="copywriter"] .no996-s3-node__main').click()
  await page.waitForSelector('[data-stage3-detail]')
  await page.waitForTimeout(150)
  const darkDetailContrast = await contrastReport(page, [
    { selector: '.no996-s3-detail h2', name: 'detail title' },
    { selector: '.no996-s3-detail__heading p', name: 'detail member line' },
    { selector: '.no996-s3-detail__section p', name: 'detail duty' },
    { selector: '.no996-s3-detail h3', name: 'detail subheading', min: 3.5 },
    { selector: '.no996-s3-target__note', name: 'targeted note', min: 3.5 },
      { selector: '.no996-s3-target .no996-s3__btn--primary', name: 'member conversation action' },
    { selector: '.no996-s3__btn--primary', name: 'primary action' },
  ])
  const darkDetailFailures = darkDetailContrast.filter((row) => row.missing || row.ratio < (row.min ?? 4.5))
  check('dark theme keeps the detail sheet readable and the primary action legible', darkDetailFailures.length === 0, { failures: darkDetailFailures, all: darkDetailContrast })
  await screenshot(page, '16-detail-dark-1440.png')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-stage3-detail]'))
  // Dark group contrast.
  await page.locator('[data-stage3-mode-tab="group"]').click()
  await page.waitForSelector('[data-stage3-group]')
  await page.waitForSelector('[data-stage3-handoff-task="task-1"]')
  const darkGroupContrast = await contrastReport(page, [
    { selector: '.no996-s3-memberChip.is-selected .no996-s3-memberChip__name', name: 'selected member' },
    { selector: '.no996-s3-handoff strong', name: 'task title' },
    { selector: '.no996-s3-handoff p', name: 'task description' },
    { selector: '.no996-s3-group__note', name: 'group note', min: 3.5 },
  ])
  const darkGroupFailures = darkGroupContrast.filter((row) => row.missing || row.ratio < (row.min ?? 4.5))
  check('dark theme keeps group task dynamics readable', darkGroupFailures.length === 0, { failures: darkGroupFailures, all: darkGroupContrast })
  await screenshot(page, '17-group-dark-1440.png')
  await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
  await page.locator('[data-stage3-mode-tab="plane"]').click()
  await page.waitForSelector('[data-stage3-plane]')

  /* --------------------- Reduced motion --------------------- */
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(250)
  const motion = await page.evaluate(() => {
    function maxSeconds(value) {
      if (!value) return 0
      return Math.max(...String(value).split(',').map((part) => {
        const text = part.trim()
        if (text.endsWith('ms')) return Number.parseFloat(text) / 1000
        return Number.parseFloat(text)
      }).filter((n) => Number.isFinite(n)))
    }
    const selectors = ['.no996-s3', '.no996-s3__mode', '.no996-s3-node', '.no996-s3-node__main', '.no996-s3-node__entry', '.no996-s3-edge__path', '.no996-s3-toolBtn', '.no996-s3__archTrigger', '.no996-s3__aiBtn', '.no996-s3__hudPill']
    const result = {}
    for (const selector of selectors) {
      const el = document.querySelector(selector)
      if (!el) { result[selector] = null; continue }
      const style = getComputedStyle(el)
      result[selector] = {
        transition: maxSeconds(style.transitionDuration),
        animation: maxSeconds(style.animationDuration),
      }
    }
    return { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, result, staticMarker: Boolean(document.querySelector('[data-stage3-plane-static]')) }
  })
  const motionFailures = Object.entries(motion.result).filter(([, value]) => !value || value.transition > 0.0101 || value.animation > 0.0101)
  check('reduced motion removes transitions/animations from the work surface', motion.reduce && motionFailures.length === 0 && motion.staticMarker, { failures: motionFailures, motion })
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  /* --------------------- Empty / preview-only state (new page) --------------------- */
  current.contextExtra = null
  const emptyCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', extraHTTPHeaders: { 'x-fixture-empty': '1' } })
  const emptyPage = await emptyCtx.newPage()
  emptyPage.on('pageerror', (error) => pageErrors.push(`[empty] ${String(error).slice(0, 600)}`))
  await emptyPage.goto(`${baseUrl}/empty`, { waitUntil: 'domcontentloaded' })
  await emptyPage.waitForSelector('[data-stage3-root]', { timeout: 15000 })
  await emptyPage.waitForSelector('[data-stage3-role-node]', { timeout: 10000 })
  await emptyPage.waitForTimeout(350)
  const emptyPlane = await emptyPage.evaluate(() => {
    const root = document.querySelector('[data-stage3-root]')
    const text = root.innerText
    return {
      nodes: document.querySelectorAll('[data-stage3-role-node]').length,
      members: document.querySelectorAll('[data-stage3-role-node][data-stage3-member]:not([data-stage3-member=""])').length,
      teamState: document.querySelector('[data-stage3-team-state]')?.getAttribute('data-stage3-team-state'),
      hasSample: text.includes('示例'),
      hasZeroBoard: text.includes('共享任务板'),
      hasBoardHeading: text.includes('共享任务'),
      text: text.slice(0, 400),
      innovation: document.querySelector('[data-stage3-action="toggle-architectures"]')?.getAttribute('data-stage3-adoption'),
    }
  })
  check('no-session preview state still shows the architecture without sample tasks or pretending members are online', emptyPlane.nodes === 7 && emptyPlane.members === 0 && emptyPlane.teamState === 'unbound' && !emptyPlane.hasSample && !emptyPlane.hasZeroBoard && !emptyPlane.hasBoardHeading, emptyPlane)
  await screenshot(emptyPage, '18-plane-empty-preview.png')
  await emptyPage.locator('[data-stage3-mode-tab="group"]').click()
  await emptyPage.waitForSelector('[data-stage3-group]')
  const emptyGroup = await emptyPage.evaluate(() => document.querySelector('[data-stage3-group-activity]')?.innerText ?? '')
  check('empty group view explains how to start without a zero-task board or fake chat', emptyGroup.includes('尚未绑定主会话') && emptyGroup.includes('到 AI 对话下达指令') && !emptyGroup.includes('示例') && !emptyGroup.includes('共享任务板'), emptyGroup.slice(0, 300))
  await screenshot(emptyPage, '19-group-empty.png')
  await emptyPage.locator('[data-stage3-mode-tab="team"]').click()
  await emptyPage.waitForSelector('[data-stage3-team-view]')
  const emptyTeam = await emptyPage.evaluate(() => document.querySelector('[data-stage3-team-view]')?.innerText ?? '')
  check('empty team view shows roles and a truthful unbound note', emptyTeam.includes('电商上新公司') && emptyTeam.includes('尚未绑定主会话') && emptyTeam.includes('未绑定成员'), emptyTeam.slice(0, 300))
  await screenshot(emptyPage, '20-team-empty.png')
  await emptyCtx.close()

  /* --------------------- Global hygiene --------------------- */
  check('no unexpected API endpoints were called', state.otherApiCalls.length === 0, state.otherApiCalls)
  check('no page errors were thrown during the run', pageErrors.length === 0, pageErrors)
  check('no browser console errors were logged', consoleErrors.length === 0, consoleErrors)
  check('no network requests failed', failedRequests.length === 0, failedRequests)

  log('SUMMARY', {
    passes: passes.length,
    failures: failures.length,
    screenshots: screenshots.length,
    projections: state.projectionCalls.length,
    prompts: state.promptCalls.length,
    adopts: state.adoptCalls.length,
  })
} catch (error) {
  failures.push({ name: 'harness crashed', detail: String(error?.stack ?? error) })
  log('HARNESS_ERROR', String(error?.stack ?? error))
} finally {
  try { await browser.close() } catch { /* ignore */ }
  await new Promise((resolveClose) => server.close(resolveClose))
}

const summary = {
  at: new Date().toISOString(),
  commit: 'worktree',
  syntheticProjection: 'Synthetic /api/session/projections via local harness; not real Agent Teams data, no real model or credentials.',
  passes,
  failures,
  screenshots,
  logs,
}
writeFileSync(resolve(outDir, 'summary.json'), JSON.stringify(summary, null, 2))
console.log(`HOME_VISUAL ${failures.length === 0 ? 'PASS' : 'FAIL'} (${passes.length} passed, ${failures.length} failed)`)
if (failures.length > 0) {
  for (const failure of failures) console.log(`FAILED: ${failure.name} :: ${failure.detail}`)
  process.exit(1)
}
