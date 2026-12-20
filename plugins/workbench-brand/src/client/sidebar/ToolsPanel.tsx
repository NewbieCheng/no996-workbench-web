import { useEffect, useState } from 'react'
import { getCapabilityCatalog, getSystemOverview } from './api.ts'
import {
  availabilityLabel,
  capabilityCounts,
  categoryLabel,
  describeDataError,
  formatTimestamp,
  isAbortError,
  triStateLabel,
  type CapabilityCatalogView,
  type SystemOverviewView,
} from './model.ts'

export interface ToolsPanelProps {
  openPlugins: () => boolean | void
  openWorkbench: () => void
}

/**
 * Additive, read-only "工具" panel. Surfaces the existing business capability
 * catalog and system self-description; it never executes tools, calls models,
 * reads credentials, or changes plugin state. Official plugin management is
 * opened through the public layout service.
 */
export function ToolsPanel({ openPlugins, openWorkbench }: ToolsPanelProps) {
  const [catalog, setCatalog] = useState<CapabilityCatalogView | null>(null)
  const [overview, setOverview] = useState<SystemOverviewView | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [overviewError, setOverviewError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [navError, setNavError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let alive = true
    setLoading(true)
    setCatalogError(null)
    setOverviewError(null)
    void Promise.allSettled([
      getCapabilityCatalog(controller.signal),
      getSystemOverview(controller.signal),
    ])
      .then(([catalogResult, overviewResult]) => {
        if (!alive) return
        if (catalogResult.status === 'fulfilled') {
          setCatalog(catalogResult.value)
          setCatalogError(null)
        } else if (!controller.signal.aborted && !isAbortError(catalogResult.reason)) {
          setCatalog(null)
          setCatalogError(describeDataError(catalogResult.reason, '读取能力目录失败'))
        }
        if (overviewResult.status === 'fulfilled') {
          setOverview(overviewResult.value)
          setOverviewError(null)
        } else if (!controller.signal.aborted && !isAbortError(overviewResult.reason)) {
          setOverview(null)
          setOverviewError(describeDataError(overviewResult.reason, '读取系统自述失败'))
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [refreshKey])

  const counts = catalog ? capabilityCounts(catalog) : null
  const stateAttr = loading ? 'loading' : catalog && overview ? 'ready' : catalog || overview ? 'partial' : 'error'
  const statusText = loading
    ? '正在读取能力目录与系统自述…'
    : stateAttr === 'ready' && catalog && overview
      ? `已读取能力目录（${counts?.total ?? 0} 项）与系统自述（${overview.plugins.length} 个插件条目）`
      : stateAttr === 'partial'
        ? '只读数据部分读取失败，下方已分别标注；未成功的部分不会用占位内容代替。'
        : '能力目录与系统自述均读取失败，请重试或前往官方插件管理确认插件状态。'

  const onOpenPlugins = () => {
    setNavError(null)
    try {
      const result = openPlugins()
      if (result === false) setNavError('官方插件管理面板当前不可用（可能已被停用或未注册）。')
    } catch (error) {
      setNavError(describeDataError(error, '无法打开官方插件管理面板'))
    }
  }

  return (
    <section
      className="no996-side-page"
      data-no996-sidebar-panel="tools"
      data-no996-side-state={stateAttr}
      aria-label="不加班 · 工具与能力概览"
      aria-labelledby="no996-side-tools-title"
    >
      <div className="no996-side-inner">
        <header className="no996-side-head">
          <div className="no996-side-headText">
            <span className="no996-side-eyebrow">不加班 AI 工作台 · 只读概览</span>
            <h1 id="no996-side-tools-title" className="no996-side-title">工具</h1>
            <p className="no996-side-lead">
              这里汇总当前空间业务服务公开的能力目录与系统自述，用于判断哪些入口已经接线、哪些仍是预览。
              工具执行、模型调用与权限审批始终由官方 DSH 原生对话承接，本页不发起任何执行，也不代替官方插件管理。
            </p>
          </div>
          <div className="no996-side-actions">
            <button type="button" className="no996-side-btn" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading} data-no996-side-refresh="tools">
              {loading ? '读取中…' : '刷新只读状态'}
            </button>
            <button type="button" className="no996-side-btn" onClick={onOpenPlugins} data-no996-side-action="open-plugins">
              打开官方插件管理
            </button>
            <button type="button" className="no996-side-btn no996-side-btn--primary" onClick={openWorkbench} data-no996-side-action="open-workbench">
              回到首页
            </button>
          </div>
        </header>

        <p className="no996-side-statusLine" role="status" data-no996-side-status="tools">{statusText}</p>

        {navError ? (
          <div className="no996-side-alert" role="alert" data-no996-side-error="navigation">
            <span>{navError}</span>
          </div>
        ) : null}

        <div className="no996-side-grid no996-side-grid--two">
          <section
            className="no996-side-card"
            aria-labelledby="no996-side-capabilities-title"
            data-no996-side-capabilities={catalog ? 'ready' : catalogError ? 'error' : 'loading'}
          >
            <div className="no996-side-cardHead">
              <h2 id="no996-side-capabilities-title" className="no996-side-cardTitle">能力目录</h2>
              <span className="no996-side-tag no996-side-tag--quiet">只读 · capabilities/catalog</span>
            </div>
            {catalogError ? (
              <div className="no996-side-alert" role="alert" data-no996-side-error="capabilities">
                <span>{catalogError}</span>
                <span className="no996-side-alertHint">业务服务路由不可用（业务插件可能已在本空间停用，或能力目录尚未接线）。本页不会猜测工具是否可用。</span>
                <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading} data-no996-side-retry="tools">
                  重试
                </button>
              </div>
            ) : loading && catalog === null ? (
              <p className="no996-side-muted">正在读取能力目录…</p>
            ) : catalog ? (
              <>
                <dl className="no996-side-facts">
                  <div><dt>目录生成时间</dt><dd>{formatTimestamp(catalog.generatedAt) || '未提供'}</dd></div>
                  <div><dt>能力项数量</dt><dd>{catalog.items.length} 项</dd></div>
                  <div><dt>文本 / 图片就绪</dt><dd>{catalog.textReady ? '已就绪' : '未就绪'} / {catalog.imageReady ? '已就绪' : '未就绪'}</dd></div>
                  <div><dt>团队观察就绪</dt><dd>{catalog.teamObservedReady ? '已就绪' : '未就绪'}</dd></div>
                </dl>
                <p className="no996-side-counts" data-no996-side-capability-counts={counts ? `${counts.total}:${counts.ready}:${counts.needsSetup}:${counts.previewOnly}:${counts.other}` : ''}>
                  可用 {counts?.ready ?? 0} · 待配置 {counts?.needsSetup ?? 0} · 仅预览（未接线） {counts?.previewOnly ?? 0} · 未知 {counts?.other ?? 0}
                </p>
                {counts && counts.ready === 0 ? (
                  <p className="no996-side-warn" data-no996-side-capabilities-warning="">
                    当前能力目录没有任何标记为「可用」的项目；「仅预览（未接线）」只表示存在预览/占位声明，不能当作真实可执行能力，也不会由本页执行。
                  </p>
                ) : null}
                {catalog.items.length === 0 ? (
                  <p className="no996-side-emptyText" data-no996-side-capabilities-empty="">能力目录为空（items 为空数组）。</p>
                ) : (
                  <ul className="no996-side-list">
                    {catalog.items.map((item) => {
                      const tone = item.availability === 'ready' ? 'ok' : item.availability === 'needs_setup' ? 'warn' : 'quiet'
                      return (
                        <li
                          key={item.id}
                          className="no996-side-item"
                          data-no996-side-capability={item.id}
                          data-no996-side-availability={item.availability}
                          data-no996-side-category={item.category}
                        >
                          <div className="no996-side-itemHead">
                            <strong>{item.title}</strong>
                            <span className={`no996-side-tag no996-side-tag--${tone}`}>{availabilityLabel(item.availability)}</span>
                          </div>
                          <span className="no996-side-itemMeta">{categoryLabel(item.category)}{item.slotKey ? ` · 输出槽 ${item.slotKey}` : ''}</span>
                          {item.reason ? <p className="no996-side-itemText">{item.reason}</p> : null}
                          <code className="no996-side-code no996-side-code--id">{item.id}</code>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <p className="no996-side-note">能力目录来自业务服务只读聚合；即使某项标记为「可用」，本页也只展示状态，不提供执行按钮。</p>
              </>
            ) : null}
          </section>

          <section
            className="no996-side-card"
            aria-labelledby="no996-side-overview-title"
            data-no996-side-overview={overview ? 'ready' : overviewError ? 'error' : 'loading'}
          >
            <div className="no996-side-cardHead">
              <h2 id="no996-side-overview-title" className="no996-side-cardTitle">系统自述与插件</h2>
              <span className="no996-side-tag no996-side-tag--quiet">只读 · system/overview</span>
            </div>
            {overviewError ? (
              <div className="no996-side-alert" role="alert" data-no996-side-error="overview">
                <span>{overviewError}</span>
                <span className="no996-side-alertHint">业务服务自述路由不可用；本页不会用静态清单冒充实时插件状态。</span>
                <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading} data-no996-side-retry="tools">
                  重试
                </button>
              </div>
            ) : loading && overview === null ? (
              <p className="no996-side-muted">正在读取系统自述…</p>
            ) : overview ? (
              <>
                <dl className="no996-side-facts">
                  <div><dt>产品</dt><dd>{overview.product || '未提供'}</dd></div>
                  <div><dt>架构</dt><dd>{overview.architecture || '未提供'}</dd></div>
                  <div><dt>DSH 版本</dt><dd>{overview.dshVersion ?? '未提供'}</dd></div>
                  <div><dt>Node 版本</dt><dd>{overview.nodeVersion || '未提供'}</dd></div>
                  <div><dt>观察时间</dt><dd>{formatTimestamp(overview.observedAt) || '未提供'}</dd></div>
                  <div><dt>订阅来源</dt><dd>{overview.subscriptionNote || '未提供说明'}</dd></div>
                </dl>
                <p className="no996-side-note no996-side-note--strong">
                  以上为业务服务自述摘要，不等同于官方插件管理页的实时启停或授权状态；真实状态与开关以官方插件管理为准，模型账号与供应商由每个空间的官方设置管理。
                </p>
                <h3 className="no996-side-subTitle">插件条目（{overview.plugins.length}）</h3>
                {overview.plugins.length === 0 ? (
                  <p className="no996-side-emptyText" data-no996-side-plugins-empty="">系统自述没有返回插件条目。</p>
                ) : (
                  <ul className="no996-side-list">
                    {overview.plugins.map((plugin) => (
                      <li key={plugin.id} className="no996-side-item" data-no996-side-plugin={plugin.id} data-no996-side-plugin-enabled={triStateLabel(plugin.enabled, 'true', 'false')}>
                        <div className="no996-side-itemHead">
                          <strong>{plugin.name}</strong>
                          <span className={`no996-side-tag no996-side-tag--${plugin.enabled === true ? 'ok' : plugin.enabled === false ? 'quiet' : 'warn'}`}>
                            {triStateLabel(plugin.enabled, '自述已启用', '自述已停用')}
                          </span>
                        </div>
                        <span className="no996-side-itemMeta">
                          {plugin.kind} · {plugin.version ?? '版本未知'} · 安装：{triStateLabel(plugin.installed, '是', '否')} · 连接：{triStateLabel(plugin.connected, '是', '否')}
                        </span>
                        {plugin.statusLabel ? <p className="no996-side-itemText"><strong>{plugin.statusLabel}</strong></p> : null}
                        {plugin.detail ? <p className="no996-side-itemText">{plugin.detail}</p> : null}
                        <code className="no996-side-code no996-side-code--id">{plugin.id}</code>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="no996-side-note">上方「打开官方插件管理」通过官方布局服务切换到插件主面板；是否成功取决于官方插件管理是否在当前空间注册。</p>
              </>
            ) : null}
          </section>
        </div>

        <p className="no996-side-foot">
          本页只读：不执行工具、不调用模型、不读取凭据、不改插件启停。停用 <code className="no996-side-code">@no996/workbench-brand</code> 后，本入口、面板与样式会一并释放。
        </p>
      </div>
    </section>
  )
}
