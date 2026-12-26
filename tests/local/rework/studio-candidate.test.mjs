/**
 * Pure candidate-review contract (C02/U02). No React, DOM, network or model.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

const candidateModel = await import('../../../plugins/workbench-brand/src/client/studios/restored/shared/candidate/model.ts')
const titleCandidate = await import('../../../plugins/workbench-brand/src/client/studios/restored/titles/candidate.ts')
const titleModel = await import('../../../plugins/workbench-brand/src/client/studios/restored/titles/model.ts')

const items = () => [
  { id: 't1', text: '第一条标题', origin: 'manual', favorite: true },
  { id: 't2', text: '第二条标题', origin: 'ai' },
  { id: 't3', text: '第三条标题', origin: 'manual' },
]

test('work key and candidate ids are deterministic, scoped and sanitized', () => {
  const keyA = candidateModel.studioWorkKey({ spaceId: 'sp', projectId: 'pA', documentId: 'd1', pageId: 'titles' }, 'titles', 'titles:current')
  const keyB = candidateModel.studioWorkKey({ spaceId: 'sp', projectId: 'pB', documentId: 'd1', pageId: 'titles' }, 'titles', 'titles:current')
  assert.notEqual(candidateModel.studioWorkKeyString(keyA), candidateModel.studioWorkKeyString(keyB))
  assert.match(candidateModel.studioWorkKeyString(keyA), /sp::pA::titles::d1::titles:current/)
  const a = candidateModel.createCandidateMeta({
    workKey: candidateModel.studioWorkKeyString(keyA), actionId: 'titles:rewrite', runToken: 'receipt-1', index: 0,
    receiptId: 'receipt-1', sessionId: 'session-1', turn: 2, seq: 7, targetId: 't2', baseText: '第二条标题', baseRevision: 3,
    createdAt: 100,
  })
  const b = candidateModel.createCandidateMeta({
    workKey: candidateModel.studioWorkKeyString(keyA), actionId: 'titles:rewrite', runToken: 'receipt-1', index: 0,
    receiptId: 'receipt-1', sessionId: 'session-1', turn: 2, seq: 7, targetId: 't2', baseText: '第二条标题', baseRevision: 3,
    createdAt: 100,
  })
  assert.equal(a.id, b.id)
  assert.equal(candidateModel.candidateIdentity(a), candidateModel.candidateIdentity(b))
  const weird = candidateModel.candidateIdFor({ runToken: 'r e*c/eipt\n', actionId: 'a b', index: 2 })
  assert.equal(weird, 'cand:a-b:receipt:2')
})

test('target validation only cares about this target revision/text and stays honest for stale targets', () => {
  assert.equal(candidateModel.evaluateTargetCandidate({
    exists: true, baseText: '旧', currentText: '旧', baseRevision: 2, currentRevision: 2,
  }), 'ready')
  // Revision changed even when text was edited back to the base: still a conflict.
  assert.equal(candidateModel.evaluateTargetCandidate({
    exists: true, baseText: '旧', currentText: '旧', baseRevision: 2, currentRevision: 3,
  }), 'conflict')
  assert.equal(candidateModel.evaluateTargetCandidate({
    exists: true, baseText: '旧', currentText: '手改', baseRevision: 2, currentRevision: 2,
  }), 'conflict')
  assert.equal(candidateModel.evaluateTargetCandidate({
    exists: false, baseText: '旧', currentText: '', baseRevision: 2, currentRevision: 2,
  }), 'stale')
  assert.equal(candidateModel.evaluateFreshCandidate(items(), '第二条标题'), 'duplicate')
  assert.equal(candidateModel.evaluateFreshCandidate(items(), '  新标题  '), 'ready')
})

test('undo snapshots are bounded and LIFO', () => {
  let stack = []
  for (let i = 0; i < 4; i += 1) {
    stack = candidateModel.pushUndoSnapshot(stack, { label: `op-${i}`, value: i }, 3)
  }
  assert.deepEqual(stack.map((entry) => entry.label), ['op-1', 'op-2', 'op-3'])
  assert.equal(candidateModel.pushUndoSnapshot([], { label: 'x', value: 1 }, 0).length, 1)
  const popped = candidateModel.popUndoSnapshot(stack)
  assert.equal(popped.snapshot.label, 'op-3')
  assert.deepEqual(popped.rest.map((entry) => entry.label), ['op-1', 'op-2'])
  assert.equal(candidateModel.popUndoSnapshot([]).snapshot, null)
})

test('rewrite candidate binds to the target baseline; other edits or reordering do not conflict', () => {
  const base = items()
  const [candidate] = titleCandidate.createTitleCandidates({
    workKey: 'sp::p1::titles::d1::titles:current',
    actionId: 'titles:rewrite',
    outcome: { receiptId: 'receipt-2', sessionId: 'session-2', turn: 1, seq: 4 },
    requestToken: 'request-1',
    texts: ['改写后的第二条'],
    target: { id: 't2', text: '第二条标题', revision: 0 },
    createdAt: 123,
  })
  assert.equal(candidate.actionId, 'titles:rewrite')
  assert.equal(candidate.targetId, 't2')
  assert.equal(candidate.beforeText, '第二条标题')
  assert.equal(candidate.meta.receiptId, 'receipt-2')
  assert.equal(candidate.meta.sessionId, 'session-2')
  assert.equal(candidate.meta.turn, 1)
  assert.equal(candidate.meta.seq, 4)
  assert.equal(titleCandidate.titleCandidateTargetLabel(candidate, base), '第 2 条 · 改写目标')

  const revisions = new Map([['t1', 5], ['t2', 0], ['t3', 2]])
  assert.equal(titleCandidate.titleCandidateStatus(candidate, base, revisions), 'ready')
  // Edit item 1 and reorder: target 2 is untouched.
  const otherEdited = titleModel.updateTitleItem(base, 't1', '手改第一条').items
  const reordered = titleModel.moveTitleItem(otherEdited, 't2', -1)
  assert.equal(titleCandidate.titleCandidateStatus(candidate, reordered, new Map([['t1', 6], ['t2', 0], ['t3', 2]])), 'ready')
  // Edit target 2: conflict.
  const targetEdited = titleModel.updateTitleItem(base, 't2', '手改第二条').items
  assert.equal(titleCandidate.titleCandidateStatus(candidate, targetEdited, new Map([['t2', 1]])), 'conflict')
  // Target removed: stale.
  assert.equal(titleCandidate.titleCandidateStatus(candidate, base.filter((item) => item.id !== 't2'), new Map()), 'stale')
  // Candidate equals current text: unchanged.
  const same = { ...candidate, text: '第二条标题' }
  assert.equal(titleCandidate.titleCandidateStatus(same, base, revisions), 'unchanged')
})

test('applying candidates replaces only the stable target and supports save-as-new without overwriting', () => {
  const base = items()
  const [rewrite] = titleCandidate.createTitleCandidates({
    workKey: 'wk', actionId: 'titles:rewrite', outcome: { receiptId: 'r1' }, requestToken: 'x',
    texts: ['新的第二条'], target: { id: 't2', text: '第二条标题', revision: 0 },
  })
  const applied = titleCandidate.applyTitleCandidate(rewrite, base, 40)
  assert.equal(applied.ok, true)
  assert.equal(applied.selectedId, 't2')
  assert.deepEqual(applied.items, [
    base[0],
    { id: 't2', text: '新的第二条', origin: 'ai' },
    base[2],
  ])
  assert.equal(base[1].text, '第二条标题')

  // Conflict state: normal apply still targets only t2, but caller blocks it;
  // save-as-new appends a new stable item and leaves t2 untouched.
  const asNew = titleCandidate.applyTitleCandidate(rewrite, base, 40, { asNew: true })
  assert.equal(asNew.ok, true)
  assert.notEqual(asNew.appliedId, 't2')
  assert.equal(asNew.items.length, base.length + 1)
  assert.equal(asNew.items.find((item) => item.id === 't2').text, '第二条标题')
  assert.equal(asNew.items[asNew.items.length - 1].text, '新的第二条')
  // Same text again cannot create a duplicate.
  const duplicate = titleCandidate.applyTitleCandidate(rewrite, asNew.items, 40, { asNew: true })
  assert.equal(duplicate.ok, false)
  assert.equal(duplicate.reason, 'duplicate')
})

test('fresh generate candidates append stable AI items and preserve prior manual/AI rows', () => {
  const base = items()
  const fresh = titleCandidate.createTitleCandidates({
    workKey: 'wk', actionId: 'titles:generate', outcome: { receiptId: 'gen-1', sessionId: 's1', turn: 0, seq: 9 },
    requestToken: 'fallback', texts: ['新增候选一', '新增候选二'], createdAt: 1,
  })
  assert.deepEqual(fresh.map((candidate) => candidate.meta.id), [
    'cand:titles:generate:gen-1:0',
    'cand:titles:generate:gen-1:1',
  ])
  let current = base
  for (const candidate of fresh) {
    const result = titleCandidate.applyTitleCandidate(candidate, current, 40)
    assert.equal(result.ok, true)
    current = result.items
  }
  assert.equal(current.length, base.length + 2)
  assert.deepEqual(current.slice(0, base.length), base)
  assert.deepEqual(current.slice(-2).map((item) => [item.text, item.origin]), [['新增候选一', 'ai'], ['新增候选二', 'ai']])
  // Re-applying the same candidates is refused.
  assert.equal(titleCandidate.applyTitleCandidate(fresh[0], current, 40).ok, false)
})

test('favorite and reorder preserve stable identity; edit keeps favorite but marks the row hand-edited', () => {
  const base = items()
  const reordered = titleModel.moveTitleItem(base, 't3', -1)
  assert.deepEqual(reordered.map((item) => item.id), ['t1', 't3', 't2'])
  assert.equal(titleModel.moveTitleItem(base, 't1', -1).map((item) => item.id).join(','), 't1,t2,t3')
  const toggledOff = titleModel.toggleFavoriteTitle(base, 't1')
  assert.equal('favorite' in toggledOff[0], false)
  const toggledOn = titleModel.toggleFavoriteTitle(base, 't2')
  assert.equal(toggledOn[1].favorite, true)
  const normalized = titleModel.normalizeTitlesDraft({
    audience: 'a', topic: 't', platform: '小红书', count: '5',
    items: [{ id: 'fav-1', text: '收藏标题', origin: 'ai', favorite: true }], selectedId: 'fav-1',
  }, 40)
  assert.deepEqual(normalized.items, [{ id: 'fav-1', text: '收藏标题', origin: 'ai', favorite: true }])
  const edited = titleModel.updateTitleItem([{ id: 'fav-1', text: '旧', origin: 'ai', favorite: true }], 'fav-1', '新')
  assert.deepEqual(edited.items, [{ id: 'fav-1', text: '新', favorite: true }])
})
