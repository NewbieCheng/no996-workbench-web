import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Boxes, Check, ChevronDown, Layers, Maximize2, MessagesSquare, MoreHorizontal, Network, PanelRight, ShieldCheck, Star, Users, X, Zap } from 'lucide-react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { NativeChatDockHandle } from '../chat/controller.ts'
import type { ChatDockPresentation } from '../chat/state.ts'
import { getTeamProjection, initializeTeam, nativeRpc, readRootSessions, startTeamRoot, teamRootKey, type NativeMember, type SessionSummaryLite } from './api.ts'
import { buildNativeTeam, previewTeam } from './nativeTeam.ts'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../shared/team-architectures.ts'
import { TEAM_LEAD_PRESET } from '../../../../../shared/team-presets.ts'
import { Stage3Island } from './Stage3Island.tsx'
import { BoardCanvas } from './boardCanvas.tsx'
import { RoleDetail } from './boardDetail.tsx'
import { GroupWork, TeamWork } from './groupWork.tsx'
import { PAGE_TABS, openBusinessPage } from './boardEntries.ts'
import { focusOfficialComposer, insertMentionIntoComposer, resolveAgentEntry } from './agentRouting.ts'
import { publishStage3Team } from './teamBridge.ts'
import type { Stage3RunState } from './Stage3ComposerHost.tsx'
import boardCss from './board.css'
import groupCss from './group.css'

const modes = [
  ['plane', '平面指挥', Network],
  ['island', '3D 空间', Boxes],
  ['group', '工作群', MessagesSquare],
  ['team', '我的团队', Users],
] as const
export type Stage3Mode = typeof modes[number][0]

function readDefaultMode(key: string): Stage3Mode {
  try {
    const id = localStorage.getItem(key)
    if (id === 'plane' || id === 'island' || id === 'group' || id === 'team') return id
  } catch { /* Storage is optional for previews. */ }
  return 'plane'
}
export type NativeChatDockLike = Pick<NativeChatDockHandle, 'open' | 'close' | 'getSnapshot'> & {
  subscribe?: NativeChatDockHandle['subscribe']
}
const DISPLAY_MODES = [
  ['plane', '平面指挥', Network, '节点画布与分工连线'],
  ['island', '3D 空间', Boxes, '立体工位与协作动效'],
  ['group', '工作群', MessagesSquare, '消息流与任务进度'],
] as const
type DisplayMode = typeof DISPLAY_MODES[number][0]
const ARCH_ICONS = {
  quick: Zap,
  parallel: Layers,
  delivery: ShieldCheck,
} as const

export interface Stage3HomeProps {
  openConversation: () => void
  openPlugins: () => void
  sessions?: any
  sessionStatus?: { getSnapshot(): ReadonlyMap<string, {running?: boolean}>; subscribe(listener: () => void): () => void }
  uiWorkspace?: { openSession?: (target: string | { parentSessionId: string; childSessionId: string; mode: 'continuable' }) => void } | null
  chatDock?: NativeChatDockLike | null
  spaceId?: string | null
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  renderSlot?: (key: 'no996.stage3.composer', owner: {
    readonly showTranscript?: boolean
    readonly onPromptSubmitted?: (sessionId: string) => void
    readonly onRunStateChange?: (state: Stage3RunState) => void
  }) => ReactNode
}

type Projection = Awaited<ReturnType<typeof getTeamProjection>>
type Transfer = { from: string; to: string; seq: number; taskId: string; label: string }
const describe = (e: unknown) => e instanceof TypeError && /fetch|network/i.test(e.message)
  ? '工作台连接中断，请在恢复后核对任务。' : e instanceof Error ? e.message : String(e)

function readPlan(key: string): TeamArchitecture | undefined {
  try {
    const id = localStorage.getItem(key)
    if (id === 'quick' || id === 'parallel' || id === 'delivery') return id
  } catch { /* Storage is optional for previews. */ }
}

