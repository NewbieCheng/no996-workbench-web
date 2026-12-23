/**
 * Content studio pages tests (rework task 11, migrated for E1 legacy consolidation).
 *
 * The legacy pages/content*.tsx renderer was removed. Pure contracts stay on
 * the shared pages/content-model.ts module; render/SSR coverage now targets the
 * active restored pages through StudioHost (the only production path).
 * Offline only: synthetic adapters, no DSH launch, no model calls, no network.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const STUDIOS_DIR = 'plugins/workbench-brand/src/client/studios'
const RESTORED_DIR = `${STUDIOS_DIR}/restored`

const model = await import('../../../plugins/workbench-brand/src/client/studios/pages/content-model.ts')
const pagesModule = await import('../../../plugins/workbench-brand/src/client/studios/pages.ts')

/* ------------------------------ host bundle ------------------------------ */

async function loadHostBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${STUDIOS_DIR}/index.ts`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    metafile: true,
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const studioUi = await loadHostBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.exports.StudioHost, props))

/* ------------------------------ helpers ------------------------------ */

let spaceCounter = 0
function freshSpaceId(label) {
  spaceCounter += 1
  return `content-${label}-${spaceCounter}`
}

function fullContext(spaceId, extra = {}) {
  return {
    spaceId,
    projectId: 'proj-a',
    projectName: '春茶上新',
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
    materials: [
      { id: 'm1', label: '春茶产品资料', version: 'v3' },
      { id: 'm2', label: '冷泡测试记录' },
    ],
    ...extra,
  }
}

function readyAdapter(overrides = {}) {
  return {
    id: 'ssr-synthetic-adapter',
    status: () => ({ state: 'ready' }),
    submit: async () => ({ status: 'accepted' }),
    ...overrides,
  }
}

/* ============================== pure / static ============================== */

test('content pages expose five distinct content-creation modes on shared models and restored renderers', () => {
  assert.deepEqual([...model.CONTENT_PAGE_IDS], [
    'video-script',
    'live-script',
    'xiaohongshu',
    'wechat-article',
    'copy',
  ])
  assert.equal(model.CONTENT_CREATION_PRESET_ID, 'content-creation')
  const registered = new Map(pagesModule.STUDIO_PAGES.map((page) => [page.pageId, page]))
  for (const pageId of model.CONTENT_PAGE_IDS) {
    const page = registered.get(pageId)
    assert.ok(page, `page not registered: ${pageId}`)
    const meta = model.CONTENT_PAGE_META[pageId]
    assert.equal(meta.label, page.label)
    assert.equal(meta.pageId, pageId)
    assert.ok(meta.methodLabel.length > 0)
    assert.ok(meta.draftNoun.length > 0)
    assert.ok(meta.generateLabel.length > 0)
  }
  const labels = model.CONTENT_PAGE_IDS.map((id) => model.CONTENT_PAGE_META[id].methodLabel)
  assert.equal(new Set(labels).size, labels.length)

  const contentSources = [
    'pages/content-model.ts',
    'restored/script-lab.tsx',
    'restored/xiaohongshu.tsx',
    'restored/wechat-article.tsx',
    'restored/copy-studio.tsx',
  ]
  for (const relative of contentSources) {
    const source = read(`${STUDIOS_DIR}/${relative}`)
    assert.ok(source.length > 0, `${relative} should not be empty`)
    assert.equal(
      /(\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\b|\blocalStorage\.|\bsessionStorage\.|\bindexedDB\.|document\.cookie)/.test(source),
      false,
      `${relative} must not call network or persistence APIs`,
    )
    assert.equal(/https?:\/\//.test(source), false, `${relative} must not embed network URLs`)
  }

  const restoredEntries = [
    ['script-lab.tsx', ['RestoredVideoScriptStudio', 'RestoredLiveScriptStudio']],
    ['xiaohongshu.tsx', ['RestoredXiaohongshuStudio']],
    ['wechat-article.tsx', ['RestoredWechatStudio']],
    ['copy-studio.tsx', ['RestoredCopyStudio']],
  ]
  for (const [file, names] of restoredEntries) {
    const source = read(`${RESTORED_DIR}/${file}`)
    for (const name of names) {
      assert.match(source, new RegExp(`export function ${name}\\(`), `missing restored entry ${name}`)
    }
    assert.ok(source.includes("from './shared/restored.tsx'"), `${file} reuses the shared restored shell`)
  }
  for (const relative of contentSources.filter((entry) => entry.startsWith('restored/'))) {
    assert.ok(studioUi.inputs.some((input) => input.endsWith(`/studios/${relative}`)), `${relative} is bundled by the host entry`)
  }
})

test('default content states are empty and only derive from explicit context/prefill', () => {
  for (const pageId of model.CONTENT_PAGE_IDS) {
    const state = model.createDefaultContentState(pageId)
    assert.equal(state.pageId, pageId)
    assert.equal(state.form.topic, '')
    assert.equal(state.form.productRefId, '')
    assert.equal(state.form.personaRefId, '')
    assert.deepEqual(state.form.materialRefIds, [])
    assert.deepEqual(state.versions, [])
    assert.equal(state.revision, 0)
    if (state.pageId === 'video-script') assert.deepEqual(state.shots, [])
    if (state.pageId === 'live-script') {
      assert.deepEqual(state.segments, [])
      assert.deepEqual(state.products, [])
    }
    if (state.pageId === 'xiaohongshu') {
      assert.equal(state.title, '')
      assert.deepEqual(state.paragraphs, [])
      assert.deepEqual(state.tags, [])
      assert.equal(state.imageNotes, '')
    }
    if (state.pageId === 'wechat-article') {
      assert.equal(state.stage, 'outline')
      assert.deepEqual(state.outline, [])
      assert.deepEqual(state.sections, [])
    }
    if (state.pageId === 'copy') {
      assert.equal(state.title, '')
      assert.equal(state.form.platform, '')
      assert.deepEqual(state.paragraphs, [])
    }
  }

  const ctx = fullContext('sp-defaults', {
    defaultProductId: 'p1',
    defaultPersonaId: 'a1',
    prefill: {
      topic: '春季上新',
      productRefId: 'missing-product',
      productText: '手写产品',
      personaRefId: 'a1',
      personaText: '口吻克制',
      platform: 'moments',
      params: {
        durationTarget: '15',
        durationMinutes: '90',
        pace: 'compact',
        extra: '不夸大',
        materialRefIds: 'm1, missing-material',
        materialText: '手写素材',
      },
    },
  })
  const video = model.createDefaultContentState('video-script', ctx)
  assert.equal(video.form.productRefId, 'p1')
  assert.equal(video.form.personaRefId, 'a1')
  assert.equal(video.form.productText, '手写产品')
  assert.equal(video.form.params.durationTarget, '15')
  assert.equal(video.form.params.extra, '不夸大')
  assert.deepEqual(video.form.materialRefIds, ['m1'])
  assert.equal(video.form.materialText, '手写素材')
  assert.equal(video.form.platform, '', 'invalid video platform prefill is dropped')

  const live = model.createDefaultContentState('live-script', ctx)
  assert.equal(live.form.params.durationMinutes, '90')
  assert.equal(live.form.params.pace, 'compact')
  assert.equal(live.form.params.extra, '不夸大')

  const xhs = model.createDefaultContentState('xiaohongshu', ctx)
  assert.equal(xhs.form.platform, 'xiaohongshu')
  assert.equal(xhs.form.topic, '春季上新')

  const wechat = model.createDefaultContentState('wechat-article', ctx)
  assert.equal(wechat.form.platform, 'wechat-article')
  assert.equal(wechat.stage, 'outline')
  assert.equal(wechat.title, '')
  assert.deepEqual(wechat.outline, [])

  const copy = model.createDefaultContentState('copy', ctx)
  assert.equal(copy.form.platform, 'moments', 'copy accepts a valid scenario prefill')
  const copyEmpty = model.createDefaultContentState('copy', fullContext('sp-defaults-copy'))
  assert.equal(copyEmpty.form.platform, '', 'copy never defaults to a publishing scenario')
})

test('hydrate sanitizes tampered in-memory drafts, drops stale refs and keeps scope keys isolated', () => {
  model.clearContentDraftMemory()
  const ctx = fullContext('sp-hydrate')
  const key = model.contentDraftKey('video-script', ctx)
  assert.notEqual(key, model.contentDraftKey('live-script', ctx))
  assert.notEqual(key, model.contentDraftKey('video-script', { ...ctx, projectId: 'proj-b' }))
  assert.notEqual(key, model.contentDraftKey('video-script', { ...ctx, spaceId: 'sp-other' }))
  assert.equal(model.readContentDraft(key), null)
  assert.equal(model.hasContentDraft(key), false)

  let state = model.createDefaultContentState('video-script', ctx)
  state = model.addVideoShot(state, 1000, { durationSeconds: 5, visual: '画面', spoken: '口播' })
  model.writeContentDraft(key, state)
  assert.equal(model.hasContentDraft(key), true)
  const readBack = model.readContentDraft(key)
  assert.equal(readBack.shots.length, 1)
  readBack.shots[0].spoken = '外部修改'
  assert.equal(model.readContentDraft(key).shots[0].spoken, '口播', 'store must return clones')

  const tampered = {
    pageId: 'video-script',
    revision: -9,
    form: {
      topic: '篡改主题',
      productRefId: 'missing-product',
      personaRefId: 'a1',
      materialRefIds: ['m1', 'missing-material', 'm1'],
      materialText: '手写素材',
      params: { durationTarget: '999', extra: 42 },
    },
    shots: [
      { id: 'dup', durationSeconds: 999999, visual: '画面A', spoken: '口播A', origin: 'weird' },
      { id: 'dup', durationSeconds: -20, visual: 7, spoken: null, origin: 'execution', receiptId: 'r1' },
      null,
    ],
    versions: [
      {
        id: 'v1',
        label: '版本 9',
        savedAt: 123,
        data: { pageId: 'video-script', form: { topic: '旧主题' }, shots: [] },
      },
      { id: 'bad', label: '坏版本', savedAt: 1, data: { pageId: 'copy' } },
    ],
  }
  const hydrated = model.hydrateContentState('video-script', tampered, ctx)
  assert.equal(hydrated.pageId, 'video-script')
  assert.equal(hydrated.revision, 0)
  assert.equal(hydrated.form.topic, '篡改主题')
  assert.equal(hydrated.form.productRefId, '')
  assert.equal(hydrated.form.personaRefId, 'a1')
  assert.deepEqual(hydrated.form.materialRefIds, ['m1'])
  assert.equal(hydrated.form.params.durationTarget, '30')
  assert.equal(hydrated.form.params.extra, '')
  assert.equal(hydrated.shots.length, 2)
  assert.notEqual(hydrated.shots[0].id, hydrated.shots[1].id)
  assert.equal(hydrated.shots[0].durationSeconds, 3600)
  assert.equal(hydrated.shots[0].origin, 'manual')
  assert.equal(hydrated.shots[1].durationSeconds, 0)
  assert.equal(hydrated.shots[1].origin, 'execution')
  assert.equal(hydrated.shots[1].receiptId, 'r1')
  assert.equal(hydrated.versions.length, 1)
  assert.equal(hydrated.versions[0].label, '版本 9')
  assert.equal(hydrated.versions[0].data.form.topic, '旧主题')

  // Wrong page id falls back to a fresh default state.
  const fallback = model.hydrateContentState('copy', tampered, ctx)
  assert.equal(fallback.pageId, 'copy')
  assert.equal(fallback.form.topic, '')
  assert.deepEqual(fallback.paragraphs, [])

  // XHS hydration normalizes tags/title; WeChat stage defaults to outline.
  const xhsTampered = {
    pageId: 'xiaohongshu',
    form: { topic: 'x' },
    title: '一'.repeat(40),
    tags: ['# 工位 茶', '#工位茶', '工位茶', '一二三四五六七八九十一二三四五六七', '#冷泡茶', 12],
    paragraphs: [{ id: 'p', text: '段'.repeat(7000), origin: 'manual' }],
  }
  const xhs = model.hydrateContentState('xiaohongshu', xhsTampered, ctx)
  assert.equal(Array.from(xhs.title).length, model.XHS_TITLE_MAX)
  assert.deepEqual(xhs.tags, ['工位茶', '冷泡茶'])
  assert.equal(xhs.paragraphs[0].text.length, 5000)
  const wechat = model.hydrateContentState(
    'wechat-article',
    { pageId: 'wechat-article', form: { topic: 't' }, stage: 'weird', sections: [{ id: 's', heading: 'h', body: 'b', outlineId: 'o1' }] },
    ctx,
  )
  assert.equal(wechat.stage, 'outline')
  assert.equal(wechat.sections[0].outlineId, 'o1')

  model.clearContentDraftMemory()
  assert.equal(model.hasContentDraft(key), false)
})

test('video-script pure helpers: durations, 15/60 mismatch checks, time ranges and shot ordering', () => {
  let state = model.createDefaultContentState('video-script', fullContext('sp-video-pure'))
  assert.deepEqual(model.validateContentState(state).errors, {
    topic: '请先填写「视频主题」，再生成或带到 AI 对话。',
  })
  state = { ...state, form: { ...state.form, topic: '春季新茶' } }
  assert.equal(model.firstContentError(model.validateContentState(state)), null)

  state = model.addVideoShot(state, 1000, { durationSeconds: 3, visual: '画面A', spoken: '口播A' })
  state = model.addVideoShot(state, 2000, { durationSeconds: 3, visual: '画面B', spoken: '口播B' })
  assert.equal(state.shots.length, 2)
  const [firstId, secondId] = state.shots.map((shot) => shot.id)
  assert.notEqual(firstId, secondId)
  assert.equal(model.videoTotalSeconds(state.shots), 6)
  assert.deepEqual(model.videoTimeRange(state.shots, 0), { start: 0, end: 3 })
  assert.deepEqual(model.videoTimeRange(state.shots, 1), { start: 3, end: 6 })
  assert.equal(model.formatContentClock(0), '0:00')
  assert.equal(model.formatContentClock(65), '1:05')

  const defaultCheck = model.videoDurationCheck(state)
  assert.equal(defaultCheck.expected, 30)
  assert.equal(defaultCheck.total, 6)
  assert.equal(defaultCheck.mismatch, true)
  assert.match(defaultCheck.message, /期望 30 秒/)

  const withTarget = (target) => ({
    ...state,
    form: { ...state.form, params: { ...state.form.params, durationTarget: target } },
  })
  const check15 = model.videoDurationCheck(withTarget('15'))
  assert.equal(check15.expected, 15)
  assert.equal(check15.mismatch, true)
  assert.match(check15.message, /期望 15 秒/)

  let target15 = withTarget('15')
  target15 = model.updateVideoShot(target15, firstId, { durationSeconds: 8 }, 3000)
  target15 = model.updateVideoShot(target15, secondId, { durationSeconds: 7 }, 3000)
  assert.equal(model.videoDurationCheck(target15).mismatch, false)
  assert.equal(model.videoDurationCheck(target15).message, null)

  const target60Small = model.videoDurationCheck(withTarget('60'))
  assert.equal(target60Small.mismatch, true)
  let target60 = withTarget('60')
  target60 = model.updateVideoShot(target60, firstId, { durationSeconds: 35 }, 3000)
  target60 = model.updateVideoShot(target60, secondId, { durationSeconds: 30 }, 3000)
  const near60 = model.videoDurationCheck(target60)
  assert.equal(near60.total, 65)
  assert.equal(near60.mismatch, false, '5s off a 60s target is within tolerance')

  // Reorder, boundaries, edit, delete.
  const moved = model.moveVideoShot(state, secondId, -1)
  assert.deepEqual(moved.shots.map((shot) => shot.id), [secondId, firstId])
  assert.equal(model.moveVideoShot(moved, secondId, -1), moved, 'moving past the first item is a no-op')
  const edited = model.updateVideoShot(moved, firstId, { visual: '画面A改', spoken: '口播A改', durationSeconds: 12 }, 4000)
  assert.equal(edited.shots[1].visual, '画面A改')
  assert.equal(edited.shots[1].spoken, '口播A改')
  assert.equal(edited.shots[1].origin, 'manual')
  assert.equal(edited.shots[1].updatedAt, 4000)
  const removed = model.removeVideoShot(edited, secondId)
  assert.deepEqual(removed.shots.map((shot) => shot.id), [firstId])
  assert.equal(model.removeVideoShot(removed, 'missing'), removed)
})

test('live-script pure helpers: stage flow, product order limits and distinct data shape', () => {
  let state = model.createDefaultContentState('live-script', fullContext('sp-live-pure'))
  assert.deepEqual(model.validateContentState(state).errors, {
    topic: '请先填写「直播主题或商品」，再生成或带到 AI 对话。',
  })
  state = { ...state, form: { ...state.form, topic: '春季新茶专场' } }

  state = model.addLiveSegment(state, 1000)
  assert.equal(state.segments.length, 1)
  assert.equal(state.segments[0].stage, 'unclassified')
  assert.equal(state.segments[0].minutes, 0)
  state = model.addLiveSegment(state, 2000, { stage: 'opening', heading: '开场', text: '欢迎', minutes: 5 })
  state = model.addLiveSegment(state, 3000, { stage: 'closing', heading: '收尾', text: '感谢', minutes: 3 })
  const segIds = state.segments.map((segment) => segment.id)
  assert.equal(new Set(segIds).size, 3)
  assert.equal(model.liveTotalMinutes(state.segments), 8)
  state = model.updateLiveSegment(state, segIds[0], { stage: 'interact', heading: '互动', text: '问答', minutes: 7 }, 4000)
  assert.equal(state.segments[0].stage, 'interact')
  assert.equal(state.segments[0].minutes, 7)
  const movedSegments = model.moveLiveSegment(state, segIds[2], -1)
  assert.deepEqual(movedSegments.segments.map((segment) => segment.id), [segIds[0], segIds[2], segIds[1]])
  assert.equal(model.moveLiveSegment(movedSegments, segIds[0], -1), movedSegments)
  const removedSegment = model.removeLiveSegment(movedSegments, segIds[1])
  assert.equal(removedSegment.segments.length, 2)

  // Products: validation, duplicate guard, reorder, limit and removal.
  let result = model.addLiveProduct(state, '', '', 5000)
  assert.equal(result.ok, false)
  assert.match(result.error, /先填写商品名称/)
  result = model.addLiveProduct(state, '商品甲', '主推', 5000)
  assert.equal(result.ok, true)
  state = result.state
  const productA = result.id
  result = model.addLiveProduct(state, '商品乙', '', 6000)
  state = result.state
  const productB = result.id
  assert.equal(model.addLiveProduct(state, '商品甲', '', 7000).ok, false)
  const movedProducts = model.moveLiveProduct(state, productB, -1)
  assert.deepEqual(movedProducts.products.map((product) => product.name), ['商品乙', '商品甲'])
  assert.equal(model.moveLiveProduct(movedProducts, productB, -1), movedProducts)
  const editedProduct = model.updateLiveProduct(movedProducts, productA, { note: '第二位讲解' }, 8000)
  assert.equal(editedProduct.products[1].note, '第二位讲解')
  let limited = state
  for (let index = 2; index < model.LIVE_PRODUCT_MAX; index += 1) {
    const added = model.addLiveProduct(limited, `商品${index + 1}`, '', 9000 + index)
    assert.equal(added.ok, true)
    limited = added.state
  }
  assert.equal(limited.products.length, model.LIVE_PRODUCT_MAX)
  const overLimit = model.addLiveProduct(limited, '超出商品', '', 9999)
  assert.equal(overLimit.ok, false)
  assert.match(overLimit.error, /最多 20 个/)
  assert.equal(model.removeLiveProduct(limited, productA).products.length, model.LIVE_PRODUCT_MAX - 1)

  // Live data must not grow video shot fields.
  assert.equal('shots' in state, false)
  assert.equal('products' in state, true)
})

test('xiaohongshu pure helpers: tags, paragraphs, content detection and topic-or-material validation', () => {
  let state = model.createDefaultContentState('xiaohongshu', fullContext('sp-xhs-pure'))
  assert.match(model.validateContentState(state).errors.topic, /请先填写「主题或素材」/)

  let result = model.addXhsTag(state, '   ')
  assert.equal(result.ok, false)
  result = model.addXhsTag(state, '#工位茶')
  assert.equal(result.ok, true)
  assert.equal(result.tag, '工位茶')
  state = result.state
  assert.deepEqual(state.tags, ['工位茶'])
  assert.equal(model.addXhsTag(state, '工位茶').ok, false)
  assert.match(model.addXhsTag(state, '工 位').error, /不要包含空格/)
  assert.match(model.addXhsTag(state, '一'.repeat(model.XHS_TAG_LENGTH_MAX + 1)).error, /16 字以内/)
  result = model.addXhsTag(state, '#冷泡茶')
  state = result.state
  assert.deepEqual(state.tags, ['工位茶', '冷泡茶'])
  state = model.removeXhsTag(state, '工位茶')
  assert.deepEqual(state.tags, ['冷泡茶'])
  assert.equal(model.removeXhsTag(state, 'missing'), state)
  let many = state
  for (let index = 0; index < model.XHS_TAG_MAX - 1; index += 1) {
    const added = model.addXhsTag(many, `标签${index}`)
    assert.equal(added.ok, true)
    many = added.state
  }
  assert.equal(many.tags.length, model.XHS_TAG_MAX)
  assert.match(model.addXhsTag(many, '再来一个').error, /最多 10 个/)

  const blankState = model.createDefaultContentState('xiaohongshu', fullContext('sp-xhs-pure-blank'))
  assert.equal(model.xhsHasUserContent(blankState), false)
  let withMaterialText = { ...blankState, form: { ...blankState.form, materialText: '手写素材' } }
  assert.equal(model.firstContentError(model.validateContentState(withMaterialText)), null, 'hand-written material satisfies topic-or-material')
  assert.equal(model.xhsHasUserContent(withMaterialText), false, 'material text alone is a reference, not note draft content')
  let paragraphs = model.addXhsParagraph(blankState, 1000)
  paragraphs = model.updateXhsParagraph(paragraphs, paragraphs.paragraphs[0].id, '第一段正文', 2000)
  paragraphs = model.addXhsParagraph(paragraphs, 3000, '第二段正文')
  const [p1, p2] = paragraphs.paragraphs.map((paragraph) => paragraph.id)
  assert.equal(model.xhsHasUserContent(paragraphs), true)
  const moved = model.moveXhsParagraph(paragraphs, p2, -1)
  assert.deepEqual(moved.paragraphs.map((paragraph) => paragraph.text), ['第二段正文', '第一段正文'])
  assert.equal(model.moveXhsParagraph(moved, p2, -1), moved)
  const removed = model.removeXhsParagraph(moved, p1)
  assert.deepEqual(removed.paragraphs.map((paragraph) => paragraph.text), ['第二段正文'])
  assert.equal(model.removeXhsParagraph(removed, 'missing'), removed)
  assert.equal(model.xhsBodyText(moved), '第二段正文\n\n第一段正文')
  const titled = { ...paragraphs, title: '标题' }
  assert.equal(model.xhsHasUserContent(titled), true)
})

test('wechat-article pure helpers: outline confirmation, section edits preserved, recompute and formatted text', () => {
  let state = model.createDefaultContentState('wechat-article', fullContext('sp-wechat-pure'))
  assert.deepEqual(model.validateContentState(state).errors, {
    topic: '请先填写「文章主题」，再生成或带到 AI 对话。',
  })
  const emptyConfirm = model.confirmWechatOutline(state, 1000)
  assert.equal(emptyConfirm.ok, false)
  assert.match(emptyConfirm.error, /至少写一条提纲/)
  assert.equal(state.stage, 'outline')

  state = { ...state, form: { ...state.form, topic: '春季新茶长文' } }
  state = model.addWechatOutlineItem(state, 1000, '开头场景')
  state = model.addWechatOutlineItem(state, 2000, '产品事实')
  const [o1, o2] = state.outline.map((item) => item.id)
  state = model.updateWechatOutlineItem(state, o1, '开头场景（改）', 2500)
  const movedOutline = model.moveWechatOutlineItem(state, o2, -1)
  assert.deepEqual(movedOutline.outline.map((item) => item.text), ['产品事实', '开头场景（改）'])
  assert.equal(model.moveWechatOutlineItem(movedOutline, o2, -1), movedOutline)
  assert.equal(model.wechatOutlineHasText(movedOutline), true)

  const confirmed = model.confirmWechatOutline(movedOutline, 3000)
  assert.equal(confirmed.ok, true)
  assert.equal(confirmed.added, 2)
  assert.equal(confirmed.state.stage, 'article')
  assert.deepEqual(confirmed.state.sections.map((section) => section.heading), ['产品事实', '开头场景（改）'])
  assert.deepEqual(confirmed.state.sections.map((section) => section.body), ['', ''])
  assert.deepEqual(confirmed.state.sections.map((section) => section.outlineId), [o2, o1])

  let article = confirmed.state
  const [s1, s2] = article.sections.map((section) => section.id)
  article = model.updateWechatSection(article, s1, { heading: '人工改的小标题', body: '人工写作正文' }, 4000)
  article = model.updateWechatSection(article, s2, { body: '第二节正文' }, 4100)
  article = { ...article, title: '冷泡茶的长文', lead: '导语', ending: '结尾' }

  // Going back to the outline and confirming again preserves existing section edits.
  article = model.backToWechatOutline(article)
  assert.equal(article.stage, 'outline')
  article = model.updateWechatOutlineItem(article, o1, '新的提纲名', 5000)
  article = model.addWechatOutlineItem(article, 5100, '新增提纲')
  const reconfirmed = model.confirmWechatOutline(article, 6000)
  assert.equal(reconfirmed.ok, true)
  assert.equal(reconfirmed.added, 1)
  assert.equal(reconfirmed.state.sections.length, 3)
  const preserved = reconfirmed.state.sections.find((section) => section.id === s1)
  assert.equal(preserved.heading, '人工改的小标题', 're-confirming outline must not overwrite user edits')
  assert.equal(preserved.body, '人工写作正文')
  assert.equal(reconfirmed.state.sections[2].heading, '新增提纲')
  assert.equal(reconfirmed.state.sections[2].body, '')

  article = reconfirmed.state
  const editedHeader = model.updateWechatSection(article, s2, { heading: '第二节标题' }, 7000)
  assert.equal(editedHeader.sections[1].body, '第二节正文')
  const movedSections = model.moveWechatSection(editedHeader, s2, -1)
  assert.equal(movedSections.sections[0].id, s2)
  assert.equal(model.moveWechatSection(movedSections, s2, -1), movedSections)
  const removedSection = model.removeWechatSection(movedSections, s2)
  assert.equal(removedSection.sections.length, 2)
  const added = model.addWechatSection(removedSection, 8000, '手动新增', '手动正文')
  assert.equal(added.sections.length, 3)
  assert.equal(model.wechatArticleHasContent(added), true)

  const formatted = model.buildWechatFormattedText(added)
  assert.match(formatted, /^# 冷泡茶的长文/)
  assert.ok(formatted.includes('导语'))
  assert.ok(formatted.includes('人工写作正文'))
  assert.ok(formatted.includes('## 手动新增'))
  assert.ok(formatted.includes('手动正文'))
  assert.ok(formatted.includes('结尾'))
  const outlineText = model.buildWechatFormattedText({
    ...model.createDefaultContentState('wechat-article', fullContext('sp-wechat-pure-2')),
    outline: [{ id: 'a', text: '提纲一', origin: 'manual', updatedAt: 0 }],
  })
  assert.match(outlineText, /## 提纲/)
  assert.ok(outlineText.includes('1. 提纲一'))

  const articleState = { ...model.createDefaultContentState('wechat-article', fullContext('sp-wechat-pure-3')), stage: 'article', outline: [] }
  assert.equal(model.buildWechatFormattedText(articleState), '')
})

test('copy pure helpers: required scenario, title/body split and clipboard text helpers', () => {
  let state = model.createDefaultContentState('copy', fullContext('sp-copy-pure'))
  let validation = model.validateContentState(state)
  assert.ok(validation.errors.topic)
  assert.match(validation.errors.scenario, /投放场景/)
  assert.deepEqual([...validation.order], ['topic', 'scenario'])
  assert.equal(model.firstContentError(validation).key, 'topic')
  state = { ...state, form: { ...state.form, topic: '春季新茶礼盒' } }
  validation = model.validateContentState(state)
  assert.equal(validation.errors.topic, undefined)
  assert.match(validation.errors.scenario, /投放场景/)
  assert.equal(model.firstContentError(validation).key, 'scenario')
  const withScenario = { ...state, form: { ...state.form, platform: 'general' } }
  assert.equal(model.firstContentError(model.validateContentState(withScenario)), null)
  assert.equal(model.copyScenarioLabel('general'), '通用营销')
  assert.equal(model.copyScenarioLabel('moments'), '朋友圈')
  assert.equal(model.copyScenarioLabel(''), '')
  assert.equal(model.copyScenarioLabel('unknown'), '')

  state = model.addCopyParagraph(withScenario, 1000, '第一段正文')
  state = model.addCopyParagraph(state, 2000, '第二段正文')
  const [c1, c2] = state.paragraphs.map((paragraph) => paragraph.id)
  state = model.updateCopyParagraph(state, c1, '第一段正文（改）', 2500)
  state = { ...state, title: '一句标题' }
  assert.equal(model.copyBodyText(state), '第一段正文（改）\n\n第二段正文')
  assert.equal(model.copyAllText(state), '一句标题\n\n第一段正文（改）\n\n第二段正文')
  const moved = model.moveCopyParagraph(state, c2, -1)
  assert.equal(model.copyBodyText(moved), '第二段正文\n\n第一段正文（改）')
  assert.equal(model.moveCopyParagraph(moved, c2, -1), moved)
  const removed = model.removeCopyParagraph(moved, c1)
  assert.equal(model.copyBodyText(removed), '第二段正文')
  assert.equal(model.removeCopyParagraph(removed, 'missing'), removed)
  // Changing scenario only changes the scenario; title/body stay intact.
  const switched = { ...moved, form: { ...moved.form, platform: 'moments' } }
  assert.equal(switched.title, '一句标题')
  assert.equal(model.copyBodyText(switched), model.copyBodyText(moved))
})

test('segment rewrite targets each mode precisely and refuses stale or empty suggestions', () => {
  const ctx = fullContext('sp-rewrite-pure')
  const video = {
    ...model.createDefaultContentState('video-script', ctx),
    form: { ...model.createDefaultContentState('video-script', ctx).form, topic: '视频主题' },
  }
  let videoState = model.addVideoShot(video, 1000, { durationSeconds: 4, visual: '画面A', spoken: '原始口播' })
  videoState = model.addVideoShot(videoState, 2000, { durationSeconds: 4, visual: '画面B', spoken: '另一段口播' })
  const [v1] = videoState.shots.map((shot) => shot.id)
  const videoTarget = model.getContentRewriteTarget(videoState, v1)
  assert.equal(videoTarget.text, '原始口播')
  assert.match(videoTarget.contextLabel, /镜头 1/)
  assert.match(videoTarget.contextLabel, /画面A/)
  const staleVideo = model.applyContentBlockRewrite(videoState, v1, '已过期的原文', '新口播', 3000)
  assert.equal(staleVideo.ok, false)
  assert.equal(staleVideo.stale, true)
  assert.equal(staleVideo.state, videoState)
  assert.match(staleVideo.message, /已被修改/)
  const acceptedVideo = model.applyContentBlockRewrite(videoState, v1, '原始口播', '新口播', 3000)
  assert.equal(acceptedVideo.ok, true)
  assert.equal(acceptedVideo.state.shots[0].spoken, '新口播')
  assert.equal(acceptedVideo.state.shots[0].visual, '画面A')
  assert.equal(acceptedVideo.state.shots[1].spoken, '另一段口播')
  assert.equal(acceptedVideo.state.versions.length, 0)
  const missing = model.applyContentBlockRewrite(videoState, 'missing', '原始口播', '新口播', 3000)
  assert.equal(missing.ok, false)
  assert.equal(missing.stale, true)
  const emptySuggestion = model.applyContentBlockRewrite(videoState, v1, '原始口播', '   ', 3000)
  assert.equal(emptySuggestion.ok, false)
  assert.equal(emptySuggestion.state, videoState)

  let live = model.createDefaultContentState('live-script', ctx)
  live = model.addLiveSegment(live, 1000, { stage: 'opening', heading: '开场', text: '原始流程' })
  const liveId = live.segments[0].id
  const liveTarget = model.getContentRewriteTarget(live, liveId)
  assert.match(liveTarget.contextLabel, /开场/)
  assert.match(liveTarget.contextLabel, /开场/)
  const liveApplied = model.applyContentBlockRewrite(live, liveId, '原始流程', '新流程', 2000)
  assert.equal(liveApplied.state.segments[0].text, '新流程')
  assert.equal(liveApplied.state.segments[0].stage, 'opening')

  let xhs = model.createDefaultContentState('xiaohongshu', ctx)
  xhs = model.addXhsParagraph(xhs, 1000, '原始正文')
  const xhsApplied = model.applyContentBlockRewrite(xhs, xhs.paragraphs[0].id, '原始正文', '新正文', 2000)
  assert.equal(xhsApplied.state.paragraphs[0].text, '新正文')

  let wechat = model.createDefaultContentState('wechat-article', ctx)
  wechat = { ...wechat, stage: 'article' }
  wechat = model.addWechatSection(wechat, 1000, '小节标题', '原始小节正文')
  const sectionId = wechat.sections[0].id
  const wechatTarget = model.getContentRewriteTarget(wechat, sectionId)
  assert.match(wechatTarget.contextLabel, /小节 1/)
  assert.match(wechatTarget.contextLabel, /小节标题/)
  const wechatApplied = model.applyContentBlockRewrite(wechat, sectionId, '原始小节正文', '改写后的小节正文', 2000)
  assert.equal(wechatApplied.state.sections[0].heading, '小节标题')
  assert.equal(wechatApplied.state.sections[0].body, '改写后的小节正文')

  let copy = model.createDefaultContentState('copy', ctx)
  copy = model.addCopyParagraph(copy, 1000, '原始文案段落')
  const copyApplied = model.applyContentBlockRewrite(copy, copy.paragraphs[0].id, '原始文案段落', '新文案段落', 2000)
  assert.equal(copyApplied.state.paragraphs[0].text, '新文案段落')
  assert.equal(model.getContentRewriteTarget(copy, 'missing'), null)
})

test('handoff and execution inputs stay honest, structured per mode and scoped', () => {
  const ctx = fullContext('sp-handoff-pure', { projectId: 'proj-a' })
  let video = model.createDefaultContentState('video-script', ctx)
  video = {
    ...video,
    form: {
      ...video.form,
      topic: '春季新茶 15 秒',
      productRefId: 'p1',
      personaRefId: 'a1',
      platform: 'douyin',
      params: { ...video.form.params, durationTarget: '15', extra: '口吻自然' },
    },
  }
  video = model.addVideoShot(video, 1000, { durationSeconds: 5, visual: '画面A', spoken: '口播A' })
  video = model.addVideoShot(video, 2000, { durationSeconds: 5, visual: '画面B', spoken: '口播B' })
  const [shotId] = video.shots.map((shot) => shot.id)
  const handoff = model.buildContentHandoff({
    state: video,
    context: ctx,
    scopeKey: 'scope-video',
    mode: 'generate',
  })
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'video-script')
  assert.equal(handoff.presetId, 'content-creation')
  assert.equal(handoff.methodId, 'video-script')
  assert.equal(handoff.mode, 'generate')
  assert.equal(handoff.projectId, 'proj-a')
  assert.equal(handoff.spaceId, ctx.spaceId)
  assert.equal(handoff.targetItemId, null)
  assert.equal(handoff.items.length, 2)
  assert.deepEqual(handoff.selectedItemIds, video.shots.map((shot) => shot.id))
  assert.equal(handoff.form.topic, '春季新茶 15 秒')
  assert.ok(handoff.draftText.includes('视频主题：春季新茶 15 秒'))
  assert.ok(handoff.draftText.includes('期望 15 秒'))
  assert.ok(handoff.draftText.includes('画面建议：画面A'))
  assert.ok(handoff.draftText.includes('口播：口播B'))
  assert.ok(handoff.draftText.includes('发布场景标注（仅标注，不发布）：抖音'))
  assert.ok(handoff.draftText.includes('补充要求：口吻自然'))
  assert.ok(handoff.draftText.includes('不是视频文件'))
  assert.ok(handoff.draftText.includes('不会发送') === false)
  assert.ok(handoff.draftText.includes('以我的确认为准'))
  assert.equal(handoff.draftText.includes('已生成'), false)

  const rewriteHandoff = model.buildContentHandoff({
    state: video,
    context: ctx,
    scopeKey: 'scope-video',
    mode: 'rewrite',
    targetBlockId: shotId,
  })
  assert.equal(rewriteHandoff.mode, 'rewrite')
  assert.equal(rewriteHandoff.items.length, 1)
  assert.equal(rewriteHandoff.items[0].id, shotId)
  assert.equal(rewriteHandoff.items[0].text, '口播A')
  assert.equal(rewriteHandoff.targetItemId, shotId)
  assert.deepEqual(rewriteHandoff.selectedItemIds, [shotId])
  assert.equal(rewriteHandoff.title.includes('选中段落改写'), true)
  assert.ok(rewriteHandoff.draftText.includes('口播A'))
  assert.ok(rewriteHandoff.draftText.includes('画面A'))
  assert.equal(rewriteHandoff.draftText.includes('口播B'), false)
  assert.throws(
    () => model.buildContentHandoff({ state: video, context: ctx, scopeKey: 's', mode: 'rewrite', targetBlockId: 'missing' }),
    /改写草稿交接缺少选中的段落内容/,
  )

  const input = model.buildContentExecutionInput({ state: video, context: ctx, mode: 'generate' })
  assert.equal(input.pageId, 'video-script')
  assert.equal(input.actionId, 'video-script:generate')
  assert.equal(input.methodId, 'video-script')
  assert.equal(input.mode, 'generate')
  assert.equal(input.product.id, 'p1')
  assert.equal(input.persona.id, 'a1')
  assert.equal(input.projectId, 'proj-a')
  assert.equal(input.spaceId, ctx.spaceId)
  assert.equal(input.params.durationTarget, '15')
  assert.equal(input.params.materialRefIds, '')
  assert.ok(input.params.structured.includes('分镜脚本'))
  assert.ok(input.params.structured.includes('画面建议：画面A'))
  const rewriteInput = model.buildContentExecutionInput({
    state: video,
    context: ctx,
    mode: 'rewrite',
    targetBlockId: shotId,
  })
  assert.equal(rewriteInput.mode, 'rewrite')
  assert.equal(rewriteInput.actionId, 'video-script:rewrite')
  assert.equal(rewriteInput.targetItemId, shotId)
  assert.equal(rewriteInput.targetText, '口播A')
  assert.match(rewriteInput.params.sectionContext, /镜头 1/)

  // Mode-specific handoff/input fields.
  let wechat = model.createDefaultContentState('wechat-article', ctx)
  wechat = {
    ...wechat,
    form: { ...wechat.form, topic: '公众号主题', materialRefIds: ['m1'] },
  }
  wechat = model.addWechatOutlineItem(wechat, 1000, '提纲一')
  const outlineHandoff = model.buildContentHandoff({ state: wechat, context: ctx, scopeKey: 'scope-wechat', mode: 'generate' })
  assert.ok(outlineHandoff.draftText.includes('当前阶段：提纲'))
  assert.ok(outlineHandoff.draftText.includes('引用的参考资料：春茶产品资料（v3）'))
  assert.ok(outlineHandoff.draftText.includes('1. 提纲一'))
  const outlineInput = model.buildContentExecutionInput({ state: wechat, context: ctx, mode: 'generate' })
  assert.equal(outlineInput.params.stage, 'outline')
  assert.equal(outlineInput.params.materialRefIds, 'm1')
  const confirmed = model.confirmWechatOutline(wechat, 2000).state
  const articleHandoff = model.buildContentHandoff({ state: confirmed, context: ctx, scopeKey: 'scope-wechat', mode: 'generate' })
  assert.ok(articleHandoff.draftText.includes('当前阶段：正文草稿'))
  assert.ok(articleHandoff.draftText.includes('小节 1《提纲一》'))
  assert.equal(articleHandoff.items.length, 1)
  assert.equal(model.buildContentExecutionInput({ state: confirmed, context: ctx, mode: 'generate' }).params.stage, 'article')

  let xhs = model.createDefaultContentState('xiaohongshu', ctx)
  xhs = { ...xhs, form: { ...xhs.form, topic: '小红书主题' }, title: '标题', imageNotes: '封面平铺', tags: ['工位茶'] }
  xhs = model.addXhsParagraph(xhs, 1000, '正文一')
  const xhsHandoff = model.buildContentHandoff({ state: xhs, context: ctx, scopeKey: 'scope-xhs', mode: 'generate' })
  assert.ok(xhsHandoff.draftText.includes('笔记标题：标题'))
  assert.ok(xhsHandoff.draftText.includes('话题标签：#工位茶'))
  assert.ok(xhsHandoff.draftText.includes('配图建议（仅文字，不生成或上传图片）：封面平铺'))
  assert.ok(xhsHandoff.draftText.includes('不登录平台'))
  assert.equal(model.buildContentExecutionInput({ state: xhs, context: ctx, mode: 'generate' }).params.tags, '工位茶')

  let copy = model.createDefaultContentState('copy', ctx)
  copy = { ...copy, form: { ...copy.form, topic: '文案主题', platform: 'general' }, title: '文案标题' }
  copy = model.addCopyParagraph(copy, 1000, '文案正文')
  const copyHandoff = model.buildContentHandoff({ state: copy, context: ctx, scopeKey: 'scope-copy', mode: 'generate' })
  assert.ok(copyHandoff.draftText.includes('投放场景：通用营销'))
  assert.ok(copyHandoff.draftText.includes('标题：文案标题'))
  assert.ok(copyHandoff.draftText.includes('1. 文案正文'))
  assert.ok(copyHandoff.draftText.includes('不会发布到任何渠道'))
  assert.equal(model.buildContentExecutionInput({ state: copy, context: ctx, mode: 'generate' }).params.scenario, 'general')
})

test('completed execution results append new editable blocks without overwriting user content', () => {
  const ctx = fullContext('sp-exec-pure')
  let video = model.createDefaultContentState('video-script', ctx)
  video = model.addVideoShot(video, 1000, { durationSeconds: 4, visual: '手写画面', spoken: '手写口播' })
  let applied = model.applyContentExecutionResult(
    video,
    ['手写口播', '执行返回口播', '执行返回口播', '  '],
    'receipt-1',
    5000,
  )
  assert.equal(applied.added, 1)
  assert.equal(applied.state.shots.length, 2)
  assert.equal(applied.state.shots[0].spoken, '手写口播')
  assert.equal(applied.state.shots[0].visual, '手写画面')
  assert.equal(applied.state.shots[1].spoken, '执行返回口播')
  assert.equal(applied.state.shots[1].origin, 'execution')
  assert.equal(applied.state.shots[1].receiptId, 'receipt-1')
  const duplicateOnly = model.applyContentExecutionResult(applied.state, ['执行返回口播'], 'receipt-2', 6000)
  assert.equal(duplicateOnly.added, 0)
  assert.equal(duplicateOnly.state, applied.state)

  let live = model.createDefaultContentState('live-script', ctx)
  live = model.addLiveSegment(live, 1000, { stage: 'opening', text: '手写流程' })
  applied = model.applyContentExecutionResult(live, ['执行返回流程'], 'receipt-live', 5000)
  assert.equal(applied.added, 1)
  assert.equal(applied.state.segments[0].text, '手写流程')
  assert.equal(applied.state.segments[1].stage, 'unclassified')
  assert.equal(applied.state.segments[1].origin, 'execution')

  let xhs = model.createDefaultContentState('xiaohongshu', ctx)
  xhs = model.addXhsParagraph(xhs, 1000, '手写段落')
  applied = model.applyContentExecutionResult(xhs, ['执行返回段落'], 'receipt-xhs', 5000)
  assert.equal(applied.added, 1)
  assert.equal(applied.state.paragraphs.length, 2)
  assert.equal(applied.state.paragraphs[0].text, '手写段落')
  assert.equal(applied.state.paragraphs[1].origin, 'execution')

  let wechat = model.createDefaultContentState('wechat-article', ctx)
  wechat = model.addWechatOutlineItem(wechat, 1000, '手写提纲')
  applied = model.applyContentExecutionResult(wechat, ['执行返回提纲'], 'receipt-outline', 5000)
  assert.equal(applied.added, 1)
  assert.equal(applied.state.stage, 'outline')
  assert.equal(applied.state.outline[0].text, '手写提纲')
  assert.equal(applied.state.outline[1].origin, 'execution')
  const article = model.confirmWechatOutline(applied.state, 6000).state
  const withManual = model.updateWechatSection(article, article.sections[0].id, { body: '手写正文' }, 6500)
  applied = model.applyContentExecutionResult(withManual, ['执行返回正文'], 'receipt-article', 7000)
  assert.equal(applied.added, 1)
  assert.equal(applied.state.stage, 'article')
  assert.equal(applied.state.sections[0].body, '手写正文')
  assert.equal(applied.state.sections[2].heading, '')
  assert.equal(applied.state.sections[2].body, '执行返回正文')
  assert.equal(applied.state.sections[2].origin, 'execution')

  let copy = model.createDefaultContentState('copy', ctx)
  copy = model.addCopyParagraph(copy, 1000, '手写正文')
  applied = model.applyContentExecutionResult(copy, ['执行返回正文'], 'receipt-copy', 5000)
  assert.equal(applied.added, 1)
  assert.equal(applied.state.paragraphs[0].text, '手写正文')
  assert.equal(applied.state.paragraphs[1].text, '执行返回正文')
  assert.equal(applied.state.paragraphs[1].origin, 'execution')
})

test('reference pruning, versions, conflicts and labels stay honest', () => {
  const ctx = fullContext('sp-version-pure')
  let state = model.createDefaultContentState('wechat-article', ctx)
  state = {
    ...state,
    form: {
      ...state.form,
      topic: '主题',
      productRefId: 'p1',
      personaRefId: 'a1',
      materialRefIds: ['m1'],
      materialText: '手写参考',
    },
  }
  state = model.addWechatOutlineItem(state, 1000, '提纲一')
  const pruned = model.pruneContentRefs(state, { ...ctx, products: [], personas: [], materials: [] })
  assert.equal(pruned.changed, true)
  assert.deepEqual([...pruned.removed].sort(), ['a1', 'm1', 'p1'])
  assert.equal(pruned.state.form.productRefId, '')
  assert.equal(pruned.state.form.personaRefId, '')
  assert.deepEqual(pruned.state.form.materialRefIds, [])
  assert.equal(pruned.state.form.materialText, '手写参考')
  assert.equal(pruned.state.outline[0].text, '提纲一')
  assert.equal(model.pruneContentRefs(pruned.state, { ...ctx, products: [], personas: [], materials: [] }).changed, false)

  assert.equal(model.contentHasSavableContent(model.createDefaultContentState('copy', ctx)), false)
  assert.equal(model.contentHasSavableContent(state), true)

  const version1 = model.createContentVersion(state, 10_000)
  assert.equal(version1.label, '版本 1')
  assert.equal(model.contentStateMatchesVersion(state, version1), true)
  let changed = model.updateWechatOutlineItem(state, state.outline[0].id, '提纲一（改）', 11_000)
  assert.equal(model.contentStateMatchesVersion(changed, version1), false)
  const versions = [version1]
  changed = { ...changed, versions }
  const restored = model.restoreContentVersion(changed, version1)
  assert.equal(restored.outline[0].text, '提纲一')
  assert.equal(restored.versions, versions)
  assert.equal(restored.revision, changed.revision)
  const version2 = model.createContentVersion({ ...restored, versions }, 20_000)
  assert.equal(version2.label, '版本 2')
  assert.equal(
    model.nextContentVersionNumber([{ ...version1, label: '版本 9' }]),
    10,
  )
  // Sanitizing persisted labels keeps numbering/restore stable.
  const hydrated = model.hydrateContentState(
    'wechat-article',
    { ...restored, versions: [{ ...version1, savedAt: 123 }], revision: 4 },
    ctx,
  )
  assert.equal(hydrated.versions.length, 1)
  assert.equal(hydrated.revision, 4)
  assert.equal(model.contentStateMatchesVersion(restored, hydrated.versions[0]), true)

  assert.equal(model.contentGenerateLabel(model.createDefaultContentState('wechat-article')), '生成提纲')
  assert.equal(model.contentGenerateLabel({ ...restored, stage: 'article' }), '生成正文')
  assert.equal(model.contentGenerateLabel(model.createDefaultContentState('video-script')), '生成脚本')
  assert.equal(model.contentGenerateLabel(model.createDefaultContentState('live-script')), '生成直播流程')
  assert.equal(model.contentGenerateLabel(model.createDefaultContentState('xiaohongshu')), '生成笔记')
  assert.equal(model.contentGenerateLabel(model.createDefaultContentState('copy')), '生成文案')
  for (const pageId of model.CONTENT_PAGE_IDS) {
    const notice = model.contentModeNotice(pageId)
    assert.ok(notice.length > 10)
    assert.match(notice, /不会|不自动|不创建|不登录|不发布|不承诺/)
  }
})

/* ============================== restored SSR ============================== */

const RESTORED_CONTENT_PAGES = [
  ['video-script', '短视频创作', ['data-script-primary', 'data-script-handoff', '分镜表', '口播稿']],
  ['live-script', '直播脚本', ['data-script-primary', 'data-script-handoff', '本场商品（手写清单）']],
  ['xiaohongshu', '小红书快捷创作', ['data-studio-field="topic"', '创作要求', '笔记标题', '话题标签']],
  ['wechat-article', '公众号快捷创作', ['data-studio-field="topic"', '写作要求', '文章编辑', '公众号 · PC']],
  ['copy', '爆款文案', ['data-copy-adapter-reason', '产出预览', '主题 / 产品名称']],
]

test('restored content pages render through StudioHost disconnected with honest local-only states', () => {
  for (const [pageId, label, needles] of RESTORED_CONTENT_PAGES) {
    const html = renderHost({ pageId, context: fullContext(freshSpaceId(`restored-${pageId}`)) })
    assert.ok(html.includes('data-no996-studio-root=""'), `${pageId} keeps the studio root`)
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} renders the restored implementation`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} restored page marker`)
    assert.ok(html.includes(label), `${pageId} shows its restored label ${label}`)
    assert.equal(html.includes('data-studio-placeholder='), false, `${pageId} is not a placeholder`)
    assert.equal(html.includes('data-studio-missing=""'), false, `${pageId} is not a missing-page panel`)
    assert.equal(html.includes('data-studio-content-page'), false, `${pageId} no longer renders the removed legacy renderer`)
    for (const needle of needles) {
      assert.ok(html.includes(needle), `${pageId} restored SSR should include ${needle}`)
    }
    assert.match(html, /未就绪|未连接|未提供|待接入|仅带到 AI 对话/, `${pageId} states an honest disconnected boundary`)
    assert.doesNotMatch(html, /已生成成功|生成成功|发布成功|已发布|保存成功/, `${pageId} never claims fake completion`)
    assert.doesNotMatch(html, /<(img|video|audio|canvas|progress)\b/i, `${pageId} renders no fabricated media`)
  }
})

test('restored content pages stay on the restored path with a ready adapter and never auto-send', () => {
  const calls = []
  const actions = {
    bringToConversation: (handoff) => {
      calls.push(handoff)
      return true
    },
    notify: () => {},
  }
  for (const [pageId, label] of RESTORED_CONTENT_PAGES) {
    const html = renderHost({
      pageId,
      context: fullContext(freshSpaceId(`restored-ready-${pageId}`), { execution: readyAdapter() }),
      actions,
    })
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} stays restored when connected`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} page marker when connected`)
    assert.ok(html.includes(label), `${pageId} label when connected`)
    assert.ok(html.includes('生成'), `${pageId} exposes its generate action when connected`)
    assert.equal(html.includes('data-studio-content-page'), false, `${pageId} must not fall back to the removed renderer`)
    assert.doesNotMatch(html, /已生成成功|生成成功|发布成功|已发布|保存成功/, `${pageId} SSR never claims completion`)
  }
  assert.equal(calls.length, 0, 'SSR rendering must never trigger bringToConversation')
})
