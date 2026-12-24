/**
 * Shared controlled illustration-outline panel for the two editorial studios.
 *
 * The page supplies blocks, stale state and callbacks; this component never
 * mutates drafts. The `wechat` and `xiaohongshu` variants keep each page's
 * own DOM classes, copy, counter and add-button placement so layout and CSS
 * stay put. Every block stays a plain, editable textarea: no images are made.
 */
import type { ReactElement } from 'react'
import { Pressable, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioActionBar, StudioSection } from '../studio-ui.tsx'
import {
  OUTLINE_BLOCK_LIMIT,
  OUTLINE_BLOCK_MAX_LENGTH,
  OUTLINE_HINT,
  OUTLINE_STALE_MESSAGE,
  canAddOutlineBlock,
  hasOutlineBlocks,
} from './outline.ts'

export type OutlineBlocksVariant = 'wechat' | 'xiaohongshu'

export interface OutlineBlockHandlers {
  onEdit: (index: number, value: string) => void
  onAdd: () => void
  onRemove: (index: number) => void
}

export interface OutlineBlocksProps extends OutlineBlockHandlers {
  blocks: readonly string[]
  stale: boolean
  variant: OutlineBlocksVariant
  limit?: number
}

function OutlineTextarea(props: {
  index: number
  value: string
  className: string
  wrapClassName: string
  onEdit: OutlineBlockHandlers['onEdit']
}): ReactElement {
  const { index, value, className, wrapClassName, onEdit } = props
  return (
    <TextArea
      className={wrapClassName}
      textareaClassName={className}
      data-studio-field={`outline-block-${index + 1}`}
      rows={2}
      maxLength={OUTLINE_BLOCK_MAX_LENGTH}
      value={value}
      aria-label={`配图文字大纲第 ${index + 1} 块`}
      placeholder={`画面/配图块 ${index + 1}（仅文字大纲）`}
      onChange={(event) => onEdit(index, event.target.value)}
    />
  )
}

function WechatOutlineBlocks(props: OutlineBlocksProps): ReactElement {
  const { blocks, stale, onEdit, onAdd, onRemove, limit = OUTLINE_BLOCK_LIMIT } = props
  return (
    <div className="wx-subpanel" data-studio-field="outlineBlocks">
      <StudioSection
        title="配图文字大纲（仅文字，不生成图片）"
        badge={<span data-studio-count="outline">{`${blocks.length}/${limit}`}</span>}
        actions={
          canAddOutlineBlock(blocks, limit) ? (
            <Pressable className="ssc-text-btn" onClick={onAdd}>
              添加文字大纲块
            </Pressable>
          ) : undefined
        }
      >
        <p className="ssc-hint">{OUTLINE_HINT}</p>
        {stale ? (
          <p className="ssc-action-hint" role="status" data-stale="true">
            {OUTLINE_STALE_MESSAGE}
          </p>
        ) : null}
        <div className="wx-candidateList">
          {blocks.map((block, index) => (
            <div key={index} className="wx-candidate">
              <OutlineTextarea
                index={index}
                value={block}
                className="ssc-textarea"
                wrapClassName="ssc-textareaWrap"
                onEdit={onEdit}
              />
              <StudioActionBar className="wx-candidateActions">
                <span className="ssc-hint">第 {index + 1} 块</span>
                <Pressable
                  className="ssc-text-btn"
                  aria-label={`删除配图文字大纲第 ${index + 1} 块`}
                  onClick={() => onRemove(index)}
                >
                  删除该块
                </Pressable>
              </StudioActionBar>
            </div>
          ))}
        </div>
      </StudioSection>
    </div>
  )
}

function XhsOutlineBlocks(props: OutlineBlocksProps): ReactElement {
  const { blocks, stale, onEdit, onAdd, onRemove, limit = OUTLINE_BLOCK_LIMIT } = props
  return (
    <section
      className="xhs-subpanel"
      aria-label="配图文字大纲"
      data-studio-field="outlineBlocks"
    >
      <div className="xhs-subpanel__head">
        <span className="xhs-subpanel__title">配图文字大纲（仅文字，不生成图片）</span>
        <span className="xhs-counter" data-studio-count="outline">{`${blocks.length}/${limit}`}</span>
      </div>
      <p className="xhs-hint">{OUTLINE_HINT}</p>
      {stale ? (
        <p className="xhs-hint xhs-hint--warn" role="status" data-stale="true">
          {OUTLINE_STALE_MESSAGE}
        </p>
      ) : null}
      <div className="xhs-subpanel__list">
        {blocks.map((block, index) => (
          <div key={index} className="xhs-subpanel__item">
            <OutlineTextarea
              index={index}
              value={block}
              className="xhs-textarea"
              wrapClassName="xhs-textareaWrap"
              onEdit={onEdit}
            />
            <div className="xhs-subpanel__meta">
              <span className="xhs-hint">第 {index + 1} 块</span>
              <Pressable
                className="xhs-text-btn"
                aria-label={`删除配图文字大纲第 ${index + 1} 块`}
                onClick={() => onRemove(index)}
              >
                删除该块
              </Pressable>
            </div>
          </div>
        ))}
      </div>
      {canAddOutlineBlock(blocks, limit) ? (
        <Pressable className="xhs-text-btn" onClick={onAdd}>
          添加文字大纲块
        </Pressable>
      ) : null}
    </section>
  )
}

/** Returns null for an empty block list, preserving the hidden-empty state. */
export function OutlineBlocks(props: OutlineBlocksProps): ReactElement | null {
  if (!hasOutlineBlocks(props.blocks)) return null
  return props.variant === 'wechat' ? <WechatOutlineBlocks {...props} /> : <XhsOutlineBlocks {...props} />
}
