/**
 * Pure validation, projection and result helpers for the native workspace tab.
 * No React, DOM, storage, timers or DSH imports live here.
 */
import {
  NATIVE_WORKSPACE_API_GAPS,
  NATIVE_WORKSPACE_DEFAULT_TITLE,
  NATIVE_WORKSPACE_PARAMS_SCHEMA,
  NATIVE_WORKSPACE_SCENE_SCHEMA,
  type AbortSignalLike,
  type ControlTarget,
  type NativeWorkspaceCapabilities,
  type NativeWorkspaceCapability,
  type NativeWorkspaceCapabilitySources,
  type NativeWorkspaceFailure,
  type NativeWorkspaceFailureCode,
  type NativeWorkspaceFailureStatus,
  type NativeWorkspaceFallback,
  type NativeWorkspaceFallbackAction,
  type NativeWorkTabInfo,
  type SidebarRightOpenTab,
  type SidebarRightServiceLike,
  type WorkScene,
  type WorkSceneCapture,
  type WorkSceneLayout,
  type WorkSceneScroll,
  type WorkTabBinding,
  type WorkTabObservation,
  type WorkTabParams,
  type WorkTabVerification,
  type WorkTabVerificationReason,
  type WorkTabView,
  type WorkTabViewFailure,
  type WorkTabViewFailureReason,
} from './contract.ts'

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly code: NativeWorkspaceFailureCode; readonly message: string }

type ParamsMismatchReason = Exclude<
  WorkTabVerificationReason,
  'no-observation' | 'kind-mismatch' | 'tab-closed' | 'not-in-inventory'
>

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Session/work/scope identifiers are non-empty strings without surrounding whitespace. */
export function isNonEmptyId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value
}

export function isIntegerAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value >= minimum
}

function normalizeScope(value: unknown): { ok: true; value: string | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined }
  if (!isNonEmptyId(value)) return { ok: false }
  return { ok: true, value }
}

function freezeBinding(binding: WorkTabBinding): WorkTabBinding {
  return Object.freeze({
    sessionId: binding.sessionId,
    workId: binding.workId,
    bindingVersion: binding.bindingVersion,
    revision: binding.revision,
    ...(binding.scope === undefined ? {} : { scope: binding.scope }),
  })
}

export function validateWorkBinding(value: unknown): ValidationResult<WorkTabBinding> {
  if (!isRecord(value)) {
    return { ok: false, code: 'invalid-session', message: '作品绑定必须是对象，且包含有效的 sessionId。' }
  }
  if (!isNonEmptyId(value.sessionId)) {
    return { ok: false, code: 'invalid-session', message: '作品绑定缺少有效的 sessionId。' }
  }
  if (!isNonEmptyId(value.workId)) {
    return { ok: false, code: 'invalid-work', message: '作品绑定缺少有效的 workId。' }
  }
  if (!isIntegerAtLeast(value.bindingVersion, 1)) {
    return { ok: false, code: 'invalid-binding-version', message: 'bindingVersion 必须是大于等于 1 的整数。' }
  }
  if (!isIntegerAtLeast(value.revision, 0)) {
    return { ok: false, code: 'invalid-revision', message: 'revision 必须是大于等于 0 的整数。' }
  }
  const scope = normalizeScope(value.scope)
  if (!scope.ok) {
    return { ok: false, code: 'invalid-scope', message: 'scope 必须是非空字符串，或完全省略。' }
  }
  return {
    ok: true,
    value: freezeBinding({
      sessionId: value.sessionId,
      workId: value.workId,
      bindingVersion: value.bindingVersion,
      revision: value.revision,
      ...(scope.value === undefined ? {} : { scope: scope.value }),
    }),
  }
}

/** Returns a normalized, JSON-safe binding or `null` when the value is not one. */
export function normalizeWorkBinding(value: unknown): WorkTabBinding | null {
  const result = validateWorkBinding(value)
  return result.ok ? result.value : null
}

export function sameWorkBinding(left: WorkTabBinding, right: WorkTabBinding): boolean {
  return left.sessionId === right.sessionId
    && left.workId === right.workId
    && left.bindingVersion === right.bindingVersion
    && left.revision === right.revision
    && (left.scope ?? null) === (right.scope ?? null)
}

