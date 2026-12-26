/**
 * Deterministic offline tests for C02 handoff outcomes.
 *
 * Three-state result contract:
 * - placed: the injected draft writer accepted the text for the confirmed
 *   target Session;
 * - copied: clipboard-only fallback, explicitly NOT placed;
 * - failed: rejected; caller inputs/drafts remain untouched.
 *
 * Strict rewrite/targeted handoffs must carry an explicit authorized target
 * Session and must never borrow the dock's current arbitrary conversation or
 * fall back to clipboard copy. Uses synthetic dock/writer/copy adapters only:
 * no DSH host, Session creation, network, model, browser, or user data.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  handoffDraftToOfficialChat,
  placeDraftInOfficialChat,
  referenceResultInOfficialChat,
} from '../../../plugins/workbench-brand/src/client/studio-handoff-target.ts'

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
        if (onOpen) {
          snapshot = onOpen(options, snapshot) ?? snapshot
          return
        }
        if (typeof options.target === 'string') {
          snapshot = { ...snapshot, mode: options.presentation ?? 'dock', target: SESSION(options.target) }
        }
      },
      getSnapshot: () => snapshot,
    },
  }
}

function makeClock() {
  const clock = { now: 0, waits: 0 }
  return {
    clock,
    now: () => clock.now,
    wait: async (ms) => { clock.waits += 1; clock.now += ms },
  }
}

/* ------------------------------ three states ----------------------------- */

test('non-strict free-chat handoff is placed only when the writer accepts the confirmed draft', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('current-normal-chat') },
  })
  const writes = []
  const copies = []
  const draftText = 'free chat draft'
  const result = await handoffDraftToOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return true },
    copyText: (text) => { copies.push(text); return true },
    draftText,
    mode: 'generate',
  })

  assert.equal(result.outcome, 'placed')
  assert.equal(result.placed, true)
  assert.equal(result.copied, false)
  assert.equal(result.targeted, true)
  assert.equal(result.sessionId, 'current-normal-chat')
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'current-normal-chat' }])
  assert.deepEqual(writes, [['current-normal-chat', 'free chat draft']])
  assert.deepEqual(copies, [], 'clipboard must not be touched when placement succeeds')
  assert.equal(draftText, 'free chat draft', 'input text is never mutated')
})

test('non-strict clipboard fallback returns copied with placed=false and no claimed Session', async () => {
  const clock = makeClock()
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('busy-chat') },
  })
  const writes = []
  const copies = []
  const draftText = 'free chat draft to copy'
  const result = await handoffDraftToOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return false },
    copyText: (text) => { copies.push(text); return true },
    draftText,
    mode: 'generate',
    timeoutMs: 20,
    pollMs: 5,
    now: clock.now,
    wait: clock.wait,
  })

  assert.equal(result.outcome, 'copied')
  assert.equal(result.placed, false, 'clipboard copy must never be reported as placed')
  assert.equal(result.copied, true)
  assert.equal(result.sessionId, undefined, 'copied outcome must not claim a Session placement')
  assert.equal(result.reason, 'write-failed')
  assert.match(result.message, /仅复制到剪贴板/)
  assert.match(result.message, /未写入任何官方会话输入框/)
  assert.ok(writes.length >= 1)
  assert.equal(writes.every(([sessionId]) => sessionId === 'busy-chat'), true)
  assert.deepEqual(copies, ['free chat draft to copy'])
  assert.equal(draftText, 'free chat draft to copy', 'input text stays intact after copy fallback')
})

test('non-strict free-chat handoff without a dock copies honestly and opens the conversation', async () => {
  const copies = []
  let opened = 0
  const result = await handoffDraftToOfficialChat({
    chatDock: null,
    draftText: 'no dock draft',
    mode: 'generate',
    copyText: (text) => { copies.push(text); return true },
    openConversation: () => { opened += 1 },
  })

  assert.equal(result.outcome, 'copied')
  assert.equal(result.placed, false)
  assert.equal(result.copied, true)
  assert.equal(result.sessionId, undefined)
  assert.deepEqual(copies, ['no dock draft'])
  assert.equal(opened, 1)
})

