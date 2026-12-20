/**
 * Client half of @no996/workbench-brand.
 *
 * Public extension points only:
 * - `sidebar.brand.mark` / `sidebar.brand.name` / `conversation.hero.brand.mark`
 *   (single slots shadowed at priority -10; original company artwork, official
 *   occupants return when this plugin unloads)
 * - `sidebar.panellist` + matching `main` keys: brand-owned business entries
 *   (总控台 / 我的团队 / 我的项目 / 我的面板) with space-scoped user preferences
 *   for visibility, order and grouping. Sibling/official entries keep their
 *   own registrations and are never hidden or re-registered here.
 * - `shell.overlay`: the sidebar preference editor opened from blank sidebar
 *   context menu (settings section renders the same editor embedded)
 * - `conversation.input.right`: compact shortcut back to the workbench
 * - `settings.section` / `settings.section.icon`: additive 「自定义侧栏」 and
 *   「模型接入」 sections; official settings remain untouched
 * - `ctx.theme.overrideTokens` for the official orange alias layer
 * The only document mutations are the plugin-owned `<style data-no996-brand>`,
 * the document title while the workbench panel is mounted, the blank-sidebar
 * contextmenu listener, and the modal editor's own focus handling; all are
 * disposed with this plugin.
 */
import kitTokensCss from './design-kit/tokens.css'
import kitButtonCss from './design-kit/button.css'
import brandCss from './brand.css'
import stage3Css from './stage3/stage3.css'
import collaborationCss from './stage3/collaboration.css'
import spaceSwitcherCss from './stage3/space-switcher.css'
import providersCss from './providers/providers.css'
import sidebarCss from './sidebar.css'
import navCss from './sidebar/nav.css'
import { AboutFooterAction } from './sidebar/AboutFooterAction.tsx'
import {
  PROVIDERS_SECTION_ID, PROVIDERS_SECTION_LABEL, PROVIDERS_SECTION_ORDER,
  ProvidersIcon, ProvidersSection,
} from './providers/ProvidersSection.tsx'
import { BrandMark } from './shell/brand-logo.tsx'
import { ControlIcon, SidebarLayoutIcon } from './shell/icons.tsx'
import { isSidebarContextTarget } from './shell/sidebar-context.ts'
import { AgentsIcon, ProjectsIcon, ToolsIcon } from './sidebar/icons.tsx'
import { AgentsPanel } from './sidebar/AgentsPanel.tsx'
import { ToolsPanel } from './sidebar/ToolsPanel.tsx'
import { ProjectsPanel } from './sidebar/ProjectsPanel.tsx'
import { NavController } from './sidebar/nav-controller.ts'
import { navEntryById, type NavIconKey } from './sidebar/nav.ts'
import { NavEditorOverlay, SidebarSettingsSection } from './sidebar/NavEditor.tsx'
import { PANEL_ID, THEME_SOURCE, TOKEN_OVERRIDES } from './tokens'
import { BrandName, ComposerBrandButton, HeroBrandMark, WorkbenchHome } from './views.tsx'
import { ChaseHeroFrame } from './ChaseHeroFrame.tsx'
import { registerNativeChat, type NativeChatDockHandle } from './chat/index.ts'
import { STUDIO_PAGES, StudioIcon, findStudioPage, type StudioPageId } from './studios/index.ts'
import { platformIconForPanelId } from './design-kit/index.ts'
import { StudioPanel } from './studio-main.tsx'
import { BUSINESS_PAGE_EVENT } from './stage3/boardEntries.ts'

export const name = 'no996-workbench-brand-client'

export const inject = ['slots', 'theme', 'layout', 'sessions', 'uiWorkspace']

/** Official main-panel keys owned by sibling plugins; never shadowed, only navigated to. */
const PLUGINS_PANEL_ID = 'plugins'
const KNOWLEDGE_PANEL_ID = 'no996.workbench-knowledge'

const NAV_ICON_COMPONENTS: Record<Exclude<NavIconKey, 'studio'>, (props: { size?: number; active?: boolean }) => any> = {
  control: ControlIcon,
  team: AgentsIcon,
  projects: ProjectsIcon,
  panels: ToolsIcon,
}

