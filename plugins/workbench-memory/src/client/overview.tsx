/**
 * Memory overview / state surfaces (UI v3).
 *
 * Everything here renders inside the single PageShell + PageHeader supplied by
 * MemoryPanel. No page writes its own header, narrow frame or footer; the
 * overview uses the shared StatsStrip + NavRow vocabulary and the loading /
 * error / unconfigured states share the same page chrome.
 */
import type { ReactNode } from 'react'
import {
  IconClockOutlineRegular,
  IconDatabaseOutlineRegular,
  IconFolderOpenOutlineRegular,
  IconRefreshOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSparkleRegular,
  IconUserOutlineRegular,
  IconWarningOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  EmptyState,
  NavRow,
  Pressable,
  Skeleton,
  StatsStrip,
  type HeaderTab,
} from '../../../../shared/workbench-ui/client/ui'
import {
  OVERVIEW_CATEGORIES,
  memoryCategoryLabel,
  type MemoryCategoryKey,
  type MemoryOverviewModel,
} from './overview-model'
import type { UiMode } from '../../../../shared/workbench-ui/client/ui-mode'

export type MemoryTab = 'overview' | 'memories' | 'proposals' | 'traces' | 'settings'

/** Top-level tabs shared by the configured main panel (PageHeader consumes this). */
export const MEMORY_TABS: readonly HeaderTab[] = [
  { key: 'overview', label: 'AI 对我的了解', data: { 'data-nwm-tab': 'overview' } },
  { key: 'memories', label: '条目', data: { 'data-nwm-tab': 'memories' } },
  { key: 'proposals', label: '等待我确认', data: { 'data-nwm-tab': 'proposals' } },
  { key: 'traces', label: '自动记忆', data: { 'data-nwm-tab': 'traces' } },
  { key: 'settings', label: '设置', data: { 'data-nwm-tab': 'settings', 'data-nwm-open-settings': '' } },
]

/**
 * Daily tabs in user mode stay compact; developer mode exposes the complete
 * entry manager and settings tab. Pending count is a display counter only.
 */
export function memoryTabsForMode(mode: UiMode, pending?: number | null): HeaderTab[] {
  const pendingCount = typeof pending === 'number' && Number.isFinite(pending) && pending > 0 ? pending : 0
  const proposals: HeaderTab = {
    key: 'proposals',
    label: '等待我确认',
    ...(pendingCount > 0 ? { count: pendingCount } : {}),
    hot: pendingCount > 0,
    data: { 'data-nwm-tab': 'proposals' },
  }
  const overview: HeaderTab = { key: 'overview', label: 'AI 对我的了解', data: { 'data-nwm-tab': 'overview' } }
  const traces: HeaderTab = { key: 'traces', label: '自动记忆', data: { 'data-nwm-tab': 'traces' } }
  if (mode === 'developer') {
    return [
      overview,
      { key: 'memories', label: '条目', data: { 'data-nwm-tab': 'memories' } },
      proposals,
      traces,
      { key: 'settings', label: '设置', data: { 'data-nwm-tab': 'settings', 'data-nwm-open-settings': '' } },
    ]
  }
  return [overview, proposals, traces]
}

/** Ordinary first entry: user mode starts on 自动记忆; developer mode starts on the overview. */
export function memoryDefaultTab(mode: UiMode): MemoryTab {
  return mode === 'developer' ? 'overview' : 'traces'
}

/** The panel's first tab, with any explicit sidebar/session intent taking precedence over the mode default. */
export function memoryInitialTab(mode: UiMode, intentKind?: string | null): MemoryTab {
  if (intentKind === 'pending') return 'proposals'
  if (intentKind === 'provenance') return 'traces'
  if (intentKind === 'setup') return 'settings'
  return memoryDefaultTab(mode)
}

