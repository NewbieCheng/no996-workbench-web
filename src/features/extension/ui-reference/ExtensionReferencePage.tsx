import { useEffect, useReducer, useState } from 'react'
import { AlertCircle, Info, X } from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  previewFooterNote,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'
import CapturePanelView from './CapturePanelView.tsx'
import {
  UI_EXTENSION_DESCRIPTION,
  UI_EXTENSION_TITLE,
} from './fixtures.ts'
import InstallStatusView from './InstallStatusView.tsx'
import MaterialImportControl from './MaterialImportControl.tsx'
import MaterialLibraryView from './MaterialLibraryView.tsx'
import {
  canStartKeywordCapture,
  canStartLinksCapture,
  createInitialExtensionState,
  extensionReferenceReducer,
} from './model.ts'
import type {
  CaptureMode,
  ExtensionReferenceState,
  ExtensionTab,
  MaterialImportComputation,
} from './types.ts'
import './extension-reference.css'

export interface ExtensionReferencePageProps {
  /** 可选外部提示接收器：每次页面产生 UI 预览提示时回调。 */
  onNotice?: (notice: UiPreviewNotice) => void
  /** 仅供本地预览 / SSR 测试注入起始纯状态；不传即使用确定的初始样例。 */
  initialState?: ExtensionReferenceState
}

interface PageNotice {
  tone: 'preview' | 'error'
  text: string
}

const PAGE_TABS: readonly { id: ExtensionTab; label: string }[] = [
  { id: 'install', label: '安装与状态' },
  { id: 'capture', label: '爆款采集' },
  { id: 'materials', label: '本机素材库' },
]

/**
 * U13 采集与素材 UI 参考（独立页面，默认导出，无必填 props）。
 *
 * 参考原版「安装与状态 / 爆款采集 / 本机素材库」页签结构，覆盖：
 * 插件连接与账号状态、安装教程、关键词抓取与链接采集、采集条件、采集结果与历史、
 * 素材库按任务 / 按日期 / 平铺分组、素材详情、从插件导入（分页 / 勾选 / 跳过重复）、
 * 批量操作与确认弹层。全部状态只存在于当前组件内存中，不连接真实扩展、不请求 / 存储 / 下载。
 */
export default function ExtensionReferencePage({
  onNotice,
  initialState,
}: ExtensionReferencePageProps = {}) {
  const [state, dispatch] = useReducer(
    extensionReferenceReducer,
    initialState,
    (seed: ExtensionReferenceState | undefined): ExtensionReferenceState =>
      seed ?? createInitialExtensionState(),
  )
  const [notice, setNotice] = useState<PageNotice | null>(null)
  const [busyMode, setBusyMode] = useState<CaptureMode | null>(null)

  useEffect(() => {
    if (!busyMode) return undefined
    const timer = setTimeout(() => {
      dispatch({ type: busyMode === 'keyword' ? 'run-keyword-capture' : 'run-links-capture' })
      setBusyMode(null)
    }, 650)
    return () => clearTimeout(timer)
  }, [busyMode])

  function pushPreviewNotice(next: UiPreviewNotice) {
    setNotice({ tone: 'preview', text: next.text })
    onNotice?.(next)
  }

  function handleStartKeyword() {
    if (busyMode) return
    dispatch({ type: 'begin-capture' })
    if (!canStartKeywordCapture(state)) {
      dispatch({ type: 'run-keyword-capture' })
      return
    }
    setNotice(null)
    setBusyMode('keyword')
  }

  function handleStartLinks() {
    if (busyMode) return
    dispatch({ type: 'begin-capture' })
    if (!canStartLinksCapture(state)) {
      dispatch({ type: 'run-links-capture' })
      return
    }
    setNotice(null)
    setBusyMode('links')
  }

  function handleImport(computation: MaterialImportComputation) {
    dispatch({ type: 'import-materials', computation })
  }

  return (
    <section className="extref-root" data-testid="extension-reference-page">
      <header className="extref-header">
        <div className="extref-header__top">
          <div className="extref-header__main">
            <div className="extref-title-row">
              <h1 className="extref-title">{UI_EXTENSION_TITLE}</h1>
              <span className="extref-badge">{UI_REFERENCE_LABEL}</span>
              <span className="extref-badge extref-badge--soft">知源扩展 · 本地示例</span>
            </div>
            <p className="extref-subtitle">{UI_EXTENSION_DESCRIPTION}</p>
          </div>
          <div className="extref-header__actions">
            {state.tab === 'materials' ? (
              <MaterialImportControl
                candidates={state.pluginCandidates}
                materials={state.materials}
                onImport={handleImport}
              />
            ) : null}
            <button
              type="button"
              className="extref-btn extref-btn--outline extref-btn--sm"
              onClick={() => {
                setBusyMode(null)
                dispatch({ type: 'restore-sample-materials' })
                pushPreviewNotice(
                  createPreviewNotice('恢复示例数据', {
                    effect: '已把素材库还原为初始虚构样例，未读取或改写任何真实数据。',
                  }),
                )
              }}
            >
              恢复示例数据
            </button>
          </div>
        </div>

        <div className="extref-tabbar" role="tablist" aria-label="采集与素材页签">
          {PAGE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={state.tab === tab.id}
              className={`extref-tab${state.tab === tab.id ? ' is-active' : ''}`}
              onClick={() => {
                setNotice(null)
                dispatch({ type: 'set-tab', tab: tab.id })
              }}
            >
              {tab.label}
              {tab.id === 'materials' ? ` (${state.materials.length})` : ''}
              {tab.id === 'install' ? (
                <span
                  className={`extref-tab__dot${state.connection === 'connected' ? ' is-on' : state.connection === 'outdated' ? ' is-warn' : ''}`}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          ))}
        </div>
      </header>

      {notice ? (
        <div className="extref-page-notice" role="status" data-testid="extension-page-notice">
          <span className="extref-page-notice__icon" aria-hidden="true">
            {notice.tone === 'error' ? <AlertCircle size={16} /> : <Info size={16} />}
          </span>
          <p>{notice.text}</p>
          <button
            type="button"
            className="extref-icon-btn extref-page-notice__close"
            aria-label="关闭页面提示"
            onClick={() => setNotice(null)}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}

      <div className="extref-body">
        {state.tab === 'install' ? (
          <InstallStatusView state={state} dispatch={dispatch} onNotice={pushPreviewNotice} />
        ) : null}
        {state.tab === 'capture' ? (
          <CapturePanelView
            state={state}
            dispatch={dispatch}
            busyMode={busyMode}
            onStartKeyword={handleStartKeyword}
            onStartLinks={handleStartLinks}
            onNotice={pushPreviewNotice}
          />
        ) : null}
        {state.tab === 'materials' ? (
          <MaterialLibraryView state={state} dispatch={dispatch} onNotice={pushPreviewNotice} />
        ) : null}
      </div>

      <footer className="extref-footer">
        <span className="extref-footer__badge">{UI_REFERENCE_LABEL}</span>
        <span>{previewFooterNote('zh-CN')}</span>
      </footer>
    </section>
  )
}
