import { useState } from 'react'
import { Button, Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import {
  catalogReadiness,
  overviewStatus,
  providerStatuses,
  routableModelCount,
  sourceSummaries,
  type ProviderOverview,
  type ProviderSourceSummary,
  type ProviderStatus,
  type ProviderSubscription,
} from '../stage3/providers-api.ts'
import { ProviderGlyph } from './panels/ProviderGlyph.tsx'
import {
  checkChipLabel,
  providerReadinessFacts,
  providerRouteFacts,
  providerStatusText,
} from './panels/providers-model.ts'
import { useProviderOverview } from './panels/useProviderOverview.ts'

/** Mount metadata for the shell owner: one settings entry, no second provider panel. */
export const PROVIDERS_SECTION_ID = 'no996-providers'
export const PROVIDERS_SECTION_LABEL = '模型接入'
export const PROVIDERS_SECTION_ORDER = 11

export interface ProvidersSectionProps {
  /** Official settings shell leave action; kept optional for isolated embedding. */
  close?: () => void
  /** Optional official navigation callbacks supplied by the shell when available. */
  openOfficialModels?: () => void
  openOfficialPlugins?: () => void
  /** Optional read-only snapshot for isolated rendering; production loads it itself. */
  snapshot?: ProviderOverview | null
  /** Optional initially expanded provider row. */
  initialExpanded?: ProviderSubscription['id'] | null
}

/** Simple additive section icon; does not shadow official settings icons. */
export function ProvidersIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M9 1.8l1.6 3.9 3.9 1.6-3.9 1.6L9 12.8 7.4 8.9 3.5 7.3l3.9-1.6z" />
      <path d="M14 11.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" />
    </svg>
  )
}

