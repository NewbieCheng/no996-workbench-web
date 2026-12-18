import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Clock,
  ExternalLink,
  ListChecks,
  MessagesSquare,
  PanelRightOpen,
  RefreshCw,
  Send,
  Sparkles,
  StickyNote,
  UserRound,
} from 'lucide-react'
import {
  TEAM_DEFAULT_ROOM_ID,
  TEAM_DEFAULT_ROOM_TITLE,
  TEAM_MAX_MESSAGE_CODE_POINTS,
  TeamNoteResultSchema,
  TeamSendResultSchema,
} from '../../../shared/team-contract.ts'
import type {
  TeamActivity,
  TeamMember,
  TeamNoteRequest,
  TeamSendRequest,
  TeamSnapshot,
  TeamTask,
  TeamTaskStatus,
} from '../../../shared/team-contract.ts'
import type { AssistantState } from '../../services/local-workbench/store.ts'
import { openAssistant, useLocalAssistant } from '../ai-assistant/LocalAssistantProvider.tsx'
import {
  CAPABILITY_EMPLOYEES,
  CAPABILITY_GROUP_LABELS,
  CAPABILITY_GROUP_ORDER,
  capabilityDraft,
  type CapabilityEmployee,
} from './capability-roster.ts'
import { SpaceStage } from './SpaceStage.tsx'
import {
  MISSION_VIEWS,
  ROLE_TEMPLATES,
  activityStatusLabel,
  activityTimeLabel,
  activityTitle,
  activityTone,
  appendDraft,
  attemptConfirmedBySnapshot,
  buildGroupFeed,
  buildMemberTree,
  buildTaskGraph,
  countTeam,
  describeTeamMode,
  firstTaskInStatus,
  formatClock,
  formatDateTime,
  groupTasks,
  isUncertainTeamFailure,
  memberContactDraft,
  memberName,
  memberOutcomeLabel,
  memberStatusLabel,
  memberStatusTone,
  recentActivities,
  reuseAttemptRequestId,
  runStateLabel,
  sortedActivities,
  successorTasks,
  taskDraft,
  taskReadiness,
  taskStatusLabel,
  taskStatusTone,
  tasksForMember,
  teamErrorText,
  teamSourceBadge,
  templateDraft,
  turnOutcomeLabel,
  type GroupFeed,
  type MissionSelection,
  type MissionTab,
  type MissionView,
  type RoleTemplate,
  type TeamAttempt,
} from './mission-model.ts'
import { useTeamSnapshot } from './useTeamSnapshot.ts'
import { createMissionDemoSnapshot } from './mission-demo.ts'
import './mission.css'

export interface MissionControlPageProps {
  initialView?: MissionView
  /** 壳层可注入打开右侧助手的回调；缺省使用 LocalAssistantProvider 的 openAssistant。 */
  onOpenAssistant?: (draft?: string) => void
}

type Notice = { tone: 'ok' | 'info' | 'warn' | 'danger'; text: string }

/* ------------------------------------------------------------------------- */
/* 小型共享视图组件                                                          */
/* ------------------------------------------------------------------------- */

function Dot({ tone }: { tone: string }) {
  return <span className={`mission-dot mission-dot--${tone}`} aria-hidden="true" />
}

function Tag({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`mission-tag mission-tag--${tone}`}>{children}</span>
}

