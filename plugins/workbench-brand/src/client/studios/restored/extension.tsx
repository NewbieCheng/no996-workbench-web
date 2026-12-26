/**
 * Restored 采集与素材 (extension) studio page — main-branch visual layer.
 *
 * 入口只组合受控视图（InstallPanel / CapturePanel / MaterialsPanel）与页面控制器：
 * 草稿与历史在 ./extension/hooks/use-extension-draft.ts，显式交接与仅文本 AI 整理在
 * ./extension/hooks/use-extension-actions.ts。页面不联网、不调用扩展桥、不读取本地
 * 文件、不伪造采集结果；素材只来自宿主转发，教程与其他状态互不污染。
 */
import { useEffect, useId, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { StudioPageProps } from '../types.ts'
import {
  acquireSharedStyle,
  Button,
  Pressable,
  Select,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewSwitch,
} from './shared/history.tsx'
import sharedCss from './shared/restored.css'
import extensionCss from './extension.css'
import extensionSharedCss from './shared/shared-controls.css'
import { Glyph } from './extension/icons.tsx'
import { nextTabFor, type ExtensionTab } from './extension/options.ts'
import { useExtensionDraftState } from './extension/hooks/use-extension-draft.ts'
import { useExtensionActions } from './extension/hooks/use-extension-actions.ts'
import { InstallPanel } from './extension/views/InstallPanel.tsx'
import { CapturePanel } from './extension/views/CapturePanel.tsx'
import { MaterialsPanel } from './extension/views/MaterialsPanel.tsx'

const EXTENSION_CSS = `${sharedCss}\n${extensionCss}\n${extensionSharedCss}`

export function RestoredExtensionStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('extension', injectStyle ? EXTENSION_CSS : '')
  const uid = useId()
  const titleId = `${uid}-title`
  const settingsBodyId = `${uid}-settings`
  const captureDisabledId = `${uid}-capture-disabled`
  const materialsNoteId = `${uid}-materials-note`
  const projectLabel =
    context?.projectName?.trim() || (context?.projectId ? '已关联项目' : '未选择项目')
  const draft = useExtensionDraftState(context)
  const pageActions = useExtensionActions({ context, actions, draft })
  const { history, pageView, setPageView, tab, setTab } = draft
  const { runState, runMessage, handoffState, handoffMessage, abortRef } = pageActions
  const studioReady = context?.execution?.status().state === 'ready'
  const keywordModeVariant = draft.capture.captureMode === 'keyword' ? 'primary' : 'secondary'
  const linksModeVariant = draft.capture.captureMode === 'links' ? 'primary' : 'secondary'

  /* ---------------- keyboard plumbing ---------------- */
  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const next = nextTabFor(tab, event.key)
    if (!next) return
    event.preventDefault()
    setTab(next)
    const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-rext-tab="${next}"]`)
    target?.focus()
  }

  const handleShellKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || tab !== 'materials' || !draft.activeEntry) return
    event.preventDefault()
    draft.setActiveKey(null)
  }

  const handleToggleSelected = (key: string, checked: boolean): void => {
    draft.toggleSelected(key, checked)
    pageActions.resetHandoff()
  }

  const handleClearSelection = (): void => {
    draft.clearSelection()
    pageActions.resetHandoff()
  }

  const tabs: readonly { readonly id: ExtensionTab; readonly label: string; readonly badge?: string; readonly pendingDot?: boolean }[] = [
    { id: 'install', label: '安装与状态', pendingDot: true },
    { id: 'capture', label: '爆款采集' },
    { id: 'materials', label: '素材库', badge: String(draft.entries.length) },
  ]

  return (
    <RestoredRoot
      pageId="extension"
      className="no996-restored--extension"
      labelledBy={titleId}
    >
      <RestoredHeader
        titleId={titleId}
        title="采集与素材"
        onBack={actions?.onBack}
        leading={
          <div
            className="rext-tabs no996-topbarSeg"
            role="tablist"
            aria-label="采集与素材视图"
            onKeyDown={handleTabKeyDown}
          >
            {tabs.map((entry) => (
              <Pressable
                key={entry.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${entry.id}`}
                data-rext-tab={entry.id}
                aria-selected={tab === entry.id}
                aria-controls={`${uid}-panel-${entry.id}`}
                tabIndex={tab === entry.id ? 0 : -1}
                className="rext-tab"
                onClick={() => setTab(entry.id)}
              >
                {entry.pendingDot ? (
                  <span className="rext-tabDot" aria-hidden="true" title="扩展连接待接入" />
                ) : null}
                {entry.label}
                {entry.badge ? <span className="rext-tabCount">{entry.badge}</span> : null}
              </Pressable>
            ))}
          </div>
        }
        compact={
          <Select
            variant="toolbar"
            ariaLabel="采集与素材视图"
            value={tab}
            options={tabs.map((entry) => ({ value: entry.id, label: entry.label }))}
            onChange={(value) => setTab(value as ExtensionTab)}
          />
        }
        actions={
          <>
            <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="采集与素材历史视图" />
            <span className="rext-chip" role="status">
              <Glyph name="folder" size={12} /> {projectLabel}
            </span>
            {tab === 'install' ? (
              <span className="rext-toolbarStatus" role="status">
                <span className="rext-statusDot" aria-hidden="true" />
                扩展连接：待接入
              </span>
            ) : null}
            {tab === 'capture' ? (
              <div className="rext-segment" role="group" aria-label="采集方式">
                <Button
                  size="sm"
                  variant={keywordModeVariant}
                  aria-pressed={draft.capture.captureMode === 'keyword'}
                  onClick={() => draft.patchCapture({ captureMode: 'keyword' })}
                >
                  <Glyph name="search" size={12} /> 关键词抓取
                </Button>
                <Button
                  size="sm"
                  variant={linksModeVariant}
                  aria-pressed={draft.capture.captureMode === 'links'}
                  onClick={() => draft.patchCapture({ captureMode: 'links' })}
                >
                  <Glyph name="link" size={12} /> 链接采集
                </Button>
              </div>
            ) : null}
            {tab === 'materials' ? (
              <Button size="sm"
                variant="secondary"
                disabled
                title="插件素材导入将在第二阶段接入"
              >
                <Glyph name="download" size={13} /> 从插件导入（待接入）
              </Button>
            ) : null}
          </>
        }
      />
      <RestoredBody defaultWidth={1120} minWidth={720}>
        {pageView === 'history' ? (
          <StudioHistoryView
            pageLabel="采集与素材"
            entries={history.entries}
            status={history.status}
            error={history.error}
            saving={history.saving}
            conflict={history.conflict}
            onSaveCurrent={() => void draft.saveCurrentVersion(actions)}
            onRetry={() => void history.reload()}
            onRestore={(entry) => draft.restoreEntry(entry, actions)}
            onAdopt={(entry) => void draft.adoptEntry(entry, actions)}
            onContinue={(entry) => draft.handleContinue(entry, actions)}
            onReference={(entry) => void draft.handleReference(entry, actions)}
            onDelete={(id) => void draft.handleDeleteEntry(id, actions)}
            onClear={() => void draft.handleClearHistory(actions)}
          />
        ) : (
          <div
            className="rext-shell"
            onKeyDown={handleShellKeyDown}
            onCompositionStart={() => draft.setComposing(true)}
            onCompositionEnd={() => draft.setComposing(false)}
          >
            {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
              <p role="alert" className="rext-inlineNote" data-rext-persist-error="">
                草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
              </p>
            ) : null}

            {tab === 'install' ? (
              <InstallPanel
                uid={uid}
                entriesCount={draft.entries.length}
                tutorialStep={draft.tutorialStep}
                onSelectTutorialStep={draft.setTutorialStep}
                onViewMaterials={() => setTab('materials')}
              />
            ) : null}

            {tab === 'capture' ? (
              <CapturePanel
                uid={uid}
                captureDisabledId={captureDisabledId}
                settingsBodyId={settingsBodyId}
                capture={draft.capture}
                onPatch={draft.patchCapture}
                onSelectPlatform={draft.selectPlatform}
                entriesCount={draft.entries.length}
                onViewMaterials={() => setTab('materials')}
              />
            ) : null}

            {tab === 'materials' ? (
              <MaterialsPanel
                uid={uid}
                materials={draft.materials}
                materialsNoteId={materialsNoteId}
                entries={draft.entries}
                visibleEntries={draft.visibleEntries}
                selectedKeys={draft.selectedKeys}
                selectedCount={draft.selectedEntries.length}
                activeEntry={draft.activeEntry}
                activeEntryIndex={draft.activeEntryIndex}
                activeSelected={draft.activeSelected}
                query={draft.query}
                onlySelected={draft.onlySelected}
                viewMode={draft.viewMode}
                organizedText={draft.organizedText}
                runState={runState}
                runMessage={runMessage}
                handoffState={handoffState}
                handoffMessage={handoffMessage}
                studioReady={studioReady}
                executionReason={context?.execution?.status().reason}
                onOrganizedTextChange={draft.setOrganizedText}
                onOrganizedTarget={
                  typeof actions?.bringToConversation === 'function'
                    ? pageActions.handleOrganizedTarget
                    : undefined
                }
                onQueryChange={draft.setQuery}
                onOnlySelectedChange={draft.setOnlySelected}
                onViewModeChange={draft.setViewMode}
                onToggleSelected={handleToggleSelected}
                onClearSelection={handleClearSelection}
                onOpenDetail={draft.openDetail}
                onCloseDetail={() => draft.setActiveKey(null)}
                onSwitchToCapture={() => setTab('capture')}
                onOrganize={() => void pageActions.handleOrganize()}
                onAbort={() => abortRef.current?.abort()}
                onHandoff={() => { void pageActions.runHandoff() }}
              />
            ) : null}
          </div>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}
