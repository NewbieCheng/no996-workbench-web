import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ROLE_TEMPLATES,
  activityStatusLabel,
  activityTimeLabel,
  activityTitle,
  appendDraft,
  assignSeats,
  attemptConfirmedBySnapshot,
  buildGroupFeed,
  buildMemberTree,
  buildTaskGraph,
  countTeam,
  firstTaskInStatus,
  formatClock,
  groupTasks,
  isUncertainTeamFailure,
  memberContactDraft,
  memberOutcomeLabel,
  memberStatusLabel,
  reuseAttemptRequestId,
  successorTasks,
  taskDraft,
  taskReadiness,
  taskStatusLabel,
  tasksForMember,
  teamErrorText,
  teamSourceBadge,
  templateDraft,
  turnOutcomeLabel,
} from '../../../src/features/mission/mission-model.ts'

const UUID_A = '11111111-1111-4111-8111-111111111111'
const UUID_B = '22222222-2222-4222-8222-222222222222'
const UUID_R1 = '33333333-3333-4333-8333-333333333333'
const UUID_R2 = '44444444-4444-4444-8444-444444444444'

function member(overrides = {}) {
  return {
    memberRef: 's-aaaaaaaaaaaa',
    parentRef: null,
    displayName: '成员甲',
    roleLabel: '写作',
    sessionKind: 'subagent',
    status: 'idle',
    taskRefs: [],
    source: 'native',
    ...overrides,
  }
}

function task(ref, overrides = {}) {
  return {
    taskRef: ref,
    subject: `任务 ${ref}`,
    description: '',
    status: 'pending',
    blockedBy: [],
    ready: true,
    writeScopes: [],
    revision: 1,
    source: 'native',
    ...overrides,
  }
}

function message(ref, overrides = {}) {
  return {
    messageRef: ref,
    roomId: 'local',
    kind: 'note',
    actor: 'user',
    actorRef: 'u-aaaaaaaaaaaa',
    text: '留个言',
    requestId: UUID_A,
    createdAt: 1700000000000,
    ...overrides,
  }
}

function snapshot(overrides = {}) {
  return {
    schemaVersion: 1,
    generatedAt: 1700000000000,
    native: { observed: true, rootRef: 's-000000000000' },
    scope: { conversationId: UUID_A, rootRef: 's-000000000000', projectRef: null },
    mode: { enabled: true, status: 'on' },
    capabilities: {
      observeTree: true,
      readBoard: true,
      readActivity: true,
      sendToLead: true,
      setMode: false,
      note: true,
    },
    members: [],
    tasks: [],
    activities: [],
    messages: [],
    room: { id: 'local', title: '项目工作群' },
    failure: null,
    ...overrides,
  }
}

test('来源 Badge：原生观察 / 尚未观察 / 失败', () => {
  assert.equal(teamSourceBadge(null, null).tone, 'unobserved')
  assert.equal(teamSourceBadge(null, null).label, '尚未观察')
  assert.equal(teamSourceBadge(snapshot({ native: { observed: false, rootRef: null } }), null).label, '尚未观察')
  assert.equal(teamSourceBadge(snapshot(), null).label, '原生观察')
  assert.equal(teamSourceBadge(snapshot(), '读取失败').label, '失败')
  assert.equal(teamSourceBadge(snapshot({ failure: 'TEAM_BRIDGE_DOWN' }), null).tone, 'failed')
})

test('计数口径：根单列、运行中只数子成员、已删除不计入任务分母', () => {
  const members = [
    member({ memberRef: 's-000000000000', sessionKind: 'root', status: 'running' }),
    member({ memberRef: 's-aaaaaaaaaaaa', status: 'running' }),
    member({ memberRef: 's-bbbbbbbbbbbb', status: 'idle' }),
  ]
  const tasks = [
    task('t-000000000001', { ready: true }),
    task('t-000000000002', { ready: false }),
    task('t-000000000003', { status: 'in_progress', ready: false }),
    task('t-000000000004', { status: 'completed', ready: false }),
    task('t-000000000005', { status: 'deleted', ready: false }),
  ]
  const counts = countTeam(snapshot({ members, tasks }))
  assert.equal(counts.members, 3)
  assert.equal(counts.roots, 1)
  assert.equal(counts.subagents, 2)
  assert.equal(counts.runningSubagents, 1)
  assert.equal(counts.tasks, 4)
  assert.equal(counts.pending, 2)
  assert.equal(counts.ready, 1)
  assert.equal(counts.blocked, 1)
  assert.equal(counts.inProgress, 1)
  assert.equal(counts.completed, 1)
  assert.equal(counts.deleted, 1)
  assert.equal(countTeam(null).tasks, 0)
})

