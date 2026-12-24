/**
 * Stateful container for the unified full-page history workspace. Owns the
 * search query, selected/focused entry, delivery-store subscription and the
 * window focus listener; the toolbar, rail and reader stay controlled.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { FileText, History } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { announceDeliveryViewed, getDeliveryState, subscribeDeliveries } from '../../../../../../../../shared/workbench-delivery-store.ts'
import { STUDIO_DELIVERY_FOCUS_EVENT, type StudioDeliveryFocusDetail } from '../../../../../../../../shared/studio-delivery.ts'
import { buildHistoryPreview } from '../history-preview.ts'
import { useRestoredBodyFit } from '../shell/surface.tsx'
import {
  filterHistoryEntries,
  findEntryDelivery,
  historySaveDisabled,
  historySaveTitle,
  historyStatusText,
  historyStatusTone,
  pickSelectedHistoryEntry,
  type StudioHistoryViewProps,
} from './model.ts'
import { HistoryToolbar } from './toolbar.tsx'
import { HistoryRail } from './rail.tsx'
import { HistoryReader } from './reader.tsx'

export interface HistoryWorkspaceProps<T> extends StudioHistoryViewProps<T> {
  readonly cssText: string
}

export function HistoryWorkspace<T>({
  pageLabel,
  entries,
  onSaveCurrent,
  onRestore,
  onDelete,
  onClear,
  status = 'unavailable',
  error = null,
  saving = false,
  conflict = false,
  onRetry,
  onContinue,
  onReference,
  onAdopt,
  cssText,
}: HistoryWorkspaceProps<T>) {
  // While history is mounted it takes the full available column; the native
  // side handles remain draggable if the user wants to narrow it again.
  useRestoredBodyFit(true)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusHistoryId, setFocusHistoryId] = useState<string | null>(null)
  const announcedViewRef = useRef(new Set<string>())
  const deliveryState = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)

  const applyFocus = useCallback((target: Partial<StudioDeliveryFocusDetail> | null | undefined): void => {
    if (!target?.historyId) return
    setFocusHistoryId(target.historyId)
    setSelectedId(target.historyId)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onFocus = (event: Event): void => {
      applyFocus((event as CustomEvent<Partial<StudioDeliveryFocusDetail>>).detail)
    }
    window.addEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
    // Navigation can dispatch before this page's history view mounts.
    const pendingFocus = (window as Window & {
      __no996DeliveryFocus?: Partial<StudioDeliveryFocusDetail> | null
    }).__no996DeliveryFocus
    applyFocus(pendingFocus)
    return () => window.removeEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
  }, [applyFocus])

  const filtered = useMemo(() => filterHistoryEntries(entries, query), [entries, query])

  const selectedEntry = useMemo(
    () => pickSelectedHistoryEntry(filtered, selectedId, focusHistoryId),
    [filtered, selectedId, focusHistoryId],
  )

  const selectedDeliveryLive = selectedEntry
    ? findEntryDelivery(selectedEntry, deliveryState.deliveries)
    : undefined

  const preview = useMemo(() => selectedEntry
    ? buildHistoryPreview(selectedEntry.pageId, selectedEntry.data, selectedEntry.source?.delivery)
    : [], [selectedEntry])

  useEffect(() => {
    if (!selectedEntry) return undefined
    const deliveryId = selectedEntry.source?.delivery?.id
    if (deliveryId && !announcedViewRef.current.has(deliveryId)) {
      announcedViewRef.current.add(deliveryId)
      announceDeliveryViewed(deliveryId)
    }
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(`[data-studio-history-entry="${CSS.escape(selectedEntry.id)}"]`)
      target?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [selectedEntry])

  const statusText = historyStatusText({ saving, conflict, status, count: entries.length })
  const statusTone = historyStatusTone({ saving, conflict, status })
  const saveDisabled = historySaveDisabled(status, saving)
  const saveTitle = historySaveTitle(status, saving)

  return (
    <section
      className="no996-history no996-studio-history"
      aria-label={`${pageLabel}历史记录`}
      data-studio-history-workspace={pageLabel}
    >
      <style data-no996-history-css="">{cssText}</style>

      <HistoryToolbar
        pageLabel={pageLabel}
        query={query}
        onQueryChange={setQuery}
        status={status}
        statusText={statusText}
        statusTone={statusTone}
        saving={saving}
        saveDisabled={saveDisabled}
        saveTitle={saveTitle}
        onSaveCurrent={onSaveCurrent}
        onClear={onClear}
        hasEntries={entries.length > 0}
      />

      {error ? (
        <div className="no996-history__alert" role="alert">
          <span>{error}。当前草稿仍保留，不会显示为已保存。</span>
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry} data-studio-history-retry="">
              重试读取
            </Button>
          ) : null}
        </div>
      ) : conflict ? (
        <div className="no996-history__alert" role="alert">
          <span>草稿已在其他窗口更新。当前人工稿未被覆盖，可继续把修改保存为新版本。</span>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="no996-history__empty" data-studio-history-empty={entries.length === 0 ? 'none' : 'search'}>
          <span className="no996-history__emptyIcon" aria-hidden="true">
            <History size={20} strokeWidth={1.65} />
          </span>
          <strong>
            {status === 'loading'
              ? '正在读取历史记录'
              : entries.length === 0 ? `暂无${pageLabel}历史版本` : '没有匹配的历史版本'}
          </strong>
          <span>
            {status === 'loading'
              ? '请稍候，正在从当前空间的业务存储读取。'
              : status === 'unavailable'
                ? '当前预览未连接业务存储；正式工作台会通过当前空间保存记录。'
                : entries.length === 0
                  ? '在创作页完成内容后，点击右上角「保存当前版本」，记录会出现在这里。'
                  : '换一个标题、成果摘要或成员名称再试。'}
          </span>
        </div>
      ) : (
        <div className="no996-history__workspace">
          <HistoryRail
            pageLabel={pageLabel}
            entries={filtered}
            totalCount={entries.length}
            selectedId={selectedEntry?.id}
            focusHistoryId={focusHistoryId}
            deliveries={deliveryState.deliveries}
            onSelect={setSelectedId}
          />

          {selectedEntry ? (
            <HistoryReader
              pageLabel={pageLabel}
              entry={selectedEntry}
              preview={preview}
              selectedDeliveryLive={selectedDeliveryLive}
              onRestore={onRestore}
              onDelete={onDelete}
              onContinue={onContinue}
              onReference={onReference}
              onAdopt={onAdopt}
            />
          ) : null}
        </div>
      )}
    </section>
  )
}
