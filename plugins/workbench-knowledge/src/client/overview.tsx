/**
 * Overview-first 知识库 presentation components.
 *
 * First screen: book mark + title, 「添加资料」「搜索资料」 primary actions,
 * three real overview numbers (full docs from /meta, projects, 近 7 天更新
 * with its time range), five common category rows mapped to the existing
 * library/projects/recent views, and a collapsed 更多入口 for 总控台/技能库.
 * It deliberately does not show data roots, watcher mechanics or directory
 * management instructions on the landing screen.
 */
import type { ReactNode } from 'react'
import {
  KNOWLEDGE_ENTRIES,
  knowledgeCategoryLabel,
  type KnowledgeCategory,
  type KnowledgeOverviewModel,
} from './overview-model'

function BookIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M9 7.5h6.5M9 11h4.5" />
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

function SearchIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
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

function AllDocsIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 4.5h9l3.5 3.5v11.5H7V4.5Z" />
      <path d="M16 4.5V8h3.5M4 8v12h2" />
      <path d="M10 12h6.5M10 15.5h4.5" />
    </svg>
  )
}

function CorpusIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5 19.5 6v6.2c0 4-3 6.8-7.5 8.3-4.5-1.5-7.5-4.3-7.5-8.3V6L12 3.5Z" />
      <path d="m8.8 12 2.2 2.2 4.2-4.4" />
    </svg>
  )
}

function StylesIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 18.5 8 10l7.5-5.5 3.5 3.5L13.5 15 5 18.5Z" />
      <path d="m10.5 7.5 3.5 3.5M13.5 15H20" />
    </svg>
  )
}

function ProjectsIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H11l1.8 2H17.5A2.5 2.5 0 0 1 20 9.5v7A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-9Z" />
      <path d="M8 12.5h8M8 15.5h5" />
    </svg>
  )
}

function RecentIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.7" />
      <path d="M4.5 4.5v4.2h4.2" />
      <path d="M12 8v4.4l3 1.7" />
    </svg>
  )
}

function entryIcon(key: KnowledgeCategory): ReactNode {
  if (key === 'all') return <AllDocsIcon />
  if (key === 'corpus') return <CorpusIcon />
  if (key === 'styles') return <StylesIcon />
  if (key === 'projects') return <ProjectsIcon />
  return <RecentIcon />
}

function formatCount(value: number | null, pending = false): string {
  if (value !== null) return String(value)
  return pending ? '…' : '—'
}