/** One exact native root per selection. Keep only the pointer, never a second task board. */
export function Stage3Home({ sessions, sessionStatus, uiWorkspace, chatDock, spaceId, openPlugins, SessionProvider, renderSlot }: Stage3HomeProps) {
  const pin = teamRootKey(spaceId)
  const [root, setRoot] = useState(() => {
    try { return localStorage.getItem(pin) || '' } catch { return '' }
  })
  const [roots, setRoots] = useState<SessionSummaryLite[]>([])
  const [defaultMode, setDefaultMode] = useState<Stage3Mode>(() => readDefaultMode(`${pin}:defaultMode`))
  const [mode, setMode] = useState<Stage3Mode>(() => readDefaultMode(`${pin}:defaultMode`))
  const [defaultPlan, setDefaultPlan] = useState<TeamArchitecture>(() => readPlan(`${pin}:default`) ?? 'parallel')
  const [plan, setPlan] = useState<TeamArchitecture>(() => readPlan(`${pin}:plan:${root}`) ?? defaultPlan)
  const [quickKind, setQuickKind] = useState<'text' | 'image'>('text')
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
  const [lastDisplayMode, setLastDisplayMode] = useState<DisplayMode>(() => {
    const initial = readDefaultMode(`${pin}:defaultMode`)
    return initial === 'team' ? 'plane' : initial
  })
  const [openStyle] = useState<'float' | 'dock'>('float')
  const [chatDockOpen, setChatDockOpen] = useState(() => (chatDock?.getSnapshot().mode ?? 'closed') !== 'closed')
  const [retainedComposer, setRetainedComposer] = useState<SessionReference | null>(null)
  const autoEnsuredRootRef = useRef(false)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const [runState, setRunState] = useState<Stage3RunState>({ phase: 'idle', sessionId: '' })
  const [elapsedSec, setElapsedSec] = useState(0)
  const [groupRoleId, setGroupRoleId] = useState<string>('')
  const [activeComposerRoleId, setActiveComposerRoleId] = useState<string>('')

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

  // Ensure a real root session exists so the official composer mounts immediately.
  useEffect(() => {
    if (chatDockOpen || root || autoEnsuredRootRef.current) return
    const existing = readRootSessions(sessions)
    if (existing.length > 0 && existing[0]?.id) {
      autoEnsuredRootRef.current = true
      try {
        localStorage.setItem(pin, existing[0].id)
      } catch { /* ignore */ }
      setRoot(existing[0].id)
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
  }, [chatDockOpen, root, sessions, pin])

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

  const groupResolved = useMemo(
    () => (groupRoleId ? resolveAgentEntry(groupRoleId, roles, boundMembers, root) : null),
    [groupRoleId, roles, boundMembers, root],
  )
  const composerResolved = useMemo(
    () => (activeComposerRoleId ? resolveAgentEntry(activeComposerRoleId, roles, boundMembers, root) : null),
    [activeComposerRoleId, roles, boundMembers, root],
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

  // Retain the active session ONLY while chatDock is closed so two editable
  // composers for the same session never coexist.
  useEffect(() => {
    if (chatDockOpen || !activeComposerTarget || typeof sessions?.retain !== 'function' || !SessionProvider || !renderSlot) {
      setRetainedComposer(null)
      return undefined
    }
    let reference: SessionReference | null = null
    try {
      reference = sessions.retain(activeComposerTarget, { source: 'no996ChatDock', facets: { conversation: true } })
      setRetainedComposer(reference)
    } catch {
      setRetainedComposer(null)
      return undefined
    }
    return () => {
      try { reference?.dispose() } catch { /* already disposed */ }
      setRetainedComposer(current => current === reference ? null : current)
    }
  }, [chatDockOpen, activeComposerKey, sessions, SessionProvider, renderSlot])

  // Publish live team roster for the right collaboration panel (NativeChatDock).
  useEffect(() => {
    if (!root) {
      publishStage3Team({ rootSessionId: '', architectureName: '', items: [] })
      return
    }
    const items = roles
      .map((item) => resolveAgentEntry(item.id, roles, boundMembers, root))
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null && entry.sessionTarget !== null && (entry.isLead || entry.isContinuable))
      .map((entry) => ({
        agentId: entry.agentId,
        roleId: entry.role.id,
        label: entry.displayLabel,
        isLead: entry.isLead,
        isContinuable: entry.isContinuable,
        running: running.includes(entry.agentId),
        sessionTarget: entry.sessionTarget!,
      }))
    publishStage3Team({
      rootSessionId: root,
      architectureName: TEAM_ARCHITECTURES[plan].name,
      items,
    })
  }, [root, roles, boundMembers, running, plan])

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

  const autoEnabledRoots = useRef(new Set<string>())
  const [teamAutoFailed, setTeamAutoFailed] = useState(false)

  useEffect(() => {
    if (!root || !projection || enabled || starting) return
    if (autoEnabledRoots.current.has(root)) return
    autoEnabledRoots.current.add(root)
    setTeamAutoFailed(false)
    nativeRpc('agentTeams/setEnabled', { agentId: root, enabled: true })
      .then(() => { if (alive.current) void refresh() })
      .catch(() => { if (alive.current) setTeamAutoFailed(true) })
  }, [root, projection, enabled, starting, refresh])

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
    }
    if (id) localStorage.setItem(pin, id)
    else localStorage.removeItem(pin)
  }

  function openChat(id: string, child?: NativeMember) {
    if (!id) return
    if (child && child.mode !== 'continuable') { setNotice('此成员不支持续聊，请在主管对话中查看结果。'); return }
    const target = child ? { parentSessionId: id, childSessionId: child.id, mode: 'continuable' as const } : id
    try {
      if (chatDock) chatDock.open({ target, presentation: openStyle, label: child ? child.name || child.label || '成员' : '团队主管' })
      else if (uiWorkspace?.openSession) uiWorkspace.openSession(target)
      else setNotice('当前环境无法打开指定会话。')
    } catch (e) { setNotice(describe(e)) }
  }

  async function start(instruction = '') {
    if (busy.current) return
    busy.current = true
    setStarting(true); setError(''); setNotice(''); setDispatchError('')
    request.current?.abort(); request.current = null; setLoading(false)
    try {
      const run = async () => {
        if (!alive.current) return
        // Another tab may already have created the root while this tab was waiting.
        const pinned = localStorage.getItem(pin) || ''
        if (pinned !== root) throw new Error('其他窗口已切换工作群，请刷新后确认。')
        const result = await startTeamRoot(fresh && instruction ? '' : root, remember)
        if (!alive.current || !instruction) return result
        const { rootId, projection: current } = result
        if (current.agentPreset !== TEAM_LEAD_PRESET || current.members.length || current.tasks.length) {
          throw new Error('此会话不是空白主管会话。请选择「新一轮」或直接与成员续聊。')
        }
        const receipt = await initializeTeam(rootId, plan, instruction, quickKind)
        try { localStorage.setItem(`${pin}:plan:${rootId}`, plan) } catch { /* Host data remains authoritative. */ }
        if (!alive.current) return
        setNotice(`已受理 ${receipt.taskIds.length} 项任务，可在工作群查看进度。`)
        return { ...result, projection: await getTeamProjection(rootId) }
      }
      const result = navigator.locks ? await navigator.locks.request(pin, run) : await run()
      if (!result || !alive.current) return
      previous.current = result.projection
      setProjection(result.projection)
      if (result.unconfirmed) setNotice('团队已开启，但保存结果未确认，请稍后核对。')
      if (!instruction) openChat(result.rootId)
    } catch (e) {
      if (alive.current) {
        if (instruction) setDispatchError(`${describe(e)} 请先核对工作群，系统不会自动重发。`)
        else setError(describe(e))
      }
    } finally {
      busy.current = false
      if (alive.current) setStarting(false)
    }
  }

  const openMain = () => { if (root) openChat(root); else void start() }
  const openMember = (id: string) => {
    if (id === root) return openMain()
    const child = members.find(item => item.id === id)
    if (child) openChat(root, child)
  }
  const openAgentChat = useCallback((roleId: string, presentation: ChatDockPresentation = openStyle) => {
    const resolved = resolveAgentEntry(roleId, roles, boundMembers, root)
    if (!resolved) { if (root) openChat(root); return }
    if (!resolved.sessionTarget) { void start(); return }
    try {
      if (chatDock) chatDock.open({ target: resolved.sessionTarget, presentation, label: resolved.displayLabel })
      else if (uiWorkspace?.openSession) uiWorkspace.openSession(resolved.sessionTarget)
      else setNotice('当前环境无法打开指定会话。')
    } catch (e) { setNotice(describe(e)) }
  }, [roles, boundMembers, root, openStyle, chatDock, uiWorkspace])

  const syncSelectRole = useCallback((roleId: string) => {
    select(roleId)
    if (!chatDockOpen || !chatDock || !root) return
    const resolved = resolveAgentEntry(roleId, roles, boundMembers, root)
    if (resolved?.sessionTarget && (resolved.isLead || resolved.isContinuable)) {
      try {
        chatDock.open({ target: resolved.sessionTarget, presentation: chatDock.getSnapshot().mode === 'dock' ? 'dock' : 'float', label: resolved.displayLabel })
      } catch { /* ignore */ }
    }
  }, [chatDockOpen, chatDock, root, roles, boundMembers])

  const activateAgent = useCallback((roleId: string) => {
    const resolved = resolveAgentEntry(roleId, roles, boundMembers, root)
    select(roleId)
    if (!resolved) {
      requestAnimationFrame(() => focusOfficialComposer(surfaceRef.current))
      return
    }
    if (chatDockOpen && chatDock && resolved.sessionTarget) {
      try {
        chatDock.open({
          target: resolved.sessionTarget,
          presentation: chatDock.getSnapshot().mode === 'dock' ? 'dock' : 'float',
          label: resolved.displayLabel,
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
  }, [roles, boundMembers, root, chatDockOpen, chatDock])

  const mentionRole = useCallback((roleId: string) => {
    const targetRole = roles.find(item => item.id === roleId)
    if (!targetRole) return
    syncSelectRole(roleId)
    const inserted = insertMentionIntoComposer(surfaceRef.current, `@${targetRole.name}`)
    if (!inserted) {
      setNotice(`已选中「${targetRole.name}」，请在输入框中使用 @${targetRole.name} 发起定向协作。`)
    }
  }, [roles, syncSelectRole])

  const handleRunStateChange = useCallback((next: Stage3RunState) => {
    setRunState(next)
  }, [])

  const openDetail = (id: string, trigger?: HTMLElement | null) => {
    focusRef.current = trigger ?? document.activeElement as HTMLElement
    syncSelectRole(id); setDetail(true)
  }
  const closeDetail = () => { setDetail(false); focusRef.current?.focus() }
  const openPage = (pageId: string, roleId: string, source: 'detail' | 'node' = 'node') => {
    if (!openBusinessPage(pageId, { roleId, templateId: template.id, source })) setNotice(`「${PAGE_TABS[pageId] ?? '创作页'}」尚未接入当前空间`)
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
    if (!moreOpen && !viewMenuOpen) return undefined
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (moreOpen && moreRef.current && !moreRef.current.contains(target)) setMoreOpen(false)
      if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) setViewMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        setViewMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen, viewMenuOpen])

  const openDockWithPresentation = useCallback((presentation: ChatDockPresentation) => {
    const targetIdForRun = runState.sessionId || root
    if (chatDock && targetIdForRun) {
      chatDock.open({ target: targetIdForRun, presentation })
      return
    }
    openMain()
  }, [chatDock, runState.sessionId, root])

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
            <label className="no996-s3__sessionPick">主会话
              <select className="no996-s3__select" data-stage3-session-select="" value={root} disabled={starting} onChange={e => {
                const id = e.currentTarget.value
                try { remember(id); setPlan(readPlan(`${pin}:plan:${id}`) ?? defaultPlan) } catch (e) { setNotice(describe(e)) }
              }}>
                <option value="">新工作群（不删除原会话）</option>
                {root && !roots.some(s => s.id === root) && <option value={root}>当前工作群</option>}
                {roots.map((s, i) => <option key={s.id} value={s.id}>{s.displayTitle || s.title || `会话 ${i + 1}`}</option>)}
              </select>
            </label>
            <div className="no996-s3__archFoot">
              <button className="no996-s3__btn" onClick={openPlugins}>管理插件</button>
              <button className="no996-s3__btn" disabled={!root || loading} onClick={() => void refresh()}>刷新团队</button>
            </div>
          </div>}
        </div>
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
              onSelectGroupRole={(roleId) => {
                setGroupRoleId(roleId)
                if (roleId) syncSelectRole(roleId)
              }}
              onMentionRole={mentionRole}
              onOpenAgentChat={(roleId, presentation) => openAgentChat(roleId, presentation)}
              chatDockOpen={chatDockOpen}
              onCloseChatDock={() => chatDock?.close()}
              retainedSession={retainedComposer}
              SessionProvider={SessionProvider}
              renderSlot={renderSlot}
              onRunStateChange={handleRunStateChange}
            />
          ) : null}
          {mode === 'team' && <TeamWork {...lists} selectedRoleId={role?.id} onOpenArchitectures={() => setPanel(true)} />}
          {mode === 'plane' && <BoardCanvas {...shared} {...(template === preview ? { boundMembers: {}, members: [], tasks: [] } : {})} runningSessionIds={activity.runningSessionIds} selectedRoleId={role?.id} loading={loading && !projection} useReducedMotion={reduced}
            onSelectRole={openDetail} onActivateRole={activateAgent} onOpenTaskBoard={() => setMode('group')} onOpenTeam={id => { select(id); setMode('team') }} onOpenPage={openPage} />}
          {mode === 'island' && <div className="no996-s3__islandWrap" data-stage3-island-wrap="">
            <Stage3Island template={template} roles={roles} members={members} selectedRoleId={role?.id} isPreview={!root} adopted={!!root}
              onSelectRole={id => openDetail(id)} onActivateRole={activateAgent} onOpenMember={openMember} transfer={transfer} onTransfer={acceptTransfer}
              spaceId={spaceId ?? null} rootSessionId={root} workSnapshot={workSnapshot} tasks={islandTasks} activity={activity}
              bindings={bindings} onRetryWork={refresh} />
          </div>}
        </div>
        {detail && role && <RoleDetail role={role} templateId={template.id} member={member} tasks={tasks} projectionEnabled={enabled}
          pageNotice={notice || null} closeButtonRef={closeRef} onClose={closeDetail} onOpenMember={openMember} onOpenConversation={openMain}
          onOpenPage={id => openPage(id, role.id, 'detail')} />}
      </div>
      <div className="no996-s3__toasts" aria-live="polite">
        {dispatchError && <div className="no996-s3__toast is-error" role="alert">{dispatchError}
          <button className="no996-s3__link" onClick={() => { setDispatchError(''); setMode('group'); void refresh() }}>核对任务</button></div>}
        {error && <div className="no996-s3__toast is-error" role="alert">{error}
          <button className="no996-s3__link" onClick={root ? refresh : openPlugins}>{root ? '重新读取' : '管理插件'}</button></div>}
        {notice && <div className="no996-s3__toast">{notice}</div>}
        {transfer && mode !== 'island' && <div className="no996-s3__toast">任务交接：{transfer.label}
          <button className="no996-s3__link" onClick={() => setMode('island')}>查看 3D 空间</button></div>}
        {projection && !enabled && !starting && teamAutoFailed && <div className="no996-s3__toast">团队模式未能自动开启
          {projection.agentPreset === TEAM_LEAD_PRESET ? <button className="no996-s3__link" onClick={() => void start()}>重试开启</button>
            : <button className="no996-s3__link" onClick={openMain}>前往原会话设置</button>}</div>}
      </div>
      {!chatDockOpen && mode !== 'group' ? (
      <footer className="no996-s3__hud">
        {(runState.phase !== 'idle' || (composerResolved?.isContinuable && mode !== 'team')) ? (
          <div className="no996-s3__hudMeta">
            {runState.phase !== 'idle' ? (
              <div
                className={`no996-s3__runStrip is-${runState.phase}`}
                role="status"
                aria-live="polite"
                data-stage3-run-phase={runState.phase}
              >
                <span className="no996-s3__runDot" aria-hidden="true" />
                <span className="no996-s3__runText">
                  {runState.phase === 'running'
                    ? `正在执行 · 「${TEAM_ARCHITECTURES[plan].name}」协作处理中…`
                    : runState.phase === 'done'
                      ? '执行完成，点击展开查看结果'
                      : `执行异常：${runState.errorText || '请展开查看详情'}`}
                </span>
                {runState.phase === 'running' && elapsedSec > 0 ? (
                  <span className="no996-s3__runElapsed">{elapsedSec}s</span>
                ) : null}
                <div className="no996-s3__runActions">
                  <button
                    type="button"
                    className="no996-s3__runBtn"
                    onClick={() => openDockWithPresentation('dock')}
                    title="在右侧协作面板展开"
                  >
                    <PanelRight size={12} strokeWidth={1.9} aria-hidden="true" />
                    <span>侧栏</span>
                  </button>
                  <button
                    type="button"
                    className="no996-s3__runBtn no996-s3__runBtn--primary"
                    onClick={() => openDockWithPresentation('float')}
                    title="在悬浮对话窗中展开"
                  >
                    <Maximize2 size={11} strokeWidth={2} aria-hidden="true" />
                    <span>展开</span>
                  </button>
                  <button
                    type="button"
                    className="no996-s3__runClose"
                    aria-label="收起状态条"
                    title="收起状态条"
                    onClick={() => setRunState({ phase: 'idle', sessionId: '' })}
                  >
                    <X size={13} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
            {composerResolved?.isContinuable && mode !== 'team' ? (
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
            ) : null}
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
          <div className="no996-s3__nativeComposer" data-stage3-native-composer="">
            <SessionProvider session={retainedComposer}>
              {renderSlot('no996.stage3.composer', {
                showTranscript: false,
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
            正在连接官方输入框…（点击直接打开对话）
          </button>
        )}
      </footer>
      ) : null}
    </div>
  </section>
}
