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
 * - `settings.section` / `settings.section.icon`: additive 「自定义侧栏」 and
 *   「预装与扩展插件」 sections; official settings remain untouched
 * - `ctx.theme.overrideTokens` for the official orange alias layer
 * The only document mutations are the plugin-owned `<style data-no996-brand>`,
 * the document title while the workbench panel is mounted, the blank-sidebar
 * contextmenu listener, and the modal editor's own focus handling; all are
 * disposed with this plugin.
 */
import { useSyncExternalStore } from 'react'
import kitTokensCss from './design-kit/tokens.css'
import brandCss from './brand.css'
import stage3Css from './stage3/stage3.css'
import stage3SharedCss from './stage3/stage3.shared-controls.css'
import collaborationCss from './stage3/collaboration.css'
import spaceSwitcherCss from './stage3/space-switcher.css'
import providersCss from './providers/providers.css'
import sidebarCss from './sidebar.css'
import navCss from './sidebar/nav.css'
import uiModeControlCss from './shell/ui-mode-control.css'
import { AboutFooterAction } from './sidebar/AboutFooterAction.tsx'
import {
  EXTENSIONS_SECTION_ID, EXTENSIONS_SECTION_LABEL, EXTENSIONS_SECTION_ORDER,
  ExtensionsSettingsIcon, ExtensionsSettingsSection,
} from './providers/ExtensionsSettingsSection.tsx'
import { BrandMark } from './shell/brand-logo.tsx'
import { ControlIcon, SidebarLayoutIcon } from './shell/icons.tsx'
import { UiModeControl } from './shell/UiModeControl.tsx'
import { isSidebarContextTarget } from './shell/sidebar-context.ts'
import { AgentsIcon, ProjectsIcon, ToolsIcon } from './sidebar/icons.tsx'
import { AgentsPanel } from './sidebar/AgentsPanel.tsx'
import { ToolsPanel } from './sidebar/ToolsPanel.tsx'
import { ProjectsPanel } from './sidebar/ProjectsPanel.tsx'
import { NavController } from './sidebar/nav-controller.ts'
import { navEntryById, type NavIconKey } from './sidebar/nav.ts'
import { NavEditorOverlay, SidebarSettingsSection } from './sidebar/NavEditor.tsx'
import { BRAND_TITLE, PANEL_ID, THEME_SOURCE, TOKEN_OVERRIDES } from './tokens'
import { BrandName, HeroBrandMark, WorkbenchHome } from './views.tsx'
import { ChaseHeroFrame } from './ChaseHeroFrame.tsx'
import { Stage3ComposerHost } from './stage3/Stage3ComposerHost.tsx'
import { Stage3NativeDockEntry } from './stage3/Stage3NativeDockEntry.tsx'
import { registerNativeChat, type NativeChatDockHandle } from './chat/index.ts'
import {
  NativeArtifactDegradedStage,
  NativeArtifactStage,
  registerNativeWorkspace,
} from './workspace/index.ts'
import { attachOfficialDraftImage, writeOfficialDraft } from './chat/draft-writer.ts'
import { setSessionPanelHostRefs } from './chat/sessionPanelBridge.ts'
import { Briefcase, ListTodo, ShieldCheck } from 'lucide-react'
import { DepartmentSkillStudio } from './studios/restored/DepartmentSkillStudio.tsx'
import { STUDIO_PAGES, StudioIcon, findStudioPage, type StudioPageId } from './studios/index.ts'
import { isStudioNavPage } from './studios/pages.ts'
import { platformIconForPanelId } from './design-kit/PlatformIcons.tsx'
import { StudioPanel } from './studio-main.tsx'
import { BUSINESS_PAGE_EVENT, normalizeBusinessPageId } from './stage3/boardEntries.ts'
import {
  STUDIO_DELIVERY_FOCUS_EVENT,
  STUDIO_DELIVERY_OPEN_EVENT,
  type StudioDeliveryFocusDetail,
} from '../../../../shared/studio-delivery.ts'
import {
  EMPTY_STUDIO_DISPATCH_MEMORY,
  applyStudioPanelChange,
  parseBoardDispatchSource,
  rememberBoardDispatchSource,
  studioDispatchContextFromMemory,
  type StudioDispatchMemory,
} from './stage3/dispatchContext.ts'
import type { TeamDispatchContext } from './stage3/dispatchInstruction.ts'
import { TaskCenterPage } from './stage3/taskCenter/TaskCenterPage.tsx'
import {
  requestTaskCenterView,
  STUDIO_OPEN_TASK_CENTER_EVENT,
  type TaskCenterOpenRequest,
} from './stage3/taskCenter/bridge.ts'
import { acquireSharedStyle } from '../../../../shared/workbench-ui/client/ui.tsx'

