/**
 * Rework 15.09/15.10/15.11/15.12/15.14 (task 11): content studio pages tests.
 *
 * Offline only: pure model/contract tests, SSR renders of the real components,
 * and real-browser interaction evidence against a synthetic local adapter.
 * No DSH launch, no model calls, no network beyond 127.0.0.1, no persistent
 * browser storage and no real platform uploads/publishing.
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
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const CONTENT_DIR = 'plugins/workbench-brand/src/client/studios/pages'

const model = await import('../../../plugins/workbench-brand/src/client/studios/pages/content-model.ts')
const pagesModule = await import('../../../plugins/workbench-brand/src/client/studios/pages.ts')

/* ------------------------------ SSR bundle ------------------------------ */

async function loadContentBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${CONTENT_DIR}/content.tsx`)],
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
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const contentUi = await loadContentBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

function ssrRender(component, props) {
  return renderToStaticMarkup(React.createElement(component, props))
}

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

function pageTitle(state) {
  return model.CONTENT_PAGE_META[state.pageId].label
}

const CONTENT_SOURCES = [
  'content.tsx',
  'content-model.ts',
  'content-session.ts',
  'content-shared.tsx',
  'content-styles.ts',
  'content-video.tsx',
  'content-social.tsx',
]

/* ============================== pure / static ============================== */

test('content pages expose five distinct content-creation modes without network or persistence APIs', () => {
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

  for (const file of CONTENT_SOURCES) {
    const source = read(`${CONTENT_DIR}/${file}`)
    assert.ok(source.length > 0, `${file} should not be empty`)
    assert.equal(/(fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie)/.test(source), false, `${file} must not call network or persistence APIs`)
    assert.equal(/https?:\/\//.test(source), false, `${file} must not embed network URLs`)
  }

  const entry = read(`${CONTENT_DIR}/content.tsx`)
  for (const name of ['VideoScriptStudio', 'LiveScriptStudio', 'XiaohongshuStudio', 'WechatStudio', 'CopyStudio']) {
    assert.match(entry, new RegExp(`export function ${name}\\(`), `missing export ${name}`)
  }
  const structureSource = `${read(`${CONTENT_DIR}/content-video.tsx`)}\n${read(`${CONTENT_DIR}/content-social.tsx`)}`
  assert.ok(structureSource.includes('StudioFrame'), 'pages must embed the shared StudioFrame')
  assert.ok(structureSource.includes('ContentWorkspaceSection'), 'workspace must reuse shared studio styles')
  const css = read(`${CONTENT_DIR}/content-styles.ts`)
  assert.ok(css.includes('.no996-studio__contentBlocks'))
  assert.ok(css.includes('@media (max-width: 560px)'))
  assert.ok(css.includes('data-ds-dark-theme'))
  assert.equal(/no996-studio/.test(css), true)
  // Shared base CSS (loaded through StudioFrame) owns the reduced-motion rules.
  const baseCss = read('plugins/workbench-brand/src/client/studios/studios.css')
  assert.ok(baseCss.includes('@media (prefers-reduced-motion: reduce)'))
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
  assert.equal(input.presetId, 'content-creation')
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

/* ============================== SSR renders ============================== */

const SSR_PAGES = [
  ['video-script', 'VideoScriptStudio'],
  ['live-script', 'LiveScriptStudio'],
  ['xiaohongshu', 'XiaohongshuStudio'],
  ['wechat-article', 'WechatStudio'],
  ['copy', 'CopyStudio'],
]

test('SSR renders the five pages disconnected with StudioFrame, explicit not-connected state and mode-specific fields', () => {
  for (const [pageId, exportName] of SSR_PAGES) {
    const Component = contentUi.exports[exportName]
    assert.equal(typeof Component, 'function', `missing SSR component ${exportName}`)
    const context = fullContext(freshSpaceId(`ssr-${pageId}`))
    const html = ssrRender(Component, { context })
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} uses StudioFrame page id`)
    assert.ok(html.includes(`data-studio-content-page="${pageId}"`))
    assert.ok(html.includes('未连接 AI 执行'), `${pageId} shows honest disconnected state`)
    assert.ok(html.includes('带到 AI 对话'), `${pageId} offers handoff as primary when disconnected`)
    assert.equal(html.includes('data-studio-action="generate"'), false, `${pageId} must not show generate when disconnected`)
    assert.ok(html.includes('仅内存草稿'))
    assert.ok(html.includes('未保存到正式数据'))
    assert.ok(html.includes('刷新'))
    assert.ok(html.includes('data-studio-save-version'))
    assert.ok(html.includes('data-studio-disclosure'))
    assert.ok(html.includes('aria-expanded="false"'), `${pageId} keeps secondary params collapsed`)
    assert.ok(html.includes('data-studio-field="topic"'))
  }

  const checks = {
    'video-script': [
      'data-studio-shot-add',
      'data-studio-field="duration-target"',
      '视频主题',
      '期望时长',
      '15 秒',
      '60 秒',
      '产品',
      '人设',
      '文字脚本 · 不是视频文件',
    ],
    'live-script': [
      'data-studio-live-segment-add',
      'data-studio-live-product-add',
      '商品顺序',
      '流程段落',
      '开场',
      '讲解',
      '互动',
      '转场',
      '收尾',
      '直播主题或商品',
    ],
    xiaohongshu: [
      'data-studio-xhs-view="edit"',
      'data-studio-xhs-view="preview"',
      'data-studio-xhs-title',
      'data-studio-xhs-tag-input',
      'data-studio-xhs-image-notes',
      '账号人设',
      '配图建议（仅文字，不生成图片）',
      '不登录平台',
    ],
    'wechat-article': [
      'data-studio-wechat-outline-add',
      'data-studio-wechat-confirm-outline',
      '参考资料',
      '文章主题',
      '当前：提纲阶段',
      '不自动群发',
      'data-studio-field="material-text"',
    ],
    copy: [
      'data-studio-field="scenario"',
      '请选择投放场景（必填）',
      'data-studio-copy-title',
      'data-studio-copy-paragraph-add',
      'data-studio-copy-title-btn',
      'data-studio-copy-body-btn',
      'data-studio-copy-all-btn',
      '投放场景',
      '通用营销文案方法尚未核验授权',
    ],
  }
  for (const [pageId, needles] of Object.entries(checks)) {
    const Component = contentUi.exports[SSR_PAGES.find(([id]) => id === pageId)[1]]
    const html = ssrRender(Component, { context: fullContext(freshSpaceId(`ssr-mode-${pageId}`)) })
    for (const needle of needles) {
      assert.ok(html.includes(needle), `${pageId} SSR should include ${needle}`)
    }
  }

  // Live page must not render video shot controls or shot copy.
  const liveHtml = ssrRender(contentUi.exports.LiveScriptStudio, {
    context: fullContext(freshSpaceId('ssr-live-mode-only')),
  })
  assert.equal(liveHtml.includes('data-studio-shot'), false)
  assert.equal(liveHtml.includes('画面建议'), false)
  assert.equal(liveHtml.includes('口播'), false)
  assert.equal(liveHtml.includes('镜头'), false)
  // WeChat default SSR stays in outline stage (article editor not shown yet).
  const wechatHtml = ssrRender(contentUi.exports.WechatStudio, {
    context: fullContext(freshSpaceId('ssr-wechat-outline-only')),
  })
  assert.equal(wechatHtml.includes('data-studio-wechat-title'), false)
  assert.equal(wechatHtml.includes('data-studio-wechat-section-add'), false)
  // XHS default SSR is edit view; preview markup only appears after toggle.
  const xhsHtml = ssrRender(contentUi.exports.XiaohongshuStudio, {
    context: fullContext(freshSpaceId('ssr-xhs-edit-only')),
  })
  assert.equal(xhsHtml.includes('data-studio-xhs-preview'), false)
  // Copy default scenario is the explicit required placeholder.
  const copyHtml = ssrRender(contentUi.exports.CopyStudio, {
    context: fullContext(freshSpaceId('ssr-copy-placeholder')),
  })
  assert.match(copyHtml, /<option value="" selected="">请选择投放场景（必填）<\/option>/)
})

test('SSR connected state shows honest generate labels; unavailable adapter stays disconnected', () => {
  const expected = {
    'video-script': ['VideoScriptStudio', '生成脚本'],
    'live-script': ['LiveScriptStudio', '生成直播流程'],
    xiaohongshu: ['XiaohongshuStudio', '生成笔记'],
    'wechat-article': ['WechatStudio', '生成提纲'],
    copy: ['CopyStudio', '生成文案'],
  }
  for (const [pageId, [exportName, label]] of Object.entries(expected)) {
    const Component = contentUi.exports[exportName]
    const connectedHtml = ssrRender(Component, {
      context: fullContext(freshSpaceId(`ssr-conn-${pageId}`), { execution: readyAdapter() }),
    })
    assert.ok(connectedHtml.includes('已连接 AI 执行'))
    assert.ok(connectedHtml.includes('data-studio-action="generate"'))
    assert.ok(connectedHtml.includes(label), `${pageId} generate label ${label}`)
    assert.ok(connectedHtml.includes('带到 AI 对话'))

    for (const invalid of [
      { id: 'unconfigured', status: () => ({ state: 'unconfigured', reason: '尚未授权。' }), submit: async () => ({}) },
      { id: 'broken', status: () => { throw new Error('status failed') }, submit: async () => ({}) },
    ]) {
      const html = ssrRender(Component, {
        context: fullContext(freshSpaceId(`ssr-bad-${pageId}`), { execution: invalid }),
      })
      assert.ok(html.includes('未连接 AI 执行'))
      assert.equal(html.includes('data-studio-action="generate"'), false)
    }
  }

  // WeChat connected generate label follows the current stage.
  const wechatState = {
    ...model.createDefaultContentState('wechat-article', fullContext('ssr-wechat-label')),
    form: { ...model.createDefaultContentState('wechat-article', fullContext('ssr-wechat-label')).form, topic: 'T' },
  }
  assert.equal(model.contentGenerateLabel(wechatState), '生成提纲')
  assert.equal(model.contentGenerateLabel({ ...wechatState, stage: 'article' }), '生成正文')
})