function sanitizeTitleHint(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return trimmed.slice(0, 120)
}

/** Builds the controlled params payload passed to `openTab`. Never include arbitrary caller fields. */
export function buildWorkTabParams(binding: WorkTabBinding, titleHint?: string): WorkTabParams {
  const title = sanitizeTitleHint(titleHint)
  return Object.freeze({
    schema: NATIVE_WORKSPACE_PARAMS_SCHEMA,
    sessionId: binding.sessionId,
    workId: binding.workId,
    bindingVersion: binding.bindingVersion,
    revision: binding.revision,
    ...(binding.scope === undefined ? {} : { scope: binding.scope }),
    ...(title === undefined ? {} : { title }),
  })
}

/** Parses navigation params strictly; anything not produced by {@link buildWorkTabParams} is a hint, not a binding. */
export function readWorkTabParams(value: unknown): WorkTabParams | null {
  if (!isRecord(value)) return null
  if (value.schema !== NATIVE_WORKSPACE_PARAMS_SCHEMA) return null
  if (!isNonEmptyId(value.sessionId) || !isNonEmptyId(value.workId)) return null
  if (!isIntegerAtLeast(value.bindingVersion, 1) || !isIntegerAtLeast(value.revision, 0)) return null
  let scope: string | undefined
  if (value.scope !== undefined) {
    if (!isNonEmptyId(value.scope)) return null
    scope = value.scope
  }
  const title = sanitizeTitleHint(value.title)
  return Object.freeze({
    schema: NATIVE_WORKSPACE_PARAMS_SCHEMA,
    sessionId: value.sessionId,
    workId: value.workId,
    bindingVersion: value.bindingVersion,
    revision: value.revision,
    ...(scope === undefined ? {} : { scope }),
    ...(title === undefined ? {} : { title }),
  })
}

export function bindingFromParams(params: WorkTabParams): WorkTabBinding {
  return freezeBinding({
    sessionId: params.sessionId,
    workId: params.workId,
    bindingVersion: params.bindingVersion,
    revision: params.revision,
    ...(params.scope === undefined ? {} : { scope: params.scope }),
  })
}

/** Compares a trusted binding with parsed tab params, returning the first mismatch reason or `null`. */
export function paramsMismatchReason(binding: WorkTabBinding, params: WorkTabParams): ParamsMismatchReason | null {
  if (params.sessionId !== binding.sessionId) return 'session-mismatch'
  if (params.workId !== binding.workId) return 'work-mismatch'
  if (params.bindingVersion !== binding.bindingVersion) return 'binding-version-mismatch'
  if (params.revision !== binding.revision) return 'revision-mismatch'
  if ((params.scope ?? null) !== (binding.scope ?? null)) return 'scope-mismatch'
  return null
}

export function validateControlTarget(value: unknown): ValidationResult<ControlTarget> {
  if (!isRecord(value)) {
    return { ok: false, code: 'invalid-control-session', message: '总控目标必须是对象，且显式给出 sessionId；不猜测最近会话。' }
  }
  if (!isNonEmptyId(value.sessionId)) {
    return { ok: false, code: 'invalid-control-session', message: '总控目标缺少有效的 sessionId；不猜测最近会话。' }
  }
  if (value.bindingVersion !== undefined && !isIntegerAtLeast(value.bindingVersion, 1)) {
    return { ok: false, code: 'invalid-control-binding-version', message: '总控 bindingVersion 必须是大于等于 1 的整数，或完全省略。' }
  }
  if (value.scope !== undefined && !isNonEmptyId(value.scope)) {
    return { ok: false, code: 'invalid-scope', message: '总控 scope 必须是非空字符串，或完全省略。' }
  }
  return {
    ok: true,
    value: Object.freeze({
      sessionId: value.sessionId,
      ...(value.scope === undefined ? {} : { scope: value.scope }),
      ...(value.bindingVersion === undefined ? {} : { bindingVersion: value.bindingVersion }),
    }),
  }
}

