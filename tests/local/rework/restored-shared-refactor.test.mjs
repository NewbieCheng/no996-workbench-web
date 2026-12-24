/**
 * H2 restored shared shell/history refactor contract.
 *
 * Protects the stable exports and behavior moved out of `restored.tsx`,
 * `history.tsx`, `history-preview.ts` and `controls.tsx`: pure model helpers
 * (keys, filtering, selection, status copy, preview projection, layout and
 * option math), SSR output for the controlled shell and history views, and
 * live interactions in headless Chrome against synthetic local data. No DSH
 * process, real storage backend, model, network or personal data is involved.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const SHARED_DIR = `${RESTORED_DIR}/shared`
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

async function loadCjs(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const restored = await loadCjs(`${SHARED_DIR}/restored.tsx`)
const controls = await loadCjs(`${SHARED_DIR}/controls.tsx`)
const history = await loadCjs(`${SHARED_DIR}/history.tsx`)
const previewEntry = await loadCjs(`${SHARED_DIR}/history-preview.ts`)
const preview = await loadCjs(`${SHARED_DIR}/history/preview.ts`)
const format = await loadCjs(`${SHARED_DIR}/history/format.ts`)
const model = await loadCjs(`${SHARED_DIR}/history/model.ts`)
const geometry = await loadCjs(`${SHARED_DIR}/shell/geometry.ts`)
const controlsModel = await loadCjs(`${SHARED_DIR}/shell/controls-model.ts`)
const handoff = await loadCjs(`${SHARED_DIR}/shell/handoff.ts`)
const surface = await loadCjs(`${SHARED_DIR}/shell/surface.tsx`)
const topbarExtras = await loadCjs(`${SHARED_DIR}/StudioTopbarExtras.tsx`)

const h = React.createElement

/* ------------------------------------------------------------------ */
/* Pure history model                                                   */
/* ------------------------------------------------------------------ */

test('history key keeps the stable storage format and scope sanitization', () => {
  assert.equal(model.studioHistoryKey(null, 'titles'), 'studio:default:no-project:titles')
  assert.equal(model.studioHistoryKey(undefined, 'titles', undefined), 'studio:default:no-project:titles')
  assert.equal(model.studioHistoryKey('', 'titles', ''), 'studio:default:no-project:titles')
  assert.equal(model.studioHistoryKey('space A/B', 'video-script', 'proj:1/2'), 'studio:space_A_B:proj_1_2:video-script')
  assert.equal(model.studioHistoryKey('space.1-2_3', 'titles', 'proj.A-b_1'), 'studio:space.1-2_3:proj.A-b_1:titles')
  assert.equal(history.studioHistoryKey('s', 'voice', 'p'), model.studioHistoryKey('s', 'voice', 'p'))
  assert.equal(history.STUDIO_HISTORY_DEFAULT_MAX, 500)
  for (const name of [
    'RestoredBody', 'RestoredColumnDivider', 'RestoredHeader', 'RestoredRoot', 'RestoredSelect',
    'RestoredTopbarBind', 'RestoredTopbarButton', 'RestoredTopbarStatus', 'buildRestoredHandoff',
    'handoffDraft', 'notify', 'useRestoredBodyFit', 'useRestoredStyle',
  ]) {
    assert.equal(typeof restored[name], 'function', `restored.tsx must keep export ${name}`)
  }
  for (const name of [
    'StudioHistoryView', 'StudioViewCompactSelect', 'StudioViewSwitch', 'studioHistoryKey',
    'useStudioDeliveryHistoryFocus', 'useStudioHistory',
  ]) {
    assert.equal(typeof history[name], 'function', `history.tsx must keep export ${name}`)
  }
  assert.equal(typeof history.StudioHistoryView, 'function')
  assert.equal(typeof controls.RestoredSelect, 'function')
})

test('history context normalization and error messages keep fallbacks', () => {
  const storage = { id: 'fake' }
  const original = { spaceId: 'sp', projectId: 'pj', studioStorage: storage }
  assert.equal(model.historyContextOf(original), original)
  assert.deepEqual(model.historyContextOf('space-x'), { spaceId: 'space-x', projectId: null })
  assert.deepEqual(model.historyContextOf(null), { spaceId: undefined, projectId: null })
  assert.deepEqual(model.historyContextOf(undefined), { spaceId: undefined, projectId: null })
  assert.equal(model.historyErrorMessage(new Error('boom'), 'fallback'), 'boom')
  assert.equal(model.historyErrorMessage(new Error(''), 'fallback'), 'fallback')
  assert.equal(model.historyErrorMessage('boom', 'fallback'), 'fallback')
  assert.equal(model.historyErrorMessage({ message: 'boom' }, 'fallback'), 'fallback')
})

test('memory history entries trim title/summary, keep timestamps and bound the list', () => {
  assert.equal(model.cleanHistoryTitle('  春季标题  '), '春季标题')
  assert.equal(model.cleanHistoryTitle('   '), '未命名草稿')
  assert.equal(model.cleanHistoryTitle('x'.repeat(205)), 'x'.repeat(200))
  assert.equal(model.cleanHistoryTitle('  ' + 'a'.repeat(205)), 'a'.repeat(200))
  assert.equal(model.cleanHistorySummary(undefined), undefined)
  assert.equal(model.cleanHistorySummary('   '), undefined)
  assert.equal(model.cleanHistorySummary('  摘要  '), '摘要')
  assert.equal(model.cleanHistorySummary('y'.repeat(505)), 'y'.repeat(500))

  const source = { kind: 'ai', sessionId: 's1' }
  const entry = model.buildMemoryHistoryEntry({
    id: 'sh-1', now: 1700000000000, revision: 3, pageId: 'titles', projectId: 'proj-1',
    title: '标题', summary: '摘要', data: { topic: '春茶' }, source,
  })
  assert.deepEqual(entry, {
    id: 'sh-1', pageId: 'titles', projectId: 'proj-1', title: '标题', summary: '摘要',
    savedAt: 1700000000000, updatedAt: 1700000000000, revision: 3, data: { topic: '春茶' }, source,
  })
  const bare = model.buildMemoryHistoryEntry({
    id: 'sh-2', now: 1700000000001, revision: 4, pageId: 'titles', projectId: null,
    title: '无摘要', data: { topic: '咖啡' },
  })
  assert.equal(Object.hasOwn(bare, 'summary'), false)
  assert.equal(Object.hasOwn(bare, 'source'), false)
  assert.equal(bare.savedAt, bare.updatedAt)

  const existing = [entry]
  const inserted = model.insertMemoryHistoryEntry(existing, bare, 2)
  assert.deepEqual(inserted.map((item) => item.id), ['sh-2', 'sh-1'])
  assert.equal(existing.length, 1, 'inserting must not mutate the previous list')
  assert.deepEqual(model.insertMemoryHistoryEntry([entry], bare, 0).map((item) => item.id), ['sh-2'])
  const many = Array.from({ length: 501 }, (_, index) => ({ ...entry, id: `e-${index}` }))
  const bounded = model.insertMemoryHistoryEntry(many, bare, undefined)
  assert.equal(bounded.length, 500)
  assert.equal(bounded[0].id, 'sh-2')
})

test('history snapshot normalization and saved-entry selection stay tolerant', () => {
  const empty = model.normalizeHistorySnapshot({})
  assert.deepEqual(empty, { entries: [], draft: null, runs: [], revision: 0 })
  const snapshot = {
    revision: 7,
    draft: { id: 'draft-1' },
    history: [{ id: 'a' }, { id: 'b' }],
    runs: [{ runId: 'r1' }],
  }
  const normalized = model.normalizeHistorySnapshot(snapshot)
  assert.equal(normalized.revision, 7)
  assert.equal(normalized.draft, snapshot.draft)
  assert.deepEqual(normalized.entries, snapshot.history)
  assert.deepEqual(normalized.runs, snapshot.runs)
  assert.deepEqual(model.pickSavedHistoryEntry({ history: snapshot.history }), { id: 'a' })
  assert.equal(model.pickSavedHistoryEntry({ history: [] }), null)
})

test('history filtering covers title, summary and delivery member name without mutating input', () => {
  const deliveryEntry = {
    id: 'delivery', title: 'Spring TEA', summary: 'BENEFIT summary', savedAt: 1, data: {},
    source: { kind: 'ai', delivery: { memberName: 'Mia', id: 'd1' } },
  }
  const entries = [
    { id: 'plain', title: '春茶上新', summary: '明前好茶', savedAt: 1, data: {} },
    deliveryEntry,
    { id: 'coffee', title: '咖啡活动', savedAt: 1, data: {} },
  ]
  assert.equal(model.filterHistoryEntries(entries, ''), entries)
  assert.equal(model.filterHistoryEntries(entries, '   '), entries)
  assert.deepEqual(model.filterHistoryEntries(entries, '春茶').map((entry) => entry.id), ['plain'])
  assert.deepEqual(model.filterHistoryEntries(entries, '明前').map((entry) => entry.id), ['plain'])
  assert.deepEqual(model.filterHistoryEntries(entries, 'spring tea').map((entry) => entry.id), ['delivery'])
  assert.deepEqual(model.filterHistoryEntries(entries, 'benefit').map((entry) => entry.id), ['delivery'])
  assert.deepEqual(model.filterHistoryEntries(entries, 'MIA').map((entry) => entry.id), ['delivery'])
  assert.deepEqual(model.filterHistoryEntries(entries, '不存在'), [])
  assert.equal(entries.length, 3)
})

test('history selection prefers selected id, then pending focus, then first entry', () => {
  const filtered = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  assert.equal(model.pickSelectedHistoryEntry(filtered, 'b', 'c'), filtered[1])
  assert.equal(model.pickSelectedHistoryEntry(filtered, 'missing', 'c'), filtered[2])
  assert.equal(model.pickSelectedHistoryEntry(filtered, null, null), filtered[0])
  assert.equal(model.pickSelectedHistoryEntry(filtered, 'missing', 'also-missing'), filtered[0])
  assert.equal(model.pickSelectedHistoryEntry([], 'b', 'c'), null)
})

test('history status, save state and source labels keep their exact copy', () => {
  assert.equal(model.historyStatusText({ saving: true, conflict: true, status: 'error', count: 3 }), '正在保存…')
  assert.equal(model.historyStatusText({ saving: false, conflict: true, status: 'loading', count: 3 }), '保存冲突 · 当前草稿未被覆盖')
  assert.equal(model.historyStatusText({ saving: false, conflict: false, status: 'loading', count: 3 }), '正在读取历史记录…')
  assert.equal(model.historyStatusText({ saving: false, conflict: false, status: 'error', count: 3 }), '历史记录读取失败')
  assert.equal(model.historyStatusText({ saving: false, conflict: false, status: 'unavailable', count: 3 }), '未连接业务存储')
  assert.equal(model.historyStatusText({ saving: false, conflict: false, status: 'ready', count: 0 }), '0 条版本 · 已连接业务存储')
  assert.equal(model.historyStatusText({ saving: false, conflict: false, status: 'ready', count: 3 }), '3 条版本 · 已连接业务存储')

  assert.equal(model.historyStatusTone({ saving: false, conflict: true, status: 'ready' }), 'is-error')
  assert.equal(model.historyStatusTone({ saving: false, conflict: false, status: 'error' }), 'is-error')
  assert.equal(model.historyStatusTone({ saving: false, conflict: false, status: 'ready' }), '')
  assert.equal(model.historyStatusTone({ saving: true, conflict: false, status: 'ready' }), 'is-idle')
  assert.equal(model.historyStatusTone({ saving: false, conflict: false, status: 'loading' }), 'is-idle')
  assert.equal(model.historyStatusTone({ saving: false, conflict: false, status: 'unavailable' }), 'is-idle')

  assert.equal(model.historySaveDisabled('ready', false), false)
  assert.equal(model.historySaveDisabled('ready', true), true)
  for (const status of ['loading', 'unavailable', 'error']) {
    assert.equal(model.historySaveDisabled(status, false), true)
    assert.equal(model.historySaveTitle(status, false), '业务存储尚未就绪，暂不能保存历史版本')
  }
  assert.equal(model.historySaveTitle('ready', false), '将当前草稿保存为新的历史版本')
  assert.equal(model.historySaveTitle('ready', true), '正在保存当前草稿为历史版本')

  assert.equal(model.sourceLabel(undefined), '手动保存')
  assert.equal(model.sourceLabel({}), '手动保存')
  assert.equal(model.sourceLabel({ kind: 'manual' }), '手动保存')
  assert.equal(model.sourceLabel({ kind: 'ai' }), 'AI 生成')
  assert.equal(model.sourceLabel({ kind: 'restored' }), '恢复版本')
  assert.equal(model.sourceLabel({ kind: 'handoff' }), '交接内容')
  assert.equal(model.sourceLabel({ kind: 'ai', delivery: { id: 'd1', status: 'unread' } }), 'AI 交付')

  assert.equal(model.provenanceSource(undefined), '手动保存 · 无模型会话')
  assert.equal(model.provenanceSource({}), '手动保存')
  assert.equal(model.provenanceSource({ kind: 'manual' }), '手动保存')
  assert.equal(model.provenanceSource({ kind: 'ai' }), 'AI 创作 · 会话来源')
  assert.equal(model.provenanceSource({ kind: 'restored' }), '由历史版本恢复')
  assert.equal(model.provenanceSource({ kind: 'handoff' }), '创作页交接')
  assert.equal(
    model.provenanceSource({ kind: 'ai', delivery: { id: 'd1', status: 'unread' } }),
    '总控台任务真实交付 · 已核验并保存',
  )
})