function formatOverviewTime(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return String(iso)
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function categoryIcon(key: MemoryCategoryKey): ReactNode {
  if (key === 'profile') return <IconUserOutlineRegular size={17} />
  if (key === 'preference') return <IconSlidersTwoOutlineRegular size={17} />
  if (key === 'business') return <IconFolderOpenOutlineRegular size={17} />
  if (key === 'experience') return <IconSparkleRegular size={17} />
  return <IconRefreshOutlineRegular size={17} />
}

export function MemoryOverview({
  model,
  mode = 'user',
  canCreate = true,
  onStartCreate,
  onOpenEntries,
  onOpenCases,
  onOpenPending,
  onOpenCategory,
  onOpenUpdates,
}: {
  model: MemoryOverviewModel
  mode?: UiMode
  canCreate?: boolean
  onStartCreate: () => void
  onOpenEntries: () => void
  onOpenCases: () => void
  onOpenPending: () => void
  onOpenCategory: (key: MemoryCategoryKey) => void
  onOpenUpdates: () => void
}) {
  const entryCount = model.entries
  const emptyLibrary = entryCount === 0 && (model.pending === null || model.pending === 0)
  const updatesCount = model.updates.available ? model.updates.items.length : null
  const entriesLabel = model.entries === null ? '—' : model.entries
  const pendingCount = typeof model.pending === 'number' && model.pending > 0 ? model.pending : 0
  const developer = mode === 'developer'
  const statItems = [
    {
      key: 'entries',
      value: model.entries === null ? '—' : model.entries,
      label: '记忆条目',
      hint: model.archived ? `另有 ${model.archived} 条归档` : '生效中的正式记忆',
      onClick: onOpenEntries,
      data: { 'data-nwm-stat': 'entries', 'data-nwm-stat-value': 'entries' },
    },
    {
      key: 'pending',
      value: model.pending === null ? '—' : model.pending,
      label: '待确认',
      hint: '接受后才写入正式库',
      onClick: onOpenPending,
      data: { 'data-nwm-stat': 'pending', 'data-nwm-stat-value': 'pending' },
    },
    ...(model.caseStat.available
      ? [
          {
            key: 'cases',
            value: model.caseStat.count ?? 0,
            label: '优秀案例',
            hint: '明确标记为案例',
            onClick: onOpenCases,
            data: { 'data-nwm-stat': 'cases', 'data-nwm-stat-value': 'cases' },
          },
        ]
      : []),
  ]

  return (
    <section className="nwm-overview" data-nwm-overview="" data-nwm-mode={mode} aria-label="记忆概览">
      {developer ? <StatsStrip items={statItems} /> : null}

      <div className="nwm-ov-head">
        <div>
          <h2 className="nwm-ov-title">AI 已记住 {entriesLabel} 条信息</h2>
          <p>按分类查看和修改记忆，让 AI 了解你的习惯和业务。</p>
        </div>
        <Button variant="secondary" size="sm" data-nwm-stat="entries" onClick={onOpenEntries}>
          全部记忆
        </Button>
      </div>

      {!developer && pendingCount > 0 ? (
        <Pressable className="wb-link nwm-pending-link" data-nwm-stat="pending" onClick={onOpenPending}>
          有 {pendingCount} 条建议等你确认
        </Pressable>
      ) : null}

      {emptyLibrary ? (
        <EmptyState
          compact
          icon={<IconDatabaseOutlineRegular size={18} />}
          title="还没有正式记忆"
          hint="点击「新建第一条记忆」手动写入，或等待对话产生的提案进入「待确认」。"
          action={
            canCreate ? (
              <Button variant="secondary" size="sm" onClick={onStartCreate}>
                新建第一条记忆
              </Button>
            ) : undefined
          }
          data-nwm-overview-empty=""
        />
      ) : null}

      <div className="wb-navlist nwm-ov-rows" role="group" aria-label="记忆分类">
        {OVERVIEW_CATEGORIES.map((category) => {
          const count = model.categoryCounts ? model.categoryCounts[category.key] : null
          return (
            <NavRow
              key={category.key}
              icon={categoryIcon(category.key)}
              title={category.label}
              hint={category.summary}
              count={count === null ? '—' : count}
              onClick={() => onOpenCategory(category.key)}
              data={{ 'data-nwm-category': category.key }}
            />
          )
        })}
        <NavRow
          icon={<IconClockOutlineRegular size={17} />}
          title="记忆更新记录"
          hint={developer ? '修改时间、历史版本与学习来源' : '查看新增、修改和确认记录'}
          count={updatesCount === null ? '—' : updatesCount}
          onClick={onOpenUpdates}
          data={{ 'data-nwm-entry': 'updates' }}
        />
      </div>
    </section>
  )
}

export function MemoryLoadingView({ variant = 'overview' }: { variant?: 'overview' | 'entries' }) {
  if (variant === 'entries') {
    return (
      <section className="nwm-loading nwm-loading--entries" data-nwm-overview-loading="" role="status" aria-live="polite" aria-label="正在读取当前空间的记忆状态…">
        <div className="nwm-skeleton-toolbar" aria-hidden="true">
          <Skeleton width={260} height={36} radius={10} />
          <Skeleton width={140} height={36} radius={10} />
          <Skeleton width={120} height={36} radius={10} />
          <Skeleton width={110} height={36} radius={10} />
        </div>
        <div className="nwm-skeleton-workspace" aria-hidden="true">
          <div className="nwm-skeleton-list">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="nwm-skeleton-row">
                <div className="nwm-skeleton-row__lines">
                  <Skeleton width="58%" height={14} />
                  <Skeleton width="38%" height={12} />
                  <Skeleton width="80%" height={12} />
                </div>
              </div>
            ))}
          </div>
          <div className="nwm-skeleton-detail">
            <Skeleton width="46%" height={24} />
            <div className="nwm-skeleton-detail__meta">
              <Skeleton width={34} height={20} radius={6} />
              <Skeleton width={64} height={20} radius={6} />
              <Skeleton width={78} height={20} radius={6} />
            </div>
            <Skeleton width="100%" height={14} />
            <Skeleton width="92%" height={14} />
            <Skeleton width="70%" height={14} />
          </div>
        </div>
        <p className="nwm-loading__text">正在读取当前空间的记忆状态…</p>
      </section>
    )
  }
  return (
    <section className="nwm-loading" data-nwm-overview-loading="" role="status" aria-live="polite" aria-label="正在读取当前空间的记忆状态…">
      <div className="nwm-skeleton-stats" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div key={index} className="nwm-skeleton-stat">
            <Skeleton width={54} height={30} />
            <Skeleton width={92} height={14} />
            <Skeleton width={132} height={12} />
          </div>
        ))}
      </div>
      <div className="nwm-skeleton-rows" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="nwm-skeleton-row">
            <Skeleton width={38} height={38} radius={10} />
            <div className="nwm-skeleton-row__lines">
              <Skeleton width="28%" height={14} />
              <Skeleton width="56%" height={12} />
            </div>
            <Skeleton width={24} height={14} />
          </div>
        ))}
      </div>
      <p className="nwm-loading__text">正在读取当前空间的记忆状态…</p>
    </section>
  )
}

