import { useCallback, useEffect, useRef, useState } from 'react'
import {
  catalogReadiness,
  getProviderOverview,
  overviewStatus,
  routableModelCount,
  subscriptionsWithStatus,
  type ProviderOverview,
} from '../stage3/providers-api.ts'

function useProviderOverview() {
  const [overview, setOverview] = useState<ProviderOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const sequence = useRef(0)

  useEffect(() => {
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
        setError(loadError instanceof Error ? loadError.message : '读取官方模型状态失败')
      })
      .finally(() => {
        if (alive && current === sequence.current) setLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [refreshKey])

  const refresh = useCallback(() => {
    setRefreshKey((value) => value + 1)
  }, [])
  return { overview, loading, error, refresh }
}

/** Simple additive section icon; does not shadow official settings icons. */
export function ProvidersIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 1.8l1.6 3.9 3.9 1.6-3.9 1.6L9 12.8 7.4 8.9 3.5 7.3l3.9-1.6z" />
      <path d="M14 11.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" />
    </svg>
  )
}

function statusText(loading: boolean, error: string | null, overview: ProviderOverview | null): string {
  if (loading && !overview) return '正在读取官方模型状态…'
  if (error) return `无法读取官方模型状态：${error}`
  if (!overview) return '正在读取官方模型状态…'
  const status = overviewStatus(overview)
  if (status === 'error') return '官方模型状态读取失败：三个只读接口均不可用。'
  if (status === 'partial') return '官方模型状态部分可用：至少一个只读接口失败，失败项单列，不按空结果推断。'
  return '已读取官方只读状态。默认配置名不等于已授权或已连接。'
}

/**
 * Read-only "模型与订阅" settings section. All configuration and login stay in
 * the official Models / provider pages; this page never sends write RPCs.
 */
