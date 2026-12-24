/**
 * Controlled toolbar for the unified history workspace: search field, live
 * status text and save/clear actions. All state and side effects stay in the
 * workspace container.
 */
import { Plus, Trash2 } from 'lucide-react'
import { Button, SearchField } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioHistoryStatus } from './model.ts'

export interface HistoryToolbarProps {
  readonly pageLabel: string
  readonly query: string
  readonly onQueryChange: (query: string) => void
  readonly status: StudioHistoryStatus
  readonly statusText: string
  readonly statusTone: string
  readonly saving: boolean
  readonly saveDisabled: boolean
  readonly saveTitle: string
  readonly onSaveCurrent: () => void
  readonly onClear?: () => void
  readonly hasEntries: boolean
}

export function HistoryToolbar({
  pageLabel,
  query,
  onQueryChange,
  status,
  statusText,
  statusTone,
  saving,
  saveDisabled,
  saveTitle,
  onSaveCurrent,
  onClear,
  hasEntries,
}: HistoryToolbarProps) {
  return (
    <header className="no996-history__toolbar">
      <SearchField
        className="no996-history__search"
        value={query}
        onChange={onQueryChange}
        placeholder={`搜索${pageLabel}历史…`}
        ariaLabel={`搜索${pageLabel}历史`}
        allowClear={false}
      />
      <span className="no996-history__status" role="status" aria-live="polite" data-studio-history-status={status}>
        <i className={`no996-history__statusDot ${statusTone}`} aria-hidden="true" />
        {statusText}
      </span>
      <div className="no996-history__tools">
        <Button
          variant="primary"
          size="sm"
          onClick={onSaveCurrent}
          disabled={saveDisabled}
          title={saveTitle}
          data-studio-history-save=""
        >
          <Plus size={14} strokeWidth={2} aria-hidden="true" />
          <span>{saving ? '正在保存…' : '保存当前版本'}</span>
        </Button>
        {onClear && hasEntries ? (
          <Button tone="danger"
            variant="secondary"
            size="sm"
            onClick={onClear}
            title="清空本页历史版本，不影响当前草稿和原会话"
            data-studio-history-clear=""
          >
            <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
            <span>清空记录</span>
          </Button>
        ) : null}
      </div>
    </header>
  )
}