test('non-strict handoff fails honestly when neither placement nor copy succeeds', async () => {
  const clock = makeClock()
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('busy-chat') },
  })
  const draftText = 'draft that must stay intact'
  for (const copyText of [
    () => false,
    () => { throw new Error('clipboard denied') },
    undefined,
  ]) {
    const result = await handoffDraftToOfficialChat({
      chatDock: dock.chatDock,
      writeDraft: () => false,
      copyText,
      draftText,
      mode: 'generate',
      timeoutMs: 10,
      pollMs: 5,
      now: clock.now,
      wait: clock.wait,
    })
    assert.equal(result.outcome, 'failed')
    assert.equal(result.placed, false)
    assert.equal(result.copied, false)
    assert.equal(result.reason, 'clipboard-failed')
    assert.equal(draftText, 'draft that must stay intact')
  }
})

test('empty draft is rejected before any open, write or copy', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('current-normal-chat') },
  })
  let writes = 0
  let copies = 0
  for (const mode of ['generate', 'rewrite']) {
    const result = await handoffDraftToOfficialChat({
      chatDock: dock.chatDock,
      writeDraft: () => { writes += 1; return true },
      copyText: () => { copies += 1; return true },
      draftText: '   ',
      mode,
    })
    assert.equal(result.outcome, 'failed')
    assert.equal(result.placed, false)
    assert.equal(result.copied, false)
    assert.equal(result.reason, 'empty-draft')
  }
  assert.deepEqual(dock.opens, [])
  assert.equal(writes, 0)
  assert.equal(copies, 0)
})

/* ---------------------- strict rewrite / targeted handoff ----------------- */

test('strict rewrite without a targetSessionId fails closed even when an arbitrary normal chat is open', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('arbitrary-normal-chat') },
  })
  const writes = []
  const copies = []
  const draftText = 'strict rewrite note'
  const result = await handoffDraftToOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return true },
    copyText: (text) => { copies.push(text); return true },
    draftText,
    mode: 'rewrite',
  })

  assert.equal(result.outcome, 'failed')
  assert.equal(result.placed, false)
  assert.equal(result.copied, false)
  assert.equal(result.targeted, true)
  assert.equal(result.reason, 'missing-target')
  assert.match(result.message, /缺少已核验的目标会话/)
  assert.match(result.message, /未借用当前打开的任意对话/)
  assert.deepEqual(dock.opens, [], 'must not open or borrow the current conversation')
  assert.deepEqual(writes, [], 'must not write into an arbitrary current conversation')
  assert.deepEqual(copies, [], 'strict targeted handoff must not downgrade to a copy')
  assert.equal(draftText, 'strict rewrite note')
})

test('placeDraftInOfficialChat strict mode refuses a missing or blank target without borrowing the dock', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('arbitrary-normal-chat') },
  })
  const writes = []
  const writer = (sessionId, text) => { writes.push([sessionId, text]); return true }

  const noTarget = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: writer,
    draftText: 'strict rewrite',
    requireTarget: true,
  })
  assert.equal(noTarget.outcome, 'failed')
  assert.equal(noTarget.placed, false)
  assert.equal(noTarget.copied, false)
  assert.equal(noTarget.targeted, true)
  assert.equal(noTarget.reason, 'missing-target')

  const blankTarget = await placeDraftInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: writer,
    draftText: 'strict rewrite',
    targetSessionId: '   ',
    requireTarget: true,
  })
  assert.equal(blankTarget.outcome, 'failed')
  assert.equal(blankTarget.placed, false)
  assert.equal(blankTarget.reason, 'missing-target')

  assert.deepEqual(dock.opens, [])
  assert.deepEqual(writes, [])
})

test('strict rewrite rejects an explicit target that fails same-work/session-binding verification', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('arbitrary-normal-chat') },
  })
  const writes = []
  const copies = []
  const writer = (sessionId, text) => { writes.push([sessionId, text]); return true }

  const cases = [
    { verifyTargetSessionId: () => false },
    { verifyTargetSessionId: () => { throw new Error('binding lookup failed') } },
    { authorizedTargetSessionId: 'different-bound-session' },
    { authorizedTargetSessionId: '   ' },
  ]
  for (const extra of cases) {
    const result = await handoffDraftToOfficialChat({
      chatDock: dock.chatDock,
      writeDraft: writer,
      copyText: (text) => { copies.push(text); return true },
      draftText: 'strict rewrite',
      mode: 'rewrite',
      targetSessionId: 'target-rewrite',
      ...extra,
    })
    assert.equal(result.outcome, 'failed')
    assert.equal(result.placed, false)
    assert.equal(result.copied, false)
    assert.equal(result.targeted, true)
    assert.equal(result.reason, 'unauthorized-target')
    assert.match(result.message, /未通过当前作品\/会话绑定核验/)
  }
  assert.deepEqual(dock.opens, [], 'unverified targets are rejected before opening the dock')
  assert.deepEqual(writes, [])
  assert.deepEqual(copies, [])
})

