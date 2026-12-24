/**
 * Basic workbench-ui controls: buttons, segmented toggles, stats/nav rows,
 * status atoms, skeleton placeholders and inline help.
 */
import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import {
  IconChevronRightOutlineRegular,
  IconInfoOutlineRegular,
  IconWarningOutlineRegular,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { DEFAULT_SKELETON_ROWS } from './config.ts'
import type { DataAttrs, Tone, WbButtonSize, WbButtonTone, WbButtonVariant } from './config.ts'
import {
  bannerClassName,
  buttonClassName,
  chipClassName,
  segmentedClassName,
  segmentedItemClassName,
  segmentedVariantClassName,
  skeletonRowWidth,
  skeletonStyle,
} from './model.ts'

/* --------------------------------- buttons ------------------------------- */

export type WbButtonProps = {
  variant?: WbButtonVariant
  tone?: WbButtonTone
  size?: WbButtonSize
  icon?: ReactNode
  loading?: boolean
} & ButtonHTMLAttributes<HTMLButtonElement>

export const Button = forwardRef<HTMLButtonElement, WbButtonProps>(function Button({
  variant = 'secondary',
  tone = 'neutral',
  size = 'md',
  icon,
  loading = false,
  className = '',
  children,
  disabled,
  ...rest
}: WbButtonProps, ref) {
  const iconOnly = (children === undefined || children === null) && icon !== undefined
  const classes = buttonClassName({ variant, tone, size, iconOnly, className })
  return (
    <button ref={ref} type="button" className={classes} disabled={disabled || loading} {...rest}>
      {loading ? <span className="wb-spinner" aria-hidden="true" /> : icon ? <span className="wb-btn__icon" aria-hidden="true">{icon}</span> : null}
      {children !== undefined && children !== null ? <span className="wb-btn__label">{children}</span> : null}
    </button>
  )
})

export const IconButton = forwardRef<HTMLButtonElement, {
  label: string
  icon: ReactNode
  tone?: WbButtonTone
  size?: WbButtonSize
  tooltipSide?: 'top' | 'bottom' | 'left' | 'right'
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'>>(function IconButton({
  label,
  icon,
  tone = 'neutral',
  size = 'md',
  className = '',
  tooltipSide = 'bottom',
  ...rest
}, ref) {
  const button = (
    <Button
      ref={ref}
      variant="secondary"
      tone={tone}
      size={size}
      icon={icon}
      aria-label={label}
      className={`wb-icon-btn ${className}`.trim()}
      {...rest}
    />
  )
  return <Tooltip label={label} side={tooltipSide} portal>{button}</Tooltip>
})

/** Low-level semantic button used for clickable list/tree rows (no native <button> in pages). */
export const Pressable = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function Pressable({
  className = '',
  type = 'button',
  ...rest
}, ref) {
  return <button ref={ref} type={type} className={`wb-pressable ${className}`.trim()} {...rest} />
})

/* --------------------------------- toggles ------------------------------- */

