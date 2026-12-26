/**
 * Regression tests for the workbench native conversation's page-scoped left
 * docking.
 *
 * No host, browser, network, model, or real Session is used here. The suite:
 * - exercises the pure state model (left slot resolution, width bounds,
 *   fallback reasons, reservation, restore-on-leave, resize/keyboard bounds);
 * - exercises the controller's left-dock API with in-process fakes of the
 *   official sessions/layout/uiWorkspace faces;
 * - bundles the reviewed chat entry and renders the real overlay with
 *   react-dom/server to prove SSR safety, a single outer occurrence, the left
 *   geometry, the mirrored separator, and honest fallback notices;
 * - statically proves the same `conversation.content` host occurrence is used
 *   and the content reserve is applied through the existing column contract.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

import {
  CHAT_DOCK_WIDTH_MAX, CHAT_DOCK_WIDTH_MIN, CHAT_DOCK_RESIZE_MIN,
  CHAT_LEFT_DOCK_CONTENT_FLOOR, CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH,
  CHAT_NARROW_BREAKPOINT,
  chatDockReservation, chatPanelGeometry, chatTargetKey, clampRightDockWidth,
  closeChatDock, createChatDockState, normalizeChatLeftDockOptions, openChatDock,
  releaseChatLeftDock, requestChatLeftDock, resizeChatDock, resolveChatLeftDock,
  setChatDockPresentation, setChatDockViewport, setChatLeftDockMeasure,
  settleChatDockForMain,
} from '../../../plugins/workbench-brand/src/client/chat/state.ts'
import {
  NativeChatDockController,
} from '../../../plugins/workbench-brand/src/client/chat/controller.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const chatDir = resolve(repoRoot, 'plugins/workbench-brand/src/client/chat')
const sourceOf = (name) => readFileSync(join(chatDir, name), 'utf8')
const requireFromRepo = createRequire(resolve(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

const VIEW = { width: 1440, height: 900 }
const SLOT = { phase: 'ready', left: 280, right: 1440 }
const SESSION_TARGET = { kind: 'session', sessionId: 's-main' }

/** Right-docked at 1440: preferredDockWidth = 490, left nav = 280px. */
function dockedRight(viewport = VIEW) {
  let state = createChatDockState({ viewport })
  state = openChatDock(state, { presentation: 'dock', target: SESSION_TARGET })
  return state
}

function dockedLeft(options = {}, slot = SLOT, viewport = VIEW) {
  let state = dockedRight(viewport)
  state = requestChatLeftDock(state, options)
  state = setChatLeftDockMeasure(state, slot)
  return state
}

function reservedRightOfLeft(state) {
  return state.viewport.width - (resolveChatLeftDock(state).left + resolveChatLeftDock(state).width)
}

// ---------------------------------------------------------------------------
// Pure model
// ---------------------------------------------------------------------------

test('a pending left request never moves the dock or changes the target until the host measures a slot', () => {
  const state = dockedRight()
  const before = chatPanelGeometry(state)
  const requested = requestChatLeftDock(state, { width: 420 })
  assert.notEqual(requested, state)
  assert.equal(requested.mode, 'dock')
  assert.equal(requested.target, state.target, 'target identity is preserved')
  assert.equal(chatTargetKey(requested.target), chatTargetKey(state.target))
  assert.equal(requested.leftDock.measure.phase, 'pending')

  const pending = resolveChatLeftDock(requested)
  assert.equal(pending.requested, true)
  assert.equal(pending.available, false)
  assert.equal(pending.reason, 'pending')
  assert.equal(pending.reserve, 0)
  assert.deepEqual(chatPanelGeometry(requested), before, 'pending falls back to the existing right geometry')
  assert.deepEqual(chatDockReservation(requested), { side: 'right', left: 0, right: before.width })
})

test('requesting left never opens, creates, retargets, or re-marks the session', () => {
  // Closed and untouched: still closed, still targetless, width memory unchanged.
  const closed = createChatDockState({ viewport: VIEW })
  const requested = requestChatLeftDock(closed, { width: 380 })
  assert.equal(requested.mode, 'closed')
  assert.equal(requested.target, undefined)
  assert.equal(requested.lastPresentation, 'dock')
  assert.equal(requested.dockWidth, closed.dockWidth)
  assert.ok(requested.leftDock !== undefined)
  const reopened = openChatDock(requested)
  assert.equal(reopened.mode, 'dock')
  assert.equal(reopened.target, undefined)
  assert.equal(resolveChatLeftDock(setChatLeftDockMeasure(reopened, SLOT)).available, true)

  // Open target is the same object; left does not clear or replace it.
  const open = dockedRight()
  const left = setChatLeftDockMeasure(requestChatLeftDock(open), SLOT)
  assert.equal(left.target, open.target)
  assert.equal(left.mode, 'dock')
  assert.equal(left.lastPresentation, 'dock')
  assert.equal(left.leftDock.restore.dockWidth, open.dockWidth)

  // The official main conversation owns placement; requesting left there is a no-op.
  const main = settleChatDockForMain(open, true)
  assert.equal(requestChatLeftDock(main), main)

  // Re-requesting with the same constraints is stable; different width keeps the original restore snapshot.
  const again = requestChatLeftDock(left, {})
  assert.equal(again, left, 'identical request is a no-op')
  const widened = requestChatLeftDock(left, { width: 500 })
  assert.equal(widened.leftDock.restore.dockWidth, open.dockWidth, 'restore snapshot is captured only once')
  assert.equal(widened.target, open.target)
})

