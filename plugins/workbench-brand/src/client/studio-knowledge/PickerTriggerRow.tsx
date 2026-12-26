import type { RefObject } from 'react'
import { Button } from '../../../../../shared/workbench-ui/client/ui.tsx'

export interface KnowledgePickerTriggerRowProps {
  readonly compact: boolean
  readonly open: boolean
  readonly loadedCount: number
  /** Loaded references with a problem plus failed pending items (0 hides the hint). */
  readonly problemCount?: number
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
  problemCount = 0,
  panelId,
  triggerRef,
  onTriggerClick,
  onClearLoaded,
}: KnowledgePickerTriggerRowProps) {
  const triggerLabel = loadedCount > 0
    ? `知识库资料（已载入 ${loadedCount} 篇${problemCount > 0 ? `，${problemCount} 项需处理` : ''}），点击打开或收起资料选择清单`
    : '知识库资料，点击打开或收起资料选择清单'
  const clearLabel = `清除已载入的 ${loadedCount} 篇资料引用（仅当前会话，不删除知识库原件）`
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      {compact ? (
        <Button
          ref={triggerRef}
          variant="secondary"
          size="sm"
          data-studio-knowledge-trigger=""
          aria-expanded={open ? 'true' : 'false'}
          aria-controls={panelId}
          aria-label={triggerLabel}
          title="按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。"
          onClick={onTriggerClick}
        >
          <span>{loadedCount > 0 ? `知识库资料 (${loadedCount})` : '知识库资料'}</span>
        </Button>
      ) : (
        <Button
          ref={triggerRef}
          variant="secondary"
          size="sm"
          data-studio-knowledge-trigger=""
          aria-expanded={open ? 'true' : 'false'}
          aria-controls={panelId}
          aria-label={triggerLabel}
          title="按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。"
          onClick={onTriggerClick}
        >
          <span>知识库资料</span>
        </Button>
      )}
      {loadedCount > 0 ? (
        <>
          <span
            className="no996-studio__hint"
            data-studio-knowledge-loaded-count={String(loadedCount)}
            title="仅当前创作会话的引用选择；不会删除知识库原件或写入正式记忆。"
            style={{ fontSize: compact ? 12 : undefined, whiteSpace: 'nowrap' }}
          >
            {compact
              ? `已载入 ${loadedCount} 篇`
              : `已载入 ${loadedCount} 篇资料（仅当前创作会话）`}
          </span>
          {problemCount > 0 ? (
            <span
              className="no996-studio__hint"
              data-studio-knowledge-problem-count={String(problemCount)}
              title="已载入引用中有缺失、变更或核对失败的项；生成前会阻止未核对的引用。"
              style={{ color: 'var(--dsw-alias-text-warning, #b45309)' }}
            >
              {problemCount} 项需处理
            </span>
          ) : null}
          {onClearLoaded ? (
            <Button
              variant="secondary"
              tone="danger"
              size="sm"
              data-studio-knowledge-clear-loaded=""
              aria-label={clearLabel}
              title={clearLabel}
              onClick={onClearLoaded}
            >
              {compact ? '清除' : '清除已载入资料'}
            </Button>
          ) : null}
        </>
      ) : compact ? null : (
        <span className="no996-studio__hint" data-studio-knowledge-hint="">
          按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。
        </span>
      )}
    </div>
  )
}
