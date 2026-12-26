/**
 * Stage 3 v3 home core guard: canonical six-department organization,
 * read-only live projection mapping, compact top bar, and the read-only Task
 * Center (model + SSR + source integration). No real network or host is used.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const STAGE3 = 'plugins/workbench-brand/src/client/stage3'

const primitivesStub = (() => {
  const Icon = (props) => React.createElement('svg', { 'aria-hidden': 'true', ...props })
  const Modal = ({ open, children }) => (open ? React.createElement('div', { 'data-stub-modal': '' }, children) : null)
  return {
    IconCheckOutlineRegular: Icon,
    IconChevronDownOutlineRegular: Icon,
    IconChevronLeftOutlineRegular: Icon,
    IconChevronRightOutlineRegular: Icon,
    IconCloseOutlineRegular: Icon,
    IconInfoOutlineRegular: Icon,
    IconSearchOutlineRegular: Icon,
    IconWarningOutlineRegular: Icon,
    Modal,
    Tooltip: ({ children }) => children ?? null,
  }
})()

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server', '@deepseek-ai/dsh-client-ui-primitives'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  const customRequire = (id) => (id === '@deepseek-ai/dsh-client-ui-primitives' ? primitivesStub : require(id))
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(customRequire, module, module.exports)
  return module.exports
}

const html = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))

const organization = await loadModule(`${STAGE3}/organization.ts`)
const liveAdapter = await loadModule(`${STAGE3}/orchestration/liveAdapter.ts`)
const topBar = await loadModule(`${STAGE3}/home/TopBar.tsx`)
const taskModel = await loadModule(`${STAGE3}/taskCenter/model.ts`)
const taskView = await loadModule(`${STAGE3}/taskCenter/TaskCenterView.tsx`)
const taskPage = await loadModule(`${STAGE3}/taskCenter/TaskCenterPage.tsx`)
const taskBridge = await loadModule(`${STAGE3}/taskCenter/bridge.ts`)
const stage3Requests = await loadModule(`${STAGE3}/home/stage3Requests.ts`)
const nav = await loadModule('plugins/workbench-brand/src/client/sidebar/nav.ts')

const noop = () => {}
const SIX_NAMES = ['商务部', '内容部', '视觉设计部', '视频制作部', '产品运营部', '法务审核部']

test('organization uses shared/department-skills.ts as the single six-department definition', () => {
  assert.deepEqual(organization.WORK_DEPARTMENTS.map((dept) => dept.name), SIX_NAMES)
  assert.deepEqual(organization.WORK_DEPARTMENTS.map((dept) => dept.id), [
    'dept-biz', 'dept-content', 'dept-visual', 'dept-video', 'dept-product', 'dept-legal',
  ])
  assert.ok(organization.WORK_DEPARTMENTS.every((dept) => dept.skillCount >= 1))
  assert.equal(organization.workDepartmentName('dept-legal'), '法务审核部')
  assert.equal(organization.workDepartmentName(''), '')
  assert.equal(organization.isWorkDepartmentId('dept-visual'), true)
  assert.equal(organization.isWorkDepartmentId('dept-unknown'), false)

  assert.equal(organization.classifyWorkDepartment({ name: '独立审核', reviewer: true }), 'dept-legal')
  assert.equal(organization.classifyWorkDepartment({ presetId: 'openfilm-video-editing', name: '剪辑师' }), 'dept-video')
  assert.equal(organization.classifyWorkDepartment({ presetId: 'no996-image', name: '视觉专员' }), 'dept-visual')
  assert.equal(organization.classifyWorkDepartment({ name: '商务专员', duty: '合作渠道提案' }), 'dept-biz')
  assert.equal(organization.classifyWorkDepartment({ presetId: 'no996-text', name: '文案专员' }), 'dept-content')
  assert.equal(organization.classifyWorkDepartment({ presetId: 'no996-text', name: '策划专员' }), 'dept-product')
  assert.equal(organization.classifyWorkDepartment({ name: '产品运营', duty: '卖点提炼' }), 'dept-product')
  assert.equal(organization.classifyWorkDepartment({ name: '未知成员', presetId: 'unknown-preset' }), null)
  assert.equal(organization.classifyWorkDepartment({ name: '团队主管', lead: true }), null)
})

test('liveAdapter always emits six real organization departments and standby without fake activity', () => {
  const empty = liveAdapter.buildLiveOrchestrationSnapshot({
    template: null, roles: [], boundMembers: {}, tasks: [], runningSessionIds: [],
    rootSessionId: '', architectureName: '图文协作',
  })
  assert.deepEqual(empty.departments.map((dept) => dept.name), SIX_NAMES)
  assert.ok(empty.departments.every((dept) => dept.memberRoleIds.length === 0))
  assert.equal(empty.agents.length, 0)
  assert.equal(empty.kpi.departmentsCount, 6)
  assert.equal(empty.kpi.rolesCount, 0)
  assert.equal(empty.kpi.pendingReviews, 0)
  assert.equal(empty.kpi.runningCount, 0)
  assert.equal(empty.kpi.completedCount, 0)
  assert.equal(empty.advisor.active, false)
  assert.equal(empty.dispatcher.active, false)
  assert.equal(empty.advisor.statusText, '可调用 · 尚未创建')
  assert.equal(empty.dispatcher.statusText, '可调用 · 尚未创建')
  assert.deepEqual(empty.reviews, [])
  assert.deepEqual(empty.recentTasks, [])
  assert.ok(empty.edges.length > 0)
  assert.ok(empty.edges.every((edge) => edge.active === false))
  assert.equal(empty.edges.some((edge) => edge.id === 'boss-to-advisor'), true)
  assert.equal(empty.edges.some((edge) => edge.id === 'advisor-to-dispatcher'), true)
})

test('panorama command buttons and team widget select bound roles rather than synthetic node IDs', async () => {
  const { PanoramaBoard } = await loadModule(`${STAGE3}/panorama/panels/PanoramaBoard.tsx`)
  const { TeamWidgetBody } = await loadModule(`${STAGE3}/panorama/widgets/WidgetBodies.tsx`)
  const snapshot = liveAdapter.buildLiveOrchestrationSnapshot({
    roles: [{ id: 'member-a' }, { id: 'member-d' }],
    boundMembers: { 'member-a': { id: 'a', agentPreset: 'no996-advisor' }, 'member-d': { id: 'd', agentPreset: 'no996-dispatcher' } },
    tasks: [], runningSessionIds: [], rootSessionId: 'root', architectureName: '团队',
  })
  const selected = []
  const props = {
    snapshot, agentsByDept: new Map(), collapsedDepts: [], geoms: [], svgSize: { w: 900, h: 500 },
    onSelectRole: id => selected.push(id),
  }
  function clickButtons(element) {
    if (!React.isValidElement(element)) return
    const type = element.type
    const isButton = type === 'button' || (type !== null && typeof type !== 'string')
    if (isButton && !element.props.disabled && typeof element.props.onClick === 'function') {
      element.props.onClick({ currentTarget: null })
    }
    React.Children.forEach(element.props.children, clickButtons)
  }
  clickButtons(PanoramaBoard(props))
  clickButtons(TeamWidgetBody(props))
  assert.deepEqual(selected, ['member-a', 'member-d', 'member-a', 'member-d'])
  const markup = html(PanoramaBoard, props)
  assert.equal((markup.match(/尚未创建成员/g) ?? []).length, 6)
})

test('liveAdapter maps real roles/tasks/reviews into the six departments with truthful recent tasks', () => {
  const roles = [
    { id: 'lead', name: '团队主管', lead: true, presetId: 'no996-team-lead' },
    { id: 'member-text', name: '文案专员', presetId: 'no996-text' },
    { id: 'member-visual', name: '视觉专员', presetId: 'no996-image' },
    { id: 'member-video', name: '剪辑师', presetId: 'openfilm-video-editing' },
    { id: 'member-product', name: '策划专员', presetId: 'no996-text' },
    { id: 'member-biz', name: '商务专员', presetId: 'no996-text', duty: '渠道合作提案' },
    { id: 'member-review', name: '独立审核', reviewer: true, presetId: 'no996-review' },
  ]
  const boundMembers = Object.fromEntries(roles.filter((role) => !role.lead).map((role) => [role.id, { id: role.id, label: role.name, agentPreset: role.presetId }]))
  const tasks = [
    { id: 't-run', subject: '上新文案初稿', status: 'in_progress', ownerId: 'member-text', revision: 2 },
    { id: 't-blocked', subject: '主视觉海报', status: 'blocked', ownerId: 'member-visual', blockedBy: ['t-run'] },
    { id: 't-wait', subject: '发布前合规审核', status: 'waiting', ownerId: 'member-review' },
    { id: 't-done', subject: '渠道合作提案', status: 'completed', ownerId: 'member-biz' },
  ]
  const snapshot = liveAdapter.buildLiveOrchestrationSnapshot({
    template: null, roles, boundMembers, tasks, runningSessionIds: ['member-text'],
    rootSessionId: 'root-1', architectureName: '图文协作',
  })
  assert.deepEqual(snapshot.departments.map((dept) => dept.name), SIX_NAMES)
  const byId = new Map(snapshot.departments.map((dept) => [dept.id, dept]))
  assert.deepEqual(byId.get('dept-content').memberRoleIds, ['member-text'])
  assert.deepEqual(byId.get('dept-visual').memberRoleIds, ['member-visual'])
  assert.deepEqual(byId.get('dept-video').memberRoleIds, ['member-video'])
  assert.deepEqual(byId.get('dept-product').memberRoleIds, ['member-product'])
  assert.deepEqual(byId.get('dept-biz').memberRoleIds, ['member-biz'])
  assert.deepEqual(byId.get('dept-legal').memberRoleIds, ['member-review'])

  const agent = (id) => snapshot.agents.find((item) => item.roleId === id)
  assert.equal(agent('member-text').status, 'running')
  assert.equal(agent('member-visual').status, 'blocked')
  assert.equal(agent('member-review').status, 'queued')
  assert.equal(agent('member-biz').status, 'done')
  assert.equal(agent('member-video').status, 'idle')
  assert.equal(agent('member-video').currentAction, '待命中')

  assert.equal(snapshot.reviews.length, 1)
  assert.equal(snapshot.reviews[0].taskId, 't-wait')
  assert.equal(snapshot.reviews[0].departmentId, 'dept-legal')
  assert.equal(snapshot.recentTasks.length, 4)
  const recent = snapshot.recentTasks.find((task) => task.id === 't-run')
  assert.equal(recent.title, '上新文案初稿')
  assert.equal(recent.statusLabel, '执行中')
  assert.equal(recent.ownerName, '文案专员')
  assert.equal(recent.revision, 2)
  assert.equal(snapshot.kpi.runningCount, 1)
  assert.equal(snapshot.kpi.completedCount, 1)
  assert.equal(snapshot.dispatcher.active, false)
  assert.equal(snapshot.advisor.active, false)
  assert.ok(snapshot.edges.every(edge => !edge.active), 'unrelated workers cannot signal management activity or a transfer')
})

test('Task Center respects board dependencies, named video writers and lead-local task IDs', () => {
  const input = {
    rootSessionId: 'new', studioDeliveries: [],
    officialMembers: [{ id: 'm', name: 'video-script-2', label: '产品海报文案', agentPreset: 'no996-text' }],
    officialTasks: [
      { id: 'task-1', subject: '定位', status: 'in_progress' },
      { id: 'task-2', subject: '脚本', status: 'pending', ready: false, blockedBy: ['task-1'], ownerId: 'm' },
    ],
    collaboration: { deliveries: [{ id: 'old-item', rootSessionId: 'old', taskId: 'task-2' }], reviews: [], events: [] },
  }
  const task = () => taskModel.buildTaskCenterData(input).rows.find(row => row.taskId === 'task-2')
  assert.equal(task().status, 'blocked')
  assert.equal(task().departmentId, 'dept-video')
  assert.equal(task().deliverables.length, 0)
  input.officialTasks[0].status = 'completed'
  input.officialTasks[1].ready = true
  assert.equal(task().status, 'pending')
  assert.equal(task().blockedReason, '')
})

test('Task Center model aggregates only real official tasks/deliveries and marks empty honestly', () => {
  const empty = taskModel.buildTaskCenterData({
    rootSessionId: 'root-1', officialTasks: [], officialMembers: [], studioDeliveries: [], collaboration: null,
  })
  assert.deepEqual(empty.rows, [])
  assert.equal(empty.summary.total, 0)
  assert.deepEqual(empty.assigneeOptions, [])

  const members = [
    { id: 'm-text', label: '文案专员', agentPreset: 'no996-text' },
    { id: 'm-visual', label: '视觉专员', agentPreset: 'no996-image' },
    { id: 'm-review', label: '审核员', agentPreset: 'no996-review' },
  ]
  const officialTasks = [
    { id: 't-done', subject: '渠道合作提案', status: 'completed', ownerId: null },
    { id: 't-unknown', subject: '未知状态任务', status: 'weird' },
    { id: 't-wait', subject: '发布前审核', status: 'waiting', ownerId: 'm-review' },
    { id: 't-run', subject: '上新文案', status: 'in_progress', ownerId: 'm-text', revision: 3, description: '撰写首发正文' },
    { id: 't-blocked', subject: '主视觉海报', status: 'blocked', ownerId: 'm-visual', blockedBy: ['t-run'], revision: 2, description: '制作主视觉海报' },
  ]
  const studioDeliveries = [
    {
      id: 'd1', pageId: 'posters', pageLabel: '模板海报', title: '春季主视觉 v2', summary: '真实海报交付',
      createdAt: 1000, status: 'unread', rootSessionId: 'root-1', memberId: 'm-visual', memberName: '视觉专员',
      taskId: 't-blocked', taskRevision: 2, actionId: 'a1', skillName: 's1', skillVersion: '1', contentHash: 'h1', seq: 1, historyId: 'hist-1',
    },
    {
      id: 'd-other-root', pageId: 'posters', pageLabel: '模板海报', title: '旧项目海报', summary: '来自另一主会话',
      createdAt: 900, status: 'viewed', rootSessionId: 'root-2', memberId: 'm-visual', memberName: '视觉专员',
      taskId: 't-run', taskRevision: 1, actionId: 'a1', skillName: 's1', skillVersion: '1', contentHash: 'h2', seq: 1, historyId: 'hist-2',
    },
  ]
  const collaboration = {
    deliveries: [
      {
        id: 'cd-run', taskId: 't-run', roleId: 'member-text', memberId: 'm-text', round: 1,
        taskRevision: 3, note: '完成首发文案', createdAt: '2026-01-01T10:00:00Z',
      },
      {
        id: 'cd-collab', taskId: 't-collab', roleId: 'member-visual', memberId: 'm-visual', round: 2,
        taskRevision: 1, note: '待复核的协作交付', createdAt: '2026-01-01T11:00:00Z',
      },
    ],
    reviews: [
      {
        id: 'rv-run', deliveryId: 'cd-run', taskId: 't-run', round: 1, decision: 'approved',
        reasons: [], reviewerMemberId: 'm-review', createdAt: '2026-01-01T10:30:00Z',
      },
    ],
    events: [],
  }
  const data = taskModel.buildTaskCenterData({
    rootSessionId: 'root-1', officialTasks, officialMembers: members,
    studioDeliveries, collaboration,
  })
  assert.deepEqual(data.rows.map((row) => row.taskId).slice(0, 3), ['t-blocked', 't-wait', 't-collab'])
  const row = (taskId) => data.rows.find((item) => item.taskId === taskId)
  const blocked = data.rows.find((item) => item.key.startsWith('official:') && item.taskId === 't-blocked')
  assert.equal(blocked.status, 'blocked')
  assert.equal(blocked.statusLabel, '阻塞')
  assert.equal(blocked.departmentId, 'dept-visual')
  assert.equal(blocked.departmentName, '视觉设计部')
  assert.equal(blocked.ownerDisplay, '视觉专员')
  assert.equal(blocked.blockedReason, '等待前置任务：上新文案')
  assert.equal(blocked.revision, 2)
  assert.equal(blocked.deliverables.length, 1)
  assert.equal(blocked.deliverables[0].title, '春季主视觉 v2')
  assert.equal(blocked.deliverables[0].historyId, 'hist-1')
  assert.equal(blocked.deliverables[0].delivery.id, 'd1')

  const running = data.rows.find((item) => item.key.startsWith('official:') && item.taskId === 't-run')
  assert.equal(running.status, 'in_progress')
  assert.equal(running.departmentName, '内容部')
  assert.equal(running.revision, 3)
  assert.equal(running.description, '撰写首发正文')
  assert.equal(running.deliverables.length, 1)
  assert.equal(running.deliverables[0].source, 'collab')
  assert.equal(running.review.state, 'approved')

  const otherRoot = data.rows.find((item) => item.source === 'studio-delivery')
  assert.ok(otherRoot, 'delivery from another root is preserved as its own row')
  assert.equal(otherRoot.rootSessionId, 'root-2')
  assert.equal(otherRoot.title, '旧项目海报')
  assert.equal(otherRoot.taskId, 't-run')
  assert.equal(otherRoot.status, 'completed')
  assert.equal(otherRoot.departmentName, '视觉设计部')

  const collab = data.rows.find((item) => item.source === 'collab-delivery')
  assert.equal(collab.taskId, 't-collab')
  assert.equal(collab.title, '协作任务 t-collab')
  assert.equal(collab.status, 'review')
  assert.equal(collab.review.state, 'pending')
  assert.equal(collab.review.round, 2)
  assert.equal(collab.deliverables[0].round, 2)

  const waiting = data.rows.find((item) => item.taskId === 't-wait')
  assert.equal(waiting.status, 'review')
  assert.equal(waiting.departmentName, '法务审核部')
  const completed = data.rows.find((item) => item.taskId === 't-done')
  assert.equal(completed.ownerDisplay, '未认领')
  assert.equal(completed.departmentName, '')
  const unknown = data.rows.find((item) => item.taskId === 't-unknown')
  assert.equal(unknown.status, 'unknown')
  assert.equal(unknown.statusLabel, '状态未知')

  assert.equal(data.summary.total, officialTasks.length + 2)
  assert.equal(data.summary.blocked, 1)
  assert.equal(data.summary.review, 2)
  assert.equal(data.summary.in_progress, 1)
  assert.equal(data.summary.completed, 2)

  const filters = (patch) => taskModel.filterTaskCenterRows(data.rows, { ...taskModel.DEFAULT_TASK_CENTER_FILTERS, ...patch })
  assert.equal(filters({ query: '发布前' }).every((item) => item.taskId === 't-wait'), true)
  assert.ok(filters({ status: 'blocked' }).some((item) => item.taskId === 't-blocked'))
  assert.ok(filters({ departmentId: 'dept-content' }).some((item) => item.taskId === 't-run'))
  assert.ok(filters({ departmentId: 'unassigned' }).some((item) => item.taskId === 't-done'))
  assert.equal(filters({ assignee: 'id:m-review' }).some((item) => item.taskId === 't-wait'), true)
  assert.ok(data.assigneeOptions.some((option) => option.value === 'unclaimed' && option.label === '未认领'))
  assert.deepEqual(row('t-collab').key, 'collab:t-collab')
})

test('bridge requests are one-shot in-memory hand-offs (no storage or fake send)', () => {
  assert.equal(taskBridge.peekTaskCenterViewRequest(), null)
  taskBridge.requestTaskCenterView({ status: 'review', taskId: 't-1' })
  assert.deepEqual(taskBridge.peekTaskCenterViewRequest(), { status: 'review', taskId: 't-1' })
  let notified = 0
  const off = taskBridge.subscribeTaskCenterViewRequests(() => { notified += 1 })
  taskBridge.requestTaskCenterView({ status: 'blocked' })
  assert.equal(notified, 1)
  assert.deepEqual(taskBridge.consumeTaskCenterViewRequest(), { status: 'blocked' })
  assert.equal(taskBridge.consumeTaskCenterViewRequest(), null)
  off()

  assert.equal(stage3Requests.consumeStage3DispatchRequest(), false)
  let dispatchNotified = 0
  const offDispatch = stage3Requests.subscribeStage3DispatchRequests(() => { dispatchNotified += 1 })
  stage3Requests.requestStage3Dispatch()
  assert.equal(dispatchNotified, 1)
  assert.equal(stage3Requests.consumeStage3DispatchRequest(), true)
  assert.equal(stage3Requests.consumeStage3DispatchRequest(), false)
  offDispatch()
})

test('dispatchTeamBatch confirms only the exact preview and rejects incomplete or mismatched receipts', async t => {
  const { dispatchTeamBatch } = await loadModule(`${STAGE3}/api.ts`)
  const { compileTeamDispatchInstruction } = await loadModule(`${STAGE3}/dispatchInstruction.ts`)
  const leadSessionId = 'root-live'
  const planDigest = 'b'.repeat(64)
  const calls = []
  let amendReceipt = () => {}
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body)
    calls.push({ url, method: init.method, body })
    if (url === '/local/v1/stage3/batch/preview') return Response.json({ ok: true, data: { valid: true, planDigest, issues: [] } })
    const data = {
      status: 'accepted', rootSessionId: body.leadSessionId, planDigest: body.planDigest, clientMutationId: body.clientMutationId,
      rows: body.rows.map(({ rowId, actionId }, index) => ({ rowId, actionId, memberId: `child-${rowId}-${index}`, taskId: `task-${index + 1}` })),
    }
    amendReceipt(data)
    return Response.json({ ok: true, data })
  })
  await assert.rejects(dispatchTeamBatch(leadSessionId, 'quick', '文'.repeat(6001)), /6000/)
  assert.deepEqual(calls, [], 'oversized instructions must not be silently truncated by the template')
  for (const architecture of ['quick', 'parallel', 'delivery']) {
    const instruction = compileTeamDispatchInstruction({ architecture, instruction: '为通勤杯写 3 条小红书标题，每条不超过 20 字' })
    const rows = buildStudioBatchTemplate(architecture, {
      topic: instruction, draftText: instruction,
      criteria: '核对表达是否清楚、是否夸大事实；只给出审核意见，不改写原文。',
    })
    const result = await dispatchTeamBatch(leadSessionId, architecture, instruction)
    const clientMutationId = calls[1]?.body.clientMutationId
    assert.match(clientMutationId, /\S/)
    assert.deepEqual(calls.splice(0), [
      { url: '/local/v1/stage3/batch/preview', method: 'POST', body: { rows, leadSessionId } },
      { url: '/local/v1/stage3/batch/confirm', method: 'POST', body: { rows, leadSessionId, planDigest, clientMutationId } },
    ])
    assert.deepEqual(result, { sessionId: leadSessionId, taskIds: rows.map((_, index) => `task-${index + 1}`) })
  }
  for (amendReceipt of [
    data => { data.rootSessionId = 'other-lead' }, data => { data.status = 'ambiguous' },
    data => { data.planDigest = 'other-plan' }, data => { data.clientMutationId = 'other-request' },
    data => { data.rows.pop() }, data => { data.rows[0].actionId = 'wrong-action' },
    data => { data.rows[0].memberId = leadSessionId }, data => { data.rows[0].taskId = data.rows[1].taskId },
  ]) {
    await assert.rejects(dispatchTeamBatch(leadSessionId, 'parallel', '写两条标题'), /派工回执不完整/)
    assert.equal(calls.splice(0).length, 2, 'ambiguous receipts must not trigger retries')
  }
})

test('Task Center view SSR keeps empty state, filters, read-only detail and source/delivery hooks', () => {
  const emptyData = { rows: [], summary: { total: 0, pending: 0, in_progress: 0, review: 0, completed: 0, blocked: 0, unknown: 0 }, assigneeOptions: [] }
  const baseProps = {
    data: emptyData, filters: taskModel.DEFAULT_TASK_CENTER_FILTERS, selectedKey: '', loading: false,
    error: null, rootSessionId: 'root-1', projectionEnabled: true,
    onFiltersChange: noop, onSelectTask: noop, onRefresh: noop, onOpenWorkbench: noop,
    onOpenSession: noop, onOpenDelivery: noop, onAdvancedDispatch: noop, onClearFilters: noop,
  }
  const empty = html(taskView.TaskCenterView, baseProps)
  for (const marker of [
    'data-no996-task-center=""', 'data-no996-task-state="ready"', 'data-task-center-header=""',
    'data-task-open-home=""', 'data-task-advanced-dispatch=""', 'data-task-refresh=""',
    'data-task-search=""', 'data-task-filter-status=""', 'data-task-filter-department=""', 'data-task-filter-assignee=""',
    'data-task-empty="source"', '暂无任务', '去总控台布置任务',
  ]) assert.ok(empty.includes(marker), `task center empty SSR missing ${marker}`)
  assert.equal(empty.includes('data-task-row='), false)
  assert.equal(empty.includes('data-task-detail='), false)

  const members = [
    { id: 'm-review', label: '审核员', agentPreset: 'no996-review' },
    { id: 'm-visual', label: '视觉专员', agentPreset: 'no996-image' },
    { id: 'm-text', label: '文案专员', agentPreset: 'no996-text' },
  ]
  const data = taskModel.buildTaskCenterData({
    rootSessionId: 'root-1',
    officialMembers: members,
    officialTasks: [
      { id: 't-wait', subject: '发布前审核', status: 'waiting', ownerId: 'm-review', description: '核对禁用词' },
      { id: 't-run', subject: '上新文案', status: 'in_progress', ownerId: 'm-text' },
      { id: 't-blocked', subject: '主视觉海报', status: 'blocked', ownerId: 'm-visual', blockedBy: ['t-run'] },
    ],
    studioDeliveries: [{
      id: 'd1', pageId: 'posters', pageLabel: '模板海报', title: '春季主视觉 v2', summary: '真实海报交付',
      createdAt: 1000, status: 'unread', rootSessionId: 'root-1', memberId: 'm-visual', memberName: '视觉专员',
      taskId: 't-blocked', taskRevision: 2, actionId: 'a1', skillName: 's1', skillVersion: '1', contentHash: 'h1', seq: 1, historyId: 'hist-1',
    }],
    collaboration: null,
  })
  const view = html(taskView.TaskCenterView, {
    ...baseProps, data,
    filters: { ...taskModel.DEFAULT_TASK_CENTER_FILTERS, status: 'blocked' },
    selectedKey: data.rows.find((item) => item.taskId === 't-blocked').key,
  })
  assert.ok(view.includes('data-task-row="official:root-1:t-blocked"'))
  assert.equal(view.includes('data-task-row="official:root-1:t-run"'), false)
  assert.ok(view.includes('data-task-detail="official:root-1:t-blocked"'))
  assert.ok(view.includes('data-task-blocked-reason=""'))
  assert.ok(view.includes('等待前置任务：上新文案'))
  assert.ok(view.includes('data-task-open-delivery="d1"'))
  assert.ok(view.includes('打开成果'))
  assert.ok(view.includes('春季主视觉 v2'))
  assert.ok(view.includes('data-task-open-session="root-1"'))
  assert.ok(view.includes('打开来源会话'))
  assert.ok(view.includes('负责人'))
  assert.ok(view.includes('视觉专员'))
  assert.ok(view.includes('视觉设计部'))
  assert.ok(view.includes('任务处于阻塞') === false)
  assert.equal(view.includes('审批通过'), false)
  assert.equal(view.includes('点击通过'), false)

  const reviewView = html(taskView.TaskCenterView, {
    ...baseProps, data,
    filters: { ...taskModel.DEFAULT_TASK_CENTER_FILTERS, status: 'review' },
    selectedKey: data.rows.find((item) => item.taskId === 't-wait').key,
  })
  assert.ok(reviewView.includes('待审阅'))
  assert.ok(reviewView.includes('此处只读展示真实待审状态'))
  assert.equal(reviewView.includes('data-task-deliverable='), false)
  assert.ok(reviewView.includes('暂无真实交付记录'))

  const loadingView = html(taskView.TaskCenterView, { ...baseProps, loading: true })
  assert.ok(loadingView.includes('data-task-loading=""'))
  assert.ok(loadingView.includes('正在读取官方任务与真实交付'))
  const errorView = html(taskView.TaskCenterView, { ...baseProps, error: '投影读取失败' })
  assert.ok(errorView.includes('data-task-error=""'))
  assert.ok(errorView.includes('投影读取失败'))
  assert.ok(errorView.includes('重试'))
})

test('Task Center page SSR, sidebar entry and source wiring are present without second sender', () => {
  const page = html(taskPage.TaskCenterPage, { spaceId: 'space-a', openWorkbench: noop, openConversation: noop })
  assert.ok(page.includes('data-no996-task-center=""'))
  assert.ok(page.includes('任务中心'))
  assert.ok(page.includes('去总控台布置任务'))

  const entry = nav.navEntryById('no996.tasks')
  assert.ok(entry)
  assert.equal(entry.label, '任务中心')
  assert.equal(entry.icon, 'tasks')
  const ordered = nav.defaultNavPrefs().orderedIds
  assert.equal(ordered[0], 'no996.workbench')
  assert.equal(ordered[1], 'no996.tasks')
  assert.equal(ordered[2], 'no996.agents')
  assert.ok(nav.visibleNavIds(nav.defaultNavPrefs()).includes('no996.tasks'))

  const indexSource = read('plugins/workbench-brand/src/client/index.tsx')
  for (const marker of [
    "import { UiModeControl } from './shell/UiModeControl.tsx'",
    "import uiModeControlCss from './shell/ui-mode-control.css'",
    "import { TaskCenterPage } from './stage3/taskCenter/TaskCenterPage.tsx'",
    "key: 'no996.tasks'",
    "name: 'sidebar.footer.action'",
    "id: 'no996-ui-mode'",
    "order: 10",
    '${uiModeControlCss}',
    "tasks: ({ size = 18 }) => <ListTodo",
  ]) assert.ok(indexSource.includes(marker), `index.tsx missing ${marker}`)
  const topBarSource = read(`${STAGE3}/home/TopBar.tsx`)
  assert.equal(topBarSource.includes('<textarea'), false)
  assert.equal(topBarSource.includes('NativeComposer'), false)
  const taskCenterSource = read(`${STAGE3}/taskCenter/TaskCenterPage.tsx`) + read(`${STAGE3}/taskCenter/TaskCenterView.tsx`)
  assert.equal(taskCenterSource.includes('initializeTeam'), false, 'Task Center never dispatches tasks')
  assert.equal(taskCenterSource.includes('startTeamRoot'), false)
  assert.equal(taskCenterSource.includes('submitDispatch'), false)
  assert.doesNotMatch(taskCenterSource, /stage3\/(?:initialize|batch\/(?:preview|confirm))|buildStudioBatchTemplate|dispatchTeamBatch|(?:preview|confirm)StudioBatch/,
    'Task Center hands off to Stage3Home and never previews or confirms a batch directly')
  assert.ok(taskCenterSource.includes('requestStage3Dispatch'))
  assert.ok(read(`${STAGE3}/Stage3Home.tsx`).includes('openPanel?.(\'no996.tasks\')'))
})
