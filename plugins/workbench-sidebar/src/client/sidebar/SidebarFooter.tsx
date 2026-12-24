import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { RotateCcw } from '../icons.tsx'

export interface SidebarFooterProps {
  readonly wide: boolean
  readonly customized: boolean
  readonly onResetLayout: () => void
  readonly renderSlot: (name: string, props?: Record<string, unknown>, options?: Record<string, unknown>) => any
}

export function SidebarFooter({ wide, customized, onResetLayout, renderSlot }: SidebarFooterProps) {
  const launcher = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<HTMLElement | null>(null)

  // The native launcher portals its menu outside the sidebar and has no menu-item slot.
  useEffect(() => {
    const root = launcher.current!
    const doc = root.ownerDocument
    const sync = () => {
      // DSH rc.4 uses CSS anchors, not aria-controls, for the portaled card.
      const anchor = root.querySelector<HTMLElement>('[style*="anchor-name"]')?.style.getPropertyValue('anchor-name')
      const target = anchor && Array.from(doc.body.children).find(el =>
        el instanceof HTMLElement && el.getAttribute('role') === 'menu' &&
        el.style.getPropertyValue('position-anchor') === anchor,
      )
      setMenu(target instanceof HTMLElement ? target : null)
    }
    const observer = new MutationObserver(sync)
    observer.observe(doc.body, { childList: true })
    sync()
    return () => observer.disconnect()
  }, [])

  return (
    <div className="no996-l4-sidebar__footer">
      <div className="no996-l4-sidebar__divider" role="separator" />
      <div className="no996-l4-sidebar__footerRow">
        <div ref={launcher} className="no996-l4-sidebar__settingsSlot" style={{ width: '100%' }}>
          {renderSlot('sidebar.settings', { wide })}
        </div>
        {menu && createPortal(
          <div style={{ display: 'grid', gap: 6, padding: '8px 10px', flexShrink: 0, borderTop: '1px solid var(--dsw-alias-border-l1)' }}>
            {renderSlot('sidebar.footer.action', { wide: true })}
            {customized && <button type="button" role="menuitem" onClick={onResetLayout}>
              <RotateCcw size={14} aria-hidden="true" /> 恢复默认排序
            </button>}
          </div>, menu,
        )}
      </div>
    </div>
  )
}
