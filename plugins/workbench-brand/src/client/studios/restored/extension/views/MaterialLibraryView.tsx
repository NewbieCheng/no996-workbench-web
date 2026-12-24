/**
 * 素材库列表（受控）：网格/列表、搜索、仅看已选、空态与清洗说明。
 *
 * 仅展示宿主转发的素材引用；已选集合与搜索词由页面控制器管理。
 */
import { Glyph } from '../icons.tsx'
import type { MaterialEntry, NormalizedMaterials } from '../materials.ts'
import type { ExtensionRunState, HandoffState, MaterialViewMode } from '../options.ts'
import { gradientClass, HandoffNote, initialOf, RunStatusNote } from './materials-helpers.tsx'
import {
  Button,
  Checkbox,
  IconButton,
  Input,
  Pressable,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface MaterialLibraryViewProps {
  readonly materials: NormalizedMaterials
  readonly materialsNoteId: string
  readonly entries: readonly MaterialEntry[]
  readonly visibleEntries: readonly MaterialEntry[]
  readonly selectedCount: number
  readonly selectedKeys: ReadonlySet<string>
  readonly query: string
  readonly onlySelected: boolean
  readonly viewMode: MaterialViewMode
  readonly runState: ExtensionRunState
  readonly runMessage: string
  readonly handoffState: HandoffState
  readonly handoffMessage: string
  readonly studioReady: boolean
  readonly executionReason: string | undefined
  readonly onQueryChange: (query: string) => void
  readonly onOnlySelectedChange: (onlySelected: boolean) => void
  readonly onViewModeChange: (mode: MaterialViewMode) => void
  readonly onToggleSelected: (key: string, checked: boolean) => void
  readonly onClearSelection: () => void
  readonly onOpenDetail: (key: string) => void
  readonly onSwitchToCapture: () => void
  readonly onOrganize: () => void
  readonly onAbort: () => void
  readonly onHandoff: () => void
}

export function MaterialLibraryView({
  materials, materialsNoteId, entries, visibleEntries, selectedCount, selectedKeys, query, onlySelected, viewMode,
  runState, runMessage, handoffState, handoffMessage, studioReady, executionReason,
  onQueryChange, onOnlySelectedChange, onViewModeChange, onToggleSelected, onClearSelection,
  onOpenDetail, onSwitchToCapture, onOrganize, onAbort, onHandoff,
}: MaterialLibraryViewProps) {
  const gridVariant = viewMode === 'grid' ? 'primary' : 'secondary'
  const listVariant = viewMode === 'list' ? 'primary' : 'secondary'
  return (
    <>
                <p className="rext-memoryNote" id={materialsNoteId}>
                  <Glyph name="alert" size={13} />
                  <span>
                    选择素材不会自动上传或发送。
                  </span>
                </p>

                {/* Single-line main style library toolbar */}
                <div className="rext-libraryToolbar">
                  <div className="rext-toolbarLeft">
                    <div className="rext-viewMode" role="group" aria-label="素材库视图">
                      <Button
                        size="sm"
                        variant={gridVariant}
                        aria-pressed={viewMode === 'grid'}
                        onClick={() => onViewModeChange('grid')}
                      >
                        <Glyph name="grid" size={12} /> 网格
                      </Button>
                      <Button
                        size="sm"
                        variant={listVariant}
                        aria-pressed={viewMode === 'list'}
                        onClick={() => onViewModeChange('list')}
                      >
                        <Glyph name="list" size={12} /> 列表
                      </Button>
                    </div>
                    <Pressable
                      type="button"
                      className="rext-filterToggle"
                      aria-pressed={onlySelected}
                      onClick={() => onOnlySelectedChange(!onlySelected)}
                    >
                      <Glyph name="checkCircle" size={13} /> 仅看已选
                      {selectedCount ? `（${selectedCount}）` : ''}
                    </Pressable>
                  </div>
                  <div className="rext-toolbarRight">
                    <div className="rext-searchWrap">
                      <Input
                        icon={<Glyph name="search" size={13} />}
                        type="search"
                        value={query}
                        maxLength={100}
                        placeholder="搜索素材名称、ID、版本或说明…"
                        aria-label="搜索素材引用"
                        data-rext-material-search=""
                        onChange={(event) => onQueryChange(event.target.value)}
                      />
                      {query ? (
                        <IconButton
                          label="清空搜索"
                          size="sm"
                          icon={<span aria-hidden="true">×</span>}
                          onClick={() => onQueryChange('')}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="rext-libraryMetaRow">
                  <span data-rext-materials-count="">
                    显示 {visibleEntries.length} / {entries.length} 条 · 已选 {selectedCount} 条
                  </span>
                  <div className="rext-libraryMetaActions">
                    {selectedCount > 0 ? (
                      <Button variant="secondary" onClick={onClearSelection}>
                        清空已选
                      </Button>
                    ) : null}
                    <Button size="sm"
                      variant="primary"
                      data-rext-primary=""
                      data-rext-run-state={runState}
                      disabled={!studioReady || runState === 'running' || selectedCount === 0}
                      onClick={onOrganize}
                      title={
                        !studioReady
                          ? executionReason || '当前宿主未提供 AI 执行入口'
                          : selectedCount === 0
                            ? '请先勾选至少一条素材引用'
                            : '直接执行官方 AI 文本整理；不采集、不上传、不发布'
                      }
                    >
                      {runState === 'running' ? '正在整理文本…' : 'AI 整理素材（仅文本）'}
                    </Button>
                    {runState === 'running' ? (
                      <Button size="sm"
                        variant="secondary"
                        onClick={onAbort}
                      >
                        取消执行
                      </Button>
                    ) : null}
                    <Button size="sm"
                      variant="secondary"
                      data-rext-handoff=""
                      disabled={selectedCount === 0 || handoffState === 'sending' || runState === 'running'}
                      onClick={onHandoff}
                      title="仅把显式勾选的素材引用带到官方 AI 对话，不自动发送"
                    >
                      {handoffState === 'sending'
                        ? '正在交接…'
                        : `仅带到 AI 对话${selectedCount ? `（${selectedCount}）` : ''}`}
                    </Button>
                  </div>
                </div>

                <RunStatusNote runState={runState} runMessage={runMessage} />
                <HandoffNote handoffState={handoffState} handoffMessage={handoffMessage} />

                {materials.invalidCount > 0 || materials.duplicateCount > 0 ? (
                  <p className="rext-inlineNote" data-rext-materials-sanitized="">
                    已忽略 {materials.invalidCount} 条无效引用、合并 {materials.duplicateCount}{' '}
                    条重复引用（同一 ID 与版本只显示一次）；未伪造缺失素材。
                  </p>
                ) : null}

                {entries.length === 0 ? (
                  <div className="rext-emptyCard" data-rext-materials-empty="no-materials">
                    <span className="rext-emptyIcon" aria-hidden="true">
                      <Glyph name="folder" size={32} />
                    </span>
                    <strong>暂无可用素材引用</strong>
                    <p>
                      {materials.invalidCount > 0
                        ? `宿主提供的素材引用中未解析出有效条目（已忽略 ${materials.invalidCount} 条无效引用）。`
                        : '当前空间未向本页提供素材引用。采集、导入与素材预览将在第二阶段接入，本页不会伪造素材库或示例素材。'}
                    </p>
                    <Button size="sm"
                      variant="secondary"
                      onClick={onSwitchToCapture}
                    >
                      查看爆款采集（待接入）
                    </Button>
                  </div>
                ) : visibleEntries.length === 0 ? (
                  <div className="rext-emptyCard" data-rext-materials-empty="no-match">
                    <strong>
                      {onlySelected ? '没有可显示的已选素材' : '暂无匹配的素材引用'}
                    </strong>
                    <p>
                      {onlySelected && selectedCount === 0
                        ? `还没有勾选任何素材；关闭「仅看已选」或清空搜索即可查看全部 ${entries.length} 条引用。已选素材不会因此改变。`
                        : `当前筛选没有匹配项${query.trim() ? `（搜索词「${query.trim()}」）` : ''}；已选素材与搜索词不会被自动修改。`}
                    </p>
                    <div className="rext-emptyActions">
                      {onlySelected ? (
                        <Button size="sm"
                          variant="secondary"
                          onClick={() => onOnlySelectedChange(false)}
                        >
                          显示全部素材
                        </Button>
                      ) : null}
                      {query.trim() ? (
                        <Button size="sm"
                          variant="secondary"
                          onClick={() => onQueryChange('')}
                        >
                          清空搜索
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : viewMode === 'grid' ? (
                  <ul
                    className="rext-materialGrid"
                    data-rext-materials-list="grid"
                    aria-label="素材引用网格"
                  >
                    {visibleEntries.map((entry) => {
                      const originalIndex = entries.indexOf(entry)
                      const checked = selectedKeys.has(entry.key)
                      return (
                        <li
                          key={entry.key}
                          className="rext-materialItem"
                          data-rext-material-key={entry.key}
                        >
                          <div className="rext-materialCard">
                            <div
                              className={`rext-materialCover ${gradientClass(originalIndex)}${checked ? ' is-selected' : ''}`}
                            >
                              <Checkbox
                                containerClassName="rext-coverCheckField"
                                checked={checked}
                                data-rext-material-check={entry.key}
                                aria-label={`选择素材：${entry.label}`}
                                title={checked ? '取消选择' : '选择素材'}
                                onChange={(next) => onToggleSelected(entry.key, next)}
                              />
                              <span className="rext-coverBadge">
                                {entry.version ? `v${entry.version}` : '素材引用'}
                              </span>
                              <Pressable
                                className="rext-coverBtn"
                                aria-label={`打开素材详情：${entry.label}`}
                                onClick={() => onOpenDetail(entry.key)}
                              >
                                <span className="rext-coverTitle">{entry.label}</span>
                                <span className="rext-coverFoot">
                                  <span>ID：{entry.id}</span>
                                  <span>查看详情 →</span>
                                </span>
                              </Pressable>
                            </div>
                            <div className="rext-materialInfo">
                              <h3 className="rext-materialTitle">
                                <Pressable
                                  className="rext-materialTitleBtn"
                                  onClick={() => onOpenDetail(entry.key)}
                                >
                                  {entry.label}
                                </Pressable>
                              </h3>
                              <p className="rext-materialMeta">
                                素材引用 · ID：{entry.id}
                                {entry.version ? ` · v${entry.version}` : ''}
                              </p>
                              {entry.hint ? (
                                <p className="rext-materialHint">{entry.hint}</p>
                              ) : null}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <ul
                    className="rext-materialList"
                    data-rext-materials-list="list"
                    aria-label="素材引用列表"
                  >
                    {visibleEntries.map((entry) => {
                      const originalIndex = entries.indexOf(entry)
                      const checked = selectedKeys.has(entry.key)
                      return (
                        <li
                          key={entry.key}
                          className={`rext-materialRow${checked ? ' is-selected' : ''}`}
                          data-rext-material-key={entry.key}
                        >
                          <Checkbox
                            containerClassName="rext-rowCheck"
                            checked={checked}
                            data-rext-material-check={entry.key}
                            aria-label={`选择素材：${entry.label}`}
                            title={checked ? '取消选择' : '选择素材'}
                            onChange={(next) => onToggleSelected(entry.key, next)}
                          />
                          <span
                            className={`rext-rowThumb ${gradientClass(originalIndex)}`}
                            aria-hidden="true"
                          >
                            {initialOf(entry.label)}
                          </span>
                          <div className="rext-rowCopy">
                            <Pressable
                              className="rext-rowTitle"
                              onClick={() => onOpenDetail(entry.key)}
                            >
                              {entry.label}
                            </Pressable>
                            <div className="rext-tagRow">
                              <span className="rext-tag">ID：{entry.id}</span>
                              <span className="rext-tag">版本：{entry.version || '未标注'}</span>
                              {entry.hint ? (
                                <span className="rext-rowHint">{entry.hint}</span>
                              ) : null}
                            </div>
                          </div>
                          <Button size="sm"
                            variant="secondary"
                            onClick={() => onOpenDetail(entry.key)}
                          >
                            查看详情
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                )}
    </>
  )
}
