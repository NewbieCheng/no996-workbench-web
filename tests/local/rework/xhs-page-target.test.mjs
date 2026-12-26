/**
 * Isolated orchestration tests for Xiaohongshu per-page 「指哪改」 and crop attach.
 * Synthetic actions only; no browser, network, host, upload or send is used.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  attachXhsPageCrop,
  handoffXhsPageRegion,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/page-target.ts'

const PAGE_1_ATTACHMENT = `sha256:${'a'.repeat(64)}`
const PAGE_2_ATTACHMENT = `sha256:${'b'.repeat(64)}`

function fixturePage(patch = {}) {
  return {
    caption: '内页短句',
    role: 'inner',
    status: 'done',
    error: '',
    dirty: false,
    attachmentId: PAGE_2_ATTACHMENT,
    sessionId: 'session-page-2',
    mediaType: 'image/png',
    bytes: 1024,
    width: 900,
    height: 1200,
    ...patch,
  }
}

function fixture(overrides = {}) {
  const calls = []
  const page = overrides.page ?? fixturePage()
  const actions = {
    openSession(sessionId, label) {
      calls.push(['open', sessionId, label])
      if (overrides.openThrows) throw new Error('dock failed')
      return overrides.openResult ?? true
    },
    bringToConversation(handoff) {
      calls.push(['bring', handoff])
      return overrides.bringResult ?? true
    },
    attachDraftFile(input) {
      calls.push(['attach', input])
      if (overrides.attachThrows) throw new Error('attach failed')
      return overrides.attachResult ?? { ok: true, mode: 'upload' }
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    send() {
      calls.push(['unexpected-send'])
    },
  }
  const state = {
    title: overrides.title ?? '春茶上新',
    topic: overrides.topic ?? '春季通勤',
    pages: [fixturePage({ role: 'cover', attachmentId: PAGE_1_ATTACHMENT, sessionId: 'session-page-1' }), page],
  }
  return { calls, page, state, deps: { getState: () => state, actions } }
}

const REGION = { x: 0.2, y: 0.1, width: 0.4, height: 0.25 }
const BLOB = new Blob(['synthetic-crop'], { type: 'image/png' })

test('region targeting opens the exact page session before handing off a bounded located draft', async () => {
  const f = fixture()
  const outcome = await handoffXhsPageRegion(f.deps, 1, PAGE_2_ATTACHMENT, REGION, '第 2 页（内页）')
  assert.equal(outcome.ok, true)
  assert.equal(f.calls[0][0], 'open')
  assert.equal(f.calls[0][1], 'session-page-2')
  assert.equal(f.calls[0][2], '小红书快捷创作 · 第 2 页（内页）')
  assert.equal(f.calls[1][0], 'bring')
  const handoff = f.calls[1][1]
  assert.equal(handoff.pageId, 'xiaohongshu')
  assert.equal(handoff.methodId, 'xiaohongshu-region-target')
  assert.equal(handoff.selectedItemIds[0], PAGE_2_ATTACHMENT)
  assert.equal(handoff.targetItemId, PAGE_2_ATTACHMENT)
  assert.deepEqual(handoff.items, [{
    id: `${PAGE_2_ATTACHMENT}:region`,
    text: '第 2 页（内页）：左起 20% · 上起 10% · 宽 40% · 高 25%',
  }])
  assert.equal(
    handoff.draftText,
    '〔指哪改｜小红书快捷创作 · 春茶上新｜第 2 页（内页）｜左起 20% · 上起 10% · 宽 40% · 高 25%〕\n请只修改这里：',
  )
  assert.ok(!/已上传|截图已|已发送/.test(handoff.draftText))
  assert.deepEqual(f.calls.at(-1), ['notify', '已把本页选区位置带到原对话，尚未发送；请补充修改要求。', 'success'])
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('region targeting rejects stale pages, missing hosts, failed opens and failed handoffs', async () => {
  const stale = fixture()
  assert.equal((await handoffXhsPageRegion(stale.deps, 1, 'att-old', REGION, '第 2 页（内页）')).ok, false)
  assert.equal(stale.calls.length, 0)

  for (const [overrides, expectedCall] of [
    [{ openResult: false }, ['open', 'session-page-2', '小红书快捷创作 · 第 2 页（内页）']],
    [{ openThrows: true }, ['open', 'session-page-2', '小红书快捷创作 · 第 2 页（内页）']],
  ]) {
    const f = fixture(overrides)
    const outcome = await handoffXhsPageRegion(f.deps, 1, PAGE_2_ATTACHMENT, REGION, '第 2 页（内页）')
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /未能打开本页原对话/)
    assert.deepEqual(f.calls, [expectedCall])
  }

  const failed = fixture({ bringResult: false })
  const outcome = await handoffXhsPageRegion(failed.deps, 1, PAGE_2_ATTACHMENT, REGION, '第 2 页（内页）')
  assert.equal(outcome.ok, false)
  assert.deepEqual(failed.calls.at(-1), ['notify', '未能把选区说明带到本页原对话，原稿和图片保持不变。', 'info'])

  const unsupported = fixture()
  unsupported.deps.actions.openSession = undefined
  assert.equal((await handoffXhsPageRegion(unsupported.deps, 1, PAGE_2_ATTACHMENT, REGION, '第 2 页（内页）')).ok, false)
  assert.equal(unsupported.calls.length, 0)
})

test('region targeting falls back to a readable title and never touches the page content', async () => {
  const blank = fixture({ title: '   ', topic: ' ' })
  const pageBefore = JSON.stringify(blank.state.pages[1])
  await handoffXhsPageRegion(blank.deps, 1, PAGE_2_ATTACHMENT, REGION, '第 2 页（内页）')
  assert.match(blank.calls[1][1].draftText, /^〔指哪改｜小红书快捷创作 · 未命名作品｜第 2 页（内页）｜/)
  assert.equal(JSON.stringify(blank.state.pages[1]), pageBefore)
})

test('crop attach opens the exact page session then forwards one PNG attachment for that session only', async () => {
  const f = fixture()
  const result = await attachXhsPageCrop(f.deps, 1, PAGE_2_ATTACHMENT, BLOB, 'xiaohongshu-page-2-局部选区.png')
  assert.deepEqual(result, { ok: true, mode: 'upload' })
  assert.equal(f.calls[0][0], 'open')
  assert.equal(f.calls[0][1], 'session-page-2')
  assert.equal(f.calls[0][2], '小红书快捷创作 · 本页原会话')
  assert.equal(f.calls[1][0], 'attach')
  assert.equal(f.calls[1][1].blob, BLOB)
  assert.equal(f.calls[1][1].fileName, 'xiaohongshu-page-2-局部选区.png')
  assert.equal(f.calls[1][1].expectedSessionId, 'session-page-2')
  assert.deepEqual(f.calls.at(-1), ['notify', '局部图已加入本页原对话输入框附件，尚未发送。', 'success'])
  assert.equal(f.calls.some(([kind]) => kind === 'unexpected-send'), false)
})

test('crop attach never opens or attaches for stale pages and reports failed opens or host rejections', async () => {
  const stale = fixture()
  assert.equal((await attachXhsPageCrop(stale.deps, 1, 'att-old', BLOB, 'crop.png')).ok, false)
  assert.equal(stale.calls.length, 0)

  const closed = fixture({ openResult: false })
  const closedResult = await attachXhsPageCrop(closed.deps, 1, PAGE_2_ATTACHMENT, BLOB, 'crop.png')
  assert.equal(closedResult.ok, false)
  assert.match(closedResult.message, /未能打开本页原对话/)
  assert.equal(closed.calls.some(([kind]) => kind === 'attach'), false)

  const rejected = fixture({ attachResult: { ok: false, message: '原生输入框当前正在提交。' } })
  const rejectedResult = await attachXhsPageCrop(rejected.deps, 1, PAGE_2_ATTACHMENT, BLOB, 'crop.png')
  assert.deepEqual(rejectedResult, { ok: false, message: '原生输入框当前正在提交。' })
  assert.deepEqual(rejected.calls.at(-1), ['notify', '局部图未加入附件；原稿、图片和选区保持不变。', 'info'])

  const thrown = fixture({ attachThrows: true })
  const thrownResult = await attachXhsPageCrop(thrown.deps, 1, PAGE_2_ATTACHMENT, BLOB, 'crop.png')
  assert.equal(thrownResult.ok, false)
  assert.match(thrownResult.message, /尚未发送/)
  assert.equal(thrown.calls.some(([kind]) => kind === 'unexpected-send'), false)

  const missing = fixture()
  missing.deps.actions.attachDraftFile = undefined
  const missingResult = await attachXhsPageCrop(missing.deps, 1, PAGE_2_ATTACHMENT, BLOB, 'crop.png')
  assert.equal(missingResult.ok, false)
  assert.match(missingResult.message, /未提供原生图片附件入口/)
  assert.equal(missing.calls.length, 0)
})

test('crop attach refuses a page whose official session is missing even when other pages are ready', async () => {
  const f = fixture({ page: fixturePage({ sessionId: '' }) })
  const result = await attachXhsPageCrop(f.deps, 1, PAGE_2_ATTACHMENT, BLOB, 'crop.png')
  assert.equal(result.ok, false)
  assert.match(result.message, /会话绑定已变化/)
  assert.equal(f.calls.length, 0)
})
