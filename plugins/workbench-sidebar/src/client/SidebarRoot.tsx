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
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Bell,
  Check,
  ChevronDown,
  LayoutGrid,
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
  movePanelItem,
  readSidebarLayout,
  resolveGroupedPanels,
  toggleBucketCollapsed,
  writeSidebarLayout,
  type SidebarBucketId,
  type SidebarLayoutState,
  type SidebarPanelEntry,
} from './model.ts'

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

export interface SidebarRootProps {
  collapsed?: boolean
  width?: number
  drawer?: boolean
  animating?: boolean
  startSession?: (workspaceId?: string) => void
  toggleSidebar?: () => void
  selectPanel?: (id: string | null) => void
  setThemePreference?: (mode: 'light' | 'dark') => void
  usePanels: <T>(selector: (panels: readonly SidebarPanelEntry[]) => T) => T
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
  setThemePreference,
  usePanels,
  usePanelInfo,
  useColorScheme,
  renderSlot,
  renderFactorySlot,
  sectionHookContext,
}: SidebarRootProps) {
  const wide = drawer || !collapsed
  const panels = usePanels((snapshot) => snapshot)
  const activePanelId = usePanelInfo((info) => info.activePanelId)

  const [activeTab, setActiveTab] = useState<SidebarTabId>(() => readActiveTab())
  const [layout, setLayout] = useState<SidebarLayoutState>(() => readSidebarLayout())
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [viewMenuOpen, setViewMenuOpen] = useState(false)
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const useScheme = useColorScheme ?? (<T,>(selector: (scheme: 'light' | 'dark') => T) => selector('light'))
  const themeMode = useScheme((scheme) => scheme)
  const viewMenuRef = useRef<HTMLDivElement | null>(null)
  const settingsMenuRef = useRef<HTMLDivElement | null>(null)
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (searchOpen && activeTab === 'workbench') {
      const id = requestAnimationFrame(() => searchInputRef.current?.focus())
      return () => cancelAnimationFrame(id)
    }
    return undefined
  }, [searchOpen, activeTab])

  const applyThemeMode = useCallback((mode: 'light' | 'dark') => {
    setThemePreference?.(mode)
    setSettingsMenuOpen(false)
  }, [setThemePreference])

  useEffect(() => {
    if (!viewMenuOpen && !settingsMenuOpen) return undefined
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) {
        setViewMenuOpen(false)
      }
      if (settingsMenuOpen && settingsMenuRef.current && !settingsMenuRef.current.contains(target)) {
        setSettingsMenuOpen(false)
      }
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setViewMenuOpen(false)
        setSettingsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [viewMenuOpen, settingsMenuOpen])

  const openNativeSettings = useCallback(() => {
    // Dispatch Ctrl+, / click official settings trigger if present.
    const trigger = document.querySelector<HTMLElement>('.no996-l4-sidebar__settingsSlot button')
    if (trigger) {
      trigger.click()
      return
    }
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ',', ctrlKey: true, bubbles: true }))
  }, [])

  useEffect(() => {
    writeSidebarLayout(layout)
  }, [layout])

  useEffect(() => {
    writeActiveTab(activeTab)
  }, [activeTab])

  const grouped = useMemo(() => resolveGroupedPanels(panels, layout), [panels, layout])
  const collapsedSet = useMemo(() => new Set(layout.collapsedBuckets), [layout.collapsedBuckets])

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
    const badge = ROW_BADGES.get(entry.label)
    const unifiedIcon = renderUnifiedPanelIcon(entry.label, wide ? 16 : 18)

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
            aria-current={active ? 'page' : undefined}
            aria-label={entry.label}
            onClick={() => selectPanel?.(entry.id)}
            onKeyDown={(event) => handleRowKeyDown(event, bucket, entry.id)}
          >
            <span className="no996-l4-row__icon" aria-hidden="true">
              {unifiedIcon ?? renderFactorySlot('sidebar.panel.icon', { id: entry.id, size: wide ? 16 : 18, active })}
            </span>
            {wide ? <span className="no996-l4-row__label">{entry.label}</span> : null}
            {wide && badge ? (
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
  const isSearching = activeTab === 'workbench' && normalizedQuery.length > 0
  const matchesQuery = useCallback(
    (entry: SidebarPanelEntry) => !isSearching || entry.label.toLowerCase().includes(normalizedQuery),
    [isSearching, normalizedQuery],
  )

  const renderCollapsibleBucket = (bucketId: SidebarBucketId, label: string) => {
    const rawItems = grouped[bucketId]
    const items = isSearching ? rawItems.filter(matchesQuery) : rawItems
    if (items.length === 0 && !draggingId) return null
    const open = isSearching || !collapsedSet.has(bucketId)
    const isDropTarget = draggingId !== null && dropIndicator?.bucket === bucketId && dropIndicator.targetId === null

    return (
      <section
        key={bucketId}
        className={`no996-l4-bucket${isDropTarget ? ' is-drop-target' : ''}`}
        data-no996-bucket={bucketId}
        aria-label={label}
        onDragOver={(event) => handleBucketDragOver(event, bucketId)}
        onDrop={(event) => handleBucketDrop(event, bucketId)}
      >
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
          <ChevronIcon open={open} />
        </button>
        <div
          className={`no996-l4-bucket__collapse${open ? ' is-open' : ''}`}
          aria-hidden={!open}
          {...(!open ? ({ inert: '' } as Record<string, string>) : {})}
        >
          <div className="no996-l4-bucket__collapseInner">
            <div className="no996-l4-bucket__body">
              {items.map((entry) => renderRow(entry, bucketId, true))}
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
              {activeTab === 'workbench' ? (
                <Tooltip label="搜索功能" side="bottom" portal disabled={searchOpen}>
                  <button
                    type="button"
                    className={`no996-l4-headerIconBtn${searchOpen ? ' is-active' : ''}`}
                    aria-label="搜索功能"
                    aria-expanded={searchOpen}
                    onClick={() => {
                      setSearchOpen((prev) => {
                        if (prev) setSearchQuery('')
                        return !prev
                      })
                    }}
                  >
                    <Search size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </Tooltip>
              ) : null}
              <div ref={viewMenuRef} className="no996-l4-viewSelect">
                <button
                  type="button"
                  className={`no996-l4-viewSelect__trigger${viewMenuOpen ? ' is-open' : ''}`}
                  aria-haspopup="menu"
                  aria-expanded={viewMenuOpen}
                  aria-label="切换侧栏视图"
                  onClick={() => setViewMenuOpen((v) => !v)}
                >
                  <span>{activeTab === 'workbench' ? '工作台' : '工作区'}</span>
                  <ChevronDown className="no996-l4-viewSelect__caret" size={13} strokeWidth={1.85} aria-hidden="true" />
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
                      <span className="no996-l4-viewSelect__itemText">
                        <span className="no996-l4-viewSelect__itemTitle">工作台</span>
                        <span className="no996-l4-viewSelect__itemSub">总控台、创作工具与插件</span>
                      </span>
                      {activeTab === 'workbench' ? <Check className="no996-l4-viewSelect__check" size={15} strokeWidth={2.1} aria-hidden="true" /> : null}
                    </button>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={activeTab === 'workspaces'}
                      className={`no996-l4-viewSelect__item${activeTab === 'workspaces' ? ' is-selected' : ''}`}
                      onClick={() => { setActiveTab('workspaces'); setViewMenuOpen(false); setSearchOpen(false); setSearchQuery('') }}
                    >
                      <span className="no996-l4-viewSelect__itemText">
                        <span className="no996-l4-viewSelect__itemTitle">工作区</span>
                        <span className="no996-l4-viewSelect__itemSub">对话、项目与历史会话</span>
                      </span>
                      {activeTab === 'workspaces' ? <Check className="no996-l4-viewSelect__check" size={15} strokeWidth={2.1} aria-hidden="true" /> : null}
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
        {wide ? (
          <div
            className={`no996-l4-searchSlot${searchOpen ? ' is-open' : ''}`}
            aria-hidden={!searchOpen}
            {...(!searchOpen ? ({ inert: '' } as Record<string, string>) : {})}
          >
            <div className="no996-l4-searchSlot__inner">
              <div className="no996-l4-searchBox">
                <Search className="no996-l4-searchBox__icon" size={14} strokeWidth={1.75} aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="no996-l4-searchBox__input"
                  value={searchQuery}
                  placeholder="搜索工具、页面或插件..."
                  aria-label="搜索侧栏功能"
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setSearchQuery('')
                      setSearchOpen(false)
                    }
                  }}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    className="no996-l4-searchBox__clear"
                    aria-label="清空搜索"
                    onClick={() => { setSearchQuery(''); searchInputRef.current?.focus() }}
                  >
                    <X size={13} strokeWidth={1.9} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <section
          className={`no996-l4-bucket${coreDropTarget ? ' is-drop-target' : ''}`}
          data-no996-bucket="core"
          aria-label="核心入口"
          onDragOver={(event) => handleBucketDragOver(event, 'core')}
          onDrop={(event) => handleBucketDrop(event, 'core')}
        >
          {(isSearching ? grouped.core.filter(matchesQuery) : grouped.core).map((entry) => renderRow(entry, 'core'))}
        </section>

        {wide && !isSearching ? <div className="no996-l4-sidebar__divider" role="separator" /> : null}

        {wide
          ? SIDEBAR_BUCKETS.filter((b) => b.collapsible).map((b) => renderCollapsibleBucket(b.id, b.label))
          : null}
      </div>

      {/* Tab 2: Full-height native DSH workspaces & multi-space sessions */}
      {wide ? (
        <div
          className="no996-l4-workspacesTab"
          role="tabpanel"
          aria-label="工作区"
          hidden={activeTab !== 'workspaces'}
        >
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
              <div className="no996-l4-topbar__right">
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
                        onClick={() => { setSettingsMenuOpen(false); openNativeSettings() }}
                      >
                        <span>打开完整设置</span>
                      </button>
                    </div>
                  ) : null}
                </div>
                <span className="no996-l4-topbar__pill">本地模式</span>
              </div>
            </header>,
            document.body,
          )
        : null}
    </aside>
  )
}
