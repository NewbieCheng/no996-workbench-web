/**
 * Pure state machine & validator for the replaceable demo orchestration engine.
 * Zero React/DOM imports so Node tests can verify every transition deterministically.
 */
import type {
  OrchestrationAgentNode,
  OrchestrationEventItem,
  OrchestrationFlowEdge,
  OrchestrationGroupMessage,
  OrchestrationReviewItem,
  OrchestrationScenario,
  OrchestrationSnapshot,
  OrchestrationStepLog,
} from './types.ts'

export interface DemoEngineState {
  readonly scenario: OrchestrationScenario
  readonly stageIndex: number
  readonly seq: number
  readonly reviewDecisions: Readonly<Record<string, 'approved' | 'rejected'>>
}

export function createDemoState(scenario: OrchestrationScenario): DemoEngineState {
  return {
    scenario,
    stageIndex: 0,
    seq: 1,
    reviewDecisions: {},
  }
}

export function stepDemoForward(state: DemoEngineState, loop = true): DemoEngineState {
  const max = state.scenario.stages.length
  if (max === 0) return state
  const next = state.stageIndex + 1
  if (next >= max) {
    if (!loop) return state
    return {
      scenario: state.scenario,
      stageIndex: 0,
      seq: state.seq + 1,
      reviewDecisions: {},
    }
  }
  return {
    ...state,
    stageIndex: next,
    seq: state.seq + 1,
  }
}

export function stepDemoBackward(state: DemoEngineState): DemoEngineState {
  if (state.stageIndex <= 0) return state
  return {
    ...state,
    stageIndex: state.stageIndex - 1,
    seq: state.seq + 1,
  }
}

export function decideDemoReview(
  state: DemoEngineState,
  reviewId: string,
  decision: 'approved' | 'rejected',
): DemoEngineState {
  return {
    ...state,
    seq: state.seq + 1,
    reviewDecisions: {
      ...state.reviewDecisions,
      [reviewId]: decision,
    },
  }
}

export function applyDemoDirective(
  state: DemoEngineState,
  directive: string,
): DemoEngineState {
  const text = directive.trim()
  if (!text) return state
  const { scenario } = state
  const firstStage = scenario.stages[0]
  if (!firstStage) return state
  const shortLabel = text.length > 28 ? `${text.slice(0, 28)}…` : text
  const directiveMessage = {
    channelRoleId: 'all' as const,
    senderRoleId: 'boss',
    senderName: '老板',
    senderDept: '指挥中枢',
    kind: 'directive' as const,
    text,
  }
  const restMessages = firstStage.messages.filter((m, idx) => !(idx === 0 && m.kind === 'directive'))
  const directiveEvent = {
    kind: 'dispatch' as const,
    label: `老板下达指令：${shortLabel}`,
    actorName: '老板',
  }
  const restEvents = firstStage.events.filter((e, idx) => !(idx === 0 && e.actorName === '老板'))
  const updatedFirstStage = {
    ...firstStage,
    summary: `当前指令：${shortLabel}`,
    messages: [directiveMessage, ...restMessages],
    events: [directiveEvent, ...restEvents],
  }
  const updatedScenario: OrchestrationScenario = {
    ...scenario,
    subtitle: `当前指令：${shortLabel}`,
    stages: [updatedFirstStage, ...scenario.stages.slice(1)],
  }
  return {
    scenario: updatedScenario,
    stageIndex: 0,
    seq: state.seq + 1,
    reviewDecisions: {},
  }
}

