import { useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { CheckSquare, Maximize2, MessageSquare, PanelRight, Search, Users } from 'lucide-react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatDockPresentation } from '../chat/state.ts'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import type { Stage3RunState } from './Stage3ComposerHost.tsx'
import { focusOfficialComposer } from './agentRouting.ts'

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
  onMentionRole?: (roleId: string) => void
  onOpenAgentChat?: (roleId: string, presentation?: ChatDockPresentation) => void
  chatDockOpen?: boolean
  onCloseChatDock?: () => void
  retainedSession?: SessionReference | null
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  renderSlot?: (key: 'no996.stage3.composer', owner: {
    readonly showTranscript?: boolean
    readonly onPromptSubmitted?: (sessionId: string) => void
    readonly onRunStateChange?: (state: Stage3RunState) => void
  }) => ReactNode
  onRunStateChange?: (state: Stage3RunState) => void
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
  return <>
    {!role.lead && member?.mode === 'continuable' && (
      <button type="button" className="no996-s3__btn no996-s3__btn--small"
        data-stage3-group-open-member={group ? member.id : undefined}
        data-stage3-team-open-member={group ? undefined : member.id}
        onClick={() => view.onOpenMember(member.id)}>成员对话</button>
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
        <p>{projectionError || '在主对话中说明需求，主管会按需安排成员。'}</p>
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
 * reinventing a chat stream or composer.
 */
export function GroupWork(view: GroupWorkProps) {
  const {
    roles,
    tasks,
    boundMembers = {},
    boundSessionId,
    architectureName = '协作团队',
    runningSessionIds = [],
    activeGroupRoleId = '',
    onSelectGroupRole,
    onMentionRole,
    onOpenAgentChat,
    chatDockOpen = false,
    onCloseChatDock,
    retainedSession,
    SessionProvider,
    renderSlot,
    onRunStateChange,
  } = view

  const [query, setQuery] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const chatRef = useRef<HTMLDivElement>(null)

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return roles
    return roles.filter(r =>
      r.name.toLowerCase().includes(q)
      || r.duty.toLowerCase().includes(q)
      || (boundMembers[r.id] && memberLabel(boundMembers[r.id]!).toLowerCase().includes(q)),
    )
  }, [roles, boundMembers, query])

  const activeRole = activeGroupRoleId ? roles.find(r => r.id === activeGroupRoleId) ?? null : null
  const activeMember = activeRole ? boundMembers[activeRole.id] : undefined
  const activeContinuable = Boolean(activeRole && !activeRole.lead && activeMember?.mode === 'continuable')
  const isGroupRunning = runningSessionIds.includes(boundSessionId)
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length

  const headerTitle = activeContinuable && activeRole
    ? `${activeRole.name} · 专属会话`
    : `${architectureName}工作群 (${roles.length || 1})`

  const headerSubtitle = activeContinuable && activeRole
    ? activeRole.duty
    : activeRole && !activeRole.lead
      ? `当前聚焦：@${activeRole.name} · 在下方 @ 可直接向该成员派单`
      : inProgressCount > 0
        ? `${inProgressCount} 项任务进行中 · 共 ${tasks.length} 项共享任务`
        : tasks.length > 0
          ? `共 ${tasks.length} 项共享任务 · 支持 @成员 定向协作`
          : '输入需求由团队主管调度，或点击下方 @ 快捷指定成员'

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
            const isContinuable = !role.lead && member?.mode === 'continuable'
            const isRunning = Boolean(member ? runningSessionIds.includes(member.id) : (role.lead && isGroupRunning))
            const taskCount = ownedBy(tasks, member).length
            const selected = activeGroupRoleId === role.id
            return (
              <button
                key={role.id}
                type="button"
                role="listitem"
                data-stage3-group-member={role.id}
                className={`no996-s3-wx__row${selected ? ' is-active' : ''}`}
                onClick={() => {
                  view.onSelectRole(role.id)
                  onSelectGroupRole?.(role.id)
                }}
                onDoubleClick={() => {
                  view.onSelectRole(role.id)
                  onSelectGroupRole?.(role.id)
                  requestAnimationFrame(() => focusOfficialComposer(chatRef.current))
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
                      {role.lead ? '主管' : isContinuable ? '可直聊' : '主控调度'}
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
        <header className="no996-s3-wx__head">
          <div className="no996-s3-wx__headInfo">
            <strong>{headerTitle}</strong>
            <span>{headerSubtitle}</span>
          </div>
          <div className="no996-s3-wx__headActions">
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

        <div className="no996-s3-wx__body">
          <div className="no996-s3-wx__chat" ref={chatRef} data-stage3-group-activity="">
            {chatDockOpen ? (
              <div className="no996-s3-wx__elsewhere">
                <MessageSquare size={28} strokeWidth={1.5} aria-hidden="true" />
                <strong>当前会话已在右侧分屏 / 悬浮窗中打开</strong>
                <p>为保持同一会话只有一个输入框，此处已自动暂停内嵌。</p>
                {onCloseChatDock ? (
                  <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={onCloseChatDock}>
                    切回工作群
                  </button>
                ) : null}
              </div>
            ) : retainedSession && SessionProvider && renderSlot ? (
              <SessionProvider session={retainedSession}>
                {renderSlot('no996.stage3.composer', {
                  showTranscript: true,
                  onRunStateChange,
                })}
              </SessionProvider>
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
