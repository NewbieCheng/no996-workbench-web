/**
 * B2 visual studio refactor contract.
 *
 * Locks the moved page config, pure draft/result model and the controlled
 * ReferenceListEditor / OutputPane / VisualShell components before and after
 * the split out of visual-studios.tsx. The browser section mounts the shared
 * components directly with synthetic data; no DSH process, model, real
 * network, upload or storage is involved.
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
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const VISUAL_DIR = `${RESTORED_DIR}/visual`
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

async function loadRepoModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const loadModule = (relative) => loadRepoModule(`${VISUAL_DIR}/${relative}`)
const config = await loadModule('config.ts')
const model = await loadModule('model.ts')
const visualStates = await loadRepoModule('plugins/workbench-brand/src/client/studios/pages/visual-model.ts')
const referenceEditor = await loadModule('ReferenceListEditor.tsx')
const outputPane = await loadModule('OutputPane.tsx')
const shell = await loadModule('shell.tsx')

const CONTEXT = {
  spaceId: 'space-visual',
  projectId: 'proj-visual',
  products: [{ id: 'p1', label: '通勤保温杯', version: 'v2' }],
  materials: [
    { id: 'm1', label: '参考海报', version: 'v1' },
    { id: 'm2', label: '品牌标志' },
  ],
}

const PRODUCT_IMAGES = {
  productRefId: 'p1',
  productText: ' 补充说明 ',
  composition: 'hero',
  keepFeatures: ' 保留杯盖 ',
  references: [
    { id: 'r1', kind: 'note', label: ' 参考说明 ' },
    { id: 'r2', kind: 'material', materialId: 'm1' },
    { id: 'r3', kind: 'material', materialId: 'missing' },
  ],
  params: { ratio: 'portrait-3-4', style: 'studio', extra: ' 柔和侧光 ' },
  aiPlan: '  棚拍文字方案  ',
}

const POSTERS = {
  templateId: 'split',
  topic: ' 秋冬上新 ',
  productRefId: 'p1',
  productText: '',
  brandRefId: 'm2',
  params: {
    ratio: 'square',
    visual: 'typography',
    hierarchy: 'balanced',
    subtitle: ' 副标 ',
    badge: ' 角标 ',
    extra: ' 暖色 ',
  },
  aiPlan: ' 海报方案 ',
}

const REMAKE = {
  references: [{ id: 'r1', kind: 'material', materialId: 'm1' }],
  productImageRefId: 'm2',
  replaceText: ' 替换主标题 ',
  keepText: ' 保留构图 ',
  params: { ratio: 'landscape', scope: 'copy', tone: 'brand', extra: ' 干净 ' },
  aiPlan: ' 复刻方案 ',
}

const DETAIL = {
  productRefId: 'p1',
  productText: '',
  structureId: 'compact',
  screens: [
    { id: 's1', role: 'hero', title: ' 首屏 ', copy: '展示产品', needsImage: true },
    { id: 's2', role: 'spec', title: '', copy: '', needsImage: false },
  ],
  params: { tone: 'warm', extra: ' 简洁 ' },
  aiPlan: ' 详情方案 ',
}

const CANDIDATES = [
  { key: 'keepFeatures', label: '必须保留的特征（可编辑）', value: ' LOGO不变 ', maxLength: 200, multiline: true, hint: '留空则保持原内容不变' },
  { key: 'extra', label: '补充要求（可编辑）', value: ' 暖光 ', maxLength: 200, multiline: false, hint: '留空则保持原内容不变' },
  { key: 'aiPlan', label: '文字方案（可编辑）', value: ' 新方案 ', maxLength: 4000, multiline: true, hint: '留空则保持原内容不变' },
]

/* ------------------------------- config -------------------------------- */

test('config exports stable view options, idle run states and plan cap', () => {
  assert.deepEqual(config.VIEW_OPTIONS, [
    { value: 'work', label: '创作' },
    { value: 'history', label: '历史' },
  ])
  assert.equal(config.MAX_PLAN, 4000)
  assert.deepEqual(config.IDLE_REWRITE, {
    phase: 'idle',
    targetKey: '',
    targetLabel: '',
    message: '',
    receiptId: '',
    sessionId: '',
  })
  assert.deepEqual(config.IDLE_RESULT, {
    phase: 'idle',
    message: '',
    receiptId: '',
    sessionId: '',
    candidates: [],
    adopted: false,
    lastMode: null,
  })
  assert.equal(Object.isFrozen(config.IDLE_REWRITE), true)
  assert.equal(Object.isFrozen(config.IDLE_RESULT), true)
  assert.equal(Object.keys(config).sort().join(','), 'IDLE_RESULT,IDLE_REWRITE,MAX_PLAN,VIEW_OPTIONS')
})

/* --------------------------- normalization ----------------------------- */

test('withPlan trims and caps aiPlan without mutating raw drafts', () => {
  const base = { value: 'base' }
  assert.deepEqual(model.withPlan(base, null), base)
  assert.deepEqual(model.withPlan(base, []), base)
  assert.deepEqual(model.withPlan(base, { aiPlan: '   ' }), base)
  assert.deepEqual(model.withPlan(base, { aiPlan: 42 }), base)
  assert.equal('aiPlan' in model.withPlan(base, { aiPlan: '   ' }), false)
  const raw = { aiPlan: '  分镜计划  ' }
  const planned = model.withPlan(base, raw)
  assert.equal(planned.aiPlan, '分镜计划')
  assert.equal(raw.aiPlan, '  分镜计划  ')
  assert.ok(!Object.is(planned, base))
  const long = model.withPlan(base, { aiPlan: ` ${'长'.repeat(config.MAX_PLAN + 30)} ` })
  assert.equal(long.aiPlan.length, config.MAX_PLAN)
  assert.equal(long.aiPlan.startsWith('长'), true)
})

test('draft normalizers keep sanitized fields, clamp aiPlan and never share mutable defaults', () => {
  const emptyProductImages = model.normalizeProductImagesDraft(null, CONTEXT)
  assert.equal('aiPlan' in emptyProductImages, false)
  assert.deepEqual(model.normalizeProductImagesDraft(null), model.normalizeProductImagesDraft(null))
  assert.notEqual(
    model.normalizeProductImagesDraft(null).references,
    model.normalizeProductImagesDraft(null).references,
    'two fresh drafts must not share a references array',
  )

  const productImages = model.normalizeProductImagesDraft(PRODUCT_IMAGES, CONTEXT)
  assert.deepEqual(productImages.references, [
    { id: 'r1', kind: 'note', label: '参考说明' },
    { id: 'r2', kind: 'material', materialId: 'm1', label: '参考海报', version: 'v1' },
  ])
  assert.equal(productImages.productText, ' 补充说明 ')
  assert.equal(productImages.keepFeatures, ' 保留杯盖 ')
  assert.equal(productImages.aiPlan, '棚拍文字方案')
  assert.equal(model.normalizeProductImagesDraft({ ...PRODUCT_IMAGES, aiPlan: ` ${'x'.repeat(4500)}` }).aiPlan.length, config.MAX_PLAN)

  const posters = model.normalizePostersDraft(POSTERS, CONTEXT)
  assert.equal(posters.templateId, 'split')
  assert.equal(posters.topic, ' 秋冬上新 ')
  assert.equal(posters.brandRefId, 'm2')
  assert.equal(posters.params.subtitle, ' 副标 ')
  assert.equal(posters.aiPlan, '海报方案')

  const remake = model.normalizePosterRemakeDraft(REMAKE, CONTEXT)
  assert.deepEqual(remake.references, [{ id: 'r1', kind: 'material', materialId: 'm1', label: '参考海报', version: 'v1' }])
  assert.equal(remake.productImageRefId, 'm2')
  assert.equal(remake.replaceText, ' 替换主标题 ')
  assert.equal(remake.params.scope, 'copy')
  assert.equal(remake.aiPlan, '复刻方案')

  const detail = model.normalizeDetailDraft(DETAIL, CONTEXT)
  assert.equal(detail.structureId, 'compact')
  assert.equal(detail.screens.length, 2)
  assert.deepEqual(detail.screens[0], {
    id: 's1',
    role: 'hero',
    title: ' 首屏 ',
    copy: '展示产品',
    needsImage: true,
  })
  assert.equal(detail.params.tone, 'warm')
  assert.equal(detail.aiPlan, '详情方案')
  assert.equal(
    model.normalizePostersDraft({ ...POSTERS, templateId: '不存在', params: { ...POSTERS.params, ratio: '不存在' } }, CONTEXT).params.ratio,
    'portrait',
  )
})