export const name = 'no996-workbench-brand-client'

export const inject = ['slots', 'theme', 'layout', 'sessions', 'uiWorkspace', 'remote.pluginManager']

/** Official main-panel keys owned by sibling plugins; never shadowed, only navigated to. */
const PLUGINS_PANEL_ID = 'plugins'
const KNOWLEDGE_PANEL_ID = 'no996.workbench-knowledge'

const NAV_ICON_COMPONENTS: Record<Exclude<NavIconKey, 'studio'>, (props: { size?: number; active?: boolean }) => any> = {
  control: ControlIcon,
  tasks: ({ size = 18 }) => <ListTodo size={size} strokeWidth={1.8} aria-hidden="true" />,
  team: AgentsIcon,
  projects: ProjectsIcon,
  panels: ToolsIcon,
  legal: ({ size = 18 }) => <ShieldCheck size={size} strokeWidth={1.8} aria-hidden="true" />,
  business: ({ size = 18 }) => <Briefcase size={size} strokeWidth={1.8} aria-hidden="true" />,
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

const subscribeNoStudioDispatch = (): (() => void) => () => {}
const getNoStudioDispatchContext = (): TeamDispatchContext | null => null

/**
 * Slot occupant adapter: Stage3Home receives the latest verified Studio
 * background through a subscription instead of a one-time inject snapshot.
 * It never supplies a recipient or triggers dispatch by itself.
 */
function WorkbenchHomeWithStudioDispatch(props: any) {
  const {
    getStudioDispatchContext = getNoStudioDispatchContext,
    subscribeStudioDispatchContext = subscribeNoStudioDispatch,
    ...rest
  } = props
  const dispatchContext = useSyncExternalStore(
    subscribeStudioDispatchContext,
    getStudioDispatchContext,
    getStudioDispatchContext,
  ) as TeamDispatchContext | null
  return <WorkbenchHome {...rest} dispatchContext={dispatchContext} />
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

  // 1. Shared workbench-ui stylesheet first, then the plugin-owned runtime
  //    stylesheet after it so legacy class rules can refine shared controls.
  ctx.effect(() => acquireSharedStyle(), 'no996-workbench-brand: shared workbench ui styles')

  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-no996-brand', '')
    style.textContent = `${kitTokensCss}\n${brandCss}\n${stage3Css}\n${stage3SharedCss}\n${collaborationCss}\n${spaceSwitcherCss}\n${providersCss}\n${sidebarCss}\n${navCss}\n${uiModeControlCss}`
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
    return writeOfficialDraft({
      conversation: readService('conversation'),
      sessions: readService('sessions'),
    }, sessionId, text)
  }
  const attachConversationImage = (
    sessionId: string,
    input: { readonly blob: Blob; readonly fileName: string },
  ) => {
    const result = attachOfficialDraftImage({
      conversation: readService('conversation'),
      sessions: readService('sessions'),
    }, sessionId, input)
    return result.ok
      ? { ok: true as const, mode: result.mode }
      : { ok: false as const, message: result.message }
  }
  const studioKey = (pageId: StudioPageId): string => `no996.studio.${pageId}`

  // Latest actual Studio background for Stage3Home's optional dispatchContext.
  // Only remembered from real panel navigation / board events; never a source
  // of recipients, project facts or automatic sends.
  let studioMemory: StudioDispatchMemory = EMPTY_STUDIO_DISPATCH_MEMORY
  let studioDispatchSnapshot: TeamDispatchContext | null = studioDispatchContextFromMemory(studioMemory)
  const studioDispatchListeners = new Set<() => void>()
  const publishStudioMemory = (next: StudioDispatchMemory): void => {
    if (next === studioMemory) return
    studioMemory = next
    studioDispatchSnapshot = studioDispatchContextFromMemory(next)
    for (const listener of [...studioDispatchListeners]) {
      try { listener() } catch { /* ignore subscriber errors */ }
    }
  }
  const subscribeStudioDispatchContext = (listener: () => void): (() => void) => {
    studioDispatchListeners.add(listener)
    return () => { studioDispatchListeners.delete(listener) }
  }
  const getStudioDispatchContext = (): TeamDispatchContext | null => studioDispatchSnapshot

  const openStudio = (pageId: StudioPageId): boolean => {
    const canonical = normalizeBusinessPageId(pageId) as StudioPageId
    const previousMemory = studioMemory
    const panelId = studioKey(canonical)
    if (findStudioPage(canonical)) {
      // Same page (for example board event -> openStudio) keeps its source fields.
      publishStudioMemory(applyStudioPanelChange(studioMemory, panelId))
    }
    try {
      ctx.layout.selectPanel(panelId)
      return true
    } catch (error) {
      publishStudioMemory(previousMemory)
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
  ctx.effect(() => {
    setSessionPanelHostRefs({
      getSlots: () => ctx?.slots,
      getActivities: () => (typeof ctx?.get === 'function' ? ctx.get('sessionPanelActivities') : undefined) ?? ctx?.sessionPanelActivities,
    })
    return () => { setSessionPanelHostRefs(null) }
  }, 'no996-workbench-brand: session panel host refs')

  // 2a. Native right-sidebar artwork tab. Registration goes through public ctx
  //     services only (sidebarRight/sidebarRightTabs/slots). It never opens a
  //     tab or creates a conversation while browsing, and a host missing those
  //     capabilities keeps every other workbench feature working.
  let nativeWorkspace: ReturnType<typeof registerNativeWorkspace> | null = null
  try {
    nativeWorkspace = registerNativeWorkspace(ctx, {
      renderBody: NativeArtifactStage,
      renderFallback: NativeArtifactDegradedStage,
      onError: (error) => {
        console.warn('[no996-workbench-brand] 原生作品页签暂不可用，其余功能保持可用', error)
      },
    })
  } catch (error) {
    console.warn('[no996-workbench-brand] 原生作品页签注册已跳过', error)
  }
  ctx.effect(() => () => {
    try { nativeWorkspace?.dispose() } catch (error) {
      console.warn('[no996-workbench-brand] 原生作品页签清理失败', error)
    }
  }, 'no996-workbench-brand: native workspace registration cleanup')

  // 2b. Maintain brand tab title & favicon globally across ALL pages (including 超级对话).
  ctx.effect(() => {
    if (typeof document === 'undefined') return undefined
    const previousTitle = document.title
    const previousIconHref = (document.querySelector('link[rel~="icon"]') as HTMLLinkElement | null)?.href ?? null
    const faviconSvg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 884 836" fill="none">',
      '<path d="M 201 216 L 201 280 L 202 281 L 372 281 L 373 283 L 352 312 L 336 332 L 282 392 L 280 393 L 261 414 L 259 415 L 226 449 L 185 488 L 147 522 L 249 522 L 276 500 L 303 475 L 336 442 L 376 399 L 377 400 L 377 610 L 378 611 L 448 611 L 448 394 L 449 393 L 477 419 L 535 478 L 583 534 L 586 533 L 621 504 L 645 486 L 584 421 L 528 367 L 527 365 L 501 341 L 496 338 L 439 337 L 438 336 L 430 336 L 429 335 L 469 281 L 635 281 L 635 215 L 202 215 Z M 492 9 L 485 9 L 484 8 L 470 7 L 469 6 L 458 6 L 457 5 L 415 4 L 414 5 L 393 5 L 392 6 L 372 7 L 371 8 L 359 9 L 358 10 L 353 10 L 352 11 L 347 11 L 346 12 L 332 14 L 331 15 L 308 20 L 301 23 L 298 23 L 280 29 L 277 31 L 272 32 L 252 41 L 250 41 L 216 58 L 209 63 L 199 68 L 177 83 L 148 106 L 114 139 L 88 170 L 64 205 L 54 224 L 52 226 L 40 250 L 40 252 L 32 269 L 19 308 L 19 311 L 14 328 L 11 347 L 10 348 L 8 368 L 7 369 L 7 377 L 6 378 L 6 388 L 5 389 L 5 405 L 4 406 L 4 432 L 5 433 L 4 435 L 5 436 L 5 453 L 6 454 L 7 475 L 8 476 L 8 482 L 9 483 L 9 489 L 10 490 L 12 505 L 14 510 L 16 522 L 20 533 L 20 536 L 27 557 L 36 577 L 36 579 L 48 603 L 75 646 L 99 677 L 127 707 L 155 732 L 197 762 L 235 783 L 237 783 L 246 788 L 248 788 L 255 792 L 257 792 L 270 798 L 304 809 L 311 810 L 323 814 L 342 817 L 343 818 L 355 819 L 362 821 L 377 822 L 339 791 L 320 773 L 262 712 L 241 701 L 213 682 L 189 662 L 162 634 L 139 605 L 118 571 L 99 529 L 96 518 L 94 515 L 94 512 L 92 508 L 92 505 L 90 501 L 90 498 L 86 485 L 84 470 L 83 469 L 83 464 L 82 463 L 81 446 L 80 445 L 80 432 L 79 431 L 80 390 L 81 389 L 81 381 L 82 380 L 83 367 L 84 366 L 86 352 L 88 347 L 88 343 L 90 339 L 91 332 L 100 304 L 108 287 L 108 285 L 122 257 L 136 234 L 151 213 L 165 196 L 194 167 L 226 142 L 257 123 L 299 104 L 313 100 L 316 98 L 319 98 L 326 95 L 329 95 L 333 93 L 336 93 L 349 89 L 364 87 L 365 86 L 370 86 L 371 85 L 376 85 L 377 84 L 394 83 L 395 82 L 435 81 L 436 82 L 453 82 L 454 83 L 463 83 L 464 84 L 478 85 L 479 86 L 484 86 L 485 87 L 489 87 L 490 88 L 494 88 L 495 89 L 499 89 L 500 90 L 515 93 L 543 102 L 546 104 L 563 110 L 605 132 L 616 140 L 622 143 L 642 158 L 657 171 L 682 196 L 694 210 L 714 238 L 723 253 L 726 260 L 728 262 L 736 278 L 736 280 L 740 287 L 740 289 L 746 302 L 747 307 L 749 310 L 749 313 L 758 340 L 758 343 L 762 356 L 762 360 L 794 350 L 797 348 L 800 348 L 824 339 L 830 338 L 836 335 L 835 334 L 835 330 L 834 329 L 831 314 L 827 303 L 827 300 L 817 271 L 808 251 L 808 249 L 788 210 L 778 195 L 777 192 L 774 189 L 773 186 L 751 157 L 738 142 L 711 115 L 695 101 L 669 81 L 640 62 L 600 41 L 598 41 L 576 31 L 568 29 L 565 27 L 553 23 L 550 23 L 546 21 L 543 21 L 539 19 L 536 19 L 523 15 L 519 15 L 518 14 L 514 14 L 513 13 L 509 13 L 503 11 L 498 11 Z" fill="#051D43" fill-rule="evenodd"/>',
      '<path d="M 879 384 L 877 382 L 873 384 L 869 384 L 856 388 L 843 390 L 839 392 L 835 392 L 822 396 L 818 396 L 814 398 L 809 398 L 805 400 L 792 402 L 788 404 L 784 404 L 772 408 L 767 408 L 763 410 L 750 412 L 746 414 L 733 416 L 729 418 L 725 418 L 724 419 L 693 426 L 692 427 L 693 430 L 706 437 L 711 441 L 716 443 L 721 447 L 726 449 L 731 453 L 736 455 L 741 459 L 735 464 L 732 468 L 715 482 L 708 490 L 693 502 L 688 508 L 681 513 L 671 522 L 668 526 L 662 530 L 661 532 L 651 540 L 648 544 L 611 576 L 606 582 L 591 594 L 586 600 L 569 614 L 566 618 L 547 634 L 544 638 L 505 672 L 502 676 L 494 682 L 483 692 L 478 698 L 470 704 L 450 723 L 445 720 L 442 716 L 423 700 L 422 698 L 401 680 L 396 674 L 377 658 L 376 656 L 358 640 L 353 643 L 345 650 L 342 654 L 327 666 L 324 670 L 309 682 L 309 683 L 303 688 L 304 691 L 378 761 L 395 779 L 442 823 L 449 831 L 451 831 L 458 825 L 459 823 L 476 809 L 479 805 L 514 775 L 517 771 L 532 759 L 535 755 L 570 725 L 573 721 L 580 716 L 609 689 L 626 675 L 629 671 L 644 659 L 644 658 L 656 647 L 664 641 L 667 637 L 674 632 L 684 623 L 685 621 L 693 615 L 703 605 L 738 575 L 741 571 L 774 543 L 779 537 L 785 533 L 804 515 L 823 540 L 825 544 L 829 548 L 831 552 L 835 556 L 837 560 L 840 563 L 842 563 L 844 558 L 844 552 L 846 547 L 846 542 L 848 537 L 848 532 L 850 527 L 850 522 L 852 517 L 852 512 L 854 507 L 856 492 L 858 488 L 858 483 L 860 478 L 862 464 L 864 459 L 864 454 L 866 449 L 866 444 L 868 439 L 868 434 L 870 429 L 870 424 L 872 419 L 872 414 L 874 410 L 874 405 L 876 400 L 876 396 L 877 395 L 877 391 Z" fill="#FF6400" fill-rule="evenodd"/>',
      '</svg>',
    ].join('')
    const faviconUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(faviconSvg)}`
    const applyBrandHead = () => {
      if (document.title !== BRAND_TITLE) document.title = BRAND_TITLE
      const links = Array.from(document.querySelectorAll('link[rel~="icon"]')) as HTMLLinkElement[]
      if (links.length === 0 && document.head) {
        const icon = document.createElement('link')
        icon.rel = 'icon'
        icon.type = 'image/svg+xml'
        icon.href = faviconUrl
        icon.dataset.no996Favicon = ''
        document.head.appendChild(icon)
      } else {
        for (const link of links) {
          if (link.href !== faviconUrl) {
            link.type = 'image/svg+xml'
            link.href = faviconUrl
          }
        }
      }
    }
    applyBrandHead()
    const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(applyBrandHead)
    observer?.observe(document.head ?? document.documentElement, { childList: true, subtree: true, characterData: true })
    return () => {
      observer?.disconnect()
      if (document.title === BRAND_TITLE) document.title = previousTitle
      const injected = document.querySelector('link[data-no996-favicon]')
      if (injected) injected.remove()
      else if (previousIconHref) {
        const first = document.querySelector('link[rel~="icon"]') as HTMLLinkElement | null
        if (first) first.href = previousIconHref
      }
    }
  }, 'no996-workbench-brand: global title and favicon')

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
        // Pages merged into another surface (for example 产品定位 -> 产品中心)
        // keep their legacy main route but no longer own a sidebar row.
        if (entry.studioPageId && !isStudioNavPage(entry.studioPageId)) return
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
    return ctx.slots.register({
      name: 'main',
      key: 'no996.tasks',
      inject: () => ({ nav, sessions, uiWorkspace, openWorkbench, openConversation }),
    }, TaskCenterPage)
  }), 'no996-workbench-brand: task center main panel')

  ctx.effect(() => ctx.slots.inject('main', () => {
    const sessions = readService('sessions')
    const uiWorkspace = readService('uiWorkspace')
    const workspaces = readService('workspaces')
    const dispose = ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
      children: {
        'no996.stage3.composer': {
          kind: 'single',
          scope: 'session',
          inject: {
            openWorkspace: (workspaceId: string) => uiWorkspace?.openWorkspace?.(workspaceId),
          },
        },
      },
      inject: () => ({
        openConversation, openPlugins, sessions, uiWorkspace, workspaces, nav, chatDock,
        openPanel: (panelId: string) => ctx?.layout?.selectPanel?.(panelId),
        sessionStatus: readService('uiSession.sessionStatus'),
        getStudioDispatchContext, subscribeStudioDispatchContext,
      }),
    }, WorkbenchHomeWithStudioDispatch)
    const disposeComposer = ctx.slots.inject('no996.stage3.composer', () =>
      ctx.slots.register({ name: 'no996.stage3.composer' }, Stage3ComposerHost))
    const disposeNativeDock = ctx.slots.inject('conversation.input.dock', () =>
      ctx.slots.register({ name: 'conversation.input.dock', id: 'no996-stage3-run-status', order: 5 }, Stage3NativeDockEntry))
    const stopLanding = landOnWorkbench(ctx)
    return () => {
      stopLanding()
      disposeNativeDock?.()
      disposeComposer?.()
      dispose()
    }
  }), 'no996-workbench-brand: main workbench panel')

  // 4d. Embeddable creative pages. Each business page owns an additive main
  //     key and is opened through the nav registry, board page entries, or
  //     the Studio directory. No host chat/model UI is recreated by these pages.
  for (const page of STUDIO_PAGES) {
    const key = studioKey(page.pageId)
    ctx.effect(() => {
      const disposeMain = ctx.slots.inject('main', () => ctx.slots.register({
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
          attachDraftImage: attachConversationImage,
        }),
      }, StudioPanel))
      return disposeMain
    }, `no996-workbench-brand: studio ${page.pageId}`)
  }

  for (const dept of [
    { key: 'no996.dept.legal-review', kind: 'legal-review' as const },
    { key: 'no996.dept.business-brief', kind: 'business-brief' as const },
  ]) {
    ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key: dept.key,
      inject: () => ({
        kind: dept.kind,
        spaceId: nav.getSnapshot().spaceId,
        chatDock,
        writeDraft: writeConversationDraft,
        openWorkbench,
        openConversation,
      }),
    }, DepartmentSkillStudio)), `no996-workbench-brand: dept panel ${dept.key}`)
  }

  ctx.effect(() => {
    if (typeof window === 'undefined') return () => {}
    const openFromBoard = (event: Event): void => {
      const detail = (event as CustomEvent).detail
      const source = parseBoardDispatchSource(detail)
      if (!source) return
      const previousMemory = studioMemory
      // Remember the board source BEFORE openStudio selects the panel; the panel
      // subscription then sees the same page and keeps these source fields.
      publishStudioMemory(rememberBoardDispatchSource(studioMemory, detail))
      if (openStudio(source.pageId as StudioPageId)) event.preventDefault()
      else publishStudioMemory(previousMemory)
    }
    window.addEventListener(BUSINESS_PAGE_EVENT, openFromBoard)
    return () => window.removeEventListener(BUSINESS_PAGE_EVENT, openFromBoard)
  }, 'no996-workbench-brand: studio page entries')

  // Shared "all completed tasks" navigation from a studio history view. The
  // target filter is already queued in memory by the sender; opening the
  // existing panel lets its subscribed page consume that exact selection.
  ctx.effect(() => {
    if (typeof window === 'undefined') return () => {}
    const openTasks = (event: Event): void => {
      const detail = (event as CustomEvent<Partial<TaskCenterOpenRequest>>).detail
      if (!detail || typeof detail !== 'object') return
      requestTaskCenterView(detail as TaskCenterOpenRequest)
      try {
        ctx.layout.selectPanel('no996.tasks')
      } catch {
        // Keep the requested filter pending for the next explicit panel open.
      }
    }
    window.addEventListener(STUDIO_OPEN_TASK_CENTER_EVENT, openTasks)
    return () => window.removeEventListener(STUDIO_OPEN_TASK_CENTER_EVENT, openTasks)
  }, 'no996-workbench-brand: open task center from studio history')

  // Delivery notifications reuse the exact same Studio navigation and history
  // seam. No new route, chat pane or copied result is created here.
  ctx.effect(() => {
    if (typeof window === 'undefined') return () => {}
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const openDelivery = (event: Event): void => {
      const detail = (event as CustomEvent<Partial<StudioDeliveryFocusDetail>>).detail
      if (!detail || typeof detail.pageId !== 'string' || typeof detail.historyId !== 'string' || !detail.historyId) return
      if (!openStudio(detail.pageId as StudioPageId)) return
      const focus: StudioDeliveryFocusDetail = {
        id: typeof detail.id === 'string' ? detail.id : '',
        pageId: detail.pageId,
        historyId: detail.historyId,
      }
      ;(window as any).__no996DeliveryFocus = focus
      let attempts = 0
      const announce = (): void => {
        attempts += 1
        window.dispatchEvent(new CustomEvent(STUDIO_DELIVERY_FOCUS_EVENT, { detail: focus }))
        let found = false
        try {
          // Wait for the history component's listener to actually commit the
          // focused entry. Merely finding the entry DOM can happen one paint
          // before React attaches its mount effect, which would lose focus.
          found = Boolean(document.querySelector(
            `[data-studio-history-entry="${CSS.escape(focus.historyId)}"][data-studio-history-focus="true"]`,
          ))
        } catch { found = false }
        if (found || attempts >= 24) {
          try { delete (window as any).__no996DeliveryFocus } catch { (window as any).__no996DeliveryFocus = null }
          return
        }
        const timer = setTimeout(() => {
          timers.delete(timer)
          announce()
        }, 150)
        timers.add(timer)
      }
      announce()
    }
    window.addEventListener(STUDIO_DELIVERY_OPEN_EVENT, openDelivery)
    return () => {
      window.removeEventListener(STUDIO_DELIVERY_OPEN_EVENT, openDelivery)
      for (const timer of timers) clearTimeout(timer)
      timers.clear()
    }
  }, 'no996-workbench-brand: studio delivery navigation')

  // Capture direct Studio navigation (sidebar rows, in-page page switches)
  // through the official layout panel subscription used by chat/register too.
  ctx.effect(() => {
    const readActivePanel = (): string | null => {
      try {
        return ctx?.layout?.panelInfo?.getSnapshot?.()?.activePanelId ?? null
      } catch {
        return null
      }
    }
    publishStudioMemory(applyStudioPanelChange(studioMemory, readActivePanel()))
    let unsubscribe: (() => void) | undefined
    try {
      const sub = ctx?.layout?.panelInfo?.subscribe?.(() => {
        publishStudioMemory(applyStudioPanelChange(studioMemory, readActivePanel()))
      })
      if (typeof sub === 'function') unsubscribe = sub
    } catch {
      // The optional layout service may be absent in previews.
    }
    return () => {
      try { unsubscribe?.() } catch { /* already disposed */ }
    }
  }, 'no996-workbench-brand: studio dispatch context memory')

  // 5. Sidebar editor modal (opened from blank sidebar right-click) and its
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

  // 6. Additive settings section 「自定义侧栏」 (same editor, embedded) +
  //    「预装与扩展插件」 (replaces retired 「模型接入」); official settings stay.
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

  const listOfficialBundles = async () => {
    try {
      const pm = readService('remote.pluginManager')
      if (!pm || typeof pm.listBundles !== 'function') return []
      const result = await pm.listBundles({})
      if (!result?.ok || !Array.isArray(result.value)) return []
      return result.value.map((bundle: any) => ({
        name: String(bundle?.name ?? ''),
        version: typeof bundle?.version === 'string' ? bundle.version : undefined,
        installed: bundle?.installed === true,
        enabled: bundle?.enabled === true,
      })).filter((bundle: { name: string }) => bundle.name.length > 0)
    } catch {
      return []
    }
  }

  ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: EXTENSIONS_SECTION_ID,
    order: EXTENSIONS_SECTION_ORDER,
    label: () => EXTENSIONS_SECTION_LABEL,
    inject: () => ({
      listBundles: listOfficialBundles,
      openOfficialPlugins: openPlugins,
      openPanel: (panelId: string) => ctx?.layout?.selectPanel?.(panelId),
    }),
  }, ExtensionsSettingsSection)), 'no996-workbench-brand: extensions settings section')

  ctx.effect(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: EXTENSIONS_SECTION_ID,
  }, ExtensionsSettingsIcon)), 'no996-workbench-brand: extensions settings icon')

  // 7. Global 用户版 / 开发版 display preference control in the sidebar footer.
  ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action',
    id: 'no996-ui-mode',
    order: 10,
  }, UiModeControl)), 'no996-workbench-brand: global ui mode control')
}
