/**
 * Controlled sidebar footer: additive footer actions, conditional reset-layout
 * action and the official settings slot.
 */
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { RotateCcw } from '../icons.tsx'

export interface SidebarFooterProps {
  readonly wide: boolean
  readonly customized: boolean
  readonly onResetLayout: () => void
  readonly renderSlot: (name: string, props?: Record<string, unknown>, options?: Record<string, unknown>) => any
}

export function SidebarFooter({ wide, customized, onResetLayout, renderSlot }: SidebarFooterProps) {
  return (
    <div className="no996-l4-sidebar__footer">
      <div className="no996-l4-sidebar__divider" role="separator" />
      <div className="no996-l4-sidebar__footerRow">
        <div className="no996-l4-sidebar__footerActions">
          {renderSlot('sidebar.footer.action', { wide })}
        </div>
        <div className="no996-l4-sidebar__footerRight">
          {wide && customized ? (
            <Tooltip label="恢复默认排序" side="top" portal>
              <button
                type="button"
                className="no996-l4-resetIconBtn"
                aria-label="恢复默认排序"
                onClick={onResetLayout}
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
  )
}