test('a measured left slot renders the same docked panel on the left with existing width bounds', () => {
  const state = dockedLeft({ width: 420 })
  const left = resolveChatLeftDock(state)
  assert.equal(left.available, true)
  assert.equal(left.reason, null)
  assert.equal(left.left, 280)
  assert.equal(left.width, 420)
  assert.equal(left.reserve, 420)
  assert.equal(left.maxWidth, CHAT_DOCK_WIDTH_MAX)

  const geometry = chatPanelGeometry(state)
  assert.equal(geometry.presentation, 'dock')
  assert.equal(geometry.placement, 'left')
  assert.equal(geometry.fullscreen, false)
  assert.equal(geometry.x, 280, 'starts at the navigation right edge')
  assert.equal(geometry.width, 420)
  assert.equal(geometry.height, VIEW.height)
  assert.ok(geometry.x >= 280, 'never covers the navigation column')

  // The left dock reserves on the left and explicitly clears the right reservation.
  assert.deepEqual(chatDockReservation(state), { side: 'left', left: 420, right: 0 })
  assert.ok(geometry.x + geometry.width + CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH <= VIEW.width,
    'workbench content keeps its minimum width')
  assert.ok(geometry.width >= CHAT_DOCK_WIDTH_MIN && geometry.width <= CHAT_DOCK_WIDTH_MAX)
})

test('left width defaults follow preferredDockWidth and clamp to dock bounds and the content minimum', () => {
  // 1440px: preferred 490px, available room is 800px, so 490px.
  assert.equal(resolveChatLeftDock(dockedLeft()).width, 490)
  // Above the existing maximum, clamped to 520px.
  assert.equal(resolveChatLeftDock(dockedLeft({ width: 9999 })).width, CHAT_DOCK_WIDTH_MAX)
  // Below the existing minimum, clamped to 340px.
  assert.equal(resolveChatLeftDock(dockedLeft({ width: 10 })).width, CHAT_DOCK_WIDTH_MIN)
  // 1000px - 280px nav - 360px content minimum = 360px maximum.
  const tight = dockedLeft({ width: 490 }, { phase: 'ready', left: 280, right: 1000 })
  const tightLeft = resolveChatLeftDock(tight)
  assert.equal(tightLeft.maxWidth, 360)
  assert.equal(tightLeft.width, 360)
  assert.equal(tightLeft.left + tightLeft.width + CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH, 1000)
  // A page may require more content room.
  const roomy = dockedLeft({ width: 490, minContentWidth: 500 }, { phase: 'ready', left: 280, right: 1200 })
  const roomyLeft = resolveChatLeftDock(roomy)
  assert.equal(roomyLeft.width, 420)
  assert.equal(1200 - (roomyLeft.left + roomyLeft.width), 500)
  assert.ok(reservedRightOfLeft(dockedLeft({ width: 490 })) >= CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH)
  // Page-provided screens are lowered to the floor, never to zero.
  assert.equal(normalizeChatLeftDockOptions({ minContentWidth: 1 }).minContentWidth, CHAT_LEFT_DOCK_CONTENT_FLOOR)
  // Stale measured slots never exceed the live viewport.
  const stale = dockedLeft({ width: 490 }, { phase: 'ready', left: 280, right: 5000 })
  const staleLeft = resolveChatLeftDock(stale)
  assert.equal(staleLeft.available, true)
  assert.ok(staleLeft.left + staleLeft.width <= VIEW.width)
})

test('a slot without enough room or an unsupported host falls back to the usable right dock with a reason', () => {
  // right - left - content min = 260px < 340px minimum.
  const tight = dockedLeft({}, { phase: 'ready', left: 280, right: 900 })
  const tightLeft = resolveChatLeftDock(tight)
  assert.equal(tightLeft.available, false)
  assert.equal(tightLeft.reason, 'insufficient-space')
  const tightGeometry = chatPanelGeometry(tight)
  assert.equal(tightGeometry.placement, 'right')
  assert.equal(tightGeometry.x, VIEW.width - tight.dockWidth)
  assert.equal(tightGeometry.width, tight.dockWidth)
  assert.deepEqual(chatDockReservation(tight), { side: 'right', left: 0, right: tight.dockWidth })

  let unsupported = dockedRight()
  unsupported = requestChatLeftDock(unsupported)
  unsupported = setChatLeftDockMeasure(unsupported, { phase: 'unsupported' })
  assert.equal(resolveChatLeftDock(unsupported).reason, 'host-layout')
  assert.equal(chatPanelGeometry(unsupported).placement, 'right')

  // Non-finite measurements are normalized to unsupported, not to a bogus slot.
  const nonFinite = setChatLeftDockMeasure(requestChatLeftDock(dockedRight()), {
    phase: 'ready', left: Number.NaN, right: 1440,
  })
  assert.deepEqual(nonFinite.leftDock.measure, { phase: 'unsupported' })
  assert.equal(resolveChatLeftDock(nonFinite).reason, 'host-layout')

  // Inverted finite bounds are rejected as invalid.
  const inverted = dockedLeft({}, { phase: 'ready', left: 600, right: 400 })
  assert.equal(resolveChatLeftDock(inverted).reason, 'invalid-bounds')
  assert.equal(chatPanelGeometry(inverted).placement, 'right')

  // Measurement is ignored unless a page requested left placement.
  const plain = dockedRight()
  assert.equal(setChatLeftDockMeasure(plain, SLOT), plain)
})

