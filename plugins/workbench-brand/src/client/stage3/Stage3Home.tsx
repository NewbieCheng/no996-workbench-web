import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import {
  adoptTemplate,
  directMemberPrompt,
  getStage3State,
  getTeamProjection,
  getStage3BindingsState,
  getTemplates,
  readRootSessions,
  resolveStage3Bindings,
  type NativeMember,
  type NativeTask,
  type SessionSummaryLite,
  type Stage3Role,
  type Stage3ResolvedRoleLite,
  type Stage3State,
  type Stage3Template,
} from './api.ts'
import { Stage3Island } from './Stage3Island.tsx'
import { BoardCanvas } from './boardCanvas.tsx'
import { RoleDetail } from './boardDetail.tsx'
import { GroupWork, TeamWork } from './groupWork.tsx'
import { PAGE_TABS, openBusinessPage } from './boardEntries.ts'
import boardCss from './board.css'
import groupCss from './group.css'

export type Stage3Mode = 'plane' | 'island' | 'group' | 'team'

/** Optional handle injected by the shell when the native chat dock is available. */
export interface NativeChatDockLike {
  getSnapshot?: () => { mode?: string; lastPresentation?: string }
  open?: (options?: { presentation?: 'dock' | 'float'; opener?: HTMLElement | null }) => void
  toggle?: (options?: { presentation?: 'dock' | 'float'; opener?: HTMLElement | null }) => void
  close?: () => void
}

export interface Stage3HomeProps {
  openConversation: () => void
  openPlugins: () => void
  sessions?: any
  uiWorkspace?: { openSession?: (sessionId: string) => void } | null
  /** Optional native chat container handle (07). Falls back to openConversation. */
  chatDock?: NativeChatDockLike | null
  /** Current isolated space id when provided by the shell. */
  spaceId?: string | null
}

const MODE_LABELS: ReadonlyArray<{ id: Stage3Mode; label: string }> = [
  { id: 'plane', label: '平面指挥' },
  { id: 'island', label: '3D 空间' },
  { id: 'group', label: '工作群' },
  { id: 'team', label: '我的团队' },
]

const STATUS_LABEL: Record<string, string> = {
  pending: '待办',
  in_progress: '进行中',
  completed: '已完成',
  deleted: '已删除',
  ready: '就绪',
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error ?? '未知错误')
}

/** A real owner change observed between two consecutive official projections. */
interface Stage3TransferEvent {
  /** Island member ids (old owner -> new owner), not role ids or workstation numbers. */
  from: string
  to: string
  seq: number
  taskId: string
  fromRoleId: string
  toRoleId: string
  fromRoleName: string
  toRoleName: string
}

/** Only the official projection fields needed to detect an owner change. */
interface ProjectionBaseline {
  sessionId: string
  templateId: string
  enabled: boolean
  tasks: Array<{ id: string; ownerId: string | null }>
}

interface TransferContext {
  sessionId: string
  templateId: string
  enabled: boolean
  tasks: NativeTask[]
  members: NativeMember[]
  roles: Stage3Role[]
}

/**
 * Mirrors Stage3Island's `sameMember` + `mapMembersToSeats` binding: a member
 * counts only when it is the one actually bound to a role with a valid
 * workstation 0..6 (and that seat is not already taken by an earlier role).
 */
function seatedRoleByMemberId(roles: Stage3Role[], members: NativeMember[]): Map<string, Stage3Role> {
  const byMember = new Map<string, Stage3Role>()
  const takenSeats = new Set<number>()
  for (const role of roles) {
    if (!role.presetId) continue
    const seat = role.workstation
    if (typeof seat !== 'number' || !Number.isInteger(seat) || seat < 0 || seat > 6) continue
    const member = members.find((item) => item.agentPreset === role.presetId)
    if (!member || byMember.has(member.id) || takenSeats.has(seat)) continue
    takenSeats.add(seat)
    byMember.set(member.id, role)
  }
  return byMember
}

/**
 * Detect a real handoff: the same taskId keeps existing in two enabled
 * projections of the same bound session/template, and its ownerId changes
 * between two distinct real members who are both mapped to different roles.
 * Creation (none -> owner), removal (owner -> none) and revisions/subject or
 * task-list order changes are not transfers. Within one snapshot the lowest
 * taskId wins so the result is deterministic.
 */
function detectOwnerTransfer(
  previous: ProjectionBaseline | null,
  next: TransferContext,
): { taskId: string; from: string; to: string; fromRole: Stage3Role; toRole: Stage3Role } | null {
  if (!previous || !previous.enabled || !next.enabled) return null
  if (!next.templateId || previous.sessionId !== next.sessionId || previous.templateId !== next.templateId) return null
  const previousOwners = new Map(previous.tasks.map((task) => [task.id, task.ownerId]))
  const roleByMember = seatedRoleByMemberId(next.roles, next.members)
  const candidates: Array<{ taskId: string; from: string; to: string; fromRole: Stage3Role; toRole: Stage3Role }> = []
  for (const task of next.tasks) {
    if (!previousOwners.has(task.id)) continue
    const before = previousOwners.get(task.id) ?? null
    const after = typeof task.ownerId === 'string' && task.ownerId.length > 0 ? task.ownerId : null
    if (!before || !after || before === after) continue
    const fromRole = roleByMember.get(before)
    const toRole = roleByMember.get(after)
    if (!fromRole || !toRole || fromRole.id === toRole.id) continue
    candidates.push({ taskId: task.id, from: before, to: after, fromRole, toRole })
  }
  if (candidates.length === 0) return null
  candidates.sort((a, b) => (a.taskId < b.taskId ? -1 : a.taskId > b.taskId ? 1 : 0))
  return candidates[0]
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    try {
      return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    try {
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    } catch {
      return undefined
    }
  }, [])
  return reduced
}

