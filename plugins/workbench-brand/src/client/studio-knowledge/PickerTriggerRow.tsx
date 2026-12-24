import type { RefObject } from 'react'
import { Button, Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'

export interface KnowledgePickerTriggerRowProps {
  readonly compact: boolean
  readonly open: boolean
  readonly loadedCount: number
  readonly panelId: string
  readonly triggerRef: RefObject<HTMLButtonElement>
  readonly onTriggerClick: () => void
  readonly onClearLoaded?: () => void
}

/** Controlled trigger + status row. Performs no data access. */
export function KnowledgePickerTriggerRow({
  compact,
  open,
  loadedCount,
  panelId,
  triggerRef,
  onTriggerClick,
  onClearLoaded,
}: KnowledgePickerTriggerRowProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: compact ? 'nowrap' : 'wrap' }}>
      {compact ? (
        <Button
          ref={triggerRef}
          variant="secondary"
          size="sm"
          data-studio-knowledge-trigger=""
          aria-expanded={open ? 'true' : 'false'}
          aria-controls={panelId}
          title="按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。"
          onClick={onTriggerClick}
        >
          <span>{loadedCount > 0 ? `知识库资料 (${loadedCount})` : '知识库资料'}</span>
        </Button>
      ) : (
        <Pressable
          ref={triggerRef}
          className="no996-studio__btn no996-studio__btn--small"
          data-studio-knowledge-trigger=""
          aria-expanded={open ? 'true' : 'false'}
          aria-controls={panelId}
          title="按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。"
          onClick={onTriggerClick}
        >
          <span>知识库资料</span>
        </Pressable>
      )}
      {loadedCount > 0 ? (
        compact ? (
          <span
            data-studio-knowledge-loaded-count={String(loadedCount)}
            style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}
          >
            已载入 {loadedCount} 篇资料（仅当前创作会话）
          </span>
        ) : (
          <>
            <span
              className="no996-studio__hint"
              data-studio-knowledge-loaded-count={String(loadedCount)}
            >
              已载入 {loadedCount} 篇资料（仅当前创作会话）
            </span>
            {onClearLoaded ? (
              <Pressable
                className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                data-studio-knowledge-clear-loaded=""
                onClick={onClearLoaded}
              >
                清除已载入资料
              </Pressable>
            ) : null}
          </>
        )
      ) : compact ? null : (
        <span className="no996-studio__hint" data-studio-knowledge-hint="">
          按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。
        </span>
      )}
    </div>
  )
}
