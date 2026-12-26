import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatDockPresentation } from '../chat/state.ts'
import { getTeamProjection, dispatchTeamBatch, Stage3ApiError, startTeamRoot, teamRootKey, type NativeMember } from './api.ts'
import { registerTeamDockResolver } from '../chat/teamDock.ts'
import { markTeamEnabled, prepareTeamLead, withTeamLock } from './home/teamBootstrap.ts'
import { buildNativeTeam, previewTeam } from './nativeTeam.ts'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../shared/team-architectures.ts'
import { TEAM_LEAD_PRESET } from '../../../../../shared/team-presets.ts'
import { Stage3Island } from './Stage3Island.tsx'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import { acquireStage3SharedStyle } from './sharedUiLayer.ts'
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
import type { OrchestrationScenario } from './orchestration/types.ts'
import { PAGE_TABS, normalizeBusinessPageId, openBusinessPage } from './boardEntries.ts'
import { focusOfficialComposer, resolveAgentEntry } from './agentRouting.ts'
import {
  compileTeamDispatchInstruction,
  previewTeamDispatch,
  validateTeamDispatchInput,
  type TeamDispatchInput,
} from './dispatchInstruction.ts'
import { publishStage3ComposerDock } from './composerDockBridge.ts'
import type { Stage3RunState } from './Stage3ComposerHost.tsx'
import boardCss from './board.css'
import groupCss from './group.css'
import { DEFAULT_ARCHITECTURE, defaultDisplayModeFor, homeStorageKeys, stage3ModeLabel, type DisplayMode, type Stage3Mode } from './home/config.ts'
import type { DispatchBackground, DispatchReceipt, Projection, Stage3HomeProps, StartOutcome, Transfer } from './home/types.ts'
import {
  buildDemoBoardData,
  buildRoleDetail,
  describe,
  readDefaultMode,
  readPlan,
  readPlanForRoot,
  readSavedDemoScenario,
  resolveActiveRunLabel,
  resolveActiveScenario,
  resolveActiveTemplate,
  resolveBoundMember,
  resolveComposerRecipient,
  resolveDispatchNewRoundRequired,
  resolveHomeState,
  resolveIslandTasks,
  resolveRunningSessionIds,
  resolveSelectedRole,
  splitDispatchLines,
} from './home/model.ts'
import { useChatDockOpen } from './home/useChatDockOpen.ts'
import { useIsomorphicLayoutEffect } from './home/useIsomorphicLayoutEffect.ts'
import { useSessionRoster } from './home/useSessionRoster.ts'
import { TopBar } from './home/TopBar.tsx'
import { HomeToasts } from './home/HomeToasts.tsx'
import { ScenarioEditorDialog } from './home/ScenarioEditorDialog.tsx'
import { DispatchDialog } from './home/DispatchDialog.tsx'
import { HomeFooter } from './home/HomeFooter.tsx'
import { consumeStage3DispatchRequest, subscribeStage3DispatchRequests } from './home/stage3Requests.ts'
import { requestTaskCenterView, type TaskCenterOpenRequest } from './taskCenter/bridge.ts'
import { useWorkbenchScope } from './home/useWorkbenchScope.ts'

export type { NativeChatDockLike, Stage3HomeProps } from './home/types.ts'
/** One exact native root per selection. Keep only the pointer, never a second task board. */
export function Stage3Home(props: Stage3HomeProps) {
  return <SpaceHome key={teamRootKey(props.spaceId)} {...props} />
}

