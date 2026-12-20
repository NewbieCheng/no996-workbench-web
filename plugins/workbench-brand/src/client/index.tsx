/**
 * Client half of @no996/workbench-brand.
 *
 * Public extension points only:
 * - `sidebar.brand.mark` / `sidebar.brand.name` (single slots shadowed at
 *   priority -10; official occupants return as soon as this plugin unloads)
 * - `sidebar.panellist` + `main` (same plugin-owned key): 首页 plus the
 *   additive read-only overviews 智能体 / 工具 / 项目
 * - `conversation.input.right` compact entry
 * - `settings.section` / `settings.section.icon` additive brand page
 * - `ctx.theme.overrideTokens` for the official orange alias layer
 * The only document mutation is a plugin-owned `<style data-no996-brand>`
 * plus the title maintenance while the workbench panel is mounted.
 */
import brandCss from './brand.css'
import stage3Css from './stage3/stage3.css'
import collaborationCss from './stage3/collaboration.css'
import spaceSwitcherCss from './stage3/space-switcher.css'
import providersCss from './providers/providers.css'
import sidebarCss from './sidebar.css'
import { SpaceSwitcher } from './stage3/SpaceSwitcher.tsx'
import { ProvidersIcon, ProvidersSection } from './providers/ProvidersSection.tsx'
import { BrandMark, PanelIcon } from './brand-mark'
import { AgentsIcon, ProjectsIcon, ToolsIcon } from './sidebar/icons.tsx'
import { AgentsPanel } from './sidebar/AgentsPanel.tsx'
import { ToolsPanel } from './sidebar/ToolsPanel.tsx'
import { ProjectsPanel } from './sidebar/ProjectsPanel.tsx'
import { BRAND_TITLE, PANEL_ID, THEME_SOURCE, TOKEN_OVERRIDES } from './tokens'
import {
  BrandName, BrandSettingsSection, ComposerBrandButton, WorkbenchHome,
} from './views'

export const name = 'no996-workbench-brand-client'

export const inject = ['slots', 'theme', 'layout', 'sessions', 'uiWorkspace']

/** Official main-panel keys owned by sibling plugins; never shadowed, only navigated to. */
const PLUGINS_PANEL_ID = 'plugins'
const KNOWLEDGE_PANEL_ID = 'no996.workbench-knowledge'

/**
 * Land on the workbench on a cold boot only. Never steals a selected official
 * panel or a user interaction: retries are bounded and cancel on input.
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
  const readService = (name: string): any => {
    try {
      if (typeof ctx.get === 'function') {
        const value = ctx.get(name)
        if (value !== undefined && value !== null) return value
      }
    } catch {
      // Fall through to the injected property or optional absence.
    }
    return ctx[name]
  }
  // 1. Plugin-owned runtime stylesheet, removed by its disposer.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-no996-brand', '')
    style.textContent = `${brandCss}\n${stage3Css}\n${collaborationCss}\n${spaceSwitcherCss}\n${providersCss}\n${sidebarCss}`
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-workbench-brand: runtime stylesheet')

  // 2. Official theme alias layer; unchanged when the plugin unloads.
  ctx.effect(
    () => ctx.theme.overrideTokens(THEME_SOURCE, TOKEN_OVERRIDES),
    'no996-workbench-brand: official theme tokens',
  )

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

  // 3. Shadow the two official single brand slots at a lower priority so
  //    disabling this plugin restores the official occupants immediately.
  ctx.effect(() => ctx.slots.inject('sidebar.brand.mark', () =>
    ctx.slots.inject('sidebar.brand.name', function* () {
      yield ctx.slots.register({ name: 'sidebar.brand.mark', priority: -10 }, BrandMark)
      yield ctx.slots.register({ name: 'sidebar.brand.name', priority: -10 }, BrandName)
    })), 'no996-workbench-brand: sidebar brand slots')

  // 4. Sidebar entry and the same-key main panel.
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: -10,
    label: () => '首页',
  }, PanelIcon)), 'no996-workbench-brand: sidebar entry')

  // 4a. Additive read-only overview entries. Orders keep 首页 first, then the
  //     plugin-owned 智能体 / 工具 / 项目 rows before official plugin rows;
  //     official 新会话 / 插件 / 自动化任务 / 记忆 / 知识库 / 更多 / 工作区 stay untouched.
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: 'no996.agents',
    order: -5,
    label: () => '智能体',
  }, AgentsIcon)), 'no996-workbench-brand: agents sidebar entry')

  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: 'no996.tools',
    order: -3,
    label: () => '工具',
  }, ToolsIcon)), 'no996-workbench-brand: tools sidebar entry')

  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: 'no996.projects',
    order: -1,
    label: () => '项目',
  }, ProjectsIcon)), 'no996-workbench-brand: projects sidebar entry')

  // 4b. Same-key main panels for the three additive entries (read-only).
  ctx.effect(() => ctx.slots.inject('main', () => {
    const sessions = readService('sessions')
    const uiWorkspace = readService('uiWorkspace')
    return ctx.slots.register({
      name: 'main',
      key: 'no996.agents',
      inject: () => ({ openWorkbench, openConversation, sessions, uiWorkspace }),
    }, AgentsPanel)
  }), 'no996-workbench-brand: agents main panel')

  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: 'no996.tools',
    inject: () => ({ openPlugins, openWorkbench }),
  }, ToolsPanel)), 'no996-workbench-brand: tools main panel')

  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: 'no996.projects',
    inject: () => ({ openKnowledge, openWorkbench }),
  }, ProjectsPanel)), 'no996-workbench-brand: projects main panel')

  // 4c. Current-space switcher in the official additive footer action slot.
  ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action',
    id: 'no996-space-switch',
    order: -50,
    inject: () => ({}),
  }, SpaceSwitcher)), 'no996-workbench-brand: space switcher')

  ctx.effect(() => ctx.slots.inject('main', () => {
    const sessions = readService('sessions')
    const uiWorkspace = readService('uiWorkspace')
    const dispose = ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
      inject: () => ({ openConversation, openPlugins, sessions, uiWorkspace }),
    }, WorkbenchHome)
    const stopLanding = landOnWorkbench(ctx)
    return () => {
      stopLanding()
      dispose()
    }
  }), 'no996-workbench-brand: main workbench panel')

  // 5. Lightweight composer shortcut (additive list entry).
  ctx.effect(() => ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'no996-workbench.open',
    order: 900,
    label: () => '平面指挥',
    inject: () => ({ openWorkbench }),
  }, ComposerBrandButton)), 'no996-workbench-brand: composer shortcut')

  // 6. Additive settings section and its navigation icon.
  ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'no996-brand',
    order: 900,
    label: () => '不加班品牌',
    inject: () => ({ openWorkbench }),
  }, BrandSettingsSection)), 'no996-workbench-brand: settings section')

  ctx.effect(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: 'no996-brand',
  }, PanelIcon)), 'no996-workbench-brand: settings icon')

  // 7. Read-only model/subscription summary section; official Models stays untouched.
  ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'no996-providers',
    order: 11,
    label: () => '模型与订阅',
    inject: () => ({}),
  }, ProvidersSection)), 'no996-workbench-brand: providers settings section')

  ctx.effect(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: 'no996-providers',
  }, ProvidersIcon)), 'no996-workbench-brand: providers settings icon')
}
