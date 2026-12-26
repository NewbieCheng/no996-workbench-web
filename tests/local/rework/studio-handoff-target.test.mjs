/**
 * Deterministic no-browser tests for Studio handoff targeting.
 *
 * They exercise the real pure handoff orchestrator against a fake chat dock
 * and a synthetic draft writer: no DSH host, Session creation, network, model,
 * browser, or user data is involved.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { placeDraftInOfficialChat } from '../../../plugins/workbench-brand/src/client/studio-handoff-target.ts'
import { handoffDraft } from '../../../plugins/workbench-brand/src/client/studios/restored/shared/shell/handoff.ts'

const SESSION = (sessionId) => ({ kind: 'session', sessionId })

function makeDock({ initial, onOpen } = {}) {
  let snapshot = initial ?? { mode: 'closed', mainActive: false, target: undefined }
  const opens = []
  return {
    opens,
    getSnapshot: () => snapshot,
    setSnapshot: (next) => { snapshot = next },
    chatDock: {
      open(options) {
        opens.push(options)
        if (onOpen) snapshot = onOpen(options, snapshot) ?? snapshot
        else if (typeof options.target === 'string') {
          snapshot = { ...snapshot, mode: options.presentation ?? 'dock', target: SESSION(options.target) }
        }
      },
      getSnapshot: () => snapshot,
    },
  }
}

test('explicit verified Session is the only target opened, confirmed and written', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('wrong-origin') },
  })
  const writes = []
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return true },
    draftText: '选中的原文\n请只改这里',
    targetSessionId: 'target-page-session',
    requireTarget: true,
  })
  assert.equal(result.placed, true)
  assert.equal(result.targeted, true)
  assert.equal(result.sessionId, 'target-page-session')
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'target-page-session' }])
  assert.deepEqual(writes, [['target-page-session', '选中的原文\n请只改这里']])
})

test('an already open dock target is preserved explicitly instead of re-resolving best host', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('current-origin') },
  })
  const writes = []
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId) => { writes.push(sessionId); return true },
    draftText: 'draft',
  })
  assert.equal(result.placed, true)
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'current-origin' }])
  assert.deepEqual(writes, ['current-origin'])
})

test('waits for the official binding after opening, then writes once to the confirmed Session', async () => {
  const dock = makeDock()
  let clock = 0
  let waits = 0
  const writes = []
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => {
      writes.push([sessionId, text])
      return writes.length >= 3
    },
    draftText: 'late-binding draft',
    targetSessionId: 'target-late',
    requireTarget: true,
    timeoutMs: 200,
    pollMs: 10,
    now: () => clock,
    wait: async (ms) => { waits += 1; clock += ms },
  })
  assert.equal(result.placed, true)
  assert.equal(waits, 2)
  assert.deepEqual(writes, [
    ['target-late', 'late-binding draft'],
    ['target-late', 'late-binding draft'],
    ['target-late', 'late-binding draft'],
  ])
})

test('a retarget during the wait aborts before any write to the new Session', async () => {
  const dock = makeDock()
  let clock = 0
  const writes = []
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId) => { writes.push(sessionId); return false },
    draftText: 'draft',
    targetSessionId: 'target-origin',
    requireTarget: true,
    timeoutMs: 500,
    pollMs: 20,
    now: () => clock,
    wait: async (ms) => {
      clock += ms
      dock.setSnapshot({ mode: 'dock', mainActive: false, target: SESSION('someone-else') })
    },
  })
  assert.equal(result.placed, false)
  assert.equal(result.targeted, true)
  assert.equal(result.reason, 'unconfirmed')
  assert.deepEqual(writes, ['target-origin'], 'never writes to the newly selected Session')
})

test('unconfirmed, closed, main-active or malformed targets never reach writeDraft', async () => {
  for (const onOpen of [
    // The host refused the target and left the previous target in place.
    (_options, snapshot) => snapshot,
    // The dock immediately collapsed.
    (options) => ({ mode: 'closed', mainActive: false, target: SESSION(options.target) }),
    // The official main conversation took over.
    (options) => ({ mode: 'dock', mainActive: true, target: SESSION(options.target) }),
    // A subagent target can never be used as an ordinary draft destination.
    () => ({ mode: 'dock', mainActive: false, target: { kind: 'subagent', parentSessionId: 'p', childSessionId: 'c' } }),
  ]) {
    const dock = makeDock({
      initial: { mode: 'closed', mainActive: false, target: undefined },
      onOpen,
    })
    let writes = 0
    const result = await placeDraftInOfficialChat({
      chatDock: dock.chatDock,
      writeDraft: () => { writes += 1; return true },
      draftText: 'draft',
      targetSessionId: 'target-exact',
      requireTarget: true,
      timeoutMs: 100,
      pollMs: 10,
      now: () => 0,
      wait: async () => {},
    })
    assert.equal(result.placed, false)
    assert.equal(result.targeted, true)
    assert.equal(writes, 0, 'no write is attempted without an exact confirmed target')
  }
})

test('explicit whitespace target is rejected without opening or falling back', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('current-origin') },
  })
  let writes = 0
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: () => { writes += 1; return true },
    draftText: 'draft',
    targetSessionId: '   ',
    requireTarget: true,
  })
  assert.equal(result.placed, false)
  assert.equal(result.reason, 'missing-target')
  assert.deepEqual(dock.opens, [])
  assert.equal(writes, 0)
})

test('targeted rewrites without a known ordinary Session refuse instead of creating or guessing', async () => {
  for (const initial of [
    { mode: 'closed', mainActive: false, target: undefined },
    { mode: 'dock', mainActive: false, target: { kind: 'subagent', parentSessionId: 'p', childSessionId: 'c' } },
  ]) {
    const dock = makeDock({ initial })
    let writes = 0
    const result = await placeDraftInOfficialChat({
      chatDock: dock.chatDock,
      writeDraft: () => { writes += 1; return true },
      draftText: 'targeted rewrite',
      requireTarget: true,
    })
    assert.equal(result.placed, false)
    assert.equal(result.targeted, true)
    assert.equal(result.reason, 'missing-target')
    assert.deepEqual(dock.opens, [], 'does not ask the host to open or create anything')
    assert.equal(writes, 0)
  }
})

test('legacy untargeted handoffs keep best-host opening and write only to the actual returned Session', async () => {
  const dock = makeDock()
  dock.chatDock.open = (options) => {
    dock.opens.push(options)
    dock.setSnapshot({ mode: 'dock', mainActive: false, target: SESSION('host-chosen') })
  }
  const writes = []
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return true },
    draftText: 'whole draft',
  })
  assert.equal(result.placed, true)
  assert.equal(result.targeted, false)
  assert.equal(result.sessionId, 'host-chosen')
  assert.deepEqual(dock.opens, [{ presentation: 'dock' }], 'legacy call keeps no explicit target')
  assert.deepEqual(writes, [['host-chosen', 'whole draft']])
})

test('legacy targetless host that opens nothing writes no draft and reports failure', async () => {
  const dock = makeDock()
  let writes = 0
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: () => { writes += 1; return true },
    draftText: 'whole draft',
  })
  assert.equal(result.placed, false)
  assert.equal(result.targeted, false)
  assert.equal(result.reason, 'unconfirmed')
  assert.deepEqual(dock.opens, [{ presentation: 'dock' }])
  assert.equal(writes, 0)
})

test('a writer that never accepts the target draft is retried only for the confirmed target', async () => {
  const dock = makeDock()
  let clock = 0
  const writes = []
  const result = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId) => { writes.push(sessionId); return false },
    draftText: 'blocked draft',
    targetSessionId: 'target-busy',
    requireTarget: true,
    timeoutMs: 30,
    pollMs: 10,
    now: () => clock,
    wait: async (ms) => { clock += ms },
  })
  assert.equal(result.placed, false)
  assert.equal(result.reason, 'write-failed')
  assert.ok(writes.length >= 2)
  assert.equal(writes.every((sessionId) => sessionId === 'target-busy'), true)
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'target-busy' }])
})

test('handoffDraft forwards an explicit page Session as the optional second argument only when present', async () => {
  const calls = []
  const actions = {
    async bringToConversation(...args) {
      calls.push(args)
      return true
    },
  }
  const base = {
    pageId: 'xiaohongshu',
    methodId: 'xiaohongshu-region-target',
    title: '春茶上新',
    draftText: '选区说明',
  }
  assert.equal(await handoffDraft(actions, base), true)
  assert.equal(calls[0].length, 1, 'existing one-argument callback contract is preserved')
  assert.equal(await handoffDraft(actions, { ...base, targetSessionId: 'page-session-2' }), true)
  assert.equal(calls[1].length, 2)
  assert.deepEqual(calls[1][1], { targetSessionId: 'page-session-2' })
  assert.equal(calls[1][0].draftText, '选区说明')
  assert.equal(await handoffDraft(actions, { ...base, targetSessionId: '  ' }), true)
  assert.equal(calls[2].length, 1, 'an empty Session falls back to the existing call shape')
})

test('page region call sites pass their verified Session into the shared handoff', () => {
  const xhs = readFileSync(fileURLToPath(new URL(
    '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/page-target.ts', import.meta.url,
  )), 'utf8')
  assert.match(xhs, /methodId: 'xiaohongshu-region-target'[\s\S]*targetSessionId: page\.sessionId[\s\S]*mode: 'rewrite'/)
  const visual = readFileSync(fileURLToPath(new URL(
    '../../../plugins/workbench-brand/src/client/studios/restored/visual-chat/VisualTwoPane.tsx', import.meta.url,
  )), 'utf8')
  assert.match(visual, /methodId: 'visual-region-target'[\s\S]*targetSessionId: session\.sessionId[\s\S]*mode: 'rewrite'/)
})
