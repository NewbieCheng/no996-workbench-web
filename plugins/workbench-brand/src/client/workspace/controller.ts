/**
 * Native right-sidebar artwork tab controller.
 *
 * It is deliberately framework-free: React supplies live `tabInfo`
 * observations through {@link NativeWorkTabController.observeTabInfo}, while
 * this module owns validation, open/reuse, expansion, scene preservation and
 * honest degradation. All navigation goes through public DSH surfaces.
 */
import {
  NATIVE_WORKSPACE_SESSION_TIMEOUT_MS,
  NATIVE_WORKSPACE_TAB_KIND,
  type ExpandResult,
  type NativeWorkspaceFailure,
  type NativeWorkspaceSnapshot,
  type NativeWorkspaceFailureCode,
  type NativeWorkspaceFailureStatus,
  type OpenWorkTabResult,
  type OpenWorkTabSuccess,
  type ReturnToWorkOptions,
  type ReturnToWorkRestoration,
  type ReturnToWorkResult,
  type SessionNavigationPort,
  type SidebarRightOpenTab,
  type SidebarRightServiceLike,
  type SwitchToControlResult,
  type SwitchToControlSuccess,
  type WorkScene,
  type WorkTabBinding,
  type WorkTabObservation,
  type WorkTabVerification,
  type WorkspaceExpansionContext,
} from './contract.ts'
import {
  bindingFromParams,
  buildWorkTabParams,
  classifyTabOpen,
  createFailure,
  createWorkScene,
  evaluateTabVerification,
  inspectNativeWorkspaceCapabilities,
  isNonEmptyId,
  isRecord,
  normalizeSceneCapture,
  parseTabObservation,
  sameWorkBinding,
  validateControlTarget,
  validateWorkBinding,
} from './logic.ts'
import { waitForMountedSession, type MountWaitOutcome } from './mount-wait.ts'
import { resolveDefaultSceneLayout, restoreSceneLayout } from './scene-layout.ts'

interface TrackedRequest {
  readonly sessionId: string
  readonly tabId: string
  readonly expectedBinding: WorkTabBinding
  readonly requestedAt: number
}

interface StoredObservation {
  readonly observation: WorkTabObservation
  readonly signal: { readonly aborted: boolean } | null
  readonly sequence: number
}

interface Candidate {
  readonly tabId: string
  readonly paneId: string | null
  readonly isFloating: boolean
  readonly bindingShown: WorkTabBinding
  readonly verification: WorkTabVerification | null
  readonly observedAt: number
  readonly requestedAt: number
}

export interface NativeWorkTabControllerOptions {
  readonly service?: SidebarRightServiceLike | null
  readonly navigation?: SessionNavigationPort | null
  readonly now?: () => number
  readonly sessionConfirmationTimeoutMs?: number
  readonly onStateChange?: (snapshot: NativeWorkspaceSnapshot) => void
}

type MountRead =
  | { readonly ok: true; readonly sessionId: string | undefined }
  | { readonly ok: false }

type ExpansionContextResult =
  | { readonly ok: true; readonly sessionId?: string; readonly tabId?: string; readonly binding?: WorkTabBinding }
  | { readonly ok: false; readonly failure: NativeWorkspaceFailure }

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message.trim()
  if (typeof error === 'string' && error.trim()) return error.trim()
  return '未知错误'
}

function freezeSuccess(result: OpenWorkTabSuccess): OpenWorkTabSuccess {
  return Object.freeze({
    ...result,
    binding: result.binding,
  })
}

export class NativeWorkTabController {
  readonly kind = NATIVE_WORKSPACE_TAB_KIND

  private service: SidebarRightServiceLike | null = null
  private readonly navigation: SessionNavigationPort | null
  private readonly now: () => number
  private readonly sessionConfirmationTimeoutMs: number
  private readonly onStateChange: ((snapshot: NativeWorkspaceSnapshot) => void) | undefined

  private tabTypeRegistered = false
  private tabBodyRegistered = false
  private disposed = false
  private intentEpoch = 0
  private readonly intentCancels = new Set<() => void>()
  private unsubscribeInventory: (() => void) | null = null

  private readonly trackedRequests = new Map<string, TrackedRequest>()
  private readonly observations = new Map<string, StoredObservation>()
  private observationSequence = 0
  private scenes: WorkScene[] = []
  private role: NativeWorkspaceSnapshot['role'] = 'unknown'
  private controlSessionId: string | null = null
  private activeWork: WorkTabBinding | null = null
  private readonly listeners = new Set<() => void>()

  constructor(options: NativeWorkTabControllerOptions = {}) {
    this.navigation = options.navigation ?? null
    this.now = options.now ?? (() => Date.now())
    this.sessionConfirmationTimeoutMs = typeof options.sessionConfirmationTimeoutMs === 'number'
      && Number.isFinite(options.sessionConfirmationTimeoutMs) && options.sessionConfirmationTimeoutMs >= 0
      ? options.sessionConfirmationTimeoutMs
      : NATIVE_WORKSPACE_SESSION_TIMEOUT_MS
    this.onStateChange = options.onStateChange
    if (options.service) this.attachSidebar(options.service)
  }

