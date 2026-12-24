import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { MessageSquare } from 'lucide-react'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatDockPresentation } from '../chat/state.ts'
import { SessionMetaBar, type EmbeddedConversationView } from '../chat/SessionMetaBar.tsx'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import type { Stage3RunState } from './Stage3ComposerHost.tsx'
import type { OrchestrationSnapshot } from './orchestration/types.ts'
import { AgentDeliveries } from './AgentDeliveries.tsx'
import {
  demoAgentsFor,
  filterRoles,
  memberLabel,
  ownedBy,
  resolveGroupViewState,
  routingOptionsOf,
  selectedDemoAgentOf,
  visibleGroupMessages,
} from './group/model.ts'
import { EmptyTeam } from './group/EmptyTeam.tsx'
import { GroupWorkDemo } from './group/GroupWorkDemo.tsx'
import { GroupWorkDrawer } from './group/GroupWorkDrawer.tsx'
import { GroupWorkHeader } from './group/GroupWorkHeader.tsx'
import { GroupWorkSidebar } from './group/GroupWorkSidebar.tsx'
import { MemberActions } from './group/MemberActions.tsx'
import { TaskList } from './group/TaskList.tsx'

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

  const routingOptions = useMemo(() => routingOptionsOf(members), [members])

  const filteredRoles = useMemo(() => filterRoles(roles, boundMembers, query), [roles, boundMembers, query])

  if (orchestration?.source === 'demo') {
    const demoAgents = demoAgentsFor(orchestration, query)
    const selectedDemoAgent = selectedDemoAgentOf(orchestration, activeGroupRoleId)
    const visibleMessages = visibleGroupMessages(orchestration, selectedDemoAgent)
    return (
      <GroupWorkDemo
        orchestration={orchestration}
        query={query}
        onQueryChange={setQuery}
        demoAgents={demoAgents}
        selectedDemoAgent={selectedDemoAgent}
        visibleMessages={visibleMessages}
        onSelectGroupRole={onSelectGroupRole}
        onSelectRole={view.onSelectRole}
        onOpenDetail={view.onOpenDetail}
      />
    )
  }

  const {
    activeRole,
    activeMember,
    activeContinuable,
    activeUnavailable,
    activeUnavailableText,
    recipientKind,
    isGroupRunning,
    headerTitle,
    headerSubtitle,
  } = resolveGroupViewState({
    roles,
    members,
    boundMembers,
    boundSessionId,
    runningSessionIds,
    tasks,
    activeGroupRoleId,
    architectureName,
  })

  return (
    <section className="no996-s3-wx" data-stage3-group="" aria-label="工作群">
      <GroupWorkSidebar
        roles={roles}
        filteredRoles={filteredRoles}
        boundMembers={boundMembers}
        boundSessionId={boundSessionId}
        routingOptions={routingOptions}
        runningSessionIds={runningSessionIds}
        tasks={tasks}
        architectureName={architectureName}
        activeGroupRoleId={activeGroupRoleId}
        activeContinuable={activeContinuable}
        isGroupRunning={isGroupRunning}
        query={query}
        onQueryChange={setQuery}
        onSelectGroupRole={onSelectGroupRole}
        onSelectRole={view.onSelectRole}
      />

      <div className="no996-s3-wx__main">
        <GroupWorkHeader
          headerTitle={headerTitle}
          headerSubtitle={headerSubtitle}
          taskCount={tasks.length}
          dispatchBusy={dispatchBusy}
          onOpenDispatch={onOpenDispatch}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((v) => !v)}
          onOpenSide={() => (onOpenAgentChat ? onOpenAgentChat(activeRole?.id ?? roles[0]?.id ?? 'lead', 'dock') : view.onOpenConversation())}
          onOpenFloat={() => (onOpenAgentChat ? onOpenAgentChat(activeRole?.id ?? roles[0]?.id ?? 'lead', 'float') : view.onOpenConversation())}
          recipientKind={recipientKind}
          activeContinuable={activeContinuable}
          activeRole={activeRole}
          boundSessionId={boundSessionId}
          activeUnavailable={activeUnavailable}
          activeUnavailableText={activeUnavailableText}
        />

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
                  <Pressable className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={onCloseChatDock}>
                    切回工作群内嵌
                  </Pressable>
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
                  <Pressable className="no996-s3__btn no996-s3__btn--small" onClick={view.onRefreshProjection}>
                    刷新团队状态
                  </Pressable>
                  <Pressable className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={view.onOpenConversation}>
                    在主对话中打开
                  </Pressable>
                </div>
              </div>
            ) : (
              <div className="no996-s3-wx__elsewhere">
                <MessageSquare size={28} strokeWidth={1.5} aria-hidden="true" />
                <strong>正在连接工作群会话…</strong>
                <p>连接完成后将直接呈现官方 DSH 群聊消息流与原生输入框。</p>
                <Pressable className="no996-s3__btn no996-s3__btn--small" onClick={view.onOpenConversation}>
                  打开主对话
                </Pressable>
              </div>
            )}
          </div>

          {drawerOpen ? (
            <GroupWorkDrawer
              tasks={activeContinuable ? ownedBy(tasks, activeMember) : tasks}
              lookupTasks={tasks}
              boundMembers={boundMembers}
              projectionLoading={view.projectionLoading}
              projectionError={view.projectionError}
              projectionEnabled={view.projectionEnabled}
              onRefreshProjection={view.onRefreshProjection}
            />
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
          <Pressable className="no996-s3__btn no996-s3__btn--small" data-stage3-team-switch=""
            onClick={(event) => view.onOpenArchitectures(event.currentTarget)}>工作群设置</Pressable>
          <Pressable className="no996-s3__btn no996-s3__btn--small" data-stage3-team-refresh=""
            disabled={view.projectionLoading} onClick={view.onRefreshProjection}>{view.projectionLoading ? '刷新中…' : '刷新任务'}</Pressable>
        </div>
      </div>
      {!roles.length ? (
        <EmptyTeam
          projectionError={view.projectionError}
          projectionLoading={view.projectionLoading}
          boundSessionId={view.boundSessionId}
          onRefreshProjection={view.onRefreshProjection}
          onOpenConversation={view.onOpenConversation}
        />
      ) : (
        <div className="no996-s3-team__list" role="list">
          {roles.map((role) => {
            const member = boundMembers[role.id]
            if (!member) return null
            const owned = ownedBy(tasks, member)
            const expanded = expandedId === member.id
            return (
              <article key={member.id} role="listitem" data-stage3-team-role={role.id}
                className={`no996-s3-teamRole${expanded ? ' is-expanded' : ''}${role.id === selectedRoleId ? ' is-selected' : ''}`}>
                <Pressable className="no996-s3-teamRole__head" aria-expanded={expanded}
                  onClick={(event) => { view.onSelectRole(role.id, event.currentTarget); setExpandedId(expanded ? null : member.id) }}>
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
                </Pressable>
                {expanded && <div className="no996-s3-teamRole__body">
                  {role.brief && <p>{role.brief}</p>}
                  <TaskList
                    tasks={owned}
                    lookupTasks={tasks}
                    boundMembers={boundMembers}
                    projectionLoading={view.projectionLoading}
                    projectionError={view.projectionError}
                    projectionEnabled={view.projectionEnabled}
                  />
                  <AgentDeliveries memberId={member.id} />
                  <div className="no996-s3-teamRole__actions">
                    <MemberActions
                      role={role}
                      group={false}
                      roles={roles}
                      members={view.members}
                      boundMembers={boundMembers}
                      boundSessionId={view.boundSessionId}
                      onOpenMember={view.onOpenMember}
                      onOpenDetail={view.onOpenDetail}
                      onOpenConversation={view.onOpenConversation}
                    />
                  </div>
                </div>}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