test('narrow viewports keep the full-screen layer and the breakpoint matches existing constants', () => {
  const narrowViewport = { width: CHAT_NARROW_BREAKPOINT - 1, height: 844 }
  const narrow = dockedLeft({ width: 420 }, { phase: 'ready', left: 0, right: 767 }, narrowViewport)
  const resolution = resolveChatLeftDock(narrow)
  assert.equal(narrow.narrow, true)
  assert.equal(resolution.available, false)
  assert.equal(resolution.reason, 'narrow')
  const geometry = chatPanelGeometry(narrow)
  assert.equal(geometry.presentation, 'dock')
  assert.equal(geometry.fullscreen, true)
  assert.equal(geometry.x, 0)
  assert.equal(geometry.y, 0)
  assert.equal(geometry.width, 767)
  assert.equal(geometry.height, 844)
  assert.deepEqual(chatDockReservation(narrow), { side: 'none', left: 0, right: 0 })

  // Exactly at the breakpoint, a 56px rail leaves enough room for 340px + 360px content.
  const wideEnough = dockedLeft({}, { phase: 'ready', left: 56, right: CHAT_NARROW_BREAKPOINT }, {
    width: CHAT_NARROW_BREAKPOINT, height: 800,
  })
  assert.equal(wideEnough.narrow, false)
  const atBreakpoint = resolveChatLeftDock(wideEnough)
  assert.equal(atBreakpoint.available, true)
  assert.equal(atBreakpoint.width, CHAT_DOCK_WIDTH_MIN)
  assert.equal(atBreakpoint.left, 56)
})

test('leaving restores prior width, side, and presentation memory without touching the session', () => {
  // Prior right dock was resized to 500px.
  let state = resizeChatDock(dockedRight(), 500)
  assert.equal(state.dockWidth, 500)
  const target = state.target
  state = setChatLeftDockMeasure(requestChatLeftDock(state, { width: 380 }), SLOT)
  state = resizeChatDock(state, 460)
  assert.equal(resolveChatLeftDock(state).width, 460, 'left resize is remembered while left')
  assert.equal(state.dockWidth, 500, 'the prior right width is not overwritten by a left resize')

  const left = releaseChatLeftDock(state)
  assert.equal(left.leftDock, undefined)
  assert.equal(left.mode, 'dock', 'an open conversation is not force-closed')
  assert.equal(left.target, target, 'same target object')
  assert.equal(left.dockWidth, 500, 'prior right width restored')
  assert.equal(left.lastPresentation, 'dock')
  const geometry = chatPanelGeometry(left)
  assert.equal(geometry.placement, 'right')
  assert.equal(geometry.x, VIEW.width - 500)
  assert.equal(geometry.width, 500)
  assert.deepEqual(chatDockReservation(left), { side: 'right', left: 0, right: 500 })
  assert.equal(releaseChatLeftDock(left), left, 'release is idempotent')

  // A collapsed prior float memory returns when the page is left while still collapsed.
  let closed = setChatDockPresentation(createChatDockState({ viewport: VIEW }), 'float')
  assert.equal(closed.mode, 'closed')
  assert.equal(closed.lastPresentation, 'float')
  closed = setChatLeftDockMeasure(requestChatLeftDock(closed, { width: 400 }), SLOT)
  closed = openChatDock(closed, { presentation: 'dock', target: SESSION_TARGET })
  assert.equal(chatPanelGeometry(closed).placement, 'left')
  closed = closeChatDock(closed)
  const restored = releaseChatLeftDock(closed)
  assert.equal(restored.mode, 'closed', 'collapsed stays collapsed')
  assert.equal(restored.lastPresentation, 'float', 'pre-entry presentation memory restored')
  assert.equal(restored.target, closed.target, 'collapsed keeps its retained target')
  assert.equal(openChatDock(restored).mode, 'float')

  // A prior open float keeps floating when the page requests left.
  const floating = setChatLeftDockMeasure(
    requestChatLeftDock(openChatDock(createChatDockState({ viewport: VIEW }), { presentation: 'float', target: SESSION_TARGET })),
    SLOT,
  )
  assert.equal(chatPanelGeometry(floating).placement, 'float')
  assert.deepEqual(chatDockReservation(floating), { side: 'none', left: 0, right: 0 })
  const afterFloat = releaseChatLeftDock(floating)
  assert.equal(afterFloat.mode, 'float')
  assert.equal(afterFloat.target, floating.target)
})

