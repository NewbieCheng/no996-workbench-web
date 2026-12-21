import { useMemo, useState, type RefObject } from 'react'
import {
  Activity,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileCheck2,
  PanelRightClose,
  RotateCcw,
  Wrench,
} from 'lucide-react'
import { GlassPanel, KitButton } from '../../design-kit/index.ts'
import { Chip, EmptyState, Segmented, SkeletonRows } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type {
  OrchestrationLogCategory,
  OrchestrationLogEntry,
  OrchestrationReviewItem,
} from '../orchestration/types.ts'

export interface PanoramaActivityRailProps {
  readonly isDemo: boolean
  readonly loading?: boolean
  readonly reviews: readonly OrchestrationReviewItem[]
  readonly pendingCount: number
  readonly logs: readonly OrchestrationLogEntry[]
  readonly paused: boolean
  readonly onSelectRole: (roleId: string) => void
  readonly onOpenPanel?: (panelId: string) => void
  readonly onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
  readonly onCollapseRail: () => void
  readonly reviewSectionRef?: RefObject<HTMLDivElement | null>
}

type LogFilter = 'all' | 'exec' | 'intel' | 'delivery'

const LOG_META: Record<OrchestrationLogCategory, { icon: typeof Activity; accent: string; label: string }> = {
  agent: { icon: Activity, accent: 'var(--pano-indigo)', label: '协同' },
  tool: { icon: Wrench, accent: '#2563eb', label: '工具' },
  memory: { icon: Brain, accent: '#7c3aed', label: '记忆' },
  knowledge: { icon: BookOpen, accent: 'var(--pano-teal)', label: '知识' },
  review: { icon: Eye, accent: 'var(--pano-amber)', label: '审阅' },
  delivery: { icon: FileCheck2, accent: 'var(--pano-emerald)', label: '交付' },
}

export function PanoramaActivityRail({
  isDemo,
  loading = false,
  reviews,
  pendingCount,
  logs,
  paused,
  onSelectRole,
  onOpenPanel,
  onDecideReview,
  onCollapseRail,
  reviewSectionRef,
}: PanoramaActivityRailProps) {
  const [filter, setFilter] = useState<LogFilter>('all')
  const [expandedId, setExpandedId] = useState<string>('')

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
    <aside className="no996-pano__rail" aria-label="待审阅与运行日志">
      <div ref={reviewSectionRef}>
        <GlassPanel>
          <div className="no996-pano__railCard">
            <div className="no996-pano__railHead">
              <strong>
                <Eye size={14} strokeWidth={2} />
                等你审阅
                <Chip tone={pendingCount > 0 ? 'warn' : 'neutral'}>{pendingCount}</Chip>
              </strong>
              <KitButton
                variant="ghost"
                size="icon-sm"
                onClick={onCollapseRail}
                title="收起右侧栏（留更多画布空间）"
                aria-label="收起右侧栏"
              >
                <PanelRightClose size={14} />
              </KitButton>
            </div>
            <div className="no996-pano__reviewList">
              {reviews.length > 0 ? reviews.map((rev) => (
                <div key={rev.id} className={`no996-pano__reviewItem is-${rev.status}`}>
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
                      <KitButton variant="ghost" size="xs" onClick={() => onSelectRole(rev.roleId)}>
                        查看详情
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
          </div>
        </GlassPanel>
      </div>

      <GlassPanel>
        <div className="no996-pano__railCard">
          <div className="no996-pano__railHead">
            <strong>
              <Activity size={14} strokeWidth={2} />
              AI 运行日志与记录
            </strong>
            <span className="no996-pano__liveTag">
              <span
                className={`no996-pano__statusDot${paused ? '' : ' is-pulse'}`}
                style={{ '--dot-color': 'var(--pano-emerald)' } as any}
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

          <div className="no996-pano__logList">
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
                  style={{ '--log-accent': meta.accent } as any}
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
        </div>
      </GlassPanel>
    </aside>
  )
}