export interface NormalizedSceneCapture {
  readonly sourcePage?: string | null
  readonly selectionDraftKey?: string | null
  readonly scroll?: WorkSceneScroll | null
  readonly focus?: string | null
  readonly layout?: {
    readonly expanded?: boolean
    readonly fullscreen?: boolean
    readonly paneId?: string | null
    readonly tabId?: string | null
  }
}

function readOptionalStringField(
  record: Record<string, unknown>,
  key: 'sourcePage' | 'selectionDraftKey' | 'focus',
): { ok: true; present: boolean; value: string | null } | { ok: false } {
  const value = record[key]
  if (value === undefined) return { ok: true, present: false, value: null }
  if (value === null) return { ok: true, present: true, value: null }
  if (typeof value !== 'string') return { ok: false }
  return { ok: true, present: true, value }
}

/** Validates the caller-owned scene hints; only JSON-safe primitives are accepted. */
export function normalizeSceneCapture(value: unknown): ValidationResult<NormalizedSceneCapture> {
  if (value === undefined || value === null) return { ok: true, value: {} }
  if (!isRecord(value)) return { ok: false, code: 'invalid-scene', message: '现场快照必须是对象。' }

  const sourcePage = readOptionalStringField(value, 'sourcePage')
  const selectionDraftKey = readOptionalStringField(value, 'selectionDraftKey')
  const focus = readOptionalStringField(value, 'focus')
  if (!sourcePage.ok) return { ok: false, code: 'invalid-scene', message: 'sourcePage 必须是字符串或 null。' }
  if (!selectionDraftKey.ok) return { ok: false, code: 'invalid-scene', message: 'selectionDraftKey 必须是字符串或 null。' }
  if (!focus.ok) return { ok: false, code: 'invalid-scene', message: 'focus 必须是字符串或 null。' }

  let scroll: WorkSceneScroll | null | undefined
  if (value.scroll !== undefined) {
    if (value.scroll === null) scroll = null
    else if (isRecord(value.scroll) && typeof value.scroll.x === 'number' && Number.isFinite(value.scroll.x)
      && typeof value.scroll.y === 'number' && Number.isFinite(value.scroll.y)) {
      scroll = Object.freeze({ x: value.scroll.x, y: value.scroll.y })
    } else {
      return { ok: false, code: 'invalid-scene', message: 'scroll 必须是 { x, y } 有限数字或 null。' }
    }
  }

  let layout: NormalizedSceneCapture['layout']
  if (value.layout !== undefined) {
    if (!isRecord(value.layout)) return { ok: false, code: 'invalid-scene', message: 'layout 必须是对象。' }
    const input = value.layout
    if (input.expanded !== undefined && typeof input.expanded !== 'boolean') {
      return { ok: false, code: 'invalid-scene', message: 'layout.expanded 必须是布尔值。' }
    }
    if (input.fullscreen !== undefined && typeof input.fullscreen !== 'boolean') {
      return { ok: false, code: 'invalid-scene', message: 'layout.fullscreen 必须是布尔值。' }
    }
    if (input.paneId !== undefined && input.paneId !== null && typeof input.paneId !== 'string') {
      return { ok: false, code: 'invalid-scene', message: 'layout.paneId 必须是字符串或 null。' }
    }
    if (input.tabId !== undefined && input.tabId !== null && typeof input.tabId !== 'string') {
      return { ok: false, code: 'invalid-scene', message: 'layout.tabId 必须是字符串或 null。' }
    }
    layout = {
      ...(input.expanded === undefined ? {} : { expanded: input.expanded }),
      ...(input.fullscreen === undefined ? {} : { fullscreen: input.fullscreen }),
      ...(input.paneId === undefined ? {} : { paneId: input.paneId as string | null }),
      ...(input.tabId === undefined ? {} : { tabId: input.tabId as string | null }),
    }
  }

  return {
    ok: true,
    value: {
      ...(sourcePage.present ? { sourcePage: sourcePage.value } : {}),
      ...(selectionDraftKey.present ? { selectionDraftKey: selectionDraftKey.value } : {}),
      ...(scroll === undefined ? {} : { scroll }),
      ...(focus.present ? { focus: focus.value } : {}),
      ...(layout === undefined ? {} : { layout }),
    },
  }
}