/* ------------------------------ receipts ------------------------------- */

test('fieldValues requires complete verified receipts and rejects blanks or overlong items', () => {
  const valid = {
    status: 'completed',
    receiptId: 'r1',
    sessionId: 's1',
    seq: 3,
    items: [{ text: '第一项' }, { text: '第二项' }],
  }
  assert.deepEqual(model.fieldValues(valid, [5, 5]), ['第一项', '第二项'])

  for (const patch of [
    { sessionId: '' },
    { receiptId: '' },
    { seq: 0 },
    { itemsTruncated: true },
    { items: [{ text: '第一项' }] },
    { items: undefined },
  ]) {
    assert.throws(() => model.fieldValues({ ...valid, ...patch }, [5, 5]), /缺少完整的文字方案回执，原稿未改变。/)
  }
  assert.throws(() => model.fieldValues({ ...valid, items: [{ text: '   ' }, { text: '第二项' }] }, [5, 5]), /文字方案不完整或过长，原稿未改变。/)
  assert.throws(() => model.fieldValues({ ...valid, items: [{ text: '第一项' }, { text: '超过长度' }] }, [5, 3]), /文字方案不完整或过长，原稿未改变。/)
})

test('error copy and candidate labels stay compatible', () => {
  assert.equal(model.visualErrorText(undefined), '')
  assert.equal(model.visualErrorText(''), '')
  assert.equal(
    model.visualErrorText('请选择产品或填写产品名称，再带到 AI 对话。'),
    '请选择产品或填写产品名称，再生成或仅带到 AI 对话。',
  )
  assert.equal(model.visualErrorText('请稍后再单独带到对话。'), '请稍后再生成。')
  assert.equal(model.candidateDisplayLabel('必须保留的特征（可编辑）'), '必须保留的特征')
  assert.equal(model.candidateDisplayLabel(' 第 1 屏标题（可编辑） '), '第 1 屏标题')
  assert.equal(model.candidateDisplayLabel(undefined), '')
  assert.equal(model.candidateDisplayLabel('   无后缀   '), '无后缀')
})

/* ------------------------------ describe ------------------------------- */

test('describe builders keep titles, summaries, goals, params and text-only draft honesty', () => {
  const pi = model.describeProductImages(model.normalizeProductImagesDraft(PRODUCT_IMAGES, CONTEXT), CONTEXT)
  assert.equal(pi.title, '补充说明')
  assert.equal(pi.summary, '3:4 竖图 · 棚拍光影 · 补充说明')
  assert.equal(pi.goal, 'hero')
  assert.equal(pi.goalLabel, '整体主图（产品全貌）')
  assert.equal(pi.product?.id, 'p1')
  assert.deepEqual(pi.materials.map((item) => item.id), ['m1'])
  assert.equal(pi.form.topic, '整体主图（产品全貌）；保留：保留杯盖')
  assert.equal(pi.form.productText, '补充说明')
  assert.equal(pi.params.subject, '通勤保温杯（v2）（补充：补充说明）')
  assert.equal(pi.params.compositionLabel, '整体主图（产品全貌）')
  assert.equal(pi.params.keepFeatures, '保留杯盖')
  assert.equal(
    pi.params.references,
    '1. 参考说明（本地手写/文件名记录，未上传）；2. 参考海报（v1）（素材引用 ID：m1）',
  )
  assert.equal(pi.params.ratioLabel, '3:4 竖图')
  assert.equal(pi.params.styleLabel, '棚拍光影')
  assert.equal(pi.params.extra, '柔和侧光')
  assert.match(pi.draftText, /^【产品细节图 · 需求草稿】/)
  assert.match(pi.draftText, /已采用的文字方案：\n棚拍文字方案/)
  assert.match(pi.draftText, /真实出图与附件以官方工具回执为准/)
  assert.equal(JSON.stringify(pi).includes('data:image'), false)

  const posters = model.describePosters(model.normalizePostersDraft(POSTERS, CONTEXT), CONTEXT)
  assert.equal(posters.title, '秋冬上新')
  assert.equal(posters.summary, '上下分栏 · 副标')
  assert.equal(posters.goal, 'split')
  assert.equal(posters.goalLabel, '上下分栏')
  assert.equal(posters.form.topic, '秋冬上新')
  assert.equal(posters.params.templateLabel, '上下分栏（上半标题与卖点，下半主视觉与产品。）')
  assert.equal(posters.params.brandLabel, '品牌标志')
  assert.equal(posters.params.visualLabel, '大标题主导')
  assert.equal(posters.params.hierarchyLabel, '文案与产品均衡')
  assert.equal(posters.params.subtitle, '副标')
  assert.equal(posters.params.badge, '角标')
  assert.match(posters.draftText, /^【模板海报 · 需求草稿】/)
  assert.match(posters.draftText, /模板版式：上下分栏/)
  assert.match(posters.draftText, /已采用的文字方案：\n海报方案/)

  const remake = model.describePosterRemake(model.normalizePosterRemakeDraft(REMAKE, CONTEXT), CONTEXT)
  assert.equal(remake.title, '替换主标题')
  assert.equal(remake.summary, '保留构图')
  assert.equal(remake.goal, 'copy')
  assert.equal(remake.goalLabel, '只替换文案区域')
  assert.equal(remake.product, null)
  assert.deepEqual(remake.materials.map((item) => item.id), ['m1', 'm2'])
  assert.equal(remake.form.topic, '替换主标题')
  assert.equal(remake.params.productImageRef, 'm2')
  assert.equal(remake.params.productImageLabel, '品牌标志')
  assert.equal(remake.params.scopeLabel, '只替换文案区域')
  assert.equal(remake.params.ratioLabel, '沿用 16:9 横版')
  assert.equal(remake.params.toneLabel, '换成品牌色调')
  assert.match(remake.draftText, /^【海报复刻 · 需求草稿】/)
  assert.match(remake.draftText, /参考图外发需在官方对话中由你授权确认/)

  const detail = model.describeDetail(model.normalizeDetailDraft(DETAIL, CONTEXT), CONTEXT)
  assert.equal(detail.title, '精简两段结构草稿')
  assert.equal(detail.summary, '精简两段结构 · 2 屏')
  assert.equal(detail.goal, 'compact')
  assert.equal(detail.goalLabel, '精简两段结构')
  assert.equal(detail.form.topic, '详情页结构：精简两段结构（2 屏）')
  assert.equal(detail.params.structureLabel, '精简两段结构')
  assert.equal(detail.params.toneLabel, '温和亲切')
  assert.equal(detail.params.screenCount, '2')
  assert.match(detail.params.screens, /第 1 屏（首屏主视觉）标题：首屏；文案：展示产品；需要配图/)
  assert.match(detail.params.screens, /第 2 屏（规格参数）标题：未填写；文案：未填写；不需要配图/)
  assert.deepEqual(detail.materials, [])
  assert.match(detail.draftText, /^【电商详情页 · 需求草稿】/)
  assert.match(detail.draftText, /文字方案不代表整屏完成；真实出图与附件以官方工具回执为准/)

  assert.equal(model.describeDetail({ ...model.normalizeDetailDraft(DETAIL, CONTEXT), productText: '   ' }, CONTEXT).title, '精简两段结构草稿')
  assert.equal(model.describePosters({ ...model.normalizePostersDraft(POSTERS, CONTEXT), topic: '   ' }, CONTEXT).title, '模板海报草稿')
})

