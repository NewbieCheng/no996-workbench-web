import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import { Boxes, Check, ChevronDown, Code2, Film, Layers, LayoutDashboard, Maximize2, MessagesSquare, MoreHorizontal, Network, PanelRight, Pause, Play, RotateCcw, Send, ShieldCheck, SkipBack, SkipForward, Sparkles, Star, Users, X, Zap } from 'lucide-react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { NativeChatDockHandle } from '../chat/controller.ts'
import type { ChatDockPresentation } from '../chat/state.ts'
import { getTeamProjection, initializeTeam, nativeRpc, readRootSessions, startTeamRoot, teamRootKey, type NativeMember, type NativeTask, type SessionSummaryLite, type Stage3Role, type Stage3Template } from './api.ts'
import { buildNativeTeam, previewTeam } from './nativeTeam.ts'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../shared/team-architectures.ts'
import { TEAM_LEAD_PRESET } from '../../../../../shared/team-presets.ts'
import { Stage3Island } from './Stage3Island.tsx'
import { BoardCanvas } from './boardCanvas.tsx'
import { RoleDetail } from './boardDetail.tsx'
import { GroupWork, TeamWork } from './groupWork.tsx'
import { PanoramaCanvas } from './panorama/PanoramaCanvas.tsx'
import { buildLiveOrchestrationSnapshot } from './orchestration/liveAdapter.ts'
import { useWorkspaceTelemetry } from './orchestration/useWorkspaceTelemetry.ts'
import { BUILTIN_DEMO_SCENARIOS } from './orchestration/demoScenarios.ts'
import {
  createDemoState,
  decideDemoReview,
  projectDemoSnapshot,
  stepDemoBackward,
  stepDemoForward,
  validateScenarioJson,
  type DemoEngineState,
} from './orchestration/demoEngine.ts'
import type { OrchestrationScenario, OrchestrationSnapshot } from './orchestration/types.ts'
import { PAGE_TABS, normalizeBusinessPageId, openBusinessPage } from './boardEntries.ts'
import { focusOfficialComposer, resolveAgentEntry } from './agentRouting.ts'
import {
  DISPATCH_LIMITS,
  compileTeamDispatchInstruction,
  previewTeamDispatch,
  validateTeamDispatchInput,
  type TeamDispatchContext,
  type TeamDispatchInput,
} from './dispatchInstruction.ts'
import { publishStage3ComposerDock } from './composerDockBridge.ts'
import type { Stage3RunState } from './Stage3ComposerHost.tsx'
import boardCss from './board.css'
import groupCss from './group.css'

const modes = [
  ['panorama', '全景协作', LayoutDashboard],
  ['plane', '平面指挥', Network],
  ['island', '3D 空间', Boxes],
  ['group', '工作群', MessagesSquare],
  ['team', '我的团队', Users],
] as const
export type Stage3Mode = typeof modes[number][0]

function readDefaultMode(key: string): Stage3Mode {
  try {
    const id = localStorage.getItem(key)
    if (id === 'panorama' || id === 'plane' || id === 'island' || id === 'group' || id === 'team') return id
  } catch { /* Storage is optional for previews. */ }
  return 'plane'
}
export type NativeChatDockLike = Pick<NativeChatDockHandle, 'open' | 'close' | 'getSnapshot'> & {
  subscribe?: NativeChatDockHandle['subscribe']
}
const DISPLAY_MODES = [
  ['panorama', '全景协作', LayoutDashboard, '指挥中枢、部门联动与记忆知识全景'],
  ['plane', '平面指挥', Network, '节点画布与分工连线'],
  ['island', '3D 空间', Boxes, '立体工位与协作动效'],
  ['group', '工作群', MessagesSquare, '消息流与任务进度'],
] as const
type DisplayMode = typeof DISPLAY_MODES[number][0]
const ARCH_ICONS = {
  quick: Zap,
  parallel: Layers,
  delivery: ShieldCheck,
  multimedia: Film,
} as const

export interface Stage3HomeProps {
  openConversation: () => void
  openPlugins: () => void
  openPanel?: (panelId: string) => void
  sessions?: any
  sessionStatus?: { getSnapshot(): ReadonlyMap<string, {running?: boolean}>; subscribe(listener: () => void): () => void }
  uiWorkspace?: { openSession?: (target: string | { parentSessionId: string; childSessionId: string; mode: 'continuable' }) => void } | null
  chatDock?: NativeChatDockLike | null
  spaceId?: string | null
  /**
   * Optional verified business context for the explicit architecture dispatch.
   * It is compiled into the plain-text instruction only: project/page/action
   * background, authorized references, and role/template source info. It never
   * changes the recipient (always the current team lead) and never sends by itself.
   */
  dispatchContext?: TeamDispatchContext | null
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  renderSlot?: (key: 'no996.stage3.composer', owner: {
    readonly showTranscript?: boolean
    readonly previewOpen?: boolean
    readonly view?: 'chat' | 'trajectory'
    readonly onPromptSubmitted?: (sessionId: string) => void
    readonly onRunStateChange?: (state: Stage3RunState) => void
  }) => ReactNode
}

type Projection = Awaited<ReturnType<typeof getTeamProjection>>
type Transfer = { from: string; to: string; seq: number; taskId: string; label: string }
type DispatchReceipt = { sessionId: string; taskIds: string[]; architecture: TeamArchitecture; architectureName: string }
type StartOutcome = { ok: true; rootId: string; startedTeam: boolean; receipt?: DispatchReceipt; refreshError?: string; notice?: string; projection?: Projection }
  | { ok: false; error: string }
type DispatchBackground = { project: string; page: string; action: string }

const DISPATCH_OVERLAY_STYLE: CSSProperties = {
  position: 'absolute', inset: 0, zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '24px 16px', background: 'rgba(9, 9, 11, 0.42)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)',
}
const DISPATCH_CARD_STYLE: CSSProperties = {
  width: 'min(720px, 100%)', maxHeight: 'min(88vh, 100%)', overflow: 'auto', boxSizing: 'border-box',
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', border: '1px solid var(--s3-border)', borderRadius: 18,
  boxShadow: '0 24px 64px rgba(9, 9, 11, 0.24)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12,
}
const DISPATCH_PILL_PRIMARY: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', padding: '3px 9px', borderRadius: 999, fontSize: 12, fontWeight: 700,
  background: 'var(--s3-accent)', color: 'var(--s3-on-accent)', lineHeight: 1.5,
}
const DISPATCH_PILL: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', padding: '3px 9px', borderRadius: 999, fontSize: 12, fontWeight: 600,
  background: 'var(--s3-surface)', color: 'var(--s3-ink-2)', border: '1px solid var(--s3-border)', lineHeight: 1.5,
}
const DISPATCH_FIELD_STYLE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }
const DISPATCH_LABEL_STYLE: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: 'var(--s3-ink)' }
const DISPATCH_INPUT_STYLE: CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: '1px solid var(--s3-border)', borderRadius: 10,
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', padding: '8px 10px', fontSize: 12.5, lineHeight: 1.55,
}

function splitDispatchLines(value: string): string[] {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}
const describe = (e: unknown) => e instanceof TypeError && /fetch|network/i.test(e.message)
  ? '工作台连接中断，请在恢复后核对任务。' : e instanceof Error ? e.message : String(e)

function formatSessionMeta(session: SessionSummaryLite): string {
  const shortId = session.id.length > 6 ? session.id.slice(-6) : session.id
  if (typeof session.updatedAt === 'number' && Number.isFinite(session.updatedAt) && session.updatedAt > 0) {
    const d = new Date(session.updatedAt)
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `#${shortId} · ${hh}:${mm}`
  }
  return `#${shortId}`
}

function buildDemoBoardData(snapshot: OrchestrationSnapshot): {
  template: Stage3Template
  roles: Stage3Role[]
  members: NativeMember[]
  boundMembers: Record<string, NativeMember>
  tasks: NativeTask[]
  runningSessionIds: string[]
} {
  const leadRole: Stage3Role = {
    id: 'lead',
    name: snapshot.ownerTitle || '团队主管',
    duty: snapshot.ownerSubtitle || snapshot.stageTitle,
    lead: true,
    handoffTo: snapshot.agents.map((a) => a.roleId),
  }
  const agentRoles: Stage3Role[] = snapshot.agents.map((agent) => ({
    id: agent.roleId,
    name: agent.name,
    duty: agent.currentAction,
    brief: `${agent.roleTitle} · ${agent.currentAction}`,
    presetId: agent.presetId,
    workstation: agent.workstation,
    handoffTo: agent.handoffTo ? [...agent.handoffTo] : [],
    managerId: 'lead',
  }))
  const roles: Stage3Role[] = [leadRole, ...agentRoles]
  const boundMembers: Record<string, NativeMember> = {}
  const members: NativeMember[] = []
  const tasks: NativeTask[] = []
  const runningSessionIds: string[] = []

  const leadMember: NativeMember = {
    id: 'demo-lead',
    name: snapshot.advisorName || '总参谋',
    label: snapshot.dispatcherName || '调度员',
    mode: 'continuable',
  }
  boundMembers.lead = leadMember
  members.push(leadMember)

  for (const agent of snapshot.agents) {
    const memberId = `demo-${agent.roleId}`
    const member: NativeMember = {
      id: memberId,
      name: agent.name,
      label: agent.roleTitle,
      mode: 'continuable',
      agentPreset: agent.presetId,
    }
    boundMembers[agent.roleId] = member
    members.push(member)

    if (agent.status === 'running' || agent.status === 'handoff') {
      runningSessionIds.push(memberId)
    }
    const mappedStatus = agent.status === 'done'
      ? 'completed'
      : agent.status === 'running' || agent.status === 'handoff' || agent.status === 'review'
        ? 'in_progress'
        : 'pending'
    if (agent.status !== 'idle') {
      tasks.push({
        id: `demo-task-${agent.roleId}`,
        subject: agent.currentAction,
        status: mappedStatus,
        ownerId: memberId,
        ownerName: agent.name,
      })
    }
  }

  const handoffEdges = snapshot.edges
    .filter((edge) => edge.direction === 'handoff')
    .map((edge) => ({ from: edge.fromId, to: edge.toId, label: edge.label }))

  return {
    template: {
      id: `demo-${snapshot.scenarioId}`,
      name: snapshot.title,
      tagline: snapshot.subtitle,
      roles,
      layout: {
        leadId: 'lead',
        dependsOn: agentRoles.map((r) => ({ from: 'lead', to: r.id })),
        handoffEdges,
      },
    },
    roles,
    members,
    boundMembers,
    tasks,
    runningSessionIds,
  }
}

function readPlan(key: string): TeamArchitecture | undefined {
  try {
    const id = localStorage.getItem(key)
    if (id === 'quick' || id === 'parallel' || id === 'delivery' || id === 'multimedia') return id
  } catch { /* Storage is optional for previews. */ }
}

