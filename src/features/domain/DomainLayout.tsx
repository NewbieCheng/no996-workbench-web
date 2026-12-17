import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { LoaderCircle, X } from 'lucide-react'
import './domain.css'

export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

export function DomainShell({
  eyebrow,
  title,
  description,
  actions,
  children,
  className,
}: {
  eyebrow?: string
  title: string
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`domain-shell${className ? ` ${className}` : ''}`} aria-label={title}>
      <header className="domain-hero">
        <div className="domain-hero__text">
          {eyebrow ? <p className="domain-eyebrow">{eyebrow}</p> : null}
          <h1 className="domain-title">{title}</h1>
          {description ? <p className="domain-description">{description}</p> : null}
        </div>
        {actions ? <div className="domain-hero__actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  )
}

export function DomainPanel({
  title,
  meta,
  actions,
  children,
  className,
  tone,
}: {
  title?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  tone?: 'default' | 'quiet' | 'accent'
}) {
  return (
    <section
      className={`domain-panel domain-panel--${tone ?? 'default'}${className ? ` ${className}` : ''}`}
    >
      {title || actions ? (
        <header className="domain-panel__head">
          <div className="domain-panel__heading">
            {title ? <h2 className="domain-panel__title">{title}</h2> : null}
            {meta ? <p className="domain-panel__meta">{meta}</p> : null}
          </div>
          {actions ? <div className="domain-panel__actions">{actions}</div> : null}
        </header>
      ) : null}
      <div className="domain-panel__body">{children}</div>
    </section>
  )
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: Tone
}) {
  return <span className={`domain-badge domain-badge--${tone}`}>{children}</span>
}

export function Alert({
  tone = 'info',
  children,
  role,
}: {
  tone?: 'info' | 'warn' | 'danger' | 'ok'
  children: ReactNode
  role?: 'alert' | 'status'
}) {
  return (
    <div
      className={`domain-alert domain-alert--${tone}`}
      role={role ?? (tone === 'danger' ? 'alert' : 'status')}
    >
      {children}
    </div>
  )
}

export function DomainLoading({ label = '正在读取本地数据…' }: { label?: string }) {
  return (
    <div className="domain-loading" role="status" aria-live="polite">
      <LoaderCircle className="domain-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  actions,
}: {
  icon?: ReactNode
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="domain-empty">
      {icon ? <div className="domain-empty__icon" aria-hidden="true">{icon}</div> : null}
      <p className="domain-empty__title">{title}</p>
      {description ? <p className="domain-empty__text">{description}</p> : null}
      {actions ? <div className="domain-empty__actions">{actions}</div> : null}
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`domain-field${className ? ` ${className}` : ''}`}>
      <span className="domain-field__label">{label}</span>
      {children}
      {hint ? <span className="domain-field__hint">{hint}</span> : null}
    </label>
  )
}

export function DomainTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: readonly { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
  label: string
}) {
  return (
    <div className="domain-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          className={`domain-tab${value === tab.id ? ' domain-tab--active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {typeof tab.count === 'number' ? <span className="domain-tab__count">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function formatLocalTime(value: string | null | undefined): string {
  if (!value) return '时间未知'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '时间未知'
  return date.toLocaleString('zh-CN', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

/** Accessible modal rendered at document.body; closes on Escape/backdrop and returns focus. */
export function DomainDialog({
  open,
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const restoreRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const handle = requestAnimationFrame(() => {
      const target = panelRef.current
      if (!target) return
      const focusable = target.querySelector<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )
      ;(focusable ?? target).focus({ preventScroll: true })
    })
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const items = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !panelRef.current.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(handle)
      document.removeEventListener('keydown', onKeyDown)
      const target = restoreRef.current
      if (target?.isConnected) target.focus({ preventScroll: true })
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div
      className="domain-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className={`domain-dialog${wide ? ' domain-dialog--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <header className="domain-dialog__head">
          <h2 className="domain-dialog__title">{title}</h2>
          <button
            type="button"
            className="domain-icon-button"
            aria-label="关闭"
            onClick={onClose}
            style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="domain-dialog__body">{children}</div>
        {footer ? <footer className="domain-dialog__foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  )
}
