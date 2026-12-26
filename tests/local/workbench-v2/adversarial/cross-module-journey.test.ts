/**
 * V2 跨模块端到端审查（非浏览器）。
 *
 * 经由真实业务 Host 工厂 `createBusinessRuntime` + 本机回环 HTTP 把项目、资料授权、
 * 会话、Studio、工作流水/昨日查询、归档预览、备份恢复串成一条路径。
 * 只使用临时目录、合成资料和人工模拟的原生核验；不调用模型，不读取真实数据。
 * 末尾保留若干最小失败用例，指向真实生命周期里尚未接通的断点。
 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { createBusinessRuntime } from '../../../../plugins/workbench-business/src/host.js'
import { initializeV2Root } from '../../../../server/workbench-v2/paths.ts'
import { createProjectBackup, previewProjectRestore, restoreProjectBackup, verifyProjectBackup } from '../../../../server/workbench-v2/backup.ts'
import { createWorkbenchV2Service } from '../../../../server/workbench-v2/service.ts'
import { handleV2Route } from '../../../../server/workbench-v2/routes.ts'
import { resolveSessionUse } from '../../../../server/workbench-v2/sessions.ts'
import { yesterdayRange } from '../../../../server/workbench-v2/yesterday-query.ts'
import { createSpaceManager } from '../../../../server/spaces/index.ts'

const V2 = '/local/v1/v2'
const STUDIO = '/local/v1/panels/studio'
const FIXED = new Date('2026-05-02T02:00:00.000Z')
const FETCH_BLOCKED_PORTS = new Set([6000, 6566, 6665, 6666, 6667, 6668, 6669, 10080, 5060, 5061])

interface HttpResult { status: number; body: any }
type Call = (path: string, body?: unknown) => Promise<HttpResult>

function ok(result: HttpResult, label = 'route'): any {
  assert.equal(result.status, 200, `${label}: expected HTTP 200, got ${result.status}: ${JSON.stringify(result.body).slice(0, 400)}`)
  return result.body
}

/** 只读替换：仅改变本次测试进程中 Host 认可的事实，不改任何生产文件。 */
function setHostFacts(t: any, connectedSources = 'studio,manual'): void {
  const keys = ['NO996_WORKBENCH_ISOLATION_VERIFIED', 'NO996_WORKBENCH_ELEVATED', 'NO996_ACTIVITY_CONNECTED_SOURCES', 'NO996_DEFAULT_LOCATION_APPROVED'] as const
  const previous = new Map<string, string | undefined>(keys.map((key) => [key, process.env[key]]))
  process.env.NO996_WORKBENCH_ISOLATION_VERIFIED = 'true'
  delete process.env.NO996_WORKBENCH_ELEVATED
  delete process.env.NO996_DEFAULT_LOCATION_APPROVED
  process.env.NO996_ACTIVITY_CONNECTED_SOURCES = connectedSources
  t.after(() => {
    for (const key of keys) {
      const value = previous.get(key)
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
}

function createWorld(t: any) {
  const root = mkdtempSync(join(tmpdir(), 'no996-v2-journey-'))
  const cleanups: Array<() => unknown> = []
  t.after(async () => {
    for (const cleanup of cleanups.reverse()) {
      try { await cleanup() } catch { /* best effort: already closed */ }
    }
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  })
  // 与生产布局一致：一个 V2 数据根 R，多个空间都在 R/spaces/<spaceId> 下。
  const dataRoot = join(root, 'data')
  const initialized = initializeV2Root(dataRoot, () => FIXED)
  assert.equal(initialized.ok, true, 'initializeV2Root(dataRoot)')
  const space = (spaceId: string) => {
    const spaceDir = join(dataRoot, 'spaces', spaceId)
    const workspace = join(spaceDir, 'workspace')
    const businessRoot = join(spaceDir, 'workbench')
    mkdirSync(workspace, { recursive: true })
    mkdirSync(businessRoot, { recursive: true })
    return { spaceId, dataRoot, spaceDir, workspace, businessRoot }
  }
  return { root, dataRoot, space, onCleanup: (fn: () => unknown) => { cleanups.push(fn) } }
}

interface SpaceEntry { spaceId: string; dataRoot: string; workspace: string; businessRoot: string }

/** 与 adapter.ts 注入给空间 Host 的 V2 环境同构，并走插件真实 handler。 */
async function startHost(world: ReturnType<typeof createWorld>, entry: SpaceEntry) {
  const runtime = createBusinessRuntime({
    env: {
      NO996_WORKBENCH_LAYOUT: 'v2',
      NO996_WORKBENCH_DATA_ROOT: entry.businessRoot,
      NO996_SPACE_ID: entry.spaceId,
      WORKBENCH_MEMORY_DATA_ROOT: entry.businessRoot,
      WORKBENCH_DATA_ROOT: entry.businessRoot,
    },
    platform: process.platform,
  })
  assert.equal(runtime.resolution.configured, true, 'business runtime must accept the V2 business root')
  assert.equal(runtime.resolution.layout, 'v2')
  const peer = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  const server = createServer((req, res) => { void runtime.handler(req, res, peer) })
  let baseUrl = ''
  for (let attempt = 0; ; attempt += 1) {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', () => resolve())
    })
    const address = server.address() as AddressInfo
    if (!FETCH_BLOCKED_PORTS.has(address.port)) {
      baseUrl = `http://127.0.0.1:${address.port}`
      break
    }
    await new Promise<void>((resolve) => server.close(() => resolve()))
    if (attempt > 10) throw new Error('could not obtain a fetch-safe loopback port')
  }
  world.onCleanup(async () => {
    await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections?.() })
    runtime.close()
  })
  const call: Call = async (path, body) => {
    const response = await fetch(baseUrl + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    let parsed: any = text
    try { parsed = JSON.parse(text) } catch { /* keep raw text for diagnostics */ }
    return { status: response.status, body: parsed }
  }
  return { runtime, baseUrl, call }
}