/** Builds an immutable scene. Defaults come from live tab info when available, otherwise from the native service. */
export function createWorkScene(
  binding: WorkTabBinding,
  control: ControlTarget,
  capture: NormalizedSceneCapture,
  defaults: WorkSceneLayout,
  now: number,
): WorkScene {
  const layout: WorkSceneLayout = Object.freeze({
    expanded: capture.layout?.expanded ?? defaults.expanded,
    fullscreen: capture.layout?.fullscreen ?? defaults.fullscreen,
    paneId: capture.layout?.paneId !== undefined ? capture.layout.paneId : defaults.paneId,
    tabId: capture.layout?.tabId !== undefined ? capture.layout.tabId : defaults.tabId,
  })
  return Object.freeze({
    schema: NATIVE_WORKSPACE_SCENE_SCHEMA,
    savedAt: now,
    binding: freezeBinding(binding),
    control: Object.freeze({
      sessionId: control.sessionId,
      ...(control.scope === undefined ? {} : { scope: control.scope }),
      ...(control.bindingVersion === undefined ? {} : { bindingVersion: control.bindingVersion }),
    }),
    sourcePage: capture.sourcePage ?? null,
    selectionDraftKey: capture.selectionDraftKey ?? null,
    scroll: capture.scroll === undefined || capture.scroll === null ? null : Object.freeze({ x: capture.scroll.x, y: capture.scroll.y }),
    focus: capture.focus ?? null,
    layout,
  })
}

export interface ParsedTabObservation {
  readonly observation: WorkTabObservation
  readonly signal: AbortSignalLike | null
}

function readSignal(value: unknown): AbortSignalLike | null {
  if (typeof value !== 'object' || value === null) return null
  try {
    return typeof (value as { aborted?: unknown }).aborted === 'boolean' ? value as AbortSignalLike : null
  } catch {
    return null
  }
}

/** Parses the official `tabInfo` hook value. Returns `null` for shapes outside our public contract. */
export function parseTabObservation(
  sessionId: string,
  info: unknown,
  now: number = 0,
): ParsedTabObservation | null {
  if (!isNonEmptyId(sessionId) || !isRecord(info)) return null
  const sidebar = info.sidebar
  const panel = info.panel
  const tab = info.tab
  if (!isRecord(sidebar) || typeof sidebar.expanded !== 'boolean' || typeof sidebar.fullscreen !== 'boolean') return null
  if (!isRecord(panel) || !isNonEmptyId(panel.id) || typeof panel.isFloating !== 'boolean') return null
  if (!isRecord(tab) || !isNonEmptyId(tab.id) || !isNonEmptyId(tab.kind) || typeof tab.contentId !== 'string') return null
  if (typeof tab.visible !== 'boolean') return null
  const navigation = tab.navigation
  if (!isRecord(navigation) || typeof navigation.address !== 'string' || !isIntegerAtLeast(navigation.revision, 0)) return null
  const params = readWorkTabParams(navigation.params)
  if (!params) return null
  const signal = readSignal(tab.signal)
  const observation: WorkTabObservation = Object.freeze({
    sessionId,
    tabId: tab.id,
    paneId: panel.id,
    isFloating: panel.isFloating,
    kind: tab.kind,
    contentId: tab.contentId,
    visible: tab.visible,
    expanded: sidebar.expanded,
    fullscreen: sidebar.fullscreen,
    alive: signal === null || signal.aborted !== true,
    address: navigation.address,
    navigationRevision: navigation.revision,
    params,
    observedAt: now,
  })
  return { observation, signal }
}

