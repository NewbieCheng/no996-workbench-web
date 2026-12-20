/**
 * Overview-first 记忆 presentation components.
 *
 * The first screen only shows: the small brain mark + title, real overview
 * numbers derived from the Host snapshot, the five category/update rows, and
 * one primary action. Existing search/detail/proposal/history/engine views
 * stay in secondary screens; data roots and engine explanations live in the
 * settings screen instead of the landing screen.
 */
import type { ReactNode } from 'react'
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

function BrainIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.5 4.2a3.2 3.2 0 0 0-5 2.5 3 3 0 0 0-1 5.7A3.1 3.1 0 0 0 5.4 18a3 3 0 0 0 5.7-1.2V6.2a2 2 0 0 0-1.6-2Z" />
      <path d="M14.5 4.2a3.2 3.2 0 0 1 5 2.5 3 3 0 0 1 1 5.7A3.1 3.1 0 0 1 18.6 18a3 3 0 0 1-5.7-1.2V6.2a2 2 0 0 1 1.6-2Z" />
      <path d="M7.5 9.5h2.2M7 13.2h2.6M14.3 9.5h2.2M14.4 13.2H17" />
    </svg>
  )
}

function PlusIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function ArrowIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 5.5 6.5 6.5L9 18.5" />
    </svg>
  )
}

function BackIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 5.5 8 12l7 6.5" />
    </svg>
  )
}

function ProfileIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="17" rx="3" />
      <circle cx="12" cy="9.5" r="2.4" />
      <path d="M8 17c.7-1.5 2.1-2.3 4-2.3s3.3.8 4 2.3" />
    </svg>
  )
}

function PreferenceIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h8M16 17h4" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="14" cy="17" r="2" />
    </svg>
  )
}

function BusinessIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H11l1.8 2H17.5A2.5 2.5 0 0 1 20 9.5v7A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-9Z" />
      <path d="M8 12.5h8M8 15.5h5" />
    </svg>
  )
}

function ExperienceIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5 14.6 8l5 .8-3.6 3.5.9 5-4.9-2.6-4.9 2.6.9-5L4.4 8.8l5-.8L12 3.5Z" />
      <path d="M8.5 20.5h7" />
    </svg>
  )
}

function UpdatesIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.7" />
      <path d="M4.5 4.5v4.2h4.2" />
      <path d="M12 8v4.4l3 1.7" />
    </svg>
  )
}

