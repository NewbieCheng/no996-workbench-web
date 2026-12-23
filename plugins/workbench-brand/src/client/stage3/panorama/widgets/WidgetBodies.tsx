import { useMemo, useState } from 'react'
import {
  Activity,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileCheck2,
  LayoutGrid,
  ListTodo,
  RotateCcw,
  Wrench,
} from 'lucide-react'
import { KitButton } from '../../../design-kit/index.ts'
import { Chip, EmptyState, Segmented, SkeletonRows } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type {
  OrchestrationLogCategory,
  OrchestrationLogEntry,
  OrchestrationRecentTask,
  OrchestrationReviewItem,
  OrchestrationSnapshot,
} from '../../../orchestration/types.ts'
import type { TaskCenterOpenRequest } from '../../../taskCenter/bridge.ts'

/* -------------------------------------------------------------------------- */
/* 等你审阅                                                                    */
/* -------------------------------------------------------------------------- */

export interface ReviewsWidgetBodyProps {
  readonly isDemo: boolean
  readonly reviews: readonly OrchestrationReviewItem[]
  readonly pendingCount: number
  readonly onSelectRole: (roleId: string) => void
  readonly onOpenTaskCenter?: (request?: TaskCenterOpenRequest) => void
  readonly onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
}

export function ReviewsWidgetBody({
  isDemo,
  reviews,
  pendingCount,
  onSelectRole,
  onOpenTaskCenter,
  onDecideReview,
}: ReviewsWidgetBodyProps) {
  const openReview = (review: OrchestrationReviewItem) => {
    if (onOpenTaskCenter) onOpenTaskCenter(review.taskId ? { taskId: review.taskId } : {})
    else onSelectRole(review.roleId)
  }

  return (
    <>
      <div className="no996-pano__railHead">
        <strong>
          <Eye size={14} strokeWidth={2} />
          等你审阅
          <Chip tone={pendingCount > 0 ? 'warn' : 'neutral'}>{pendingCount}</Chip>
        </strong>
      </div>
      <div className="no996-pano__reviewList" data-pano-widget-body="reviews">
        {reviews.length > 0 ? reviews.map((rev) => (
          <div key={rev.id} className={`no996-pano__reviewItem is-${rev.status}`} data-pano-review={rev.id}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <Chip>{rev.departmentName}</Chip>
              {rev.status === 'approved' ? <Chip tone="ok" title="已通过"><CheckCircle2 size={11} /></Chip>
                : rev.status === 'rejected' ? <Chip tone="danger" title="已退回"><RotateCcw size={11} /></Chip>
                  : <Chip tone="warn" title="待拍板"><Clock size={11} /></Chip>}
            </div>
            <span className="no996-pano__reviewTitle">{rev.title}</span>
            <span className="no996-pano__reviewSub">{rev.subtitle}</span>
            {rev.status === 'pending' && onDecideReview && isDemo ? (
              <div className="no996-pano__reviewActions">
                <KitButton variant="primary" size="xs" onClick={() => onDecideReview(rev.id, 'approved')}>
                  <CheckCircle2 size={12} />
                  拍板通过
                </KitButton>
                <KitButton variant="outline" size="xs" onClick={() => onDecideReview(rev.id, 'rejected')}>
                  退回修改
                </KitButton>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <KitButton variant="ghost" size="xs" onClick={() => openReview(rev)}>
                  {onOpenTaskCenter ? '查看任务' : '查看详情'}
                  <ChevronRight size={12} />
                </KitButton>
              </div>
            )}
          </div>
        )) : (
          <EmptyState
            compact
            icon={<CheckCircle2 size={16} />}
            title={isDemo ? '当前阶段暂无待审项' : '当前无待审阅项'}
            hint={isDemo ? '推进到送审阶段后将自动出现。' : '共享任务或协作交付送审后会显示在此。'}
          />
        )}
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 最近任务                                                                    */
/* -------------------------------------------------------------------------- */

export interface RecentTasksWidgetBodyProps {
  readonly isDemo: boolean
  readonly recentTasks: readonly OrchestrationRecentTask[]
  readonly onOpenTaskCenter?: (request?: TaskCenterOpenRequest) => void
}

function statusTone(status: string): 'danger' | 'info' | 'warn' | 'ok' | 'neutral' {
  if (status === 'blocked') return 'danger'
  if (status === 'in_progress') return 'info'
  if (status === 'waiting') return 'warn'
  if (status === 'completed') return 'ok'
  return 'neutral'
}

export function RecentTasksWidgetBody({ isDemo, recentTasks, onOpenTaskCenter }: RecentTasksWidgetBodyProps) {
  return (
    <>
      <div className="no996-pano__railHead">
        <strong>
          <ListTodo size={14} strokeWidth={2} />
          最近任务
          <Chip tone="neutral">{recentTasks.length}</Chip>
        </strong>
        {onOpenTaskCenter ? (
          <KitButton
            variant="ghost"
            size="xs"
            data-pano-open-task-center=""
            onClick={() => onOpenTaskCenter({})}
            title="打开任务中心查看全部任务"
          >
            全部任务
            <ChevronRight size={12} />
          </KitButton>
        ) : null}
      </div>
      <div className="no996-pano__reviewList" data-pano-widget-body="recentTasks">
        {recentTasks.length > 0 ? recentTasks.map((task) => {
          const content = (
            <>
              <div className="no996-pano__recentTop">
                <span className="no996-pano__reviewTitle">{task.title}</span>
                <Chip tone={statusTone(task.status)}>{task.statusLabel}</Chip>
              </div>
              <span className="no996-pano__reviewSub">
                {task.ownerName ? `负责人：${task.ownerName}` : '负责人未提供'}
                {typeof task.revision === 'number' ? ` · 版本 ${task.revision}` : ''}
                {task.blocked ? ' · 需要处理阻塞' : ''}
              </span>
            </>
          )
          return onOpenTaskCenter ? (
            <button
              key={task.id}
              type="button"
              className="no996-pano__recentItem is-interactive"
              data-pano-recent-task={task.id}
              onClick={() => onOpenTaskCenter({ taskId: task.id })}
              title="在任务中心查看任务详情"
            >
              {content}
            </button>
          ) : (
            <div key={task.id} className="no996-pano__recentItem" data-pano-recent-task={task.id}>
              {content}
            </div>
          )
        }) : (
          <EmptyState
            compact
            icon={<ListTodo size={16} />}
            title="暂无最近任务"
            hint={isDemo ? '演示剧本不含实时任务投影。' : '在总控台底部输入框布置任务后，官方团队任务会显示在这里。'}
          />
        )}
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 团队概览 (only rendered when a real snapshot was passed)                    */
/* -------------------------------------------------------------------------- */

export interface TeamWidgetBodyProps {
  readonly snapshot: OrchestrationSnapshot
  readonly onSelectRole: (roleId: string) => void
}

export function TeamWidgetBody({ snapshot, onSelectRole }: TeamWidgetBodyProps) {
  const metrics: readonly { readonly label: string; readonly value: number; readonly key: string }[] = [
    { key: 'departments', label: '协作部门', value: snapshot.kpi.departmentsCount },
    { key: 'roles', label: '团队成员', value: snapshot.kpi.rolesCount },
    { key: 'running', label: '进行中', value: snapshot.kpi.runningCount },
    { key: 'pending', label: '待审阅', value: snapshot.kpi.pendingReviews },
    { key: 'completed', label: '已完成', value: snapshot.kpi.completedCount },
    { key: 'knowledge', label: '知识资产', value: snapshot.kpi.knowledgeAssets },
  ]
  const nodes = [
    { id: 'advisor' as const, name: snapshot.advisor.name, statusText: snapshot.advisor.statusText, active: snapshot.advisor.active },
    { id: 'dispatcher' as const, name: snapshot.dispatcher.name, statusText: snapshot.dispatcher.statusText, active: snapshot.dispatcher.active },
  ]
  return (
    <>
      <div className="no996-pano__railHead">
        <strong>
          <LayoutGrid size={14} strokeWidth={2} />
          团队概览
          <Chip tone="neutral">{snapshot.source === 'demo' ? '演示快照' : '实时快照'}</Chip>
        </strong>
      </div>
      <div className="pano-widget__team" data-pano-widget-body="team">
        <div className="pano-widget__teamMetrics">
          {metrics.map((metric) => (
            <div key={metric.key} className="pano-widget__teamMetric" data-pano-team-kpi={metric.key}>
              <span className="pano-widget__teamMetricValue">{metric.value}</span>
              <span className="pano-widget__teamMetricLabel">{metric.label}</span>
            </div>
          ))}
        </div>
        <div className="pano-widget__teamNodes">
          {nodes.map((node) => (
            <button
              key={node.id}
              type="button"
              className={`pano-widget__teamNode${node.active ? ' is-active' : ''}`}
              data-pano-team-node={node.id}
              onClick={() => onSelectRole(node.id)}
              title={`查看${node.name}`}
            >
              <span className="pano-widget__teamNodeName">
                <span
                  className={`no996-pano__statusDot${node.active ? ' is-pulse' : ''}`}
                  style={{ '--dot-color': node.active ? 'var(--pano-emerald)' : 'var(--s3-ink-3)' } as React.CSSProperties}
                  aria-hidden="true"
                />
                {node.name}
              </span>
              <span className="pano-widget__teamNodeStatus">{node.statusText}</span>
            </button>
          ))}
        </div>
        <div className="pano-widget__teamDepts" aria-label="协作部门">
          {snapshot.departments.length > 0 ? snapshot.departments.map((dept) => (
            <span
              key={dept.id}
              className="pano-widget__teamDept"
              data-pano-team-dept={dept.id}
              style={{ '--dept-accent': dept.accent } as React.CSSProperties}
              title={dept.summary || dept.name}
            >
              {dept.name}
            </span>
          )) : <span className="pano-widget__teamEmpty">当前快照暂无协作部门</span>}
        </div>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 运行日志 (developer mode only; real logs only)                              */
/* -------------------------------------------------------------------------- */

export type LogFilter = 'all' | 'exec' | 'intel' | 'delivery'

const LOG_META: Record<OrchestrationLogCategory, { icon: typeof Activity; accent: string; label: string }> = {
  agent: { icon: Activity, accent: 'var(--pano-indigo)', label: '协同' },
  tool: { icon: Wrench, accent: '#2563eb', label: '工具' },
  memory: { icon: Brain, accent: '#7c3aed', label: '记忆' },
  knowledge: { icon: BookOpen, accent: 'var(--pano-teal)', label: '知识' },
  review: { icon: Eye, accent: 'var(--pano-amber)', label: '审阅' },
  delivery: { icon: FileCheck2, accent: 'var(--pano-emerald)', label: '交付' },
}

export interface LogsWidgetBodyProps {
  readonly isDemo: boolean
  readonly loading: boolean
  readonly paused: boolean
  readonly logs: readonly OrchestrationLogEntry[]
  readonly onSelectRole: (roleId: string) => void
  readonly onOpenPanel?: (panelId: string) => void
}

export function LogsWidgetBody({
  isDemo,
  loading,
  paused,
  logs,
  onSelectRole,
  onOpenPanel,
}: LogsWidgetBodyProps) {
  const [filter, setFilter] = useState<LogFilter>('all')
  const [expandedId, setExpandedId] = useState('')

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs
    if (filter === 'exec') return logs.filter((l) => l.category === 'agent' || l.category === 'tool')
    if (filter === 'intel') return logs.filter((l) => l.category === 'memory' || l.category === 'knowledge')
    return logs.filter((l) => l.category === 'review' || l.category === 'delivery')
  }, [filter, logs])

  const openTarget = (target?: OrchestrationLogEntry['target']) => {
    if (!target) return
    if (target.kind === 'role') onSelectRole(target.id)
    else if (target.kind === 'panel') onOpenPanel?.(target.id)
  }

  return (
    <>
      <div className="no996-pano__railHead">
        <strong>
          <Activity size={14} strokeWidth={2} />
          AI 运行日志与记录
        </strong>
        <span className="no996-pano__liveTag">
          <span
            className={`no996-pano__statusDot${paused ? '' : ' is-pulse'}`}
            style={{ '--dot-color': 'var(--pano-emerald)' } as React.CSSProperties}
            aria-hidden="true"
          />
          {isDemo ? 'DEMO' : 'LIVE'}
        </span>
      </div>
      <Segmented
        size="sm"
        ariaLabel="日志分类筛选"
        value={filter}
        onChange={(val) => setFilter(val as LogFilter)}
        options={[
          { value: 'all', label: '全部' },
          { value: 'exec', label: '执行' },
          { value: 'intel', label: '记忆/知识' },
          { value: 'delivery', label: '交付' },
        ]}
      />
      <div className="no996-pano__logList" data-pano-widget-body="logs">
        {loading && filteredLogs.length === 0 ? (
          <SkeletonRows rows={3} label="正在加载运行记录…" />
        ) : filteredLogs.length > 0 ? filteredLogs.map((log) => {
          const meta = LOG_META[log.category] ?? LOG_META.agent
          const Icon = meta.icon
          const open = expandedId === log.id
          return (
            <div
              key={log.id}
              className={`no996-pano__logItem${open ? ' is-open' : ''}`}
              style={{ '--log-accent': meta.accent } as React.CSSProperties}
            >
              <button
                type="button"
                className="no996-pano__logTrigger"
                aria-expanded={open}
                onClick={() => setExpandedId((prev) => (prev === log.id ? '' : log.id))}
              >
                <span className="no996-pano__logIcon" aria-hidden="true">
                  <Icon size={12} strokeWidth={2} />
                </span>
                <span className="no996-pano__logMain">
                  <span className="no996-pano__logTitle">{log.title}</span>
                  <span className="no996-pano__logSummary">{log.summary}</span>
                </span>
                <span className="no996-pano__logTime">{log.timestamp}</span>
              </button>
              {open ? (
                <div className="no996-pano__logDetail">
                  <div>来源：{log.actor} · 分类：{meta.label}</div>
                  {log.toolName ? <div>工具：<code>{log.toolName}</code></div> : null}
                  {log.detail ? <div>{log.detail}</div> : null}
                  {log.target ? (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <KitButton variant="ghost" size="xs" onClick={() => openTarget(log.target)}>
                        {log.target.kind === 'role' ? '查看岗位详情' : '打开对应面板'}
                        <ChevronRight size={11} />
                      </KitButton>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        }) : (
          <EmptyState
            compact
            icon={<Activity size={16} />}
            title="暂无匹配日志"
            hint="切换分类或开始任务协作后将实时记录。"
          />
        )}
      </div>
    </>
  )
}
