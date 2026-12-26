/**
 * React/slot registration helper for the native right-sidebar artwork tab.
 *
 * The formal client entry wires it with:
 *   registerNativeWorkspace(ctx, { renderBody: NativeArtifactStage, ... })
 * Registration only observes public services and slot points; it never opens
 * a tab or creates a conversation on its own.
 */
import { useEffect, type ComponentType } from 'react'
import { acquireSharedStyle } from '../../../../../shared/workbench-ui/client/ui.tsx'
import {
  NATIVE_WORKSPACE_DEFAULT_TITLE,
  NATIVE_WORKSPACE_TAB_ID,
  NATIVE_WORKSPACE_TAB_KIND,
  type NativeWorkTabInfo,
  type SessionNavigationPort,
  type SidebarRightServiceLike,
} from './contract.ts'
import { NativeWorkTabController } from './controller.ts'
import { readWorkTabView } from './logic.ts'
import { NativeArtifactStage } from './NativeArtifactStage.tsx'
import {
  nativeArtifactContentRegistry,
  type NativeArtifactContentRegistry,
} from './artifact-content.ts'
import type {
  NativeWorkspaceDegradedContext,
  NativeWorkspaceDegradedReason,
  NativeWorkspaceRenderContext,
} from './render-types.ts'
import nativeArtifactStageCss from './native-artifact-stage.css'

// Public export compatibility: these types now live in the acyclic
// render-types module so the stage never has to import the registration helper.
export type {
  NativeWorkspaceDegradedContext,
  NativeWorkspaceDegradedReason,
  NativeWorkspaceRenderContext,
} from './render-types.ts'

export interface RegisterNativeWorkspaceOptions {
  /** Optional externally constructed controller; when omitted one is bound to `ctx`. */
  readonly controller?: NativeWorkTabController
  /** Business renderer for a verified tab binding (for example ArtifactStage). */
  readonly renderBody?: ComponentType<NativeWorkspaceRenderContext>
  /** Optional custom chip/title renderer. */
  readonly renderTitle?: ComponentType<NativeWorkspaceRenderContext>
  /** Renderer for the safe degraded empty state. */
  readonly renderFallback?: ComponentType<NativeWorkspaceDegradedContext>
  /** Static chip title captured by the tab registry; live titles use `renderTitle`. */
  readonly title?: (address: string) => string
  /** Optional isolated read-only content registry; defaults to the shared registry. */
  readonly contentRegistry?: NativeArtifactContentRegistry
  readonly onReady?: (registration: NativeWorkspaceRegistration) => void
  readonly onError?: (error: Error) => void
  readonly now?: () => number
  readonly sessionConfirmationTimeoutMs?: number
}

export interface NativeWorkspaceRegistration {
  readonly controller: NativeWorkTabController
  readonly tabId: string
  readonly kind: string
  readonly Body: ComponentType<any>
  readonly Title: ComponentType<any>
  /**
   * Tears down the controller and fallback disposers. Cordis-owned type/slot
   * registrations are disposed by the plugin scope when the host unloads it.
   */
  dispose(): void
}

export interface NativeWorkspaceRuntime {
  readonly controller: NativeWorkTabController
  readonly tabId: string
  readonly kind: string
}

let activeRuntime: NativeWorkspaceRuntime | null = null
const controllersByContext = new WeakMap<object, NativeWorkTabController>()

export function getNativeWorkspaceRuntime(): NativeWorkspaceRuntime | null {
  if (activeRuntime?.controller.isDisposed()) {
    activeRuntime = null
    return null
  }
  return activeRuntime
}

export function getNativeWorkspaceController(ctx?: object): NativeWorkTabController | null {
  if (ctx && typeof ctx === 'object') {
    const found = controllersByContext.get(ctx)
    if (found && !found.isDisposed()) return found
    return null
  }
  return getNativeWorkspaceRuntime()?.controller ?? null
}

function lookup(ctx: any, name: string): any {
  try {
    const fromGet = typeof ctx?.get === 'function' ? ctx.get(name) : undefined
    if (fromGet !== undefined && fromGet !== null) return fromGet
  } catch { /* fall back to the direct property */ }
  return ctx?.[name]
}

function resolveSidebarRight(ctx: any): SidebarRightServiceLike | null {
  const service = lookup(ctx, 'sidebarRight')
  return service && typeof service === 'object' ? service as SidebarRightServiceLike : null
}

function resolveUiWorkspace(ctx: any): { openSession?: (sessionId: string) => void } | null {
  const workspace = lookup(ctx, 'uiWorkspace')
  return workspace && typeof workspace === 'object' ? workspace : null
}

