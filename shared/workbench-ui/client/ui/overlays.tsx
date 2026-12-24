/**
 * Dialog surfaces for workbench-ui. Dialog/ConfirmDialog wrap the official
 * Modal primitive; SideSheet is the workbench-owned portal sheet with focus
 * trapping, Escape close and trigger focus restoration.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  IconCloseOutlineRegular,
  Modal,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { Button, IconButton } from './base.tsx'
import type { DataAttrs } from './config.ts'

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeLabel = '关闭',
  className = '',
  bodyClassName = '',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  closeLabel?: string
  className?: string
  bodyClassName?: string
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      closeLabel={closeLabel}
      className={`wb-dialog wb-dialog--${size} ${className}`.trim()}
      footer={footer ? <div className="wb-ui wb-dialog__footer">{footer}</div> : undefined}
    >
      <div className={`wb-ui wb-dialog__body ${bodyClassName}`.trim()}>{children}</div>
    </Modal>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  children,
  confirmLabel = '确定',
  cancelLabel = '取消',
  tone = 'default',
  busy = false,
  confirmData,
  cancelData,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message?: ReactNode
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'default' | 'danger'
  busy?: boolean
  confirmData?: DataAttrs
  cancelData?: DataAttrs
}) {
  return (
    <Dialog
      open={open}
      onClose={() => { if (!busy) onClose() }}
      title={title}
      size="sm"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} {...(cancelData ?? {})}>{cancelLabel}</Button>
          <Button variant="primary" tone={tone === 'danger' ? 'danger' : 'neutral'} onClick={onConfirm} loading={busy} {...(confirmData ?? {})}>{confirmLabel}</Button>
        </>
      )}
    >
      {typeof message === 'string' ? <p className="wb-dialog__message">{message}</p> : message}
      {children}
    </Dialog>
  )
}

export function SideSheet({
  open,
  onClose,
  title,
  children,
  footer,
  width = 520,
  closeLabel = '关闭',
  className = '',
  bodyClassName = '',
  data,
}: {
  open: boolean
  onClose: () => void
  title: string
  children?: ReactNode
  footer?: ReactNode
  width?: number
  closeLabel?: string
  className?: string
  bodyClassName?: string
  data?: DataAttrs
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const restoreRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusTimer = setTimeout(() => panelRef.current?.focus(), 0)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((node) => node.offsetParent !== null || node === document.activeElement)
      if (nodes.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      restoreRef.current?.focus?.()
    }
  }, [open])

  if (!open) return null
  return createPortal(
    <div className="wb-ui wb-sheet-root" role="presentation">
      <div className="wb-sheet__scrim" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`wb-sheet ${className}`.trim()}
        style={{ '--wb-sheet-width': `${width}px` } as CSSProperties}
        {...(data ?? {})}
      >
        <header className="wb-sheet__head">
          <h2 className="wb-sheet__title">{title}</h2>
          <IconButton label={closeLabel} icon={<IconCloseOutlineRegular size={16} />} onClick={onClose} />
        </header>
        <div className={`wb-sheet__body ${bodyClassName}`.trim()}>{children}</div>
        {footer ? <footer className="wb-sheet__foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body,
  )
}
