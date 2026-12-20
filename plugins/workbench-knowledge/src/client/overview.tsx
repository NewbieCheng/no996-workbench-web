/**
 * Overview-first 知识库 presentation components.
 *
 * First screen: quiet actions (添加资料 / 搜索资料), three real overview numbers
 * (full docs from /meta, projects, 近 7 天更新 with its time range), five common
 * category rows mapped to the existing library/projects/recent views, and a
 * collapsed 更多入口 for 总控台/技能库. The old big icon header now lives in the
 * panel's compact one-row header; this file only owns the page body.
 */
import type { ReactNode } from 'react'
import {
  Button,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconEditOutlineRegular,
  IconFolderOpenRegular,
  IconGoalOutlineRegular,
  IconLayersOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { SkeletonRows } from '../../../../shared/workbench-ui/client/ui'
import {
  KNOWLEDGE_ENTRIES,
  knowledgeCategoryLabel,
  type KnowledgeCategory,
  type KnowledgeOverviewModel,
} from './overview-model'

const DEFAULT_TOP_DIRS = [
  '00-总控台',
  '01-关于我',
  '02-用户与客户',
  '03-收集箱',
  '04-业务项目',
  '05-学习与情报',
  '06-知识与方法论',
  '07-内容资产',
  '08-AI工具与工作流',
  '09-复盘与成长',
  '10-历史归档',
]

function entryIcon(key: KnowledgeCategory): ReactNode {
  if (key === 'all') return <IconLayersOutlineRegular size={16} />
  if (key === 'corpus') return <IconGoalOutlineRegular size={16} />
  if (key === 'styles') return <IconEditOutlineRegular size={16} />
  if (key === 'projects') return <IconFolderOpenRegular size={16} />
  return <IconRefreshOutlineRegular size={16} />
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
      {banner ? <div className="nkb-banners">{banner}</div> : null}

      <div className="nkb-ov-actions" role="group" aria-label="资料操作">
        <Button
          variant="primary"
          icon={<IconPlusOutlineRegular size={15} />}
          data-nkb-action="add-material"
          onClick={onAddMaterial}
          disabled={addDisabled}
          title={addHint}
        >
          添加资料
        </Button>
        <Button
          variant="outline"
          icon={<IconSearchOutlineRegular size={15} />}
          data-nkb-action="search-material"
          onClick={onSearch}
        >
          搜索资料
        </Button>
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
                  <IconChevronRightOutlineRegular size={15} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <details className="nkb-ov-more" data-nkb-more="">
        <summary>更多入口（总控台 · 技能库）</summary>
        <div className="nkb-ov-more__body">
          <Button variant="ghost" size="sm" onClick={onOpenHome} data-nkb-more-home="">总控台</Button>
          <Button variant="ghost" size="sm" onClick={onOpenSkills} data-nkb-more-skills="">
            技能库{model.skillsCount !== null ? `（${model.skillsCount} 项本地收录）` : ''}
          </Button>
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
  root = '',
  rootLocked = false,
  dirNames,
  onInit,
  onConnect,
  onChangeRoot,
}: {
  mode: 'unconfigured' | 'uninitialized'
  root?: string
  rootLocked?: boolean
  dirNames?: string[]
  onInit: () => void
  onConnect: () => void
  onChangeRoot: () => void
}) {
  const dirs = Array.isArray(dirNames) && dirNames.length > 0 ? dirNames : DEFAULT_TOP_DIRS
  const hasRoot = Boolean(root)
  return (
    <section className="nkb-guide" data-nkb-overview-unconfigured={mode} aria-label="开始使用知识库">
      <div className="nkb-guide__panel">
        <header className="nkb-guide__head">
          <h2 className="nkb-guide__title">开始使用知识库</h2>
          <p className="nkb-guide__lead">整理 Markdown 资料。初始化只补齐缺失目录，不会改动已有文件。</p>
        </header>
        <ol className="nkb-guide__steps">
          <li className="nkb-guide__step">
            <span className="nkb-guide__num" aria-hidden="true">1</span>
            <div className="nkb-guide__step-body">
              <span className="nkb-guide__label">库位置</span>
              <div className="nkb-guide__path-row">
                <span className={`nkb-guide__path ${hasRoot ? '' : 'is-empty'}`} data-nkb-guide-root="">{hasRoot ? root : '尚未选择知识库位置'}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onChangeRoot}
                  disabled={rootLocked}
                  title={rootLocked ? '当前库位置已由工作台启动配置锁定' : undefined}
                >{hasRoot ? '更改' : '选择知识库位置'}</Button>
              </div>
              {rootLocked ? <span className="nkb-guide__hint">当前位置由工作台或环境变量指定，不能在面板内修改。</span> : null}
            </div>
          </li>
          <li className="nkb-guide__step">
            <span className="nkb-guide__num" aria-hidden="true">2</span>
            <div className="nkb-guide__step-body">
              <details className="nkb-guide__dirs" data-nkb-guide-dirs="">
                <summary>将创建 {dirs.length} 个目录</summary>
                <ul>
                  {dirs.map((name) => <li key={name}>{name}</li>)}
                </ul>
              </details>
              <span className="nkb-guide__hint">已存在的目录会保留，只补齐缺少的部分。</span>
            </div>
          </li>
          <li className="nkb-guide__step">
            <span className="nkb-guide__num" aria-hidden="true">3</span>
            <div className="nkb-guide__step-body">
              <div className="nkb-guide__actions">
                <Button variant="primary" data-nkb-action="setup-root" onClick={onInit}>初始化知识库</Button>
                <Button variant="outline" onClick={onConnect}>连接已有知识库</Button>
              </div>
              <span className="nkb-guide__hint">继续前会先只读检查目录并展示影响，确认后才会写入。</span>
            </div>
          </li>
        </ol>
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
      <button type="button" className="wb-back" onClick={onBack} aria-label={backLabel} {...{ [backAttr]: '' }}>
        <IconChevronLeftOutlineRegular size={15} /> {backLabel}
      </button>
      <div className="nkb-sub-head__copy">
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </header>
  )
}

export function KnowledgeLoadingView() {
  return (
    <section className="nkb-overview nkb-loading" data-nkb-overview-loading="">
      <div className="nkb-state-panel" role="status" aria-live="polite">
        <SkeletonRows rows={5} label="正在读取当前空间的知识库状态…" />
        <p className="nkb-state-panel__text">正在读取当前空间的知识库状态…</p>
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
      <div className="nkb-state-panel" role="alert" data-nkb-load-error="">
        <h2 className="nkb-state-panel__title">知识库服务暂时不可用</h2>
        <p className="nkb-state-panel__text">{message}</p>
        <Button variant="primary" onClick={onRetry} data-nkb-retry="">重试连接</Button>
      </div>
    </section>
  )
}

/** Human label for a knowledge category; used by secondary library banners. */
export function knowledgeFilterLabel(category: KnowledgeCategory): string {
  return knowledgeCategoryLabel(category)
}
