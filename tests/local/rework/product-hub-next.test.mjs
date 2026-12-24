/**
 * 产品中心 v3 §6：自由输入识别 → 逐项确认、三份独立档案、结构化洞察门控。
 *
 * 纯逻辑/契约/组件 SSR 测试；不调用真实模型。真实官方会话执行只在浏览器层面
 * 用合成 adapter 验证调用桥与调用参数，不能当作真实模型已测。
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { strategyDomain } from '../../../shared/studio-domains/strategy.ts'
import { resolveStudioAction } from '../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'
import { studioInput, validateStudioOutput } from '../../../shared/studio-action-validation.ts'
import { studioSkillBuild } from '../../../scripts/studio-skills.mjs'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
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
const extraction = await loadModule('product-hub/extraction.ts')
const artifacts = await loadModule('product-hub/artifacts.ts')
const markdown = await loadModule('product-hub/markdown.ts')
const insightView = await loadModule('product-hub/insight-report.tsx')
const summaryCards = await loadModule('product-hub/summary-cards.tsx')
const intakePanel = await loadModule('product-hub/extraction-panel.tsx')
const seedImport = await loadModule('product-hub/seed-import.ts')
const studioUi = await loadModule('../index.ts')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const SOURCE = [
  '产品名称：晨雾保温杯',
  '容量：450ml 陶瓷内胆',
  '日常价 129 元，活动价 99 元。',
  '检测报告：GB 4806 食品接触检测合格',
  '卖点：陶瓷内胆不串味，杯盖可拆洗。',
].join('\n')

const EXTRACT_FIELDS = [
  { field: 'name', value: '晨雾保温杯', quote: '产品名称：晨雾保温杯' },
  { field: 'specs', value: '450ml 陶瓷内胆', quote: '容量：450ml 陶瓷内胆' },
  { field: 'price', value: '日常价 129 元，活动价 99 元', quote: '日常价 129 元，活动价 99 元。' },
  { field: 'certificates', value: 'GB 4806 食品接触检测合格', quote: '检测报告：GB 4806 食品接触检测合格' },
  { field: 'sellingPoint', value: '陶瓷内胆不串味', quote: '陶瓷内胆不串味' },
]

const { action: extractAction } = resolveStudioAction('product-hub:extract', STUDIO_SKILLS)
const { action: insightsAction } = resolveStudioAction('product-hub:insights', STUDIO_SKILLS)
const INSIGHT_INPUT = { productText: '产品事实', targetText: '已确认母文档' }
const INSIGHT_DOCUMENT = `# 《晨雾保温杯产品用户洞察确认卡》\n\n${'洞察正文'.repeat(40)}`

function decodeExtraction(fields, source = SOURCE) {
  return validateStudioOutput(
    extractAction,
    studioInput(extractAction, { productText: source }),
    JSON.stringify({ fields }),
  )
}

function decodeInsight(data) {
  return validateStudioOutput(
    insightsAction,
    studioInput(insightsAction, INSIGHT_INPUT),
    JSON.stringify(data),
  )
}

test('product-hub:extract is declared, pinned and generated from the Skill source', () => {
  const { action, skill } = resolveStudioAction('product-hub:extract', STUDIO_SKILLS)
  assert.equal(action.pageId, 'product-hub')
  assert.equal(action.skillName, 'no996-studio-product-extract')
  assert.equal(action.output, 'product-extract')
  assert.equal(action.capability, 'strategy')
  assert.equal(action.kind, 'skill-ai')
  assert.equal(action.adoption.mode, 'candidate')
  assert.deepEqual([...action.required], ['productText'])
  assert.ok(action.inputs.includes('productText'))
  assert.equal(skill.name, 'no996-studio-product-extract')
  assert.equal(skill.actionId, 'product-hub:extract')
  assert.equal(skill.outputContract, 'product-extract')
  const definitions = studioSkillBuild()
  assert.equal(definitions.length, STUDIO_SKILLS.length)
  const definition = definitions.find((item) => item.name === 'no996-studio-product-extract')
  assert.ok(definition, 'generated skill definitions must include the extract Skill')
  assert.ok(definition.content.includes('"fields"'))
  assert.ok(definition.content.includes('quote'))
  assert.ok(definition.content.includes('不要猜测'))
  // 清单只能由脚本生成：--check 与源码清单一致（studioSkillBuild 非写入模式会比对）。
  const manifestSource = readFileSync(resolve(repoRoot, 'shared/studio-skill-manifest.ts'), 'utf8')
  assert.ok(manifestSource.includes('"name": "no996-studio-product-extract"'))
})

test('extract contract: only existing saveable fields with verbatim evidence', () => {
  const items = decodeExtraction(EXTRACT_FIELDS)
  assert.equal(items.length, 1)
  assert.deepEqual(JSON.parse(items[0]), { fields: EXTRACT_FIELDS })
  assert.match(items[0], /"field":"name"/)
  // 什么都没识别到：候选为空但结果合法，页面显示未识别且不改草稿。
  assert.deepEqual(JSON.parse(decodeExtraction([])[0]), { fields: [] })

  // 空字段集合也是合法 JSON 对象；domain 函数直接给出同样结果。
  assert.deepEqual(JSON.parse(strategyDomain['product-hub:extract'].validate({ fields: [] }, { productText: SOURCE })[0]), {
    fields: [],
  })

  const badCases = [
    // 依据不是原文逐字片段
    [{ ...EXTRACT_FIELDS[0], quote: '市场上最保温的杯子' }],
    // 不存在的可保存字段
    [{ ...EXTRACT_FIELDS[0], field: 'category' }],
    // 重复的单值字段
    [EXTRACT_FIELDS[0], EXTRACT_FIELDS[0]],
    // 重复的卖点
    [EXTRACT_FIELDS[4], { ...EXTRACT_FIELDS[4], quote: '杯盖可拆洗' }],
    // 额外键
    [{ ...EXTRACT_FIELDS[0], confidence: 0.9 }],
    // 缺少依据
    [{ field: 'name', value: '晨雾保温杯' }],
    // 占位词
    [{ field: 'specs', value: '暂无', quote: '容量：450ml 陶瓷内胆' }],
    // 换行依据
    [{ field: 'sellingPoint', value: '组合卖点', quote: '陶瓷内胆不串味，杯盖可拆洗。\n卖点' }],
    // 卖点超过 120 字依据
    [{ field: 'sellingPoint', value: '长依据', quote: '卖点：陶瓷内胆不串味，杯盖可拆洗。' + '补'.repeat(120) }],
  ]
  for (const fields of badCases) {
    assert.throws(() => decodeExtraction(fields), /INVALID_OUTPUT/)
  }
  assert.throws(
    () => decodeExtraction(Array.from({ length: 6 }, (_, index) => ({
      field: 'sellingPoint', value: `卖点${index}`, quote: '陶瓷内胆不串味',
    }))),
    /INVALID_OUTPUT/,
  )
  // 输入白名单：不可夹带额外字段或越界文本
  assert.throws(() => studioInput(extractAction, { productText: SOURCE, raw: 'x' }), /INVALID_INPUT/)
  assert.throws(() => studioInput(extractAction, { productText: 'x'.repeat(6001) }), /INVALID_INPUT/)
  assert.throws(() => studioInput(extractAction, {}), /INVALID_INPUT/)
})

test('insights contract: optional validated structure block, invalid structure rejected', () => {
  const report = {
    core: { audience: '久坐办公人群', needs: '随时喝到温水' },
    priorityAudiences: [{ name: '久坐办公人群', needs: '随时喝到温水', pains: '接水不方便' }],
    communication: { priority: '先讲便携与保温', mainline: '通勤到工位的一杯温水' },
  }
  const items = decodeInsight({ document: INSIGHT_DOCUMENT, insightReport: report })
  assert.equal(items.length, 2)
  assert.equal(items[0], INSIGHT_DOCUMENT)
  assert.deepEqual(JSON.parse(items[1]), report)
  // 只产出部分维度是允许的；缺失的键不补造
  const partial = decodeInsight({
    document: INSIGHT_DOCUMENT,
    insightReport: { core: { audience: '久坐办公人群' } },
  })
  assert.equal(partial.length, 2)
  assert.deepEqual(JSON.parse(partial[1]), { core: { audience: '久坐办公人群' } })
  // 旧版/缺省结构字段：仍接受原文档，但不会凭空出现结构化块
  assert.equal(decodeInsight({ document: INSIGHT_DOCUMENT }).length, 1)
  // 文档低于最小实质长度或结构不是对象都拒绝
  for (const bad of [
    { document: INSIGHT_DOCUMENT, insightReport: '不是对象' },
    { document: INSIGHT_DOCUMENT, insightReport: { extra: '未知块' } },
    { document: INSIGHT_DOCUMENT, insightReport: { core: { unknown: '未知字段' } } },
    { document: INSIGHT_DOCUMENT, insightReport: { core: { audience: '一' } } },
    { document: INSIGHT_DOCUMENT, insightReport: { core: { audience: '暂无' } } },
    { document: INSIGHT_DOCUMENT, insightReport: { priorityAudiences: [] } },
    { document: INSIGHT_DOCUMENT, insightReport: { priorityAudiences: [{ name: '人群', needs: '需求' }] } },
    { document: INSIGHT_DOCUMENT, insightReport: { communication: { priority: '' } } },
    { document: INSIGHT_DOCUMENT, extra: true },
  ]) {
    assert.throws(() => decodeInsight(bad), /INVALID_OUTPUT/)
  }
})

test('normalizers keep only verified intake, artifact receipts and structured fields', () => {
  const normalized = model.normalizeProductForm({
    name: '旧名称',
    intake: {
      text: SOURCE,
      updatedAt: 123,
      lastAccepted: {
        at: 456,
        sessionId: 'sess-extract',
        receiptId: 'rec-extract',
        fields: [
          { field: 'name', value: '晨雾保温杯', quote: '产品名称：晨雾保温杯' },
          { field: 'bogus', value: 'x', quote: 'y' },
          { field: 'specs', value: '', quote: '空值' },
        ],
      },
    },
    artifactDocs: {
      knowledge: { rel: '02-项目资料/晨雾-产品知识母文档.md', hash: 'h', revision: 3, libraryId: 'lib' },
      insights: { rel: 'x', hash: '', revision: 0, libraryId: 'lib' },
      points: null,
    },
    analysis: {
      insights: {
        content: '洞察正文',
        origin: 'ai',
        meta: { generatedAt: 10 },
        confirmed: false,
        report: {
          core: { audience: '久坐办公人群', bogus: '应该丢弃' },
          priorityAudiences: [{ name: '久坐办公人群', needs: '随时喝到温水', pains: '接水不方便' }, { name: '不完整' }],
          communication: { priority: '先讲便携与保温', unknown: 'x' },
          extra: '丢弃',
        },
      },
    },
  })
  assert.equal(normalized.intake.text, SOURCE)
  assert.equal(normalized.intake.updatedAt, 123)
  assert.deepEqual(normalized.intake.lastAccepted.fields, [
    { field: 'name', value: '晨雾保温杯', quote: '产品名称：晨雾保温杯' },
  ])
  assert.deepEqual(Object.keys(normalized.artifactDocs), ['knowledge'])
  assert.equal(normalized.artifactDocs.knowledge.revision, 3)
  const report = normalized.analysis.insights.report
  assert.equal(report.core.audience, '久坐办公人群')
  assert.equal('bogus' in report.core, false)
  assert.equal(report.priorityAudiences.length, 1)
  assert.equal(report.communication.priority, '先讲便携与保温')
  assert.equal('extra' in report, false)
  assert.equal(model.normalizeProductIntake({ text: 'x'.repeat(7000), updatedAt: 1 }).text.length, 6000)
  assert.equal(model.normalizeProductIntake({ text: '   ', updatedAt: 1 }), null)
  assert.equal(model.normalizeProductIntake(null), null)
  assert.equal(JSON.stringify(model.normalizeProductForm({ name: '空产品' })).includes('"intake"'), false)
  assert.equal(JSON.stringify(model.normalizeProductForm({ name: '空产品' })).includes('"artifactDocs"'), false)
  // 自由输入作为事实来源之一进入阶段资料；没填写时不影响既有文本顺序。
  assert.ok(model.buildProductFactsText(normalized).includes('原始产品资料（未改写）：\n' + SOURCE))
  assert.equal(
    model.buildProductFactsText({
      name: '春茶杯', specs: '', price: '', certificates: '', masterDocRef: '', materialRefIds: [], sellingPoints: [],
    }),
    '产品名称：春茶杯',
  )
})

test('extraction candidates never overwrite until selected, and expire or switch safely', () => {
  const now = 1_700_000_000_000
  const base = model.normalizeProductForm({
    name: '旧名称',
    specs: '旧规格',
    price: '旧价格',
    certificates: '',
    sellingPoints: [{ id: 'sp-old', text: '已有卖点', evidence: '旧依据' }],
    intake: { text: SOURCE, updatedAt: 100 },
  })
  const batch = extraction.parseExtractionItems(
    [{ text: JSON.stringify({ fields: EXTRACT_FIELDS }) }],
    { requestId: 'req-1', productKey: 'p1', sourceText: SOURCE, now, sessionId: 'sess-1', receiptId: 'rec-1' },
  )
  assert.ok(batch)
  assert.equal(batch.candidates.length, 5)
  assert.equal(batch.candidates.every((candidate) => candidate.selected === false), true)
  assert.equal(batch.expiresAt, now + extraction.EXTRACTION_TTL_MS)
  assert.equal(extraction.extractionCurrentValue(base, 'name'), '旧名称')
  assert.equal(extraction.extractionCurrentValue(base, 'sellingPoint'), '')

  // 未确认任何字段：原表单对象原样返回。
  let result = extraction.applyExtractionSelection(base, batch, [], now + 1, 'p1')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'empty')
  assert.equal(result.form, base)
  assert.equal(base.name, '旧名称')

  // 只勾选名称与一条卖点：规格、价格、证书与已有卖点保持不变。
  const picked = batch.candidates.filter((candidate) => candidate.field === 'name' || candidate.field === 'sellingPoint')
  result = extraction.applyExtractionSelection(base, batch, picked.map((candidate) => candidate.id), now + 1, 'p1')
  assert.equal(result.ok, true)
  assert.equal(result.applied.length, 2)
  assert.equal(result.form.name, '晨雾保温杯')
  assert.equal(result.form.specs, '旧规格')
  assert.equal(result.form.price, '旧价格')
  assert.equal(result.form.certificates, '')
  assert.equal(result.form.sellingPoints.length, 2)
  assert.equal(result.form.sellingPoints[0].text, '已有卖点')
  assert.equal(result.form.sellingPoints[1].text, '陶瓷内胆不串味')
  assert.equal(result.form.sellingPoints[1].evidence, '陶瓷内胆不串味')
  assert.equal(result.form.intake.text, SOURCE, 'raw input must be preserved')
  assert.deepEqual(result.form.intake.lastAccepted.fields.map((field) => field.field), ['name', 'sellingPoint'])
  assert.equal(result.form.intake.lastAccepted.sessionId, 'sess-1')
  assert.equal(result.form.intake.lastAccepted.receiptId, 'rec-1')
  assert.equal(result.form.analysis, undefined)

  // 过期：即使勾选完整也不写回。
  result = extraction.applyExtractionSelection(base, batch, batch.candidates.map((c) => c.id), now + extraction.EXTRACTION_TTL_MS + 1, 'p1')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'expired')
  assert.equal(result.form.name, '旧名称')
  assert.equal(result.form.sellingPoints.length, 1)

  // 切换产品：旧候选不能回填到另一款产品。
  result = extraction.applyExtractionSelection(base, batch, batch.candidates.map((c) => c.id), now + 1, 'p2')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'switched')
  assert.equal(result.form.name, '旧名称')

  // 原始资料被修改：旧候选作废。
  const changed = model.normalizeProductForm({ ...base, intake: { text: SOURCE + '\n补充一句', updatedAt: 101 } })
  result = extraction.applyExtractionSelection(changed, batch, batch.candidates.map((c) => c.id), now + 1, 'p1')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'stale-source')
  assert.equal(result.form.name, '旧名称')

  // 卖点达到上限：其余字段仍可按勾选写入，超限的卖点跳过且不丢原有卖点。
  const full = model.normalizeProductForm({
    ...base,
    sellingPoints: Array.from({ length: 8 }, (_, index) => ({ id: `sp-${index}`, text: `卖点${index}`, evidence: '依据' })),
  })
  result = extraction.applyExtractionSelection(full, batch, picked.map((candidate) => candidate.id), now + 1, 'p1')
  assert.equal(result.ok, true)
  assert.equal(result.skipped, 1)
  assert.equal(result.form.name, '晨雾保温杯')
  assert.equal(result.form.sellingPoints.length, 8)

  // 解析器二次校验：非单一字段 JSON、额外键、原文不存在都整体作废。
  const meta = { requestId: 'req-2', productKey: 'p1', sourceText: SOURCE, now }
  assert.equal(extraction.parseExtractionItems([{ text: '不是 JSON' }], meta), null)
  assert.equal(extraction.parseExtractionItems([], meta), null)
  assert.equal(extraction.parseExtractionItems([{ text: '{}' }, { text: '{}' }], meta), null)
  assert.equal(extraction.parseExtractionItems([{ text: JSON.stringify({ fields: EXTRACT_FIELDS, extra: true }) }], meta), null)
  assert.equal(extraction.parseExtractionItems([{ text: JSON.stringify({ fields: [{ ...EXTRACT_FIELDS[0], quote: '不存在的原文' }] }) }], meta), null)
  assert.equal(extraction.parseExtractionItems([{ text: JSON.stringify({ fields: [{ ...EXTRACT_FIELDS[0], confidence: 1 }] }) }], meta), null)
})

test('three independent artifacts: fields, statuses, sources, archive readback and exports', () => {
  const knowledgeContent = [
    '# 《晨雾保温杯产品知识母文档》',
    '',
    '## 1. 产品一页总览',
    '',
    '晨雾保温杯，陶瓷内胆。',
    '',
    '## 2. 规格参数',
    '',
    '450ml。',
  ].join('\n')
  const insightsContent = [
    '# 《晨雾保温杯产品用户洞察卡》',
    '',
    '## 1. 一句话用户洞察',
    '',
    '给久坐办公人群一杯随手可得的温水。',
  ].join('\n')
  const position = model.normalizeAnalysisState({
    position: {
      rawText: Array.from({ length: 6 }, (_, index) => `## ${options.POSITION_CHAPTERS[index].title}\n\n第 ${index + 1} 章定位内容。`).join('\n\n'),
      meta: { generatedAt: 3000, sessionId: 'sess-pos' },
    },
  }).position
  const form = model.normalizeProductForm({
    name: '晨雾保温杯',
    specs: '450ml',
    sellingPoints: [{ id: 'sp1', text: '陶瓷内胆不串味', evidence: '陶瓷内胆不串味' }],
    intake: { text: SOURCE, updatedAt: 100 },
    artifactDocs: {
      knowledge: { rel: '02-项目资料/晨雾-产品知识母文档.md', hash: 'a'.repeat(64), revision: 3, libraryId: 'lib-1' },
    },
    analysis: {
      knowledge: {
        content: knowledgeContent,
        origin: 'ai',
        meta: { generatedAt: 1000, sessionId: 'sess-k', receiptId: 'rec-k' },
        confirmed: true,
        confirmedAt: 1100,
      },
      insights: {
        content: insightsContent,
        origin: 'ai',
        meta: { generatedAt: 2000, sessionId: 'sess-i' },
        confirmed: true,
        confirmedAt: 2100,
        report: {
          core: { audience: '久坐办公人群' },
          priorityAudiences: [{ name: '久坐办公人群', needs: '随时喝到温水', pains: '接水不方便' }],
          communication: { priority: '先讲便携与保温' },
        },
      },
      position,
      positionConfirmed: true,
      positionConfirmedAt: 3100,
      activeStep: 2,
    },
  })
  // 旧稿的 positionConfirmed 只保留原定位；卖点需独立确认记录。
  assert.equal(form.analysis.positionConfirmed, true)
  assert.equal(form.analysis.sellingPointsConfirmed, false)
  assert.equal(form.analysis.sellingPointsNeedsReview, true)
  const legacyArtifact = artifacts.buildProductArtifacts(form, null).points
  assert.equal(legacyArtifact.confirmed, false)
  assert.equal(legacyArtifact.statusLabel, '待复核')
  assert.equal(legacyArtifact.stateTone, 'warn')
  assert.ok(legacyArtifact.markdown.includes('旧稿迁移：此前确认记录不作为卖点已确认'))
  const { sellingPointsNeedsReview: _legacyReview, ...legacyAnalysis } = form.analysis
  const confirmation = model.buildSellingPointsConfirmation(form, legacyAnalysis, 3200)
  assert.ok(confirmation)
  const confirmedForm = model.normalizeProductForm({
    ...form,
    analysis: {
      ...legacyAnalysis,
      sellingPointsConfirmed: true,
      sellingPointsConfirmedAt: 3200,
      sellingPointsConfirmation: confirmation,
    },
  })
  const built = artifacts.buildProductArtifacts(confirmedForm, { id: 'p1', label: '晨雾保温杯', version: 'v2' })
  assert.deepEqual(Object.keys(built), ['knowledge', 'insights', 'points'])
  assert.deepEqual([built.knowledge.title, built.insights.title, built.points.title], [...options.ARTIFACT_TITLES])
  assert.equal(new Set([built.knowledge.fileName, built.insights.fileName, built.points.fileName]).size, 3)

  // 1) 产品知识母文档
  assert.equal(built.knowledge.produced, true)
  assert.equal(built.knowledge.confirmed, true)
  assert.equal(built.knowledge.statusLabel, '已确认')
  assert.equal(built.knowledge.archived, true)
  assert.equal(built.knowledge.archiveLabel, '已入库 · 修订 3')
  assert.equal(built.knowledge.fileName, '晨雾保温杯-产品知识母文档.md')
  assert.ok(built.knowledge.markdown.startsWith(knowledgeContent))
  assert.ok(built.knowledge.markdown.includes('## 附：原始输入（来源，未经模型改写）'))
  assert.ok(built.knowledge.markdown.includes('官方会话 sess-k'))
  assert.ok(built.knowledge.markdown.includes('02-项目资料/晨雾-产品知识母文档.md'))

  // 2) 产品用户洞察确认卡：正文 + 经校验结构化字段（缺失维度不编造）
  assert.equal(built.insights.produced, true)
  assert.equal(built.insights.confirmed, true)
  assert.equal(built.insights.fileName, '晨雾保温杯-产品用户洞察确认卡.md')
  assert.ok(built.insights.markdown.startsWith(insightsContent))
  assert.ok(built.insights.markdown.includes('结构化洞察字段（经校验）'))
  assert.ok(built.insights.markdown.includes('核心人群：久坐办公人群'))
  assert.ok(built.insights.markdown.includes('核心需求：本次未产出'))
  assert.ok(built.insights.markdown.includes('**久坐办公人群** — 需求：随时喝到温水；痛点：接水不方便'))
  assert.ok(built.insights.markdown.includes('沟通优先级：先讲便携与保温'))
  assert.ok(built.insights.markdown.includes('购买阻力：本次未产出'))
  assert.equal(built.insights.archived, false)
  assert.equal(built.insights.archiveLabel, '未入库')

  // 3) 核心卖点确认卡：已采用卖点/依据与确认状态（深入定位已退出卖点卡，不再并入六章）
  assert.equal(built.points.produced, true)
  assert.equal(built.points.confirmed, true)
  assert.equal(built.points.statusLabel, '已确认')
  assert.equal(built.points.fileName, '晨雾保温杯-核心卖点确认卡.md')
  assert.ok(built.points.markdown.startsWith('# 《晨雾保温杯核心卖点确认卡》'))
  assert.ok(built.points.markdown.includes('陶瓷内胆不串味'))
  assert.ok(built.points.markdown.includes('依据：陶瓷内胆不串味'))
  assert.equal(built.points.markdown.includes('第 1 章 产品与定位'), false, '定位六章不再并入卖点确认卡')
  assert.equal(built.points.markdown.includes('定位官方会话 sess-pos'), false)
  assert.ok(built.points.markdown.includes('确认状态：已确认'))
  assert.ok(built.points.markdown.includes('已采用核心卖点 1 条'))

  // 三张独立档案：未产出的不导出、不假装已入库
  const empty = artifacts.buildProductArtifacts(model.normalizeProductForm(null), null)
  for (const key of ['knowledge', 'insights', 'points']) {
    assert.equal(empty[key].produced, false)
    assert.equal(empty[key].markdown, '')
    assert.equal(empty[key].archiveLabel, '未入库')
    assert.equal(empty[key].statusLabel, '未产出')
  }
  assert.equal(artifacts.downloadMarkdownFile('x.md', '内容'), false, 'SSR/node cannot download; caller must report honestly')

  // 洞察缺结构化报告时：文档仍导出，但明确标注本次未产出
  const noReport = model.normalizeProductForm({
    ...form,
    analysis: { ...form.analysis, insights: { ...form.analysis.insights, report: undefined } },
  })
  const noReportArtifacts = artifacts.buildProductArtifacts(noReport, null)
  assert.ok(noReportArtifacts.insights.markdown.includes('本次未产出经校验的结构化字段'))
  assert.ok(noReportArtifacts.insights.markdown.includes('- 核心人群：本次未产出'))
  assert.ok(artifacts.insightReportMarkdown(null).includes('优先人群及需求 / 痛点'))
  assert.ok(artifacts.insightReportMarkdown(null).includes('建议主线：本次未产出'))

  // 旧定位过期标记只是历史数据，不影响独立的卖点确认与档案状态。
  const stale = model.normalizeProductForm({
    ...confirmedForm,
    analysis: { ...confirmedForm.analysis, positionStale: true, positionConfirmed: false },
  })
  const positionStaleArtifact = artifacts.buildProductArtifacts(stale, null).points
  assert.equal(positionStaleArtifact.statusLabel, '已确认')
  assert.equal(positionStaleArtifact.confirmed, true)
  assert.equal(positionStaleArtifact.stateTone, 'ok')
  assert.equal(positionStaleArtifact.markdown.includes('深入定位'), false)

  // 上游文档变更后卖点确认失效并标过期；未确认的只显示待确认/待复核。
  const stalePoints = model.normalizeProductForm({
    ...confirmedForm,
    analysis: {
      ...confirmedForm.analysis,
      sellingPointsConfirmed: false,
      sellingPointsStale: true,
    },
  })
  const staleArtifact = artifacts.buildProductArtifacts(stalePoints, null).points
  assert.equal(staleArtifact.statusLabel, '上游已更新')
  assert.equal(staleArtifact.confirmed, false)
  assert.equal(staleArtifact.stateTone, 'warn')
  assert.ok(staleArtifact.markdown.includes('上游已更新：请重新核对核心卖点并重新确认阶段 3。'))
  assert.equal(artifacts.buildProductArtifacts(model.normalizeProductForm({ name: '仅有名称' }), null).points.produced, false)

  // 章节视图只按已有 Markdown 标题切分，不从纯文本编造章节。
  const sections = markdown.splitMarkdownSections('# 标题\n\n## 甲\n\n内容一\n\n## 乙\n\n内容二')
  assert.deepEqual(sections.map((section) => [section.heading, section.content]), [
    ['标题', ''], ['甲', '内容一'], ['乙', '内容二'],
  ])
  assert.deepEqual(markdown.splitMarkdownSections('纯文本').map((section) => section.heading), ['全文'])
  assert.deepEqual(markdown.splitMarkdownSections('   '), [])
})

test('SSR: structured report only renders validated fields and marks missing dimensions', () => {
  const validated = renderToStaticMarkup(React.createElement(insightView.InsightReportView, {
    report: {
      core: { audience: '久坐办公人群' },
      priorityAudiences: [{ name: '久坐办公人群', needs: '随时喝到温水', pains: '接水不方便' }],
      communication: { priority: '先讲便携与保温' },
    },
  }))
  assert.ok(validated.includes('data-insight-report="validated"'))
  assert.ok(validated.includes('核心人群'))
  assert.ok(validated.includes('久坐办公人群'))
  assert.ok(validated.includes('>需求：</span>随时喝到温水'))
  assert.ok(validated.includes('>痛点：</span>接水不方便'))
  assert.match(validated, /data-insight-field="needs" data-insight-produced="false"/)
  assert.match(validated, /data-insight-field="valueProposition" data-insight-produced="false"/)
  assert.match(validated, /data-insight-field="decisionBarriers" data-insight-produced="false"/)
  assert.ok(validated.includes('本次未产出'))
  // 没有产出的字段不能从人群/优先级文本关键词拼出来
  assert.equal(validated.includes('核心需求：先讲便携与保温'), false)

  const empty = renderToStaticMarkup(React.createElement(insightView.InsightReportView, {}))
  assert.ok(empty.includes('data-insight-report="empty"'))
  assert.ok(empty.includes('本次未产出经校验的结构化字段；上方文档全文可逐字核对。'))
  assert.match(empty, /data-insight-field="audience" data-insight-produced="false"/)
  assert.ok(empty.includes('data-insight-missing="audiences"'))
  assert.equal(empty.includes('data-insight-produced="true"'), false)
})

test('SSR: extraction candidates show evidence and stay unconfirmed until explicit selection', () => {
  const batch = extraction.parseExtractionItems(
    [{ text: JSON.stringify({ fields: EXTRACT_FIELDS.slice(0, 2).concat(EXTRACT_FIELDS.slice(4)) }) }],
    { requestId: 'req-ssr', productKey: '', sourceText: SOURCE, now: 1000 },
  )
  const withSelection = {
    ...batch,
    candidates: batch.candidates.map((candidate, index) => ({ ...candidate, selected: index === 0 })),
  }
  const html = renderToStaticMarkup(React.createElement(intakePanel.ProductIntakePanel, {
    text: SOURCE,
    maxLength: 6000,
    connected: true,
    unavailableReason: '',
    runState: 'completed',
    runMessage: '已返回 3 个候选，尚未写入草稿',
    batch: withSelection,
    existingValueOf: () => '旧名称',
    onTextChange() {}, onExtract() {}, onCancel() {}, onToggle() {}, onUpdate() {},
    onSelectAll() {}, onApply() {}, onDismiss() {},
  }))
  assert.ok(html.includes('自由输入产品资料'))
  assert.ok(html.includes('data-product-extract-candidates="3"'))
  assert.ok(html.includes('尚未写入草稿'))
  assert.ok(html.includes('原文依据：'))
  assert.ok(html.includes('产品名称：晨雾保温杯'))
  assert.ok(html.includes('陶瓷内胆不串味'))
  assert.ok(html.includes('当前草稿：旧名称（勾选并确认后将替换为上方候选）'))
  assert.ok(html.includes('确认写入所选（1）'))
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 3)
  assert.equal((html.match(/ checked=""/g) ?? []).length, 1, 'only explicitly selected candidate is checked')
  assert.ok(html.includes(SOURCE.split('\n')[0]))
})

test('SSR: product-hub page shows prototype layout (list, archive, cards) with stage details in dialogs', () => {
  const html = renderToStaticMarkup(React.createElement(studioUi.StudioHost, {
    pageId: 'product-hub',
    context: { spaceId: 'product-next-space' },
  }))
  assert.ok(html.includes('data-redesign-page="product-hub"'))
  // 新布局：自由输入/识别在「补充资料」弹窗内，SSR 初始不渲染（弹窗关闭）。
  assert.ok(html.includes('data-product-open-supplement=""'))
  assert.equal(html.includes('自由输入产品资料'), false)
  assert.equal(html.includes('data-product-stage-dialog'), false, '阶段详情默认在弹窗中，初始不展开')
  // 空空间且账本缺失：手动导入入口可见（自动导入只在真实浏览器 effect 中触发）。
  assert.ok(html.includes('导入示例产品'))
  assert.ok(html.includes('0/3 已确认'))
  for (const title of options.ARTIFACT_TITLES) {
    assert.ok(html.includes(title), `missing artifact title: ${title}`)
  }
  // 成果卡展示序按原型：母文档 → 核心卖点卡 → 用户洞察卡。
  const cardOrder = [...options.ARTIFACT_TITLES].sort((a, b) => html.indexOf(a) - html.indexOf(b))
  assert.deepEqual(cardOrder, [options.ARTIFACT_TITLES[0], options.ARTIFACT_TITLES[2], options.ARTIFACT_TITLES[1]])
  for (const key of ['knowledge', 'insights', 'selling-points']) {
    assert.ok(html.includes(`data-product-artifact-link="${key}"`))
    assert.ok(html.includes(`data-product-artifact-archive-state="${key}"`))
  }
  // 没有产出时不能出现导出/归档的假按钮，也不会显示“已入库”。
  assert.equal(/data-product-artifact-export=/.test(html), false)
  assert.equal(/data-product-artifact-archive=/.test(html), false)
  assert.equal(html.includes('已入库 · 修订'), false)
  // 三步标签只在阶段弹窗内；页面首屏是列表 + 档案 + 三卡。
  assert.ok(html.includes('data-product-summary-open="0"'))
  assert.equal(html.includes('data-product-stage="0"'), false)
  assert.equal(html.includes('data-product-stage="2"'), false)
  assert.equal(html.includes('data-product-position-generate'), false, '深入定位入口已删除')

  // 摘要卡独立导出/归档入口只对已产出档案提供。
  const summaries = renderToStaticMarkup(React.createElement(summaryCards.ProductStageSummaries, {
    items: [
      { step: 0, title: options.ARTIFACT_TITLES[0], stateLabel: '已确认', stateTone: 'ok', excerpt: '母文档', active: true, locked: false, produced: true, archived: true, archiveLabel: '已入库 · 修订 3', onExport() {}, onArchive() {} },
      { step: 1, title: options.ARTIFACT_TITLES[1], stateLabel: '待生成', stateTone: 'empty', excerpt: '洞察', active: false, locked: true, gateMessage: '先确认', produced: false, archived: false, archiveLabel: '未入库' },
      { step: 2, title: options.ARTIFACT_TITLES[2], stateLabel: '待生成', stateTone: 'empty', excerpt: '卖点', active: false, locked: true, produced: false, archived: false, archiveLabel: '未入库' },
    ],
    onOpen() {},
    onOpenPrev() {},
  }))
  assert.match(summaries, /data-product-artifact-export="knowledge"/)
  assert.match(summaries, /data-product-artifact-archive="knowledge"/)
  assert.equal(summaries.includes('data-product-artifact-export="insights"'), false)
  assert.ok(summaries.includes('已入库 · 修订 3'))
  assert.equal((summaries.match(/未产出/g) ?? []).length >= 2, true)
})

test('seed ledger: write/read roundtrip, corrupt data and tombstones stay safe', () => {
  const store = new Map()
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, value) },
    removeItem: (key) => { store.delete(key) },
  }
  assert.equal(seedImport.readSeedLedger('scope-a', storage), null, 'no ledger yet')
  const ledger = { ...seedImport.emptySeedLedger(1000), seedIds: ['seed-1'] }
  assert.equal(seedImport.writeSeedLedger('scope-a', ledger, storage), true)
  assert.ok(store.has(seedImport.seedLedgerKey('scope-a')), 'key contains scopeKey')
  assert.deepEqual(seedImport.readSeedLedger('scope-a', storage), ledger)
  assert.equal(seedImport.readSeedLedger('scope-b', storage), null, 'ledger isolated by scopeKey')
  store.set(seedImport.seedLedgerKey('scope-a'), '{broken json')
  assert.equal(seedImport.readSeedLedger('scope-a', storage), null, 'corrupt ledger is ignored')
  const tombstoned = seedImport.recordSeedTombstone(ledger, 'seed-1')
  assert.deepEqual(tombstoned.seedIds, [])
  assert.deepEqual(tombstoned.tombstones, ['seed-1'])
  assert.deepEqual(seedImport.recordSeedTombstone(tombstoned, 'seed-1').tombstones, ['seed-1'], 'tombstone idempotent')
})

test('seed import plan: empty space creates three, ledger/host-name/seed-draft dedupe', () => {
  const emptyPlan = seedImport.planSeedImport({ ledger: null, drafts: {}, hostNames: [] })
  assert.deepEqual(emptyPlan.create.map((entry) => entry.seed.id), [
    'mengzhixiang-ganoderma-casein-drink',
    'jiuqu-ganoderma-tea',
    'cistanche-sea-cucumber-peptide-drink',
  ])
  assert.deepEqual(emptyPlan.retryKnowledge, [])
  const allIds = emptyPlan.create.map((entry) => entry.seed.id)
  const ledgered = seedImport.planSeedImport({
    ledger: { version: '1.0.0', importedAt: 1, seedIds: allIds, tombstones: [] },
    drafts: {},
    hostNames: [],
  })
  assert.deepEqual(ledgered.create, [], 'ledger seedIds skip re-import')
  const tombstoned = seedImport.planSeedImport({
    ledger: { version: '1.0.0', importedAt: 1, seedIds: [], tombstones: [allIds[1]] },
    drafts: {},
    hostNames: [],
  })
  assert.deepEqual(tombstoned.create.map((entry) => entry.seed.id), [allIds[0], allIds[2]], 'tombstoned seed never resurrects')
  const sameName = seedImport.planSeedImport({ ledger: null, drafts: {}, hostNames: ['梦芝享灵芝酪蛋白肽发酵饮'] })
  assert.deepEqual(sameName.create.map((entry) => entry.seed.id), [allIds[1], allIds[2]], 'same-name host product skips that seed')
  const seedForm = seedImport.buildSeedProductForm(emptyPlan.create[0].seed, 2000)
  const retry = seedImport.planSeedImport({
    ledger: null,
    drafts: { [allIds[0]]: seedForm },
    hostNames: [],
  })
  assert.deepEqual(retry.create.map((entry) => entry.seed.id), [allIds[1], allIds[2]])
  assert.deepEqual(retry.retryKnowledge.map((entry) => entry.seed.id), [allIds[0]], 'existing seed draft without knowledge receipt retries knowledge only')
})

test('seed form: meaning-mapped documents, pending confirmation, no image in JSON', () => {
  const plan = seedImport.planSeedImport({ ledger: null, drafts: {}, hostNames: [] })
  for (const entry of plan.create) {
    const form = seedImport.buildSeedProductForm(entry.seed, 3000)
    assert.equal(form.seed.seedId, entry.seed.id)
    assert.equal(form.seed.category, entry.seed.category)
    assert.equal(form.specs, entry.seed.spec)
    assert.ok(form.intake.text.includes(entry.seed.rawText.slice(0, 20)), 'rawText kept as intake source')
    assert.ok(form.analysis.knowledge.content.includes('产品知识母文档'))
    assert.ok(form.analysis.insights.content.includes('产品用户洞察确认卡'))
    assert.equal(form.analysis.knowledge.confirmed, false)
    assert.equal(form.analysis.insights.confirmed, false)
    assert.equal(form.analysis.sellingPointsConfirmed, false)
    assert.ok(form.sellingPoints.length >= 1)
    assert.ok(form.sellingPoints.every((point) => point.text.trim() && point.evidence.trim()))
    assert.equal(JSON.stringify(form).includes('data:image'), false, 'image dataUri must never enter draft JSON')
    assert.ok(seedImport.seedImageForId(entry.seed.id)?.startsWith('data:image/jpeg'), 'display-layer image matched by seedId')
  }
  assert.equal(seedImport.seedImageForId('no-such-seed'), null)
  assert.equal(seedImport.isBlankProductDraft(model.normalizeProductForm(null)), true)
  assert.equal(seedImport.isBlankProductDraft(seedImport.buildSeedProductForm(plan.create[0].seed, 1)), false)
})
