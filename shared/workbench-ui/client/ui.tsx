/**
 * No996 Workbench shared UI layer v3 — 记忆 / 知识库 plugin-owned surfaces.
 *
 * Official DSH primitives remain the foundation for icons, Tooltip, Modal,
 * MarkdownText, ImageLightbox and the host tokens. This facade re-exports the
 * workbench-owned layout, controls, form fields and overlays from ./ui/* so
 * consumers keep their stable import surface (`shared/workbench-ui/client/ui`).
 *
 * Everything that can open a popup, menu or sheet is portaled under a
 * `.wb-ui` wrapper so the shared CSS variables work outside the panel root.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import {
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import sharedCss from './tokens.css'
import { DEFAULT_SELECT_MENU_MIN_WIDTH, TYPEAHEAD_RESET_MS } from './ui/config.ts'
import type { DataAttrs, SelectOption } from './ui/config.ts'
import {
  enabledOptionIndexes,
  initialActiveOptionIndex,
  matchTypeaheadOption,
  moveActiveOptionIndex,
  nextTypeaheadQuery,
  selectMenuStyle,
} from './ui/model.ts'
import {
  Banner as BannerImpl,
  Button as ButtonImpl,
  Chip as ChipImpl,
  EmptyState as EmptyStateImpl,
  IconButton as IconButtonImpl,
  InfoHelp as InfoHelpImpl,
  NavRow as NavRowImpl,
  Pressable as PressableImpl,
  Segmented as SegmentedImpl,
  Skeleton as SkeletonImpl,
  SkeletonRows as SkeletonRowsImpl,
  StatsStrip as StatsStripImpl,
} from './ui/base.tsx'
import {
  Checkbox as CheckboxImpl,
  CheckboxGroup as CheckboxGroupImpl,
  Input as InputImpl,
  SearchField as SearchFieldImpl,
  Switch as SwitchImpl,
  TextArea as TextAreaImpl,
} from './ui/forms.tsx'
import {
  PageBody as PageBodyImpl,
  PageHeader as PageHeaderImpl,
  PageShell as PageShellImpl,
} from './ui/layout.tsx'
import {
  ConfirmDialog as ConfirmDialogImpl,
  Dialog as DialogImpl,
  SideSheet as SideSheetImpl,
} from './ui/overlays.tsx'
import { MenuButton as MenuButtonImpl } from './ui/menu.tsx'

export const SHARED_CSS = sharedCss

/* ----------------------------- stable exports ----------------------------- */

export type { Tone, DataAttrs, SelectOption } from './ui/config.ts'
export type { HeaderTab } from './ui/layout.tsx'
export type { SegmentedOption, StatItem, WbButtonProps } from './ui/base.tsx'
export type { WbCheckboxGroupOption, WbCheckboxGroupProps, WbCheckboxProps, WbInputProps, WbSwitchProps, WbTextAreaProps } from './ui/forms.tsx'
export type { MenuItemDef } from './ui/menu.tsx'

export const PageShell = PageShellImpl
export const PageHeader = PageHeaderImpl
export const PageBody = PageBodyImpl
export const Button = ButtonImpl
export const IconButton = IconButtonImpl
export const Pressable = PressableImpl
export const Segmented = SegmentedImpl
export const SearchField = SearchFieldImpl
export const Input = InputImpl
export const TextArea = TextAreaImpl
export const Checkbox = CheckboxImpl
export const CheckboxGroup = CheckboxGroupImpl
export const Switch = SwitchImpl
export const MenuButton = MenuButtonImpl
export const StatsStrip = StatsStripImpl
export const NavRow = NavRowImpl
export const Dialog = DialogImpl
export const ConfirmDialog = ConfirmDialogImpl
export const SideSheet = SideSheetImpl
export const Chip = ChipImpl
export const Banner = BannerImpl
export const EmptyState = EmptyStateImpl
export const Skeleton = SkeletonImpl
export const SkeletonRows = SkeletonRowsImpl
export const InfoHelp = InfoHelpImpl

/* ------------------------------- stylesheet ------------------------------- */

