import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyDemoDirective,
  createDemoState,
  decideDemoReview,
  projectDemoSnapshot,
  stepDemoBackward,
  stepDemoForward,
  validateScenarioJson,
} from '../../../plugins/workbench-brand/src/client/stage3/orchestration/demoEngine.ts'
import { DEMO_SCENARIO_CAMPAIGN } from '../../../plugins/workbench-brand/src/client/stage3/orchestration/demoScenarios.ts'
import { buildLiveOrchestrationSnapshot } from '../../../plugins/workbench-brand/src/client/stage3/orchestration/liveAdapter.ts'
import { leadLedger } from '../../../plugins/workbench-brand/src/client/stage3/orchestration/leadLedger.ts'

test('live command and department cards require real members and follow their own tasks only', () => {
  const members = [
    ['advisor', 'no996-advisor'], ['dispatcher', 'no996-dispatcher'],
    ['business', 'no996-business'], ['content', 'no996-text'], ['visual', 'no996-image'],
    ['video-script-2', 'no996-text'], ['product-ops', 'no996-product-ops'], ['legal', 'no996-review'],
  ]
  const input = {
    template: null, rootSessionId: 'root', architectureName: '协作', runningSessionIds: ['unrelated'],
    roles: [...members.map(([id]) => ({ id: `role-${id}`, name: '海报文案', duty: '视频素材' })),
      { id: 'preview', name: '预览', presetId: 'no996-image' }],
    boundMembers: Object.fromEntries(members.map(([name, agentPreset]) => [`role-${name}`, { id: `session-${name}`, name, agentPreset }])),
    tasks: [
      { id: '1', ownerId: 'session-dispatcher', status: 'in_progress', subject: '拆解目标' },
      { id: '2', ownerId: 'session-dispatcher', status: 'in_progress' },
      { id: '3', ownerId: 'session-legal', status: 'pending', blockedBy: ['1'], ready: false },
      { id: '4', ownerId: 'session-visual', status: 'completed' },
    ],
  }
  const snap = buildLiveOrchestrationSnapshot(input)
  assert.equal(snap.kpi.rolesCount, 8)
  assert.equal(snap.kpi.runningCount, 2)
  assert.equal(snap.kpi.pendingReviews, 0)
  assert.deepEqual(snap.departments.map(dept => dept.memberRoleIds), members.slice(2).map(([name]) => [`role-${name}`]))
  assert.equal(snap.advisor.roleId, 'role-advisor')
  assert.equal(snap.advisor.active, false)
  assert.equal(snap.dispatcher.roleId, 'role-dispatcher')
  assert.equal(snap.dispatcher.active, true)
  assert.match(snap.dispatcher.statusText, /拆解目标/)
  assert.equal(snap.agents.find(agent => agent.roleId === 'role-legal').status, 'blocked')
  assert.ok(snap.agents.every(agent => !agent.deliverables.length))
  assert.ok(snap.edges.every(edge => !edge.active))
  for (const [from, to, expected] of [
    ['dispatcher', 'business', 'dispatcher-dept-biz'],
    ['business', 'content', 'handoff-dept-biz-dept-content'],
    ['content', 'advisor', 'dept-content-advisor'],
    ['unknown', 'advisor', undefined],
  ]) {
    const transfer = { from: `session-${from}`, to: `session-${to}`, seq: 1, label: '交接' }
    const result = buildLiveOrchestrationSnapshot({ ...input, transfer })
    assert.deepEqual(result.edges.filter(edge => edge.active).map(edge => edge.id), expected ? [expected] : [])
  }
})

