/**
 * Client half of @no996/workbench-brand.
 *
 * Public extension points only:
 * - `sidebar.brand.mark` / `sidebar.brand.name` (single slots shadowed at
 *   priority -10; official occupants return as soon as this plugin unloads)
 * - `sidebar.panellist` + `main` (same plugin-owned key)
 * - `conversation.input.right` compact entry
 * - `settings.section` / `settings.section.icon` additive brand page
 * - `ctx.theme.overrideTokens` for the official orange alias layer
 * The only document mutation is a plugin-owned `<style data-no996-brand>`
 * plus the title maintenance while the workbench panel is mounted.
 */
import brandCss from './brand.css'
import { BrandMark, PanelIcon } from './brand-mark'
import { BRAND_TITLE, PANEL_ID, THEME_SOURCE, TOKEN_OVERRIDES } from './tokens'
import {
  BrandName, BrandSettingsSection, ComposerBrandButton, WorkbenchHome,
} from './views'

export const name = 'no996-workbench-brand-client'

export const inject = ['slots', 'theme', 'layout']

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
  // 1. Plugin-owned runtime stylesheet, removed by its disposer.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-no996-brand', '')
    style.textContent = brandCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'no996-workbench-brand: runtime stylesheet')

  // 2. Official theme alias layer; unchanged when the plugin unloads.
  ctx.effect(
    () => ctx.theme.overrideTokens(THEME_SOURCE, TOKEN_OVERRIDES),
    'no996-workbench-brand: official theme tokens',
  )

  const openConversation = (): void => { ctx.layout.selectPanel(null) }
  const openPlugins = (): void => {
    try {
      ctx.layout.selectPanel('plugins')
    } catch (error) {
      console.warn('[no996-workbench-brand] 官方插件管理面板暂不可用', error)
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
    label: () => '不加班 · 平面指挥',
  }, PanelIcon)), 'no996-workbench-brand: sidebar entry')

  ctx.effect(() => ctx.slots.inject('main', () => {
    const dispose = ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
      inject: () => ({ openConversation, openPlugins }),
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
}