function StudioNavIcon({ pageId, size = 18 }: { pageId: StudioPageId; size?: number }) {
  const page = findStudioPage(pageId)
  return (
    <span className="no996-studio-nav-icon" aria-hidden="true">
      <StudioIcon name={page?.icon ?? 'titles'} size={size} />
    </span>
  )
}

/**
 * Land on the workbench (总控台) on a cold boot only. Never steals a selected
 * official panel or a user interaction: retries are bounded and cancel on input.
 */
function landOnWorkbench(ctx: any): () => void {
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let attempts = 0

  const stop = (): void => {
    if (stopped) return
    stopped = true
    if (timer !== undefined) clearTimeout(timer)
    if (typeof window !== 'undefined') {
      window.removeEventListener?.('pointerdown', stop, true)
      window.removeEventListener?.('keydown', stop, true)
    }
  }

  try {
    if (ctx.layout.panelInfo.getSnapshot().activePanelId !== null) return stop
  } catch {
    return stop
  }

  if (typeof window !== 'undefined') {
    window.addEventListener?.('pointerdown', stop, true)
    window.addEventListener?.('keydown', stop, true)
  }

  const attempt = (): void => {
    if (stopped) return
    let active: string | null = null
    try {
      active = ctx.layout.panelInfo.getSnapshot().activePanelId
    } catch {
      stop()
      return
    }
    if (active !== null) {
      stop()
      return
    }
    try {
      ctx.layout.selectPanel(PANEL_ID)
    } catch {
      // The layout registry may not have observed the new main entry yet.
    }
    attempts += 1
    try {
      if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) {
        stop()
        return
      }
    } catch {
      stop()
      return
    }
    if (attempts >= 30) {
      stop()
      return
    }
    timer = setTimeout(attempt, 100)
  }

  attempt()
  return stop
}

