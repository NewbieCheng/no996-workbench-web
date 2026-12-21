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
