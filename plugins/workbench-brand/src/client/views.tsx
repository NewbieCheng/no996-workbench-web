import { useEffect, useState } from 'react'
import { BrandSymbol } from './shell/brand-logo.tsx'
import type { NavController } from './sidebar/nav-controller.ts'
import { BRAND_TITLE } from './tokens'
import { Stage3Home, type Stage3HomeProps } from './stage3/Stage3Home.tsx'

/** Keep the product title while this panel is mounted; restore on unmount. */
function useBrandTitle(): void {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const previous = document.title
    const apply = () => {
      if (document.title !== BRAND_TITLE) document.title = BRAND_TITLE
    }
    apply()
    const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(apply)
    if (observer !== undefined) {
      observer.observe(document.head ?? document.documentElement, { childList: true, subtree: true, characterData: true })
    }
    return () => {
      observer?.disconnect()
      if (document.title === BRAND_TITLE) document.title = previous
    }
  }, [])
}

/** Expanded sidebar brand-name occupant */
export function BrandName() {
  return <span className="no996-brand-name" data-no996-brand-name="" hidden />
}

/** Main-chat empty-state hero brand mark: replaces the default DSH whale icon. */
export function HeroBrandMark({ size = 34 }: { size?: number }) {
  return (
    <span className="no996-hero-mark" data-no996-hero-mark="">
      <BrandSymbol size={size} />
    </span>
  )
}

/** Compact composer shortcut to the workbench panel; leaves native composer intact. */
export function ComposerBrandButton({ openWorkbench }: { openWorkbench: () => void }) {
  return (
    <button
      type="button"
      className="no996-wb__composerBtn"
      data-no996-brand-entry="composer"
      aria-label="打开总控台"
      title="打开总控台"
      onClick={openWorkbench}
    >
      <BrandSymbol size={16} />
    </button>
  )
}

export interface WorkbenchHomeProps extends Stage3HomeProps {
  /** Optional shell controller used to expose the stable space id to the home/3D layers. */
  nav?: NavController
}

/** The stage-3 workbench homepage: five organization templates, three shared views and real Agent Teams projections. */
export function WorkbenchHome({ nav, ...props }: WorkbenchHomeProps) {
  useBrandTitle()
  const [spaceId, setSpaceId] = useState<string | null>(props.spaceId ?? null)
  useEffect(() => {
    if (!nav) {
      setSpaceId(props.spaceId ?? null)
      return undefined
    }
    const sync = () => setSpaceId(nav.getSnapshot().spaceId ?? props.spaceId ?? null)
    sync()
    return nav.subscribe(sync)
  }, [nav, props.spaceId])
  return <Stage3Home {...props} spaceId={spaceId} />
}
