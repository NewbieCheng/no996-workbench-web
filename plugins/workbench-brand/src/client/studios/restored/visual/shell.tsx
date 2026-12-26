/**
 * 视觉创作页共享受控外壳：顶栏 / 分栏容器与历史视图。
 *
 * 只接收展示 props 与回调；草稿、执行与历史写入由页面 / Hook 负责。
 */
import { useEffect, useId, type ReactNode } from 'react'
import { acquireSharedStyle, Button } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import restoredCss from '../shared/restored.css'
import visualCss from '../visual-studios.css'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  useRestoredStyle,
} from '../shared/restored.tsx'
import { StudioHistoryView } from '../shared/history.tsx'
import type { VisualPageId } from '../../pages/visual-model.ts'
import type { VisualDraftController, VisualHistoryActions } from './config.ts'
export function VisualShell({
  pageId,
  title,
  leading,
  compact,
  connected,
  reason,
  saving = false,
  onSaveDraft,
  onBack,
  children,
}: {
  pageId: VisualPageId
  title: string
  leading: ReactNode
  compact?: ReactNode
  connected: boolean
  reason?: string
  saving?: boolean
  onSaveDraft: () => void
  onBack?: () => void
  children: ReactNode
}) {
  const titleId = useId()
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('visual-studios', `${restoredCss}\n${visualCss}`)
  return (
    <RestoredRoot pageId={pageId} labelledBy={titleId}>
      <RestoredHeader
        title={title}
        titleId={titleId}
        aiStatus={connected ? 'ready' : 'unavailable'}
        aiStatusTitle={connected ? '已连接 AI 执行' : (reason || '未连接 AI 执行')}
        leading={leading}
        compact={compact}
        actions={
          <Button variant="primary" size="sm" onClick={onSaveDraft} disabled={saving} aria-busy={saving || undefined}>
            {saving ? '正在保存…' : '保存草稿'}
          </Button>
        }
        onBack={onBack}
      />
      <RestoredBody>
        <div className="rv-wrap">{children}</div>
      </RestoredBody>
    </RestoredRoot>
  )
}

export function VisualHistoryView<T extends object>({
  pageId,
  pageLabel,
  draft,
  historyActions,
  onSaveCurrent,
}: {
  readonly pageId?: VisualPageId
  readonly pageLabel: string
  readonly draft: VisualDraftController<T>
  readonly historyActions: VisualHistoryActions<T>
  readonly onSaveCurrent: () => void
}) {
  const history = draft.history
  return (
    <StudioHistoryView
      pageId={pageId}
      pageLabel={pageLabel}
      entries={history.entries}
      status={history.status}
      error={history.error}
      saving={history.saving}
      conflict={history.conflict}
      onSaveCurrent={onSaveCurrent}
      onRetry={() => void history.reload()}
      onRestore={historyActions.restoreEntry}
      onAdopt={(entry) => void historyActions.adoptEntry(entry)}
      onContinue={historyActions.handleContinue}
      onReference={(entry) => void historyActions.handleReference(entry)}
      onDelete={(id) => void historyActions.handleDelete(id)}
      onClear={() => void historyActions.handleClear()}
    />
  )
}
