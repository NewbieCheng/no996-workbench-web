import type { FormEvent } from 'react'
import { Copy, Plus, TrendingUp, Undo2 } from 'lucide-react'
import {
  Button,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioMethodConfig } from '../../../types.ts'
import type { ManualTitleItem, TitlePlatform } from '../options.ts'
import { TitleCandidateCard } from './TitleCandidateCard.tsx'

export interface TitlesResultPanelProps {
  readonly uid: string
  readonly method: StudioMethodConfig
  readonly platform: TitlePlatform
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
  readonly editingId: string | null
  readonly editingText: string
  readonly copiedId: string | null
  readonly newTitle: string
  readonly targetDisabled?: boolean
  readonly canUndo?: boolean
  readonly undoLabel?: string
  readonly onUndo?: () => void
  readonly onCopyAll: () => void
  readonly onResetAll: () => void
  readonly onToggleSelect: (id: string) => void
  readonly onStartEdit: (item: ManualTitleItem) => void
  readonly onEditingTextChange: (value: string) => void
  readonly onCancelEdit: () => void
  readonly onSaveEdit: (event: FormEvent<HTMLFormElement>, id: string) => void
  readonly onRemoveItem: (id: string) => void
  readonly onCopyItem: (item: ManualTitleItem) => void
  readonly onMoveItem?: (id: string, direction: -1 | 1) => void
  readonly onToggleFavorite?: (id: string) => void
  readonly onNewTitleChange: (value: string) => void
  readonly onAddItem: (event: FormEvent<HTMLFormElement>) => void
  readonly onTargetItem?: (
    item: ManualTitleItem,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

export function TitlesResultPanel(props: TitlesResultPanelProps) {
  const {
    uid, method, platform, items, selectedId, editingId, editingText, copiedId, newTitle,
  } = props
  return (
    <div className="tl-result">
      <div className="tl-result__head">
        <div className="tl-result__heading">
          <span className="tl-sectionNo" aria-hidden="true">02</span>
          <div className="tl-result__headingText">
            <span className="tl-kicker">候选 · CANDIDATES</span>
            <div className="tl-result__titleRow">
              <h2 className="tl-result__title">标题候选</h2>
              <span className="tl-result__count">{items.length > 0 ? `${items.length} 条草稿` : '尚无草稿'}</span>
            </div>
            <p className="tl-result__desc">
              可直接生成并回填标题，也可编辑、复制，或选中一条改写后继续对话。
            </p>
          </div>
        </div>
        <div className="tl-result__actions">
          {props.onUndo ? (
            <Button
              disabled={!props.canUndo}
              onClick={props.onUndo}
              title={props.canUndo ? `撤销：${props.undoLabel || '上一步'}` : '暂无可撤销操作'}
              icon={<Undo2 size={13} aria-hidden="true" />}
              data-titles-undo=""
            >
              撤销
            </Button>
          ) : null}
          <Button
            disabled={items.length === 0}
            onClick={props.onCopyAll}
            icon={<Copy size={13} aria-hidden="true" />}
          >
            复制全部
          </Button>
          <Button onClick={props.onResetAll}>
            重置全部
          </Button>
        </div>
      </div>

      <div className="tl-panel">
        {items.length === 0 ? (
          <div className="tl-empty">
            <span className="tl-empty__icon" aria-hidden="true">
              <TrendingUp size={20} />
            </span>
            <span className="tl-empty__kicker">起稿之前 · BEFORE YOU START</span>
            <strong className="tl-empty__title">还没有标题草稿</strong>
            <p className="tl-empty__text">
              在创作简报里填写受众与主题后点击「生成爆款标题」，或在下方手写一条候选标题。这里只承接真实生成与你亲手写下的文字。
            </p>
            <ol className="tl-empty__steps" aria-label="起步方式">
              <li>
                <span className="tl-empty__stepNo">01</span>
                在创作简报里写清受众、主题，选好平台与口吻。
              </li>
              <li>
                <span className="tl-empty__stepNo">02</span>
              点击生成，等待官方会话返回候选；确认采用后才回填草稿。
              </li>
              <li>
                <span className="tl-empty__stepNo">03</span>
                回填后可逐条复制、编辑、收藏、排序，或设为改写目标继续打磨。
              </li>
            </ol>
          </div>
        ) : (
          <ol className="tl-list" aria-label="本地标题草稿">
            {items.map((item, index) => (
              <TitleCandidateCard
                key={item.id}
                uid={uid}
                item={item}
                index={index}
                total={items.length}
                platform={platform}
                maxLength={method.itemMaxLength}
                selected={selectedId === item.id}
                editing={editingId === item.id}
                editingText={editingText}
                copied={copiedId === item.id}
                targetDisabled={props.targetDisabled}
                onToggleSelect={props.onToggleSelect}
                onStartEdit={props.onStartEdit}
                onEditingTextChange={props.onEditingTextChange}
                onCancelEdit={props.onCancelEdit}
                onSaveEdit={props.onSaveEdit}
                onRemoveItem={props.onRemoveItem}
                onCopyItem={props.onCopyItem}
                onMoveItem={props.onMoveItem}
                onToggleFavorite={props.onToggleFavorite}
                onTargetItem={props.onTargetItem}
              />
            ))}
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
            <div className="tl-addWrap">
              <Button
                type="submit"
                variant="primary"
                icon={<Plus size={14} aria-hidden="true" />}
              >
                {method.addLabel}
              </Button>
            </div>
          </div>
          {items.length > 0 && <p className="tl-fieldHint">当前草稿会自动保存；需要留作历史版本时请保存版本。</p>}
        </form>
      </div>
    </div>
  )
}