test('任务板分组与就绪状态', () => {
  const tasks = [
    task('t-000000000001', { ready: true }),
    task('t-000000000002', { ready: false }),
    task('t-000000000003', { status: 'in_progress' }),
    task('t-000000000004', { status: 'completed' }),
    task('t-000000000005', { status: 'deleted' }),
  ]
  const groups = groupTasks(tasks)
  assert.deepEqual(groups.pendingReady.map((t) => t.taskRef), ['t-000000000001'])
  assert.deepEqual(groups.pendingBlocked.map((t) => t.taskRef), ['t-000000000002'])
  assert.deepEqual(groups.inProgress.map((t) => t.taskRef), ['t-000000000003'])
  assert.deepEqual(groups.completed.map((t) => t.taskRef), ['t-000000000004'])
  assert.deepEqual(groups.deleted.map((t) => t.taskRef), ['t-000000000005'])
  assert.equal(groups.all.length, 4)
  assert.equal(firstTaskInStatus(tasks, 'in_progress').taskRef, 't-000000000003')
  assert.equal(firstTaskInStatus(tasks, 'pending').taskRef, 't-000000000001')
  assert.equal(firstTaskInStatus([], 'completed'), null)
})

test('任务就绪：可领取 / 受阻 / 依赖不可见 / 进行中 / 已完成 / 已删除', () => {
  const dep = task('t-000000000001', { status: 'completed' })
  const byRef = new Map([['t-000000000001', dep], ['t-000000000002', task('t-000000000002', { blockedBy: ['t-000000000001'], ready: false })]])
  assert.equal(taskReadiness(task('t-000000000003', { ready: true }), byRef).code, 'ready')
  assert.equal(taskReadiness(task('t-000000000004', { ready: false }), byRef).code, 'blocked')
  assert.equal(taskReadiness(task('t-000000000002', { blockedBy: ['t-000000000001'], ready: false }), byRef).code, 'blocked')
  assert.equal(taskReadiness(task('t-000000000005', { blockedBy: ['t-ffffffffffff'] }), byRef).code, 'unknown-dep')
  assert.equal(taskReadiness(task('t-000000000006', { status: 'in_progress' }), byRef).code, 'in-progress')
  assert.equal(taskReadiness(task('t-000000000007', { status: 'completed' }), byRef).code, 'completed')
  assert.equal(taskReadiness(task('t-000000000008', { status: 'deleted' }), byRef).code, 'deleted')
})

test('任务 DAG：按前置稳定拓扑分层、保留同层顺序、未知依赖单列', () => {
  const list = [
    task('t-000000000002', { subject: 'B', blockedBy: ['t-000000000001'] }),
    task('t-000000000001', { subject: 'A' }),
    task('t-000000000004', { subject: 'D', blockedBy: ['t-000000000002', 't-000000000001'] }),
    task('t-000000000003', { subject: 'C', blockedBy: ['t-000000000001', 't-ffffffffffff'] }),
  ]
  const before = JSON.stringify(list)
  const graph = buildTaskGraph(list)
  assert.equal(graph.hasCycle, false)
  assert.deepEqual(
    graph.levels.map((layer) => layer.map((item) => item.subject)),
    [['A'], ['B', 'C'], ['D']],
  )
  assert.deepEqual(graph.unknownDependencyRefs, { 't-000000000003': ['t-ffffffffffff'] })
  assert.equal(graph.edges.length, 4)
  assert.deepEqual(
    graph.edges.map((edge) => `${edge.from}>${edge.to}`).sort(),
    ['t-000000000001>t-000000000002', 't-000000000001>t-000000000003', 't-000000000001>t-000000000004', 't-000000000002>t-000000000004'],
  )
  assert.equal(JSON.stringify(list), before, '不改原始任务数据')
  assert.equal(graph.byRef.size, 4)
})