test('collapse, float, dock-back, resize, and keyboard bounds survive the left arrangement', () => {
  let state = dockedLeft({ width: 420 })
  const target = state.target

  // Collapse and reopen: same target, still left, no new request needed.
  const collapsed = closeChatDock(state)
  assert.equal(collapsed.mode, 'closed')
  assert.equal(collapsed.target, target)
  assert.deepEqual(chatDockReservation(collapsed), { side: 'none', left: 0, right: 0 })
  state = openChatDock(collapsed)
  assert.equal(state.mode, 'dock')
  assert.equal(chatPanelGeometry(state).placement, 'left')

  // Float and dock back: the docked side remains left while the policy is active.
  const floated = setChatDockPresentation(state, 'float')
  assert.equal(floated.mode, 'float')
  assert.equal(chatPanelGeometry(floated).placement, 'float')
  assert.deepEqual(chatDockReservation(floated), { side: 'none', left: 0, right: 0 })
  assert.equal(floated.target, target)
  const back = setChatDockPresentation(floated, 'dock')
  assert.equal(back.mode, 'dock')
  assert.equal(chatPanelGeometry(back).placement, 'left')
  assert.equal(chatPanelGeometry(back).width, 420)
  assert.equal(back.target, target)

  // Pointer/keyboard resize stays inside [min, min(520, slot - nav - content min)].
  let resized = resizeChatDock(back, 9999)
  assert.equal(resolveChatLeftDock(resized).width, CHAT_DOCK_WIDTH_MAX)
  resized = resizeChatDock(resized, 1)
  assert.equal(resolveChatLeftDock(resized).width, CHAT_DOCK_WIDTH_MIN)
  resized = resizeChatDock(resized, 385.4)
  assert.equal(resolveChatLeftDock(resized).width, 385)
  assert.equal(resized.target, target, 'resize never retargets')
  // Non-finite resize input is ignored.
  assert.equal(resizeChatDock(resized, Number.NaN), resized)
  // The workbench content minimum is preserved for every allowed left width.
  for (const candidate of [0, 340, 400, 520, 5000]) {
    const next = resolveChatLeftDock(resizeChatDock(resized, candidate))
    assert.ok(next.left + next.width + CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH <= SLOT.right)
  }

  // The right-dock resize bounds reuse the pre-existing drag limits.
  assert.equal(clampRightDockWidth(1, 1440), CHAT_DOCK_RESIZE_MIN)
  assert.equal(clampRightDockWidth(9999, 1440), Math.round(1440 * 0.65))
  assert.equal(clampRightDockWidth(9999, 390), CHAT_DOCK_RESIZE_MIN)

  // While a left request is falling back to the right, resizing the visible
  // fallback updates the width that leaving will restore.
  let fallback = resizeChatDock(dockedRight(), 500)
  fallback = requestChatLeftDock(fallback, { width: 420 })
  fallback = setChatLeftDockMeasure(fallback, { phase: 'ready', left: 280, right: 900 })
  assert.equal(resolveChatLeftDock(fallback).reason, 'insufficient-space')
  fallback = resizeChatDock(fallback, 430)
  assert.equal(fallback.dockWidth, 430)
  assert.equal(fallback.leftDock.restore.dockWidth, 430)
  assert.equal(releaseChatLeftDock(fallback).dockWidth, 430)

  // Left resize only applies while the left placement is actually available.
  const leftFallback = setChatLeftDockMeasure(requestChatLeftDock(resized, { width: 420 }), {
    phase: 'ready', left: 280, right: 900,
  })
  assert.equal(resolveChatLeftDock(leftFallback).available, false)
  const rightFallbackResize = resizeChatDock(leftFallback, 360)
  assert.equal(resolveChatLeftDock(rightFallbackResize).available, false)
  assert.equal(rightFallbackResize.dockWidth, 360)
})

test('viewport changes fall back when space shrinks and recover after a fresh measurement', () => {
  let state = dockedLeft({}, SLOT)
  assert.equal(resolveChatLeftDock(state).available, true)
  assert.equal(resolveChatLeftDock(state).width, 490)

  // Shrink first: the stale slot (left 280 .. right 1440) now exceeds the viewport.
  state = setChatDockViewport(state, 900, 800)
  const stale = resolveChatLeftDock(state)
  assert.equal(stale.available, false)
  assert.equal(stale.reason, 'insufficient-space')
  assert.equal(chatPanelGeometry(state).placement, 'right')
  assert.deepEqual(chatDockReservation(state), { side: 'right', left: 0, right: state.dockWidth })

  // The overlay re-measures the real slot: 56px collapsed rail to 900px content edge.
  state = setChatLeftDockMeasure(state, { phase: 'ready', left: 56, right: 900 })
  const fresh = resolveChatLeftDock(state)
  assert.equal(fresh.available, true)
  assert.equal(fresh.left, 56)
  assert.equal(fresh.width, 340, 'preferredDockWidth at 900px, clamped by the existing minimum')
  assert.ok(fresh.left + fresh.width + CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH <= 900)
  assert.equal(chatPanelGeometry(state).placement, 'left')

  // Widen again and re-measure: default preferred width follows the viewport.
  state = setChatDockViewport(state, 1920, 1080)
  state = setChatLeftDockMeasure(state, { phase: 'ready', left: 280, right: 1920 })
  assert.equal(resolveChatLeftDock(state).width, CHAT_DOCK_WIDTH_MAX)
  assert.equal(chatPanelGeometry(state).x, 280)

  // Leaving from the narrow state restores the pre-entry right width.
  const released = releaseChatLeftDock(state)
  assert.equal(released.leftDock, undefined)
  assert.equal(released.dockWidth, dockedRight().dockWidth, 'the original preferred width memory is restored')
})