export function MemoryErrorView({
  title,
  message,
  onRetry,
}: {
  title: string
  message: string
  onRetry: () => void
}) {
  return (
    <section className="nwm-state" data-nwm-overview-error-state="" role="alert">
      <EmptyState
        icon={<IconWarningOutlineRegular size={20} />}
        title={title}
        hint={message}
        action={
          <Button variant="primary" size="md" onClick={onRetry} data-nwm-overview-retry="">
            重试
          </Button>
        }
      />
    </section>
  )
}

export function MemoryUnconfiguredView({
  locked = false,
  onOpenSetup,
}: {
  locked?: boolean
  onOpenSetup: () => void
}) {
  return (
    <section className="nwm-state nwm-guide" data-nwm-overview-unconfigured="">
      <EmptyState
        icon={<IconDatabaseOutlineRegular size={20} />}
        title="记忆尚未连接"
        hint={
          locked
            ? '数据根由当前空间的 Host 配置或环境变量指定，但仍未连接。可以先查看来源与校验结果。'
            : '选择当前空间的记忆数据根后，MyBrain 正式库与自动记忆才能开始工作。保存前不会复制或删除已有数据。'
        }
        action={
          <Button variant="primary" size="md" data-nwm-action="setup-root" onClick={onOpenSetup}>
            {locked ? '查看数据根说明' : '设置记忆位置'}
          </Button>
        }
      />
    </section>
  )
}