/**
 * Keep exactly one copy of the shared stylesheet in the document, injected
 * before every plugin-specific stylesheet. Multiple workbench plugins inject
 * their own CSS at mount time; if each one also injected its own copy of
 * SHARED_CSS, the last plugin's copy would override earlier plugins' rules
 * whenever specificity ties (for example `.wb-pressable { padding: 0 }`
 * overriding `.nwm-row { padding: ... }`). Acquire the shared sheet once,
 * append the plugin stylesheet after it, and release on cleanup.
 *
 * Ref counting lives on the DOM node so it works across separately bundled
 * copies of this module (one per plugin bundle).
 */
export function acquireSharedStyle(): () => void {
  if (typeof document === 'undefined') return () => {}
  const selector = 'style[data-workbench-ui-shared]'
  let style = document.querySelector<HTMLStyleElement>(selector)
  if (!style) {
    style = document.createElement('style')
    style.setAttribute('data-workbench-ui-shared', '')
    style.setAttribute('data-plugin', 'shared-workbench-ui')
    style.textContent = sharedCss
    document.head.appendChild(style)
  }
  const refs = Number(style.getAttribute('data-refs') ?? '0') + 1
  style.setAttribute('data-refs', String(refs))
  let released = false
  return () => {
    if (released) return
    released = true
    const current = document.querySelector<HTMLStyleElement>(selector)
    if (!current) return
    const next = Math.max(0, Number(current.getAttribute('data-refs') ?? '1') - 1)
    if (next <= 0) current.remove()
    else current.setAttribute('data-refs', String(next))
  }
}

/* --------------------------------- select -------------------------------- */

/**
 * Custom combobox (no native select/option elements). It stays in the facade
 * because the existing UI v3 source contract (ui-v3-design-contract.test.mjs)
 * asserts its combobox/listbox keyboard markup in this file; the pure geometry
 * and option/keyboard mapping helpers live in ./ui/model.ts.
 */
