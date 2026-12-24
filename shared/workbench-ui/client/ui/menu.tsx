/**
 * MenuButton for workbench-ui: an accessible portal menu with roving arrow /
 * Home / End focus, Escape-to-close with trigger focus restoration, outside
 * pointer dismissal and viewport-flipped positioning.
 */
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { Button } from './base.tsx'
import { DEFAULT_MENU_WIDTH } from './config.ts'
import type { DataAttrs, WbButtonSize, WbButtonTone, WbButtonVariant } from './config.ts'
import { menuPopupStyle } from './model.ts'

export type MenuItemDef = {
  key: string
  label: ReactNode
  icon?: ReactNode
  danger?: boolean
  disabled?: boolean
  onSelect: () => void
  data?: DataAttrs
}

export function MenuButton({
  items,
  icon,
  label,
  variant = 'secondary',
  tone = 'neutral',
  size = 'md',
  tooltip,
  triggerData,
  menuData,
  align = 'end',
  menuWidth = DEFAULT_MENU_WIDTH,
  className = '',
}: {
  items: readonly MenuItemDef[]
  icon?: ReactNode
  label?: ReactNode
  variant?: WbButtonVariant
  tone?: WbButtonTone
  size?: WbButtonSize
  tooltip?: string
  triggerData?: DataAttrs
  menuData?: DataAttrs
  align?: 'start' | 'end'
  menuWidth?: number
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const reposition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    setStyle(menuPopupStyle(
      trigger.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      { align, menuWidth },
    ))
  }, [align, menuWidth])

  const close = useCallback((focusTrigger = false) => {
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    reposition()
    const onUpdate = () => reposition()
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('resize', onUpdate)
    window.addEventListener('scroll', onUpdate, true)
    const focusTimer = setTimeout(() => {
      const first = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')
      first?.focus()
    }, 0)
    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('resize', onUpdate)
      window.removeEventListener('scroll', onUpdate, true)
    }
  }, [open, reposition])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
      const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])
      if (nodes.length === 0) return
      event.preventDefault()
      const current = nodes.indexOf(document.activeElement as HTMLElement)
      let next = 0
      if (event.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % nodes.length
      else if (event.key === 'ArrowUp') next = current < 0 ? nodes.length - 1 : (current - 1 + nodes.length) % nodes.length
      else if (event.key === 'Home') next = 0
      else next = nodes.length - 1
      nodes[next]?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  const toggle = () => {
    if (open) { close(true); return }
    setOpen(true)
  }

  const trigger = (
    <Button
      ref={triggerRef}
      variant={variant}
      tone={tone}
      size={size}
      icon={icon}
      className={`${label === undefined || label === null ? '' : ''} ${className}`.trim()}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      aria-label={label === undefined || label === null ? (tooltip ?? '更多操作') : undefined}
      onClick={toggle}
      {...(triggerData ?? {})}
    >
      {label}
    </Button>
  )

  return (
    <>
      {label === undefined || label === null
        ? <Tooltip label={tooltip ?? '更多操作'} side="bottom" portal>{trigger}</Tooltip>
        : trigger}
      {open ? createPortal(
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={tooltip ?? '操作菜单'}
          className="wb-ui wb-menu"
          style={style}
          {...(menuData ?? {})}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={`wb-menu__item ${item.danger ? 'danger' : ''}`.trim()}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              {...(item.data ?? {})}
            >
              {item.icon ? <span className="wb-menu__item-icon" aria-hidden="true">{item.icon}</span> : null}
              <span className="wb-menu__item-label">{item.label}</span>
            </button>
          ))}
        </div>,
        document.body,
      ) : null}
    </>
  )
}
