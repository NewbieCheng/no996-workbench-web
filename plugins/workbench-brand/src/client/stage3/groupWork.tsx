import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { CheckSquare, Maximize2, MessageSquare, PanelRight, Search, Send, Users } from 'lucide-react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatDockPresentation } from '../chat/state.ts'
import { SessionMetaBar, type EmbeddedConversationView } from '../chat/SessionMetaBar.tsx'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import type { Stage3RunState } from './Stage3ComposerHost.tsx'
import type { OrchestrationSnapshot } from './orchestration/types.ts'
import { resolveAgentEntry } from './agentRouting.ts'
import { AgentDeliveries } from './AgentDeliveries.tsx'

interface TeamViewProps {
  template: Stage3Template | null
  roles: Stage3Role[]
  members: NativeMember[]
  boundMembers?: Record<string, NativeMember>
  tasks: NativeTask[]
  projectionEnabled: boolean
  projectionLoading: boolean
  projectionError: string | null
  boundSessionId: string
  onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
  onOpenDetail: (roleId: string, trigger?: HTMLElement | null) => void
  onRefreshProjection: () => void
}

export interface GroupWorkProps extends TeamViewProps {
  templates?: Stage3Template[]
  architectureName?: string
  selectedRole: Stage3Role | null
  selectedMember?: NativeMember
  runningSessionIds?: readonly string[]
  activeGroupRoleId?: string
  onSelectGroupRole?: (roleId: string) => void
  /** Opens the explicit architecture-dispatch confirmation dialog. Never sends by itself. */
  onOpenDispatch?: (trigger?: HTMLElement | null) => void
  dispatchBusy?: boolean
  onOpenAgentChat?: (roleId: string, presentation?: ChatDockPresentation) => void
  chatDockOpen?: boolean
  onCloseChatDock?: () => void
  retainedSession?: SessionReference | null
  activeSessionKey?: string
  retainError?: string | null
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  renderSlot?: (key: 'no996.stage3.composer', owner: {
    readonly showTranscript?: boolean
    readonly view?: EmbeddedConversationView
    readonly onPromptSubmitted?: (sessionId: string) => void
    readonly onRunStateChange?: (state: Stage3RunState) => void
  }) => ReactNode
  onRunStateChange?: (state: Stage3RunState) => void
  /** Unified orchestration snapshot; demo mode renders replaceable playbook stream. */
  orchestration?: OrchestrationSnapshot
}

export interface TeamWorkProps extends TeamViewProps {
  selectedRoleId?: string
  unassignedMembers?: string[]
  onOpenArchitectures: (trigger?: HTMLElement | null) => void
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待办', in_progress: '进行中', completed: '已完成', blocked: '受阻', waiting: '待处理',
}

function memberLabel(member: NativeMember) {
  return member.label || member.name || member.id
}

function ownedBy(tasks: NativeTask[], member?: NativeMember) {
  return member ? tasks.filter(task => task.ownerId === member.id) : []
}

function MemberActions({ view, role }: { view: TeamViewProps; role: Stage3Role }) {
  const member = view.boundMembers?.[role.id]
  const group = 'selectedRole' in view
  const entry = resolveAgentEntry(role.id, view.roles, view.boundMembers ?? {}, view.boundSessionId, {
    visibleMemberIds: view.members.map(item => item.id),
  })
  const direct = Boolean(entry && !entry.isLead && entry.isContinuable && entry.sessionTarget)
  return <>
    {!role.lead && member && direct && (
      <button type="button" className="no996-s3__btn no996-s3__btn--small"
        data-stage3-group-open-member={group ? member.id : undefined}
        data-stage3-team-open-member={group ? undefined : member.id}
        onClick={() => view.onOpenMember(member.id)}>成员对话</button>
    )}
    {!role.lead && member && !direct && (
      <span className="no996-s3-tag" data-stage3-member-unavailable="" style={{ fontSize: 11, padding: '4px 8px' }}>
        {entry?.unavailableReason ?? '该成员不可续聊，请由主管处理'}
      </span>
    )}
    <button type="button" className="no996-s3__btn no996-s3__btn--small"
      onClick={event => view.onOpenDetail(role.id, event.currentTarget)}>详情</button>
    <button type="button" className="no996-s3__btn no996-s3__btn--small no996-s3__btn--primary"
      data-stage3-group-open-main={group ? '' : undefined} data-stage3-team-open-main={group ? undefined : ''}
      onClick={view.onOpenConversation}>打开主对话</button>
  </>
}

