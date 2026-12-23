/**
 * L4 Fork SidebarRoot — native React replacement for @deepseek-ai/dsh-client-ui-sidebar.
 *
 * Implements the unified No996 Design Kit sidebar:
 *   - Unified open-source `lucide-react` icons (16px, strokeWidth 1.75) +
 *     3 official colored platform SVGs (小红书 / 公众号 / 朋友圈)
 *   - Segmented `[ 工作台 | 工作区 ]` tab switcher eliminating duplicated
 *     `工作区` / `默认工作区` blocks while giving workspaces full height
 *   - Drag-and-drop card-kit reordering within & across groups (+ Alt+↑/↓)
 *   - Compact RotateCcw reset button in the footer (only when customized)
 *   - 64px collapsed icon rail + seamless Light & Dark official theme sync
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type DragEvent, type KeyboardEvent } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Plus,
  Puzzle,
  UnifiedGroupIcon,
  renderUnifiedPanelIcon,
} from './icons.tsx'
import {
  SIDEBAR_BUCKETS,
  createEmptyLayout,
  isDynamicExtensionPanel,
  isSidebarPanelHidden,
  latestUnreadDeliveryForPage,
  markExtensionSeen,
  movePanelItem,
  readSeenExtensionIds,
  readSidebarLayout,
  resolveGroupedPanels,
  studioPageIdForPanel,
  toggleBucketCollapsed,
  totalUnreadForEntries,
  unreadCountForPanel,
  writeSidebarLayout,
  type SidebarBucketId,
  type SidebarLayoutState,
  type SidebarPanelEntry,
} from './model.ts'
import { StudioDeliveryOverlay } from './StudioDeliveryOverlay.tsx'
import { ROW_BADGES, readActiveTab, writeActiveTab, type InstalledExtensionBundle, type SidebarSpaceInfo, type SidebarTabId } from './sidebar/sidebar-config.ts'
import { adjacentMoveTarget, dropPositionAt, resolveDraggedId, type DropIndicator } from './sidebar/drag.ts'
import { matchesSearchQuery, normalizeSearchQuery, stepSearchIndex } from './sidebar/search.ts'
import { useDismissableLayers, useSearchShortcut, useSidebarSpaceInfo } from './sidebar/hooks.ts'
import { ChevronIcon } from './sidebar/chrome-icons.tsx'
import { SidebarHeader } from './sidebar/SidebarHeader.tsx'
import { SidebarWorkspacesTab } from './sidebar/SidebarWorkspacesTab.tsx'
import { SidebarFooter } from './sidebar/SidebarFooter.tsx'
import { SidebarTopbar } from './sidebar/SidebarTopbar.tsx'
import { readOfficialSidebarWidth, shouldRestoreCollapsedSidebar } from './sidebar/collapse-state.ts'
import {
  getDeliveryState,
  refreshDeliveries,
  requestOpenDelivery,
  startDeliveryPolling,
  subscribeDeliveries,
} from '../../../../shared/workbench-delivery-store.ts'
import { STUDIO_DELIVERY_EVENT } from '../../../../shared/studio-delivery.ts'

export type { InstalledExtensionBundle, SidebarTabId } from './sidebar/sidebar-config.ts'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export interface SidebarRootProps {
  collapsed?: boolean
  width?: number
  drawer?: boolean
  animating?: boolean
  startSession?: (workspaceId?: string) => void
  toggleSidebar?: () => void
  selectPanel?: (id: string | null) => void
  openNativeSettings?: () => void
  openPluginsPanel?: () => void
  setThemePreference?: (mode: 'light' | 'dark') => void
  openSplitChat?: (destination: 'sidebar' | 'float') => void
  toggleSplitChat?: () => void
  createAndOpenSplitChat?: () => void | Promise<void>
  usePanels: <T>(selector: (panels: readonly SidebarPanelEntry[]) => T) => T
  useInstalledBundles?: <T>(selector: (bundles: readonly InstalledExtensionBundle[]) => T) => T
  usePanelInfo: <T>(selector: (info: { activePanelId: string | null }) => T) => T
  useColorScheme?: <T>(selector: (scheme: 'light' | 'dark') => T) => T
  renderSlot: (name: string, props?: Record<string, unknown>, options?: Record<string, unknown>) => any
  renderFactorySlot: (name: string, props?: Record<string, unknown>) => any
  sectionHookContext: Record<string, unknown>
}

export function SidebarRoot({
  collapsed = false,
  width = 248,
  drawer = false,
  animating = false,
  toggleSidebar,
  selectPanel,
  openNativeSettings,
  openPluginsPanel,
  setThemePreference,
  openSplitChat,
  toggleSplitChat,
  createAndOpenSplitChat,
  usePanels,
  useInstalledBundles,
  usePanelInfo,
  useColorScheme,
  renderSlot,
  renderFactorySlot,
  sectionHookContext,
}: SidebarRootProps) {
  const wide = drawer || !collapsed
  const panels = usePanels((snapshot) => snapshot)
  const useBundles = useInstalledBundles ?? (<T,>(selector: (bundles: readonly InstalledExtensionBundle[]) => T) => selector([]))
  const installedBundles = useBundles((snapshot) => snapshot)
  const activePanelId = usePanelInfo((info) => info.activePanelId)
  const deliveryState = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)
  const unreadByPage = deliveryState.unreadByPage

  const [activeTab, setActiveTab] = useState<SidebarTabId>(() => readActiveTab())
  const [layout, setLayout] = useState<SidebarLayoutState>(() => readSidebarLayout())
  const [seenExtIds, setSeenExtIds] = useState<string[]>(() => readSeenExtensionIds())
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [viewMenuOpen, setViewMenuOpen] = useState(false)
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false)
  const [splitMenuOpen, setSplitMenuOpen] = useState(false)
  const [spaceMenuOpen, setSpaceMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchIndex, setSearchIndex] = useState(0)
  const useScheme = useColorScheme ?? (<T,>(selector: (scheme: 'light' | 'dark') => T) => selector('light'))
  const themeMode = useScheme((scheme) => scheme)
  const viewMenuRef = useRef<HTMLDivElement | null>(null)
  const settingsMenuRef = useRef<HTMLDivElement | null>(null)
  const splitMenuRef = useRef<HTMLDivElement | null>(null)
  const spaceMenuRef = useRef<HTMLDivElement | null>(null)
  const searchWrapRef = useRef<HTMLDivElement | null>(null)
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const spaceInfo: SidebarSpaceInfo | null = useSidebarSpaceInfo()
  const restoredCollapseRef = useRef(false)
  const toggleSidebarRef = useRef(toggleSidebar)
  toggleSidebarRef.current = toggleSidebar

  // The official layout stores collapsed as width 0 in `dsh.layout.widths`
  // but hydrates non-positive widths back to 280. Replay one official toggle
  // before paint when the persisted layout says collapsed on desktop, so the
  // single official layout store stays authoritative and updates main panel.
  useIsomorphicLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined
    const tryRestore = () => {
      if (restoredCollapseRef.current) return
      const toggle = toggleSidebarRef.current
      if (typeof toggle !== 'function') return
      if (!shouldRestoreCollapsedSidebar({
        storedWidth: readOfficialSidebarWidth(),
        viewportWidth: window.innerWidth,
        collapsed,
      })) return
      restoredCollapseRef.current = true
      toggle()
    }
    tryRestore()
    if (restoredCollapseRef.current) return undefined
    window.addEventListener('resize', tryRestore)
    return () => window.removeEventListener('resize', tryRestore)
  }, [collapsed])

  // One read-only poll for this mounted sidebar. Its disposer is returned to
  // React so no timer/listener outlives the shell.
  useEffect(() => {
    const stopDeliveryPolling = startDeliveryPolling()
    return stopDeliveryPolling
  }, [])

  // The brand bundle owns its own store copy; when it records a viewed /
  // adopted delivery it announces the change. Refresh this copy immediately
  // instead of waiting for the next poll tick.
  useEffect(() => {
    const onDeliveryChange = () => { void refreshDeliveries() }
    window.addEventListener(STUDIO_DELIVERY_EVENT, onDeliveryChange)
    return () => window.removeEventListener(STUDIO_DELIVERY_EVENT, onDeliveryChange)
  }, [])

  const openSearchShortcut = useCallback(() => {
    setSearchOpen(true)
    setSearchIndex(0)
    requestAnimationFrame(() => searchInputRef.current?.focus())
  }, [])
  useSearchShortcut(openSearchShortcut)

  const applyThemeMode = useCallback((mode: 'light' | 'dark') => {
    setThemePreference?.(mode)
    setSettingsMenuOpen(false)
  }, [setThemePreference])

  const closeAllMenus = useCallback(() => {
    setViewMenuOpen(false)
    setSettingsMenuOpen(false)
    setSplitMenuOpen(false)
    setSpaceMenuOpen(false)
    setSearchOpen(false)
  }, [])

  const onOutsidePointerDown = useCallback((target: Node) => {
    if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) {
      setViewMenuOpen(false)
    }
    if (settingsMenuOpen && settingsMenuRef.current && !settingsMenuRef.current.contains(target)) {
      setSettingsMenuOpen(false)
    }
    if (splitMenuOpen && splitMenuRef.current && !splitMenuRef.current.contains(target)) {
      setSplitMenuOpen(false)
    }
    if (spaceMenuOpen && spaceMenuRef.current && !spaceMenuRef.current.contains(target)) {
      setSpaceMenuOpen(false)
    }
    if (searchOpen && searchWrapRef.current && !searchWrapRef.current.contains(target)) {
      setSearchOpen(false)
    }
  }, [viewMenuOpen, settingsMenuOpen, splitMenuOpen, spaceMenuOpen, searchOpen])

  useDismissableLayers({
    anyOpen: viewMenuOpen || settingsMenuOpen || splitMenuOpen || spaceMenuOpen || searchOpen,
    onOutsidePointerDown,
    onEscape: closeAllMenus,
  })

  const handleOpenNativeSettings = useCallback(() => {
    if (openNativeSettings) {
      openNativeSettings()
      return
    }
    const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform)
    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: ',',
      code: 'Comma',
      ctrlKey: !isMac,
      metaKey: isMac,
      altKey: true,
      bubbles: true,
      cancelable: true,
    }))
  }, [openNativeSettings])

  useEffect(() => {
    writeSidebarLayout(layout)
  }, [layout])

  useEffect(() => {
    writeActiveTab(activeTab)
  }, [activeTab])

  const grouped = useMemo(() => resolveGroupedPanels(panels, layout), [panels, layout])
  const collapsedSet = useMemo(() => new Set(layout.collapsedBuckets), [layout.collapsedBuckets])

  const dynamicExtPanels = useMemo(
    () => panels.filter((entry) => !isSidebarPanelHidden(entry) && isDynamicExtensionPanel(entry)),
    [panels],
  )
  const unseenExtSet = useMemo(
    () => new Set(dynamicExtPanels.filter((entry) => !seenExtIds.includes(entry.id)).map((entry) => entry.id)),
    [dynamicExtPanels, seenExtIds],
  )
  const configOnlyBundles = useMemo(() => {
    const panelNames = new Set(panels.map((p) => p.label.toLowerCase()))
    return installedBundles.filter((bundle) => {
      if (bundle.name === '@newbiecheng/dsh-no996-editor' && panels.some((p) => p.id === 'no996-openfilm')) return false
      return !panelNames.has(bundle.label.toLowerCase())
    })
  }, [installedBundles, panels])

  useEffect(() => {
    if (unseenExtSet.size === 0) return
    setLayout((prev) => {
      if (!prev.collapsedBuckets.includes('extensions')) return prev
      return { ...prev, collapsedBuckets: prev.collapsedBuckets.filter((id) => id !== 'extensions') }
    })
  }, [unseenExtSet])

  const handleSelectPanel = useCallback((id: string) => {
    if (isDynamicExtensionPanel({ id, order: 0, label: panels.find((p) => p.id === id)?.label ?? id })) {
      setSeenExtIds((prev) => markExtensionSeen(prev, id))
    }
    selectPanel?.(id)
  }, [panels, selectPanel])

  // A creative page with unread deliveries opens its latest unread history
  // entry directly through the existing delivery navigation seam; pages
  // without unread count keep the ordinary selectPanel behaviour.
  const openPanelEntry = useCallback((entry: Pick<SidebarPanelEntry, 'id' | 'label'>) => {
    const pageId = studioPageIdForPanel(entry)
    const unread = unreadCountForPanel(entry, unreadByPage)
    if (pageId && unread > 0) {
      const latest = latestUnreadDeliveryForPage(deliveryState.deliveries, pageId)
      if (latest) {
        requestOpenDelivery(latest)
        return
      }
    }
    handleSelectPanel(entry.id)
  }, [deliveryState.deliveries, unreadByPage, handleSelectPanel])

  const openWorkbench = useCallback(() => {
    setActiveTab('workbench')
    selectPanel?.('no996.workbench')
  }, [selectPanel])

  const handleToggleBucket = useCallback((bucketId: SidebarBucketId) => {
    setLayout((prev) => toggleBucketCollapsed(prev, bucketId))
  }, [])

  const handleResetLayout = useCallback(() => {
    setLayout(createEmptyLayout())
  }, [])

  const clearDrag = useCallback(() => {
    setDraggingId(null)
    setDropIndicator(null)
  }, [])

  const commitMove = useCallback(
    (sourceId: string, bucket: SidebarBucketId, targetId: string | null, position: 'before' | 'after') => {
      setLayout((prev) => movePanelItem(panels, prev, sourceId, bucket, targetId, position))
      clearDrag()
    },
    [panels, clearDrag],
  )

  const handleRowDragStart = (event: DragEvent<HTMLElement>, id: string) => {
    if (!wide) {
      event.preventDefault()
      return
    }
    setDraggingId(id)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', id)
  }

  const handleRowDragOver = (event: DragEvent<HTMLDivElement>, bucket: SidebarBucketId, targetId: string) => {
    if (!draggingId || draggingId === targetId) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
    const rect = event.currentTarget.getBoundingClientRect()
    const position = dropPositionAt(event.clientY, rect.top, rect.height)
    setDropIndicator({ bucket, targetId, position })
  }

  const handleRowDrop = (event: DragEvent<HTMLDivElement>, bucket: SidebarBucketId, targetId: string) => {
    event.preventDefault()
    event.stopPropagation()
    const sourceId = resolveDraggedId(draggingId, event.dataTransfer.getData('text/plain'))
    if (!sourceId || sourceId === targetId) {
      clearDrag()
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const position = dropPositionAt(event.clientY, rect.top, rect.height)
    commitMove(sourceId, bucket, targetId, position)
  }

  const handleBucketDragOver = (event: DragEvent<HTMLElement>, bucket: SidebarBucketId) => {
    if (!draggingId) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setDropIndicator({ bucket, targetId: null, position: 'after' })
  }

  const handleBucketDrop = (event: DragEvent<HTMLElement>, bucket: SidebarBucketId) => {
    event.preventDefault()
    const sourceId = resolveDraggedId(draggingId, event.dataTransfer.getData('text/plain'))
    if (!sourceId) {
      clearDrag()
      return
    }
    commitMove(sourceId, bucket, null, 'after')
  }

  const handleRowKeyDown = (event: KeyboardEvent<HTMLButtonElement>, bucket: SidebarBucketId, id: string) => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    const items = grouped[bucket]
    const target = adjacentMoveTarget(items, id, event.key === 'ArrowUp' ? -1 : 1)
    if (!target) return
    event.preventDefault()
    commitMove(id, bucket, target.id, event.key === 'ArrowUp' ? 'before' : 'after')
  }

  const renderRow = (entry: SidebarPanelEntry, bucket: SidebarBucketId, indented = false) => {
    const active = entry.id === activePanelId
    const isDragging = draggingId === entry.id
    const isBefore = dropIndicator?.bucket === bucket && dropIndicator.targetId === entry.id && dropIndicator.position === 'before'
    const isAfter = dropIndicator?.bucket === bucket && dropIndicator.targetId === entry.id && dropIndicator.position === 'after'
    const badge = ROW_BADGES.get(entry.label) ?? (unseenExtSet.has(entry.id) ? 'new' : undefined)
    const isDynamic = isDynamicExtensionPanel(entry)
    const unifiedIcon = isDynamic ? null : renderUnifiedPanelIcon(entry.label, wide ? 16 : 18)
    const studioPageId = studioPageIdForPanel(entry)
    const unread = unreadCountForPanel(entry, unreadByPage)

    return (
      <div
        key={entry.id}
        draggable={wide}
        className={`no996-l4-rowWrap${isBefore ? ' is-drop-before' : ''}${isAfter ? ' is-drop-after' : ''}${isDragging ? ' is-dragging' : ''}`}
        onDragStart={(event) => handleRowDragStart(event, entry.id)}
        onDragEnd={clearDrag}
        onDragOver={(event) => handleRowDragOver(event, bucket, entry.id)}
        onDrop={(event) => handleRowDrop(event, bucket, entry.id)}
      >
        <Tooltip label={entry.label} side="right" portal disabled={wide}>
          <button
            type="button"
            className={`no996-l4-row${indented ? ' is-indented' : ''}${active ? ' is-active' : ''}`}
            data-no996-panel-id={entry.id}
            data-delivery-page-id={studioPageId ?? undefined}
            aria-current={active ? 'page' : undefined}
            aria-label={unread > 0 ? `${entry.label}，${unread} 项未读` : entry.label}
            onClick={() => openPanelEntry(entry)}
            onKeyDown={(event) => handleRowKeyDown(event, bucket, entry.id)}
          >
            <span className="no996-l4-row__icon" aria-hidden="true">
              {unifiedIcon
                ?? renderFactorySlot('sidebar.panel.icon', { id: entry.id, size: wide ? 16 : 18, active })
                ?? <Puzzle size={wide ? 16 : 18} strokeWidth={1.75} aria-hidden="true" />}
              {!wide && unread > 0 ? (
                <span
                  className="no996-l4-row__unreadDot"
                  data-delivery-unread-dot={unread}
                  data-delivery-page-id={studioPageId ?? undefined}
                  aria-hidden="true"
                />
              ) : null}
            </span>
            {wide ? <span className="no996-l4-row__label">{entry.label}</span> : null}
            {wide && unread > 0 ? (
              <span
                className="no996-l4-unread no996-l4-row__unread"
                data-delivery-unread={unread}
                data-delivery-page-id={studioPageId ?? undefined}
                aria-label={`${unread} 项未读`}
                title={`${unread} 项未读`}
              >
                {unread}
              </span>
            ) : wide && badge ? (
              <span className={`no996-l4-badge no996-l4-badge--${badge}`}>
                {badge === 'new' ? 'NEW' : 'BETA'}
              </span>
            ) : null}
          </button>
        </Tooltip>
      </div>
    )
  }

  const normalizedQuery = normalizeSearchQuery(searchQuery)

  const searchResults = useMemo(() => {
    const bucketLabels = new Map<SidebarBucketId, string>(SIDEBAR_BUCKETS.map((b) => [b.id, b.label]))
    const flat: Array<{
      id: string
      label: string
      group: string
      badge?: 'new' | 'beta'
      unread: number
      studioPageId: string | null
    }> = []
    for (const bucket of SIDEBAR_BUCKETS) {
      for (const entry of grouped[bucket.id]) {
        if (matchesSearchQuery(normalizedQuery, entry.label, bucketLabels.get(bucket.id) ?? '')) {
          flat.push({
            id: entry.id,
            label: entry.label,
            group: bucketLabels.get(bucket.id) ?? '',
            badge: ROW_BADGES.get(entry.label) ?? (unseenExtSet.has(entry.id) ? 'new' : undefined),
            unread: unreadCountForPanel(entry, unreadByPage),
            studioPageId: studioPageIdForPanel(entry),
          })
        }
      }
    }
    for (const bundle of configOnlyBundles) {
      if (matchesSearchQuery(normalizedQuery, bundle.label, bundle.name, '插件拓展')) {
        flat.push({
          id: 'plugins',
          label: `${bundle.label}（配置）`,
          group: '插件拓展',
          unread: 0,
          studioPageId: null,
        })
      }
    }
    return flat
  }, [grouped, normalizedQuery, unseenExtSet, configOnlyBundles, unreadByPage])

  const selectSearchResult = useCallback((result: { id: string; label: string }) => {
    openPanelEntry({ id: result.id, label: result.label })
    setSearchOpen(false)
    setSearchQuery('')
    setSearchIndex(0)
    searchInputRef.current?.blur()
  }, [openPanelEntry])

  const renderCollapsibleBucket = (bucketId: SidebarBucketId, label: string) => {
    const items = grouped[bucketId]
    const isExt = bucketId === 'extensions'
    if (items.length === 0 && !draggingId && !(isExt && configOnlyBundles.length > 0)) return null
    const open = !collapsedSet.has(bucketId)
    const isDropTarget = draggingId !== null && dropIndicator?.bucket === bucketId && dropIndicator.targetId === null
    const extCount = isExt ? dynamicExtPanels.length + configOnlyBundles.length : 0
    const unreadTotal = totalUnreadForEntries(items, unreadByPage)

    return (
      <section
        key={bucketId}
        className={`no996-l4-bucket${isDropTarget ? ' is-drop-target' : ''}`}
        data-no996-bucket={bucketId}
        aria-label={label}
        onDragOver={(event) => handleBucketDragOver(event, bucketId)}
        onDrop={(event) => handleBucketDrop(event, bucketId)}
      >
        <div className="no996-l4-bucket__headerRow">
          <button
            type="button"
            className="no996-l4-bucket__header"
            aria-expanded={open}
            onClick={() => handleToggleBucket(bucketId)}
          >
            <span className="no996-l4-bucket__headLeft">
              <span className="no996-l4-bucket__icon" aria-hidden="true">
                <UnifiedGroupIcon id={bucketId} size={16} />
              </span>
              <span className="no996-l4-bucket__title">{label}</span>
            </span>
            <span className="no996-l4-bucket__meta">
              {unreadTotal > 0 ? (
                <span
                  className="no996-l4-unread no996-l4-bucket__unread"
                  data-bucket-unread={unreadTotal}
                  data-delivery-unread={unreadTotal}
                  aria-label={`${unreadTotal} 项未读`}
                  title={`${label}共 ${unreadTotal} 项未读`}
                >
                  {unreadTotal}
                </span>
              ) : null}
              {isExt && extCount > 0 ? (
                <span className="no996-l4-extCount" aria-label={`已安装 ${extCount} 个插件`}>{extCount}</span>
              ) : null}
              <ChevronIcon open={open} />
            </span>
          </button>
          {isExt ? (
            <Tooltip label="管理或安装插件" side="right" portal>
              <button
                type="button"
                className="no996-l4-extAddBtn"
                aria-label="管理或安装插件"
                onClick={(event) => {
                  event.stopPropagation()
                  if (openPluginsPanel) openPluginsPanel()
                  else selectPanel?.('plugins')
                }}
              >
                <Plus size={13.5} strokeWidth={1.9} aria-hidden="true" />
              </button>
            </Tooltip>
          ) : null}
        </div>
        <div
          className={`no996-l4-bucket__collapse${open ? ' is-open' : ''}`}
          aria-hidden={!open}
          {...(!open ? ({ inert: '' } as Record<string, string>) : {})}
        >
          <div className="no996-l4-bucket__collapseInner">
            <div className="no996-l4-bucket__body">
              {items.map((entry) => renderRow(entry, bucketId, true))}
              {isExt && configOnlyBundles.length > 0 ? (
                <div className="no996-l4-extConfigList" role="group" aria-label="已启用的扩展能力">
                  {configOnlyBundles.map((bundle) => (
                    <button
                      key={bundle.name}
                      type="button"
                      className="no996-l4-row is-indented is-ext-config"
                      data-no996-bundle-name={bundle.name}
                      onClick={() => (openPluginsPanel ? openPluginsPanel() : selectPanel?.('plugins'))}
                      title={`${bundle.name}（点击打开插件管理）`}
                    >
                      <span className="no996-l4-row__icon" aria-hidden="true">
                        <Puzzle size={14} strokeWidth={1.75} />
                      </span>
                      <span className="no996-l4-row__label">{bundle.label}</span>
                      <span className="no996-l4-extTag">配置</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    )
  }

  const coreDropTarget = draggingId !== null && dropIndicator?.bucket === 'core' && dropIndicator.targetId === null

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSearchIndex((i) => stepSearchIndex(i, searchResults.length, 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSearchIndex((i) => stepSearchIndex(i, searchResults.length, -1))
    } else if (event.key === 'Enter' && searchResults[searchIndex]) {
      event.preventDefault()
      selectSearchResult(searchResults[searchIndex])
    } else if (event.key === 'Escape') {
      setSearchOpen(false)
      setSearchQuery('')
      searchInputRef.current?.blur()
    }
  }

  const clearSearch = () => {
    setSearchQuery('')
    setSearchIndex(0)
    searchInputRef.current?.focus()
  }

  const activePanelLabel = activePanelId
    ? (panels.find((entry) => entry.id === activePanelId)?.label ?? '当前页')
    : null

  const searchPanel = searchOpen ? (
    <div className="no996-l4-cmd__panel" role="listbox" aria-label="搜索结果">
      <div className="no996-l4-cmd__head">
        <span>{normalizedQuery ? `匹配到 ${searchResults.length} 项` : '快速跳转'}</span>
        <span className="no996-l4-cmd__hint">↑↓ 选择 · Enter 打开</span>
      </div>
      <div className="no996-l4-cmd__list">
        {searchResults.length > 0 ? (
          searchResults.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={idx === searchIndex}
              aria-label={item.unread > 0 ? `${item.label}，${item.unread} 项未读` : item.label}
              className={`no996-l4-cmd__item${idx === searchIndex ? ' is-active' : ''}`}
              data-delivery-page-id={item.studioPageId ?? undefined}
              onMouseEnter={() => setSearchIndex(idx)}
              onClick={() => selectSearchResult(item)}
            >
              <span className="no996-l4-cmd__itemIcon" aria-hidden="true">
                {renderUnifiedPanelIcon(item.label, 15) ?? renderFactorySlot('sidebar.panel.icon', { id: item.id, size: 15, active: idx === searchIndex })}
              </span>
              <span className="no996-l4-cmd__itemLabel">{item.label}</span>
              {item.unread > 0 ? (
                <span
                  className="no996-l4-unread no996-l4-cmd__unread"
                  data-delivery-unread={item.unread}
                  data-delivery-page-id={item.studioPageId ?? undefined}
                  aria-label={`${item.unread} 项未读`}
                >
                  {item.unread}
                </span>
              ) : item.badge ? (
                <span className={`no996-l4-badge no996-l4-badge--${item.badge}`}>
                  {item.badge === 'new' ? 'NEW' : 'BETA'}
                </span>
              ) : null}
              <span className="no996-l4-cmd__itemGroup">{item.group}</span>
            </button>
          ))
        ) : (
          <div className="no996-l4-cmd__empty">未找到与「{searchQuery}」匹配的工具或页面</div>
        )}
      </div>
    </div>
  ) : null

  return (
    <aside
      id="no996-l4-sidebar"
      className={`no996-l4-sidebar${wide ? ' is-wide' : ' is-rail'}${drawer ? ' is-drawer' : ''}`}
      data-no996-l4-sidebar=""
      data-sidebar-collapsed={wide ? undefined : ''}
      data-sidebar-animating={animating || undefined}
      style={wide ? { width } : undefined}
      aria-label="导航"
    >
      {/* Header: Brand logo (click -> 总控台) + compact view dropdown */}
      <SidebarHeader
        wide={wide}
        activeTab={activeTab}
        viewMenuOpen={viewMenuOpen}
        viewMenuRef={viewMenuRef}
        onToggleViewMenu={() => setViewMenuOpen((v) => !v)}
        onSelectTab={(tab) => { setActiveTab(tab); setViewMenuOpen(false) }}
        onOpenWorkbench={openWorkbench}
        onToggleSidebar={toggleSidebar}
        renderSlot={renderSlot}
      />

      {/* Tab 1: Workbench navigation */}
      <div
        ref={scrollerRef}
        className="no996-l4-sidebar__scroll"
        data-sidebar-scrollport={wide ? '' : undefined}
        hidden={wide && activeTab !== 'workbench'}
      >
        <section
          className={`no996-l4-bucket${coreDropTarget ? ' is-drop-target' : ''}`}
          data-no996-bucket="core"
          aria-label="核心入口"
          onDragOver={(event) => handleBucketDragOver(event, 'core')}
          onDrop={(event) => handleBucketDrop(event, 'core')}
        >
          {grouped.core.map((entry) => renderRow(entry, 'core'))}
        </section>

        {wide ? <div className="no996-l4-sidebar__divider" role="separator" /> : (
          dynamicExtPanels.length > 0 ? <div className="no996-l4-sidebar__divider" role="separator" /> : null
        )}

        {wide
          ? SIDEBAR_BUCKETS.filter((b) => b.collapsible).map((b) => renderCollapsibleBucket(b.id, b.label))
          : dynamicExtPanels.map((entry) => renderRow(entry, 'extensions'))}
      </div>

      {/* Tab 2: Full-height native DSH workspaces & space switcher */}
      <SidebarWorkspacesTab
        wide={wide}
        active={activeTab === 'workspaces'}
        spaceInfo={spaceInfo}
        spaceMenuOpen={spaceMenuOpen}
        spaceMenuRef={spaceMenuRef}
        onToggleSpaceMenu={() => setSpaceMenuOpen((v) => !v)}
        onManageSpaces={(controlOrigin) => {
          setSpaceMenuOpen(false)
          window.location.href = controlOrigin
        }}
        collapsed={collapsed}
        onExpandSidebar={toggleSidebar}
        renderSlot={renderSlot}
        sectionHookContext={sectionHookContext}
      />

      {/* Footer: 关于我们 + subtle reset icon (only when customized) + native 设置 */}
      <SidebarFooter
        wide={wide}
        customized={layout.customized}
        onResetLayout={handleResetLayout}
        renderSlot={renderSlot}
      />

      {/* Slim 38px global topbar matching main branch Image 7 */}
      <SidebarTopbar
        wide={wide}
        onToggleSidebar={toggleSidebar}
        noticeOpen={noticeOpen}
        onToggleNotice={() => setNoticeOpen((v) => !v)}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        searchWrapRef={searchWrapRef}
        searchInputRef={searchInputRef}
        onOpenSearch={() => { setSearchOpen(true); searchInputRef.current?.focus() }}
        onSearchInputFocus={() => setSearchOpen(true)}
        onSearchQueryChange={(value) => {
          setSearchQuery(value)
          setSearchIndex(0)
          setSearchOpen(true)
        }}
        onSearchKeyDown={handleSearchKeyDown}
        onClearSearch={clearSearch}
        searchPanel={searchPanel}
        onOpenWorkbench={openWorkbench}
        activePanelLabel={activePanelLabel}
        splitMenuOpen={splitMenuOpen}
        splitMenuRef={splitMenuRef}
        onToggleSplitMenu={() => setSplitMenuOpen((v) => !v)}
        onToggleSplitChat={toggleSplitChat}
        onOpenSplitChat={(destination) => {
          setSplitMenuOpen(false)
          openSplitChat?.(destination)
        }}
        onCreateAndOpenSplitChat={() => {
          setSplitMenuOpen(false)
          void createAndOpenSplitChat?.()
        }}
        themeMode={themeMode}
        onApplyThemeMode={applyThemeMode}
        settingsMenuOpen={settingsMenuOpen}
        settingsMenuRef={settingsMenuRef}
        onToggleSettingsMenu={() => setSettingsMenuOpen((v) => !v)}
        onOpenNativeSettings={() => {
          setSettingsMenuOpen(false)
          handleOpenNativeSettings()
        }}
      />

      {/* Fixed bottom-right task completion notice, portaled to body. It only
          projects store state and never renders a chat composer. */}
      <StudioDeliveryOverlay deliveries={deliveryState.deliveries} />
    </aside>
  )
}