test('任务 DAG：非法环退化为平铺列表，已删除任务不参与分层', () => {
  const cyclic = [
    task('t-000000000001', { subject: 'A', blockedBy: ['t-000000000002'] }),
    task('t-000000000002', { subject: 'B', blockedBy: ['t-000000000001'] }),
    task('t-000000000003', { subject: 'C', status: 'deleted' }),
  ]
  const graph = buildTaskGraph(cyclic)
  assert.equal(graph.hasCycle, true)
  assert.equal(graph.levels.length, 1)
  assert.deepEqual(graph.levels[0].map((item) => item.subject), ['A', 'B'])
  const empty = buildTaskGraph([])
  assert.deepEqual(empty.levels, [])
  assert.equal(empty.hasCycle, false)
})

test('成员树：根优先、子成员带深度，父不可见成孤儿且环不会无限递归', () => {
  const members = [
    member({ memberRef: 's-bbbbbbbbbbbb', parentRef: 's-aaaaaaaaaaaa', displayName: '孙', status: 'idle' }),
    member({ memberRef: 's-aaaaaaaaaaaa', parentRef: 's-000000000000', displayName: '子', status: 'running' }),
    member({ memberRef: 's-000000000000', sessionKind: 'root', displayName: '根', status: 'idle' }),
    member({ memberRef: 's-cccccccccccc', parentRef: 's-ffffffffffff', displayName: '孤儿', status: 'unknown' }),
    member({ memberRef: 's-dddddddddddd', parentRef: 's-eeeeeeeeeeee', displayName: '环一', status: 'idle' }),
    member({ memberRef: 's-eeeeeeeeeeee', parentRef: 's-dddddddddddd', displayName: '环二', status: 'idle' }),
  ]
  const tree = buildMemberTree(members)
  assert.equal(tree.length, members.length, '每个成员恰好出现一次')
  assert.equal(new Set(tree.map((node) => node.member.memberRef)).size, members.length)
  const root = tree.find((node) => node.member.displayName === '根')
  const child = tree.find((node) => node.member.displayName === '子')
  const grandchild = tree.find((node) => node.member.displayName === '孙')
  assert.equal(root.depth, 0)
  assert.equal(root.parent, null)
  assert.equal(child.depth, 1)
  assert.equal(child.parent.memberRef, 's-000000000000')
  assert.equal(grandchild.depth, 2)
  assert.equal(tree[0].member.displayName, '根', '根优先')
  const orphan = tree.find((node) => node.member.displayName === '孤儿')
  assert.equal(orphan.depth, 0)
  assert.equal(orphan.orphan, true)
  const cycleA = tree.find((node) => node.member.displayName === '环一')
  const cycleB = tree.find((node) => node.member.displayName === '环二')
  assert.ok(cycleA && cycleB)
})

test('成员任务：union(member.taskRefs, ownerRef) 且排除已删除', () => {
  const m = member({ memberRef: 's-aaaaaaaaaaaa', taskRefs: ['t-000000000001', 't-000000000003'] })
  const tasks = [
    task('t-000000000001', { ownerRef: 's-bbbbbbbbbbbb' }),
    task('t-000000000002', { ownerRef: 's-aaaaaaaaaaaa', blockedBy: ['t-000000000001'] }),
    task('t-000000000003', { status: 'deleted' }),
    task('t-000000000004', { ownerRef: 's-bbbbbbbbbbbb' }),
  ]
  assert.deepEqual(tasksForMember(m, tasks).map((t) => t.taskRef), ['t-000000000001', 't-000000000002'])
  assert.deepEqual(successorTasks('t-000000000001', tasks).map((t) => t.taskRef), ['t-000000000002'])
})