function fakeClock(stageIdx: number, offset: number): string {
  const totalSec = 22 * 3600 + 38 * 60 + 10 + stageIdx * 45 + offset * 6
  const hh = String(Math.floor(totalSec / 3600) % 24).padStart(2, '0')
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0')
  const ss = String(totalSec % 60).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

export function projectDemoSnapshot(state: DemoEngineState): OrchestrationSnapshot {
  const { scenario, stageIndex, seq, reviewDecisions } = state
  const clampedIndex = Math.min(Math.max(0, stageIndex), Math.max(0, scenario.stages.length - 1))
  const currentStage = scenario.stages[clampedIndex]

  const agentMap = new Map<string, OrchestrationAgentNode>()
  for (const role of scenario.roles) {
    const steps: OrchestrationStepLog[] = (role.defaultSteps ?? []).map((s, idx) => ({
      id: `${role.roleId}-step-${idx}`,
      label: s.label,
      tool: s.tool,
      status: 'pending',
    }))
    agentMap.set(role.roleId, {
      roleId: role.roleId,
      departmentId: role.departmentId,
      name: role.name,
      roleTitle: role.roleTitle,
      presetId: role.presetId,
      panelId: role.panelId,
      workstation: role.workstation,
      status: 'idle',
      currentAction: role.initialAction ?? '待命中',
      progress: 0,
      steps,
      deliverables: [],
      handoffFrom: [],
      handoffTo: [],
    })
  }

  const events: OrchestrationEventItem[] = []
  const groupMessages: OrchestrationGroupMessage[] = []
  const reviewsMap = new Map<string, OrchestrationReviewItem>()
  let reportReady = false

  for (let i = 0; i <= clampedIndex; i += 1) {
    const st = scenario.stages[i]
    if (!st) continue
    for (const upd of st.agentUpdates) {
      const prev = agentMap.get(upd.roleId)
      if (!prev) continue
      const nextSteps = prev.steps.map((step, sIdx) => {
        if (upd.completeStepIndex !== undefined && sIdx <= upd.completeStepIndex) {
          return { ...step, status: 'done' as const, detail: upd.stepDetail ?? step.detail, at: fakeClock(i, sIdx) }
        }
        if (upd.runStepIndex !== undefined && sIdx === upd.runStepIndex) {
          return { ...step, status: 'running' as const, detail: upd.stepDetail ?? step.detail, at: fakeClock(i, sIdx) }
        }
        return step
      })
      const nextDeliverables = upd.deliverable && !prev.deliverables.some((d) => d.id === upd.deliverable!.id)
        ? [...prev.deliverables, upd.deliverable]
        : prev.deliverables
      agentMap.set(upd.roleId, {
        ...prev,
        status: upd.status,
        currentAction: upd.currentAction,
        progress: upd.progress,
        steps: nextSteps,
        deliverables: nextDeliverables,
        reportSummary: upd.reportSummary ?? prev.reportSummary,
      })
    }

    for (const [eIdx, ev] of (st.events ?? []).entries()) {
      events.unshift({
        ...ev,
        id: `${st.id}-ev-${eIdx}`,
        timestamp: fakeClock(i, eIdx),
      })
    }
    for (const [mIdx, msg] of (st.messages ?? []).entries()) {
      groupMessages.push({
        ...msg,
        id: `${st.id}-msg-${mIdx}`,
        timestamp: fakeClock(i, mIdx),
      })
    }
    for (const rev of st.addReviews ?? []) {
      reviewsMap.set(rev.id, {
        ...rev,
        status: reviewDecisions[rev.id] ?? 'pending',
      })
    }
    if (st.markReportReady) reportReady = true
  }

  // Record decision events so the LIVE feed reacts immediately to boss clicks.
  for (const [revId, decision] of Object.entries(reviewDecisions)) {
    const rev = reviewsMap.get(revId)
    if (!rev) continue
    events.unshift({
      id: `decision-${revId}-${decision}`,
      kind: decision === 'approved' ? 'delivered' : 'review',
      label: decision === 'approved' ? `已拍板通过：${rev.title}` : `已退回修改：${rev.title}`,
      actorName: '老板',
      targetName: rev.departmentName,
      timestamp: fakeClock(clampedIndex, 9),
      roleId: rev.roleId,
    })
  }

  const edges: OrchestrationFlowEdge[] = (currentStage?.activeEdges ?? []).map((edge, idx) => ({
    id: `edge-${idx}-${edge.fromId}-${edge.toId}`,
    ...edge,
    active: true,
  }))

  const agents = [...agentMap.values()]
  const reviews = [...reviewsMap.values()]
  const pendingReviews = reviews.filter((r) => r.status === 'pending').length
  const runningCount = agents.filter((a) => a.status === 'running' || a.status === 'review').length
  const completedCount = agents.filter((a) => a.status === 'done').length

  return {
    source: 'demo',
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    scenarioSubtitle: scenario.subtitle,
    stepIndex: clampedIndex,
    stepCount: scenario.stages.length,
    stepTitle: currentStage?.title ?? '',
    ownerTitle: scenario.ownerTitle,
    ownerSubtitle: scenario.ownerSubtitle,
    advisor: {
      name: scenario.advisorName,
      statusText: currentStage?.advisorStatus?.text ?? '在岗待命',
      active: currentStage?.advisorStatus?.active ?? false,
    },
    dispatcher: {
      name: scenario.dispatcherName,
      statusText: currentStage?.dispatcherStatus?.text ?? '在岗待命',
      active: currentStage?.dispatcherStatus?.active ?? false,
    },
    kpi: {
      departmentsCount: scenario.departments.length,
      rolesCount: scenario.roles.length,
      knowledgeAssets: scenario.knowledgeAssets,
      pendingReviews,
      runningCount,
      completedCount,
      connectedSources: scenario.connectedSources,
      totalSources: scenario.totalSources,
    },
    departments: scenario.departments,
    agents,
    edges,
    reviews,
    events: events.slice(0, 12),
    groupMessages,
    activeTransfer: currentStage?.transfer
      ? { ...currentStage.transfer, seq }
      : undefined,
    finalReport: reportReady
      ? { ready: true, ...scenario.finalReport }
      : undefined,
  }
}

export function validateScenarioJson(rawText: string):
  | { readonly ok: true; readonly scenario: OrchestrationScenario }
  | { readonly ok: false; readonly error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch (err) {
    return { ok: false, error: `JSON 语法错误：${err instanceof Error ? err.message : String(err)}` }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '剧本必须是 JSON 对象。' }
  }
  const obj = parsed as Record<string, unknown>
  if (typeof obj.title !== 'string' || !obj.title.trim()) {
    return { ok: false, error: '缺少有效的 title 字段。' }
  }
  if (!Array.isArray(obj.departments) || obj.departments.length === 0) {
    return { ok: false, error: 'departments 必须为非空数组。' }
  }
  if (!Array.isArray(obj.roles) || obj.roles.length === 0) {
    return { ok: false, error: 'roles 必须为非空数组。' }
  }
  if (!Array.isArray(obj.stages) || obj.stages.length === 0) {
    return { ok: false, error: 'stages 必须为非空数组。' }
  }
  return { ok: true, scenario: obj as unknown as OrchestrationScenario }
}