  /* ----------------------------- lifecycle ----------------------------- */

  isDisposed(): boolean {
    return this.disposed
  }

  subscribe(listener: () => void): () => void {
    if (this.disposed || typeof listener !== 'function') return () => {}
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  getSnapshot(): NativeWorkspaceSnapshot {
    return Object.freeze({
      role: this.role,
      activeWork: this.activeWork,
      controlSessionId: this.controlSessionId,
      returnDepth: this.scenes.length,
      pendingScene: this.scenes[this.scenes.length - 1] ?? null,
    })
  }

  getReturnStack(): readonly WorkScene[] {
    return Object.freeze([...this.scenes])
  }

  attachSidebar(service: SidebarRightServiceLike | null | undefined): () => void {
    if (this.disposed) return () => {}
    this.unsubscribeInventory?.()
    this.unsubscribeInventory = null
    const next = service ?? null
    this.service = next
    if (next?.openTabs?.subscribe) {
      try {
        const unsubscribe = next.openTabs.subscribe(() => this.syncTrackedRequestsFromInventory())
        if (typeof unsubscribe === 'function') this.unsubscribeInventory = unsubscribe
      } catch {
        // A broken subscription does not make otherwise usable APIs disappear.
      }
    }
    this.syncTrackedRequestsFromInventory()
    this.notify()
    return () => {
      if (this.service !== next) return
      this.unsubscribeInventory?.()
      this.unsubscribeInventory = null
      this.service = null
      this.notify()
    }
  }

  setTabTypeRegistered(registered: boolean): void {
    if (this.tabTypeRegistered === registered) return
    this.tabTypeRegistered = registered
    if (!this.disposed) this.notify()
  }

  setTabBodyRegistered(registered: boolean): void {
    if (this.tabBodyRegistered === registered) return
    this.tabBodyRegistered = registered
    if (!this.disposed) this.notify()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.beginIntent()
    this.unsubscribeInventory?.()
    this.unsubscribeInventory = null
    this.service = null
    this.trackedRequests.clear()
    this.observations.clear()
    this.scenes = []
    this.listeners.clear()
  }

  getCapabilities() {
    return inspectNativeWorkspaceCapabilities({
      service: this.service,
      navigation: this.navigation,
      tabTypeRegistered: this.tabTypeRegistered,
      tabBodyRegistered: this.tabBodyRegistered,
    })
  }

  /* --------------------------- tab observations ------------------------- */

  /**
   * Feed live `tabInfo` from the tab body's official `useTabInfo()` hook.
   * Returns the parsed observation only when it belongs to this adapter's kind.
   */
  observeTabInfo(sessionId: string, info: unknown): WorkTabObservation | null {
    if (this.disposed || !isNonEmptyId(sessionId)) return null
    const parsed = parseTabObservation(sessionId, info, this.now())
    if (!parsed || parsed.observation.kind !== this.kind) return null
    const key = this.keyOf(sessionId, parsed.observation.tabId)
    this.observations.set(key, {
      observation: parsed.observation,
      signal: parsed.signal,
      sequence: ++this.observationSequence,
    })
    if (this.role === 'unknown') {
      this.role = 'work'
      this.activeWork = bindingFromParams(parsed.observation.params)
    }
    this.notify()
    return parsed.observation
  }

  /** Read back the latest observation for a trusted binding. A bare `openTab` call stays `pending`. */
  getTabVerification(binding: WorkTabBinding): WorkTabVerification {
    const candidates = this.collectCandidates(binding)
    if (candidates.length === 0) {
      return Object.freeze({
        status: 'pending',
        verified: false,
        reason: 'no-observation',
        sessionId: binding.sessionId,
        tabId: null,
        visible: false,
        navigationRevision: null,
        observation: null,
      })
    }
    const first = candidates[0]!
    if (first.verification) return first.verification
    return Object.freeze({
      status: 'pending',
      verified: false,
      reason: 'no-observation',
      sessionId: binding.sessionId,
      tabId: first.tabId,
      visible: false,
      navigationRevision: null,
      observation: null,
    })
  }

  /* ------------------------------ open/reuse ---------------------------- */

  async openOrReuse(input: unknown): Promise<OpenWorkTabResult> {
    const validation = validateWorkBinding(input)
    if (!validation.ok) return this.fail('rejected', validation.code, validation.message)
    const binding = validation.value
    if (this.disposed) return this.fail('stale', 'disposed', '原生作品页签适配器已释放，未打开页签。')

    const initialCaps = this.getCapabilities()
    const unsupported = this.openCapabilityFailure(initialCaps)
    if (unsupported) return unsupported

    const token = this.beginIntent()
    const mount = this.readMounted()
    if (!mount.ok) return this.fail('failed', 'mount-read-failed', '无法读取右侧栏挂载会话，未打开作品页签。')
    if (mount.sessionId !== binding.sessionId) {
      if (!initialCaps.sessionNavigation) {
        return this.fail(
          'unsupported', 'missing-session-navigation',
          '当前主区/会话无法通过 uiWorkspace.openSession 切到该作品会话；未打开页签，也未宣称同屏。',
          'session-navigation',
        )
      }
      if (!initialCaps.mountedSubscription) {
        return this.fail(
          'unsupported', 'missing-mount-subscription',
          'sidebarRight.mounted 不支持订阅，无法确认目标会话已挂载；未打开页签。',
          'mounted-subscription',
        )
      }
      try {
        this.navigation?.openSession(binding.sessionId)
      } catch (error) {
        return this.fail('failed', 'navigation-failed', `切换到作品会话失败：${errorMessage(error)}`)
      }
      const outcome = await this.waitForMounted(binding.sessionId, token)
      if (this.disposed) return this.fail('stale', 'disposed', '适配器已释放，未打开作品页签。')
      if (outcome === 'stale' || token !== this.intentEpoch) {
        return this.fail('stale', 'superseded', '会话切换已被更新的操作取代，未打开作品页签。')
      }
      if (outcome !== 'mounted') {
        return this.fail('failed', 'session-not-confirmed', '未确认目标作品会话已在原生主区挂载，未打开页签。')
      }
    } else if (token !== this.intentEpoch) {
      return this.fail('stale', 'superseded', '打开请求已被更新的操作取代，未打开作品页签。')
    }

    // Re-check after any await: the service or registrations may have been torn down.
    const service = this.service
    const caps = this.getCapabilities()
    const afterAwaitUnsupported = this.openCapabilityFailure(caps)
    if (afterAwaitUnsupported || !service) {
      return afterAwaitUnsupported ?? this.fail('unsupported', 'no-sidebar', '原生右侧栏服务已不可用。', 'sidebar-right')
    }

    const candidates = this.collectCandidates(binding)
    const exact = candidates.find(candidate => candidate.verification?.status === 'confirmed'
      && sameWorkBinding(candidate.bindingShown, binding))

    // A confirmed live tab for this exact binding is only focused/revealed; its params do not need re-navigation.
    if (exact && typeof service.focus === 'function') {
      try {
        service.focus(exact.tabId)
        if (!exact.isFloating) {
          if (typeof service.isExpanded !== 'function' || typeof service.toggleExpanded !== 'function') {
            throw new Error('sidebarRight expansion API unavailable')
          }
          if (!service.isExpanded()) service.toggleExpanded()
          if (!service.isExpanded()) throw new Error('sidebarRight did not expand after focus')
        }
        this.trackRequest(exact.tabId, binding)
        this.role = 'work'
        this.activeWork = binding
        this.controlSessionId = null
        this.notify()
        return freezeSuccess({
          ok: true,
          status: 'reused',
          disposition: 'reused',
          verification: 'confirmed',
          sessionId: binding.sessionId,
          workId: binding.workId,
          bindingVersion: binding.bindingVersion,
          revision: binding.revision,
          binding,
          tabId: exact.tabId,
          via: 'focus',
          navigationRevision: exact.verification?.navigationRevision ?? null,
          visible: exact.verification?.visible ?? null,
        })
      } catch {
        // Fall through to the official openTab path, which reveals and expands in one recorded intent.
      }
    }

    const openTab = service.openTab
    if (typeof openTab !== 'function') {
      return this.fail('unsupported', 'missing-open-tab', 'sidebarRight.openTab 不可用，未打开页签。', 'open-tab')
    }
    const before = this.readInventoryCandidates(binding.sessionId)
    try {
      openTab.call(service, this.kind, { params: buildWorkTabParams(binding) })
    } catch (error) {
      return this.fail('failed', 'open-failed', `原生右侧栏未能打开作品页签：${errorMessage(error)}`)
    }
    const after = this.readInventoryCandidates(binding.sessionId)
    const preferredTabId = candidates.length > 0 ? candidates[0]!.tabId : null
    const classified = classifyTabOpen(before, after, preferredTabId)
    if (classified.tabId) this.trackRequest(classified.tabId, binding)
    this.role = 'work'
    this.activeWork = binding
    this.controlSessionId = null
    this.notify()
    return freezeSuccess({
      ok: true,
      status: classified.disposition,
      disposition: classified.disposition,
      verification: 'pending',
      sessionId: binding.sessionId,
      workId: binding.workId,
      bindingVersion: binding.bindingVersion,
      revision: binding.revision,
      binding,
      tabId: classified.tabId,
      via: 'open-tab',
      navigationRevision: null,
      visible: null,
    })
  }

  /* ----------------------------- collapse/expand ------------------------ */

  expand(context: WorkspaceExpansionContext = {}): ExpandResult {
    return this.setExpanded(true, context)
  }

  collapse(context: WorkspaceExpansionContext = {}): ExpandResult {
    return this.setExpanded(false, context)
  }

  toggle(context: WorkspaceExpansionContext = {}): ExpandResult {
    if (this.disposed) return this.fail('stale', 'disposed', '原生作品页签适配器已释放。')
    const caps = this.getCapabilities()
    if (!caps.expansion) {
      return this.fail('unsupported', 'missing-expansion', '当前界面没有提供可确认的收起/展开 API。', 'expansion')
    }
    let expanded: boolean
    try {
      const value = this.service?.isExpanded?.()
      if (typeof value !== 'boolean') throw new Error('isExpanded did not return a boolean')
      expanded = value
    } catch (error) {
      return this.fail('failed', 'toggle-failed', `无法读取右侧栏展开状态：${errorMessage(error)}`)
    }
    return this.setExpanded(!expanded, context)
  }

  private setExpanded(desired: boolean, rawContext: unknown): ExpandResult {
    const parsedContext = this.readExpansionContext(rawContext)
    if (!parsedContext.ok) return parsedContext.failure
    const context = parsedContext
    if (this.disposed) return this.fail('stale', 'disposed', '原生作品页签适配器已释放。')
    const caps = this.getCapabilities()
    if (!caps.expansion) {
      return this.fail('unsupported', 'missing-expansion', '当前界面没有提供可确认的收起/展开 API。', 'expansion')
    }
    const mount = this.readMounted()
    if (!mount.ok) return this.fail('failed', 'mount-read-failed', '无法读取右侧栏挂载会话。')
    if (mount.sessionId === undefined) {
      return this.fail('rejected', 'no-mounted-session', '当前没有挂载的原生对话会话，未操作右侧栏。')
    }
    const expectedSession = context.sessionId ?? context.binding?.sessionId
    if (expectedSession !== undefined && mount.sessionId !== expectedSession) {
      return this.fail('rejected', 'session-not-mounted', '当前挂载的会话与该作品绑定不一致，未操作右侧栏。')
    }

    let matchedTabId: string | null = context.tabId ?? null
    if (context.binding) {
      const check = this.verifyBindingContext(context.binding, context.tabId)
      if (!check.ok) return check.failure
      matchedTabId = context.tabId ?? check.verification.tabId ?? matchedTabId
    } else if (context.tabId) {
      const inventory = this.readInventory()
      if (inventory && !inventory.some(tab => tab.sessionId === mount.sessionId
        && tab.tabId === context.tabId && tab.kind === this.kind)) {
        return this.fail('stale', 'tab-closed', '作品页签已不在原生右侧栏，未操作收起/展开。')
      }
    }

    const service = this.service
    let expanded: boolean
    try {
      const value = service?.isExpanded?.()
      if (typeof value !== 'boolean') throw new Error('isExpanded did not return a boolean')
      expanded = value
    } catch (error) {
      return this.fail('failed', 'toggle-failed', `无法读取右侧栏展开状态：${errorMessage(error)}`)
    }
    if (expanded === desired) {
      return Object.freeze({
        ok: true,
        status: 'unchanged',
        expanded,
        changed: false,
        sessionId: mount.sessionId,
        matchedTabId,
      })
    }
    try {
      service?.toggleExpanded?.()
    } catch (error) {
      return this.fail('failed', 'toggle-failed', `原生右侧栏未能${desired ? '展开' : '收起'}：${errorMessage(error)}`)
    }
    let after: boolean | undefined
    try {
      const value = service?.isExpanded?.()
      after = typeof value === 'boolean' ? value : undefined
    } catch {
      after = undefined
    }
    if (after !== desired) {
      return this.fail('failed', 'toggle-not-confirmed', `右侧栏未确认${desired ? '展开' : '收起'}；可用原生侧栏控件重试。`)
    }
    return Object.freeze({
      ok: true,
      status: desired ? 'expanded' : 'collapsed',
      expanded: after,
      changed: true,
      sessionId: mount.sessionId,
      matchedTabId,
    })
  }

  private readExpansionContext(raw: unknown): ExpansionContextResult {
    const value = raw === undefined || raw === null ? {} : raw
    if (!isRecord(value)) return { ok: false, failure: this.fail('rejected', 'invalid-context', '收起/展开上下文必须是对象。') }
    let binding: WorkTabBinding | undefined
    if (value.binding !== undefined) {
      const validation = validateWorkBinding(value.binding)
      if (!validation.ok) return { ok: false, failure: this.fail('rejected', validation.code, validation.message) }
      binding = validation.value
    }
    if (value.sessionId !== undefined && !isNonEmptyId(value.sessionId)) {
      return { ok: false, failure: this.fail('rejected', 'invalid-session', '收起/展开上下文的 sessionId 无效。') }
    }
    if (value.tabId !== undefined && !isNonEmptyId(value.tabId)) {
      return { ok: false, failure: this.fail('rejected', 'invalid-tab-id', '收起/展开上下文的 tabId 无效。') }
    }
    if (binding && value.sessionId !== undefined && binding.sessionId !== value.sessionId) {
      return { ok: false, failure: this.fail('rejected', 'session-mismatch', '上下文 sessionId 与作品绑定不一致。') }
    }
    return {
      ok: true,
      ...(value.sessionId === undefined ? {} : { sessionId: value.sessionId as string }),
      ...(value.tabId === undefined ? {} : { tabId: value.tabId as string }),
      ...(binding === undefined ? {} : { binding }),
    }
  }

  /* --------------------------- switch to control ----------------------- */

  async switchToControl(input: unknown): Promise<SwitchToControlResult> {
    if (!isRecord(input)) return this.fail('rejected', 'invalid-context', '切换总控需要 { binding, control, scene? }。')
    const bindingValidation = validateWorkBinding(input.binding)
    if (!bindingValidation.ok) return this.fail('rejected', bindingValidation.code, bindingValidation.message)
    const controlValidation = validateControlTarget(input.control)
    if (!controlValidation.ok) return this.fail('rejected', controlValidation.code, controlValidation.message)
    const binding = bindingValidation.value
    const control = controlValidation.value
    if (control.sessionId === binding.sessionId) {
      return this.fail('rejected', 'same-session', '总控会话不能与本作会话相同；不猜测最近会话，未切换，也未保存现场。')
    }
    if (this.disposed) return this.fail('stale', 'disposed', '原生作品页签适配器已释放，未切换。')

    const caps = this.getCapabilities()
    if (!caps.sidebarRight) return this.fail('unsupported', 'no-sidebar', '原生右侧栏服务不可用，未切换。', 'sidebar-right')
    if (!caps.mounted) return this.fail('unsupported', 'missing-mount', 'sidebarRight.mounted 不可用，无法核验本作会话，未切换。', 'mounted')
    const mount = this.readMounted()
    if (!mount.ok) return this.fail('failed', 'mount-read-failed', '无法读取右侧栏挂载会话，未切换。')
    if (mount.sessionId === undefined) {
      return this.fail('rejected', 'no-mounted-session', '当前不在原生对话主区，无法核验本作现场；未切换，也未保存现场。')
    }
    if (mount.sessionId !== binding.sessionId) {
      return this.fail('rejected', 'work-session-not-mounted', '当前原生主会话不是该作品绑定的会话；未切换，也未保存现场。')
    }
    const bindingCheck = this.verifyBindingContext(binding)
    if (!bindingCheck.ok) return bindingCheck.failure

    const capture = normalizeSceneCapture(input.scene)
    if (!capture.ok) return this.fail('rejected', capture.code, capture.message)
    if (!caps.sessionNavigation) {
      return this.fail(
        'unsupported', 'missing-session-navigation',
        'uiWorkspace.openSession 不可用，不能在同一窗口切到总控；未离开本作，现场仍在当前页。',
        'session-navigation',
      )
    }
    if (!caps.mountedSubscription) {
      return this.fail('unsupported', 'missing-mount-subscription', 'sidebarRight.mounted 不支持订阅，无法确认已切到总控；未切换。', 'mounted-subscription')
    }

    const scene = createWorkScene(
      binding,
      control,
      capture.value,
      resolveDefaultSceneLayout(this.service, binding, bindingCheck.observation, this.trackedRequests.values()),
      this.now(),
    )
    const token = this.beginIntent()
    try {
      this.navigation?.openSession(control.sessionId)
    } catch (error) {
      return this.fail('failed', 'navigation-failed', `切换到总控会话失败：${errorMessage(error)}`)
    }
    const outcome = await this.waitForMounted(control.sessionId, token)
    if (this.disposed) return this.fail('stale', 'disposed', '适配器已释放，未切换。')
    if (outcome === 'stale' || token !== this.intentEpoch) {
      return this.fail('stale', 'superseded', '切换总控已被更新的操作取代；未离开本作，也未保存现场。')
    }
    if (outcome !== 'mounted') {
      return this.fail('failed', 'session-not-confirmed', '未确认总控会话已在原生主区挂载；未保存现场，当前视图不变。')
    }

    this.scenes = this.scenes.filter(existing => !(existing.binding.sessionId === binding.sessionId
      && existing.binding.workId === binding.workId))
    this.scenes.push(scene)
    this.role = 'control'
    this.controlSessionId = control.sessionId
    this.activeWork = binding
    this.notify()
    const success: SwitchToControlSuccess = {
      ok: true,
      status: 'switched',
      fromSessionId: binding.sessionId,
      controlSessionId: control.sessionId,
      control,
      scene,
      returnDepth: this.scenes.length,
      verification: bindingCheck.verification.status === 'confirmed' ? 'confirmed' : 'unconfirmed',
    }
    return success
  }

  /* ------------------------------ return to work ------------------------ */

  async returnToWork(options?: unknown): Promise<ReturnToWorkResult> {
    if (options !== undefined && options !== null && !isRecord(options)) {
      return this.fail('rejected', 'invalid-context', '返回本作的选项必须是对象。')
    }
    const opts: ReturnToWorkOptions & Record<string, unknown> = isRecord(options) ? options : {}
    if (opts.expectedControlSessionId !== undefined && !isNonEmptyId(opts.expectedControlSessionId)) {
      return this.fail('rejected', 'invalid-control-session', 'expectedControlSessionId 必须是有效会话 ID。')
    }
    if (opts.restoreScene !== undefined && typeof opts.restoreScene !== 'function') {
      return this.fail('rejected', 'invalid-context', 'restoreScene 必须是函数。')
    }
    if (this.disposed) return this.fail('stale', 'disposed', '原生作品页签适配器已释放。')
    const top = this.scenes[this.scenes.length - 1]
    if (!top) {
      return this.fail('rejected', 'no-return-scene', '没有可返回的本作现场；请从历史打开原作品与原会话。')
    }
    let binding = top.binding
    if (opts.binding !== undefined) {
      const validation = validateWorkBinding(opts.binding)
      if (!validation.ok) return this.fail('rejected', validation.code, validation.message)
      const fresh = validation.value
      if (fresh.sessionId !== top.binding.sessionId || fresh.workId !== top.binding.workId
        || (fresh.scope ?? null) !== (top.binding.scope ?? null)) {
        return this.fail('rejected', 'scene-mismatch', '提供的作品绑定与待返回现场不是同一作品/会话。')
      }
      binding = fresh
    }

    const caps = this.getCapabilities()
    if (!caps.sidebarRight) return this.fail('unsupported', 'no-sidebar', '原生右侧栏服务不可用，现场仍保留。', 'sidebar-right')
    if (!caps.mounted) return this.fail('unsupported', 'missing-mount', 'sidebarRight.mounted 不可用，无法确认返回；现场仍保留。', 'mounted')
    if (!caps.sessionNavigation) {
      return this.fail(
        'unsupported', 'missing-session-navigation',
        'uiWorkspace.openSession 不可用，不能切回本作会话；现场仍保留，未宣称已返回。',
        'session-navigation',
      )
    }
    if (!caps.mountedSubscription) {
      return this.fail('unsupported', 'missing-mount-subscription', 'sidebarRight.mounted 不支持订阅，无法确认已返回本作；现场仍保留。', 'mounted-subscription')
    }
    const mount = this.readMounted()
    if (!mount.ok) return this.fail('failed', 'mount-read-failed', '无法读取右侧栏挂载会话，现场仍保留。')
    if (opts.expectedControlSessionId !== undefined && mount.sessionId !== opts.expectedControlSessionId) {
      return this.fail('stale', 'control-session-changed', '当前会话已不是保存现场时的总控会话；现场仍保留，未自动抢焦点。')
    }

    const token = this.beginIntent()
    try {
      this.navigation?.openSession(binding.sessionId)
    } catch (error) {
      return this.fail('failed', 'navigation-failed', `切回本作会话失败：${errorMessage(error)}`)
    }
    const outcome = await this.waitForMounted(binding.sessionId, token)
    if (this.disposed) return this.fail('stale', 'disposed', '适配器已释放，返回未完成。')
    if (outcome === 'stale' || token !== this.intentEpoch) {
      return this.fail('stale', 'superseded', '返回本作已被更新的操作取代；现场仍保留。')
    }
    if (outcome !== 'mounted') {
      return this.fail('failed', 'session-not-confirmed', '未确认作品会话已在原生主区挂载；现场仍保留，可重试。')
    }

    const opened = await this.openOrReuse(binding)
    if (!opened.ok) return opened

    const index = this.scenes.lastIndexOf(top)
    if (index >= 0) this.scenes.splice(index, 1)
    this.role = 'work'
    this.activeWork = binding
    this.controlSessionId = null
    const layoutRestoration = restoreSceneLayout(this.service, top.layout)
    let caller: ReturnToWorkRestoration['caller'] = 'not-provided'
    if (typeof opts.restoreScene === 'function') {
      try {
        opts.restoreScene(top)
        caller = 'applied'
      } catch {
        caller = 'failed'
      }
    }
    const restoration: ReturnToWorkRestoration = Object.freeze({
      layout: layoutRestoration.layout,
      missing: layoutRestoration.missing,
      caller,
    })
    this.notify()
    return Object.freeze({
      ok: true,
      status: 'returned',
      sessionId: binding.sessionId,
      binding,
      open: opened,
      scene: top,
      returnDepth: this.scenes.length,
      restoration,
    })
  }

  /* ------------------------------ internals ----------------------------- */

  private keyOf(sessionId: string, tabId: string): string {
    return `${sessionId}:${tabId}`
  }

  private fail(
    status: NativeWorkspaceFailureStatus,
    code: NativeWorkspaceFailureCode,
    message: string,
    capability: NativeWorkspaceFailure['capability'] = null,
  ): NativeWorkspaceFailure {
    return createFailure(status, code, message, capability)
  }

  private openCapabilityFailure(caps: ReturnType<NativeWorkTabController['getCapabilities']>): NativeWorkspaceFailure | null {
    if (!caps.sidebarRight) return this.fail('unsupported', 'no-sidebar', '原生右侧栏服务不可用。', 'sidebar-right')
    if (!caps.tabRegistration) {
      return this.fail('unsupported', 'tab-not-registered', '作品页签类型或页签主体尚未注册，未打开页签。', 'tab-registration')
    }
    if (!caps.openTab) return this.fail('unsupported', 'missing-open-tab', 'sidebarRight.openTab 不可用，未打开页签。', 'open-tab')
    if (!caps.mounted) return this.fail('unsupported', 'missing-mount', 'sidebarRight.mounted 不可用，无法确认目标会话。', 'mounted')
    return null
  }

  private readMounted(): MountRead {
    try {
      const value = this.service?.mounted?.getSnapshot?.()
      if (value === undefined || value === null) return { ok: true, sessionId: undefined }
      return typeof value === 'string' && value.length > 0 ? { ok: true, sessionId: value } : { ok: true, sessionId: undefined }
    } catch {
      return { ok: false }
    }
  }

  private readInventory(): readonly SidebarRightOpenTab[] | null {
    try {
      const inventory = this.service?.openTabs
      if (!inventory || typeof inventory.getSnapshot !== 'function') return null
      const snapshot = inventory.getSnapshot()
      return Array.isArray(snapshot) ? snapshot as readonly SidebarRightOpenTab[] : null
    } catch {
      return null
    }
  }

  private readInventoryCandidates(sessionId: string): readonly SidebarRightOpenTab[] {
    const inventory = this.readInventory()
    if (!inventory) return []
    return inventory.filter(tab => tab.sessionId === sessionId && tab.kind === this.kind)
  }

  private syncTrackedRequestsFromInventory(): void {
    const inventory = this.readInventory()
    if (!inventory) return
    let changed = false
    for (const [key, request] of this.trackedRequests) {
      if (this.observations.has(key)) continue
      const present = inventory.some(tab => tab.sessionId === request.sessionId
        && tab.tabId === request.tabId && tab.kind === this.kind)
      if (!present) {
        this.trackedRequests.delete(key)
        changed = true
      }
    }
    if (changed) this.notify()
  }

  private trackRequest(tabId: string, binding: WorkTabBinding): void {
    this.trackedRequests.set(this.keyOf(binding.sessionId, tabId), {
      sessionId: binding.sessionId,
      tabId,
      expectedBinding: binding,
      requestedAt: this.now(),
    })
  }

  private collectCandidates(binding: WorkTabBinding): Candidate[] {
    const inventory = this.readInventory()
    const candidates: Candidate[] = []
    for (const stored of this.observations.values()) {
      const observation = stored.observation
      if (observation.sessionId !== binding.sessionId || observation.params.workId !== binding.workId) continue
      const verification = evaluateTabVerification({
        binding,
        kind: this.kind,
        observation,
        signal: stored.signal,
        inventory,
      })
      candidates.push({
        tabId: observation.tabId,
        paneId: observation.paneId,
        isFloating: observation.isFloating,
        bindingShown: bindingFromParams(observation.params),
        verification,
        observedAt: observation.observedAt,
        requestedAt: 0,
      })
    }
    for (const [key, request] of [...this.trackedRequests]) {
      if (this.observations.has(key)) continue
      if (request.sessionId !== binding.sessionId || request.expectedBinding.workId !== binding.workId) continue
      if (inventory && !inventory.some(tab => tab.sessionId === request.sessionId
        && tab.tabId === request.tabId && tab.kind === this.kind)) {
        this.trackedRequests.delete(key)
        continue
      }
      candidates.push({
        tabId: request.tabId,
        paneId: null,
        isFloating: false,
        bindingShown: request.expectedBinding,
        verification: null,
        observedAt: 0,
        requestedAt: request.requestedAt,
      })
    }
    const rank = (candidate: Candidate): number => candidate.verification?.status === 'confirmed'
      && sameWorkBinding(candidate.bindingShown, binding) ? 0 : 1
    return candidates.sort((left, right) => rank(left) - rank(right)
      || Math.max(right.observedAt, right.requestedAt) - Math.max(left.observedAt, left.requestedAt))
  }

  private latestVisibleObservation(sessionId: string, inventory: readonly SidebarRightOpenTab[] | null): WorkTabObservation | null {
    let latest: StoredObservation | null = null
    for (const stored of this.observations.values()) {
      const observation = stored.observation
      if (observation.sessionId !== sessionId || observation.kind !== this.kind) continue
      if (!observation.alive || stored.signal?.aborted === true || !observation.visible) continue
      if (inventory && !inventory.some(tab => tab.sessionId === sessionId
        && tab.tabId === observation.tabId && tab.kind === this.kind)) continue
      if (!latest || stored.sequence > latest.sequence) latest = stored
    }
    return latest?.observation ?? null
  }

  private verifyBindingContext(
    binding: WorkTabBinding,
    requestedTabId?: string,
  ): { readonly ok: true; readonly verification: WorkTabVerification; readonly observation: WorkTabObservation | null }
    | { readonly ok: false; readonly failure: NativeWorkspaceFailure } {
    const inventory = this.readInventory()
    const visible = this.latestVisibleObservation(binding.sessionId, inventory)
    if (visible && visible.params.workId !== binding.workId) {
      return {
        ok: false,
        failure: this.fail('stale', 'binding-mismatch', '当前可见的作品页属于另一件作品，已拒绝切换/操作。'),
      }
    }
    const verification = this.getTabVerification(binding)
    if (verification.status === 'stale') {
      return {
        ok: false,
        failure: this.fail('stale', 'binding-mismatch', '右侧栏当前作品页的绑定/修订与请求不一致，已停止本次操作并保持当前视图。'),
      }
    }
    if (verification.status === 'closed') {
      return {
        ok: false,
        failure: this.fail('stale', 'tab-closed', '作品页签已关闭或已失效，已停止本次操作并保持当前视图。'),
      }
    }
    if (requestedTabId !== undefined) {
      if (verification.tabId !== null && verification.tabId !== requestedTabId) {
        return {
          ok: false,
          failure: this.fail('stale', 'binding-mismatch', '当前确认的作品页签与请求的 tabId 不一致，未执行操作。'),
        }
      }
      const inventory = this.readInventory()
      if (inventory && !inventory.some(tab => tab.sessionId === binding.sessionId
        && tab.tabId === requestedTabId && tab.kind === this.kind)) {
        return { ok: false, failure: this.fail('stale', 'tab-closed', '请求的作品页签已不在原生右侧栏。') }
      }
      const request = this.trackedRequests.get(this.keyOf(binding.sessionId, requestedTabId))
      if (request && !sameWorkBinding(request.expectedBinding, binding)) {
        return {
          ok: false,
          failure: this.fail('stale', 'binding-mismatch', '该页签最近一次打开请求的绑定与当前绑定不一致，未执行操作。'),
        }
      }
    }
    if (verification.status === 'pending') {
      const openRequests = [...this.trackedRequests.values()].filter(request => request.sessionId === binding.sessionId
        && (!inventory || inventory.some(tab => tab.sessionId === request.sessionId
          && tab.tabId === request.tabId && tab.kind === this.kind)))
      if (openRequests.length > 0 && !openRequests.some(request => request.expectedBinding.workId === binding.workId)) {
        return {
          ok: false,
          failure: this.fail('stale', 'binding-mismatch', '当前会话打开的作品页属于另一件作品，已拒绝切换/操作。'),
        }
      }
    }
    return { ok: true, verification, observation: verification.observation }
  }

  private beginIntent(): number {
    this.intentEpoch += 1
    const cancels = [...this.intentCancels]
    for (const cancel of cancels) {
      try { cancel() } catch { /* ignore */ }
    }
    this.intentCancels.clear()
    return this.intentEpoch
  }

  private waitForMounted(sessionId: string, token: number): Promise<MountWaitOutcome> {
    return waitForMountedSession({
      service: this.service,
      sessionId,
      isCurrent: () => token === this.intentEpoch && !this.disposed,
      registerCancel: (cancel) => { this.intentCancels.add(cancel) },
      unregisterCancel: (cancel) => { this.intentCancels.delete(cancel) },
      readMounted: () => this.readMounted(),
      timeoutMs: this.sessionConfirmationTimeoutMs,
    })
  }

  private notify(): void {
    if (this.listeners.size === 0 && !this.onStateChange) return
    let snapshot: NativeWorkspaceSnapshot
    try {
      snapshot = this.getSnapshot()
    } catch {
      return
    }
    try { this.onStateChange?.(snapshot) } catch { /* ignore observer errors */ }
    for (const listener of [...this.listeners]) {
      try { listener() } catch { /* isolate subscribers */ }
    }
  }
}

export function createNativeWorkTabController(options: NativeWorkTabControllerOptions = {}): NativeWorkTabController {
  return new NativeWorkTabController(options)
}
