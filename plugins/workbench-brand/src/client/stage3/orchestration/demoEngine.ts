/**
 * Pure state machine & validator for the replaceable demo orchestration engine.
 * Zero React/DOM imports so Node tests can verify every transition deterministically.
 */
import type {
  OrchestrationAgentNode,
  OrchestrationEventItem,
  OrchestrationFlowEdge,
  OrchestrationGroupMessage,
  OrchestrationLogEntry,
  OrchestrationReviewItem,
  OrchestrationScenario,
  OrchestrationSnapshot,
  OrchestrationStepLog,
  WorkspaceTelemetrySnapshot,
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
  const restMessages = (firstStage.messages ?? []).filter((m, idx) => !(idx === 0 && m.kind === 'directive'))
  const directiveEvent = {
    kind: 'dispatch' as const,
    label: `老板下达指令：${shortLabel}`,
    actorName: '老板',
  }
  const restEvents = (firstStage.events ?? []).filter((e, idx) => !(idx === 0 && e.actorName === '老板'))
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

  const activityLogs: OrchestrationLogEntry[] = []
  for (const ev of events) {
    activityLogs.push({
      id: `demo-ev-${ev.id}`,
      category: ev.kind === 'review' ? 'review' : ev.kind === 'delivered' ? 'delivery' : ev.kind === 'handoff' ? 'agent' : 'agent',
      title: ev.label,
      summary: ev.targetName ? `${ev.actorName} → ${ev.targetName}` : ev.actorName,
      actor: ev.actorName,
      status: ev.kind === 'running' ? 'running' : ev.kind === 'review' ? 'warn' : 'ok',
      timestamp: ev.timestamp,
      target: ev.roleId ? { kind: 'role', id: ev.roleId } : undefined,
    })
  }
  for (const agent of agents) {
    for (const step of agent.steps) {
      if (step.status === 'pending') continue
      activityLogs.push({
        id: `demo-tool-${agent.roleId}-${step.id}`,
        category: step.tool?.startsWith('knowledge') ? 'knowledge' : step.tool ? 'tool' : 'agent',
        title: step.label,
        summary: step.detail || `${agent.name} · ${step.tool ?? '执行步骤'}`,
        detail: step.tool ? `调用工具：${step.tool}（演示剧本模拟）` : undefined,
        actor: agent.name,
        toolName: step.tool,
        status: step.status === 'running' ? 'running' : 'ok',
        timestamp: step.at ?? fakeClock(clampedIndex, 1),
        target: { kind: 'role', id: agent.roleId },
      })
    }
  }
  activityLogs.push({
    id: `demo-mem-turn-${clampedIndex}`,
    category: 'memory',
    title: '原生每轮自动记忆注入（演示）',
    summary: `检索 ${4 + clampedIndex} → 组装 ${3 + Math.min(2, clampedIndex)} → 携带 ${2 + Math.min(2, clampedIndex)} → 引用 ${1 + Math.min(2, clampedIndex)}`,
    detail: '演示模式下展示 MyBrain 长期偏好与知识库授权引用的 4 阶段链路。',
    actor: 'MyBrain 记忆引擎',
    status: 'ok',
    timestamp: fakeClock(clampedIndex, 2),
    target: { kind: 'panel', id: 'no996.workbench-memory' },
  })
  activityLogs.push({
    id: `demo-kb-hit-${clampedIndex}`,
    category: 'knowledge',
    title: '知识库命中品牌资产与历史案例（演示）',
    summary: `已索引 ${scenario.knowledgeAssets} 项 · 命中 3 条相关资料`,
    detail: '示例来源：04-业务项目/新品发布、07-内容资产/爆款案例（仅前端演示数据）。',
    actor: '知识库检索桥',
    status: 'ok',
    timestamp: fakeClock(clampedIndex, 3),
    target: { kind: 'panel', id: 'no996.workbench-knowledge' },
  })

  const demoTelemetry: WorkspaceTelemetrySnapshot = {
    memory: {
      state: 'connected',
      nativeOnline: true,
      paused: false,
      autoRecall: true,
      documentCount: 18,
      pendingProposals: Math.max(0, 2 - Math.min(1, Object.keys(reviewDecisions).length)),
      shortNotesCount: Math.min(5, clampedIndex + 1),
      receiptsCount: clampedIndex >= 2 ? 2 : 0,
      deliveredReceiptsCount: clampedIndex >= 2 ? 2 : 0,
      lastTurnStatus: runningCount > 0 ? 'running' : 'completed',
      lastTurnStages: {
        retrieved: 4 + clampedIndex,
        assembled: 3 + Math.min(2, clampedIndex),
        carried: 2 + Math.min(2, clampedIndex),
        referenced: 1 + Math.min(2, clampedIndex),
      },
    },
    knowledge: {
      state: 'connected',
      libraryName: '品牌知识库（演示）',
      documentCount: scenario.knowledgeAssets,
      projectCount: 4,
      skillCount: 6,
      readOnly: false,
      recentChanges: [
        { id: 'demo-kb-c1', label: '04-业务项目/新品首发卖点清单.md', type: 'update', at: fakeClock(clampedIndex, 0) },
        { id: 'demo-kb-c2', label: '07-内容资产/主视觉规范.md', type: 'create', at: fakeClock(Math.max(0, clampedIndex - 1), 4) },
      ],
    },
    collaborationDeliveries: agents.reduce((sum, a) => sum + a.deliverables.length, 0),
    collaborationApproved: Object.values(reviewDecisions).filter((v) => v === 'approved').length,
    collaborationReturned: Object.values(reviewDecisions).filter((v) => v === 'rejected').length,
    studioUnreadCount: Math.min(3, clampedIndex),
    sources: [
      { id: 'src-team', name: '团队主会话', connected: true, detail: '演示剧本已驱动 6 部门' },
      { id: 'src-memory', name: 'MyBrain 记忆库', connected: true, detail: '自动召回 · 演示在线', panelId: 'no996.workbench-memory' },
      { id: 'src-kb', name: '本地知识库', connected: true, detail: `${scenario.knowledgeAssets} 项已索引 · 演示`, panelId: 'no996.workbench-knowledge' },
      { id: 'src-collab', name: '交付与审核台账', connected: true, detail: `${pendingReviews} 项待拍板` },
      { id: 'src-video', name: '视频创作台', connected: scenario.connectedSources >= 5, detail: scenario.connectedSources >= 5 ? '已就绪' : '按需接入', panelId: 'no996-openfilm' },
    ],
  }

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
    telemetry: demoTelemetry,
    activityLogs: activityLogs.slice(0, 32),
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
