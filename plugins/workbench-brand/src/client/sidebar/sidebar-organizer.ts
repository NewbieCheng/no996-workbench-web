/**
 * Non-destructive, fully reversible sidebar layering & collapsible group enhancer.
 *
 * Why this exists: DSH 0.3.0-rc.4's `sidebar.panellist` is a flat list slot and
 * shadowing `sidebar` throws SlotOwnershipError for already-declared child
 * slots (`sidebar.brand.mark`, `sidebar.workspaces`, `sidebar.settings`, etc.).
 * Instead of breaking React ownership or editing node_modules, this module
 * tags the existing native panel rows with `data-no996-*` attributes, inserts
 * only plugin-owned hairline dividers & collapsible group headers, and uses
 * CSS flex `order` + `display: none` to present the exact 3-level hierarchy:
 *   L1: 总控台 / 我的团队 / 记忆 / 知识库 / 我的项目
 *       ── 我的面板 ──
 *       原生 工作区 (with always-visible + button on 默认工作区)
 *   L2: 内容创作 ⌄ (13 items, default expanded)
 *       音视频 ›   (配音工坊 / 数字人, default collapsed)
 *       插件拓展 › (采集与素材 / 插件 / 自动化任务 / 更多, default collapsed)
 *
 * Disposing removes every attribute, injected header/divider, and observer.
 */

export const SIDEBAR_GROUPS_STORAGE_KEY = 'no996.sidebar.groups.v1'

export interface SidebarGroupDef {
  readonly id: 'content' | 'audio-video' | 'extensions'
  readonly label: string
  readonly order: number
  readonly defaultCollapsed: boolean
}

export const SIDEBAR_GROUPS: readonly SidebarGroupDef[] = [
  { id: 'content', label: '内容创作', order: 100, defaultCollapsed: false },
  { id: 'audio-video', label: '音视频', order: 300, defaultCollapsed: true },
  { id: 'extensions', label: '插件拓展', order: 400, defaultCollapsed: true },
]

const CORE_LABEL_ORDER = new Map<string, number>([
  ['总控台', 10],
  ['我的团队', 20],
  ['记忆', 30],
  ['我的记忆', 30],
  ['知识库', 40],
  ['我的项目', 50],
])

const PANELS_LABEL = '我的面板'

const CONTENT_LABELS = new Map<string, number>([
  ['人设账号卡', 110],
  ['产品中心', 120],
  ['产品细节图', 130],
  ['模板海报', 140],
  ['海报复刻', 150],
  ['电商详情页', 160],
  ['产品定位', 170],
  ['爆款标题', 180],
  ['视频脚本', 190],
  ['直播脚本', 200],
  ['小红书工坊', 210],
  ['公众号工坊', 220],
  ['朋友圈运营', 230],
])

const AUDIO_VIDEO_LABELS = new Map<string, number>([
  ['配音工坊', 310],
  ['数字人', 320],
])

const EXTENSION_LABELS = new Map<string, number>([
  ['采集与素材', 410],
  ['插件', 420],
  ['自动化任务', 430],
  ['更多', 490],
])

function readCollapsedSet(): Set<string> {
  const defaults = new Set(SIDEBAR_GROUPS.filter((g) => g.defaultCollapsed).map((g) => g.id))
  try {
    if (typeof localStorage === 'undefined') return defaults
    const raw = localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'))
    }
  } catch {
    // Ignore storage read errors.
  }
  return defaults
}

function writeCollapsedSet(set: Set<string>): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(SIDEBAR_GROUPS_STORAGE_KEY, JSON.stringify([...set]))
  } catch {
    // Ignore storage write errors.
  }
}

function getRowLabel(el: HTMLElement): string {
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  if (text.length > 0) return text
  return (el.getAttribute('aria-label') ?? '').trim()
}

function makeChevronSvg(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('width', '13')
  svg.setAttribute('height', '13')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.6')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('no996-sg__chevron')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', 'M4.2 6.2 8 10l3.8-3.8')
  svg.appendChild(path)
  return svg
}

