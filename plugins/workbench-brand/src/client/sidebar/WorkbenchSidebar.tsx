/**
 * Layered brand sidebar matching the approved workbench IA:
 *   brand header → core entries → divider → 我的面板 → divider →
 *   native 工作区 browser → collapsible 内容创作 / 音视频 / 插件拓展 →
 *   divider → 关于我们 + native 设置.
 *
 * Registered on the official `sidebar` single slot at priority -10 so
 * disabling @no996/workbench-brand restores the official DSH sidebar verbatim.
 * All native sub-slots (brand, workspaces, settings, footer actions, panel
 * icons) stay intact and live.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { BrandMark, BrandSymbol } from '../shell/brand-logo.tsx'
import { KitButton, platformIconForPanelId } from '../design-kit/index.ts'
import { BRAND_TITLE } from '../tokens.ts'
import type { NavController } from './nav-controller.ts'
import { DEFAULT_COLLAPSED_GROUPS, navEntryById } from './nav.ts'

export interface SidebarPanelItem {
  readonly id: string
  readonly order: number
  readonly label: string
}

export interface ReactiveStore<T> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
}

export interface WorkbenchSidebarProps {
  collapsed?: boolean
  width?: number
  drawer?: boolean
  animating?: boolean
  toggleSidebar?: () => void
  selectPanel?: (id: string | null) => void
  openWorkbench?: () => void
  startSession?: (workspaceId?: string) => void | Promise<void>
  panelsStore?: ReactiveStore<readonly SidebarPanelItem[]>
  panelInfoStore?: ReactiveStore<{ activePanelId: string | null }>
  renderSlot?: (name: string, props?: Record<string, unknown>, options?: Record<string, unknown>) => any
  renderFactorySlot?: (name: string, props?: Record<string, unknown>) => any
  nav?: NavController
  pluginVersion?: string
}

const CORE_ORDER: readonly string[] = [
  'no996.workbench',
  'no996.agents',
  'no996.workbench-memory',
  'no996.workbench-knowledge',
  'no996.projects',
]

const CORE_LABELS = new Map<string, string>([
  ['总控台', 'no996.workbench'],
  ['我的团队', 'no996.agents'],
  ['我的记忆', 'no996.workbench-memory'],
  ['记忆', 'no996.workbench-memory'],
  ['知识库', 'no996.workbench-knowledge'],
  ['我的项目', 'no996.projects'],
])

const CONTENT_ORDER: readonly string[] = [
  'no996.studio.persona',
  'no996.studio.product-hub',
  'no996.studio.product-images',
  'no996.studio.posters',
  'no996.studio.poster-remake',
  'no996.studio.detail-page',
  'no996.studio.position',
  'no996.studio.titles',
  'no996.studio.video-script',
  'no996.studio.live-script',
  'no996.studio.xiaohongshu',
  'no996.studio.wechat-article',
  'no996.studio.moments',
]

const AUDIO_VIDEO_ORDER: readonly string[] = [
  'no996.studio.voice',
  'no996.studio.digital-human',
]

const EXTENSIONS_PRIORITY: readonly string[] = [
  'no996.studio.extension',
  'plugins',
  'schedules',
]

const OPTIONAL_HIDDEN_DEFAULT = new Set<string>(['no996.studio.copy'])

const GROUP_STORAGE_KEY = 'no996.sidebar.collapsed.v1'

function readCollapsedGroups(): Set<string> {
  try {
    if (typeof localStorage === 'undefined') return new Set(DEFAULT_COLLAPSED_GROUPS)
    const raw = localStorage.getItem(GROUP_STORAGE_KEY)
    if (!raw) return new Set(DEFAULT_COLLAPSED_GROUPS)
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'))
    }
  } catch {
    // Ignore storage errors and fall back to defaults.
  }
  return new Set(DEFAULT_COLLAPSED_GROUPS)
}

function writeCollapsedGroups(groups: Set<string>): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify([...groups]))
  } catch {
    // Ignore storage errors.
  }
}

function CollapsePanelIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.2" y="2.8" width="13.6" height="12.4" rx="2.4" />
      <path d="M6.8 2.8v12.4" />
    </svg>
  )
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`no996-ls__chevron${expanded ? ' is-open' : ''}`}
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

function NewChatIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="6.8" />
      <path d="M9 6v6M6 9h6" />
    </svg>
  )
}

function AboutIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="6.8" />
      <path d="M9 8.4v4.1" />
      <circle cx="9" cy="5.7" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

function DefaultFallbackIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="12" height="12" rx="3" />
    </svg>
  )
}

function sortByOrder(items: SidebarPanelItem[], order: readonly string[]): SidebarPanelItem[] {
  const rank = new Map(order.map((id, idx) => [id, idx]))
  return [...items].sort((a, b) => {
    const ra = rank.get(a.id) ?? 999
    const rb = rank.get(b.id) ?? 999
    if (ra !== rb) return ra - rb
    return a.order - b.order
  })
}

function AboutDialog({ onClose, version }: { onClose: () => void; version: string }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="no996-about__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="no996-about__dialog" role="dialog" aria-modal="true" aria-label="关于我们">
        <div className="no996-about__head">
          <span className="no996-about__brand">
            <BrandSymbol size={24} />
            <strong>{BRAND_TITLE}</strong>
          </span>
          <button type="button" className="no996-about__close" aria-label="关闭关于我们" onClick={onClose}>×</button>
        </div>
        <p className="no996-about__desc">
          面向内容创作、电商视觉与团队协作的 AI 工作台，基于官方 DSH Web 原生对话与执行链构建。
        </p>
        <div className="no996-about__meta">
          <span>版本</span>
          <span>{version}</span>
        </div>
        <div className="no996-about__meta">
          <span>品牌</span>
          <span>今天不加班 AI</span>
        </div>
        <div className="no996-about__actions">
          <KitButton variant="primary" onClick={onClose}>知道了</KitButton>
        </div>
      </div>
    </div>
  )
}

const EMPTY_PANELS: readonly SidebarPanelItem[] = []
const EMPTY_PANEL_INFO: { activePanelId: string | null } = { activePanelId: null }
const NOOP_SUBSCRIBE = () => () => {}

export function WorkbenchSidebar({
  collapsed = false,
  width = 248,
  drawer = false,
  animating = false,
  toggleSidebar,
  selectPanel,
  openWorkbench,
  startSession,
  panelsStore,
  panelInfoStore,
  renderSlot,
  renderFactorySlot,
  nav,
  pluginVersion = '0.1.0',
}: WorkbenchSidebarProps) {
  const wide = drawer || !collapsed
  const panelInfo = useSyncExternalStore(
    panelInfoStore?.subscribe ?? NOOP_SUBSCRIBE,
    panelInfoStore?.getSnapshot ?? (() => EMPTY_PANEL_INFO),
  )
  const panels = useSyncExternalStore(
    panelsStore?.subscribe ?? NOOP_SUBSCRIBE,
    panelsStore?.getSnapshot ?? (() => EMPTY_PANELS),
  )
  const activePanelId = panelInfo.activePanelId

  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => readCollapsedGroups())
  const [aboutOpen, setAboutOpen] = useState(false)
  const [creatingSession, setCreatingSession] = useState(false)
  const [newChatError, setNewChatError] = useState<string | null>(null)
  const [navHidden, setNavHidden] = useState<Set<string>>(() => new Set(nav?.getSnapshot().prefs.hiddenBusinessIds ?? OPTIONAL_HIDDEN_DEFAULT))

  const handleNewSession = useCallback(() => {
    if (creatingSession) return
    if (typeof startSession !== 'function') {
      setNewChatError('当前环境暂不支持新建对话')
      return
    }
    setCreatingSession(true)
    setNewChatError(null)
    Promise.resolve()
      .then(() => startSession())
      .catch((error: unknown) => {
        const msg = error instanceof Error && error.message.trim().length > 0
          ? error.message
          : '新建对话失败，请重试'
        setNewChatError(msg)
      })
      .finally(() => {
        setCreatingSession(false)
      })
  }, [creatingSession, startSession])

  const handleBrandClick = useCallback(() => {
    if (openWorkbench) openWorkbench()
    else selectPanel?.('no996.workbench')
  }, [openWorkbench, selectPanel])

  useEffect(() => {
    if (!nav) return undefined
    const sync = () => setNavHidden(new Set(nav.getSnapshot().prefs.hiddenBusinessIds))
    sync()
    return nav.subscribe(sync)
  }, [nav])

  const toggleGroup = useCallback((groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      writeCollapsedGroups(next)
      return next
    })
  }, [])

  const buckets = useMemo(() => {
    const core: SidebarPanelItem[] = []
    let panelsEntry: SidebarPanelItem | null = null
    const content: SidebarPanelItem[] = []
    const audioVideo: SidebarPanelItem[] = []
    const extensions: SidebarPanelItem[] = []

    const contentSet = new Set(CONTENT_ORDER)
    const avSet = new Set(AUDIO_VIDEO_ORDER)
    const coreSet = new Set(CORE_ORDER)

    for (const item of panels) {
      // Respect hidden optional entries (e.g. 爆款文案 unless added in editor).
      const catalogEntry = nav?.catalog ? navEntryById(item.id, nav.catalog) : navEntryById(item.id)
      if (catalogEntry && navHidden.has(item.id)) continue

      const normalizedCoreId = CORE_LABELS.get(item.label) ?? item.id
      if (coreSet.has(normalizedCoreId)) {
        core.push({ ...item, order: CORE_ORDER.indexOf(normalizedCoreId) })
      } else if (item.id === 'no996.tools') {
        panelsEntry = item
      } else if (contentSet.has(item.id)) {
        content.push(item)
      } else if (avSet.has(item.id)) {
        audioVideo.push(item)
      } else {
        extensions.push(item)
      }
    }

    return {
      core: [...core].sort((a, b) => a.order - b.order),
      panelsEntry,
      content: sortByOrder(content, CONTENT_ORDER),
      audioVideo: sortByOrder(audioVideo, AUDIO_VIDEO_ORDER),
      extensions: sortByOrder(extensions, EXTENSIONS_PRIORITY),
    }
  }, [panels, nav, navHidden])

  const renderIcon = (id: string, active: boolean, size = 16) => {
    const platformIcon = platformIconForPanelId(id, size)
    if (platformIcon) return platformIcon
    if (renderFactorySlot) {
      const node = renderFactorySlot('sidebar.panel.icon', { id, size, active })
      if (node !== null && node !== undefined) return node
    }
    return <DefaultFallbackIcon size={size} />
  }

  const renderRow = (item: SidebarPanelItem, indented = false) => {
    const active = item.id === activePanelId
    return (
      <button
        key={item.id}
        type="button"
        className={`no996-ls__row${indented ? ' is-indented' : ''}${active ? ' is-active' : ''}`}
        data-no996-nav-id={item.id}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        title={wide ? undefined : item.label}
        onClick={() => selectPanel?.(item.id)}
      >
        <span className="no996-ls__icon" aria-hidden="true">
          {renderIcon(item.id, active, wide ? 16 : 18)}
        </span>
        {wide ? <span className="no996-ls__label">{item.label}</span> : null}
      </button>
    )
  }

  const renderGroup = (id: string, title: string, items: readonly SidebarPanelItem[]) => {
    if (items.length === 0) return null
    const expanded = !collapsedGroups.has(id)
    return (
      <section className="no996-ls__group" data-no996-nav-group={id} aria-label={title}>
        <button
          type="button"
          className="no996-ls__groupHead"
          aria-expanded={expanded}
          onClick={() => toggleGroup(id)}
        >
          <span className="no996-ls__groupTitle">{title}</span>
          <ChevronIcon expanded={expanded} />
        </button>
        {expanded ? (
          <div className="no996-ls__groupBody">
            {items.map((item) => renderRow(item, true))}
          </div>
        ) : null}
      </section>
    )
  }

  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const useSectionScroller = useCallback(() => scrollerRef.current, [])
  const sectionHookContext = useMemo(() => ({ useSectionScroller }), [useSectionScroller])

  return (
    <aside
      className={`no996-ls${wide ? ' is-wide' : ' is-rail'}${drawer ? ' is-drawer' : ''}`}
      data-no996-layered-sidebar=""
      data-sidebar-collapsed={wide ? undefined : ''}
      data-sidebar-animating={animating || undefined}
      style={wide ? { width } : undefined}
      aria-label="主导航"
    >
      {/* Layer 1: Brand header + collapse toggle (click brand -> 总控台) */}
      <div className="no996-ls__header" data-window-drag="true">
        {wide ? (
          <button
            type="button"
            className="no996-ls__brand"
            aria-label="回到总控台"
            title="回到总控台"
            onClick={handleBrandClick}
          >
            <BrandMark size={22} />
          </button>
        ) : null}
        <button
          type="button"
          data-sidebar-toggle="true"
          className="no996-ls__toggle"
          aria-label={wide ? '收起侧边栏' : '展开侧边栏'}
          title={wide ? '收起侧边栏' : '展开侧边栏'}
          onClick={() => toggleSidebar?.()}
        >
          {!wide ? (
            <span className="no996-ls__railMark" aria-hidden="true">
              <BrandSymbol size={22} />
            </span>
          ) : null}
          <span className="no996-ls__toggleGlyph" aria-hidden="true">
            <CollapsePanelIcon size={wide ? 16 : 17} />
          </span>
          {!wide ? renderSlot?.('sidebar.toggle.badge', {}) : null}
        </button>
      </div>

      {/* Layer 2: Fixed primary action — New session (with debounce & honest error) */}
      <div className="no996-ls__newChatRow">
        <KitButton
          variant="glass"
          size={wide ? 'default' : 'icon'}
          className="no996-ls__newChatBtn"
          aria-label="新建对话"
          title={wide ? '新建对话' : '新建对话'}
          disabled={creatingSession}
          onClick={handleNewSession}
        >
          <NewChatIcon size={wide ? 15 : 17} />
          {wide ? <span>{creatingSession ? '正在新建…' : '新建对话'}</span> : null}
        </KitButton>
        {wide && newChatError ? (
          <div className="no996-ls__newChatError" role="alert">
            <span>{newChatError}</span>
            <KitButton variant="ghost" size="xs" onClick={handleNewSession}>重试</KitButton>
          </div>
        ) : null}
      </div>

      {/* Scrollable navigation region */}
      <div ref={scrollerRef} className="no996-ls__scroll" data-sidebar-scrollport={wide ? '' : undefined}>
        {/* Layer 2: Core entries */}
        {buckets.core.length > 0 ? (
          <div className="no996-ls__section" role="navigation" aria-label="核心入口">
            {buckets.core.map((item) => renderRow(item))}
          </div>
        ) : null}

        {/* Divider + Layer 3: 我的面板 */}
        {buckets.panelsEntry ? (
          <>
            <div className="no996-ls__divider" role="separator" />
            <div className="no996-ls__section" role="navigation" aria-label="我的面板">
              {renderRow(buckets.panelsEntry)}
            </div>
            <div className="no996-ls__divider" role="separator" />
          </>
        ) : null}

        {/* Layer 4: Native 工作区 dropdown, search, create workspace & sessions */}
        {wide ? (
          <div className="no996-ls__workspaces" data-no996-native-workspaces="">
            {renderSlot?.('sidebar.workspaces', {
              wide,
              expandSidebar: () => { if (collapsed) toggleSidebar?.() },
            }, { hookContext: sectionHookContext })}
          </div>
        ) : null}

        {/* Layers 5–7: Collapsible business groups */}
        {wide ? (
          <div className="no996-ls__groups">
            {renderGroup('content', '内容创作', buckets.content)}
            {renderGroup('audio-video', '音视频', buckets.audioVideo)}
            {renderGroup('extensions', '插件拓展', buckets.extensions)}
          </div>
        ) : null}
      </div>

      {/* Layer 8: Footer bar (关于我们 + native 设置) */}
      <div className="no996-ls__footer">
        <div className="no996-ls__divider" role="separator" />
        <div className="no996-ls__footerRow">
          <KitButton
            variant="ghost"
            size={wide ? 'sm' : 'icon-sm'}
            className="no996-ls__aboutBtn"
            aria-label="关于我们"
            title="关于我们"
            onClick={() => setAboutOpen(true)}
          >
            <AboutIcon size={15} />
            {wide ? <span>关于我们</span> : null}
          </KitButton>
          <div className="no996-ls__footerRight">
            {renderSlot?.('sidebar.footer.action', { wide })}
            <div className="no996-ls__settingsSlot">
              {renderSlot?.('sidebar.settings', { wide })}
            </div>
          </div>
        </div>
      </div>

      {aboutOpen ? <AboutDialog onClose={() => setAboutOpen(false)} version={pluginVersion} /> : null}
    </aside>
  )
}