test('工作群消息：快照有消息只用快照；否则只读合并同一会话投影；不重复', () => {
  const roomMessage = message('m-aaaaaaaaaaaa', { kind: 'user', text: '帮我安排上新' })
  const snapWithMessage = snapshot({ messages: [roomMessage, message('m-bbbbbbbbbbbb', { roomId: 'other', text: '别的群' })] })
  const projection = { conversationId: UUID_A, messages: [{ role: 'user', text: '帮我安排上新' }, { role: 'assistant', text: '好的' }] }
  const feed1 = buildGroupFeed(snapWithMessage, UUID_A, projection)
  assert.equal(feed1.mode, 'snapshot')
  assert.equal(feed1.items.length, 1)
  assert.equal(feed1.items[0].text, '帮我安排上新')
  assert.equal(feed1.items[0].kind, 'user')
  assert.equal(feed1.items[0].label, '本人 · 发给总管')
  assert.ok(!JSON.stringify(feed1).includes('好的'), '快照有消息时不再展示投影，避免重复')

  const snapEmpty = snapshot({ messages: [] })
  const feed2 = buildGroupFeed(snapEmpty, UUID_A, projection)
  assert.equal(feed2.mode, 'projection')
  assert.deepEqual(feed2.items.map((item) => item.kind), ['user', 'assistant'])
  assert.ok(feed2.items.every((item) => item.label.includes('来自右侧当前会话')))
  assert.equal(feed2.items[1].kind, 'assistant')
  assert.ok(!feed2.items.some((item) => item.label.includes('群成员')))

  const feedWrongConversation = buildGroupFeed(snapEmpty, UUID_B, projection)
  assert.equal(feedWrongConversation.mode, 'empty')
  assert.equal(feedWrongConversation.items.length, 0)

  const feedNoConversation = buildGroupFeed(snapEmpty, null, { conversationId: null, messages: projection.messages })
  assert.equal(feedNoConversation.mode, 'empty')

  const mismatchedScope = snapshot({ scope: { conversationId: UUID_B, rootRef: null, projectRef: null }, messages: [] })
  assert.equal(buildGroupFeed(mismatchedScope, UUID_A, projection).mode, 'empty')
  const noteFeed = buildGroupFeed(snapshot({ messages: [message('m-cccccccccccc', { kind: 'note' })] }), UUID_A, projection)
  assert.equal(noteFeed.items[0].label, '本人 · 留言')
})

test('幂等重试：相同会话+相同文本复用 requestId；内容或会话变化换新号', () => {
  const attempt = { requestId: UUID_A, text: '安排上新', conversationId: UUID_R1 }
  assert.equal(reuseAttemptRequestId(attempt, '安排上新', UUID_R1), UUID_A)
  assert.equal(reuseAttemptRequestId(attempt, '安排上新 ', UUID_R1), null)
  assert.equal(reuseAttemptRequestId(attempt, '安排上新', UUID_R2), null)
  assert.equal(reuseAttemptRequestId(null, '安排上新', UUID_R1), null)
})

test('未知结果判定：transport/5xx/超时/OUTCOME_UNKNOWN 存疑；确定 4xx 不算未知', () => {
  assert.equal(isUncertainTeamFailure({ kind: 'transport', status: 0 }), true)
  assert.equal(isUncertainTeamFailure({ kind: 'invalid-response', status: 200 }), true)
  assert.equal(isUncertainTeamFailure({ kind: 'http', status: 500, failure: { code: 'INTERNAL_ERROR' } }), true)
  assert.equal(isUncertainTeamFailure({ kind: 'http', status: 409, failure: { code: 'OUTCOME_UNKNOWN' } }), true)
  assert.equal(isUncertainTeamFailure({ kind: 'http', status: 408 }), true)
  assert.equal(isUncertainTeamFailure(null), true)
  assert.equal(isUncertainTeamFailure({ kind: 'http', status: 400, failure: { code: 'INVALID_INPUT' } }), false)
  assert.equal(isUncertainTeamFailure({ kind: 'http', status: 409, failure: { code: 'REQUEST_CONFLICT' } }), false)
  assert.equal(isUncertainTeamFailure({ kind: 'http', status: 403, failure: { code: 'FORBIDDEN' } }), false)
  assert.equal(isUncertainTeamFailure({ uncertain: true, status: 400 }), true)
})