function createSessionNavigation(ctx: any): SessionNavigationPort {
  return {
    isAvailable(): boolean {
      return typeof resolveUiWorkspace(ctx)?.openSession === 'function'
    },
    openSession(sessionId: string): void {
      const workspace = resolveUiWorkspace(ctx)
      if (!workspace || typeof workspace.openSession !== 'function') {
        throw new Error('uiWorkspace.openSession 不可用')
      }
      workspace.openSession(sessionId)
    },
  }
}

function asError(error: unknown): Error {
  if (error instanceof Error) return error
  return new Error(typeof error === 'string' ? error : '原生作品页签注册失败')
}

function createComponents(
  controller: NativeWorkTabController,
  kind: string,
  options: RegisterNativeWorkspaceOptions,
): { Body: ComponentType<any>; Title: ComponentType<any> } {
  const contentRegistry = options.contentRegistry ?? nativeArtifactContentRegistry
  const renderDegraded = (sessionId: string, reason: NativeWorkspaceDegradedReason, message: string) => {
    const context: NativeWorkspaceDegradedContext = { sessionId, reason, message, controller }
    const Renderer = options.renderFallback
    if (Renderer) return <Renderer {...context} />
    return (
      <div
        className="no996-native-workspace-fallback"
        role="status"
        data-no996-workspace-degraded={reason}
        style={{ padding: '16px', fontSize: '13px', lineHeight: 1.6 }}
      >
        {message}
      </div>
    )
  }

  const renderValid = (
    sessionId: string,
    info: NativeWorkTabInfo,
    view: Extract<ReturnType<typeof readWorkTabView>, { ok: true }>,
  ) => {
    const context: NativeWorkspaceRenderContext = {
      sessionId,
      info,
      params: view.params,
      binding: view.binding,
      title: view.title,
      visible: view.visible,
      controller,
      contentRegistry,
    }
    const Renderer = options.renderBody ?? NativeArtifactStage
    if (Renderer) return <Renderer {...context} />
    return null
  }

  const ConnectedBody = (props: any) => {
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : ''
    const info = props.useTabInfo() as NativeWorkTabInfo
    useEffect(() => {
      if (sessionId && info && typeof controller.observeTabInfo === 'function') {
        controller.observeTabInfo(sessionId, info)
      }
    }, [controller, sessionId, info])
    const view = readWorkTabView(sessionId, info, kind)
    if (!view.ok) return renderDegraded(sessionId, view.reason, view.message)
    return renderValid(sessionId, info, view)
  }

  const Body = (props: any) => {
    if (typeof props?.useTabInfo !== 'function') {
      return renderDegraded(
        typeof props?.sessionId === 'string' ? props.sessionId : '',
        'missing-tab-info',
        '当前页签缺少官方 tabInfo，已降级为空态。',
      )
    }
    return <ConnectedBody {...props} />
  }

  const ConnectedTitle = (props: any) => {
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : ''
    const info = props.useTabInfo() as NativeWorkTabInfo
    const view = readWorkTabView(sessionId, info, kind)
    if (!view.ok) return <span data-no996-workspace-title-fallback="true">{NATIVE_WORKSPACE_DEFAULT_TITLE}</span>
    const context: NativeWorkspaceRenderContext = {
      sessionId,
      info,
      params: view.params,
      binding: view.binding,
      title: view.title,
      visible: view.visible,
      controller,
      contentRegistry,
    }
    const Renderer = options.renderTitle
    if (Renderer) return <Renderer {...context} />
    return <span data-no996-workspace-title={view.binding.workId}>{view.title}</span>
  }

  const Title = (props: any) => {
    if (typeof props?.useTabInfo !== 'function') {
      return <span data-no996-workspace-title-fallback="true">{NATIVE_WORKSPACE_DEFAULT_TITLE}</span>
    }
    return <ConnectedTitle {...props} />
  }

  return { Body, Title }
}

