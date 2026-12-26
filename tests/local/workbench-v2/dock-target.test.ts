import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DockEpoch,
  DockIntentController,
  createPinSnapshot,
  dockSlotKey,
  followDockTarget,
  makeScopedCacheKeys,
  makeTargetKey,
  pinDockTarget,
  resolveBusinessDockTarget,
  slotForBusinessScope,
  type DockCreateIntent,
  type DockCreateResult,
  type DockEntryRequest,
  type DockOpenMeta,
  type DockOpenTarget,
  type DockPermissionCheck,
  type DockScope,
  type DockSessionBinding,
  type DockTargetDecision,
  type DockTargetSources,
} from '../../../plugins/workbench-brand/src/client/chat/dock-target.ts'

const SPACE = 'space-青杯'
const OTHER_SPACE = 'space-别处'
const PROJECT = 'prj-青杯'
const PAGE = 'wechat-article'
const DOC_A = 'doc-首发稿'
const DOC_B = 'doc-续稿'

const scopeA: DockScope = { spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_A, documentVersion: 'v1' }
const scopeB: DockScope = { ...scopeA, documentId: DOC_B }
const requestA: DockEntryRequest = { kind: 'business', use: 'page-run', scope: scopeA }
const requestB: DockEntryRequest = { kind: 'business', use: 'page-run', scope: scopeB }

type BindingInput = Partial<DockSessionBinding> & Pick<DockSessionBinding, 'sessionId' | 'use'>

function binding(overrides: BindingInput): DockSessionBinding {
  return {
    spaceId: SPACE, projectId: null, pageId: null, documentId: null, bindingVersion: 1,
    verification: 'verified', status: 'active', ...overrides,
  }
}

const allowAll: DockPermissionCheck = () => true

function sources(bindings: DockSessionBinding[], extra: Partial<DockTargetSources> = {}): DockTargetSources {
  return { bindings, permission: allowAll, ...extra }
}

function blockedReason(decision: DockTargetDecision): string | undefined {
  return decision.kind === 'blocked' ? decision.reason : undefined
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => { resolve = res })
  return { promise, resolve }
}

const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve))

function makeHarness(options: { bindings?: readonly DockSessionBinding[]; scope?: DockScope } = {}) {
  const epoch = new DockEpoch()
  epoch.openDock()
  epoch.switchTo(options.scope ?? scopeA)
  const bindings = options.bindings ?? []
  const created: DockCreateIntent[] = []
  const opened: Array<{ target: DockOpenTarget; meta: DockOpenMeta }> = []
  const pending: Array<ReturnType<typeof deferred<DockCreateResult>>> = []
  const controller = new DockIntentController({
    epoch,
    resolve: request => followDockTarget(request, async () => ({ bindings, permission: allowAll })),
    openTarget: (target, meta) => { opened.push({ target, meta }) },
    createSession: (intent) => {
      created.push(intent)
      const d = deferred<DockCreateResult>()
      pending.push(d)
      return d.promise
    },
  })
  return { epoch, controller, created, opened, pending }
}

// ---------------------------------------------------------------------------
// resolveBusinessDockTarget
// ---------------------------------------------------------------------------