async function createProjectViaRoute(call: Call, workspace: string, name: string, requestId: string) {
  const preview = ok(await call(`${V2}/projects/preview`, {
    kind: 'create-new', requestId, name, parentPath: workspace, inbox: true,
  }), 'projects/preview')
  assert.equal(preview.ok, true)
  assert.equal(preview.preview.directory.willCreate, true)
  assert.equal(preview.preview.inbox.willCreate, true, '收集箱应在预览阶段明确待创建')
  const confirmed = ok(await call(`${V2}/projects/confirm`, {
    previewId: preview.preview.previewId, requestId, previewVersion: preview.preview.previewVersion,
  }), 'projects/confirm')
  assert.equal(confirmed.ok, true)
  assert.equal(confirmed.alreadyConfirmed, false)
  assert.equal(confirmed.project.status, 'active')
  assert.equal(confirmed.project.directoryStatus, 'available')
  assert.equal(confirmed.project.inboxStatus, 'available')
  return {
    projectId: confirmed.project.projectId as string,
    project: confirmed.project,
    preview: preview.preview,
    projectDir: join(workspace, name),
  }
}

function readTreeText(dir: string): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) text += readTreeText(full)
    else if (entry.isFile()) text += readFileSync(full).toString('utf8')
  }
  return text
}