function ViewIcon({ mode }: { mode: Stage3Mode }) {
  switch (mode) {
    case 'plane':
      return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="9" width="6" height="6" rx="1.5" /><rect x="15" y="4" width="6" height="5" rx="1.5" /><rect x="15" y="15" width="6" height="5" rx="1.5" /><path d="M9 12h3M12 12V6.5h3M12 12v5.5h3" /></svg>
    case 'island':
      return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></svg>
    case 'group':
      return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4V5z" /><path d="M8 9h8M8 12.5h5" /></svg>
    case 'team':
      return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3.5 19c.8-3.2 2.7-4.8 5.5-4.8s4.7 1.6 5.5 4.8M15 13.6c2.1.2 3.7 1.4 4.5 3.7" /></svg>
  }
}

export function Stage3Home({ openConversation, openPlugins, sessions, uiWorkspace, chatDock, spaceId }: Stage3HomeProps) {
  const [templates, setTemplates] = useState<Stage3Template[]>([])
  const [state, setState] = useState<Stage3State | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [mode, setMode] = useState<Stage3Mode>('plane')
  const [selectedRoleId, setSelectedRoleId] = useState<string>('')
  const [detailOpen, setDetailOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [adopting, setAdopting] = useState(false)
  const adoptingRef = useRef(false)
  const [adoptError, setAdoptError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showArchitectures, setShowArchitectures] = useState(false)
  const [pagePanelOpen, setPagePanelOpen] = useState(false)
  const [rootSessions, setRootSessions] = useState<SessionSummaryLite[]>([])
  const [boundSessionId, setBoundSessionId] = useState<string>('')
  const [projection, setProjection] = useState<{ enabled: boolean; tasks: NativeTask[]; members: NativeMember[] } | null>(null)
  const [routing, setRouting] = useState<{ status: 'idle' | 'loading' | 'ready' | 'error'; roles: Stage3ResolvedRoleLite[]; error: string | null }>({
    status: 'idle',
    roles: [],
    error: null,
  })
  const [projectionError, setProjectionError] = useState<string | null>(null)
  const [projectionLoading, setProjectionLoading] = useState(false)
  const [pendingTransfer, setPendingTransfer] = useState<Stage3TransferEvent | null>(null)
  const [acceptedTransfer, setAcceptedTransfer] = useState<Stage3TransferEvent | null>(null)
  const [instruction, setInstruction] = useState('')
  const [delivery, setDelivery] = useState<'queue' | 'steer'>('queue')
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)
  const [promptReceipt, setPromptReceipt] = useState<string | null>(null)
  const [promptError, setPromptError] = useState<string | null>(null)
  const [pageNotice, setPageNotice] = useState<string | null>(null)
  const aliveRef = useRef(true)
  const loadSeqRef = useRef(0)
  const projectionSeqRef = useRef(0)
  const routingSeqRef = useRef(0)
  const membersRef = useRef<NativeMember[]>([])
  const previousProjectionRef = useRef<ProjectionBaseline | null>(null)
  const pendingTransferRef = useRef<Stage3TransferEvent | null>(null)
  const transferSeqRef = useRef(0)
  const templateRef = useRef<{ id: string; roles: Stage3Role[] }>({ id: '', roles: [] })
  const modeButtonRefs = useRef<Partial<Record<Stage3Mode, HTMLButtonElement | null>>>({})
  const archWrapRef = useRef<HTMLDivElement>(null)
  const archTriggerRef = useRef<HTMLButtonElement>(null)
  const pageWrapRef = useRef<HTMLDivElement>(null)
  const pageTriggerRef = useRef<HTMLButtonElement>(null)
  const detailCloseRef = useRef<HTMLButtonElement>(null)
  const detailReturnFocusRef = useRef<HTMLElement | null>(null)
  const reducedMotion = usePrefersReducedMotion()

  // The board/group stylesheets are plugin-owned and injected only while the
  // home is mounted, so disabling the brand plugin leaves no styles behind.
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return undefined
    const boardStyle = document.createElement('style')
    boardStyle.setAttribute('data-no996-board', '')
    boardStyle.textContent = boardCss
    const groupStyle = document.createElement('style')
    groupStyle.setAttribute('data-no996-group', '')
    groupStyle.textContent = groupCss
    document.head.appendChild(boardStyle)
    document.head.appendChild(groupStyle)
    return () => {
      boardStyle.remove()
      groupStyle.remove()
    }
  }, [])

  useEffect(() => {
    aliveRef.current = true
    return () => { aliveRef.current = false }
  }, [])

  // Notices are short-lived confirmations; errors stay until resolved/dismissed.
  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 6000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const loadBootstrap = useCallback(async () => {
    const seq = ++loadSeqRef.current
    setLoading(true)
    setLoadError(null)
    try {
      const [listed, current] = await Promise.all([getTemplates(), getStage3State()])
      if (!aliveRef.current || seq !== loadSeqRef.current) return
      const nextTemplates = Array.isArray(listed?.templates) ? listed.templates : []
      setTemplates(nextTemplates)
      setState(current)
      setSelectedTemplateId(current?.adoptedTemplateId || listed?.defaultTemplateId || nextTemplates[0]?.id || '')
      setLoading(false)
    } catch (error) {
      if (!aliveRef.current || seq !== loadSeqRef.current) return
      setLoadError(errorText(error))
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadBootstrap() }, [loadBootstrap])

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  )
  const adoptedTemplate = useMemo(
    () => templates.find((template) => template.id === state?.adoptedTemplateId) ?? null,
    [templates, state?.adoptedTemplateId],
  )
  const isPreview = !state?.adoptedTemplateId || state.adoptedTemplateId !== selectedTemplateId
  const roles = useMemo(() => selectedTemplate?.roles ?? [], [selectedTemplate])
  templateRef.current = { id: selectedTemplateId, roles }
  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles.find((role) => role.lead) ?? roles[0] ?? null
  const members = projection?.members ?? []
  const tasks = projection?.tasks ?? []
  membersRef.current = members
  const membersKey = useMemo(
    () => members.map((member) => `${member.id}:${member.agentPreset ?? ''}:${member.mode ?? ''}`).join('|'),
    [members],
  )

  // Explicit binding resolution (10-routing): preview/unadopted/stale/ambiguous
  // states come back unbound; UI never fabricates a member binding from the
  // legacy preset equality or member array order.
  useEffect(() => {
    const seq = ++routingSeqRef.current
    if (!boundSessionId || !selectedTemplate || isPreview || projection?.enabled !== true || membersKey.length === 0) {
      setRouting({ status: 'idle', roles: [], error: null })
      return undefined
    }
    const controller = new AbortController()
    setRouting((previous) => ({ status: previous.status === 'ready' ? 'ready' : 'loading', roles: previous.status === 'ready' ? previous.roles : [], error: null }))
    void (async () => {
      try {
        const bindings = await getStage3BindingsState(controller.signal)
        if (!aliveRef.current || seq !== routingSeqRef.current) return
        const resolution = await resolveStage3Bindings({
          spaceId: spaceId ?? bindings.spaceId,
          rootSessionId: boundSessionId,
          rootGeneration: typeof bindings.rootGeneration === 'number' ? bindings.rootGeneration : 0,
          organizationId: bindings.organization?.organizationId ?? '',
          templateId: selectedTemplate.id,
          adopted: true,
          members: membersRef.current.map((member) => ({
            id: member.id,
            agentPreset: member.agentPreset,
            origin: member.mode,
            mode: member.mode,
            name: member.name,
            label: member.label,
          })),
        }, controller.signal)
        if (!aliveRef.current || seq !== routingSeqRef.current) return
        const resolved = (Array.isArray(resolution.roles) ? resolution.roles : []).filter((role) =>
          role && typeof role.roleId === 'string'
          && role.templateId === selectedTemplate.id
          && role.rootSessionId === boundSessionId,
        )
        setRouting({ status: 'ready', roles: resolved, error: null })
      } catch (error) {
        if (controller.signal.aborted || !aliveRef.current || seq !== routingSeqRef.current) return
        setRouting({ status: 'error', roles: [], error: errorText(error) })
      }
    })()
    return () => controller.abort()
  }, [boundSessionId, selectedTemplate, isPreview, projection?.enabled, membersKey, spaceId])

  const boundMembers = useMemo(() => {
    const map: Record<string, NativeMember> = {}
    if (routing.status !== 'ready') return map
    const usedMembers = new Set<string>()
    for (const role of roles) {
      const resolved = routing.roles.find((item) => item.roleId === role.id)
      if (!resolved || resolved.status !== 'bound' || !resolved.memberId) continue
      if (usedMembers.has(resolved.memberId)) continue
      const member = members.find((item) => item.id === resolved.memberId)
      if (!member) continue
      usedMembers.add(member.id)
      map[role.id] = member
    }
    return map
  }, [routing, roles, members])
  const boundMemberIds = useMemo(() => new Set(Object.values(boundMembers).map((member) => member.id)), [boundMembers])
  const unassignedMembers = routing.status === 'ready' ? members.filter((member) => !boundMemberIds.has(member.id)) : []
  const selectedMember = selectedRole ? boundMembers[selectedRole.id] : undefined

  const clearTransferState = useCallback(() => {
    previousProjectionRef.current = null
    pendingTransferRef.current = null
    setPendingTransfer(null)
    setAcceptedTransfer(null)
  }, [])

  // A different bound session or template preview starts a fresh baseline: old
  // pending events and old owner snapshots must never leak across the switch.
  useEffect(() => {
    clearTransferState()
  }, [boundSessionId, selectedTemplateId, clearTransferState])

  useEffect(() => {
    if (roles.length === 0) { setSelectedRoleId(''); return }
    if (!roles.some((role) => role.id === selectedRoleId)) {
      setSelectedRoleId((roles.find((role) => role.lead) ?? roles[0]).id)
    }
  }, [roles, selectedRoleId])

  useEffect(() => {
    if (selectedRole) return
    setDetailOpen(false)
  }, [selectedRole])

  useEffect(() => {
    if (!detailOpen) return
    const frame = window.requestAnimationFrame(() => {
      try { detailCloseRef.current?.focus() } catch { /* ignore */ }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [detailOpen, selectedRole?.id])

  const refreshSessions = useCallback(() => {
    const next = readRootSessions(sessions)
    setRootSessions(next)
    setBoundSessionId((current) => {
      if (current && next.some((row) => row.id === current)) return current
      return next[0]?.id ?? ''
    })
  }, [sessions])

  useEffect(() => {
    refreshSessions()
    if (!sessions?.list?.subscribe) return undefined
    let unsubscribe: (() => void) | undefined
    try {
      unsubscribe = sessions.list.subscribe(() => refreshSessions())
    } catch {
      unsubscribe = undefined
    }
    const timer = setInterval(refreshSessions, 2500)
    return () => {
      clearInterval(timer)
      try { unsubscribe?.() } catch { /* ignore */ }
    }
  }, [sessions, refreshSessions])

  const refreshProjection = useCallback(async () => {
    const seq = ++projectionSeqRef.current
    if (!boundSessionId) {
      previousProjectionRef.current = null
      setProjection(null)
      setProjectionError(null)
      setProjectionLoading(false)
      return
    }
    setProjectionLoading(true)
    try {
      const next = await getTeamProjection(boundSessionId)
      if (!aliveRef.current || seq !== projectionSeqRef.current) return
      const template = templateRef.current
      const candidate = detectOwnerTransfer(previousProjectionRef.current, {
        sessionId: boundSessionId,
        templateId: template.id,
        enabled: next.enabled === true,
        tasks: next.tasks,
        members: next.members,
        roles: template.roles,
      })
      // Only a successful official snapshot advances the baseline. Failed
      // refreshes keep the previous baseline and never fabricate a transfer.
      previousProjectionRef.current = {
        sessionId: boundSessionId,
        templateId: template.id,
        enabled: next.enabled === true,
        tasks: next.tasks.map((task) => ({
          id: task.id,
          ownerId: typeof task.ownerId === 'string' && task.ownerId.length > 0 ? task.ownerId : null,
        })),
      }
      if (candidate) {
        const event: Stage3TransferEvent = {
          from: candidate.from,
          to: candidate.to,
          seq: ++transferSeqRef.current,
          taskId: candidate.taskId,
          fromRoleId: candidate.fromRole.id,
          toRoleId: candidate.toRole.id,
          fromRoleName: candidate.fromRole.name,
          toRoleName: candidate.toRole.name,
        }
        pendingTransferRef.current = event
        setPendingTransfer(event)
        if (typeof console !== 'undefined') {
          try {
            console.info(`[no996-stage3] owner transfer observed ${JSON.stringify({
              seq: event.seq,
              taskId: event.taskId,
              from: event.from,
              to: event.to,
              fromRoleId: event.fromRoleId,
              toRoleId: event.toRoleId,
            })}`)
          } catch { /* logging must never break the projection update */ }
        }
      }
      setProjection(next)
      setProjectionError(null)
    } catch (error) {
      if (!aliveRef.current || seq !== projectionSeqRef.current) return
      setProjectionError(errorText(error))
    } finally {
      if (aliveRef.current && seq === projectionSeqRef.current) setProjectionLoading(false)
    }
  }, [boundSessionId])

  useEffect(() => {
    void refreshProjection()
    if (!boundSessionId) return undefined
    const timer = setInterval(() => { void refreshProjection() }, 4000)
    return () => clearInterval(timer)
  }, [boundSessionId, refreshProjection])

  const openMember = useCallback((memberId: string) => {
    try {
      if (typeof uiWorkspace?.openSession === 'function') {
        uiWorkspace.openSession(memberId)
        return
      }
    } catch {
      // Fall through to the native conversation panel when direct navigation is unavailable.
    }
    openConversation()
  }, [uiWorkspace, openConversation])

  // Island notifies this only after it accepted the transfer for two seated
  // members. Until then the event stays pending (and never claims playback).
  const acceptIslandTransfer = useCallback((transfer: { from: string; to: string; seq: number }) => {
    const current = pendingTransferRef.current
    if (!current || current.seq !== transfer.seq || current.from !== transfer.from || current.to !== transfer.to) return
    pendingTransferRef.current = null
    setPendingTransfer(null)
    setAcceptedTransfer(current)
  }, [])

  const closeArchitectures = useCallback((returnFocus = true) => {
    setShowArchitectures(false)
    if (returnFocus) {
      window.requestAnimationFrame(() => {
        try { archTriggerRef.current?.focus() } catch { /* ignore */ }
      })
    }
  }, [])

  const selectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId)
    setNotice(null)
    setAdoptError(null)
    setPageNotice(null)
    setDetailOpen(false)
    const next = templates.find((template) => template.id === templateId)
    const nextRole = next?.roles.find((role) => role.lead) ?? next?.roles[0]
    setSelectedRoleId(nextRole?.id ?? '')
  }

  const onAdopt = async () => {
    if (!selectedTemplateId || adopting || adoptingRef.current) return
    adoptingRef.current = true
    setAdopting(true)
    setAdoptError(null)
    setNotice(null)
    try {
      const result = await adoptTemplate(selectedTemplateId)
      if (!aliveRef.current) return
      setState(result.state)
      setNotice(result.changed
        ? `已采用「${selectedTemplate?.name ?? selectedTemplateId}」`
        : `「${selectedTemplate?.name ?? selectedTemplateId}」已经是当前架构`)
      closeArchitectures()
    } catch (error) {
      if (aliveRef.current) setAdoptError(errorText(error))
    } finally {
      adoptingRef.current = false
      if (aliveRef.current) setAdopting(false)
    }
  }

  // Esc closes the topmost floating layer and returns focus to its trigger.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (showArchitectures) {
        event.preventDefault()
        closeArchitectures()
      } else if (pagePanelOpen) {
        event.preventDefault()
        setPagePanelOpen(false)
        window.requestAnimationFrame(() => { try { pageTriggerRef.current?.focus() } catch { /* ignore */ } })
      } else if (detailOpen) {
        event.preventDefault()
        setDetailOpen(false)
        const target = detailReturnFocusRef.current
        detailReturnFocusRef.current = null
        window.requestAnimationFrame(() => { try { target?.focus?.() } catch { /* ignore */ } })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showArchitectures, pagePanelOpen, detailOpen, closeArchitectures])

  // Click outside closes an open popover without stealing focus.
  useEffect(() => {
    if (!showArchitectures && !pagePanelOpen) return undefined
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (showArchitectures && archWrapRef.current && !archWrapRef.current.contains(target)) setShowArchitectures(false)
      if (pagePanelOpen && pageWrapRef.current && !pageWrapRef.current.contains(target)) setPagePanelOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [showArchitectures, pagePanelOpen])

  useEffect(() => {
    setInstruction('')
    setPromptReceipt(null)
    setPromptError(null)
    setPageNotice(null)
  }, [selectedRole?.id, selectedMember?.id])

  const openDetail = useCallback((roleId: string, trigger?: HTMLElement | null) => {
    setSelectedRoleId(roleId)
    if (!detailOpen) {
      const active = trigger ?? (typeof document !== 'undefined' ? document.activeElement as HTMLElement | null : null)
      detailReturnFocusRef.current = active && active !== detailCloseRef.current ? active : null
    }
    setDetailOpen(true)
  }, [detailOpen])

  const closeDetail = useCallback(() => {
    setDetailOpen(false)
    const target = detailReturnFocusRef.current
    detailReturnFocusRef.current = null
    window.requestAnimationFrame(() => { try { target?.focus?.() } catch { /* ignore */ } })
  }, [])

  // Selecting a node in the canvas/island opens the on-demand detail sheet;
  // selecting a member in the group/team lists only updates shared selection.
  const handleBoardSelect = useCallback((roleId: string, trigger?: HTMLElement | null) => {
    openDetail(roleId, trigger)
  }, [openDetail])

  const handlePlainSelect = useCallback((roleId: string) => {
    setSelectedRoleId(roleId)
  }, [])

  const handleOpenPage = useCallback((pageId: string, roleId: string, source: 'node' | 'detail' = 'node') => {
    const handled = openBusinessPage(pageId, {
      roleId,
      templateId: selectedTemplate?.id ?? '',
      source,
    })
    if (handled) {
      setPageNotice(null)
      return
    }
    const label = PAGE_TABS[pageId] ?? '该页面'
    const message = `「${label}」创作页尚未接入当前空间，可先在 AI 对话中准备草稿。`
    setPageNotice(message)
    setNotice(message)
  }, [selectedTemplate?.id])

  const sendTargeted = async () => {
    const member = selectedMember
    const text = instruction.trim()
    if (!member || text.length === 0 || sending || sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setPromptError(null)
    setPromptReceipt(null)
    try {
      const receipt = await directMemberPrompt(member.id, text, delivery)
      if (!aliveRef.current) return
      setPromptReceipt(receipt.messageId)
      setInstruction('')
      void refreshProjection()
    } catch (sendError) {
      if (aliveRef.current) setPromptError(errorText(sendError))
    } finally {
      sendingRef.current = false
      if (aliveRef.current) setSending(false)
    }
  }

  const toggleConversation = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const opener = event.currentTarget
    if (chatDock) {
      try {
        const mode = typeof chatDock.getSnapshot === 'function' ? chatDock.getSnapshot()?.mode : undefined
        if ((mode === 'closed' || mode === undefined) && typeof chatDock.open === 'function') {
          chatDock.open({ presentation: 'dock', opener })
          return
        }
        if (mode !== 'closed' && typeof chatDock.close === 'function') {
          chatDock.close()
          return
        }
        if (typeof chatDock.toggle === 'function') {
          chatDock.toggle({ presentation: 'dock', opener })
          return
        }
      } catch {
        // Fall back to the official main conversation when the dock is unavailable.
      }
    }
    openConversation()
  }

  const stateValue = projectionError ? 'error' : projection?.enabled ? 'enabled' : boundSessionId ? 'disabled' : 'unbound'
  const stateLabel = projectionError
    ? '团队数据读取失败，可重试'
    : projection?.enabled
      ? `已读取团队数据：${members.length} 位成员，${tasks.length} 项共享任务`
      : boundSessionId
        ? '当前会话已准备，可继续工作'
        : '尚未绑定主会话'

  const islandBindings = routing.status === 'ready' ? routing.roles : []

  const workSnapshot = useMemo(() => ({
    status: projectionError ? 'error' : !boundSessionId ? 'unbound' : projectionLoading && !projection ? 'loading' : projection?.enabled ? 'ready' : 'disabled',
    rootSessionId: boundSessionId,
    templateId: selectedTemplate?.id ?? '',
    ...(projectionError ? { error: projectionError } : {}),
  }), [projectionError, boundSessionId, projectionLoading, projection, selectedTemplate?.id])

  const selectRoleFromGroup = useCallback((roleId: string, trigger?: HTMLElement | null) => {
    void trigger
    setSelectedRoleId(roleId)
  }, [])

  const detailVisible = detailOpen && selectedRole !== null

  return (
    <section
      className="no996-wb no996-s3"
      data-no996-brand-root=""
      data-stage3-root=""
      data-stage3-mode={mode}
      data-stage3-bound-session={boundSessionId}
      data-stage3-view={mode}
      aria-label="不加班 · 总控台"
      data-stage3-transfer-pending={pendingTransfer ? 'true' : undefined}
      data-stage3-transfer-pending-seq={pendingTransfer ? pendingTransfer.seq : undefined}
      data-stage3-transfer-pending-from={pendingTransfer ? pendingTransfer.from : undefined}
      data-stage3-transfer-pending-to={pendingTransfer ? pendingTransfer.to : undefined}
      data-stage3-transfer-pending-task={pendingTransfer ? pendingTransfer.taskId : undefined}
      data-stage3-transfer-accepted={acceptedTransfer ? 'true' : undefined}
      data-stage3-transfer-from={acceptedTransfer ? acceptedTransfer.from : undefined}
      data-stage3-transfer-to={acceptedTransfer ? acceptedTransfer.to : undefined}
      data-stage3-transfer-seq={acceptedTransfer ? acceptedTransfer.seq : undefined}
      data-stage3-transfer-task={acceptedTransfer ? acceptedTransfer.taskId : undefined}
      data-stage3-transfer-from-role={acceptedTransfer ? acceptedTransfer.fromRoleId : undefined}
      data-stage3-transfer-to-role={acceptedTransfer ? acceptedTransfer.toRoleId : undefined}
    >
      <div className="no996-s3__surface">
        {/* Accessible page heading; visually hidden to keep the work surface immersive. */}
        <h1 className="no996-s3__title no996-s3-srOnly">{selectedTemplate?.name ?? '总控台'}</h1>

        <div className="no996-s3__topLeft">
          <div ref={archWrapRef} className="no996-s3__archWrap">
            <button
              ref={archTriggerRef}
              type="button"
              className="no996-s3__archTrigger"
              data-stage3-action="toggle-architectures"
              data-stage3-adoption={isPreview ? 'preview' : 'adopted'}
              aria-haspopup="dialog"
              aria-expanded={showArchitectures}
              aria-label={`团队架构：${selectedTemplate?.name ?? '选择团队'}`}
              title="切换团队架构"
              onClick={() => setShowArchitectures((value) => {
                const next = !value
                if (next) setPagePanelOpen(false)
                return next
              })}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' && !showArchitectures) {
                  event.preventDefault()
                  setShowArchitectures(true)
                }
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="4" rx="1.2" /><rect x="3" y="16" width="6" height="4" rx="1.2" /><rect x="15" y="16" width="6" height="4" rx="1.2" /><path d="M12 7v4M6 16v-2.5h12V16" /></svg>
              <span className="no996-s3__archTriggerText">{selectedTemplate?.name ?? '选择团队'}</span>
              <svg className="no996-s3__archTriggerChevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            {showArchitectures ? (
              <div
                className="no996-s3__archPop"
                data-stage3-architectures=""
                role="dialog"
                aria-label="团队架构预览与选择"
              >
                <div className="no996-s3__archPopHead">
                  <strong>团队架构</strong>
                  <span>选择只预览，不自动派单</span>
                </div>
                <div className="no996-s3__archList" role="group" aria-label="五套团队架构">
                  {templates.length === 0 ? (
                    <p className="no996-s3__archEmpty">{loading ? '正在读取团队架构…' : '暂无可选架构'}</p>
                  ) : templates.map((template) => {
                    const selected = template.id === selectedTemplateId
                    const adopted = state?.adoptedTemplateId === template.id
                    return (
                      <button
                        key={template.id}
                        type="button"
                        className={`no996-s3__archCard${selected ? ' is-selected' : ''}${adopted ? ' is-adopted' : ''}`}
                        data-stage3-template-card={template.id}
                        aria-pressed={selected}
                        onClick={() => selectTemplate(template.id)}
                      >
                        <span className="no996-s3__archTop">
                          <strong>{template.name}</strong>
                          <span className="no996-s3__archState">{adopted ? '已采用' : selected ? '预览中' : ''}</span>
                        </span>
                        <span className="no996-s3__archDesc">{template.tagline || template.description || ''}</span>
                        <span className="no996-s3__archRoles">
                          {(template.roles ?? []).map((role) => role.name).join(' · ')}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {adoptError ? (
                  <div className="no996-s3__popError" role="alert" data-stage3-adopt-error="">
                    <span>采用失败：{adoptError}</span>
                    <button type="button" className="no996-s3__link" onClick={() => void onAdopt()}>重试</button>
                  </div>
                ) : null}
                <div className="no996-s3__archFoot">
                  <button
                    type="button"
                    className="no996-s3__btn no996-s3__btn--primary"
                    data-stage3-action="adopt"
                    disabled={adopting || loading || !selectedTemplate || state?.adoptedTemplateId === selectedTemplateId}
                    onClick={() => void onAdopt()}
                  >
                    {adopting ? '保存中…' : state?.adoptedTemplateId === selectedTemplateId ? '当前已采用' : '采用此架构'}
                  </button>
                  <button
                    type="button"
                    className="no996-s3__btn no996-s3__btn--ghost"
                    data-stage3-arch-manage=""
                    onClick={() => {
                      setMode('team')
                      closeArchitectures(false)
                    }}
                  >
                    管理团队
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="no996-s3__main">
          <div
            className={`no996-s3__stage no996-s3__stage--${mode}`}
            data-stage3-mode={mode}
            id="no996-s3-stage"
          >
            {mode === 'plane' ? (
              <BoardCanvas
                template={selectedTemplate}
                roles={roles}
                members={members}
                boundMembers={boundMembers}
                tasks={tasks}
                selectedRoleId={selectedRole?.id}
                loading={loading}
                useReducedMotion={reducedMotion}
                onSelectRole={handleBoardSelect}
                onOpenMember={openMember}
                onOpenConversation={openConversation}
                onOpenTeam={(roleId) => {
                  setSelectedRoleId(roleId)
                  setMode('team')
                }}
                onOpenPage={(pageId, roleId) => handleOpenPage(pageId, roleId, 'node')}
              />
            ) : null}

            {mode === 'island' ? (
              <div className="no996-s3__islandWrap" data-stage3-island-wrap="">
                <Stage3Island
                  template={selectedTemplate}
                  roles={roles}
                  members={members}
                  selectedRoleId={selectedRole?.id}
                  isPreview={isPreview}
                  onSelectRole={(roleId) => openDetail(roleId)}
                  onOpenMember={openMember}
                  transfer={pendingTransfer ?? undefined}
                  onTransfer={acceptIslandTransfer}
                  adopted={!isPreview}
                  spaceId={spaceId ?? null}
                  rootSessionId={boundSessionId}
                  workSnapshot={workSnapshot}
                  tasks={tasks}
                  activity={{ runningSessionIds: rootSessions.filter((session) => session.running).map((session) => session.id) }}
                  bindings={islandBindings}
                  onRetryWork={() => { void refreshProjection() }}
                />
              </div>
            ) : null}

            {mode === 'group' ? (
              <GroupWork
                template={selectedTemplate}
                templates={templates}
                roles={roles}
                members={members}
                boundMembers={boundMembers}
                tasks={tasks}
                selectedRole={selectedRole}
                selectedMember={selectedMember}
                projectionEnabled={projection?.enabled === true}
                projectionLoading={projectionLoading}
                projectionError={projectionError}
                boundSessionId={boundSessionId}
                onSelectRole={selectRoleFromGroup}
                onOpenMember={openMember}
                onOpenConversation={openConversation}
                onOpenDetail={openDetail}
                onRefreshProjection={() => { void refreshProjection() }}
              />
            ) : null}

            {mode === 'team' ? (
              <TeamWork
                template={selectedTemplate}
                roles={roles}
                members={members}
                boundMembers={boundMembers}
                tasks={tasks}
                projectionEnabled={projection?.enabled === true}
                projectionLoading={projectionLoading}
                projectionError={projectionError}
                boundSessionId={boundSessionId}
                selectedRoleId={selectedRole?.id}
                unassignedMembers={unassignedMembers.map((member) => member.label || member.name || '成员')}
                onSelectRole={selectRoleFromGroup}
                onOpenMember={openMember}
                onOpenConversation={openConversation}
                onOpenDetail={openDetail}
                onOpenArchitectures={() => {
                  setPagePanelOpen(false)
                  setShowArchitectures(true)
                }}
                onRefreshProjection={() => { void refreshProjection() }}
              />
            ) : null}
          </div>

          {detailVisible && selectedRole ? (
            <RoleDetail
              role={selectedRole}
              templateId={selectedTemplate?.id ?? ''}
              member={selectedMember}
              tasks={tasks}
              projectionEnabled={projection?.enabled === true}
              instruction={instruction}
              delivery={delivery}
              sending={sending}
              receipt={promptReceipt}
              error={promptError}
              pageNotice={pageNotice}
              closeButtonRef={detailCloseRef}
              onInstructionChange={setInstruction}
              onDeliveryChange={setDelivery}
              onSend={() => { void sendTargeted() }}
              onClose={closeDetail}
              onOpenMember={openMember}
              onOpenConversation={openConversation}
              onOpenPage={(pageId) => handleOpenPage(pageId, selectedRole.id, 'detail')}
            />
          ) : null}
        </div>

        {/* Real status/projection hooks for assistive tech and existing tests; not visible. */}
        <div className="no996-s3-srOnly" aria-live="polite">
          <span data-stage3-team-state={stateValue} data-stage3-state-line="">{stateLabel}</span>
          {boundSessionId ? <span data-stage3-bound-session-note={boundSessionId} aria-hidden="true" /> : null}
        </div>

        <div className="no996-s3__toasts" aria-live="polite">
          {loadError ? (
            <div className="no996-s3__toast is-error" role="alert" data-stage3-load-error="">
              <span>读取团队架构失败：{loadError}</span>
              <button type="button" className="no996-s3__link" onClick={() => void loadBootstrap()}>重试</button>
            </div>
          ) : null}
          {projectionError ? (
            <div className="no996-s3__toast is-error" role="alert" data-stage3-projection-error="">
              <span>读取团队任务失败：{projectionError}</span>
              <button type="button" className="no996-s3__link" onClick={() => { void refreshProjection() }}>重试</button>
            </div>
          ) : null}
          {notice ? (
            <div className="no996-s3__toast" role="status" data-stage3-notice="">
              <span>{notice}</span>
              <button type="button" className="no996-s3__toastClose" aria-label="关闭提示" onClick={() => setNotice(null)}>×</button>
            </div>
          ) : null}
          {pendingTransfer ? (
            <div
              className="no996-s3__toast"
              role="status"
              data-stage3-transfer-pending-note=""
              data-stage3-transfer-note-seq={pendingTransfer.seq}
            >
              <span>任务交接：{pendingTransfer.fromRoleName} → {pendingTransfer.toRoleName}</span>
              <button type="button" className="no996-s3__link" onClick={() => setMode('island')}>到 3D 空间查看</button>
            </div>
          ) : null}
          {acceptedTransfer ? (
            <div
              className="no996-s3__toast"
              role="status"
              data-stage3-transfer-status=""
              data-stage3-transfer-status-seq={acceptedTransfer.seq}
            >
              <span>已交接：{acceptedTransfer.fromRoleName} → {acceptedTransfer.toRoleName}</span>
            </div>
          ) : null}
          {routing.status === 'error' ? (
            <div className="no996-s3__toast is-error" role="alert" data-stage3-routing-error="">
              <span>成员身份校验失败：{routing.error}</span>
              <button type="button" className="no996-s3__link" onClick={() => { void refreshProjection() }}>重试</button>
            </div>
          ) : null}
        </div>

        <footer className="no996-s3__hud">
          <div className="no996-s3__hudLeft">
            <div ref={pageWrapRef} className="no996-s3__pageWrap">
              <button
                ref={pageTriggerRef}
                type="button"
                className="no996-s3__hudPill"
                data-stage3-action="page-panel"
                aria-haspopup="dialog"
                aria-expanded={pagePanelOpen}
                onClick={() => setPagePanelOpen((value) => {
                  const next = !value
                  if (next) setShowArchitectures(false)
                  return next
                })}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 9v11" /></svg>
                <span>本页面板</span>
              </button>
              {pagePanelOpen ? (
                <div className="no996-s3__popover no996-s3__popover--up" role="dialog" aria-label="本页面板">
                  <div className="no996-s3__popoverTitle">本页面板</div>
                  <button
                    type="button"
                    className="no996-s3__menuItem"
                    data-stage3-panel="open-conversation"
                    onClick={() => { setPagePanelOpen(false); openConversation() }}
                  >
                    打开 AI 对话
                  </button>
                  <button
                    type="button"
                    className="no996-s3__menuItem"
                    data-stage3-panel="refresh"
                    onClick={() => { setPagePanelOpen(false); void refreshProjection() }}
                  >
                    刷新团队任务
                  </button>
                  <label className="no996-s3__sessionPick">
                    <span>主会话</span>
                    <select
                      className="no996-s3__select"
                      data-stage3-session-select=""
                      value={boundSessionId}
                      onChange={(event) => {
                        setBoundSessionId(event.target.value)
                        setProjection(null)
                        setProjectionError(null)
                        setPagePanelOpen(false)
                      }}
                      aria-label="选择绑定的主会话"
                    >
                      <option value="">未绑定</option>
                      {rootSessions.map((session, index) => (
                        <option key={session.id} value={session.id}>
                          {(session.displayTitle || session.title || `对话 ${index + 1}`).slice(0, 40)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="no996-s3__menuItem"
                    data-no996-action="open-plugins"
                    onClick={() => { setPagePanelOpen(false); openPlugins() }}
                  >
                    管理插件
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <nav className="no996-s3__views" role="tablist" aria-label="工作台视图">
            {MODE_LABELS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                ref={(element) => { modeButtonRefs.current[item.id] = element }}
                id={`no996-s3-tab-${item.id}`}
                aria-selected={mode === item.id}
                aria-controls="no996-s3-stage"
                tabIndex={mode === item.id ? 0 : -1}
                className={`no996-s3__mode${mode === item.id ? ' is-active' : ''}`}
                data-stage3-mode-tab={item.id}
                onClick={() => setMode(item.id)}
                onKeyDown={(event) => {
                  let nextIndex = -1
                  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % MODE_LABELS.length
                  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + MODE_LABELS.length) % MODE_LABELS.length
                  else if (event.key === 'Home') nextIndex = 0
                  else if (event.key === 'End') nextIndex = MODE_LABELS.length - 1
                  if (nextIndex < 0) return
                  event.preventDefault()
                  const next = MODE_LABELS[nextIndex]
                  setMode(next.id)
                  modeButtonRefs.current[next.id]?.focus()
                }}
              >
                <ViewIcon mode={item.id} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="no996-s3__hudRight">
            <button
              type="button"
              className="no996-s3__aiBtn"
              data-no996-action="open-conversation"
              data-stage3-action="open-conversation"
              aria-label="AI 对话"
              title="AI 对话"
              onClick={toggleConversation}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4V5z" /><path d="M8.5 9.5h7M8.5 12.5h4.5" /></svg>
              <span>AI 对话</span>
            </button>
          </div>
        </footer>
      </div>
    </section>
  )
}