export function readWorkTabView(
  sessionId: string,
  info: unknown,
  kind: string,
): WorkTabView | WorkTabViewFailure {
  const parsed = parseTabObservation(sessionId, info)
  if (!parsed) {
    return { ok: false, reason: 'invalid-binding', message: '作品页签缺少有效的受控定位参数，已降级为空态。' }
  }
  const observation = parsed.observation
  if (observation.kind !== kind) {
    return { ok: false, reason: 'wrong-kind', message: '页签类型与作品页签不一致，已降级为空态。' }
  }
  if (observation.params.sessionId !== sessionId) {
    return { ok: false, reason: 'session-mismatch', message: '页签的会话与定位参数不一致，已拒绝显示该作品。' }
  }
  const binding = bindingFromParams(observation.params)
  return {
    ok: true,
    params: observation.params,
    binding,
    title: observation.params.title ?? NATIVE_WORKSPACE_DEFAULT_TITLE,
    visible: observation.visible,
    paneId: observation.paneId,
    isFloating: observation.isFloating,
  }
}

export interface EvaluateTabVerificationInput {
  readonly binding: WorkTabBinding
  readonly kind: string
  readonly observation?: WorkTabObservation | null
  readonly signal?: AbortSignalLike | null
  readonly inventory?: readonly SidebarRightOpenTab[] | null
}

/** Pure verification of a live tab read-back against a trusted binding. */
export function evaluateTabVerification(input: EvaluateTabVerificationInput): WorkTabVerification {
  const { binding, kind, observation } = input
  if (!observation) {
    return {
      status: 'pending',
      verified: false,
      reason: 'no-observation',
      sessionId: binding.sessionId,
      tabId: null,
      visible: false,
      navigationRevision: null,
      observation: null,
    }
  }
  const base = {
    sessionId: binding.sessionId,
    tabId: observation.tabId,
    visible: observation.visible,
    navigationRevision: observation.navigationRevision,
    observation,
  }
  const fail = (status: 'stale' | 'closed', reason: WorkTabVerificationReason): WorkTabVerification => ({
    status,
    verified: false,
    reason,
    ...base,
  })
  if (observation.sessionId !== binding.sessionId) return fail('stale', 'session-mismatch')
  if (observation.kind !== kind) return fail('stale', 'kind-mismatch')
  const mismatch = paramsMismatchReason(binding, observation.params)
  if (mismatch) return fail('stale', mismatch)
  if (observation.alive !== true || input.signal?.aborted === true) {
    return fail('closed', 'tab-closed')
  }
  if (input.inventory !== undefined && input.inventory !== null) {
    const present = input.inventory.some(tab => tab.sessionId === observation.sessionId
      && tab.tabId === observation.tabId && tab.kind === observation.kind)
    if (!present) return fail('closed', 'not-in-inventory')
  }
  return { status: 'confirmed', verified: true, reason: null, ...base }
}

/**
 * Capability probe over the public surfaces only. `missing` is ordered from the
 * outermost requirement (sidebar service) to layout and session navigation.
 */
export function inspectNativeWorkspaceCapabilities(sources: NativeWorkspaceCapabilitySources): NativeWorkspaceCapabilities {
  const service = sources.service ?? null
  const has = (value: unknown): value is (...args: never[]) => unknown => typeof value === 'function'
  const sidebarRight = service !== null && typeof service === 'object'
  const openTab = sidebarRight && has(service?.openTab)
  const openTabsInventory = sidebarRight && has(service?.openTabs?.getSnapshot)
  const mounted = sidebarRight && has(service?.mounted?.getSnapshot)
  const mountedSubscription = mounted && has(service?.mounted?.subscribe)
  const tabRegistration = sources.tabTypeRegistered === true && sources.tabBodyRegistered === true
  const expansion = sidebarRight && mounted && has(service?.isExpanded) && has(service?.toggleExpanded)
  const fullscreen = sidebarRight && mounted
    && has(service?.isFullscreen) && has(service?.enterFullscreen) && has(service?.exitFullscreen)
  let sessionNavigation = false
  const navigation = sources.navigation ?? null
  if (navigation && has(navigation.openSession)) {
    try {
      sessionNavigation = typeof navigation.isAvailable === 'function' ? navigation.isAvailable.call(navigation) === true : true
    } catch {
      sessionNavigation = false
    }
  }
  const missing: NativeWorkspaceCapability[] = []
  if (!sidebarRight) missing.push('sidebar-right')
  if (!openTab) missing.push('open-tab')
  if (!openTabsInventory) missing.push('open-tabs-inventory')
  if (!mounted) missing.push('mounted')
  else if (!mountedSubscription) missing.push('mounted-subscription')
  if (!tabRegistration) missing.push('tab-registration')
  if (!expansion) missing.push('expansion')
  if (!fullscreen) missing.push('fullscreen')
  if (!sessionNavigation) missing.push('session-navigation')
  return Object.freeze({
    sidebarRight,
    openTab,
    openTabsInventory,
    mounted,
    mountedSubscription,
    tabRegistration,
    expansion,
    fullscreen,
    sessionNavigation,
    canOpen: sidebarRight && openTab && mounted && tabRegistration,
    canExpand: expansion,
    missing: Object.freeze(missing),
  })
}

