/**
 * E02 Xiaohongshu pure domain contracts:
 * stable page/item IDs + old draft normalization, verified-image-only state,
 * stable text target resolution/handoff, candidate baseline/apply/as-new rules
 * and clean whole-draft Markdown export. No React, DOM, network, host or model.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createInitialXhsState,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/model.ts'
import {
  buildXhsPages,
  freshXhsItemIds,
  isVerifiedXhsPageImage,
  normalizeXhsExtendedState,
  updateXhsPageInState,
  verifiedXhsImagePatch,
  xhsExtSummary,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/pages.ts'
import {
  resolveXhsTextTarget,
  xhsTextTargetKey,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/text-target-draft.ts'
import {
  handoffXhsTextTarget,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/text-target-handoff.ts'
import {
  attachXhsPageCrop,
  handoffXhsPageRegion,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/page-target.ts'
import {
  applyXhsCandidate,
  buildXhsCandidateReviewItems,
  createXhsCandidate,
  normalizeXhsCandidateTags,
  xhsCandidateReviewItem,
  xhsCandidateStatus,
  xhsCandidateWorkKey,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/candidate.ts'
import {
  buildXhsMarkdown,
  downloadXhsMarkdown,
  xhsDraftHasExportableContent,
  xhsMarkdownFileName,
  xhsPageImageMetadataLine,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/export.ts'

const ATTACHMENT_A = `sha256:${'a'.repeat(64)}`
const ATTACHMENT_B = `sha256:${'b'.repeat(64)}`

function verifiedPage(patch = {}) {
  return {
    id: 'page-a',
    caption: '封面短句',
    role: 'cover',
    status: 'done',
    error: '',
    dirty: false,
    attachmentId: ATTACHMENT_A,
    sessionId: 'sess-a',
    mediaType: 'image/png',
    bytes: 1024,
    width: 900,
    height: 1200,
    ...patch,
  }
}

function makeState(raw = {}) {
  return normalizeXhsExtendedState({
    ...createInitialXhsState(),
    topic: '春季通勤',
    title: '春茶上新',
    content: '第一段正文。\n\n第二段正文。',
    summary: '春季通勤笔记',
    tags: ['通勤', '收纳'],
    pages: [
      verifiedPage({ id: 'page-cover', role: 'cover', caption: '封面短句' }),
      verifiedPage({
        id: 'page-inner',
        role: 'inner',
        caption: '内页短句',
        attachmentId: ATTACHMENT_B,
        sessionId: 'sess-b',
      }),
    ],
    ...raw,
  })
}

test('old drafts get deterministic persisted page/item IDs; re-normalize is stable', () => {
  const raw = {
    ...createInitialXhsState(),
    title: '旧草稿',
    topic: '旧主题',
    content: '旧正文',
    suggestions: ['建议一', '建议二'],
    breakdownBlocks: ['拆解一', '拆解二', '拆解三'],
    pages: [
      { caption: '无 ID 封面', role: 'cover', status: 'idle' },
      { id: 'dup', caption: '第一内页', role: 'inner', status: 'idle' },
      { id: 'dup', caption: '重复 ID 内页', role: 'inner', status: 'idle' },
      { id: 'kept', caption: '保留 ID 内页', role: 'inner', status: 'idle' },
    ],
  }
  const first = normalizeXhsExtendedState(raw)
  assert.deepEqual(first.pages.map((page) => page.id), [
    'xhs-page-1', 'dup', 'xhs-page-3', 'kept',
  ])
  assert.deepEqual(first.suggestionIds, ['xhs-suggestion-1', 'xhs-suggestion-2'])
  assert.deepEqual(first.breakdownBlockIds, [
    'xhs-breakdown-1', 'xhs-breakdown-2', 'xhs-breakdown-3',
  ])
  assert.equal(first.suggestions[1], '建议二')
  assert.equal(first.breakdownBlocks[2], '拆解三')

  // Serialized JSON is the persistence format; IDs survive a refresh/remount.
  const roundTrip = normalizeXhsExtendedState(JSON.parse(JSON.stringify(first)))
  assert.deepEqual(roundTrip.pages.map((page) => page.id), first.pages.map((page) => page.id))
  assert.deepEqual(roundTrip.suggestionIds, first.suggestionIds)
  assert.deepEqual(roundTrip.breakdownBlockIds, first.breakdownBlockIds)

  // Rebuilds preserve existing page IDs by position; new pages get unique fresh IDs.
  const rebuilt = buildXhsPages('新标题', '新正文。', 2, roundTrip.pages)
  assert.deepEqual(rebuilt.map((page) => page.id), ['xhs-page-1', 'dup'])
  assert.ok(rebuilt.every((page) => page.status === 'idle' && !page.attachmentId))

  const fresh = freshXhsItemIds('xhs-suggestion', 2, ['xhs-suggestion-1', 'xhs-suggestion-4'])
  assert.deepEqual(fresh, ['xhs-suggestion-5', 'xhs-suggestion-6'])
})

test('only complete verified attachment references count as done images through normalize/serialize', () => {
  const valid = normalizeXhsExtendedState({
    ...createInitialXhsState(),
    pages: [verifiedPage()],
  })
  assert.equal(valid.pages[0].status, 'done')
  assert.equal(valid.pages[0].id, 'page-a')
  assert.equal(isVerifiedXhsPageImage(valid.pages[0]), true)
  assert.match(xhsExtSummary(valid), /1\/1 页已核验/)

  const invalidDone = verifiedPage({ id: 'bad', attachmentId: 'att-3' })
  const invalidBytes = verifiedPage({ id: 'zero', bytes: 0 })
  const invalidSession = verifiedPage({ id: 'nosession', sessionId: '' })
  const invalidMedia = verifiedPage({ id: 'badmedia', mediaType: 'text/plain' })
  const failed = verifiedPage({
    id: 'fail', status: 'failed', error: '单页失败原因', attachmentId: ATTACHMENT_B,
  })
  const running = verifiedPage({ id: 'run', status: 'running', error: '' })
  const normalized = makeState({
    pages: [invalidDone, invalidBytes, invalidSession, invalidMedia, failed, running],
  })
  for (const page of normalized.pages.slice(0, 4)) {
    assert.equal(page.status, 'failed', page.id)
    assert.equal(page.attachmentId, '')
    assert.equal(page.sessionId, '')
    assert.equal(page.bytes, 0)
    assert.equal(isVerifiedXhsPageImage(page), false)
    assert.match(page.error, /凭据|不能视为已完成/)
  }
  const failedPage = normalized.pages[4]
  assert.equal(failedPage.status, 'failed')
  assert.equal(failedPage.error, '单页失败原因')
  assert.equal(failedPage.attachmentId, '')
  assert.equal(isVerifiedXhsPageImage(failedPage), false)
  const runningPage = normalized.pages[5]
  assert.equal(runningPage.status, 'idle')
  assert.equal(runningPage.attachmentId, '')
  assert.match(xhsExtSummary(normalized), /0\/6 页已核验/)

  // A verified page round-trips with its page/image identity; failure stays honest.
  const serialized = normalizeXhsExtendedState(JSON.parse(JSON.stringify(makeState({
    pages: [verifiedPage(), failed],
  }))))
  assert.equal(serialized.pages[0].id, 'page-a')
  assert.equal(serialized.pages[0].attachmentId, ATTACHMENT_A)
  assert.equal(isVerifiedXhsPageImage(serialized.pages[0]), true)
  assert.equal(serialized.pages[1].status, 'failed')
  assert.equal(serialized.pages[1].error, '单页失败原因')

  // Keyed page patches never rename the page and never touch other pages.
  const base = makeState()
  const patched = updateXhsPageInState(base, 'page-inner', { caption: '改过的内页', dirty: true })
  assert.equal(patched.pages[0], base.pages[0])
  assert.equal(patched.pages[1].id, 'page-inner')
  assert.equal(patched.pages[1].caption, '改过的内页')
  assert.equal(patched.pages[1].dirty, true)
  assert.equal(updateXhsPageInState(base, 'missing', { caption: 'x' }), base)

  // Applying a verified image result builds a done patch; failed/unverified
  // shapes produce no patch, and dirty reflects a caption edit during the run.
  const idleState = makeState({
    pages: [verifiedPage({ status: 'idle', attachmentId: '', sessionId: '', bytes: 0, width: 0, height: 0 })],
  })
  const idlePage = idleState.pages[0]
  const fields = {
    attachmentId: ATTACHMENT_A,
    sessionId: 'sess-run',
    mediaType: 'image/png',
    bytes: 2048,
    width: 1080,
    height: 1440,
  }
  const patch = verifiedXhsImagePatch(idlePage, fields, idlePage.caption)
  assert.equal(patch.status, 'done')
  assert.equal(patch.dirty, false)
  assert.equal(patch.attachmentId, ATTACHMENT_A)
  const doneState = updateXhsPageInState(idleState, idlePage.id, patch)
  assert.equal(isVerifiedXhsPageImage(doneState.pages[0]), true)
  const persisted = normalizeXhsExtendedState(JSON.parse(JSON.stringify(doneState)))
  assert.equal(persisted.pages[0].id, idlePage.id)
  assert.equal(persisted.pages[0].status, 'done')
  assert.equal(persisted.pages[0].attachmentId, ATTACHMENT_A)
  assert.equal(persisted.pages[0].width, 1080)
  assert.equal(isVerifiedXhsPageImage(persisted.pages[0]), true)
  assert.equal(verifiedXhsImagePatch({ ...idlePage, caption: '改过图注' }, fields, idlePage.caption)?.dirty, true)
  assert.equal(verifiedXhsImagePatch(idlePage, { ...fields, attachmentId: 'att-fake' }, idlePage.caption), null)
  assert.equal(verifiedXhsImagePatch(idlePage, { ...fields, bytes: 0 }, idlePage.caption), null)

  // A failed retry clears stale verified fields and keeps the failure reason.
  const failedAgain = updateXhsPageInState(doneState, idlePage.id, {
    status: 'failed',
    error: '单页重试失败',
    attachmentId: '',
    sessionId: '',
    mediaType: '',
    bytes: 0,
    width: 0,
    height: 0,
  })
  const failedRoundTrip = normalizeXhsExtendedState(JSON.parse(JSON.stringify(failedAgain)))
  assert.equal(failedRoundTrip.pages[0].status, 'failed')
  assert.equal(failedRoundTrip.pages[0].error, '单页重试失败')
  assert.equal(isVerifiedXhsPageImage(failedRoundTrip.pages[0]), false)
})

test('stable text targets resolve by field/page/item ID across reorder and fail closed when stale', () => {
  const base = makeState({
    workMode: 'wizard',
    suggestions: ['建议甲', '建议乙'],
    breakdownBlocks: ['拆解甲', '拆解乙'],
  })
  assert.equal(xhsTextTargetKey('title'), 'field:title')
  assert.equal(xhsTextTargetKey('content'), 'field:content')
  assert.equal(xhsTextTargetKey('caption', { pageId: 'page-inner' }), 'page:page-inner')
  assert.equal(xhsTextTargetKey('suggestion', { itemId: 'sug-b' }), 'suggestion:sug-b')

  const caption = resolveXhsTextTarget(base, {
    field: 'caption', excerpt: '内页短句', mode: 'whole',
    pageId: 'page-inner', targetId: 'page:page-inner', pageIndex: 1,
  })
  assert.equal(caption.ok, true)
  assert.equal(caption.index, 1)
  assert.equal(caption.fieldLabel, '图片副标题（第 2 页）')
  assert.equal(caption.nativeItemId, 'xhs-text-caption-page-inner')

  // Reorder pages: the stable page ID still finds the same caption at its new index.
  const reordered = { ...base, pages: [...base.pages].reverse() }
  const moved = resolveXhsTextTarget(reordered, {
    field: 'caption', excerpt: '内页短句', mode: 'whole',
    pageId: 'page-inner', pageIndex: 1,
  })
  assert.equal(moved.ok, true)
  assert.equal(moved.index, 0)
  assert.equal(moved.fieldLabel, '图片副标题（第 1 页）')
  assert.equal(moved.nativeItemId, 'xhs-text-caption-page-inner')

  // Removed page / replaced list items are stale even if the index still exists.
  const noInner = { ...base, pages: [base.pages[0]] }
  assert.equal(resolveXhsTextTarget(noInner, {
    field: 'caption', excerpt: '内页短句', mode: 'whole', pageId: 'page-inner',
  }).ok, false)
  const suggestionId = base.suggestionIds[1]
  assert.equal(resolveXhsTextTarget(base, {
    field: 'suggestion', excerpt: '建议乙', mode: 'whole', itemId: suggestionId,
  }).index, 1)
  const swappedSuggestions = {
    ...base,
    suggestions: ['建议乙', '建议甲'],
    suggestionIds: [base.suggestionIds[1], base.suggestionIds[0]],
  }
  const swapped = resolveXhsTextTarget(swappedSuggestions, {
    field: 'suggestion', excerpt: '建议乙', mode: 'whole', itemId: suggestionId,
  })
  assert.equal(swapped.ok, true)
  assert.equal(swapped.index, 0)
  assert.equal(swapped.nativeItemId, `xhs-text-suggestion-${suggestionId}`)
  const replacedSuggestions = {
    ...base,
    suggestions: ['全新建议一', '全新建议二', '全新建议三'],
    suggestionIds: freshXhsItemIds('xhs-suggestion', 3, base.suggestionIds),
  }
  assert.equal(resolveXhsTextTarget(replacedSuggestions, {
    field: 'suggestion', excerpt: '建议乙', mode: 'whole', itemId: suggestionId,
  }).ok, false)

  // Breakdown targets require the reference view and a live stable item ID.
  const breakdownId = base.breakdownBlockIds[1]
  assert.equal(resolveXhsTextTarget(base, {
    field: 'breakdown', excerpt: '拆解乙', mode: 'whole', itemId: breakdownId,
  }).index, 1)
  assert.equal(resolveXhsTextTarget({ ...base, workMode: 'advanced' }, {
    field: 'breakdown', excerpt: '拆解乙', mode: 'whole', itemId: breakdownId,
  }).ok, false)
  // Legacy index targets remain readable for old callers.
  const legacy = resolveXhsTextTarget(base, {
    field: 'caption', excerpt: '内页短句', mode: 'whole', pageIndex: 1,
  })
  assert.equal(legacy.ok, true)
  assert.equal(legacy.nativeItemId, 'xhs-text-caption-1')
})

test('text-target handoff uses stable item IDs across page reorder and never mutates the draft', async () => {
  const base = makeState()
  const reordered = { ...base, pages: [...base.pages].reverse() }
  const handoffs = []
  const notifications = []
  const actions = {
    bringToConversation: async (payload) => { handoffs.push(payload); return true },
    notify: (message, tone) => { notifications.push([message, tone]) },
  }
  const before = JSON.stringify(reordered)
  const outcome = await handoffXhsTextTarget({
    actions, context: { spaceId: 'sp' }, getState: () => reordered, running: false,
  }, {
    field: 'caption', excerpt: '内页短句', mode: 'whole',
    pageId: 'page-inner', targetId: 'page:page-inner', pageIndex: 1,
  })
  assert.equal(outcome.ok, true)
  assert.equal(JSON.stringify(reordered), before)
  assert.equal(handoffs.length, 1)
  const payload = handoffs[0]
  assert.equal(payload.targetItemId, 'xhs-text-caption-page-inner')
  assert.deepEqual(payload.selectedItemIds, ['xhs-text-caption-page-inner'])
  assert.deepEqual(payload.items, [{
    id: 'xhs-text-caption-page-inner',
    text: '图片副标题（第 1 页）：内页短句',
  }])
  assert.ok(payload.draftText.startsWith('〔指哪改｜小红书快捷创作 · 笔记预览｜图片副标题（第 1 页）｜整项〕\n'))
  assert.match(notifications[0][0], /尚未发送/)

  const staleHandoffs = []
  const staleOutcome = await handoffXhsTextTarget({
    actions: { bringToConversation: async (payload) => { staleHandoffs.push(payload) }, notify: () => {} },
    getState: () => base,
    running: false,
  }, {
    field: 'caption', excerpt: '旧内页短句', mode: 'whole', pageId: 'page-gone',
  })
  assert.equal(staleOutcome.ok, false)
  assert.match(staleOutcome.message, /保持不变/)
  assert.equal(staleHandoffs.length, 0)
})

test('page region/crop targeting resolves stable page IDs across reorder and rejects failed pages', async () => {
  const base = makeState()
  const reordered = { ...base, pages: [...base.pages].reverse() }
  const calls = []
  const actions = {
    openSession: (sessionId, label) => { calls.push(['open', sessionId, label]); return true },
    bringToConversation: async (payload) => { calls.push(['bring', payload]); return true },
    attachDraftFile: async (input) => { calls.push(['attach', input.fileName, input.expectedSessionId]); return { ok: true, mode: 'upload' } },
    notify: (message, tone) => { calls.push(['notify', message, tone]) },
  }
  const deps = { getState: () => reordered, actions, context: { spaceId: 'sp' } }
  const region = { x: 0.2, y: 0.1, width: 0.4, height: 0.25 }
  const outcome = await handoffXhsPageRegion(deps, 'page-inner', ATTACHMENT_B, region, '第 1 页（内页）')
  assert.equal(outcome.ok, true)
  assert.deepEqual(calls[0], ['open', 'sess-b', '小红书快捷创作 · 第 1 页（内页）'])
  assert.equal(calls[1][0], 'bring')
  assert.equal(calls[1][1].selectedItemIds[0], ATTACHMENT_B)
  assert.equal(calls[1][1].targetItemId, ATTACHMENT_B)
  assert.ok(calls[1][1].draftText.startsWith('〔指哪改｜小红书快捷创作 · 春茶上新｜第 1 页（内页）｜'))
  assert.equal(reordered.pages[0].caption, '内页短句')

  const attached = await attachXhsPageCrop(deps, 'page-inner', ATTACHMENT_B, new Blob(['x']), 'crop.png')
  assert.deepEqual(attached, { ok: true, mode: 'upload' })
  assert.deepEqual(calls.find((call) => call[0] === 'attach'), ['attach', 'crop.png', 'sess-b'])

  const before = calls.length
  const failed = makeState({
    pages: [
      verifiedPage({ id: 'page-failed', status: 'failed', error: '单页失败', attachmentId: '', sessionId: '' }),
    ],
  })
  const rejected = await handoffXhsPageRegion(
    { getState: () => failed, actions },
    'page-failed',
    ATTACHMENT_B,
    region,
    '第 1 页（封面）',
  )
  assert.equal(rejected.ok, false)
  assert.match(rejected.message, /重新框选/)
  assert.equal(calls.length, before)
})

test('rewrite candidate binds only to the body baseline; other edits/reorder stay ready; conflict never overwrites', () => {
  const base = makeState()
  const rewrite = createXhsCandidate({
    workKey: 'sp::p::xiaohongshu::d::xiaohongshu:current',
    task: 'rewrite',
    outcome: { status: 'completed', receiptId: 'receipt-1', sessionId: 'sess-1', turn: 2, seq: 5 },
    requestToken: 'req-1',
    state: base,
    rows: ['改写后的正文。'],
    createdAt: 10,
  })
  assert.ok(rewrite)
  assert.equal(rewrite.task, 'rewrite')
  assert.equal(rewrite.targetId, 'field:content')
  assert.equal(rewrite.meta.receiptId, 'receipt-1')
  assert.equal(rewrite.meta.sessionId, 'sess-1')
  assert.equal(rewrite.meta.turn, 2)
  assert.equal(rewrite.meta.seq, 5)
  assert.equal(xhsCandidateStatus(rewrite, base), 'ready')

  // Editing other fields and reordering pages does not invalidate the body target.
  const otherEdited = {
    ...base,
    title: '手改标题',
    tags: ['新话题'],
    pages: [...base.pages].reverse(),
    suggestions: ['新建议'],
    suggestionIds: ['xhs-suggestion-9'],
  }
  assert.equal(xhsCandidateStatus(rewrite, otherEdited), 'ready')

  // Hand-editing the bound body changes the status to conflict and blocks apply.
  const targetEdited = { ...base, content: '用户手改后的正文。' }
  assert.equal(xhsCandidateStatus(rewrite, targetEdited), 'conflict')
  const blocked = applyXhsCandidate(rewrite, targetEdited)
  assert.equal(blocked.ok, false)
  assert.equal(blocked.reason, 'not-ready')
  assert.equal(targetEdited.content, '用户手改后的正文。')

  // Save as new produces a separate copy; the live target stays untouched.
  const asNew = applyXhsCandidate(rewrite, targetEdited, { asNew: true })
  assert.equal(asNew.ok, true)
  assert.equal(asNew.state.content, '改写后的正文。')
  assert.equal(asNew.state.title, targetEdited.title)
  assert.equal(targetEdited.content, '用户手改后的正文。')
  // Save-as-new refuses a still-ready candidate (it should be applied normally).
  assert.equal(applyXhsCandidate(rewrite, base, { asNew: true }).ok, false)

  // Normal apply replaces only the body; other fields/pages remain identical.
  const applied = applyXhsCandidate(rewrite, otherEdited)
  assert.equal(applied.ok, true)
  assert.equal(applied.state.content, '改写后的正文。')
  assert.equal(applied.state.title, '手改标题')
  assert.deepEqual(applied.state.tags, ['新话题'])
  assert.deepEqual(applied.state.pages, otherEdited.pages)
  assert.equal(applied.state.suggestions[0], '新建议')
  // Applying twice / unchanged content is refused.
  assert.equal(applyXhsCandidate(rewrite, applied.state).ok, false)

  const review = xhsCandidateReviewItem(rewrite, targetEdited)
  assert.equal(review.status, 'conflict')
  assert.match(review.targetLabel, /正文/)
  assert.match(review.note, /不会直接覆盖|另存/)
  assert.match(review.beforeText, /第一段正文/)
  assert.equal(review.afterText, '改写后的正文。')
})

test('generate candidate binds note fields, ignores page/other edits, and rebuilds pages only on apply', () => {
  const base = makeState()
  const candidate = createXhsCandidate({
    workKey: 'wk',
    task: 'generate',
    outcome: { status: 'completed', receiptId: 'gen-1', sessionId: 'sess-g' },
    requestToken: 'req-g',
    state: base,
    rows: ['AI 标题', 'AI 正文第一段。\n\nAI 正文第二段。', 'AI 摘要', '#标签A', '标签A', '标签 B'],
  })
  assert.ok(candidate)
  assert.equal(candidate.task, 'generate')
  assert.deepEqual(candidate.note.tags, ['标签A', '标签B'])
  assert.equal(candidate.baseline.title, '春茶上新')
  assert.equal(xhsCandidateStatus(candidate, base), 'ready')
  // Editing unrelated topic/pages keeps it ready; editing a bound field conflicts.
  const otherEdited = { ...base, topic: '新主题', pages: [...base.pages].reverse() }
  assert.equal(xhsCandidateStatus(candidate, otherEdited), 'ready')
  assert.equal(xhsCandidateStatus(candidate, { ...base, title: '手改标题' }), 'conflict')

  const applied = applyXhsCandidate(candidate, otherEdited)
  assert.equal(applied.ok, true)
  assert.equal(applied.state.title, 'AI 标题')
  assert.equal(applied.state.content, 'AI 正文第一段。\n\nAI 正文第二段。')
  assert.equal(applied.state.summary, 'AI 摘要')
  assert.deepEqual(applied.state.tags, ['标签A', '标签B'])
  assert.equal(applied.state.pages.length, applied.state.imageCount)
  // Existing page IDs are preserved by position; extra pages get fresh IDs and
  // all rebuilt pages reset to honest idle image state.
  assert.deepEqual(
    applied.state.pages.slice(0, otherEdited.pages.length).map((page) => page.id),
    otherEdited.pages.map((page) => page.id),
  )
  assert.ok(applied.state.pages.every((page) => page.status === 'idle' && !page.attachmentId))
  assert.equal(base.title, '春茶上新')
  assert.equal(base.content, '第一段正文。\n\n第二段正文。')

  // autoTags off keeps the baseline tags instead of accepting generated tags.
  const autoOff = createXhsCandidate({
    workKey: 'wk', task: 'generate', outcome: { receiptId: 'gen-2' }, requestToken: 'r',
    state: { ...base, autoTags: false }, rows: ['标题', '正文', '摘要', '不应采用'],
  })
  assert.deepEqual(autoOff.note.tags, ['通勤', '收纳'])

  // Duplicate receipts produce the same candidate id.
  const duplicate = createXhsCandidate({
    workKey: 'wk', task: 'generate', outcome: { receiptId: 'gen-1', sessionId: 'sess-g' },
    requestToken: 'another', state: base, rows: ['AI 标题', 'AI 正文第一段。\n\nAI 正文第二段。', 'AI 摘要', '标签A', '标签B'],
  })
  assert.equal(duplicate.id, candidate.id)
  assert.equal(xhsCandidateWorkKey({ spaceId: 'sp', projectId: 'p', documentId: 'd' }),
    'sp::p::xiaohongshu::d::xiaohongshu:current')
  normalizeXhsCandidateTags([' #A ', 'A', 'B C', 'x'.repeat(30)])
})

test('outline and angles candidates bind baseline list+IDs, conflict on hand edits, and apply with fresh IDs', () => {
  const base = makeState({
    workMode: 'wizard',
    suggestions: ['建议甲'],
    breakdownBlocks: ['拆解甲'],
  })
  const outline = createXhsCandidate({
    workKey: 'wk', task: 'outline', outcome: { receiptId: 'outline-1' }, requestToken: 'r',
    state: base, rows: ['拆解新甲', '拆解新乙', '拆解新丙'],
  })
  assert.ok(outline)
  assert.equal(outline.task, 'outline')
  assert.equal(xhsCandidateStatus(outline, base), 'ready')
  // Editing title/content/pages/suggestions does not invalidate the breakdown target.
  assert.equal(xhsCandidateStatus(outline, {
    ...base, title: '手改', content: '手改正文', suggestions: ['其他'],
    suggestionIds: ['xhs-suggestion-9'], pages: [],
  }), 'ready')
  const blocksEdited = {
    ...base,
    breakdownBlocks: ['用户手改块'],
    breakdownBlockIds: ['xhs-breakdown-9'],
  }
  assert.equal(xhsCandidateStatus(outline, blocksEdited), 'conflict')
  const appliedOutline = applyXhsCandidate(outline, base)
  assert.equal(appliedOutline.ok, true)
  assert.deepEqual(appliedOutline.state.breakdownBlocks, ['拆解新甲', '拆解新乙', '拆解新丙'])
  assert.notDeepEqual(appliedOutline.state.breakdownBlockIds, base.breakdownBlockIds)
  assert.equal(new Set(appliedOutline.state.breakdownBlockIds).size, 3)
  assert.equal(base.breakdownBlocks[0], '拆解甲')
  assert.equal(applyXhsCandidate(outline, blocksEdited).ok, false)
  assert.equal(applyXhsCandidate(outline, blocksEdited, { asNew: true }).ok, true)

  const angles = createXhsCandidate({
    workKey: 'wk', task: 'angles', outcome: { receiptId: 'angles-1' }, requestToken: 'r',
    state: base, rows: ['输入建议一', '输入建议二', '输入建议三'],
  })
  assert.ok(angles)
  assert.equal(angles.task, 'angles')
  assert.equal(xhsCandidateStatus(angles, base), 'ready')
  assert.equal(xhsCandidateStatus(angles, {
    ...base,
    suggestions: ['用户手改建议'],
    suggestionIds: ['xhs-suggestion-9'],
  }), 'conflict')
  const appliedAngles = applyXhsCandidate(angles, base)
  assert.equal(appliedAngles.ok, true)
  assert.deepEqual(appliedAngles.state.suggestions, ['输入建议一', '输入建议二', '输入建议三'])
  assert.equal(new Set(appliedAngles.state.suggestionIds).size, 3)
  assert.equal(base.suggestions[0], '建议甲')

  const items = buildXhsCandidateReviewItems([outline, angles], blocksEdited)
  assert.equal(items[0].status, 'conflict')
  assert.equal(items[1].status, 'ready')
})

test('whole-draft Markdown export contains only draft text + honest image metadata', () => {
  const empty = normalizeXhsExtendedState(createInitialXhsState())
  assert.equal(xhsDraftHasExportableContent(empty), false)
  assert.equal(buildXhsMarkdown(empty), '')

  const state = makeState({
    summary: '摘要一句',
    pages: [
      verifiedPage({ id: 'cover', role: 'cover', caption: '封面短句' }),
      verifiedPage({
        id: 'failed', role: 'inner', status: 'failed', error: '模型未返回图片',
        attachmentId: '', sessionId: '', bytes: 0, width: 0, height: 0, caption: '失败页',
      }),
      verifiedPage({
        id: 'idle', role: 'inner', status: 'idle', attachmentId: '', sessionId: '',
        bytes: 0, width: 0, height: 0, caption: '待生成页',
      }),
    ],
  })
  const markdown = buildXhsMarkdown(state)
  assert.ok(markdown.startsWith('# 春茶上新\n'))
  assert.ok(markdown.includes('> 摘要：摘要一句'))
  assert.ok(markdown.includes('第一段正文。\n\n第二段正文。'))
  assert.ok(markdown.includes('#通勤 #收纳'))
  assert.ok(markdown.includes('## 配图（仅元数据）'))
  const lines = markdown.split('\n')
  const verifiedLine = lines.find((line) => line.includes('封面短句'))
  assert.ok(verifiedLine?.includes('已核验图片'))
  assert.ok(verifiedLine?.includes('image/png'))
  assert.ok(verifiedLine?.includes('900×1200'))
  assert.ok(verifiedLine?.includes(ATTACHMENT_A))
  assert.ok(verifiedLine?.includes('会话 sess-a'))
  const failedLine = lines.find((line) => line.includes('失败页'))
  assert.ok(failedLine?.includes('生成失败'))
  assert.ok(failedLine?.includes('模型未返回图片'))
  assert.ok(failedLine?.includes('未包含图片'))
  assert.equal(failedLine?.includes(ATTACHMENT_B), false)
  const idleLine = lines.find((line) => line.includes('待生成页'))
  assert.ok(idleLine?.includes('尚未生成图片（未核验）'))
  for (const forbidden of [
    '<button', '<div', '<script', 'data-studio', 'data-xhs', '导出 Markdown', '复制',
    '指哪改', 'blob:', '![', '<img', 'src=', 'value=', '编辑图文', '删除本页参考',
  ]) {
    assert.equal(markdown.includes(forbidden), false, `markdown must not contain ${forbidden}`)
  }
  assert.equal(xhsPageImageMetadataLine(verifiedPage(), 0).includes('已核验图片'), true)

  const filename = xhsMarkdownFileName({ title: '春茶/上新:笔记?', topic: '主题' })
  assert.equal(filename.endsWith('.md'), true)
  assert.equal(/[\\/:*?"<>|]/.test(filename), false)
  assert.equal(xhsMarkdownFileName({ title: '', topic: '' }), '小红书笔记.md')

  // Download helper is browser-safe, injectable, and reports failure without throwing.
  const calls = []
  const anchor = {
    href: '',
    download: '',
    click() { calls.push(['click', this.href, this.download]) },
    remove() { calls.push(['remove']) },
  }
  const env = {
    createBlob(parts, type) {
      calls.push(['blob', parts, type])
      return { parts, type }
    },
    createObjectURL(blob) { calls.push(['url', blob.type]); return 'blob:markdown-1' },
    revokeObjectURL(url) { calls.push(['revoke', url]) },
    createAnchor() { calls.push(['anchor']); return anchor },
    attachAnchor() { calls.push(['attach']) },
    schedule(task, delay) { calls.push(['schedule', delay]); task() },
  }
  assert.equal(downloadXhsMarkdown('春茶.md', markdown, env), true)
  assert.equal(calls[0][0], 'blob')
  assert.equal(calls[0][2], 'text/markdown;charset=utf-8')
  assert.deepEqual(calls.find((call) => call[0] === 'click'), ['click', 'blob:markdown-1', '春茶.md'])
  assert.deepEqual(calls.find((call) => call[0] === 'revoke'), ['revoke', 'blob:markdown-1'])
  assert.equal(downloadXhsMarkdown('春茶.md', markdown, null), false)
  assert.equal(downloadXhsMarkdown('春茶.md', '   ', env), false)
  assert.equal(downloadXhsMarkdown('春茶.md', markdown, {
    ...env,
    createBlob() { throw new Error('blob unavailable') },
  }), false)
})