export type SegmentedOption<T extends string> = {
  value: T
  label: ReactNode
  disabled?: boolean
  title?: string
  data?: DataAttrs
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
  disabled = false,
  appearance = 'default',
  mode = 'tabs',
  wrap = false,
  allowClear = false,
  className = '',
}: {
  value: T
  options: readonly SegmentedOption<T>[]
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'md' | 'sm'
  disabled?: boolean
  appearance?: 'default' | 'toolbar'
  mode?: 'tabs' | 'toggle'
  wrap?: boolean
  allowClear?: boolean
  className?: string
}) {
  const isToggle = mode === 'toggle'
  const classes = [segmentedClassName(size), segmentedVariantClassName({ appearance, mode, wrap }), className].filter(Boolean).join(' ')
  return (
    <div className={classes} role={isToggle ? 'group' : 'tablist'} aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role={isToggle ? undefined : 'tab'}
          aria-selected={isToggle ? undefined : option.value === value}
          aria-pressed={isToggle ? option.value === value : undefined}
          disabled={disabled || option.disabled}
          title={option.title}
          className={segmentedItemClassName(option.value === value)}
          onClick={() => {
            if (option.value !== value) onChange(option.value)
            else if (isToggle && allowClear) onChange('' as T)
          }}
          {...(option.data ?? {})}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/* -------------------------- stats / overview rows ------------------------- */

export type StatItem = {
  key: string
  value: ReactNode
  label: ReactNode
  hint?: ReactNode
  onClick?: () => void
  data?: DataAttrs
}

export function StatsStrip({ items, className = '' }: { items: readonly StatItem[]; className?: string }) {
  return (
    <div className={`wb-stats ${className}`.trim()}>
      {items.map((item) => {
        const content = (
          <>
            <span className="wb-stat__value">{item.value}</span>
            <span className="wb-stat__label">{item.label}</span>
            {item.hint ? <span className="wb-stat__hint">{item.hint}</span> : null}
          </>
        )
        return item.onClick ? (
          <button key={item.key} type="button" className="wb-stat" onClick={item.onClick} {...(item.data ?? {})}>
            {content}
          </button>
        ) : (
          <div key={item.key} className="wb-stat" {...(item.data ?? {})}>{content}</div>
        )
      })}
    </div>
  )
}

export function NavRow({
  icon,
  title,
  hint,
  count,
  onClick,
  data,
  className = '',
}: {
  icon: ReactNode
  title: ReactNode
  hint?: ReactNode
  count?: ReactNode
  onClick?: () => void
  data?: DataAttrs
  className?: string
}) {
  const content = (
    <>
      <span className="wb-navrow__icon" aria-hidden="true">{icon}</span>
      <span className="wb-navrow__main">
        <span className="wb-navrow__title">{title}</span>
        {hint ? <span className="wb-navrow__hint">{hint}</span> : null}
      </span>
      <span className="wb-navrow__count">{count !== undefined && count !== null ? count : ''}</span>
      <span className="wb-navrow__chevron" aria-hidden="true"><IconChevronRightOutlineRegular size={16} /></span>
    </>
  )
  return onClick ? (
    <button type="button" className={`wb-navrow ${className}`.trim()} onClick={onClick} {...(data ?? {})}>{content}</button>
  ) : (
    <div className={`wb-navrow ${className}`.trim()} {...(data ?? {})}>{content}</div>
  )
}

/* ------------------------------ status atoms ----------------------------- */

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
  return <span className={chipClassName(tone, className)} title={title}>{children}</span>
}

export function Banner({
  tone = 'info',
  children,
  action,
  role,
  className = '',
  ...rest
}: {
  id?: string
  tone?: 'info' | 'ok' | 'warn' | 'error'
  children: ReactNode
  action?: ReactNode
  role?: 'alert' | 'status'
  className?: string
} & Record<`data-${string}`, DataAttrs[string]>) {
  const icon = tone === 'info' ? <IconInfoOutlineRegular size={15} /> : <IconWarningOutlineRegular size={15} />
  return (
    <div className={bannerClassName(tone, className)} role={role} {...rest}>
      <span className="wb-banner__icon" aria-hidden="true">{icon}</span>
      <span className="wb-banner__text">{children}</span>
      {action ? <span className="wb-banner__action">{action}</span> : null}
    </div>
  )
}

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
} & Record<`data-${string}`, DataAttrs[string]>) {
  return (
    <div className={`wb-empty ${compact ? 'wb-empty--compact' : ''} ${className}`.trim()} {...rest}>
      {icon ? <span className="wb-empty__icon" aria-hidden="true">{icon}</span> : null}
      <p className="wb-empty__title">{title}</p>
      {hint ? <p className="wb-empty__hint">{hint}</p> : null}
      {action ? <div className="wb-empty__action">{action}</div> : null}
    </div>
  )
}

export function Skeleton({
  width,
  height = 14,
  radius,
  className = '',
}: {
  width?: number | string
  height?: number | string
  radius?: number | string
  className?: string
}) {
  const style = skeletonStyle({ width, height, radius })
  return <div className={`wb-skeleton ${className}`.trim()} style={style} aria-hidden="true" />
}

export function SkeletonRows({
  rows = DEFAULT_SKELETON_ROWS,
  label = '正在加载…',
  widths,
  className = '',
}: {
  rows?: number
  label?: string
  widths?: readonly number[]
  className?: string
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className={`wb-skeleton-rows ${className}`.trim()}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="wb-skeleton wb-skeleton-row" style={{ width: skeletonRowWidth(index, widths) }} />
      ))}
    </div>
  )
}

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
      <summary aria-label={label}>
        <IconInfoOutlineRegular size={15} />
      </summary>
      <div className="wb-help__panel" role="note">{children}</div>
    </details>
  )
}
