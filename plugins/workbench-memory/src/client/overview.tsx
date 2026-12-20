/**
 * Overview-first 记忆 presentation components.
 *
 * The first screen only shows: one quiet header line with the title and the
 * primary action, a single-row numeric strip derived from the Host snapshot,
 * the category/update rows, and a real empty-state hint. Existing
 * search/detail/proposal/history/engine views stay in secondary screens; data
 * roots and engine explanations live in the settings screen instead of the
 * landing screen.
 */
import type { ReactNode } from 'react'
import {
  Button,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconDatabaseOutlineRegular,
  IconFolderOpenOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSparkleRegular,
  IconUserOutlineRegular,
  IconWarningOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, EmptyState, SkeletonRows } from '../../../../shared/workbench-ui/client/ui'
import {
  OVERVIEW_CATEGORIES,
  memoryCategoryLabel,
  type MemoryCategoryKey,
  type MemoryOverviewModel,
} from './overview-model'

function formatOverviewTime(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return String(iso)
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function categoryIcon(key: MemoryCategoryKey): ReactNode {
  if (key === 'profile') return <IconUserOutlineRegular size={16} />
  if (key === 'preference') return <IconSlidersTwoOutlineRegular size={16} />
  if (key === 'business') return <IconFolderOpenOutlineRegular size={16} />
  if (key === 'experience') return <IconSparkleRegular size={16} />
  return <IconRefreshOutlineRegular size={16} />
}

function MemoryPageHeader({
  subtitle,
  actions,
}: {
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <header className="wb-header nwm-page-head" data-nwm-overview-head="">
      <div className="wb-header__row">
        <div className="wb-header__left">
          <h1 className="wb-header__title">记忆</h1>
          {subtitle ? <p className="wb-header__subtitle">{subtitle}</p> : null}
        </div>
        {actions ? <div className="wb-header__actions">{actions}</div> : null}
      </div>
      <div className="wb-header__rule" />
    </header>
  )
}

export function MemoryOverview({
  model,
  canCreate = true,
  onStartCreate,
  onOpenEntries,
  onOpenCases,
  onOpenPending,
  onOpenCategory,
  onOpenUpdates,
  refreshError = null,
  onRetry,
  notice = null,
}: {
  model: MemoryOverviewModel
  canCreate?: boolean
  onStartCreate: () => void
  onOpenEntries: () => void
  onOpenCases: () => void
  onOpenPending: () => void
  onOpenCategory: (key: MemoryCategoryKey) => void
  onOpenUpdates: () => void
  refreshError?: string | null
  onRetry?: () => void
  notice?: string | null
}) {
  const entryCount = model.entries
  const emptyLibrary = entryCount === 0 && (model.pending === null || model.pending === 0)
  const updatesCount = model.updates.available ? model.updates.items.length : null

  return (
    <section className="nwm-overview" data-nwm-overview="" aria-label="记忆概览">
      <MemoryPageHeader
        subtitle="AI 学到的偏好、事实与经验"
        actions={
          canCreate ? (
            <Button
              variant="primary"
              size="md"
              data-nwm-action="new-memory"
              onClick={onStartCreate}
              icon={<IconPlusOutlineRegular size={16} />}
            >
              {entryCount === 0 ? '新建第一条记忆' : '新建记忆'}
            </Button>
          ) : null
        }
      />

      {refreshError ? (
        <Banner
          tone="error"
          role="alert"
          data-nwm-overview-error=""
          action={
            onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                重试
              </Button>
            ) : null
          }
        >
          刷新失败：{refreshError}
        </Banner>
      ) : null}
      {notice ? (
        <Banner tone="info" role="status" data-nwm-overview-notice="">
          {notice}
        </Banner>
      ) : null}

      <div className="nwm-ov-stats" data-nwm-ov-stats="" role="group" aria-label="记忆数量概览">
        <button
          type="button"
          className="nwm-ov-stat"
          data-nwm-stat="entries"
          onClick={onOpenEntries}
          disabled={model.entries === null}
          aria-label={model.entries === null ? '记忆条目暂不可用' : `记忆条目 ${model.entries} 条，查看列表`}
        >
          <span className="nwm-ov-stat__value" data-nwm-stat-value="entries">{model.entries === null ? '—' : model.entries}</span>
          <span className="nwm-ov-stat__label">记忆条目</span>
          <span className="nwm-ov-stat__hint">{model.archived ? `另有 ${model.archived} 条归档` : '生效中的正式记忆'}</span>
        </button>

        <button
          type="button"
          className="nwm-ov-stat"
          data-nwm-stat="pending"
          onClick={onOpenPending}
          disabled={model.pending === null}
          aria-label={model.pending === null ? '待确认记忆暂不可用' : `待确认记忆 ${model.pending} 条，查看提案`}
        >
          <span className="nwm-ov-stat__value" data-nwm-stat-value="pending">{model.pending === null ? '—' : model.pending}</span>
          <span className="nwm-ov-stat__label">待确认</span>
          <span className="nwm-ov-stat__hint">接受后才写入正式库</span>
        </button>

        {model.caseStat.available ? (
          <button
            type="button"
            className="nwm-ov-stat"
            data-nwm-stat="cases"
            onClick={onOpenCases}
            aria-label={`优秀案例 ${model.caseStat.count ?? 0} 条，查看列表`}
          >
            <span className="nwm-ov-stat__value" data-nwm-stat-value="cases">{model.caseStat.count ?? 0}</span>
            <span className="nwm-ov-stat__label">优秀案例</span>
            <span className="nwm-ov-stat__hint">明确标记为案例</span>
          </button>
        ) : null}
      </div>

      {emptyLibrary ? (
        <p className="nwm-ov-empty-hint" role="status" data-nwm-overview-empty="">
          当前还没有正式记忆。可以点击「新建第一条记忆」，或在对话中产生的提案会先进入「待确认」。
        </p>
      ) : null}

      <ul className="nwm-ov-rows" aria-label="记忆分类">
        {OVERVIEW_CATEGORIES.map((category) => {
          const count = model.categoryCounts ? model.categoryCounts[category.key] : null
          return (
            <li key={category.key}>
              <button
                type="button"
                className="nwm-ov-row"
                data-nwm-category={category.key}
                onClick={() => onOpenCategory(category.key)}
                aria-label={`${category.label}${count === null ? '' : ` ${count} 条`}，查看列表`}
              >
                <span className="nwm-ov-row__icon" aria-hidden="true">
                  {categoryIcon(category.key)}
                </span>
                <span className="nwm-ov-row__copy">
                  <span className="nwm-ov-row__name">{category.label}</span>
                  <span className="nwm-ov-row__desc">{category.summary}</span>
                </span>
                <span className="nwm-ov-row__meta">
                  <span className="nwm-ov-row__count wb-count">{count === null ? '—' : count}</span>
                  <IconChevronRightOutlineRegular size={16} className="nwm-ov-row__chevron" />
                </span>
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            className="nwm-ov-row"
            data-nwm-entry="updates"
            onClick={onOpenUpdates}
            aria-label={`记忆更新记录${updatesCount === null ? '' : ` ${updatesCount} 条`}，查看列表`}
          >
            <span className="nwm-ov-row__icon" aria-hidden="true">
              <IconRefreshOutlineRegular size={16} />
            </span>
            <span className="nwm-ov-row__copy">
              <span className="nwm-ov-row__name">记忆更新记录</span>
              <span className="nwm-ov-row__desc">修改时间、历史版本与学习来源</span>
            </span>
            <span className="nwm-ov-row__meta">
              <span className="nwm-ov-row__count wb-count">{updatesCount === null ? '—' : updatesCount}</span>
              <IconChevronRightOutlineRegular size={16} className="nwm-ov-row__chevron" />
            </span>
          </button>
        </li>
      </ul>
    </section>
  )
}

export function MemorySecondaryHeader({
  title,
  subtitle,
  onBack,
  actions,
}: {
  title: string
  subtitle?: string
  onBack: () => void
  actions?: ReactNode
}) {
  return (
    <header className="wb-header nwm-sub-head" data-nwm-secondary-head="">
      <div className="wb-header__row">
        <div className="wb-header__left">
          <button
            type="button"
            className="wb-back nwm-sub-back"
            onClick={onBack}
            data-nwm-secondary-back=""
            aria-label="返回记忆概览"
          >
            <IconChevronLeftOutlineRegular size={16} />
            返回
          </button>
          <h1 className="wb-header__title">{title}</h1>
          {subtitle ? <p className="wb-header__subtitle">{subtitle}</p> : null}
        </div>
        {actions ? <div className="wb-header__actions">{actions}</div> : null}
      </div>
      <div className="wb-header__rule" />
    </header>
  )
}

export function MemoryLoadingView() {
  return (
    <section className="nwm-overview" data-nwm-overview-loading="">
      <MemoryPageHeader />
      <div className="nwm-ov-state" role="status" aria-live="polite">
        <SkeletonRows rows={3} label="正在读取当前空间的记忆状态…" />
        <p className="nwm-ov-state__text">正在读取当前空间的记忆状态…</p>
      </div>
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
    <section className="nwm-overview" data-nwm-overview-error-state="">
      <MemoryPageHeader />
      <div className="nwm-ov-state" role="alert">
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
      </div>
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
    <section className="nwm-overview" data-nwm-overview-unconfigured="">
      <MemoryPageHeader subtitle="AI 学到的偏好、事实与经验" />
      <div className="nwm-ov-state">
        <EmptyState
          icon={<IconDatabaseOutlineRegular size={20} />}
          title="记忆尚未连接"
          hint={
            locked
              ? '数据根由当前空间的 Host 配置或环境变量指定，但仍未连接。可以先查看来源与校验结果。'
              : '选择当前空间的记忆数据根后，MyBrain 正式库与自动记忆才能开始工作。保存前不会复制或删除已有数据。'
          }
          action={
            <Button
              variant="primary"
              size="md"
              data-nwm-action="setup-root"
              onClick={onOpenSetup}
            >
              {locked ? '查看数据根说明' : '设置记忆位置'}
            </Button>
          }
        />
      </div>
    </section>
  )
}

export function MemoryUpdatesView({
  model,
  onBack,
  onOpenDocument,
  onOpenTraces,
  onOpenSettings,
  onRetry,
}: {
  model: MemoryOverviewModel
  onBack: () => void
  onOpenDocument: (id: string) => void
  onOpenTraces: () => void
  onOpenSettings: () => void
  onRetry?: () => void
}) {
  const updates = model.updates
  const recent = model.recentDocuments
  return (
    <section className="nwm-overview nwm-overview--wide" data-nwm-updates-view="" aria-label="记忆更新记录">
      <MemorySecondaryHeader
        title="记忆更新记录"
        subtitle="正式记忆的修改时间、历史版本与学习来源；召回记录不等于修改。"
        onBack={onBack}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={onOpenTraces} data-nwm-updates-open-traces="">
              召回与自动记忆
            </Button>
            <Button variant="outline" size="sm" onClick={onOpenSettings} data-nwm-updates-open-settings="">
              数据根与设置
            </Button>
          </>
        }
      />

      <div className="wb-surface nwm-panel">
        <div className="nwm-panel__head">
          <div>
            <h2>最近修改的正式记忆</h2>
            <p>来自 MyBrain 快照的正式版本时间，按更新时间倒序。</p>
          </div>
          {onRetry ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onRetry}
              icon={<IconRefreshOutlineRegular size={15} />}
            >
              刷新
            </Button>
          ) : null}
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
                <button
                  type="button"
                  className="nwm-update-row"
                  data-nwm-update-doc={doc.id}
                  onClick={() => onOpenDocument(doc.id)}
                >
                  <span className="nwm-update-row__title">{doc.title}</span>
                  <span className="nwm-update-row__meta">
                    {doc.revision !== null ? `V${doc.revision}` : '—'} · {formatOverviewTime(doc.updatedAt)}
                    {doc.status === 'archived' ? ' · 已归档' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="wb-surface nwm-panel">
        <div className="nwm-panel__head">
          <div>
            <h2>操作记录</h2>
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
      </div>

      <Banner
        tone="info"
        className="nwm-updates-note"
        action={
          <button type="button" className="wb-link" onClick={onOpenTraces}>
            查看召回与自动记忆
          </button>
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