test('entering the official main conversation clears the left arrangement and never auto-reopens', () => {
  const left = dockedLeft({ width: 420 })
  const settled = settleChatDockForMain(left, true)
  assert.equal(settled.mode, 'closed')
  assert.equal(settled.target, undefined)
  assert.equal(settled.mainActive, true)
  assert.equal(settled.leftDock, undefined)
  const idleAgain = settleChatDockForMain(settled, true)
  assert.equal(idleAgain, settled, 'repeated sync is stable')
  const back = settleChatDockForMain(settled, false)
  assert.equal(back.mainActive, false)
  assert.equal(back.mode, 'closed')
  assert.equal(back.leftDock, undefined, 'leaving main does not silently restore a left slot')

  // JSON shape stays serializable while the arrangement is active.
  const parsed = JSON.parse(JSON.stringify(left))
  assert.deepEqual(parsed, left)
})

// ---------------------------------------------------------------------------
// Controller face
// ---------------------------------------------------------------------------

function makeHarness(options = {}) {
  let activePanelId = options.activePanelId ?? 'no996.workbench'
  const rows = options.rows ?? { 's-main': { id: 's-main', retainedBy: { mainView: 1 } } }
  const layoutListeners = new Set()
  const layout = {
    panelInfo: {
      getSnapshot: () => ({ activePanelId }),
      subscribe(listener) {
        layoutListeners.add(listener)
        return () => layoutListeners.delete(listener)
      },
    },
    selectPanel(panelId) {
      calls.selectPanel.push(panelId)
      activePanelId = panelId
      for (const listener of [...layoutListeners]) listener()
    },
  }
  const calls = { retain: [], release: [], openSession: [], selectPanel: [] }
  const sessions = {
    list: { getSnapshot: () => ({ byId: rows }) },
    retain(target, retainOptions) {
      calls.retain.push({ target, options: retainOptions })
      const ref = {
        sessionId: typeof target === 'string' ? target : target.childSessionId,
        ready: Promise.resolve({}),
        release() { calls.release.push(ref) },
      }
      return ref
    },
  }
  const uiWorkspace = {
    openSession(target) {
      calls.openSession.push(target)
      activePanelId = null
      for (const listener of [...layoutListeners]) listener()
    },
  }
  const controller = new NativeChatDockController({
    sessions,
    layout,
    uiWorkspace,
    initialViewport: options.viewport ?? VIEW,
    getActiveElement: () => null,
  })
  return {
    controller, layout, sessions, uiWorkspace, calls,
    setActivePanel(panelId) {
      activePanelId = panelId
      for (const listener of [...layoutListeners]) listener()
    },
  }
}

test('controller exposes left docking without retaining, sending, creating, or navigating', () => {
  const h = makeHarness()
  h.controller.attach()
  // The controller's internal left-dock face is available to the overlay.
  assert.equal(typeof h.controller.setLeftDockMeasure, 'function')
  assert.equal(typeof h.controller.resizeDock, 'function')
  assert.equal(typeof h.controller.requestLeftDock, 'function')
  assert.equal(typeof h.controller.releaseLeftDock, 'function')

  h.controller.open({ presentation: 'dock', target: 's-main', label: '文案岗' })
  const opened = h.controller.getSnapshot()
  assert.equal(opened.mode, 'dock')
  let notifications = 0
  h.controller.subscribe(() => { notifications += 1 })

  h.controller.requestLeftDock({ width: 400 })
  const requested = h.controller.getSnapshot()
  assert.equal(requested.target, opened.target, 'target untouched')
  assert.equal(requested.mode, 'dock', 'mode untouched')
  assert.equal(chatTargetKey(requested.target), 'session:s-main')
  assert.equal(resolveChatLeftDock(requested).reason, 'pending')
  assert.equal(chatPanelGeometry(requested).placement, 'right')
  assert.ok(notifications > 0)

  h.controller.setLeftDockMeasure(SLOT)
  const placed = h.controller.getSnapshot()
  assert.equal(placed.target, opened.target)
  assert.equal(chatPanelGeometry(placed).placement, 'left')
  assert.equal(resolveChatLeftDock(placed).width, 400)
  assert.equal(chatPanelGeometry(placed).x, 280)

  h.controller.resizeDock(470)
  assert.equal(resolveChatLeftDock(h.controller.getSnapshot()).width, 470)
  assert.equal(h.controller.getSnapshot().target, opened.target)
  // Out-of-bounds resize clamps instead of growing the dock over the content minimum.
  h.controller.resizeDock(9999)
  assert.equal(resolveChatLeftDock(h.controller.getSnapshot()).width, CHAT_DOCK_WIDTH_MAX)

  h.controller.setPresentation('float')
  assert.equal(chatPanelGeometry(h.controller.getSnapshot()).placement, 'float')
  h.controller.setPresentation('dock')
  assert.equal(chatPanelGeometry(h.controller.getSnapshot()).placement, 'left')

  h.controller.releaseLeftDock()
  const released = h.controller.getSnapshot()
  assert.equal(released.leftDock, undefined)
  assert.equal(chatPanelGeometry(released).placement, 'right')
  assert.equal(released.target, opened.target, 'the exact same target survives leave')
  assert.equal(released.mode, 'dock')
  assert.equal(released.dockWidth, opened.dockWidth, 'prior right width restored')
  assert.deepEqual(h.calls.openSession, [], 'left docking never navigates')
  assert.deepEqual(h.calls.retain, [], 'the controller never retains or creates a session itself')
  assert.deepEqual(h.calls.selectPanel, [], 'left docking never switches panels')

  // Once disposed, later left-dock calls are ignored.
  h.controller.dispose()
  const frozen = h.controller.getSnapshot()
  h.controller.requestLeftDock({ width: 420 })
  assert.equal(h.controller.getSnapshot(), frozen)
})