export function apply(ctx: any): void {
  const readService = (serviceName: string): any => {
    try {
      if (typeof ctx.get === 'function') {
        const value = ctx.get(serviceName)
        if (value !== undefined && value !== null) return value
      }
    } catch {
      // Fall through to the injected property or optional absence.
    }
    return ctx[serviceName]
  }

  // 1. Plugin-owned runtime stylesheet, removed by its disposer.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-no996-brand', '')
    style.textContent = `${kitTokensCss}\n${kitButtonCss}\n${brandCss}\n${stage3Css}\n${collaborationCss}\n${spaceSwitcherCss}\n${providersCss}\n${sidebarCss}\n${navCss}`
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-workbench-brand: runtime stylesheet')

  // 2. Official theme alias layer; unchanged when the plugin unloads.
  ctx.effect(
    () => ctx.theme.overrideTokens(THEME_SOURCE, TOKEN_OVERRIDES),
    'no996-workbench-brand: official theme tokens',
  )

  const nav = new NavController()
  ctx.effect(() => {
    void nav.refreshSpace()
    return () => { nav.dispose() }
  }, 'no996-workbench-brand: space-scoped nav preferences')

  const openConversation = (): void => { ctx.layout.selectPanel(null) }
  const openPlugins = (): boolean => {
    try {
      ctx.layout.selectPanel(PLUGINS_PANEL_ID)
      return true
    } catch (error) {
      console.warn('[no996-workbench-brand] 官方插件管理面板暂不可用', error)
      return false
    }
  }
  const openKnowledge = (): boolean => {
    try {
      ctx.layout.selectPanel(KNOWLEDGE_PANEL_ID)
      return true
    } catch (error) {
      console.warn('[no996-workbench-brand] 知识库面板暂不可用（可能已在本空间停用）', error)
      return false
    }
  }
  const openWorkbench = (): void => { ctx.layout.selectPanel(PANEL_ID) }
  const writeConversationDraft = (sessionId: string, text: string): boolean => {
    try {
      const conversation = readService('conversation')
      const shell = conversation?.input?.shell?.(sessionId)
      if (!shell || typeof shell.setDraft !== 'function') return false
      shell.setDraft(text)
      return true
    } catch {
      return false
    }
  }
  const studioKey = (pageId: StudioPageId): string => `no996.studio.${pageId}`
  const openStudio = (pageId: StudioPageId): boolean => {
    try {
      ctx.layout.selectPanel(studioKey(pageId))
      return true
    } catch (error) {
      console.warn('[no996-workbench-brand] 创作页暂不可用', error)
      return false
    }
  }

  let chatDock: NativeChatDockHandle | null = null
  try {
    chatDock = registerNativeChat(ctx)
  } catch (error) {
    console.warn('[no996-workbench-brand] 原生 AI 对话容器暂不可用，使用官方主对话入口', error)
  }

  // 3. Shadow only the leaf brand slots at priority -10 so the official
  //    sidebar (新会话, 工作区, 新建工作区, 搜索, 设置) stays 100% intact and
  //    disabling this plugin restores the official logo verbatim.
  ctx.effect(() => ctx.slots.inject('sidebar.brand.mark', () =>
    ctx.slots.register({ name: 'sidebar.brand.mark', priority: -10 }, BrandMark)),
  'no996-workbench-brand: sidebar brand mark')

  ctx.effect(() => ctx.slots.inject('sidebar.brand.name', () =>
    ctx.slots.register({ name: 'sidebar.brand.name', priority: -10 }, BrandName)),
  'no996-workbench-brand: sidebar brand name')

  ctx.effect(() => ctx.slots.inject('conversation.hero.brand.mark', () =>
    ctx.slots.register({ name: 'conversation.hero.brand.mark', priority: -10 }, HeroBrandMark)),
  'no996-workbench-brand: conversation hero brand mark')

  ctx.effect(() => ctx.slots.inject('conversation.hero.frame', () =>
    ctx.slots.register({ name: 'conversation.hero.frame', id: 'no996-chase-hero', order: -10 }, ChaseHeroFrame)),
  'no996-workbench-brand: CHASE hero background frame')

  // 3b. Footer `关于我们` action beside native Settings (rendered inside L4 workbench-sidebar).
  ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action',
    id: 'no996-about',
    order: -10,
    inject: () => ({}),
  }, AboutFooterAction)), 'no996-workbench-brand: about footer action')

  // 4. Brand-owned business navigation rows. Registrations are rebuilt from
  //    the committed preference record so order/visibility follow the user's
  //    saved sidebar while official/sibling entries keep their own rows.
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => {
    const rowDisposers: Array<() => void> = []
    const sync = (): void => {
      for (const dispose of rowDisposers.splice(0).reverse()) {
        try { dispose() } catch { /* entry already disposed with its effect */ }
      }
      nav.visibleIds().forEach((id, index) => {
        const entry = navEntryById(id, nav.catalog)
        if (!entry) return
        const platformIcon = platformIconForPanelId(entry.id, 18)
        const icon = platformIcon
          ? (props: { size?: number; active?: boolean }) => platformIconForPanelId(entry.id, props.size ?? 18)
          : entry.studioPageId
            ? (props: { size?: number; active?: boolean }) => <StudioNavIcon pageId={entry.studioPageId!} size={props.size ?? 18} />
            : NAV_ICON_COMPONENTS[entry.icon as Exclude<NavIconKey, 'studio'>]
        const dispose = ctx.slots.register({
          name: 'sidebar.panellist',
          id: entry.id,
          order: -1000 + index * 10,
          label: () => entry.label,
        }, icon)
        if (typeof dispose === 'function') rowDisposers.push(dispose)
      })
    }
    const unsubscribe = nav.subscribe(sync)
    sync()
    return () => {
      unsubscribe()
      for (const dispose of rowDisposers.splice(0).reverse()) {
        try { dispose() } catch { /* ignore disposed entries */ }
      }
    }
  }), 'no996-workbench-brand: customizable business navigation')

  // 4a. Sidebar-dropdown-style maker entry: main panel for team overview stays
  //     available via 总控台. 我的项目 (no996.projects) and 我的面板 (no996.tools)
  //     have been removed per user direction.
  ctx.effect(() => ctx.slots.inject('main', () => {
    const sessions = readService('sessions')
    const uiWorkspace = readService('uiWorkspace')
    return ctx.slots.register({
      name: 'main',
      key: 'no996.agents',
      inject: () => ({ openWorkbench, openConversation, sessions, uiWorkspace }),
    }, AgentsPanel)
  }), 'no996-workbench-brand: team main panel')

  ctx.effect(() => ctx.slots.inject('main', () => {
    const sessions = readService('sessions')
    const uiWorkspace = readService('uiWorkspace')
    const dispose = ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
      inject: () => ({ openConversation, openPlugins, sessions, uiWorkspace, nav, chatDock, sessionStatus: readService('uiSession.sessionStatus') }),
    }, WorkbenchHome)
    const stopLanding = landOnWorkbench(ctx)
    return () => {
      stopLanding()
      dispose()
    }
  }), 'no996-workbench-brand: main workbench panel')

  // 4d. Embeddable creative pages. Each business page owns an additive main
  //     key and is opened through the nav registry, board page entries, or
  //     the Studio directory. No host chat/model UI is recreated by these pages.
  for (const page of STUDIO_PAGES) {
    const key = studioKey(page.pageId)
    ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key,
      inject: () => ({
        pageId: page.pageId,
        openWorkbench,
        openConversation,
        openStudio,
        chatDock,
        spaceId: nav.getSnapshot().spaceId,
        writeDraft: writeConversationDraft,
      }),
    }, StudioPanel)), `no996-workbench-brand: studio ${page.pageId}`)
  }

  ctx.effect(() => {
    if (typeof window === 'undefined') return () => {}
    const openFromBoard = (event: Event): void => {
      const detail = (event as CustomEvent).detail
      const pageId = typeof detail?.pageId === 'string' ? detail.pageId : ''
      const known = STUDIO_PAGES.some((page) => page.pageId === pageId)
      if (!known) return
      if (openStudio(pageId as StudioPageId)) event.preventDefault()
    }
    window.addEventListener(BUSINESS_PAGE_EVENT, openFromBoard)
    return () => window.removeEventListener(BUSINESS_PAGE_EVENT, openFromBoard)
  }, 'no996-workbench-brand: studio page entries')

  // 5. Lightweight composer shortcut (additive list entry).
  ctx.effect(() => ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'no996-workbench.open',
    order: 900,
    label: () => '总控台',
    inject: () => ({ openWorkbench }),
  }, ComposerBrandButton)), 'no996-workbench-brand: composer shortcut')

  // 6. Sidebar editor modal (opened from blank sidebar right-click) and its
  //    official context-menu listener; both removed with the plugin.
  ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'no996-sidebar-editor',
    order: 900,
    inject: () => ({ nav }),
  }, NavEditorOverlay)), 'no996-workbench-brand: sidebar editor overlay')

  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const onContextMenu = (event: MouseEvent): void => {
      if (event.defaultPrevented) return
      if (!isSidebarContextTarget(event.target)) return
      if (nav.getSnapshot().modalOpen) return
      event.preventDefault()
      nav.openEditor()
    }
    document.addEventListener('contextmenu', onContextMenu)
    return () => document.removeEventListener('contextmenu', onContextMenu)
  }, 'no996-workbench-brand: sidebar blank context menu')

  // 7. Additive settings section 「自定义侧栏」 (same editor, embedded) +
  //    「模型接入」 owned by the models plugin section; official settings stay.
  ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'no996-brand',
    order: 900,
    label: () => '自定义侧栏',
    inject: () => ({ nav, openWorkbench }),
  }, SidebarSettingsSection)), 'no996-workbench-brand: sidebar settings section')

  ctx.effect(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: 'no996-brand',
  }, SidebarLayoutIcon)), 'no996-workbench-brand: sidebar settings icon')

  ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: PROVIDERS_SECTION_ID,
    order: PROVIDERS_SECTION_ORDER,
    label: () => PROVIDERS_SECTION_LABEL,
    inject: () => ({}),
  }, ProvidersSection)), 'no996-workbench-brand: providers settings section')

  ctx.effect(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: PROVIDERS_SECTION_ID,
  }, ProvidersIcon)), 'no996-workbench-brand: providers settings icon')
}