function ProviderRow({
  status,
  expanded,
  loading,
  onToggle,
  openOfficialModels,
  openOfficialPlugins,
}: {
  status: ProviderStatus
  expanded: boolean
  loading: boolean
  onToggle: () => void
  openOfficialModels?: () => void
  openOfficialPlugins?: () => void
}) {
  const detailId = `no996-providers-detail-${status.id}`
  return (
    <article
      className={`no996-providers__sub no996-providers__provider${expanded ? ' is-open' : ''}`}
      data-providers-subscription={status.id}
      data-providers-compat={status.compatibility}
      data-providers-live-route={status.live.state === 'present' ? 'true' : 'false'}
      data-providers-directory-entry={status.directory.state === 'present' ? 'true' : 'false'}
      data-providers-live-state={status.live.state}
      data-providers-directory-state={status.directory.state}
      data-providers-catalog-state={status.catalog.state}
      data-providers-catalog-models={status.models.length}
      data-providers-auth-state="not-exposed"
      data-providers-installed-state="not-exposed"
      data-providers-configured-state="not-exposed"
      data-providers-credential-state="not-read"
      data-providers-availability-state="not-verified"
      data-providers-quota-state="not-exposed"
    >
      <div className="no996-providers__providerRow">
        <span className="no996-providers__glyphWrap" aria-hidden="true">
          <ProviderGlyph id={status.id} />
        </span>
        <div className="no996-providers__ident">
          <div className="no996-providers__titleLine">
            <strong>{status.label}</strong>
            {status.package ? <code>{status.package}</code> : <span className="no996-providers__pending">包名/版本待核实</span>}
          </div>
          <span className="no996-providers__headline" data-providers-headline={status.id}>{status.headline}</span>
          <span className="no996-providers__next" data-providers-next={status.id}>{status.nextStep}</span>
        </div>
        <div className="no996-providers__checks" aria-label={`${status.label} 可核实状态`}>
          <span className={`no996-providers__chip no996-providers__chip--${status.live.state}`} data-providers-check="live" data-providers-check-state={status.live.state}>
            {checkChipLabel(status.live, 'live')}
          </span>
          <span className={`no996-providers__chip no996-providers__chip--${status.directory.state}`} data-providers-check="directory" data-providers-check-state={status.directory.state}>
            {checkChipLabel(status.directory, 'directory')}
          </span>
          <span className={`no996-providers__chip no996-providers__chip--${status.catalog.state}`} data-providers-check="catalog" data-providers-check-state={status.catalog.state}>
            {checkChipLabel(status.catalog, 'catalog')}
          </span>
        </div>
        <div className="no996-providers__rowMeta">
          <span className="no996-providers__compat" title="静态登记，不代表已安装、已登录、可用或有额度">兼容性：用户本机实测默认通过（静态登记）</span>
          <span className="no996-providers__unexposed" data-providers-unexposed="">授权/额度：官方公开接口未暴露</span>
        </div>
        <Pressable
          className="no996-providers__toggle"
          aria-expanded={expanded}
          aria-controls={detailId}
          data-providers-toggle={status.id}
          onClick={onToggle}
        >
          {expanded ? '收起' : '详情'}
        </Pressable>
      </div>

      {expanded ? (
        <div className="no996-providers__detail" id={detailId} data-providers-detail={status.id}>
          <dl className="no996-providers__subFacts">
            {providerRouteFacts(status).map((fact) => (
              <div key={fact.key}>
                <dt>{fact.label}</dt>
                <dd data-providers-fact={fact.key}>{fact.text}</dd>
              </div>
            ))}
            <div>
              <dt>目录模型明细</dt>
              <dd data-providers-models={status.id}>
                {status.models.length > 0 ? (
                  <ul className="no996-providers__models">
                    {status.models.map((model) => (
                      <li key={`${model.providerId}:${model.id}`}>
                        <strong>{model.name}</strong>
                        <code>{model.id}</code>
                        {model.badge ? <span className="no996-providers__badge">{model.badge}</span> : null}
                        {model.description ? <span>{model.description}</span> : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span>没有可证实的目录模型；这不等于未安装，也不保证调用成功。</span>
                )}
              </dd>
            </div>
            {providerReadinessFacts(status).map((fact) => (
              <div key={fact.key}>
                <dt>{fact.label}</dt>
                <dd data-providers-fact={fact.key}>{fact.text}</dd>
              </div>
            ))}
          </dl>
          {status.sourceIssues.length > 0 ? (
            <div className="no996-providers__warn" data-providers-provider-errors={status.id}>
              受影响接口：{status.sourceIssues.map((issue) => `${issue.rpc}（${issue.error}）`).join('；')}
            </div>
          ) : null}
          <p className="no996-providers__note">{status.routeNote}</p>
          <div className="no996-providers__official">
            <strong>官方管理动作</strong>
            {openOfficialModels || openOfficialPlugins ? (
              <div className="no996-providers__actions">
                {openOfficialModels ? (
                  <Pressable className="no996-providers__linkBtn" data-providers-open-models="" onClick={openOfficialModels} disabled={loading}>
                    打开官方「模型」
                  </Pressable>
                ) : null}
                {openOfficialPlugins ? (
                  <Pressable className="no996-providers__linkBtn" data-providers-open-plugins="" onClick={openOfficialPlugins} disabled={loading}>
                    打开官方「插件」页
                  </Pressable>
                ) : null}
              </div>
            ) : (
              <span>官方设置 →「模型」管理连接与凭据；官方「插件」页安装或启用插件。</span>
            )}
          </div>
        </div>
      ) : null}
    </article>
  )
}

function SourceRow({ source, loading, onRetry }: { source: ProviderSourceSummary; loading: boolean; onRetry: () => void }) {
  return (
    <li
      className={`no996-providers__source${source.ok ? '' : ' is-error'}`}
      data-providers-source-status={source.key}
      data-providers-source-ok={source.ok ? 'true' : 'false'}
    >
      <code>{source.rpc}</code>
      <span className="no996-providers__sourceText">{source.ok ? source.summary : `读取失败：${source.error ?? '未知错误'}`}</span>
      {!source.ok ? (
        <Pressable className="no996-providers__linkBtn" data-providers-retry-source={source.key} onClick={onRetry} disabled={loading}>
          重试
        </Pressable>
      ) : null}
    </li>
  )
}

/**
 * Unified read-only "模型接入" settings panel. Configuration, login and quota
 * remain in official DSH pages; this component never writes or calls models.
 */
export function ProvidersSection({
  openOfficialModels,
  openOfficialPlugins,
  snapshot,
  initialExpanded = null,
}: ProvidersSectionProps) {
  const { overview, loading, error, refresh } = useProviderOverview(snapshot)
  const [expanded, setExpanded] = useState<ProviderSubscription['id'] | null>(initialExpanded)
  const status = error || !overview ? (loading ? 'loading' : 'error') : overviewStatus(overview)
  const readiness = overview ? catalogReadiness(overview) : null
  const statuses = providerStatuses(overview)
  const sources = sourceSummaries(overview)
  const liveCount = overview?.liveRoutes.length ?? 0
  const routableCount = overview?.groups.length ?? 0
  const modelCount = overview ? routableModelCount(overview) : 0
  const allFailed = status === 'error'

  return (
    <section
      className="no996-providers"
      data-no996-providers-root=""
      data-providers-source="official"
      data-providers-status={status}
      data-providers-default-provider={overview?.defaultSelection?.provider ?? ''}
      data-providers-default-model={overview?.defaultSelection?.model ?? ''}
      data-providers-routable-count={routableCount}
      data-providers-model-count={modelCount}
      data-providers-live-count={liveCount}
      aria-labelledby="no996-providers-title"
    >
      <header className="no996-providers__head">
        <div>
          <span className="no996-providers__eyebrow">不加班 · 设置</span>
          <h2 id="no996-providers-title">模型接入</h2>
          <p>一个面板查看 Codex 订阅、OpenCode Go、豆包工作的官方可证实状态；配置、登录与额度只在官方设置完成，本页不保存密钥、不调用模型。</p>
        </div>
        <Button
          variant="primary"
          className="no996-providers__refresh"
          data-providers-refresh=""
          onClick={refresh}
          disabled={loading}
          aria-label="刷新官方只读状态"
        >
          {loading ? '读取中…' : '刷新只读状态'}
        </Button>
      </header>

      <div className="no996-providers__top">
        <div className="no996-providers__default" data-providers-default="">
          <span className="no996-providers__label">默认用途（官方默认配置名）</span>
          <strong data-providers-default-display="">
            {overview?.defaultSelection ? (
              <code>{overview.defaultSelection.provider} / {overview.defaultSelection.model}</code>
            ) : loading ? (
              '读取中…'
            ) : (
              '官方未返回默认配置名'
            )}
          </strong>
          <span className="no996-providers__muted" data-providers-readiness={readiness?.state ?? 'absent'}>
            {readiness?.label ?? (loading ? '正在确认官方目录可路由性…' : '官方目录状态无法确认。')}
          </span>
          <span className="no996-providers__hint">默认配置名或目录模型不等于已连接、已登录、已授权或可调用。</span>
        </div>
        <div className="no996-providers__manage" data-providers-official-entry="">
          <span className="no996-providers__label">管理连接</span>
          <span>官方设置 →「模型」配置供应商与登录；官方「插件」页安装或启用插件。</span>
          {openOfficialModels || openOfficialPlugins ? (
            <div className="no996-providers__actions">
              {openOfficialModels ? (
                <Pressable className="no996-providers__linkBtn" data-providers-open-models="" onClick={openOfficialModels} disabled={loading}>
                  打开官方「模型」
                </Pressable>
              ) : null}
              {openOfficialPlugins ? (
                <Pressable className="no996-providers__linkBtn" data-providers-open-plugins="" onClick={openOfficialPlugins} disabled={loading}>
                  打开官方「插件」页
                </Pressable>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="no996-providers__status" role="status" aria-live="polite" data-providers-status-text="">
        {providerStatusText(loading, error, overview)}
      </div>

      {error || allFailed ? (
        <div className="no996-providers__alert" role="alert" data-providers-error="">
          <span>
            {error
              ? `读取官方模型状态失败：${error}`
              : '官方只读接口全部不可用：本页不伪造空列表、未安装、已登录或额度状态。'}
          </span>
          <Pressable className="no996-providers__linkBtn" data-providers-retry-all="" onClick={refresh} disabled={loading}>
            {loading ? '重试中…' : '重试'}
          </Pressable>
        </div>
      ) : null}

      <section className="no996-providers__providers" aria-label="模型接入供应商">
        {statuses.map((item) => (
          <ProviderRow
            key={item.id}
            status={item}
            expanded={expanded === item.id}
            loading={loading}
            onToggle={() => setExpanded((current) => (current === item.id ? null : item.id))}
            openOfficialModels={openOfficialModels}
            openOfficialPlugins={openOfficialPlugins}
          />
        ))}
      </section>

      <div className="no996-providers__sources" aria-label="官方只读接口状态">
        <div className="no996-providers__sourcesHead">
          <strong>官方只读接口</strong>
          <span>三个接口独立读取、独立超时；单个失败只影响对应状态。</span>
        </div>
        <ul className="no996-providers__sourceList">
          {sources.map((source) => (
            <SourceRow key={source.key} source={source} loading={loading} onRetry={refresh} />
          ))}
        </ul>
        {overview && overview.failures.length > 0 ? (
          <div className="no996-providers__warn" data-providers-catalog-failures="">
            官方模型目录失败项：{overview.failures.join('；')}
          </div>
        ) : null}
      </div>

      <footer className="no996-providers__foot">
        <strong>只读边界</strong>：不在这里登录、不改配置、不保存密钥或额度，也不发起模型或生图请求。兼容性为静态登记，不代表已安装、已登录或仍有额度；真实授权与额度以官方页面为准。
      </footer>
    </section>
  )
}

/**
 * The homepage summary is retired (settings→模型接入 is the only entry).
 * Kept as a no-op export so Stage3Home still compiles during the handoff
 * until the home owner removes the mount.
 * @deprecated remove the homepage mount.
 */
export function ProvidersHomeSummary(): null {
  return null
}
