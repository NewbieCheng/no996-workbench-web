import type { FormEvent, ReactNode } from 'react'
import { Check, Copy, Maximize2, Pencil, Plus, Sparkles, Trash2, TrendingUp } from 'lucide-react'
import {
  Button,
  IconButton,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioMethodConfig } from '../../../types.ts'
import type { ManualTitleItem, TitlePlatform } from '../options.ts'
import { TitlesChartSvg } from './TitlesChartSvg.tsx'

export interface TitlesResultPanelProps {
  readonly uid: string
  readonly method: StudioMethodConfig
  readonly platform: TitlePlatform
  readonly resultView: 'list' | 'chart'
  readonly tabs: ReactNode
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
  readonly editingId: string | null
  readonly editingText: string
  readonly copiedId: string | null
  readonly newTitle: string
  readonly listPanelId: string
  readonly listTabId: string
  readonly chartPanelId: string
  readonly chartTabId: string
  readonly onCopyAll: () => void
  readonly onResetAll: () => void
  readonly onToggleSelect: (id: string) => void
  readonly onStartEdit: (item: ManualTitleItem) => void
  readonly onEditingTextChange: (value: string) => void
  readonly onCancelEdit: () => void
  readonly onSaveEdit: (event: FormEvent<HTMLFormElement>, id: string) => void
  readonly onRemoveItem: (id: string) => void
  readonly onCopyItem: (item: ManualTitleItem) => void
  readonly onNewTitleChange: (value: string) => void
  readonly onAddItem: (event: FormEvent<HTMLFormElement>) => void
  readonly onOpenZoom: () => void
}

