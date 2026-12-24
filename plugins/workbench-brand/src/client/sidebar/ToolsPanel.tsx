import { useEffect, useState } from 'react'
import { Button } from '../../../../../shared/workbench-ui/client/ui.tsx'
import { getCapabilityCatalog, getSystemOverview } from './api.ts'
import {
  describeDataError,
  isAbortError,
  type CapabilityCatalogView,
  type SystemOverviewView,
} from './model.ts'
import { CapabilityCatalogCard, SystemOverviewCard } from './panels/ToolsCards.tsx'
import { toolsStateAttr, toolsStatusText } from './panels/tools-model.ts'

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

  const stateAttr = toolsStateAttr(loading, catalog, overview)
  const statusText = toolsStatusText(loading, catalog, overview)

  const onOpenPlugins = () => {
    setNavError(null)
    try {
      const result = openPlugins()
      if (result === false) setNavError('官方插件管理面板当前不可用（可能已被停用或未注册）。')
    } catch (error) {
      setNavError(describeDataError(error, '无法打开官方插件管理面板'))
    }
  }

  const retry = () => setRefreshKey((value) => value + 1)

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
            <Button variant="outline" className="no996-side-btn" onClick={retry} disabled={loading} data-no996-side-refresh="tools">
              {loading ? '读取中…' : '刷新只读状态'}
            </Button>
            <Button variant="outline" className="no996-side-btn" onClick={onOpenPlugins} data-no996-side-action="open-plugins">
              打开官方插件管理
            </Button>
            <Button variant="primary" className="no996-side-btn no996-side-btn--primary" onClick={openWorkbench} data-no996-side-action="open-workbench">
              回到首页
            </Button>
          </div>
        </header>

        <p className="no996-side-statusLine" role="status" data-no996-side-status="tools">{statusText}</p>

        {navError ? (
          <div className="no996-side-alert" role="alert" data-no996-side-error="navigation">
            <span>{navError}</span>
          </div>
        ) : null}

        <div className="no996-side-grid no996-side-grid--two">
          <CapabilityCatalogCard
            catalog={catalog}
            catalogError={catalogError}
            loading={loading}
            onRetry={retry}
          />
          <SystemOverviewCard
            overview={overview}
            overviewError={overviewError}
            loading={loading}
            onRetry={retry}
          />
        </div>

        <p className="no996-side-foot">
          本页只读：不执行工具、不调用模型、不读取凭据、不改插件启停。停用 <code className="no996-side-code">@no996/workbench-brand</code> 后，本入口、面板与样式会一并释放。
        </p>
      </div>
    </section>
  )
}
