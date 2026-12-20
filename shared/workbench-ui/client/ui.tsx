/**
 * Shared presentation atoms for the workbench memory/knowledge panels.
 *
 * Everything that already exists in DSH's own primitives (Button, Modal,
 * Tooltip, Toast, Menu, SegmentedControl, icons) is used directly from
 * `@deepseek-ai/dsh-client-ui-primitives`; this file only covers the
 * list/detail layout vocabulary the host does not ship: filter selects,
 * banners, empty states, skeletons and the compact scope-help popover.
 */
import { type ReactNode } from 'react'
import {
  IconChevronDownOutlineRegular,
  IconInfoOutlineRegular,
  IconWarningOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import sharedCss from './tokens.css'

export const SHARED_CSS = sharedCss

export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger'

export type SelectOption = { value: string; label: string }

/** Native select in the shared shell: kept native for keyboard/mobile a11y. */
export function SelectField({
  label,
  value,
  options,
  onChange,
  ariaLabel,
  dataField,
  dataValue,
  disabled = false,
  className = '',
}: {
  label?: string
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
  ariaLabel: string
  dataField?: string
  dataValue?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <label className={`wb-select ${disabled ? 'is-disabled' : ''} ${className}`.trim()}>
      {label ? <span className="wb-select__label">{label}</span> : null}
      <select
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        data-nwm-field={dataField}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      <IconChevronDownOutlineRegular size={14} className="wb-select__chevron" />
    </label>
  )
}

/** Compact chip / tag. */
export function Chip({
  tone = 'neutral',
  children,
  title,
  className = '',
}: {
  tone?: Tone
  children: ReactNode
  title?: string
  className?: string
}) {
  const toneClass = tone === 'neutral' ? '' : `wb-chip--${tone}`
  return <span className={`wb-chip ${toneClass} ${className}`.trim()} title={title}>{children}</span>
}

/** Inline status / error banner. One sentence of context + one recovery action. */
export function Banner({
  tone = 'info',
  children,
  action,
  role,
  className = '',
  ...rest
}: {
  tone?: 'info' | 'ok' | 'warn' | 'error'
  children: ReactNode
  action?: ReactNode
  role?: 'alert' | 'status'
  className?: string
  [key: `data-${string}`]: unknown
}) {
  const icon = tone === 'info' ? <IconInfoOutlineRegular size={15} /> : <IconWarningOutlineRegular size={15} />
  return (
    <div className={`wb-banner wb-banner--${tone} ${className}`.trim()} role={role} {...rest}>
      <span className="wb-banner__icon" aria-hidden="true">{icon}</span>
      <span className="wb-banner__text">{children}</span>
      {action ? <span className="wb-banner__action">{action}</span> : null}
    </div>
  )
}

/** A quiet empty state: icon glyph, one invitation, one action. No decorative tile. */
export function EmptyState({
  icon,
  title,
  hint,
  action,
  compact = false,
  className = '',
  ...rest
}: {
  icon?: ReactNode
  title: string
  hint?: ReactNode
  action?: ReactNode
  compact?: boolean
  className?: string
  [key: `data-${string}`]: unknown
}) {
  return (
    <div className={`wb-empty ${compact ? 'wb-empty--compact' : ''} ${className}`.trim()} {...rest}>
      {icon ? <span className="wb-empty__icon" aria-hidden="true">{icon}</span> : null}
      <p className="wb-empty__title">{title}</p>
      {hint ? <p className="wb-empty__hint">{hint}</p> : null}
      {action ? <div className="wb-empty__action">{action}</div> : null}
    </div>
  )
}

/** Loading placeholder rows; announce politely with a visually-hidden text when needed. */
export function SkeletonRows({ rows = 3, label = '正在加载…' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="wb-skeleton-rows">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="wb-skeleton wb-skeleton-row" style={{ width: `${88 - index * 12}%` }} />
      ))}
    </div>
  )
}

/** Click/focus-friendly help popover built on native <details> (touch + keyboard). */
export function InfoHelp({
  label,
  children,
  className = '',
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <details
      className={`wb-help ${className}`.trim()}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        const details = event.currentTarget
        if (details.open) {
          details.open = false
          event.stopPropagation()
        }
      }}
    >
      <summary aria-label={label} title={label}>
        <IconInfoOutlineRegular size={15} />
      </summary>
      <div className="wb-help__panel" role="note">{children}</div>
    </details>
  )
}

