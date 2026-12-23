/**
 * Controlled sidebar header: brand lockup + 工作台 / 超级对话 view switcher
 * in wide mode, and the expand affordance in the 64px rail.
 */
import type { RefObject } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { Check, ChevronDown, LayoutGrid, MessageSquare } from '../icons.tsx'
import type { SidebarTabId } from './sidebar-config.ts'
import { CollapseIcon } from './chrome-icons.tsx'

export interface SidebarHeaderProps {
  readonly wide: boolean
  readonly activeTab: SidebarTabId
  readonly viewMenuOpen: boolean
  readonly viewMenuRef: RefObject<HTMLDivElement>
  readonly onToggleViewMenu: () => void
  readonly onSelectTab: (tab: SidebarTabId) => void
  readonly onOpenWorkbench: () => void
  readonly onToggleSidebar?: () => void
  readonly renderSlot: (name: string, props?: Record<string, unknown>, options?: Record<string, unknown>) => any
}

export function SidebarHeader({
  wide,
  activeTab,
  viewMenuOpen,
  viewMenuRef,
  onToggleViewMenu,
  onSelectTab,
  onOpenWorkbench,
  onToggleSidebar,
  renderSlot,
}: SidebarHeaderProps) {
  return (
    <div className="no996-l4-sidebar__header" data-window-drag="true">
      {wide ? (
        <>
          <Tooltip label="回到总控台" side="bottom" portal>
            <button
              type="button"
              className="no996-l4-sidebar__brand"
              aria-label="回到总控台"
              onClick={onOpenWorkbench}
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
                onClick={onToggleViewMenu}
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
                    onClick={() => onSelectTab('workbench')}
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
                    onClick={() => onSelectTab('workspaces')}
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
            title="展开侧边栏"
            aria-expanded={false}
            aria-controls="no996-l4-sidebar"
            onClick={() => onToggleSidebar?.()}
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
  )
}