function SpaceHome({ sessions, sessionStatus, uiWorkspace, chatDock, spaceId, spaceLabel, hostOrigin, workspaces, dispatchContext, openPlugins, openPanel, SessionProvider, renderSlot }: Stage3HomeProps) {
  const pin = teamRootKey(spaceId)
  const keys = homeStorageKeys(pin)
  const nativeHome = !!(sessions && SessionProvider && renderSlot)
  const [root, setRoot] = useState(() => {
    if (nativeHome) return '' // Never mount a composer against an unverified legacy pointer.
    try { return localStorage.getItem(pin) || '' } catch { return '' }
  })
  const { roots, running } = useSessionRoster(sessions, sessionStatus)
  const { scopeIdentity, projectScope, projectDialogOpen, setProjectDialogOpen, projectLayer } = useWorkbenchScope({ spaceId, spaceLabel, hostOrigin, rootSessionId: root, workspaces, pickDirectory: uiWorkspace?.pickDirectory })
  const [defaultMode, setDefaultMode] = useState<Stage3Mode>(() => readDefaultMode(keys.defaultMode))
  const [mode, setMode] = useState<Stage3Mode>(() => readDefaultMode(keys.defaultMode))
  const [defaultPlan, setDefaultPlan] = useState<TeamArchitecture>(() => readPlan(keys.defaultPlan) ?? DEFAULT_ARCHITECTURE)
  const [plan, setPlan] = useState<TeamArchitecture>(() => readPlanForRoot(pin, root, defaultPlan))
  const [demoEnabled, setDemoEnabled] = useState(false)
  const [demoPlaying, setDemoPlaying] = useState(true)
  const [demoLoop, setDemoLoop] = useState(true)
  const [customScenario, setCustomScenario] = useState<OrchestrationScenario | null>(() => readSavedDemoScenario(pin))
  const [demoScenarioId, setDemoScenarioId] = useState<string>(() => BUILTIN_DEMO_SCENARIOS[0].id)
  const activeScenario = useMemo<OrchestrationScenario>(
    () => resolveActiveScenario(customScenario, demoScenarioId),
    [customScenario, demoScenarioId],
  )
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
  const [lastDisplayMode, setLastDisplayMode] = useState<DisplayMode>(() => defaultDisplayModeFor(readDefaultMode(keys.defaultMode)))
  const [showLogs, setShowLogs] = useState(false)
  const [openStyle] = useState<'float' | 'dock'>('dock')
  const chatDockOpen = useChatDockOpen(chatDock)
  const [retained, setRetained] = useState<{ key: string; session: SessionReference } | null>(null)
  const [retainComposerError, setRetainComposerError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(nativeHome)
  const [connectionError, setConnectionError] = useState('')
  const connectingLead = useRef<Promise<string> | null>(null)
  const binding = useRef({ id: root })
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
    if (runState.phase !== 'running' || !runState.startedAt) {
      setElapsedSec(0)
      return undefined
    }
    const update = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - (runState.startedAt ?? Date.now())) / 1000)))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [runState.phase, runState.startedAt])

  // Refresh is read-only; only initialization and explicit actions can change the binding.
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
  const preview = useMemo(() => previewTeam(plan), [plan])
  const template = resolveActiveTemplate({ mode, fresh, occupied, root, projection, preview, liveTemplate })
  const roles = template.roles
  const role = resolveSelectedRole(roles, selected)
  const member = resolveBoundMember({ role, template, preview, boundMembers })
  const enabled = projection?.enabled === true
  const state = resolveHomeState({ error, root, projection, enabled })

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
  const retainedComposer = retained?.key === activeComposerKey ? retained.session : null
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
  }), [dispatchInstruction, plan, dispatchBackground, dispatchContext, dispatchSelectedReferences, dispatchDeliverables, dispatchAcceptance])
  const dispatchIssues = useMemo(() => validateTeamDispatchInput(dispatchInput), [dispatchInput])
  const dispatchPreview = useMemo(() => previewTeamDispatch(dispatchInput), [dispatchInput])
  const dispatchNewRoundRequired = resolveDispatchNewRoundRequired(occupied, fresh, root)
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
      setRetained(null)
      setRetainComposerError(null)
      return undefined
    }
    let reference: SessionReference | null = null
    let cancelled = false
    setRetainComposerError(null)
    try {
      const retained: SessionReference = sessions.retain(activeComposerTarget, { source: 'no996ChatDock', facets: { conversation: true } })
      reference = retained
      setRetained({ key: activeComposerKey, session: retained })
      Promise.resolve(retained.ready).catch((err: unknown) => {
        if (cancelled) return
        setRetainComposerError(describe(err))
      })
    } catch (err) {
      setRetained(null)
      setRetainComposerError(describe(err))
      return undefined
    }
    return () => {
      cancelled = true
      try { reference?.release() } catch { /* already released */ }
      setRetained(current => current?.session === reference ? null : current)
    }
  }, [chatDockOpen, activeComposerKey, sessions, SessionProvider, renderSlot])
  useIsomorphicLayoutEffect(() => {
    alive.current = true
    const releaseShared = acquireStage3SharedStyle()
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
      style.remove(); releaseShared(); motion.removeEventListener('change', sync)
    }
  }, [])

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

  const bind = useCallback((id: string) => {
    if (alive.current) {
      binding.current = { id }
      request.current?.abort()
      request.current = null
      previous.current = null
      setRoot(id); setLoading(false); setError(''); setNotice(''); setProjection(null)
      setTransfer(undefined); setDetail(false); select('lead'); setPanel(false)
      setActiveComposerRoleId(''); setGroupRoleId(''); setRunState({ phase: 'idle', sessionId: id })
      setDispatchError(''); setFresh(false)
      setDispatchReceipt(null)
    }
  }, [])

  const connect = useCallback((selection?: string) => {
    if (connectingLead.current) return connectingLead.current
    if (busy.current) return Promise.resolve('')
    busy.current = true
    setConnecting(true); setConnectionError('')
    const operation = prepareTeamLead(pin, selection).then(result => {
      if (!alive.current) return ''
      if (localStorage.getItem(pin) !== result.rootId) throw new Error('工作群已切换，请重新读取。')
      bind(result.rootId)
      setPlan(readPlanForRoot(pin, result.rootId, defaultPlan))
      previous.current = result.projection
      setProjection(result.projection)
      if (result.unconfirmed) setNotice('团队已开启，但保存结果未确认，请稍后核对。')
      return result.rootId
    }).catch(error => {
      if (!alive.current) return ''
      if (selection && error instanceof Stage3ApiError && error.code === 'NON_LEAD_SESSION') {
        if (chatDock) chatDock.open({ target: selection, presentation: 'dock', label: '普通对话' })
        else uiWorkspace?.openSession?.(selection)
        setNotice('该会话不是团队主管，已保留当前工作群。')
      } else setConnectionError(describe(error))
      return ''
    }).finally(() => {
      busy.current = false
      connectingLead.current = null
      if (alive.current) setConnecting(false)
    })
    connectingLead.current = operation
    return operation
  }, [pin, bind, defaultPlan, chatDock, uiWorkspace])

  useEffect(() => {
    if (nativeHome && !root && !connectionError) void connect()
  }, [nativeHome, root, connectionError, connect])

  useIsomorphicLayoutEffect(() => {
    if (!nativeHome) return
    return registerTeamDockResolver(async () => {
      const id = connectingLead.current ? await connectingLead.current : binding.current.id || await connect()
      const target = binding.current
      if (!alive.current || !id || target.id !== id || busy.current) throw new Error('请先确认总控台团队连接状态。')
      const current = await getTeamProjection(id)
      if (!alive.current || target !== binding.current || busy.current || localStorage.getItem(pin) !== id) {
        throw new Error('工作群已切换，请重试。')
      }
      if (current.agentPreset !== TEAM_LEAD_PRESET || !current.enabled) throw new Error('团队尚未开启，请在总控台开启团队。')
      return id
    })
  }, [nativeHome, pin, connect])

  function remember(id: string) {
    localStorage.setItem(pin, id)
    bind(id)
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
        markTeamEnabled(pin, result.rootId)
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
        const receipt = await dispatchTeamBatch(rootId, plan, instruction)
        try { localStorage.setItem(keys.planForRoot(rootId), plan) } catch { /* Host data remains authoritative. */ }
        if (!alive.current) return undefined
        const accepted: DispatchReceipt = {
          sessionId: receipt.sessionId,
          taskIds: [...receipt.taskIds],
          architecture: plan,
          architectureName: TEAM_ARCHITECTURES[plan].name,
        }
        // Batch admission is not task completion.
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
      const result = await withTeamLock(pin, run)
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
    const outside = (event: PointerEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || panelTrigger.current?.contains(target)) return
      setPanel(false)
    }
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
      if (moreOpen && moreRef.current && !moreRef.current.contains(target) && !panelRef.current?.contains(target)) setMoreOpen(false)
      if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) setViewMenuOpen(false)
      if (sessionMenuOpen && sessionMenuRef.current && !sessionMenuRef.current.contains(target)) setSessionMenuOpen(false)
      if (demoScenarioMenuOpen && demoScenarioMenuRef.current && !demoScenarioMenuRef.current.contains(target)) setDemoScenarioMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      // With the architecture dialog open above the menu, Escape closes only
      // that dialog first; the next Escape can then close the menu.
      if (event.key === 'Escape' && !panel) {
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
  }, [moreOpen, viewMenuOpen, sessionMenuOpen, demoScenarioMenuOpen, panel])

  const openDockWithPresentation = useCallback((presentation: ChatDockPresentation) => {
    const targetIdForRun = runState.sessionId || root
    if (chatDock && targetIdForRun) {
      chatDock.open({ target: targetIdForRun, presentation })
      return
    }
    openMain()
  }, [chatDock, runState.sessionId, root])

  const activeRunLabel = useMemo(
    () => resolveActiveRunLabel({ runState, tasks, members, running, composerResolved }),
    [runState, tasks, members, running, composerResolved],
  )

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
    setPlan(id); setPanel(false); setDetail(false); select('lead')
    setFresh(occupied || (!!root && projection?.agentPreset !== TEAM_LEAD_PRESET))
  }

  const shared = { template, roles, members, tasks, boundMembers, onOpenMember: openMember, onOpenConversation: openMain }
  const islandTasks = useMemo(() => resolveIslandTasks(projection), [projection])
  const lists = { ...shared, boundSessionId: root, projectionEnabled: enabled, projectionError: error || null,
    projectionLoading: loading, onSelectRole: select, onOpenDetail: openDetail, onRefreshProjection: refresh }
  const workSnapshot = useMemo(() => ({ status: state, rootSessionId: root, templateId: template.id, error: error || undefined }), [state, root, template.id, error])
  const activity = useMemo(
    () => ({ runningSessionIds: resolveRunningSessionIds(projection, running, root) }),
    [running, root, projection],
  )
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
  const detailRole = useMemo(
    () => buildRoleDetail({ demoEnabled, selectedAgentNode, role }),
    [demoEnabled, selectedAgentNode, role],
  )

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
    try { localStorage.setItem(keys.demoScenario, JSON.stringify(validated.scenario)) } catch { /* ignore */ }
    setNotice(`已替换演示剧本：${validated.scenario.title}`)
  }

  const resetScenarioDraft = () => {
    setCustomScenario(null)
    setDemoScenarioId(BUILTIN_DEMO_SCENARIOS[0].id)
    setDemoState(createDemoState(BUILTIN_DEMO_SCENARIOS[0]))
    setScenarioEditorOpen(false)
    try { localStorage.removeItem(keys.demoScenario) } catch { /* ignore */ }
    setNotice('已恢复默认演示剧本')
  }

  const composerRecipient = useMemo(
    () => resolveComposerRecipient({ composerResolved, root }),
    [composerResolved, root],
  )

  function selectSession(id: string) {
    setSessionMenuOpen(false)
    if (nativeHome) { void connect(id); return }
    try {
      remember(id)
      setPlan(id ? readPlanForRoot(pin, id, defaultPlan) : defaultPlan)
    } catch (e) { setNotice(describe(e)) }
  }

  function setDefaultArchitecture() {
    try {
      localStorage.setItem(keys.defaultPlan, plan)
      setDefaultPlan(plan)
    } catch {
      setNotice('浏览器未允许保存偏好。')
    }
  }

  function chooseViewMode(id: DisplayMode) {
    setMode(id)
    setLastDisplayMode(id)
    setDetail(false)
    setViewMenuOpen(false)
  }

  /** Compact home action: return to the persisted default view without resetting real state. */
  function goHome() {
    const target: Stage3Mode = defaultMode === 'team' ? 'panorama' : defaultMode
    setMode(target)
    setLastDisplayMode(defaultDisplayModeFor(target))
    setDetail(false)
    setPanel(false)
    setViewMenuOpen(false)
    setMoreOpen(false)
    setSessionMenuOpen(false)
    setDemoScenarioMenuOpen(false)
  }

  function toggleDemo() {
    setDemoEnabled((prev) => {
      const next = !prev
      if (next) {
        setDemoPlaying(true)
        setDemoState(createDemoState(activeScenario))
      }
      return next
    })
    setDetail(false)
  }

  const openTaskCenter = useCallback((request?: TaskCenterOpenRequest) => {
    if (request) requestTaskCenterView(request)
    openPanel?.('no996.tasks')
  }, [openPanel])

  const openDispatchRef = useRef<() => void>(() => {})
  openDispatchRef.current = () => { openDispatch() }
  useEffect(() => {
    const openRequested = () => {
      if (!alive.current || busy.current || dispatchSubmittingRef.current) return
      if (consumeStage3DispatchRequest()) openDispatchRef.current()
    }
    openRequested()
    return subscribeStage3DispatchRequests(openRequested)
  }, [starting])

  function makeViewDefault(id: DisplayMode) {
    try {
      localStorage.setItem(keys.defaultMode, id)
      setDefaultMode(id)
      setNotice(`已将「${stage3ModeLabel(id)}」设为默认视图`)
    } catch {
      setNotice('浏览器未允许保存偏好。')
    }
  }

  function makeCurrentModeDefault() {
    setMoreOpen(false)
    try {
      localStorage.setItem(keys.defaultMode, mode)
      setDefaultMode(mode)
      setNotice(`已将「${stage3ModeLabel(mode)}」设为默认视图`)
    } catch {
      setNotice('浏览器未允许保存偏好。')
    }
  }

  const demoBar = {
    demoState,
    demoPlaying,
    demoLoop,
    scenarioMenuOpen: demoScenarioMenuOpen,
    demoScenarioId,
    customScenario,
    activeScenario,
    scenarioMenuRef: demoScenarioMenuRef,
    onStepBack: () => setDemoState((p) => stepDemoBackward(p)),
    onStepForward: () => setDemoState((p) => stepDemoForward(p, demoLoop)),
    onReset: () => setDemoState(createDemoState(activeScenario)),
    onTogglePlaying: () => setDemoPlaying((v) => !v),
    onToggleLoop: (checked: boolean) => setDemoLoop(checked),
    onToggleScenarioMenu: () => setDemoScenarioMenuOpen((v) => !v),
    onSelectScenario: (id: string) => {
      setDemoScenarioId(id)
      setDemoScenarioMenuOpen(false)
    },
    onOpenEditor: openScenarioEditor,
  }

  return <section className="no996-wb no996-s3" data-no996-brand-root="" data-stage3-root="" data-stage3-mode={mode}
    data-stage3-bound-session={root} data-stage3-view={mode} aria-label="不加班 · 总控台">
    <div className="no996-s3__surface" ref={surfaceRef}>
      <h1 className="no996-s3-srOnly">总控台</h1>
      <TopBar
        state={state}
        mode={mode}
        lastDisplayMode={lastDisplayMode}
        defaultMode={defaultMode}
        plan={plan}
        defaultPlan={defaultPlan}
        fresh={fresh}
        occupied={occupied}
        starting={starting || connecting}
        loading={loading}
        root={root}
        roots={roots}
        panelOpen={panel}
        panelRef={panelRef}
        panelTrigger={panelTrigger}
        sessionMenuOpen={sessionMenuOpen}
        sessionMenuRef={sessionMenuRef}
        viewMenuOpen={viewMenuOpen}
        viewMenuRef={viewMenuRef}
        moreOpen={moreOpen}
        moreRef={moreRef}
        demoEnabled={demoEnabled}
        devLogs={showLogs}
        onOpenHome={goHome}
        onToggleDemo={toggleDemo}
        onToggleDevLogs={() => setShowLogs((v) => !v)}
        onOpenTaskCenter={() => { openTaskCenter() }}
        onCloseMore={() => setMoreOpen(false)}
        onTogglePanel={() => setPanel(!panel)}
        onChoosePlan={choosePlan}
        onSetDefaultPlan={setDefaultArchitecture}
        onToggleSessionMenu={() => setSessionMenuOpen((v) => !v)}
        onSelectSession={selectSession}
        onCloseSessionMenu={() => setSessionMenuOpen(false)}
        onOpenPlugins={openPlugins}
        onRefresh={() => { void refresh() }}
        onOpenDispatch={openDispatch}
        onToggleViewMenu={() => setViewMenuOpen((v) => !v)}
        onSelectView={chooseViewMode}
        onSetDefaultView={makeViewDefault}
        onOpenTeamTab={() => { setMode('team'); setDetail(false); setViewMenuOpen(false); setMoreOpen(false) }}
        onToggleMore={() => setMoreOpen(v => !v)}
        onSetDefaultCurrentMode={makeCurrentModeDefault}
        onOpenSessionPanel={() => { setMoreOpen(false); setPanel(true) }}
        onRefreshFromMenu={() => { setMoreOpen(false); void refresh() }}
        onOpenPluginsFromMenu={() => { setMoreOpen(false); openPlugins() }} onOpenProject={() => setProjectDialogOpen(true)}
        scopeIdentity={scopeIdentity}
      />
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
              storageKey={keys.panorama}
              telemetryLoading={workspaceTelemetry.loading}
              showLogs={showLogs}
              useReducedMotion={reduced}
              onSelectRole={(id) => {
                if (demoEnabled || !boundMembers[id]) select(id)
                else activateAgent(id)
              }}
              onDecideReview={demoEnabled ? (reviewId, decision) => {
                setDemoState((prev) => decideDemoReview(prev, reviewId, decision))
              } : undefined}
              onOpenPanel={openPanel}
              onOpenTaskCenter={openTaskCenter}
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
      {demoEnabled ? <Pressable
        className="no996-s3__demoCorner is-active"
        data-stage3-demo-corner=""
        aria-pressed="true"
        onClick={toggleDemo}
        title="退出演示模式"
      >
        <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
        <span>退出演示</span>
      </Pressable> : null}
      {scenarioEditorOpen ? (
        <ScenarioEditorDialog
          draft={scenarioDraft}
          error={scenarioDraftError}
          onChangeDraft={setScenarioDraft}
          onCancel={() => setScenarioEditorOpen(false)}
          onReset={resetScenarioDraft}
          onApply={applyScenarioDraft}
        />
      ) : null}
      {projectLayer}
      <HomeToasts
        connecting={connecting}
        connectionError={connectionError}
        onRetryConnection={() => { void connect() }}
        dispatchError={dispatchError}
        error={error}
        notice={notice}
        transfer={transfer}
        mode={mode}
        projection={projection}
        enabled={enabled}
        starting={starting}
        root={root}
        onCheckTasks={() => { setDispatchError(''); setMode('group'); void refresh() }}
        onRefresh={() => { void refresh() }}
        onOpenPlugins={openPlugins}
        onOpenIsland={() => setMode('island')}
        onStartTeam={() => { void start() }}
        onOpenMain={openMain}
      />
      {!chatDockOpen && mode !== 'group' ? (
        <HomeFooter
          demoEnabled={demoEnabled}
          demoBar={demoBar}
          composerResolved={composerResolved}
          mode={mode}
          starting={starting}
          plan={plan}
          retainedComposer={retainedComposer}
          SessionProvider={SessionProvider}
          renderSlot={renderSlot}
          activeComposerKey={activeComposerKey}
          root={root}
          composerPreviewOpen={composerPreviewOpen}
          recipient={composerRecipient}
          onClearActiveComposer={() => setActiveComposerRoleId('')}
          onOpenMain={openMain}
          onDemoPromptSubmitted={() => setDemoPlaying(true)}
          onRunStateChange={handleRunStateChange}
        />
      ) : null}
      {dispatchOpen ? (
        <DispatchDialog
          plan={plan}
          fresh={fresh}
          occupied={occupied}
          root={root}
          starting={starting}
          receipt={dispatchReceipt}
          newRoundRequired={dispatchNewRoundRequired}
          background={dispatchBackground}
          instruction={dispatchInstruction}
          deliverables={dispatchDeliverables}
          acceptance={dispatchAcceptance}
          error={dispatchError}
          attempted={dispatchAttempted}
          blockers={dispatchBlockers}
          references={dispatchReferences}
          refKeys={dispatchRefKeys}
          preview={dispatchPreview}
          dispatchContext={dispatchContext}
          dialogRef={dispatchDialogRef}
          textareaRef={dispatchTextareaRef}
          onClose={closeDispatch}
          onConfirm={() => { void submitDispatch() }}
          onInstructionChange={(value) => {
            setDispatchInstruction(value)
            if (dispatchError) setDispatchError('')
          }}
          onDeliverablesChange={setDispatchDeliverables}
          onAcceptanceChange={setDispatchAcceptance}
          onBackgroundChange={(patch) => setDispatchBackground(current => ({ ...current, ...patch }))}
          onNewRoundChange={() => setFresh(true)}
          onToggleReference={(key, checked) => {
            setDispatchRefKeys(current => checked ? [...new Set([...current, key])] : current.filter(item => item !== key))
          }}
        />
      ) : null}
    </div>
  </section>
}
