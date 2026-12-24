/**
 * B3 product-hub refactor guard.
 *
 * The page keeps its entry, three-stage flow, product selection isolation,
 * legacy position entry and knowledge archive; static options, types, pure
 * helpers and table columns now live in product-hub/ and are covered here by
 * model assertions and real SSR rendering of the StudioHost bundle.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${RESTORED_DIR}/${relative}`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(module, module.exports, require)
  return module.exports
}

const options = await loadModule('product-hub/options.ts')
const model = await loadModule('product-hub/model.ts')
const columnsModule = await loadModule('product-hub/columns.tsx')
const foundation = await loadModule('../pages/foundation-model.ts')
const studioUi = await loadModule('../index.ts')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.StudioHost, props))

test('product-hub options keep the stable draft shape, stage labels, chapters and prompt sources', () => {
  assert.deepEqual(options.EMPTY_PRODUCT_FORM, {
    name: '',
    sellingPoints: [],
    specs: '',
    price: '',
    certificates: '',
    masterDocRef: '',
    materialRefIds: [],
  })
  assert.deepEqual(options.ANALYSIS_STEP_LABELS, ['产品知识母文档', '用户画像与消费场景', '核心卖点'])
  assert.deepEqual(options.STAGE_DOC_LABELS, ['产品知识母文档', '产品用户洞察确认卡'])
  assert.deepEqual(options.POSITION_CHAPTERS, [
    { index: 1, title: '产品与定位' },
    { index: 2, title: '客户与购买动机' },
    { index: 3, title: '价值与优势' },
    { index: 4, title: '信任素材' },
    { index: 5, title: '购买与表达' },
    { index: 6, title: '定位分析详情' },
  ])
  assert.deepEqual(options.ANALYSIS_PROMPTS, [
    {
      skill: 'no996-studio-product-knowledge',
      source: '《大健康产品知识专家｜产品知识母文档生成与持续更新 Prompt》',
    },
    {
      skill: 'no996-studio-product-insights',
      source: '《大健康用户洞察专家｜用户画像与消费场景分析 Prompt》',
    },
    {
      skill: 'no996-studio-product-selling-points',
      source: '《大健康产品营销专家｜核心卖点提炼 Prompt》',
    },
  ])
  const blank = model.normalizeProductForm(null)
  assert.notEqual(blank.sellingPoints, options.EMPTY_PRODUCT_FORM.sellingPoints)
  assert.notEqual(blank.materialRefIds, options.EMPTY_PRODUCT_FORM.materialRefIds)
})

test('product-hub analysis normalization keeps bounds and confirmation gates', () => {
  assert.deepEqual(model.normalizeAnalysisState(null), {
    knowledge: null,
    insights: null,
    position: null,
    positionConfirmed: false,
    sellingPointsConfirmed: false,
    activeStep: 0,
  })
  const meta = model.normalizeAnalysisMeta({
    generatedAt: 'not-a-number',
    receiptId: 'r'.repeat(260),
    sessionId: 's'.repeat(260),
    turn: 3,
    seq: 2,
    mode: 'bogus',
  })
  assert.equal(meta.generatedAt, 0)
  assert.equal(meta.receiptId.length, 200)
  assert.equal(meta.sessionId.length, 200)
  assert.equal(meta.turn, 3)
  assert.equal(meta.seq, 2)
  assert.equal('mode' in meta, false)

  assert.equal(model.normalizeAnalysisDoc({ content: '   ', confirmed: true }), null)
  assert.equal(model.normalizeAnalysisDoc([]), null)
  const longDoc = model.normalizeAnalysisDoc({
    content: '字'.repeat(10000),
    origin: 'manual',
    confirmed: true,
    confirmedAt: 123,
    stale: true,
    meta: { generatedAt: 9, mode: 'insights' },
  })
  assert.equal(longDoc.content.length, 9000)
  assert.equal(longDoc.origin, 'manual')
  assert.equal(longDoc.confirmed, true)
  assert.equal(longDoc.confirmedAt, 123)
  assert.equal(longDoc.stale, true)
  assert.equal(longDoc.meta.mode, 'insights')
  const unconfirmed = model.normalizeAnalysisDoc({ content: '正文', confirmed: false, confirmedAt: 99 })
  assert.equal('confirmedAt' in unconfirmed, false)
  assert.equal(unconfirmed.origin, 'ai')

  const gated = model.normalizeAnalysisState({
    knowledge: { content: '母文档', confirmed: true },
    insights: { content: '洞察', confirmed: true },
    position: { rawText: '## 1. 产品与定位\n\n定位正文' },
    positionConfirmed: true,
    positionConfirmedAt: 42,
    positionStale: true,
    activeStep: 2,
  })
  assert.equal(gated.activeStep, 2)
  assert.equal(gated.positionConfirmed, true)
  assert.equal(gated.positionConfirmedAt, 42)
  assert.equal(gated.positionStale, true)
  assert.equal(gated.position.chapters.length, 6)
  // 旧稿只有 positionConfirmed：保留定位与明细，但不能冒充卖点已确认。
  assert.equal(gated.sellingPointsConfirmed, false)
  assert.equal(model.confirmedCountOf(gated), 2)

  const blocked = model.normalizeAnalysisState({
    knowledge: { content: '母文档', confirmed: false },
    insights: { content: '洞察', confirmed: true },
    activeStep: 2,
    positionConfirmed: true,
    positionStale: true,
  })
  assert.equal(blocked.activeStep, 0)
  assert.equal(blocked.positionConfirmed, false)
  assert.equal('positionConfirmedAt' in blocked, false)
  assert.equal('positionStale' in blocked, false)
  assert.equal(model.confirmedCountOf(blocked), 1)
  const onlyKnowledge = model.normalizeAnalysisState({
    knowledge: { content: '母文档', confirmed: true },
    insights: { content: '洞察', confirmed: false },
    activeStep: 2,
  })
  assert.equal(onlyKnowledge.activeStep, 1)
})

test('product-hub position chapter parsing keeps six ordered chapters and the preamble', () => {
  const raw = [
    '开篇说明',
    '## 1. 产品与定位',
    '定位正文',
    '第二章 客户与购买动机',
    '客户正文',
    '### 三、价值与优势',
    '价值正文',
    '**4. 信任素材**',
    '信任正文',
    '5. 购买与表达',
    '购买正文',
    '6. 定位分析详情',
    '详情正文',
  ].join('\n')
  const chapters = model.parsePositionChapters(raw)
  assert.deepEqual(chapters.map((chapter) => chapter.id), [
    'chapter-1',
    'chapter-2',
    'chapter-3',
    'chapter-4',
    'chapter-5',
    'chapter-6',
  ])
  assert.deepEqual(chapters.map((chapter) => chapter.title), options.POSITION_CHAPTERS.map((spec) => spec.title))
  assert.equal(chapters[0].content, '开篇说明\n\n定位正文')
  assert.equal(chapters[1].content, '客户正文')
  assert.equal(chapters[2].content, '价值正文')
  assert.equal(chapters[3].content, '信任正文')
  assert.equal(chapters[4].content, '购买正文')
  assert.equal(chapters[5].content, '详情正文')
  assert.ok(chapters.every((chapter) => chapter.origin === 'ai'))

  const fallback = model.parsePositionChapters('一整段没有章节标题的定位结论')
  assert.equal(fallback.length, 6)
  assert.equal(fallback[0].content, '一整段没有章节标题的定位结论')
  assert.ok(fallback.slice(1).every((chapter) => chapter.content === ''))

  assert.equal(
    model.composePositionReportText([
      { id: 'chapter-1', title: '产品与定位', content: '  正文  ', origin: 'ai' },
      { id: 'chapter-2', title: '客户与购买动机', content: '   ', origin: 'ai' },
    ]),
    '## 产品与定位\n\n正文',
  )
  assert.equal(model.chapterIndexOf('## 产品与定位'), 1)
  assert.equal(model.chapterIndexOf('第 3 章 价值与优势'), 3)
  assert.equal(model.chapterIndexOf('六、定位分析详情'), 6)
  assert.equal(model.chapterIndexOf('7. 越界'), null)
  assert.equal(model.chapterIndexOf('   '), null)
  assert.equal(model.looksLikeChapterHeading('## 1. 产品与定位'), true)
  assert.equal(model.looksLikeChapterHeading('普通正文'), false)

  assert.equal(model.normalizePositionReport(null), null)
  assert.equal(model.normalizePositionReport({ rawText: '   ' }), null)
  const report = model.normalizePositionReport({
    chapters: [
      { key: 'chapter-2', content: '客户内容', origin: 'manual' },
      { id: 'chapter-9', content: '应丢弃' },
      { id: 'chapter-1', content: 'x'.repeat(31000) },
    ],
    meta: { generatedAt: 77, mode: 'rewrite' },
  })
  assert.equal(report.chapters.length, 6)
  assert.equal(report.chapters[0].content.length, 30000)
  assert.equal(report.chapters[1].content, '客户内容')
  assert.equal(report.chapters[1].origin, 'manual')
  assert.equal(report.chapters[2].content, '')
  assert.equal(report.rawText, `## 产品与定位\n\n${'x'.repeat(30000)}\n\n## 客户与购买动机\n\n客户内容`)
  assert.equal(report.meta.generatedAt, 77)
  assert.equal(report.meta.mode, 'rewrite')
  const parsedReport = model.normalizePositionReport({ rawText: '## 产品与定位\n\n解析正文', meta: {} })
  assert.equal(parsedReport.chapters[0].content, '解析正文')
})

test('product-hub form normalization keeps verified receipts and bounded facts', () => {
  const { PRODUCT_LIMITS, MAX_SELLING_POINTS } = foundation
  const points = Array.from({ length: 12 }, (_, index) => ({
    id: index === 0 ? ' same ' : 'same',
    text: 't'.repeat(200),
    evidence: 'e'.repeat(200),
  }))
  const normalized = model.normalizeProductForm({
    name: 'n'.repeat(500),
    sellingPoints: points,
    specs: 's'.repeat(500),
    price: 'p'.repeat(100),
    certificates: 'c'.repeat(500),
    masterDocRef: 'free text ignored',
    materialRefIds: [' m1 ', 'm1', '', 'm2', ...Array.from({ length: 120 }, (_, index) => `extra-${index}`)],
    knowledgeDoc: { rel: ' 01/母文档.md ', hash: ' h ', revision: 2, libraryId: ' lib ' },
    analysis: { knowledge: { content: '母文档', confirmed: true }, activeStep: 1 },
  })
  assert.equal(normalized.name.length, PRODUCT_LIMITS.name)
  assert.equal(normalized.specs.length, PRODUCT_LIMITS.specs)
  assert.equal(normalized.price.length, PRODUCT_LIMITS.price)
  assert.equal(normalized.certificates.length, PRODUCT_LIMITS.certificates)
  assert.equal(normalized.sellingPoints.length, MAX_SELLING_POINTS)
  assert.equal(normalized.sellingPoints[0].id, 'same')
  assert.equal(normalized.sellingPoints[1].id, 'same-2')
  assert.equal(normalized.sellingPoints[0].text.length, PRODUCT_LIMITS.sellingPointText)
  assert.equal(normalized.sellingPoints[0].evidence.length, PRODUCT_LIMITS.sellingPointEvidence)
  assert.equal(normalized.materialRefIds.length, 100)
  assert.deepEqual(normalized.materialRefIds.slice(0, 3), ['m1', 'm2', 'extra-0'])
  assert.equal(normalized.masterDocRef, '01/母文档.md')
  assert.deepEqual(normalized.knowledgeDoc, { rel: '01/母文档.md', hash: 'h', revision: 2, libraryId: 'lib' })
  assert.equal(normalized.analysis.knowledge.confirmed, true)
  assert.equal(normalized.analysis.activeStep, 1)

  const withoutReceipt = model.normalizeProductForm({ name: '春茶杯', masterDocRef: '自由文本' })
  assert.equal(withoutReceipt.masterDocRef, '')
  assert.equal('knowledgeDoc' in withoutReceipt, false)
  assert.equal(model.extractVerifiedKnowledgeDoc({ rel: 'a', hash: 'b', libraryId: 'c', revision: -1 }), null)
  assert.equal(model.extractVerifiedKnowledgeDoc({ rel: 'a', hash: 'b', libraryId: 'c', revision: Number.NaN }), null)
  assert.equal(model.extractVerifiedKnowledgeDoc({ rel: ' ', hash: 'b', libraryId: 'c', revision: 0 }), null)
  assert.equal(model.extractVerifiedKnowledgeDoc([]), null)
  assert.equal(model.knowledgeDocOf(normalized).rel, '01/母文档.md')

  assert.deepEqual(model.explicitMaterialIdsOf(undefined), [])
  assert.deepEqual(model.explicitMaterialIdsOf({ materials: [{ id: 'm1', label: '报告' }] }), [])
  assert.deepEqual(
    model.explicitMaterialIdsOf({
      materials: [{ id: 'm1', label: '报告' }, { id: 'm2', label: '证书' }],
      prefill: { params: { materialIds: 'm1, m2，m9 m1' } },
    }),
    ['m1', 'm2'],
  )
  assert.deepEqual(
    model.explicitMaterialIdsOf({ prefill: { params: { materialRefIds: 'm1,m2,m1' } } }),
    ['m1', 'm2'],
  )
  assert.deepEqual(
    model.explicitMaterialIdsOf({
      materials: [{ id: 'm1', label: '报告' }],
      prefill: { params: { materialIds: 'm2' } },
    }),
    [],
  )

  assert.equal(model.filledPointCount(withoutReceipt), 0)
  assert.equal(
    model.filledPointCount({ ...withoutReceipt, sellingPoints: [{ id: 'a', text: ' ', evidence: '依据' }] }),
    1,
  )
  assert.equal(model.historyTitleOf({ ...withoutReceipt, name: '   ' }), '产品草稿')
  assert.equal(model.historyTitleOf({ ...withoutReceipt, name: ' 春茶杯 ' }), '春茶杯')
  assert.equal(
    model.historySummaryOf({
      ...withoutReceipt,
      sellingPoints: [{ id: 'a', text: '轻量', evidence: '' }],
      specs: '400ml',
      price: '99 元',
      materialRefIds: ['m1'],
      knowledgeDoc: { rel: '01/母文档.md', hash: 'h', revision: 1, libraryId: 'lib' },
      analysis: { knowledge: { content: '母文档', confirmed: true } },
    }),
    '1 条卖点 · 含规格 · 含价格口径 · 引用 1 项素材 · 含已验证知识库原件 · 三步分析 1/3 已确认',
  )
  assert.equal(model.archiveDefaultBaseName('  a/b:c*d?e"f<g>h|i\r\nj  ', '产品资料'), 'a_b_c_d_e_f_g_h_i_j')
  assert.equal(model.archiveDefaultBaseName('   ', '产品资料'), '产品资料')
})

test('product-hub archive markdown and knowledge errors keep honest boundaries', () => {
  const form = model.normalizeProductForm({
    name: ' 春茶杯 ',
    sellingPoints: [
      { id: 'sp1', text: '陶瓷内胆', evidence: '检测报告' },
      { id: 'sp2', text: '', evidence: '' },
    ],
    materialRefIds: ['m1'],
    knowledgeDoc: { rel: '01/母文档.md', hash: 'h', revision: 2, libraryId: 'lib' },
  })
  const markdown = model.buildProductArchiveMarkdown(form, { id: 'p1', label: '春茶礼盒', version: 'v2' })
  for (const expected of [
    '# 春茶杯',
    '> 由产品中心草稿显式保存到当前空间知识库；未填写的字段保留为“待补充”，不自动推断或编造。',
    '- 规格参数：（待补充）',
    '- 价格口径：（待补充）',
    '- 证书 / 资质：（待补充）',
    '- 来源产品引用：春茶礼盒（ID p1 · 版本 v2）',
    '- 草稿引用素材 ID：m1',
    '- 已验证知识库原件（更新前）：01/母文档.md',
    '### 1. 陶瓷内胆',
    '- 依据：检测报告',
  ]) {
    assert.ok(markdown.includes(expected), `archive markdown missing: ${expected}`)
  }
  assert.equal(markdown.includes('（卖点描述待补充）'), false)
  assert.ok(markdown.endsWith('\n'))
  assert.equal(markdown.endsWith('\n\n'), false)
  const empty = model.buildProductArchiveMarkdown(model.normalizeProductForm(null), null)
  assert.ok(empty.includes('# 未命名产品'))
  assert.ok(empty.includes('- （待补充）'))
  assert.equal(empty.includes('来源产品引用'), false)

  assert.ok(model.describeKnowledgeError({ code: 'HASH_CONFLICT' }, 'update').includes('HASH_CONFLICT'))
  assert.ok(model.describeKnowledgeError({ code: 'HASH_CONFLICT' }, 'update').includes('未覆盖原件'))
  assert.ok(model.describeKnowledgeError({ code: 'NETWORK_ERROR' }, 'create').includes('连接不到当前空间的知识库服务'))
  assert.ok(model.describeKnowledgeError({ code: 'ALREADY_EXISTS' }, 'create').includes('ALREADY_EXISTS'))
  assert.equal(
    model.describeKnowledgeError(new Error('boom'), 'create'),
    '保存到知识库失败：boom；当前表单已保留。',
  )
  assert.equal(
    model.describeKnowledgeError(new Error('boom'), 'update'),
    '更新知识库原件失败：boom；当前表单已保留。',
  )
  assert.ok(model.describeKnowledgeError({ status: 0 }, 'create').includes('连接不到当前空间的知识库服务'))

  const receipt = { rel: '01/母文档.md', hash: 'h', revision: 2, libraryId: 'lib' }
  assert.deepEqual(model.verifiedDocFromReceipt(receipt), receipt)
  assert.throws(() => model.verifiedDocFromReceipt({}), /保存回执缺少位置、哈希、修订或知识库标识/)
})

test('product-hub outcome, request text and history helpers stay deterministic', () => {
  const suffix = '…（已按上限截断）'
  assert.equal(model.clampText('short', 10), 'short')
  const clamped = model.clampText('a'.repeat(40), 30)
  assert.equal(clamped, `${'a'.repeat(16)}${suffix}`)
  assert.equal(model.formatAnalysisTime(0), '')
  assert.equal(model.formatAnalysisTime(undefined), '')
  assert.equal(typeof model.formatAnalysisTime(1700000000000), 'string')
  assert.notEqual(model.formatAnalysisTime(1700000000000), '')

  const facts = model.buildProductFactsText({
    name: ' 春茶杯 ',
    sellingPoints: [{ id: 'sp1', text: ' 陶瓷内胆 ', evidence: ' 检测报告 ' }],
    specs: ' 400ml ',
    price: '',
    certificates: ' 专利 ',
    masterDocRef: '',
    materialRefIds: [],
  })
  assert.equal(facts, '产品名称：春茶杯\n规格参数：400ml\n证书/资质：专利\n核心卖点：陶瓷内胆\n卖点依据：检测报告')

  const analysis = model.normalizeAnalysisState({
    knowledge: { content: ' 母文档正文 ', confirmed: true },
    insights: { content: ' 未确认洞察 ', confirmed: false },
    position: { rawText: '定位正文' },
  })
  assert.equal(
    model.confirmedUpstreamText(analysis),
    '【已确认的产品知识母文档】\n母文档正文',
  )
  assert.ok(model.confirmedUpstreamText(analysis, 10).endsWith(suffix))
  const productText = model.positioningProductText(
    { ...model.normalizeProductForm({ name: '春茶杯', specs: '400ml' }), sellingPoints: [{ id: 'sp1', text: '轻量', evidence: '' }] },
    analysis,
  )
  assert.equal(
    productText,
    '产品名称：春茶杯\n规格参数：400ml\n核心卖点：轻量\n\n【已确认的产品知识母文档】\n母文档正文',
  )
  assert.equal(model.positioningProductText(model.normalizeProductForm(null), model.normalizeAnalysisState(null)), '')

  assert.equal(model.outcomeIssueOf({ status: 'completed' }, '生成'), null)
  assert.deepEqual(model.outcomeIssueOf({ status: 'cancelled', message: '用户取消' }, '生成'), {
    state: 'cancelled',
    message: '用户取消',
    tone: 'info',
  })
  assert.equal(model.outcomeIssueOf({ status: 'cancelled' }, '生成').message, '已取消本次生成；现有内容未改变。')
  assert.deepEqual(model.outcomeIssueOf({ status: 'failed', error: '网络断开' }, '生成'), {
    state: 'error',
    message: '执行失败：网络断开',
    tone: 'error',
  })
  assert.deepEqual(model.outcomeIssueOf({ status: 'accepted', message: '处理中' }, '生成'), {
    state: 'pending',
    message: '处理中',
    tone: 'info',
  })
  assert.equal(
    model.outcomeIssueOf({ status: 'processing' }, '生成').message,
    '官方执行尚未完成回填，请查看右侧会话；当前内容未被修改。',
  )

  const meta = model.analysisMetaOf(
    { status: 'completed', receiptId: 'r1', sessionId: 's1', turn: 2, seq: 4 },
    'knowledge',
  )
  assert.equal(typeof meta.generatedAt, 'number')
  assert.ok(meta.generatedAt > 0)
  assert.equal(meta.receiptId, 'r1')
  assert.equal(meta.sessionId, 's1')
  assert.equal(meta.turn, 2)
  assert.equal(meta.seq, 4)
  assert.equal(meta.mode, 'knowledge')
  assert.equal('mode' in model.analysisMetaOf({ status: 'completed' }, undefined), false)
  assert.deepEqual(model.aiSourceOf({ status: 'completed', receiptId: 'r1', sessionId: 's1', turn: 2, seq: 4 }), {
    kind: 'ai',
    runId: 'r1',
    sessionId: 's1',
    turn: 2,
    seq: 4,
  })
  assert.deepEqual(model.aiSourceOf({ status: 'completed' }), { kind: 'ai' })

  const skeleton0 = model.manualStageSkeleton(0, { ...model.normalizeProductForm({ name: ' 春茶杯 ' }) })
  assert.ok(skeleton0.startsWith('# 《春茶杯产品知识母文档》'))
  assert.ok(skeleton0.includes('- 文档类型：大健康产品知识母文档'))
  const skeleton1 = model.manualStageSkeleton(1, { ...model.normalizeProductForm(null) })
  assert.ok(skeleton1.startsWith('# 《未命名产品产品用户洞察确认卡》'))
  assert.ok(skeleton1.includes('- 产品名称：待补充'))
  assert.ok(skeleton1.includes('## 3. 核心消费场景'))
})

test('product table rows and columns keep rowKey, selection data and event isolation', () => {
  const hostProducts = [
    { id: 'p1', label: '春茶礼盒', version: 'v1' },
    { id: 'p2', label: '保温杯' },
  ]
  const rows = model.buildProductRows({
    drafts: {
      __new__: { ...options.EMPTY_PRODUCT_FORM, name: ' 新草稿 ' },
      p1: { ...options.EMPTY_PRODUCT_FORM, name: '春茶礼盒' },
    },
    versions: { __new__: 2, p1: 3 },
    filteredProducts: [hostProducts[1]],
    hostProducts,
  })
  assert.deepEqual(rows, [
    {
      key: '__new__',
      sourceId: '',
      ref: null,
      label: '新草稿',
      subtitle: '本地新建草稿',
      category: '未分类',
      spec: '未填写',
      meta: '本地草稿 · 版本 v2',
      status: '草稿',
    },
    {
      key: 'p2',
      sourceId: 'p2',
      ref: hostProducts[1],
      label: '保温杯',
      subtitle: '',
      category: '未分类',
      spec: '未填写',
      meta: '版本 v0',
      status: '产品档案',
    },
  ])
  const withDraft = model.buildProductRows({
    drafts: { p2: { ...options.EMPTY_PRODUCT_FORM, name: '保温杯' } },
    versions: { p2: 4 },
    filteredProducts: hostProducts,
    hostProducts,
  })
  assert.equal(withDraft[0].label, '新建产品草稿')
  assert.equal(withDraft[0].meta, '本地草稿 · 版本 v0')
  assert.equal(withDraft[1].meta, '版本 v0 · v1')
  assert.equal(withDraft[1].ref, hostProducts[0])
  assert.equal(withDraft[2].meta, '版本 v4')
  assert.equal(withDraft[2].status, '草稿', '无分析内容的本地草稿档案状态是草稿')

  assert.equal(columnsModule.productRowKey(rows[0]), '__new__')
  assert.equal(columnsModule.PRODUCT_TABLE_EMPTY_TEXT, '当前空间还没有产品；点「新建产品」粘贴介绍或添加资料即可开始。')

  const columns = columnsModule.buildProductColumns({
    hasDraft: (row) => row.key === 'p2',
    isSelected: () => false,
  })
  assert.deepEqual(columns.map((column) => [column.key, column.label, column.width]), [
    ['label', '产品名称', '280px'],
    ['category', '产品类别', '140px'],
    ['spec', '包装规格', '160px'],
    ['status', '档案状态', '130px'],
    ['actions', '操作', '90px'],
  ])
  for (const column of columns) {
    assert.equal('onClick' in column, false)
    assert.equal('onRowClick' in column, false)
    assert.equal('onSelect' in column, false)
  }
  const labelCell = renderToStaticMarkup(
    columns[0].render({ key: 'p1', sourceId: 'p1', ref: { id: 'p1', label: '春茶礼盒' }, label: '春茶礼盒', subtitle: '档案说明', category: '袋泡调味茶', spec: '5 g × 10 包', meta: '', status: '产品档案' }),
  )
  assert.ok(labelCell.includes('ph-productCell'))
  assert.ok(labelCell.includes('春茶礼盒'))
  assert.ok(labelCell.includes('档案说明'), '副标题展示在名称下方')
  const plainLabelCell = renderToStaticMarkup(
    columns[0].render({ key: '__new__', sourceId: '', ref: null, label: '新建产品草稿', subtitle: '', category: '未分类', spec: '未填写', meta: '', status: '草稿' }),
  )
  assert.equal(plainLabelCell.includes('ph-productCell__hint'), false)
  assert.equal(
    renderToStaticMarkup(columns[3].render(rows[0])),
    '<span class="ph-chip is-draft">草稿</span>',
  )
  assert.equal(
    renderToStaticMarkup(columns[3].render(withDraft[2])),
    '<span class="ph-chip is-draft">草稿</span>',
  )
  assert.equal(
    renderToStaticMarkup(columns[3].render(withDraft[1])),
    '<span class="ph-chip is-empty">产品档案</span>',
  )
})

test('StudioHost renders product-hub through the split modules (prototype list/archive/cards layout)', () => {
  const bare = renderHost({ pageId: 'product-hub', context: { spaceId: 'product-refactor-space' } })
  assert.ok(bare.includes('data-redesign-page="product-hub"'))
  assert.ok(bare.includes('data-studio-page="product-hub"'))
  assert.equal(bare.includes('data-studio-placeholder="true"'), false)
  for (const label of options.ANALYSIS_STEP_LABELS) assert.ok(bare.includes(label), `missing stage label: ${label}`)
  assert.ok(bare.includes('data-product-analysis-progress=""'))
  assert.ok(bare.includes('0/3 已确认'))
  // 阶段详情在弹窗内：初始 SSR 只渲染三张成果卡，不展开阶段正文/步骤条。
  assert.ok(bare.includes('data-product-summary-open="0"'))
  assert.equal(bare.includes('data-product-stage="0"'), false)
  assert.equal(bare.includes('data-product-stage="2"'), false)
  assert.equal(bare.includes('data-ns-ui="steps"'), false)
  assert.equal(bare.includes('data-product-position-generate'), false, '深入定位入口已删除')
  assert.ok(bare.includes('搜索产品'))
  assert.ok(bare.includes('点「新建产品」粘贴介绍或添加资料即可开始'))
  assert.ok(bare.includes('导入示例产品'), 'empty space offers manual seed import')

  const legacy = renderHost({ pageId: 'position', context: { spaceId: 'product-refactor-space' } })
  assert.ok(legacy.includes('data-redesign-page="product-hub"'))
  assert.ok(legacy.includes('data-studio-page="product-hub"'))
  for (const label of options.ANALYSIS_STEP_LABELS) assert.ok(legacy.includes(label), `legacy position missing: ${label}`)

  const products = [
    { id: 'p1', label: '春茶礼盒', version: 'v1' },
    { id: 'p2', label: '保温杯' },
  ]
  const withProducts = renderHost({
    pageId: 'product-hub',
    context: { spaceId: 'product-refactor-space', products },
  })
  assert.ok(withProducts.includes('data-ns-ui="table"'))
  for (const label of ['新建产品草稿', '春茶礼盒', '保温杯']) {
    assert.ok(withProducts.includes(label), `missing product row: ${label}`)
  }
  assert.ok(withProducts.includes('产品类别'))
  assert.ok(withProducts.includes('包装规格'))
  assert.ok(withProducts.includes('档案状态'))
  assert.equal((withProducts.match(/>查看</g) ?? []).length, 2, 'non-selected rows show 查看 action')
  assert.equal((withProducts.match(/>当前</g) ?? []).length, 1, 'selected row shows 当前 action')
  assert.equal((withProducts.match(/<tr[^>]*aria-selected="true"/g) ?? []).length, 1)
  assert.equal((withProducts.match(/<span class="ph-chip is-draft">/g) ?? []).length, 1)
  assert.equal((withProducts.match(/<span class="ph-chip is-empty">/g) ?? []).length, 2)

  const preselected = renderHost({
    pageId: 'product-hub',
    context: {
      spaceId: 'product-refactor-space',
      projectId: 'project-a',
      products,
      materials: [
        { id: 'm1', label: '检测报告', version: 'v2' },
        { id: 'm2', label: '专利证书' },
      ],
      prefill: { productRefId: 'p1', params: { materialIds: 'm1,m9' } },
    },
  })
  assert.equal((preselected.match(/<tr[^>]*aria-selected="true"/g) ?? []).length, 1)
  const selectedRow = preselected.match(/<tr[^>]*aria-selected="true"[^>]*>[\s\S]*?<\/tr>/)?.[0] ?? ''
  assert.ok(selectedRow.includes('春茶礼盒'), 'preselected product row must be the only selected row')
  assert.equal(selectedRow.includes('保温杯'), false)
  assert.equal((preselected.match(/<span class="ph-chip is-draft">/g) ?? []).length, 2)
  assert.equal((preselected.match(/<span class="ph-chip is-empty">/g) ?? []).length, 1)
  // 素材引用与产品字段收进「补充资料」弹窗，初始 SSR 不渲染弹窗内容。
  assert.ok(preselected.includes('data-product-open-supplement=""'))
  assert.equal(preselected.includes('编辑产品草稿'), false)
  assert.ok(preselected.includes('data-product-profile-state=""'))
})

test('product-hub split modules keep columns/list, archive and seed-import wiring', () => {
  const page = read(`${RESTORED_DIR}/product-hub.tsx`)
  const draftHook = read(`${RESTORED_DIR}/product-hub/hooks/useProductDraft.ts`)
  const listPanel = read(`${RESTORED_DIR}/product-hub/views/ProductListPanel.tsx`)
  const archiveHook = read(`${RESTORED_DIR}/product-hub/hooks/useProductArchive.ts`)
  const archiveDialog = read(`${RESTORED_DIR}/product-hub/views/ProductArchiveDialog.tsx`)
  const seedHook = read(`${RESTORED_DIR}/product-hub/hooks/useProductSeedImport.ts`)
  assert.match(page, /from '\.\/product-hub\/options\.ts'/)
  assert.match(page, /from '\.\/product-hub\/model\.ts'/)
  assert.match(page, /from '\.\/product-hub\/views\/ProductListPanel\.tsx'/)
  assert.match(listPanel, /from '\.\.\/columns\.tsx'/)
  assert.match(draftHook, /from '\.\.\/options\.ts'/)
  assert.match(draftHook, /from '\.\.\/model\.ts'/)
  for (const moved of [
    'const EMPTY_PRODUCT_FORM',
    'const ANALYSIS_STEP_LABELS',
    'const STAGE_DOC_LABELS',
    'const POSITION_CHAPTERS',
    'const ANALYSIS_PROMPTS',
    'function normalizeAnalysisState',
    'function normalizeProductForm',
    'function parsePositionChapters',
    'function buildProductArchiveMarkdown',
    'function describeKnowledgeError',
    'function extractVerifiedKnowledgeDoc',
    'function outcomeIssueOf',
  ]) {
    assert.equal(page.includes(moved), false, `page still defines ${moved}`)
  }
  assert.match(listPanel, /buildProductColumns\(\{/)
  assert.match(listPanel, /rowKey=\{productRowKey\}/)
  assert.match(listPanel, /emptyText=\{PRODUCT_TABLE_EMPTY_TEXT\}/)
  assert.ok(page.includes('if (row.sourceId !== state.sourceId) selectSource(row.sourceId, row.ref)'))
  assert.ok(page.includes('<StudioModalOverlay'))
  assert.ok(archiveDialog.includes('<StudioModalOverlay'))
  assert.ok(archiveHook.includes('createStudioKnowledgeClient().saveArchiveDocument(input)'))
  assert.equal(page.includes('position:generate'), false, '深入定位执行入口已删除')
  assert.equal(page.includes('position:rewrite'), false)
  assert.ok(seedHook.includes("from '../seed-import.ts'"))
  assert.ok(seedHook.includes('runSeedImport'))
  assert.ok(page.includes('seedImport.runSeedImport'))
  const columnsSource = read(`${RESTORED_DIR}/product-hub/columns.tsx`)
  assert.equal(/\bonClick\b|\bonRowClick\b|\bactions\s*:/.test(columnsSource), false)
  const positionSource = read(`${RESTORED_DIR}/position.tsx`)
  assert.ok(positionSource.includes("from './product-hub.tsx'"))
})
