/**
 * Controlled slim 38px global topbar, portaled to `document.body`.
 *
 * Search state, menu open flags and handlers stay in SidebarRoot; the search
 * result panel is supplied as a React node so unread/delivery projections and
 * their data attributes remain owned by the sidebar container.
 */
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Bell,
  ChevronDown,
  LayoutGrid,
  PanelRight,
  Search,
  Settings,
  X,
} from '../icons.tsx'
import { CollapseIcon } from './chrome-icons.tsx'

export interface SidebarTopbarProps {
  readonly wide: boolean
  readonly onToggleSidebar?: () => void
  readonly noticeOpen: boolean
  readonly onToggleNotice: () => void
  readonly searchOpen: boolean
  readonly searchQuery: string
  readonly searchWrapRef: RefObject<HTMLDivElement>
  readonly searchInputRef: RefObject<HTMLInputElement>
  readonly onOpenSearch: () => void
  readonly onSearchInputFocus: () => void
  readonly onSearchQueryChange: (value: string) => void
  readonly onSearchKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void
  readonly onClearSearch: () => void
  readonly searchPanel: ReactNode
  readonly onOpenWorkbench: () => void
  readonly activePanelLabel: string | null
  readonly splitMenuOpen: boolean
  readonly splitMenuRef: RefObject<HTMLDivElement>
  readonly onToggleSplitMenu: () => void
  readonly onToggleSplitChat?: () => void
  readonly onOpenSplitChat: (destination: 'sidebar' | 'float') => void
  readonly onCreateAndOpenSplitChat: () => void
  readonly themeMode: 'light' | 'dark'
  readonly onApplyThemeMode: (mode: 'light' | 'dark') => void
  readonly settingsMenuOpen: boolean
  readonly settingsMenuRef: RefObject<HTMLDivElement>
  readonly onToggleSettingsMenu: () => void
  readonly onOpenNativeSettings: () => void
}

export function SidebarTopbar({
  wide,
  onToggleSidebar,
  noticeOpen,
  onToggleNotice,
  searchOpen,
  searchQuery,
  searchWrapRef,
  searchInputRef,
  onOpenSearch,
  onSearchInputFocus,
  onSearchQueryChange,
  onSearchKeyDown,
  onClearSearch,
  searchPanel,
  onOpenWorkbench,
  activePanelLabel,
  splitMenuOpen,
  splitMenuRef,
  onToggleSplitMenu,
  onToggleSplitChat,
  onOpenSplitChat,
  onCreateAndOpenSplitChat,
  themeMode,
  onApplyThemeMode,
  settingsMenuOpen,
  settingsMenuRef,
  onToggleSettingsMenu,
  onOpenNativeSettings,
}: SidebarTopbarProps) {
  if (typeof document === 'undefined') return null
  return createPortal(
    <header className="no996-l4-topbar" data-no996-l4-topbar="" aria-label="顶部工具栏">
      <div className="no996-l4-topbar__left">
        <Tooltip label={wide ? '收起侧边栏' : '展开侧边栏'} side="bottom" portal>
          <button
            type="button"
            className="no996-l4-topbar__iconBtn"
            aria-label={wide ? '收起侧边栏' : '展开侧边栏'}
            title={wide ? '收起侧边栏' : '展开侧边栏'}
            aria-expanded={wide}
            aria-controls="no996-l4-sidebar"
            onClick={() => onToggleSidebar?.()}
          >
            <CollapseIcon size={15} />
          </button>
        </Tooltip>
        <div className="no996-l4-topbar__noticeWrap">
          <button
            type="button"
            className="no996-l4-topbar__noticeBtn"
            aria-expanded={noticeOpen}
            onClick={onToggleNotice}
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
          <div className="no996-l4-cmd__bar" onClick={onOpenSearch}>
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
              onFocus={onSearchInputFocus}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
            {searchQuery ? (
              <button
                type="button"
                className="no996-l4-cmd__clear"
                aria-label="清空搜索"
                onClick={(event) => {
                  event.stopPropagation()
                  onClearSearch()
                }}
              >
                <X size={12.5} strokeWidth={1.9} aria-hidden="true" />
              </button>
            ) : (
              <kbd className="no996-l4-cmd__kbd">Ctrl K</kbd>
            )}
          </div>
          {searchPanel}
        </div>
      </div>
      <div className="no996-l4-topbar__right">
        <div ref={splitMenuRef} className="no996-l4-topbar__splitGroup">
          <Tooltip label="展开 / 收起右侧分屏对话" side="bottom" align="end" portal disabled={splitMenuOpen}>
            <button
              type="button"
              className="no996-l4-topbar__iconBtn no996-l4-topbar__splitMain"
              aria-label="展开或收起右侧分屏对话"
              onClick={() => (onToggleSplitChat ? onToggleSplitChat() : onOpenSplitChat('sidebar'))}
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
            onClick={onToggleSplitMenu}
          >
            <ChevronDown size={12} strokeWidth={2} aria-hidden="true" />
          </button>
          {splitMenuOpen ? (
            <div className="no996-l4-topbar__menu" role="menu" aria-label="对话显示方式">
              <div className="no996-l4-topbar__menuLabel">
                AI 分屏对话{activePanelLabel ? ` · ${activePanelLabel}` : ''}
              </div>
              <button
                type="button"
                role="menuitem"
                className="no996-l4-topbar__menuItem"
                onClick={() => onOpenSplitChat('sidebar')}
              >
                <span>右侧分屏停靠</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="no996-l4-topbar__menuItem"
                onClick={() => onOpenSplitChat('float')}
              >
                <span>独立悬浮窗</span>
              </button>
              <div className="no996-l4-topbar__menuSep" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="no996-l4-topbar__menuItem"
                onClick={onCreateAndOpenSplitChat}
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
            onClick={onOpenWorkbench}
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
              onClick={onToggleSettingsMenu}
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
                onClick={() => onApplyThemeMode('light')}
              >
                <span>浅色</span>
                {themeMode === 'light' ? <span className="no996-l4-topbar__check">✓</span> : null}
              </button>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={themeMode === 'dark'}
                className={`no996-l4-topbar__menuItem${themeMode === 'dark' ? ' is-selected' : ''}`}
                onClick={() => onApplyThemeMode('dark')}
              >
                <span>深色</span>
                {themeMode === 'dark' ? <span className="no996-l4-topbar__check">✓</span> : null}
              </button>
              <div className="no996-l4-topbar__menuSep" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="no996-l4-topbar__menuItem"
                onClick={onOpenNativeSettings}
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
}