test('strict rewrite with an authorized target opens exactly that Session and never copies', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('arbitrary-normal-chat') },
  })
  const writes = []
  const copies = []
  let verified = ''
  const result = await handoffDraftToOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return true },
    copyText: (text) => { copies.push(text); return true },
    draftText: 'strict rewrite note',
    mode: 'rewrite',
    targetSessionId: 'target-rewrite',
    authorizedTargetSessionId: 'target-rewrite',
    verifyTargetSessionId: (sessionId) => { verified = sessionId; return true },
  })

  assert.equal(result.outcome, 'placed')
  assert.equal(result.placed, true)
  assert.equal(result.copied, false)
  assert.equal(result.targeted, true)
  assert.equal(result.sessionId, 'target-rewrite')
  assert.equal(verified, 'target-rewrite')
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'target-rewrite' }])
  assert.deepEqual(writes, [['target-rewrite', 'strict rewrite note']])
  assert.deepEqual(copies, [])
})

test('strict rewrite writer refusal is a failure, never a copied fallback', async () => {
  const clock = makeClock()
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('arbitrary-normal-chat') },
  })
  const copies = []
  const result = await handoffDraftToOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: () => false,
    copyText: (text) => { copies.push(text); return true },
    draftText: 'strict rewrite note',
    mode: 'rewrite',
    targetSessionId: 'target-rewrite',
    authorizedTargetSessionId: 'target-rewrite',
    timeoutMs: 10,
    pollMs: 5,
    now: clock.now,
    wait: clock.wait,
  })

  assert.equal(result.outcome, 'failed')
  assert.equal(result.placed, false)
  assert.equal(result.copied, false)
  assert.equal(result.reason, 'write-failed')
  assert.deepEqual(copies, [], 'strict targeted handoff never returns copied')
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'target-rewrite' }])
})

test('strict rewrite without a dock fails without copying or guessing a Session', async () => {
  let copies = 0
  const result = await handoffDraftToOfficialChat({
    chatDock: null,
    writeDraft: () => true,
    copyText: () => { copies += 1; return true },
    draftText: 'strict rewrite note',
    mode: 'rewrite',
    targetSessionId: 'target-rewrite',
  })
  assert.equal(result.outcome, 'failed')
  assert.equal(result.placed, false)
  assert.equal(result.copied, false)
  assert.equal(result.reason, 'dock-unavailable')
  assert.equal(copies, 0)
})

/* ----------------------------- referenceResult --------------------------- */

test('referenceResult actually places the draft into the exact original Session without sending', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('some-other-open-chat') },
  })
  const writes = []
  const copies = []
  const draftText = '历史标题：通勤杯轻巧收纳'
  const result = await referenceResultInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return true },
    copyText: (text) => { copies.push(text); return true },
    targetSessionId: 'origin-session',
    draftText,
  })

  assert.equal(result.outcome, 'placed')
  assert.equal(result.placed, true)
  assert.equal(result.copied, false)
  assert.equal(result.targeted, true)
  assert.equal(result.sessionId, 'origin-session')
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'origin-session' }])
  assert.deepEqual(writes, [['origin-session', '历史标题：通勤杯轻巧收纳']])
  assert.deepEqual(copies, [], 'no copy fallback when the writer placed the draft')
  assert.equal(draftText, '历史标题：通勤杯轻巧收纳')
})

