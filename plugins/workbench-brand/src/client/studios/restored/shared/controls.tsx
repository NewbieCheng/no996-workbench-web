/**
 * Shared interactive controls for the restored main-branch studio pages.
 *
 * All controls are local-only custom elements (no native selects, no
 * dependencies): unified topbar buttons, binding pills, status pills and an
 * accessible custom dropdown/select used both in the topbar and in forms.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'

/* ------------------------------------------------------------------ */
/* Topbar buttons / pills                                              */
/* ------------------------------------------------------------------ */

export interface RestoredTopbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: 'default' | 'primary'
}

export function RestoredTopbarButton({
  variant = 'default',
  className = '',
  type = 'button',
  children,
  ...rest
}: RestoredTopbarButtonProps) {
  return (
    <button
      type={type}
      className={`no996-restored__topbarBtn${
        variant === 'primary' ? ' no996-restored__topbarBtn--primary' : ''
      }${className ? ` ${className}` : ''}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export interface RestoredTopbarBindProps {
  readonly children: ReactNode
  readonly className?: string
  readonly active?: boolean
  readonly onClick?: () => void
  readonly title?: string
  readonly ariaLabel?: string
  readonly ariaPressed?: boolean
  readonly disabled?: boolean
}

/** Shared binding pill; renders a button when interactive, otherwise a status pill. */
export function RestoredTopbarBind({
  children,
  className = '',
  active = false,
  onClick,
  title,
  ariaLabel,
  ariaPressed,
  disabled,
}: RestoredTopbarBindProps) {
  const classes = `no996-restored__topbarBind${active ? ' is-on' : ''}${className ? ` ${className}` : ''}`
  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        aria-pressed={ariaPressed ?? active}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        data-on={active ? '' : undefined}
        onClick={onClick}
      >
        {children}
      </button>
    )
  }
  return (
    <span className={classes} title={title} aria-label={ariaLabel} data-on={active ? '' : undefined}>
      {children}
    </span>
  )
}

export interface RestoredTopbarStatusProps {
  readonly children: ReactNode
  readonly className?: string
  readonly title?: string
  readonly role?: 'status' | 'note'
}

export function RestoredTopbarStatus({ children, className = '', title, role = 'status' }: RestoredTopbarStatusProps) {
  return (
    <span
      className={`no996-restored__topbarStatus${className ? ` ${className}` : ''}`}
      title={title}
      role={role}
    >
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Custom dropdown / select                                            */
/* ------------------------------------------------------------------ */

export interface RestoredSelectOption {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}

export interface RestoredSelectProps {
  readonly value: string
  readonly options: readonly RestoredSelectOption[]
  readonly onChange: (value: string) => void
  readonly ariaLabel?: string
  readonly id?: string
  readonly disabled?: boolean
  readonly className?: string
  /** `topbar` = compact toolbar dropdown, `field` = form-width, `inline` = inline inside a pill. */
  readonly variant?: 'topbar' | 'field' | 'inline'
  readonly placeholder?: string
  readonly title?: string
}

/**
 * Custom accessible dropdown rendered as a trigger button + listbox menu.
 * Supports pointer, Enter/Space, ArrowUp/Down, Home/End and Escape; closes on
 * outside pointer down. Never uses a native HTML select.
 */
export function RestoredSelect({
  value,
  options,
  onChange,
  ariaLabel,
  id,
  disabled = false,
  className = '',
  variant = 'topbar',
  placeholder = '请选择',
  title,
}: RestoredSelectProps) {
  const uid = useId()
  const menuId = `${uid}-menu`
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState<CSSProperties | null>(null)

  const enabledIndexes = options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0)
  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null
  const [activeIndex, setActiveIndex] = useState(selectedIndex >= 0 ? selectedIndex : -1)

  const close = useCallback((focusTrigger = false) => {
    setOpen(false)
    setMenuStyle(null)
    if (focusTrigger) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event: Event) => {
      const target = event.target as Node | null
      if (rootRef.current && target && !rootRef.current.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (disabled && open) setOpen(false)
  }, [disabled, open])

  const positionMenu = useCallback((): CSSProperties | null => {
    const trigger = triggerRef.current
    if (!trigger || typeof window === 'undefined') return null
    const rect = trigger.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const width = Math.min(Math.max(rect.width, 168), viewportWidth - 16)
    const left = Math.max(8, Math.min(rect.left, viewportWidth - width - 8))
    const below = viewportHeight - rect.bottom - 8
    const above = rect.top - 8
    const openUp = below < 200 && above > below
    const maxHeight = Math.max(120, Math.min(268, openUp ? above : below))
    return {
      position: 'fixed',
      left,
      width,
      minWidth: width,
      right: 'auto',
      top: openUp ? 'auto' : Math.round(rect.bottom + 6),
      bottom: openUp ? Math.round(viewportHeight - rect.top + 6) : 'auto',
      maxHeight,
      maxWidth: 'none',
    }
  }, [])

  useEffect(() => {
    if (!open || variant !== 'field') return undefined
    const update = () => setMenuStyle(positionMenu())
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, positionMenu, variant])

  const openMenu = () => {
    if (disabled) return
    const initial = selectedIndex >= 0 && !options[selectedIndex]?.disabled
      ? selectedIndex
      : (enabledIndexes[0] ?? -1)
    setActiveIndex(initial)
    setMenuStyle(variant === 'field' ? positionMenu() : null)
    setOpen(true)
  }

  const moveActive = (step: 1 | -1) => {
    if (enabledIndexes.length === 0) return
    const currentPos = enabledIndexes.indexOf(activeIndex)
    const nextPos =
      currentPos < 0
        ? step > 0
          ? 0
          : enabledIndexes.length - 1
        : (currentPos + step + enabledIndexes.length) % enabledIndexes.length
    setActiveIndex(enabledIndexes[nextPos] ?? -1)
  }

  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    if (option.value !== value) onChange(option.value)
    close(true)
  }

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        openMenu()
        return
      }
      moveActive(event.key === 'ArrowDown' ? 1 : -1)
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      if (!open) return
      event.preventDefault()
      const next = event.key === 'Home' ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1]
      if (next != null) setActiveIndex(next)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!open) {
        openMenu()
        return
      }
      if (activeIndex >= 0) choose(activeIndex)
      return
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      close(true)
    }
    if (event.key === 'Tab' && open) setOpen(false)
  }

  const activeId =
    open && activeIndex >= 0 ? `${uid}-option-${activeIndex}` : undefined

  return (
    <div
      ref={rootRef}
      className={`no996-restored-select no996-restored-select--${variant}${open ? ' is-open' : ''}${
        disabled ? ' is-disabled' : ''
      }${className ? ` ${className}` : ''}`}
      data-no996-select={variant}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="no996-restored-select__trigger"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-activedescendant={activeId}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        title={title}
        onClick={() => {
          if (open) close(true)
          else openMenu()
        }}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="no996-restored-select__value">{selected ? selected.label : placeholder}</span>
        <svg className="no996-restored-select__chev" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
          <path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div
          className="no996-restored-select__menu"
          id={menuId}
          role="listbox"
          aria-label={ariaLabel}
          style={menuStyle ?? undefined}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value
            const isActive = index === activeIndex
            return (
              <button
                key={option.value || `option-${index}`}
                id={`${uid}-option-${index}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                tabIndex={-1}
                className={`no996-restored-select__option${isSelected ? ' is-selected' : ''}${
                  isActive ? ' is-active' : ''
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => {
                  if (!option.disabled) setActiveIndex(index)
                }}
                onClick={() => choose(index)}
              >
                <span className="no996-restored-select__optionLabel">{option.label}</span>
                {isSelected ? (
                  <svg className="no996-restored-select__check" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                    <path d="M4.5 10.5l3.5 3.5 7-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