test('未知结果对账：后续快照出现相同 requestId 才视为确认', () => {
  const attempt = { requestId: UUID_A, text: '安排上新', conversationId: UUID_A }
  const snapEmpty = snapshot({ messages: [] })
  assert.equal(attemptConfirmedBySnapshot(snapEmpty, attempt, UUID_A), false)
  const snapConfirmed = snapshot({ messages: [message('m-aaaaaaaaaaaa', { requestId: UUID_A })] })
  assert.equal(attemptConfirmedBySnapshot(snapConfirmed, attempt, UUID_A), true)
  assert.equal(attemptConfirmedBySnapshot(snapConfirmed, attempt, UUID_B), false)
  assert.equal(attemptConfirmedBySnapshot(snapConfirmed, null, UUID_A), false)
})

test('活动展示：只显示工具名/状态/脱敏结果，不显示参数', () => {
  const tool = {
    activityRef: 'a-aaaaaaaaaaaa',
    kind: 'tool',
    actorRef: 's-aaaaaaaaaaaa',
    actorKind: 'subagent',
    status: 'done',
    toolName: 'team_task_create',
    occurredAt: 1700000000000,
    timeKnown: true,
    observedAt: 1700000000500,
  }
  assert.equal(activityTitle(tool), '工具 · team_task_create')
  assert.equal(activityStatusLabel(tool), '完成')
  assert.equal(activityTitle({ ...tool, toolName: undefined }), '工具调用')
  const turn = { ...tool, kind: 'turn', toolName: undefined, turn: 2, status: 'ended', turnOutcome: 'blocked' }
  assert.equal(activityTitle(turn), '回合 #2')
  assert.equal(activityStatusLabel(turn), '被阻塞')
  assert.equal(turnOutcomeLabel('completed'), '完成')
  assert.equal(turnOutcomeLabel('max-tokens'), '达到输出上限')
  assert.equal(turnOutcomeLabel('interrupted'), '被中断')
  const unknownTime = { ...tool, timeKnown: false, observedAt: 1700000000500 }
  assert.match(activityTimeLabel(unknownTime), /观察时间/)
  assert.equal(activityTimeLabel(tool), formatClock(1700000000000))
  assert.equal(formatClock(null), '时间未知')
  assert.equal(formatClock(Number.NaN), '时间未知')
  assert.equal(teamErrorText({ failure: { message: '本地访问授权无效' } }, '默认'), '本地访问授权无效')
  assert.equal(teamErrorText(new Error('raw secret'), '默认'), '默认')
})

test('岗位模板：本地静态清单，不带运行状态、不创建成员', () => {
  assert.equal(ROLE_TEMPLATES.length, 7)
  assert.equal(new Set(ROLE_TEMPLATES.map((item) => item.key)).size, 7)
  const titles = ROLE_TEMPLATES.map((item) => item.title).join('/')
  for (const expected of ['总管', '写作', '审核', '产品策划', '视觉设计', '电商转化', '私域销售']) {
    assert.ok(titles.includes(expected), `应包含岗位 ${expected}`)
  }
  for (const item of ROLE_TEMPLATES) {
    assert.deepEqual(Object.keys(item).sort(), ['duty', 'handoff', 'inputs', 'key', 'title'])
    assert.ok(!('status' in item), '模板没有运行状态')
    assert.ok(!('memberRef' in item), '模板不是成员')
    const draft = templateDraft(item)
    assert.match(draft, /本地草稿/)
    assert.match(draft, /未发送、未创建成员/)
    assert.ok(draft.includes(item.duty))
  }
})