/* ------------------------- inputs and handoff -------------------------- */

test('execution, rewrite and handoff builders keep one shared text-only payload', () => {
  const piMeta = model.describeProductImages(model.normalizeProductImagesDraft(PRODUCT_IMAGES, CONTEXT), CONTEXT)
  const input = model.buildVisualExecutionInput('product-images', piMeta, CONTEXT)
  assert.equal(input.pageId, 'product-images')
  assert.equal(input.actionId, 'product-images:plan')
  assert.equal(input.methodId, 'product-images')
  assert.equal(input.mode, 'generate')
  assert.equal(input.goal, 'hero')
  assert.equal(input.goalLabel, '整体主图（产品全貌）')
  assert.equal(input.platform, '')
  assert.deepEqual(input.product, { id: 'p1', label: '通勤保温杯', version: 'v2' })
  assert.equal(input.persona, null)
  assert.deepEqual(input.materials.map((item) => item.id), ['m1'])
  assert.equal(input.projectId, 'proj-visual')
  assert.equal(input.spaceId, 'space-visual')
  assert.deepEqual(input.form, piMeta.form)
  assert.deepEqual(input.params, piMeta.params)

  const detailMeta = model.describeDetail(model.normalizeDetailDraft(DETAIL, CONTEXT), CONTEXT)
  const detailInput = model.buildVisualExecutionInput('detail-page', detailMeta, CONTEXT)
  assert.equal('materials' in detailInput, false, 'empty materials stay omitted')
  assert.equal('attachments' in detailInput, false)
  assert.equal('items' in detailInput, false)

  const rewrite = model.buildVisualRewriteInput(
    'detail-page',
    detailMeta,
    CONTEXT,
    { key: 'screen:0:title', label: '第 1 屏标题' },
    '旧标题',
  )
  assert.equal(rewrite.actionId, 'detail-page:rewrite')
  assert.equal(rewrite.mode, 'rewrite')
  assert.equal(rewrite.methodId, 'detail-page')
  assert.equal(rewrite.targetItemId, 'screen:0:title')
  assert.equal(rewrite.targetText, '旧标题')
  assert.deepEqual(rewrite.form, detailMeta.form)
  assert.equal(rewrite.product?.id, 'p1')
  assert.equal(rewrite.projectId, 'proj-visual')
  assert.equal(rewrite.spaceId, 'space-visual')
  assert.equal('attachments' in rewrite, false)

  const postersMeta = model.describePosters(model.normalizePostersDraft(POSTERS, CONTEXT), CONTEXT)
  const handoff = model.buildVisualStudioHandoff('posters', postersMeta, CONTEXT, 'space-visual::proj-visual', 3)
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'posters')
  assert.equal(handoff.presetId, 'visual-design')
  assert.equal(handoff.methodId, 'posters')
  assert.equal(handoff.methodLabel, '模板海报')
  assert.equal(handoff.mode, 'generate')
  assert.equal(handoff.title, '模板海报 · 需求草稿')
  assert.equal(handoff.draftId, 'studio:space-visual::proj-visual')
  assert.equal(handoff.version, 3)
  assert.equal(handoff.projectId, 'proj-visual')
  assert.equal(handoff.spaceId, 'space-visual')
  assert.deepEqual(handoff.selectedItemIds, ['visual-draft'])
  assert.equal(handoff.targetItemId, null)
  assert.deepEqual(handoff.items, [{ id: 'visual-draft', text: postersMeta.draftText }])
  assert.equal(handoff.draftText, postersMeta.draftText)
  assert.deepEqual(handoff.form, postersMeta.form)
  assert.equal('attachments' in handoff, false)
})

/* ----------------------- candidates and adoption ----------------------- */

test('candidateValue trims and missing or blank candidates stay unchanged for every page', () => {
  assert.equal(model.candidateValue(CANDIDATES, 'extra'), '暖光')
  assert.equal(model.candidateValue(CANDIDATES, 'missing'), '')
  assert.equal(model.candidateValue([{ key: 'x', value: '   ' }], 'x'), '')

  const pi = model.normalizeProductImagesDraft(PRODUCT_IMAGES, CONTEXT)
  const nextPi = model.applyProductImagesCandidates(pi, CANDIDATES)
  assert.deepEqual(nextPi, {
    ...pi,
    keepFeatures: 'LOGO不变',
    params: { ...pi.params, extra: '暖光' },
    aiPlan: '新方案',
  })
  assert.equal(pi.keepFeatures, ' 保留杯盖 ', 'previous draft must not be mutated')
  assert.equal(nextPi.productRefId, pi.productRefId)
  assert.deepEqual(nextPi.references, pi.references)
  assert.deepEqual(model.applyProductImagesCandidates(pi, []), pi)

  const posters = model.normalizePostersDraft(POSTERS, CONTEXT)
  const posterFields = [
    { key: 'topic', value: ' 新主题 ' },
    { key: 'subtitle', value: ' 新副标 ' },
    { key: 'badge', value: ' 新角标 ' },
    { key: 'aiPlan', value: ' 新海报方案 ' },
  ]
  assert.deepEqual(model.applyPostersCandidates(posters, posterFields), {
    ...posters,
    topic: '新主题',
    params: { ...posters.params, subtitle: '新副标', badge: '新角标' },
    aiPlan: '新海报方案',
  })
  assert.equal(model.applyPostersCandidates(posters, [{ key: 'topic', value: '   ' }]).topic, posters.topic)

  const remake = model.normalizePosterRemakeDraft(REMAKE, CONTEXT)
  assert.deepEqual(model.applyPosterRemakeCandidates(remake, [
    { key: 'replaceText', value: ' 新替换 ' },
    { key: 'keepText', value: ' 新保留 ' },
    { key: 'extra', value: ' 新补充 ' },
    { key: 'aiPlan', value: ' 新方案 ' },
  ]), {
    ...remake,
    replaceText: '新替换',
    keepText: '新保留',
    params: { ...remake.params, extra: '新补充' },
    aiPlan: '新方案',
  })
  assert.equal(
    model.applyPosterRemakeCandidates(remake, [{ key: 'replaceText', value: '   ' }]).replaceText,
    remake.replaceText,
  )

  const detail = model.normalizeDetailDraft(DETAIL, CONTEXT)
  const nextDetail = model.applyDetailCandidates(detail, [
    { key: 'screen:0:title', value: ' 新首屏 ' },
    { key: 'screen:1:copy', value: ' 新卖点 ' },
    { key: 'aiPlan', value: ' 新详情方案 ' },
  ])
  assert.deepEqual(nextDetail, {
    ...detail,
    screens: [
      { ...detail.screens[0], title: '新首屏' },
      { ...detail.screens[1], copy: '新卖点' },
    ],
    aiPlan: '新详情方案',
  })
  assert.deepEqual(model.applyDetailCandidates(detail, [{ key: 'aiPlan', value: '仅方案' }]), {
    ...detail,
    aiPlan: '仅方案',
  })
  assert.equal(
    model.applyDetailCandidates(detail, [{ key: 'screen:0:title', value: 'x'.repeat(60) }]).screens[0].title.length,
    40,
  )
  const untouchedScreens = model.applyDetailCandidates(detail, [{ key: 'screen:5:title', value: '不存在的分屏' }])
  assert.equal(untouchedScreens.screens.length, 2, 'candidates never add or remove screens')
  assert.deepEqual(untouchedScreens.screens.map((screen) => screen.id), ['s1', 's2'])
  assert.deepEqual(untouchedScreens.screens[0], detail.screens[0])
})

