/**
 * Client half of @no996/workbench-sidebar (L4 light fork of @deepseek-ai/dsh-client-ui-sidebar).
 *
 * Activated when `config/workbench-web.patch.yml` disables built-in `ui-sidebar`.
 * Owns the `sidebar` slot AND all 8 standard child slots cleanly (zero SlotOwnershipError),
 * keeping every sibling plugin (`workbench-memory`, `workbench-knowledge`, `workbench-brand`,
 * `ui-workspace`, `ui-settings-general`, etc.) working verbatim.
 */
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import { resolveSlotLabel } from '@deepseek-ai/dsh-client-ui-slots'
import sidebarCss from './sidebar.css'
import { SidebarRoot } from './SidebarRoot.tsx'
import type { SidebarPanelEntry } from './model.ts'

export const name = 'no996-workbench-sidebar-client'

export const inject = ['slots', 'layout', 'uiWorkspace', 'locale', 'shortcuts', 'theme']

const SIDEBAR_SECTION_INJECT = {
  hooks: {
    sectionScroller: (_standard: unknown, context: { useSectionScroller?: unknown }) => context?.useSectionScroller,
  },
}

function PanelIcon({ id, size, active, renderSlot }: any) {
  return renderSlot('sidebar.panellist', { size, active }, { only: id })
}

function PanelTrailing({ id, wide, active, renderSlot }: any) {
  return renderSlot('sidebar.panellist.trailing', { wide, active }, { only: id })
}

function HeaderLeadingControls({ toggleSidebar }: any) {
  return (
    <button
      type="button"
      data-sidebar-opener="true"
      aria-label="展开侧边栏"
      onClick={() => toggleSidebar?.()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 28,
        height: 28,
        border: 0,
        borderRadius: 8,
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        cursor: 'pointer',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.2" y="2.8" width="13.6" height="12.4" rx="2.4" />
        <path d="M6.8 2.8v12.4" />
      </svg>
    </button>
  )
}

export function apply(ctx: any): void {
  // 1. Scoped stylesheet, disposed on unload.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-no996-l4-sidebar', '')
    style.textContent = sidebarCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-workbench-sidebar: stylesheet')

  const panels = createSnapshotStore<SidebarPanelEntry[]>([])
  const colorScheme = createSnapshotStore<'light' | 'dark'>(ctx.theme.getTheme().active.colorScheme)

  ctx.effect(() => {
    const off = ctx.on('theme/change', (snapshot: any) => {
      colorScheme.set(snapshot.active.colorScheme)
    })
    return () => {
      if (typeof off === 'function') off()
      else if (typeof ctx.off === 'function') ctx.off('theme/change', off)
    }
  }, 'no996-workbench-sidebar: theme')

  const syncPanels = (): void => {
    const next: SidebarPanelEntry[] = ctx.slots
      .entriesOfSlot('sidebar.panellist')
      .map(({ options }: any) => {
        const id = String(options?.id ?? '')
        return {
          id,
          order: Number(options?.order ?? 0),
          label: String(resolveSlotLabel(options?.label) ?? id),
        }
      })
      .filter((item: SidebarPanelEntry) => item.id.length > 0)
      .sort((a: SidebarPanelEntry, b: SidebarPanelEntry) => a.order - b.order)

    const prev = panels.getSnapshot()
    if (
      prev.length === next.length &&
      prev.every((item, i) => item.id === next[i].id && item.order === next[i].order && item.label === next[i].label)
    ) {
      return
    }
    panels.set(next)
  }

  ctx.effect(() => ctx.slots.subscribe('sidebar.panellist', syncPanels), 'no996-workbench-sidebar: panels')
  ctx.effect(() => ctx.locale.subscribe(syncPanels), 'no996-workbench-sidebar: locale')

  const noopScroller = () => () => {}
  const sectionHookContext = {
    useSectionScroller: () => noopScroller,
  }

  const openSplitChat = (destination: 'sidebar' | 'float'): void => {
    const sessions = ctx.get?.('sessions')
    const byId = sessions?.list?.getSnapshot?.()?.byId ?? {}
    const entries = Object.values(byId) as Array<{ id?: string; retainedBy?: Record<string, number> }>
    const main = entries.find((e) => typeof e?.id === 'string' && e.id.length > 0 && (e.retainedBy?.mainView ?? 0) > 0)
      ?? entries.find((e) => typeof e?.id === 'string' && e.id.length > 0)
    const sr = ctx.get?.('sidebarRight')
    if (main?.id && typeof sr?.openResource === 'function') {
      sr.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(main.id)}`, {
        kind: 'subagentchat',
        destination,
      })
      return
    }
    ctx.layout.selectPanel(null)
  }

  const injectProps = () => ({
    startSession: (workspaceId?: string) => ctx.get('uiWorkspace')?.startSession?.(workspaceId),
    toggleSidebar: () => ctx.layout.toggleSidebar(),
    selectPanel: (id: string | null) => ctx.layout.selectPanel(id),
    setThemePreference: (mode: 'light' | 'dark') => ctx.theme.setTheme(mode),
    openSplitChat,
    sectionHookContext,
    hooks: {
      panels,
      panelInfo: ctx.layout.panelInfo,
      colorScheme,
    },
  })

  ctx.slots.inject('sidebar', function* () {
    yield ctx.slots.registerFactory({
      name: 'sidebar.panel.icon',
      scope: 'root',
      inline: true,
      children: { 'sidebar.panellist': { kind: 'list', scope: 'root' } },
    }, PanelIcon)

    yield ctx.slots.registerFactory({
      name: 'sidebar.panel.trailing',
      scope: 'root',
      inline: true,
      children: { 'sidebar.panellist.trailing': { kind: 'list', scope: 'root', inline: true } },
    }, PanelTrailing)

    yield ctx.slots.register({
      name: 'sidebar',
      children: {
        'sidebar.brand.mark': { kind: 'single', scope: 'root' },
        'sidebar.brand.name': { kind: 'single', scope: 'root' },
        'sidebar.toggle.badge': { kind: 'single', scope: 'root' },
        'sidebar.panellist.actions': { kind: 'list', scope: 'root' },
        'sidebar.workspaces': { kind: 'single', scope: 'root', inject: SIDEBAR_SECTION_INJECT },
        'sidebar.settings': { kind: 'single', scope: 'root' },
        'sidebar.footer.action': { kind: 'list', scope: 'root' },
        'sidebar.session.action': { kind: 'hoc', scope: 'root' },
      },
      inject: injectProps,
    }, SidebarRoot)
  })

  ctx.slots.inject('shell.leading', () =>
    ctx.slots.register({ name: 'shell.leading', inject: injectProps }, HeaderLeadingControls))

  syncPanels()
}