export function Select({
  value,
  options,
  onChange,
  ariaLabel,
  label,
  placeholder = '请选择',
  disabled = false,
  variant = 'toolbar',
  size = 'md',
  align = 'start',
  hint,
  error,
  className = '',
  triggerClassName = '',
  triggerData,
  menuData,
  optionData,
  minMenuWidth = DEFAULT_SELECT_MENU_MIN_WIDTH,
  id,
  title,
}: {
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
  ariaLabel: string
  label?: ReactNode
  placeholder?: string
  disabled?: boolean
  variant?: 'toolbar' | 'field'
  size?: 'md' | 'sm'
  align?: 'start' | 'end'
  hint?: ReactNode
  error?: ReactNode
  className?: string
  triggerClassName?: string
  triggerData?: DataAttrs
  menuData?: DataAttrs
  optionData?: (option: SelectOption, index: number) => DataAttrs
  minMenuWidth?: number
  id?: string
  title?: string
}) {
  const autoId = useId()
  const uid = id ?? autoId
  const labelId = `${uid}-label`
  const menuId = `${uid}-listbox`
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({})
  const optionsList = useMemo(() => options, [options])
  const selectedIndex = optionsList.findIndex((option) => option.value === value)
  const selected = selectedIndex >= 0 ? optionsList[selectedIndex] : null
  const [activeIndex, setActiveIndex] = useState(-1)
  const enabledIndexes = useMemo(() => enabledOptionIndexes(optionsList), [optionsList])
  const typeaheadRef = useRef('')
  const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const reposition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    setMenuStyle(selectMenuStyle(
      trigger.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      { align, minWidth: minMenuWidth },
    ))
  }, [align, minMenuWidth])

  const close = useCallback((focusTrigger = false) => {
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    reposition()
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) return
      setOpen(false)
    }
    const onUpdate = () => reposition()
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('resize', onUpdate)
    window.addEventListener('scroll', onUpdate, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('resize', onUpdate)
      window.removeEventListener('scroll', onUpdate, true)
    }
  }, [open, reposition])

  useEffect(() => {
    if (disabled && open) setOpen(false)
  }, [disabled, open])

  useEffect(() => {
    if (!open || activeIndex < 0) return
    const node = menuRef.current?.querySelector(`[data-index="${activeIndex}"]`) as HTMLElement | null
    node?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  const initialActive = () => initialActiveOptionIndex(optionsList, selectedIndex, enabledIndexes)

  const openMenu = () => {
    if (disabled) return
    setActiveIndex(initialActive())
    reposition()
    setOpen(true)
  }

  const moveActive = (step: 1 | -1) => {
    const next = moveActiveOptionIndex(enabledIndexes, activeIndex, step)
    if (next !== null) setActiveIndex(next)
  }

  const choose = (index: number) => {
    const option = optionsList[index]
    if (!option || option.disabled) return
    if (option.value !== value) onChange(option.value)
    close(true)
  }

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    const { key } = event
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openMenu()
      else moveActive(key === 'ArrowDown' ? 1 : -1)
      return
    }
    if (key === 'Home' || key === 'End') {
      if (!open) return
      event.preventDefault()
      const next = key === 'Home' ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1]
      if (next !== undefined) setActiveIndex(next)
      return
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (!open) openMenu()
      else if (activeIndex >= 0) choose(activeIndex)
      return
    }
    if (key === 'Escape') {
      if (open) {
        event.preventDefault()
        event.stopPropagation()
        close(true)
      }
      return
    }
    if (key === 'Tab') {
      if (open) setOpen(false)
      return
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      typeaheadRef.current = nextTypeaheadQuery(typeaheadRef.current, key)
      if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current)
      typeaheadTimer.current = setTimeout(() => { typeaheadRef.current = '' }, TYPEAHEAD_RESET_MS)
      const match = matchTypeaheadOption(optionsList, enabledIndexes, typeaheadRef.current)
      if (match !== undefined) {
        if (!open) {
          setActiveIndex(match)
          reposition()
          setOpen(true)
        } else {
          setActiveIndex(match)
        }
      }
    }
  }

  const trigger = (
    <button
      ref={triggerRef}
      id={uid}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      aria-activedescendant={open && activeIndex >= 0 ? `${uid}-opt-${activeIndex}` : undefined}
      aria-label={variant === 'field' && label ? undefined : ariaLabel}
      aria-labelledby={variant === 'field' && label ? labelId : undefined}
      className={[
        'wb-select',
        variant === 'field' ? 'wb-select--field' : '',
        size === 'sm' ? 'wb-select--sm' : '',
        selected ? '' : 'wb-select--placeholder',
        triggerClassName,
      ].filter(Boolean).join(' ')}
      disabled={disabled}
      title={title}
      onClick={() => { if (open) close(true); else openMenu() }}
      onKeyDown={onTriggerKeyDown}
      {...(triggerData ?? {})}
    >
      {variant !== 'field' && label ? <span className="wb-select__label">{label}</span> : null}
      <span className="wb-select__value">{selected ? selected.label : placeholder}</span>
      <IconChevronDownOutlineRegular size={14} className="wb-select__chevron" aria-hidden="true" />
    </button>
  )

  const field = variant === 'field' ? (
    <div className={`wb-field ${error ? 'has-error' : ''} ${className}`.trim()}>
      {label ? <span className="wb-field__label" id={labelId}>{label}</span> : null}
      <div className="wb-select-wrap wb-select-wrap--field">{trigger}</div>
      {hint ? <p className="wb-field__hint">{hint}</p> : null}
      {error ? <p className="wb-field__error" role="alert">{error}</p> : null}
    </div>
  ) : (
    <div className={`wb-select-wrap ${className}`.trim()}>{trigger}</div>
  )

  return (
    <>
      {field}
      {open ? createPortal(
        <div
          ref={menuRef}
          id={menuId}
          role="listbox"
          aria-label={ariaLabel}
          className="wb-ui wb-select__menu"
          style={menuStyle}
          {...(menuData ?? {})}
        >
          {optionsList.map((option, index) => {
            const isSelected = option.value === value
            const isActive = index === activeIndex
            return (
              <button
                key={option.value}
                id={`${uid}-opt-${index}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                data-index={index}
                data-wb-option={option.value}
                className={`wb-select__option ${isActive ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''}`.trim()}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => { if (!option.disabled) setActiveIndex(index) }}
                onClick={() => choose(index)}
                {...(optionData ? optionData(option, index) : {})}
              >
                <span className="wb-select__option-label">{option.label}</span>
                {isSelected ? <IconCheckOutlineRegular size={14} className="wb-select__option-check" aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>,
        document.body,
      ) : null}
    </>
  )
}
