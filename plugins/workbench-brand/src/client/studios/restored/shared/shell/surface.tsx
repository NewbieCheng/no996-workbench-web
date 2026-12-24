/**
 * Shared restored page surface primitives: root marker, scoped stylesheet
 * injection and the body-fit context used by the full-width history reader.
 */
import { createContext, useContext, useEffect, type ReactNode } from 'react'
import type { StudioPageId } from '../../../types.ts'

let uidCounter = 0

function nextStyleId(pageId: string): string {
  uidCounter += 1
  return `no996-restored-${pageId}-${uidCounter}`
}

export type RestoredBodyFitSetter = (active: boolean) => void

/**
 * Lets a full-width work surface (the history reader) fit the available page
 * width while mounted. The existing side handles can still take over and drag
 * the column inward; leaving history restores its normal width behaviour.
 */
export const RestoredBodyFitContext = createContext<RestoredBodyFitSetter>(() => {})

export function useRestoredBodyFit(active = true): void {
  const setFitted = useContext(RestoredBodyFitContext)
  useEffect(() => {
    setFitted(active)
    return () => setFitted(false)
  }, [active, setFitted])
}

/** Mount one page-owned stylesheet while the page is mounted. */
export function useRestoredStyle(pageId: string, css: string): void {
  useEffect(() => {
    if (typeof document === 'undefined' || !document.head || !css) return undefined
    const node = document.createElement('style')
    node.setAttribute('data-no996-restored', nextStyleId(pageId))
    node.textContent = css
    document.head.appendChild(node)
    return () => {
      node.remove()
    }
  }, [css, pageId])
}

export interface RestoredRootProps {
  readonly pageId: StudioPageId | `dept-${string}`
  readonly className?: string
  readonly labelledBy?: string
  readonly children: ReactNode
}

/** Root marker shared with StudioHost; carries no legacy visual shell. */
export function RestoredRoot({ pageId, className = '', labelledBy, children }: RestoredRootProps) {
  return (
    <section
      className={`no996-restored wb-ui ${className}`.trim()}
      data-no996-studio-root=""
      data-no996-restored=""
      data-studio-page={pageId}
      aria-labelledby={labelledBy}
    >
      {children}
    </section>
  )
}