test('collaboration ledger keeps deliveries, review counts and events scoped to the selected lead', () => {
  const state = {
    deliveries: ['a', 'b'].map(id => ({ id, rootSessionId: `root-${id}`, taskId: '1' })),
    reviews: [{ deliveryId: 'a', decision: 'approved' }, { deliveryId: 'b', decision: 'returned' }],
    events: ['a', 'b'].map(deliveryId => ({ deliveryId, taskId: '1' })),
  }
  const view = leadLedger(state, 'root-b')
  assert.deepEqual(view.summary, { deliveryCount: 1, approvedCount: 0, returnedCount: 1 })
  assert.deepEqual(view.events, [state.events[1]])
  assert.deepEqual(view.deliveries, [state.deliveries[1]])
  assert.equal(leadLedger(state, ''), null)
})

test('demoEngine steps forward, emits activeTransfer, loops, and steps backward', () => {
  let state = createDemoState(DEMO_SCENARIO_CAMPAIGN)
  const snap0 = projectDemoSnapshot(state)
  assert.equal(snap0.source, 'demo')
  assert.equal(snap0.departments.length, 6)
  assert.equal(snap0.stepIndex, 0)
  assert.equal(snap0.finalReport, undefined)

  state = stepDemoForward(state, true)
  const snap1 = projectDemoSnapshot(state)
  assert.equal(snap1.stepIndex, 1)
  assert.ok(snap1.activeTransfer, 'stage 1 should emit a 3D transfer event')
  assert.ok(snap1.kpi.runningCount > 0)

  state = stepDemoBackward(state)
  assert.equal(projectDemoSnapshot(state).stepIndex, 0)

  // Advance to final stage
  for (let i = 0; i < DEMO_SCENARIO_CAMPAIGN.stages.length - 1; i += 1) {
    state = stepDemoForward(state, false)
  }
  const finalSnap = projectDemoSnapshot(state)
  assert.equal(finalSnap.finalReport?.ready, true)
  assert.ok(finalSnap.reviews.length >= 3)

  // No-loop stays on final stage
  const stayed = stepDemoForward(state, false)
  assert.equal(stayed.stageIndex, DEMO_SCENARIO_CAMPAIGN.stages.length - 1)

  // Loop wraps to stage 0
  const wrapped = stepDemoForward(state, true)
  assert.equal(wrapped.stageIndex, 0)
})

test('decideDemoReview updates pending review KPI and appends LIVE event', () => {
  let state = createDemoState(DEMO_SCENARIO_CAMPAIGN)
  for (let i = 0; i < DEMO_SCENARIO_CAMPAIGN.stages.length - 1; i += 1) {
    state = stepDemoForward(state, false)
  }
  const before = projectDemoSnapshot(state)
  const firstReview = before.reviews[0]
  assert.ok(firstReview)

  state = decideDemoReview(state, firstReview.id, 'approved')
  const after = projectDemoSnapshot(state)
  assert.equal(after.kpi.pendingReviews, before.kpi.pendingReviews - 1)
  assert.ok(after.events.some((ev) => ev.label.includes('已拍板通过')))
})

test('validateScenarioJson accepts valid scenario and rejects malformed data', () => {
  const ok = validateScenarioJson(JSON.stringify(DEMO_SCENARIO_CAMPAIGN))
  assert.equal(ok.ok, true)
  assert.equal(validateScenarioJson('{bad json').ok, false)
  assert.equal(validateScenarioJson(JSON.stringify({ title: 'only title' })).ok, false)
})

test('buildLiveOrchestrationSnapshot maps real tasks and openfilm node cleanly', () => {
  const snapshot = buildLiveOrchestrationSnapshot({
    template: null,
    roles: [
      { id: 'lead', name: '团队主管', lead: true, presetId: 'no996-team-lead' },
      { id: 'video', name: '视频剪辑师', presetId: 'openfilm-video-editing', duty: '剪辑成片' },
    ],
    boundMembers: {
      lead: { id: 'sess-root', name: 'lead' },
      video: { id: 'sess-video', name: 'video', agentPreset: 'openfilm-video-editing' },
    },
    tasks: [
      { id: 't1', subject: '输出 30s 成片', status: 'in_progress', ownerId: 'sess-video', revision: 2 },
    ],
    runningSessionIds: ['sess-video'],
    rootSessionId: 'sess-root',
    architectureName: '全案影音交付',
  })
  assert.equal(snapshot.source, 'live')
  assert.equal(snapshot.kpi.runningCount, 1)
  const videoAgent = snapshot.agents.find((a) => a.roleId === 'video')
  assert.equal(videoAgent?.panelId, 'no996-openfilm')
  assert.equal(videoAgent?.status, 'running')
})