function MembersPanel({
  members,
  tasks,
  selection,
  onSelectMember,
  hasSnapshot,
}: {
  members: readonly TeamMember[]
  tasks: readonly TeamTask[]
  selection: MissionSelection
  onSelectMember: (memberRef: string) => void
  hasSnapshot: boolean
}) {
  const tree = useMemo(() => buildMemberTree(members), [members])
  return (
    <aside className="mission-members" aria-label="团队成员树">
      <header className="mission-pane-head">
        <h2>团队成员</h2>
        <span className="mission-pane-meta">{members.length > 0 ? `${members.length} 人` : '空'}</span>
      </header>
      {tree.length === 0 ? (
        <p className="mission-hint mission-hint--block">
          {hasSnapshot ? '尚未观察到真实成员。' : '还没有可用的团队快照。'}
        </p>
      ) : (
        <ul className="mission-member-list">
          {tree.map(({ member, depth, orphan }) => {
            const tone = memberStatusTone(member.status)
            const selected = selection?.kind === 'member' && selection.ref === member.memberRef
            const count = tasksForMember(member, tasks).length
            return (
              <li key={member.memberRef}>
                <button
                  type="button"
                  className={`mission-member${selected ? ' is-selected' : ''}`}
                  style={{ paddingLeft: 9 + Math.min(depth, 4) * 13 }}
                  aria-pressed={selected}
                  aria-label={`选择成员：${member.displayName}，${member.roleLabel}，${memberStatusLabel(member.status)}${count > 0 ? `，${count} 个任务` : ''}`}
                  onClick={() => onSelectMember(member.memberRef)}
                >
                  <Dot tone={tone} />
                  <span className="mission-member__body">
                    <span className="mission-member__name">
                      {member.displayName}
                      {member.sessionKind === 'root' ? <span className="mission-mini-tag">根</span> : null}
                      {orphan ? <span className="mission-mini-tag mission-mini-tag--warn">上级未见</span> : null}
                    </span>
                    <span className="mission-member__meta">
                      {member.roleLabel} · {memberStatusLabel(member.status)}
                      {count > 0 ? ` · 任务 ${count}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}

function TaskNodeButton({
  task,
  members,
  graph,
  selected,
  onSelectTask,
  registerRef,
}: {
  task: TeamTask
  members: readonly TeamMember[]
  graph: ReturnType<typeof buildTaskGraph>
  selected: boolean
  onSelectTask: (taskRef: string) => void
  registerRef: (taskRef: string, el: HTMLButtonElement | null) => void
}) {
  const readiness = taskReadiness(task, graph.byRef)
  const owner = memberName(members, task.ownerRef)
  const unknown = graph.unknownDependencyRefs[task.taskRef]?.length ?? 0
  const statusLabel = task.status === 'pending' ? readiness.label : taskStatusLabel(task.status)
  return (
    <button
      ref={(el) => registerRef(task.taskRef, el)}
      type="button"
      className={`mission-task-node mission-task-node--${task.status}${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      aria-label={`任务：${task.subject}，${taskStatusLabel(task.status)}，${statusLabel}${owner ? `，负责人 ${owner}` : '，未指派负责人'}`}
      onClick={() => onSelectTask(task.taskRef)}
    >
      <span className="mission-task-node__top">
        <Tag tone={taskStatusTone(task.status)}>{taskStatusLabel(task.status)}</Tag>
        <span className="mission-task-node__rev">r{task.revision}</span>
      </span>
      <span className="mission-task-node__subject">{task.subject}</span>
      <span className="mission-task-node__meta">
        {owner ?? '未指派'}
        {task.status === 'pending' ? (
          <>
            {' · '}
            <span className={`mission-readiness mission-readiness--${readiness.code}`}>{readiness.label}</span>
          </>
        ) : null}
      </span>
      {task.blockedBy.length > 0 ? (
        <span className="mission-task-node__deps">
          前置 {task.blockedBy.length}
          {unknown > 0 ? ` · 依赖不可见 ${unknown}` : ''}
        </span>
      ) : null}
    </button>
  )
}

function BoardCanvas({
  tasks,
  members,
  selection,
  onSelectTask,
  hasSnapshot,
}: {
  tasks: readonly TeamTask[]
  members: readonly TeamMember[]
  selection: MissionSelection
  onSelectTask: (taskRef: string) => void
  hasSnapshot: boolean
}) {
  const graph = useMemo(() => buildTaskGraph(tasks), [tasks])
  const deletedCount = tasks.filter((task) => task.status === 'deleted').length
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const nodeRefs = useRef(new Map<string, HTMLButtonElement>())
  const [edges, setEdges] = useState<{ key: string; d: string }[]>([])
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 })

  const registerRef = useCallback((taskRef: string, el: HTMLButtonElement | null) => {
    if (el) nodeRefs.current.set(taskRef, el)
    else nodeRefs.current.delete(taskRef)
  }, [])

  useLayoutEffect(() => {
    if (graph.hasCycle || graph.edges.length === 0) {
      setEdges([])
      return
    }
    const el = scrollerRef.current
    if (!el) return
    let frame = 0
    const measure = (): void => {
      frame = 0
      const base = el.getBoundingClientRect()
      const next: { key: string; d: string }[] = []
      for (const edge of graph.edges) {
        const a = nodeRefs.current.get(edge.from)
        const b = nodeRefs.current.get(edge.to)
        if (!a || !b) continue
        const ra = a.getBoundingClientRect()
        const rb = b.getBoundingClientRect()
        if (ra.width === 0 || rb.width === 0) continue
        const x1 = ra.left + ra.width / 2 - base.left + el.scrollLeft
        const y1 = ra.bottom - base.top + el.scrollTop
        const x2 = rb.left + rb.width / 2 - base.left + el.scrollLeft
        const y2 = rb.top - base.top + el.scrollTop
        const midY = y1 + Math.max(14, (y2 - y1) / 2)
        next.push({
          key: `${edge.from}->${edge.to}`,
          d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        })
      }
      setEdges(next)
      setSvgSize({ width: el.scrollWidth, height: el.scrollHeight })
    }
    const schedule = (): void => {
      if (!frame) frame = window.requestAnimationFrame(measure)
    }
    schedule()
    const observer = new ResizeObserver(schedule)
    observer.observe(el)
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [graph])

  return (
    <section className="mission-canvas" aria-label="任务层级画布">
      <header className="mission-pane-head">
        <h2>任务层级</h2>
        <span className="mission-pane-meta">
          {graph.byRef.size > 0 ? `${graph.byRef.size} 个任务 · ${graph.hasCycle ? '平铺' : `${graph.levels.length} 层`}` : '空'}
        </span>
      </header>
      {graph.byRef.size === 0 ? (
        <div className="mission-empty mission-empty--canvas">
          <p className="mission-empty__title">{hasSnapshot ? '尚未创建任务' : '尚无可用快照'}</p>
          <p className="mission-empty__text">
            {hasSnapshot
              ? '任务只来自原生共享任务板；当前快照里没有可展示的任务，这里不会显示演示任务。'
              : '读取到当前会话的团队快照后，才会显示真实任务层级与依赖。'}
          </p>
        </div>
      ) : (
        <>
          <div className="mission-legend" aria-hidden="true">
            <span className="mission-legend__item"><span className="mission-legend__arrow">→</span> 前置依赖</span>
            <span className="mission-legend__item"><Dot tone="idle" /> 待办 / 受阻</span>
            <span className="mission-legend__item"><Dot tone="running" /> 进行中</span>
            <span className="mission-legend__item"><Dot tone="done" /> 已完成</span>
            <span className="mission-legend__hint">同一层按快照顺序排列</span>
          </div>
          <div className="mission-canvas__scroll" ref={scrollerRef}>
            {graph.hasCycle ? (
              <p className="mission-alert mission-alert--warn" role="alert">
                任务依赖存在环，无法按前置分层；已回退为平铺列表，原始依赖关系未被修改。
              </p>
            ) : null}
            {edges.length > 0 && !graph.hasCycle ? (
              <svg
                className="mission-edges"
                width={Math.max(svgSize.width, 1)}
                height={Math.max(svgSize.height, 1)}
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <marker
                    id="mission-edge-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 9 5 L 0 9 z" className="mission-edges__head" />
                  </marker>
                </defs>
                {edges.map((edge) => (
                  <path
                    key={edge.key}
                    d={edge.d}
                    className="mission-edges__path"
                    markerEnd="url(#mission-edge-arrow)"
                  />
                ))}
              </svg>
            ) : null}
            <div className="mission-layers">
              {graph.levels.map((layer, layerIndex) => (
                <div className="mission-layer" key={layerIndex}>
                  <span className="mission-layer__label">
                    {graph.hasCycle ? '平铺' : `第 ${layerIndex + 1} 层`}
                  </span>
                  <div className="mission-layer__nodes">
                    {layer.map((task) => (
                      <TaskNodeButton
                        key={task.taskRef}
                        task={task}
                        members={members}
                        graph={graph}
                        selected={selection?.kind === 'task' && selection.ref === task.taskRef}
                        onSelectTask={onSelectTask}
                        registerRef={registerRef}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {deletedCount > 0 ? (
            <p className="mission-footnote">另有 {deletedCount} 个已删除任务保留墓碑，不展示、不计入统计。</p>
          ) : null}
        </>
      )}
    </section>
  )
}

function ActivityList({
  activities,
  members,
}: {
  activities: readonly TeamActivity[]
  members: readonly TeamMember[]
}) {
  if (activities.length === 0) {
    return <p className="mission-hint mission-hint--block">暂无工具或回合活动记录。</p>
  }
  return (
    <ul className="mission-activity-list">
      {activities.map((activity) => {
        const actor = memberName(members, activity.actorRef) ?? (activity.actorKind === 'root' ? '根成员' : '未知成员')
        const tone = activityTone(activity)
        const validTime = Number.isFinite(activity.occurredAt) && activity.occurredAt > 0
        return (
          <li key={activity.activityRef} className="mission-activity-row">
            <Dot tone={tone} />
            <span className="mission-activity-row__who">{actor}</span>
            <span className="mission-activity-row__what">{activityTitle(activity)}</span>
            <Tag tone={tone}>{activityStatusLabel(activity)}</Tag>
            {activity.kind === 'turn' && activity.turnOutcome && activity.status === 'ended' ? (
              <span className="mission-activity-row__outcome">{turnOutcomeLabel(activity.turnOutcome)}</span>
            ) : null}
            <time
              className="mission-activity-row__time"
              dateTime={validTime ? new Date(activity.occurredAt).toISOString() : undefined}
            >
              {activityTimeLabel(activity)}
            </time>
          </li>
        )
      })}
    </ul>
  )
}

function MessageList({ feed }: { feed: GroupFeed }) {
  if (feed.items.length === 0) return null
  return (
    <>
      {feed.mode === 'projection' ? (
        <p className="mission-banner mission-banner--info" role="note">
          快照暂无群消息：以下只读显示右侧当前会话的用户 / 助手投影，并明确标注“来自右侧当前会话”。
          它们可能包含与本群无关的对话，不代表群成员回复，也不是 Agent 群发言。
        </p>
      ) : null}
      <ol className="mission-messages">
        {feed.items.map((item) => (
          <li
            key={item.key}
            className={`mission-message mission-message--${item.kind} mission-message--${item.source}`}
          >
            <div className="mission-message__meta">
              <span className="mission-message__author">{item.label}</span>
              {item.at !== null ? (
                <time dateTime={new Date(item.at).toISOString()}>{formatDateTime(item.at)}</time>
              ) : (
                <span className="mission-muted">无群时间戳</span>
              )}
            </div>
            <p className="mission-message__text">{item.text}</p>
          </li>
        ))}
      </ol>
    </>
  )
}

function TaskBoardRow({
  task,
  members,
  selected,
  onSelectTask,
}: {
  task: TeamTask
  members: readonly TeamMember[]
  selected: boolean
  onSelectTask: (taskRef: string) => void
}) {
  const owner = memberName(members, task.ownerRef)
  return (
    <li>
      <button
        type="button"
        className={`mission-board-row${selected ? ' is-selected' : ''}`}
        aria-pressed={selected}
        aria-label={`定位任务：${task.subject}，${taskStatusLabel(task.status)}${owner ? `，负责人 ${owner}` : '，未指派负责人'}`}
        onClick={() => onSelectTask(task.taskRef)}
      >
        <span className="mission-board-row__subject">{task.subject}</span>
        <span className="mission-board-row__meta">
          {owner ?? '未指派'} · r{task.revision}
        </span>
      </button>
    </li>
  )
}

function BottomPanel({
  snapshot,
  tab,
  onTabChange,
  selection,
  onSelectTask,
  conversationId,
  projection,
  onGoGroup,
}: {
  snapshot: TeamSnapshot | null
  tab: MissionTab
  onTabChange: (tab: MissionTab) => void
  selection: MissionSelection
  onSelectTask: (taskRef: string) => void
  conversationId: string | null
  projection: AssistantState['projection']
  onGoGroup: () => void
}) {
  const tasks = snapshot?.tasks ?? []
  const members = snapshot?.members ?? []
  const groups = useMemo(() => groupTasks(tasks), [tasks])
  const feed = useMemo(
    () => buildGroupFeed(snapshot, conversationId, projection),
    [snapshot, conversationId, projection],
  )
  const activities = useMemo(() => sortedActivities(snapshot?.activities ?? []), [snapshot])
  const tabs: { id: MissionTab; label: string; count: number }[] = [
    { id: 'tasks', label: '任务板', count: groups.all.length },
    { id: 'activity', label: '活动', count: activities.length },
    { id: 'messages', label: '工作群消息', count: feed.items.length },
  ]
  const baseId = useId()

  return (
    <section className="mission-bottom" aria-label="共享板：任务、活动与工作群消息">
      <div className="mission-bottom__tabs" role="tablist" aria-label="底部共享板切换">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`${baseId}-panel-${item.id}`}
            className={`mission-tab${tab === item.id ? ' is-active' : ''}`}
            onClick={() => onTabChange(item.id)}
          >
            {item.label}
            <span className="mission-tab__count">{item.count}</span>
          </button>
        ))}
      </div>
      <div
        className="mission-bottom__body"
        role="tabpanel"
        id={`${baseId}-panel-${tab}`}
        aria-labelledby={`${baseId}-tab-${tab}`}
      >
        {tab === 'tasks' ? (
          <>
            <div className="mission-taskboard">
              <section className="mission-taskboard__col" aria-label="待办任务">
                <header className="mission-taskboard__head">
                  <h3>待办</h3>
                  <span>{groups.pendingReady.length + groups.pendingBlocked.length}</span>
                </header>
                <h4 className="mission-taskboard__sub">
                  可领取 <span>{groups.pendingReady.length}</span>
                </h4>
                {groups.pendingReady.length === 0 ? (
                  <p className="mission-hint mission-hint--block">暂无可领取任务。</p>
                ) : (
                  <ul className="mission-board-list">
                    {groups.pendingReady.map((task) => (
                      <TaskBoardRow
                        key={task.taskRef}
                        task={task}
                        members={members}
                        selected={selection?.kind === 'task' && selection.ref === task.taskRef}
                        onSelectTask={onSelectTask}
                      />
                    ))}
                  </ul>
                )}
                <h4 className="mission-taskboard__sub">
                  受阻 / 未就绪 <span>{groups.pendingBlocked.length}</span>
                </h4>
                {groups.pendingBlocked.length === 0 ? (
                  <p className="mission-hint mission-hint--block">暂无受阻任务。</p>
                ) : (
                  <ul className="mission-board-list">
                    {groups.pendingBlocked.map((task) => (
                      <TaskBoardRow
                        key={task.taskRef}
                        task={task}
                        members={members}
                        selected={selection?.kind === 'task' && selection.ref === task.taskRef}
                        onSelectTask={onSelectTask}
                      />
                    ))}
                  </ul>
                )}
              </section>
              <section className="mission-taskboard__col" aria-label="进行中任务">
                <header className="mission-taskboard__head">
                  <h3>进行中</h3>
                  <span>{groups.inProgress.length}</span>
                </header>
                {groups.inProgress.length === 0 ? (
                  <p className="mission-hint mission-hint--block">暂无进行中任务。</p>
                ) : (
                  <ul className="mission-board-list">
                    {groups.inProgress.map((task) => (
                      <TaskBoardRow
                        key={task.taskRef}
                        task={task}
                        members={members}
                        selected={selection?.kind === 'task' && selection.ref === task.taskRef}
                        onSelectTask={onSelectTask}
                      />
                    ))}
                  </ul>
                )}
              </section>
              <section className="mission-taskboard__col" aria-label="已完成任务">
                <header className="mission-taskboard__head">
                  <h3>已完成</h3>
                  <span>{groups.completed.length}</span>
                </header>
                {groups.completed.length === 0 ? (
                  <p className="mission-hint mission-hint--block">暂无已完成任务。</p>
                ) : (
                  <ul className="mission-board-list">
                    {groups.completed.map((task) => (
                      <TaskBoardRow
                        key={task.taskRef}
                        task={task}
                        members={members}
                        selected={selection?.kind === 'task' && selection.ref === task.taskRef}
                        onSelectTask={onSelectTask}
                      />
                    ))}
                  </ul>
                )}
              </section>
            </div>
            {groups.deleted.length > 0 ? (
              <p className="mission-footnote">
                另有 {groups.deleted.length} 个已删除任务保留墓碑，不展示、不计入统计。
              </p>
            ) : null}
          </>
        ) : null}
        {tab === 'activity' ? <ActivityList activities={activities} members={members} /> : null}
        {tab === 'messages' ? (
          <div className="mission-bottom__messages">
            <div className="mission-bottom__messages-head">
              <span className="mission-muted">
                {snapshot ? `${snapshot.room.title}（${snapshot.room.id}）` : '尚未读取到快照'}
              </span>
              <button type="button" className="mission-btn mission-btn--ghost" onClick={onGoGroup}>
                前往工作群 <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            </div>
            {feed.items.length === 0 ? (
              <p className="mission-hint mission-hint--block">本群暂无快照消息，也没有可显示的右侧投影。</p>
            ) : (
              <MessageList feed={feed} />
            )}
          </div>
        ) : null}
      </div>
    </section>
  )
}

function Inspector({
  snapshot,
  selection,
  onClearSelection,
  onSelectMember,
  onSelectTask,
  onLocateMemberSpace,
  onArrangeMember,
  onArrangeTask,
  onOpenAssistantWithDraft,
}: {
  snapshot: TeamSnapshot | null
  selection: MissionSelection
  onClearSelection: () => void
  onSelectMember: (memberRef: string) => void
  onSelectTask: (taskRef: string) => void
  onLocateMemberSpace: (memberRef: string) => void
  onArrangeMember: (memberRef: string) => void
  onArrangeTask: (taskRef: string) => void
  onOpenAssistantWithDraft: (draft: string) => void
}) {
  const members = snapshot?.members ?? []
  const allTasks = useMemo(
    () => (snapshot?.tasks ?? []).filter((task) => task.status !== 'deleted'),
    [snapshot],
  )
  const tasksByRef = useMemo(() => new Map(allTasks.map((task) => [task.taskRef, task])), [allTasks])
  const activeMember =
    selection?.kind === 'member' ? members.find((member) => member.memberRef === selection.ref) ?? null : null
  const activeTask =
    selection?.kind === 'task' ? allTasks.find((task) => task.taskRef === selection.ref) ?? null : null
  const taskDraftText =
    activeTask && snapshot
      ? taskDraft(activeTask, {
          ownerName: memberName(members, activeTask.ownerRef),
          tasksByRef,
          members,
        })
      : null

  return (
    <aside className="mission-inspector" aria-label="对象检查器">
      <header className="mission-pane-head">
        <h2>检查器</h2>
        {activeMember || activeTask ? (
          <button type="button" className="mission-link-btn" onClick={onClearSelection}>
            清除选择
          </button>
        ) : (
          <span className="mission-pane-meta">{snapshot ? '已就绪' : '无快照'}</span>
        )}
      </header>

      {activeMember ? (
        <div className="mission-inspector__body">
          <p className="mission-eyebrow">成员</p>
          <h3 className="mission-inspector__title">{activeMember.displayName}</h3>
          <p className="mission-inspector__sub">
            {activeMember.roleLabel} · {activeMember.sessionKind === 'root' ? '根成员' : '子成员'}
          </p>
          <div className="mission-tags">
            <Tag tone={memberStatusTone(activeMember.status)}>{memberStatusLabel(activeMember.status)}</Tag>
            {memberOutcomeLabel(activeMember.lastOutcome) ? (
              <Tag tone={activeMember.lastOutcome === 'error' ? 'error' : 'done'}>
                {memberOutcomeLabel(activeMember.lastOutcome)}
              </Tag>
            ) : null}
            <Tag tone="muted">来源：原生观察</Tag>
          </div>
          <dl className="mission-kv">
            <dt>上级</dt>
            <dd>
              {activeMember.sessionKind === 'root' ? (
                '根成员（无上级）'
              ) : activeMember.parentRef ? (
                memberName(members, activeMember.parentRef) ? (
                  <button
                    type="button"
                    className="mission-link-btn"
                    onClick={() => onSelectMember(activeMember.parentRef!)}
                  >
                    {memberName(members, activeMember.parentRef)}
                  </button>
                ) : (
                  '上级未在当前快照中观察到'
                )
              ) : (
                '未观察到上级'
              )}
            </dd>
            <dt>最后摘要</dt>
            <dd className="mission-kv__pre">{activeMember.lastSummary?.trim() || '暂无摘要'}</dd>
          </dl>
          <section className="mission-inspector__section">
            <h4>任务（{tasksForMember(activeMember, allTasks).length}）</h4>
            {tasksForMember(activeMember, allTasks).length === 0 ? (
              <p className="mission-hint mission-hint--block">暂无关联任务。</p>
            ) : (
              <ul className="mission-link-list">
                {tasksForMember(activeMember, allTasks).map((task) => (
                  <li key={task.taskRef}>
                    <button type="button" className="mission-item-btn" onClick={() => onSelectTask(task.taskRef)}>
                      <span className="mission-item-btn__title">{task.subject}</span>
                      <Tag tone={taskStatusTone(task.status)}>{taskStatusLabel(task.status)}</Tag>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="mission-inspector__section">
            <h4>最近活动</h4>
            <ActivityList
              activities={recentActivities(snapshot?.activities ?? [], (a) => a.actorRef === activeMember.memberRef, 5)}
              members={members}
            />
          </section>
          <div className="mission-inspector__actions">
            <button type="button" className="mission-btn" onClick={() => onLocateMemberSpace(activeMember.memberRef)}>
              <Boxes size={14} aria-hidden="true" /> 定位工位
            </button>
            <button type="button" className="mission-btn" onClick={() => onArrangeMember(activeMember.memberRef)}>
              <MessagesSquare size={14} aria-hidden="true" /> 在群里联系
            </button>
          </div>
        </div>
      ) : activeTask ? (
        <div className="mission-inspector__body">
          <p className="mission-eyebrow">任务</p>
          <h3 className="mission-inspector__title">{activeTask.subject}</h3>
          <p className="mission-inspector__sub">
            修订 {activeTask.revision} · 来源：原生共享任务 · {taskStatusLabel(activeTask.status)}
          </p>
          <div className="mission-tags">
            <Tag tone={taskStatusTone(activeTask.status)}>{taskStatusLabel(activeTask.status)}</Tag>
            <Tag tone={activeTask.ready ? 'done' : 'muted'}>{taskReadiness(activeTask, tasksByRef).label}</Tag>
          </div>
          <dl className="mission-kv">
            <dt>描述</dt>
            <dd className="mission-kv__pre">{activeTask.description.trim() || '无描述'}</dd>
            <dt>负责人</dt>
            <dd>
              {activeTask.ownerRef && tasksByRef && memberName(members, activeTask.ownerRef) ? (
                <button
                  type="button"
                  className="mission-link-btn"
                  onClick={() => onSelectMember(activeTask.ownerRef!)}
                >
                  {memberName(members, activeTask.ownerRef)}
                </button>
              ) : activeTask.ownerRef ? (
                '负责人不在当前快照中'
              ) : (
                '未指派'
              )}
            </dd>
            <dt>前置依赖</dt>
            <dd>
              {activeTask.blockedBy.length === 0 ? (
                '无'
              ) : (
                <ul className="mission-link-list mission-link-list--inline">
                  {activeTask.blockedBy.map((ref) => {
                    const dependency = tasksByRef.get(ref)
                    return (
                      <li key={ref}>
                        {dependency ? (
                          <button
                            type="button"
                            className="mission-chip-btn"
                            onClick={() => onSelectTask(dependency.taskRef)}
                          >
                            {dependency.subject}
                            <span className="mission-muted">（{taskStatusLabel(dependency.status)}）</span>
                          </button>
                        ) : (
                          <span className="mission-muted">依赖不可见（{ref}）</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </dd>
            <dt>后置任务</dt>
            <dd>
              {successorTasks(activeTask.taskRef, allTasks).length === 0 ? (
                '无'
              ) : (
                <ul className="mission-link-list mission-link-list--inline">
                  {successorTasks(activeTask.taskRef, allTasks).map((task) => (
                    <li key={task.taskRef}>
                      <button
                        type="button"
                        className="mission-chip-btn"
                        onClick={() => onSelectTask(task.taskRef)}
                      >
                        {task.subject}
                        <span className="mission-muted">（{taskStatusLabel(task.status)}）</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </dd>
            <dt>写入范围</dt>
            <dd>
              {activeTask.writeScopes.length === 0 ? (
                '未声明'
              ) : (
                <ul className="mission-scope-list">
                  {activeTask.writeScopes.map((scope, index) => (
                    <li key={`${scope}-${index}`}>{scope}</li>
                  ))}
                </ul>
              )}
            </dd>
          </dl>
          <section className="mission-inspector__section">
            <h4>负责人最近活动</h4>
            {activeTask.ownerRef ? (
              <ActivityList
                activities={recentActivities(
                  snapshot?.activities ?? [],
                  (a) => a.actorRef === activeTask.ownerRef,
                  5,
                )}
                members={members}
              />
            ) : (
              <p className="mission-hint mission-hint--block">
                未指派负责人，暂无可关联活动（活动记录不包含任务引用）。
              </p>
            )}
          </section>
          <div className="mission-inspector__actions">
            <button
              type="button"
              className="mission-btn mission-btn--primary"
              onClick={() => onArrangeTask(activeTask.taskRef)}
            >
              <MessagesSquare size={14} aria-hidden="true" /> 在群里安排
            </button>
            {activeTask.ownerRef && memberName(members, activeTask.ownerRef) ? (
              <button
                type="button"
                className="mission-btn"
                onClick={() => onLocateMemberSpace(activeTask.ownerRef!)}
              >
                <Boxes size={14} aria-hidden="true" /> 定位负责人工位
              </button>
            ) : null}
            {taskDraftText ? (
              <button
                type="button"
                className="mission-btn"
                onClick={() => onOpenAssistantWithDraft(taskDraftText)}
              >
                <ArrowUpRight size={14} aria-hidden="true" /> 带到主会话
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mission-inspector__body">
          <p className="mission-hint mission-hint--block">
            在左侧选择成员、在中央或任务板选择任务，即可在这里查看状态、父子关系、依赖、写入范围与最近活动。
          </p>
          <section className="mission-inspector__section">
            <h4>快照能力（仅提示，执行由服务端重验）</h4>
            {snapshot ? (
              <ul className="mission-capability-list">
                {(
                  [
                    ['观察成员树', snapshot.capabilities.observeTree],
                    ['读取任务板', snapshot.capabilities.readBoard],
                    ['读取活动', snapshot.capabilities.readActivity],
                    ['发给总管', snapshot.capabilities.sendToLead],
                    ['本地留言', snapshot.capabilities.note],
                  ] as [string, boolean][]
                ).map(([label, ok]) => (
                  <li key={label}>
                    <span>{label}</span>
                    <Tag tone={ok ? 'done' : 'muted'}>{ok ? '可用' : '未提供'}</Tag>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mission-hint mission-hint--block">尚未读取到团队快照。</p>
            )}
          </section>
          <section className="mission-inspector__section">
            <h4>当前范围</h4>
            <dl className="mission-kv">
              <dt>会话</dt>
              <dd>{snapshot?.scope.conversationId ?? '未绑定'}</dd>
              <dt>真实根</dt>
              <dd>{snapshot?.native.rootRef ?? '尚未观察'}</dd>
              <dt>团队模式</dt>
              <dd>{describeTeamMode(snapshot)}</dd>
              <dt>快照生成</dt>
              <dd>{snapshot ? formatDateTime(snapshot.generatedAt) : '尚未读取'}</dd>
            </dl>
          </section>
        </div>
      )}
    </aside>
  )
}

function NoConversation({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  return (
    <section className="mission-empty-card" aria-label="尚未选择主会话">
      <div className="mission-empty-card__icon" aria-hidden="true">
        <UserRound size={22} />
      </div>
      <h2>请选择主会话</h2>
      <p>
        总控台只观察已经建立的真实会话，不创建假成员、假任务或演示群。请先在右侧助手新建或选择一个会话，
        再回到这里查看原生成员、共享任务和活动。
      </p>
      <div className="mission-empty-card__actions">
        <button type="button" className="mission-btn mission-btn--primary" onClick={onOpenAssistant}>
          <PanelRightOpen size={14} aria-hidden="true" /> 打开右侧助手
        </button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------- */
/* 工作群视图                                                                */
/* ------------------------------------------------------------------------- */

function GroupView({
  snapshot,
  conversationId,
  projection,
  draft,
  onDraftChange,
  notice,
  sendBusy,
  noteBusy,
  sendDisabledReason,
  noteDisabledReason,
  onSend,
  onNote,
}: {
  snapshot: TeamSnapshot | null
  conversationId: string | null
  projection: AssistantState['projection']
  draft: string
  onDraftChange: (value: string) => void
  notice: Notice | null
  sendBusy: boolean
  noteBusy: boolean
  sendDisabledReason: string | null
  noteDisabledReason: string | null
  onSend: () => void
  onNote: () => void
}) {
  const members = snapshot?.members ?? []
  const counts = useMemo(() => countTeam(snapshot), [snapshot])
  const feed = useMemo(
    () => buildGroupFeed(snapshot, conversationId, projection),
    [snapshot, conversationId, projection],
  )
  const roomTitle = snapshot?.room.title ?? TEAM_DEFAULT_ROOM_TITLE
  const rootName = memberName(members, snapshot?.native.rootRef)
  const recent = recentActivities(snapshot?.activities ?? [], () => true, 4)
  const length = [...draft].length
  const inputId = useId()

  return (
    <div className="mission-group-layout">
      <section className="mission-group-main" aria-label="工作群">
        <header className="mission-group-head">
          <div>
            <p className="mission-eyebrow">工作群</p>
            <h2>{roomTitle}</h2>
          </div>
          <div className="mission-group-head__meta">
            <Tag tone="muted">{snapshot ? `房间 ${snapshot.room.id}` : TEAM_DEFAULT_ROOM_ID}</Tag>
            {snapshot?.native.rootRef ? (
              <span className="mission-muted">真实根：{rootName ?? snapshot.native.rootRef}</span>
            ) : (
              <span className="mission-muted">真实根：尚未观察</span>
            )}
          </div>
        </header>
        <div className="mission-group-feed" aria-label="工作群消息流">
          {feed.items.length === 0 ? (
            <div className="mission-empty mission-empty--feed">
              <p className="mission-empty__title">暂无群消息</p>
              <p className="mission-empty__text">
                {snapshot
                  ? '还没有本人留言或发给总管的消息。输入框里的内容不会自动发送。'
                  : '尚未读取到团队快照。输入框里的内容不会自动发送。'}
              </p>
            </div>
          ) : (
            <MessageList feed={feed} />
          )}
        </div>
        <div className="mission-composer">
          <label className="mission-composer__label" htmlFor={inputId}>
            群输入
          </label>
          <textarea
            id={inputId}
            className="mission-composer__input"
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder="写一条本地留言，或写给总管安排工作…（不会自动发送）"
            rows={4}
            spellCheck={false}
          />
          <div className="mission-composer__meta">
            <span className={length > TEAM_MAX_MESSAGE_CODE_POINTS ? 'mission-counter is-over' : 'mission-counter'}>
              {length}/{TEAM_MAX_MESSAGE_CODE_POINTS}
            </span>
            {notice ? (
              <span
                className={`mission-notice mission-notice--${notice.tone}`}
                role={notice.tone === 'danger' || notice.tone === 'warn' ? 'alert' : 'status'}
              >
                {notice.text}
              </span>
            ) : null}
          </div>
          <div className="mission-recipient">
            <p>
              <strong>发给总管的收件范围</strong>：发送到当前真实根会话（由总管转交）。不会直接通知子成员，也不会自动再调用右侧助手提交。
            </p>
            {sendDisabledReason ? (
              <p className="mission-composer__reason" id={`${inputId}-send-reason`}>
                发给总管不可用：{sendDisabledReason}
              </p>
            ) : null}
            {noteDisabledReason ? (
              <p className="mission-composer__reason" id={`${inputId}-note-reason`}>
                留言不可用：{noteDisabledReason}
              </p>
            ) : null}
          </div>
          <div className="mission-composer__actions">
            <button
              type="button"
              className="mission-btn"
              onClick={onNote}
              disabled={noteBusy || noteDisabledReason !== null}
              aria-describedby={noteDisabledReason ? `${inputId}-note-reason` : undefined}
              title="本地保存为当前群的项目备注，不通知成员、不调用模型"
            >
              <StickyNote size={14} aria-hidden="true" /> {noteBusy ? '保存中…' : '留言'}
            </button>
            <button
              type="button"
              className="mission-btn mission-btn--primary"
              onClick={onSend}
              disabled={sendBusy || sendDisabledReason !== null}
              aria-describedby={sendDisabledReason ? `${inputId}-send-reason` : undefined}
              title="发送给当前真实根会话的总管，由总管转交；不会自动生成回复"
            >
              <Send size={14} aria-hidden="true" /> {sendBusy ? '发送中…' : '发给总管'}
            </button>
            {draft.length > 0 ? (
              <button
                type="button"
                className="mission-btn mission-btn--ghost"
                onClick={() => onDraftChange('')}
                disabled={sendBusy || noteBusy}
              >
                清空草稿
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <aside className="mission-group-side" aria-label="本群说明与范围">
        <section>
          <h3>本群说明</h3>
          <ul className="mission-tips">
            <li>群消息只来自真实快照中的本人留言 / 发给总管消息，不伪造 Agent 群发言。</li>
            <li>右侧当前会话投影只在快照暂无群消息时只读显示，并明确标注来源。</li>
            <li>“留言”只做本地保存；“发给总管”不自行构造回执消息，以刷新后的真实快照为准。</li>
            <li>运行中或无会话时不能发给总管；结果未知时保留草稿与请求号，不自动重发。</li>
          </ul>
        </section>
        <section>
          <h3>当前范围</h3>
          <dl className="mission-kv">
            <dt>房间</dt>
            <dd>{snapshot?.room.id ?? '尚未读取'}</dd>
            <dt>标题</dt>
            <dd>{roomTitle}</dd>
            <dt>真实成员</dt>
            <dd>
              {members.length} 人{snapshot ? `（运行中子成员 ${counts.runningSubagents}）` : ''}
            </dd>
            <dt>真实任务</dt>
            <dd>
              {counts.tasks} 个（待办 {counts.pending} / 进行中 {counts.inProgress} / 已完成 {counts.completed}）
            </dd>
          </dl>
        </section>
        <section>
          <h3>真实成员</h3>
          {members.length === 0 ? (
            <p className="mission-hint mission-hint--block">尚未观察到真实成员。</p>
          ) : (
            <ul className="mission-mini-members">
              {members.map((member) => (
                <li key={member.memberRef}>
                  <Dot tone={memberStatusTone(member.status)} />
                  <span>{member.displayName}</span>
                  <span className="mission-muted">
                    {member.roleLabel}
                    {member.sessionKind === 'root' ? ' · 根' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      <footer className="mission-activity-bar" aria-label="最近活动">
        <span className="mission-activity-bar__label">
          <Clock size={13} aria-hidden="true" /> 最近活动
        </span>
        {recent.length === 0 ? (
          <span className="mission-muted">暂无活动记录</span>
        ) : (
          recent.map((activity) => {
            const actor = memberName(members, activity.actorRef) ?? (activity.actorKind === 'root' ? '根成员' : '成员')
            return (
              <span key={activity.activityRef} className="mission-activity-chip">
                <Dot tone={activityTone(activity)} />
                {actor} · {activityTitle(activity)} · {activityStatusLabel(activity)}
              </span>
            )
          })
        )}
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------------- */
/* 我的团队视图                                                              */
/* ------------------------------------------------------------------------- */

/** 不依赖 Router hook 的软导航：锚点本身可用，浏览器里改为 SPA 切换页面。 */
function openCapabilityPage(event: { preventDefault: () => void }, path: string) {
  if (typeof window === 'undefined' || typeof window.history?.pushState !== 'function') return
  event.preventDefault()
  window.history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function TeamView({
  snapshot,
  members,
  tasks,
  selection,
  onSelectMember,
  onViewMember,
  onUseTemplate,
  onUseCapability,
  onOpenAssistant,
}: {
  snapshot: TeamSnapshot | null
  members: readonly TeamMember[]
  tasks: readonly TeamTask[]
  selection: MissionSelection
  onSelectMember: (memberRef: string) => void
  onViewMember: (memberRef: string) => void
  onUseTemplate: (template: RoleTemplate) => void
  onUseCapability: (employee: CapabilityEmployee) => void
  onOpenAssistant: () => void
}) {
  const activeTasks = useMemo(() => tasks.filter((task) => task.status !== 'deleted'), [tasks])
  return (
    <div className="mission-team-layout">
      <section className="mission-team-section" aria-labelledby="mission-real-members-title">
        <header className="mission-pane-head">
          <h2 id="mission-real-members-title">真实成员</h2>
          <span className="mission-pane-meta">
            {members.length} 人 · 来自原生观察{snapshot ? ` · 运行中子成员 ${countTeam(snapshot).runningSubagents}` : ''}
          </span>
        </header>
        <p className="mission-section-note">
          这里只列 DSH 实际建立并被观察到的成员；岗位模板不会出现在这里，也不显示在线状态。
        </p>
        {members.length === 0 ? (
          <div className="mission-empty mission-empty--team">
            <p className="mission-empty__title">{snapshot ? '尚未观察到真实成员' : '尚无可用团队快照'}</p>
            <p className="mission-empty__text">
              真实成员只能在右侧主会话中由 DSH 实际建立；下方岗位模板仅作参考，不会出现在活跃名单里。
            </p>
            <div className="mission-empty__actions">
              <button type="button" className="mission-btn" onClick={onOpenAssistant}>
                <PanelRightOpen size={14} aria-hidden="true" /> 打开右侧助手
              </button>
            </div>
          </div>
        ) : (
          <ul className="mission-real-grid">
            {members.map((member) => {
              const tone = memberStatusTone(member.status)
              const selected = selection?.kind === 'member' && selection.ref === member.memberRef
              const memberTasks = tasksForMember(member, activeTasks)
              const parent = member.parentRef ? memberName(members, member.parentRef) : null
              return (
                <li key={member.memberRef}>
                  <article className={`mission-real-card${selected ? ' is-selected' : ''}`}>
                    <header className="mission-real-card__head">
                      <h3>{member.displayName}</h3>
                      <div className="mission-tags">
                        <Tag tone={tone}>{memberStatusLabel(member.status)}</Tag>
                        <Tag tone="muted">{member.sessionKind === 'root' ? '根成员' : '子成员'}</Tag>
                      </div>
                    </header>
                    <p className="mission-real-card__sub">
                      {member.roleLabel} · 来源：原生观察（{member.source}）
                    </p>
                    <dl className="mission-kv">
                      <dt>上级</dt>
                      <dd>{member.sessionKind === 'root' ? '无（根成员）' : (parent ?? '上级未在当前快照中观察到')}</dd>
                      <dt>任务</dt>
                      <dd>
                        {memberTasks.length === 0
                          ? '暂无关联任务'
                          : memberTasks.map((task) => task.subject).join('、')}
                      </dd>
                      <dt>最后摘要</dt>
                      <dd className="mission-kv__pre">{member.lastSummary?.trim() || '暂无摘要'}</dd>
                      {memberOutcomeLabel(member.lastOutcome) ? (
                        <>
                          <dt>上次结果</dt>
                          <dd>{memberOutcomeLabel(member.lastOutcome)}</dd>
                        </>
                      ) : null}
                    </dl>
                    <div className="mission-inspector__actions">
                      <button
                        type="button"
                        className="mission-btn"
                        aria-pressed={selected}
                        onClick={() => onSelectMember(member.memberRef)}
                      >
                        {selected ? '已选中' : '选中查看'}
                      </button>
                      <button type="button" className="mission-btn" onClick={() => onViewMember(member.memberRef)}>
                        <ListChecks size={14} aria-hidden="true" /> 在平面定位
                      </button>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="mission-team-section" aria-labelledby="mission-capability-roster-title">
        <header className="mission-pane-head">
          <h2 id="mission-capability-roster-title">我的员工与能力</h2>
          <span className="mission-pane-meta">
            本地能力入口 · {CAPABILITY_EMPLOYEES.length} 位 · 每位对应一个能力页
          </span>
        </header>
        <p className="mission-section-note">
          侧栏里的能力按“员工”排在这里：点「打开能力页」直接进入对应工作页，页顶能力条会带上你的真实项目资料再交给右侧助手；
          点「带为群留言草稿」只把职责写进工作群输入（未发送、未创建成员）。
        </p>
        {CAPABILITY_GROUP_ORDER.map((groupKey) => {
          const groupEmployees = CAPABILITY_EMPLOYEES.filter((employee) => employee.group === groupKey)
          if (groupEmployees.length === 0) return null
          return (
            <div key={groupKey} className="mission-capability-group">
              <h3 className="mission-capability-group__title">
                {CAPABILITY_GROUP_LABELS[groupKey]} <span>{groupEmployees.length} 位</span>
              </h3>
              <ul className="mission-template-grid">
                {groupEmployees.map((employee) => (
                  <li key={employee.pageId}>
                    <article className="mission-template-card mission-capability-card">
                      <header className="mission-template-card__head">
                        <h3>{employee.name}</h3>
                        <Tag tone="muted">{CAPABILITY_GROUP_LABELS[employee.group]}</Tag>
                      </header>
                      <dl className="mission-kv">
                        <dt>职责</dt>
                        <dd>{employee.duty}</dd>
                        <dt>需要输入</dt>
                        <dd>{employee.inputs}</dd>
                        <dt>交付</dt>
                        <dd>{employee.outputs}</dd>
                      </dl>
                      <div className="mission-inspector__actions">
                        <a
                          className="mission-btn"
                          href={employee.path}
                          aria-label={`打开能力员工“${employee.name}”的能力页`}
                          onClick={(event) => openCapabilityPage(event, employee.path)}
                        >
                          <ExternalLink size={14} aria-hidden="true" /> 打开能力页
                        </a>
                        <button
                          type="button"
                          className="mission-btn"
                          aria-label={`将能力员工“${employee.name}”的职责带为群留言草稿`}
                          onClick={() => onUseCapability(employee)}
                        >
                          <StickyNote size={14} aria-hidden="true" /> 带为群留言草稿
                        </button>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </section>

      <section className="mission-team-section" aria-labelledby="mission-role-templates-title">
        <header className="mission-pane-head">
          <h2 id="mission-role-templates-title">岗位模板</h2>
          <span className="mission-pane-meta">
            本地静态 · {ROLE_TEMPLATES.length} 个可选岗位 · 不是成员
          </span>
        </header>
        <p className="mission-section-note">
          岗位模板是“想让谁做”的本地静态说明，不是已创建成员，不计入成员数，也没有运行状态。
          选择后只把岗位说明带成群留言草稿，不会创建 Agent、不会自动发送。
        </p>
        <ul className="mission-template-grid">
          {ROLE_TEMPLATES.map((template) => (
            <li key={template.key}>
              <article className="mission-template-card">
                <header className="mission-template-card__head">
                  <h3>{template.title}</h3>
                  <Tag tone="muted">静态模板</Tag>
                </header>
                <dl className="mission-kv">
                  <dt>职责</dt>
                  <dd>{template.duty}</dd>
                  <dt>需要输入</dt>
                  <dd>{template.inputs}</dd>
                  <dt>交给谁</dt>
                  <dd>{template.handoff}</dd>
                </dl>
                <div className="mission-inspector__actions">
                  <button
                    type="button"
                    className="mission-btn"
                    aria-label={`将岗位模板“${template.title}”带为群留言草稿`}
                    onClick={() => onUseTemplate(template)}
                  >
                    <StickyNote size={14} aria-hidden="true" /> 带为群留言草稿
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------------- */
/* 页面                                                                      */
/* ------------------------------------------------------------------------- */

function isAssistantBusy(state: AssistantState): boolean {
  const run = state.projection.latestRun
  const activeRun =
    run !== null && (run.state === 'accepted' || run.state === 'running' || run.state === 'stopping')
  return (
    state.turnPending ||
    state.conversationPending ||
    state.stopPending ||
    state.pending !== null ||
    activeRun
  )
}

export function MissionControlPage({ initialView = 'board', onOpenAssistant }: MissionControlPageProps) {
  const { state, actions, store } = useLocalAssistant()
  const client = store.getClient()
  const conversationId = state.conversationId
  const {
    snapshot: observedSnapshot,
    loading,
    refreshing,
    error,
    stale,
    updatedAt,
    refresh,
  } = useTeamSnapshot(client, conversationId)
  const [view, setView] = useState<MissionView>(initialView)
  const [demoMode, setDemoMode] = useState(false)
  const [tab, setTab] = useState<MissionTab>('tasks')
  const [selection, setSelection] = useState<MissionSelection>(null)
  const [groupDrafts, setGroupDrafts] = useState<Record<string, string>>({})
  const [sendAttempt, setSendAttempt] = useState<TeamAttempt | null>(null)
  const [noteAttempt, setNoteAttempt] = useState<TeamAttempt | null>(null)
  const [sendBusy, setSendBusy] = useState(false)
  const [noteBusy, setNoteBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [sendPendingNotice, setSendPendingNotice] = useState(false)
  const [notePendingNotice, setNotePendingNotice] = useState(false)

  useEffect(() => {
    setView(initialView)
  }, [initialView])

  useEffect(() => {
    setSelection(null)
    setNotice(null)
    setSendAttempt(null)
    setNoteAttempt(null)
    setSendPendingNotice(false)
    setNotePendingNotice(false)
  }, [conversationId])

  const draftKey = conversationId ?? 'none'
  const groupDraft = groupDrafts[draftKey] ?? ''
  const setGroupDraft = useCallback(
    (next: string | ((prev: string) => string)) => {
      setGroupDrafts((prev) => {
        const current = prev[draftKey] ?? ''
        const value = typeof next === 'function' ? next(current) : next
        if (value === current) return prev
        return { ...prev, [draftKey]: value }
      })
    },
    [draftKey],
  )

  const demoSnapshot = useMemo(() => (demoMode ? createMissionDemoSnapshot() : null), [demoMode])
  const snapshot = demoSnapshot ?? observedSnapshot
  const members = snapshot?.members ?? []
  const tasks = snapshot?.tasks ?? []
  const counts = useMemo(() => countTeam(snapshot), [snapshot])
  const badge = demoMode
    ? { tone: 'unobserved' as const, label: '演示数据' }
    : teamSourceBadge(observedSnapshot, error)
  const busy = isAssistantBusy(state) || state.conversations.some((item) => item.activeRunId !== null)
  const switchLocked = busy || state.conversationPending
  const currentConversation = conversationId
    ? state.conversations.find((item) => item.conversationId === conversationId) ?? null
    : null
  const currentItem = currentConversation
  const currentActive = Boolean(
    currentItem?.activeRunId ||
      state.pending?.conversationId === conversationId ||
      state.projection.latestRun?.state === 'running' ||
      state.projection.latestRun?.state === 'accepted' ||
      state.projection.latestRun?.state === 'stopping',
  )
  const allConversationsActive = state.conversations.some((item) => item.activeRunId !== null)

  const openAssistantWith = useCallback(
    (draft?: string) => {
      if (onOpenAssistant) onOpenAssistant(draft)
      else openAssistant(draft ? { draft } : undefined)
    },
    [onOpenAssistant],
  )

  const handleRefresh = useCallback(() => {
    refresh()
    if (state.conversations.length === 0 && !state.conversationsLoading) {
      void actions.loadConversations()
    }
  }, [actions, refresh, state.conversations.length, state.conversationsLoading])

  // 选区指向的对象消失（切换快照/任务被删除/成员离开）时清空选择。
  useEffect(() => {
    if (!selection || !snapshot) return
    const exists =
      selection.kind === 'member'
        ? snapshot.members.some((member) => member.memberRef === selection.ref)
        : snapshot.tasks.some((task) => task.taskRef === selection.ref && task.status !== 'deleted')
    if (!exists) setSelection(null)
  }, [snapshot, selection])

  // 结果未知的发送/留言：后续快照里出现同一 requestId 即视为已确认，不重发。
  useEffect(() => {
    if (!snapshot) return
    if (sendAttempt && attemptConfirmedBySnapshot(snapshot, sendAttempt, conversationId)) {
      const confirmed = sendAttempt
      setSendAttempt(null)
      setSendPendingNotice(false)
      setGroupDraft((prev) => (prev.trim() === confirmed.text ? '' : prev))
      setNotice({ tone: 'ok', text: '已从最新快照确认：上一条发给总管的消息已送达。' })
    }
    if (noteAttempt && attemptConfirmedBySnapshot(snapshot, noteAttempt, conversationId)) {
      const confirmed = noteAttempt
      setNoteAttempt(null)
      setNotePendingNotice(false)
      setGroupDraft((prev) => (prev.trim() === confirmed.text ? '' : prev))
      setNotice({ tone: 'ok', text: '已从最新快照确认：上一条留言已保存。' })
    }
  }, [snapshot, sendAttempt, noteAttempt, conversationId, setGroupDraft])

  const handleSelectMember = useCallback((memberRef: string) => {
    setSelection({ kind: 'member', ref: memberRef })
  }, [])

  const handleSelectTask = useCallback((taskRef: string) => {
    setSelection({ kind: 'task', ref: taskRef })
  }, [])

  const handleClearSelection = useCallback(() => setSelection(null), [])

  const handleLocateSpace = useCallback((memberRef: string) => {
    setSelection({ kind: 'member', ref: memberRef })
    setView('space')
  }, [])

  const handleArrangeMember = useCallback(
    (memberRef: string) => {
      const member = members.find((item) => item.memberRef === memberRef)
      if (!member) return
      setGroupDraft((prev) => appendDraft(prev, memberContactDraft(member)))
      setNotice({ tone: 'info', text: '已将成员联系草稿追加到群输入（未发送）。' })
      setView('group')
    },
    [members, setGroupDraft],
  )

  const handleArrangeTask = useCallback(
    (taskRef: string) => {
      const task = tasks.find((item) => item.taskRef === taskRef && item.status !== 'deleted')
      if (!task) return
      const tasksByRef = new Map(tasks.filter((item) => item.status !== 'deleted').map((item) => [item.taskRef, item]))
      const draft = taskDraft(task, {
        ownerName: memberName(members, task.ownerRef),
        tasksByRef,
        members,
      })
      setGroupDraft((prev) => appendDraft(prev, draft))
      setNotice({ tone: 'info', text: '已将任务安排追加到群输入（未发送）。' })
      setView('group')
    },
    [members, tasks, setGroupDraft],
  )

  const handleUseTemplate = useCallback(
    (template: RoleTemplate) => {
      setGroupDraft((prev) => appendDraft(prev, templateDraft(template)))
      setNotice({
        tone: 'info',
        text: `已将岗位模板“${template.title}”的说明追加到群输入（未发送，未创建成员）。`,
      })
      setView('group')
    },
    [setGroupDraft],
  )

  const handleUseCapability = useCallback(
    (employee: CapabilityEmployee) => {
      setGroupDraft((prev) => appendDraft(prev, capabilityDraft(employee)))
      setNotice({
        tone: 'info',
        text: `已将能力员工“${employee.name}”的职责追加到群输入（未发送，未创建成员）。`,
      })
      setView('group')
    },
    [setGroupDraft],
  )

  const handleWallClick = useCallback(
    (status: TeamTaskStatus) => {
      const first = firstTaskInStatus(tasks, status)
      if (!first) return
      setSelection({ kind: 'task', ref: first.taskRef })
      setTab('tasks')
      setView('board')
    },
    [tasks],
  )

  const projection = state.projection
  const sendText = groupDraft.trim()
  const textLength = [...sendText].length
  const tooLong = textLength > TEAM_MAX_MESSAGE_CODE_POINTS
  const sendDisabledReason = demoMode
    ? '演示模式不写入真实工作群。'
    : sendBusy
    ? '正在发送，请稍候。'
    : !conversationId
      ? '请先选择主会话；当前没有可用的真实根会话。'
      : busy
        ? '当前会话正在回复，结束后才能发给总管。'
        : !snapshot
          ? loading
            ? '正在读取团队快照，请稍候。'
            : '尚未取得团队快照，暂不能发给总管。'
          : !snapshot.capabilities.sendToLead
            ? '当前快照未开放“发给总管”的能力。'
            : sendText.length === 0
              ? '先写点内容再发给总管。'
              : tooLong
                ? `内容超过 ${TEAM_MAX_MESSAGE_CODE_POINTS} 字上限。`
                : null
  const noteDisabledReason = demoMode
    ? '演示模式不写入真实工作群。'
    : noteBusy
    ? '正在保存，请稍候。'
    : sendText.length === 0
      ? '先写点内容再留言。'
      : tooLong
        ? `内容超过 ${TEAM_MAX_MESSAGE_CODE_POINTS} 字上限。`
        : snapshot && !snapshot.capabilities.note
          ? '当前快照未开放本地留言。'
          : null

  const effectiveNotice: Notice | null = notice
    ? notice
    : sendPendingNotice
      ? {
          tone: 'warn',
          text: '上一条发给总管的结果未知：草稿已保留，请先核对群消息或刷新快照；确认未送达后再手动发送（相同内容会复用同一请求号）。',
        }
      : notePendingNotice
        ? {
            tone: 'warn',
            text: '上一条留言的保存结果未知：草稿已保留，请先刷新快照核对；相同内容再次留言会复用同一请求号。',
          }
        : null

  async function handleSend(): Promise<void> {
    if (sendBusy || sendDisabledReason !== null || !conversationId) return
    const text = sendText
    const requestId = reuseAttemptRequestId(sendAttempt, text, conversationId) ?? crypto.randomUUID()
    const body: TeamSendRequest = { conversationId, requestId, text }
    if (snapshot) body.roomId = snapshot.room.id
    setSendBusy(true)
    setSendPendingNotice(false)
    setNotice(null)
    try {
      const result = await client.postDomain('/team/send', body, TeamSendResultSchema)
      setSendAttempt(null)
      setGroupDraft((prev) => (prev.trim() === text ? '' : prev))
      setNotice({
        tone: 'ok',
        text: `已交给总管（回执状态：${runStateLabel(result.receipt.state)}）。未自动生成回复，新消息以刷新后的真实快照为准。`,
      })
      refresh()
    } catch (caught) {
      if (isUncertainTeamFailure(caught)) {
        setSendAttempt({ requestId, text, conversationId })
        setSendPendingNotice(true)
        setNotice(null)
      } else {
        setSendAttempt(null)
        setNotice({
          tone: 'danger',
          text: `发送未受理：${teamErrorText(caught, '服务端未接受本次发送。')} 草稿已保留。`,
        })
      }
    } finally {
      setSendBusy(false)
    }
  }

  async function handleNote(): Promise<void> {
    if (noteBusy || noteDisabledReason !== null) return
    const text = sendText
    const requestId = reuseAttemptRequestId(noteAttempt, text, conversationId) ?? crypto.randomUUID()
    const body: TeamNoteRequest = {
      conversationId: conversationId ?? null,
      roomId: snapshot?.room.id ?? TEAM_DEFAULT_ROOM_ID,
      requestId,
      text,
    }
    setNoteBusy(true)
    setNotePendingNotice(false)
    setNotice(null)
    try {
      await client.postDomain('/team/note', body, TeamNoteResultSchema)
      setNoteAttempt(null)
      setGroupDraft((prev) => (prev.trim() === text ? '' : prev))
      setNotice({ tone: 'ok', text: '已留言：保存为当前群的项目备注（不通知成员、不调用模型）。' })
      refresh()
    } catch (caught) {
      if (isUncertainTeamFailure(caught)) {
        setNoteAttempt({ requestId, text, conversationId })
        setNotePendingNotice(true)
        setNotice(null)
      } else {
        setNoteAttempt(null)
        setNotice({
          tone: 'danger',
          text: `留言未保存：${teamErrorText(caught, '服务端未接受本次留言。')} 草稿已保留。`,
        })
      }
    } finally {
      setNoteBusy(false)
    }
  }

  const handleConversationChange = (next: string): void => {
    if (!next || next === conversationId || switchLocked) return
    setNotice(null)
    void actions.selectConversation(next)
  }

  const handleOpenGroupFromBottom = useCallback(() => setView('group'), [])

  const spaceHighlight =
    selection?.kind === 'member'
      ? selection.ref
      : selection?.kind === 'task'
        ? tasks.find((task) => task.taskRef === selection.ref && task.status !== 'deleted')?.ownerRef ?? null
        : null

  const hasAlerts = Boolean(
    demoMode || error || snapshot?.failure || state.conversationsError || (state.boot === 'error' && state.bootError),
  )

  function toggleDemoMode(): void {
    const next = !demoMode
    setDemoMode(next)
    setSelection(null)
    setNotice(null)
    if (next && (view === 'group' || view === 'team')) setView('board')
  }

  return (
    <section className={`mission-root mission-root--${view}`} aria-label={view === 'team' ? '我的团队' : '团队总控台'}>
      <header className="mission-top">
        <div className="mission-top__title">
          <p className="mission-eyebrow">
            {demoMode ? '原生团队 · 演示模式（只读演示数据，不写入真实团队）' : '原生团队 · 本地观察'}
          </p>
          <h1>{view === 'team' ? '我的团队' : '总控台'}</h1>
        </div>
        <nav className="mission-views" role="tablist" aria-label="团队视图">
          {MISSION_VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={view === item.id}
              title={item.hint}
              className={`mission-view-tab${view === item.id ? ' is-active' : ''}`}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mission-top__status">
          <button
            type="button"
            className={`mission-btn ${demoMode ? 'mission-btn--primary' : 'mission-btn--ghost'}`}
            aria-pressed={demoMode}
            onClick={toggleDemoMode}
            title={demoMode ? '退回到真实 DSH 团队快照' : '用本机 18 位能力员工展示平面指挥与 3D 空间（只读，不写入真实团队）'}
          >
            <Sparkles size={14} aria-hidden="true" /> {demoMode ? '退出演示' : '演示视图'}
          </button>
          <span
            className={`mission-source mission-source--${badge.tone}`}
            role="status"
            aria-label={`快照来源：${badge.label}`}
            title={
              demoMode
                ? '演示数据：来自工作台 18 位能力员工，不连接真实团队'
                : snapshot?.failure
                  ? `快照异常：${snapshot.failure}`
                  : '快照来源'
            }
          >
            {badge.label}
          </span>
          <span
            className="mission-updated"
            title={
              demoMode
                ? '演示快照只用于展示，不写入真实团队、任务或工作群'
                : snapshot
                  ? `服务端生成时间 ${formatDateTime(snapshot.generatedAt)}`
                  : undefined
            }
          >
            {demoMode
              ? '只读演示 · 不写入真实数据'
              : `${stale ? '已过期 · ' : ''}${updatedAt ? `更新于 ${formatClock(updatedAt)}` : '尚未更新'}`}
          </span>
          <button
            type="button"
            className="mission-btn mission-btn--ghost"
            onClick={handleRefresh}
            aria-label="刷新团队快照"
            title={demoMode ? '演示模式不读取真实团队快照' : '立即重新读取团队快照'}
            disabled={demoMode}
          >
            <RefreshCw size={14} aria-hidden="true" className={refreshing ? 'mission-spin' : undefined} /> 刷新
          </button>
        </div>
      </header>

      <div className="mission-toolbar">
        {demoMode ? (
          <span className="mission-current-tag" title="演示模式不绑定真实会话">
            <Dot tone="idle" /> 演示模式：18 位能力员工 · 不读取真实会话
          </span>
        ) : (
          <>
            <label className="mission-conversation">
          <span className="mission-conversation__label">当前真实会话</span>
          <select
            className="mission-select"
            aria-label="选择当前真实会话"
            value={conversationId ?? ''}
            onChange={(event) => handleConversationChange(event.target.value)}
            disabled={switchLocked}
            aria-describedby={switchLocked ? 'mission-switch-hint' : undefined}
          >
            {conversationId === null ? <option value="">请选择主会话</option> : null}
            {conversationId !== null && !currentConversation ? (
              <option value={conversationId}>{conversationId.slice(0, 8)}…（当前）</option>
            ) : null}
            {state.conversations.map((item) => (
              <option
                key={item.conversationId}
                value={item.conversationId}
                disabled={item.archived && item.conversationId !== conversationId}
              >
                {item.title}
                {item.conversationId === conversationId ? '（当前）' : ''}
                {item.archived ? '（已归档）' : ''}
                {item.activeRunId ? ' · 正在回复' : ''}
              </option>
            ))}
          </select>
        </label>
        {switchLocked ? (
          <span id="mission-switch-hint" className="mission-hint">
            {state.conversationPending
              ? '正在切换会话…'
              : allConversationsActive
                ? '有会话正在回复，结束后才能切换（避免串线）。'
                : '当前会话正在回复，结束后才能切换（避免串线）。'}
          </span>
        ) : null}
        {state.conversationsLoading ? (
          <span className="mission-hint" role="status">
            正在读取会话列表…
          </span>
        ) : null}
        <span className="mission-toolbar__spacer" />
        {currentConversation ? (
          <span className="mission-current-tag" title={`会话 ${currentConversation.conversationId}`}>
            <Dot tone={currentActive ? 'running' : 'idle'} /> {currentConversation.title}
            {currentConversation.archived ? ' · 已归档' : ''}
            {currentActive ? ' · 正在回复' : ''}
          </span>
        ) : null}
          </>
        )}
        <button type="button" className="mission-btn" onClick={() => openAssistantWith()}>
          <PanelRightOpen size={14} aria-hidden="true" /> 打开右侧助手
        </button>
      </div>

      <div className="mission-summary" aria-label="团队统计">
        {snapshot ? (
          <>
            <span className={`mission-mode mission-mode--${snapshot.mode.status}`}>
              {describeTeamMode(snapshot)}
            </span>
            <span>
              成员 <strong>{counts.members}</strong>
              {counts.roots > 0 ? `（根 ${counts.roots}）` : ''}
            </span>
            <span>
              运行中子成员 <strong>{counts.runningSubagents}</strong>
            </span>
            <span>
              任务 <strong>{counts.tasks}</strong>{' '}
              <span className="mission-muted">
                待办 {counts.pending} · 进行中 {counts.inProgress} · 已完成 {counts.completed}
              </span>
            </span>
            <span>
              阻塞 <strong>{counts.blocked}</strong>
            </span>
            <span>
              可领取 <strong>{counts.ready}</strong>
            </span>
            {counts.deleted > 0 ? (
              <span className="mission-muted">已删除 {counts.deleted}（不计入）</span>
            ) : null}
            {demoMode ? (
              <span className="mission-muted">演示数据：18 位能力员工与演示任务，不写入真实团队。</span>
            ) : snapshot.native.observed ? null : (
              <span className="mission-muted">尚未观察：以上仅按当前快照显示，不推断完整团队。</span>
            )}
          </>
        ) : (
          <span className="mission-muted">
            {loading
              ? '正在读取团队快照…'
              : conversationId
                ? '尚未取得团队快照'
                : '请选择主会话以观察团队'}
          </span>
        )}
      </div>

      {hasAlerts ? (
        <div className="mission-alerts">
          {demoMode ? (
            <div className="mission-alert mission-alert--warn" role="status">
              <Sparkles size={14} aria-hidden="true" />
              <span>
                当前为演示数据：成员与任务来自本机 18 位能力员工和 AI 超级助理项目口径，只用于展示平面指挥与 3D
                空间，不会写入真实团队、任务或工作群。
              </span>
            </div>
          ) : null}
          {!demoMode && error ? (
            <div className="mission-alert mission-alert--danger" role="alert">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>
                团队快照读取失败：{error}
                {stale ? '（已保留上次有效数据，可能已过期）' : ''}
              </span>
              <button type="button" className="mission-btn mission-btn--ghost" onClick={handleRefresh}>
                重试
              </button>
            </div>
          ) : null}
          {snapshot?.failure ? (
            <div className="mission-alert mission-alert--warn" role="alert">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>快照报告异常：{snapshot.failure}（保留最后有效数据，未修改任何任务）</span>
            </div>
          ) : null}
          {state.conversationsError ? (
            <div className="mission-alert mission-alert--danger" role="alert">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>会话操作失败：{state.conversationsError.message}</span>
            </div>
          ) : null}
          {state.boot === 'error' && state.bootError ? (
            <div className="mission-alert mission-alert--danger" role="alert">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>本地工作台尚未就绪：{state.bootError.message}</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mission-body">
        {view === 'team' ? (
          <TeamView
            snapshot={snapshot}
            members={members}
            tasks={tasks}
            selection={selection}
            onSelectMember={handleSelectMember}
            onViewMember={(memberRef) => {
              setSelection({ kind: 'member', ref: memberRef })
              setView('board')
            }}
            onUseTemplate={handleUseTemplate}
            onUseCapability={handleUseCapability}
            onOpenAssistant={() => openAssistantWith()}
          />
        ) : view === 'group' ? (
          <GroupView
            snapshot={snapshot}
            conversationId={conversationId}
            projection={projection}
            draft={groupDraft}
            onDraftChange={setGroupDraft}
            notice={effectiveNotice}
            sendBusy={sendBusy}
            noteBusy={noteBusy}
            sendDisabledReason={sendDisabledReason}
            noteDisabledReason={noteDisabledReason}
            onSend={() => void handleSend()}
            onNote={() => void handleNote()}
          />
        ) : !conversationId && !demoMode ? (
          <NoConversation onOpenAssistant={() => openAssistantWith()} />
        ) : view === 'space' ? (
          <div className="mission-space-layout">
            <MembersPanel
              members={members}
              tasks={tasks}
              selection={selection}
              onSelectMember={handleSelectMember}
              hasSnapshot={snapshot !== null}
            />
            <div className="mission-space-center">
              <SpaceStage
                members={members}
                highlightRef={spaceHighlight}
                selectedMemberRef={selection?.kind === 'member' ? selection.ref : null}
                onSelectMember={handleSelectMember}
              />
              <div className="mission-space-wall" role="group" aria-label="任务墙：按真实任务状态定位">
                <span className="mission-space-wall__label">
                  <ListChecks size={13} aria-hidden="true" /> 任务墙
                </span>
                {(['pending', 'in_progress', 'completed'] as const).map((status) => {
                  const statusCount =
                    status === 'pending'
                      ? counts.pending
                      : status === 'in_progress'
                        ? counts.inProgress
                        : counts.completed
                  const first = firstTaskInStatus(tasks, status)
                  return (
                    <button
                      key={status}
                      type="button"
                      className="mission-wall-btn"
                      disabled={!first}
                      title={
                        first
                          ? `在平面选中第一个“${taskStatusLabel(status)}”任务：${first.subject}`
                          : `当前没有${taskStatusLabel(status)}任务`
                      }
                      aria-label={`任务墙：${taskStatusLabel(status)} ${statusCount} 个${
                        first ? `，点击在平面选中“${first.subject}”` : ''
                      }`}
                      onClick={() => handleWallClick(status)}
                    >
                      {taskStatusLabel(status)} <strong>{statusCount}</strong>
                    </button>
                  )
                })}
                {counts.deleted > 0 ? (
                  <span className="mission-muted">已删除 {counts.deleted}（不计入）</span>
                ) : null}
              </div>
              <div className="mission-space-tasks" role="group" aria-label="真实任务定位">
                <span className="mission-space-tasks__label">任务定位</span>
                {tasks.filter((task) => task.status !== 'deleted').length === 0 ? (
                  <span className="mission-muted">尚未创建任务</span>
                ) : (
                  tasks
                    .filter((task) => task.status !== 'deleted')
                    .map((task) => {
                      const selected = selection?.kind === 'task' && selection.ref === task.taskRef
                      return (
                        <button
                          key={task.taskRef}
                          type="button"
                          className={`mission-task-chip${selected ? ' is-selected' : ''}`}
                          aria-pressed={selected}
                          aria-label={`选中任务：${task.subject}，${taskStatusLabel(task.status)}`}
                          onClick={() => handleSelectTask(task.taskRef)}
                        >
                          <Dot tone={taskStatusTone(task.status)} />
                          {task.subject}
                        </button>
                      )
                    })
                )}
                <span className="mission-muted mission-space-tasks__hint">
                  选中任务会高亮其负责人工位，并同步右侧检查器。
                </span>
              </div>
            </div>
            <Inspector
              snapshot={snapshot}
              selection={selection}
              onClearSelection={handleClearSelection}
              onSelectMember={handleSelectMember}
              onSelectTask={handleSelectTask}
              onLocateMemberSpace={handleLocateSpace}
              onArrangeMember={handleArrangeMember}
              onArrangeTask={handleArrangeTask}
              onOpenAssistantWithDraft={(draft) => openAssistantWith(draft)}
            />
          </div>
        ) : (
          <div className="mission-board-layout">
            <MembersPanel
              members={members}
              tasks={tasks}
              selection={selection}
              onSelectMember={handleSelectMember}
              hasSnapshot={snapshot !== null}
            />
            <BoardCanvas
              tasks={tasks}
              members={members}
              selection={selection}
              onSelectTask={handleSelectTask}
              hasSnapshot={snapshot !== null}
            />
            <Inspector
              snapshot={snapshot}
              selection={selection}
              onClearSelection={handleClearSelection}
              onSelectMember={handleSelectMember}
              onSelectTask={handleSelectTask}
              onLocateMemberSpace={handleLocateSpace}
              onArrangeMember={handleArrangeMember}
              onArrangeTask={handleArrangeTask}
              onOpenAssistantWithDraft={(draft) => openAssistantWith(draft)}
            />
            <BottomPanel
              snapshot={snapshot}
              tab={tab}
              onTabChange={setTab}
              selection={selection}
              onSelectTask={handleSelectTask}
              conversationId={conversationId}
              projection={projection}
              onGoGroup={handleOpenGroupFromBottom}
            />
          </div>
        )}
      </div>
    </section>
  )
}

export default MissionControlPage