/** Split one flat panel `<nav>` into visual L1/L2 groups using CSS order only. */
export function mountSidebarOrganizer(): () => void {
  if (typeof document === 'undefined') return () => {}

  const collapsed = readCollapsedSet()
  let rafId = 0
  let currentNav: HTMLElement | null = null
  const injected: HTMLElement[] = []

  const clearInjected = (): void => {
    for (const el of injected.splice(0)) {
      el.remove()
    }
  }

  const clearAttributes = (nav: HTMLElement | null): void => {
    if (!nav) return
    nav.removeAttribute('data-no996-organized-nav')
    const scrollport = nav.closest<HTMLElement>('[data-sidebar-scrollport]')
    scrollport?.removeAttribute('data-no996-organized-scrollport')
    for (const child of Array.from(nav.children)) {
      if (!(child instanceof HTMLElement)) continue
      child.removeAttribute('data-no996-tier')
      child.removeAttribute('data-no996-group')
      child.removeAttribute('data-no996-hidden-by-group')
      if (child.dataset.no996OrderApplied === '1') {
        child.style.order = ''
        delete child.dataset.no996OrderApplied
      }
    }
  }

  const setOrder = (el: HTMLElement, order: number): void => {
    el.style.order = String(order)
    el.dataset.no996OrderApplied = '1'
  }

  const applyVisibility = (nav: HTMLElement): void => {
    const counts = new Map<string, number>()
    for (const child of Array.from(nav.children)) {
      if (!(child instanceof HTMLElement)) continue
      if (child.hasAttribute('data-no996-sg-header') || child.hasAttribute('data-no996-sg-divider')) continue
      const groupId = child.getAttribute('data-no996-group')
      if (!groupId) continue
      counts.set(groupId, (counts.get(groupId) ?? 0) + 1)
      if (collapsed.has(groupId)) child.setAttribute('data-no996-hidden-by-group', '1')
      else child.removeAttribute('data-no996-hidden-by-group')
    }

    for (const el of injected) {
      if (!el.hasAttribute('data-no996-sg-header')) continue
      const groupId = el.getAttribute('data-no996-sg-header') ?? ''
      const isCollapsed = collapsed.has(groupId)
      el.setAttribute('aria-expanded', String(!isCollapsed))
      el.setAttribute('data-no996-collapsed', isCollapsed ? '1' : '0')
      el.style.display = (counts.get(groupId) ?? 0) > 0 ? '' : 'none'
    }
  }

  const ensureHeaders = (nav: HTMLElement): void => {
    const existing = injected.some((el) => el.parentElement === nav)
    if (existing) return
    clearInjected()

    const divider1 = document.createElement('div')
    divider1.className = 'no996-sg__divider'
    divider1.setAttribute('role', 'separator')
    divider1.setAttribute('data-no996-sg-divider', 'top')
    setOrder(divider1, 55)
    nav.appendChild(divider1)
    injected.push(divider1)

    const divider2 = document.createElement('div')
    divider2.className = 'no996-sg__divider'
    divider2.setAttribute('role', 'separator')
    divider2.setAttribute('data-no996-sg-divider', 'groups')
    setOrder(divider2, 90)
    nav.appendChild(divider2)
    injected.push(divider2)

    for (const group of SIDEBAR_GROUPS) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'no996-sg__header'
      btn.setAttribute('data-no996-sg-header', group.id)
      setOrder(btn, group.order)

      const labelSpan = document.createElement('span')
      labelSpan.className = 'no996-sg__title'
      labelSpan.textContent = group.label
      btn.appendChild(labelSpan)
      btn.appendChild(makeChevronSvg())

      btn.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        if (collapsed.has(group.id)) collapsed.delete(group.id)
        else collapsed.add(group.id)
        writeCollapsedSet(collapsed)
        applyVisibility(nav)
      })

      nav.appendChild(btn)
      injected.push(btn)
    }
  }

  const sync = (): void => {
    rafId = 0
    const scrollport = document.querySelector<HTMLElement>('[data-sidebar-scrollport]')
    if (!scrollport) return
    const nav = scrollport.querySelector<HTMLElement>(':scope > nav')
    if (!nav) return

    if (currentNav && currentNav !== nav) {
      clearAttributes(currentNav)
      clearInjected()
    }
    currentNav = nav
    scrollport.setAttribute('data-no996-organized-scrollport', '')
    nav.setAttribute('data-no996-organized-nav', '')

    let hasPanels = false
    for (const child of Array.from(nav.children)) {
      if (!(child instanceof HTMLElement)) continue
      if (child.hasAttribute('data-no996-sg-header') || child.hasAttribute('data-no996-sg-divider')) continue
      const label = getRowLabel(child)
      if (!label) continue

      const coreOrder = CORE_LABEL_ORDER.get(label)
      if (coreOrder !== undefined) {
        child.setAttribute('data-no996-tier', 'l1')
        child.removeAttribute('data-no996-group')
        setOrder(child, coreOrder)
        continue
      }
      if (label === PANELS_LABEL) {
        hasPanels = true
        child.setAttribute('data-no996-tier', 'l1-standalone')
        child.removeAttribute('data-no996-group')
        setOrder(child, 60)
        continue
      }
      const contentOrder = CONTENT_LABELS.get(label)
      if (contentOrder !== undefined) {
        child.setAttribute('data-no996-tier', 'l2')
        child.setAttribute('data-no996-group', 'content')
        setOrder(child, contentOrder)
        continue
      }
      const avOrder = AUDIO_VIDEO_LABELS.get(label)
      if (avOrder !== undefined) {
        child.setAttribute('data-no996-tier', 'l2')
        child.setAttribute('data-no996-group', 'audio-video')
        setOrder(child, avOrder)
        continue
      }
      const extOrder = EXTENSION_LABELS.get(label)
      if (extOrder !== undefined) {
        child.setAttribute('data-no996-tier', 'l2')
        child.setAttribute('data-no996-group', 'extensions')
        setOrder(child, extOrder)
        continue
      }
      // Unknown sibling/official entries stay reachable inside 插件拓展.
      child.setAttribute('data-no996-tier', 'l2')
      child.setAttribute('data-no996-group', 'extensions')
      setOrder(child, 460)
    }

    ensureHeaders(nav)
    const d1 = injected.find((el) => el.getAttribute('data-no996-sg-divider') === 'top')
    if (d1) d1.style.display = hasPanels ? '' : 'none'
    applyVisibility(nav)
  }

  const scheduleSync = (): void => {
    if (rafId !== 0) return
    rafId = requestAnimationFrame(sync)
  }

  sync()
  const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(scheduleSync)
  observer?.observe(document.body, { childList: true, subtree: true })

  return () => {
    if (rafId !== 0) cancelAnimationFrame(rafId)
    observer?.disconnect()
    clearInjected()
    clearAttributes(currentNav)
    currentNav = null
  }
}