test('entering main with a left arrangement closes it and releases the target through the layout', () => {
  const h = makeHarness()
  h.controller.attach()
  h.controller.open({ presentation: 'dock', target: 's-main' })
  h.controller.requestLeftDock({ width: 420 })
  h.controller.setLeftDockMeasure(SLOT)
  assert.equal(chatPanelGeometry(h.controller.getSnapshot()).placement, 'left')

  h.setActivePanel(null)
  const main = h.controller.getSnapshot()
  assert.equal(main.mainActive, true)
  assert.equal(main.mode, 'closed')
  assert.equal(main.target, undefined)
  assert.equal(main.leftDock, undefined)

  // Opening while main is active still cannot mount a second occurrence.
  h.controller.open({ presentation: 'dock' })
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  h.setActivePanel('no996.workbench')
  assert.equal(h.controller.getSnapshot().mode, 'closed')
  assert.equal(h.controller.getSnapshot().leftDock, undefined)
})

// ---------------------------------------------------------------------------
// Overlay SSR, bundle, and source-level invariants
// ---------------------------------------------------------------------------

const primitivesStub = {
  name: 'chat-left-dock-stub',
  setup(builder) {
    builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'chat-left-dock-stubs',
    }))
    builder.onResolve({ filter: /^lucide-react$/ }, () => ({
      path: 'lucide-react',
      namespace: 'chat-left-dock-stubs',
    }))
    builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-dockkit\/client$/ }, () => ({
      path: 'dockkit',
      namespace: 'chat-left-dock-stubs',
    }))
    const lucideIcons = [
      'Columns2', 'Compass', 'LayoutGrid', 'Maximize2', 'MessageSquare', 'PanelRightClose', 'Plus',
      'CheckCircle2', 'ChevronDown', 'ChevronRight', 'Folder', 'Loader2', 'MinusCircle', 'Square', 'XCircle',
      'Copy', 'ExternalLink', 'List', 'MoreHorizontal', 'RefreshCw',
    ]
    builder.onLoad({ filter: /.*/, namespace: 'chat-left-dock-stubs' }, (args) => ({
      loader: 'js',
      contents: args.path === 'lucide-react'
        ? lucideIcons.map((name) => `export const ${name} = () => null;`).join('\n')
        : args.path === 'dockkit'
          ? [
              'export const FLOAT_MIN_SIZE = { width: 360, height: 260 };',
              'export const resizedRect = (rect, dx, dy) => ({ width: (rect?.width ?? 0) + dx, height: (rect?.height ?? 0) + dy });',
            ].join('\n')
          : [
              'export const Tooltip = ({ children }) => children ?? null;',
              'export const Modal = () => null;',
              'export const Switch = () => null;',
              'export const IconCheckOutlineRegular = () => null;',
              'export const IconChevronDownOutlineRegular = () => null;',
              'export const IconChevronLeftOutlineRegular = () => null;',
              'export const IconChevronRightOutlineRegular = () => null;',
              'export const IconCloseOutlineRegular = () => null;',
              'export const IconInfoOutlineRegular = () => null;',
              'export const IconSearchOutlineRegular = () => null;',
              'export const IconWarningOutlineRegular = () => null;',
            ].join('\n'),
    }))
  },
}

