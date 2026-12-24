/**
 * Knowledge overview page body (UI v3).
 *
 * The page shell and the 64px PageHeader live in the panel (`index.tsx`);
 * this file owns the 总控台 body: StatsStrip (全部资料/业务项目/近 7 天更新),
 * NavRow category rows, the collapsed 更多入口, the setup guide and the
 * shared loading/error bodies. All counts are real Host values.
 */
import type { ReactNode } from 'react'
import {
  IconEditOutlineRegular,
  IconFolderOpenRegular,
  IconGoalOutlineRegular,
  IconLayersOutlineRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineRegular,
  IconWarningOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Button,
  EmptyState,
  NavRow,
  Skeleton,
  SkeletonRows,
  StatsStrip,
} from '../../../../shared/workbench-ui/client/ui'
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
  if (key === 'all') return <IconLayersOutlineRegular size={18} />
  if (key === 'corpus') return <IconGoalOutlineRegular size={18} />
  if (key === 'styles') return <IconEditOutlineRegular size={18} />
  if (key === 'projects') return <IconFolderOpenRegular size={18} />
  return <IconRefreshOutlineRegular size={18} />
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
  const recentPending = model.recent.pending
  const recentValue = formatCount(model.categoryCounts.recent, recentPending)
  const recentHint = model.recent.available
    ? `近 ${model.recent.windowDays} 天 · 基于保留的 ${model.recent.trackedCount ?? 0} 条变更记录`
    : recentPending
      ? '正在读取变更记录…'
      : '变更记录暂不可用'
  const actionDisabled = readOnly || offline

  return (
    <section className="nkb-overview" data-nkb-overview="" aria-label="知识库概览">
      {banner ? <div className="nkb-banners">{banner}</div> : null}

      <StatsStrip
        items={[
          {
            key: 'docs',
            value: formatCount(model.docsCount),
            label: '全部资料',
            hint: '来自知识库全量计数',
            ...(model.docsCount !== null ? { onClick: () => onOpenEntry('all') } : {}),
            data: { 'data-nkb-stat': 'docs' },
          },
          {
            key: 'projects',
            value: formatCount(model.projectsCount),
            label: '业务项目',
            hint: '知识库内已创建的项目',
            ...(model.projectsCount !== null ? { onClick: () => onOpenEntry('projects') } : {}),
            data: { 'data-nkb-stat': 'projects' },
          },
          {
            key: 'recent',
            value: recentValue,
            label: `近 ${model.recent.windowDays} 天更新`,
            hint: recentHint,
            onClick: () => onOpenEntry('recent'),
            data: { 'data-nkb-stat': 'recent' },
          },
        ]}
      />

      {empty ? (
        <div className="nkb-overview-empty" data-nkb-overview-empty="" data-nkb-home-empty="">
          <EmptyState
            compact
            icon={<IconLayersOutlineRegular size={18} />}
            title="知识库还是空的"
            hint="目录已就绪，但还没有任何资料。点击「添加资料」新建第一份文档，或在本地把 Markdown 放进对应目录，插件会自动索引。"
            action={(
              <div className="nkb-row">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<IconLayersOutlineRegular size={15} />}
                  onClick={onAddMaterial}
                  disabled={actionDisabled}
                  data-nkb-overview-empty-action=""
                  data-nkb-empty-new-doc=""
                >新建第一份文档</Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenEntry('projects')}
                  data-nkb-empty-new-project=""
                >创建第一个项目</Button>
              </div>
            )}
          />
        </div>
      ) : null}

      <div className="wb-navlist nkb-ov-rows" role="list" aria-label="知识库常用分类">
        {KNOWLEDGE_ENTRIES.map((entry) => {
          const isRecent = entry.key === 'recent'
          const count = model.categoryCounts[entry.key]
          const pending = isRecent && recentPending
          const countLabel = formatCount(count, pending)
          const countText = count === null && !pending ? '暂不可用' : `${countLabel}${isRecent && model.recent.available ? `（近 ${model.recent.windowDays} 天）` : ''}`
          return (
            <NavRow
              key={entry.key}
              icon={entryIcon(entry.key)}
              title={entry.label}
              hint={entry.summary}
              count={countLabel}
              onClick={() => onOpenEntry(entry.key)}
              data={{ 'data-nkb-entry': entry.key, 'aria-label': `${entry.label} ${countText}，查看` }}
              className="nkb-ov-row"
            />
          )
        })}
      </div>

      <details className="nkb-ov-more" data-nkb-more="">
        <summary>更多入口（总控台 · 技能库）</summary>
        <div className="nkb-ov-more__body">
          <Button variant="secondary" size="sm" onClick={onOpenHome} data-nkb-more-home="">总控台</Button>
          <Button variant="secondary" size="sm" onClick={onOpenSkills} data-nkb-more-skills="">
            技能库{model.skillsCount !== null ? `（${model.skillsCount} 项本地收录）` : ''}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<IconSearchOutlineRegular size={14} />}
            onClick={onSearch}
            data-nkb-action="search-material"
          >搜索资料</Button>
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
      <div className="nkb-panel nkb-guide__panel">
        <header className="nkb-guide__head">
          <h2 className="nkb-guide__title">{mode === 'uninitialized' ? '初始化知识库' : '选择知识库位置'}</h2>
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
                  variant="secondary"
                  size="sm"
                  onClick={onChangeRoot}
                  disabled={rootLocked}
                  title={rootLocked ? '当前库位置已由工作台启动配置锁定' : undefined}
                  data-nkb-guide-change-root=""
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
                <Button variant="secondary" onClick={onConnect} data-nkb-connect-root="">连接已有知识库</Button>
              </div>
              <span className="nkb-guide__hint">继续前会先只读检查目录并展示影响，确认后才会写入。</span>
            </div>
          </li>
        </ol>
      </div>
    </section>
  )
}

export function KnowledgeLoadingView() {
  return (
    <div className="nkb-loading" data-nkb-overview-loading="" role="status" aria-live="polite">
      <div className="nkb-loading__stats" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div className="nkb-loading__stat" key={index}>
            <Skeleton width={48} height={30} radius={6} />
            <Skeleton width={96} height={14} radius={4} />
            <Skeleton width="72%" height={11} radius={4} />
          </div>
        ))}
      </div>
      <SkeletonRows rows={5} label="正在读取当前空间的知识库状态…" />
      <p className="nkb-loading__text">正在读取当前空间的知识库状态…</p>
    </div>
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
    <div className="nkb-error" data-nkb-overview-error-state="">
      <div className="nkb-panel nkb-error__panel" role="alert" data-nkb-load-error="">
        <EmptyState
          icon={<IconWarningOutlineRegular size={18} />}
          title="知识库服务暂时不可用"
          hint={message}
          action={<Button variant="primary" onClick={onRetry} data-nkb-retry="">重试连接</Button>}
        />
      </div>
    </div>
  )
}

/** Human label for a knowledge category; used by library category filters. */
export function knowledgeFilterLabel(category: KnowledgeCategory): string {
  return knowledgeCategoryLabel(category)
}