test('candidate adoption clamps every field and reference text prefers an adopted plan', () => {
  const long = (label) => [{ key: label, value: ` ${'字'.repeat(5000)} ` }]
  const pi = model.applyProductImagesCandidates(model.normalizeProductImagesDraft(PRODUCT_IMAGES, CONTEXT), [
    { key: 'keepFeatures', value: ` ${'字'.repeat(500)} ` },
    { key: 'extra', value: ` ${'字'.repeat(500)} ` },
    { key: 'aiPlan', value: ` ${'字'.repeat(5000)} ` },
  ])
  assert.equal(pi.keepFeatures.length, 200)
  assert.equal(pi.params.extra.length, 200)
  assert.equal(pi.aiPlan.length, config.MAX_PLAN)

  const posters = model.applyPostersCandidates(model.normalizePostersDraft(POSTERS, CONTEXT), [
    { key: 'topic', value: ` ${'字'.repeat(100)} ` },
    { key: 'subtitle', value: ` ${'字'.repeat(100)} ` },
    { key: 'badge', value: ` ${'字'.repeat(100)} ` },
    { key: 'aiPlan', value: ` ${'字'.repeat(5000)} ` },
  ])
  assert.equal(posters.topic.length, 40)
  assert.equal(posters.params.subtitle.length, 60)
  assert.equal(posters.params.badge.length, 12)
  assert.equal(posters.aiPlan.length, config.MAX_PLAN)

  const remake = model.applyPosterRemakeCandidates(model.normalizePosterRemakeDraft(REMAKE, CONTEXT), [
    { key: 'replaceText', value: ` ${'字'.repeat(600)} ` },
    { key: 'keepText', value: ` ${'字'.repeat(600)} ` },
    { key: 'extra', value: ` ${'字'.repeat(500)} ` },
    { key: 'aiPlan', value: ` ${'字'.repeat(5000)} ` },
  ])
  assert.equal(remake.replaceText.length, 400)
  assert.equal(remake.keepText.length, 400)
  assert.equal(remake.params.extra.length, 200)
  assert.equal(remake.aiPlan.length, config.MAX_PLAN)

  const detail = model.applyDetailCandidates(model.normalizeDetailDraft(DETAIL, CONTEXT), [
    { key: 'screen:0:title', value: ` ${'字'.repeat(100)} ` },
    { key: 'screen:0:copy', value: ` ${'字'.repeat(500)} ` },
    { key: 'aiPlan', value: ` ${'字'.repeat(5000)} ` },
  ])
  assert.equal(detail.screens[0].title.length, 40)
  assert.equal(detail.screens[0].copy.length, 400)
  assert.equal(detail.aiPlan.length, config.MAX_PLAN)

  assert.equal(model.productImagesReferenceText({ ...model.normalizeProductImagesDraft(PRODUCT_IMAGES, CONTEXT), aiPlan: ' 已采用方案 ' }), '已采用方案')
  assert.equal(model.productImagesReferenceText({ ...model.normalizeProductImagesDraft({}, CONTEXT), productText: '杯子', keepFeatures: 'LOGO', params: { ratio: 'square', style: 'clean', extra: '暖光' } }), '产品：杯子\n必须保留的特征：LOGO\n补充要求：暖光')
  assert.equal(model.postersReferenceText({ ...model.normalizePostersDraft(POSTERS, CONTEXT), aiPlan: undefined }), '主标题：秋冬上新\n副标题：副标\n角标：角标')
  assert.equal(model.posterRemakeReferenceText({ ...model.normalizePosterRemakeDraft(REMAKE, CONTEXT), aiPlan: undefined }), '要替换的内容：替换主标题\n要保留的元素：保留构图\n补充要求：干净')
  assert.equal(model.detailReferenceText({ ...model.normalizeDetailDraft(DETAIL, CONTEXT), aiPlan: undefined }), '第 1 屏：首屏\n展示产品')
})

test('summary suffixes preserve local rewrite provenance and trimming', () => {
  assert.equal(model.appendSummarySuffix(' 摘要 ', ' 局部改写：补充要求 '), '摘要 · 局部改写：补充要求')
  assert.equal(model.appendSummarySuffix('摘要'), '摘要')
  assert.equal(model.appendSummarySuffix('   ', '仅后缀'), '仅后缀')
  assert.equal(model.appendSummarySuffix('摘要', '   '), '摘要')
  assert.equal(model.adoptSummarySuffix({ ...config.IDLE_RESULT, lastMode: 'generate' }), undefined)
  assert.equal(model.adoptSummarySuffix({ ...config.IDLE_RESULT, lastMode: 'rewrite', rewriteTargetLabel: '补充要求（可编辑）' }), '局部改写：补充要求')
  assert.equal(model.adoptSummarySuffix({ ...config.IDLE_RESULT, lastMode: 'rewrite' }), '局部改写')
  assert.equal(model.adoptSummarySuffix({ ...config.IDLE_RESULT, lastMode: 'rewrite', rewriteTargetLabel: '（仅括号）' }), '局部改写')
})

test('page validation still blocks poster remake without references and keeps per-screen draft gates', () => {
  const remakeWithoutReference = model.normalizePosterRemakeDraft({ replaceText: '新标题' }, CONTEXT)
  assert.equal(remakeWithoutReference.references.length, 0)
  assert.deepEqual(visualStates.validatePosterRemake(remakeWithoutReference, CONTEXT), {
    reference: '请先选择至少一张有权使用的参考图；无参考图不能复刻。',
  })
  const validRemake = model.normalizePosterRemakeDraft(REMAKE, CONTEXT)
  assert.deepEqual(visualStates.validatePosterRemake(validRemake, CONTEXT), {})
  assert.equal(
    visualStates.validatePosterRemake({ ...validRemake, references: [{ id: 'r1', kind: 'note', label: '仅文字说明' }] }, CONTEXT).reference,
    '参考图引用已失效或不可读取，请移除后重新选择；不会盲目生成。',
  )

  const detailWithBlankScreen = model.normalizeDetailDraft({
    productText: '保温杯',
    structureId: 'compact',
    screens: [
      { id: 's1', role: 'hero', title: '首屏标题', copy: '', needsImage: true },
      { id: 's2', role: 'spec', title: '   ', copy: '', needsImage: false },
    ],
    params: { tone: 'clear', extra: '' },
  }, CONTEXT)
  const errors = visualStates.validateDetail(detailWithBlankScreen, CONTEXT)
  assert.equal(errors.product, undefined)
  assert.equal(errors['screen:s1'], undefined)
  assert.equal(errors['screen:s2'], '第 2 屏请填写分屏标题或文案。')
  assert.equal(Object.keys(errors).length, 1, 'one blank screen does not invalidate the filled screen')
})

/* ----------------------------- SSR render ------------------------------ */