export function registerNativeWorkspace(
  ctx: any,
  options: RegisterNativeWorkspaceOptions = {},
): NativeWorkspaceRegistration {
  const report = (error: unknown): void => {
    try { options.onError?.(asError(error)) } catch { /* never let a reporter break registration */ }
  }
  const controller = options.controller ?? new NativeWorkTabController({
    service: resolveSidebarRight(ctx),
    navigation: createSessionNavigation(ctx),
    ...(options.now === undefined ? {} : { now: options.now }),
    ...(options.sessionConfirmationTimeoutMs === undefined ? {} : { sessionConfirmationTimeoutMs: options.sessionConfirmationTimeoutMs }),
  })
  const { Body, Title } = createComponents(controller, NATIVE_WORKSPACE_TAB_KIND, options)
  const fallbackDisposers: Array<() => void> = []
  let disposed = false
  const cleanupRuntime = (): void => {
    if (activeRuntime?.controller === controller) activeRuntime = null
    if (ctx && typeof ctx === 'object' && controllersByContext.get(ctx) === controller) controllersByContext.delete(ctx)
  }
  const registration: NativeWorkspaceRegistration = {
    controller,
    tabId: NATIVE_WORKSPACE_TAB_ID,
    kind: NATIVE_WORKSPACE_TAB_KIND,
    Body,
    Title,
    dispose: () => {
      if (disposed) return
      disposed = true
      for (const release of fallbackDisposers.splice(0)) {
        try { release() } catch (error) { report(error) }
      }
      cleanupRuntime()
      controller.dispose()
    },
  }
  if (ctx && typeof ctx === 'object') controllersByContext.set(ctx, controller)
  activeRuntime = { controller, tabId: NATIVE_WORKSPACE_TAB_ID, kind: NATIVE_WORKSPACE_TAB_KIND }

  const runScopeEffect = (scope: any, effect: () => unknown, label: string): void => {
    if (typeof scope?.effect === 'function') {
      try { scope.effect(effect, label) } catch (error) { report(error) }
      return
    }
    try {
      const release = effect()
      if (typeof release === 'function') fallbackDisposers.push(release as () => void)
    } catch (error) {
      report(error)
    }
  }

  // Plugin-owned styles for the default stage. SSR and hosts without ctx.effect
  // simply skip this; the renderers remain usable and the plugin never throws.
  if (typeof ctx?.effect === 'function') {
    try {
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const releaseShared = acquireSharedStyle()
        const style = document.createElement('style')
        style.setAttribute('data-no996-native-workspace', '')
        style.textContent = nativeArtifactStageCss
        document.head.appendChild(style)
        return () => {
          style.remove()
          releaseShared()
        }
      }, 'no996-workbench-brand: native workspace styles')
    } catch (error) {
      report(error)
    }
  }

  if (typeof ctx?.inject !== 'function') {
    report(new Error('ctx.inject 不可用，原生作品页签无法注册；适配器将以 unsupported 降级。'))
    return registration
  }

  try {
    ctx.inject(['sidebarRight', 'sidebarRightTabs'], (scope: any) => {
      try {
        if (!scope || scope.__disposed === true) return
        const registry = scope.sidebarRightTabs
        const slots = scope.slots
        const missing: string[] = []
        if (!registry || typeof registry.register !== 'function') missing.push('sidebarRightTabs.register')
        if (!slots || typeof slots.inject !== 'function' || typeof slots.register !== 'function') missing.push('slots')
        if (missing.length > 0) {
          report(new Error(`当前宿主缺少 ${missing.join('、')}，未注册作品页签；其他功能保持可用。`))
          return
        }

        runScopeEffect(scope, () => {
          const detach = controller.attachSidebar(scope.sidebarRight)
          return () => { detach() }
        }, 'workbench-brand: native workspace sidebar service')
        runScopeEffect(scope, () => () => {
          cleanupRuntime()
          controller.dispose()
        }, 'workbench-brand: native workspace lifecycle')

        runScopeEffect(scope, () => {
          let release: (() => void) | void
          try {
            release = registry.register({
              id: NATIVE_WORKSPACE_TAB_ID,
              kind: NATIVE_WORKSPACE_TAB_KIND,
              title: (address: string) => {
                try { return options.title ? options.title(address) : NATIVE_WORKSPACE_DEFAULT_TITLE } catch { return NATIVE_WORKSPACE_DEFAULT_TITLE }
              },
              keepMounted: true,
            })
            controller.setTabTypeRegistered(true)
          } catch (error) {
            report(error)
            controller.setTabTypeRegistered(false)
          }
          return () => {
            controller.setTabTypeRegistered(false)
            try { if (typeof release === 'function') release() } catch (error) { report(error) }
          }
        }, 'workbench-brand: native workspace tab type')

        runScopeEffect(scope, () => {
          let release: (() => void) | void
          try {
            release = slots.inject('sidebar.right.pane.tab', () => slots.register({
              name: 'sidebar.right.pane.tab',
              key: NATIVE_WORKSPACE_TAB_ID,
            }, Body))
            controller.setTabBodyRegistered(true)
          } catch (error) {
            report(error)
            controller.setTabBodyRegistered(false)
          }
          return () => {
            controller.setTabBodyRegistered(false)
            try { if (typeof release === 'function') release() } catch (error) { report(error) }
          }
        }, 'workbench-brand: native workspace tab body')
        runScopeEffect(scope, () => {
          try {
            return slots.inject('sidebar.right.pane.tab.title', () => slots.register({
              name: 'sidebar.right.pane.tab.title',
              key: NATIVE_WORKSPACE_TAB_ID,
            }, Title))
          } catch (error) {
            report(error)
            return () => {}
          }
        }, 'workbench-brand: native workspace tab title')

        try { options.onReady?.(registration) } catch (error) { report(error) }
      } catch (error) {
        report(error)
      }
    })
  } catch (error) {
    report(error)
  }
  return registration
}