export function ProvidersSection(_props: { close?: () => void }) {
  const { overview, loading, error, refresh } = useProviderOverview()
  const status = error || !overview ? (loading ? 'loading' : 'error') : overviewStatus(overview)
  const readiness = overview ? catalogReadiness(overview) : null
  const subscriptions = overview ? subscriptionsWithStatus(overview) : []
  const liveCount = overview?.liveRoutes.length ?? 0
  const routableCount = overview?.groups.length ?? 0
  const modelCount = overview ? routableModelCount(overview) : 0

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
          <span className="no996-providers__eyebrow">不加班 · 只读汇总</span>
          <h2 id="no996-providers-title">模型与订阅</h2>
          <p>这里只读展示官方模型目录/供应商状态与三订阅的静态兼容性登记；配置、登录与授权都在官方设置页完成，不保存账号、密钥、余额或额度。</p>
        </div>
        <button type="button" className="no996-providers__refresh" data-providers-refresh="" onClick={refresh} disabled={loading} aria-label="刷新官方模型状态">
          {loading ? '读取中…' : '刷新只读状态'}
        </button>
      </header>

      <div className="no996-providers__status" role="status" aria-live="polite" data-providers-status-text="">
        {statusText(loading, error, overview)}
      </div>
      {error || (overview && overviewStatus(overview) === 'error') ? (
        <div className="no996-providers__alert" role="alert" data-providers-error="">
          官方只读接口不可用，本页不伪造空列表或已安装/已登录状态。请稍后重试或到官方「模型」分节查看。
        </div>
      ) : null}

      {overview ? (
        <>
          {(['live', 'directory', 'catalog'] as const).filter((key) => !overview.sources[key].ok).map((key) => (
            <div key={key} className="no996-providers__warn" data-providers-source-error={key}>
              {key === 'live' ? 'llm/listProviders' : key === 'directory' ? 'llm/listConfigurableProviders' : 'models/catalog'} 读取失败：{(overview.sources[key] as { error: string }).error}
            </div>
          ))}

          <div className="no996-providers__grid">
            <article className="no996-providers__card" data-providers-official-status="">
              <div className="no996-providers__cardHead">
                <h3>官方模型状态</h3>
                <span className="no996-providers__tag">只读 · 官方 RPC</span>
              </div>
              <dl className="no996-providers__facts">
                <div>
                  <dt>默认配置名</dt>
                  <dd data-providers-default-display="">
                    {overview.defaultSelection ? <code>{overview.defaultSelection.provider} / {overview.defaultSelection.model}</code> : '未返回'}
                  </dd>
                </div>
                <div>
                  <dt>可路由性</dt>
                  <dd data-providers-readiness={readiness?.state ?? 'absent'}>{readiness?.label}</dd>
                </div>
                <div>
                  <dt>官方 live 路由</dt>
                  <dd>{liveCount} 项{overview.sources.live.ok ? '' : '（读取失败）'}</dd>
                </div>
                <div>
                  <dt>官方目录可配置项</dt>
                  <dd>{overview.sources.directory.ok ? `${overview.directory.length} 项（目录项不代表已安装/已授权）` : '读取失败'}</dd>
                </div>
              </dl>
              {overview.liveRoutes.length > 0 ? (
                <div className="no996-providers__listBlock">
                  <h4>live 路由（官方 llm/listProviders）</h4>
                  <div className="no996-providers__chips">
                    {overview.liveRoutes.map((route) => (
                      <span key={route.id} className="no996-providers__chip" data-providers-live-route-id={route.id}>{route.name} <code>{route.id}</code></span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="no996-providers__empty">官方未返回 live 路由；这不等于已登录或可调用。</p>
              )}
              <div className="no996-providers__listBlock">
                <h4>可路由模型（{modelCount} 个 · {routableCount} 组）</h4>
                {overview.groups.length > 0 ? (
                  <ul className="no996-providers__models">
                    {overview.groups.map((group) => (
                      <li key={group.id}>
                        <strong>{group.name} <code>{group.id}</code></strong>
                        <span>{group.models.map((item) => item.name).join('、') || '该组未列出模型'}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="no996-providers__empty">官方目录当前没有可路由模型（空白环境可能如此）。这只说明当前官方目录为空，不代表订阅已安装、已授权或有额度。</p>
                )}
              </div>
              {overview.failures.length > 0 ? (
                <div className="no996-providers__warn" data-providers-catalog-failures="">
                  官方模型目录失败项：{overview.failures.join('；')}
                </div>
              ) : null}
            </article>

            <article className="no996-providers__card" data-providers-subscriptions="">
              <div className="no996-providers__cardHead">
                <h3>三种订阅 · 兼容性登记与只读观测</h3>
                <span className="no996-providers__tag">不登录 · 不查额度</span>
              </div>
              <p className="no996-providers__lead">勾选「兼容性」来自用户本机实测的静态登记，不从下面 RPC 推导，也不代表当前环境已安装、已授权或仍有额度。授权与用量请以官方「模型」分节及供应商原生页面为准。</p>
              <div className="no996-providers__subs">
                {subscriptions.map((subscription) => (
                  <div
                    key={subscription.id}
                    className="no996-providers__sub"
                    data-providers-subscription={subscription.id}
                    data-providers-compat={subscription.compatibility}
                    data-providers-live-route={subscription.liveRoute ? 'true' : 'false'}
                    data-providers-directory-entry={subscription.directoryEntry ? 'true' : 'false'}
                    data-providers-auth-state="not-exposed"
                  >
                    <div className="no996-providers__subTop">
                      <strong>{subscription.label}</strong>
                      <span className="no996-providers__compat">✓ 兼容性：用户本机实测默认通过（静态登记）</span>
                    </div>
                    <div className="no996-providers__package">
                      {subscription.package ? <code>{subscription.package}</code> : <span>包名/版本/路由未核实，以官方安装为准</span>}
                    </div>
                    <dl className="no996-providers__subFacts">
                      <div>
                        <dt>live 路由观测</dt>
                        <dd>{subscription.providerIds.length === 0 ? '未核实 provider id，不判断' : !subscription.liveKnown ? '官方接口读取失败' : subscription.liveRoute ? '当前 live 列表有精确 ID 项（不等于本订阅身份或授权）' : '当前 live 列表未见精确 ID 项'}</dd>
                      </div>
                      <div>
                        <dt>可配置目录观测</dt>
                        <dd>{subscription.providerIds.length === 0 ? '未核实 provider id，不判断' : !subscription.directoryKnown ? '官方接口读取失败' : subscription.directoryEntry ? '目录有精确项（不等于已安装/已登录）' : '目录未见精确项'}</dd>
                      </div>
                      <div>
                        <dt>授权 / 额度</dt>
                        <dd>官方公开接口未暴露；本页不读取密钥、不查询或猜测额度。</dd>
                      </div>
                    </dl>
                    <p className="no996-providers__note">{subscription.routeNote}</p>
                  </div>
                ))}
              </div>
              <p className="no996-providers__guide">原生入口：在官方设置左侧选择「模型」查看/配置供应商与登录；插件安装/启用前往官方「插件」页。模型相关页面与表单仍由官方 DSH 提供，本页不复制第二套配置面。</p>
            </article>
          </div>
        </>
      ) : null}

      <footer className="no996-providers__foot">
        <strong>只读边界</strong>：不在这里登录、不改配置、不保存密钥/账号/额度、不发起模型或生图调用；兼容性勾选是静态登记，不代表真实授权/额度/图片工具可用。真实模型与订阅授权待用户授权补验。
      </footer>
    </section>
  )
}

/** Compact read-only summary for the stage-3 homepage; mounts once, no polling. */
export function ProvidersHomeSummary() {
  const { overview, loading, error, refresh } = useProviderOverview()
  const status = error || !overview ? (loading ? 'loading' : 'error') : overviewStatus(overview)
  const readiness = overview ? catalogReadiness(overview) : null
  return (
    <div
      className="no996-providers-home"
      data-no996-providers-home=""
      data-providers-source="official"
      data-providers-status={status}
      data-providers-default-provider={overview?.defaultSelection?.provider ?? ''}
      data-providers-default-model={overview?.defaultSelection?.model ?? ''}
      data-providers-live-count={overview?.liveRoutes.length ?? 0}
      data-providers-routable-count={overview?.groups.length ?? 0}
      role="status"
      aria-live="polite"
    >
      <div className="no996-providers-home__main">
        <span className="no996-providers-home__label">模型与订阅 · 只读</span>
        {overview ? (
          <>
            <span data-providers-home-default="">
              {overview.defaultSelection ? <>默认配置名 <code>{overview.defaultSelection.provider}/{overview.defaultSelection.model}</code></> : '未返回默认配置名'}
            </span>
            <span className="no996-providers-home__sep" aria-hidden="true">·</span>
            <span data-providers-home-readiness={readiness?.state ?? 'absent'}>{readiness?.label}</span>
            <span className="no996-providers-home__sep" aria-hidden="true">·</span>
            <span>live 路由 {overview.liveRoutes.length} 项 / 可路由模型 {routableModelCount(overview)} 个</span>
          </>
        ) : (
          <span>{loading ? '正在读取官方模型状态…' : `模型状态读取失败：${error ?? '未知错误'}`}</span>
        )}
      </div>
      <div className="no996-providers-home__subs" aria-label="三订阅兼容性静态登记（不代表已安装或已授权）">
        {PROVIDER_SUBSCRIPTIONS_VIEW.map((label) => (
          <span key={label} className="no996-providers-home__sub" title="兼容性：用户本机实测默认通过（静态登记），不代表已安装、已授权或额度可用">✓ {label}</span>
        ))}
      </div>
      <div className="no996-providers-home__actions">
        <span className="no996-providers-home__hint">设置 → 模型与订阅 / 模型</span>
        <button type="button" className="no996-providers-home__refresh" data-providers-home-refresh="" onClick={refresh} disabled={loading} aria-label="刷新首页模型只读状态">
          {loading ? '读取中…' : '刷新'}
        </button>
      </div>
    </div>
  )
}

const PROVIDER_SUBSCRIPTIONS_VIEW = ['Codex 订阅', 'OpenCode Go', '豆包工作'] as const