test('ReferenceListEditor SSR keeps fidelity hint, entry rows, material chips and limits', () => {
  assert.equal(typeof referenceEditor.ReferenceListEditor, 'function')
  const entries = [
    { id: 'r1', kind: 'note', label: '海报说明' },
    { id: 'r2', kind: 'material', materialId: 'm1', label: '参考海报（v1）' },
  ]
  const html = renderToStaticMarkup(React.createElement(referenceEditor.ReferenceListEditor, {
    entries,
    materials: CONTEXT.materials,
    title: '参考海报',
    hint: '上传参考图或填写参考海报说明',
    onChange: () => {},
  }))
  assert.ok(html.includes('<span>参考海报</span><span class="rv-count">2/8</span>'))
  assert.ok(html.includes('placeholder="上传参考图或填写参考海报说明"'))
  assert.ok(html.includes('maxLength="80"'))
  assert.ok(html.includes('data-visual-ref-honesty=""'))
  assert.ok(html.includes('当前只支持文字参考说明；选择本地文件仅记录文件名，不会上传、作为附件附图，也不会让模型识别图片内容。'))
  assert.ok(html.includes('记图名'))
  assert.match(html, /<input[^>]*type="file"[^>]*accept="image\/\*"[^>]*multiple=""[^>]*hidden=""[^>]*>/)
  assert.equal(html.includes('<img'), false, 'no image preview or fabricated upload')
  assert.equal(html.includes('blob:'), false)
  assert.equal(html.includes('data:image'), false)
  assert.match(html, /<button[^>]*class="[^"]*\bwb-btn\b[^"]*"[^>]*disabled=""[^>]*><span class="wb-btn__icon"[^>]*><svg/, 'empty note disables 添加')
  assert.ok(html.includes('+ 参考海报'))
  assert.ok(html.includes('+ 品牌标志'))
  assert.ok(html.includes('<span class="rv-refTag">参考</span>'))
  assert.ok(html.includes('<span class="rv-refTag">素材</span>'))
  assert.ok(html.includes('<span class="rv-refItemText">海报说明</span>'))
  assert.ok(html.includes('<span class="rv-refItemText">参考海报（v1）</span>'))
  assert.equal((html.match(/aria-label="移除参考"/g) ?? []).length, 2)

  const defaults = renderToStaticMarkup(React.createElement(referenceEditor.ReferenceListEditor, {
    entries: [],
    onChange: () => {},
  }))
  assert.ok(defaults.includes('<span>参考图 / 素材</span><span class="rv-count">0/8</span>'))
  assert.ok(defaults.includes('placeholder="粘贴文字参考说明，或记录本地文件名（不会上传图片）"'))
  assert.equal(defaults.includes('rv-refList'), false, 'empty entries hide the list')

  const eight = Array.from({ length: 8 }, (_, index) => ({ id: `r${index}`, kind: 'note', label: `参考 ${index + 1}` }))
  const full = renderToStaticMarkup(React.createElement(referenceEditor.ReferenceListEditor, {
    entries: eight,
    materials: CONTEXT.materials,
    onChange: () => {},
  }))
  const disabledButtons = full.match(/<button[^>]*disabled=""/g) ?? []
  assert.equal(disabledButtons.length, 4, 'at 8 entries: add, 记图名 and both material chips stay disabled')
  assert.equal((full.match(/aria-label="移除参考"/g) ?? []).length, 8)
})

const DONE_RESULT = {
  ...config.IDLE_RESULT,
  phase: 'done',
  message: '官方会话已完成；结果仅为文字方案，请确认后采用到创作。',
  receiptId: 'r1',
  sessionId: 's1',
  turn: 2,
  seq: 5,
  lastMode: 'rewrite',
  rewriteTargetLabel: '补充要求',
  edited: true,
  formFingerprint: 'fp',
  candidates: CANDIDATES,
}
const NOOP_OUTPUT_HANDLERS = {
  onCopy: () => {},
  onSaveDraft: () => {},
  onAdopt: () => {},
  onCandidateChange: () => {},
  onRewrite: () => {},
  onCancel: () => {},
}

function renderOutput(overrides = {}) {
  return renderToStaticMarkup(React.createElement(outputPane.OutputPane, {
    pageId: 'product-images',
    result: config.IDLE_RESULT,
    rewrite: config.IDLE_REWRITE,
    ...NOOP_OUTPUT_HANDLERS,
    ...overrides,
  }))
}

test('OutputPane SSR keeps idle, running, pending, cancelled and error states honest', () => {
  assert.equal(typeof outputPane.OutputPane, 'function')
  const idle = renderOutput({ summaryPills: ['1:1 方图', '洁净白底 / 浅底', ''] })
  assert.match(idle, /class="rv-pane rv-pane--right"/)
  assert.ok(idle.includes('产出预览'))
  assert.ok(idle.includes('仅文字方案'))
  assert.ok(idle.includes('准备就绪'))
  assert.ok(idle.includes('填写左侧核心信息后点击「生成文字方案」。结果仅为可编辑的文字方案，不是图片成品；确认后可「采用到创作」。'))
  assert.equal(idle.includes('复制文字'), false)
  assert.equal(idle.includes('data-visual-candidate-input'), false)
  assert.equal((idle.match(/class="rv-idlePill"/g) ?? []).length, 2, 'blank summary pill is filtered')
  assert.ok(idle.includes('1:1 方图'))
  assert.ok(idle.includes('保存草稿'))

  const running = renderOutput({
    result: { ...config.IDLE_RESULT, phase: 'running', message: '正在通过当前空间官方会话执行，请稍候…' },
    saving: true,
  })
  assert.ok(running.includes('正在执行'))
  assert.ok(running.includes('正在通过当前空间官方会话处理，请稍候。取消不会清空已填写的需求。'))
  assert.ok(running.includes('正在保存…'))
  assert.match(running, /<button[^>]*class="[^"]*\bwb-btn\b[^"]*\bwb-btn--sm\b[^"]*"[^>]*disabled=""[^>]*><span class="wb-btn__label">正在保存…<\/span><\/button>/)
  assert.ok(running.includes('取消执行'))

  const pending = renderOutput({ result: { ...config.IDLE_RESULT, phase: 'pending', message: '等待官方回填' } })
  assert.ok(pending.includes('执行尚未完成回填'))
  assert.ok(pending.includes('等待官方回填'))
  assert.ok(pending.includes('当前没有可回填的结果，左侧草稿保持不变。'))

  const cancelled = renderOutput({ result: { ...config.IDLE_RESULT, phase: 'cancelled', message: '' } })
  assert.ok(cancelled.includes('已取消本次执行'))
  assert.ok(cancelled.includes('已取消本次执行；输入、未采用结果与草稿均保留。'))

  const error = renderOutput({ result: { ...config.IDLE_RESULT, phase: 'error', message: '执行失败XYZ' } })
  assert.ok(error.includes('role="alert"'))
  assert.ok(error.includes('执行未完成'))
  assert.ok(error.includes('执行失败XYZ'))
  assert.ok(error.includes('左侧草稿保持不变，不会把草稿或对话文字当作 AI 结果回填。'))
  const defaultError = renderOutput({ result: { ...config.IDLE_RESULT, phase: 'error', message: '' } })
  assert.ok(defaultError.includes('执行失败，请稍后重试。'))
})

