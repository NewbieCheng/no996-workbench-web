/**
 * Build-time adapter for the legacy `react-router-dom` import.
 *
 * The preview shell only uses an in-memory route for its `?swb=<page>` view
 * selection. Keeping that route in a module-level store preserves the selected
 * view across official main-panel navigation without touching the browser URL,
 * the official chat route or any session state. `resetNo996Router` restores
 * the initial route when the plugin unloads.
 */
import {
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react'

export interface No996Location {
  readonly pathname: string
  readonly search: string
  readonly hash: string
  readonly state: unknown
  readonly key: string
}

const INITIAL_LOCATION: No996Location = {
  pathname: '/workbench/control',
  search: '',
  hash: '',
  state: null,
  key: 'initial',
}

let locationState: No996Location = INITIAL_LOCATION
let sequence = 0
const listeners = new Set<() => void>()
let exitHandler: (() => void) | null = null

function emit(): void {
  for (const listener of [...listeners]) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function getSnapshot(): No996Location {
  return locationState
}

/** Set the handler used by the legacy "return to workbench" link to leave preview. */
export function setNo996ExitHandler(handler: (() => void) | null): void {
  exitHandler = handler
}

/** Release route state and exit callback when the plugin unloads. */
export function resetNo996Router(): void {
  locationState = INITIAL_LOCATION
  exitHandler = null
  sequence = 0
  emit()
}

interface NavigateOptions {
  readonly replace?: boolean
}

interface ToObject {
  readonly pathname?: string
  readonly search?: string
  readonly hash?: string
  readonly state?: unknown
}

function resolveTarget(to: unknown): No996Location {
  if (typeof to === 'string') {
    const hashIndex = to.indexOf('#')
    const hash = hashIndex >= 0 ? to.slice(hashIndex) : ''
    const withoutHash = hashIndex >= 0 ? to.slice(0, hashIndex) : to
    const queryIndex = withoutHash.indexOf('?')
    const pathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash
    const search = queryIndex >= 0 ? withoutHash.slice(queryIndex) : ''
    return {
      pathname: pathname || locationState.pathname,
      search,
      hash,
      state: null,
      key: `route-${++sequence}`,
    }
  }
  if (to !== null && typeof to === 'object') {
    const target = to as ToObject
    return {
      pathname: target.pathname ?? locationState.pathname,
      search: target.search ?? '',
      hash: target.hash ?? '',
      state: target.state ?? null,
      key: `route-${++sequence}`,
    }
  }
  return { ...locationState, key: `route-${++sequence}` }
}

export function useLocation(): No996Location {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

export function useInRouterContext(): boolean {
  return true
}

export function useNavigate(): (to: unknown, options?: NavigateOptions) => void {
  return (to: unknown, _options?: NavigateOptions) => {
    const next = resolveTarget(to)
    if (
      next.pathname === locationState.pathname
      && next.search === locationState.search
      && next.hash === locationState.hash
    ) {
      return
    }
    locationState = next
    emit()
  }
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  readonly to: unknown
  readonly replace?: boolean
  readonly children?: ReactNode
}

/**
 * Minimal Link adapter. Object targets with a `?swb=` search stay inside the
 * preview route; a bare `/workbench/control` target is the legacy exit link
 * and asks the host to show the official conversation panel again.
 */
export function Link({ to, replace: _replace, children, onClick, ...rest }: LinkProps): ReactNode {
  const navigate = useNavigate()
  const isObject = to !== null && typeof to === 'object'
  const target = isObject ? to as ToObject : null
  const search = target?.search ?? (typeof to === 'string' && to.includes('?') ? to.slice(to.indexOf('?')) : '')
  const exiting = typeof to === 'string' && search === ''
  const href = exiting ? '#no996-workbench' : `${target?.pathname ?? (typeof to === 'string' ? to.split('?')[0] : '/workbench/control')}${search}`
  function handleClick(event: MouseEvent<HTMLAnchorElement>): void {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (exiting) {
      exitHandler?.()
      return
    }
    navigate(to)
  }
  return <a {...rest} href={href} onClick={handleClick}>{children}</a>
}
