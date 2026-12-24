/**
 * Local unit tests for the workbench native AI chat container state.
 *
 * No DSH launch, no network, no model calls. They verify the pure container
 * invariants: bounded rail/float/fullscreen geometry, viewport clamping,
 * one-target open/close preservation, explicit-target normalization, the
 * Escape decision boundary, and the controller's official navigation/retention
 * calls with small in-process fakes of `ctx.sessions`, `ctx.layout`, and
 * `ctx.uiWorkspace`.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CHAT_DOCK_WIDTH_MAX, CHAT_DOCK_WIDTH_MIN, CHAT_FLOAT_HEIGHT_MAX, CHAT_FLOAT_HEIGHT_MIN,
  CHAT_FLOAT_WIDTH_MAX, CHAT_FLOAT_WIDTH_MIN, CHAT_NARROW_BREAKPOINT, CHAT_VIEWPORT_MARGIN,
  chatPanelGeometry, chatTargetKey, clampFloatRect, closeChatDock, createChatDockState,
  decideChatEscape, isChatNarrow, moveChatFloat, moveChatFloatBy, normalizeChatDockTarget,
  openChatDock, preferredDockWidth, preferredFloatRect, setChatDockPresentation,
  setChatDockViewport, settleChatDockForMain,
} from '../../../plugins/workbench-brand/src/client/chat/state.ts'
import {
  NativeChatDockController, toOfficialSessionTarget,
} from '../../../plugins/workbench-brand/src/client/chat/controller.ts'

const VIEW = { width: 1440, height: 900 }

function assertInsideViewport(rect, viewport, label = 'rect') {
  assert.ok(rect.width >= 0 && rect.height >= 0, `${label} size non-negative`)
  assert.ok(rect.x >= CHAT_VIEWPORT_MARGIN, `${label} x ${rect.x} >= margin`)
  assert.ok(rect.y >= CHAT_VIEWPORT_MARGIN, `${label} y ${rect.y} >= margin`)
  assert.ok(rect.x + rect.width <= viewport.width - CHAT_VIEWPORT_MARGIN + 0.001,
    `${label} right ${rect.x + rect.width} <= viewport ${viewport.width}-margin`)
  assert.ok(rect.y + rect.height <= viewport.height - CHAT_VIEWPORT_MARGIN + 0.001,
    `${label} bottom ${rect.y + rect.height} <= viewport ${viewport.height}-margin`)
}

test('initial state is closed with bounded dock/float geometry', () => {
  const state = createChatDockState({ viewport: VIEW })
  assert.equal(state.mode, 'closed')
  assert.equal(state.lastPresentation, 'dock')
  assert.equal(state.target, undefined)
  assert.equal(state.narrow, false)
  assert.equal(state.mainActive, false)
  assert.ok(state.dockWidth >= CHAT_DOCK_WIDTH_MIN && state.dockWidth <= CHAT_DOCK_WIDTH_MAX)
  assert.equal(state.dockWidth, preferredDockWidth(VIEW))
  assert.ok(state.float.width >= CHAT_FLOAT_WIDTH_MIN && state.float.width <= CHAT_FLOAT_WIDTH_MAX)
  assert.ok(state.float.height >= CHAT_FLOAT_HEIGHT_MIN && state.float.height <= CHAT_FLOAT_HEIGHT_MAX)
  assertInsideViewport(state.float, VIEW, 'default float')
  const geometry = chatPanelGeometry(state)
  assert.equal(geometry.presentation, 'dock')
  assert.equal(geometry.fullscreen, false)
  assert.equal(geometry.width, state.dockWidth)
  assert.equal(geometry.x, VIEW.width - state.dockWidth)
})

test('dock and floating geometry stay inside the viewport and narrow uses fullscreen', () => {
  const wide = createChatDockState({ viewport: { width: 1920, height: 1080 } })
  assert.equal(wide.dockWidth, Math.min(CHAT_DOCK_WIDTH_MAX, Math.round(1920 * 0.34)))
  const medium = createChatDockState({ viewport: { width: 820, height: 700 } })
  assert.equal(medium.dockWidth, CHAT_DOCK_WIDTH_MIN)
  assert.equal(medium.narrow, false)
  const narrow = createChatDockState({ viewport: { width: 390, height: 844 } })
  assert.equal(narrow.narrow, true)
  assert.equal(isChatNarrow({ width: CHAT_NARROW_BREAKPOINT - 1, height: 800 }), true)
  assert.equal(isChatNarrow({ width: CHAT_NARROW_BREAKPOINT, height: 800 }), false)
  const geometry = chatPanelGeometry(setChatDockPresentation(narrow, 'float'))
  assert.equal(geometry.fullscreen, true)
  assert.equal(geometry.width, 390)
  assert.equal(geometry.height, 844)
  assert.equal(geometry.x, 0)
  assert.equal(geometry.y, 0)
})

test('floating drag clamps every edge and viewport changes re-clamp the remembered rect', () => {
  let state = createChatDockState({ viewport: VIEW })
  state = openChatDock(state, { presentation: 'float', target: { kind: 'session', sessionId: 's-1' } })
  const start = state.float
  state = moveChatFloat(state, 10, 10)
  assert.equal(state.float.x, CHAT_VIEWPORT_MARGIN)
  assert.equal(state.float.y, CHAT_VIEWPORT_MARGIN)
  state = moveChatFloat(state, 99999, 99999)
  assertInsideViewport(state.float, VIEW, 'after huge move')
  assert.equal(state.float.x, VIEW.width - state.float.width - CHAT_VIEWPORT_MARGIN)
  assert.equal(state.float.y, VIEW.height - state.float.height - CHAT_VIEWPORT_MARGIN)
  state = moveChatFloatBy(state, -40, -30)
  assert.equal(state.float.x, VIEW.width - state.float.width - CHAT_VIEWPORT_MARGIN - 40)
  assert.equal(state.float.y, VIEW.height - state.float.height - CHAT_VIEWPORT_MARGIN - 30)
  // Non-finite moves are ignored.
  const stable = moveChatFloat(state, Number.NaN, 10)
  assert.equal(stable, state)
  // Window shrink clamps the same remembered window, and widening does not
  // invent a fullscreen state.
  state = setChatDockViewport(state, 600, 480)
  assert.equal(state.narrow, true)
  assertInsideViewport(state.float, { width: 600, height: 480 }, 'after shrink')
  state = setChatDockViewport(state, 1440, 900)
  assert.equal(state.narrow, false)
  assertInsideViewport(state.float, VIEW, 'after widen')
  assert.equal(state.mode, 'float')

  const clamped = clampFloatRect({ x: -50, y: -50, width: 5000, height: 5000 }, VIEW)
  assert.equal(clamped.width, VIEW.width - CHAT_VIEWPORT_MARGIN * 2)
  assert.equal(clamped.height, VIEW.height - CHAT_VIEWPORT_MARGIN * 2)
  assert.equal(clamped.x, CHAT_VIEWPORT_MARGIN)
  assert.equal(clamped.y, CHAT_VIEWPORT_MARGIN)
  assert.ok(preferredFloatRect(VIEW).y + preferredFloatRect(VIEW).height <= VIEW.height - 56)
  assert.notEqual(start, state.float)
})

test('open/close, dock/float switching, and target identity preserve the one occurrence', () => {
  const target = { kind: 'session', sessionId: 's-main' }
  let state = createChatDockState({ viewport: VIEW })
  state = openChatDock(state, { presentation: 'dock', target })
  assert.equal(state.mode, 'dock')
  assert.equal(state.target, target)
  assert.equal(chatTargetKey(state.target), 'session:s-main')
  // Dock <-> float is only a presentation change; the target object stays.
  state = setChatDockPresentation(state, 'float')
  assert.equal(state.mode, 'float')
  assert.equal(state.lastPresentation, 'float')
  assert.equal(state.target, target)
  state = setChatDockPresentation(state, 'dock')
  assert.equal(state.mode, 'dock')
  assert.equal(state.lastPresentation, 'dock')
  assert.equal(state.target, target)
  // Collapse keeps the target so the mounted official subtree can stay hidden.
  const closed = closeChatDock(state)
  assert.equal(closed.mode, 'closed')
  assert.equal(closed.target, target)
  assert.equal(closed.lastPresentation, 'dock')
  assert.equal(closeChatDock(closed), closed, 'closing twice is stable')
  // Reopening with no presentation uses the last presentation and an explicit
  // presentation updates both mode and memory.
  const reopened = openChatDock(closed)
  assert.equal(reopened.mode, 'dock')
  assert.equal(reopened.target, target)
  let floated = closeChatDock(setChatDockPresentation(state, 'float'))
  assert.equal(floated.lastPresentation, 'float')
  floated = openChatDock(floated)
  assert.equal(floated.mode, 'float')
  // A closed container ignores presentation-mode changes except for memory.
  const closedDock = closeChatDock(state)
  const memoryOnly = setChatDockPresentation(closedDock, 'float')
  assert.equal(memoryOnly.mode, 'closed')
  assert.equal(memoryOnly.lastPresentation, 'float')
})

test('entering the official main Conversation settles closed and never auto-reopens', () => {
  const target = { kind: 'session', sessionId: 's-main' }
  let state = openChatDock(createChatDockState({ viewport: VIEW }), { presentation: 'float', target })
  state = settleChatDockForMain(state, true)
  assert.equal(state.mode, 'closed')
  assert.equal(state.target, undefined)
  assert.equal(state.mainActive, true)
  assert.equal(state.lastPresentation, 'float')
  const again = settleChatDockForMain(state, true)
  assert.equal(again, state, 'repeated main-active sync is stable')
  state = settleChatDockForMain(state, false)
  assert.equal(state.mainActive, false)
  assert.equal(state.mode, 'closed')
  assert.equal(state.target, undefined)
  assert.equal(state.lastPresentation, 'float')
})

test('target normalization accepts only explicit identities and never invents a recent Session', () => {
  assert.equal(normalizeChatDockTarget(undefined), undefined)
  assert.equal(normalizeChatDockTarget(''), undefined)
  assert.equal(normalizeChatDockTarget('   '), undefined)
  assert.equal(normalizeChatDockTarget({}), undefined)
  assert.equal(normalizeChatDockTarget({ kind: 'session', sessionId: '' }), undefined)
  assert.deepEqual(normalizeChatDockTarget('  s-1 '), { kind: 'session', sessionId: 's-1' })
  assert.deepEqual(
    normalizeChatDockTarget({ kind: 'session', sessionId: 's-2', label: '  成员甲  ' }),
    { kind: 'session', sessionId: 's-2', label: '成员甲' },
  )
  assert.deepEqual(
    normalizeChatDockTarget({ parentSessionId: 's-root', childSessionId: 's-child' }),
    { kind: 'subagent', parentSessionId: 's-root', childSessionId: 's-child', subagentMode: 'unknown' },
  )
  assert.deepEqual(
    normalizeChatDockTarget({ parentSessionId: 's-root', childSessionId: 's-child', mode: 'one-shot', label: '成员乙' }),
    { kind: 'subagent', parentSessionId: 's-root', childSessionId: 's-child', subagentMode: 'one-shot', label: '成员乙' },
  )
  assert.deepEqual(
    normalizeChatDockTarget({
      kind: 'subagent', parentSessionId: 's-root', childSessionId: 's-child', subagentMode: 'continuable',
    }),
    { kind: 'subagent', parentSessionId: 's-root', childSessionId: 's-child', subagentMode: 'continuable' },
  )
  assert.equal(chatTargetKey({ kind: 'session', sessionId: 's-1' }), 'session:s-1')
  assert.equal(
    chatTargetKey({ kind: 'subagent', parentSessionId: 'p', childSessionId: 'c', subagentMode: 'unknown' }),
    'subagent:p:c:unknown',
  )
})

test('Escape closes only from plugin chrome and leaves official conversation keys alone', () => {
  assert.equal(decideChatEscape({ key: 'Escape' }), 'close')
  assert.equal(decideChatEscape({ key: 'Enter' }), 'ignore')
  assert.equal(decideChatEscape({ key: 'Escape', defaultPrevented: true }), 'ignore')
  assert.equal(decideChatEscape({ key: 'Escape', isComposing: true }), 'ignore')
  assert.equal(decideChatEscape({ key: 'Escape', insideOfficialConversation: true }), 'ignore')
  assert.equal(decideChatEscape({ key: 'Escape', insideOfficialConversation: false }), 'close')
})

function makeHarness(options = {}) {
  let activePanelId = options.activePanelId ?? 'no996.workbench'
  let rows = options.rows ?? { 's-main': { id: 's-main', retainedBy: { mainView: 1 } } }
  const layoutListeners = new Set()
  const layout = {
    panelInfo: {
      getSnapshot: () => ({ activePanelId }),
      subscribe(listener) {
        layoutListeners.add(listener)
        return () => layoutListeners.delete(listener)
      },
    },
    selectPanel(panelId) { calls.selectPanel.push(panelId); setActivePanel(panelId) },
  }
  function setActivePanel(panelId) {
    activePanelId = panelId
    for (const listener of [...layoutListeners]) listener()
  }
  const calls = {
    retain: [], release: [], openSession: [], selectPanel: [], openWorkspace: [],
  }
  const sessions = {
    list: { getSnapshot: () => ({ byId: rows }) },
    retain(target, retainOptions) {
      calls.retain.push({ target, options: retainOptions })
      const ref = {
        sessionId: typeof target === 'string' ? target : target.childSessionId,
        ready: Promise.resolve({}),
        released: false,
        release() { this.released = true; calls.release.push(ref) },
      }
      return ref
    },
    ...(options.subagentAddress === undefined
      ? {}
      : { subagentAddress: options.subagentAddress }),
  }
  const uiWorkspace = {
    openSession(target) {
      calls.openSession.push(target)
      if (options.revealOnOpenSession) setActivePanel(null)
    },
    openWorkspace() { return Promise.resolve() },
  }
  const opener = options.opener ?? { focus() {}, isConnected: true }
  const controller = new NativeChatDockController({
    sessions,
    layout,
    uiWorkspace,
    initialViewport: options.viewport ?? VIEW,
    getActiveElement: () => opener,
  })
  return {
    controller, layout, sessions, uiWorkspace, calls, opener,
    setActivePanel,
    setRows(next) { rows = next },
    layoutListenerCount: () => layoutListeners.size,
  }
}

test('controller opens on the official mainView Session and keeps one target across presentations', () => {
  const h = makeHarness()
  h.controller.attach()
  assert.equal(h.layoutListenerCount(), 1)
  h.controller.open({ presentation: 'dock' })
  assert.equal(h.controller.getSnapshot().mode, 'dock')
  assert.deepEqual(h.controller.getSnapshot().target, { kind: 'session', sessionId: 's-main' })
  assert.equal(h.controller.getOpener(), h.opener)

  // Floating a retargeted explicit Session does not create another target.
  h.controller.setPresentation('float')
  assert.equal(h.controller.getSnapshot().mode, 'float')
  h.controller.close()
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.deepEqual(h.controller.getSnapshot().target, { kind: 'session', sessionId: 's-main' })
  h.controller.toggle()
  assert.equal(h.controller.getSnapshot().mode, 'float', 'toggle reopens with last presentation')
  h.controller.toggle()
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  h.controller.dispose()
  assert.equal(h.layoutListenerCount(), 0)
})

test('controller resolves mainView targets (including subagent address) and never picks non-main rows', () => {
  const h = makeHarness({
    rows: {
      's-recent': { id: 's-recent', retainedBy: { recentViews: 1 } },
      's-main': { id: 's-main', retainedBy: { mainView: 1 } },
    },
  })
  h.controller.open()
  assert.deepEqual(h.controller.getSnapshot().target, { kind: 'session', sessionId: 's-main' })

  const sub = makeHarness({
    rows: { 's-child': { id: 's-child', retainedBy: { mainView: 1 } } },
    subagentAddress: () => ({ parentSessionId: 's-parent', childSessionId: 's-child', mode: 'continuable' }),
  })
  sub.controller.open()
  assert.deepEqual(sub.controller.getSnapshot().target, {
    kind: 'subagent', parentSessionId: 's-parent', childSessionId: 's-child', subagentMode: 'continuable',
  })
  sub.controller.restoreMain()
  assert.deepEqual(sub.calls.openSession, [{
    parentSessionId: 's-parent', childSessionId: 's-child', mode: 'continuable',
  }])
})

test('controller with no active session routes to the official main new-Session entry', () => {
  const h = makeHarness({ rows: { 's-recent': { id: 's-recent', retainedBy: { recentViews: 2 } } } })
  h.controller.open()
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.equal(h.controller.getSnapshot().target, undefined)
  assert.equal(h.calls.openSession.length, 0)
  assert.deepEqual(h.calls.selectPanel, [null])
  // Invalid explicit targets also never fall back to another Session.
  const h2 = makeHarness()
  h2.controller.open({ target: '   ' })
  assert.equal(h2.controller.getSnapshot().mode, 'closed')
  assert.equal(h2.controller.getSnapshot().target, undefined)
  assert.equal(h2.calls.selectPanel.length, 0)
})

test('controller explicit targets preserve recipient labels and never silently retarget malformed input', () => {
  const h = makeHarness({ rows: {} })
  h.controller.open({ target: 's-child', label: '  文案岗  ' })
  assert.deepEqual(h.controller.getSnapshot().target, { kind: 'session', sessionId: 's-child', label: '文案岗' })
  h.controller.open({ target: { parentSessionId: 'p', childSessionId: 'c', mode: 'one-shot' }, label: '审核岗' })
  assert.deepEqual(h.controller.getSnapshot().target, {
    kind: 'subagent', parentSessionId: 'p', childSessionId: 'c', subagentMode: 'one-shot', label: '审核岗',
  })
  const before = h.controller.getSnapshot()
  h.controller.open({ target: { kind: 'session', sessionId: '' } })
  assert.equal(h.controller.getSnapshot(), before)
})

test('entering the official main Conversation closes the dock, clears target, and releases via the overlay contract', () => {
  const h = makeHarness()
  h.controller.attach()
  h.controller.open({ presentation: 'dock' })
  assert.equal(h.controller.getSnapshot().mode, 'dock')
  h.setActivePanel(null)
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.equal(h.controller.getSnapshot().target, undefined)
  assert.equal(h.controller.getSnapshot().mainActive, true)
  // Calling open() while main is active does not mount a second occurrence.
  h.controller.open({ presentation: 'float' })
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.equal(h.controller.getSnapshot().target, undefined)
  // Leaving main does not auto-open.
  h.setActivePanel('no996.workbench')
  assert.equal(h.controller.getSnapshot().mainActive, false)
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.equal(h.controller.getSnapshot().target, undefined)
})

test('restoreMain navigates to the official main Conversation and clears/retains ownership correctly', () => {
  const h = makeHarness({ revealOnOpenSession: true })
  h.controller.attach()
  h.controller.open({ presentation: 'float' })
  h.controller.restoreMain()
  assert.deepEqual(h.calls.openSession, ['s-main'])
  assert.equal(h.calls.selectPanel.length, 0)
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.equal(h.controller.getSnapshot().target, undefined)
  assert.equal(h.controller.getSnapshot().mainActive, true)

  const noTarget = makeHarness({ rows: {} })
  noTarget.controller.attach()
  noTarget.controller.restoreMain()
  assert.deepEqual(noTarget.calls.selectPanel, [null])

  // If official navigation throws, the dock state is restored for a retry.
  const failing = makeHarness({ rows: { 's-main': { id: 's-main', retainedBy: { mainView: 1 } } } })
  failing.uiWorkspace.openSession = () => { throw new Error('navigation failed') }
  failing.controller.open({ presentation: 'dock' })
  assert.throws(() => failing.controller.restoreMain(), /navigation failed/)
  assert.equal(failing.controller.getSnapshot().mode, 'dock')
  assert.deepEqual(failing.controller.getSnapshot().target, { kind: 'session', sessionId: 's-main' })
})

test('retainTarget forwards the official target and retention options; dispose is idempotent', () => {
  const h = makeHarness()
  const ref = h.controller.retainTarget({ kind: 'session', sessionId: 's-main' })
  assert.equal(ref.sessionId, 's-main')
  assert.deepEqual(h.calls.retain, [{
    target: 's-main',
    options: { source: 'no996ChatDock', facets: { conversation: true } },
  }])
  ref.release()
  assert.deepEqual(h.calls.release, [ref])
  assert.equal(toOfficialSessionTarget({
    kind: 'subagent', parentSessionId: 'p', childSessionId: 'c', subagentMode: 'continuable',
  }).mode, 'continuable')

  let notifications = 0
  const off = h.controller.subscribe(() => { notifications += 1 })
  h.controller.attach()
  h.controller.open({ presentation: 'dock' })
  assert.ok(notifications > 0)
  const count = notifications
  h.controller.dispose()
  h.controller.dispose()
  assert.equal(h.layoutListenerCount(), 0)
  h.controller.close()
  h.controller.setPresentation('float')
  h.controller.syncViewport(600, 500)
  assert.equal(h.controller.getSnapshot().mode, 'dock', 'disposed controller ignores mutations')
  assert.equal(notifications, count, 'disposed controller notifies no more')
  off()
})

test('viewport sync is a no-op when unchanged and clamps/notifies when changed', () => {
  const h = makeHarness()
  let notifications = 0
  h.controller.subscribe(() => { notifications += 1 })
  h.controller.syncViewport(1440, 900)
  assert.equal(notifications, 0)
  h.controller.syncViewport(820, 700)
  assert.equal(notifications, 1)
  assert.equal(h.controller.getSnapshot().viewport.width, 820)
  h.controller.moveFloatTo(-100, -100)
  assert.equal(h.controller.getSnapshot().float.x, CHAT_VIEWPORT_MARGIN)
  assert.equal(h.controller.getSnapshot().float.y, CHAT_VIEWPORT_MARGIN)
})

test('window geometry snapshots remain JSON-serializable and deterministic', () => {
  const state = createChatDockState({ viewport: VIEW })
  const again = createChatDockState({ viewport: VIEW })
  assert.deepEqual(state, again)
  const parsed = JSON.parse(JSON.stringify(state))
  assert.equal(parsed.mode, 'closed')
  assert.equal(parsed.target, undefined)
  assert.equal(parsed.float.width, state.float.width)
  const changed = setChatDockViewport(state, 390, 844)
  assert.equal(changed.narrow, true)
  assert.equal(changed.viewport.width, 390)
})