function categoryIcon(key: MemoryCategoryKey): ReactNode {
  if (key === 'profile') return <ProfileIcon />
  if (key === 'preference') return <PreferenceIcon />
  if (key === 'business') return <BusinessIcon />
  if (key === 'experience') return <ExperienceIcon />
  return <UpdatesIcon />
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
      <header className="nwm-ov-head">
        <div className="nwm-ov-title">
          <span className="nwm-ov-mark" aria-hidden="true">
            <BrainIcon />
          </span>
          <div>
            <h1>记忆</h1>
            <p>AI 学到的偏好、事实与经验</p>
          </div>
        </div>
        {canCreate ? (
          <button
            type="button"
            className="nwm-btn nwm-btn--primary nwm-ov-primary"
            data-nwm-action="new-memory"
            onClick={onStartCreate}
          >
            <PlusIcon /> {entryCount === 0 ? '新建第一条记忆' : '新建记忆'}
          </button>
        ) : null}
      </header>

      {refreshError ? (
        <div className="nwm-notice nwm-notice--error" role="alert" data-nwm-overview-error="">
          <span>刷新失败：{refreshError}</span>
          {onRetry ? (
            <button type="button" className="nwm-link" onClick={onRetry}>
              重试
            </button>
          ) : null}
        </div>
      ) : null}
      {notice ? (
        <div className="nwm-notice" role="status" data-nwm-overview-notice="">
          <span>{notice}</span>
        </div>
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

        <button
          type="button"
          className="nwm-ov-stat"
          data-nwm-stat="pending"
          onClick={onOpenPending}
          disabled={model.pending === null}
          aria-label={model.pending === null ? '待确认记忆暂不可用' : `待确认记忆 ${model.pending} 条，查看提案`}
        >
          <span className="nwm-ov-stat__value" data-nwm-stat-value="pending">{model.pending === null ? '—' : model.pending}</span>
          <span className="nwm-ov-stat__label">待确认记忆</span>
          <span className="nwm-ov-stat__hint">接受后才写入正式库</span>
        </button>
      </div>

      {emptyLibrary ? (
        <p className="nwm-ov-empty-hint" role="status" data-nwm-overview-empty="">
          当前还没有正式记忆。可以点击「新建第一条记忆」，或在对话中产生的提案会先进入「待确认记忆」。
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
                  <span className="nwm-ov-row__count">{count === null ? '—' : count}</span>
                  <ArrowIcon />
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
              <UpdatesIcon />
            </span>
            <span className="nwm-ov-row__copy">
              <span className="nwm-ov-row__name">记忆更新记录</span>
              <span className="nwm-ov-row__desc">修改时间、历史版本与学习来源</span>
            </span>
            <span className="nwm-ov-row__meta">
              <span className="nwm-ov-row__count">{updatesCount === null ? '—' : updatesCount}</span>
              <ArrowIcon />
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
    <header className="nwm-sub-head" data-nwm-secondary-head="">
      <div className="nwm-sub-head__left">
        <button
          type="button"
          className="nwm-btn nwm-btn--ghost nwm-sub-back"
          onClick={onBack}
          data-nwm-secondary-back=""
          aria-label="返回记忆概览"
        >
          <BackIcon /> 返回概览
        </button>
        <div className="nwm-sub-head__copy">
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
      {actions ? <div className="nwm-sub-head__actions">{actions}</div> : null}
    </header>
  )
}

export function MemoryLoadingView() {
  return (
    <section className="nwm-overview" data-nwm-overview-loading="">
      <header className="nwm-ov-head">
        <div className="nwm-ov-title">
          <span className="nwm-ov-mark" aria-hidden="true">
            <BrainIcon />
          </span>
          <div>
            <h1>记忆</h1>
          </div>
        </div>
      </header>
      <div className="nwm-ov-state" role="status" aria-live="polite">
        <span className="nwm-spinner" aria-hidden="true" />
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
      <header className="nwm-ov-head">
        <div className="nwm-ov-title">
          <span className="nwm-ov-mark" aria-hidden="true">
            <BrainIcon />
          </span>
          <div>
            <h1>记忆</h1>
          </div>
        </div>
      </header>
      <div className="nwm-ov-state" role="alert">
        <p className="nwm-ov-state__title">{title}</p>
        <p className="nwm-ov-state__text">{message}</p>
        <button type="button" className="nwm-btn nwm-btn--primary" onClick={onRetry} data-nwm-overview-retry="">
          重试
        </button>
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
      <header className="nwm-ov-head">
        <div className="nwm-ov-title">
          <span className="nwm-ov-mark" aria-hidden="true">
            <BrainIcon />
          </span>
          <div>
            <h1>记忆</h1>
            <p>AI 学到的偏好、事实与经验</p>
          </div>
        </div>
      </header>
      <div className="nwm-ov-state">
        <p className="nwm-ov-state__title">记忆尚未连接</p>
        <p className="nwm-ov-state__text">
          {locked
            ? '数据根由当前空间的 Host 配置或环境变量指定，但仍未连接。可以先查看来源与校验结果。'
            : '选择当前空间的记忆数据根后，MyBrain 正式库与自动记忆才能开始工作。保存前不会复制或删除已有数据。'}
        </p>
        <button
          type="button"
          className="nwm-btn nwm-btn--primary"
          data-nwm-action="setup-root"
          onClick={onOpenSetup}
        >
          {locked ? '查看数据根说明' : '设置记忆位置'}
        </button>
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
            <button type="button" className="nwm-btn nwm-btn--ghost" onClick={onOpenTraces} data-nwm-updates-open-traces="">
              召回与自动记忆
            </button>
            <button type="button" className="nwm-btn nwm-btn--ghost" onClick={onOpenSettings} data-nwm-updates-open-settings="">
              数据根与设置
            </button>
          </>
        }
      />

      <div className="nwm-panel">
        <div className="nwm-panel__head">
          <div>
            <h2>最近修改的正式记忆</h2>
            <p>来自 MyBrain 快照的正式版本时间，按更新时间倒序。</p>
          </div>
          {onRetry ? (
            <button type="button" className="nwm-btn nwm-btn--ghost nwm-btn--sm" onClick={onRetry}>
              刷新
            </button>
          ) : null}
        </div>
        {recent.length === 0 ? (
          <p className="nwm-muted" data-nwm-updates-recent-empty="">还没有正式记忆条目。</p>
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

      <div className="nwm-panel">
        <div className="nwm-panel__head">
          <div>
            <h2>操作记录</h2>
            <p>来自 MyBrain 活动记录的真实写入、审核与设置变更，不包含召回审计。</p>
          </div>
        </div>
        {!updates.available ? (
          <div className="nwm-notice" role="status" data-nwm-updates-unavailable="">
            当前快照未返回操作记录，无法确认写入历史；上方仅展示正式记忆的最近修改时间。
          </div>
        ) : updates.items.length === 0 ? (
          <p className="nwm-muted" data-nwm-updates-empty="">尚无正式写入或审核记录。</p>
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

      <div className="nwm-notice nwm-updates-note" role="note">
        <span>
          版本历史与依据在记忆详情中查看；每轮检索/携带证据在「召回与自动记忆」中查看。召回 traces 只作审计，不是对正式记忆的修改。
        </span>
        <button type="button" className="nwm-link" onClick={onOpenTraces}>
          查看召回与自动记忆
        </button>
      </div>
    </section>
  )
}

/** Used by secondary headers when showing which category filter is active. */
export function memoryFilterSummary(filter: 'all' | 'case' | MemoryCategoryKey): string {
  return memoryCategoryLabel(filter)
}
