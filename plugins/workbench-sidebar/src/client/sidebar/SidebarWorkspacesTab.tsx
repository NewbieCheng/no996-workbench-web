/**
 * Controlled full-height 超级对话 tab: space switcher + official
 * `sidebar.workspaces` slot. Root keeps ownership of the open state so the
 * single outside-click/Escape dismiss listener closes every menu together.
 */
import type { RefObject } from 'react'
import { ChevronDown } from '../icons.tsx'
import type { SidebarSpaceInfo } from './sidebar-config.ts'

export interface SidebarWorkspacesTabProps {
  readonly wide: boolean
  readonly active: boolean
  readonly spaceInfo: SidebarSpaceInfo | null
  readonly spaceMenuOpen: boolean
  readonly spaceMenuRef: RefObject<HTMLDivElement>
  readonly onToggleSpaceMenu: () => void
  readonly onManageSpaces: (controlOrigin: string) => void
  readonly collapsed: boolean
  readonly onExpandSidebar?: () => void
  readonly renderSlot: (name: string, props?: Record<string, unknown>, options?: Record<string, unknown>) => any
  readonly sectionHookContext: Record<string, unknown>
}

export function SidebarWorkspacesTab({
  wide,
  active,
  spaceInfo,
  spaceMenuOpen,
  spaceMenuRef,
  onToggleSpaceMenu,
  onManageSpaces,
  collapsed,
  onExpandSidebar,
  renderSlot,
  sectionHookContext,
}: SidebarWorkspacesTabProps) {
  if (!wide) return null
  return (
    <div
      className="no996-l4-workspacesTab"
      role="tabpanel"
      aria-label="超级对话"
      hidden={!active}
    >
      <div ref={spaceMenuRef} className="no996-l4-spaceSwitch">
        <button
          type="button"
          className="no996-l4-spaceSwitch__btn"
          aria-haspopup="menu"
          aria-expanded={spaceMenuOpen}
          onClick={onToggleSpaceMenu}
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
                onClick={() => onManageSpaces(spaceInfo.controlOrigin)}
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
          expandSidebar: () => { if (collapsed) onExpandSidebar?.() },
        }, { hookContext: sectionHookContext })}
      </div>
    </div>
  )
}
