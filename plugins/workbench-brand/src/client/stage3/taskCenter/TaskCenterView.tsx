import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Inbox,
  ListTodo,
  RefreshCw,
  Route,
  SearchX,
  Send,
  Home as HomeIcon,
} from 'lucide-react'
import {
  Button,
  Chip,
  EmptyState,
  PageBody,
  PageHeader,
  PageShell,
  Pressable,
  SearchField,
  Select,
  SkeletonRows,
  StatsStrip,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { TaskCenterData, TaskCenterRow, TaskDeliverable, TaskCenterFilters, TaskStatusFilter } from './model.ts'
import {
  TASK_DEPARTMENT_OPTIONS,
  TASK_STATUS_OPTIONS,
  filterTaskCenterRows,
} from './model.ts'
import {
  STUDIO_DELIVERY_PAGE_LABELS,
  type StudioDelivery,
} from '../../../../../../shared/studio-delivery.ts'

export interface TaskCenterViewProps {
  readonly data: TaskCenterData
  readonly filters: TaskCenterFilters
  readonly selectedKey: string
  readonly loading: boolean
  readonly error: string | null
  readonly rootSessionId: string
  readonly projectionEnabled: boolean
  readonly onFiltersChange: (patch: Partial<TaskCenterFilters>) => void
  readonly onSelectTask: (key: string) => void
  readonly onRefresh: () => void
  readonly onOpenWorkbench: () => void
  readonly onOpenSession?: (sessionId: string) => void
  readonly onOpenDelivery?: (delivery: StudioDelivery) => void
  readonly onAdvancedDispatch: () => void
  readonly onClearFilters: () => void
}

const STATUS_TONE: Record<TaskCenterRow['status'], 'danger' | 'warn' | 'accent' | 'ok' | 'neutral'> = {
  blocked: 'danger',
  review: 'warn',
  in_progress: 'accent',
  pending: 'warn',
  completed: 'ok',
  unknown: 'neutral',
}

function formatTime(value: number | string | undefined): string {
  if (value === undefined || value === null || value === '') return ''
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function DeliverableItem({
  item,
  onOpenDelivery,
}: {
  readonly item: TaskDeliverable
  readonly onOpenDelivery?: (delivery: StudioDelivery) => void
}) {
  return (
    <div className="no996-tc__delivery" data-task-deliverable={item.id} data-task-deliverable-source={item.source}>
      <div className="no996-tc__deliveryMain">
        <span className="no996-tc__deliveryTitle">{item.title}</span>
        <span className="no996-tc__deliveryMeta">
          <Chip>{item.sourceLabel}</Chip>
          {item.pageLabel ? <span>{item.pageLabel}</span> : null}
          {item.round !== undefined ? <span>第 {item.round} 轮</span> : null}
          {item.createdAt !== undefined ? <span>{formatTime(item.createdAt)}</span> : null}
        </span>
        {item.summary ? <p className="no996-tc__deliverySummary">{item.summary}</p> : null}
      </div>
      {item.delivery && onOpenDelivery ? (
        <Button
          variant="secondary"
          size="sm"
          icon={<ExternalLink size={13} />}
          data-task-open-delivery={item.delivery.id}
          onClick={() => onOpenDelivery(item.delivery!)}
        >
          打开成果
        </Button>
      ) : null}
    </div>
  )
}

function TaskDetail({
  row,
  onOpenSession,
  onOpenDelivery,
}: {
  readonly row: TaskCenterRow
  readonly onOpenSession?: (sessionId: string) => void
  readonly onOpenDelivery?: (delivery: StudioDelivery) => void
}) {
  return (
    <aside className="no996-tc__detail" data-task-detail={row.key} data-task-detail-id={row.taskId} aria-label="任务详情">
      <div className="no996-tc__detailHead">
        <div className="no996-tc__detailTitleWrap">
          <h2 className="no996-tc__detailTitle">{row.title}</h2>
          <div className="no996-tc__chips">
            <Chip tone={STATUS_TONE[row.status]}>{row.statusLabel}</Chip>
            <Chip>{row.sourceLabel}</Chip>
            {row.revision !== undefined ? <Chip>版本 {row.revision}</Chip> : null}
            {row.statusRaw && row.statusRaw !== row.status ? <Chip>原始状态 {row.statusRaw}</Chip> : null}
          </div>
        </div>
        {onOpenSession && row.rootSessionId ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<ExternalLink size={13} />}
            data-task-open-session={row.rootSessionId}
            onClick={() => onOpenSession(row.rootSessionId!)}
          >
            打开来源会话
          </Button>
        ) : null}
      </div>

      <dl className="no996-tc__meta" data-task-meta="">
        <div><dt>负责人</dt><dd data-task-owner="">{row.ownerDisplay}</dd></div>
        <div><dt>所属部门</dt><dd data-task-department="">{row.departmentName || '—'}</dd></div>
        <div><dt>任务 ID</dt><dd><code>{row.taskId || '—'}</code></dd></div>
        <div><dt>来源会话</dt><dd>{row.rootSessionId ? <code>#{row.rootSessionId.slice(-6)}</code> : '—'}</dd></div>
        <div><dt>版本</dt><dd>{row.revision !== undefined ? `v${row.revision}` : '—'}</dd></div>
        <div><dt>最近交付</dt><dd>{row.createdAt !== undefined ? formatTime(row.createdAt) : '—'}</dd></div>
      </dl>

      <section className="no996-tc__section" data-task-description-section="">
        <h3>任务说明</h3>
        {row.description
          ? <p className="no996-tc__description">{row.description}</p>
          : <p className="no996-tc__muted">未提供任务说明。</p>}
      </section>

      {(row.blockedReason || row.blockedBy.length > 0) ? (
        <section className="no996-tc__section no996-tc__section--blocked" data-task-blocked="">
          <h3><AlertTriangle size={14} aria-hidden="true" /> 阻塞与依赖</h3>
          {row.blockedReason ? <p className="no996-tc__blockedReason" data-task-blocked-reason="">{row.blockedReason}</p> : null}
          {row.blockedBy.length > 0 ? (
            <p className="no996-tc__muted">
              前置任务：{row.blockedNames.map((name, index) => `${name}（${row.blockedBy[index]}）`).join('、')}
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="no996-tc__section" data-task-deliverables="">
        <h3><FileCheck2 size={14} aria-hidden="true" /> 真实交付物 <span className="no996-tc__count">{row.deliverables.length}</span></h3>
        {row.deliverables.length > 0 ? (
          <div className="no996-tc__deliveryList">
            {row.deliverables.map((item) => (
              <DeliverableItem key={item.id} item={item} onOpenDelivery={onOpenDelivery} />
            ))}
          </div>
        ) : (
          <p className="no996-tc__muted">暂无真实交付记录。</p>
        )}
      </section>

      <section className="no996-tc__section" data-task-review="">
        <h3><Clock size={14} aria-hidden="true" /> 审阅状态</h3>
        {row.review ? (
          <div className="no996-tc__review">
            <Chip tone={row.review.state === 'approved' ? 'ok' : row.review.state === 'rejected' ? 'danger' : 'warn'}>
              {row.review.state === 'approved' ? '审阅已通过' : row.review.state === 'rejected' ? '审阅已退回' : '待审阅'}
            </Chip>
            {row.review.round !== undefined ? <span className="no996-tc__muted">第 {row.review.round} 轮</span> : null}
            {row.review.reasons.length > 0 ? (
              <ul className="no996-tc__reasons">
                {row.review.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
              </ul>
            ) : null}
            <p className="no996-tc__muted">
              {row.review.state === 'pending'
                ? '此处只读展示真实待审状态；通过或退回请在来源会话或协作台账对应流程中完成，本页不提供审批按钮。'
                : '审阅结论来自真实协作台账；需要变更时请在来源会话继续处理。'}
            </p>
          </div>
        ) : (
          <p className="no996-tc__muted">暂无审阅记录。</p>
        )}
      </section>
    </aside>
  )
}

export function TaskCenterView({
  data,
  filters,
  selectedKey,
  loading,
  error,
  rootSessionId,
  projectionEnabled,
  onFiltersChange,
  onSelectTask,
  onRefresh,
  onOpenWorkbench,
  onOpenSession,
  onOpenDelivery,
  onAdvancedDispatch,
  onClearFilters,
}: TaskCenterViewProps) {
  const rows = filterTaskCenterRows(data.rows, filters)
  // An explicit selection (including an exact request still waiting for its
  // row) must never fall back to an unrelated first row.
  const selected = selectedKey
    ? (rows.find((row) => row.key === selectedKey) ?? null)
    : (rows[0] ?? null)
  const hasFilters = filters.query.trim().length > 0 || filters.status !== 'all'
    || filters.departmentId !== 'all' || filters.assignee !== 'all' || filters.pageId !== 'all'
  const assigneeOptions = [
    { value: 'all', label: '全部负责人' },
    ...data.assigneeOptions,
  ]
  const state = error ? 'error' : loading && data.rows.length === 0 ? 'loading' : 'ready'
  const summary = data.summary

  return (
    <PageShell
      fill
      className="no996-tc"
      data-no996-task-center=""
      data-no996-task-state={state}
      data-task-root-session={rootSessionId}
      aria-label="不加班 · 任务中心"
    >
      <PageHeader
        title="任务中心"
        titleId="no996-task-center-title"
        data={{ 'data-task-center-header': '' }}
        actions={(
          <div className="no996-tc__headerActions">
            <Button variant="secondary" size="sm" icon={<HomeIcon size={13} />} data-task-open-home="" onClick={onOpenWorkbench}>
              回总控台
            </Button>
            <Button variant="secondary" size="sm" icon={<Send size={13} />} data-task-advanced-dispatch="" onClick={onAdvancedDispatch}>
              高级派工…
            </Button>
            <Button variant="secondary" size="sm" icon={<RefreshCw size={13} />} data-task-refresh="" loading={loading} onClick={onRefresh}>
              刷新
            </Button>
          </div>
        )}
      />

      <PageBody className="no996-tc__body" data-task-center-body="">
        {error ? (
          <div className="no996-tc__alert" role="alert" data-task-error="">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={onRefresh}>重试</Button>
          </div>
        ) : null}

        <div className="no996-tc__intro">
          <p className="no996-tc__lead">
            汇总当前空间官方团队任务与真实交付记录，只读查看，不新建任务库或调度器。布置新任务请使用总控台底部唯一官方输入框。
          </p>
          {rootSessionId ? (
            <span className="no996-tc__rootMeta" data-task-root-meta="">
              当前主会话 <code>#{rootSessionId.slice(-6)}</code>
              {projectionEnabled ? ' · 团队投影已开启' : ' · 团队投影未开启'}
            </span>
          ) : (
            <span className="no996-tc__rootMeta" data-task-root-meta="">尚未绑定主会话；仍可查看已有真实交付记录。</span>
          )}
        </div>

        <StatsStrip
          items={[
            { key: 'total', value: summary.total, label: '全部任务', hint: `${data.rows.length} 条真实记录`, data: { 'data-task-stat': 'total' } },
            { key: 'blocked', value: summary.blocked, label: '阻塞', hint: '需要处理', data: { 'data-task-stat': 'blocked' } },
            { key: 'review', value: summary.review, label: '待审阅', hint: '等待拍板', data: { 'data-task-stat': 'review' } },
            { key: 'running', value: summary.in_progress, label: '执行中', hint: `待处理 ${summary.pending}`, data: { 'data-task-stat': 'in_progress' } },
            { key: 'completed', value: summary.completed, label: '已完成', hint: '真实交付/完成', data: { 'data-task-stat': 'completed' } },
          ]}
        />

        <div className="no996-tc__filters" role="search" aria-label="任务筛选">
          <SearchField
            value={filters.query}
            onChange={(query) => onFiltersChange({ query })}
            placeholder="搜索标题、任务 ID、负责人、部门或交付物"
            ariaLabel="搜索任务"
            inputData={{ 'data-task-search': '' }}
            allowClear
            fullWidth
            className="no996-tc__search"
          />
          <Select
            value={filters.status}
            onChange={(value) => onFiltersChange({ status: value as TaskStatusFilter })}
            options={TASK_STATUS_OPTIONS}
            ariaLabel="按状态筛选任务"
            triggerData={{ 'data-task-filter-status': '' }}
          />
          <Select
            value={filters.departmentId}
            onChange={(departmentId) => onFiltersChange({ departmentId })}
            options={TASK_DEPARTMENT_OPTIONS}
            ariaLabel="按部门筛选任务"
            triggerData={{ 'data-task-filter-department': '' }}
          />
          <Select
            value={filters.assignee}
            onChange={(assignee) => onFiltersChange({ assignee })}
            options={assigneeOptions}
            ariaLabel="按负责人筛选任务"
            triggerData={{ 'data-task-filter-assignee': '' }}
          />
          {filters.pageId !== 'all' ? (
            <span className="no996-tc__scopeFilter" data-task-filter-page={filters.pageId}>
              <Chip tone="accent">仅本页交付 · {STUDIO_DELIVERY_PAGE_LABELS[filters.pageId] ?? filters.pageId}</Chip>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onFiltersChange({ pageId: 'all' })}
                data-task-clear-page-filter=""
              >
                看全部页面
              </Button>
            </span>
          ) : null}
        </div>

        {state === 'loading' ? (
          <div className="no996-tc__loading" data-task-loading="">
            <SkeletonRows rows={4} label="正在读取官方任务与真实交付…" />
          </div>
        ) : data.rows.length === 0 ? (
          <div className="no996-tc__empty" data-task-empty="source">
            <EmptyState
              icon={<Inbox size={20} />}
              title="暂无任务"
              hint="在总控台底部输入框布置任务后，官方团队任务与真实交付记录会汇总到这里；本页不会预填示例任务。"
              action={<Button variant="primary" size="sm" onClick={onOpenWorkbench}>去总控台布置任务</Button>}
            />
          </div>
        ) : (
          <div className="no996-tc__layout">
            <section className="no996-tc__listCard" aria-label="任务列表" data-task-list="">
              <div className="no996-tc__listHead">
                <strong><ListTodo size={14} aria-hidden="true" /> 任务清单</strong>
                <span className="no996-tc__muted">{rows.length} / {data.rows.length} 条</span>
              </div>
              {rows.length === 0 ? (
                <EmptyState
                  compact
                  icon={<SearchX size={18} />}
                  title="没有匹配的任务"
                  hint="调整搜索关键字或筛选条件后再试。"
                  action={<Button variant="secondary" size="sm" data-task-clear-filters="" onClick={onClearFilters}>清除筛选</Button>}
                />
              ) : (
                <div className="no996-tc__rows">
                  {rows.map((row) => {
                    const active = selected?.key === row.key
                    return (
                      <Pressable
                        key={row.key}
                        className={`no996-tc__row${active ? ' is-selected' : ''}`}
                        aria-pressed={active}
                        data-task-row={row.key}
                        data-task-id={row.taskId}
                        data-task-status={row.status}
                        onClick={() => onSelectTask(row.key)}
                      >
                        <span className="no996-tc__rowTop">
                          <span className="no996-tc__rowTitle">{row.title}</span>
                          <Chip tone={STATUS_TONE[row.status]}>{row.statusLabel}</Chip>
                        </span>
                        <span className="no996-tc__rowMeta">
                          <span>{row.ownerDisplay}</span>
                          <span>{row.departmentName || '—'}</span>
                          <span>{row.sourceLabel}</span>
                          {row.revision !== undefined ? <span>v{row.revision}</span> : null}
                          {row.deliverables.length > 0 ? <span>交付 {row.deliverables.length}</span> : null}
                        </span>
                        {row.blockedReason ? <span className="no996-tc__rowBlocked">{row.blockedReason}</span> : null}
                      </Pressable>
                    )
                  })}
                </div>
              )}
              {hasFilters && rows.length > 0 ? (
                <div className="no996-tc__listFoot">
                  <Button variant="secondary" size="sm" data-task-clear-filters="" onClick={onClearFilters}>清除筛选</Button>
                </div>
              ) : null}
            </section>

            {selected ? (
              <TaskDetail row={selected} onOpenSession={onOpenSession} onOpenDelivery={onOpenDelivery} />
            ) : (
              <aside className="no996-tc__detail no996-tc__detail--empty" data-task-detail-empty="">
                <EmptyState compact icon={<CheckCircle2 size={18} />} title="选择左侧任务查看详情" hint="依赖、来源会话、真实交付物与审阅状态会显示在这里。" />
              </aside>
            )}
          </div>
        )}
      </PageBody>
    </PageShell>
  )
}