test('OutputPane SSR renders editable candidates, rewrite targets, provenance and stale lock', () => {
  const html = renderOutput({ result: DONE_RESULT, stale: false })
  assert.ok(html.includes('AI 文字结果'))
  assert.ok(html.includes('data-visual-result-source="rewrite"'))
  assert.ok(html.includes('来源：官方会话局部改写（补充要求）'))
  assert.ok(html.includes('含人工编辑'))
  assert.ok(html.includes('回执 r1'))
  assert.ok(html.includes('会话 s1'))
  assert.ok(html.includes('第 2 轮'))
  assert.ok(html.includes('事件 5'))
  assert.ok(html.includes('官方会话已完成；结果仅为文字方案，请确认后采用到创作。'))
  assert.equal(html.includes('已采用到当前草稿。'), false)
  assert.equal(html.includes('data-visual-result-stale'), false)
  assert.equal(html.includes('data-visual-rewrite-state'), false)
  assert.ok(html.includes('复制文字'))
  assert.equal((html.match(/data-visual-candidate-input="/g) ?? []).length, 3)
  assert.equal((html.match(/data-visual-rewrite-target="/g) ?? []).length, 3)
  assert.ok(html.includes('data-visual-candidate-input="keepFeatures"'))
  assert.ok(html.includes('data-visual-candidate-input="extra"'))
  assert.ok(html.includes('data-visual-candidate-input="aiPlan"'))
  assert.ok(html.includes('aria-label="改写此项：必须保留的特征"'))
  assert.ok(html.includes('style="max-width:none;text-align:left"'))
  assert.ok(html.includes('以下为官方会话返回的文字方案，可继续编辑后「采用到创作」，或仅对某一项发起「改写此项」。本页不生成或上传图片。'))
  assert.match(html, /<button[^>]*data-visual-rewrite-target="extra"[^>]*><span class="wb-btn__label">改写此项<\/span><\/button>/)
  assert.ok(html.includes('>采用到创作</span>'))
  assert.equal(html.includes('<img'), false)
  assert.equal(html.includes('真实附件引用'), false)

  const stale = renderOutput({ result: DONE_RESULT, stale: true })
  assert.ok(stale.includes('data-visual-result-stale=""'))
  assert.ok(stale.includes('左侧表单已变更，旧候选仅供复制。请重新生成后再改写或采用。'))
  assert.equal((stale.match(/<button\b[^>]*>/g) ?? []).filter((tag) => tag.includes('data-visual-rewrite-target="') && tag.includes('disabled=""')).length, 3, 'stale locks every rewrite target')
  assert.match(stale, /<button[^>]*class="[^"]*\bwb-btn--primary\b[^"]*"[^>]*disabled=""[^>]*>/)
  assert.equal(stale.includes('复制文字'), true, 'stale candidates stay copyable')

  const adopted = renderOutput({
    result: { ...DONE_RESULT, adopted: true, lastMode: 'generate', rewriteTargetLabel: undefined, edited: false, turn: undefined, seq: undefined },
  })
  assert.ok(adopted.includes('data-visual-result-source="generate"'))
  assert.ok(adopted.includes('来源：官方会话生成'))
  assert.ok(adopted.includes('已采用到当前草稿。'))
  assert.ok(adopted.includes('>再次采用修改</span>'))
  assert.match(adopted, /<button[^>]*class="[^"]*\bwb-btn--primary\b[^"]*"[^>]*disabled=""[^>]*>/)
  assert.equal(adopted.includes('含人工编辑'), false)
  assert.equal(adopted.includes('第 2 轮'), false)
  assert.equal(adopted.includes('事件 5'), false)

  const blank = renderOutput({ result: { ...DONE_RESULT, candidates: [{ key: 'extra', label: '补充要求（可编辑）', value: '   ', maxLength: 200, multiline: false }] } })
  assert.equal(blank.includes('复制文字'), false, 'blank candidates cannot be copied')
  assert.match(blank, /<button\b(?=[^>]*data-visual-rewrite-target="extra")(?=[^>]*disabled="")[^>]*>/)
})

test('OutputPane SSR shows every rewrite phase without changing candidates', () => {
  const state = (phase) => ({ ...config.IDLE_REWRITE, phase, targetKey: 'extra', targetLabel: '补充要求', message: `改写消息-${phase}` })
  const running = renderOutput({ result: DONE_RESULT, rewrite: state('running') })
  assert.ok(running.includes('data-visual-rewrite-state="running"'))
  assert.ok(running.includes('改写消息-running'))
  assert.ok(running.includes('取消执行'))
  const runningInputs = running.match(/<(?:input|textarea)[^>]*data-visual-candidate-input="[^"]+"[^>]*>/g) ?? []
  assert.equal(runningInputs.length, 3)
  assert.equal(runningInputs.every((tag) => tag.includes('disabled=""')), true, 'rewrite running disables candidate inputs')
  assert.ok(running.includes('正在改写…'))
  assert.equal((running.match(/<button\b[^>]*>/g) ?? []).filter((tag) => tag.includes('data-visual-rewrite-target="') && tag.includes('disabled=""')).length, 3)

  const pending = renderOutput({ result: DONE_RESULT, rewrite: state('pending') })
  assert.ok(pending.includes('data-visual-rewrite-state="pending"'))
  assert.ok(pending.includes('局部改写尚未完成回填：改写消息-pending；原有候选结果保持不变。'))

  const cancelled = renderOutput({ result: DONE_RESULT, rewrite: state('cancelled') })
  assert.ok(cancelled.includes('data-visual-rewrite-state="cancelled"'))
  assert.ok(cancelled.includes('改写消息-cancelled 原有候选结果保持不变。'))

  const error = renderOutput({ result: DONE_RESULT, rewrite: state('error') })
  assert.ok(error.includes('data-visual-rewrite-state="error"'))
  assert.match(error, /role="alert"[^>]*data-visual-rewrite-state="error"/)
  assert.ok(error.includes('局部改写未完成：改写消息-error；原有候选结果保持不变。'))
})

test('VisualShell SSR keeps the shared root, title, slots, save action and child body', () => {
  assert.equal(typeof shell.VisualShell, 'function')
  const html = renderToStaticMarkup(React.createElement(shell.VisualShell, {
    pageId: 'product-images',
    title: '产品细节图',
    leading: React.createElement('span', { 'data-test': 'leading' }, '切换视图'),
    compact: React.createElement('span', { 'data-test': 'compact' }, '紧凑视图'),
    connected: true,
    saving: false,
    onSaveDraft: () => {},
    children: React.createElement('div', { 'data-test': 'body' }, '页面内容'),
  }))
  assert.match(html, /data-studio-page="product-images"/)
  assert.ok(html.includes('产品细节图'))
  assert.ok(html.includes('data-test="leading"'))
  assert.ok(html.includes('data-test="compact"'))
  assert.ok(html.includes('data-test="body"'))
  assert.ok(html.includes('保存草稿'))
  assert.match(html, /class="rv-wrap"[^>]*>?|<div class="rv-wrap">/)
  assert.match(html, /<div class="rv-wrap"><div data-test="body">页面内容<\/div><\/div>/)

  const saving = renderToStaticMarkup(React.createElement(shell.VisualShell, {
    pageId: 'detail-page',
    title: '电商详情页',
    leading: null,
    connected: false,
    reason: '未配置模型',
    saving: true,
    onSaveDraft: () => {},
    children: null,
  }))
  assert.ok(saving.includes('正在保存…'))
  assert.match(saving, /<button[^>]*disabled=""[^>]*><span class="wb-btn__label">正在保存…<\/span><\/button>/)
  assert.ok(saving.includes('未配置模型'))
})

/* --------------------------- source wiring ----------------------------- */

test('visual-studios keeps four exports, local execution/adoption and delegates moved modules', () => {
  const pageSource = read(`${RESTORED_DIR}/visual-studios.tsx`)
  for (const name of [
    'RestoredProductImagesStudio',
    'RestoredPostersStudio',
    'RestoredPosterRemakeStudio',
    'RestoredDetailPageStudio',
  ]) {
    assert.match(pageSource, new RegExp(`export function ${name}\\(\\{ context, actions \\}: StudioPageProps\\)`))
  }
  for (const moved of [
    "from './visual/config.ts'",
    "from './visual/model.ts'",
    "from './visual/ReferenceListEditor.tsx'",
    "from './visual/OutputPane.tsx'",
    "from './visual/shell.tsx'",
  ]) {
    assert.ok(pageSource.includes(moved), `visual-studios must delegate through ${moved}`)
  }
  for (const removed of [
    'const VIEW_OPTIONS',
    'const IDLE_REWRITE',
    'const IDLE_RESULT',
    'const MAX_PLAN',
    'function describeProductImages',
    'function buildVisualExecutionInput',
    'function normalizeDetailDraft',
    'function applyProductImagesCandidates',
    'function ReferenceListEditor',
    'function OutputPane',
    'function VisualShell',
    'function VisualHistoryView',
  ]) {
    assert.equal(pageSource.includes(removed), false, `moved declaration must not remain in entry: ${removed}`)
  }
  assert.ok(pageSource.includes('<ReferenceListEditor'))
  assert.ok(pageSource.includes('<OutputPane'))
  assert.ok(pageSource.includes('<VisualHistoryView'))
  assert.ok(pageSource.includes('<VisualPageFrame'), 'entry composes the shared visual shell frame')
  for (const imported of [
    "from './visual/VisualPageFrame.tsx'",
    "from './visual/VisualLeftPane.tsx'",
    "from './visual/TopbarControls.tsx'",
    "from './visual/hooks/use-visual-workbench.ts'",
  ]) {
    assert.ok(pageSource.includes(imported), `visual-studios must delegate through ${imported}`)
  }
  assert.doesNotMatch(pageSource, /adapter\.submit|presetId|rewriteInstruction|readOutcomeAttachments|outputHint|labeledValue/)
  assert.equal((pageSource.match(/await submitStudioAction\(/g) || []).length, 0, 'entry delegates execution to the shared hook')

  const executionSource = read(`${VISUAL_DIR}/hooks/use-visual-execution.ts`)
  assert.equal(executionSource.match(/await submitStudioAction\(/g)?.length, 2, 'both generate and rewrite still await the shared entry in one execution hook')
  assert.doesNotMatch(executionSource, /adapter\.submit|presetId|rewriteInstruction|readOutcomeAttachments|outputHint|labeledValue/)
  const adoptionSource = read(`${VISUAL_DIR}/adoption.ts`)
  assert.ok(adoptionSource.includes('result.formFingerprint !== JSON.stringify(draft.data)'))
  assert.ok(adoptionSource.includes('result.phase !== \'done\''))
  const historySource = read(`${VISUAL_DIR}/hooks/use-visual-history-actions.ts`)
  assert.equal(historySource.includes('window.confirm'), true, 'history restore/clear confirmations stay in the page history hook')
  const workbenchSource = read(`${VISUAL_DIR}/hooks/use-visual-workbench.ts`)
  assert.ok(workbenchSource.includes('copyTextToClipboard(text)'), 'copy reuses the shared clipboard helper')
  assert.ok(workbenchSource.includes('已复制到剪贴板'))
  assert.ok(workbenchSource.includes('复制失败'))
  assert.ok(workbenchSource.includes('草稿保存状态'), 'persist warning copy stays in the workbench hook')
  const frameSource = read(`${VISUAL_DIR}/VisualPageFrame.tsx`)
  assert.ok(frameSource.includes('<VisualShell'))
  assert.ok(frameSource.includes('StudioViewCompactSelect'))
  const leftPaneSource = read(`${VISUAL_DIR}/VisualLeftPane.tsx`)
  for (const token of ['<Button', 'variant="primary"', 'onGenerate', 'onHandoff']) {
    assert.ok(leftPaneSource.includes(token), `left pane chrome missing ${token}`)
  }
  assert.equal(leftPaneSource.includes('useState'), false, 'VisualLeftPane stays controlled')
  const topbarSource = read(`${VISUAL_DIR}/TopbarControls.tsx`)
  assert.equal(topbarSource.includes('useState'), false, 'TopbarControls stays controlled')
  const summariesSource = read(`${VISUAL_DIR}/summaries.ts`)
  assert.doesNotMatch(summariesSource, /from ['"]react|document\.|window\.|localStorage/, 'summaries stays pure')

  const configSource = read(`${VISUAL_DIR}/config.ts`)
  const modelSource = read(`${VISUAL_DIR}/model.ts`)
  for (const [name, source] of [['config.ts', configSource], ['model.ts', modelSource]]) {
    assert.doesNotMatch(source, /from ['"]react|from ['"]lucide-react|navigator\.|document\.|window\.|localStorage/, `${name} must stay pure and host-agnostic`)
  }
  assert.equal(modelSource.includes('submitStudioAction'), false)
  assert.equal(modelSource.includes('notify('), false)
  assert.ok(modelSource.includes('缺少完整的文字方案回执，原稿未改变。'))
  assert.ok(modelSource.includes('真实出图与附件以官方工具回执为准'))
  const outputSource = read(`${VISUAL_DIR}/OutputPane.tsx`)
  assert.equal(outputSource.includes('useState'), false, 'OutputPane stays controlled')
  assert.equal(outputSource.includes('studioStorage'), false)
  assert.equal(outputSource.includes('submitStudioAction'), false)
  const referenceSource = read(`${VISUAL_DIR}/ReferenceListEditor.tsx`)
  assert.ok(referenceSource.includes('只记录本地文件名'))
  assert.equal(referenceSource.includes('FileReader'), false)
  assert.equal(referenceSource.includes('URL.createObjectURL'), false)
  assert.equal(referenceSource.includes('studioStorage'), false)
})

/* ----------------------- direct browser callbacks ---------------------- */

const HARNESS_ENTRY = `
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ReferenceListEditor } from './plugins/workbench-brand/src/client/studios/restored/visual/ReferenceListEditor.tsx'
import { OutputPane } from './plugins/workbench-brand/src/client/studios/restored/visual/OutputPane.tsx'
import { IDLE_RESULT, IDLE_REWRITE } from './plugins/workbench-brand/src/client/studios/restored/visual/config.ts'

let root = null
const calls = { changes: [], copies: [], saves: 0, adopts: 0, candidates: [], rewrites: [], cancels: 0 }
window.__visualRefactor = { calls }

function ReferenceHost({ initialEntries, materials }) {
  const [entries, setEntries] = useState(initialEntries)
  return React.createElement(ReferenceListEditor, {
    entries,
    materials,
    onChange: (next) => {
      calls.changes.push(next.map((entry) => ({ ...entry })))
      setEntries(next)
    },
  })
}

function OutputHost({ initialResult, rewrite, stale, saving }) {
  const [result, setResult] = useState(initialResult)
  return React.createElement(OutputPane, {
    pageId: 'detail-page',
    result,
    rewrite,
    stale,
    saving,
    summaryPills: ['精简两段结构', '温和亲切', '2 屏'],
    onCopy: (text) => calls.copies.push(text),
    onSaveDraft: () => { calls.saves += 1 },
    onAdopt: () => {
      calls.adopts += 1
      setResult((prev) => ({ ...prev, adopted: true }))
    },
    onCandidateChange: (key, value) => {
      calls.candidates.push([key, value])
      setResult((prev) => ({
        ...prev,
        candidates: prev.candidates.map((field) => field.key === key ? { ...field, value } : field),
      }))
    },
    onRewrite: (field) => calls.rewrites.push(field.key),
    onCancel: () => { calls.cancels += 1 },
  })
}

function unmount() {
  if (root) {
    root.unmount()
    root = null
  }
}

window.__mountReference = (entries, materials) => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(ReferenceHost, { initialEntries: entries, materials }))
}

window.__mountOutput = (initialResult, rewrite, stale) => {
  unmount()
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(OutputHost, { initialResult, rewrite, stale }))
}

window.__unmountVisualRefactor = unmount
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
        sourcefile: 'visual-studios-refactor-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
       loader: { '.css': 'text' },
       plugins: [visualUiStub()],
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

test('browser: ReferenceListEditor and OutputPane forward every controlled callback', async (t) => {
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
    await page.waitForFunction(() => typeof window.__mountReference === 'function')

    await page.evaluate(() => window.__mountReference(
      [{ id: 'r1', kind: 'note', label: '既有说明' }],
      [{ id: 'm1', label: '参考海报', version: 'v1' }, { id: 'm2', label: '品牌标志' }],
    ))
    await page.waitForSelector('[data-visual-ref-honesty]')
    const noteInput = page.locator('.rv-refAddRow input[type=text]')
    await noteInput.fill('  手写参考  ')
    await page.getByRole('button', { name: '添加', exact: true }).click()
    await page.waitForFunction(() => document.querySelectorAll('.rv-refItem').length === 2)
    let state = await page.evaluate(() => ({
      changes: window.__visualRefactor.calls.changes,
      labels: Array.from(document.querySelectorAll('.rv-refItemText')).map((node) => node.textContent),
      noteValue: document.querySelector('.rv-refAddRow input[type=text]').value,
      count: document.querySelector('.rv-count').textContent,
    }))
    assert.equal(state.changes.length, 1)
    assert.equal(state.changes[0].length, 2)
    assert.deepEqual(
      { kind: state.changes[0][1].kind, label: state.changes[0][1].label },
      { kind: 'note', label: '手写参考' },
    )
    assert.deepEqual(state.labels, ['既有说明', '手写参考'])
    assert.equal(state.noteValue, '')
    assert.equal(state.count, '2/8')

    await page.getByRole('button', { name: '+ 品牌标志', exact: true }).click()
    await page.waitForFunction(() => document.querySelectorAll('.rv-refItem').length === 3)
    state = await page.evaluate(() => window.__visualRefactor.calls.changes.at(-1).at(-1))
    assert.deepEqual(
      { kind: state.kind, materialId: state.materialId, label: state.label },
      { kind: 'material', materialId: 'm2', label: '品牌标志' },
    )

    await page.locator('input[type="file"]').setInputFiles({
      name: '合成参考图.png',
      mimeType: 'image/png',
      buffer: Buffer.from('synthetic-name-only-not-an-image'),
    })
    await page.waitForFunction(() => document.querySelectorAll('.rv-refItem').length === 4)
    state = await page.evaluate(() => window.__visualRefactor.calls.changes.at(-1).at(-1))
    assert.equal(state.kind, 'note')
    assert.equal(state.label, '参考图名（未上传）：合成参考图.png')
    assert.equal(await page.locator('.rv-refList img, [data-visual-ref-honesty] ~ img').count(), 0, 'file selection never creates an image preview')

    await page.locator('[aria-label="移除参考"]').nth(1).click()
    await page.waitForFunction(() => document.querySelectorAll('.rv-refItem').length === 3)
    state = await page.evaluate(() => window.__visualRefactor.calls.changes.at(-1).map((entry) => entry.label))
    assert.deepEqual(state, ['既有说明', '品牌标志', '参考图名（未上传）：合成参考图.png'])

    const doneResult = {
      ...config.IDLE_RESULT,
      phase: 'done',
      message: '官方会话已完成；结果仅为文字方案，请确认后采用到创作。',
      receiptId: 'r1',
      sessionId: 's1',
      turn: 2,
      seq: 5,
      lastMode: 'generate',
      formFingerprint: 'fp',
      candidates: [
        { key: 'screen:0:title', label: '第 1 屏标题（可编辑）', value: ' 首屏 ', maxLength: 40, multiline: false, hint: '留空则保持原内容不变' },
        { key: 'screen:0:copy', label: '第 1 屏文案（可编辑）', value: ' 展示产品 ', maxLength: 400, multiline: true, hint: '留空则保持原内容不变' },
        { key: 'aiPlan', label: '文字方案（可编辑）', value: ' 详情方案 ', maxLength: 4000, multiline: true, hint: '留空则保持原内容不变' },
      ],
    }
    await page.evaluate(([result, idle]) => window.__mountOutput(result, idle, false), [doneResult, config.IDLE_REWRITE])
    await page.waitForSelector('[data-visual-candidate-input="screen:0:title"]')
    await page.locator('[data-visual-candidate-input="screen:0:title"]').fill('新标题')
    await page.locator('[data-visual-candidate-input="screen:0:copy"]').fill('新文案')
    state = await page.evaluate(() => window.__visualRefactor.calls.candidates)
    assert.deepEqual(state, [['screen:0:title', '新标题'], ['screen:0:copy', '新文案']])

    await page.locator('[data-visual-rewrite-target="screen:0:title"]').click()
    assert.deepEqual(await page.evaluate(() => window.__visualRefactor.calls.rewrites), ['screen:0:title'])

    await page.getByRole('button', { name: '复制文字', exact: true }).click()
    assert.deepEqual(await page.evaluate(() => window.__visualRefactor.calls.copies), [
      '第 1 屏标题：新标题\n\n第 1 屏文案：新文案\n\n文字方案：详情方案',
    ], 'copy text trims values, strips editable suffix and skips empty values')

    await page.getByRole('button', { name: '保存草稿', exact: true }).click()
    assert.equal(await page.evaluate(() => window.__visualRefactor.calls.saves), 1)
    await page.getByRole('button', { name: '采用到创作', exact: true }).click()
    assert.equal(await page.evaluate(() => window.__visualRefactor.calls.adopts), 1)
    await page.waitForFunction(() => document.querySelector('button.wb-btn--primary .wb-btn__label')?.textContent === '再次采用修改')
    assert.equal(await page.locator('button.wb-btn--primary').isDisabled(), true)

    const runningResult = { ...config.IDLE_RESULT, phase: 'running', message: '正在通过当前空间官方会话执行，请稍候…' }
    await page.evaluate(([result, idle]) => window.__mountOutput(result, idle, false), [runningResult, config.IDLE_REWRITE])
    await page.getByRole('button', { name: '取消执行', exact: true }).click()
    assert.equal(await page.evaluate(() => window.__visualRefactor.calls.cancels), 1)

    const runningRewrite = { ...config.IDLE_REWRITE, phase: 'running', targetKey: 'screen:0:copy', targetLabel: '第 1 屏文案', message: '正在局部改写「第 1 屏文案」…' }
    await page.evaluate(([result, rewrite]) => window.__mountOutput(result, rewrite, false), [doneResult, runningRewrite])
    await page.waitForSelector('[data-visual-rewrite-state="running"]')
    assert.equal(await page.locator('[data-visual-candidate-input="screen:0:title"]').isDisabled(), true)
    await page.getByRole('button', { name: '取消执行', exact: true }).click()
    assert.equal(await page.evaluate(() => window.__visualRefactor.calls.cancels), 2)

    await page.evaluate(([result, idle]) => window.__mountOutput(result, idle, true), [doneResult, config.IDLE_REWRITE])
    await page.waitForSelector('[data-visual-result-stale]')
    assert.equal(await page.locator('[data-visual-rewrite-target="screen:0:title"]').isDisabled(), true)
    assert.equal(await page.locator('button.wb-btn--primary').isDisabled(), true)
    assert.equal(await page.getByRole('button', { name: '复制文字', exact: true }).isEnabled(), true)

    await page.evaluate(() => window.__unmountVisualRefactor())
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
