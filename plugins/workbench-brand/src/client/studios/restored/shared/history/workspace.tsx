/**
 * Unified history workspace. It shows this page's verified completed tasks by
 * default and keeps persisted work versions as a separate, explicitly selected
 * view. Reading is exact: a missing or delayed target never falls back to
 * another version, and a delivery is marked viewed only after its verified
 * version is actually rendered as the selected reader.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { History } from 'lucide-react'
import { Button, EmptyState, Segmented } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  announceDeliveryViewed,
  getDeliveryError,
  getDeliveryLoaded,
  getDeliveryState,
  refreshDeliveries,
  startDeliveryPolling,
  subscribeDeliveries,
} from '../../../../../../../../shared/workbench-delivery-store.ts'
import { STUDIO_DELIVERY_FOCUS_EVENT, type StudioDeliveryFocusDetail } from '../../../../../../../../shared/studio-delivery.ts'
import { dispatchStudioTaskCenterOpen } from '../../../../../../../../shared/studio-task-open.ts'
import { buildHistoryPreview } from '../history-preview.ts'
import { useRestoredBodyFit } from '../shell/surface.tsx'
import { buildHistoryExportMarkdown, downloadHistoryText, historyExportFileName } from './export.ts'
import {
  filterHistoryEntries,
  findEntryDelivery,
  historySaveDisabled,
  historySaveTitle,
  historyStatusText,
  historyStatusTone,
  pickSelectedHistoryEntry,
  type StudioHistoryEntry,
  type StudioHistoryViewProps,
} from './model.ts'
import { HistoryToolbar } from './toolbar.tsx'
import { HistoryRail } from './rail.tsx'
import { HistoryReader } from './reader.tsx'
import { HistoryTaskRail } from './task-rail.tsx'
import { buildHistoryTaskGroups, filterHistoryTaskGroups, type HistoryTaskGroup } from './task-model.ts'

export interface HistoryWorkspaceProps<T> extends StudioHistoryViewProps<T> {
  readonly cssText: string
}

type HistorySection = 'tasks' | 'versions'

export function HistoryWorkspace<T>({
  pageId,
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
  const [section, setSection] = useState<HistorySection>(pageId ? 'tasks' : 'versions')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusHistoryId, setFocusHistoryId] = useState<string | null>(null)
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null)
  const [exportNotice, setExportNotice] = useState('')
  const announcedViewRef = useRef(new Set<string>())
  const lastFocusRef = useRef('')
  const exportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const deliveryState = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)
  const deliveryRefreshState = useSyncExternalStore(
    subscribeDeliveries,
    () => `${getDeliveryLoaded() ? '1' : '0'}:${getDeliveryError() ?? ''}`,
    () => '0:',
  )
  const deliveryLoaded = deliveryRefreshState.startsWith('1:')
  const deliveryError = deliveryRefreshState.slice(2)

  useEffect(() => {
    if (!pageId) return undefined
    try {
      return startDeliveryPolling()
    } catch {
      return undefined
    }
  }, [pageId])

  useEffect(() => {
    setSection(pageId ? 'tasks' : 'versions')
  }, [pageId])

  useEffect(() => () => {
    if (exportTimerRef.current) clearTimeout(exportTimerRef.current)
  }, [])

  const applyFocus = useCallback((target: Partial<StudioDeliveryFocusDetail> | null | undefined): void => {
    if (!target?.historyId) return
    if (pageId && target.pageId && target.pageId !== pageId) return
    const key = `${target.id || ''}::${target.historyId}`
    if (lastFocusRef.current === key) return
    lastFocusRef.current = key
    setQuery('')
    setSection(pageId ? 'tasks' : 'versions')
    setFocusHistoryId(target.historyId)
    setSelectedId(target.historyId)
    setSelectedDeliveryId(target.id || null)
  }, [pageId])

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
  const taskGroups = useMemo(
    () => pageId ? buildHistoryTaskGroups(deliveryState.deliveries, entries as readonly StudioHistoryEntry<unknown>[], pageId) : [],
    [pageId, deliveryState.deliveries, entries],
  )
  const visibleTasks = useMemo(() => filterHistoryTaskGroups(taskGroups, query), [taskGroups, query])
  const unreadTaskCount = useMemo(
    () => taskGroups.reduce((total, group) => total + group.unreadCount, 0),
    [taskGroups],
  )

  // Selection is exact. Entries that disappear stay unavailable rather than
  // exposing another row as if it were the target.
  const selectedEntry = useMemo(
    () => pickSelectedHistoryEntry(entries, selectedId, focusHistoryId),
    [entries, selectedId, focusHistoryId],
  )
  const selectionTarget = selectedId ?? focusHistoryId
  const selectedDeliveryLive = selectedEntry
    ? findEntryDelivery(selectedEntry, deliveryState.deliveries)
    : undefined

  const preview = useMemo(() => selectedEntry
    ? buildHistoryPreview(selectedEntry.pageId, selectedEntry.data, selectedEntry.source?.delivery)
    : [], [selectedEntry])

  const selectVersion = useCallback((id: string): void => {
    setSelectedId(id)
    setFocusHistoryId(null)
    setSelectedDeliveryId(null)
  }, [])

  const selectTaskDelivery = useCallback((
    _group: HistoryTaskGroup,
    item: HistoryTaskGroup['deliveries'][number],
  ): void => {
    setSelectedId(item.entryId ?? item.delivery.historyId)
    setFocusHistoryId(null)
    setSelectedDeliveryId(item.delivery.id)
  }, [])

  // Only a rendered, visible, explicitly selected delivery version is marked
  // viewed. Replayed focus events were already filtered by lastFocusRef.
  useEffect(() => {
    if (typeof document === 'undefined' || !selectedEntry) return undefined
    const deliveryId = selectedEntry.source?.delivery?.id
    if (!deliveryId || announcedViewRef.current.has(deliveryId)) return undefined
    let cancelled = false
    let frame = 0
    let visibilityHandler: (() => void) | null = null
    const markWhenVisible = (): void => {
      if (cancelled) return
      if (document.visibilityState === 'hidden') {
        visibilityHandler = () => {
          if (document.visibilityState !== 'visible') return
          document.removeEventListener('visibilitychange', visibilityHandler!)
          visibilityHandler = null
          frame = requestAnimationFrame(markWhenVisible)
        }
        document.addEventListener('visibilitychange', visibilityHandler, { once: true })
        return
      }
      if (announcedViewRef.current.has(deliveryId)) return
      announcedViewRef.current.add(deliveryId)
      announceDeliveryViewed(deliveryId)
    }
    frame = requestAnimationFrame(markWhenVisible)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler)
    }
  }, [selectedEntry])

  useEffect(() => {
    if (!selectedEntry) return undefined
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(`[data-studio-history-entry="${CSS.escape(selectedEntry.id)}"]`)
      target?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [selectedEntry])

  const handleExport = useCallback((entry: StudioHistoryEntry<T>): void => {
    const entryPreview = buildHistoryPreview(entry.pageId, entry.data, entry.source?.delivery)
    const ok = downloadHistoryText(historyExportFileName(entry), buildHistoryExportMarkdown(entry as StudioHistoryEntry<unknown>, entryPreview))
    setExportNotice(ok ? `已导出「${entry.title || '未命名版本'}」为 Markdown。` : '导出失败：当前浏览器未允许下载，可先复制记录内容。')
    if (exportTimerRef.current) clearTimeout(exportTimerRef.current)
    exportTimerRef.current = setTimeout(() => setExportNotice(''), 3200)
  }, [])

  const statusText = historyStatusText({ saving, conflict, status, count: entries.length })
  const statusTone = historyStatusTone({ saving, conflict, status })
  const saveDisabled = historySaveDisabled(status, saving)
  const saveTitle = historySaveTitle(status, saving)
  const showTaskView = Boolean(pageId) && section === 'tasks'

  const missingTarget = Boolean(selectionTarget && !selectedEntry)
  const missingDelivery = selectedDeliveryId
    ? deliveryState.deliveries.find((item) => item.id === selectedDeliveryId)
    : undefined
  const missingTargetText = missingDelivery
    ? `交付记录指向的版本 ${missingDelivery.historyId} 尚未在当前页面记录中找到，未打开或标记其他记录。`
    : '目标记录尚未加载或已不可用；没有打开或标记其他版本。'

  return (
    <section
      className="no996-history no996-studio-history"
      aria-label={`${pageLabel}历史记录`}
      data-studio-history-workspace={pageLabel}
      data-history-section={showTaskView ? 'tasks' : 'versions'}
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

      {pageId ? (
        <div className="no996-history__scopeBar" data-studio-history-scope={pageId}>
          <Segmented
            appearance="toolbar"
            mode="tabs"
            size="sm"
            ariaLabel="历史记录类型"
            value={section}
            options={[
              { value: 'tasks', label: `已完成任务 (${taskGroups.length})` },
              { value: 'versions', label: `作品版本 (${entries.length})` },
            ]}
            onChange={(value) => setSection(value === 'versions' ? 'versions' : 'tasks')}
          />
          <span className="no996-history__scopeMeta" data-studio-history-counts={taskGroups.length}>
            任务 {taskGroups.length} · 版本 {entries.length} · 未读 {unreadTaskCount}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => dispatchStudioTaskCenterOpen({ status: 'completed', pageId })}
            data-studio-history-open-tasks=""
          >
            全部已完成任务
          </Button>
        </div>
      ) : null}

      {exportNotice ? (
        <p className="no996-history__exportNotice" role="status" data-studio-history-export-notice="">{exportNotice}</p>
      ) : null}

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

      {deliveryError && pageId ? (
        <div className="no996-history__alert" role="alert" data-studio-history-delivery-error="">
          <span>交付记录暂未读取成功：{deliveryError}。已展示的版本仍可读，不会把其他版本代替目标交付。</span>
          <Button variant="secondary" size="sm" onClick={() => { void refreshDeliveries() }}>重试交付读取</Button>
        </div>
      ) : null}

      {showTaskView ? (
        <div className="no996-history__workspace no996-history__workspace--tasks">
          {taskGroups.length === 0 && !deliveryLoaded && !deliveryError ? (
            <div className="no996-history__empty" data-studio-history-tasks-loading="">
              <span className="no996-history__emptyIcon" aria-hidden="true"><History size={20} strokeWidth={1.65} /></span>
              <strong>正在读取本页已完成任务</strong>
              <span>交付记录来自当前空间已有的 Studio 交付台账，不会创建任务或触发模型。</span>
            </div>
          ) : visibleTasks.length === 0 ? (
            <EmptyState
              compact
              title={taskGroups.length === 0 ? '本页暂无已完成任务' : '没有匹配的已完成任务'}
              hint={taskGroups.length === 0
                ? '团队任务核验交付后会出现在这里；独立 AI 运行与手动保存只保留为作品版本。'
                : '换一个任务标题、成员或交付名称再试。'}
              action={taskGroups.length === 0
                ? <Button variant="secondary" size="sm" onClick={() => setSection('versions')}>查看作品版本</Button>
                : undefined}
            />
          ) : (
            <>
              <HistoryTaskRail
                pageLabel={pageLabel}
                groups={visibleTasks}
                selectedDeliveryId={selectedDeliveryId}
                selectedHistoryId={selectedEntry?.id ?? null}
                onSelectDelivery={selectTaskDelivery}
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
                  onExport={handleExport}
                />
              ) : missingTarget ? (
                <div className="no996-history__empty" role="status" data-studio-history-target-missing="">
                  <strong>目标版本暂不可用</strong>
                  <span>{missingTargetText}</span>
                  {onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>重试读取</Button> : null}
                </div>
              ) : (
                <div className="no996-history__empty" data-studio-history-no-selection="">
                  <strong>选择一项交付查看当时版本</strong>
                  <span>展开任务并点具体交付，才会读取对应版本；查看不等于采用。</span>
                </div>
              )}
            </>
          )}
        </div>
      ) : filtered.length === 0 ? (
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
            onSelect={selectVersion}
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
              onExport={handleExport}
            />
          ) : missingTarget ? (
            <div className="no996-history__empty" role="status" data-studio-history-target-missing="">
              <strong>目标版本暂不可用</strong>
              <span>{missingTargetText}</span>
              {onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>重试读取</Button> : null}
            </div>
          ) : (
            <div className="no996-history__empty" data-studio-history-no-selection="">
              <strong>选择一条版本查看</strong>
              <span>旧版本保持只读；恢复、采用、引用和导出会分别执行，不会自动覆盖当前草稿。</span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
