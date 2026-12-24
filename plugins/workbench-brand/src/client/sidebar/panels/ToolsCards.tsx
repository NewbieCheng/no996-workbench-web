import { Button } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  availabilityLabel,
  capabilityCounts,
  formatTimestamp,
  type CapabilityCatalogView,
  type SystemOverviewView,
} from '../model.ts'
import {
  capabilityCatalogCardState,
  capabilityCountsAttr,
  capabilityCountsText,
  capabilityMeta,
  capabilityTone,
  pluginEnabledAttr,
  pluginEnabledTag,
  pluginMeta,
  pluginTone,
  systemOverviewCardState,
  systemOverviewFacts,
} from './tools-model.ts'

/** Controlled capability-catalog card. Displays state only, never executes. */
export function CapabilityCatalogCard({
  catalog,
  catalogError,
  loading,
  onRetry,
}: {
  catalog: CapabilityCatalogView | null
  catalogError: string | null
  loading: boolean
  onRetry: () => void
}) {
  const counts = catalog ? capabilityCounts(catalog) : null
  return (
    <section
      className="no996-side-card"
      aria-labelledby="no996-side-capabilities-title"
      data-no996-side-capabilities={capabilityCatalogCardState(catalog, catalogError)}
    >
      <div className="no996-side-cardHead">
        <h2 id="no996-side-capabilities-title" className="no996-side-cardTitle">能力目录</h2>
        <span className="no996-side-tag no996-side-tag--quiet">只读 · capabilities/catalog</span>
      </div>
      {catalogError ? (
        <div className="no996-side-alert" role="alert" data-no996-side-error="capabilities">
          <span>{catalogError}</span>
          <span className="no996-side-alertHint">业务服务路由不可用（业务插件可能已在本空间停用，或能力目录尚未接线）。本页不会猜测工具是否可用。</span>
          <Button variant="outline" className="no996-side-btn no996-side-btn--small" onClick={onRetry} disabled={loading} data-no996-side-retry="tools">
            重试
          </Button>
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
          <p className="no996-side-counts" data-no996-side-capability-counts={capabilityCountsAttr(counts)}>
            {capabilityCountsText(counts)}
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
                const tone = capabilityTone(item.availability)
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
                    <span className="no996-side-itemMeta">{capabilityMeta(item)}</span>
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
  )
}

/** Controlled system self-description card; never treated as live plugin state. */
export function SystemOverviewCard({
  overview,
  overviewError,
  loading,
  onRetry,
}: {
  overview: SystemOverviewView | null
  overviewError: string | null
  loading: boolean
  onRetry: () => void
}) {
  return (
    <section
      className="no996-side-card"
      aria-labelledby="no996-side-overview-title"
      data-no996-side-overview={systemOverviewCardState(overview, overviewError)}
    >
      <div className="no996-side-cardHead">
        <h2 id="no996-side-overview-title" className="no996-side-cardTitle">系统自述与插件</h2>
        <span className="no996-side-tag no996-side-tag--quiet">只读 · system/overview</span>
      </div>
      {overviewError ? (
        <div className="no996-side-alert" role="alert" data-no996-side-error="overview">
          <span>{overviewError}</span>
          <span className="no996-side-alertHint">业务服务自述路由不可用；本页不会用静态清单冒充实时插件状态。</span>
          <Button variant="outline" className="no996-side-btn no996-side-btn--small" onClick={onRetry} disabled={loading} data-no996-side-retry="tools">
            重试
          </Button>
        </div>
      ) : loading && overview === null ? (
        <p className="no996-side-muted">正在读取系统自述…</p>
      ) : overview ? (
        <>
          <dl className="no996-side-facts">
            {systemOverviewFacts(overview).map((fact) => (
              <div key={fact.key}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
            ))}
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
                <li key={plugin.id} className="no996-side-item" data-no996-side-plugin={plugin.id} data-no996-side-plugin-enabled={pluginEnabledAttr(plugin)}>
                  <div className="no996-side-itemHead">
                    <strong>{plugin.name}</strong>
                    <span className={`no996-side-tag no996-side-tag--${pluginTone(plugin.enabled)}`}>
                      {pluginEnabledTag(plugin)}
                    </span>
                  </div>
                  <span className="no996-side-itemMeta">{pluginMeta(plugin)}</span>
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
  )
}