export function MemoryUpdatesView({
  model,
  onOpenDocument,
  onOpenTraces,
  onBack,
  onRetry,
}: {
  model: MemoryOverviewModel
  onOpenDocument: (id: string) => void
  onOpenTraces: () => void
  onBack?: () => void
  onRetry?: () => void
}) {
  const updates = model.updates
  const recent = model.recentDocuments
  return (
    <section className="nwm-updates" data-nwm-updates-view="" aria-label="记忆更新记录">
      <div className="nwm-section-head">
        <div>
          <h2 className="nwm-section-title">记忆更新记录</h2>
          <p className="nwm-muted">正式记忆的修改时间、历史版本与学习来源；召回记录不等于修改。</p>
        </div>
        <div className="nwm-section-head__actions">
          {onBack ? (
            <Button variant="secondary" size="sm" onClick={onBack}>
              返回条目列表
            </Button>
          ) : null}
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry} icon={<IconRefreshOutlineRegular size={15} />}>
              刷新
            </Button>
          ) : null}
        </div>
      </div>

      <section className="nwm-subsection">
        <div className="nwm-subsection__head">
          <div>
            <h3>最近修改的正式记忆</h3>
            <p>来自 MyBrain 快照的正式版本时间，按更新时间倒序。</p>
          </div>
        </div>
        {recent.length === 0 ? (
          <div data-nwm-updates-recent-empty="">
            <EmptyState
              compact
              icon={<IconDatabaseOutlineRegular size={20} />}
              title="还没有正式记忆条目"
              hint="新建第一条记忆后会在这里显示最近修改的正式版本。"
            />
          </div>
        ) : (
          <ul className="nwm-update-list" data-nwm-updates-recent="">
            {recent.map((doc) => (
              <li key={doc.id}>
                <Pressable
                  className="nwm-update-row"
                  data-nwm-update-doc={doc.id}
                  onClick={() => onOpenDocument(doc.id)}
                >
                  <span className="nwm-update-row__title">{doc.title}</span>
                  <span className="nwm-update-row__meta">
                    {doc.revision !== null ? `V${doc.revision}` : '—'} · {formatOverviewTime(doc.updatedAt)}
                    {doc.status === 'archived' ? ' · 已归档' : ''}
                  </span>
                </Pressable>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="nwm-subsection">
        <div className="nwm-subsection__head">
          <div>
            <h3>操作记录</h3>
            <p>来自 MyBrain 活动记录的真实写入、审核与设置变更，不包含召回审计。</p>
          </div>
        </div>
        {!updates.available ? (
          <Banner tone="info" role="status" data-nwm-updates-unavailable="">
            当前快照未返回操作记录，无法确认写入历史；上方仅展示正式记忆的最近修改时间。
          </Banner>
        ) : updates.items.length === 0 ? (
          <div data-nwm-updates-empty="">
            <EmptyState
              compact
              icon={<IconRefreshOutlineRegular size={20} />}
              title="尚无正式写入或审核记录"
              hint="写入、接受或拒绝提案后会在这里留下活动记录。"
            />
          </div>
        ) : (
          <ul className="nwm-update-list" data-nwm-updates-activity="">
            {updates.items.map((item) => (
              <li key={item.id} className="nwm-update-item" data-nwm-update-kind={item.kind}>
                <div className="nwm-update-item__head">
                  <span className="nwm-update-item__kind">{item.kindLabel}</span>
                  <span className="nwm-update-item__time">{formatOverviewTime(item.at)}</span>
                </div>
                <p className="nwm-update-item__summary">
                  {item.documentTitle ? `「${item.documentTitle}」 · ` : ''}
                  {item.summary || item.kindLabel}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Banner
        tone="info"
        className="nwm-updates-note"
        action={
          <Pressable className="wb-link" onClick={onOpenTraces} data-nwm-updates-open-traces="">
            查看召回与自动记忆
          </Pressable>
        }
      >
        版本历史与依据在记忆详情中查看；每轮检索/携带证据在「召回与自动记忆」中查看。召回 traces 只作审计，不是对正式记忆的修改。
      </Banner>
    </section>
  )
}

/** Used by secondary headers when showing which category filter is active. */
export function memoryFilterSummary(filter: 'all' | 'case' | MemoryCategoryKey): string {
  return memoryCategoryLabel(filter)
}