export function TitlesResultPanel(props: TitlesResultPanelProps) {
  const {
    uid, method, platform, resultView, tabs, items, selectedId, editingId, editingText, copiedId,
    newTitle, listPanelId, listTabId, chartPanelId, chartTabId,
  } = props
  return (
    <div className="tl-result">
      <div className="tl-result__head">
        {tabs}
        <div className="tl-result__actions">
          <Button
            className="tl-btn"
            disabled={items.length === 0}
            onClick={props.onCopyAll}
            icon={<Copy size={13} aria-hidden="true" />}
          >
            复制全部
          </Button>
          <Button className="tl-btn tl-btn--ghost" onClick={props.onResetAll}>
            重置全部
          </Button>
        </div>
      </div>

      {resultView === 'list' ? (
        <div id={listPanelId} role="tabpanel" aria-labelledby={listTabId} className="tl-panel">
          <p className="tl-hint">
            可直接生成并回填标题，也可编辑、复制，或选中一条改写后继续对话。
          </p>

          {items.length === 0 ? (
            <div className="tl-empty">
              <span className="tl-empty__icon" aria-hidden="true">
                <TrendingUp size={20} />
              </span>
              <strong className="tl-empty__title">还没有标题草稿</strong>
              <p className="tl-empty__text">
                在上方填写受众与主题后点击「生成爆款标题」，或在下方手写一条候选标题。
              </p>
            </div>
          ) : (
            <ol className="tl-list" aria-label="本地标题草稿">
              {items.map((item, index) => {
                const isSelected = selectedId === item.id
                const isEditing = editingId === item.id
                const isCopied = copiedId === item.id
                return (
                  <li key={item.id}>
                    <article className={`tl-card${isSelected ? ' is-selected' : ''}`} data-title-item={item.id}>
                      <div className="tl-card__top">
                        <span className="tl-card__rank" aria-hidden="true">
                          {index + 1}
                        </span>
                        <div className="tl-card__body">
                          {isEditing ? (
                            <form className="tl-editForm" onSubmit={(event) => props.onSaveEdit(event, item.id)}>
                              <label className="tl-srOnly" htmlFor={`${uid}-edit-${item.id}`}>
                                编辑标题草稿
                              </label>
                              <TextArea
                                id={`${uid}-edit-${item.id}`}
                                className="tl-textareaWrap"
                                textareaClassName="tl-textarea"
                                rows={2}
                                maxLength={method.itemMaxLength}
                                value={editingText}
                                onChange={(event) => props.onEditingTextChange(event.target.value)}
                              />
                              <div className="tl-editForm__actions">
                                <Button
                                  className="tl-btn tl-btn--ghost"
                                  onClick={props.onCancelEdit}
                                >
                                  取消
                                </Button>
                                <Button type="submit" className="tl-btn" icon={<Check size={13} aria-hidden="true" />}>
                                  保存
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <>
                              <h3 className="tl-card__title">{item.text}</h3>
                              <div className="tl-card__meta">
                                <span className="tl-tag tl-tag--local">{item.origin === 'ai' ? 'AI 回填' : '手动草稿'}</span>
                                <span className="tl-tag">发在{platform}</span>
                                <span className="tl-card__count">{item.text.length} 字</span>
                                <Pressable
                                  className="tl-card__select"
                                  aria-pressed={isSelected}
                                  onClick={() => props.onToggleSelect(item.id)}
                                >
                                  {isSelected ? '已选为改写目标' : '设为改写目标'}
                                </Pressable>
                              </div>
                            </>
                          )}
                        </div>
                        {!isEditing ? (
                          <div className="tl-card__side">
                            <Pressable
                              className="tl-iconBtn"
                              onClick={() => props.onCopyItem(item)}
                            >
                              {isCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                              {isCopied ? '已复制' : '复制'}
                            </Pressable>
                            <Pressable className="tl-iconBtn" onClick={() => props.onStartEdit(item)}>
                              <Pencil size={13} aria-hidden="true" />
                              编辑
                            </Pressable>
                            <Pressable
                              className="tl-iconBtn tl-iconBtn--danger"
                              onClick={() => props.onRemoveItem(item.id)}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              删除
                            </Pressable>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  </li>
                )
              })}
            </ol>
          )}

          <form className="tl-composer" onSubmit={props.onAddItem}>
            <label className="tl-composer__label" htmlFor={`${uid}-new-title`}>
              写一条自己的标题草稿
            </label>
            <div className="tl-composer__row">
              <TextArea
                id={`${uid}-new-title`}
                className="tl-textareaWrap"
                containerClassName="tl-composer__field"
                textareaClassName="tl-textarea"
                rows={2}
                maxLength={method.itemMaxLength}
                value={newTitle}
                placeholder={method.itemPlaceholder}
                onChange={(event) => props.onNewTitleChange(event.target.value)}
              />
              <Button
                type="submit"
                className="tl-btn tl-btn--add"
                icon={<Plus size={14} aria-hidden="true" />}
              >
                {method.addLabel}
              </Button>
            </div>
            {items.length > 0 && <p className="tl-fieldHint">手写标题未保存，刷新或切换项目前请先复制。</p>}
          </form>
        </div>
      ) : (
        <div id={chartPanelId} role="tabpanel" aria-labelledby={chartTabId} className="tl-panel">
          <section className="tl-chartCard" aria-labelledby={`${uid}-chart-title`}>
            <header className="tl-chartCard__head">
              <div className="tl-chartCard__copy">
                <h2 className="tl-chartCard__title" id={`${uid}-chart-title`}>
                  标题进化图
                </h2>
                <p className="tl-chartCard__sub">
                  每个圆点是一条标题。AI 评审修改三轮后，点会往右上角靠，越靠近越好。
                </p>
              </div>
              <IconButton
                label="放大查看标题进化图"
                className="tl-iconBtn tl-iconBtn--square"
                title="放大查看"
                onClick={props.onOpenZoom}
                icon={<Maximize2 size={15} aria-hidden="true" />}
              />
            </header>
            <div className="tl-legend" aria-label="图例">
              <span className="tl-legend__item">
                <span className="tl-legend__dot tl-legend__dot--candidate" aria-hidden="true" />
                候选标题
              </span>
              <span className="tl-legend__item">
                <span className="tl-legend__dot tl-legend__dot--pareto" aria-hidden="true" />
                最优曲线上
              </span>
              <span className="tl-legend__item">
                <span className="tl-legend__dot tl-legend__dot--issue" aria-hidden="true" />
                评审发现问题
              </span>
            </div>
            <div className="tl-chart">
              <TitlesChartSvg viewWidth={640} viewHeight={400} />
              <div className="tl-chart__empty">
                <span className="tl-chart__emptyBadge">
                  <Sparkles size={13} aria-hidden="true" />
                  尚无生成结果
                </span>
                <span>暂无可展示的标题评分。</span>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
