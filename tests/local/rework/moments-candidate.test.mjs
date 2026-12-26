import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyMomentCandidate,
  createMomentCandidate,
  momentCandidateSource,
  momentCandidateStatus,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/candidate.ts'
import {
  buildMomentCandidateReviewItems,
  createMomentCandidateActions,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/candidate-controller.ts'
import {
  parseMomentDayOutcome,
  runMomentDayBatch,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/generate.ts'
import {
  popUndoSnapshot,
  pushUndoSnapshot,
} from '../../../plugins/workbench-brand/src/client/studios/restored/shared/candidate/model.ts'
import { downloadMomentsPlanMarkdown } from '../../../plugins/workbench-brand/src/client/studios/restored/moments/export.ts'

const WORK_KEY = 'space::project::moments::doc::moments:current'
const CANDIDATES = [
  { id: 'c-daily', batchId: 'b1', kind: 'daily', body: '旧日常' },
  { id: 'c-opinion', batchId: 'b1', kind: 'opinion', body: '旧观点' },
]

function makeCandidate(overrides = {}) {
  return createMomentCandidate({
    workKey: WORK_KEY,
    actionId: 'moments:day',
    outcome: { receiptId: 'run-1', sessionId: 'sess-1', turn: 2, seq: 3 },
    requestToken: 'request-1',
    kind: 'daily',
    text: '新日常',
    date: '2026-12-26',
    topic: '固定步骤',
    target: { id: 'c-daily', text: '旧日常', revision: 0 },
    createdAt: 1000,
    ...overrides,
  })
}

test('candidate binds target baseline and real receipt/session facts', () => {
  const candidate = makeCandidate()
  assert.equal(candidate.targetId, 'c-daily')
  assert.equal(candidate.beforeText, '旧日常')
  assert.equal(candidate.baseRevision, 0)
  assert.equal(candidate.meta.receiptId, 'run-1')
  assert.equal(candidate.meta.sessionId, 'sess-1')
  assert.equal(candidate.meta.turn, 2)
  assert.equal(candidate.meta.seq, 3)
  assert.equal(candidate.id, 'cand:moments:day:run-1:0')
  assert.deepEqual(momentCandidateSource(candidate), {
    kind: 'ai',
    runId: 'run-1',
    sessionId: 'sess-1',
    turn: 2,
    seq: 3,
  })
  assert.equal(makeCandidate().id, candidate.id, 'same receipt keeps the same stable id')
  const fallback = makeCandidate({ outcome: {}, requestToken: 'request-9' })
  assert.equal(fallback.id, 'cand:moments:day:request-9:0')
  assert.equal(momentCandidateSource(fallback), undefined)
})

test('target status ignores edits to other candidates but flags target edits and deletes', () => {
  const candidate = makeCandidate()
  const revisions = new Map([['c-daily', 0], ['c-opinion', 0]])
  assert.equal(momentCandidateStatus(candidate, CANDIDATES, revisions), 'ready')

  // Edit the other candidate and reorder the list: target still ready.
  const otherEdited = [
    { ...CANDIDATES[1], body: '改过的观点' },
    { ...CANDIDATES[0] },
  ]
  assert.equal(
    momentCandidateStatus(candidate, otherEdited, new Map([['c-daily', 0], ['c-opinion', 1]])),
    'ready',
  )

  // Edit the target: conflict.
  const targetEdited = [{ ...CANDIDATES[0], body: '手改日常' }, CANDIDATES[1]]
  assert.equal(
    momentCandidateStatus(candidate, targetEdited, new Map([['c-daily', 1], ['c-opinion', 0]])),
    'conflict',
  )

  // Delete the target: stale.
  assert.equal(momentCandidateStatus(candidate, [CANDIDATES[1]], new Map([['c-opinion', 0]])), 'stale')

  // Same text as target: unchanged.
  const same = makeCandidate({ text: '旧日常' })
  assert.equal(momentCandidateStatus(same, CANDIDATES, revisions), 'unchanged')

  // Fresh candidate: duplicate vs ready.
  const fresh = makeCandidate({ target: null, text: '新观点' })
  assert.equal(momentCandidateStatus(fresh, CANDIDATES, revisions), 'ready')
  assert.equal(
    momentCandidateStatus(
      fresh,
      [...CANDIDATES, { id: 'x', batchId: 'b', kind: 'opinion', body: '新观点' }],
      revisions,
    ),
    'duplicate',
  )
})

test('apply updates only the target; save-as-new preserves the original', () => {
  const candidate = makeCandidate()
  const applied = applyMomentCandidate(candidate, CANDIDATES)
  assert.equal(applied.ok, true)
  assert.equal(applied.appliedId, 'c-daily')
  assert.equal(applied.previousBody, '旧日常')
  assert.equal(applied.candidates[0].body, '新日常')
  assert.equal(applied.candidates[0].id, 'c-daily')
  assert.deepEqual(applied.candidates[0].source, {
    kind: 'ai',
    runId: 'run-1',
    sessionId: 'sess-1',
    turn: 2,
    seq: 3,
  })
  assert.equal(applied.candidates[1], CANDIDATES[1], 'other candidate is untouched')

  const asNew = applyMomentCandidate(candidate, CANDIDATES, { asNew: true })
  assert.equal(asNew.ok, true)
  assert.equal(asNew.candidates.length, 3)
  assert.equal(asNew.candidates[0], CANDIDATES[0], 'original target is preserved')
  assert.equal(asNew.candidates[2].body, '新日常')
  assert.notEqual(asNew.candidates[2].id, 'c-daily')

  assert.equal(applyMomentCandidate(candidate, [CANDIDATES[1]]).reason, 'missing-target')
  assert.equal(applyMomentCandidate(makeCandidate({ text: '   ' }), CANDIDATES).reason, 'empty')
  assert.equal(applyMomentCandidate(makeCandidate({ text: '旧日常' }), CANDIDATES).reason, 'duplicate')

  const fresh = makeCandidate({ target: null, text: '全新日常' })
  const freshApplied = applyMomentCandidate(fresh, CANDIDATES)
  assert.equal(freshApplied.ok, true)
  assert.equal(freshApplied.candidates.length, 3)
  assert.equal(freshApplied.candidates[2].body, '全新日常')
})

test('candidate controller applies ready items, keeps conflicts pending and records undo before mutation', () => {
  const candidate = makeCandidate()
  const conflictCandidate = makeCandidate({
    kind: 'opinion',
    text: '新观点',
    target: { id: 'c-opinion', text: '旧观点', revision: 0 },
    outcome: { receiptId: 'run-2', sessionId: 'sess-1', turn: 2, seq: 4 },
  })
  const candidatesRef = { current: CANDIDATES }
  const pendingRef = { current: [candidate, conflictCandidate] }
  const revisionsRef = { current: new Map([['c-daily', 0], ['c-opinion', 1]]) }
  const events = []
  const actions = createMomentCandidateActions({
    candidatesRef,
    pendingRef,
    revisionsRef,
    rememberBefore: (label) => events.push(['remember', label]),
    recordAppliedSource: (source) => events.push(['source', source]),
    setCandidatesNow: (items) => {
      events.push(['candidates', items.map((item) => item.body)])
      candidatesRef.current = items
    },
    setPendingNow: (items) => {
      events.push(['pending', items.map((item) => item.id)])
      pendingRef.current = items
    },
    onApplied: (applied, result) => events.push(['applied', applied.id, result.appliedId, result.asNew]),
    notify: (message, tone) => events.push(['notify', message, tone]),
  })

  const review = buildMomentCandidateReviewItems(pendingRef.current, candidatesRef.current, revisionsRef.current)
  assert.deepEqual(review.map((item) => [item.id, item.status, item.title]), [
    [candidate.id, 'ready', '改写候选'],
    [conflictCandidate.id, 'conflict', '改写候选'],
  ])
  assert.equal(review[0].beforeText, '旧日常')
  assert.equal(review[1].beforeText, '旧观点')

  actions.applyAll()
  assert.equal(candidatesRef.current[0].body, '新日常')
  assert.equal(candidatesRef.current[1].body, '旧观点')
  assert.deepEqual(pendingRef.current.map((item) => item.id), [conflictCandidate.id])
  assert.equal(revisionsRef.current.get('c-daily'), 1)
  assert.equal(revisionsRef.current.get('c-opinion'), 1)
  assert.deepEqual(events[0], ['remember', '采用可应用 AI 候选'])
  assert.equal(events.some(([kind]) => kind === 'source'), true)
  assert.equal(events.some(([kind, id]) => kind === 'applied' && id === candidate.id), true)

  events.length = 0
  actions.apply(conflictCandidate.id)
  assert.equal(candidatesRef.current[1].body, '旧观点')
  assert.equal(events.some(([kind]) => kind === 'remember'), false)
  assert.equal(events.at(-1)[0], 'notify')
  assert.match(events.at(-1)[1], /未采用：目标已手改/)

  events.length = 0
  actions.saveAsNew(conflictCandidate.id)
  assert.equal(candidatesRef.current.length, 3)
  assert.equal(candidatesRef.current[1].body, '旧观点')
  assert.equal(candidatesRef.current[2].body, '新观点')
  assert.deepEqual(events[0], ['remember', '另存 AI 候选为新条'])
  assert.deepEqual(pendingRef.current, [])
})

test('one-step undo restores the full candidate/plan snapshot after an AI apply', () => {
  const before = {
    candidates: CANDIDATES.map((item) => ({ ...item })),
    schedules: [
      {
        id: 'plan-1',
        sourceKey: 'c-daily',
        kind: 'daily',
        body: '旧日常',
        date: '2026-12-26',
        timeHint: '20:00',
        origin: 'manual',
      },
    ],
    revisions: { 'c-daily': 0, 'c-opinion': 0 },
  }
  const stack = pushUndoSnapshot([], { label: '采用 AI 改写候选', value: before })
  const applied = applyMomentCandidate(makeCandidate(), before.candidates)
  assert.equal(applied.candidates[0].body, '新日常')
  const { snapshot, rest } = popUndoSnapshot(stack)
  assert.equal(snapshot.label, '采用 AI 改写候选')
  assert.deepEqual(snapshot.value, before)
  assert.deepEqual(rest, [])
  assert.equal(snapshot.value.candidates[0].body, '旧日常')
  assert.equal(snapshot.value.schedules[0].body, '旧日常')
})

test('moments:day batch preserves successes and receipts on partial failure and cancellation', async () => {
  const success = (kind, receiptId) => ({
    kind,
    body: `${kind} 正文`,
    date: '2026-12-26',
    topic: '固定步骤',
    outcome: { receiptId, sessionId: 'sess-1', turn: 1, seq: 2 },
  })
  const partial = await runMomentDayBatch({
    kinds: ['daily', 'opinion'],
    run: async (kind) => {
      if (kind === 'opinion') throw new Error('模型超时')
      return success(kind, 'run-daily')
    },
  })
  assert.equal(partial.cancelled, false)
  assert.deepEqual(
    partial.successes.map((item) => [item.kind, item.outcome.receiptId, item.outcome.sessionId]),
    [['daily', 'run-daily', 'sess-1']],
  )
  assert.deepEqual(partial.failures, [{ kind: 'opinion', message: '模型超时' }])

  const retry = await runMomentDayBatch({
    kinds: partial.failures.map((item) => item.kind),
    run: async (kind) => success(kind, 'run-opinion'),
  })
  assert.deepEqual(retry.successes.map((item) => item.kind), ['opinion'])
  assert.deepEqual(retry.failures, [])

  let calls = 0
  let cancelled = false
  const cancelledBatch = await runMomentDayBatch({
    kinds: ['daily', 'opinion'],
    run: async (kind) => {
      calls += 1
      if (kind === 'daily') {
        cancelled = true
        return success(kind, 'run-daily')
      }
      throw new Error('should not run')
    },
    isCancelled: () => cancelled,
  })
  assert.equal(cancelledBatch.cancelled, true)
  assert.equal(calls, 1)
  assert.deepEqual(cancelledBatch.successes.map((item) => item.kind), ['daily'])
  assert.deepEqual(cancelledBatch.failures, [])
})

test('moments:day outcome parsing rejects missing, truncated or other-date output', () => {
  const outcome = {
    items: [{ text: JSON.stringify({ date: '2026-12-26', topic: '固定步骤', body: ' 正文 ' }) }],
  }
  assert.deepEqual(parseMomentDayOutcome(outcome, '2026-12-26'), {
    body: '正文',
    date: '2026-12-26',
    topic: '固定步骤',
  })
  assert.throws(() => parseMomentDayOutcome({ items: [] }, '2026-12-26'), /缺少完整/)
  assert.throws(() => parseMomentDayOutcome({ ...outcome, itemsTruncated: true }, '2026-12-26'), /缺少完整/)
  assert.throws(() => parseMomentDayOutcome(outcome, '2026-12-27'), /候选内容不完整/)
  assert.throws(
    () => parseMomentDayOutcome(
      { items: [{ text: JSON.stringify({ date: '2026-12-26', body: ' ' }) }] },
      '2026-12-26',
    ),
    /候选内容不完整/,
  )
})

test('Markdown download reports failure when no browser download capability exists', () => {
  assert.equal(downloadMomentsPlanMarkdown([]), false)
})