test('referenceResult returns copied (not placed) when the confirmed composer refuses the draft', async () => {
  const clock = makeClock()
  const dock = makeDock({
    initial: { mode: 'closed', mainActive: false, target: undefined },
  })
  const writes = []
  const copies = []
  const result = await referenceResultInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: (sessionId, text) => { writes.push([sessionId, text]); return false },
    copyText: (text) => { copies.push(text); return true },
    targetSessionId: 'origin-session',
    draftText: 'historical result',
    timeoutMs: 10,
    pollMs: 5,
    now: clock.now,
    wait: clock.wait,
  })

  assert.equal(result.outcome, 'copied')
  assert.equal(result.placed, false, 'copied reference must never report placed/referenced')
  assert.equal(result.copied, true)
  assert.equal(result.sessionId, undefined, 'copied reference does not claim Session placement')
  assert.equal(result.reason, 'write-failed')
  assert.match(result.message, /未写入官方输入框/)
  assert.match(result.message, /仅复制到剪贴板/)
  assert.deepEqual(dock.opens, [{ presentation: 'dock', target: 'origin-session' }])
  assert.ok(writes.length >= 1)
  assert.equal(writes.every(([sessionId]) => sessionId === 'origin-session'), true)
  assert.deepEqual(copies, ['historical result'])
})

test('referenceResult fails honestly when both the writer and clipboard refuse', async () => {
  const clock = makeClock()
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('origin-session') },
  })
  const copies = []
  const result = await referenceResultInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: () => false,
    copyText: (text) => { copies.push(text); return false },
    targetSessionId: 'origin-session',
    draftText: 'historical result',
    timeoutMs: 10,
    pollMs: 5,
    now: clock.now,
    wait: clock.wait,
  })

  assert.equal(result.outcome, 'failed')
  assert.equal(result.placed, false)
  assert.equal(result.copied, false)
  assert.equal(result.reason, 'clipboard-failed')
  assert.equal(result.sessionId, 'origin-session')
  assert.deepEqual(copies, ['historical result'])
})

test('referenceResult without a known target never guesses a Session or copies', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('some-open-chat') },
  })
  let writes = 0
  let copies = 0
  for (const targetSessionId of ['', '   ', null, undefined]) {
    const result = await referenceResultInOfficialChat({
      chatDock: dock.chatDock,
      writeDraft: () => { writes += 1; return true },
      copyText: () => { copies += 1; return true },
      targetSessionId,
      draftText: 'historical result',
    })
    assert.equal(result.outcome, 'failed')
    assert.equal(result.placed, false)
    assert.equal(result.copied, false)
    assert.equal(result.reason, 'missing-target')
  }
  assert.deepEqual(dock.opens, [])
  assert.equal(writes, 0)
  assert.equal(copies, 0)
})

test('referenceResult rejects an unverified target and an unconfirmed dock without copying', async () => {
  const dock = makeDock({
    initial: { mode: 'closed', mainActive: false, target: undefined },
    onOpen: () => ({ mode: 'closed', mainActive: false, target: undefined }),
  })
  let writes = 0
  let copies = 0
  const writer = () => { writes += 1; return true }
  const copyText = () => { copies += 1; return true }

  const unverified = await referenceResultInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: writer,
    copyText,
    targetSessionId: 'origin-session',
    draftText: 'historical result',
    verifyTargetSessionId: () => false,
  })
  assert.equal(unverified.outcome, 'failed')
  assert.equal(unverified.placed, false)
  assert.equal(unverified.copied, false)
  assert.equal(unverified.reason, 'unauthorized-target')
  assert.deepEqual(dock.opens, [], 'unverified target is rejected before opening')

  const unconfirmed = await referenceResultInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: writer,
    copyText,
    targetSessionId: 'origin-session',
    draftText: 'historical result',
  })
  assert.equal(unconfirmed.outcome, 'failed')
  assert.equal(unconfirmed.placed, false)
  assert.equal(unconfirmed.copied, false)
  assert.equal(unconfirmed.reason, 'unconfirmed')
  assert.equal(writes, 0)
  assert.equal(copies, 0, 'never label a clipboard copy as referencing when the original Session was not confirmed')
})

test('referenceResult reports copied, not failed, when only the clipboard can take a confirmed draft', async () => {
  const dock = makeDock({
    initial: { mode: 'dock', mainActive: false, target: SESSION('origin-session') },
  })
  const copies = []
  const result = await referenceResultInOfficialChat({
    chatDock: dock.chatDock,
    writeDraft: undefined,
    copyText: (text) => { copies.push(text); return true },
    targetSessionId: 'origin-session',
    draftText: 'historical result',
  })
  assert.equal(result.outcome, 'copied')
  assert.equal(result.placed, false)
  assert.equal(result.copied, true)
  assert.equal(result.sessionId, undefined)
  assert.equal(result.reason, 'write-failed')
  assert.deepEqual(copies, ['historical result'])
})
