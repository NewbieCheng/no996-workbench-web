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

export const inject = ['slots', 'layout', 'uiWorkspace', 'locale', 'shortcuts', 'theme', 'remote.pluginManager']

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
      title="展开侧边栏"
      aria-controls="no996-l4-sidebar"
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
  const installedBundles = createSnapshotStore<Array<{ name: string; label: string; enabled: boolean }>>([])
  const initialScheme: 'light' | 'dark' = ctx.theme.getTheme().active.colorScheme === 'dark' ? 'dark' : 'light'
  const colorScheme = createSnapshotStore<'light' | 'dark'>(initialScheme)
  let explicitScheme: 'light' | 'dark' | null = null

  const applyDomScheme = (scheme: 'light' | 'dark'): void => {
    if (typeof document === 'undefined') return
    const isDark = scheme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    if (document.body) {
      document.body.toggleAttribute('data-ds-dark-theme', isDark)
    }
  }
  applyDomScheme(initialScheme)

  const SYSTEM_BUNDLE_PREFIXES = ['@deepseek-ai/', 'no996-workbench-', '@no996/workbench-']
  const BUNDLE_LABELS = new Map<string, string>([
    ['dsh-codex-subscription', 'Codex 订阅'],
    ['@newbiecheng/dsh-no996-editor', '视频创作台'],
    ['dsh-opencode-go', 'OpenCode Go'],
  ])
  const friendlyBundleLabel = (name: string): string => {
    const known = BUNDLE_LABELS.get(name)
    if (known) return known
    const parts = name.split('/')
    return parts[parts.length - 1].replace(/^dsh-/, '')
  }

  let syncingBundles = false
  const syncInstalledBundles = async (): Promise<void> => {
    if (syncingBundles) return
    const pm = ctx.get?.('remote.pluginManager')
    if (!pm || typeof pm.listBundles !== 'function') return
    syncingBundles = true
    try {
      const result = await pm.listBundles({})
      if (!result?.ok || !Array.isArray(result.value)) return
      const next = result.value
        .filter((bundle: any) => {
          if (!bundle || typeof bundle.name !== 'string') return false
          if (bundle.installed !== true || bundle.enabled !== true) return false
          return !SYSTEM_BUNDLE_PREFIXES.some((prefix) => bundle.name.startsWith(prefix))
        })
        .map((bundle: any) => ({
          name: String(bundle.name),
          label: friendlyBundleLabel(String(bundle.name)),
          enabled: true,
        }))
      const prev = installedBundles.getSnapshot()
      if (prev.length === next.length && prev.every((item, i) => item.name === next[i].name && item.enabled === next[i].enabled)) {
        return
      }
      installedBundles.set(next)
    } catch {
      // Optional service; keep existing list without failing sidebar.
    } finally {
      syncingBundles = false
    }
  }

  ctx.effect(() => {
    applyDomScheme(colorScheme.getSnapshot())
    const off = ctx.on('theme/change', (snapshot: any) => {
      const nextScheme: 'light' | 'dark' = snapshot?.active?.colorScheme === 'dark' ? 'dark' : 'light'
      if (explicitScheme && nextScheme !== explicitScheme) {
        // Ignore transient rollback during reconnect if user explicitly picked a scheme.
        applyDomScheme(explicitScheme)
        return
      }
      explicitScheme = null
      colorScheme.set(nextScheme)
      applyDomScheme(nextScheme)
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
  ctx.effect(() => {
    void syncInstalledBundles()
    const timer = typeof window !== 'undefined' ? window.setInterval(() => { void syncInstalledBundles() }, 15_000) : null
    return () => { if (timer !== null) window.clearInterval(timer) }
  }, 'no996-workbench-sidebar: installed bundles')

  const noopScroller = () => () => {}
  const sectionHookContext = {
    useSectionScroller: () => noopScroller,
  }

  const resolveBestSplitSessionId = (): string | undefined => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null
    const sessions = ctx.get?.('sessions')
    const byId = sessions?.list?.getSnapshot?.()?.byId ?? {}
    const entries = Object.values(byId) as Array<{ id?: string; retainedBy?: Record<string, number> }>
    const exists = (id: string | null | undefined): string | undefined =>
      typeof id === 'string' && id.length > 0 && id in byId ? id : undefined

    // 1. Studio page-bound session (synced by workbench-brand execution bridge)
    if (typeof activePanelId === 'string' && activePanelId.length > 0) {
      try {
        const direct = exists(localStorage.getItem(`no996:studio:session:${activePanelId}`))
        if (direct) return direct
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i)
          if (key && key.startsWith('no996:studio:session:') && key.endsWith(`:${activePanelId}`)) {
            const found = exists(localStorage.getItem(key))
            if (found) return found
          }
        }
      } catch { /* ignore storage errors */ }
    }

    // 2. Currently retained main conversation
    const main = entries.find((e) => typeof e?.id === 'string' && e.id.length > 0 && (e.retainedBy?.mainView ?? 0) > 0)
    if (main?.id) return main.id

    // 3. Pinned Stage3 team root session
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i)
        if (key && key.startsWith('no996:team:root:')) {
          const found = exists(localStorage.getItem(key))
          if (found) return found
        }
      }
    } catch { /* ignore storage errors */ }

    // 4. Any available session
    return entries.find((e) => typeof e?.id === 'string' && e.id.length > 0)?.id
  }

  const openSplitChat = (destination: 'sidebar' | 'float'): void => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null
    if (activePanelId !== null && typeof window !== 'undefined') {
      // Business panels (`总控台`, 17 studios, `记忆`, `知识库`, `自动化任务`):
      // delegate to workbench-brand's embedded official Conversation dock!
      window.dispatchEvent(new CustomEvent('no996:split-chat', {
        detail: { action: destination === 'float' ? 'float' : 'dock' },
      }))
      return
    }
    const sr = ctx.get?.('sidebarRight')
    const sessionId = resolveBestSplitSessionId()
    if (sessionId && typeof sr?.openResource === 'function' && sr.mounted?.getSnapshot?.() !== undefined) {
      sr.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(sessionId)}`, {
        kind: 'subagentchat',
        destination,
      })
      return
    }
    try {
      if (sr && sr.mounted?.getSnapshot?.() !== undefined && typeof sr.isExpanded === 'function' && !sr.isExpanded()) {
        sr.toggleExpanded?.()
      }
    } catch { /* ignore */ }
  }

  const toggleSplitChat = (): void => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null
    if (activePanelId !== null && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('no996:split-chat', { detail: { action: 'toggle' } }))
      return
    }
    const sr = ctx.get?.('sidebarRight')
    try {
      if (sr && sr.mounted?.getSnapshot?.() !== undefined && typeof sr.isExpanded === 'function' && sr.isExpanded()) {
        sr.toggleExpanded?.()
        return
      }
    } catch { /* ignore */ }
    openSplitChat('sidebar')
  }

  const createAndOpenSplitChat = async (): Promise<void> => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null
    if (activePanelId !== null && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('no996:split-chat', { detail: { action: 'new' } }))
      return
    }
    const sr = ctx.get?.('sidebarRight')
    try {
      const rpcId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`
      const res = await fetch('/api/session/create', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'client-request',
          rpcId,
          method: 'session/create',
          payload: { args: { request: { agentPreset: 'no996-team-lead' } } },
        }),
      })
      const body = await res.json().catch(() => null)
      const sessionId = body?.result?.ok === true ? body?.result?.value?.sessionId : undefined
      if (typeof sessionId === 'string' && sessionId.length > 0 && typeof sr?.openResource === 'function' && sr.mounted?.getSnapshot?.() !== undefined) {
        const enableRpcId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`
        fetch('/api/agentTeams/setEnabled', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify({
            type: 'client-request',
            rpcId: enableRpcId,
            method: 'agentTeams/setEnabled',
            payload: { args: { agentId: sessionId, enabled: true } },
          }),
        }).catch(() => {})
        sr.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(sessionId)}`, {
          kind: 'subagentchat',
          destination: 'sidebar',
        })
        return
      }
    } catch { /* fallback below */ }
    openSplitChat('sidebar')
  }

  const openNativeSettings = (): void => {
    const entry = ctx.shortcuts?.catalog?.getSnapshot?.()?.find((row: any) => row?.id === 'settings.open')
    const binding = entry?.binding
    const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform)
    const code: string = typeof binding?.code === 'string' && binding.code.length > 0 ? binding.code : 'Comma'
    const modifiers: string[] = Array.isArray(binding?.modifiers)
      ? binding.modifiers
      : [isMac ? 'meta' : 'control', 'alt']
    const dispatch = (): void => {
      if (typeof window === 'undefined' || typeof document === 'undefined') return
      const active = document.activeElement
      if (active instanceof HTMLElement && active !== document.body) {
        active.blur()
      }
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: code === 'Comma' ? ',' : code,
        code,
        ctrlKey: modifiers.includes('control'),
        altKey: modifiers.includes('alt'),
        shiftKey: modifiers.includes('shift'),
        metaKey: modifiers.includes('meta'),
        bubbles: true,
        cancelable: true,
      }))
      window.setTimeout(() => {
        if (document.querySelector('[role="dialog"]')) return
        const directTrigger = document.querySelector<HTMLElement>('.no996-l4-sidebar__settingsSlot button[aria-haspopup="dialog"]')
        directTrigger?.click()
      }, 60)
    }
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => dispatch())
    } else {
      setTimeout(dispatch, 0)
    }
  }

  const injectProps = () => ({
    startSession: (workspaceId?: string) => ctx.get('uiWorkspace')?.startSession?.(workspaceId),
    toggleSidebar: () => ctx.layout.toggleSidebar(),
    selectPanel: (id: string | null) => ctx.layout.selectPanel(id),
    openNativeSettings,
    setThemePreference: (mode: 'light' | 'dark') => {
      explicitScheme = mode
      colorScheme.set(mode)
      applyDomScheme(mode)
      try {
        ctx.theme.setTheme(mode)
      } catch {
        // Keep DOM + snapshot updated even if host theme API rejects momentarily.
      }
    },
    openSplitChat,
    toggleSplitChat,
    createAndOpenSplitChat,
    sectionHookContext,
    openPluginsPanel: () => ctx.layout.selectPanel('plugins'),
    hooks: {
      panels,
      installedBundles,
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
