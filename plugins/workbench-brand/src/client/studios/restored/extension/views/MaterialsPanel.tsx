/**
 * 素材库 Tab 容器：统一的文本整理区 + 详情舞台/素材库列表切换。
 *
 * 组合受控视图 MaterialDetailView 与 MaterialLibraryView；素材来自宿主上下文，
 * 选中与筛选状态由页面控制器持有，本组件不读写存储、不发起请求。
 */
import type { MaterialEntry, NormalizedMaterials } from '../materials.ts'
import type { ExtensionRunState, HandoffState, MaterialViewMode } from '../options.ts'
import { MaterialDetailView } from './MaterialDetailView.tsx'
import { MaterialLibraryView } from './MaterialLibraryView.tsx'
import { OrganizedTextTargetField } from './OrganizedTextTargetField.tsx'
import type { ExtensionOrganizedTargetHandler } from '../target-draft.ts'

export interface MaterialsPanelProps {
  readonly uid: string
  readonly materials: NormalizedMaterials
  readonly materialsNoteId: string
  readonly entries: readonly MaterialEntry[]
  readonly visibleEntries: readonly MaterialEntry[]
  readonly selectedKeys: ReadonlySet<string>
  readonly selectedCount: number
  readonly activeEntry: MaterialEntry | null
  readonly activeEntryIndex: number
  readonly activeSelected: boolean
  readonly query: string
  readonly onlySelected: boolean
  readonly viewMode: MaterialViewMode
  readonly organizedText: string
  readonly runState: ExtensionRunState
  readonly runMessage: string
  readonly handoffState: HandoffState
  readonly handoffMessage: string
  readonly studioReady: boolean
  readonly executionReason: string | undefined
  readonly onOrganizedTextChange: (text: string) => void
  /** Optional: carry a selected excerpt (or whole note) to the native chat. */
  readonly onOrganizedTarget?: ExtensionOrganizedTargetHandler
  readonly onQueryChange: (query: string) => void
  readonly onOnlySelectedChange: (onlySelected: boolean) => void
  readonly onViewModeChange: (mode: MaterialViewMode) => void
  readonly onToggleSelected: (key: string, checked: boolean) => void
  readonly onClearSelection: () => void
  readonly onOpenDetail: (key: string) => void
  readonly onCloseDetail: () => void
  readonly onSwitchToCapture: () => void
  readonly onOrganize: () => void
  readonly onAbort: () => void
  readonly onHandoff: () => void
}

export function MaterialsPanel({
  uid,
  materials,
  materialsNoteId,
  entries,
  visibleEntries,
  selectedKeys,
  selectedCount,
  activeEntry,
  activeEntryIndex,
  activeSelected,
  query,
  onlySelected,
  viewMode,
  organizedText,
  runState,
  runMessage,
  handoffState,
  handoffMessage,
  studioReady,
  executionReason,
  onOrganizedTextChange,
  onOrganizedTarget,
  onQueryChange,
  onOnlySelectedChange,
  onViewModeChange,
  onToggleSelected,
  onClearSelection,
  onOpenDetail,
  onCloseDetail,
  onSwitchToCapture,
  onOrganize,
  onAbort,
  onHandoff,
}: MaterialsPanelProps) {
  const organizedTargetDisabled = runState === 'running'
    || runState === 'pending'
    || handoffState === 'sending'
  return (
    <div
      className="rext-panel rext-materials"
      role="tabpanel"
      id={`${uid}-panel-materials`}
      aria-labelledby={`${uid}-tab-materials`}
      data-rext-panel="materials"
    >
      <section className="rext-captureCard" aria-labelledby={`${uid}-organize-title`}>
        <div className="rext-cardHeadRow">
          <div>
            <h3 className="rext-cardTitle" id={`${uid}-organize-title`}>
              AI 素材整理（仅文本）
            </h3>
            <p className="rext-cardSub">
              仅把显式勾选的素材引用整理成可编辑文字；不采集平台内容、不上传素材、不发布任何作品。
            </p>
          </div>
          <span className="rext-pill">仅文本 · 可手动编辑</span>
        </div>
        <OrganizedTextTargetField
          value={organizedText}
          maxLength={20000}
          targetDisabled={organizedTargetDisabled}
          onValueChange={onOrganizedTextChange}
          onTarget={onOrganizedTarget}
        />
        <p className="rext-inlineNote">
          这里的文字只保存在当前空间的草稿与历史版本中，不会触发抓取、上传或发布。
        </p>
      </section>

      {activeEntry ? (
        <MaterialDetailView
          entries={entries}
          activeEntry={activeEntry}
          activeEntryIndex={activeEntryIndex}
          activeSelected={activeSelected}
          selectedCount={selectedCount}
          runState={runState}
          runMessage={runMessage}
          handoffState={handoffState}
          handoffMessage={handoffMessage}
          studioReady={studioReady}
          executionReason={executionReason}
          onOpenEntry={onOpenDetail}
          onCloseDetail={onCloseDetail}
          onToggleActive={onToggleSelected}
          onOrganize={onOrganize}
          onAbort={onAbort}
          onHandoff={onHandoff}
        />
      ) : (
        <MaterialLibraryView
          materials={materials}
          materialsNoteId={materialsNoteId}
          entries={entries}
          visibleEntries={visibleEntries}
          selectedKeys={selectedKeys}
          selectedCount={selectedCount}
          query={query}
          onlySelected={onlySelected}
          viewMode={viewMode}
          runState={runState}
          runMessage={runMessage}
          handoffState={handoffState}
          handoffMessage={handoffMessage}
          studioReady={studioReady}
          executionReason={executionReason}
          onQueryChange={onQueryChange}
          onOnlySelectedChange={onOnlySelectedChange}
          onViewModeChange={onViewModeChange}
          onToggleSelected={onToggleSelected}
          onClearSelection={onClearSelection}
          onOpenDetail={onOpenDetail}
          onSwitchToCapture={onSwitchToCapture}
          onOrganize={onOrganize}
          onAbort={onAbort}
          onHandoff={onHandoff}
        />
      )}
    </div>
  )
}
