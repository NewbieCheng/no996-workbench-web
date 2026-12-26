import { useEffect, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import { Banner, Button, SkeletonRows } from '../../../../shared/workbench-ui/client/ui.tsx'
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

const noSubscription = () => () => {}
const noSnapshot = () => null

/**
 * Never initialize a temporary `host` lead before the space identity arrives.
 * The single space-context initialization trigger lives in index.tsx
 * (`ctx.effect` -> `nav.refreshSpace()`); this view only subscribes.
 */
export function WorkbenchHome({ nav, ...props }: WorkbenchHomeProps) {
  useBrandTitle()
  const snapshot = useSyncExternalStore(nav?.subscribe ?? noSubscription, nav?.getSnapshot ?? noSnapshot, noSnapshot)
  const spaceId = snapshot?.spaceId ?? props.spaceId ?? null
  const spaceLabel = snapshot?.spaceLabel ?? props.spaceLabel ?? null
  const hostOrigin = typeof window !== 'undefined' ? window.location.origin : null
  // Guard retained: do not render Stage3Home until the space identity arrives.
  // The pending/error states are local to this content container (skeleton or
  // banner + retry), never a bare full-page connection screen.
  if (nav && !spaceId) {
    return (
      <div style={{ container: 'no996-stage / inline-size', height: '100%', minWidth: 0, width: '100%' }}>
        <div style={{ padding: 16 }}>
          {snapshot?.spaceStatus === 'error' ? (
            <>
              <Banner tone="error" role="alert">
                {snapshot.spaceError ?? '无法确认当前空间，暂未连接团队。'}
              </Banner>
              <div style={{ marginTop: 8 }}>
                <Button variant="secondary" size="sm" onClick={() => void nav.refreshSpace()}>重试</Button>
              </div>
            </>
          ) : (
            <SkeletonRows label="正在连接工作空间…" />
          )}
        </div>
      </div>
    )
  }
  return (
    <div style={{ container: 'no996-stage / inline-size', height: '100%', minWidth: 0, width: '100%' }}>
      <Stage3Home {...props} spaceId={spaceId} spaceLabel={spaceLabel} hostOrigin={hostOrigin} />
    </div>
  )
}