async function bundleChat() {
  const result = await build({
    entryPoints: [join(chatDir, 'index.ts')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
    plugins: [primitivesStub],
    metafile: true,
    logLevel: 'silent',
  })
  assert.deepEqual(
    Object.keys(result.metafile.inputs).filter((input) => !(input.includes('src/client/chat')
      || input.includes('shared/workbench-ui/client/')
      || input === 'shared/team-presets.ts'
      || input === 'shared/task-routing-rules.ts'
      || input === 'plugins/workbench-brand/src/client/tokens.ts'
      || input.startsWith('chat-left-dock-stubs:'))),
    [],
    'the chat entry bundles only reviewed sources',
  )
  return result.outputFiles[0].text
}

function createOverlayHarness(chatBundle) {
  const deps = {
    sessions: {
      list: { getSnapshot: () => ({ byId: { 's-main': { id: 's-main', retainedBy: { mainView: 1 } } } }) },
      retain() { return { ready: Promise.resolve(), release() {} } },
    },
    layout: {
      panelInfo: {
        getSnapshot: () => ({ activePanelId: 'studio:titles' }),
        subscribe: () => () => {},
      },
      selectPanel() {},
    },
    uiWorkspace: { openSession() {} },
    initialViewport: { width: 1440, height: 900 },
    getActiveElement: () => null,
  }
  const controller = new chatBundle.NativeChatDockController(deps)
  const FakeSessionProvider = ({ children }) => React.createElement('div', { 'data-fake-provider': '' }, children)
  const render = () => renderToStaticMarkup(React.createElement(chatBundle.ChatDockOverlay, {
    controller,
    SessionProvider: FakeSessionProvider,
    renderSlot: (key) => React.createElement('div', { 'data-fake-host': key }),
  }))
  return { controller, render }
}

let chatBundlePromise = null
function loadChatBundle() {
  chatBundlePromise ??= bundleChat().then((code) => {
    const module = { exports: {} }
    new Function('require', 'module', 'exports', code)((specifier) => requireFromRepo(specifier), module, module.exports)
    return module.exports
  })
  return chatBundlePromise
}

test('overlay SSR renders one left-docked occurrence and honest right/full-screen fallbacks', async () => {
  const bundle = await loadChatBundle()
  const { controller, render } = createOverlayHarness(bundle)

  // Closed / targetless: nothing to render.
  assert.equal(render(), '')

  controller.open({ presentation: 'dock', target: 's-main', label: '文案岗' })
  const baseline = render()
  assert.ok(baseline.includes('data-presentation="dock"'))
  assert.ok(baseline.includes('data-placement="right"'))
  assert.ok(baseline.includes('right:0'))
  assert.ok(baseline.includes('width:490px'))
  assert.equal(baseline.includes('data-no996-chat-placement-note'), false)
  assert.equal((baseline.match(/data-no996-chat-panel=""/g) ?? []).length, 1, 'one outer occurrence')
  assert.equal((baseline.match(/data-no996-chat-root=""/g) ?? []).length, 1)

  // Request but no measurement yet: the server/pending fallback is the existing right dock, no notice.
  controller.requestLeftDock({ width: 420 })
  const pending = render()
  assert.ok(pending.includes('data-placement="right"'))
  assert.ok(pending.includes('width:490px'))
  assert.equal(pending.includes('data-no996-chat-placement-note'), false)
  assert.equal(pending.includes('data-no996-chat-panel=""'), true)

  // Measured left geometry: same panel, mirrored position, live separator.
  controller.setLeftDockMeasure(SLOT)
  const leftHtml = render()
  assert.ok(leftHtml.includes('data-presentation="dock"'))
  assert.ok(leftHtml.includes('data-placement="left"'))
  assert.ok(leftHtml.includes('left:280px'))
  assert.ok(leftHtml.includes('width:420px'))
  assert.equal(leftHtml.includes('right:0'), false, 'left dock never also pins to the right edge')
  assert.equal(leftHtml.includes('data-no996-chat-placement-note'), false)
  assert.equal(leftHtml.includes('aria-label="调整左侧对话宽度"'), true)
  assert.equal(leftHtml.includes('aria-valuenow="420"'), true)
  assert.equal(leftHtml.includes('aria-label="收起左栏"'), true)
  assert.ok(leftHtml.includes('文案岗'), 'target label preserved')
  assert.equal((leftHtml.match(/data-no996-chat-panel=""/g) ?? []).length, 1)
  assert.equal((leftHtml.match(/<section/g) ?? []).length, 1, 'the single panel section is not duplicated')

  // Floating from left and docking back keep the same occurrence and offer "贴回左栏".
  controller.setPresentation('float')
  const floatHtml = render()
  assert.ok(floatHtml.includes('data-presentation="float"'))
  assert.ok(floatHtml.includes('data-placement="float"'))
  assert.ok(floatHtml.includes('贴回左栏'), 'dock-back names the left slot')
  assert.ok(floatHtml.includes('文案岗'))
  controller.setPresentation('dock')
  const backHtml = render()
  assert.ok(backHtml.includes('data-placement="left"'))
  assert.ok(backHtml.includes('left:280px'))
  assert.ok(backHtml.includes('width:420px'))

  // Insufficient room: honest right-dock fallback with a status note.
  controller.setLeftDockMeasure({ phase: 'ready', left: 280, right: 900 })
  const tooTight = render()
  assert.ok(tooTight.includes('data-placement="right"'))
  assert.ok(tooTight.includes('right:0'))
  assert.ok(tooTight.includes('width:490px'))
  assert.ok(tooTight.includes('data-no996-chat-placement-note="insufficient-space"'))
  assert.ok(tooTight.includes('role="status"'))
  assert.ok(tooTight.includes('当前剩余空间不足'))
  assert.ok(tooTight.includes('文案岗'), 'fallback keeps the same session label')

  // Unsupported host layout also falls back honestly.
  controller.setLeftDockMeasure({ phase: 'unsupported' })
  const unsupported = render()
  assert.ok(unsupported.includes('data-placement="right"'))
  assert.ok(unsupported.includes('data-no996-chat-placement-note="host-layout"'))
  assert.ok(unsupported.includes('当前宿主布局无法提供左栏位置'))

  // Narrow viewport: full-screen layer keeps the note explaining the temporary mode.
  controller.syncViewport(390, 844)
  const narrow = render()
  assert.ok(narrow.includes('data-fullscreen="true"'))
  assert.ok(narrow.includes('data-no996-chat-placement-note="narrow"'))
  assert.ok(narrow.includes('窗口较窄'))
  assert.equal(narrow.includes('aria-label="调整左侧对话宽度"'), false)
  assert.ok(narrow.includes('aria-label="收起右栏"'), 'full-screen layer does not claim a left slot')

  // Widen and re-measure: left returns automatically; releasing restores the prior right geometry.
  controller.syncViewport(1440, 900)
  controller.setLeftDockMeasure(SLOT)
  assert.ok(render().includes('data-placement="left"'))
  controller.releaseLeftDock()
  const restored = render()
  assert.ok(restored.includes('data-placement="right"'))
  assert.ok(restored.includes('right:0'))
  assert.ok(restored.includes('width:490px'))
  assert.equal(restored.includes('data-no996-chat-placement-note'), false)
  assert.ok(restored.includes('文案岗'), 'the same target remains targeted after leaving left')

  // Collapse + reopen after release still uses the restored right presentation.
  controller.close()
  const collapsed = render()
  assert.ok(collapsed.includes('hidden=""') || /\bhidden\b/.test(collapsed))
  assert.ok(collapsed.includes('inert'))
  assert.ok(collapsed.includes('aria-hidden="true"'))
  controller.open({ presentation: 'dock' })
  const reopened = render()
  assert.ok(reopened.includes('data-placement="right"'))
  assert.ok(reopened.includes('right:0'))

  controller.dispose()
})

test('the page-scoped left-dock hook is SSR-safe and never requests placement during server render', async () => {
  const bundle = await loadChatBundle()
  const { controller } = createOverlayHarness(bundle)
  let requestedDuringSsr = 0
  const handle = {
    getSnapshot: () => controller.getSnapshot(),
    subscribe: (listener) => controller.subscribe(listener),
    requestLeftDock() { requestedDuringSsr += 1 },
    releaseLeftDock() { requestedDuringSsr += 1 },
  }
  function Probe() {
    const left = bundle.useNativeChatLeftDock(handle, true, { width: 400 })
    return React.createElement('span', {
      'data-left-dock': `${left.requested}:${left.available}:${left.reason ?? 'none'}`,
    })
  }
  const html = renderToStaticMarkup(React.createElement(Probe))
  assert.equal(html, '<span data-left-dock="false:false:none"></span>')
  assert.equal(requestedDuringSsr, 0, 'server render has no layout effect and therefore no page request')

  // A missing or legacy handle degrades to the empty SSR snapshot instead of throwing.
  function LegacyProbe() {
    const left = bundle.useNativeChatLeftDock(null, true)
    return React.createElement('span', { 'data-left-dock': `${left.requested}:${left.available}` })
  }
  assert.equal(renderToStaticMarkup(React.createElement(LegacyProbe)), '<span data-left-dock="false:false"></span>')
  controller.dispose()
})

test('the same official occurrence and host slot are reused for left placement', () => {
  const overlay = sourceOf('NativeChatDock.tsx')
  const stripComments = (text) => text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
  assert.equal((overlay.match(/renderSlot\('no996\.chat\.host'/g) ?? []).length, 1,
    'exactly one official conversation host slot call')
  assert.equal((overlay.match(/<SessionProvider\b/g) ?? []).length, 1,
    'exactly one SessionProvider occurrence')
  assert.ok(overlay.includes('<SessionProvider key={targetKey} session={retained.reference}>'),
    'the provider key is only the target key, never the dock side')
  assert.equal((overlay.match(/data-no996-chat-panel=/g) ?? []).length, 1,
    'one docked/floating panel section')
  assert.equal(overlay.includes('<textarea'), false)
  assert.equal(overlay.includes('contentEditable'), false)
  assert.equal(stripComments(overlay).includes('conversation.content'), false,
    'only ConversationHost mounts the factory')
  assert.ok(overlay.includes('chatDockReservation('))
  assert.ok(overlay.includes("root.style.setProperty('--no996-split-width'"))
  assert.ok(overlay.includes("root.style.setProperty('--no996-split-left-width'"))
  assert.ok(overlay.includes("content.style.marginLeft = `${leftWidth}px`"))
  assert.ok(overlay.includes('controller.setLeftDockMeasure(measureLeftDockSlot())'))
  assert.ok(overlay.includes('controller.resizeDock('))
  for (const forbidden of ['setDraft', 'submit()', 'cancel()', 'addAttachments', 'conversation.input', 'sessions.retain']) {
    assert.equal(overlay.includes(forbidden), false, `overlay must not call ${forbidden}`)
  }

  const register = sourceOf('register.ts')
  assert.ok(register.includes('requestLeftDock: (options) => controller.requestLeftDock(options)'))
  assert.ok(register.includes('releaseLeftDock: () => controller.releaseLeftDock()'))
  assert.equal((register.match(/fetch\('/g) ?? []).length, 1, 'still only the official session/create request')

  const css = sourceOf('chat-dock.css')
  assert.ok(css.includes('.no996-chat-panel[data-presentation="dock"][data-placement="left"]'))
  assert.ok(css.includes('.no996-chat-placementNote'))
  assert.ok(css.includes('right: -3px'), 'left resize separator mirrors to the content edge')

  const hook = sourceOf('useNativeChatDock.ts')
  assert.ok(hook.includes('export function useNativeChatLeftDock('))
  assert.ok(hook.includes('handle.requestLeftDock('))
  assert.ok(hook.includes('handle.releaseLeftDock?.()'))
  assert.ok(hook.includes('resolveChatLeftDock(state)'))
  assert.equal(hook.includes('chatDock.open('), false, 'the left-dock hook never opens or creates a session')
})