test('business entry with no verified binding returns choose-or-create and never falls back to ordinary, lead or first session', () => {
  const bindings = [
    binding({ sessionId: 'ses-ordinary', use: 'ordinary' }),
    binding({ sessionId: 'ses-lead', use: 'space-lead' }),
    binding({ sessionId: 'ses-doc-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A }),
  ]
  const fresh = sources(bindings, { nativeMainSessionId: 'ses-ordinary', nativeSessionIds: ['ses-ordinary', 'ses-lead'] })
  // Draft B has no page-run binding: never reuse draft A's session, the ordinary chat or the lead.
  const decision = resolveBusinessDockTarget(requestB, fresh)
  assert.equal(decision.kind, 'choose-or-create')
  if (decision.kind !== 'choose-or-create') return
  assert.deepEqual(decision.options, ['choose', 'create'])
  assert.equal(decision.fallback, 'none')
  assert.equal(decision.reason, 'binding-missing')
  assert.equal(decision.slot.use, 'page-run')
  assert.equal(decision.slot.documentId, DOC_B)
  // project-lead / space-lead slots are separate from page-run.
  assert.equal(resolveBusinessDockTarget({ kind: 'business', use: 'project-lead', scope: scopeA }, fresh).kind, 'choose-or-create')
  assert.equal(resolveBusinessDockTarget({ kind: 'business', use: 'space-lead', scope: scopeA }, fresh).kind, 'target')
  // Nothing bound for the slot at all, even with native sessions present.
  const empty = resolveBusinessDockTarget(requestA, sources([], { nativeMainSessionId: 'ses-ordinary', nativeSessionIds: ['ses-ordinary'] }))
  assert.equal(empty.kind, 'choose-or-create')
})

test('dockSlotKey mirrors the 06 slot semantics: space-lead ignores project/page/document', () => {
  const lead = slotForBusinessScope('space-lead', scopeA)
  assert.equal(dockSlotKey(SPACE, lead), dockSlotKey(SPACE, slotForBusinessScope('space-lead', scopeB)))
  assert.notEqual(dockSlotKey(SPACE, slotForBusinessScope('page-run', scopeA)), dockSlotKey(SPACE, slotForBusinessScope('page-run', scopeB)))
  // project-lead is one slot per project: page/document do not split it, another project does.
  assert.equal(dockSlotKey(SPACE, slotForBusinessScope('project-lead', scopeA)), dockSlotKey(SPACE, slotForBusinessScope('project-lead', scopeB)))
  assert.notEqual(
    dockSlotKey(SPACE, slotForBusinessScope('project-lead', scopeA)),
    dockSlotKey(SPACE, slotForBusinessScope('project-lead', { ...scopeA, projectId: 'prj-other' })),
  )
  assert.notEqual(dockSlotKey(SPACE, lead), dockSlotKey(OTHER_SPACE, lead))
  assert.equal(dockSlotKey(SPACE, slotForBusinessScope('page-run', scopeA)), `${SPACE}::v1:${JSON.stringify(['page-run', PROJECT, PAGE, DOC_A])}`)
})

test('a verified 06 binding resolves to an explicit target carrying its slot identity', () => {
  const pageBinding = binding({
    sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A, bindingVersion: 4, label: '首发稿',
  })
  const decision = resolveBusinessDockTarget(requestA, sources([pageBinding]))
  assert.equal(decision.kind, 'target')
  if (decision.kind !== 'target') return
  assert.equal(decision.fallback, 'none')
  assert.deepEqual(decision.target, {
    kind: 'session', sessionId: 'ses-a', use: 'page-run', spaceId: SPACE, projectId: PROJECT, pageId: PAGE,
    documentId: DOC_A, bindingVersion: 4, label: '首发稿',
  })
})

test('unverified, inactive, cross-space and unauthorized bindings block without any fallback', () => {
  const base = { sessionId: 'ses-a', use: 'page-run' as const, projectId: PROJECT, pageId: PAGE, documentId: DOC_A }
  const cases: Array<[Partial<DockSessionBinding>, string]> = [
    [{ verification: 'pending' }, 'binding-pending'],
    [{ verification: 'missing' }, 'session-missing'],
    [{ verification: 'archived' }, 'session-archived'],
    [{ verification: 'denied' }, 'session-denied'],
    [{ verification: 'offline' }, 'session-offline'],
    [{ verification: 'unknown' }, 'binding-unknown'],
    [{ status: 'closed' }, 'binding-inactive'],
  ]
  for (const [patch, reason] of cases) {
    const decision = resolveBusinessDockTarget(requestA, sources([binding({ ...base, ...patch })]))
    assert.equal(decision.kind, 'blocked', reason)
    assert.equal(blockedReason(decision), reason)
    if (decision.kind === 'blocked') assert.equal(decision.fallback, 'none')
  }
  const allowed = binding(base)
  assert.equal(blockedReason(resolveBusinessDockTarget(requestA, { bindings: [allowed], permission: () => ({ allowed: false, reason: 'grant-revoked' }) })), 'grant-revoked')
  assert.equal(blockedReason(resolveBusinessDockTarget(requestA, { bindings: [allowed], permission: false })), 'permission-denied')
  assert.equal(blockedReason(resolveBusinessDockTarget(requestA, {
    bindings: [allowed], permission: () => { throw new Error('host down') },
  })), 'permission-check-failed')
  // A binding from another space is ignored: choose-or-create, never the foreign session.
  const foreign = binding({ ...base, spaceId: OTHER_SPACE })
  assert.equal(resolveBusinessDockTarget(requestA, sources([foreign])).kind, 'choose-or-create')
  // Same-slot ambiguity never guesses; an explicit active marker disambiguates.
  const second = binding({ ...base, sessionId: 'ses-a2' })
  assert.equal(blockedReason(resolveBusinessDockTarget(requestA, sources([allowed, second]))), 'binding-ambiguous')
  const picked = resolveBusinessDockTarget(requestA, sources([allowed, { ...second, active: true }]))
  assert.equal(picked.kind, 'target')
  if (picked.kind === 'target') assert.equal(picked.target.sessionId, 'ses-a2')
})

test('a business scope must be complete for its slot; missing ids block instead of choosing', () => {
  assert.equal(blockedReason(resolveBusinessDockTarget(
    { kind: 'business', use: 'page-run', scope: { spaceId: SPACE, projectId: PROJECT } }, sources([]),
  )), 'scope-page-missing')
  assert.equal(blockedReason(resolveBusinessDockTarget(
    { kind: 'business', use: 'project-lead', scope: { spaceId: SPACE } }, sources([]),
  )), 'scope-project-missing')
  assert.equal(blockedReason(resolveBusinessDockTarget({ ...requestA, scope: { spaceId: '   ' } }, sources([]))), 'scope-space-missing')
  assert.equal(resolveBusinessDockTarget(requestA, sources([])).kind, 'choose-or-create')
})

test('explicit member targets use only the named member binding', () => {
  const member = binding({
    sessionId: 'ses-m1', use: 'member', memberId: 'member-设计', projectId: PROJECT, parentSessionId: 'ses-lead',
    rootSessionId: 'ses-lead', label: '设计成员',
  })
  const lead = binding({ sessionId: 'ses-lead', use: 'space-lead' })
  const req: DockEntryRequest = { kind: 'member', scope: scopeA, memberId: 'member-设计' }
  const ok = resolveBusinessDockTarget(req, sources([member, lead], { nativeMainSessionId: 'ses-ordinary' }))
  assert.equal(ok.kind, 'target')
  if (ok.kind === 'target') {
    assert.equal(ok.target.kind, 'member')
    assert.equal(ok.target.sessionId, 'ses-m1')
    assert.equal(ok.target.projectId, PROJECT)
    if (ok.target.kind === 'member') assert.equal(ok.target.memberId, 'member-设计')
  }
  assert.equal(blockedReason(resolveBusinessDockTarget({ ...req, memberId: 'member-不存在' } as DockEntryRequest, sources([member, lead]))), 'member-unbound')
  assert.equal(blockedReason(resolveBusinessDockTarget({ ...req, sessionId: 'ses-other' } as DockEntryRequest, sources([member, lead]))), 'member-target-mismatch')
  const second = binding({ sessionId: 'ses-m2', use: 'member', memberId: 'member-设计', projectId: PROJECT })
  assert.equal(blockedReason(resolveBusinessDockTarget(req, sources([member, second]))), 'member-ambiguous')
  assert.equal(blockedReason(resolveBusinessDockTarget(req, sources([member], { permission: () => ({ allowed: false }) }))), 'permission-denied')
})

test('native ordinary conversation branch keeps its own explicit, main-view and first-session fallbacks', () => {
  const req: DockEntryRequest = { kind: 'ordinary', scope: { spaceId: SPACE } }
  const pageBinding = binding({ sessionId: 'ses-page', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const bindings = [pageBinding]
  const explicit = resolveBusinessDockTarget(
    { ...req, explicitSessionId: 'ses-explicit' } as DockEntryRequest,
    sources(bindings, { nativeMainSessionId: 'ses-main', nativeSessionIds: ['ses-first'] }),
  )
  assert.deepEqual(explicit, {
    kind: 'ordinary', fallback: 'native-ordinary',
    target: { kind: 'ordinary', sessionId: 'ses-explicit', spaceId: SPACE, source: 'explicit' },
  })
  const main = resolveBusinessDockTarget(req, sources(bindings, { nativeMainSessionId: 'ses-main', nativeSessionIds: ['ses-first'] }))
  assert.equal(main.kind, 'ordinary')
  if (main.kind === 'ordinary') {
    assert.equal(main.target.source, 'native-main-view')
    assert.equal(main.target.sessionId, 'ses-main')
  }
  const first = resolveBusinessDockTarget(req, sources(bindings, { nativeSessionIds: ['  ', 'ses-first'] }))
  assert.equal(first.kind, 'ordinary')
  if (first.kind === 'ordinary') {
    assert.equal(first.target.source, 'native-first')
    assert.equal(first.target.sessionId, 'ses-first')
  }
  const none = resolveBusinessDockTarget(req, sources(bindings))
  assert.deepEqual(none, {
    kind: 'ordinary', fallback: 'native-ordinary',
    target: { kind: 'ordinary', sessionId: null, spaceId: SPACE, source: 'native-none' },
  })
  // A business entry never returns the ordinary branch, even with native sessions around.
  assert.notEqual(resolveBusinessDockTarget(requestA, sources(bindings, { nativeMainSessionId: 'ses-main' })).kind, 'ordinary')
})

// ---------------------------------------------------------------------------
// makeTargetKey / scoped cache keys
// ---------------------------------------------------------------------------

test('makeTargetKey covers space, project, page, document, target type and identity; undetermined targets never share a key', () => {
  const base = { spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_A, targetKind: 'session' as const, sessionId: 'ses-a' }
  const key = makeTargetKey(base)
  assert.equal(key, makeTargetKey({ ...base }))
  const patches: Array<Record<string, unknown>> = [
    { spaceId: OTHER_SPACE }, { projectId: 'prj-other' }, { pageId: 'titles' }, { documentId: DOC_B },
    { targetKind: 'ordinary' }, { targetKind: 'member', memberId: 'member-1' }, { sessionId: 'ses-b' },
  ]
  for (const patch of patches) {
    assert.notEqual(makeTargetKey({ ...base, ...patch } as Parameters<typeof makeTargetKey>[0]), key, JSON.stringify(patch))
  }
  assert.notEqual(
    makeTargetKey({ spaceId: SPACE, targetKind: 'member', memberId: 'm-1', sessionId: 's-1' }),
    makeTargetKey({ spaceId: SPACE, targetKind: 'member', memberId: 'm-2', sessionId: 's-1' }),
  )
  // Undetermined targets: unique per call even for the same scope.
  const u1 = makeTargetKey({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const u2 = makeTargetKey({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  assert.notEqual(u1, u2)
  assert.notEqual(u1, key)
  assert.match(u1, /^dock:undetermined:/)
  // A determined kind missing its required identity is undetermined as well.
  const missingSession = makeTargetKey({ spaceId: SPACE, targetKind: 'session' })
  const missingMember = makeTargetKey({ spaceId: SPACE, targetKind: 'member', memberId: '  ' })
  assert.notEqual(missingSession, missingMember)
  assert.notEqual(missingSession, makeTargetKey({ spaceId: SPACE, targetKind: 'session' }))
})

test('studio bridge, knowledge and persistence keys follow the target key and isolate same-page drafts', () => {
  const a = makeScopedCacheKeys({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_A, targetKind: 'session', sessionId: 'ses-a' })
  const b = makeScopedCacheKeys({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_B, targetKind: 'session', sessionId: 'ses-b' })
  assert.notEqual(a.targetKey, b.targetKey)
  for (const field of ['bridgeKey', 'knowledgeKey', 'persistKey'] as const) {
    assert.notEqual(a[field], b[field])
    assert.ok(a[field].includes(a.targetKey))
    assert.ok(b[field].includes(b.targetKey))
  }
  const u1 = makeScopedCacheKeys({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE })
  const u2 = makeScopedCacheKeys({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE })
  assert.notEqual(u1.targetKey, u2.targetKey)
  assert.notEqual(u1.bridgeKey, u2.bridgeKey)
  assert.notEqual(u1.knowledgeKey, u2.knowledgeKey)
  assert.notEqual(u1.persistKey, u2.persistKey)
})

// ---------------------------------------------------------------------------
// follow / pin
// ---------------------------------------------------------------------------

test('follow re-reads binding and permission on every call instead of trusting a cache', async () => {
  const pageBinding = binding({ sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  let reads = 0
  let allowed = true
  const readFresh = async () => { reads += 1; return { bindings: [pageBinding], permission: () => allowed } }
  const first = await followDockTarget(requestA, readFresh)
  assert.equal(first.kind, 'target')
  allowed = false
  const revoked = await followDockTarget(requestA, readFresh)
  assert.equal(reads, 2)
  assert.equal(blockedReason(revoked), 'permission-denied')
  // Binding gone: choose-or-create ("找不到就让你选").
  const gone = await followDockTarget(requestA, async () => ({ bindings: [], permission: allowAll }))
  assert.equal(gone.kind, 'choose-or-create')
  // Reader failure blocks, never guesses.
  const offline = await followDockTarget(requestA, async () => { throw new Error('offline') })
  assert.equal(blockedReason(offline), 'source-unavailable')
})

test('pin freezes the original project/document/version and invalidates on space change or revoked access without retaining the old body', async () => {
  const draftA = binding({ sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A, bindingVersion: 2, label: '首发稿' })
  const draftB = binding({ sessionId: 'ses-b', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_B, label: '续稿' })
  const targetA = resolveBusinessDockTarget(requestA, sources([draftA, draftB]))
  assert.equal(targetA.kind, 'target')
  if (targetA.kind !== 'target') return
  const pin = createPinSnapshot(targetA.target, 'v1')
  assert.ok(pin !== null)
  if (pin === null) return
  assert.equal(pin.documentId, DOC_A)
  assert.equal(pin.documentVersion, 'v1')
  assert.equal(pin.sessionId, 'ses-a')
  assert.equal(pin.projectId, PROJECT)
  const readFresh = async () => ({ bindings: [draftA, draftB], permission: allowAll })

  // Same scope: plain pinned target, no ack needed.
  const same = await pinDockTarget(pin, scopeA, readFresh)
  assert.equal(same.kind, 'target')
  if (same.kind === 'target') {
    assert.equal(same.mode, 'pin')
    assert.equal(same.explicit, true)
    assert.equal(same.matchesCurrentScope, true)
    assert.equal(same.requiresExplicitAck, false)
    assert.deepEqual(same.notices, [])
    assert.equal(same.target.sessionId, 'ses-a')
  }

  // Page moved to draft B: the pinned target is still A, explicit and flagged for acknowledgement; never ses-b.
  const moved = await pinDockTarget(pin, { ...scopeB, documentVersion: 'v2' }, readFresh)
  assert.equal(moved.kind, 'target')
  if (moved.kind === 'target') {
    assert.equal(moved.target.sessionId, 'ses-a')
    assert.equal(moved.target.documentId, DOC_A)
    assert.equal(moved.explicit, true)
    assert.equal(moved.matchesCurrentScope, false)
    assert.equal(moved.requiresExplicitAck, true)
    assert.ok(moved.notices.includes('pinned-other-document'))
    assert.ok(moved.notices.includes('pinned-version-changed'))
    assert.ok(!moved.notices.includes('pinned-other-page'))
  }

  // Same document with a newer version: still A, version drift needs an explicit ack.
  const newVersion = await pinDockTarget(pin, { ...scopeA, documentVersion: 'v2' }, readFresh)
  assert.equal(newVersion.kind, 'target')
  if (newVersion.kind === 'target') {
    assert.deepEqual(newVersion.notices, ['pinned-version-changed'])
    assert.equal(newVersion.requiresExplicitAck, true)
    assert.equal(newVersion.target.sessionId, 'ses-a')
  }

  // Cross-space: invalidated, no old body kept.
  const crossSpace = await pinDockTarget(pin, { ...scopeA, spaceId: OTHER_SPACE }, readFresh)
  assert.equal(crossSpace.kind, 'invalidated')
  if (crossSpace.kind === 'invalidated') {
    assert.equal(crossSpace.reason, 'space-changed')
    assert.equal(crossSpace.retainBody, false)
    assert.equal(crossSpace.target, null)
  }

  // Revoked permission: invalidated, no old body kept.
  const revoked = await pinDockTarget(pin, scopeA, async () => ({ bindings: [draftA, draftB], permission: false }))
  assert.equal(revoked.kind, 'invalidated')
  if (revoked.kind === 'invalidated') {
    assert.equal(revoked.reason, 'permission-revoked')
    assert.equal(revoked.retainBody, false)
    assert.equal(revoked.target, null)
  }

  // Archived / missing / offline / pending bindings all invalidate without old body.
  const invalidCases = [
    ['archived', 'session-archived'], ['missing', 'session-missing'], ['offline', 'session-offline'], ['pending', 'binding-pending'],
  ] as const
  for (const [verification, reason] of invalidCases) {
    const decision = await pinDockTarget(pin, scopeA, async () => ({ bindings: [{ ...draftA, verification }], permission: allowAll }))
    assert.equal(decision.kind, 'invalidated', verification)
    if (decision.kind === 'invalidated') {
      assert.equal(decision.reason, reason)
      assert.equal(decision.retainBody, false)
      assert.equal(decision.target, null)
    }
  }

  // Binding disappeared.
  const gone = await pinDockTarget(pin, scopeA, async () => ({ bindings: [draftB], permission: allowAll }))
  assert.equal(gone.kind, 'invalidated')
  if (gone.kind === 'invalidated') assert.equal(gone.reason, 'binding-missing')

  // Same session re-registered to another document: the pinned target no longer exists -> invalidated.
  const rebound = await pinDockTarget(pin, scopeA, async () => ({ bindings: [{ ...draftA, documentId: DOC_B }], permission: allowAll }))
  assert.equal(rebound.kind, 'invalidated')
  if (rebound.kind === 'invalidated') {
    assert.equal(rebound.reason, 'target-mismatch')
    assert.equal(rebound.retainBody, false)
  }

  // Binding version drift on the same target: notice only, still the explicit pinned target.
  const versioned = await pinDockTarget(pin, scopeA, async () => ({ bindings: [{ ...draftA, bindingVersion: 9 }], permission: allowAll }))
  assert.equal(versioned.kind, 'target')
  if (versioned.kind === 'target') {
    assert.ok(versioned.notices.includes('binding-version-changed'))
    assert.equal(versioned.requiresExplicitAck, false)
    assert.equal(versioned.target.bindingVersion, 9)
  }

  // Reader failure invalidates without old body.
  const offline = await pinDockTarget(pin, scopeA, async () => { throw new Error('offline') })
  assert.equal(offline.kind, 'invalidated')
  if (offline.kind === 'invalidated') {
    assert.equal(offline.reason, 'source-unavailable')
    assert.equal(offline.retainBody, false)
  }
})

// ---------------------------------------------------------------------------
// DockEpoch
// ---------------------------------------------------------------------------

test('switching binding increments the epoch, releases old subscriptions once, and keeps late results with their original task', () => {
  const epoch = new DockEpoch()
  epoch.openDock()
  assert.equal(epoch.switchTo(scopeA), 1)
  const released: string[] = []
  const stopA = epoch.track(() => { released.push('A') })
  epoch.track(() => { released.push('B') })
  const ticketA = epoch.begin('create')
  assert.equal(ticketA.epoch, 1)
  assert.deepEqual(ticketA.scope, scopeA)
  // Same scope is not a switch.
  assert.equal(epoch.switchTo({ ...scopeA }), 1)
  assert.deepEqual(released, [])
  // Real switch: epoch increments, old subscriptions released exactly once.
  assert.equal(epoch.switchTo(scopeB), 2)
  assert.deepEqual(released.sort(), ['A', 'B'])
  assert.equal(epoch.releasedSubscriptionIds.length, 2)
  stopA()
  stopA()
  assert.deepEqual(released.sort(), ['A', 'B'])
  // Late result from epoch 1 is stale: returned only to its original owner, never focused.
  const late = epoch.accept(ticketA, 'created-session-A')
  assert.equal(late.applied, false)
  assert.equal(late.disposition, 'stale')
  assert.equal(late.focus, 'none')
  assert.equal(late.owner.taskId, ticketA.taskId)
  assert.equal(late.owner.epoch, 1)
  assert.deepEqual(late.owner.scope, scopeA)
  // The current binding stays on B; the old page was not switched back.
  assert.deepEqual(epoch.scope, scopeB)
  assert.equal(epoch.epoch, 2)
  const ticketB = epoch.begin('expand')
  epoch.track(() => { released.push('C') })
  assert.equal(epoch.switchTo(scopeA), 3)
  assert.deepEqual(released.sort(), ['A', 'B', 'C'])
  assert.equal(epoch.releasedSubscriptionIds.length, 3)
  assert.equal(epoch.accept(ticketB, 'x').applied, false)
})

test('closing the dock keeps the task alive and never steals focus; moved focus suppresses the focus grant', () => {
  const epoch = new DockEpoch()
  epoch.openDock()
  epoch.switchTo(scopeA)
  const issuedBeforeMove = epoch.begin('expand')
  assert.equal(epoch.accept(issuedBeforeMove, 'v').focus, 'grant')
  epoch.noteFocusChange()
  // A ticket issued before the focus change must not steal focus when its result arrives later.
  const afterMove = epoch.accept(issuedBeforeMove, 'v')
  assert.equal(afterMove.applied, true)
  assert.equal(afterMove.focus, 'none')
  // A new ticket issued after the move grants focus again while the dock is open.
  assert.equal(epoch.accept(epoch.begin('expand'), 'v').focus, 'grant')
  // Close while a create is in flight: no epoch bump, no cancel, no focus, no reopen.
  let released = false
  epoch.track(() => { released = true })
  const ticket = epoch.begin('create')
  const before = epoch.epoch
  epoch.closeDock()
  assert.equal(epoch.epoch, before)
  assert.equal(released, false)
  assert.equal(epoch.isCurrent(ticket), true)
  const closed = epoch.accept(ticket, 'new-session')
  assert.equal(closed.applied, true)
  assert.equal(closed.dockOpen, false)
  assert.equal(closed.focus, 'none')
  assert.equal(closed.disposition, 'applied')
  // Reopening does not retroactively focus a result that arrived while closed.
  epoch.openDock()
  assert.equal(closed.focus, 'none')
})

// ---------------------------------------------------------------------------
// DockIntentController: expand / new / retry are separate
// ---------------------------------------------------------------------------

test('expand twice with no binding creates nothing and opens nothing; it reports choose-or-create', async () => {
  const h = makeHarness()
  const first = await h.controller.expand(requestA)
  const second = await h.controller.expand(requestA)
  assert.equal(first.opened, false)
  assert.equal(second.opened, false)
  assert.equal(first.decision.kind, 'choose-or-create')
  assert.equal(second.decision.kind, 'choose-or-create')
  assert.equal(h.created.length, 0)
  assert.equal(h.opened.length, 0)
  assert.equal(h.controller.getState().status, 'choose-or-create')
})

test('expand and open-lead open the verified target with zero creates; an existing lead is never recreated', async () => {
  const lead = binding({ sessionId: 'ses-lead', use: 'space-lead', label: '团队主管' })
  const page = binding({ sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const h = makeHarness({ bindings: [lead, page] })
  const first = await h.controller.expand(requestA)
  const second = await h.controller.expand(requestA)
  assert.equal(first.opened, true)
  assert.equal(second.opened, true)
  assert.equal(h.opened.length, 2)
  assert.ok(h.opened.every(entry => entry.target.kind === 'session' && entry.target.sessionId === 'ses-a'))
  assert.equal(h.created.length, 0)
  const leadOutcome = await h.controller.openLead(scopeA)
  assert.equal(leadOutcome.opened, true)
  assert.equal(h.opened.length, 3)
  assert.ok(h.opened[2].target.kind === 'session' && h.opened[2].target.sessionId === 'ses-lead')
  assert.equal(h.created.length, 0)
  // No lead bound: open-lead reports choose-or-create and still creates nothing.
  const empty = makeHarness()
  const none = await empty.controller.openLead(scopeA)
  assert.equal(none.opened, false)
  assert.equal(none.decision.kind, 'choose-or-create')
  assert.equal(empty.created.length, 0)
})

test('new in project carries the project, merges duplicate clicks into one create, and opens the new session only on success', async () => {
  const page = binding({ sessionId: 'ses-old', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const h = makeHarness({ bindings: [page] })
  await h.controller.expand(requestA)
  assert.equal(h.opened.length, 1)
  const first = h.controller.newInProject(scopeA)
  const second = h.controller.newInProject(scopeA)
  await flush()
  assert.equal(h.created.length, 1)
  const intent = h.created[0]
  assert.equal(intent.spaceId, SPACE)
  assert.equal(intent.projectId, PROJECT)
  assert.equal(intent.pageId, PAGE)
  assert.equal(intent.documentId, DOC_A)
  assert.equal(intent.use, 'page-run')
  assert.equal(intent.workspaceId, null)
  assert.equal(intent.cwdRef, null)
  assert.equal(intent.sessionId, null)
  assert.equal(h.controller.getState().status, 'creating')
  h.pending[0].resolve({ ok: true, sessionId: 'ses-new', bindingVersion: 3, label: '首发稿' })
  const [a, b] = await Promise.all([first, second])
  assert.equal(a.ok, true)
  assert.equal(b.ok, true)
  assert.equal(a.taskId, b.taskId)
  if (!a.ok) return
  assert.equal(a.applied, true)
  assert.equal(a.disposition, 'applied')
  assert.equal(a.focus, 'grant')
  assert.equal(a.target.sessionId, 'ses-new')
  assert.equal(a.target.projectId, PROJECT)
  assert.equal(a.target.pageId, PAGE)
  assert.equal(a.target.documentId, DOC_A)
  assert.equal(a.target.bindingVersion, 3)
  assert.equal(h.created.length, 1)
  assert.equal(h.opened.length, 2)
  assert.equal(h.opened[1].meta.source, 'created')
  assert.equal(h.opened[1].meta.focus, 'grant')
  assert.ok(h.opened[1].target.kind === 'session' && h.opened[1].target.sessionId === 'ses-new')
  const state = h.controller.getState()
  assert.equal(state.status, 'created')
  assert.equal(state.pendingTaskId, null)
  assert.equal(state.error, null)
  // The old conversation stays recoverable.
  assert.ok(state.recoverable.some(t => t.kind === 'session' && t.sessionId === 'ses-old'))
  assert.ok(state.target !== null && state.target.kind === 'session' && state.target.sessionId === 'ses-new')
})

test('new in project without a page uses the project-lead slot and does not invent page/document ids', async () => {
  const h = makeHarness({ scope: { spaceId: SPACE, projectId: PROJECT } })
  const promise = h.controller.newInProject({ spaceId: SPACE, projectId: PROJECT })
  await flush()
  assert.equal(h.created.length, 1)
  assert.equal(h.created[0].use, 'project-lead')
  assert.equal(h.created[0].projectId, PROJECT)
  assert.equal(h.created[0].pageId, null)
  assert.equal(h.created[0].documentId, null)
  h.pending[0].resolve({ ok: true, sessionId: 'ses-project-new' })
  const outcome = await promise
  assert.equal(outcome.ok, true)
  if (outcome.ok) assert.equal(outcome.target.sessionId, 'ses-project-new')
})

test('standalone new never carries the project, page/document or an old workspace', async () => {
  const page = binding({ sessionId: 'ses-old', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const h = makeHarness({ bindings: [page] })
  await h.controller.expand(requestA)
  const promise = h.controller.newStandalone(SPACE)
  await flush()
  assert.equal(h.created.length, 1)
  const intent = h.created[0]
  assert.equal(intent.use, 'ordinary')
  assert.equal(intent.spaceId, SPACE)
  assert.equal(intent.projectId, null)
  assert.equal(intent.pageId, null)
  assert.equal(intent.documentId, null)
  assert.equal(intent.workspaceId, null)
  assert.equal(intent.cwdRef, null)
  assert.equal(intent.sessionId, null)
  h.pending[0].resolve({ ok: true, sessionId: 'ses-standalone' })
  const outcome = await promise
  assert.equal(outcome.ok, true)
  if (!outcome.ok) return
  assert.equal(outcome.target.projectId, null)
  assert.equal(outcome.target.documentId, null)
  const last = h.opened[h.opened.length - 1]
  assert.ok(last.target.kind === 'session' && last.target.sessionId === 'ses-standalone')
})

test('creation failure reports an error without guessing an old session; retry is a separate explicit action', async () => {
  const page = binding({ sessionId: 'ses-old', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const h = makeHarness({ bindings: [page] })
  // Nothing failed yet: retry does nothing and creates nothing.
  const idleRetry = await h.controller.retry()
  assert.equal(idleRetry.ok, false)
  if (!idleRetry.ok) assert.equal(idleRetry.reason, 'nothing-to-retry')
  assert.equal(h.created.length, 0)
  await h.controller.expand(requestA)
  assert.equal(h.opened.length, 1)
  const failed = h.controller.newInProject(scopeA)
  await flush()
  h.pending[0].resolve({ ok: false, error: '原生创建失败' })
  const failure = await failed
  assert.equal(failure.ok, false)
  if (!failure.ok) {
    assert.equal(failure.fallback, 'none')
    assert.equal(failure.error, '原生创建失败')
    assert.equal(failure.reason, 'create-failed')
  }
  // No old session was opened in place of the failed new conversation.
  assert.equal(h.opened.length, 1)
  const state = h.controller.getState()
  assert.equal(state.status, 'error')
  assert.equal(state.error, '原生创建失败')
  assert.ok(state.failedIntent !== null)
  // Retry starts a fresh attempt for the same failed intent; duplicate retry clicks merge.
  const retried = h.controller.retry()
  const retriedAgain = h.controller.retry()
  await flush()
  assert.equal(h.created.length, 2)
  assert.equal(h.created[1].intentKey, h.created[0].intentKey)
  h.pending[1].resolve({ ok: true, sessionId: 'ses-new' })
  const [r1, r2] = await Promise.all([retried, retriedAgain])
  assert.equal(r1.ok, true)
  assert.equal(r2.ok, true)
  assert.equal(r1.taskId, r2.taskId)
  assert.notEqual(r1.taskId, failure.taskId)
  assert.equal(h.created.length, 2)
  assert.equal(h.opened.length, 2)
  assert.equal(h.controller.getState().failedIntent, null)
  assert.equal(h.controller.getState().status, 'created')
})

test('a creation result without a valid session id is a failure, never a guess', async () => {
  const h = makeHarness()
  const promise = h.controller.newStandalone(SPACE)
  await flush()
  h.pending[0].resolve({ ok: true, sessionId: '   ' })
  const outcome = await promise
  assert.equal(outcome.ok, false)
  if (!outcome.ok) assert.equal(outcome.fallback, 'none')
  assert.equal(h.opened.length, 0)
  assert.equal(h.controller.getState().status, 'error')
})

test('new in project without a project and standalone without a space do not call create', async () => {
  const h = makeHarness()
  const noProject = await h.controller.newInProject({ spaceId: SPACE, pageId: PAGE })
  assert.equal(noProject.ok, false)
  if (!noProject.ok) assert.equal(noProject.reason, 'invalid-scope')
  const noSpace = await h.controller.newStandalone('   ')
  assert.equal(noSpace.ok, false)
  const pageUse = await h.controller.newInProject({ spaceId: SPACE, projectId: PROJECT }, { use: 'page-run' })
  assert.equal(pageUse.ok, false)
  assert.equal(h.created.length, 0)
  assert.equal(h.opened.length, 0)
})

test('a late create result after switching drafts belongs only to the original task and never switches back or overwrites the new page', async () => {
  const pageA = binding({ sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A })
  const pageB = binding({ sessionId: 'ses-b', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_B })
  const h = makeHarness({ bindings: [pageA, pageB] })
  await h.controller.expand(requestA)
  const lateCreate = h.controller.newInProject(scopeA)
  await flush()
  const ticketA = h.controller.getState().pendingTaskId
  assert.ok(ticketA !== null)
  // The user switches to draft B and opens it while A's create is still in flight.
  assert.equal(h.controller.switchScope(scopeB), 2)
  assert.equal(h.controller.getState().target, null)
  const openedB = await h.controller.expand(requestB)
  assert.equal(openedB.opened, true)
  const openedBefore = h.opened.length
  h.pending[0].resolve({ ok: true, sessionId: 'ses-late-a' })
  const outcome = await lateCreate
  assert.equal(outcome.ok, true)
  if (!outcome.ok) return
  assert.equal(outcome.applied, false)
  assert.equal(outcome.disposition, 'stale')
  assert.equal(outcome.focus, 'none')
  assert.equal(outcome.taskId, ticketA)
  // The current dock/page remains B; the late result did not open or switch to A.
  assert.equal(h.opened.length, openedBefore)
  assert.equal(h.epoch.scope.documentId, DOC_B)
  const state = h.controller.getState()
  assert.equal(state.status, 'opened')
  assert.ok(state.target !== null && state.target.kind === 'session' && state.target.sessionId === 'ses-b')
  assert.ok(!state.recoverable.some(t => t.kind === 'session' && t.sessionId === 'ses-late-a'))
})

test('a late create failure after a switch does not overwrite the new page state', async () => {
  const h = makeHarness()
  const create = h.controller.newInProject(scopeA)
  await flush()
  h.controller.switchScope(scopeB)
  h.pending[0].resolve({ ok: false, error: 'late failure' })
  const outcome = await create
  assert.equal(outcome.ok, false)
  assert.equal(h.controller.getState().status, 'idle')
  assert.equal(h.controller.getState().error, null)
  assert.equal(h.controller.getState().failedIntent, null)
})

test('closing the dock while creating does not cancel the task, does not reopen, and does not steal focus', async () => {
  const h = makeHarness()
  const create = h.controller.newInProject(scopeA)
  await flush()
  h.controller.closeDock()
  h.pending[0].resolve({ ok: true, sessionId: 'ses-new' })
  const outcome = await create
  assert.equal(outcome.ok, true)
  if (!outcome.ok) return
  assert.equal(outcome.applied, true)
  assert.equal(outcome.disposition, 'closed')
  assert.equal(outcome.focus, 'none')
  assert.equal(h.opened.length, 0)
  assert.equal(h.epoch.dockOpen, false)
  // The result is kept as the current target so reopening shows the created conversation.
  const state = h.controller.getState()
  assert.equal(state.status, 'created')
  assert.ok(state.target !== null && state.target.kind === 'session' && state.target.sessionId === 'ses-new')
  h.controller.openDock()
  const reopened = h.controller.getState().target
  assert.ok(reopened !== null && reopened.kind === 'session' && reopened.sessionId === 'ses-new')
})

test('a create result arriving after the user moved focus updates the dock without stealing focus', async () => {
  const h = makeHarness()
  const create = h.controller.newInProject(scopeA)
  await flush()
  h.epoch.noteFocusChange()
  h.pending[0].resolve({ ok: true, sessionId: 'ses-new' })
  const outcome = await create
  assert.equal(outcome.ok, true)
  if (!outcome.ok) return
  assert.equal(outcome.disposition, 'applied')
  assert.equal(outcome.focus, 'none')
  assert.equal(h.opened.length, 1)
  assert.equal(h.opened[0].meta.focus, 'none')
})

test('two drafts with the same title stay isolated by document id', () => {
  const draftA = binding({ sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A, label: '首发稿' })
  const draftB = binding({ sessionId: 'ses-b', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_B, label: '首发稿' })
  const fresh = sources([draftA, draftB])
  const a = resolveBusinessDockTarget(requestA, fresh)
  const b = resolveBusinessDockTarget(requestB, fresh)
  assert.equal(a.kind, 'target')
  assert.equal(b.kind, 'target')
  if (a.kind === 'target' && b.kind === 'target') {
    assert.equal(a.target.sessionId, 'ses-a')
    assert.equal(b.target.sessionId, 'ses-b')
  }
  assert.notEqual(
    makeTargetKey({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_A, targetKind: 'session', sessionId: 'ses-a' }),
    makeTargetKey({ spaceId: SPACE, projectId: PROJECT, pageId: PAGE, documentId: DOC_B, targetKind: 'session', sessionId: 'ses-b' }),
  )
})

test('a lost or moved session binding blocks expansion and never triggers creation', async () => {
  const lost = binding({ sessionId: 'ses-a', use: 'page-run', projectId: PROJECT, pageId: PAGE, documentId: DOC_A, verification: 'missing' })
  const h = makeHarness({ bindings: [lost] })
  const first = await h.controller.expand(requestA)
  const second = await h.controller.expand(requestA)
  assert.equal(first.opened, false)
  assert.equal(second.opened, false)
  assert.equal(first.decision.kind, 'blocked')
  if (first.decision.kind === 'blocked') assert.equal(first.decision.reason, 'session-missing')
  assert.equal(h.created.length, 0)
  assert.equal(h.opened.length, 0)
  assert.equal(h.controller.getState().status, 'blocked')
})
