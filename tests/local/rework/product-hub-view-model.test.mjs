/**
 * 产品中心展示层派生规则：入口/视图拆分后从唯一草稿与分析状态计算出的
 * 摘要、档案状态、成果卡顺序与归档条件保持原行为。纯 Node，无浏览器。
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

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
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(module, module.exports, require)
  return module.exports
}

const model = await loadModule('product-hub/model.ts')
const artifactsModule = await loadModule('product-hub/artifacts.ts')
const viewModel = await loadModule('product-hub/view-model.ts')
const options = await loadModule('product-hub/options.ts')

test('run prefix and excerpt helpers stay deterministic', () => {
  assert.equal(viewModel.runPrefixOf('running'), '正在执行：')
  assert.equal(viewModel.runPrefixOf('pending'), '处理中：')
  assert.equal(viewModel.runPrefixOf('completed'), '待确认：')
  assert.equal(viewModel.runPrefixOf('cancelled'), '已取消：')
  assert.equal(viewModel.runPrefixOf('error'), '未完成：')
  assert.equal(viewModel.runPrefixOf('idle'), '')
  assert.equal(viewModel.excerptOf('\n## 标题\n正文', '回退'), '标题')
  assert.equal(viewModel.excerptOf('   ', '回退'), '回退')
  assert.equal(viewModel.excerptOf('字'.repeat(100), '回退').length, 93)
  assert.ok(viewModel.excerptOf('字'.repeat(100), '回退').endsWith('…'))
})

test('supplement and material source copy reflect real draft fields', () => {
  const blank = model.normalizeProductForm(null)
  assert.equal(viewModel.supplementSummaryOf(blank, ''), '未填写（可选）')
  assert.equal(viewModel.supplementSummaryOf({ ...blank, specs: '400ml' }, ''), '已填 1 项 · 展开编辑')
  assert.equal(viewModel.supplementSummaryOf({ ...blank, price: '99', certificates: '检测', masterDocRef: 'a' }, '01/a.md'), '已填 3 项 · 展开编辑')
  assert.equal(viewModel.materialSourceTextOf([], []), '未引用素材')
  assert.equal(viewModel.materialSourceTextOf([], ['m1']), '草稿记录 1 项素材 ID；当前空间未提供对应档案')
  assert.equal(
    viewModel.materialSourceTextOf(
      [{ id: 'm1', label: '检测报告', version: 'v2' }, { id: 'm2', label: '证书' }],
      ['m1', 'm2'],
    ),
    '检测报告（v2）、证书',
  )
})

test('profile state derives review/confirmed/draft/empty labels from analysis', () => {
  const base = model.normalizeProductForm(null)
  const emptyAnalysis = model.normalizeAnalysisState(base.analysis)
  const emptyStatus = model.sellingPointsStatusOf(base, emptyAnalysis)
  assert.deepEqual(viewModel.profileStateOf(emptyAnalysis, emptyStatus, 0, 0), {
    tone: 'empty', label: '草稿待填写', confirmedStages: 0, pointsFilled: 0,
  })
  const knowledge = model.normalizeProductForm({
    name: '春茶杯',
    analysis: { knowledge: { content: '母文档', confirmed: true }, activeStep: 1 },
  })
  const knowledgeStatus = model.sellingPointsStatusOf(knowledge, knowledge.analysis)
  const draftState = viewModel.profileStateOf(model.normalizeAnalysisState(knowledge.analysis), knowledgeStatus, 1, 0)
  assert.equal(draftState.tone, 'draft')
  assert.equal(draftState.label, '已确认 1/3 阶段')
  const stale = model.normalizeAnalysisState({
    ...knowledge.analysis,
    knowledge: { content: '母文档', confirmed: true, stale: true },
  })
  const staleState = viewModel.profileStateOf(stale, model.sellingPointsStatusOf(knowledge, stale), 1, 0)
  assert.equal(staleState.tone, 'warn')
  assert.equal(staleState.label, '上游已更新 · 待复核')

  const upstream = {
    knowledge: { content: '母文档正文：陶瓷内胆', origin: 'ai', meta: { generatedAt: 10 }, confirmed: true, confirmedAt: 100 },
    insights: { content: '洞察正文：久坐办公人群', origin: 'ai', meta: { generatedAt: 20 }, confirmed: true, confirmedAt: 200 },
    activeStep: 2,
  }
  const pointsForm = model.normalizeProductForm({
    name: '春茶杯',
    sellingPoints: [{ id: 'sp1', text: '陶瓷内胆不串味', evidence: '检测报告' }],
    analysis: upstream,
  })
  const confirmation = model.buildSellingPointsConfirmation(pointsForm, pointsForm.analysis, 1234)
  const confirmed = model.normalizeProductForm({
    ...pointsForm,
    analysis: {
      ...pointsForm.analysis,
      sellingPointsConfirmed: true,
      sellingPointsConfirmedAt: 1234,
      sellingPointsConfirmation: confirmation,
    },
  })
  const confirmedAnalysis = model.normalizeAnalysisState(confirmed.analysis)
  const confirmedStatus = model.sellingPointsStatusOf(confirmed, confirmedAnalysis)
  const done = viewModel.profileStateOf(confirmedAnalysis, confirmedStatus, model.confirmedCountOf(confirmedAnalysis), model.filledPointCount(confirmed))
  assert.equal(done.tone, 'ok')
  assert.equal(done.label, '三步分析已确认')
  assert.equal(done.confirmedStages, 3)
})

test('draft summary carries real facts, confirmed stage docs and unchanged bounds', () => {
  const form = model.normalizeProductForm({
    name: '春茶杯',
    specs: '400ml',
    sellingPoints: [{ id: 'sp1', text: '陶瓷内胆', evidence: '检测报告' }],
    materialRefIds: ['m1'],
    analysis: {
      knowledge: { content: ' 母文档正文 ', confirmed: true },
      insights: { content: ' 未确认洞察 ', confirmed: false },
    },
  })
  const analysis = model.normalizeAnalysisState(form.analysis)
  const status = model.sellingPointsStatusOf(form, analysis)
  const text = viewModel.buildDraftSummaryText(form, analysis, status, '01/母文档.md')
  for (const expected of [
    '产品名称：春茶杯',
    '规格：400ml',
    '已验证知识库母文档：01/母文档.md',
    '草稿引用素材 ID：m1',
    '【产品知识母文档（已确认）】\n母文档正文',
    '【用户画像与消费场景（待确认）】\n未确认洞察',
  ]) {
    assert.ok(text.includes(expected), `draft summary missing: ${expected}`)
  }
  const longForm = model.normalizeProductForm({
    name: '长文',
    analysis: {
      knowledge: { content: '字'.repeat(9000), confirmed: true },
      insights: { content: '词'.repeat(9000), confirmed: true },
    },
  })
  const longAnalysis = model.normalizeAnalysisState(longForm.analysis)
  const longText = viewModel.buildDraftSummaryText(longForm, longAnalysis, model.sellingPointsStatusOf(longForm, longAnalysis), '')
  assert.ok(longText.length <= 18000)
  assert.ok(longText.endsWith('…（已按上限截断）'))
})

test('stage summaries keep display order, gate locks and produced-only callbacks', () => {
  const form = model.normalizeProductForm({
    name: '春茶杯',
    sellingPoints: [{ id: 'sp1', text: '陶瓷内胆不串味', evidence: '检测报告' }],
    analysis: {
      knowledge: { content: '# 母文档\n正文', confirmed: true, confirmedAt: 10 },
      insights: { content: '洞察正文', confirmed: false },
      activeStep: 2,
    },
  })
  const analysis = model.normalizeAnalysisState(form.analysis)
  const status = model.sellingPointsStatusOf(form, analysis)
  const artifacts = artifactsModule.buildProductArtifacts(form, null)
  const calls = []
  const summaries = viewModel.buildStageSummaries({
    form,
    analysis,
    pointsStatus: status,
    artifacts,
    handlers: {
      onExport: (key) => calls.push(['export', key]),
      onArchive: (mode, key) => calls.push(['archive', mode, key]),
    },
  })
  assert.deepEqual(summaries.map((item) => item.step), [0, 2, 1])
  assert.deepEqual(summaries.map((item) => item.title), [options.ARTIFACT_TITLES[0], options.ARTIFACT_TITLES[2], options.ARTIFACT_TITLES[1]])
  const knowledgeSummary = summaries[0]
  assert.equal(knowledgeSummary.produced, true)
  assert.equal(knowledgeSummary.archived, false)
  assert.equal(typeof knowledgeSummary.onExport, 'function')
  assert.equal(typeof knowledgeSummary.onArchive, 'function')
  knowledgeSummary.onExport()
  knowledgeSummary.onArchive()
  assert.deepEqual(calls, [['export', 'knowledge'], ['archive', 'create', 'knowledge']])
  const sellingSummary = summaries[1]
  assert.equal(sellingSummary.produced, true)
  assert.equal(sellingSummary.active, false, 'unconfirmed insights keep activeStep before stage 3')
  assert.equal(sellingSummary.locked, true, 'insights not confirmed keeps stage three locked')
  assert.match(sellingSummary.excerpt, /首选卖点：陶瓷内胆不串味/)
  const insightsSummary = summaries[2]
  assert.equal(insightsSummary.produced, true)
  assert.equal(insightsSummary.active, true)
  assert.equal(insightsSummary.locked, false)
  assert.equal('onExport' in insightsSummary, true)

  const emptyForm = model.normalizeProductForm(null)
  const emptyAnalysis = model.normalizeAnalysisState(emptyForm.analysis)
  const emptySummaries = viewModel.buildStageSummaries({
    form: emptyForm,
    analysis: emptyAnalysis,
    pointsStatus: model.sellingPointsStatusOf(emptyForm, emptyAnalysis),
    artifacts: artifactsModule.buildProductArtifacts(emptyForm, null),
    handlers: { onExport() {}, onArchive() {} },
  })
  for (const summary of emptySummaries) {
    assert.equal(summary.produced, false)
    assert.equal('onExport' in summary, false)
    assert.equal('onArchive' in summary, false)
  }
})