test('delivery helpers let the live store override stored status without inventing unread state', () => {
  const delivery = { id: 'd1', status: 'unread' }
  const withDelivery = { id: 'e1', title: '交付', savedAt: 1, data: {}, source: { kind: 'ai', delivery } }
  const manual = { id: 'e2', title: '手写', savedAt: 1, data: {}, source: { kind: 'manual' } }
  assert.equal(model.isDeliveryEntry(withDelivery), true)
  assert.equal(model.isDeliveryEntry(manual), false)

  assert.equal(model.findEntryDelivery(withDelivery, []), undefined)
  assert.equal(model.findEntryDelivery(manual, [{ id: 'd1', status: 'unread' }]), undefined)
  const liveUnread = { id: 'd1', status: 'unread' }
  assert.equal(model.findEntryDelivery(withDelivery, [liveUnread]), liveUnread)
  assert.equal(model.isUnreadDeliveryEntry(manual, [liveUnread]), false)
  assert.equal(model.isUnreadDeliveryEntry(withDelivery, []), true)
  assert.equal(model.isUnreadDeliveryEntry(withDelivery, [liveUnread]), true)
  assert.equal(model.isUnreadDeliveryEntry(withDelivery, [{ id: 'other', status: 'viewed' }]), true)

  const liveViewed = { id: 'd1', status: 'viewed' }
  assert.equal(model.isUnreadDeliveryEntry(withDelivery, [liveViewed]), false)
  assert.equal(model.deliveryReadLabel(withDelivery, undefined), '新交付')
  assert.equal(model.deliveryReadLabel(withDelivery, liveUnread), '新交付')
  assert.equal(model.deliveryReadLabel(withDelivery, liveViewed), '已查看')
  assert.equal(model.deliveryReadLabel(withDelivery, { id: 'd1', status: 'unread', adoptedAt: 123 }), '已采用')
  assert.equal(model.deliveryReadLabel(manual, undefined), '手动保存')
  assert.equal(model.deliveryReadLabel(manual, liveViewed), '手动保存')
  assert.equal(
    model.deliveryReadLabel({ ...withDelivery, source: { kind: 'ai', delivery: { id: 'd1', status: 'viewed' } } }, undefined),
    '已查看',
  )
})

/* ------------------------------------------------------------------ */
/* Pure history preview                                                 */
/* ------------------------------------------------------------------ */

test('history preview projects fields, lists, narrative text and delivery originals', () => {
  const raw = {
    id: 'should-skip', selectedId: 'skip2', savedAt: 123, revision: 4, status: 'draft', knowledgeDoc: { secret: 1 },
    name: '  春茶礼盒  ', productName: '', notes: '  手写备注 ',
    profile: { account: '茶铺', toneLabel: '温和' },
    params: { ratio: '3:4', extra: ' 柔和光 ' },
    materialIds: ['m1'], selected: 'x',
    aiPlan: '  规划方案  ', body: '  正文内容  ',
    items: ['  条目一  ', { text: ' 条目二 ', evidence: ' 依据二 ' }, { title: '条目三', summary: '摘要三' }, { foo: 'bar' }, { nope: '   ' }],
    candidates: [{ text: ' 候选甲 ', field: 'tone', note: 'x' }, { title: '候选乙' }],
    screens: [{ title: '首屏', copy: '首屏副文案' }, { copy: '仅副文案' }],
    outline: [{ heading: '阶段', foo: 1 }],
    hash: 'a'.repeat(24),
    customField: ' 自定义值 ',
    duration: 30,
    active: true,
  }
  const sections = preview.buildHistoryPreview('titles', raw)
  assert.deepEqual(sections.map((section) => section.id), [
    'text-body', 'text-aiPlan', 'fields', 'list-items', 'list-candidates', 'list-screens', 'list-outline',
  ])
  assert.deepEqual(sections[0], { id: 'text-body', label: '正文', kind: 'text', text: '正文内容' })
  assert.deepEqual(sections[1], { id: 'text-aiPlan', label: 'AI 规划方案', kind: 'text', text: '规划方案' })
  assert.deepEqual(sections[2], {
    id: 'fields', label: '内容要点', kind: 'fields',
    fields: [
      { label: '产品名称', value: '春茶礼盒' },
      { label: '补充说明', value: '手写备注' },
      { label: 'Account', value: '茶铺' },
      { label: '语气标签', value: '温和' },
      { label: '画面比例', value: '3:4' },
      { label: '补充要求', value: '柔和光' },
      { label: 'Custom Field', value: '自定义值' },
      { label: '时长', value: '30' },
      { label: 'Active', value: 'true' },
    ],
  })
  assert.deepEqual(sections[3], {
    id: 'list-items', label: '生成内容', kind: 'items',
    items: [
      { text: '条目一' },
      { text: '条目二', detail: '依据：依据二' },
      { text: '条目三', detail: '摘要三' },
      { text: 'Foo：bar' },
    ],
  })
  assert.deepEqual(sections[4], {
    id: 'list-candidates', label: '待采用建议', kind: 'items',
    items: [{ text: '候选甲' }, { text: '候选乙' }], tone: 'candidate',
  })
  assert.deepEqual(sections[5], {
    id: 'list-screens', label: '详情页分屏', kind: 'items',
    items: [{ text: '首屏', detail: '首屏副文案' }, { text: '仅副文案' }],
  })
  assert.deepEqual(sections[6], {
    id: 'list-outline', label: '内容大纲', kind: 'items',
    items: [{ text: 'Heading：阶段\nFoo：1' }],
  })
  assert.equal(sections.some((section) => section.fields?.some((field) => /^[a-f0-9]{24}$/i.test(field.value))), false)

  // The stable entry re-exports the same pure projection.
  assert.deepEqual(previewEntry.buildHistoryPreview('titles', raw), sections)
})

test('history preview appends plain delivery text only once and renders structured delivery payloads', () => {
  const plain = preview.buildHistoryPreview('titles', { topic: '春茶' }, { content: '  交付原文  ' })
  assert.deepEqual(plain.map((section) => section.id), ['fields', 'delivery-original'])
  assert.deepEqual(plain[1], { id: 'delivery-original', label: '交付原文', kind: 'text', text: '交付原文' })

  const onlyDelivery = preview.buildHistoryPreview('titles', null, { content: '  只有交付  ' })
  assert.deepEqual(onlyDelivery, [
    { id: 'delivery-original', label: '本次交付内容', kind: 'text', text: '只有交付' },
  ])

  const alreadyShown = preview.buildHistoryPreview('titles', { body: '已经展示的正文' }, { content: '已经展示的正文' })
  assert.deepEqual(alreadyShown.map((section) => section.id), ['text-body'])

  const structured = preview.buildHistoryPreview('titles', { topic: '春茶' }, { content: '```json\n{"answer":"x"}\n```' })
  assert.deepEqual(structured.map((section) => section.id), ['fields', 'delivery-overview'])
  assert.equal(structured[1].kind, 'article')
  assert.equal(structured[1].label, '交付结果')
  assert.deepEqual(structured[1].blocks, [{ paragraphs: ['x'] }])

  const fencedPlain = preview.buildHistoryPreview('titles', null, { content: '```\n纯文本交付\n```' })
  assert.deepEqual(fencedPlain, [
    { id: 'delivery-original', label: '本次交付内容', kind: 'text', text: '纯文本交付' },
  ])
  assert.deepEqual(preview.buildHistoryPreview('titles', null, { content: '   ' }), [])
  assert.deepEqual(preview.buildHistoryPreview('titles', undefined), [])
})