/** One exact native root per selection. Keep only the pointer, never a second task board. */
export function Stage3Home({ sessions, sessionStatus, uiWorkspace, chatDock, spaceId, dispatchContext, openPlugins, openPanel, SessionProvider, renderSlot }: Stage3HomeProps) {
  const pin = teamRootKey(spaceId)
  const [root, setRoot] = useState(() => {
    try { return localStorage.getItem(pin) || '' } catch { return '' }
  })
  const [roots, setRoots] = useState<SessionSummaryLite[]>([])
  const [defaultMode, setDefaultMode] = useState<Stage3Mode>(() => readDefaultMode(`${pin}:defaultMode`))
  const [mode, setMode] = useState<Stage3Mode>(() => readDefaultMode(`${pin}:defaultMode`))
  const [defaultPlan, setDefaultPlan] = useState<TeamArchitecture>(() => readPlan(`${pin}:default`) ?? 'parallel')
  const [plan, setPlan] = useState<TeamArchitecture>(() => readPlan(`${pin}:plan:${root}`) ?? defaultPlan)
  const [quickKind, setQuickKind] = useState<'text' | 'image' | 'video'>('text')
  const [demoEnabled, setDemoEnabled] = useState(false)
  const [demoPlaying, setDemoPlaying] = useState(true)
  const [demoLoop, setDemoLoop] = useState(true)
  const [customScenario, setCustomScenario] = useState<OrchestrationScenario | null>(() => {
    try {
      const saved = localStorage.getItem(`${pin}:demoScenario`)
      if (!saved) return null
      const parsed = validateScenarioJson(saved)
      return parsed.ok ? parsed.scenario : null
    } catch {
      return null
    }
  })
  const [demoScenarioId, setDemoScenarioId] = useState<string>(() => BUILTIN_DEMO_SCENARIOS[0].id)
  const activeScenario = useMemo<OrchestrationScenario>(() => {
    if (customScenario && demoScenarioId === 'custom') return customScenario
    return BUILTIN_DEMO_SCENARIOS.find((s) => s.id === demoScenarioId) ?? BUILTIN_DEMO_SCENARIOS[0]
  }, [customScenario, demoScenarioId])
  const [demoState, setDemoState] = useState<DemoEngineState>(() => createDemoState(BUILTIN_DEMO_SCENARIOS[0]))
  const [scenarioEditorOpen, setScenarioEditorOpen] = useState(false)
  const [scenarioDraft, setScenarioDraft] = useState('')
  const [scenarioDraftError, setScenarioDraftError] = useState('')

  useEffect(() => {
    setDemoState(createDemoState(activeScenario))
  }, [activeScenario])

  useEffect(() => {
    if (!demoEnabled || !demoPlaying) return undefined
    const stage = demoState.scenario.stages[demoState.stageIndex]
    const delay = stage?.durationMs ?? 3600
    const timer = window.setTimeout(() => {
      setDemoState((prev) => stepDemoForward(prev, demoLoop))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [demoEnabled, demoPlaying, demoLoop, demoState.stageIndex, demoState.scenario])
  const [targetId, setTargetId] = useState('')
  const [running, setRunning] = useState<string[]>([])
  const [dispatchError, setDispatchError] = useState('')
  const [fresh, setFresh] = useState(false)
  const [projection, setProjection] = useState<Projection | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [starting, setStarting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [panel, setPanel] = useState(false)
  const [selected, select] = useState('lead')
  const [detail, setDetail] = useState(false)
  const [transfer, setTransfer] = useState<Transfer>()
  const [reduced, setReduced] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const focusRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelTrigger = useRef<HTMLButtonElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const [viewMenuOpen, setViewMenuOpen] = useState(false)
  const viewMenuRef = useRef<HTMLDivElement>(null)
  const [sessionMenuOpen, setSessionMenuOpen] = useState(false)
  const sessionMenuRef = useRef<HTMLDivElement>(null)
  const [demoScenarioMenuOpen, setDemoScenarioMenuOpen] = useState(false)
  const demoScenarioMenuRef = useRef<HTMLDivElement>(null)
  const [lastDisplayMode, setLastDisplayMode] = useState<DisplayMode>(() => {
    const initial = readDefaultMode(`${pin}:defaultMode`)
    return initial === 'team' ? 'plane' : initial
  })
  const [openStyle] = useState<'float' | 'dock'>('dock')
  const [chatDockOpen, setChatDockOpen] = useState(() => (chatDock?.getSnapshot().mode ?? 'closed') !== 'closed')
  const [retainedComposer, setRetainedComposer] = useState<SessionReference | null>(null)
  const [retainComposerError, setRetainComposerError] = useState<string | null>(null)
  const autoEnsuredRootRef = useRef(false)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const [runState, setRunState] = useState<Stage3RunState>({ phase: 'idle', sessionId: '' })
  const [elapsedSec, setElapsedSec] = useState(0)
  const [composerPreviewOpen, setComposerPreviewOpen] = useState(false)
  const [groupRoleId, setGroupRoleId] = useState<string>('')
  const [activeComposerRoleId, setActiveComposerRoleId] = useState<string>('')
  const [dispatchOpen, setDispatchOpen] = useState(false)
  const [dispatchInstruction, setDispatchInstruction] = useState('')
  const [dispatchDeliverables, setDispatchDeliverables] = useState('')
  const [dispatchAcceptance, setDispatchAcceptance] = useState('')
  const [dispatchBackground, setDispatchBackground] = useState<DispatchBackground>({ project: '', page: '', action: '' })
  const [dispatchRefKeys, setDispatchRefKeys] = useState<string[]>([])
  const [dispatchReceipt, setDispatchReceipt] = useState<DispatchReceipt | null>(null)
  const [dispatchAttempted, setDispatchAttempted] = useState(false)
  const dispatchDialogRef = useRef<HTMLDivElement>(null)
  const dispatchTextareaRef = useRef<HTMLTextAreaElement>(null)
  const dispatchReturnFocusRef = useRef<HTMLElement | null>(null)
  const dispatchSubmittingRef = useRef(false)

  useEffect(() => {
    if (!chatDock) { setChatDockOpen(false); return undefined }
    const sync = () => setChatDockOpen(chatDock.getSnapshot().mode !== 'closed')
    sync()
    return chatDock.subscribe?.(sync)
  }, [chatDock])

  useEffect(() => {
    if (runState.phase !== 'running' || !runState.startedAt) {
      setElapsedSec(0)
      return undefined
    }
    const update = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - (runState.startedAt ?? Date.now())) / 1000)))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [runState.phase, runState.startedAt])

  // Ensure a real root session exists when the official host services are mounted,
  // so the native floating composer renders immediately instead of an empty button.
  useEffect(() => {
    if (chatDockOpen || root || autoEnsuredRootRef.current || !sessions || !SessionProvider || !renderSlot) {
      return undefined
    }
    const existing = readRootSessions(sessions)
    if (existing.length > 0 && existing[0]?.id) {
      autoEnsuredRootRef.current = true
      try { localStorage.setItem(pin, existing[0].id) } catch { /* ignore */ }
      setRoot(existing[0].id)
      return undefined
    }
    const timer = window.setTimeout(() => {
      if (!alive.current || autoEnsuredRootRef.current) return
      const pinned = (() => { try { return localStorage.getItem(pin) || '' } catch { return '' } })()
      if (pinned) {
        autoEnsuredRootRef.current = true
        setRoot(pinned)
        return
      }
      const recheck = readRootSessions(sessions)
      if (recheck.length > 0 && recheck[0]?.id) {
        autoEnsuredRootRef.current = true
        try { localStorage.setItem(pin, recheck[0].id) } catch { /* ignore */ }
        setRoot(recheck[0].id)
        return
      }
      autoEnsuredRootRef.current = true
      nativeRpc<{ sessionId: string; agentPreset?: string }>('session/create', {
        request: { agentPreset: TEAM_LEAD_PRESET },
      })
        .then((created) => {
          if (!alive.current || !created?.sessionId) return
          nativeRpc('agentTeams/setEnabled', { agentId: created.sessionId, enabled: true }).catch(() => {})
          try { localStorage.setItem(pin, created.sessionId) } catch { /* ignore */ }
          setRoot(created.sessionId)
        })
        .catch(() => {
          autoEnsuredRootRef.current = false
        })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [chatDockOpen, root, sessions, SessionProvider, renderSlot, pin])

  // Mount and refresh are read-only. Only a pinned or explicitly chosen root may be retained.
  const alive = useRef(true)
  const busy = useRef(false)
  const request = useRef<AbortController | null>(null)
  const sequence = useRef(0)
  const previous = useRef<Projection | null>(null)
  const members = projection?.members ?? []
  const tasks = projection?.tasks ?? []
  const { template: liveTemplate, boundMembers, bindings } = useMemo(
    () => buildNativeTeam(projection ? root : '', projection?.members ?? [], projection?.tasks ?? [], projection?.agentPreset, running), [root, projection, running],
  )
  const occupied = members.length > 0 || tasks.length > 0
  const preview = useMemo(() => previewTeam(plan, quickKind), [plan, quickKind])
  const template = mode === 'plane' && (fresh || !occupied && (!root || projection?.agentPreset === TEAM_LEAD_PRESET)) ? preview : liveTemplate
  const targetMember = members.find(m => m.id === targetId && m.mode === 'continuable')
  const roles = template.roles
  const role = roles.find(item => item.id === selected) ?? roles[0]
  const member = role && template !== preview ? boundMembers[role.id] : undefined
  const enabled = projection?.enabled === true
  const state = error ? 'error' : !root ? 'unbound' : !projection ? 'loading' : enabled ? 'ready' : 'disabled'

  const visibleMemberIds = useMemo(() => (projection?.members ?? []).map(item => item.id), [projection])
  const routingOptions = useMemo(
    () => ({ preview: template === preview, visibleMemberIds }),
    [template, preview, visibleMemberIds],
  )
  const groupResolved = useMemo(
    () => (groupRoleId ? resolveAgentEntry(groupRoleId, roles, boundMembers, root, routingOptions) : null),
    [groupRoleId, roles, boundMembers, root, routingOptions],
  )
  const composerResolved = useMemo(
    () => (activeComposerRoleId ? resolveAgentEntry(activeComposerRoleId, roles, boundMembers, root, routingOptions) : null),
    [activeComposerRoleId, roles, boundMembers, root, routingOptions],
  )
  const activeComposerTarget = useMemo(() => {
    if (mode === 'group' && groupResolved?.isContinuable && groupResolved.sessionTarget) {
      return groupResolved.sessionTarget
    }
    if (mode !== 'group' && composerResolved?.isContinuable && composerResolved.sessionTarget) {
      return composerResolved.sessionTarget
    }
    return root || null
  }, [mode, groupResolved, composerResolved, root])
  const activeComposerKey = useMemo(() => {
    if (!activeComposerTarget) return ''
    if (typeof activeComposerTarget === 'string') return activeComposerTarget
    return `${activeComposerTarget.parentSessionId}:${activeComposerTarget.childSessionId}`
  }, [activeComposerTarget])
  const activeComposerSessionId = useMemo(() => {
    if (!activeComposerTarget) return ''
    return typeof activeComposerTarget === 'string' ? activeComposerTarget : activeComposerTarget.childSessionId
  }, [activeComposerTarget])

  // Explicit "按当前架构派工" form: compiled only from the user-confirmed fields
  // below plus optional verified context; recipient is always the current lead.
  const dispatchReferences = useMemo(() => dispatchContext?.references ?? [], [dispatchContext])
  const dispatchSelectedReferences = useMemo(
    () => dispatchReferences.filter((_, index) => dispatchRefKeys.includes(String(index))),
    [dispatchReferences, dispatchRefKeys],
  )
  const dispatchInput = useMemo<TeamDispatchInput>(() => ({
    instruction: dispatchInstruction,
    architecture: plan,
    ...(plan === 'quick' ? { quickKind } : {}),
    project: dispatchBackground.project,
    pageLabel: dispatchBackground.page,
    ...(dispatchContext?.pageId ? { pageId: dispatchContext.pageId } : {}),
    action: dispatchBackground.action,
    ...(dispatchContext?.templateId ? { templateId: dispatchContext.templateId } : {}),
    ...(dispatchContext?.templateName ? { templateName: dispatchContext.templateName } : {}),
    ...(dispatchContext?.roleId ? { roleId: dispatchContext.roleId } : {}),
    ...(dispatchContext?.roleName ? { roleName: dispatchContext.roleName } : {}),
    references: dispatchSelectedReferences,
    deliverables: splitDispatchLines(dispatchDeliverables),
    acceptance: splitDispatchLines(dispatchAcceptance),
  }), [dispatchInstruction, plan, quickKind, dispatchBackground, dispatchContext, dispatchSelectedReferences, dispatchDeliverables, dispatchAcceptance])
  const dispatchIssues = useMemo(() => validateTeamDispatchInput(dispatchInput), [dispatchInput])
  const dispatchPreview = useMemo(() => previewTeamDispatch(dispatchInput), [dispatchInput])
  const dispatchNewRoundRequired = occupied && !fresh && Boolean(root)
  const dispatchBlockers = useMemo(
    () => [
      ...dispatchIssues,
      ...(dispatchNewRoundRequired ? ['当前工作群已有成员或任务，直接派工会被拒绝；请先勾选「改为新建一轮」，旧群不会被重排。'] : []),
    ],
    [dispatchIssues, dispatchNewRoundRequired],
  )

  // Retain the active session ONLY while chatDock is closed so two editable
  // composers for the same session never coexist.
  useEffect(() => {
    if (chatDockOpen || !activeComposerTarget || typeof sessions?.retain !== 'function' || !SessionProvider || !renderSlot) {
      setRetainedComposer(null)
      setRetainComposerError(null)
      return undefined
    }
    let reference: SessionReference | null = null
    let cancelled = false
    setRetainComposerError(null)
    try {
      reference = sessions.retain(activeComposerTarget, { source: 'no996ChatDock', facets: { conversation: true } })
      setRetainedComposer(reference)
      Promise.resolve(reference.ready).catch((err: unknown) => {
        if (cancelled) return
        setRetainComposerError(describe(err))
      })
    } catch (err) {
      setRetainedComposer(null)
      setRetainComposerError(describe(err))
      return undefined
    }
    return () => {
      cancelled = true
      try { reference?.release() } catch { /* already released */ }
      setRetainedComposer(current => current === reference ? null : current)
    }
  }, [chatDockOpen, activeComposerKey, sessions, SessionProvider, renderSlot])

  useLayoutEffect(() => {
    alive.current = true
    const style = document.createElement('style')
    style.textContent = boardCss + '\n' + groupCss
    document.head.appendChild(style)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => {
      alive.current = false
      request.current?.abort()
      style.remove()
      motion.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    const sync = () => {
      setRoots(readRootSessions(sessions))
      const rows = sessions?.list?.getSnapshot?.()?.byId ?? {}
      const ids = new Set(Object.keys(rows).filter(id => rows[id]?.running === true))
      sessionStatus?.getSnapshot().forEach((status, id) => {
        if (status.running === true) ids.add(id)
        else if (status.running === false) ids.delete(id)
      })
      setRunning([...ids])
    }
    sync()
    const stopList = sessions?.list?.subscribe?.(sync)
    const stopStatus = sessionStatus?.subscribe(sync)
    return () => { stopList?.(); stopStatus?.() }
  }, [sessions, sessionStatus])

  const refresh = useCallback(async () => {
    if (!root || busy.current || request.current) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const next = await getTeamProjection(root, controller.signal, previous.current?.members)
      if (controller.signal.aborted) return
      // Transfer only on an actual reassignment or a completed dependency followed by a claim.
      const before = previous.current
      if (before?.enabled && next.enabled) {
        const prior = new Map(before.tasks.map(task => [task.id, task]))
        const finished = new Set(next.tasks.filter(task => task.status === 'completed').map(task => task.id))
        const known = new Map(next.members.map(m => [m.id, m.label || m.name || '成员']))
        known.set(root, '主管')
        for (const task of next.tasks) {
          const old = prior.get(task.id)
          const source = old?.blockedBy?.map(id => prior.get(id)).find(item => item?.ownerId && item.status !== 'completed' && finished.has(item.id))
          const from = old?.ownerId ?? source?.ownerId, to = task.ownerId
          if (!from || !to || from === to || !known.has(from) || !known.has(to)) continue
          setTransfer({ from, to, taskId: task.id, seq: ++sequence.current, label: `${known.get(from)} → ${known.get(to)}` })
          break
        }
      } else setTransfer(undefined)
      previous.current = next
      setProjection(next)
      setError('')
    } catch (e) {
      if (!controller.signal.aborted) { previous.current = null; setError(describe(e)); setProjection(null); setTransfer(undefined) }
    } finally {
      if (request.current === controller) { request.current = null; setLoading(false) }
    }
  }, [root])

  useEffect(() => {
    if (!root) return
    void refresh()
    const resume = () => { if (!document.hidden) void refresh() }
    const timer = setInterval(resume, 4000)
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('online', resume)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', resume); window.removeEventListener('online', resume) }
  }, [root, refresh])

  useEffect(() => {
    if (!transfer) return
    const timer = setTimeout(() => setTransfer(undefined), 4000)
    return () => clearTimeout(timer)
  }, [transfer])

  function remember(id: string) {
    if (alive.current) {
      request.current?.abort()
      request.current = null
      previous.current = null
      setRoot(id); setLoading(false); setError(''); setNotice(''); setProjection(null)
      setTransfer(undefined); setDetail(false); select('lead'); setPanel(false)
      setDispatchError(''); setTargetId(''); setFresh(false)
      setDispatchReceipt(null)
    }
    if (id) localStorage.setItem(pin, id)
    else localStorage.removeItem(pin)
  }

  function openChat(id: string, child?: NativeMember) {
    if (!id) return
    if (child && child.mode !== 'continuable') { setNotice('该成员不可续聊，请由主管处理'); return }
    const target = child ? { parentSessionId: id, childSessionId: child.id, mode: 'continuable' as const } : id
    try {
      if (chatDock) chatDock.open({ target, presentation: openStyle, label: child ? child.name || child.label || '成员' : '团队主管' })
      else if (uiWorkspace?.openSession) uiWorkspace.openSession(target)
      else setNotice('当前环境无法打开指定会话。')
    } catch (e) { setNotice(describe(e)) }
  }

  async function start(instruction = ''): Promise<StartOutcome> {
    const explicit = instruction.trim().length > 0
    if (busy.current) return { ok: false, error: '正在处理团队请求，请稍候，不要重复提交。' }
    busy.current = true
    if (explicit) dispatchSubmittingRef.current = true
    setStarting(true); setError(''); setNotice('')
    if (explicit) { setDispatchError(''); setDispatchReceipt(null) }
    request.current?.abort(); request.current = null; setLoading(false)
    try {
      const run = async (): Promise<StartOutcome | undefined> => {
        if (!alive.current) return undefined
        // Another tab may already have created the root while this tab was waiting.
        const pinned = localStorage.getItem(pin) || ''
        if (pinned !== root) throw new Error('其他窗口已切换工作群，请刷新后确认。')
        const result = await startTeamRoot(fresh && explicit ? '' : root, remember)
        if (!alive.current) return undefined
        if (!explicit) {
          return {
            ok: true, rootId: result.rootId, startedTeam: true, projection: result.projection,
            ...(result.unconfirmed ? { notice: '团队已开启，但保存结果未确认，请稍后核对。' } : {}),
          }
        }
        const { rootId, projection: current } = result
        if (current.agentPreset !== TEAM_LEAD_PRESET || current.members.length || current.tasks.length) {
          throw new Error('此会话不是空白主管会话。请选择「新一轮」或直接与成员续聊，本次未派工。')
        }
        const receipt = await initializeTeam(rootId, plan, instruction, quickKind)
        try { localStorage.setItem(`${pin}:plan:${rootId}`, plan) } catch { /* Host data remains authoritative. */ }
        if (!alive.current) return undefined
        const accepted: DispatchReceipt = {
          sessionId: receipt.sessionId,
          taskIds: [...receipt.taskIds],
          architecture: plan,
          architectureName: TEAM_ARCHITECTURES[plan].name,
        }
        // Receipt from the existing initializeTeam response; admission, not completion.
        setDispatchReceipt(accepted)
        setNotice(`已受理 ${receipt.taskIds.length} 项任务，可在工作群查看进度。`)
        try {
          const projection = await getTeamProjection(rootId)
          return {
            ok: true, rootId, startedTeam: true, receipt: accepted, projection,
            ...(result.unconfirmed ? { notice: '团队已开启，但保存结果未确认，请稍后核对。' } : {}),
          }
        } catch (refreshError) {
          return { ok: true, rootId, startedTeam: true, receipt: accepted, refreshError: describe(refreshError) }
        }
      }
      const result = navigator.locks ? await navigator.locks.request(pin, run) : await run()
      if (!result || !alive.current) return { ok: false, error: '页面状态已变化，请回到工作群核对受理结果。' }
      if (!result.ok) {
        if (explicit) setDispatchError(`${result.error} 请先核对工作群，系统不会自动重发。`)
        else setError(result.error)
        return result
      }
      if (result.projection) {
        previous.current = result.projection
        setProjection(result.projection)
      }
      if (result.notice) setNotice(result.notice)
      if (result.refreshError) {
        if (explicit) setNotice(`派工回执已接收，但刷新团队进度失败：${result.refreshError}。请稍后在任务看板核对，不要重复派工。`)
        else setError(`已开启团队，但读取团队失败：${result.refreshError}`)
      }
      if (!explicit) openChat(result.rootId)
      return result
    } catch (e) {
      const message = describe(e)
      if (alive.current) {
        if (explicit) setDispatchError(`${message} 请先核对工作群，系统不会自动重发。`)
        else setError(message)
      }
      return { ok: false, error: message }
    } finally {
      busy.current = false
      if (explicit) dispatchSubmittingRef.current = false
      if (alive.current) setStarting(false)
    }
  }

  const openMain = () => { if (root) openChat(root); else setPanel(true) }
  const openMember = (id: string) => {
    if (id === root) return openMain()
    const child = members.find(item => item.id === id)
    if (!child) { setNotice('该成员已不在当前团队，请刷新团队或由主管处理'); return }
    const memberRole = roles.find(item => boundMembers[item.id]?.id === child.id)
    if (memberRole) {
      const resolved = resolveAgentEntry(memberRole.id, roles, boundMembers, root, routingOptions)
      if (!resolved?.sessionTarget) {
        setNotice(resolved?.unavailableReason ?? '该成员不可续聊，请由主管处理')
        return
      }
    }
    openChat(root, child)
  }
  const openAgentChat = useCallback((roleId: string, presentation: ChatDockPresentation = openStyle) => {
    const resolved = resolveAgentEntry(roleId, roles, boundMembers, root, routingOptions)
    if (!resolved) { setNotice('未找到该岗位，请刷新后重试。'); return }
    if (!resolved.sessionTarget) {
      if (resolved.isLead) { setPanel(true); return }
      setNotice(resolved.unavailableReason ?? '该成员目前不可直接对话，请由主管处理')
      return
    }
    try {
      if (chatDock) chatDock.open({ target: resolved.sessionTarget, presentation, label: resolved.recipientLabel ?? resolved.displayLabel })
      else if (uiWorkspace?.openSession) uiWorkspace.openSession(resolved.sessionTarget)
      else setNotice('当前环境无法打开指定会话。')
    } catch (e) { setNotice(describe(e)) }
  }, [roles, boundMembers, root, routingOptions, openStyle, chatDock, uiWorkspace])

  const syncSelectRole = useCallback((roleId: string) => {
    select(roleId)
    if (!chatDockOpen || !chatDock || !root) return
    const resolved = resolveAgentEntry(roleId, roles, boundMembers, root, routingOptions)
    if (resolved?.sessionTarget && (resolved.isRootTarget || resolved.isContinuable)) {
      try {
        chatDock.open({ target: resolved.sessionTarget, presentation: chatDock.getSnapshot().mode === 'dock' ? 'dock' : 'float', label: resolved.recipientLabel ?? resolved.displayLabel })
      } catch { /* ignore */ }
      return
    }
    if (resolved) setNotice(resolved.unavailableReason ?? '该成员目前不可直接对话，请由主管处理')
  }, [chatDockOpen, chatDock, root, roles, boundMembers, routingOptions])

  const selectGroupMemberInline = useCallback((roleId: string) => {
    setGroupRoleId(roleId)
    if (roleId) select(roleId)
    // Scheme A: clicking a member (or the group chat) inside Work Group opens
    // its official exclusive conversation directly inline, yielding any open
    // floating/docked ChatDock so the pane is never blank or occluded.
    if (chatDockOpen && chatDock) {
      try { chatDock.close() } catch { /* ignore */ }
    }
    if (roleId && root) {
      const resolved = resolveAgentEntry(roleId, roles, boundMembers, root, routingOptions)
      if (resolved && !resolved.isLead && !resolved.isContinuable) {
        setNotice(resolved.unavailableReason ?? '该成员目前不可直接对话，请由主管处理')
      }
    }
  }, [chatDockOpen, chatDock, root, roles, boundMembers, routingOptions])

  const activateAgent = useCallback((roleId: string) => {
    const resolved = resolveAgentEntry(roleId, roles, boundMembers, root, routingOptions)
    select(roleId)
    if (!resolved) {
      requestAnimationFrame(() => focusOfficialComposer(surfaceRef.current))
      return
    }
    if (!resolved.sessionTarget) {
      setActiveComposerRoleId('')
      if (!resolved.isLead) setNotice(resolved.unavailableReason ?? '该成员目前不可直接对话，请由主管处理')
      requestAnimationFrame(() => {
        requestAnimationFrame(() => focusOfficialComposer(surfaceRef.current))
      })
      return
    }
    if (chatDockOpen && chatDock) {
      try {
        chatDock.open({
          target: resolved.sessionTarget,
          presentation: chatDock.getSnapshot().mode === 'dock' ? 'dock' : 'float',
          label: resolved.recipientLabel ?? resolved.displayLabel,
        })
      } catch { /* ignore */ }
      return
    }
    if (resolved.isContinuable) {
      setActiveComposerRoleId(roleId)
    } else {
      setActiveComposerRoleId('')
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => focusOfficialComposer(surfaceRef.current))
    })
  }, [roles, boundMembers, root, routingOptions, chatDockOpen, chatDock])

  function openDispatch(trigger?: HTMLElement | null) {
    if (busy.current) return
    dispatchReturnFocusRef.current = trigger
      ?? (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null)
    setDispatchError('')
    setDispatchAttempted(false)
    setDispatchBackground({
      project: dispatchContext?.project ?? '',
      page: dispatchContext?.pageLabel ?? '',
      action: dispatchContext?.action ?? '',
    })
    setDispatchRefKeys(dispatchReferences.flatMap((reference, index) => (
      reference.authorized === true && reference.isolated !== true ? [String(index)] : []
    )))
    setDispatchOpen(true)
  }

  function closeDispatch() {
    if (dispatchSubmittingRef.current || busy.current) return
    setDispatchOpen(false)
    const target = dispatchReturnFocusRef.current
    dispatchReturnFocusRef.current = null
    requestAnimationFrame(() => { try { target?.focus?.() } catch { /* ignore */ } })
  }

  async function submitDispatch() {
    setDispatchAttempted(true)
    if (dispatchSubmittingRef.current || busy.current) return
    const issues = validateTeamDispatchInput(dispatchInput)
    if (issues.length) return
    let compiled = ''
    try {
      compiled = compileTeamDispatchInstruction(dispatchInput)
    } catch (error) {
      setDispatchError(describe(error))
      return
    }
    dispatchSubmittingRef.current = true
    let outcome: StartOutcome
    try {
      outcome = await start(compiled)
    } finally {
      dispatchSubmittingRef.current = false
    }
    if (!alive.current) return
    if (outcome.ok) {
      setDispatchInstruction('')
      setDispatchDeliverables('')
      setDispatchAcceptance('')
      setDispatchOpen(false)
      dispatchReturnFocusRef.current = null
    }
  }

  const handleRunStateChange = useCallback((next: Stage3RunState) => {
    setRunState(next)
  }, [])

  const openDetail = (id: string, trigger?: HTMLElement | null) => {
    focusRef.current = trigger ?? document.activeElement as HTMLElement
    syncSelectRole(id); setDetail(true)
  }
  const closeDetail = () => { setDetail(false); focusRef.current?.focus() }
  const openPage = (pageId: string, roleId: string, source: 'detail' | 'node' = 'node') => {
    const canonicalPageId = normalizeBusinessPageId(pageId)
    if (!openBusinessPage(canonicalPageId, { roleId, templateId: template.id, source })) {
      setNotice(`「${PAGE_TABS[canonicalPageId] ?? '创作页'}」尚未接入当前空间`)
    }
  }
  useEffect(() => {
    if (detail) closeRef.current?.focus()
    if (!detail && !panel) return
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (panel) { setPanel(false); panelTrigger.current?.focus() }
      else closeDetail()
    }
    const outside = (event: PointerEvent) => { if (!panelRef.current?.contains(event.target as Node)) setPanel(false) }
    window.addEventListener('keydown', escape)
    window.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', escape); window.removeEventListener('pointerdown', outside) }
  }, [detail, panel])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!dispatchOpen) return undefined
    const frame = requestAnimationFrame(() => dispatchTextareaRef.current?.focus())
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (dispatchSubmittingRef.current || busy.current) return
      event.preventDefault()
      event.stopPropagation()
      closeDispatch()
    }
    window.addEventListener('keydown', escape, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', escape, true)
    }
  }, [dispatchOpen])

  useEffect(() => {
    if (!moreOpen && !viewMenuOpen && !sessionMenuOpen && !demoScenarioMenuOpen) return undefined
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (moreOpen && moreRef.current && !moreRef.current.contains(target)) setMoreOpen(false)
      if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) setViewMenuOpen(false)
      if (sessionMenuOpen && sessionMenuRef.current && !sessionMenuRef.current.contains(target)) setSessionMenuOpen(false)
      if (demoScenarioMenuOpen && demoScenarioMenuRef.current && !demoScenarioMenuRef.current.contains(target)) setDemoScenarioMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        setViewMenuOpen(false)
        setSessionMenuOpen(false)
        setDemoScenarioMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen, viewMenuOpen, sessionMenuOpen, demoScenarioMenuOpen])

  const openDockWithPresentation = useCallback((presentation: ChatDockPresentation) => {
    const targetIdForRun = runState.sessionId || root
    if (chatDock && targetIdForRun) {
      chatDock.open({ target: targetIdForRun, presentation })
      return
    }
    openMain()
  }, [chatDock, runState.sessionId, root])

  const activeRunLabel = useMemo(() => {
    if (runState.phase === 'error') {
      return `执行异常：${runState.errorText || '展开查看详情'}`
    }
    const activeTask = tasks.find((t) => t.status === 'in_progress')
    if (runState.phase === 'done') {
      return activeTask?.subject ? `已完成 · ${activeTask.subject}` : '本轮执行完成，点击展开记录'
    }
    if (runState.phase !== 'running') return ''
    if (activeTask?.subject) {
      const owner = activeTask.ownerName ? `${activeTask.ownerName} · ` : ''
      return `正在执行 · ${owner}${activeTask.subject}`
    }
    const runningMember = members.find((m) => running.includes(m.id))
    if (runningMember) {
      return `正在执行 · ${runningMember.label || runningMember.name || '协作处理中…'}`
    }
    if (composerResolved?.isContinuable) {
      return `正在执行 · ${composerResolved.displayLabel}`
    }
    return '正在执行 · 当前对话处理中…'
  }, [runState.phase, runState.errorText, tasks, members, running, composerResolved])

  useEffect(() => {
    if (chatDockOpen || mode === 'group' || !activeComposerSessionId) {
      publishStage3ComposerDock(null)
      return undefined
    }
    publishStage3ComposerDock({
      sessionId: activeComposerSessionId,
      phase: runState.phase,
      label: activeRunLabel,
      elapsedSec,
      previewOpen: composerPreviewOpen,
      onTogglePreview: () => setComposerPreviewOpen((v) => !v),
      onOpenDock: () => openDockWithPresentation('dock'),
      onOpenFloat: () => openDockWithPresentation('float'),
      onDismiss: () => {
        setRunState({ phase: 'idle', sessionId: '' })
        setComposerPreviewOpen(false)
      },
    })
    return () => {
      publishStage3ComposerDock(null)
    }
  }, [
    chatDockOpen,
    mode,
    activeComposerSessionId,
    runState.phase,
    activeRunLabel,
    elapsedSec,
    composerPreviewOpen,
    openDockWithPresentation,
  ])

  useEffect(() => {
    setComposerPreviewOpen(false)
  }, [activeComposerKey])

  function choosePlan(id: TeamArchitecture) {
    setPlan(id); setPanel(false); setDetail(false); select('lead'); setTargetId('')
    setFresh(occupied || (!!root && projection?.agentPreset !== TEAM_LEAD_PRESET))
  }

  const shared = { template, roles, members, tasks, boundMembers, onOpenMember: openMember, onOpenConversation: openMain }
  const islandTasks = useMemo(() => projection?.tasks.filter(t => t.status === 'in_progress') ?? [], [projection])
  const lists = { ...shared, boundSessionId: root, projectionEnabled: enabled, projectionError: error || null,
    projectionLoading: loading, onSelectRole: select, onOpenDetail: openDetail, onRefreshProjection: refresh }
  const workSnapshot = useMemo(() => ({ status: state, rootSessionId: root, templateId: template.id, error: error || undefined }), [state, root, template.id, error])
  const activity = useMemo(() => ({ runningSessionIds: !projection?.enabled ? [] : running.filter(id => id === root || projection.members.some(m => m.id === id)) }), [running, root, projection])
  const acceptTransfer = useCallback(({ seq }: {seq: number}) => setTransfer(current => current?.seq === seq ? undefined : current), [])
  const demoSnapshot = useMemo(() => (demoEnabled ? projectDemoSnapshot(demoState) : null), [demoEnabled, demoState])
  const demoBoard = useMemo(() => (demoSnapshot ? buildDemoBoardData(demoSnapshot) : null), [demoSnapshot])
  const workspaceTelemetry = useWorkspaceTelemetry({
    enabled: !demoEnabled,
    rootSessionId: root,
    active: mode === 'panorama',
  })
  const liveSnapshot = useMemo(() => buildLiveOrchestrationSnapshot({
    template,
    roles,
    boundMembers,
    tasks,
    runningSessionIds: activity.runningSessionIds,
    rootSessionId: root,
    architectureName: TEAM_ARCHITECTURES[plan].name,
    transfer,
    telemetry: workspaceTelemetry.telemetry,
    extraLogs: workspaceTelemetry.extraLogs,
    extraReviews: workspaceTelemetry.extraReviews,
  }), [
    template,
    roles,
    boundMembers,
    tasks,
    activity.runningSessionIds,
    root,
    plan,
    transfer,
    workspaceTelemetry.telemetry,
    workspaceTelemetry.extraLogs,
    workspaceTelemetry.extraReviews,
  ])
  const orchestration = demoSnapshot ?? liveSnapshot
  const selectedAgentNode = useMemo(
    () => (selected ? orchestration.agents.find((a) => a.roleId === selected) : undefined)
      ?? (role ? orchestration.agents.find((a) => a.roleId === role.id) : undefined),
    [orchestration.agents, role, selected],
  )
  const detailRole = useMemo(() => {
    if (demoEnabled && selectedAgentNode) {
      return {
        id: selectedAgentNode.roleId,
        name: selectedAgentNode.name,
        duty: selectedAgentNode.currentAction,
        brief: `${selectedAgentNode.roleTitle} · ${selectedAgentNode.currentAction}`,
        presetId: selectedAgentNode.presetId,
        workstation: selectedAgentNode.workstation,
        handoffTo: selectedAgentNode.handoffTo ? [...selectedAgentNode.handoffTo] : [],
      }
    }
    return role
  }, [demoEnabled, selectedAgentNode, role])

  const openScenarioEditor = () => {
    setScenarioDraft(JSON.stringify(activeScenario, null, 2))
    setScenarioDraftError('')
    setScenarioEditorOpen(true)
  }

  const applyScenarioDraft = () => {
    const validated = validateScenarioJson(scenarioDraft)
    if (!validated.ok) {
      setScenarioDraftError(validated.error)
      return
    }
    setCustomScenario(validated.scenario)
    setDemoScenarioId('custom')
    setDemoState(createDemoState(validated.scenario))
    setScenarioEditorOpen(false)
    setScenarioDraftError('')
    try { localStorage.setItem(`${pin}:demoScenario`, JSON.stringify(validated.scenario)) } catch { /* ignore */ }
    setNotice(`已替换演示剧本：${validated.scenario.title}`)
  }

  const resetScenarioDraft = () => {
    setCustomScenario(null)
    setDemoScenarioId(BUILTIN_DEMO_SCENARIOS[0].id)
    setDemoState(createDemoState(BUILTIN_DEMO_SCENARIOS[0]))
    setScenarioEditorOpen(false)
    try { localStorage.removeItem(`${pin}:demoScenario`) } catch { /* ignore */ }
    setNotice('已恢复默认演示剧本')
  }

  return <section className="no996-wb no996-s3" data-no996-brand-root="" data-stage3-root="" data-stage3-mode={mode}
    data-stage3-bound-session={root} data-stage3-view={mode} aria-label="不加班 · 总控台">
    <div className="no996-s3__surface" ref={surfaceRef}>
      <h1 className="no996-s3-srOnly">总控台</h1>
      <div className="no996-s3__topBar">
        <div className="no996-s3__archWrap" ref={panelRef}>
          <button className="no996-s3__archTrigger" ref={panelTrigger} aria-haspopup="dialog" aria-expanded={panel}
            data-stage3-team-state={state} onClick={() => setPanel(!panel)}>
            <span className="no996-s3__archTriggerText">{fresh ? '新一轮 · ' : ''}{TEAM_ARCHITECTURES[plan].name}</span>
            <ChevronDown size={14} strokeWidth={2} className="no996-s3__archTriggerChevron" aria-hidden="true" />
          </button>
          {panel && <div className="no996-s3__archPop" role="dialog" aria-label="工作群设置">
            <div className="no996-s3__archPopHead"><strong>{occupied ? '为新一轮选择架构' : '团队架构'}</strong><span>切换不中断任务</span></div>
            <div className="no996-s3__archList">
              {(Object.keys(TEAM_ARCHITECTURES) as TeamArchitecture[]).map(id => {
                const item = TEAM_ARCHITECTURES[id]
                const ArchIcon = ARCH_ICONS[id]
                const selectedArch = plan === id
                return <button key={id} type="button" className={`no996-s3__archItem${selectedArch ? ' is-selected' : ''}`}
                  aria-pressed={selectedArch} data-team-plan={id} disabled={starting} onClick={() => choosePlan(id)}>
                  <span className="no996-s3__archItemIcon" aria-hidden="true"><ArchIcon size={15} strokeWidth={1.9} /></span>
                  <span className="no996-s3__archItemBody">
                    <span className="no996-s3__archItemTitle">
                      <strong>{item.name}</strong>
                      <span className="no996-s3__archItemCount">{item.steps.length + 1} 角色</span>
                      {defaultPlan === id && <span className="no996-s3__archDefaultBadge">默认</span>}
                    </span>
                    <span className="no996-s3__archItemDesc">{item.description}</span>
                  </span>
                  <span className="no996-s3__archItemCheck" aria-hidden="true">
                    {selectedArch ? <Check size={15} strokeWidth={2.2} /> : null}
                  </span>
                </button>
              })}
            </div>
            <div className="no996-s3__archSep" role="separator" />
            <button className="no996-s3__archSetDefault" disabled={plan === defaultPlan} onClick={() => {
              try { localStorage.setItem(`${pin}:default`, plan); setDefaultPlan(plan) } catch { setNotice('浏览器未允许保存偏好。') }
            }}>{plan === defaultPlan ? '当前已是默认架构' : `设「${TEAM_ARCHITECTURES[plan].name}」为默认`}</button>
            <div className="no996-s3__sessionPick" ref={sessionMenuRef} style={{ position: 'relative' }}>
              <span>主会话</span>
              <button
                type="button"
                className="no996-s3__select"
                data-stage3-session-select=""
                aria-haspopup="listbox"
                aria-expanded={sessionMenuOpen}
                disabled={starting}
                onClick={() => setSessionMenuOpen((v) => !v)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, textAlign: 'left', cursor: starting ? 'not-allowed' : 'pointer' }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {(() => {
                    if (!root) return '新工作群（不删除原会话）'
                    const found = roots.find(s => s.id === root)
                    if (!found) return `当前工作群 · #${root.slice(-6)}`
                    return `${found.displayTitle || found.title || '工作群'} · ${formatSessionMeta(found)}`
                  })()}
                </span>
                <ChevronDown size={13} strokeWidth={2} style={{ flex: 'none', opacity: 0.7, transform: sessionMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' }} />
              </button>
              {sessionMenuOpen ? (
                <div
                  role="listbox"
                  aria-label="选择主会话"
                  style={{
                    position: 'absolute', left: 0, right: 0, top: 'calc(100% + 4px)', zIndex: 90,
                    maxHeight: 240, overflowY: 'auto', padding: 4, borderRadius: 12,
                    border: '1px solid var(--s3-border)', background: 'var(--s3-surface)',
                    boxShadow: '0 14px 36px rgba(15, 23, 42, 0.14)',
                    display: 'flex', flexDirection: 'column', gap: 2,
                  }}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={!root}
                    className={`no996-s3__archItem${!root ? ' is-selected' : ''}`}
                    style={{ padding: '7px 9px', borderRadius: 8, fontSize: 12 }}
                    onClick={() => {
                      setSessionMenuOpen(false)
                      try { remember(''); setPlan(defaultPlan) } catch (e) { setNotice(describe(e)) }
                    }}
                  >
                    <span style={{ flex: 1, fontWeight: !root ? 600 : 500 }}>新工作群（不删除原会话）</span>
                    {!root ? <Check size={13} strokeWidth={2.2} /> : null}
                  </button>
                  {root && !roots.some(s => s.id === root) ? (
                    <button
                      type="button"
                      role="option"
                      aria-selected={true}
                      className="no996-s3__archItem is-selected"
                      style={{ padding: '7px 9px', borderRadius: 8, fontSize: 12 }}
                      onClick={() => setSessionMenuOpen(false)}
                    >
                      <span style={{ flex: 1, fontWeight: 600 }}>当前工作群 · #{root.slice(-6)}</span>
                      <Check size={13} strokeWidth={2.2} />
                    </button>
                  ) : null}
                  {roots.map((s, i) => {
                    const isSelected = root === s.id
                    const title = s.displayTitle || s.title || `会话 ${i + 1}`
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`no996-s3__archItem${isSelected ? ' is-selected' : ''}`}
                        style={{ padding: '7px 9px', borderRadius: 8, fontSize: 12, gap: 6 }}
                        onClick={() => {
                          setSessionMenuOpen(false)
                          try { remember(s.id); setPlan(readPlan(`${pin}:plan:${s.id}`) ?? defaultPlan) } catch (e) { setNotice(describe(e)) }
                        }}
                      >
                        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: isSelected ? 600 : 500 }}>
                          {title}
                        </span>
                        <span style={{ flex: 'none', fontSize: 10.5, color: 'var(--s3-ink-3)' }}>{formatSessionMeta(s)}</span>
                        {isSelected ? <Check size={13} strokeWidth={2.2} style={{ flex: 'none' }} /> : null}
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>
            <div className="no996-s3__archFoot">
              <button className="no996-s3__btn" onClick={openPlugins}>管理插件</button>
              <button className="no996-s3__btn" disabled={!root || loading} onClick={() => void refresh()}>刷新团队</button>
            </div>
          </div>}
        </div>
        <button
          type="button"
          className="no996-s3__dispatchTrigger"
          data-stage3-dispatch-open="top"
          disabled={starting}
          onClick={(event) => openDispatch(event.currentTarget)}
          title="按当前架构向团队主管派工：先预览并确认，确认后只派发一次（独立于官方输入框）"
          style={{
            appearance: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px',
            borderRadius: 999, border: '1px solid var(--s3-accent)', background: 'var(--s3-accent)', color: 'var(--s3-on-accent)',
            boxShadow: '0 6px 16px -10px color-mix(in srgb, var(--s3-accent) 65%, transparent)', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
            cursor: starting ? 'not-allowed' : 'pointer', opacity: starting ? 0.6 : 1,
          }}
        >
          <Send size={13} strokeWidth={1.9} aria-hidden="true" />
          <span>按当前架构派工</span>
        </button>
        <div className="no996-s3__hudBar no996-s3__hudBar--top">
          <div className="no996-s3__moreWrap" ref={viewMenuRef}>
            <button
              type="button"
              id={`no996-s3-tab-${lastDisplayMode}`}
              data-stage3-mode-tab={lastDisplayMode}
              className={`no996-s3__mode${mode !== 'team' ? ' is-active' : ''}`}
              aria-haspopup="menu"
              aria-expanded={viewMenuOpen}
              onClick={() => setViewMenuOpen((v) => !v)}
            >
              {(() => {
                const entry = DISPLAY_MODES.find(([id]) => id === (mode === 'team' ? lastDisplayMode : mode)) ?? DISPLAY_MODES[0]
                const EntryIcon = entry[2]
                return (
                  <>
                    <EntryIcon size={14} />
                    <span>{entry[1]}</span>
                    <ChevronDown size={13} strokeWidth={2} style={{ opacity: 0.85, transform: viewMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }} />
                  </>
                )
              })()}
            </button>
            {viewMenuOpen ? (
              <div className="no996-s3__archPop no996-s3__viewPop" role="menu" aria-label="切换展示形式">
                <div className="no996-s3__archPopHead">
                  <strong>展示形式</strong>
                  <span>点星标设为默认</span>
                </div>
                <div className="no996-s3__archList">
                  {DISPLAY_MODES.map(([id, label, Icon, desc]) => {
                    const isActive = mode === id
                    const isDefault = defaultMode === id
                    return (
                      <div key={id} className={`no996-s3__viewRow${isActive ? ' is-selected' : ''}`}>
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={isActive}
                          className="no996-s3__viewRowMain"
                          onClick={() => {
                            setMode(id)
                            setLastDisplayMode(id)
                            setDetail(false)
                            setViewMenuOpen(false)
                          }}
                        >
                          <span className="no996-s3__archItemIcon" aria-hidden="true">
                            <Icon size={15} strokeWidth={1.9} />
                          </span>
                          <span className="no996-s3__archItemBody">
                            <span className="no996-s3__archItemTitle">
                              <strong>{label}</strong>
                              {isDefault ? <span className="no996-s3__archDefaultBadge">默认</span> : null}
                            </span>
                            <span className="no996-s3__archItemDesc">{desc}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`no996-s3__starBtn${isDefault ? ' is-default' : ''}`}
                          aria-label={isDefault ? `${label}已是默认视图` : `将${label}设为默认视图`}
                          title={isDefault ? '当前默认视图' : '设为默认视图'}
                          onClick={(e) => {
                            e.stopPropagation()
                            try {
                              localStorage.setItem(`${pin}:defaultMode`, id)
                              setDefaultMode(id)
                              setNotice(`已将「${label}」设为默认视图`)
                            } catch {
                              setNotice('浏览器未允许保存偏好。')
                            }
                          }}
                        >
                          <Star size={14} strokeWidth={1.9} fill={isDefault ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            id="no996-s3-tab-team"
            data-stage3-mode-tab="team"
            className={`no996-s3__mode${mode === 'team' ? ' is-active' : ''}`}
            aria-pressed={mode === 'team'}
            onClick={() => { setMode('team'); setDetail(false); setViewMenuOpen(false) }}
          >
            <Users size={14} />
            <span>我的团队</span>
          </button>
          <span className="no996-s3__hudSep" aria-hidden="true" />
          <div className="no996-s3__moreWrap" ref={moreRef}>
            <button type="button" className="no996-s3__moreBtn" aria-label="更多操作" aria-haspopup="menu" aria-expanded={moreOpen}
              onClick={() => setMoreOpen(v => !v)}>
              <MoreHorizontal size={16} />
            </button>
            {moreOpen && <div className="no996-s3__hudMenu is-down" role="menu" aria-label="本页操作">
              <button
                type="button"
                role="menuitem"
                className="no996-s3__hudMenuItem"
                disabled={mode === defaultMode}
                onClick={() => {
                  setMoreOpen(false)
                  try {
                    localStorage.setItem(`${pin}:defaultMode`, mode)
                    setDefaultMode(mode)
                    setNotice(`已将「${modes.find(([id]) => id === mode)?.[1] ?? mode}」设为默认视图`)
                  } catch {
                    setNotice('浏览器未允许保存偏好。')
                  }
                }}
              >
                {mode === defaultMode ? '当前已是默认视图' : `设「${modes.find(([id]) => id === mode)?.[1] ?? mode}」为默认`}
              </button>
              <div className="no996-s3__hudMenuSep" role="separator" />
              <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                onClick={() => { setMoreOpen(false); setPanel(true) }}>切换主会话</button>
              <button type="button" role="menuitem" className="no996-s3__hudMenuItem" disabled={!root || loading}
                onClick={() => { setMoreOpen(false); void refresh() }}>刷新团队任务</button>
              <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                onClick={() => { setMoreOpen(false); openPlugins() }}>管理插件</button>
            </div>}
          </div>
        </div>
        {(() => {
          const memberTarget = Boolean(composerResolved?.isContinuable && composerResolved.sessionTarget)
          const recipientLabel = memberTarget && composerResolved
            ? `将发给：${composerResolved.displayLabel}`
            : root
              ? '将发给：团队主管'
              : '未连接主管'
          const recipientTitle = memberTarget && composerResolved
            ? `将发给：${composerResolved.displayLabel}（可续聊成员的专属会话）`
            : root
              ? '将发给：团队主管（官方输入框的普通对话，不会按 @ 文本派单）'
              : '尚未连接团队主管'
          return (
            <div
              className="no996-s3__composerRecipient"
              data-stage3-composer-recipient={memberTarget ? 'member' : root ? 'lead' : 'none'}
              title={recipientTitle}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 10px',
                borderRadius: 999, border: '1px solid var(--s3-border)',
                background: 'color-mix(in srgb, var(--s3-surface) 92%, transparent)',
                color: 'var(--s3-ink-2)', fontSize: 11.5, lineHeight: 1, whiteSpace: 'nowrap',
                flex: 'none',
              }}
            >
              <span style={{
                width: 6, height: 6, borderRadius: '50%', flex: 'none',
                background: memberTarget ? '#0d9488' : root ? '#16a34a' : '#94a3b8',
              }} aria-hidden="true" />
              <span style={{ color: root || memberTarget ? 'var(--s3-ink)' : 'var(--s3-ink-2)', fontWeight: 500 }}>
                {recipientLabel}
              </span>
            </div>
          )
        })()}
      </div>
      <div className="no996-s3__main">
        <div className={`no996-s3__stage no996-s3__stage--${mode}`} data-stage3-mode={mode} id="no996-s3-stage" role="tabpanel" aria-labelledby={`no996-s3-tab-${mode}`}>
          {mode === 'group' ? (
            <GroupWork
              {...lists}
              architectureName={TEAM_ARCHITECTURES[plan].name}
              selectedRole={role ?? null}
              selectedMember={member}
              runningSessionIds={activity.runningSessionIds}
              activeGroupRoleId={groupRoleId}
              onSelectGroupRole={selectGroupMemberInline}
              onOpenDispatch={openDispatch}
              dispatchBusy={starting}
              onOpenAgentChat={(roleId, presentation) => openAgentChat(roleId, presentation)}
              chatDockOpen={chatDockOpen}
              onCloseChatDock={() => chatDock?.close()}
              retainedSession={retainedComposer}
              activeSessionKey={activeComposerKey}
              retainError={retainComposerError}
              SessionProvider={SessionProvider}
              renderSlot={renderSlot}
              onRunStateChange={handleRunStateChange}
              orchestration={orchestration}
            />
          ) : null}
          {mode === 'team' && <TeamWork {...lists} selectedRoleId={role?.id} onOpenArchitectures={() => setPanel(true)} />}
          {mode === 'panorama' && (
            <PanoramaCanvas
              snapshot={orchestration}
              selectedRoleId={demoEnabled ? selected : role?.id}
              storageKey={`${pin}:pano`}
              telemetryLoading={workspaceTelemetry.loading}
              useReducedMotion={reduced}
              onSelectRole={(id) => {
                // Panorama mode omits the right-side RoleDetail drawer to keep the full cockpit crisp and unsqueezed.
                select(id)
              }}
              onDecideReview={demoEnabled ? (reviewId, decision) => {
                setDemoState((prev) => decideDemoReview(prev, reviewId, decision))
              } : undefined}
              onOpenPanel={openPanel}
              onOpenTeam={() => { setMode('team'); setDetail(false) }}
              onOpenCanvas={() => { setMode('plane'); setLastDisplayMode('plane'); setDetail(false) }}
              onOpenTaskBoard={() => { setMode('group'); setLastDisplayMode('group'); setDetail(false) }}
            />
          )}
          {mode === 'plane' && (
            <BoardCanvas
              {...(demoEnabled && demoBoard ? {
                template: demoBoard.template,
                roles: demoBoard.roles,
                members: demoBoard.members,
                boundMembers: demoBoard.boundMembers,
                tasks: demoBoard.tasks,
                runningSessionIds: demoBoard.runningSessionIds,
                selectedRoleId: selected,
                loading: false,
                onOpenMember: openMember,
                onOpenConversation: openMain,
              } : {
                ...shared,
                ...(template === preview ? { boundMembers: {}, members: [], tasks: [] } : {}),
                runningSessionIds: activity.runningSessionIds,
                selectedRoleId: role?.id,
                loading: loading && !projection,
              })}
              useReducedMotion={reduced}
              onSelectRole={openDetail}
              onActivateRole={activateAgent}
              onOpenTaskBoard={() => setMode('group')}
              onOpenTeam={id => { select(id); setMode('team') }}
              onOpenPage={openPage}
            />
          )}
          {mode === 'island' && <div className="no996-s3__islandWrap" data-stage3-island-wrap="">
            <Stage3Island template={template} roles={roles} members={members} selectedRoleId={demoEnabled ? selected : role?.id} isPreview={!root && !demoEnabled} adopted={!!root || demoEnabled}
              onSelectRole={id => { select(id); openDetail(id) }} onActivateRole={activateAgent} onOpenMember={openMember} transfer={transfer} onTransfer={acceptTransfer}
              spaceId={spaceId ?? null} rootSessionId={root} workSnapshot={workSnapshot} tasks={islandTasks} activity={activity}
              bindings={bindings} onRetryWork={refresh} orchestration={orchestration} />
          </div>}
        </div>
        {detail && detailRole && <RoleDetail role={detailRole} templateId={demoEnabled ? activeScenario.id : template.id} member={demoEnabled ? undefined : member} tasks={demoEnabled ? [] : tasks} projectionEnabled={enabled || demoEnabled}
          pageNotice={notice || null} closeButtonRef={closeRef} onClose={closeDetail} onOpenMember={openMember} onOpenConversation={openMain}
          onOpenPage={id => openPage(id, detailRole.id, 'detail')} agentNode={selectedAgentNode} isDemo={demoEnabled} onOpenPanel={openPanel} />}
      </div>
      <button
        type="button"
        className={`no996-s3__demoCorner${demoEnabled ? ' is-active' : ''}`}
        data-stage3-demo-toggle=""
        aria-pressed={demoEnabled}
        onClick={() => {
          setDemoEnabled((prev) => {
            const next = !prev
            if (next) {
              setDemoPlaying(true)
              setDemoState(createDemoState(activeScenario))
            }
            return next
          })
          setDetail(false)
        }}
        title="切换演示模式（纯前端可替换剧本数据，联动平面指挥 / 3D 空间 / 工作群三视图）"
      >
        <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
        <span>{demoEnabled ? '退出演示' : '演示模式'}</span>
      </button>
      {scenarioEditorOpen ? (
        <div style={DISPATCH_OVERLAY_STYLE} role="dialog" aria-modal="true" aria-label="替换演示剧本 JSON">
          <div style={DISPATCH_CARD_STYLE}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 15 }}>替换演示剧本数据（JSON）</strong>
              <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={() => setScenarioEditorOpen(false)}><X size={14} /></button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--s3-ink-2)' }}>
              所有部门名称（如商务部、老板部）、岗位节点、步骤、工具调用与最终汇报均可直接修改替换，仅保存在当前浏览器本地。
            </p>
            <textarea
              value={scenarioDraft}
              onChange={(e) => setScenarioDraft(e.currentTarget.value)}
              spellCheck={false}
              style={{ width: '100%', minHeight: 300, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 11.5, lineHeight: 1.5, padding: 10, borderRadius: 10, border: '1px solid var(--s3-border)', background: 'var(--s3-bg)', color: 'var(--s3-ink)', boxSizing: 'border-box' }}
            />
            {scenarioDraftError ? <div role="alert" style={{ color: '#dc2626', fontSize: 12 }}>{scenarioDraftError}</div> : null}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={resetScenarioDraft}>恢复默认剧本</button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={() => setScenarioEditorOpen(false)}>取消</button>
                <button type="button" className="no996-s3__btn no996-s3__btn--small no996-s3__btn--primary" data-stage3-demo-apply="" onClick={applyScenarioDraft}>应用并立即生效</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <div className="no996-s3__toasts" aria-live="polite">
        {dispatchError && <div className="no996-s3__toast is-error" role="alert">{dispatchError}
          <button className="no996-s3__link" onClick={() => { setDispatchError(''); setMode('group'); void refresh() }}>核对任务</button></div>}
        {error && <div className="no996-s3__toast is-error" role="alert">{error}
          <button className="no996-s3__link" onClick={root ? refresh : openPlugins}>{root ? '重新读取' : '管理插件'}</button></div>}
        {notice && <div className="no996-s3__toast">{notice}</div>}
        {transfer && mode !== 'island' && <div className="no996-s3__toast">任务交接：{transfer.label}
          <button className="no996-s3__link" onClick={() => setMode('island')}>查看 3D 空间</button></div>}
        {projection && !enabled && !starting && <div className="no996-s3__toast">当前会话未开启团队模式
          {projection.agentPreset === TEAM_LEAD_PRESET ? <button className="no996-s3__link" onClick={() => void start()}>开启团队</button>
            : <button className="no996-s3__link" onClick={openMain}>前往原会话设置</button>}</div>}
      </div>
      {!chatDockOpen && mode !== 'group' ? (
      <footer className="no996-s3__hud">
        {demoEnabled ? (
          <div
            data-stage3-demo-bar=""
            role="toolbar"
            aria-label="演示模式控制台"
            className="no996-s3__demoBarInline"
          >
            <span className="no996-s3__demoBarBadge">
              演示 {demoState.stageIndex + 1}/{demoState.scenario.stages.length}
            </span>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={() => setDemoState((p) => stepDemoBackward(p))} aria-label="上一步"><SkipBack size={12} /></button>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-demo-play="" onClick={() => setDemoPlaying((v) => !v)} aria-label={demoPlaying ? '暂停' : '播放'}>
              {demoPlaying ? <Pause size={12} /> : <Play size={12} />}
              <span>{demoPlaying ? '暂停' : '播放'}</span>
            </button>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-demo-next="" onClick={() => setDemoState((p) => stepDemoForward(p, demoLoop))} aria-label="下一步"><SkipForward size={12} /></button>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={() => setDemoState(createDemoState(activeScenario))} aria-label="重置"><RotateCcw size={12} /></button>
            <label className="no996-s3__demoBarLoop">
              <input type="checkbox" checked={demoLoop} onChange={(e) => setDemoLoop(e.currentTarget.checked)} />
              <span>循环</span>
            </label>
            <div ref={demoScenarioMenuRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <button
                type="button"
                aria-label="切换演示剧本"
                aria-haspopup="listbox"
                aria-expanded={demoScenarioMenuOpen}
                onClick={() => setDemoScenarioMenuOpen((v) => !v)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5, height: 26, borderRadius: 999,
                  border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', color: 'var(--s3-ink)',
                  fontSize: 11.5, fontWeight: 500, padding: '0 9px', cursor: 'pointer', whiteSpace: 'nowrap',
                }}
              >
                <span>{demoScenarioId === 'custom' && customScenario ? '自定义剧本' : activeScenario.title.replace(/^AI 团队协作全景 · /, '')}</span>
                <ChevronDown size={12} strokeWidth={2} style={{ opacity: 0.7, transform: demoScenarioMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' }} />
              </button>
              {demoScenarioMenuOpen ? (
                <div
                  role="listbox"
                  aria-label="演示剧本列表"
                  style={{
                    position: 'absolute', left: 0, bottom: 'calc(100% + 8px)', zIndex: 90,
                    minWidth: 180, padding: 4, borderRadius: 12,
                    border: '1px solid var(--s3-border)', background: 'var(--s3-surface)',
                    boxShadow: '0 14px 36px rgba(15, 23, 42, 0.14)',
                    display: 'flex', flexDirection: 'column', gap: 2,
                  }}
                >
                  {[
                    ...BUILTIN_DEMO_SCENARIOS.map((s) => ({ id: s.id, label: s.title.replace(/^AI 团队协作全景 · /, '') })),
                    ...(customScenario ? [{ id: 'custom', label: '自定义剧本' }] : []),
                  ].map((opt) => {
                    const isSelected = demoScenarioId === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`no996-s3__archItem${isSelected ? ' is-selected' : ''}`}
                        style={{ padding: '6px 9px', borderRadius: 8, fontSize: 12, gap: 6, whiteSpace: 'nowrap' }}
                        onClick={() => {
                          setDemoScenarioId(opt.id)
                          setDemoScenarioMenuOpen(false)
                        }}
                      >
                        <span style={{ flex: 1, fontWeight: isSelected ? 600 : 500 }}>{opt.label}</span>
                        {isSelected ? <Check size={13} strokeWidth={2.2} /> : null}
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-demo-edit="" onClick={openScenarioEditor}>
              <Code2 size={12} />
              <span>替换剧本 JSON</span>
            </button>
          </div>
        ) : null}
        {composerResolved?.isContinuable && mode !== 'team' ? (
          <div className="no996-s3__hudMeta">
            <div className="no996-s3__mentionBar" role="status" aria-label="当前直连智能体">
              <span className="no996-s3__mentionChip" style={{ cursor: 'default' }}>
                <span className="no996-s3__mentionDot" aria-hidden="true" />
                <span>当前直连：{composerResolved.displayLabel}</span>
              </span>
              <button
                type="button"
                className="no996-s3__mentionChip"
                onClick={() => setActiveComposerRoleId('')}
              >
                切回团队主管
              </button>
            </div>
          </div>
        ) : null}
        {starting ? (
          <div className="no996-runBar is-running" role="status" aria-live="polite" style={{ margin: 0, width: 'min(640px, 100%)', boxSizing: 'border-box' }}>
            <div className="no996-runBar__main">
              <span className="no996-runBar__text">正在按「{TEAM_ARCHITECTURES[plan].name}」准备并执行…</span>
            </div>
            <div className="no996-runBar__actions">
              <button type="button" className="no996-runBar__btn" onClick={() => openMain()}>展开过程</button>
            </div>
          </div>
        ) : null}
        {retainedComposer && SessionProvider && renderSlot ? (
          <div
            className="no996-s3__nativeComposer"
            data-stage3-native-composer=""
            data-stage3-compact-preview={composerPreviewOpen ? 'true' : undefined}
          >
            <SessionProvider key={activeComposerKey || root || 'lead'} session={retainedComposer}>
              {renderSlot('no996.stage3.composer', {
                showTranscript: false,
                previewOpen: composerPreviewOpen,
                onPromptSubmitted: () => {
                  if (demoEnabled) setDemoPlaying(true)
                },
                onRunStateChange: handleRunStateChange,
              })}
            </SessionProvider>
          </div>
        ) : (
          <button
            type="button"
            className="no996-s3__nativeComposerFallback"
            onClick={() => openMain()}
          >
            {root ? '打开官方对话' : '选择已有工作群'}
          </button>
        )}
      </footer>
      ) : null}
      {dispatchOpen ? (
        <div
          className="no996-s3__dispatchOverlay"
          data-stage3-dispatch-overlay=""
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeDispatch() }}
          style={DISPATCH_OVERLAY_STYLE}
        >
          <div
            ref={dispatchDialogRef}
            className="no996-s3__dispatchDialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="no996-s3-dispatch-title"
            data-stage3-dispatch-dialog=""
            tabIndex={-1}
            style={DISPATCH_CARD_STYLE}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <strong id="no996-s3-dispatch-title" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.35 }}>按当前架构派工</strong>
                <span style={{ fontSize: 12, color: 'var(--s3-ink-2)', lineHeight: 1.5 }}>独立于官方对话输入框：先填写并核对指令，确认后只派发一次。</span>
              </div>
              <button type="button" className="no996-s3__moreBtn" aria-label="关闭派工确认" title="关闭" disabled={starting} onClick={closeDispatch}>
                <X size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {dispatchReceipt ? (
              <div data-stage3-dispatch-last-receipt="" style={{ padding: '7px 10px', borderRadius: 10, border: '1px solid #b9e2cc', background: '#e9f8f0', color: '#14603f', fontSize: 11.5, lineHeight: 1.55 }}>
                上次派工回执：已受理 {dispatchReceipt.taskIds.length} 项任务（{dispatchReceipt.architectureName}，任务 {dispatchReceipt.taskIds.join('、')}）。受理不代表任务已完成。
              </div>
            ) : null}

            <div data-stage3-dispatch-recipient="" style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--s3-border)', background: 'var(--s3-surface-hi)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <span style={DISPATCH_PILL_PRIMARY}>将发给：团队主管</span>
                <span style={DISPATCH_PILL}>当前架构：{TEAM_ARCHITECTURES[plan].name}</span>
                {plan === 'quick' ? <span style={DISPATCH_PILL}>类型：{quickKind === 'image' ? '图片创作' : '文本创作'}</span> : null}
              </div>
              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: 'var(--s3-ink-2)' }}>
                {TEAM_ARCHITECTURES[plan].description}。{fresh || !root
                  ? '确认后将新建空白主管会话并派工，不改动现有工作群。'
                  : occupied
                    ? '当前工作群已有成员或任务，直接确认会被后端拒绝；请勾选下方「改为新建一轮」。'
                    : '确认后由当前主管会话一次性派工；若该会话已有对话、成员或任务，后端会拒绝，不会重排旧群。'}
              </p>
              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: 'var(--s3-ink-2)' }}>
                分工：{TEAM_ARCHITECTURES[plan].steps.map(step => `${step.name}${step.after.length ? `（前置：${step.after.map(id => TEAM_ARCHITECTURES[plan].steps.find(item => item.id === id)?.name ?? id).join('、')}）` : ''}`).join('；')}
              </p>
              {dispatchNewRoundRequired ? (
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, lineHeight: 1.55, color: 'var(--s3-ink)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={false} disabled={starting} data-stage3-dispatch-new-round="" onChange={() => setFresh(true)} style={{ marginTop: 3 }} />
                  <span>改为新建一轮空白主管会话（旧群保持不变）</span>
                </label>
              ) : null}
            </div>

            <label style={DISPATCH_FIELD_STYLE}>
              <span style={DISPATCH_LABEL_STYLE}>工作指令 <span style={{ color: 'var(--s3-accent)' }}>*</span></span>
              <textarea
                ref={dispatchTextareaRef}
                data-stage3-dispatch-instruction=""
                aria-label="工作指令"
                value={dispatchInstruction}
                onChange={(event) => { setDispatchInstruction(event.currentTarget.value); if (dispatchError) setDispatchError('') }}
                placeholder="写明任务对象、目标、数量、风格与禁忌。例如：为通勤杯新品写 3 条小红书标题，每条不超过 20 字，不使用绝对化用语。"
                rows={4}
                maxLength={DISPATCH_LIMITS.instruction}
                disabled={starting}
                style={{ ...DISPATCH_INPUT_STYLE, minHeight: 96, resize: 'vertical', lineHeight: 1.6 }}
              />
              <span style={{ alignSelf: 'flex-end', fontSize: 11, color: 'var(--s3-ink-3)' }}>{dispatchInstruction.trim().length}/{DISPATCH_LIMITS.instruction}</span>
            </label>

            <details style={{ border: '1px solid var(--s3-border)', borderRadius: 12, padding: '8px 12px', background: 'var(--s3-surface)' }}>
              <summary style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600, lineHeight: 1.5 }}>交付物、验收标准与背景（可选）</summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  <label style={DISPATCH_FIELD_STYLE}>
                    <span style={DISPATCH_LABEL_STYLE}>交付物（每行一项）</span>
                    <textarea
                      data-stage3-dispatch-deliverables=""
                      aria-label="交付物"
                      value={dispatchDeliverables}
                      onChange={(event) => setDispatchDeliverables(event.currentTarget.value)}
                      placeholder="留空则按当前架构生成默认交付清单"
                      rows={3}
                      disabled={starting}
                      style={{ ...DISPATCH_INPUT_STYLE, resize: 'vertical' }}
                    />
                  </label>
                  <label style={DISPATCH_FIELD_STYLE}>
                    <span style={DISPATCH_LABEL_STYLE}>验收标准（每行一项）</span>
                    <textarea
                      data-stage3-dispatch-acceptance=""
                      aria-label="验收标准"
                      value={dispatchAcceptance}
                      onChange={(event) => setDispatchAcceptance(event.currentTarget.value)}
                      placeholder="留空则使用默认验收清单（含架构对应的审核/图片要求）"
                      rows={3}
                      disabled={starting}
                      style={{ ...DISPATCH_INPUT_STYLE, resize: 'vertical' }}
                    />
                  </label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                  <label style={DISPATCH_FIELD_STYLE}>
                    <span style={DISPATCH_LABEL_STYLE}>项目（背景，选填）</span>
                    <input
                      data-stage3-dispatch-project=""
                      aria-label="项目背景"
                      type="text"
                      value={dispatchBackground.project}
                      onChange={(event) => setDispatchBackground(current => ({ ...current, project: event.currentTarget.value }))}
                      placeholder="例如：通勤杯新品"
                      disabled={starting}
                      style={DISPATCH_INPUT_STYLE}
                    />
                  </label>
                  <label style={DISPATCH_FIELD_STYLE}>
                    <span style={DISPATCH_LABEL_STYLE}>页面 / 业务页（选填）</span>
                    <input
                      data-stage3-dispatch-page=""
                      aria-label="页面背景"
                      type="text"
                      value={dispatchBackground.page}
                      onChange={(event) => setDispatchBackground(current => ({ ...current, page: event.currentTarget.value }))}
                      placeholder="例如：产品定位"
                      disabled={starting}
                      style={DISPATCH_INPUT_STYLE}
                    />
                  </label>
                  <label style={DISPATCH_FIELD_STYLE}>
                    <span style={DISPATCH_LABEL_STYLE}>动作（选填）</span>
                    <input
                      data-stage3-dispatch-action=""
                      aria-label="动作背景"
                      type="text"
                      value={dispatchBackground.action}
                      onChange={(event) => setDispatchBackground(current => ({ ...current, action: event.currentTarget.value }))}
                      placeholder="例如：生成定位草案"
                      disabled={starting}
                      style={DISPATCH_INPUT_STYLE}
                    />
                  </label>
                </div>
                {dispatchReferences.length > 0 ? (
                  <fieldset data-stage3-dispatch-references="" style={{ margin: 0, border: '1px solid var(--s3-border)', borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <legend style={{ padding: '0 4px', fontSize: 12, fontWeight: 600 }}>本轮资料（仅勾选的已授权资料写入指令）</legend>
                    {dispatchReferences.map((reference, index) => {
                      const key = String(index)
                      const usable = reference.authorized === true && reference.isolated !== true
                      const checked = dispatchRefKeys.includes(key)
                      return (
                        <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, lineHeight: 1.5, opacity: usable ? 1 : 0.65 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!usable || starting}
                            data-stage3-dispatch-reference={key}
                            onChange={(event) => {
                              const on = event.currentTarget.checked
                              setDispatchRefKeys(current => on ? [...new Set([...current, key])] : current.filter(item => item !== key))
                            }}
                            style={{ marginTop: 3 }}
                          />
                          <span style={{ minWidth: 0 }}>
                            <span>{reference.label || `参考资料 ${index + 1}`}</span>
                            <span style={{ color: 'var(--s3-ink-3)' }}>
                              {reference.isolated === true ? ' · 需要隔离，不能随全体成员共用的团队指令发出' : reference.authorized !== true ? ' · 尚未授权，不能附带' : reference.detail ? ` · ${reference.detail}` : ' · 已授权'}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </fieldset>
                ) : null}
                {dispatchContext?.templateName || dispatchContext?.templateId || dispatchContext?.roleName || dispatchContext?.roleId ? (
                  <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.55, color: 'var(--s3-ink-3)' }}>
                    来源参考（仅作背景，不改变收件人）：{[dispatchContext.templateName || dispatchContext.templateId, dispatchContext.roleName || dispatchContext.roleId].filter(Boolean).join(' · ')}
                  </p>
                ) : null}
              </div>
            </details>

            {dispatchError ? (
              <div role="alert" data-stage3-dispatch-error="" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12, lineHeight: 1.55 }}>
                {dispatchError}
              </div>
            ) : null}
            {(dispatchAttempted || dispatchInstruction.trim().length > 0 || dispatchNewRoundRequired) && dispatchBlockers.length > 0 ? (
              <ul data-stage3-dispatch-issues="" role="alert" style={{ margin: 0, padding: '8px 10px 8px 26px', borderRadius: 10, border: '1px solid #f1d39b', background: '#fff7e6', color: '#7d4c00', fontSize: 12, lineHeight: 1.55 }}>
                {dispatchBlockers.map(issue => <li key={issue}>{issue}</li>)}
              </ul>
            ) : null}

            <div style={DISPATCH_FIELD_STYLE}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span style={DISPATCH_LABEL_STYLE}>派工指令预览 <span style={{ fontWeight: 500, color: 'var(--s3-ink-3)', fontSize: 11.5 }}>（确认后原样作为 instruction 交给现有派工流程）</span></span>
                <span style={{ fontSize: 11, color: 'var(--s3-ink-3)' }}>
                  {dispatchPreview.usedDefaultDeliverables ? '交付物使用默认清单' : '交付物使用自定义清单'} · {dispatchPreview.usedDefaultAcceptance ? '验收使用默认清单' : '验收使用自定义清单'}
                  {dispatchPreview.includedReferences > 0 ? ` · 已授权资料 ${dispatchPreview.includedReferences} 项` : ''}
                </span>
              </div>
              <pre
                data-stage3-dispatch-preview=""
                aria-label="派工指令预览"
                style={{
                  margin: 0, padding: '10px 12px', maxHeight: 210, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                  borderRadius: 10, border: '1px solid var(--s3-border)', background: 'var(--s3-surface-hi)', color: 'var(--s3-ink)',
                  fontFamily: 'var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)', fontSize: 11.5, lineHeight: 1.65,
                }}
              >
                {dispatchPreview.text}
              </pre>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, lineHeight: 1.5, color: 'var(--s3-ink-2)' }}>
                确认后只调用一次现有派工流程；成功后显示真实受理回执。若超时或冲突，请先核对任务看板，系统不会自动重发。
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
                <button type="button" className="no996-s3__btn" disabled={starting} onClick={closeDispatch}>取消</button>
                <button
                  type="button"
                  className="no996-s3__btn no996-s3__btn--primary"
                  data-stage3-dispatch-confirm=""
                  disabled={starting || dispatchBlockers.length > 0}
                  aria-busy={starting}
                  onClick={() => void submitDispatch()}
                >
                  <Send size={13} strokeWidth={1.9} aria-hidden="true" />
                  <span>{starting ? '正在派工…' : '确认派工（发给团队主管）'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  </section>
}
