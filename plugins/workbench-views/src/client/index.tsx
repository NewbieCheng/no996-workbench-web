/**
 * Browser half of @no996/workbench-views.
 *
 * Development-preview-only package: it is no longer part of the production
 * default plugin list and is loaded only when explicitly passed through
 * `pluginSpecs` for development/acceptance checks.
 *
 * Contributions (all additive, every registration owned by ctx.effect):
 * - `main` keyed panel `no996.workbench.views` — a full-size anchor that
 *   reserves the official main column for the workbench.
 * - `sidebar.panellist` with the same id — the explicit dev-preview entry
 *   labelled 「预览资产（27）」.
 * - `conversation.input.right` — an optional compact button that opens the
 *   panel on explicit click (never auto-selects it).
 *
 * The existing `SuperWorkbenchPreview` shell and the 27 retained business
 * preview assets (operations/content-studios/media-studios, nine each) are bundled as-is. Because the official keyed `main` slot unmounts an
 * entry when the user switches to the native conversation, the shell is kept
 * mounted by a `shell.overlay` keeper and portalled into our own fixed host
 * positioned over the `main` anchor. Switching back therefore preserves the
 * shell's in-memory state (selected view, drafts, space scope). This creates
 * no React root and no iframe, and never touches official chat/session state.
 * Plugin unload disposes every slot registration, the portal host, the theme
 * bridge, the in-memory route and the injected `<style>` element.
 */
import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { LayoutGrid } from 'lucide-react'
import SuperWorkbenchPreview from '../../../../src/features/super-workbench/SuperWorkbenchPreview.tsx'
import { SUPER_PAGES } from '../../../../src/features/super-workbench/model.ts'
import { connectNo996Theme, setNo996Dark } from './theme-shim.ts'
import { resetNo996Router, setNo996ExitHandler } from './router-shim.tsx'
import { Button, acquireSharedStyle } from '../../../../shared/workbench-ui/client/ui.tsx'
import workbenchCss from 'virtual:no996-views-css'

export const name = 'no996-workbench-views-client'

/** Cordis service dependencies: slot registry, official theme owner, panel router. */
export const inject = ['slots', 'theme', 'layout']

/** Shared by the sidebar entry and the keyed main panel. */
const PANEL_ID = 'no996.workbench.views'
const INPUT_ENTRY_ID = 'no996.workbench.views.open'
const STYLE_ATTRIBUTE = 'data-no996-views'
const VIEW_COUNT = SUPER_PAGES.length

/* -------------------------------------------------------------------------- */
/* Anchor store: the main-slot host publishes its DOM node for the keeper.     */
/* -------------------------------------------------------------------------- */

let anchorElement: HTMLElement | null = null
const anchorListeners = new Set<() => void>()

function emitAnchor(): void {
  for (const listener of [...anchorListeners]) listener()
}

function setAnchorElement(next: HTMLElement | null): void {
  if (anchorElement === next) return
  anchorElement = next
  emitAnchor()
}

function subscribeAnchor(listener: () => void): () => void {
  anchorListeners.add(listener)
  return () => { anchorListeners.delete(listener) }
}

function getAnchorElement(): HTMLElement | null {
  return anchorElement
}

/** `main` slot occupant: reserves the official main column and publishes its rect. */
function MainAnchor(): ReactNode {
  const ref = useRef<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    const element = ref.current
    setAnchorElement(element)
    return () => { setAnchorElement(null) }
  }, [])
  return (
    <div ref={ref} className="no996-views-anchor" data-no996-views-anchor="" aria-hidden="true">
      正在载入不加班工作台视图…
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Keeper: stays mounted in `shell.overlay`, portals the shell into our host.  */
/* -------------------------------------------------------------------------- */

interface KeeperProps {
  readonly usePanelInfo: <T>(selector: (info: { readonly activePanelId: string | null }) => T) => T
}

function WorkbenchKeeper({ usePanelInfo }: KeeperProps): ReactNode {
  const active = usePanelInfo((info) => info.activePanelId === PANEL_ID)
  const anchor = useSyncExternalStore(subscribeAnchor, getAnchorElement, getAnchorElement)
  const hostRef = useRef<HTMLDivElement | null>(null)
  if (hostRef.current === null) {
    const host = document.createElement('div')
    host.className = 'no996-views-portal-host'
    host.setAttribute('data-no996-views-portal', '')
    host.style.display = 'none'
    hostRef.current = host
  }
  const host = hostRef.current

  useLayoutEffect(() => {
    const element = hostRef.current
    if (element === null) return
    document.body.appendChild(element)
    return () => { element.remove() }
  }, [])

  useLayoutEffect(() => {
    if (!active || anchor === null) {
      host.style.display = 'none'
      return
    }
    let frame = 0
    const sync = (): void => {
      const rect = anchor.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        host.style.display = 'none'
        return
      }
      host.style.display = 'block'
      host.style.left = `${Math.round(rect.left)}px`
      host.style.top = `${Math.round(rect.top)}px`
      host.style.width = `${Math.round(rect.width)}px`
      host.style.height = `${Math.round(rect.height)}px`
    }
    const schedule = (): void => {
      if (frame !== 0) return
      frame = requestAnimationFrame(() => {
        frame = 0
        sync()
      })
    }
    sync()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
    observer?.observe(anchor)
    window.addEventListener('resize', schedule)
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', schedule)
      host.style.display = 'none'
    }
  }, [active, anchor, host])

  return createPortal(
    <div className="no996-views-root wb-ui" data-no996-views="">
      <SuperWorkbenchPreview />
    </div>,
    host,
  )
}

