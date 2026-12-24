/**
 * 素材详情舞台（受控）：左侧素材轨、只读引用预览占位、说明、AI 整理文本与交接动作。
 *
 * 不读取媒体文件、不访问原帖、不生成缩略图；未提供的附件保持如实空态。
 */
import { Glyph } from '../icons.tsx'
import type { MaterialEntry } from '../materials.ts'
import type { ExtensionRunState, HandoffState } from '../options.ts'
import { gradientClass, HandoffNote, initialOf, RunStatusNote } from './materials-helpers.tsx'
import { Button, Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface MaterialDetailViewProps {
  readonly entries: readonly MaterialEntry[]
  readonly activeEntry: MaterialEntry
  readonly activeEntryIndex: number
  readonly activeSelected: boolean
  readonly selectedCount: number
  readonly runState: ExtensionRunState
  readonly runMessage: string
  readonly handoffState: HandoffState
  readonly handoffMessage: string
  readonly studioReady: boolean
  readonly executionReason: string | undefined
  readonly onOpenEntry: (key: string) => void
  readonly onCloseDetail: () => void
  readonly onToggleActive: (key: string, checked: boolean) => void
  readonly onOrganize: () => void
  readonly onAbort: () => void
  readonly onHandoff: () => void
}

export function MaterialDetailView({
  entries, activeEntry, activeEntryIndex, activeSelected, selectedCount,
  runState, runMessage, handoffState, handoffMessage, studioReady, executionReason,
  onOpenEntry, onCloseDetail, onToggleActive, onOrganize, onAbort, onHandoff,
}: MaterialDetailViewProps) {
  const checkedFor = (key: string): boolean => !(key === activeEntry.key && activeSelected)
  return (
              /* Main-branch detail stage: rail + preview stage */
              <div className="wb-material-detail-wrap" data-rext-material-detail={activeEntry.key}>
                <div className="wb-material-detail-toolbar">
                  <Button
                    className="rext-btn rext-btn--ghost rext-btn--sm"
                    variant="ghost"
                    onClick={onCloseDetail}
                  >
                    <Glyph name="arrowLeft" size={16} /> 返回素材库
                  </Button>
                  <div className="wb-material-detail-toolbar-actions">
                    <Button
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      variant="outline"
                      disabled
                      title="宿主未提供原文地址，原帖读取待接入"
                    >
                      <Glyph name="external" size={14} /> 打开原文（待接入）
                    </Button>
                    <Button
                      className={`rext-btn rext-btn--sm ${activeSelected ? 'rext-btn--outline' : 'rext-btn--soft'}`}
                      variant={activeSelected ? 'outline' : 'ghost'}
                      aria-pressed={activeSelected}
                      onClick={() => onToggleActive(activeEntry.key, checkedFor(activeEntry.key))}
                    >
                      {activeSelected ? (
                        <>
                          <Glyph name="check" size={13} /> 取消选择
                        </>
                      ) : (
                        '选择此素材'
                      )}
                    </Button>
                    <Button
                      className="rext-btn rext-btn--ghost rext-btn--sm rext-btn--danger"
                      variant="ghost"
                      disabled
                      title="删除与素材写入待接入"
                    >
                      <Glyph name="trash" size={14} /> 删除（待接入）
                    </Button>
                  </div>
                </div>

                <div className="wb-material-detail-layout">
                  <aside className="wb-material-rail" aria-label="素材引用列表">
                    <div className="wb-material-rail-head">
                      <span>素材列表</span>
                      <strong>{entries.length}</strong>
                    </div>
                    <ul className="wb-material-rail-list">
                      {entries.map((entry, index) => {
                        const isActive = entry.key === activeEntry.key
                        return (
                          <li key={entry.key}>
                            <Pressable
                              type="button"
                              className={`wb-material-rail-item${isActive ? ' is-active' : ''}`}
                              aria-current={isActive ? 'true' : undefined}
                              onClick={() => onOpenEntry(entry.key)}
                            >
                              <span
                                className={`wb-material-rail-thumb ${gradientClass(index)}`}
                                aria-hidden="true"
                              >
                                {initialOf(entry.label)}
                              </span>
                              <span className="wb-material-rail-copy">
                                <strong>{entry.label}</strong>
                                <p>{entry.version ? `版本 ${entry.version}` : '版本未标注'}</p>
                              </span>
                            </Pressable>
                          </li>
                        )
                      })}
                    </ul>
                  </aside>

                  <div className="wb-material-stage">
                    <header className="wb-material-stage-head">
                      <h2 className="wb-material-stage-title">{activeEntry.label}</h2>
                      <p className="wb-material-stage-meta">
                        素材引用 · ID：{activeEntry.id}
                        {activeEntry.version ? ` · 版本：${activeEntry.version}` : ' · 版本未标注'}
                      </p>
                      <div className="wb-material-stage-chips">
                        <span className="wb-material-chip">来源：当前空间宿主上下文</span>
                        <span className="wb-material-chip">仅引用元数据</span>
                        {activeSelected ? (
                          <span className="wb-material-chip rext-chip--accent">已勾选</span>
                        ) : null}
                      </div>
                    </header>

                    <div
                      className={`rext-previewFrame ${gradientClass(activeEntryIndex)}`}
                      role="img"
                      aria-label={`素材引用预览占位：${activeEntry.label}`}
                    >
                      <span className="rext-previewTag">素材预览 · 占位</span>
                      <strong className="rext-previewTitle">{activeEntry.label}</strong>
                      <span className="rext-previewMeta">
                        ID：{activeEntry.id}
                        {activeEntry.version ? ` · v${activeEntry.version}` : ''}
                      </span>
                    </div>
                    <p className="rext-inlineNote">
                      宿主仅提供素材引用（ID、版本、说明），未提供媒体文件；本页不读取本地文件，也不访问原帖或生成缩略图。
                    </p>

                    <div className="wb-material-attach-block">
                      <span className="wb-material-attach-label">附件</span>
                      <div className="wb-material-attach-strip">
                        <span className="wb-material-attach-empty">
                          未提供媒体附件（图片 / 视频预览待接入）
                        </span>
                      </div>
                    </div>

                    <div className="wb-material-stage-body">
                      <h3 className="rext-stageSubTitle">说明</h3>
                      <p className="wb-material-stage-content">
                        {activeEntry.hint || '该素材引用未附带说明。'}
                      </p>
                    </div>

                    <div className="rext-detailActions">
                      <Button
                        className="rext-btn rext-btn--primary rext-btn--sm"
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
                        <Button
                          className="rext-btn rext-btn--ghost rext-btn--sm"
                          variant="ghost"
                          onClick={onAbort}
                        >
                          取消执行
                        </Button>
                      ) : null}
                      <Button
                        className="rext-btn rext-btn--outline rext-btn--sm"
                        variant="outline"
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
                    <RunStatusNote runState={runState} runMessage={runMessage} />
                    <HandoffNote handoffState={handoffState} handoffMessage={handoffMessage} />
                  </div>
                </div>
              </div>
  )
}
