/**
 * Shared history confirmation dialog and page style bundle for both script
 * pages. Kept separate from the page entry so it stays under the file gate.
 */
import { ConfirmDialog } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioHistoryEntry } from '../shared/history.tsx'
import restoredCss from '../shared/restored.css'
import scriptLabCss from '../script-lab.css'
import scriptLabSharedCss from '../shared/shared-controls.css'

export const RESTORED_PAGE_CSS = `${restoredCss}\n${scriptLabCss}\n${scriptLabSharedCss}`

export type HistoryConfirm<T> =
  | { readonly kind: 'restore'; readonly entry: StudioHistoryEntry<T> }
  | { readonly kind: 'delete'; readonly id: string }
  | { readonly kind: 'clear' }

interface HistoryConfirmCopy {
  readonly title: string
  readonly message: string
  readonly confirmLabel: string
  readonly tone: 'default' | 'danger'
}

function historyConfirmCopy<T>(pending: HistoryConfirm<T>): HistoryConfirmCopy {
  if (pending.kind === 'restore') {
    return {
      title: '恢复历史版本为当前稿？',
      message: '恢复为创作副本会替换当前页面内容；原历史版本不会改变。当前页面未保存的修改会被替换。',
      confirmLabel: '恢复为草稿',
      tone: 'default',
    }
  }
  if (pending.kind === 'delete') {
    return {
      title: '删除这条历史版本？',
      message: '仅删除该历史版本；原会话与附件不受影响，删除后不可在本页恢复。',
      confirmLabel: '删除版本',
      tone: 'danger',
    }
  }
  return {
    title: '清空本页历史版本？',
    message: '当前草稿和原会话不会被删除；清空后本页历史版本不可恢复。',
    confirmLabel: '清空历史',
    tone: 'danger',
  }
}

/** Shared Dialog confirmation for destructive history actions (cancel is explicit). */
export function ScriptHistoryConfirm<T>({
  pending,
  onCancel,
  onConfirm,
}: {
  readonly pending: HistoryConfirm<T> | null
  readonly onCancel: () => void
  readonly onConfirm: (action: HistoryConfirm<T>) => void
}) {
  const copy = pending ? historyConfirmCopy(pending) : null
  return (
    <ConfirmDialog
      open={pending !== null}
      onClose={onCancel}
      onConfirm={() => {
        if (pending) onConfirm(pending)
      }}
      title={copy?.title ?? ''}
      message={copy?.message ?? ''}
      confirmLabel={copy?.confirmLabel}
      cancelLabel="取消"
      tone={copy?.tone ?? 'danger'}
    />
  )
}
