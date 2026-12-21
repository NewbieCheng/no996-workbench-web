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
import { createPortal } from 'react-dom'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type DragEvent, type KeyboardEvent } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Bell,
  Check,
  ChevronDown,
  LayoutGrid,
  MessageSquare,
  PanelRight,
  Plus,
  Puzzle,
  RotateCcw,
  Search,
  Settings,
  UnifiedGroupIcon,
  X,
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
import {
  getDeliveryState,
  refreshDeliveries,
  requestOpenDelivery,
  startDeliveryPolling,
  subscribeDeliveries,
} from '../../../../shared/workbench-delivery-store.ts'
import { STUDIO_DELIVERY_EVENT } from '../../../../shared/studio-delivery.ts'

export type SidebarTabId = 'workbench' | 'workspaces'

const TAB_STORAGE_KEY = 'no996.l4.sidebar.tab.v1'

function readActiveTab(): SidebarTabId {
  try {
    if (typeof localStorage === 'undefined') return 'workbench'
    return localStorage.getItem(TAB_STORAGE_KEY) === 'workspaces' ? 'workspaces' : 'workbench'
  } catch {
    return 'workbench'
  }
}

function writeActiveTab(tab: SidebarTabId): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(TAB_STORAGE_KEY, tab)
  } catch {
    // Ignore storage errors.
  }
}

export interface InstalledExtensionBundle {
  readonly name: string
  readonly label: string
  readonly enabled: boolean
}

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

interface DropIndicator {
  bucket: SidebarBucketId
  targetId: string | null
  position: 'before' | 'after'
}

const ROW_BADGES = new Map<string, 'new' | 'beta'>([
  ['产品定位', 'new'],
  ['小红书工坊', 'beta'],
  ['公众号工坊', 'beta'],
  ['朋友圈运营', 'new'],
  ['采集与素材', 'beta'],
])

function CollapseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.2" y="2.8" width="13.6" height="12.4" rx="2.4" />
      <path d="M6.8 2.8v12.4" />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`no996-l4-bucket__chevron${open ? ' is-open' : ''}`}
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.2 6.2 8 10l3.8-3.8" />
    </svg>
  )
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
  const [spaceInfo, setSpaceInfo] = useState<{ spaceId: string; label: string; controlOrigin: string } | null>(null)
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

  useEffect(() => {
    let active = true
    fetch('/local/v1/space/context', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || data.ok !== true || !data.spaceId) return
        setSpaceInfo({
          spaceId: String(data.spaceId),
          label: String(data.label || data.spaceId),
          controlOrigin: String(data.controlOrigin || ''),
        })
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    const onGlobalKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.altKey && !event.shiftKey) {
        event.preventDefault()
        setSearchOpen(true)
        setSearchIndex(0)
        requestAnimationFrame(() => searchInputRef.current?.focus())
      }
    }
    document.addEventListener('keydown', onGlobalKey)
    return () => document.removeEventListener('keydown', onGlobalKey)
  }, [])

  const applyThemeMode = useCallback((mode: 'light' | 'dark') => {
    setThemePreference?.(mode)
    setSettingsMenuOpen(false)
  }, [setThemePreference])

  useEffect(() => {
    if (!viewMenuOpen && !settingsMenuOpen && !splitMenuOpen && !spaceMenuOpen && !searchOpen) return undefined
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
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
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setViewMenuOpen(false)
        setSettingsMenuOpen(false)
        setSplitMenuOpen(false)
        setSpaceMenuOpen(false)
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [viewMenuOpen, settingsMenuOpen, splitMenuOpen, spaceMenuOpen, searchOpen])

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
    const position = event.clientY - rect.top < rect.height / 2 ? 'before' : 'after'
    setDropIndicator({ bucket, targetId, position })
  }

  const handleRowDrop = (event: DragEvent<HTMLDivElement>, bucket: SidebarBucketId, targetId: string) => {
    event.preventDefault()
    event.stopPropagation()
    const sourceId = draggingId || event.dataTransfer.getData('text/plain')
    if (!sourceId || sourceId === targetId) {
      clearDrag()
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const position = event.clientY - rect.top < rect.height / 2 ? 'before' : 'after'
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
    const sourceId = draggingId || event.dataTransfer.getData('text/plain')
    if (!sourceId) {
      clearDrag()
      return
    }
    commitMove(sourceId, bucket, null, 'after')
  }

  const handleRowKeyDown = (event: KeyboardEvent<HTMLButtonElement>, bucket: SidebarBucketId, id: string) => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    const items = grouped[bucket]
    const idx = items.findIndex((item) => item.id === id)
    if (idx < 0) return
    const targetIdx = event.key === 'ArrowUp' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= items.length) return
    event.preventDefault()
    const target = items[targetIdx]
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

  const normalizedQuery = searchQuery.trim().toLowerCase()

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
        if (!normalizedQuery || entry.label.toLowerCase().includes(normalizedQuery) || (bucketLabels.get(bucket.id) ?? '').toLowerCase().includes(normalizedQuery)) {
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
      if (!normalizedQuery || bundle.label.toLowerCase().includes(normalizedQuery) || bundle.name.toLowerCase().includes(normalizedQuery) || '插件拓展'.includes(normalizedQuery)) {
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

  return (
    <aside
      className={`no996-l4-sidebar${wide ? ' is-wide' : ' is-rail'}${drawer ? ' is-drawer' : ''}`}
      data-no996-l4-sidebar=""
      data-sidebar-collapsed={wide ? undefined : ''}
      data-sidebar-animating={animating || undefined}
      style={wide ? { width } : undefined}
      aria-label="导航"
    >
      {/* Header: Brand logo (click -> 总控台) + compact view dropdown */}
      <div className="no996-l4-sidebar__header" data-window-drag="true">
        {wide ? (
          <>
            <Tooltip label="回到总控台" side="bottom" portal>
              <button
                type="button"
                className="no996-l4-sidebar__brand"
                aria-label="回到总控台"
                onClick={openWorkbench}
              >
                {renderSlot('sidebar.brand.mark', { size: 24 })}
                {renderSlot('sidebar.brand.name', {})}
              </button>
            </Tooltip>
            <div className="no996-l4-headerActions">
              <div ref={viewMenuRef} className="no996-l4-viewSelect">
                <button
                  type="button"
                  className={`no996-l4-viewSelect__trigger${viewMenuOpen ? ' is-open' : ''}`}
                  aria-haspopup="menu"
                  aria-expanded={viewMenuOpen}
                  aria-label="切换模式"
                  onClick={() => setViewMenuOpen((v) => !v)}
                >
                  {activeTab === 'workbench'
                    ? <LayoutGrid className="no996-l4-viewSelect__leadIcon" size={13} strokeWidth={1.8} aria-hidden="true" />
                    : <MessageSquare className="no996-l4-viewSelect__leadIcon" size={13} strokeWidth={1.8} aria-hidden="true" />}
                  <span>{activeTab === 'workbench' ? '工作台' : '超级对话'}</span>
                  <ChevronDown className="no996-l4-viewSelect__caret" size={12.5} strokeWidth={1.85} aria-hidden="true" />
                </button>
                {viewMenuOpen ? (
                  <div className="no996-l4-viewSelect__menu" role="menu" aria-label="切换模式">
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={activeTab === 'workbench'}
                      className={`no996-l4-viewSelect__item${activeTab === 'workbench' ? ' is-selected' : ''}`}
                      onClick={() => { setActiveTab('workbench'); setViewMenuOpen(false) }}
                    >
                      <span className="no996-l4-viewSelect__itemLeft">
                        <span className="no996-l4-viewSelect__itemIcon" aria-hidden="true">
                          <LayoutGrid size={14} strokeWidth={1.8} />
                        </span>
                        <span className="no996-l4-viewSelect__itemText">
                          <span className="no996-l4-viewSelect__itemTitle">工作台</span>
                          <span className="no996-l4-viewSelect__itemSub">总控、工具与插件</span>
                        </span>
                      </span>
                      {activeTab === 'workbench' ? <Check className="no996-l4-viewSelect__check" size={14} strokeWidth={2.1} aria-hidden="true" /> : null}
                    </button>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={activeTab === 'workspaces'}
                      className={`no996-l4-viewSelect__item${activeTab === 'workspaces' ? ' is-selected' : ''}`}
                      onClick={() => { setActiveTab('workspaces'); setViewMenuOpen(false) }}
                    >
                      <span className="no996-l4-viewSelect__itemLeft">
                        <span className="no996-l4-viewSelect__itemIcon" aria-hidden="true">
                          <MessageSquare size={14} strokeWidth={1.8} />
                        </span>
                        <span className="no996-l4-viewSelect__itemText">
                          <span className="no996-l4-viewSelect__itemTitle">超级对话</span>
                          <span className="no996-l4-viewSelect__itemSub">对话、目录与历史</span>
                        </span>
                      </span>
                      {activeTab === 'workspaces' ? <Check className="no996-l4-viewSelect__check" size={14} strokeWidth={2.1} aria-hidden="true" /> : null}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <Tooltip label="展开侧边栏" side="right" portal>
            <button
              type="button"
              data-sidebar-toggle="true"
              className="no996-l4-sidebar__toggle"
              aria-label="展开侧边栏"
              onClick={() => toggleSidebar?.()}
            >
              <span className="no996-l4-sidebar__railMark" aria-hidden="true">
                {renderSlot('sidebar.brand.mark', { size: 24 })}
              </span>
              <span className="no996-l4-sidebar__toggleGlyph" aria-hidden="true">
                <CollapseIcon size={17} />
              </span>
              {renderSlot('sidebar.toggle.badge', {})}
            </button>
          </Tooltip>
        )}
      </div>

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
      {wide ? (
        <div
          className="no996-l4-workspacesTab"
          role="tabpanel"
          aria-label="超级对话"
          hidden={activeTab !== 'workspaces'}
        >
          <div ref={spaceMenuRef} className="no996-l4-spaceSwitch">
            <button
              type="button"
              className="no996-l4-spaceSwitch__btn"
              aria-haspopup="menu"
              aria-expanded={spaceMenuOpen}
              onClick={() => setSpaceMenuOpen((v) => !v)}
            >
              <span className="no996-l4-spaceSwitch__dot" aria-hidden="true" />
              <span className="no996-l4-spaceSwitch__label">{spaceInfo?.label ?? '默认空间'}</span>
              <ChevronDown className={`no996-l4-spaceSwitch__caret${spaceMenuOpen ? ' is-open' : ''}`} size={13} strokeWidth={1.85} aria-hidden="true" />
            </button>
            {spaceMenuOpen ? (
              <div className="no996-l4-spaceSwitch__menu" role="menu" aria-label="工作空间">
                <div className="no996-l4-spaceSwitch__meta">
                  <strong>{spaceInfo?.label ?? '默认空间'}</strong>
                  <span>{spaceInfo?.spaceId ?? 'space-main'}</span>
                </div>
                {spaceInfo?.controlOrigin ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="no996-l4-spaceSwitch__item"
                    onClick={() => {
                      setSpaceMenuOpen(false)
                      window.location.href = spaceInfo.controlOrigin
                    }}
                  >
                    切换 / 管理空间
                  </button>
                ) : (
                  <div className="no996-l4-spaceSwitch__hint">当前为单空间模式</div>
                )}
              </div>
            ) : null}
          </div>
          <div className="no996-l4-workspaces">
            {renderSlot('sidebar.workspaces', {
              wide,
              expandSidebar: () => { if (collapsed) toggleSidebar?.() },
            }, { hookContext: sectionHookContext })}
          </div>
        </div>
      ) : null}

      {/* Footer: 关于我们 + subtle reset icon (only when customized) + native 设置 */}
      <div className="no996-l4-sidebar__footer">
        <div className="no996-l4-sidebar__divider" role="separator" />
        <div className="no996-l4-sidebar__footerRow">
          <div className="no996-l4-sidebar__footerActions">
            {renderSlot('sidebar.footer.action', { wide })}
          </div>
          <div className="no996-l4-sidebar__footerRight">
            {wide && layout.customized ? (
              <Tooltip label="恢复默认排序" side="top" portal>
                <button
                  type="button"
                  className="no996-l4-resetIconBtn"
                  aria-label="恢复默认排序"
                  onClick={handleResetLayout}
                >
                  <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </Tooltip>
            ) : null}
            <div className="no996-l4-sidebar__settingsSlot">
              {renderSlot('sidebar.settings', { wide })}
            </div>
          </div>
        </div>
      </div>

      {/* Slim 38px global topbar matching main branch Image 7 */}
      {typeof document !== 'undefined'
        ? createPortal(
            <header className="no996-l4-topbar" data-no996-l4-topbar="" aria-label="顶部工具栏">
              <div className="no996-l4-topbar__left">
                <Tooltip label={wide ? '收起侧边栏' : '展开侧边栏'} side="bottom" portal>
                  <button
                    type="button"
                    className="no996-l4-topbar__iconBtn"
                    aria-label={wide ? '收起侧边栏' : '展开侧边栏'}
                    onClick={() => toggleSidebar?.()}
                  >
                    <CollapseIcon size={15} />
                  </button>
                </Tooltip>
                <div className="no996-l4-topbar__noticeWrap">
                  <button
                    type="button"
                    className="no996-l4-topbar__noticeBtn"
                    aria-expanded={noticeOpen}
                    onClick={() => setNoticeOpen((v) => !v)}
                  >
                    <Bell size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>公告</span>
                  </button>
                  {noticeOpen ? (
                    <div className="no996-l4-topbar__popover" role="status">
                      <strong>工作台公告</strong>
                      <p>当前为「今天不加班 AI」桌面端 L4 侧栏版本，支持浅/深色切换、双标签页工作区与拖拽排序。</p>
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="no996-l4-topbar__center">
                <div ref={searchWrapRef} className={`no996-l4-cmd${searchOpen ? ' is-open' : ''}`}>
                  <div className="no996-l4-cmd__bar" onClick={() => { setSearchOpen(true); searchInputRef.current?.focus() }}>
                    <Search className="no996-l4-cmd__icon" size={13.5} strokeWidth={1.8} aria-hidden="true" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      className="no996-l4-cmd__input"
                      value={searchQuery}
                      placeholder="搜索工具、页面或插件…"
                      aria-label="全局搜索"
                      aria-expanded={searchOpen}
                      aria-autocomplete="list"
                      onFocus={() => setSearchOpen(true)}
                      onChange={(event) => {
                        setSearchQuery(event.target.value)
                        setSearchIndex(0)
                        setSearchOpen(true)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowDown') {
                          event.preventDefault()
                          setSearchIndex((i) => (searchResults.length ? (i + 1) % searchResults.length : 0))
                        } else if (event.key === 'ArrowUp') {
                          event.preventDefault()
                          setSearchIndex((i) => (searchResults.length ? (i - 1 + searchResults.length) % searchResults.length : 0))
                        } else if (event.key === 'Enter' && searchResults[searchIndex]) {
                          event.preventDefault()
                          selectSearchResult(searchResults[searchIndex])
                        } else if (event.key === 'Escape') {
                          setSearchOpen(false)
                          setSearchQuery('')
                          searchInputRef.current?.blur()
                        }
                      }}
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        className="no996-l4-cmd__clear"
                        aria-label="清空搜索"
                        onClick={(event) => {
                          event.stopPropagation()
                          setSearchQuery('')
                          setSearchIndex(0)
                          searchInputRef.current?.focus()
                        }}
                      >
                        <X size={12.5} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    ) : (
                      <kbd className="no996-l4-cmd__kbd">Ctrl K</kbd>
                    )}
                  </div>
                  {searchOpen ? (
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
                  ) : null}
                </div>
              </div>
              <div className="no996-l4-topbar__right">
                <div ref={splitMenuRef} className="no996-l4-topbar__splitGroup">
                  <Tooltip label="展开 / 收起右侧分屏对话" side="bottom" align="end" portal disabled={splitMenuOpen}>
                    <button
                      type="button"
                      className="no996-l4-topbar__iconBtn no996-l4-topbar__splitMain"
                      aria-label="展开或收起右侧分屏对话"
                      onClick={() => (toggleSplitChat ? toggleSplitChat() : openSplitChat?.('sidebar'))}
                    >
                      <PanelRight size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </Tooltip>
                  <button
                    type="button"
                    className="no996-l4-topbar__splitCaret"
                    aria-label="更多分屏选项"
                    aria-haspopup="menu"
                    aria-expanded={splitMenuOpen}
                    onClick={() => setSplitMenuOpen((v) => !v)}
                  >
                    <ChevronDown size={12} strokeWidth={2} aria-hidden="true" />
                  </button>
                  {splitMenuOpen ? (
                    <div className="no996-l4-topbar__menu" role="menu" aria-label="对话显示方式">
                      <div className="no996-l4-topbar__menuLabel">
                        AI 分屏对话{activePanelId ? ` · ${panels.find((p) => p.id === activePanelId)?.label ?? '当前页'}` : ''}
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        className="no996-l4-topbar__menuItem"
                        onClick={() => { setSplitMenuOpen(false); openSplitChat?.('sidebar') }}
                      >
                        <span>右侧分屏停靠</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="no996-l4-topbar__menuItem"
                        onClick={() => { setSplitMenuOpen(false); openSplitChat?.('float') }}
                      >
                        <span>独立悬浮窗</span>
                      </button>
                      <div className="no996-l4-topbar__menuSep" role="separator" />
                      <button
                        type="button"
                        role="menuitem"
                        className="no996-l4-topbar__menuItem"
                        onClick={() => { setSplitMenuOpen(false); void createAndOpenSplitChat?.() }}
                      >
                        <span>新建并分屏</span>
                      </button>
                    </div>
                  ) : null}
                </div>
                <Tooltip label="回到总控台" side="bottom" portal>
                  <button
                    type="button"
                    className="no996-l4-topbar__iconBtn"
                    aria-label="回到总控台"
                    onClick={openWorkbench}
                  >
                    <LayoutGrid size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </Tooltip>
                <div ref={settingsMenuRef} className="no996-l4-topbar__settingsWrap">
                  <Tooltip label="显示与设置" side="bottom" align="end" portal disabled={settingsMenuOpen}>
                    <button
                      type="button"
                      className="no996-l4-topbar__iconBtn"
                      aria-label="显示与设置"
                      aria-haspopup="menu"
                      aria-expanded={settingsMenuOpen}
                      onClick={() => setSettingsMenuOpen((v) => !v)}
                    >
                      <Settings size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </Tooltip>
                  {settingsMenuOpen ? (
                    <div className="no996-l4-topbar__menu" role="menu" aria-label="显示主题与设置">
                      <div className="no996-l4-topbar__menuLabel">显示主题</div>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={themeMode === 'light'}
                        className={`no996-l4-topbar__menuItem${themeMode === 'light' ? ' is-selected' : ''}`}
                        onClick={() => applyThemeMode('light')}
                      >
                        <span>浅色</span>
                        {themeMode === 'light' ? <span className="no996-l4-topbar__check">✓</span> : null}
                      </button>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={themeMode === 'dark'}
                        className={`no996-l4-topbar__menuItem${themeMode === 'dark' ? ' is-selected' : ''}`}
                        onClick={() => applyThemeMode('dark')}
                      >
                        <span>深色</span>
                        {themeMode === 'dark' ? <span className="no996-l4-topbar__check">✓</span> : null}
                      </button>
                      <div className="no996-l4-topbar__menuSep" role="separator" />
                      <button
                        type="button"
                        role="menuitem"
                        className="no996-l4-topbar__menuItem"
                        onClick={() => { setSettingsMenuOpen(false); handleOpenNativeSettings() }}
                      >
                        <span>打开完整设置</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </header>,
            document.body,
          )
        : null}

      {/* Fixed bottom-right task completion notice, portaled to body. It only
          projects store state and never renders a chat composer. */}
      <StudioDeliveryOverlay deliveries={deliveryState.deliveries} />
    </aside>
  )
}