test('任务安排/联系成员草稿：只预填不发送，追加不覆盖已有草稿', () => {
  const tasks = [
    task('t-000000000001', { subject: '策划', status: 'completed', ready: false }),
    task('t-000000000002', {
      subject: '写作',
      description: '只改第二条',
      status: 'pending',
      blockedBy: ['t-000000000001', 't-ffffffffffff'],
      ready: false,
      revision: 3,
      writeScopes: ['content/moments.md'],
    }),
  ]
  const byRef = new Map(tasks.map((item) => [item.taskRef, item]))
  const draft = taskDraft(tasks[1], { ownerName: '阿言', tasksByRef: byRef, members: [] })
  assert.ok(draft.includes('写作'))
  assert.ok(draft.includes('只改第二条'))
  assert.ok(draft.includes('策划（已完成）'))
  assert.ok(draft.includes('依赖不可见'))
  assert.ok(draft.includes('content/moments.md'))
  assert.ok(draft.includes('未发送、未创建成员'))
  assert.ok(!draft.includes('已发送给你'))
  const unowned = taskDraft(task('t-000000000003', { subject: '无主任务' }), { ownerName: null, tasksByRef: byRef, members: [] })
  assert.match(unowned, /待定（未指派）/)
  assert.match(unowned, /写入范围：未声明/)

  const contact = memberContactDraft(member({ displayName: '青禾', roleLabel: '视觉设计' }))
  assert.ok(contact.includes('青禾') && contact.includes('视觉设计') && contact.includes('未发送'))

  assert.equal(appendDraft('', '任务A'), '任务A')
  assert.equal(appendDraft('已有内容\n', '任务A'), '已有内容\n\n任务A')
  assert.equal(appendDraft('   ', '任务A'), '任务A')
})

test('3D 工位：根在后方中央，子成员数量与成员一致且座位稳定唯一', () => {
  const root = member({ memberRef: 's-000000000000', sessionKind: 'root', displayName: '根' })
  const subs = Array.from({ length: 9 }, (_, index) =>
    member({ memberRef: `s-${String(index + 1).padStart(12, '0')}`, displayName: `子${index}`, status: 'idle' }),
  )
  const seats = assignSeats([...subs, root])
  assert.equal(seats.length, 10, '每个真实成员恰好一个工位，不增不减')
  assert.equal(new Set(seats.map((seat) => seat.memberRef)).size, 10)
  assert.equal(new Set(seats.map((seat) => `${seat.x},${seat.z}`)).size, 10)
  const rootSeat = seats.find((seat) => seat.memberRef === root.memberRef)
  assert.equal(rootSeat.isRoot, true)
  assert.equal(rootSeat.x, 0)
  assert.ok(rootSeat.z < 0, '根在后方')
  const reversed = assignSeats([root, ...subs.slice().reverse()])
  assert.deepEqual(
    reversed.map((seat) => `${seat.memberRef}:${seat.x}:${seat.z}`).sort(),
    seats.map((seat) => `${seat.memberRef}:${seat.x}:${seat.z}`).sort(),
    '输入顺序变化不改变工位映射',
  )
  assert.deepEqual(assignSeats([]), [])
  assert.equal(assignSeats([root]).length, 1, '没有子成员时不生成任何幽灵工位')
})

test('状态文案与成员结果文案', () => {
  assert.equal(memberStatusLabel('running'), '运行中')
  assert.equal(memberStatusLabel('idle'), '空闲')
  assert.equal(memberStatusLabel('finished'), '已结束')
  assert.equal(memberStatusLabel('error'), '出错')
  assert.equal(memberStatusLabel('stopped'), '已停止')
  assert.equal(memberStatusLabel('unknown'), '状态未知')
  assert.equal(memberOutcomeLabel('ok'), '上次结果正常')
  assert.equal(memberOutcomeLabel('error'), '上次结果出错')
  assert.equal(memberOutcomeLabel(undefined), null)
  assert.equal(taskStatusLabel('pending'), '待办')
  assert.equal(taskStatusLabel('in_progress'), '进行中')
  assert.equal(taskStatusLabel('completed'), '已完成')
  assert.equal(taskStatusLabel('deleted'), '已删除')
})
