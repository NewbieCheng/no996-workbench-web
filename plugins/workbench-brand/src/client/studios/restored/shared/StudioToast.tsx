import { type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { Button, Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface StudioToastItem {
  readonly id: string
  readonly tone: 'error' | 'info' | 'ok'
  readonly text: string
  readonly dataAttr?: Record<string, string>
  readonly actionLabel?: string
  readonly onAction?: () => void
  readonly onClose?: () => void
}

/**
 * Non-intrusive floating toast stack anchored at bottom-right so transient
 * errors, draft-sync warnings and save notices never push down form content.
 */
export function StudioToastStack({ items }: { readonly items: readonly StudioToastItem[] }) {
  const visible = items.filter((item) => item.text.trim().length > 0)
  if (visible.length === 0) return null

  return (
    <div
      className="wb-ui"
      aria-live="polite"
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        zIndex: 130,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        width: 'min(420px, calc(100vw - 32px))',
        pointerEvents: 'none',
      }}
    >
      {visible.map((item) => {
        const isError = item.tone === 'error'
        const isOk = item.tone === 'ok'
        const Icon = isError ? AlertCircle : isOk ? CheckCircle2 : Info
        const borderColor = isError
          ? 'color-mix(in srgb, #dc2626 32%, var(--dsw-alias-border-l1, #e5e7eb))'
          : isOk
            ? 'color-mix(in srgb, #16a34a 32%, var(--dsw-alias-border-l1, #e5e7eb))'
            : 'var(--dsw-alias-border-l1, #e5e7eb)'
        const accent = isError ? '#b42318' : isOk ? '#15803d' : 'var(--dsw-alias-label-secondary, #52525b)'
        return (
          <div
            key={item.id}
            role={isError ? 'alert' : 'status'}
            {...(item.dataAttr ?? {})}
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 9,
              padding: '10px 12px',
              borderRadius: 12,
              border: `1px solid ${borderColor}`,
              background: 'var(--dsw-alias-bg-overlay, #ffffff)',
              color: 'var(--dsw-alias-label-primary, #1f2329)',
              boxShadow: '0 14px 36px -12px rgba(15, 23, 42, 0.22)',
              fontSize: 12.5,
              lineHeight: 1.5,
            }}
          >
            <Icon size={15} style={{ flex: 'none', marginTop: 2, color: accent }} aria-hidden="true" />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ color: isError ? '#991b1b' : 'inherit' }}>{item.text}</span>
              {item.actionLabel && item.onAction ? (
                <div>
                  <Button
                    variant="outline"
                    size="sm"
                    style={{ height: 26, padding: '0 10px', fontSize: 11.5 }}
                    onClick={item.onAction}
                  >
                    {item.actionLabel}
                  </Button>
                </div>
              ) : null}
            </div>
            {item.onClose ? (
              <Pressable
                aria-label="关闭提示"
                onClick={item.onClose}
                style={{
                  appearance: 'none',
                  border: 0,
                  background: 'transparent',
                  color: 'var(--dsw-alias-label-tertiary, #81858c)',
                  cursor: 'pointer',
                  padding: 2,
                  borderRadius: 6,
                  display: 'inline-flex',
                  flex: 'none',
                }}
              >
                <X size={14} aria-hidden="true" />
              </Pressable>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

export function StudioModalOverlay({
  label,
  onClose,
  dataAttr,
  children,
}: {
  readonly label: string
  readonly onClose: () => void
  readonly dataAttr?: Record<string, string>
  readonly children: ReactNode
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 140,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        background: 'rgba(15, 23, 42, 0.36)',
        backdropFilter: 'blur(3px)',
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={label}
        {...(dataAttr ?? {})}
        style={{
          width: 'min(540px, 100%)',
          maxHeight: '88vh',
          overflow: 'auto',
          padding: 18,
          borderRadius: 16,
          border: '1px solid var(--dsw-alias-border-l1, #e5e7eb)',
          background: 'var(--dsw-alias-bg-overlay, #ffffff)',
          color: 'var(--dsw-alias-label-primary, #1f2329)',
          boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {children}
      </section>
    </div>
  )
}