export function KnowledgeOverview({
  model,
  banner,
  empty = false,
  readOnly = false,
  offline = false,
  onAddMaterial,
  onSearch,
  onOpenEntry,
  onOpenHome,
  onOpenSkills,
}: {
  model: KnowledgeOverviewModel
  banner?: ReactNode
  empty?: boolean
  readOnly?: boolean
  offline?: boolean
  onAddMaterial: () => void
  onSearch: () => void
  onOpenEntry: (key: KnowledgeCategory) => void
  onOpenHome: () => void
  onOpenSkills: () => void
}) {
  const addDisabled = readOnly || offline
  const addHint = readOnly ? '当前知识库为只读模式，不能添加资料' : offline ? '知识库根目录离线，恢复后才能添加资料' : '新建一份资料文档'
  const recentPending = model.recent.pending
  const recentTop = model.categoryCounts.recent
  const recentValue = formatCount(recentTop, recentPending)
  const recentHint = model.recent.available
    ? `近 ${model.recent.windowDays} 天 · 基于保留的 ${model.recent.trackedCount ?? 0} 条变更记录`
    : recentPending
      ? '正在读取变更记录…'
      : '变更记录暂不可用'

  return (
    <section className="nkb-overview" data-nkb-overview="" aria-label="知识库概览">
      <header className="nkb-ov-head">
        <div className="nkb-ov-title">
          <span className="nkb-ov-mark" aria-hidden="true">
            <BookIcon />
          </span>
          <div>
            <h1>知识库</h1>
            <p>你的资料，按分类放好</p>
          </div>
        </div>
      </header>

      {banner}

      <div className="nkb-ov-actions" role="group" aria-label="资料操作">
        <button
          type="button"
          className="nkb-btn nkb-btn--primary nkb-ov-action"
          data-nkb-action="add-material"
          onClick={onAddMaterial}
          disabled={addDisabled}
          title={addHint}
        >
          <PlusIcon /> 添加资料
        </button>
        <button
          type="button"
          className="nkb-btn nkb-ov-action"
          data-nkb-action="search-material"
          onClick={onSearch}
        >
          <SearchIcon /> 搜索资料
        </button>
      </div>

      <div className="nkb-ov-stats" data-nkb-ov-stats="" role="group" aria-label="知识库数量概览">
        <button
          type="button"
          className="nkb-ov-stat"
          data-nkb-stat="docs"
          onClick={() => onOpenEntry('all')}
          disabled={model.docsCount === null}
          aria-label={model.docsCount === null ? '全部资料暂不可用' : `全部资料 ${model.docsCount} 份，查看全部资料`}
        >
          <span className="nkb-ov-stat__value" data-nkb-stat-value="docs">{formatCount(model.docsCount)}</span>
          <span className="nkb-ov-stat__label">全部资料</span>
          <span className="nkb-ov-stat__hint">来自知识库全量计数</span>
        </button>
        <button
          type="button"
          className="nkb-ov-stat"
          data-nkb-stat="projects"
          onClick={() => onOpenEntry('projects')}
          disabled={model.projectsCount === null}
          aria-label={model.projectsCount === null ? '业务项目暂不可用' : `业务项目 ${model.projectsCount} 个，查看项目`}
        >
          <span className="nkb-ov-stat__value" data-nkb-stat-value="projects">{formatCount(model.projectsCount)}</span>
          <span className="nkb-ov-stat__label">业务项目</span>
          <span className="nkb-ov-stat__hint">知识库内已创建的项目</span>
        </button>
        <button
          type="button"
          className="nkb-ov-stat"
          data-nkb-stat="recent"
          onClick={() => onOpenEntry('recent')}
          aria-label={`近 ${model.recent.windowDays} 天更新 ${model.recent.available ? model.recent.count ?? 0 : '暂不可用'}，查看最近更新`}
        >
          <span className="nkb-ov-stat__value" data-nkb-stat-value="recent">{recentValue}</span>
          <span className="nkb-ov-stat__label">近 {model.recent.windowDays} 天更新</span>
          <span className="nkb-ov-stat__hint">{recentHint}</span>
        </button>
      </div>

      {empty ? (
        <p className="nkb-ov-empty-hint" role="status" data-nkb-overview-empty="">
          知识库还是空的。点击「添加资料」新建第一份文档，或在本地把 Markdown 放进对应目录，插件会自动索引。
        </p>
      ) : null}

      <ul className="nkb-ov-rows" aria-label="知识库常用分类">
        {KNOWLEDGE_ENTRIES.map((entry) => {
          const isRecent = entry.key === 'recent'
          const count = model.categoryCounts[entry.key]
          const pending = isRecent && recentPending
          const countLabel = formatCount(count, pending)
          const countText = count === null && !pending ? '暂不可用' : `${countLabel}${isRecent && model.recent.available ? `（近 ${model.recent.windowDays} 天）` : ''}`
          return (
            <li key={entry.key}>
              <button
                type="button"
                className="nkb-ov-row"
                data-nkb-entry={entry.key}
                onClick={() => onOpenEntry(entry.key)}
                aria-label={`${entry.label} ${countText}，查看`}
              >
                <span className="nkb-ov-row__icon" aria-hidden="true">
                  {entryIcon(entry.key)}
                </span>
                <span className="nkb-ov-row__copy">
                  <span className="nkb-ov-row__name">{entry.label}</span>
                  <span className="nkb-ov-row__desc">{entry.summary}</span>
                </span>
                <span className="nkb-ov-row__meta">
                  <span className="nkb-ov-row__count">{countLabel}</span>
                  <ArrowIcon />
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <details className="nkb-ov-more" data-nkb-more="">
        <summary>更多入口（总控台 · 技能库）</summary>
        <div className="nkb-ov-more__body">
          <button type="button" className="nkb-btn nkb-btn--sm" onClick={onOpenHome} data-nkb-more-home="">
            总控台
          </button>
          <button type="button" className="nkb-btn nkb-btn--sm" onClick={onOpenSkills} data-nkb-more-skills="">
            技能库{model.skillsCount !== null ? `（${model.skillsCount} 项本地收录）` : ''}
          </button>
          <span className="nkb-ov-more__hint">
            技能库只登记本地 SKILL.md 与版本，不执行脚本、不安装、不启用；文件本身不等于已授权技能。
          </span>
        </div>
      </details>
    </section>
  )
}

export function KnowledgeUnconfiguredView({
  mode,
  onSetup,
}: {
  mode: 'unconfigured' | 'uninitialized'
  onSetup: () => void
}) {
  const initialized = mode === 'uninitialized'
  return (
    <section className="nkb-overview" data-nkb-overview-unconfigured={mode}>
      <header className="nkb-ov-head">
        <div className="nkb-ov-title">
          <span className="nkb-ov-mark" aria-hidden="true">
            <BookIcon />
          </span>
          <div>
            <h1>知识库</h1>
            <p>你的资料，按分类放好</p>
          </div>
        </div>
      </header>
      <div className="nkb-ov-state">
        <p className="nkb-ov-state__title">{initialized ? '知识库尚未初始化' : '知识库尚未连接'}</p>
        <p className="nkb-ov-state__text">
          {initialized
            ? '已选好知识库位置，但目录还没有按 11 大目录框架初始化。继续检查目录并确认后才会创建缺失目录，不改动已有文件。'
            : '选择一个本地的绝对目录作为知识库位置。先只读检查目录并展示影响，确认后才会创建缺失目录；取消不会写入任何文件。'}
        </p>
        <button type="button" className="nkb-btn nkb-btn--primary" data-nkb-action="setup-root" onClick={onSetup}>
          {initialized ? '继续初始化知识库' : '选择知识库位置'}
        </button>
      </div>
    </section>
  )
}

export function KnowledgeSubHeader({
  title,
  subtitle,
  onBack,
  backLabel = '返回',
  backAttr = 'data-nkb-back',
}: {
  title: string
  subtitle?: string
  onBack: () => void
  backLabel?: string
  backAttr?: string
}) {
  return (
    <header className="nkb-sub-head" data-nkb-sub-head="">
      <div className="nkb-sub-head__left">
        <button type="button" className="nkb-btn nkb-btn--sm nkb-sub-back" onClick={onBack} aria-label={backLabel} {...{ [backAttr]: '' }}>
          <BackIcon /> {backLabel}
        </button>
        <div className="nkb-sub-head__copy">
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
    </header>
  )
}

export function KnowledgeLoadingView() {
  return (
    <section className="nkb-overview" data-nkb-overview-loading="">
      <header className="nkb-ov-head">
        <div className="nkb-ov-title">
          <span className="nkb-ov-mark" aria-hidden="true">
            <BookIcon />
          </span>
          <div>
            <h1>知识库</h1>
          </div>
        </div>
      </header>
      <div className="nkb-ov-state" role="status" aria-live="polite">
        <span className="nkb-spinner" aria-hidden="true" />
        <p className="nkb-ov-state__text">正在读取当前空间的知识库状态…</p>
      </div>
    </section>
  )
}

export function KnowledgeErrorView({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <section className="nkb-overview" data-nkb-overview-error-state="">
      <header className="nkb-ov-head">
        <div className="nkb-ov-title">
          <span className="nkb-ov-mark" aria-hidden="true">
            <BookIcon />
          </span>
          <div>
            <h1>知识库</h1>
          </div>
        </div>
      </header>
      <div className="nkb-ov-state" role="alert" data-nkb-load-error="">
        <p className="nkb-ov-state__title">知识库服务暂时不可用</p>
        <p className="nkb-ov-state__text">{message}</p>
        <button type="button" className="nkb-btn nkb-btn--primary" onClick={onRetry} data-nkb-retry="">
          重试连接
        </button>
      </div>
    </section>
  )
}

/** Human label for a knowledge category; used by secondary library banners. */
export function knowledgeFilterLabel(category: KnowledgeCategory): string {
  return knowledgeCategoryLabel(category)
}