test('真实业务 Host HTTP 整链：建项→资料→会话→Studio→流水/昨日→归档只读预览', async (t) => {
  const world = createWorld(t)
  setHostFacts(t)
  const north = world.space('space-north')
  const host = await startHost(world, north)
  const call = host.call

  const status = ok(await call(`${V2}/catalog/status`), 'catalog/status')
  assert.equal(status.format, 'no996-workbench-v2')
  assert.equal(status.layout, 'v2')
  assert.equal(status.spaceId, 'space-north')
  assert.ok(status.categories.includes('studio') && status.categories.includes('projects'))
  assert.equal(existsSync(join(north.dataRoot, '.workbench-v2-root.json')), true)

  // 1) 项目预览/确认（含收集箱）
  const created = await createProjectViaRoute(call, north.workspace, '春季新品发布', 'req-north-journey')
  const { projectId, projectDir } = created
  assert.equal(existsSync(join(projectDir, '收集箱')), true)
  assert.equal(JSON.stringify(created.project).includes(world.root), false, '浏览器视图不得泄漏 Host 绝对路径')

  // 2) 主目录 + 只读资料目录授权、扫描、用户确认、索引：中间私密段不进摘要
  const manualText = '青杯产品手册。\n\nNORTH_PRIVATE_MIDDLE_731\n\n杯盖可拆洗。\n'
  const brandText = '品牌视觉规范。\n\nSHARED_PRIVATE_MIDDLE_812\n\n保持克制。\n'
  writeFileSync(join(projectDir, '产品手册.md'), manualText)
  writeFileSync(join(projectDir, '.env'), 'DOTENV_SECRET_SHOULD_NOT_LEAVE_448=1\n')
  const sharedDir = join(north.workspace, '共享资料')
  mkdirSync(sharedDir, { recursive: true })
  writeFileSync(join(sharedDir, '品牌规范.md'), brandText)

  const added = ok(await call(`${V2}/grants/add`, { projectId, kind: 'readonly', path: sharedDir }), 'grants/add')
  assert.equal(added.ok, true)
  assert.equal(added.grant.kind, 'readonly')
  assert.equal(added.isolation.isolated, true, 'Host 已声明隔离时资料流程应可用')
  const resolved = ok(await call(`${V2}/grants/resolve`, { projectId }), 'grants/resolve')
  assert.equal(resolved.main.length, 1)
  assert.equal(resolved.readonly.length, 1)
  const mainGrant = resolved.main[0]

  const files = ok(await call(`${V2}/grants/files`, { projectId }), 'grants/files')
  assert.equal(files.ok, true)
  const manualFile = files.files.find((file: any) => file.filename === '产品手册.md')
  const brandFile = files.files.find((file: any) => file.filename === '品牌规范.md')
  assert.ok(manualFile && brandFile, '主目录与只读目录的资料都应被扫描到')
  assert.equal(manualFile.status, 'pending')
  assert.equal(brandFile.status, 'pending')
  assert.equal(files.files.some((file: any) => file.filename === '.env'), false, '敏感文件不进入资料清单')
  const scanText = JSON.stringify(files)
  for (const forbidden of ['NORTH_PRIVATE_MIDDLE_731', 'SHARED_PRIVATE_MIDDLE_812', 'DOTENV_SECRET_SHOULD_NOT_LEAVE_448', world.root]) {
    assert.equal(scanText.includes(forbidden), false, `扫描视图泄漏 ${forbidden}`)
  }

  const confirmedFiles = ok(await call(`${V2}/grants/confirm`, {
    projectId,
    selections: [{ sourceId: manualFile.sourceId, category: 'product' }, { sourceId: brandFile.sourceId, category: 'brand' }],
    confirmed: true,
  }), 'grants/confirm')
  assert.equal(confirmedFiles.ok, true)
  assert.equal(confirmedFiles.indexed, 2)
  assert.equal(confirmedFiles.rejected, 0)
  const rescanned = ok(await call(`${V2}/grants/files`, { projectId }), 'grants/files rescan')
  assert.equal(rescanned.progress.indexed, 2, '原样重扫不应重复登记或丢失已确认索引')
  assert.equal(rescanned.progress.pending, 0)
  const index = ok(await call(`${V2}/grants/index`, { projectId }), 'grants/index')
  assert.equal(index.ok, true)
  assert.deepEqual(index.items.map((item: any) => item.category).sort(), ['brand', 'product'])
  assert.equal(JSON.stringify(index).includes('NORTH_PRIVATE_MIDDLE_731'), false)
  assert.equal(JSON.stringify(index).includes(world.root), false)

  // 3) 会话登记 → HTTP resolve 如实未核验 → 人工模拟原生核验 → 绑定 → 位置解析
  const sessionId = 'sess-north-lead'
  const sessionScope = { pageId: 'wechat-article', documentId: 'draft-north' }
  const registered = ok(await call(`${V2}/sessions/register`, {
    sessionId, use: 'project-lead', source: 'host-journey', projectId, ...sessionScope,
  }), 'sessions/register')
  assert.equal(registered.ok, true)
  assert.equal(registered.session.verification, 'pending')

  const unverified = ok(await call(`${V2}/sessions/resolve`, { sessionId, expectedUse: 'project-lead' }), 'sessions/resolve pending')
  assert.equal(unverified.allowed, false, 'HTTP resolve 自带不了原生核验，不得自我升级')
  assert.equal(unverified.verification, 'pending')
  const earlyBind = ok(await call(`${V2}/sessions/bind`, {
    sessionId, use: 'project-lead', projectId, ...sessionScope, bindingVersion: 0,
  }), 'sessions/bind pending')
  assert.equal(earlyBind.ok, false)
  assert.equal(earlyBind.code, 'SESSION_NOT_VERIFIED')

  const simulation = createWorkbenchV2Service({ businessRoot: north.businessRoot, spaceId: north.spaceId })
  world.onCleanup(() => simulation.close())
  const verified = await resolveSessionUse(simulation.catalog, {
    spaceId: north.spaceId, sessionId, expectedUse: 'project-lead', verifyNativeTarget: () => 'available',
  })
  assert.equal(verified.allowed, true)
  assert.equal(verified.nativeState, 'available')
  assert.equal(verified.session?.verification, 'verified')

  const usable = ok(await call(`${V2}/sessions/resolve`, { sessionId, expectedUse: 'project-lead' }), 'sessions/resolve verified')
  assert.equal(usable.allowed, true)
  const bound = ok(await call(`${V2}/sessions/bind`, {
    sessionId, use: 'project-lead', projectId, ...sessionScope, bindingVersion: 0,
  }), 'sessions/bind')
  assert.equal(bound.ok, true)
  assert.equal(bound.binding.bindingVersion, 1)
  const located = ok(await call(`${V2}/sessions/location`, {
    use: 'project-lead', projectId, ...sessionScope, bindingVersion: 1,
  }), 'sessions/location')
  assert.equal(located.ok, true)
  assert.equal(located.kind, 'cwd')
  assert.equal(located.cwdRef, mainGrant.pathRef)
  assert.equal('cwdReal' in located, false, '后端绝对执行目录不得下发给浏览器')
  assert.equal(JSON.stringify(located).includes(world.root), false)
  const ordinary = ok(await call(`${V2}/sessions/location`, { use: 'ordinary' }), 'sessions/location ordinary')
  assert.equal(ordinary.ok, false)
  assert.equal(ordinary.code, 'DEFAULT_LOCATION_NOT_APPROVED', '普通对话默认位置未经 Host 核准时不能放行')

  // 4) 项目确认后 Studio 真实可用：走与生产一致的 v2 布局，草稿与版本落到 B/studio
  const scope = { pageId: 'wechat-article', projectId }
  const draftV1 = { content: '开场\n原段\n结尾' }
  const draftV2 = { content: '开场\n杯盖可拆洗。\n结尾' }
  const saved1 = ok(await call(`${STUDIO}/draft/save`, {
    ...scope, draftId: 'draft-north', mutationId: 'north-draft-1', expectedRevision: 0, title: '首发稿', data: draftV1,
  }), 'studio/draft/save 1')
  assert.equal(saved1.available, true)
  assert.equal(saved1.scope.projectId, projectId, '确认后的新项目 ID 可直接用于 Studio 作用域')
  assert.equal(saved1.draft.data.content, draftV1.content)
  const version1 = ok(await call(`${STUDIO}/history/save`, {
    ...scope, mutationId: 'north-version-1', title: '首发稿', data: draftV1,
  }), 'studio/history/save 1')
  assert.equal(version1.revision, 2)
  const saved2 = ok(await call(`${STUDIO}/draft/save`, {
    ...scope, draftId: 'draft-north', mutationId: 'north-draft-2', expectedRevision: 2, title: '首发稿', data: draftV2,
  }), 'studio/draft/save 2')
  assert.equal(saved2.revision, 3)
  const version2 = ok(await call(`${STUDIO}/history/save`, {
    ...scope, mutationId: 'north-version-2', title: '首发稿', data: draftV2,
  }), 'studio/history/save 2')
  assert.equal(version2.history.length, 2)
  const studioSnapshot = ok(await call(`${STUDIO}/snapshot`, scope), 'studio/snapshot')
  assert.equal(studioSnapshot.available, true)
  assert.equal(studioSnapshot.draft.data.content, draftV2.content)
  assert.equal(studioSnapshot.history[0].data.content, draftV2.content)
  assert.equal(existsSync(join(north.businessRoot, 'studio', 'state.json')), true, 'Studio v2 必须写 B/studio/state.json')
  assert.equal(existsSync(join(north.businessRoot, 'workbench')), false, '仅使用 V2 业务与 Studio 时不应生成 B/workbench 旧目录')

  // 5) 工作流水：manual + studio live 事件、幂等、昨日查询（真实时钟 + Asia/Shanghai）
  const realRange = yesterdayRange(new Date(), 'Asia/Shanghai')
  const occurredAt = new Date(realRange.startMs + 12 * 3_600_000).toISOString()
  const baseEvent = {
    origin: 'live', actorType: 'human', actorId: 'owner-1', occurredAt, projectId,
    pageId: 'wechat-article', documentId: 'draft-north', result: 'success', afterVersion: 1,
  }
  const manualEvent = ok(await call(`${V2}/activity/record`, { ...baseEvent, source: 'manual', sourceEventId: 'evt-manual-1', action: 'document.edit' }), 'activity/record manual')
  assert.equal(manualEvent.created, true)
  const studioEvent = ok(await call(`${V2}/activity/record`, { ...baseEvent, actorType: 'ai', source: 'studio', sourceEventId: 'evt-studio-1', action: 'studio.generate' }), 'activity/record studio')
  assert.equal(studioEvent.created, true)
  const duplicate = ok(await call(`${V2}/activity/record`, { ...baseEvent, source: 'manual', sourceEventId: 'evt-manual-1', action: 'document.edit' }), 'activity/record duplicate')
  assert.equal(duplicate.duplicate, true)
  assert.equal(duplicate.created, false)
  const ledger = ok(await call(`${V2}/activity/list`, { filters: { projectId } }), 'activity/list')
  assert.deepEqual(ledger.items.map((item: any) => item.source).sort(), ['manual', 'studio'])
  const yesterday = ok(await call(`${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' }), 'activity/yesterday')
  assert.equal(yesterday.range.start, realRange.start)
  assert.equal(yesterday.range.end, realRange.end)
  assert.deepEqual(yesterday.items.map((item: any) => item.source).sort(), ['manual', 'studio'])
  assert.equal(yesterday.summary.succeededAtTime, 2)
  assert.equal(yesterday.coverage.state, 'partial')
  assert.deepEqual([...yesterday.coverage.connectedSources].sort(), ['manual', 'studio'])

  // 固定时钟：2026-05-02T02:00Z 的上海昨日为 2026-05-01（04-30T16:00Z 至 05-01T16:00Z，左闭右开）
  const fixedService = createWorkbenchV2Service({ businessRoot: north.businessRoot, spaceId: north.spaceId, now: () => FIXED })
  world.onCleanup(() => fixedService.close())
  const fixedRoute = async (method: string, path: string, body?: unknown): Promise<any> => {
    const result = await handleV2Route({ method, path, body, service: fixedService })
    assert.ok(result, `unhandled ${method} ${path}`)
    assert.equal(result.status, 200, `${path}: ${JSON.stringify(result.body).slice(0, 300)}`)
    return result.body
  }
  for (const [source, sourceEventId, occurred] of [
    ['manual', 'evt-fixed-inside-manual', '2026-05-01T03:00:00.000Z'],
    ['studio', 'evt-fixed-inside-studio', '2026-05-01T15:59:59.000Z'],
    ['manual', 'evt-fixed-outside-before', '2026-04-30T15:59:59.000Z'],
    ['manual', 'evt-fixed-outside-after', '2026-05-01T16:00:00.000Z'],
  ] as const) {
    const recorded = await fixedRoute('POST', `${V2}/activity/record`, {
      origin: 'live', actorType: source === 'studio' ? 'ai' : 'human', actorId: 'owner-1', occurredAt: occurred,
      projectId, pageId: 'wechat-article', documentId: 'draft-north', action: 'document.edit', source,
      sourceEventId, result: 'success', afterVersion: 1,
    })
    assert.equal(recorded.created, true)
  }
  const fixedYesterday = await fixedRoute('POST', `${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' })
  assert.equal(fixedYesterday.range.now, FIXED.toISOString())
  assert.equal(fixedYesterday.range.yesterday, '2026-05-01')
  assert.equal(fixedYesterday.range.start, '2026-04-30T16:00:00.000Z')
  assert.equal(fixedYesterday.range.end, '2026-05-01T16:00:00.000Z')
  assert.equal(fixedYesterday.range.durationHours, 24)
  assert.deepEqual(fixedYesterday.items.map((item: any) => item.sourceEventId).sort(), ['evt-fixed-inside-manual', 'evt-fixed-inside-studio'])

  // 6) 归档只读预览：默认关闭、保守排除、零建表、无启用入口
  const policy = ok(await call(`${V2}/archive/policy`), 'archive/policy')
  assert.equal(policy.policy.enabled, false)
  assert.equal(policy.policy.scope, 'archive-only')
  const archive = ok(await call(`${V2}/archive/preview`, { timeZone: 'Asia/Shanghai' }), 'archive/preview')
  assert.equal(archive.ok, true)
  assert.equal(archive.total, 1)
  assert.equal(archive.candidateCount, 0, '未注入原生证据时不得把会话判为可归档')
  assert.equal(archive.excludedCount, 1)
  assert.ok(archive.excluded[0].reasons.length > 0)
  assert.equal(JSON.stringify(archive).includes('NORTH_PRIVATE_MIDDLE_731'), false)
  const enableAttempt = await handleV2Route({ method: 'POST', path: `${V2}/archive/policy/enable`, body: {}, service: fixedService })
  assert.equal(enableAttempt, null, '无原生归档适配器时不暴露启用路由')
  assert.deepEqual(fixedService.catalog.all("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('archive_policy','archive_actions')"), [], '只读预览不得顺手建归档表')
})

test('跨空间同名项目/资料不串；目录失联与撤权阻断位置并隐藏流水', async (t) => {
  const world = createWorld(t)
  setHostFacts(t)
  const north = world.space('space-north')
  const south = world.space('space-south')
  const northCall = (await startHost(world, north)).call
  const southCall = (await startHost(world, south)).call

  const northProject = await createProjectViaRoute(northCall, north.workspace, '春季新品发布', 'req-north-same')
  const southProject = await createProjectViaRoute(southCall, south.workspace, '春季新品发布', 'req-south-same')
  assert.notEqual(northProject.projectId, southProject.projectId, '同名项目跨空间仍是不同 ID')
  assert.equal(northProject.project.displayName, southProject.project.displayName)

  writeFileSync(join(northProject.projectDir, '产品手册.md'), '青杯手册。\n\nNORTH_ONLY_MARKER_235\n\n北岸结尾。\n')
  writeFileSync(join(southProject.projectDir, '产品手册.md'), '南岸手册。\n\nSOUTH_ONLY_MARKER_973\n\n南岸结尾。\n')
  const northList = ok(await northCall(`${V2}/grants/files`, { projectId: northProject.projectId }), 'north files')
  const southList = ok(await southCall(`${V2}/grants/files`, { projectId: southProject.projectId }), 'south files')
  const northManual = northList.files.find((file: any) => file.filename === '产品手册.md')
  const southManual = southList.files.find((file: any) => file.filename === '产品手册.md')
  assert.ok(northManual && southManual)
  assert.notEqual(northManual.contentHash, southManual.contentHash, '同名资料在不同空间应是不同内容版本')
  assert.equal(JSON.stringify(northList).includes('SOUTH_ONLY_MARKER_973'), false)
  assert.equal(JSON.stringify(southList).includes('NORTH_ONLY_MARKER_235'), false)

  const northConfirmed = ok(await northCall(`${V2}/grants/confirm`, {
    projectId: northProject.projectId, selections: [{ sourceId: northManual.sourceId, category: 'product' }], confirmed: true,
  }), 'north confirm')
  const southConfirmed = ok(await southCall(`${V2}/grants/confirm`, {
    projectId: southProject.projectId, selections: [{ sourceId: southManual.sourceId, category: 'product' }], confirmed: true,
  }), 'south confirm')
  assert.equal(northConfirmed.indexed, 1)
  assert.equal(southConfirmed.indexed, 1)
  const northIndex = ok(await northCall(`${V2}/grants/index`, { projectId: northProject.projectId }), 'north index')
  const southIndex = ok(await southCall(`${V2}/grants/index`, { projectId: southProject.projectId }), 'south index')
  assert.equal(northIndex.items.length, 1)
  assert.equal(southIndex.items.length, 1)
  assert.equal(JSON.stringify(northIndex).includes('SOUTH_ONLY_MARKER_973'), false)
  assert.equal(JSON.stringify(southIndex).includes('NORTH_ONLY_MARKER_235'), false)

  // 跨空间探测：别人的项目不能读、不能列资料、不能作为位置；跨空间授权目录拒绝
  const northProjects = ok(await northCall(`${V2}/projects/list`), 'north projects')
  assert.deepEqual(northProjects.projects.map((project: any) => project.projectId), [northProject.projectId])
  const crossRead = await northCall(`${V2}/projects/read`, { projectId: southProject.projectId })
  assert.equal(crossRead.status, 404)
  assert.equal(crossRead.body.error.code, 'PROJECT_NOT_FOUND')
  const crossFiles = ok(await northCall(`${V2}/grants/files`, { projectId: southProject.projectId }), 'cross files')
  assert.equal(crossFiles.ok, false)
  assert.equal(crossFiles.code, 'PROJECT_NOT_FOUND')
  const crossLocation = ok(await northCall(`${V2}/sessions/location`, { use: 'project-lead', projectId: southProject.projectId }), 'cross location')
  assert.equal(crossLocation.ok, false)
  assert.equal(crossLocation.code, 'PROJECT_NOT_FOUND')
  const southShared = join(south.workspace, '共享资料')
  mkdirSync(southShared, { recursive: true })
  const crossGrant = ok(await northCall(`${V2}/grants/add`, { projectId: northProject.projectId, kind: 'readonly', path: southShared }), 'cross grant')
  assert.equal(crossGrant.ok, false)
  assert.equal(crossGrant.code, 'GRANT_CROSS_SPACE')

  // 北岸登记/核验/绑定后，目录失联与撤权分别阻断位置；流水只在有有效授权时可见
  const sessionId = 'sess-north-same'
  const registered = ok(await northCall(`${V2}/sessions/register`, { sessionId, use: 'project-lead', source: 'test', projectId: northProject.projectId }), 'register')
  assert.equal(registered.ok, true)
  const probe = createWorkbenchV2Service({ businessRoot: north.businessRoot, spaceId: north.spaceId })
  world.onCleanup(() => probe.close())
  const verified = await resolveSessionUse(probe.catalog, {
    spaceId: north.spaceId, sessionId, expectedUse: 'project-lead', verifyNativeTarget: () => 'available',
  })
  assert.equal(verified.allowed, true)
  const bound = ok(await northCall(`${V2}/sessions/bind`, { sessionId, use: 'project-lead', projectId: northProject.projectId, bindingVersion: 0 }), 'bind')
  assert.equal(bound.ok, true)
  assert.equal((ok(await northCall(`${V2}/sessions/location`, { use: 'project-lead', projectId: northProject.projectId }), 'location before')).ok, true)

  // 同一 sourceEventId 在不同空间各自成立，不跨空间去重或串读
  const occurredAt = new Date(yesterdayRange(new Date(), 'Asia/Shanghai').startMs + 12 * 3_600_000).toISOString()
  const baseEvent = {
    origin: 'live', actorType: 'human', actorId: 'owner-1', occurredAt, pageId: 'wechat-article', documentId: 'draft-north',
    action: 'document.edit', source: 'manual', sourceEventId: 'evt-same-id', result: 'success', afterVersion: 1,
  }
  const northEvent = ok(await northCall(`${V2}/activity/record`, { ...baseEvent, projectId: northProject.projectId }), 'north event')
  const southEvent = ok(await southCall(`${V2}/activity/record`, { ...baseEvent, projectId: southProject.projectId }), 'south event')
  assert.equal(northEvent.created, true)
  assert.equal(southEvent.created, true)
  assert.notEqual(northEvent.event.eventId, southEvent.event.eventId)
  const northYesterday = ok(await northCall(`${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' }), 'north yesterday')
  assert.equal(northYesterday.items.length, 1)
  assert.equal(northYesterday.items[0].projectId, northProject.projectId)
  const southYesterday = ok(await southCall(`${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' }), 'south yesterday')
  assert.equal(southYesterday.items.length, 1)
  assert.equal(southYesterday.items[0].projectId, southProject.projectId)

  renameSync(northProject.projectDir, `${northProject.projectDir}-offline`)
  try {
    const missing = ok(await northCall(`${V2}/sessions/location`, { use: 'project-lead', projectId: northProject.projectId }), 'location dir missing')
    assert.equal(missing.ok, false)
    assert.equal(missing.code, 'DIRECTORY_MISSING')
  } finally {
    renameSync(`${northProject.projectDir}-offline`, northProject.projectDir)
  }
  assert.equal((ok(await northCall(`${V2}/sessions/location`, { use: 'project-lead', projectId: northProject.projectId }), 'location dir back')).ok, true)

  const northGrant = ok(await northCall(`${V2}/grants/resolve`, { projectId: northProject.projectId }), 'north grants').main[0]
  const removed = ok(await northCall(`${V2}/grants/remove`, { projectId: northProject.projectId, grantId: northGrant.grantId }), 'remove main')
  assert.equal(removed.ok, true)
  assert.equal(removed.removed, true)
  const revokedLocation = ok(await northCall(`${V2}/sessions/location`, { use: 'project-lead', projectId: northProject.projectId }), 'location revoked')
  assert.equal(revokedLocation.ok, false)
  assert.equal(revokedLocation.code, 'GRANT_REVOKED')
  const hiddenYesterday = ok(await northCall(`${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' }), 'yesterday revoked')
  assert.equal(hiddenYesterday.items.length, 0, '撤权后昨日查询不得再泄露项目标题/数量/链接')
  assert.equal(hiddenYesterday.projects.length, 0)
  const hiddenList = ok(await northCall(`${V2}/activity/list`, { filters: { projectId: northProject.projectId } }), 'list revoked')
  assert.equal(hiddenList.items.length, 0)
  const hiddenIndex = ok(await northCall(`${V2}/grants/index`, { projectId: northProject.projectId }), 'index revoked')
  assert.equal(hiddenIndex.items.length, 0)
  const southStill = ok(await southCall(`${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' }), 'south still')
  assert.equal(southStill.items.length, 1, '北岸撤权不应影响南岸')
})

test('项目备份/恢复到空白 V2 根：仅含目标项目，恢复后草稿可读而旧授权/绑定不生效', async (t) => {
  const world = createWorld(t)
  setHostFacts(t)
  const north = world.space('space-north')
  const south = world.space('space-south')
  const northCall = (await startHost(world, north)).call
  const southCall = (await startHost(world, south)).call

  const target = await createProjectViaRoute(northCall, north.workspace, '春季新品发布', 'req-north-backup')
  const other = await createProjectViaRoute(northCall, north.workspace, '同空间另一项目', 'req-north-other')
  const southProject = await createProjectViaRoute(southCall, south.workspace, '春季新品发布', 'req-south-backup')
  const sessionId = 'sess-backup-target'

  const targetManual = '青杯产品手册。\n\nNORTH_PRIVATE_MIDDLE_731\n\n杯盖可拆洗。\n'
  const targetBrand = '品牌视觉规范。\n\nSHARED_PRIVATE_MIDDLE_812\n\n保持克制。\n'
  writeFileSync(join(target.projectDir, '产品手册.md'), targetManual)
  writeFileSync(join(target.projectDir, '.env'), 'DOTENV_SECRET_SHOULD_NOT_LEAVE_448=1\n')
  const sharedDir = join(north.workspace, '共享资料')
  mkdirSync(sharedDir, { recursive: true })
  writeFileSync(join(sharedDir, '品牌规范.md'), targetBrand)
  ok(await northCall(`${V2}/grants/add`, { projectId: target.projectId, kind: 'readonly', path: sharedDir }), 'add readonly')

  const targetList = ok(await northCall(`${V2}/grants/files`, { projectId: target.projectId }), 'target files')
  const manualFile = targetList.files.find((file: any) => file.filename === '产品手册.md')
  const brandFile = targetList.files.find((file: any) => file.filename === '品牌规范.md')
  assert.ok(manualFile && brandFile)
  const targetConfirmed = ok(await northCall(`${V2}/grants/confirm`, {
    projectId: target.projectId,
    selections: [{ sourceId: manualFile.sourceId, category: 'product' }, { sourceId: brandFile.sourceId, category: 'brand' }],
    confirmed: true,
  }), 'target confirm')
  assert.equal(targetConfirmed.indexed, 2)
  const targetGrants = ok(await northCall(`${V2}/grants/resolve`, { projectId: target.projectId }), 'target grants')
  const targetMainGrantId = targetGrants.main[0].grantId

  ok(await northCall(`${V2}/sessions/register`, { sessionId, use: 'project-lead', source: 'test', projectId: target.projectId }), 'session register')
  const probe = createWorkbenchV2Service({ businessRoot: north.businessRoot, spaceId: north.spaceId })
  world.onCleanup(() => probe.close())
  const verified = await resolveSessionUse(probe.catalog, {
    spaceId: north.spaceId, sessionId, expectedUse: 'project-lead', verifyNativeTarget: () => 'available',
  })
  assert.equal(verified.allowed, true)
  assert.equal((ok(await northCall(`${V2}/sessions/bind`, { sessionId, use: 'project-lead', projectId: target.projectId, bindingVersion: 0 }), 'bind')).ok, true)

  writeFileSync(join(other.projectDir, '其他项目手册.md'), '其他项目。\n\nOTHER_PROJECT_PRIVATE_MARKER_644\n\n其他结尾。\n')
  writeFileSync(join(southProject.projectDir, '产品手册.md'), '南岸手册。\n\nSOUTH_PRIVATE_ONLY_931\n\n南岸结尾。\n')
  for (const [call, projectId, label] of [[northCall, other.projectId, 'other'], [southCall, southProject.projectId, 'south']] as const) {
    const list = ok(await call(`${V2}/grants/files`, { projectId }), `${label} files`)
    const file = list.files.find((item: any) => item.filename === '产品手册.md' || item.filename === '其他项目手册.md')
    assert.ok(file)
    const confirmed = ok(await call(`${V2}/grants/confirm`, { projectId, selections: [{ sourceId: file.sourceId, category: 'product' }], confirmed: true }), `${label} confirm`)
    assert.equal(confirmed.indexed, 1)
  }

  const scopeFor = (projectId: string) => ({ pageId: 'wechat-article', projectId })
  const draftV1 = { content: '开场\n原段\n结尾' }
  const draftV2 = { content: '开场\n杯盖可拆洗。\n结尾' }
  ok(await northCall(`${STUDIO}/draft/save`, { ...scopeFor(target.projectId), draftId: 'draft-north', mutationId: 'north-draft-1', expectedRevision: 0, title: '首发稿', data: draftV1 }), 'target draft 1')
  ok(await northCall(`${STUDIO}/history/save`, { ...scopeFor(target.projectId), mutationId: 'north-version-1', title: '首发稿', data: draftV1 }), 'target version 1')
  ok(await northCall(`${STUDIO}/draft/save`, { ...scopeFor(target.projectId), draftId: 'draft-north', mutationId: 'north-draft-2', expectedRevision: 2, title: '首发稿', data: draftV2 }), 'target draft 2')
  ok(await northCall(`${STUDIO}/history/save`, { ...scopeFor(target.projectId), mutationId: 'north-version-2', title: '首发稿', data: draftV2 }), 'target version 2')
  ok(await northCall(`${STUDIO}/draft/save`, { ...scopeFor(other.projectId), draftId: 'draft-other', mutationId: 'other-draft-1', expectedRevision: 0, title: '其他稿', data: { content: 'OTHER_STUDIO_SECRET_552' } }), 'other draft')
  ok(await southCall(`${STUDIO}/draft/save`, { ...scopeFor(southProject.projectId), draftId: 'draft-south', mutationId: 'south-draft-1', expectedRevision: 0, title: '南岸稿', data: { content: 'SOUTH_STUDIO_SECRET_884' } }), 'south draft')

  const occurredAt = new Date(yesterdayRange(new Date(), 'Asia/Shanghai').startMs + 12 * 3_600_000).toISOString()
  for (const [call, projectId, sourceEventId] of [[northCall, target.projectId, 'evt-backup-target'], [northCall, other.projectId, 'evt-backup-other'], [southCall, southProject.projectId, 'evt-backup-south']] as const) {
    const recorded = ok(await call(`${V2}/activity/record`, {
      origin: 'live', actorType: 'human', actorId: 'owner-1', occurredAt, projectId, action: 'document.edit',
      source: 'manual', sourceEventId, result: 'success', afterVersion: 1,
    }), 'activity record')
    assert.equal(recorded.created, true)
  }

  const catalogService = createWorkbenchV2Service({ businessRoot: north.businessRoot, spaceId: north.spaceId })
  world.onCleanup(() => catalogService.close())
  const backupDir = join(world.root, 'out', 'target-backup')
  const exported = await createProjectBackup({ catalog: catalogService.catalog, projectIds: [target.projectId], outputDir: backupDir, now: () => FIXED })
  assert.equal(exported.ok, true)
  assert.deepEqual(exported.manifest.projects.map((project: any) => project.originalProjectId), [target.projectId])
  const kinds = exported.manifest.objects.map((object: any) => object.kind)
  assert.ok(kinds.includes('grant-file') && kinds.includes('studio-draft') && kinds.includes('studio-version'))
  const objectNames = exported.manifest.objects.filter((object: any) => object.kind === 'grant-file').map((object: any) => object.source.relativePath)
  assert.ok(objectNames.includes('产品手册.md') && objectNames.includes('品牌规范.md'))
  assert.equal(objectNames.some((name: string) => name.endsWith('.env')), false, '敏感 .env 不进备份')
  assert.equal((await verifyProjectBackup(backupDir, { expectedManifestSha256: exported.manifestSha256 })).ok, true)

  const forbiddenOwn = [world.root, north.businessRoot, south.businessRoot, 'NORTH_PRIVATE_MIDDLE_731', 'SHARED_PRIVATE_MIDDLE_812', 'DOTENV_SECRET_SHOULD_NOT_LEAVE_448']
  const forbiddenOther = ['OTHER_PROJECT_PRIVATE_MARKER_644', 'OTHER_STUDIO_SECRET_552', 'SOUTH_PRIVATE_ONLY_931', 'SOUTH_STUDIO_SECRET_884', other.projectId, southProject.projectId]
  const manifestText = JSON.stringify(exported.manifest)
  for (const forbidden of [...forbiddenOwn, ...forbiddenOther]) {
    assert.equal(manifestText.includes(forbidden), false, `manifest 泄漏 ${forbidden}`)
  }
  let snapshotText = ''
  const snapshot = new DatabaseSync(join(backupDir, 'catalog.sqlite'), { readOnly: true })
  try {
    const rows = (table: string): any[] => snapshot.prepare(`SELECT * FROM ${table}`).all() as any[]
    snapshotText = JSON.stringify(['projects', 'project_grants', 'project_files', 'sessions', 'attempts', 'attempt_steps', 'activity_events'].map(rows))
    assert.deepEqual(rows('projects').map((row) => row.project_id), [target.projectId])
    assert.equal(rows('active_bindings').length, 0)
    assert.equal(rows('activity_events').length, 1)
    assert.equal(rows('activity_events')[0].project_id, target.projectId)
    assert.equal(rows('project_grants').every((row) => row.path_real === 'backup:redacted'), true)
    assert.equal(rows('projects')[0].directory_real, null)
  } finally {
    snapshot.close()
  }
  for (const forbidden of [...forbiddenOwn, ...forbiddenOther]) {
    assert.equal(snapshotText.includes(forbidden), false, `备份快照泄漏 ${forbidden}`)
  }

  const targetRoot = join(world.root, 'restore-root')
  const restorePreview = await previewProjectRestore({ backupDir, targetDataRoot: targetRoot, newSpaceId: 'space-restored' })
  assert.equal(restorePreview.ok, true, restorePreview.errors.join(','))
  assert.equal(restorePreview.canRestore, true)
  const restored = await restoreProjectBackup({ backupDir, targetDataRoot: targetRoot, newSpaceId: 'space-restored', expectedManifestSha256: exported.manifestSha256, now: () => FIXED })
  assert.equal(restored.ok, true)
  assert.equal(restored.activeGrants, 0)
  assert.equal(restored.activeBindings, 0)
  assert.notEqual(restored.projectId, target.projectId)
  assert.equal(restored.restored.projects, 1)
  assert.equal(restored.restored.studioVersions, 2)
  assert.equal(existsSync(join(targetRoot, '.workbench-v2-root.json')), true, '恢复后根应是合法 V2 根')
  assert.equal(existsSync(join(targetRoot, 'spaces', 'space-restored', 'workbench', 'studio', 'state.json')), true)

  // 直接用与该空间 Host 相同的 V2 配置打开恢复出的业务根与 Studio
  const restoredHost = await startHost(world, {
    spaceId: 'space-restored', dataRoot: targetRoot,
    businessRoot: restored.target.businessRoot, workspace: restored.target.workspaceRoot,
  })
  const restoredCall = restoredHost.call
  const restoredProjects = ok(await restoredCall(`${V2}/projects/list`), 'restored projects')
  assert.equal(restoredProjects.projects.length, 1)
  assert.equal(restoredProjects.projects[0].projectId, restored.projectId)
  assert.equal(restoredProjects.projects[0].status, 'restored')
  assert.equal(restoredProjects.projects[0].directoryStatus, 'available')
  const restoredRead = ok(await restoredCall(`${V2}/projects/read`, { projectId: restored.projectId }), 'restored read')
  assert.equal(restoredRead.project.displayName, '春季新品发布')
  assert.equal(JSON.stringify(restoredRead).includes(world.root), false)

  const restoredGrants = ok(await restoredCall(`${V2}/grants/resolve`, { projectId: restored.projectId }), 'restored grants')
  assert.equal(restoredGrants.ok, false)
  assert.equal(restoredGrants.code, 'PROJECT_INACTIVE')
  const restoredIndex = ok(await restoredCall(`${V2}/grants/index`, { projectId: restored.projectId }), 'restored index')
  assert.equal(restoredIndex.ok, false)
  assert.equal(restoredIndex.code, 'PROJECT_INACTIVE')
  const restoredLocation = ok(await restoredCall(`${V2}/sessions/location`, { use: 'project-lead', projectId: restored.projectId }), 'restored location')
  assert.equal(restoredLocation.ok, false)
  assert.equal(restoredLocation.code, 'PROJECT_INACTIVE')
  const restoredSessionId = restored.mappings.sessions[sessionId]
  assert.ok(restoredSessionId, '原会话应有新 ID 映射')
  const restoredResolve = ok(await restoredCall(`${V2}/sessions/resolve`, { sessionId: restoredSessionId, expectedUse: 'project-lead' }), 'restored resolve')
  assert.equal(restoredResolve.allowed, false)
  assert.equal(restoredResolve.verification, 'offline')
  const restoredBind = ok(await restoredCall(`${V2}/sessions/bind`, { sessionId: restoredSessionId, use: 'project-lead', projectId: restored.projectId, bindingVersion: 0 }), 'restored bind')
  assert.equal(restoredBind.ok, false)
  const restoredActivity = ok(await restoredCall(`${V2}/activity/list`, { filters: { projectId: restored.projectId } }), 'restored activity')
  assert.equal(restoredActivity.items.length, 0, '恢复后旧授权不激活，旧流水不因 ID 映射而对未激活项目可见')

  const restoredStudio = ok(await restoredCall(`${STUDIO}/snapshot`, { pageId: 'wechat-article', projectId: restored.projectId }), 'restored studio snapshot')
  assert.equal(restoredStudio.available, true)
  assert.equal(restoredStudio.draft.title, '首发稿')
  assert.equal(restoredStudio.draft.id, restored.mappings.studioDrafts['draft-north'])
  assert.deepEqual(restoredStudio.draft.data, draftV2)
  assert.equal(restoredStudio.history.length, 2)
  assert.deepEqual(restoredStudio.history.map((version: any) => version.data.content), [draftV2.content, draftV1.content])
  assert.equal(restoredStudio.runs.length, 0)
  assert.equal(restoredStudio.requests.length, 0)
  assert.equal(JSON.stringify(restoredStudio).includes('OTHER_STUDIO_SECRET_552'), false)
  assert.equal(JSON.stringify(restoredStudio).includes('SOUTH_STUDIO_SECRET_884'), false)

  const restoredMainGrantId = restored.mappings.grants[targetMainGrantId]
  assert.ok(restoredMainGrantId)
  const restoredManualPath = join(restored.target.workspaceRoot, 'projects', restored.projectId, 'grants', restoredMainGrantId, '产品手册.md')
  assert.equal(existsSync(restoredManualPath), true)
  assert.equal(readFileSync(restoredManualPath, 'utf8'), targetManual)
  const restoredTreeText = readTreeText(targetRoot)
  for (const forbidden of ['OTHER_PROJECT_PRIVATE_MARKER_644', 'OTHER_STUDIO_SECRET_552', 'SOUTH_PRIVATE_ONLY_931', 'SOUTH_STUDIO_SECRET_884', 'DOTENV_SECRET_SHOULD_NOT_LEAVE_448']) {
    assert.equal(restoredTreeText.includes(forbidden), false, `恢复目录泄漏 ${forbidden}`)
  }
})

// ---------------------------------------------------------------------------
// 最小失败用例：以下断言描述真实生命周期应满足的契约，当前实现会失败。
// 修复生产代码后无需修改本文件，这些用例应转为通过。
// ---------------------------------------------------------------------------

test('缺陷：恢复到空白 V2 根后，恢复出的空间必须被 SpaceManager 注册表发现', async (t) => {
  const world = createWorld(t)
  const north = world.space('space-north')
  const service = createWorkbenchV2Service({ businessRoot: north.businessRoot, spaceId: north.spaceId })
  const preview = service.projects.previewProject({ kind: 'create-new', requestId: 'req-registry-1', name: '恢复登记', parentPath: north.workspace, inbox: true })
  const confirmed = service.projects.confirmProject({ previewId: preview.previewId, requestId: 'req-registry-1', previewVersion: preview.previewVersion })
  writeFileSync(join(north.workspace, '恢复登记', '手册.md'), '恢复用合成资料。\n')
  const backupDir = join(world.root, 'out', 'registry-backup')
  const exported = await createProjectBackup({ catalog: service.catalog, projectIds: [confirmed.project.projectId], outputDir: backupDir, now: () => FIXED })
  assert.equal(exported.ok, true)
  service.close()

  const targetRoot = join(world.root, 'restore-root')
  const restored = await restoreProjectBackup({ backupDir, targetDataRoot: targetRoot, newSpaceId: 'space-restored', expectedManifestSha256: exported.manifestSha256, now: () => FIXED })
  assert.equal(restored.ok, true)
  assert.equal(existsSync(join(targetRoot, '.workbench-v2-root.json')), true)
  assert.equal(existsSync(join(targetRoot, 'spaces', 'space-restored', 'workbench', 'projects', 'catalog.sqlite')), true)

  const manager = createSpaceManager({ rootDir: targetRoot })
  try {
    const listed = await manager.list()
    assert.equal(listed.ok, true)
    assert.deepEqual(
      listed.value.map((space: any) => space.id),
      ['space-restored'],
      '恢复出的空间必须出现在 SpaceManager 列表中；当前注册表为空，startWorkbenchService 会忽略恢复空间并尝试新建 space-main（若 newSpaceId=space-main 则直接 SPACE_ALREADY_EXISTS 启动失败）',
    )
  } finally {
    await manager.shutdown()
  }
})

test('缺陷：V2 业务 Host 的面板/团队/交付服务仍写入 B/workbench 旧目录', async (t) => {
  const world = createWorld(t)
  setHostFacts(t, '')
  const north = world.space('space-north')
  const host = await startHost(world, north)
  const saved = await host.call('/local/v1/panels/save', { requestId: 'req-panel-1', name: '合成面板' })
  assert.equal(saved.status, 200, `panel save failed: ${JSON.stringify(saved.body).slice(0, 300)}`)
  const legacy = join(north.businessRoot, 'workbench')
  if (existsSync(legacy)) {
    t.diagnostic(`B/workbench 已生成：panels/state.json=${existsSync(join(legacy, 'panels', 'state.json'))}；team/deliverables 同样固定写 B/workbench/<domain>（server/team/store.ts、server/deliverables/store.ts）`)
  }
  assert.equal(
    existsSync(legacy),
    false,
    'V2 根 B=S/workbench 下不得再出现 B/workbench 旧目录；面板/团队/交付应与 Studio 一样落到 B 直属分类，否则备份/恢复/归档都看不到这些数据',
  )
})

test('缺陷：Studio 真实保存未写入 live 工作流水，昨日查询看不到真实改稿', async (t) => {
  const world = createWorld(t)
  setHostFacts(t, 'studio,manual')
  const north = world.space('space-north')
  const host = await startHost(world, north)
  const created = await createProjectViaRoute(host.call, north.workspace, '流水断点项目', 'req-gap-activity')
  const saved = await host.call(`${STUDIO}/draft/save`, {
    pageId: 'wechat-article', projectId: created.projectId, draftId: 'draft-gap', mutationId: 'gap-draft-1',
    expectedRevision: 0, title: '真实保存稿', data: { content: '真实编辑内容' }, source: { kind: 'manual' },
  })
  assert.equal(saved.status, 200, 'Studio 保存本身必须成功')
  const yesterday = ok(await host.call(`${V2}/activity/yesterday`, { timeZone: 'Asia/Shanghai' }), 'yesterday after studio save')
  assert.ok(
    yesterday.items.some((item: any) => item.projectId === created.projectId && item.source === 'studio'),
    'Studio 成功保存后，昨日流水应包含来源为 studio 的真实改稿记录；当前 ledger 只有 /activity/record 手工入口可写，Studio.saveDraft/saveVersion 未接入',
  )
})
