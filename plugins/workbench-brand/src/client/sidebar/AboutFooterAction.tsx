import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import { AboutDialog, InfoIcon } from './panels/AboutDialog.tsx'
import { ABOUT_TRIGGER_LABEL } from './panels/about-content.ts'

export function AboutFooterAction({ wide = true }: { wide?: boolean }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <Pressable
        className="no996-about-trigger"
        data-no996-about-trigger=""
        aria-label={ABOUT_TRIGGER_LABEL}
        title={ABOUT_TRIGGER_LABEL}
        onClick={() => setOpen(true)}
      >
        <InfoIcon size={15} />
        {wide ? <span>{ABOUT_TRIGGER_LABEL}</span> : null}
      </Pressable>
      {open && typeof document !== 'undefined'
        ? createPortal(<AboutDialog onClose={() => setOpen(false)} />, document.body)
        : null}
    </>
  )
}
