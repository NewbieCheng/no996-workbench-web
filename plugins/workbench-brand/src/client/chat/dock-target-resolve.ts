/**
 * P2-08 target resolution: 06 binding slots, verified business/member targets,
 * the native ordinary branch, follow/pin re-reads and target-scoped cache keys.
 * Pure logic: the Host stays the source of truth and nothing here creates,
 * sends, or guesses a recipient from the native session list.
 */
import type {
  DockBindingSlot, DockBusinessUse, DockCacheKeys, DockEntryRequest, DockPermissionCheck, DockPermissionVerdict,
  DockPinDecision, DockPinInvalidationReason, DockPinNotice, DockPinSnapshot, DockResolvedTarget, DockScope,
  DockSessionBinding, DockSessionVerification, DockSourceReader, DockTargetDecision, DockTargetKeyInput, DockTargetSources,
} from './dock-target-types.ts'

function nonEmpty(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizePermission(check: DockPermissionCheck, binding: DockSessionBinding): DockPermissionVerdict {
  try {
    const raw = typeof check === 'function' ? check(binding) : check
    if (typeof raw === 'boolean') return raw ? { allowed: true } : { allowed: false, reason: 'permission-denied' }
    if (raw !== null && typeof raw === 'object' && typeof raw.allowed === 'boolean') {
      return raw.allowed ? { allowed: true } : { allowed: false, reason: nonEmpty(raw.reason) ?? 'permission-denied' }
    }
    return { allowed: false, reason: 'permission-unknown' }
  } catch {
    return { allowed: false, reason: 'permission-check-failed' }
  }
}

const VERIFICATION_BLOCK_REASON: Record<DockSessionVerification, string> = {
  verified: 'verified', pending: 'binding-pending', missing: 'session-missing', archived: 'session-archived',
  denied: 'session-denied', offline: 'session-offline', unknown: 'binding-unknown',
}

const PIN_INVALIDATION_BY_VERIFICATION: Record<DockSessionVerification, DockPinInvalidationReason> = {
  verified: 'binding-missing', pending: 'binding-pending', missing: 'session-missing', archived: 'session-archived',
  denied: 'permission-revoked', offline: 'session-offline', unknown: 'binding-unknown',
}

function blocked(reason: string, binding?: DockSessionBinding): Extract<DockTargetDecision, { kind: 'blocked' }> {
  return binding === undefined
    ? { kind: 'blocked', reason, fallback: 'none' }
    : { kind: 'blocked', reason, fallback: 'none', binding }
}

// ---------------------------------------------------------------------------
// 06 binding slots
// ---------------------------------------------------------------------------

/** Canonical key for one active-binding slot (space + use + project/page/document). */
export function dockSlotKey(spaceId: string, slot: DockBindingSlot): string {
  const lead = slot.use === 'space-lead'
  const parts = [slot.use, lead ? null : nonEmpty(slot.projectId), lead ? null : nonEmpty(slot.pageId), lead ? null : nonEmpty(slot.documentId)]
  return `${nonEmpty(spaceId) ?? ''}::v1:${JSON.stringify(parts)}`
}

/** Derive the 06 slot a business entry owns from its displayed scope. */
export function slotForBusinessScope(use: DockBusinessUse, scope: DockScope): DockBindingSlot {
  if (use === 'space-lead') return { use, projectId: null, pageId: null, documentId: null }
  if (use === 'project-lead') return { use, projectId: nonEmpty(scope.projectId), pageId: null, documentId: null }
  return { use, projectId: nonEmpty(scope.projectId), pageId: nonEmpty(scope.pageId), documentId: nonEmpty(scope.documentId) }
}

function bindingSlot(binding: DockSessionBinding): DockBindingSlot {
  return { use: binding.use, projectId: nonEmpty(binding.projectId), pageId: nonEmpty(binding.pageId), documentId: nonEmpty(binding.documentId) }
}

function slotEquals(a: DockBindingSlot, b: DockBindingSlot): boolean {
  if (a.use !== b.use) return false
  if (a.use === 'space-lead') return true
  return nonEmpty(a.projectId) === nonEmpty(b.projectId) && nonEmpty(a.pageId) === nonEmpty(b.pageId)
    && nonEmpty(a.documentId) === nonEmpty(b.documentId)
}

function pickSlotBinding(
  bindings: readonly DockSessionBinding[], spaceId: string, slot: DockBindingSlot,
): { readonly binding?: DockSessionBinding; readonly ambiguous?: boolean } {
  const matches = bindings.filter(candidate => nonEmpty(candidate.spaceId) === spaceId && slotEquals(bindingSlot(candidate), slot))
  if (matches.length === 0) return {}
  if (matches.length === 1) return { binding: matches[0] }
  const active = matches.filter(candidate => candidate.active === true)
  return active.length === 1 ? { binding: active[0] } : { ambiguous: true }
}

function usableTarget(
  binding: DockSessionBinding, spaceId: string, sources: DockTargetSources, labelOverride?: string,
): DockTargetDecision {
  if (nonEmpty(binding.spaceId) !== spaceId) return blocked('space-mismatch', binding)
  const knownVerification = Object.prototype.hasOwnProperty.call(VERIFICATION_BLOCK_REASON, binding.verification)
  if (binding.verification !== 'verified') return blocked(knownVerification ? VERIFICATION_BLOCK_REASON[binding.verification] : 'binding-unknown', binding)
  if (binding.status !== 'active') return blocked('binding-inactive', binding)
  const sessionId = nonEmpty(binding.sessionId)
  if (sessionId === null) return blocked('session-id-missing', binding)
  const permission = normalizePermission(sources.permission, binding)
  if (!permission.allowed) return blocked(nonEmpty(permission.reason) ?? 'permission-denied', binding)
  const label = nonEmpty(labelOverride) ?? nonEmpty(binding.label) ?? undefined
  const shared = {
    sessionId, spaceId, projectId: nonEmpty(binding.projectId), pageId: nonEmpty(binding.pageId),
    documentId: nonEmpty(binding.documentId), bindingVersion: binding.bindingVersion,
    ...(label === undefined ? {} : { label }),
  }
  if (binding.use === 'member') {
    const memberId = nonEmpty(binding.memberId)
    if (memberId === null) return blocked('member-id-missing', binding)
    return { kind: 'target', binding, fallback: 'none', target: { kind: 'member', memberId, use: 'member', ...shared } }
  }
  return { kind: 'target', binding, fallback: 'none', target: { kind: 'session', use: binding.use, ...shared } }
}

function resolveOrdinary(
  spaceId: string, request: Extract<DockEntryRequest, { kind: 'ordinary' }>, sources: DockTargetSources,
): DockTargetDecision {
  const make = (sessionId: string | null, source: 'explicit' | 'native-main-view' | 'native-first' | 'native-none'): DockTargetDecision => ({
    kind: 'ordinary', fallback: 'native-ordinary', target: { kind: 'ordinary', sessionId, spaceId, source },
  })
  const explicit = nonEmpty(request.explicitSessionId)
  if (explicit !== null) return make(explicit, 'explicit')
  const main = nonEmpty(sources.nativeMainSessionId)
  if (main !== null) return make(main, 'native-main-view')
  const first = (sources.nativeSessionIds ?? []).map(id => nonEmpty(id)).find((id): id is string => id !== null) ?? null
  return first !== null ? make(first, 'native-first') : make(null, 'native-none')
}

function resolveMember(
  spaceId: string, request: Extract<DockEntryRequest, { kind: 'member' }>, sources: DockTargetSources,
): DockTargetDecision {
  const memberId = nonEmpty(request.memberId)
  if (memberId === null) return blocked('member-id-missing')
  const explicitSessionId = nonEmpty(request.sessionId)
  const inSpace = sources.bindings.filter(candidate =>
    candidate.use === 'member' && nonEmpty(candidate.spaceId) === spaceId && nonEmpty(candidate.memberId) === memberId)
  if (inSpace.length === 0) return blocked('member-unbound')
  const withSession = explicitSessionId === null
    ? inSpace
    : inSpace.filter(candidate => nonEmpty(candidate.sessionId) === explicitSessionId)
  if (withSession.length === 0) return blocked('member-target-mismatch')
  const projectId = nonEmpty(request.scope.projectId)
  const scoped = projectId === null ? withSession : withSession.filter(candidate => nonEmpty(candidate.projectId) === projectId)
  const candidates = scoped.length > 0 ? scoped : withSession
  const distinct = new Map<string, DockSessionBinding>()
  for (const candidate of candidates) {
    const id = nonEmpty(candidate.sessionId)
    if (id !== null && !distinct.has(id)) distinct.set(id, candidate)
  }
  if (distinct.size === 0) return blocked('member-unbound')
  if (distinct.size > 1) return blocked('member-ambiguous')
  const [binding] = [...distinct.values()]
  return usableTarget(binding, spaceId, sources, request.label)
}

function resolveBusiness(
  spaceId: string, request: Extract<DockEntryRequest, { kind: 'business' }>, sources: DockTargetSources,
): DockTargetDecision {
  const slot = slotForBusinessScope(request.use, request.scope)
  if (request.use === 'project-lead' && slot.projectId === null) return blocked('scope-project-missing')
  if (request.use === 'page-run' && (slot.projectId === null || slot.pageId === null)) return blocked('scope-page-missing')
  const picked = pickSlotBinding(sources.bindings, spaceId, slot)
  if (picked.ambiguous === true) return blocked('binding-ambiguous')
  if (picked.binding === undefined) {
    return { kind: 'choose-or-create', reason: 'binding-missing', options: ['choose', 'create'], fallback: 'none', slot }
  }
  return usableTarget(picked.binding, spaceId, sources, request.label)
}

/**
 * Resolve a dock target from a fresh 06 binding snapshot.
 * - business entry: verified binding -> explicit target; no binding -> choose-or-create;
 *   anything unusable -> blocked. Never falls back to ordinary chats or the first session.
 * - member entry: only the explicitly named member's verified binding is used.
 * - ordinary entry: native ordinary conversation behavior is preserved untouched.
 */
export function resolveBusinessDockTarget(request: DockEntryRequest, sources: DockTargetSources): DockTargetDecision {
  if (request === null || typeof request !== 'object') return blocked('entry-invalid')
  const spaceId = nonEmpty(request.scope.spaceId)
  if (spaceId === null) return blocked('scope-space-missing')
  if (request.kind === 'ordinary') return resolveOrdinary(spaceId, request, sources)
  if (request.kind === 'member') return resolveMember(spaceId, request, sources)
  if (request.kind !== 'business') return blocked('entry-invalid')
  if (!['space-lead', 'project-lead', 'page-run'].includes(request.use)) return blocked('use-invalid')
  return resolveBusiness(spaceId, request, sources)
}

/** Follow mode: always re-read bindings and permission first, then resolve an explicit target. */
export async function followDockTarget(request: DockEntryRequest, readFresh: DockSourceReader): Promise<DockTargetDecision> {
  const spaceId = nonEmpty(request.scope.spaceId)
  if (spaceId === null) return blocked('scope-space-missing')
  let sources: DockTargetSources
  try {
    sources = await readFresh(spaceId)
  } catch {
    return blocked('source-unavailable')
  }
  return resolveBusinessDockTarget(request, sources)
}

// ---------------------------------------------------------------------------
// Pin / follow mode
// ---------------------------------------------------------------------------

/** Freeze the original project/document/version/identity of a resolved target. */
export function createPinSnapshot(target: DockResolvedTarget, documentVersion?: string | null): DockPinSnapshot | null {
  if (target.kind !== 'session' && target.kind !== 'member') return null
  return {
    spaceId: target.spaceId, projectId: target.projectId, pageId: target.pageId, documentId: target.documentId,
    documentVersion: nonEmpty(documentVersion), targetKind: target.kind, sessionId: target.sessionId,
    memberId: target.kind === 'member' ? target.memberId : null, use: target.use,
    bindingVersion: target.bindingVersion, ...(target.label === undefined ? {} : { label: target.label }),
  }
}

/**
 * Pin mode: re-read the pinned session's binding and permission, and either return the
 * ORIGINAL target (explicitly, with drift notices) or invalidate it without keeping any
 * old chat body. When the page has moved to another draft, the pinned target is still A:
 * the result never silently swaps to the current page's session.
 */
export async function pinDockTarget(
  pin: DockPinSnapshot, scope: DockScope, readFresh: DockSourceReader,
): Promise<DockPinDecision> {
  const invalid = (reason: DockPinInvalidationReason): DockPinDecision => ({
    kind: 'invalidated', mode: 'pin', reason, retainBody: false, target: null, pin,
  })
  const currentSpace = nonEmpty(scope.spaceId)
  if (currentSpace === null || currentSpace !== nonEmpty(pin.spaceId)) return invalid('space-changed')
  const pinnedSession = nonEmpty(pin.sessionId)
  if (pinnedSession === null) return invalid('binding-missing')
  let sources: DockTargetSources
  try {
    sources = await readFresh(currentSpace)
  } catch {
    return invalid('source-unavailable')
  }
  const binding = sources.bindings.find(candidate =>
    nonEmpty(candidate.spaceId) === currentSpace && nonEmpty(candidate.sessionId) === pinnedSession)
  if (binding === undefined) return invalid('binding-missing')
  if (binding.use !== pin.use) return invalid('target-mismatch')
  if (nonEmpty(binding.projectId) !== pin.projectId || nonEmpty(binding.pageId) !== pin.pageId
    || nonEmpty(binding.documentId) !== pin.documentId) return invalid('target-mismatch')
  if (pin.targetKind === 'member' && nonEmpty(binding.memberId) !== pin.memberId) return invalid('target-mismatch')
  if (binding.verification !== 'verified') {
    return invalid(Object.prototype.hasOwnProperty.call(PIN_INVALIDATION_BY_VERIFICATION, binding.verification)
      ? PIN_INVALIDATION_BY_VERIFICATION[binding.verification] : 'binding-unknown')
  }
  if (binding.status !== 'active') return invalid('binding-inactive')
  if (!normalizePermission(sources.permission, binding).allowed) return invalid('permission-revoked')

  const notices: DockPinNotice[] = []
  if (nonEmpty(scope.projectId) !== pin.projectId) notices.push('pinned-other-project')
  if (nonEmpty(scope.pageId) !== pin.pageId) notices.push('pinned-other-page')
  if (nonEmpty(scope.documentId) !== pin.documentId) notices.push('pinned-other-document')
  if (pin.documentVersion !== null && nonEmpty(scope.documentVersion) !== pin.documentVersion) notices.push('pinned-version-changed')
  if (pin.bindingVersion !== null && binding.bindingVersion !== pin.bindingVersion) notices.push('binding-version-changed')
  const matchesCurrentScope = !notices.some(notice => notice !== 'binding-version-changed')
  const shared = {
    sessionId: pinnedSession, spaceId: pin.spaceId, projectId: pin.projectId, pageId: pin.pageId,
    documentId: pin.documentId, bindingVersion: binding.bindingVersion,
    ...(pin.label === undefined ? {} : { label: pin.label }),
  }
  const target: DockResolvedTarget = pin.targetKind === 'member' && pin.memberId !== null
    ? { kind: 'member', memberId: pin.memberId, use: 'member', ...shared }
    : { kind: 'session', use: pin.use, ...shared }
  return {
    kind: 'target', mode: 'pin', target, pin, explicit: true, matchesCurrentScope,
    requiresExplicitAck: !matchesCurrentScope, notices,
  }
}

// ---------------------------------------------------------------------------
// Cache keys: bridge, knowledge selection and run persistence stay target-scoped
// ---------------------------------------------------------------------------

let undeterminedSequence = 0

/**
 * Stable cache key covering space, project, page, document, target type and the
 * session/member identity. An undetermined target (or one missing its required
 * identity) gets a unique key on every call so caches can never be shared.
 */
export function makeTargetKey(input: DockTargetKeyInput): string {
  const scope = [nonEmpty(input.spaceId), nonEmpty(input.projectId), nonEmpty(input.pageId), nonEmpty(input.documentId)]
  const sessionId = nonEmpty(input.sessionId) ?? nonEmpty(input.childSessionId)
  const memberId = nonEmpty(input.memberId)
  const kind: 'session' | 'member' | 'ordinary' | 'undetermined' =
    input.targetKind === 'session' || input.targetKind === 'member' || input.targetKind === 'ordinary'
      ? input.targetKind
      : memberId !== null ? 'member' : sessionId !== null ? 'session' : 'undetermined'
  const identityOk = kind === 'member' ? memberId !== null : kind === 'session' || kind === 'ordinary' ? sessionId !== null : false
  if (kind === 'undetermined' || !identityOk) {
    undeterminedSequence += 1
    return `dock:undetermined:${JSON.stringify(scope)}#${undeterminedSequence}`
  }
  const keyMember = kind === 'member' ? memberId : null
  const keyParent = kind === 'session' ? nonEmpty(input.parentSessionId) : null
  return `dock:v1:${JSON.stringify([kind, ...scope, sessionId, keyMember, keyParent])}`
}

/** Keys for the studio bridge registry, knowledge selection cache and run persistence closure. */
export function makeScopedCacheKeys(input: DockTargetKeyInput): DockCacheKeys {
  const targetKey = makeTargetKey(input)
  return {
    targetKey,
    bridgeKey: `studio-bridge::${targetKey}`,
    knowledgeKey: `studio-knowledge::${targetKey}`,
    persistKey: `studio-run::${targetKey}`,
  }
}

/** Canonical identity of a displayed scope, used to decide whether a switch happened. */
export function dockScopeKey(scope: DockScope): string {
  return JSON.stringify([nonEmpty(scope.spaceId), nonEmpty(scope.projectId), nonEmpty(scope.pageId), nonEmpty(scope.documentId)])
}