function EmptyTeam({ view }: { view: TeamViewProps }) {
  const { projectionError, projectionLoading, boundSessionId } = view
  return (
    <div className="no996-s3-empty" data-stage3-group-empty="">
      <strong>{projectionError ? '读取团队失败' : projectionLoading ? '正在读取成员…' : '尚未连接团队'}</strong>
      {!projectionLoading && <>
        <p>{projectionError || '在主对话中说明需求，主管会按需安排成员；需要按当前架构一次性派工时，请使用「按当前架构派工」。'}</p>
        <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small"
          onClick={projectionError && boundSessionId ? view.onRefreshProjection : view.onOpenConversation}>
          {projectionError && boundSessionId ? '重试' : boundSessionId ? '打开主对话' : '开始团队协作'}
        </button>
      </>}
    </div>
  )
}

function TaskList({ view, tasks }: { view: TeamViewProps; tasks: NativeTask[] }) {
  const byId = new Map(view.tasks.map(task => [task.id, task]))
  const people = new Map(Object.values(view.boundMembers ?? {}).map(member => [member.id, memberLabel(member)]))
  if (!tasks.length) return <p className="no996-s3-emptyText">
    {view.projectionLoading ? '正在读取任务…' : view.projectionError ? '暂时无法读取任务。' : view.projectionEnabled ? '暂无共享任务。' : '团队协作未开启。'}
  </p>
  return (
    <ul className="no996-s3-group__tasks">
      {tasks.map(task => (
        <li key={task.id} className="no996-s3-handoff" data-stage3-task-id={task.id} data-stage3-task-status={task.status}>
          <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>{STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}</span>
          <div className="no996-s3-handoff__body">
            <strong>{task.subject || task.id}</strong>
            <p className="no996-s3-handoff__meta">
              {task.ownerId ? people.get(task.ownerId) || task.ownerName || '已认领' : '未认领'}
              {typeof task.revision === 'number' && ` · 版本 ${task.revision}`}
            </p>
            {task.blockedBy?.length ? <p>前置任务：{task.blockedBy.map(id => byId.get(id)?.subject || id).join('、')}</p> : null}
            {task.description && <p>{task.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * WeChat-Desktop-inspired Work Group view that embeds the REAL official DSH
 * conversation (`conversation.content`, `showTranscript: true`) instead of
 * reinventing a chat stream or composer. Plain `@` text is not a dispatch
 * switch: only a continuable bound member has a direct session target, and
 * everything else is explicitly routed to the current team lead.
 */
export function GroupWork(view: GroupWorkProps) {
  const {
    roles,
    members,
    tasks,
    boundMembers = {},
    boundSessionId,
    architectureName = '协作团队',
    runningSessionIds = [],
    activeGroupRoleId = '',
    onSelectGroupRole,
    onOpenDispatch,
    dispatchBusy = false,
    onOpenAgentChat,
    chatDockOpen = false,
    onCloseChatDock,
    retainedSession,
    activeSessionKey = '',
    retainError = null,
    SessionProvider,
    renderSlot,
    onRunStateChange,
    orchestration,
  } = view

  const [query, setQuery] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [convView, setConvView] = useState<EmbeddedConversationView>('chat')
  const chatRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setConvView('chat')
  }, [activeSessionKey])

  const routingOptions = useMemo(() => ({ visibleMemberIds: members.map(member => member.id) }), [members])

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return roles
    return roles.filter(r =>
      r.name.toLowerCase().includes(q)
      || (r.duty ?? '').toLowerCase().includes(q)
      || (boundMembers[r.id] && memberLabel(boundMembers[r.id]!).toLowerCase().includes(q)),
    )
  }, [roles, boundMembers, query])

  if (orchestration?.source === 'demo') {
    const q = query.trim().toLowerCase()
    const demoAgents = orchestration.agents.filter((a) =>
      !q || a.name.toLowerCase().includes(q) || a.roleTitle.toLowerCase().includes(q) || a.currentAction.toLowerCase().includes(q),
    )
    const selectedDemoAgent = activeGroupRoleId ? orchestration.agents.find((a) => a.roleId === activeGroupRoleId) ?? null : null
    const deptById = new Map(orchestration.departments.map((d) => [d.id, d]))
    const visibleMessages = selectedDemoAgent
      ? orchestration.groupMessages.filter((m) => m.senderRoleId === selectedDemoAgent.roleId || m.channelRoleId === selectedDemoAgent.roleId || m.handoffTo?.includes(selectedDemoAgent.name))
      : orchestration.groupMessages

    return (
      <section className="no996-s3-wx" data-stage3-group="" data-stage3-group-demo="true" aria-label="工作群（演示剧本）">
        <aside className="no996-s3-wx__aside" aria-label="演示群聊与成员列表">
          <div className="no996-s3-wx__search">
            <Search size={14} strokeWidth={1.8} className="no996-s3-wx__searchIcon" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="搜索部门或 Agent…"
              aria-label="搜索部门或 Agent"
            />
          </div>
          <div className="no996-s3-wx__list" role="list">
            <button
              type="button"
              role="listitem"
              className={`no996-s3-wx__row${!selectedDemoAgent ? ' is-active' : ''}`}
              onClick={() => onSelectGroupRole?.('')}
            >
              <span className="no996-s3-wx__avatar is-group" aria-hidden="true">
                <Users size={16} strokeWidth={1.9} />
                <span className="no996-s3-wx__dot" />
              </span>
              <span className="no996-s3-wx__rowBody">
                <span className="no996-s3-wx__rowTop">
                  <strong>全员工作群（演示）</strong>
                  <span className="no996-s3-wx__badge is-group">{orchestration.agents.length} 人</span>
                </span>
                <span className="no996-s3-wx__rowDesc">{orchestration.stepTitle || '多部门协作演练中'}</span>
              </span>
            </button>
            <div className="no996-s3-wx__sectionLabel">在岗 Agent · {demoAgents.length}</div>
            {demoAgents.map((agent) => {
              const dept = deptById.get(agent.departmentId)
              const active = selectedDemoAgent?.roleId === agent.roleId
              const isWorking = agent.status === 'running' || agent.status === 'review' || agent.status === 'handoff'
              return (
                <button
                  key={agent.roleId}
                  type="button"
                  role="listitem"
                  data-stage3-group-demo-member={agent.roleId}
                  className={`no996-s3-wx__row${active ? ' is-active' : ''}`}
                  onClick={() => {
                    view.onSelectRole(agent.roleId)
                    onSelectGroupRole?.(agent.roleId)
                  }}
                >
                  <span className="no996-s3-wx__avatar" aria-hidden="true" style={{ borderColor: dept?.accent }}>
                    {agent.name.slice(0, 1)}
                    {isWorking ? <span className="no996-s3-wx__dot" /> : null}
                  </span>
                  <span className="no996-s3-wx__rowBody">
                    <span className="no996-s3-wx__rowTop">
                      <strong>{agent.name}</strong>
                      <span className="no996-s3-wx__badge is-direct">{dept?.name ?? agent.roleTitle}</span>
                    </span>
                    <span className="no996-s3-wx__rowDesc">{agent.currentAction}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </aside>

        <div className="no996-s3-wx__main">
          <header className="no996-s3-wx__head">
            <div className="no996-s3-wx__headInfo">
              <strong>{selectedDemoAgent ? `${selectedDemoAgent.name} · 执行明细` : `${orchestration.scenarioTitle} · 群协作流`}</strong>
              <span>演示剧本 · 可替换数据（不调用真实模型，不写入真实会话）</span>
            </div>
            <div className="no996-s3-wx__headActions">
              {selectedDemoAgent ? (
                <button type="button" className="no996-s3-wx__toolBtn" onClick={() => view.onOpenDetail(selectedDemoAgent.roleId)}>
                  <span>查看节点透视</span>
                </button>
              ) : null}
              <span className="no996-s3-wx__badge" style={{ background: 'color-mix(in srgb, #f59e0b 16%, transparent)', color: '#b45309' }}>
                阶段 {(orchestration.stepIndex ?? 0) + 1}/{orchestration.stepCount ?? 1}
              </span>
            </div>
          </header>

          <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {selectedDemoAgent ? (
              <div style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{selectedDemoAgent.name} · {selectedDemoAgent.roleTitle}</strong>
                  <span style={{ fontSize: 12, opacity: 0.78 }}>{selectedDemoAgent.progress ?? 0}%</span>
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--s3-ink-2)' }}>{selectedDemoAgent.currentAction}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {selectedDemoAgent.steps.map((s) => (
                    <span key={s.id} style={{ padding: '3px 9px', borderRadius: 999, fontSize: 11.5, border: '1px solid var(--s3-border)', background: s.status === 'done' ? 'color-mix(in srgb, #10b981 12%, transparent)' : s.status === 'running' ? 'color-mix(in srgb, #6366f1 12%, transparent)' : 'transparent' }}>
                      {s.status === 'done' ? '✓ ' : s.status === 'running' ? '● ' : '○ '}{s.label}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {visibleMessages.length > 0 ? visibleMessages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex', flexDirection: 'column', gap: 5,
                  padding: '11px 14px', borderRadius: 13,
                  border: '1px solid var(--s3-border)',
                  background: msg.kind === 'report'
                    ? 'color-mix(in srgb, #14b8a6 8%, var(--s3-surface))'
                    : msg.kind === 'handoff'
                      ? 'color-mix(in srgb, #f59e0b 8%, var(--s3-surface))'
                      : 'var(--s3-surface)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <strong>{msg.senderName}</strong>
                  <span style={{ padding: '1px 7px', borderRadius: 999, fontSize: 10.5, border: '1px solid var(--s3-border)', color: 'var(--s3-ink-2)' }}>
                    {msg.senderDept}
                  </span>
                  {msg.handoffTo ? <span style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>→ 交接给 {msg.handoffTo}</span> : null}
                  <span style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--s3-ink-2)' }}>{msg.timestamp}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{msg.text}</p>
                {msg.toolCall ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 8, background: 'color-mix(in srgb, #6366f1 10%, transparent)', fontSize: 11.5 }}>
                    <code>{msg.toolCall.name}</code>
                    <span style={{ color: 'var(--s3-ink-2)' }}>{msg.toolCall.summary}</span>
                    <strong>{msg.toolCall.status === 'done' ? '完成' : '执行中'}</strong>
                  </div>
                ) : null}
              </div>
            )) : (
              <div style={{ padding: 24, textAlign: 'center', fontSize: 12.5, color: 'var(--s3-ink-2)' }}>
                当前成员暂无协作发言，推进演示阶段后将实时更新。
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  const activeRole = activeGroupRoleId ? roles.find(r => r.id === activeGroupRoleId) ?? null : null
  const activeMember = activeRole ? boundMembers[activeRole.id] : undefined
  const activeEntry = activeRole ? resolveAgentEntry(activeRole.id, roles, boundMembers, boundSessionId, routingOptions) : null
  const activeContinuable = Boolean(activeEntry && !activeEntry.isLead && activeEntry.isContinuable && activeEntry.sessionTarget)
  const activeUnavailable = Boolean(activeRole && !activeRole.lead && !activeContinuable)
  const activeUnavailableText = activeUnavailable
    ? activeEntry?.unavailableReason ?? '该成员不可续聊，请由主管处理'
    : ''
  const recipientKind: 'member' | 'lead' | 'none' = activeContinuable ? 'member' : boundSessionId ? 'lead' : 'none'
  const isGroupRunning = runningSessionIds.includes(boundSessionId)
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length

  const headerTitle = activeContinuable && activeRole
    ? `${activeRole.name} · 专属会话`
    : `${architectureName}工作群 (${roles.length || 1})`

  const headerSubtitle = activeContinuable && activeRole
    ? activeRole.duty
    : activeUnavailable && activeRole
      ? activeUnavailableText
      : activeRole?.lead
        ? `当前聚焦：团队主管 · 将发给：团队主管`
        : inProgressCount > 0
          ? `${inProgressCount} 项任务进行中 · 共 ${tasks.length} 项共享任务`
          : tasks.length > 0
            ? `共 ${tasks.length} 项共享任务 · 当前收件：团队主管`
            : '下方为官方对话输入框，消息发给团队主管；按架构派工请用「按当前架构派工」'

  return (
    <section className="no996-s3-wx" data-stage3-group="" aria-label="工作群">
      <aside className="no996-s3-wx__aside" aria-label="群聊与成员列表">
        <div className="no996-s3-wx__search">
          <Search size={14} strokeWidth={1.8} className="no996-s3-wx__searchIcon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="搜索成员或群聊…"
            aria-label="搜索成员或群聊"
          />
        </div>

        <div className="no996-s3-wx__list" role="list">
          <button
            type="button"
            role="listitem"
            className={`no996-s3-wx__row${!activeContinuable && !activeGroupRoleId ? ' is-active' : ''}`}
            onClick={() => onSelectGroupRole?.('')}
          >
            <span className="no996-s3-wx__avatar is-group" aria-hidden="true">
              <Users size={16} strokeWidth={1.9} />
              {isGroupRunning ? <span className="no996-s3-wx__dot" /> : null}
            </span>
            <span className="no996-s3-wx__rowBody">
              <span className="no996-s3-wx__rowTop">
                <strong>全员工作群</strong>
                <span className="no996-s3-wx__badge is-group">{roles.length || 1} 人</span>
              </span>
              <span className="no996-s3-wx__rowDesc">
                {isGroupRunning ? '主管协作处理中…' : `${architectureName} · ${tasks.length} 项任务`}
              </span>
            </span>
          </button>

          <div className="no996-s3-wx__sectionLabel">团队成员 · {filteredRoles.length}</div>

          {filteredRoles.map((role) => {
            const member = boundMembers[role.id]
            const entry = resolveAgentEntry(role.id, roles, boundMembers, boundSessionId, routingOptions)
            const isContinuable = Boolean(entry && !entry.isLead && entry.isContinuable && entry.sessionTarget)
            const isRunning = Boolean(member ? runningSessionIds.includes(member.id) : (role.lead && isGroupRunning))
            const taskCount = ownedBy(tasks, member).length
            const selected = activeGroupRoleId === role.id
            return (
              <button
                key={role.id}
                type="button"
                role="listitem"
                data-stage3-group-member={role.id}
                aria-pressed={selected}
                title={!role.lead && !isContinuable ? (entry?.unavailableReason ?? '该成员不可续聊，请由主管处理') : undefined}
                className={`no996-s3-wx__row${selected ? ' is-active' : ''}`}
                onClick={() => {
                  view.onSelectRole(role.id)
                  onSelectGroupRole?.(role.id)
                }}
              >
                <span className={`no996-s3-wx__avatar${role.lead ? ' is-lead' : ''}`} aria-hidden="true">
                  {role.name.slice(0, 1)}
                  {isRunning ? <span className="no996-s3-wx__dot" /> : null}
                </span>
                <span className="no996-s3-wx__rowBody">
                  <span className="no996-s3-wx__rowTop">
                    <strong>{role.name}</strong>
                    <span className={`no996-s3-wx__badge${isContinuable ? ' is-direct' : ''}`}>
                      {role.lead ? '主管' : isContinuable ? '可直聊' : '由主管处理'}
                    </span>
                  </span>
                  <span className="no996-s3-wx__rowDesc">
                    {isRunning ? '正在执行…' : taskCount > 0 ? `${taskCount} 项任务 · ${role.duty}` : role.duty}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      <div className="no996-s3-wx__main">
        <header className="no996-s3-wx__head" style={{ flexWrap: 'wrap' }}>
          <div className="no996-s3-wx__headInfo">
            <strong>{headerTitle}</strong>
            <span>{headerSubtitle}</span>
          </div>
          <div className="no996-s3-wx__headActions" style={{ flexWrap: 'wrap', justifyContent: 'flex-end', minWidth: 0, flex: '1 1 auto' }}>
            {onOpenDispatch ? (
              <button
                type="button"
                className="no996-s3-wx__toolBtn"
                data-stage3-dispatch-open="group"
                data-stage3-group-dispatch=""
                disabled={dispatchBusy}
                onClick={(event) => onOpenDispatch(event.currentTarget)}
                title="按当前架构向团队主管派工（先确认再派发，不经过下方官方输入框）"
              >
                <Send size={13} strokeWidth={1.85} aria-hidden="true" />
                <span>按当前架构派工</span>
              </button>
            ) : null}
            <button
              type="button"
              className={`no996-s3-wx__toolBtn${drawerOpen ? ' is-active' : ''}`}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((v) => !v)}
              title="展开或收起共享任务看板"
            >
              <CheckSquare size={14} strokeWidth={1.85} aria-hidden="true" />
              <span>任务看板 ({tasks.length})</span>
            </button>
            <button
              type="button"
              className="no996-s3-wx__toolBtn"
              onClick={() => onOpenAgentChat ? onOpenAgentChat(activeRole?.id ?? roles[0]?.id ?? 'lead', 'dock') : view.onOpenConversation()}
              title="在右侧协作面板打开"
            >
              <PanelRight size={14} strokeWidth={1.85} aria-hidden="true" />
              <span>侧栏</span>
            </button>
            <button
              type="button"
              className="no996-s3-wx__toolBtn"
              onClick={() => onOpenAgentChat ? onOpenAgentChat(activeRole?.id ?? roles[0]?.id ?? 'lead', 'float') : view.onOpenConversation()}
              title="在悬浮对话窗中打开"
            >
              <Maximize2 size={13} strokeWidth={1.85} aria-hidden="true" />
              <span>浮窗</span>
            </button>
          </div>
        </header>

        <div
          className="no996-s3-wx__recipient"
          data-stage3-group-recipient={recipientKind}
          role="status"
          style={{
            flex: 'none', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px',
            padding: '6px 16px', borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.08))',
            background: 'var(--dsw-alias-bg-layer-1, #f9f9fa)',
            fontSize: 11.5, lineHeight: 1.5, color: 'var(--dsw-alias-label-secondary, #5c6268)',
          }}
        >
          {activeContinuable && activeRole ? (
            <span>
              <strong style={{ color: 'var(--dsw-alias-label-primary, #0a0b0d)', fontWeight: 600 }}>将发给：{activeRole.name}</strong>
              （该成员可续聊，消息直接进入其官方专属会话）
            </span>
          ) : boundSessionId ? (
            <>
              <span>
                <strong style={{ color: 'var(--dsw-alias-label-primary, #0a0b0d)', fontWeight: 600 }}>将发给：团队主管</strong>
                （下方官方输入框的消息只发给当前主管；@ 文本不会改派成员）
              </span>
              {activeUnavailable && activeRole ? (
                <span data-stage3-group-unavailable="" style={{ color: '#9c2f1c', fontWeight: 600 }}>
                  {activeUnavailableText}；不会发给 {activeRole.name}
                </span>
              ) : null}
            </>
          ) : (
            <span>尚未连接团队主管：请先打开主对话。</span>
          )}
        </div>

        <SessionMetaBar
          sessionId={activeContinuable && activeMember ? activeMember.id : boundSessionId || undefined}
          knownPresetId={activeContinuable ? activeMember?.agentPreset : activeRole?.presetId}
          knownTasks={activeContinuable ? ownedBy(tasks, activeMember) : tasks}
          view={convView}
          onViewChange={setConvView}
          onOpenFullConversation={view.onOpenConversation}
        />

        <div className="no996-s3-wx__body">
          <div className="no996-s3-wx__chat" ref={chatRef} data-stage3-group-activity="">
            {chatDockOpen ? (
              <div className="no996-s3-wx__elsewhere is-dockedNotice">
                <MessageSquare size={26} strokeWidth={1.5} aria-hidden="true" />
                <strong>当前会话已在右侧分屏 / 悬浮窗中打开</strong>
                <p>为保持同一会话只有一个输入框，此处已自动暂停内嵌。点击左侧任意成员或下方按钮即可切回此处内嵌查看。</p>
                {onCloseChatDock ? (
                  <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={onCloseChatDock}>
                    切回工作群内嵌
                  </button>
                ) : null}
              </div>
            ) : retainedSession && SessionProvider && renderSlot ? (
              <SessionProvider key={activeSessionKey || boundSessionId || 'lead'} session={retainedSession}>
                {renderSlot('no996.stage3.composer', {
                  showTranscript: true,
                  view: convView,
                  onRunStateChange,
                })}
              </SessionProvider>
            ) : retainError ? (
              <div className="no996-s3-wx__elsewhere" role="alert">
                <MessageSquare size={26} strokeWidth={1.5} aria-hidden="true" />
                <strong>无法加载该专属会话</strong>
                <p>{retainError}</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={view.onRefreshProjection}>
                    刷新团队状态
                  </button>
                  <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={view.onOpenConversation}>
                    在主对话中打开
                  </button>
                </div>
              </div>
            ) : (
              <div className="no996-s3-wx__elsewhere">
                <MessageSquare size={28} strokeWidth={1.5} aria-hidden="true" />
                <strong>正在连接工作群会话…</strong>
                <p>连接完成后将直接呈现官方 DSH 群聊消息流与原生输入框。</p>
                <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={view.onOpenConversation}>
                  打开主对话
                </button>
              </div>
            )}
          </div>

          {drawerOpen ? (
            <aside className="no996-s3-wx__drawer" aria-label="共享任务看板">
              <div className="no996-s3-wx__drawerHead">
                <strong>共享任务 · {tasks.length}</strong>
                <button type="button" className="no996-s3__link" disabled={view.projectionLoading} onClick={view.onRefreshProjection}>
                  {view.projectionLoading ? '刷新中…' : '刷新'}
                </button>
              </div>
              <div className="no996-s3-wx__drawerBody">
                <TaskList view={view} tasks={activeContinuable ? ownedBy(tasks, activeMember) : tasks} />
              </div>
            </aside>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export function TeamWork(view: TeamWorkProps) {
  const { template, roles, boundMembers = {}, tasks, selectedRoleId } = view
  const [expandedId, setExpandedId] = useState<string | null>(null)
  return (
    <section className="no996-s3-teamView" data-stage3-team-view="" aria-label="我的团队">
      <div className="no996-s3-team__head">
        <div className="no996-s3-team__titleBlock">
          <h2>我的团队</h2>
          {template?.tagline && <p>{template.tagline}</p>}
        </div>
        <div className="no996-s3-team__headActions">
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-team-switch=""
            onClick={event => view.onOpenArchitectures(event.currentTarget)}>工作群设置</button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-team-refresh=""
            disabled={view.projectionLoading} onClick={view.onRefreshProjection}>{view.projectionLoading ? '刷新中…' : '刷新任务'}</button>
        </div>
      </div>
      {!roles.length ? <EmptyTeam view={view} /> : (
        <div className="no996-s3-team__list" role="list">
          {roles.map(role => {
            const member = boundMembers[role.id]
            if (!member) return null
            const owned = ownedBy(tasks, member)
            const expanded = expandedId === member.id
            return (
              <article key={member.id} role="listitem" data-stage3-team-role={role.id}
                className={`no996-s3-teamRole${expanded ? ' is-expanded' : ''}${role.id === selectedRoleId ? ' is-selected' : ''}`}>
                <button type="button" className="no996-s3-teamRole__head" aria-expanded={expanded}
                  onClick={event => { view.onSelectRole(role.id, event.currentTarget); setExpandedId(expanded ? null : member.id) }}>
                  <span className="no996-s3-teamRole__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
                  <span className="no996-s3-teamRole__main">
                    <span className="no996-s3-teamRole__nameRow">
                      <strong>{role.name}</strong>
                      <em className="no996-s3-teamRole__bind is-bound">{memberLabel(member)}</em>
                    </span>
                    <span className="no996-s3-teamRole__duty">{role.duty}</span>
                  </span>
                  <span className="no996-s3-teamRole__side">
                    <span className="no996-s3-teamRole__taskCount">{owned.length} 项任务</span>
                    <span className="no996-s3-teamRole__chevron" aria-hidden="true">{expanded ? '收起' : '展开'}</span>
                  </span>
                </button>
                {expanded && <div className="no996-s3-teamRole__body">
                  {role.brief && <p>{role.brief}</p>}
                  <TaskList view={view} tasks={owned} />
                  <AgentDeliveries memberId={member.id} />
                  <div className="no996-s3-teamRole__actions"><MemberActions view={view} role={role} /></div>
                </div>}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
