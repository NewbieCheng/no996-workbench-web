/**
 * Full-viewport modal wrapper; focus starts on the dialog and returns on close.
 */
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { NavController } from '../nav-controller.ts'
import { NavEditorPanel } from './NavEditorPanel.tsx'

export function NavEditorModal({ nav }: { nav: NavController }) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const documentRef = typeof document === 'undefined' ? null : document
    const previous = documentRef !== null && documentRef.activeElement instanceof HTMLElement
      ? documentRef.activeElement
      : null
    dialogRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (dialogRef.current?.querySelector('[data-no996-nav-group-menu]')) return
        event.preventDefault()
        event.stopPropagation()
        nav.closeEditor()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (dialog === null) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )].filter((element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true')
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = documentRef?.activeElement ?? null
      if (event.shiftKey && (active === first || active === null || !dialog.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || active === null || !dialog.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }
    documentRef?.addEventListener('keydown', onKeyDown, true)
    return () => {
      documentRef?.removeEventListener('keydown', onKeyDown, true)
      if (previous !== null && typeof previous.focus === 'function') previous.focus()
    }
  }, [nav])

  const modal = (
    <div className="no996-nav-modal" role="presentation" data-no996-nav-modal="">
      <div className="no996-nav-modal__mask" aria-hidden="true" onClick={() => nav.closeEditor()} />
      <div
        ref={dialogRef}
        className="no996-nav-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-no996-nav-dialog=""
      >
        <NavEditorPanel nav={nav} mode="modal" titleId={titleId} />
      </div>
    </div>
  )
  // Portal to body so the dialog always clears the shell's sidebar stacking
  // context (especially the compact mobile drawer and floating side panels).
  return typeof document === 'undefined' ? null : createPortal(modal, document.body)
}
