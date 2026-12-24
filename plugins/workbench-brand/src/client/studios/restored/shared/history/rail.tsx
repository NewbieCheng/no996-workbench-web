/**
 * Controlled version rail for the unified history workspace. Renders the
 * filtered entries and reports selection; filtering, focus and delivery-state
 * reads stay in the workspace container.
 */
import {
  findEntryDelivery,
  isDeliveryEntry,
  isUnreadDeliveryEntry,
  sourceLabel,
  type StudioHistoryEntry,
} from './model.ts'
import type { StudioDelivery } from '../../../../../../../../shared/studio-delivery.ts'
import { Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { historyEntrySummary, historyEntryTitle } from './format.ts'

export interface HistoryRailProps<T> {
  readonly pageLabel: string
  readonly entries: readonly StudioHistoryEntry<T>[]
  readonly totalCount: number
  readonly selectedId: string | undefined
  readonly focusHistoryId: string | null
  readonly deliveries: readonly StudioDelivery[]
  readonly onSelect: (id: string) => void
}

export function HistoryRail<T>({
  pageLabel,
  entries,
  totalCount,
  selectedId,
  focusHistoryId,
  deliveries,
  onSelect,
}: HistoryRailProps<T>) {
  return (
    <aside className="no996-history__rail" aria-label={`${pageLabel}版本列表`}>
      <div className="no996-history__railHead">
        <span>版本记录</span>
        <span className="no996-history__railCount">
          {entries.length === totalCount ? `${totalCount} 条` : `${entries.length} / ${totalCount} 条`}
        </span>
      </div>
      <div className="no996-history__list" role="listbox" aria-label="选择要查看的历史版本">
        {entries.map((entry) => {
          const active = selectedId === entry.id
          const isDelivery = isDeliveryEntry(entry)
          const unread = isUnreadDeliveryEntry(entry, deliveries)
          return (
            <Pressable
              key={entry.id}
              role="option"
              aria-selected={active}
              className="no996-history__item"
              data-studio-history-entry={entry.id}
              data-studio-history-focus={focusHistoryId === entry.id && active ? 'true' : undefined}
              data-history-unread={isDelivery && unread ? 'true' : undefined}
              onClick={() => onSelect(entry.id)}
            >
              <span className="no996-history__itemMeta">
                <time className="no996-history__itemTime" dateTime={new Date(entry.savedAt).toISOString()}>
                  {new Date(entry.savedAt).toLocaleString([], {
                    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
                  })}
                </time>
                <span className="no996-history__itemTags">
                  {isDelivery && unread ? <span className="no996-history__tag no996-history__tag--unread">新交付</span> : null}
                  {entry.source?.execution?.adoption === 'adopted'
                    ? <span className="no996-history__tag">已采用</span>
                    : entry.source?.execution?.adoption === 'candidate' && !isDelivery
                      ? <span className="no996-history__tag">候选</span>
                      : null}
                  <span className={`no996-history__tag${entry.source?.kind === 'ai' || isDelivery ? ' no996-history__tag--ai' : ''}`}>
                    {isDelivery ? 'AI 交付' : sourceLabel(entry.source)}
                  </span>
                </span>
              </span>
              <span className="no996-history__itemTitle">{historyEntryTitle(entry)}</span>
              {historyEntrySummary(entry) ? (
                <span className="no996-history__itemSummary">{historyEntrySummary(entry)}</span>
              ) : null}
            </Pressable>
          )
        })}
      </div>
    </aside>
  )
}