export interface ClassifiedTabOpen {
  readonly disposition: 'opened' | 'reused'
  readonly tabId: string | null
}

/** Classifies one `openTab` call by diffing session+kind inventory before and after. */
export function classifyTabOpen(
  before: readonly SidebarRightOpenTab[],
  after: readonly SidebarRightOpenTab[],
  preferredTabId?: string | null,
): ClassifiedTabOpen {
  const beforeIds = new Set(before.map(tab => tab.tabId))
  const newTabs = after.filter(tab => !beforeIds.has(tab.tabId))
  if (newTabs.length > 0) return { disposition: 'opened', tabId: newTabs[0]!.tabId }
  if (preferredTabId && after.some(tab => tab.tabId === preferredTabId)) {
    return { disposition: 'reused', tabId: preferredTabId }
  }
  if (after.length > 0) return { disposition: 'reused', tabId: after[0]!.tabId }
  return { disposition: 'opened', tabId: null }
}

/** Default degradation. Never claims the artwork is visible in a sidebar when an API is missing. */
export function fallbackForFailure(
  status: NativeWorkspaceFailureStatus,
  code: NativeWorkspaceFailureCode,
  capability: NativeWorkspaceCapability | null,
): NativeWorkspaceFallback {
  let kind: NativeWorkspaceFallback['kind'] = 'keep-current'
  let actions: NativeWorkspaceFallbackAction[] = ['keep-current-view']
  let message = '已保持当前视图，未改动作品或右侧栏。'
  if (code === 'missing-expansion' || capability === 'expansion') {
    kind = 'manual'
    actions = ['use-native-sidebar-controls', 'keep-current-view']
    message = '当前界面不支持程序化收起/展开，请使用右侧栏原生控件。'
  } else if (code === 'missing-session-navigation' || capability === 'session-navigation') {
    kind = 'manual'
    actions = ['keep-current-view']
    message = '当前界面不能确认原生会话切换；未离开当前会话，不会宣称同屏。'
  } else if (code === 'no-return-scene') {
    kind = 'original-session'
    actions = ['open-original-session', 'open-work-from-history']
    message = '没有可返回的本作现场；可从历史重新打开原作品和原会话。'
  } else if (status === 'unsupported') {
    kind = 'manual'
    actions = ['keep-current-view', 'open-original-session']
    message = '原生作品页签暂不可用，已保持当前视图；可继续在当前页查看，或从历史打开原会话。'
  } else if (status === 'failed') {
    message = '原生操作未确认成功，已保持当前视图；可重试或使用原生侧栏控件。'
  } else if (status === 'stale') {
    message = '作品绑定或页签已变化，已停止本次操作并保持当前视图。'
  }
  return Object.freeze({ kind, actions: Object.freeze(actions), message })
}

export function createFailure(
  status: NativeWorkspaceFailureStatus,
  code: NativeWorkspaceFailureCode,
  message: string,
  capability: NativeWorkspaceCapability | null = null,
): NativeWorkspaceFailure {
  return Object.freeze({
    ok: false,
    status,
    code,
    message,
    capability,
    fallback: fallbackForFailure(status, code, capability),
  })
}

// Keep the API-gap list reachable from the adapter's pure entry as documentation for renderers.
export const NATIVE_WORKSPACE_GAPS = NATIVE_WORKSPACE_API_GAPS