/* ============================== browser harness ============================== */

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Content from './plugins/workbench-brand/src/client/studios/pages/content.tsx'

const COMPONENTS = {
  'video-script': Content.VideoScriptStudio,
  'live-script': Content.LiveScriptStudio,
  xiaohongshu: Content.XiaohongshuStudio,
  'wechat-article': Content.WechatStudio,
  copy: Content.CopyStudio,
}

let root = null

window.__renderWith = (props) => {
  if (!root) root = createRoot(document.getElementById('root'))
  const Component = COMPONENTS[props.pageId]
  if (!Component) throw new Error('unknown content page ' + props.pageId)
  root.render(React.createElement(Component, {
    context: props.context,
    actions: props.actions,
    injectStyle: props.injectStyle !== false,
  }))
}

window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}

window.__configure = (opts) => {
  const calls = { handoff: [], notify: [], submits: [], aborted: 0 }
  window.__calls = calls
  let adapter = null
  if (opts.adapter === 'ready') {
    adapter = {
      id: 'browser-synthetic-adapter',
      status: () => ({ state: 'ready' }),
      submit: (input, options) => {
        calls.submits.push(JSON.parse(JSON.stringify(input)))
        options.signal.addEventListener('abort', () => { calls.aborted += 1 })
        const behavior = opts.submitBehavior || 'pending'
        const texts = Array.isArray(opts.resultTexts)
          ? opts.resultTexts
          : (opts.resultText ? [opts.resultText] : ['执行返回内容'])
        if (behavior === 'completed') {
          return new Promise((resolveSubmit) => {
            setTimeout(() => resolveSubmit({
              status: 'completed',
              receiptId: opts.receiptId || 'receipt-browser',
              items: texts.map((text) => ({ text })),
            }), opts.delayMs ?? 25)
          })
        }
        if (behavior === 'failed') return Promise.reject(new Error('browser failure'))
        if (behavior === 'accepted') return Promise.resolve({ status: 'accepted', receiptId: 'r-accepted' })
        if (behavior === 'manual') {
          return new Promise((resolveSubmit) => {
            calls.resolveSubmit = (outcome) => resolveSubmit(outcome)
          })
        }
        return new Promise(() => {})
      },
    }
  }
  const bring = opts.handoff === 'missing'
    ? undefined
    : opts.handoff === 'reject'
      ? () => Promise.reject(new Error('host said no'))
      : (handoff) => { calls.handoff.push(handoff) }
  const context = { ...(opts.context || {}) }
  if (adapter) context.execution = adapter
  if (opts.timeoutMs) context.executionTimeoutMs = opts.timeoutMs
  window.__pageId = opts.pageId
  window.__context = context
  window.__actions = {
    bringToConversation: bring,
    notify: (message, tone) => calls.notify.push({ message, tone }),
    onBack: () => calls.notify.push({ message: 'back', tone: 'info' }),
  }
  window.__renderWith({ pageId: window.__pageId, context, actions: window.__actions })
}

window.__setContext = (patch) => {
  window.__context = { ...window.__context, ...patch }
  window.__renderWith({ pageId: window.__pageId, context: window.__context, actions: window.__actions })
}
`

let server = null
let baseUrl = ''
let browser = null
let browserSetupError = null

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      browserSetupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'content-browser-harness.tsx',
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
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>content studio test</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    browserSetupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

async function openPage(t, viewport = { width: 1280, height: 900 }) {
  if (browserSetupError) {
    t.skip(`browser setup unavailable: ${browserSetupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__configure === 'function')
  return { context, page, errors }
}

async function configure(page, options) {
  await page.evaluate((opts) => window.__configure(opts), options)
}

async function readClipboard(page) {
  return page.evaluate(() => navigator.clipboard.readText())
}

function contentContext(spaceId, projectId = 'proj-a', extra = {}) {
  return fullContext(spaceId, {
    projectId,
    projectName: projectId === 'proj-a' ? '春茶上新' : '另一项目',
    ...extra,
  })
}

/* ------------------------------ browser tests ------------------------------ */