test('structured AI delivery JSON renders as readable history for old raw summaries and all studios', () => {
  const payload = {
    segments: [
      {
        name: '开场：先说清适用人群',
        purpose: '建立主题边界，让观众知道这场分享讨论什么。',
        action: '欢迎新朋友并说明今天只讲三件事',
        spoken: '大家好，欢迎来到今天的分享。',
      },
      {
        name: '建立需求',
        purpose: '说明为什么需要更高效的创作方式',
        spoken: '我们每天都要处理许多重复的工作。',
      },
    ],
  }
  const serialized = JSON.stringify(payload)
  const rawEntry = {
    id: 'ai-json', pageId: 'live-script', projectId: null, title: '内容部 AI 主题直播脚本',
    summary: serialized.slice(0, 180), savedAt: NOW, revision: 1, data: {},
    source: {
      kind: 'ai',
      delivery: {
        id: 'delivery-json', pageId: 'live-script', title: '内容部 AI 主题直播脚本', summary: serialized.slice(0, 180),
        content: serialized, createdAt: NOW, rootSessionId: 'root-json', memberId: 'member-json', memberName: '小加',
        taskId: 'task-json', actionId: 'live-script:generate', skillName: 'live-skill', skillVersion: '1.0.0',
        contentHash: 'hash-json', seq: 1, status: 'unread',
      },
    },
  }

  // Titles and summaries: stored truncated JSON is recovered through the full
  // delivery payload, never shown with braces/quotes.
  assert.equal(format.historyEntryTitle(rawEntry), '内容部 AI 主题直播脚本')
  assert.equal(format.historyEntrySummary(rawEntry), '内容环节 2 项 · 开场：先说清适用人群 / 建立需求')
  const summaryWithoutDelivery = format.historyEntrySummary({ summary: serialized.slice(0, 180) })
  assert.ok(summaryWithoutDelivery?.includes('开场：先说清适用人群'))
  assert.equal(/[{}"\[\]]/.test(summaryWithoutDelivery ?? ''), false)
  assert.equal(format.historyEntryTitle({ title: '{"title":"春茶怎么选","summary":"三个日常判断"}' }), '春茶怎么选')
  assert.equal(format.historyEntrySummary({ summary: '2 个环节 · 3 个商品' }), '2 个环节 · 3 个商品')

  const sections = preview.buildHistoryPreview('live-script', {}, { content: serialized })
  assert.deepEqual(sections.map((section) => section.id), ['delivery-segments'])
  assert.equal(sections[0].kind, 'article')
  assert.equal(sections[0].label, '内容环节')
  assert.equal(sections[0].blocks.length, 2)
  assert.deepEqual(sections[0].blocks[0], {
    title: '开场：先说清适用人群',
    subtitle: '建立主题边界，让观众知道这场分享讨论什么。',
    paragraphs: ['大家好，欢迎来到今天的分享。'],
    fields: [{ label: '互动动作', value: '欢迎新朋友并说明今天只讲三件事' }],
  })
  assert.equal(sections[0].blocks[1].title, '建立需求')
  assert.equal(sections[0].blocks[1].subtitle, '说明为什么需要更高效的创作方式')
  assert.equal(JSON.stringify(sections).includes('"segments"'), false)

  // The unified reader shows article blocks with title/lead/body, no empty
  // placeholder and no raw serialized JSON in the rail or detail.
  const html = renderToStaticMarkup(h(history.StudioHistoryView, {
    pageLabel: '直播脚本', entries: [rawEntry], status: 'ready',
    onSaveCurrent: () => {}, onRestore: () => {}, onDelete: () => {}, onClear: () => {},
    onContinue: () => {}, onReference: () => {}, onAdopt: () => {},
  }))
  assert.ok(html.includes('no996-history__article'))
  assert.ok(html.includes('no996-history__blockTitle'))
  assert.ok(html.includes('开场：先说清适用人群'))
  assert.ok(html.includes('建立主题边界，让观众知道这场分享讨论什么。'))
  assert.ok(html.includes('大家好，欢迎来到今天的分享。'))
  assert.ok(html.includes('互动动作'))
  assert.ok(html.includes('内容环节 2 项 · 开场：先说清适用人群 / 建立需求'))
  assert.equal(html.includes('这条历史版本暂无可读内容'), false)
  assert.equal(html.includes('&quot;segments&quot;'), false)
  assert.equal(html.includes('{&quot;segments&quot;'), false)

  // 爆款标题等旧记录把 JSON 字符串放在 items 数组里，同样要转成可读内容。
  const oldItems = preview.buildHistoryPreview('titles', {
    items: [
      '{"date":"2026-11-16","topic":"把 AI 当作起步助手","body":"先让它帮你列思路。\\n\\n再自己核对。"}',
      '{"titles":["工作遇到卡点时，怎么用 AI？"]}',
    ],
  }, { content: '{"titles":["交付标题甲","交付标题乙"]}' })
  assert.deepEqual(oldItems.map((section) => section.id), ['structured-items', 'delivery-titles'])
  assert.equal(oldItems[0].kind, 'article')
  assert.deepEqual(oldItems[0].blocks[0], {
    title: '把 AI 当作起步助手',
    paragraphs: ['先让它帮你列思路。\n\n再自己核对。'],
    fields: [{ label: '日期', value: '2026-11-16' }],
  })
  assert.deepEqual(oldItems[0].blocks[1], { fields: [{ label: '备选标题', value: '工作遇到卡点时，怎么用 AI？' }] })
  assert.deepEqual(oldItems[1].items, [{ text: '交付标题甲' }, { text: '交付标题乙' }])
  assert.equal(JSON.stringify(oldItems).includes('\\"date\\"'), false)
  assert.equal(JSON.stringify(oldItems).includes('\\"titles\\"'), false)

  const joinedDocuments = preview.buildHistoryPreview('titles', {
    items: ['{"date":"2026-11-16","topic":"把 AI 当作起步助手","body":"先列思路。"}\n\n{"titles":["工作遇到卡点时，怎么用 AI？"]}'],
  })
  assert.equal(joinedDocuments.length, 1)
  assert.equal(joinedDocuments[0].kind, 'article')
  assert.equal(joinedDocuments[0].blocks?.length, 2)
  assert.equal(joinedDocuments[0].blocks?.[0].title, '把 AI 当作起步助手')
  assert.deepEqual(joinedDocuments[0].blocks?.[1].fields, [{ label: '备选标题', value: '工作遇到卡点时，怎么用 AI？' }])
  assert.equal(JSON.stringify(joinedDocuments).includes('\\"date\\"'), false)
})

/* ------------------------------------------------------------------ */
/* Pure shell / controls model                                          */
/* ------------------------------------------------------------------ */

test('shell geometry keeps gutter, body-width, divider and keyboard math', () => {
  assert.equal(geometry.parseRestoredGutter('12px'), 12)
  assert.equal(geometry.parseRestoredGutter(' 2.5rem '), 2.5)
  for (const raw of ['', 'abc', '-4px', '0', '0px']) {
    assert.equal(geometry.parseRestoredGutter(raw), 36)
  }
  assert.equal(geometry.availableRestoredBodyWidth(500, 36), 428)
  assert.equal(geometry.availableRestoredBodyWidth(50, 36), 0)
  assert.equal(geometry.availableRestoredBodyWidth(100, 0), 100)
  assert.equal(geometry.clampRestoredBodyWidth(1000, 640, 800), 800)
  assert.equal(geometry.clampRestoredBodyWidth(500, 640, 800), 640)
  assert.equal(geometry.clampRestoredBodyWidth(700.4, 640, 800), 700)
  assert.equal(geometry.clampRestoredBodyWidth(1000, 640, 400), 640)
  assert.equal(geometry.clampRestoredBodyWidth(640.5, 640, 800), 641)
  assert.equal(geometry.restoredBodyWidth(true, 900, 500, 640), 640)
  assert.equal(geometry.restoredBodyWidth(false, 900, 1000, 640), 900)
  assert.equal(geometry.restoredBodyWidth(false, 300, 1000, 640), 640)

  assert.equal(geometry.computePreviewMax(1200, 320), 868)
  assert.equal(geometry.computePreviewMax(1200, 320, 500), 500)
  assert.equal(geometry.computePreviewMax(1200, 320, undefined, 0.4), 475)
  assert.equal(geometry.computePreviewMax(1200, 320, 500, 0.4), 475)
  assert.equal(geometry.computePreviewMax(1200, 320, 500, 1), 500)
  assert.equal(geometry.computePreviewMax(1200, 320, 500, 0), 500)
  assert.equal(geometry.computePreviewMax(10, 320), 0)

  assert.deepEqual(geometry.computeDividerBounds(1200, 220, 320, 500, 0.4), { min: 220, max: 475 })
  assert.deepEqual(geometry.computeDividerBounds(400, 220, 320), { min: 0, max: 68 })
  assert.deepEqual(geometry.computeDividerBounds(10, 220, 320), { min: 0, max: 0 })
  assert.equal(geometry.clampDividerWidth(600, 1200, 220, 320, 500), 500)
  assert.equal(geometry.clampDividerWidth(100, 1200, 220, 320, 500), 220)
  assert.equal(geometry.clampDividerWidth(100, 400, 220, 320), 68)
  assert.equal(geometry.clampDividerWidth(-50, 400, 220, 320), 0)
  assert.equal(geometry.clampDividerWidth(250.6, 1200, 220, 320, 500), 251)
  assert.equal(geometry.resolveDividerDefaultWidth(1200, 320), 320)
  assert.equal(geometry.resolveDividerDefaultWidth(1200, 320, 0.3), 356)
  assert.equal(geometry.resolveDividerDefaultWidth(1200, 320, 0.5), 594)
  assert.equal(geometry.resolveDividerDefaultWidth(1200, 320, 1), 320)
  assert.equal(geometry.resolveDividerDefaultWidth(1200, 320, 0), 320)

  assert.equal(geometry.widthHandleKeyTarget('ArrowLeft', 'left', 500, 640, 900), 516)
  assert.equal(geometry.widthHandleKeyTarget('ArrowRight', 'left', 500, 640, 900), 484)
  assert.equal(geometry.widthHandleKeyTarget('ArrowLeft', 'right', 500, 640, 900), 484)
  assert.equal(geometry.widthHandleKeyTarget('ArrowRight', 'right', 500, 640, 900), 516)
  assert.equal(geometry.widthHandleKeyTarget('Home', 'left', 500, 640, 900), 640)
  assert.equal(geometry.widthHandleKeyTarget('End', 'right', 500, 640, 900), 900)
  assert.equal(geometry.widthHandleKeyTarget('Enter', 'left', 500, 640, 900), null)
  assert.equal(geometry.widthHandleKeyTarget('ArrowRight', 'left', 500, 640, 900, 8), 492)

  assert.equal(geometry.dividerKeyTarget('ArrowLeft', 300, 220, 500, false, 16), 284)
  assert.equal(geometry.dividerKeyTarget('ArrowRight', 300, 220, 500, false, 16), 316)
  assert.equal(geometry.dividerKeyTarget('ArrowLeft', 300, 220, 500, true, 16), 316)
  assert.equal(geometry.dividerKeyTarget('ArrowRight', 300, 220, 500, true, 16), 284)
  assert.equal(geometry.dividerKeyTarget('Home', 300, 220, 500, false, 16), 220)
  assert.equal(geometry.dividerKeyTarget('End', 300, 220, 500, false, 16), 500)
  assert.equal(geometry.dividerKeyTarget('Tab', 300, 220, 500, false, 16), null)
  assert.equal(geometry.dividerKeyTarget('ArrowRight', 300, 220, 500, false, 8), 308)
})

test('controls model keeps class names, option navigation and menu placement', () => {
  assert.equal(controlsModel.restoredTopbarButtonClass('default', ''), 'no996-restored__topbarBtn')
  assert.equal(controlsModel.restoredTopbarButtonClass('primary', ''), 'no996-restored__topbarBtn no996-restored__topbarBtn--primary')
  assert.equal(controlsModel.restoredTopbarButtonClass('default', 'foo'), 'no996-restored__topbarBtn foo')
  assert.equal(controlsModel.restoredTopbarButtonClass('primary', 'foo'), 'no996-restored__topbarBtn no996-restored__topbarBtn--primary foo')
  assert.equal(controlsModel.restoredTopbarBindClass(false, ''), 'no996-restored__topbarBind')
  assert.equal(controlsModel.restoredTopbarBindClass(true, ''), 'no996-restored__topbarBind is-on')
  assert.equal(controlsModel.restoredTopbarBindClass(false, 'x'), 'no996-restored__topbarBind x')
  assert.equal(controlsModel.restoredTopbarBindClass(true, 'x'), 'no996-restored__topbarBind is-on x')
  assert.equal(controlsModel.restoredTopbarStatusClass(''), 'no996-restored__topbarStatus')
  assert.equal(controlsModel.restoredTopbarStatusClass('x'), 'no996-restored__topbarStatus x')
  assert.equal(controlsModel.restoredSelectRootClass('topbar', false, false, ''), 'no996-restored-select no996-restored-select--topbar')
  assert.equal(controlsModel.restoredSelectRootClass('field', true, false, 'x'), 'no996-restored-select no996-restored-select--field is-open x')
  assert.equal(controlsModel.restoredSelectRootClass('inline', false, true, ''), 'no996-restored-select no996-restored-select--inline is-disabled')
  assert.equal(controlsModel.restoredSelectRootClass('inline', true, true, 'x'), 'no996-restored-select no996-restored-select--inline is-open is-disabled x')

  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B', disabled: true },
    { value: 'c', label: 'C' },
    { value: 'd', label: 'D' },
  ]
  assert.deepEqual(controlsModel.enabledOptionIndexes(options), [0, 2, 3])
  assert.deepEqual(controlsModel.enabledOptionIndexes([]), [])
  assert.equal(controlsModel.selectedOptionIndex(options, 'c'), 2)
  assert.equal(controlsModel.selectedOptionIndex(options, 'missing'), -1)
  assert.equal(controlsModel.initialActiveOptionIndex(options, 'b'), 1)
  assert.equal(controlsModel.initialActiveOptionIndex(options, 'missing'), -1)
  assert.equal(controlsModel.openMenuActiveOptionIndex(options, 'b'), 0)
  assert.equal(controlsModel.openMenuActiveOptionIndex(options, 'c'), 2)
  assert.equal(controlsModel.openMenuActiveOptionIndex(options, 'missing'), 0)
  assert.equal(controlsModel.openMenuActiveOptionIndex(options.map((option) => ({ ...option, disabled: true })), 'a'), -1)
  assert.equal(controlsModel.openMenuActiveOptionIndex([], 'a'), -1)
  assert.equal(controlsModel.moveActiveOptionIndex([0, 2, 3], 2, 1), 3)
  assert.equal(controlsModel.moveActiveOptionIndex([0, 2, 3], 3, 1), 0)
  assert.equal(controlsModel.moveActiveOptionIndex([0, 2, 3], 0, -1), 3)
  assert.equal(controlsModel.moveActiveOptionIndex([0, 2, 3], 2, -1), 0)
  assert.equal(controlsModel.moveActiveOptionIndex([0, 2, 3], 99, 1), 0)
  assert.equal(controlsModel.moveActiveOptionIndex([0, 2, 3], 99, -1), 3)
  assert.equal(controlsModel.moveActiveOptionIndex([], 0, 1), -1)
  assert.equal(controlsModel.edgeActiveOptionIndex([0, 2, 3], 'first'), 0)
  assert.equal(controlsModel.edgeActiveOptionIndex([0, 2, 3], 'last'), 3)
  assert.equal(controlsModel.edgeActiveOptionIndex([], 'first'), null)
  assert.equal(controlsModel.edgeActiveOptionIndex([], 'last'), null)

  assert.deepEqual(
    controlsModel.computeSelectMenuPlacement({ left: 100, width: 200, top: 100, bottom: 140 }, 1000, 800),
    { left: 100, width: 200, maxHeight: 268, top: 146, bottom: 'auto' },
  )
  assert.deepEqual(
    controlsModel.computeSelectMenuPlacement({ left: 10, width: 40, top: 20, bottom: 60 }, 100, 300),
    { left: 8, width: 84, maxHeight: 232, top: 66, bottom: 'auto' },
  )
  assert.deepEqual(
    controlsModel.computeSelectMenuPlacement({ left: 100, width: 200, top: 700, bottom: 740 }, 1000, 800),
    { left: 100, width: 200, maxHeight: 268, top: 'auto', bottom: 106 },
  )
  assert.deepEqual(
    controlsModel.computeSelectMenuPlacement({ left: 30, width: 100, top: 30, bottom: 700 }, 800, 800),
    { left: 30, width: 168, maxHeight: 120, top: 706, bottom: 'auto' },
  )
  assert.deepEqual(
    controlsModel.computeSelectMenuPlacement({ left: 950, width: 100, top: 100, bottom: 140 }, 600, 800),
    { left: 424, width: 168, maxHeight: 268, top: 146, bottom: 'auto' },
  )
  assert.deepEqual(
    controlsModel.computeSelectMenuPlacement({ left: 0, width: 700, top: 100, bottom: 140 }, 500, 800),
    { left: 8, width: 484, maxHeight: 268, top: 146, bottom: 'auto' },
  )
})

/* ------------------------------------------------------------------ */
/* Handoff + hook helpers                                              */
/* ------------------------------------------------------------------ */

test('buildRestoredHandoff and handoffDraft keep the existing host payload contract', async () => {
  const input = {
    pageId: 'titles',
    methodId: 'titles.generate',
    title: '爆款标题',
    draftText: '  春茶选题  ',
    context: { spaceId: 'space-1', projectId: 'proj-1' },
    items: [{ id: 'i1', text: '标题一' }],
    selectedItemIds: ['i1'],
    targetItemId: 'i1',
    mode: 'rewrite',
  }
  const expected = {
    kind: 'no996-studio-handoff',
    pageId: 'titles',
    presetId: 'content-creation',
    methodId: 'titles.generate',
    mode: 'rewrite',
    title: '爆款标题',
    draftId: 'restored-titles',
    version: 1,
    projectId: 'proj-1',
    spaceId: 'space-1',
    selectedItemIds: ['i1'],
    targetItemId: 'i1',
    form: {
      topic: '春茶选题', productRefId: '', productText: '', personaRefId: '', personaText: '',
      goal: '', platform: '', params: {},
    },
    items: [{ id: 'i1', text: '标题一' }],
    draftText: '春茶选题',
  }
  assert.deepEqual(handoff.buildRestoredHandoff(input), expected)
  assert.deepEqual(restored.buildRestoredHandoff(input), expected)
  assert.deepEqual(handoff.buildRestoredHandoff({ pageId: 'voice', methodId: 'm', title: '配音', draftText: '   ' }), {
    ...expected,
    pageId: 'voice',
    methodId: 'm',
    mode: 'generate',
    title: '配音',
    draftId: 'restored-voice',
    projectId: null,
    spaceId: null,
    selectedItemIds: [],
    targetItemId: null,
    form: { ...expected.form, topic: '' },
    items: [],
    draftText: '',
  })

  assert.equal(await handoff.handoffDraft(undefined, input), false)
  assert.equal(await handoff.handoffDraft({}, input), false)
  const sent = []
  assert.equal(await handoff.handoffDraft({ bringToConversation: (payload) => { sent.push(payload) } }, input), true)
  assert.deepEqual(sent, [expected])
  assert.equal(await handoff.handoffDraft({ bringToConversation: () => false }, input), false)
  assert.equal(await handoff.handoffDraft({ bringToConversation: () => { throw new Error('offline') } }, input), false)
  assert.equal(await restored.handoffDraft({ bringToConversation: async () => undefined }, input), true)
})

test('notify maps restored tones to host tones and swallows optional-surface failures', () => {
  const calls = []
  const actions = { notify: (message, tone) => calls.push([message, tone]) }
  handoff.notify(actions, 'a')
  handoff.notify(actions, 'b', 'info')
  handoff.notify(actions, 'c', 'success')
  handoff.notify(actions, 'd', 'warning')
  handoff.notify(actions, 'e', 'error')
  handoff.notify(actions, 'f', 'ok')
  handoff.notify(undefined, 'ignored')
  handoff.notify({ notify: () => { throw new Error('host down') } }, 'safe')
  assert.deepEqual(calls, [
    ['a', 'info'], ['b', 'info'], ['c', 'success'], ['d', 'info'], ['e', 'error'], ['f', 'success'],
  ])
})

/* ------------------------------------------------------------------ */
/* SSR: shell + controls                                                */
/* ------------------------------------------------------------------ */

test('SSR shell keeps root, header, body handles and column divider markup', () => {
  const rootHtml = renderToStaticMarkup(h(restored.RestoredRoot, {
    pageId: 'titles', className: 'page', labelledBy: 'title-1',
  }, h('span', null, 'child')))
  assert.ok(rootHtml.includes('class="no996-restored page"'))
  assert.ok(rootHtml.includes('data-no996-studio-root=""'))
  assert.ok(rootHtml.includes('data-no996-restored=""'))
  assert.ok(rootHtml.includes('data-studio-page="titles"'))
  assert.ok(rootHtml.includes('aria-labelledby="title-1"'))
  assert.ok(rootHtml.includes('<span>child</span>'))

  const headerHtml = renderToStaticMarkup(h(restored.RestoredHeader, {
    title: '爆款标题', aiStatus: 'ready', leading: h('span', null, 'LEAD'), compact: h('span', null, 'COMPACT'),
    actions: h('button', null, 'ACT'), titleId: 'title-1',
  }))
  assert.ok(headerHtml.includes('class="no996-restored__pageHead"'))
  assert.ok(headerHtml.includes('class="no996-restored__aiDot is-ready"'))
  assert.ok(headerHtml.includes('data-studio-ai-status="ready"'))
  assert.ok(headerHtml.includes('title="已连接 AI 执行"'))
  assert.ok(headerHtml.includes('aria-label="已连接 AI 执行"'))
  assert.ok(headerHtml.includes('<h1 class="no996-restored__pageTitle" id="title-1">爆款标题</h1>'))
  assert.ok(headerHtml.includes('<div class="no996-restored__topbarLead"><span>LEAD</span></div>'))
  assert.ok(headerHtml.includes('<div class="no996-restored__topbarCompact"><span>COMPACT</span></div>'))
  assert.ok(headerHtml.includes('<div class="no996-restored__topbarSide">'))
  assert.ok(headerHtml.includes('<button>ACT</button>'))

  const unavailableHtml = renderToStaticMarkup(h(restored.RestoredHeader, { title: '配音工坊', aiStatus: 'unavailable' }))
  assert.ok(unavailableHtml.includes('class="no996-restored__aiDot is-unavailable"'))
  assert.ok(unavailableHtml.includes('aria-label="未连接 AI 执行"'))
  assert.equal(unavailableHtml.includes('no996-restored__topbarSide'), false)
  const customTitle = renderToStaticMarkup(h(restored.RestoredHeader, { title: 'x', aiStatus: 'ready', aiStatusTitle: '自定义提示' }))
  assert.ok(customTitle.includes('aria-label="自定义提示"'))
  const plainHeader = renderToStaticMarkup(h(restored.RestoredHeader, { title: 'x' }))
  assert.equal(plainHeader.includes('no996-restored__aiDot'), false)

  assert.equal(typeof topbarExtras.StudioTopbarExtrasProvider, 'function')
  assert.equal(typeof topbarExtras.useStudioTopbarExtras, 'function')

  const bodyHtml = renderToStaticMarkup(h(restored.RestoredBody, {
    className: 'page', innerClassName: 'inner', defaultWidth: 900, minWidth: 500,
  }, h('span', null, 'BODY')))
  assert.ok(bodyHtml.includes('class="no996-restored__body page"'))
  assert.ok(bodyHtml.includes('style="--restored-content-width:900px"'))
  assert.ok(bodyHtml.includes('class="no996-restored__bodyInner inner"'))
  assert.ok(bodyHtml.includes('<span>BODY</span>'))
  assert.equal((bodyHtml.match(/data-no996-width-handle="left"/g) ?? []).length, 1)
  assert.equal((bodyHtml.match(/data-no996-width-handle="right"/g) ?? []).length, 1)
  assert.ok(bodyHtml.includes('role="separator"'))
  assert.ok(bodyHtml.includes('aria-orientation="vertical"'))
  assert.ok(bodyHtml.includes('aria-label="左侧内容宽度拖拽栏"'))
  assert.ok(bodyHtml.includes('aria-label="右侧内容宽度拖拽栏"'))
  assert.ok(bodyHtml.includes('aria-valuemin="500"'))
  assert.ok(bodyHtml.includes('aria-valuemax="900"'))
  assert.ok(bodyHtml.includes('aria-valuenow="900"'))
  assert.equal((bodyHtml.match(/tabindex="0"/g) ?? []).length, 2)
  assert.ok(bodyHtml.includes('data-side="left"'))
  assert.ok(bodyHtml.includes('data-side="right"'))

  const dividerHtml = renderToStaticMarkup(h(restored.RestoredColumnDivider, {
    label: '调整预览宽度', previewSelector: '.preview', widthVariable: '--preview-width', className: 'extra',
  }))
  assert.ok(dividerHtml.includes('class="no996-restored__colDivider extra"'))
  assert.ok(dividerHtml.includes('role="separator"'))
  assert.ok(dividerHtml.includes('aria-label="调整预览宽度"'))
  assert.ok(dividerHtml.includes('aria-orientation="vertical"'))
  assert.ok(dividerHtml.includes('aria-valuemin="220"'))
  assert.ok(dividerHtml.includes('aria-valuemax="320"'))
  assert.ok(dividerHtml.includes('aria-valuenow="320"'))
  assert.ok(dividerHtml.includes('data-no996-col-divider=""'))
  assert.ok(dividerHtml.includes('tabindex="0"'))
})

test('SSR controls keep topbar pills and the accessible custom select contract', () => {
  const defaultButton = renderToStaticMarkup(h(controls.RestoredTopbarButton, { className: 'extra' }, '默认'))
  assert.ok(defaultButton.includes('type="button"'))
  assert.ok(defaultButton.includes('class="no996-restored__topbarBtn extra"'))
  assert.ok(defaultButton.includes('默认'))
  const primaryButton = renderToStaticMarkup(h(controls.RestoredTopbarButton, {
    variant: 'primary', type: 'submit', disabled: true, title: '提交',
  }, '主要'))
  assert.ok(primaryButton.includes('type="submit"'))
  assert.ok(primaryButton.includes('class="no996-restored__topbarBtn no996-restored__topbarBtn--primary"'))
  assert.ok(primaryButton.includes('disabled=""'))
  assert.ok(primaryButton.includes('title="提交"'))

  const interactiveBind = renderToStaticMarkup(h(controls.RestoredTopbarBind, {
    active: true, onClick: () => {}, title: '绑定', ariaLabel: '绑定状态',
  }, '已绑定'))
  assert.ok(interactiveBind.startsWith('<button'))
  assert.ok(interactiveBind.includes('type="button"'))
  assert.ok(interactiveBind.includes('class="no996-restored__topbarBind is-on"'))
  assert.ok(interactiveBind.includes('aria-pressed="true"'))
  assert.ok(interactiveBind.includes('data-on=""'))
  assert.ok(interactiveBind.includes('aria-label="绑定状态"'))
  const pressedBind = renderToStaticMarkup(h(controls.RestoredTopbarBind, {
    active: true, ariaPressed: false, onClick: () => {},
  }, '状态'))
  assert.ok(pressedBind.includes('aria-pressed="false"'))
  const passiveBind = renderToStaticMarkup(h(controls.RestoredTopbarBind, { active: false, className: 'x' }, '静态'))
  assert.ok(passiveBind.startsWith('<span'))
  assert.ok(passiveBind.includes('class="no996-restored__topbarBind x"'))
  assert.equal(passiveBind.includes('aria-pressed'), false)
  assert.equal(passiveBind.includes('data-on'), false)

  const statusHtml = renderToStaticMarkup(h(controls.RestoredTopbarStatus, { title: '提示' }, '状态'))
  assert.ok(statusHtml.startsWith('<span'))
  assert.ok(statusHtml.includes('class="no996-restored__topbarStatus"'))
  assert.ok(statusHtml.includes('role="status"'))
  const noteHtml = renderToStaticMarkup(h(controls.RestoredTopbarStatus, { role: 'note', className: 'x' }, '说明'))
  assert.ok(noteHtml.includes('role="note"'))
  assert.ok(noteHtml.includes('class="no996-restored__topbarStatus x"'))

  const selectOptions = [
    { value: 'work', label: '创作' },
    { value: 'history', label: '历史' },
    { value: 'off', label: '停用', disabled: true },
  ]
  const closed = renderToStaticMarkup(h(controls.RestoredSelect, {
    value: 'history', options: selectOptions, onChange: () => {}, ariaLabel: '页面视图', variant: 'field', className: 'extra',
  }))
  assert.ok(closed.includes('class="no996-restored-select no996-restored-select--field extra"'))
  assert.ok(closed.includes('data-no996-select="field"'))
  assert.ok(closed.includes('role="combobox"'))
  assert.ok(closed.includes('aria-label="页面视图"'))
  assert.ok(closed.includes('aria-haspopup="listbox"'))
  assert.ok(closed.includes('aria-expanded="false"'))
  assert.ok(closed.includes('aria-controls="'))
  assert.equal(closed.includes('aria-activedescendant'), false)
  assert.ok(closed.includes('no996-restored-select__value">历史</span>'))
  assert.equal(closed.includes('role="listbox"'), false)
  assert.equal(/<select[\s>]/.test(closed), false)
  assert.equal(/<option[\s>]/.test(closed), false)

  const placeholder = renderToStaticMarkup(h(controls.RestoredSelect, {
    value: 'missing', options: selectOptions, onChange: () => {}, disabled: true, variant: 'inline', title: '不可用',
  }))
  assert.ok(placeholder.includes('no996-restored-select--inline is-disabled'))
  assert.ok(placeholder.includes('aria-disabled="true"'))
  assert.ok(placeholder.includes('disabled=""'))
  assert.ok(placeholder.includes('title="不可用"'))
  assert.ok(placeholder.includes('no996-restored-select__value">请选择</span>'))
})

/* ------------------------------------------------------------------ */
/* SSR: history views                                                   */
/* ------------------------------------------------------------------ */

const NOW = 1_700_000_000_000
const DELIVERY = {
  id: 'd1', pageId: 'titles', pageLabel: '爆款标题', title: '交付标题', summary: '来自小加的交付',
  content: '交付正文', createdAt: NOW, status: 'unread', rootSessionId: 'sess-1', memberId: 'm1',
  memberName: '小加', taskId: 'task-1', actionId: 'act-1', skillName: 'title-skill', skillVersion: '1.0.0',
  contentHash: 'hash-1', seq: 1, historyId: 'e2',
}
const HISTORY_ENTRIES = [
  {
    id: 'e1', pageId: 'titles', projectId: null, title: '春茶上新', summary: '旧摘要', savedAt: NOW, revision: 1,
    data: { topic: '春茶', aiPlan: '旧规划' }, source: { kind: 'manual' },
  },
  {
    id: 'e2', pageId: 'titles', projectId: null, title: '交付标题', summary: '来自小加的交付', savedAt: NOW + 1000, revision: 2,
    data: {
      topic: '春茶',
      items: ['条目一', { text: '条目二', evidence: '依据二' }],
      candidates: [{ text: '候选甲' }],
      aiPlan: '交付规划',
    },
    source: {
      kind: 'ai', sessionId: 'sess-1',
      execution: {
        actionId: 'act-1', skill: 'title-skill', version: '1.0.0', adoption: 'adopted',
        presetId: 'content-creation', model: { provider: 'synthetic', model: 'model-x' }, contentHash: 'abcdef1234567890',
      },
      batch: { mutationId: 'm1', rowId: 'row-1', rootSessionId: 'sess-1', taskId: 'batch-task-1', memberId: 'm1' },
      delivery: DELIVERY,
    },
  },
  {
    id: 'e3', pageId: 'titles', projectId: null, title: '候选标题', summary: '候选摘要', savedAt: NOW + 2000, revision: 3,
    data: {}, source: {
      kind: 'ai',
      execution: { actionId: 'act-2', skill: 'title-skill', version: '1.0.0', adoption: 'candidate' },
    },
  },
]

test('SSR history workspace keeps empty, saving, error, conflict and unavailable states honest', () => {
  const base = {
    pageLabel: '爆款标题', entries: [], onSaveCurrent: () => {}, onRestore: () => {}, onDelete: () => {},
  }
  const unavailable = renderToStaticMarkup(h(history.StudioHistoryView, base))
  assert.ok(unavailable.includes('class="no996-history no996-studio-history"'))
  assert.ok(unavailable.includes('aria-label="爆款标题历史记录"'))
  assert.ok(unavailable.includes('data-studio-history-workspace="爆款标题"'))
  assert.ok(unavailable.includes('data-no996-history-css=""'))
  assert.ok(unavailable.includes('class="no996-history__search"'))
  assert.ok(unavailable.includes('placeholder="搜索爆款标题历史…"'))
  assert.ok(unavailable.includes('aria-label="搜索爆款标题历史"'))
  assert.ok(unavailable.includes('data-studio-history-status="unavailable"'))
  assert.ok(unavailable.includes('class="no996-history__statusDot is-idle"'))
  assert.ok(unavailable.includes('未连接业务存储'))
  assert.ok(unavailable.includes('data-studio-history-save=""'))
  assert.ok(unavailable.includes('title="业务存储尚未就绪，暂不能保存历史版本"'))
  assert.ok(unavailable.includes('disabled=""'))
  assert.equal(unavailable.includes('data-studio-history-clear'), false)
  assert.ok(unavailable.includes('data-studio-history-empty="none"'))
  assert.ok(unavailable.includes('暂无爆款标题历史版本'))
  assert.ok(unavailable.includes('当前预览未连接业务存储；正式工作台会通过当前空间保存记录。'))

  const ready = renderToStaticMarkup(h(history.StudioHistoryView, {
    ...base, entries: HISTORY_ENTRIES, status: 'ready', onClear: () => {},
  }))
  assert.ok(ready.includes('data-studio-history-status="ready"'))
  assert.ok(ready.includes('class="no996-history__statusDot "'))
  assert.ok(ready.includes('3 条版本 · 已连接业务存储'))
  assert.ok(ready.includes('title="将当前草稿保存为新的历史版本"'))
  assert.equal(ready.includes('disabled=""'), false)
  assert.ok(ready.includes('data-studio-history-clear=""'))
  assert.ok(ready.includes('清空记录'))

  const saving = renderToStaticMarkup(h(history.StudioHistoryView, {
    ...base, entries: HISTORY_ENTRIES, status: 'ready', saving: true, onClear: () => {},
  }))
  assert.ok(saving.includes('正在保存…'))
  assert.ok(saving.includes('class="no996-history__statusDot is-idle"'))
  assert.ok(saving.includes('title="正在保存当前草稿为历史版本"'))
  assert.ok(saving.includes('disabled=""'))

  const loading = renderToStaticMarkup(h(history.StudioHistoryView, { ...base, status: 'loading' }))
  assert.ok(loading.includes('data-studio-history-status="loading"'))
  assert.ok(loading.includes('正在读取历史记录…'))
  assert.ok(loading.includes('正在读取历史记录'))
  assert.ok(loading.includes('请稍候，正在从当前空间的业务存储读取。'))

  const failed = renderToStaticMarkup(h(history.StudioHistoryView, {
    ...base, status: 'error', error: '读取失败', onRetry: () => {},
  }))
  assert.ok(failed.includes('class="no996-history__alert"'))
  assert.ok(failed.includes('role="alert"'))
  assert.ok(failed.includes('读取失败。当前草稿仍保留，不会显示为已保存。'))
  assert.ok(failed.includes('data-studio-history-retry=""'))
  assert.ok(failed.includes('重试读取'))
  assert.ok(failed.includes('class="no996-history__statusDot is-error"'))

  const conflict = renderToStaticMarkup(h(history.StudioHistoryView, {
    ...base, entries: HISTORY_ENTRIES, status: 'ready', conflict: true,
  }))
  assert.ok(conflict.includes('保存冲突 · 当前草稿未被覆盖'))
  assert.ok(conflict.includes('草稿已在其他窗口更新。当前人工稿未被覆盖，可继续把修改保存为新版本。'))
  assert.ok(conflict.includes('class="no996-history__statusDot is-error"'))
  assert.equal(conflict.includes('data-studio-history-retry'), false)
})

test('SSR history workspace keeps rail tags, reader preview and provenance attributes', () => {
  const html = renderToStaticMarkup(h(history.StudioHistoryView, {
    pageLabel: '爆款标题',
    entries: HISTORY_ENTRIES,
    status: 'ready',
    onSaveCurrent: () => {},
    onRestore: () => {},
    onDelete: () => {},
    onClear: () => {},
    onContinue: () => {},
    onReference: () => {},
    onAdopt: () => {},
  }))
  assert.ok(html.includes('class="no996-history__workspace"'))
  assert.ok(html.includes('aria-label="爆款标题版本列表"'))
  assert.ok(html.includes('版本记录'))
  assert.ok(html.includes('no996-history__railCount">3 条</span>'))
  assert.ok(html.includes('role="listbox"'))
  assert.ok(html.includes('aria-label="选择要查看的历史版本"'))
  assert.equal((html.match(/role="option"/g) ?? []).length, 3)
  assert.ok(html.includes('data-studio-history-entry="e1"'))
  assert.ok(html.includes('data-studio-history-entry="e2"'))
  assert.ok(html.includes('data-studio-history-entry="e3"'))
  assert.equal((html.match(/aria-selected="true"/g) ?? []).length, 1)
  assert.ok(html.includes('data-history-unread="true"'))
  assert.ok(html.includes('no996-history__tag--unread">新交付'))
  assert.ok(html.includes('no996-history__tag--ai">AI 交付'))
  assert.ok(html.includes('no996-history__tag">候选'))
  assert.ok(html.includes('手动保存'))

  // The first entry is selected by default (manual source).
  assert.ok(html.includes('data-studio-history-detail="e1"'))
  assert.equal(html.includes('data-studio-delivery-content='), false)
  assert.ok(html.includes('aria-label="春茶上新 详情"'))
  assert.ok(html.includes('data-history-section="text-aiPlan"'))
  assert.ok(html.includes('data-history-section="fields"'))
  assert.ok(html.includes('<p class="no996-history__text">旧规划</p>'))
  assert.ok(html.includes('<dt>选题 / 主题</dt><dd>春茶</dd>'))
  assert.ok(html.includes('data-studio-history-provenance=""'))
  assert.ok(html.includes('手动保存'))
  assert.ok(html.includes('修订 1'))
  assert.ok(html.includes('data-history-action="continue"') === false, 'manual entry has no session to continue')
  assert.ok(html.includes('data-history-action="reference"'))
  assert.ok(html.includes('data-history-action="adopt"'))
  assert.ok(html.includes('data-history-action="restore"'))
  assert.ok(html.includes('aria-label="删除历史记录"'))
  assert.ok(html.includes('class="no996-history__actions"'))

  // Delivery entry alone shows delivery metadata plus text/fields/items sections.
  const deliveryHtml = renderToStaticMarkup(h(history.StudioHistoryView, {
    pageLabel: '爆款标题',
    entries: [HISTORY_ENTRIES[1]],
    status: 'ready',
    onSaveCurrent: () => {},
    onRestore: () => {},
    onDelete: () => {},
    onContinue: () => {},
    onReference: () => {},
    onAdopt: () => {},
  }))
  assert.ok(deliveryHtml.includes('data-studio-history-detail="e2"'))
  assert.ok(deliveryHtml.includes('data-studio-delivery-content="d1"'))
  assert.ok(deliveryHtml.includes('data-history-section="text-aiPlan"'))
  assert.ok(deliveryHtml.includes('data-history-section="fields"'))
  assert.ok(deliveryHtml.includes('data-history-section="list-items"'))
  assert.ok(deliveryHtml.includes('data-history-section="list-candidates"'))
  assert.ok(deliveryHtml.includes('data-tone="candidate"'))
  assert.ok(deliveryHtml.includes('data-history-section="delivery-original"'))
  assert.ok(deliveryHtml.includes('<p class="no996-history__text">交付正文</p>'))
  assert.ok(deliveryHtml.includes('交付原文'))
  assert.ok(deliveryHtml.includes('data-history-action="continue"'))
  assert.ok(deliveryHtml.includes('继续对话'))
  assert.ok(deliveryHtml.includes('新交付'))
  assert.ok(deliveryHtml.includes('已采用'))
  assert.ok(deliveryHtml.includes('执行成员'))
  assert.ok(deliveryHtml.includes('小加'))
  assert.ok(deliveryHtml.includes('对应任务'))
  assert.ok(deliveryHtml.includes('task-1'))
  assert.ok(deliveryHtml.includes('执行预设'))
  assert.ok(deliveryHtml.includes('content-creation'))
  assert.ok(deliveryHtml.includes('动作标识'))
  assert.ok(deliveryHtml.includes('act-1'))
  assert.ok(deliveryHtml.includes('技能版本'))
  assert.ok(deliveryHtml.includes('title-skill@1.0.0'))
  assert.ok(deliveryHtml.includes('执行模型'))
  assert.ok(deliveryHtml.includes('synthetic / model-x'))
  assert.ok(deliveryHtml.includes('内容校验'))
  assert.ok(deliveryHtml.includes('abcdef123456'))
  assert.ok(deliveryHtml.includes('批量任务'))
  assert.ok(deliveryHtml.includes('row-1 · batch-task-1'))
  assert.ok(deliveryHtml.includes('原始会话'))
  assert.ok(deliveryHtml.includes('总控台任务真实交付 · 已核验并保存'))

  const viewSwitch = renderToStaticMarkup(h(history.StudioViewSwitch, {
    view: 'history', onChange: () => {}, historyCount: 2, ariaLabel: '切换视图',
  }))
  assert.ok(viewSwitch.includes('class="no996-topbarSeg"'))
  assert.ok(viewSwitch.includes('role="tablist"'))
  assert.ok(viewSwitch.includes('aria-label="切换视图"'))
  assert.equal((viewSwitch.match(/role="tab"/g) ?? []).length, 2)
  assert.ok(viewSwitch.includes('aria-selected="false"'))
  assert.ok(viewSwitch.includes('aria-selected="true"'))
  assert.ok(viewSwitch.includes('class="is-active"'))
  assert.ok(viewSwitch.includes('历史 (2)'))
  const noCount = renderToStaticMarkup(h(history.StudioViewSwitch, { view: 'work', onChange: () => {} }))
  assert.ok(noCount.includes('aria-label="页面视图"'))
  assert.ok(noCount.includes('>历史</button>'))
  assert.ok(noCount.includes('>创作</button>'))

  const compact = renderToStaticMarkup(h(history.StudioViewCompactSelect, {
    view: 'work', onChange: () => {}, historyCount: 2,
  }))
  assert.ok(compact.includes('role="combobox"'))
  assert.ok(compact.includes('no996-restored-select--topbar'))
  assert.ok(compact.includes('no996-restored-select__value">创作</span>'))
  assert.ok(compact.includes('role="listbox"') === false)
})

/* ------------------------------------------------------------------ */
/* Browser behavior harness                                             */
/* ------------------------------------------------------------------ */

const HARNESS_ENTRY = `
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { StudioHistoryView, StudioViewSwitch, StudioViewCompactSelect, useStudioHistory, useStudioDeliveryHistoryFocus } from './plugins/workbench-brand/src/client/studios/restored/shared/history.tsx'
import { RestoredSelect } from './plugins/workbench-brand/src/client/studios/restored/shared/controls.tsx'
import { resetDeliveryStoreForTests } from './shared/workbench-delivery-store.ts'

let root = null
const calls = { saves: 0, restore: [], delete: [], clear: 0, retry: 0, continue: [], reference: [], adopt: [], change: [], view: [], focusHistory: [], viewedEvents: [] }
window.__restoredShared = { calls }
window.addEventListener('no996:studio-delivery-viewed', (event) => {
  calls.viewedEvents.push(event.detail && event.detail.id)
})

function unmount() {
  if (root) {
    root.unmount()
    root = null
  }
}

function HistoryHost({ initialEntries }) {
  const [entries, setEntries] = useState(initialEntries)
  return React.createElement(StudioHistoryView, {
    pageLabel: '爆款标题',
    entries,
    status: 'ready',
    saving: false,
    conflict: false,
    onSaveCurrent: () => { calls.saves += 1 },
    onClear: () => { calls.clear += 1; setEntries([]) },
    onRetry: () => { calls.retry += 1 },
    onRestore: (entry) => { calls.restore.push(entry.id) },
    onDelete: (id) => { calls.delete.push(id); setEntries((prev) => prev.filter((item) => item.id !== id)) },
    onContinue: (entry) => { calls.continue.push(entry.id) },
    onReference: (entry) => { calls.reference.push(entry.id) },
    onAdopt: (entry) => { calls.adopt.push(entry.id) },
  })
}

window.__mountHistory = (entries) => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(HistoryHost, { initialEntries: entries }))
}

function SelectHost({ options, initial, variant, disabled }) {
  const [value, setValue] = useState(initial)
  return React.createElement('div', null,
    React.createElement(RestoredSelect, {
      ariaLabel: '测试选择', value, options, variant, disabled,
      onChange: (next) => { calls.change.push(next); setValue(next) },
    }),
    React.createElement('button', {
      id: 'outside', type: 'button',
      style: { position: 'fixed', right: 0, bottom: 0, width: 80, height: 40 },
    }, 'outside'),
    React.createElement('span', { id: 'current' }, value),
  )
}

window.__mountSelect = (options, initial, variant, disabled) => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(SelectHost, { options, initial, variant, disabled }))
}

function ViewHost({ initialCount }) {
  const [view, setView] = useState('work')
  const onChange = (next) => { calls.view.push(next); setView(next) }
  return React.createElement('div', null,
    React.createElement(StudioViewSwitch, { view, historyCount: initialCount, onChange }),
    React.createElement(StudioViewCompactSelect, { view, historyCount: initialCount, onChange }),
    React.createElement('span', { id: 'current-view' }, view),
  )
}

window.__mountView = (count) => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(ViewHost, { initialCount: count }))
}

function HookHost({ storage }) {
  const history = useStudioHistory('space-A', 'titles', { storage, projectId: 'proj-1' })
  window.__hook = history
  return React.createElement('div', null,
    React.createElement('span', { id: 'hook-key' }, history.key),
    React.createElement('span', { id: 'hook-count' }, String(history.entries.length)),
    React.createElement('span', { id: 'hook-status' }, history.status),
    React.createElement('span', { id: 'hook-error' }, history.error || ''),
    React.createElement('span', { id: 'hook-conflict' }, String(history.conflict)),
    React.createElement('span', { id: 'hook-saving' }, String(history.saving)),
    React.createElement('span', { id: 'hook-revision' }, String(history.revision)),
    React.createElement('span', { id: 'hook-draft' }, history.draft ? history.draft.id : ''),
  )
}

window.__mountHook = (storage) => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(HookHost, { storage }))
}

function FocusHost() {
  const [shown, setShown] = useState(0)
  useStudioDeliveryHistoryFocus('titles', () => { calls.focusHistory.push('titles'); setShown((value) => value + 1) })
  return React.createElement('span', { id: 'focus-shown' }, String(shown))
}

window.__mountFocus = () => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(FocusHost))
}

window.__resetDeliveryStore = () => { resetDeliveryStoreForTests() }
window.__unmountRestoredShared = unmount
`

let server
let baseUrl
let browser
let setupError

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'restored-shared-refactor-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end('<!doctype html><html lang="zh-CN"><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    baseUrl = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

const BROWSER_HISTORY_ENTRIES = [
  {
    id: 'e1', pageId: 'titles', projectId: null, title: '春茶上新', summary: '旧摘要', savedAt: NOW, revision: 1,
    data: { topic: '春茶', aiPlan: '旧规划' }, source: { kind: 'manual' },
  },
  {
    id: 'e2', pageId: 'titles', projectId: null, title: '交付标题', summary: '来自小加的交付', savedAt: NOW + 1000, revision: 2,
    data: { topic: '春茶', output: '交付正文' },
    source: { kind: 'ai', sessionId: 'sess-1', delivery: { ...DELIVERY, createdAt: NOW + 1000 } },
  },
  {
    id: 'e3', pageId: 'titles', projectId: null, title: '候选标题', summary: '候选摘要', savedAt: NOW + 2000, revision: 3,
    data: {},
    source: { kind: 'ai', execution: { actionId: 'act-2', skill: 'title-skill', version: '1.0.0', adoption: 'candidate' } },
  },
]

test('browser: history filters, delivery focus, read receipt and reader actions', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountHistory === 'function')
    await page.evaluate((entries) => {
      window.__fetchCalls = []
      window.__hydrateDelivery = () => entries[1].source.delivery
      window.fetch = async (url, init) => {
        window.__fetchCalls.push({ url: String(url), method: init && init.method, body: init && init.body })
        const base = window.__hydrateDelivery()
        const viewed = String(url).endsWith('/viewed')
        const data = viewed
          ? { revision: 2, deliveries: [{ ...base, status: 'viewed' }], unreadByPage: {} }
          : { revision: 1, deliveries: [base], unreadByPage: { titles: 1 } }
        return {
          ok: true,
          status: 200,
          async text() { return JSON.stringify({ ok: true, data }) },
        }
      }
      window.__resetDeliveryStore()
      window.__mountHistory(entries)
    }, BROWSER_HISTORY_ENTRIES)
    await page.waitForSelector('[data-studio-history-detail="e1"]')

    // Initial selection, tags and default preview.
    assert.equal(await page.locator('[role="option"]').count(), 3)
    assert.equal(await page.locator('.no996-history__railCount').textContent(), '3 条')
    assert.equal(await page.locator('[data-studio-history-entry="e1"]').getAttribute('aria-selected'), 'true')
    assert.equal(await page.locator('[data-studio-history-entry="e2"]').getAttribute('data-history-unread'), 'true')
    assert.equal(await page.locator('[data-studio-history-entry="e3"]').getAttribute('data-history-unread'), null)
    const e2Tags = await page.locator('[data-studio-history-entry="e2"] .no996-history__itemTags').textContent()
    assert.ok(e2Tags.includes('新交付'))
    assert.ok(e2Tags.includes('AI 交付'))
    const e3Tags = await page.locator('[data-studio-history-entry="e3"] .no996-history__itemTags').textContent()
    assert.ok(e3Tags.includes('候选'))
    const e1Tags = await page.locator('[data-studio-history-entry="e1"] .no996-history__itemTags').textContent()
    assert.ok(e1Tags.includes('手动保存'))
    assert.ok(await page.locator('[data-history-section="text-aiPlan"]').isVisible())
    assert.ok(await page.locator('[data-history-section="fields"]').isVisible())

    // Search filters by delivered member name and selects the first visible match.
    const search = page.locator('.no996-history__search input')
    await search.fill('小加')
    await page.waitForFunction(() => document.querySelectorAll('[role="option"]').length === 1)
    assert.equal(await page.locator('.no996-history__railCount').textContent(), '1 / 3 条')
    assert.ok(await page.locator('.no996-history__itemTitle').textContent() === '交付标题')
    await page.waitForSelector('[data-studio-history-detail="e2"]')
    await page.waitForFunction(() => window.__fetchCalls.length === 2)
    await page.waitForFunction(() => document.querySelector('[data-studio-history-entry="e2"]')?.getAttribute('data-history-unread') === null)
    const eyebrow = await page.locator('.no996-history__eyebrow').textContent()
    assert.ok(eyebrow.includes('已查看'), 'opening a delivery marks it viewed only through the existing store')
    assert.deepEqual(await page.evaluate(() => window.__fetchCalls), [
      { url: '/local/v1/studio-deliveries/state', method: 'POST', body: '{}' },
      { url: '/local/v1/studio-deliveries/viewed', method: 'POST', body: JSON.stringify({ id: 'd1' }) },
    ])
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.viewedEvents), ['d1'])

    // No-match empty state, then clearing restores all entries and the first selection.
    await search.fill('不存在的标题')
    await page.waitForSelector('[data-studio-history-empty="search"]')
    assert.ok((await page.locator('[data-studio-history-empty="search"]').textContent()).includes('没有匹配的历史版本'))
    assert.ok((await page.locator('[data-studio-history-empty="search"]').textContent()).includes('换一个标题、成果摘要或成员名称再试。'))
    await search.fill('')
    await page.waitForFunction(() => document.querySelectorAll('[role="option"]').length === 3)
    await page.waitForSelector('[data-studio-history-detail="e1"]')

    // Delivery-focus window event selects and marks the entry, reader callbacks forward the entry.
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('no996:studio-delivery-focus', {
        detail: { id: 'd1', pageId: 'titles', historyId: 'e3' },
      }))
    })
    await page.waitForSelector('[data-studio-history-detail="e3"]')
    assert.equal(await page.locator('[data-studio-history-entry="e3"]').getAttribute('aria-selected'), 'true')
    assert.equal(await page.locator('[data-studio-history-entry="e3"]').getAttribute('data-studio-history-focus'), 'true')
    assert.ok((await page.locator('.no996-history__eyebrow').textContent()).includes('AI 生成'))

    await page.locator('[data-history-action="restore"]').click()
    await page.locator('[data-history-action="reference"]').click()
    await page.locator('[data-history-action="adopt"]').click()
    assert.equal(await page.locator('[data-history-action="continue"]').count(), 0, 'entry without session has no continue action')
    await page.locator('.no996-history__delete').click()
    await page.waitForFunction(() => document.querySelectorAll('[role="option"]').length === 2)
    await page.waitForSelector('[data-studio-history-detail="e1"]')

    assert.equal(await page.locator('[data-history-action="continue"]').count(), 0)
    await page.locator('[data-studio-history-entry="e2"]').click()
    await page.waitForSelector('[data-studio-history-detail="e2"]')
    await page.locator('[data-history-action="continue"]').click()
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls), {
      saves: 0, restore: ['e3'], delete: ['e3'], clear: 0, retry: 0, continue: ['e2'], reference: ['e3'], adopt: ['e3'],
      change: [], view: [], focusHistory: [], viewedEvents: ['d1'],
    })
    assert.equal(await page.locator('[data-studio-delivery-content="d1"]').count(), 1)

    await page.locator('[data-studio-history-save]').click()
    await page.locator('[data-studio-history-clear]').click()
    await page.waitForSelector('[data-studio-history-empty="none"]')
    assert.ok((await page.locator('[data-studio-history-empty="none"]').textContent()).includes('暂无爆款标题历史版本'))
    assert.equal(await page.evaluate(() => window.__restoredShared.calls.saves), 1)
    assert.equal(await page.evaluate(() => window.__restoredShared.calls.clear), 1)
    assert.equal(await page.locator('[data-studio-history-clear]').count(), 0)

    await page.evaluate(() => window.__unmountRestoredShared())
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('browser: pending delivery focus is consumed on mount and the page focus hook filters by pageId', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountHistory === 'function')
    await page.evaluate((entries) => {
      window.fetch = async () => ({
        ok: true, status: 200, async text() { return JSON.stringify({ ok: true, data: { revision: 1, deliveries: [], unreadByPage: {} } }) },
      })
      window.__resetDeliveryStore()
      window.__no996DeliveryFocus = { id: 'd1', pageId: 'titles', historyId: 'e2' }
      window.__mountHistory(entries)
    }, BROWSER_HISTORY_ENTRIES)
    await page.waitForSelector('[data-studio-history-detail="e2"]')
    assert.equal(await page.locator('[data-studio-history-entry="e2"]').getAttribute('aria-selected'), 'true')
    assert.equal(await page.locator('[data-studio-history-entry="e2"]').getAttribute('data-studio-history-focus'), 'true')

    // The page-level focus hook switches to history only for its own pageId.
    await page.evaluate(() => {
      delete window.__no996DeliveryFocus
      window.__mountFocus()
      window.dispatchEvent(new CustomEvent('no996:studio-delivery-focus', { detail: { id: 'x', pageId: 'voice', historyId: 'e1' } }))
    })
    assert.equal(await page.locator('#focus-shown').textContent(), '0')
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('no996:studio-delivery-focus', { detail: { id: 'd1', pageId: 'titles', historyId: 'e2' } }))
    })
    await page.waitForFunction(() => document.querySelector('#focus-shown')?.textContent === '1')
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.focusHistory), ['titles'])
    await page.evaluate(() => window.__unmountRestoredShared())
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('browser: useStudioHistory keeps storage mutations, revision, conflict and reload failure states', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountHook === 'function')
    await page.evaluate(() => {
      const state = { revision: 0, draft: null, history: [], runs: [], failNext: null, failConflict: false, failMessage: '' }
      const calls = []
      window.__hookState = state
      window.__hookCalls = calls
      const snapshot = () => ({
        scope: { pageId: 'titles', projectId: 'proj-1' },
        revision: state.revision,
        draft: state.draft,
        history: state.history.slice(),
        runs: state.runs.slice(),
        available: true,
      })
      const storage = {
        id: 'synthetic-storage',
        async snapshot(scope) {
          calls.push({ op: 'snapshot', scope })
          if (state.failNext === 'snapshot') { state.failNext = null; throw new Error('读取失败') }
          return snapshot()
        },
        async saveVersion(input) {
          calls.push({ op: 'saveVersion', input })
          if (state.failNext === 'saveVersion') {
            state.failNext = null
            const error = new Error(state.failMessage || '版本冲突')
            if (state.failConflict) { error.code = 'REQUEST_CONFLICT'; state.failConflict = false }
            throw error
          }
          state.revision += 1
          state.history.unshift({
            id: 'v-' + state.revision, pageId: input.pageId, projectId: input.projectId,
            title: input.title, ...(input.summary ? { summary: input.summary } : {}),
            savedAt: 1700000000000 + state.revision, updatedAt: 1700000000000 + state.revision,
            revision: state.revision, data: input.data, ...(input.source ? { source: input.source } : {}),
          })
          return snapshot()
        },
        async saveDraft(input) {
          calls.push({ op: 'saveDraft', input })
          state.revision += 1
          state.draft = {
            id: input.draftId, pageId: input.pageId, projectId: input.projectId,
            title: input.title, ...(input.summary ? { summary: input.summary } : {}),
            updatedAt: 1700000001000 + state.revision, revision: state.revision, data: input.data,
          }
          return snapshot()
        },
        async deleteVersion(input) {
          calls.push({ op: 'deleteVersion', input })
          state.history = state.history.filter((item) => item.id !== input.id)
          return snapshot()
        },
        async clearHistory(input) {
          calls.push({ op: 'clearHistory', input })
          state.history = []
          return snapshot()
        },
      }
      window.__mountHook(storage)
    })
    await page.waitForFunction(() => document.querySelector('#hook-status')?.textContent === 'ready')
    assert.equal(await page.locator('#hook-key').textContent(), 'studio:space-A:proj-1:titles')
    assert.equal(await page.locator('#hook-count').textContent(), '0')

    await page.evaluate(() => window.__hook.save('  春季标题  ', { topic: '春茶' }, '  摘要  '))
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '1')
    const firstSave = await page.evaluate(() => window.__hookCalls.find((call) => call.op === 'saveVersion').input)
    assert.equal(firstSave.title, '春季标题')
    assert.equal(firstSave.summary, '摘要')
    assert.deepEqual(firstSave.data, { topic: '春茶' })
    assert.equal(firstSave.pageId, 'titles')
    assert.equal(firstSave.projectId, 'proj-1')
    assert.equal(typeof firstSave.mutationId, 'string')
    assert.ok(firstSave.mutationId.length > 0)
    assert.equal(Object.hasOwn(firstSave, 'source'), false)
    assert.equal(await page.locator('#hook-revision').textContent(), '1')

    const draftOk = await page.evaluate(() => window.__hook.saveDraft('draft-1', '   ', { topic: '草稿' }))
    assert.equal(draftOk, true)
    await page.waitForFunction(() => document.querySelector('#hook-draft')?.textContent === 'draft-1')
    const draftCall = await page.evaluate(() => window.__hookCalls.find((call) => call.op === 'saveDraft').input)
    assert.equal(draftCall.draftId, 'draft-1')
    assert.equal(draftCall.title, '未命名草稿')
    assert.equal(draftCall.expectedRevision, 1)
    assert.equal(Object.hasOwn(draftCall, 'summary'), false)
    assert.equal(await page.locator('#hook-revision').textContent(), '2')

    // A conflicting save reports the error honestly, keeps the draft, then recovers on the next snapshot.
    await page.evaluate(() => {
      window.__hookState.failNext = 'saveVersion'
      window.__hookState.failConflict = true
      window.__hookState.failMessage = '草稿已在其他窗口更新'
    })
    const conflictResult = await page.evaluate(() => window.__hook.save('冲突标题', { topic: '冲突' }))
    assert.equal(conflictResult, null)
    await page.waitForFunction(() => document.querySelector('#hook-conflict')?.textContent === 'true')
    assert.equal(await page.locator('#hook-error').textContent(), '草稿已在其他窗口更新')
    assert.equal(await page.locator('#hook-saving').textContent(), 'false')
    assert.equal(await page.locator('#hook-count').textContent(), '1')
    assert.equal(await page.locator('#hook-draft').textContent(), 'draft-1')

    const recovered = await page.evaluate(() => window.__hook.save('恢复标题', { topic: '恢复' }))
    assert.equal(recovered.title, '恢复标题')
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '2')
    assert.equal(await page.locator('#hook-conflict').textContent(), 'false')
    assert.equal(await page.locator('#hook-error').textContent(), '')

    const firstId = await page.evaluate(() => window.__hookState.history[0].id)
    assert.equal(await page.evaluate((id) => window.__hook.remove(id), firstId), true)
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '1')
    assert.equal(await page.evaluate(() => window.__hook.clear()), true)
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '0')

    await page.evaluate(() => { window.__hookState.failNext = 'snapshot' })
    await page.evaluate(() => window.__hook.reload())
    await page.waitForFunction(() => document.querySelector('#hook-status')?.textContent === 'error')
    assert.equal(await page.locator('#hook-error').textContent(), '读取失败')
    await page.evaluate(() => window.__hook.reload())
    await page.waitForFunction(() => document.querySelector('#hook-status')?.textContent === 'ready')
    assert.equal(await page.locator('#hook-error').textContent(), '')

    // Without a storage adapter the same hook stays in memory and reports "unavailable".
    await page.evaluate(() => window.__mountHook(null))
    await page.waitForFunction(() => document.querySelector('#hook-status')?.textContent === 'unavailable')
    assert.equal(await page.evaluate(() => window.__hook.saveDraft('d', 't', {})), false)
    const memoryEntry = await page.evaluate(() => window.__hook.save('内存标题', { topic: '内存' }))
    assert.equal(memoryEntry.title, '内存标题')
    assert.equal(memoryEntry.revision, 1)
    assert.equal(memoryEntry.pageId, 'titles')
    assert.equal(memoryEntry.projectId, 'proj-1')
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '1')
    assert.equal(await page.locator('#hook-status').textContent(), 'unavailable')
    assert.equal(await page.evaluate(() => window.__hook.remove('missing')), true)
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '1')
    assert.equal(await page.evaluate((id) => window.__hook.remove(id), memoryEntry.id), true)
    await page.waitForFunction(() => document.querySelector('#hook-count')?.textContent === '0')
    assert.equal(await page.evaluate(() => window.__hook.save('再次保存', { topic: 'x' })).then((entry) => entry.revision), 1)

    await page.evaluate(() => window.__unmountRestoredShared())
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('browser: RestoredSelect keyboard/mouse flow and the view switchers stay controlled', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 900, height: 700 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountSelect === 'function')
    await page.evaluate(() => {
      window.__mountSelect(
        [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B', disabled: true },
          { value: 'c', label: 'C' },
          { value: 'd', label: 'D' },
        ],
        'a',
        'field',
      )
    })
    const trigger = page.locator('[role="combobox"]')
    await page.waitForSelector('[role="combobox"]')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(await page.locator('.no996-restored-select__value').textContent(), 'A')
    assert.equal(await page.locator('[role="listbox"]').count(), 0)

    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await page.waitForSelector('[role="listbox"]')
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-0$/)
    const menuStyle = await page.evaluate(() => {
      const menu = document.querySelector('[role="listbox"]')
      return { position: getComputedStyle(menu).position, minWidth: getComputedStyle(menu).minWidth }
    })
    assert.equal(menuStyle.position, 'fixed', 'field variant escapes scroll/clip containers')
    assert.notEqual(menuStyle.minWidth, '0px')

    await page.keyboard.press('ArrowDown')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-2$/, 'disabled option is skipped')
    await page.keyboard.press('ArrowDown')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-3$/)
    await page.keyboard.press('ArrowDown')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-0$/, 'wraps to first enabled option')
    await page.keyboard.press('ArrowUp')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-3$/, 'wraps backwards')
    await page.keyboard.press('Home')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-0$/)
    await page.keyboard.press('End')
    assert.match(await trigger.getAttribute('aria-activedescendant'), /-option-3$/)
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelector('#current')?.textContent === 'd')
    assert.equal(await page.locator('[role="listbox"]').count(), 0)
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.change), ['d'])
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('[role="combobox"]')), true, 'choosing returns focus to the trigger')

    // Escape closes and returns focus; clicking an option chooses it.
    await trigger.click()
    await page.waitForSelector('[role="listbox"]')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[role="listbox"]').count(), 0)
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('[role="combobox"]')), true)
    await trigger.click()
    await page.waitForSelector('[role="listbox"]')
    await page.locator('[role="option"]', { hasText: 'C' }).click()
    await page.waitForFunction(() => document.querySelector('#current')?.textContent === 'c')
    assert.equal(await page.locator('[role="listbox"]').count(), 0)
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.change), ['d', 'c'])

    // Outside pointer down closes without changing the value.
    await trigger.click()
    await page.waitForSelector('[role="listbox"]')
    await page.locator('#outside').click()
    await page.waitForFunction(() => !document.querySelector('[role="listbox"]'))
    assert.equal(await page.locator('#current').textContent(), 'c')
    // Re-clicking the selected option does not fire onChange.
    await trigger.click()
    await page.waitForSelector('[role="listbox"]')
    await page.locator('[role="option"]', { hasText: 'C' }).click()
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.change), ['d', 'c'])

    await page.evaluate(() => window.__mountSelect([{ value: 'only', label: '唯一' }], 'only', 'topbar'))
    await page.waitForSelector('[role="combobox"]')
    await page.locator('[role="combobox"]').focus()
    await page.keyboard.press('Enter')
    await page.waitForSelector('[role="listbox"]')
    await page.keyboard.press('Space')
    assert.equal(await page.locator('[role="listbox"]').count(), 0)
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.change), ['d', 'c'])

    // Segmented and compact view switchers report changes and follow the controlled value.
    await page.evaluate(() => window.__mountView(2))
    await page.waitForSelector('.no996-topbarSeg')
    assert.equal(await page.locator('.no996-topbarSeg [role="tab"]').count(), 2)
    assert.equal(await page.locator('.no996-topbarSeg [role="tab"][aria-selected="true"]').textContent(), '创作')
    await page.locator('.no996-topbarSeg [role="tab"]', { hasText: '历史 (2)' }).click()
    await page.waitForFunction(() => document.querySelector('#current-view')?.textContent === 'history')
    assert.equal(await page.locator('.no996-topbarSeg [role="tab"][aria-selected="true"]').textContent(), '历史 (2)')
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.view), ['history'])
    const compact = page.locator('[role="combobox"]')
    assert.ok((await compact.textContent()).includes('历史 (2)'))
    await compact.click()
    await page.waitForSelector('[role="listbox"]')
    await page.locator('[role="option"]', { hasText: '创作' }).click()
    await page.waitForFunction(() => document.querySelector('#current-view')?.textContent === 'work')
    assert.deepEqual(await page.evaluate(() => window.__restoredShared.calls.view), ['history', 'work'])

    await page.evaluate(() => window.__unmountRestoredShared())
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