/* -------------------------------------------------------------------------- */
/* Small native-looking contributions.                                        */
/* -------------------------------------------------------------------------- */

function WorkbenchNavIcon({ size }: { readonly size?: number }): ReactNode {
  return <LayoutGrid size={size ?? 18} strokeWidth={1.7} aria-hidden="true" />
}

function OpenWorkbenchButton({ onClick }: { readonly onClick: () => void }): ReactNode {
  return (
    <Button
      variant="ghost"
      className="no996-views-open-button"
      data-no996-views-open=""
      title={`打开不加班 · 预览资产（${VIEW_COUNT} 个离线 UI 预览）`}
      aria-label={`打开工作台离线预览资产（${VIEW_COUNT} 个）`}
      onClick={onClick}
      icon={<LayoutGrid size={15} strokeWidth={1.7} aria-hidden="true" />}
    >
      <span>预览资产</span>
    </Button>
  )
}

export function apply(ctx: any): void {
  // 0. Shared workbench-ui tokens: reference-counted across plugins and
  //    injected before the scoped preview stylesheet, which must not bundle
  //    or re-scope shared tokens. The returned disposer is owned by ctx.effect.
  ctx.effect(() => acquireSharedStyle(), 'no996-views: shared workbench ui styles')

  // 1. Scoped styles: source CSS is scoped at build time; the bridge is
  //    appended as-is. Removing the <style> restores the official surface.
  ctx.effect(() => {
    const style = document.createElement('style')
    style.setAttribute(STYLE_ATTRIBUTE, '')
    style.textContent = workbenchCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-views: scoped styles')

  // 2. Theme bridge over the official theme owner (no second preference).
  ctx.effect(() => {
    const readDark = (): boolean => ctx.theme.getTheme().active.colorScheme === 'dark'
    const disposeBridge = connectNo996Theme({
      dark: readDark(),
      setMode: (mode) => { ctx.theme.setTheme(mode) },
      subscribe: (_listener) => {
        const off = ctx.on('theme/change', () => { setNo996Dark(readDark()) })
        return () => { off() }
      },
    })
    return () => {
      disposeBridge()
    }
  }, 'no996-views: theme bridge')

  // 3. Legacy non-workbench link exits back to the official conversation.
  ctx.effect(() => {
    setNo996ExitHandler(() => { ctx.layout.selectPanel(null) })
    return () => { setNo996ExitHandler(null) }
  }, 'no996-views: exit link')

  // 4. Terminal cleanup for the in-memory route and anchor store.
  ctx.effect(() => () => {
    setAnchorElement(null)
    resetNo996Router()
  }, 'no996-views: in-memory route')

  // 5. Official main panel (same key as the sidebar entry id).
  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register(
    { name: 'main', key: PANEL_ID },
    MainAnchor,
  )), 'no996-views: main panel')

  // 6. Sidebar entry.
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
    { name: 'sidebar.panellist', id: PANEL_ID, order: 45, label: () => `不加班 · 预览资产（${VIEW_COUNT}）` },
    WorkbenchNavIcon,
  )), 'no996-views: sidebar entry')

  // 7. Optional composer entry: explicit click only, never auto-selects.
  ctx.effect(() => ctx.slots.inject('conversation.input.right', () => ctx.slots.register(
    { name: 'conversation.input.right', id: INPUT_ENTRY_ID, order: 860, label: () => '打开工作台预览资产' },
    () => <OpenWorkbenchButton onClick={() => { ctx.layout.selectPanel(PANEL_ID) }} />,
  )), 'no996-views: composer button')

  // 8. Keep-alive keeper in the frame-wide overlay layer.
  ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register(
    { name: 'shell.overlay', id: 'no996.workbench.views.keeper', order: 10 },
    WorkbenchKeeper,
  )), 'no996-views: keep-alive keeper')
}
