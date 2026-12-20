import { useCallback, useEffect, useRef, useState } from 'react'
import {
  catalogReadiness,
  getProviderOverview,
  overviewStatus,
  providerStatuses,
  routableModelCount,
  sourceSummaries,
  type ProviderOverview,
  type ProviderSourceSummary,
  type ProviderStatus,
  type ProviderSubscription,
} from '../stage3/providers-api.ts'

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

function useProviderOverview(snapshot?: ProviderOverview | null) {
  const injected = snapshot !== undefined
  const [overview, setOverview] = useState<ProviderOverview | null>(injected ? (snapshot ?? null) : null)
  const [loading, setLoading] = useState(!injected)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const sequence = useRef(0)

  useEffect(() => {
    if (injected) return undefined
    const current = ++sequence.current
    const controller = new AbortController()
    let alive = true
    setLoading(true)
    setError(null)
    void getProviderOverview(controller.signal)
      .then((next) => {
        if (!alive || current !== sequence.current) return
        setOverview(next)
      })
      .catch((loadError) => {
        if (!alive || current !== sequence.current) return
        setOverview(null)
        // Transport errors are already sanitized by the read-only adapter.
        setError(loadError instanceof Error ? loadError.message.slice(0, 160) : '读取官方模型状态失败')
      })
      .finally(() => {
        if (alive && current === sequence.current) setLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [refreshKey, injected])

  const refresh = useCallback(() => {
    if (injected) return
    setRefreshKey((value) => value + 1)
  }, [injected])

  return { overview, loading, error, refresh }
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

function ProviderGlyph({ id }: { id: ProviderSubscription['id'] }) {
  if (id === 'codex-subscription') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-providers-glyph={id}>
        <path d="M10 2.4l1.9 5.7 5.7 1.9-5.7 1.9L10 17.6l-1.9-5.7L2.4 10l5.7-1.9L10 2.4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    )
  }
  if (id === 'opencode-go') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-providers-glyph={id}>
        <path d="M7.2 5.4 2.8 10l4.4 4.6M12.8 5.4 17.2 10l-4.4 4.6M11.2 4.4 8.8 15.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-providers-glyph={id}>
      <path d="M10 3.2c3.6 0 6.3 2.2 6.3 5.6 0 3.8-3.1 7.9-6.3 7.9-3.1 0-6.3-3.9-6.3-7.6 0-3.5 2.5-5.9 6.3-5.9z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6.7 9.5c1.1.7 2.3 1 3.5 1s2.3-.3 3.3-.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function statusText(loading: boolean, error: string | null, overview: ProviderOverview | null): string {
  if (error) return `无法读取官方模型状态：${error}`
  if (!overview) return loading ? '正在读取官方只读接口…' : '尚未读取官方模型状态。'
  const status = overviewStatus(overview)
  if (status === 'error') return '官方只读接口全部失败：无法确认任何供应商状态，未伪造空列表或成功。'
  if (status === 'partial') return '官方只读接口部分失败：失败项单列；未知项不当作未安装、未登录或 0 额度。'
  return loading ? '已读取官方只读状态，正在刷新…' : '已读取官方只读状态；状态只代表官方目录/路由返回值。'
}

function checkChipLabel(check: ProviderStatus['live'], kind: 'live' | 'directory' | 'catalog'): string {
  if (kind === 'live') {
    if (check.state === 'present') return 'live 路由已见'
    if (check.state === 'absent') return '未见 live 路由'
    return 'live 路由未知'
  }
  if (kind === 'directory') {
    if (check.state === 'present') return '目录可见'
    if (check.state === 'absent') return '目录未见'
    return '目录未知'
  }
  if (check.state === 'present') return '目录有模型'
  if (check.state === 'absent') return '目录未列模型'
  return '目录模型未知'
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
        <button
          type="button"
          className="no996-providers__toggle"
          aria-expanded={expanded}
          aria-controls={detailId}
          data-providers-toggle={status.id}
          onClick={onToggle}
        >
          {expanded ? '收起' : '详情'}
        </button>
      </div>

      {expanded ? (
        <div className="no996-providers__detail" id={detailId} data-providers-detail={status.id}>
          <dl className="no996-providers__subFacts">
            <div>
              <dt>实时路由</dt>
              <dd data-providers-fact="live">{status.live.text}</dd>
            </div>
            <div>
              <dt>可配置目录</dt>
              <dd data-providers-fact="directory">{status.directory.text}</dd>
            </div>
            <div>
              <dt>目录模型</dt>
              <dd data-providers-fact="catalog">{status.catalog.text}</dd>
            </div>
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
            <div>
              <dt>默认配置</dt>
              <dd data-providers-fact="default">
                {status.defaultSelected ? '官方默认配置名指向此路由（不代表已连接或可调用）。' : '官方默认配置名未指向此路由。'}
              </dd>
            </div>
            <div>
              <dt>安装/启用</dt>
              <dd data-providers-fact="installed">官方公开只读接口未暴露；请在官方「插件」页核对，本页不判断已安装或未安装。</dd>
            </div>
            <div>
              <dt>配置状态</dt>
              <dd data-providers-fact="configured">官方只读接口未暴露逐供应商配置状态；请在官方设置「模型」中查看与管理。</dd>
            </div>
            <div>
              <dt>凭据</dt>
              <dd data-providers-fact="credential">本面板不读取、不展示凭据；请在官方设置「模型」中管理。</dd>
            </div>
            <div>
              <dt>可用性/调用</dt>
              <dd data-providers-fact="availability">未验证；路由或目录存在不代表调用一定成功，本页不发起模型请求。</dd>
            </div>
            <div>
              <dt>授权/登录</dt>
              <dd data-providers-fact="authorization">官方公开接口未暴露；本面板不判断是否已登录或已授权。</dd>
            </div>
            <div>
              <dt>额度/用量</dt>
              <dd data-providers-fact="quota">官方公开接口未暴露；本面板不查询、不推算额度。</dd>
            </div>
            <div>
              <dt>静态兼容登记</dt>
              <dd data-providers-fact="compatibility">兼容性：用户本机实测默认通过（静态登记），不代表当前已安装、已登录、可用或有额度。</dd>
            </div>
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
                  <button type="button" className="no996-providers__linkBtn" data-providers-open-models="" onClick={openOfficialModels} disabled={loading}>
                    打开官方「模型」
                  </button>
                ) : null}
                {openOfficialPlugins ? (
                  <button type="button" className="no996-providers__linkBtn" data-providers-open-plugins="" onClick={openOfficialPlugins} disabled={loading}>
                    打开官方「插件」页
                  </button>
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
        <button type="button" className="no996-providers__linkBtn" data-providers-retry-source={source.key} onClick={onRetry} disabled={loading}>
          重试
        </button>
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
        <button
          type="button"
          className="no996-providers__refresh"
          data-providers-refresh=""
          onClick={refresh}
          disabled={loading}
          aria-label="刷新官方只读状态"
        >
          {loading ? '读取中…' : '刷新只读状态'}
        </button>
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
                <button type="button" className="no996-providers__linkBtn" data-providers-open-models="" onClick={openOfficialModels} disabled={loading}>
                  打开官方「模型」
                </button>
              ) : null}
              {openOfficialPlugins ? (
                <button type="button" className="no996-providers__linkBtn" data-providers-open-plugins="" onClick={openOfficialPlugins} disabled={loading}>
                  打开官方「插件」页
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="no996-providers__status" role="status" aria-live="polite" data-providers-status-text="">
        {statusText(loading, error, overview)}
      </div>

      {error || allFailed ? (
        <div className="no996-providers__alert" role="alert" data-providers-error="">
          <span>
            {error
              ? `读取官方模型状态失败：${error}`
              : '官方只读接口全部不可用：本页不伪造空列表、未安装、已登录或额度状态。'}
          </span>
          <button type="button" className="no996-providers__linkBtn" data-providers-retry-all="" onClick={refresh} disabled={loading}>
            {loading ? '重试中…' : '重试'}
          </button>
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