/* ------------------------------------------------------------------ */
/* Source wiring guards                                                 */
/* ------------------------------------------------------------------ */

test('split modules keep single-direction imports and no duplicate implementations in entries', () => {
  const restoredSource = read(`${SHARED_DIR}/restored.tsx`)
  const historySource = read(`${SHARED_DIR}/history.tsx`)
  const controlsSource = read(`${SHARED_DIR}/controls.tsx`)
  const previewSource = read(`${SHARED_DIR}/history-preview.ts`)

  // Existing stable-boundary source checks in restored-studios.test.mjs stay satisfied.
  for (const token of [
    'export function RestoredBody', 'export function RestoredColumnDivider',
    'data-no996-width-handle', 'onPointerDown', 'onKeyDown', 'onDoubleClick', 'ResizeObserver',
  ]) {
    assert.ok(restoredSource.includes(token), `restored.tsx must keep ${token}`)
  }
  for (const token of [
    'export function RestoredTopbarButton', 'export function RestoredTopbarBind',
    'export function RestoredTopbarStatus', 'export function RestoredSelect',
    'role="combobox"', 'role="listbox"', 'aria-activedescendant', 'aria-selected',
    "position: 'fixed'", 'minWidth: width',
  ]) {
    assert.ok(controlsSource.includes(token), `controls.tsx must keep ${token}`)
  }
  assert.equal(/<select[\s>]/.test(controlsSource), false)
  assert.equal(/<option[\s>]/.test(controlsSource), false)

  for (const removed of [
    'function computePreviewMax', 'export function RestoredHeader',
    'export function RestoredRoot', 'export function useRestoredStyle', 'export function buildRestoredHandoff',
  ]) {
    assert.equal(restoredSource.includes(removed), false, `moved declaration must not remain in restored.tsx: ${removed}`)
  }
  for (const token of [
    "from './shell/surface.tsx'", "from './shell/header.tsx'", "from './shell/handoff.ts'",
    "from './shell/geometry.ts'", "from './controls.tsx'",
  ]) {
    assert.ok(restoredSource.includes(token), `restored.tsx must delegate through ${token}`)
  }

  for (const removed of [
    'export function useStudioHistory', 'const applyFocus', 'function sourceLabel', 'function mutationId',
    'export function studioHistoryKey', 'function useStudioDeliveryHistoryFocus',
    'function StudioViewSwitch', 'function StudioViewCompactSelect', 'filterHistoryEntries',
  ]) {
    assert.equal(historySource.includes(removed), false, `moved declaration must not remain in history.tsx: ${removed}`)
  }
  for (const delegate of [
    "from './history/workspace.tsx'", "from './history/model.ts'", "from './history/use-studio-history.ts'",
    "from './history/use-delivery-focus.ts'", "from './history/view-switch.tsx'",
  ]) {
    assert.ok(historySource.includes(delegate), `history.tsx must delegate through ${delegate}`)
  }
  assert.ok(historySource.includes("import historyCss from './history.css'"))
  assert.ok(historySource.includes('<HistoryWorkspace<T> {...props} cssText={historyCssText()} />'))

  assert.equal(previewSource.includes('HISTORY_PREVIEW_LABELS'), false)
  assert.ok(previewSource.includes("from './history/preview.ts'"))

  const pureFiles = [
    `${SHARED_DIR}/shell/geometry.ts`, `${SHARED_DIR}/shell/controls-model.ts`, `${SHARED_DIR}/shell/handoff.ts`,
    `${SHARED_DIR}/history/model.ts`, `${SHARED_DIR}/history/preview.ts`, `${SHARED_DIR}/history/preview-config.ts`,
  ]
  for (const file of pureFiles) {
    const source = read(file)
    assert.doesNotMatch(source, /from ['"](?:react|react\/jsx-runtime|lucide-react)['"]|document\.|window\./, `${file} must stay React/DOM-free`)
  }
  const viewFiles = [
    `${SHARED_DIR}/history/toolbar.tsx`, `${SHARED_DIR}/history/rail.tsx`, `${SHARED_DIR}/history/reader.tsx`,
    `${SHARED_DIR}/history/view-switch.tsx`, `${SHARED_DIR}/shell/header.tsx`,
  ]
  for (const file of viewFiles) {
    const source = read(file)
    assert.equal(source.includes('studioStorage'), false, `${file} must stay controlled and storage-free`)
    assert.equal(/useStudioHistory|useState\(|useEffect\(/.test(source), false, `${file} must not own history state`)
  }
  const railSource = read(`${SHARED_DIR}/history/rail.tsx`)
  const readerSource = read(`${SHARED_DIR}/history/reader.tsx`)
  for (const source of [railSource, readerSource]) {
    assert.equal(source.includes('studioStorage'), false, 'rail and reader receive data and callbacks only')
  }
  assert.equal(/useState|useEffect|useSyncExternalStore/.test(railSource), false, 'rail stays controlled')
  assert.equal(/useState|useEffect|useSyncExternalStore/.test(readerSource), false, 'reader stays controlled')

  // New modules stay within the maintainability file-size guidance.
  const newModules = [
    `${SHARED_DIR}/restored.tsx`, `${SHARED_DIR}/history.tsx`, `${SHARED_DIR}/history-preview.ts`,
    `${SHARED_DIR}/controls.tsx`,
    ...['shell/controls-model.ts', 'shell/geometry.ts', 'shell/handoff.ts', 'shell/header.tsx', 'shell/surface.tsx'].map((file) => `${SHARED_DIR}/${file}`),
    ...['model.ts', 'preview.ts', 'preview-config.ts', 'use-studio-history.ts', 'use-delivery-focus.ts', 'toolbar.tsx', 'rail.tsx', 'reader.tsx', 'workspace.tsx', 'view-switch.tsx'].map((file) => `${SHARED_DIR}/history/${file}`),
  ]
  for (const file of newModules) {
    const lines = read(file).split('\n').length
    assert.ok(lines <= 500, `${file} should stay at or below 500 lines (got ${lines})`)
  }
})
