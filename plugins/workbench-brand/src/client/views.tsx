import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import { BrandSymbol } from './shell/brand-logo.tsx'
import type { NavController } from './sidebar/nav-controller.ts'
import { BRAND_TITLE } from './tokens'
import { Stage3Home, type Stage3HomeProps } from './stage3/Stage3Home.tsx'
import type { Stage3RunState } from './stage3/Stage3ComposerHost.tsx'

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
  /** Official framework-wired Session provider supplied by the slot runtime. */
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  /** Official framework slot renderer for the child `no996.stage3.composer` slot. */
  renderSlot?: (key: 'no996.stage3.composer', owner: {
    readonly showTranscript?: boolean
    readonly previewOpen?: boolean
    readonly view?: 'chat' | 'trajectory'
    readonly onPromptSubmitted?: (sessionId: string) => void
    readonly onRunStateChange?: (state: Stage3RunState) => void
  }) => ReactNode
}

/** All four views follow the actual panel width and reset only on a space change. */
export function WorkbenchHome({ nav, ...props }: WorkbenchHomeProps) {
  useBrandTitle()
  const initialSpace = nav?.getSnapshot().spaceId ?? props.spaceId ?? null
  const [spaceId, setSpaceId] = useState<string | null>(initialSpace)
  const [resetKey, setResetKey] = useState<string>(initialSpace ?? '')
  const hydratedRef = useRef(initialSpace !== null)
  const realSpaceRef = useRef<string | null>(initialSpace)
  useEffect(() => {
    if (!nav) {
      setSpaceId(props.spaceId ?? null)
      return undefined
    }
    const sync = () => {
      const next = nav.getSnapshot().spaceId ?? props.spaceId ?? null
      if (!hydratedRef.current) {
        // Initial null -> actual space hydration is not a user space switch;
        // keep the current Stage3Home instance and an open dialog intact.
        if (next !== null) {
          hydratedRef.current = true
          realSpaceRef.current = next
        }
      } else if (next !== null && next !== realSpaceRef.current) {
        realSpaceRef.current = next
        setResetKey(next)
      }
      setSpaceId(next)
    }
    sync()
    return nav.subscribe(sync)
  }, [nav, props.spaceId])
  return (
    <div style={{ container: 'no996-stage / inline-size', height: '100%', minWidth: 0, width: '100%' }}>
      <Stage3Home key={resetKey} {...props} spaceId={spaceId} />
    </div>
  )
}