test('applyDemoDirective injects user directive and restarts demo at stage 0', () => {
  let state = createDemoState(DEMO_SCENARIO_CAMPAIGN)
  state = stepDemoForward(state, true)
  state = stepDemoForward(state, true)
  assert.equal(state.stageIndex, 2)

  const updated = applyDemoDirective(state, '为秋季新品策划全渠道首发方案')
  assert.equal(updated.stageIndex, 0)
  const snap = projectDemoSnapshot(updated)
  assert.ok(snap.scenarioSubtitle.includes('为秋季新品策划全渠道首发方案'))
  assert.equal(snap.groupMessages[0]?.senderName, '老板')
  assert.equal(snap.groupMessages[0]?.text, '为秋季新品策划全渠道首发方案')
  assert.ok(snap.events.some((ev) => ev.label.includes('为秋季新品策划全渠道首发方案')))
})

test('demoEngine emits telemetry and categorized activityLogs for panorama view', () => {
  let state = createDemoState(DEMO_SCENARIO_CAMPAIGN)
  state = stepDemoForward(state, false)
  state = stepDemoForward(state, false)
  const snap = projectDemoSnapshot(state)
  assert.ok(snap.telemetry, 'demo snapshot should include telemetry')
  assert.equal(snap.telemetry.memory.state, 'connected')
  assert.equal(snap.telemetry.knowledge.state, 'connected')
  assert.ok(Array.isArray(snap.activityLogs) && snap.activityLogs.length > 0)
  assert.ok(snap.activityLogs.some((l) => l.category === 'memory'))
  assert.ok(snap.activityLogs.some((l) => l.category === 'knowledge'))
})

test('buildLiveOrchestrationSnapshot integrates real telemetry and extraLogs without fake data', () => {
  const snapshot = buildLiveOrchestrationSnapshot({
    template: null,
    roles: [{ id: 'lead', name: '团队主管', lead: true, presetId: 'no996-team-lead' }],
    boundMembers: { lead: { id: 'sess-root', name: 'lead' } },
    tasks: [],
    runningSessionIds: [],
    rootSessionId: 'sess-root',
    architectureName: '快速单任务',
    telemetry: {
      memory: {
        state: 'connected',
        nativeOnline: true,
        paused: false,
        autoRecall: true,
        documentCount: 7,
        pendingProposals: 2,
        shortNotesCount: 1,
        receiptsCount: 0,
        deliveredReceiptsCount: 0,
      },
      knowledge: {
        state: 'connected',
        libraryName: '我的知识库',
        documentCount: 15,
        projectCount: 3,
        skillCount: 2,
        recentChanges: [],
      },
      collaborationDeliveries: 1,
      collaborationApproved: 1,
      collaborationReturned: 0,
      studioUnreadCount: 0,
      sources: [
        { id: 's1', name: '团队主会话', connected: true, detail: '已绑定' },
        { id: 's2', name: 'MyBrain', connected: true, detail: '7 条' },
        { id: 's3', name: '知识库', connected: false, detail: '未连接' },
      ],
    },
    extraLogs: [
      { id: 'l1', category: 'memory', title: '自动召回', summary: '命中 2 条', actor: 'MyBrain', status: 'ok', timestamp: '22:10' },
    ],
  })
  assert.equal(snapshot.kpi.knowledgeAssets, 22)
  assert.equal(snapshot.kpi.pendingReviews, 2)
  assert.equal(snapshot.kpi.connectedSources, 2)
  assert.equal(snapshot.kpi.totalSources, 3)
  assert.ok(snapshot.activityLogs?.some((l) => l.id === 'l1'))
})