test('video-script disconnected: validation, duration 15/60, shot ordering, rewrite handoff, versions and memory-only return', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'video-script',
      context: contentContext('sp-browser-video'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="video-script"]')
    assert.match(await page.textContent('[data-studio-connection]'), /未连接 AI 执行/)
    assert.equal(await page.locator('[data-studio-action="generate"]').count(), 0)
    assert.ok(await page.locator('[data-studio-empty]').count() >= 1)

    // Required topic blocks handoff and moves focus.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-form-error]')
    assert.match(await page.textContent('[data-studio-form-error]'), /请先填写「视频主题」/)
    assert.equal(await page.evaluate(() => window.__calls.handoff.length), 0)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'topic')

    await page.fill('[data-studio-field="topic"]', '春季新茶 15 秒脚本')
    assert.equal(await page.getAttribute('[data-studio-disclosure]', 'aria-expanded'), 'false')
    assert.equal(await page.locator('[data-studio-params]').isVisible(), false)
    await page.click('[data-studio-disclosure]')
    assert.equal(await page.getAttribute('[data-studio-disclosure]', 'aria-expanded'), 'true')
    assert.equal(await page.locator('[data-studio-params]').isVisible(), true)
    await page.selectOption('[data-studio-param="platform"]', 'douyin')
    await page.fill('[data-studio-param="extra"]', '口吻自然，不夸大')

    // References can be selected and cancelled.
    await page.selectOption('[data-studio-field="product-ref"]', 'p1')
    await page.waitForSelector('[data-studio-ref="product"]')
    assert.match(await page.textContent('[data-studio-ref="product"]'), /春茶礼盒/)
    await page.click('[data-studio-clear-ref="product"]')
    assert.equal(await page.locator('[data-studio-ref="product"]').count(), 0)
    assert.equal(await page.inputValue('[data-studio-field="product-ref"]'), '')
    await page.fill('[data-studio-field="product-text"]', '手写产品补充')
    await page.selectOption('[data-studio-field="persona-ref"]', 'a1')
    await page.waitForSelector('[data-studio-ref="persona"]')
    assert.match(await page.textContent('[data-studio-ref="persona"]'), /茶店老板/)

    await page.click('[data-studio-shot-add]')
    await page.click('[data-studio-shot-add]')
    const shots = page.locator('[data-studio-shot]')
    assert.equal(await shots.count(), 2)
    const id0 = await shots.nth(0).getAttribute('data-studio-shot')
    const id1 = await shots.nth(1).getAttribute('data-studio-shot')
    assert.ok(id0 && id1 && id0 !== id1)
    await page.fill(`[data-studio-shot-duration="${id0}"]`, '3')
    await page.fill(`[data-studio-shot-visual="${id0}"]`, '画面A')
    await page.fill(`[data-studio-shot-spoken="${id0}"]`, '口播一')
    await page.fill(`[data-studio-shot-duration="${id1}"]`, '3')
    await page.fill(`[data-studio-shot-visual="${id1}"]`, '画面B')
    await page.fill(`[data-studio-shot-spoken="${id1}"]`, '口播二')
    assert.equal(await page.getAttribute('[data-studio-total-duration]', 'data-studio-total-duration'), '6')
    await page.waitForSelector('[data-studio-duration-warning]')

    await page.selectOption('[data-studio-field="duration-target"]', '15')
    assert.equal(await page.getAttribute('[data-studio-expected-duration]', 'data-studio-expected-duration'), '15')
    assert.match(await page.textContent('[data-studio-duration-warning]'), /期望 15 秒/)
    await page.selectOption('[data-studio-field="duration-target"]', '60')
    assert.match(await page.textContent('[data-studio-duration-warning]'), /期望 60 秒/)
    // Switching duration keeps the existing shots.
    assert.equal(await page.locator('[data-studio-shot]').count(), 2)

    await page.fill(`[data-studio-shot-duration="${id0}"]`, '30')
    await page.fill(`[data-studio-shot-duration="${id1}"]`, '30')
    await page.waitForSelector('[data-studio-duration-ok]')
    assert.equal(await page.locator('[data-studio-duration-warning]').count(), 0)
    assert.match(await page.textContent(`[data-studio-shot-time="${id1}"]`), /0:30–1:00/)

    // Reordering changes time ranges and keeps manual edits.
    await page.click(`[data-studio-shot-up="${id1}"]`)
    await page.waitForFunction(
      (first) => document.querySelectorAll('[data-studio-shot]')[0]?.getAttribute('data-studio-shot') === first,
      id1,
    )
    assert.match(await page.textContent(`[data-studio-shot-time="${id1}"]`), /0:00–0:30/)
    await page.fill(`[data-studio-shot-spoken="${id1}"]`, '口播二（改）')
    assert.equal(await page.inputValue(`[data-studio-shot-spoken="${id1}"]`), '口播二（改）')

    // Segment-only rewrite handoff.
    await page.click(`[data-studio-shot-rewrite="${id1}"]`)
    await page.waitForSelector('[data-studio-rewrite-handoff]')
    assert.match(await page.textContent('[data-studio-rewrite-handoff]'), /未连接 AI 执行/)
    assert.match(await page.textContent('[data-studio-rewrite-handoff]'), /只/)
    await page.click('[data-studio-rewrite-handoff-go]')
    await page.waitForSelector('[data-studio-workspace-handoff="done"]')
    let handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 1)
    assert.equal(handoffCalls[0].mode, 'rewrite')
    assert.equal(handoffCalls[0].pageId, 'video-script')
    assert.equal(handoffCalls[0].presetId, 'content-creation')
    assert.equal(handoffCalls[0].methodId, 'video-script')
    assert.equal(handoffCalls[0].items.length, 1)
    assert.equal(handoffCalls[0].items[0].id, id1)
    assert.equal(handoffCalls[0].items[0].text, '口播二（改）')
    assert.equal(handoffCalls[0].targetItemId, id1)
    assert.equal(handoffCalls[0].draftText.includes('口播一'), false)
    assert.equal(handoffCalls[0].draftText.includes('口播二（改）'), true)
    assert.equal(await page.inputValue(`[data-studio-shot-spoken="${id1}"]`), '口播二（改）')

    // Full draft handoff.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="done"]')
    handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 2)
    const mainHandoff = handoffCalls[1]
    assert.equal(mainHandoff.mode, 'generate')
    assert.equal(mainHandoff.pageId, 'video-script')
    assert.equal(mainHandoff.presetId, 'content-creation')
    assert.equal(mainHandoff.methodId, 'video-script')
    assert.equal(mainHandoff.items.length, 2)
    assert.ok(mainHandoff.draftText.includes('视频主题：春季新茶 15 秒脚本'))
    assert.ok(mainHandoff.draftText.includes('产品：手写产品补充'))
    assert.ok(mainHandoff.draftText.includes('人设：茶店老板（v2）'))
    assert.ok(mainHandoff.draftText.includes('分镜脚本（仅文字，不是视频文件）'))
    assert.ok(mainHandoff.draftText.includes('画面建议：画面A'))
    assert.ok(mainHandoff.draftText.includes('发布场景标注（仅标注，不发布）：抖音'))
    assert.ok(mainHandoff.draftText.includes('补充要求：口吻自然，不夸大'))
    assert.equal(await page.locator('[data-studio-origin="execution"]').count(), 0)

    // Local versions with overwrite confirmation and Esc focus return.
    await page.click('[data-studio-save-version]')
    await page.waitForSelector('[data-studio-version]')
    assert.match(await page.textContent('[data-studio-version]'), /版本 1/)
    await page.fill(`[data-studio-shot-spoken="${id1}"]`, '版本后修改')
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    assert.equal(await page.inputValue(`[data-studio-shot-spoken="${id1}"]`), '版本后修改')
    await page.click('[data-studio-restore-cancel]')
    assert.equal(await page.locator('[data-studio-restore-confirm]').count(), 0)
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-studio-restore-confirm]'))
    assert.equal(await page.inputValue(`[data-studio-shot-spoken="${id1}"]`), '版本后修改')
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    await page.click('[data-studio-restore-accept]')
    await page.waitForFunction(
      (id) => document.querySelector(`[data-studio-shot-spoken="${id}"]`)?.value === '口播二（改）',
      id1,
    )

    // Leaving and re-entering the same scope restores the in-memory draft.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => !document.querySelector('[data-studio-content-page]'))
    await configure(page, {
      pageId: 'video-script',
      context: contentContext('sp-browser-video'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="video-script"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '春季新茶 15 秒脚本')
    assert.equal(await page.locator('[data-studio-shot]').count(), 2)
    assert.equal(await page.inputValue(`[data-studio-shot-spoken="${id1}"]`), '口播二（改）')
    assert.equal(await page.locator('[data-studio-handoff-state="done"]').count(), 0)

    // A different project starts empty; returning restores the first project's draft.
    await page.evaluate(() => window.__setContext({ projectId: 'proj-b', projectName: '另一项目' }))
    await page.waitForFunction(() => document.querySelector('[data-studio-field="topic"]')?.value === '')
    assert.equal(await page.locator('[data-studio-shot]').count(), 0)
    await page.evaluate(() => window.__setContext({ projectId: 'proj-a', projectName: '春茶上新' }))
    await page.waitForFunction(() => document.querySelector('[data-studio-field="topic"]')?.value === '春季新茶 15 秒脚本')
    assert.equal(await page.locator('[data-studio-shot]').count(), 2)

    // Reloading drops the memory-only draft.
    await page.reload()
    await page.waitForFunction(() => typeof window.__configure === 'function')
    await configure(page, {
      pageId: 'video-script',
      context: contentContext('sp-browser-video'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="video-script"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '')
    assert.equal(await page.locator('[data-studio-shot]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('live-script disconnected: product order, flow segments, no video fields, rewrite and page-switch isolation', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const ctx = contentContext('sp-browser-live')
    await configure(page, { pageId: 'live-script', context: ctx, handoff: 'resolve' })
    await page.waitForSelector('[data-studio-content-page="live-script"]')
    assert.match(await page.textContent('[data-studio-connection]'), /未连接 AI 执行/)
    assert.equal(await page.locator('[data-studio-action="generate"]').count(), 0)

    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-form-error]')
    assert.match(await page.textContent('[data-studio-form-error]'), /请先填写「直播主题或商品」/)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'topic')
    await page.fill('[data-studio-field="topic"]', '春季新茶专场直播')
    await page.selectOption('[data-studio-field="duration-minutes"]', '90')
    await page.selectOption('[data-studio-field="pace"]', 'compact')

    // Product order: validation, duplicates, reorder, edit, delete.
    await page.click('[data-studio-live-product-add]')
    await page.waitForSelector('[data-studio-live-product-error]')
    assert.match(await page.textContent('[data-studio-live-product-error]'), /先填写商品名称/)
    await page.fill('[data-studio-live-product-input]', '商品甲')
    await page.fill('[data-studio-live-product-note-input]', '主推')
    await page.click('[data-studio-live-product-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-live-product]').length === 1)
    await page.fill('[data-studio-live-product-input]', '商品乙')
    await page.fill('[data-studio-live-product-note-input]', '开场首先讲')
    await page.click('[data-studio-live-product-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-live-product]').length === 2)
    await page.fill('[data-studio-live-product-input]', '商品甲')
    await page.click('[data-studio-live-product-add]')
    await page.waitForSelector('[data-studio-live-product-error]')
    assert.match(await page.textContent('[data-studio-live-product-error]'), /已在顺序中/)
    assert.equal(await page.locator('[data-studio-live-product]').count(), 2)
    const productIds = await page.locator('[data-studio-live-product]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-live-product')))
    await page.click(`[data-studio-live-product-up="${productIds[1]}"]`)
    await page.waitForFunction(
      (first) => document.querySelectorAll('[data-studio-live-product]')[0]?.getAttribute('data-studio-live-product') === first,
      productIds[1],
    )
    assert.equal(await page.inputValue(`[data-studio-live-product-name="${productIds[1]}"]`), '商品乙')
    await page.fill(`[data-studio-live-product-note="${productIds[0]}"]`, '第二个讲')
    assert.equal(await page.locator('[data-studio-live-product]').first().getAttribute('data-studio-live-product'), productIds[1])
    assert.equal(await page.locator('[data-studio-live-product]').nth(1).getAttribute('data-studio-live-product'), productIds[0])
    assert.equal(await page.inputValue(`[data-studio-live-product-name="${productIds[0]}"]`), '商品甲')

    // Flow segments (opening/explanation/interaction/transition/closing).
    await page.click('[data-studio-live-segment-add]')
    await page.click('[data-studio-live-segment-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-live-segment]').length === 2)
    const segIds = await page.locator('[data-studio-live-segment]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-live-segment')))
    assert.equal(await page.inputValue(`[data-studio-live-segment-stage="${segIds[0]}"]`), 'unclassified')
    await page.selectOption(`[data-studio-live-segment-stage="${segIds[0]}"]`, 'opening')
    await page.fill(`[data-studio-live-segment-heading="${segIds[0]}"]`, '开场问候')
    await page.fill(`[data-studio-live-segment-text="${segIds[0]}"]`, '欢迎来到直播间，今晚聊春茶')
    await page.fill(`[data-studio-live-segment-minutes="${segIds[0]}"]`, '5')
    await page.selectOption(`[data-studio-live-segment-stage="${segIds[1]}"]`, 'closing')
    await page.fill(`[data-studio-live-segment-heading="${segIds[1]}"]`, '收尾答疑')
    await page.fill(`[data-studio-live-segment-text="${segIds[1]}"]`, '感谢观看，最后回答两个问题')
    await page.fill(`[data-studio-live-segment-minutes="${segIds[1]}"]`, '7')
    assert.equal(await page.getAttribute('[data-studio-live-total-minutes]', 'data-studio-live-total-minutes'), '12')
    assert.match(await page.textContent('[data-studio-live-summary]'), /计划 90 分钟/)
    assert.match(await page.textContent('[data-studio-live-summary]'), /节奏：紧凑/)
    await page.click(`[data-studio-live-segment-up="${segIds[1]}"]`)
    await page.waitForFunction(
      (first) => document.querySelectorAll('[data-studio-live-segment]')[0]?.getAttribute('data-studio-live-segment') === first,
      segIds[1],
    )
    const liveText = await page.locator('[data-studio-content-page]').innerText()
    assert.equal(/画面建议|口播|镜头/.test(liveText), false, 'live page must not render video shot fields')

    // Disconnected rewrite handoff for one segment only.
    await page.click(`[data-studio-live-segment-rewrite="${segIds[1]}"]`)
    await page.waitForSelector('[data-studio-rewrite-handoff]')
    await page.click('[data-studio-rewrite-handoff-go]')
    await page.waitForSelector('[data-studio-workspace-handoff="done"]')
    let handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 1)
    assert.equal(handoffCalls[0].mode, 'rewrite')
    assert.equal(handoffCalls[0].pageId, 'live-script')
    assert.equal(handoffCalls[0].methodId, 'live-script')
    assert.equal(handoffCalls[0].items.length, 1)
    assert.equal(handoffCalls[0].items[0].id, segIds[1])
    assert.equal(handoffCalls[0].draftText.includes('欢迎来到直播间'), false)
    assert.ok(handoffCalls[0].draftText.includes('收尾答疑'))

    // Full draft handoff has products and flow, and no shot structure.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="done"]')
    handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 2)
    assert.equal(handoffCalls[1].mode, 'generate')
    assert.ok(handoffCalls[1].draftText.includes('直播主题或商品：春季新茶专场直播'))
    assert.ok(handoffCalls[1].draftText.includes('商品顺序：'))
    assert.ok(handoffCalls[1].draftText.includes('1. 商品乙（开场首先讲）'))
    assert.ok(handoffCalls[1].draftText.includes('2. 商品甲（第二个讲）'))
    assert.ok(handoffCalls[1].draftText.includes('｜收尾《收尾答疑》'))
    assert.ok(handoffCalls[1].draftText.includes('｜开场《开场问候》'))
    assert.ok(handoffCalls[1].draftText.includes('不创建直播'))
    assert.equal(handoffCalls[1].draftText.includes('镜头'), false)

    // Local version summary works for live.
    await page.click('[data-studio-save-version]')
    await page.waitForSelector('[data-studio-version]')
    assert.match(await page.textContent('[data-studio-version]'), /2 个流程段落 · 2 个商品/)

    // Switching between video and live keeps each page's own draft.
    await page.evaluate(() => window.__unmount())
    await configure(page, { pageId: 'video-script', context: ctx, handoff: 'resolve' })
    await page.waitForSelector('[data-studio-content-page="video-script"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '')
    await page.fill('[data-studio-field="topic"]', '视频侧草稿主题')
    await page.evaluate(() => window.__unmount())
    await configure(page, { pageId: 'live-script', context: ctx, handoff: 'resolve' })
    await page.waitForSelector('[data-studio-content-page="live-script"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '春季新茶专场直播')
    assert.equal(await page.locator('[data-studio-live-product]').count(), 2)
    assert.equal(await page.locator('[data-studio-live-segment]').count(), 2)
    await page.evaluate(() => window.__unmount())
    await configure(page, { pageId: 'video-script', context: ctx, handoff: 'resolve' })
    await page.waitForSelector('[data-studio-content-page="video-script"]')
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '视频侧草稿主题')
    assert.equal(await page.locator('[data-studio-shot]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('xiaohongshu disconnected: edit/preview, tags, long text, ref-switch confirmation, permission withdrawal and rewrite handoff', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'xiaohongshu',
      context: contentContext('sp-browser-xhs'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="xiaohongshu"]')
    assert.match(await page.textContent('[data-studio-connection]'), /未连接 AI 执行/)
    assert.equal(await page.locator('input[type="file"]').count(), 0, 'no upload control exists on the note page')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-form-error]')
    assert.match(await page.textContent('[data-studio-form-error]'), /请先填写「主题或素材」/)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'topic')

    await page.fill('[data-studio-field="topic"]', '工位冷泡茶')
    await page.fill('[data-studio-xhs-title]', '工位冷泡茶，我为什么只回购这一盒')
    // Two paragraphs; reorder, long text, manual edit.
    await page.click('[data-studio-xhs-paragraph-add]')
    await page.click('[data-studio-xhs-paragraph-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-xhs-paragraph]').length === 2)
    const pIds = await page.locator('[data-studio-xhs-paragraph]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-xhs-paragraph')))
    const longText = `第一段：${'冷泡四小时的后感记录与工位场景。'.repeat(20)}`
    await page.fill(`[data-studio-xhs-paragraph-text="${pIds[0]}"]`, longText)
    await page.fill(`[data-studio-xhs-paragraph-text="${pIds[1]}"]`, '第二段：先说结论，再说适合谁。')
    await page.click(`[data-studio-xhs-paragraph-up="${pIds[1]}"]`)
    await page.waitForFunction(
      (first) => document.querySelectorAll('[data-studio-xhs-paragraph]')[0]?.getAttribute('data-studio-xhs-paragraph') === first,
      pIds[1],
    )
    assert.equal(await page.locator('[data-studio-xhs-paragraph]').count(), 2)
    await page.click(`[data-studio-xhs-paragraph-delete="${pIds[0]}"]`)
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-xhs-paragraph]').length === 1)
    const remainingId = await page.locator('[data-studio-xhs-paragraph]').first().getAttribute('data-studio-xhs-paragraph')
    assert.equal(remainingId, pIds[1])

    // Tags validation, normalization, duplicate guard, over-length guard, delete.
    await page.click('[data-studio-xhs-tag-add]')
    await page.waitForSelector('[data-studio-xhs-tag-error]')
    assert.match(await page.textContent('[data-studio-xhs-tag-error]'), /先输入一个话题词/)
    await page.fill('[data-studio-xhs-tag-input]', '#工位茶')
    await page.click('[data-studio-xhs-tag-add]')
    await page.waitForSelector('[data-studio-xhs-tag="工位茶"]')
    await page.fill('[data-studio-xhs-tag-input]', '工位茶')
    await page.click('[data-studio-xhs-tag-add]')
    await page.waitForSelector('[data-studio-xhs-tag-error]')
    assert.match(await page.textContent('[data-studio-xhs-tag-error]'), /已经在列表里/)
    await page.fill('[data-studio-xhs-tag-input]', '一二三四五六七八九十一二三四五六七')
    await page.click('[data-studio-xhs-tag-add]')
    assert.match(await page.textContent('[data-studio-xhs-tag-error]'), /16 字以内/)
    await page.fill('[data-studio-xhs-tag-input]', '冷泡茶')
    await page.click('[data-studio-xhs-tag-add]')
    await page.waitForSelector('[data-studio-xhs-tag="冷泡茶"]')
    await page.click('[data-studio-xhs-tag-remove="工位茶"]')
    await page.waitForFunction(() => !document.querySelector('[data-studio-xhs-tag="工位茶"]'))
    assert.equal(await page.locator('[data-studio-xhs-tag]').count(), 1)
    await page.fill('[data-studio-xhs-image-notes]', '封面用礼盒与冷泡瓶平铺，第二张放工位桌面')

    // Preview toggle shows offline layout with an explicit not-published banner.
    await page.click('[data-studio-xhs-view="preview"]')
    await page.waitForSelector('[data-studio-xhs-preview]')
    const previewText = await page.textContent('[data-studio-xhs-preview]')
    assert.ok(previewText.includes('工位冷泡茶，我为什么只回购这一盒'))
    assert.ok(previewText.includes('第二段：先说结论，再说适合谁。'))
    assert.ok(previewText.includes('#冷泡茶'))
    assert.ok(previewText.includes('封面用礼盒与冷泡瓶平铺'))
    assert.match(previewText, /未登录平台、未发布、未上传/)
    assert.match(previewText, /配图建议只是文字/)
    await page.click('[data-studio-xhs-view="edit"]')
    await page.waitForSelector('[data-studio-xhs-title]')
    assert.equal(await page.inputValue('[data-studio-xhs-title]'), '工位冷泡茶，我为什么只回购这一盒')

    // Persona switch keeps content; product/material switches require confirmation.
    await page.selectOption('[data-studio-field="persona-ref"]', 'a1')
    await page.waitForSelector('[data-studio-ref="persona"]')
    assert.equal(await page.inputValue('[data-studio-xhs-title]'), '工位冷泡茶，我为什么只回购这一盒')
    await page.selectOption('[data-studio-field="product-ref"]', 'p1')
    await page.waitForSelector('[data-studio-xhs-ref-confirm]')
    assert.match(await page.textContent('[data-studio-xhs-ref-confirm]'), /保留当前标题、正文、标签和配图建议文字/)
    assert.equal(await page.inputValue('[data-studio-field="product-ref"]'), '')
    await page.click('[data-studio-xhs-ref-confirm-cancel]')
    assert.equal(await page.locator('[data-studio-xhs-ref-confirm]').count(), 0)
    assert.equal(await page.inputValue('[data-studio-field="product-ref"]'), '')
    await page.selectOption('[data-studio-field="product-ref"]', 'p1')
    await page.waitForSelector('[data-studio-xhs-ref-confirm]')
    await page.click('[data-studio-xhs-ref-confirm-accept]')
    await page.waitForSelector('[data-studio-ref="product"]')
    assert.equal(await page.inputValue('[data-studio-field="product-ref"]'), 'p1')
    assert.equal(await page.inputValue('[data-studio-xhs-title]'), '工位冷泡茶，我为什么只回购这一盒')
    assert.equal(await page.inputValue(`[data-studio-xhs-paragraph-text="${remainingId}"]`), '第二段：先说结论，再说适合谁。')

    await page.selectOption('[data-studio-material-select]', 'm1')
    await page.waitForSelector('[data-studio-xhs-ref-confirm]')
    await page.click('[data-studio-xhs-ref-confirm-accept]')
    await page.waitForSelector('[data-studio-material-chip="m1"]')
    await page.selectOption('[data-studio-material-select]', 'm2')
    await page.waitForSelector('[data-studio-xhs-ref-confirm]')
    await page.click('[data-studio-xhs-ref-confirm-accept]')
    await page.waitForSelector('[data-studio-material-chip="m2"]')
    // Host withdraws material permission: refs are removed, hand-written content stays.
    await page.evaluate(() => window.__setContext({ materials: [] }))
    await page.waitForFunction(() => !document.querySelector('[data-studio-material-chip]'))
    await page.waitForSelector('[data-studio-local-notice]')
    assert.match(await page.textContent('[data-studio-local-notice]'), /不可用|取消引用/)
    assert.equal(await page.inputValue('[data-studio-xhs-title]'), '工位冷泡茶，我为什么只回购这一盒')
    assert.equal(await page.inputValue(`[data-studio-xhs-paragraph-text="${remainingId}"]`), '第二段：先说结论，再说适合谁。')
    assert.equal(await page.locator('[data-studio-xhs-tag="冷泡茶"]').count(), 1)

    // Single paragraph rewrite handoff contains only the selected paragraph.
    await page.click(`[data-studio-xhs-paragraph-rewrite="${remainingId}"]`)
    await page.waitForSelector('[data-studio-rewrite-handoff]')
    await page.click('[data-studio-rewrite-handoff-go]')
    await page.waitForSelector('[data-studio-workspace-handoff="done"]')
    let handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 1)
    assert.equal(handoffCalls[0].mode, 'rewrite')
    assert.equal(handoffCalls[0].pageId, 'xiaohongshu')
    assert.equal(handoffCalls[0].presetId, 'content-creation')
    assert.equal(handoffCalls[0].methodId, 'xiaohongshu')
    assert.deepEqual(handoffCalls[0].items.map((item) => item.id), [remainingId])
    assert.equal(handoffCalls[0].draftText.includes('第一段：'), false)
    assert.ok(handoffCalls[0].draftText.includes('第二段：先说结论'))

    // Full note handoff.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="done"]')
    handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 2)
    assert.equal(handoffCalls[1].mode, 'generate')
    const xhsHandoff = handoffCalls[1]
    assert.ok(xhsHandoff.draftText.includes('笔记标题：工位冷泡茶，我为什么只回购这一盒'))
    assert.ok(xhsHandoff.draftText.includes('第二段：先说结论'))
    assert.ok(xhsHandoff.draftText.includes('话题标签：#冷泡茶'))
    assert.ok(xhsHandoff.draftText.includes('配图建议（仅文字，不生成或上传图片）'))
    assert.ok(xhsHandoff.draftText.includes('不登录平台'))
    assert.equal(await page.locator('[data-studio-origin="execution"]').count(), 0)

    // Save a local version, leave and re-enter (memory restored), verify version summary.
    await page.click('[data-studio-save-version]')
    await page.waitForSelector('[data-studio-version]')
    assert.match(await page.textContent('[data-studio-version]'), /1 段正文 · 1 个标签/)
    await page.evaluate(() => window.__unmount())
    await configure(page, {
      pageId: 'xiaohongshu',
      context: contentContext('sp-browser-xhs'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="xiaohongshu"]')
    assert.equal(await page.inputValue('[data-studio-xhs-title]'), '工位冷泡茶，我为什么只回购这一盒')
    assert.equal(await page.locator('[data-studio-xhs-paragraph]').count(), 1)
    assert.equal(await page.locator('[data-studio-xhs-tag="冷泡茶"]').count(), 1)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('wechat-article disconnected: outline → article, multi-section edits, copy format, permission withdrawal, versions and rewrite', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'wechat-article',
      context: contentContext('sp-browser-wechat'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="wechat-article"]')
    assert.equal(await page.getAttribute('[data-studio-content-page="wechat-article"]', 'data-studio-wechat-stage'), 'outline')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-form-error]')
    assert.match(await page.textContent('[data-studio-form-error]'), /请先填写「文章主题」/)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'topic')

    await page.fill('[data-studio-field="topic"]', '春季新茶长文主题')
    await page.selectOption('[data-studio-material-select]', 'm1')
    await page.waitForSelector('[data-studio-material-chip="m1"]')
    await page.fill('[data-studio-field="material-text"]', '已核对配料表；个人建议单独标注')
    await page.selectOption('[data-studio-field="product-ref"]', 'p1')
    await page.selectOption('[data-studio-field="persona-ref"]', 'a1')
    await page.click('[data-studio-disclosure]')
    await page.fill('[data-studio-param="extra"]', '事实与建议分开，不编造出处')

    // Confirming an empty outline stays in outline stage and shows an error.
    await page.click('[data-studio-wechat-confirm-outline]')
    await page.waitForSelector('[data-studio-wechat-outline-error]')
    assert.match(await page.textContent('[data-studio-wechat-outline-error]'), /至少写一条提纲/)
    assert.equal(await page.getAttribute('[data-studio-content-page="wechat-article"]', 'data-studio-wechat-stage'), 'outline')

    await page.click('[data-studio-wechat-outline-add]')
    await page.click('[data-studio-wechat-outline-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-outline-item]').length === 2)
    const outlineIds = await page.locator('[data-studio-wechat-outline-item]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-wechat-outline-item')))
    await page.fill(`[data-studio-wechat-outline-text="${outlineIds[0]}"]`, '开头场景')
    await page.fill(`[data-studio-wechat-outline-text="${outlineIds[1]}"]`, '产品事实')
    await page.click(`[data-studio-wechat-outline-up="${outlineIds[1]}"]`)
    await page.waitForFunction(
      (first) => document.querySelectorAll('[data-studio-wechat-outline-item]')[0]?.getAttribute('data-studio-wechat-outline-item') === first,
      outlineIds[1],
    )
    await page.click('[data-studio-wechat-confirm-outline]')
    await page.waitForSelector('[data-studio-content-page="wechat-article"][data-studio-wechat-stage="article"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-section]').length === 2)
    const sectionIds = await page.locator('[data-studio-wechat-section]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-wechat-section')))
    assert.equal(await page.inputValue(`[data-studio-wechat-section-heading="${sectionIds[0]}"]`), '产品事实')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[0]}"]`), '')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-heading="${sectionIds[1]}"]`), '开头场景')
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-studio-wechat-title')), true)
    assert.match(await page.textContent('[data-studio-local-notice]'), /小节框架/)

    // Independent edits for title, lead, sections and ending.
    await page.fill('[data-studio-wechat-title]', '冷泡茶的长文')
    await page.fill('[data-studio-wechat-lead]', '导语：下午三点，换一种喝茶方式。')
    await page.fill(`[data-studio-wechat-section-heading="${sectionIds[0]}"]`, '事实：配料与冲泡')
    await page.fill(`[data-studio-wechat-section-body="${sectionIds[0]}"]`, '第一节正文：配料表已核对。')
    await page.fill(`[data-studio-wechat-section-body="${sectionIds[1]}"]`, '第二节正文：办公室场景分享。')
    await page.click('[data-studio-wechat-section-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-section]').length === 3)
    const thirdSectionId = (await page.locator('[data-studio-wechat-section]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-wechat-section'))))[2]
    await page.fill(`[data-studio-wechat-section-heading="${thirdSectionId}"]`, '建议：适合谁')
    await page.fill(`[data-studio-wechat-section-body="${thirdSectionId}"]`, '第三节正文：个人建议，仅供参考。')
    await page.fill('[data-studio-wechat-ending]', '结尾：你更喜欢热泡还是冷泡？')
    assert.equal(await page.locator('[data-studio-wechat-section]').count(), 3)

    // Copy formatted draft text via the real clipboard.
    await page.click('[data-studio-wechat-copy-format]')
    await page.waitForSelector('[data-studio-copy-feedback="ok"]')
    assert.match(await page.textContent('[data-studio-copy-feedback]'), /已复制排版文本/)
    const formattedClipboard = (await readClipboard(page)).replace(/\r\n/g, '\n')
    assert.match(formattedClipboard, /^# 冷泡茶的长文/)
    assert.ok(formattedClipboard.includes('导语：下午三点'))
    assert.ok(formattedClipboard.includes('## 事实：配料与冲泡'))
    assert.ok(formattedClipboard.includes('第一节正文：配料表已核对。'))
    assert.ok(formattedClipboard.includes('## 建议：适合谁'))
    assert.ok(formattedClipboard.includes('结尾：你更喜欢热泡还是冷泡？'))

    // Preview is collapsed by default and does not replace the editor.
    await page.click('[data-studio-wechat-preview-toggle]')
    await page.waitForSelector('[data-studio-wechat-preview]')
    assert.equal(await page.getAttribute('[data-studio-wechat-preview-toggle]', 'aria-expanded'), 'true')
    const previewText = await page.textContent('[data-studio-wechat-preview]')
    assert.ok(previewText.includes('冷泡茶的长文'))
    assert.ok(previewText.includes('第三节正文：个人建议，仅供参考。'))
    assert.match(previewText, /非最终发布样式/)
    await page.click('[data-studio-wechat-preview-toggle]')
    await page.waitForFunction(() => !document.querySelector('[data-studio-wechat-preview]'))

    // Disconnected rewrite handoff for one section only.
    await page.click(`[data-studio-wechat-section-rewrite="${sectionIds[1]}"]`)
    await page.waitForSelector('[data-studio-rewrite-handoff]')
    await page.click('[data-studio-rewrite-handoff-go]')
    await page.waitForSelector('[data-studio-workspace-handoff="done"]')
    let handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 1)
    assert.equal(handoffCalls[0].mode, 'rewrite')
    assert.equal(handoffCalls[0].pageId, 'wechat-article')
    assert.equal(handoffCalls[0].presetId, 'content-creation')
    assert.equal(handoffCalls[0].methodId, 'wechat-article')
    assert.equal(handoffCalls[0].items.length, 1)
    assert.equal(handoffCalls[0].items[0].id, sectionIds[1])
    assert.equal(handoffCalls[0].items[0].text, '第二节正文：办公室场景分享。')
    assert.ok(handoffCalls[0].draftText.includes('小节 2《开头场景》'))
    assert.equal(handoffCalls[0].draftText.includes('第一节正文'), false)

    // Back to outline, edit outline and add one item; reconfirm must not overwrite manual edits.
    await page.click('[data-studio-wechat-back-outline]')
    await page.waitForSelector('[data-studio-content-page="wechat-article"][data-studio-wechat-stage="outline"]')
    await page.fill(`[data-studio-wechat-outline-text="${outlineIds[0]}"]`, '开头场景（提纲改）')
    await page.click('[data-studio-wechat-outline-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-outline-item]').length === 3)
    const extraOutlineId = (await page.locator('[data-studio-wechat-outline-item]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-wechat-outline-item'))))[2]
    await page.fill(`[data-studio-wechat-outline-text="${extraOutlineId}"]`, '补充：保存与冲泡')
    await page.click('[data-studio-wechat-confirm-outline]')
    await page.waitForSelector('[data-studio-content-page="wechat-article"][data-studio-wechat-stage="article"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-section]').length === 4)
    assert.match(await page.textContent('[data-studio-local-notice]'), /1 个正文小节框架/)
    assert.equal(await page.inputValue(`[data-studio-wechat-section-heading="${sectionIds[0]}"]`), '事实：配料与冲泡')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[0]}"]`), '第一节正文：配料表已核对。')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-heading="${sectionIds[1]}"]`), '开头场景')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[1]}"]`), '第二节正文：办公室场景分享。')
    const sectionTitles = await page.locator('[data-studio-wechat-section-heading]').evaluateAll((els) => els.map((el) => el.value))
    assert.deepEqual(sectionTitles.slice(-2), ['建议：适合谁', '补充：保存与冲泡'])

    // Permission withdrawal removes the material chip but preserves article content.
    await page.evaluate(() => window.__setContext({ materials: [] }))
    await page.waitForFunction(() => !document.querySelector('[data-studio-material-chip]'))
    assert.match(await page.textContent('[data-studio-local-notice]'), /不可用|取消引用/)
    assert.equal(await page.inputValue('[data-studio-wechat-title]'), '冷泡茶的长文')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[0]}"]`), '第一节正文：配料表已核对。')

    // Local versions: conflict confirmation, cancel via button and Esc, then restore.
    await page.click('[data-studio-save-version]')
    await page.waitForSelector('[data-studio-version]')
    assert.match(await page.textContent('[data-studio-version]'), /4 个小节/)
    await page.fill('[data-studio-wechat-title]', '版本后的人工修改')
    await page.fill(`[data-studio-wechat-section-body="${sectionIds[0]}"]`, '版本后的人工正文')
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    assert.equal(await page.inputValue('[data-studio-wechat-title]'), '版本后的人工修改')
    await page.click('[data-studio-restore-cancel]')
    assert.equal(await page.locator('[data-studio-restore-confirm]').count(), 0)
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-studio-restore-confirm]'))
    assert.equal(await page.inputValue('[data-studio-wechat-title]'), '版本后的人工修改')
    await page.locator('[data-studio-restore-version]').nth(0).click()
    await page.waitForSelector('[data-studio-restore-confirm]')
    await page.click('[data-studio-restore-accept]')
    await page.waitForFunction(() => document.querySelector('[data-studio-wechat-title]')?.value === '冷泡茶的长文')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[0]}"]`), '第一节正文：配料表已核对。')

    // Full article handoff uses article-stage draft text; memory return keeps stage/content.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="done"]')
    handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 2)
    assert.ok(handoffCalls[1].draftText.includes('当前阶段：正文草稿'))
    assert.ok(handoffCalls[1].draftText.includes('文章标题：冷泡茶的长文'))
    assert.ok(handoffCalls[1].draftText.includes('导语：导语：下午三点'))
    assert.ok(handoffCalls[1].draftText.includes('小节 1《事实：配料与冲泡》'))
    assert.ok(handoffCalls[1].draftText.includes('结尾：你更喜欢热泡还是冷泡？'))
    assert.ok(handoffCalls[1].draftText.includes('不自动群发'))
    await page.evaluate(() => window.__unmount())
    await configure(page, {
      pageId: 'wechat-article',
      context: contentContext('sp-browser-wechat'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="wechat-article"][data-studio-wechat-stage="article"]')
    assert.equal(await page.inputValue('[data-studio-wechat-title]'), '冷泡茶的长文')
    assert.equal(await page.locator('[data-studio-wechat-section]').count(), 4)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('wechat-article connected: outline generation appends execution items, then article generation appends without overwriting', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'wechat-article',
      context: contentContext('sp-browser-wechat-connected'),
      adapter: 'ready',
      submitBehavior: 'manual',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    assert.match(await page.textContent('[data-studio-action="generate"]'), /生成提纲/)
    await page.fill('[data-studio-field="topic"]', 'connected 长文')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    await page.evaluate(() => {
      window.__calls.resolveSubmit({
        status: 'completed',
        receiptId: 'receipt-outline',
        items: [{ text: '提纲甲' }, { text: '提纲乙' }],
      })
    })
    await page.waitForSelector('[data-studio-exec-state="completed"]')
    assert.match(await page.textContent('[data-studio-exec-state="completed"]'), /追加 2 条到草稿/)
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-outline-item]').length === 2)
    assert.equal(await page.locator('[data-studio-origin="execution"]').count(), 2)
    let submits = await page.evaluate(() => window.__calls.submits)
    assert.equal(submits.length, 1)
    assert.equal(submits[0].pageId, 'wechat-article')
    assert.equal(submits[0].presetId, 'content-creation')
    assert.equal(submits[0].methodId, 'wechat-article')
    assert.equal(submits[0].mode, 'generate')
    assert.equal(submits[0].params.stage, 'outline')

    await page.click('[data-studio-wechat-confirm-outline]')
    await page.waitForSelector('[data-studio-content-page="wechat-article"][data-studio-wechat-stage="article"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-section]').length === 2)
    const sectionIds = await page.locator('[data-studio-wechat-section]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-wechat-section')))
    await page.fill(`[data-studio-wechat-section-body="${sectionIds[0]}"]`, '人工正文一')
    await page.fill(`[data-studio-wechat-section-body="${sectionIds[1]}"]`, '人工正文二')
    assert.match(await page.textContent('[data-studio-action="generate"]'), /生成正文/)
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    await page.evaluate(() => {
      window.__calls.resolveSubmit({
        status: 'completed',
        receiptId: 'receipt-article',
        items: [{ text: '执行返回的正文段落' }],
      })
    })
    await page.waitForSelector('[data-studio-exec-state="completed"]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-wechat-section]').length === 3)
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[0]}"]`), '人工正文一')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[1]}"]`), '人工正文二')
    const newSectionId = (await page.locator('[data-studio-wechat-section]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-wechat-section'))))[2]
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${newSectionId}"]`), '执行返回的正文段落')
    assert.equal(await page.locator(`[data-studio-wechat-section="${newSectionId}"]`).getAttribute('data-studio-origin'), 'execution')
    submits = await page.evaluate(() => window.__calls.submits)
    assert.equal(submits.length, 2)
    assert.equal(submits[1].params.stage, 'article')
    assert.equal(await page.locator('[data-studio-action="generate"]').count(), 1)

    // Redoing one section title/body through the authorized adapter only replaces that section body.
    const firstSectionId = sectionIds[0]
    await page.click(`[data-studio-wechat-section-rewrite="${firstSectionId}"]`)
    await page.waitForSelector('[data-studio-rewrite-pending]')
    await page.evaluate(() => {
      window.__calls.resolveSubmit({
        status: 'completed',
        receiptId: 'receipt-rewrite',
        items: [{ text: '重做后的小节正文' }],
      })
    })
    await page.waitForSelector('[data-studio-rewrite-proposal]')
    assert.equal(await page.textContent('[data-studio-rewrite-original]'), '人工正文一')
    assert.equal(await page.textContent('[data-studio-rewrite-suggestion]'), '重做后的小节正文')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${firstSectionId}"]`), '人工正文一')
    await page.click('[data-studio-rewrite-accept]')
    await page.waitForFunction(
      (id) => document.querySelector(`[data-studio-wechat-section-body="${id}"]`)?.value === '重做后的小节正文',
      firstSectionId,
    )
    assert.equal(await page.inputValue(`[data-studio-wechat-section-heading="${firstSectionId}"]`), '提纲甲')
    assert.equal(await page.inputValue(`[data-studio-wechat-section-body="${sectionIds[1]}"]`), '人工正文二')
    const allSubmits = await page.evaluate(() => window.__calls.submits)
    assert.equal(allSubmits.length, 3)
    assert.equal(allSubmits[2].mode, 'rewrite')
    assert.equal(allSubmits[2].pageId, 'wechat-article')
    assert.equal(allSubmits[2].targetItemId, firstSectionId)
    assert.equal(allSubmits[2].targetText, '人工正文一')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('copy disconnected: scenario required, title/body separate copy, scenario switch preserves draft and handoff', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="copy"]')
    assert.equal(await page.inputValue('[data-studio-field="scenario"]'), '')
    assert.match(await page.textContent('[data-studio-connection]'), /未连接 AI 执行/)
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-form-error]')
    assert.match(await page.textContent('[data-studio-form-error]'), /请先填写「主题或产品」/)
    assert.equal(await page.evaluate(() => window.__calls.handoff.length), 0)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'topic')

    await page.fill('[data-studio-field="topic"]', '春季新茶礼盒')
    await page.click('[data-studio-primary]')
    await page.waitForFunction(() => document.querySelector('[data-studio-form-error]')?.textContent?.includes('投放场景'))
    assert.match(await page.textContent('[data-studio-form-error]'), /请先选择「投放场景」/)
    assert.equal(await page.evaluate(() => window.__calls.handoff.length), 0)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-studio-field')), 'scenario')
    await page.selectOption('[data-studio-field="scenario"]', 'general')
    await page.waitForFunction(() => !document.querySelector('[data-studio-form-error]'))

    await page.fill('[data-studio-copy-title]', '下午三点，换一杯冷泡茶')
    await page.click('[data-studio-copy-paragraph-add]')
    await page.click('[data-studio-copy-paragraph-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-copy-paragraph]').length === 2)
    const pIds = await page.locator('[data-studio-copy-paragraph]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-copy-paragraph')))
    await page.fill(`[data-studio-copy-paragraph-text="${pIds[0]}"]`, '第一段正文：不甜不腻。')
    await page.fill(`[data-studio-copy-paragraph-text="${pIds[1]}"]`, '第二段正文：办公室也能泡。')
    await page.click(`[data-studio-copy-paragraph-up="${pIds[1]}"]`)
    await page.waitForFunction(
      (first) => document.querySelectorAll('[data-studio-copy-paragraph]')[0]?.getAttribute('data-studio-copy-paragraph') === first,
      pIds[1],
    )

    // Copy title, body and both separately.
    const normalizeClipboard = (value) => value.replace(/\r\n/g, '\n')
    await page.click('[data-studio-copy-title-btn]')
    await page.waitForSelector('[data-studio-copy-feedback="ok"]')
    assert.equal(await readClipboard(page), '下午三点，换一杯冷泡茶')
    await page.click('[data-studio-copy-body-btn]')
    await page.waitForFunction(() => document.querySelector('[data-studio-copy-feedback]')?.textContent?.includes('已复制正文'))
    assert.equal(normalizeClipboard(await readClipboard(page)), '第二段正文：办公室也能泡。\n\n第一段正文：不甜不腻。')
    await page.click('[data-studio-copy-all-btn]')
    await page.waitForFunction(() => document.querySelector('[data-studio-copy-feedback]')?.textContent?.includes('已复制标题与正文'))
    assert.equal(normalizeClipboard(await readClipboard(page)), '下午三点，换一杯冷泡茶\n\n第二段正文：办公室也能泡。\n\n第一段正文：不甜不腻。')

    // Switching scenario preserves the original draft and does not promise results.
    await page.selectOption('[data-studio-field="scenario"]', 'moments')
    await page.waitForSelector('[data-studio-local-notice]')
    assert.match(await page.textContent('[data-studio-local-notice]'), /原稿保留/)
    assert.match(await page.textContent('[data-studio-local-notice]'), /不会因此改写文案或承诺效果/)
    assert.equal(await page.inputValue('[data-studio-copy-title]'), '下午三点，换一杯冷泡茶')
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${pIds[1]}"]`), '第二段正文：办公室也能泡。')
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${pIds[0]}"]`), '第一段正文：不甜不腻。')

    // Single paragraph rewrite handoff only includes that paragraph.
    await page.click(`[data-studio-copy-paragraph-rewrite="${pIds[1]}"]`)
    await page.waitForSelector('[data-studio-rewrite-handoff]')
    await page.click('[data-studio-rewrite-handoff-go]')
    await page.waitForSelector('[data-studio-workspace-handoff="done"]')
    let handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 1)
    assert.equal(handoffCalls[0].mode, 'rewrite')
    assert.equal(handoffCalls[0].pageId, 'copy')
    assert.equal(handoffCalls[0].presetId, 'content-creation')
    assert.equal(handoffCalls[0].methodId, 'copy')
    assert.deepEqual(handoffCalls[0].items.map((item) => item.id), [pIds[1]])
    assert.equal(handoffCalls[0].draftText.includes('第一段正文'), false)
    assert.ok(handoffCalls[0].draftText.includes('第二段正文：办公室也能泡。'))

    // Full draft handoff uses the current scenario and structured title/body.
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="done"]')
    handoffCalls = await page.evaluate(() => window.__calls.handoff)
    assert.equal(handoffCalls.length, 2)
    const copyHandoff = handoffCalls[1]
    assert.equal(copyHandoff.mode, 'generate')
    assert.ok(copyHandoff.draftText.includes('投放场景：朋友圈'))
    assert.ok(copyHandoff.draftText.includes('标题：下午三点，换一杯冷泡茶'))
    assert.ok(copyHandoff.draftText.includes('第二段正文：办公室也能泡。'))
    assert.ok(copyHandoff.draftText.includes('第一段正文：不甜不腻。'))
    assert.ok(copyHandoff.draftText.includes('通用营销文案草稿'))
    assert.ok(copyHandoff.draftText.includes('不会发布到任何渠道'))
    assert.equal(handoffCalls[1].items.length, 2)
    assert.equal(await page.locator('[data-studio-origin="execution"]').count(), 0)

    // Memory-only return preserves the copy draft.
    await page.evaluate(() => window.__unmount())
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy'),
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-content-page="copy"]')
    assert.equal(await page.inputValue('[data-studio-copy-title]'), '下午三点，换一杯冷泡茶')
    assert.equal(await page.inputValue('[data-studio-field="scenario"]'), 'moments')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('copy connected: duplicate-submit guard, Esc cancel, append on completion and per-paragraph rewrite compare/stale/cancel', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    // 1. Duplicate click guard + Esc cancellation keeps input.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-1'),
      adapter: 'ready',
      submitBehavior: 'pending',
      timeoutMs: 5000,
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '重复提交测试')
    await page.selectOption('[data-studio-field="scenario"]', 'general')
    await page.evaluate(() => {
      const button = document.querySelector('[data-studio-primary]')
      button.click()
      button.click()
      button.click()
    })
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    assert.equal(await page.evaluate(() => window.__calls.submits.length), 1, 'rapid clicks must submit once')
    assert.equal(await page.locator('[data-studio-primary]').isDisabled(), true)
    assert.equal(await page.locator('[data-studio-cancel]').count(), 1)
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-studio-exec-state="cancelled"]')
    assert.match(await page.textContent('[data-studio-exec-state="cancelled"]'), /已取消本次提交/)
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '重复提交测试')
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-studio-primary'))
    assert.equal(await page.evaluate(() => window.__calls.submits[0].pageId), 'copy')
    assert.equal(await page.evaluate(() => window.__calls.submits[0].presetId), 'content-creation')
    assert.equal(await page.evaluate(() => window.__calls.submits[0].methodId), 'copy')
    assert.equal(await page.evaluate(() => window.__calls.submits[0].params.scenario), 'general')

    // 2. Completed execution appends without overwriting a paragraph edited while waiting.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-2'),
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 80,
      resultTexts: ['执行返回文案'],
      receiptId: 'receipt-copy-2',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '结果追加测试')
    await page.selectOption('[data-studio-field="scenario"]', 'ecommerce')
    await page.click('[data-studio-copy-paragraph-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-copy-paragraph]').length === 1)
    const manualId = await page.locator('[data-studio-copy-paragraph]').first().getAttribute('data-studio-copy-paragraph')
    await page.fill(`[data-studio-copy-paragraph-text="${manualId}"]`, '手写不被覆盖')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="submitting"]')
    await page.fill(`[data-studio-copy-paragraph-text="${manualId}"]`, '手写编辑中')
    await page.waitForSelector('[data-studio-exec-state="completed"]')
    assert.match(await page.textContent('[data-studio-exec-state="completed"]'), /追加 1 条到草稿/)
    assert.equal(await page.locator('[data-studio-copy-paragraph]').count(), 2)
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${manualId}"]`), '手写编辑中')
    const executionId = (await page.locator('[data-studio-copy-paragraph]').evaluateAll((els) => els.map((el) => el.getAttribute('data-studio-copy-paragraph'))))[1]
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${executionId}"]`), '执行返回文案')
    assert.equal(await page.locator(`[data-studio-copy-paragraph="${executionId}"]`).getAttribute('data-studio-origin'), 'execution')
    assert.equal(await page.locator(`[data-studio-copy-paragraph="${manualId}"]`).getAttribute('data-studio-origin'), 'manual')

    // 3. Connected rewrite proposal: only accept replaces the selected paragraph.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-3'),
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 25,
      resultTexts: ['更自然的正文'],
      handoff: 'resolve',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '改写对照')
    await page.selectOption('[data-studio-field="scenario"]', 'wechat')
    await page.click('[data-studio-copy-paragraph-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-copy-paragraph]').length === 1)
    const rwId = await page.locator('[data-studio-copy-paragraph]').first().getAttribute('data-studio-copy-paragraph')
    await page.fill(`[data-studio-copy-paragraph-text="${rwId}"]`, '原始正文')
    await page.click(`[data-studio-copy-paragraph-rewrite="${rwId}"]`)
    await page.waitForSelector('[data-studio-rewrite-proposal]')
    assert.equal(await page.textContent('[data-studio-rewrite-original]'), '原始正文')
    assert.equal(await page.textContent('[data-studio-rewrite-suggestion]'), '更自然的正文')
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${rwId}"]`), '原始正文', 'proposal must not auto-replace')
    await page.click('[data-studio-rewrite-accept]')
    await page.waitForFunction((id) => document.querySelector(`[data-studio-copy-paragraph-text="${id}"]`)?.value === '更自然的正文', rwId)
    assert.match(await page.textContent('[data-studio-notice]'), /已用建议替换这一段/)
    const submits = await page.evaluate(() => window.__calls.submits)
    assert.equal(submits.length, 1)
    assert.equal(submits[0].mode, 'rewrite')
    assert.equal(submits[0].pageId, 'copy')
    assert.equal(submits[0].targetItemId, rwId)
    assert.equal(submits[0].targetText, '原始正文')

    // 4. Late rewrite suggestion is ignored when the user edits the paragraph while waiting.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-4'),
      adapter: 'ready',
      submitBehavior: 'completed',
      delayMs: 90,
      resultTexts: ['晚到的建议'],
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '改写过期')
    await page.selectOption('[data-studio-field="scenario"]', 'moments')
    await page.click('[data-studio-copy-paragraph-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-copy-paragraph]').length === 1)
    const staleId = await page.locator('[data-studio-copy-paragraph]').first().getAttribute('data-studio-copy-paragraph')
    await page.fill(`[data-studio-copy-paragraph-text="${staleId}"]`, '等待期间原稿')
    await page.click(`[data-studio-copy-paragraph-rewrite="${staleId}"]`)
    await page.waitForSelector('[data-studio-rewrite-pending]')
    await page.fill(`[data-studio-copy-paragraph-text="${staleId}"]`, '人工改过')
    await page.waitForSelector('[data-studio-rewrite-state="stale"]')
    assert.match(await page.textContent('[data-studio-rewrite-state="stale"]'), /已被修改/)
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${staleId}"]`), '人工改过')
    await page.click('[data-studio-rewrite-dismiss]')
    await page.waitForFunction(() => !document.querySelector('[data-studio-rewrite-state]'))

    // 5. Escape cancels a pending rewrite and keeps the original paragraph.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-5'),
      adapter: 'ready',
      submitBehavior: 'pending',
    })
    await page.waitForSelector('[data-studio-action="generate"]')
    await page.fill('[data-studio-field="topic"]', '改写取消')
    await page.selectOption('[data-studio-field="scenario"]', 'private')
    await page.click('[data-studio-copy-paragraph-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-studio-copy-paragraph]').length === 1)
    const cancelId = await page.locator('[data-studio-copy-paragraph]').first().getAttribute('data-studio-copy-paragraph')
    await page.fill(`[data-studio-copy-paragraph-text="${cancelId}"]`, '待改写正文')
    await page.click(`[data-studio-copy-paragraph-rewrite="${cancelId}"]`)
    await page.waitForSelector('[data-studio-rewrite-pending]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[data-studio-rewrite-pending]'))
    assert.match(await page.textContent('[data-studio-exec-state="cancelled"]'), /已取消改写提交/)
    assert.equal(await page.inputValue(`[data-studio-copy-paragraph-text="${cancelId}"]`), '待改写正文')
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('copy connected error states: failure, accepted, timeout and handoff errors stay honest and keep input', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const waitFreshCopy = async () => {
      await page.waitForSelector('[data-studio-content-page="copy"]')
      await page.waitForFunction(() => document.querySelector('[data-studio-field="topic"]')?.value === '')
    }

    // Failed submission keeps input and fabricates no paragraph.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-err-1'),
      adapter: 'ready',
      submitBehavior: 'failed',
    })
    await waitFreshCopy()
    await page.fill('[data-studio-field="topic"]', '失败保留输入')
    await page.selectOption('[data-studio-field="scenario"]', 'general')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="failed"]')
    assert.match(await page.textContent('[data-studio-exec-state="failed"]'), /执行失败：browser failure/)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '失败保留输入')
    assert.equal(await page.locator('[data-studio-copy-paragraph]').count(), 0)

    // Accepted without content stays accepted; no fake progress/content appears.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-err-2'),
      adapter: 'ready',
      submitBehavior: 'accepted',
    })
    await waitFreshCopy()
    await page.fill('[data-studio-field="topic"]', '仅受理测试')
    await page.selectOption('[data-studio-field="scenario"]', 'wechat')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="accepted"]')
    assert.match(await page.textContent('[data-studio-exec-state="accepted"]'), /不会显示虚构进度/)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '仅受理测试')
    assert.equal(await page.locator('[data-studio-copy-paragraph]').count(), 0)

    // Timeout aborts the adapter and keeps the draft input.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-err-3'),
      adapter: 'ready',
      submitBehavior: 'pending',
      timeoutMs: 80,
    })
    await waitFreshCopy()
    await page.fill('[data-studio-field="topic"]', '超时测试')
    await page.selectOption('[data-studio-field="scenario"]', 'moments')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-exec-state="timeout"]')
    assert.match(await page.textContent('[data-studio-exec-state="timeout"]'), /执行超时/)
    assert.equal(await page.evaluate(() => window.__calls.aborted >= 1), true)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '超时测试')
    assert.equal(await page.locator('[data-studio-copy-paragraph]').count(), 0)

    // Missing host callback and host rejection are reported honestly.
    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-err-4'),
      handoff: 'missing',
    })
    await waitFreshCopy()
    await page.fill('[data-studio-field="topic"]', '缺少回调测试')
    await page.selectOption('[data-studio-field="scenario"]', 'general')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="error"]')
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /宿主未提供「带到 AI 对话」入口/)
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /草稿已保留/)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '缺少回调测试')

    await configure(page, {
      pageId: 'copy',
      context: contentContext('sp-browser-copy-err-5'),
      handoff: 'reject',
    })
    await waitFreshCopy()
    await page.fill('[data-studio-field="topic"]', '宿主拒绝测试')
    await page.selectOption('[data-studio-field="scenario"]', 'general')
    await page.click('[data-studio-primary]')
    await page.waitForSelector('[data-studio-handoff-state="error"]')
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /交给宿主失败：host said no/)
    assert.match(await page.textContent('[data-studio-handoff-state="error"]'), /草稿已保留/)
    assert.equal(await page.inputValue('[data-studio-field="topic"]'), '宿主拒绝测试')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('narrow 390px, dark theme and reduced-motion checks hold across all five content pages', async (t) => {
  const session = await openPage(t, { width: 390, height: 844 })
  if (!session) return
  const { context, page, errors } = session
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const pages = [
      ['video-script', 'video-script'],
      ['live-script', 'live-script'],
      ['xiaohongshu', 'xiaohongshu'],
      ['wechat-article', 'wechat-article'],
      ['copy', 'copy'],
    ]
    for (const [pageId] of pages) {
      await configure(page, {
        pageId,
        context: contentContext(`sp-browser-layout-${pageId}`),
        handoff: 'resolve',
      })
      await page.waitForSelector(`[data-studio-content-page="${pageId}"]`)
      // Add a little representative content to exercise wrapping.
      await page.fill('[data-studio-field="topic"]', '这是一个用于 390px 窄屏与长文本换行检查的较长主题文字，确保卡片不会横向溢出')
      if (pageId === 'video-script') {
        await page.click('[data-studio-shot-add]')
        await page.fill('[data-studio-shot-spoken]', '口播长文本'.repeat(30))
      }
      if (pageId === 'live-script') {
        await page.fill('[data-studio-live-product-input]', '很长的商品名称用于窄屏换行检查')
        await page.click('[data-studio-live-product-add]')
        await page.click('[data-studio-live-segment-add]')
      }
      if (pageId === 'xiaohongshu') {
        await page.click('[data-studio-xhs-paragraph-add]')
        await page.fill('[data-studio-xhs-paragraph-text]', '长正文'.repeat(80))
      }
      if (pageId === 'wechat-article') {
        await page.click('[data-studio-wechat-outline-add]')
        await page.fill('[data-studio-wechat-outline-text]', '提纲长文本'.repeat(20))
      }
      if (pageId === 'copy') {
        await page.click('[data-studio-copy-paragraph-add]')
        await page.fill('[data-studio-copy-paragraph-text]', '正文长文本'.repeat(60))
      }
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        bodyScrollWidth: document.body.scrollWidth,
      }))
      assert.ok(
        overflow.scrollWidth <= overflow.innerWidth + 1,
        `${pageId} 390px page must not overflow horizontally: ${JSON.stringify(overflow)}`,
      )
      assert.ok(overflow.bodyScrollWidth <= overflow.innerWidth + 1, `${pageId} 390px body must not overflow`)

      const motion = await page.evaluate(() => {
        const root = document.querySelector('.no996-studio')
        const button = root?.querySelector('button')
        const style = button ? getComputedStyle(button) : null
        return {
          transitionDuration: style?.transitionDuration ?? '',
          animationDuration: style?.animationDuration ?? '',
        }
      })
      assert.ok(
        ['0.01ms', '0s', '1e-05s'].includes(motion.transitionDuration),
        `${pageId} respects reduced motion: ${motion.transitionDuration}`,
      )

      // Light/dark token switch is driven by the shared theme attribute.
      const lightCard = await page.evaluate(() => getComputedStyle(document.querySelector('.no996-studio')).getPropertyValue('--st-card').trim())
      await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
      const darkCard = await page.evaluate(() => getComputedStyle(document.querySelector('.no996-studio')).getPropertyValue('--st-card').trim())
      assert.notEqual(lightCard, darkCard, `${pageId} dark theme token must change`)
      assert.ok(darkCard.length > 0)
      await page.evaluate(() => document.body.removeAttribute('data-ds-dark-theme'))
      await page.evaluate(() => window.__unmount())
      await page.waitForFunction(() => !document.querySelector('[data-studio-content-page]'))
    }
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
