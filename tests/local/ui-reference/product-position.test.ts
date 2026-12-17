import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import * as shared from '../../../src/local/ui-reference/index.ts'
import * as model from '../../../src/features/product-position/ui-reference/model.ts'

/* -------------------------------------------------------------------------- */
/* 辅助                                                                        */
/* -------------------------------------------------------------------------- */

const ROOT = process.cwd()
const FEATURE_DIR = 'src/features/product-position/ui-reference'
const PAGE = `${FEATURE_DIR}/ProductPositionReferencePage.tsx`
const MODEL = `${FEATURE_DIR}/model.ts`
const CSS = `${FEATURE_DIR}/product-position-reference.css`

function read(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function importSpecifiers(source: string): string[] {
  const cleaned = stripComments(source)
  return [...cleaned.matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g)].map((match) => match[1]!)
}

function apply(
  state: model.ProductPositionState,
  ...actions: model.ProductPositionAction[]
): model.ProductPositionState {
  return actions.reduce((current, action) => model.productPositionReducer(current, action), state)
}

function snapshotOfShared(): unknown {
  return structuredClone({
    demoProduct: shared.demoProduct,
    missingMaterialsProduct: shared.missingMaterialsProduct,
    demoCognition: shared.demoCognition,
    demoDocs: shared.demoDocs,
    demoProductList: shared.demoProductList,
  })
}

function cssSelectors(css: string): string[] {
  let source = stripComments(css)
  source = source.replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  source = source.replace(/@(?:media|container)[^{]+\{/g, '')
  const selectors: string[] = []
  for (const match of source.matchAll(/([^{}]+)\{/g)) {
    const prelude = match[1]!.trim()
    if (!prelude || prelude.startsWith('@')) continue
    for (const part of prelude.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  return selectors
}

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import ProductPositionReferencePage from './src/features/product-position/ui-reference/ProductPositionReferencePage.tsx'",
        'export { createElement, renderToStaticMarkup, ProductPositionReferencePage }',
      ].join('\n')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'product-position-reference-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'product-position-reference-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-product-position-reference-${process.pid}-${Date.now()}.cjs`)
      writeFileSync(outfile, result.outputFiles[0]!.text, 'utf8')
      try {
        return createRequire(import.meta.url)(outfile)
      } finally {
        try {
          unlinkSync(outfile)
        } catch {
          /* 临时文件清理失败不影响断言 */
        }
      }
    })()
  }
  return bundlePromise
}

async function render(state?: model.ProductPositionState): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = {}
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.ProductPositionReferencePage, props)) as string
}

/* -------------------------------------------------------------------------- */
/* 纯模型：虚构样例、共享样例与初始状态                                          */
/* -------------------------------------------------------------------------- */

test('U8 产品定位初始样例由虚构产品与共享样例组成，状态确定且互不污染', () => {
  const before = snapshotOfShared()
  const first = model.createInitialProductPositionState()
  const second = model.createInitialProductPositionState()
  assert.deepEqual(first, second)

  assert.deepEqual(
    first.items.map((product) => product.id),
    [model.AI_PRODUCT_ID, shared.DEMO_PRODUCT_ID, shared.MISSING_MATERIALS_PRODUCT_ID],
  )
  assert.equal(first.selectedId, model.AI_PRODUCT_ID)
  assert.equal(first.mode, 'input')
  assert.equal(first.generating, false)
  assert.equal(first.notice, null)
  assert.equal(first.nextProductSeq, 1)

  // 补丁 04：AI超级助理产品与四道补充题正文来自虚构示例（不是真实客户数据）。
  const ai = first.items[0]!
  assert.equal(ai.name, 'AI超级助理')
  assert.equal(ai.specs[0]?.name, '一台电脑一套')
  assert.ok(ai.specs[0]?.price.includes('29,800 元 / 套'))
  assert.ok(ai.answers.usage.includes('目前主打内容创作，面向企业老板、创业者、个人 IP 创作者和业务负责人'))
  assert.ok(ai.answers.current.includes('待客户访谈验证'))
  assert.ok(ai.answers.purchase.includes('每套 29,800 元，限一台电脑'))
  assert.ok(ai.answers.delivery.includes('可远程部署，也可上门部署'))
  assert.equal(ai.attachments.length, 2)
  assert.ok(ai.attachments.every((file) => file.status === 'parsed' && Boolean(file.text)))
  assert.ok(ai.attachments.every((file) => file.fileName.includes('示例')))

  // 共享样例：产品名、品类与资料直接来自 src/local/ui-reference，不复制成另一套假数据。
  const demo = first.items[1]!
  assert.equal(demo.name, shared.demoProduct.name)
  assert.equal(demo.type, shared.demoProduct.category)
  assert.equal(demo.answers.usage, shared.demoProduct.description)
  assert.equal(demo.attachments.length, shared.demoProduct.materials.length)
  assert.ok(demo.attachments.every((file, index) => file.text === shared.demoProduct.materials[index]?.content))
  const missing = first.items[2]!
  assert.equal(missing.name, shared.missingMaterialsProduct.name)
  assert.equal(missing.type, shared.missingMaterialsProduct.category)
  assert.deepEqual(missing.attachments, [])
  assert.equal(missing.answers.usage, '')

  // 两次创建的嵌套对象互不共享；修改页面副本不影响共享只读样例。
  assert.notEqual(first.items[0], second.items[0])
  assert.notEqual(first.items[0]!.answers, second.items[0]!.answers)
  assert.notEqual(first.reports['ai-report-v11'], second.reports['ai-report-v11'])
  assert.notEqual(first.history[model.AI_PRODUCT_ID], second.history[model.AI_PRODUCT_ID])

  first.items[1]!.name = '被改名的示例产品'
  first.items[1]!.answers.usage = '被改写的补充说明'
  first.items[1]!.specs[0]!.price = '被改写的价格'
  first.items[1]!.attachments[0]!.text = '被改写的资料正文'
  first.history[model.AI_PRODUCT_ID]!.push({
    id: 'mutated',
    productId: model.AI_PRODUCT_ID,
    kind: 'failure',
    title: '入侵',
    versionLabel: '-',
    createdAtLabel: '-',
  })
  first.reports['ai-report-v11']!.view.chapters[0]!.title = '被改写的章节'
  first.formErrors.name = '被改写的错误'
  assert.deepEqual(snapshotOfShared(), before)
  assert.equal(shared.demoProduct.name, '青柚气泡水')
  const fresh = model.createInitialProductPositionState()
  assert.equal(fresh.items[1]!.name, shared.demoProduct.name)
  assert.equal(fresh.items[1]!.answers.usage, shared.demoProduct.description)
  assert.equal(fresh.items[1]!.specs[0]!.price, '示例价 6 元 / 罐')
  assert.equal(fresh.reports['ai-report-v11']!.view.chapters[0]!.title, '产品与定位')
  assert.equal(fresh.history[model.AI_PRODUCT_ID]!.length, 3)

  // 示例资料与阶段。
  assert.equal(new Set(model.SAMPLE_ATTACHMENTS.map((sample) => sample.id)).size, 4)
  assert.ok(model.SAMPLE_ATTACHMENTS.every((sample) => sample.fileName.includes('示例')))
  assert.ok(model.SAMPLE_ATTACHMENTS.some((sample) => sample.unsupported && sample.kind === 'other'))
  assert.equal(model.PRODUCT_POSITION_STAGES.length, 5)
  assert.deepEqual(
    [...model.TYPE_PRESETS],
    ['实体商品', '课程 / 训练营', '咨询 / 服务', '软件 / 工具', '会员 / 订阅', '线下活动'],
  )
  assert.deepEqual(
    model.ANSWER_QUESTIONS.map((question) => question.title),
    [
      '怎么用？客户最终得到什么？',
      '客户现在怎么解决？最不满什么？',
      '购买前常犹豫什么？有无退款/停用反馈？',
      '交付到什么算完成？使用前需什么条件？',
    ],
  )
})

test('U8 产品定位示例报告覆盖六章（五章页签 + 定位分析详情），原文可读且无外部链接', () => {
  const state = model.createInitialProductPositionState()
  const aiReport = model.latestReportFor(state, model.AI_PRODUCT_ID)
  assert.ok(aiReport)
  assert.equal(aiReport.status, 'succeeded')
  assert.equal(aiReport.templateVersion, 'v1')
  assert.equal(aiReport.view.title, 'AI超级助理')
  assert.deepEqual(
    aiReport.view.chapters.map((chapter) => chapter.index),
    [1, 2, 3, 4, 5, 6],
  )
  assert.deepEqual(
    aiReport.view.chapters.slice(0, 5).map((chapter) => chapter.title),
    ['产品与定位', '客户与购买动机', '价值与优势', '信任素材', '购买与表达'],
  )
  assert.equal(aiReport.view.chapters[5]?.title, '定位分析详情')
  assert.equal(aiReport.view.chapters[0]?.blocks[0]?.heading, '建议优先采用的产品定位')
  assert.ok(aiReport.view.meta.some((field) => field.value.includes('29,800 元 / 套')))
  assert.ok(aiReport.view.summary.includes('本地 AI 内容创作工作台'))

  assert.ok(aiReport.markdown.startsWith('# AI超级助理\n'))
  assert.ok(aiReport.markdown.includes('> 面向企业老板'))
  assert.ok(aiReport.markdown.includes('## 一、产品与定位'))
  assert.ok(aiReport.markdown.includes('## 六、定位分析详情'))
  assert.ok(aiReport.markdown.includes('### 建议优先采用的产品定位'))
  assert.ok(aiReport.markdown.includes('#### 人群 1：企业老板｜建议优先聚焦'))
  assert.ok(aiReport.markdown.includes('- **对应优势：** 本地业务资料驱动'))
  assert.equal(/https?:\/\/|www\./.test(aiReport.markdown), false)
  assert.equal(/https?:\/\//.test(aiReport.view.summary), false)

  const demoReport = model.latestReportFor(state, shared.DEMO_PRODUCT_ID)
  assert.ok(demoReport)
  assert.equal(demoReport.view.title, shared.demoProduct.name)
  assert.equal(demoReport.view.summary, shared.demoCognition.summary)
  assert.equal(demoReport.view.chapters.length, 6)
  assert.equal(model.latestReportFor(state, shared.MISSING_MATERIALS_PRODUCT_ID), null)

  assert.deepEqual(
    state.history[model.AI_PRODUCT_ID]?.map((entry) => entry.kind),
    ['report', 'report', 'failure'],
  )
  assert.equal(state.history[model.AI_PRODUCT_ID]?.[0]?.reportId, 'ai-report-v11')
  assert.equal(state.history[model.AI_PRODUCT_ID]?.[1]?.versionLabel, '示例版本 v1.0')
  assert.ok(state.history[model.AI_PRODUCT_ID]?.[2]?.error?.includes('资料解析超时'))
  assert.equal(state.history[shared.DEMO_PRODUCT_ID]?.length, 1)
  assert.equal(state.history[shared.MISSING_MATERIALS_PRODUCT_ID]?.[0]?.kind, 'failure')
  assert.equal(model.activeReportFor(state), aiReport)
  assert.equal(model.viewingHistoryVersion(state), false)
  assert.deepEqual(model.statusOfProduct(state, model.AI_PRODUCT_ID), {
    text: '已生成',
    tone: 'ready',
  })
  assert.deepEqual(model.statusOfProduct(state, shared.MISSING_MATERIALS_PRODUCT_ID), {
    text: '上次失败',
    tone: 'failed',
  })
})

/* -------------------------------------------------------------------------- */
/* 纯模型：资料编辑、保存与诊断                                                  */
/* -------------------------------------------------------------------------- */

test('U8 资料编辑、规格新增删除、保存状态与必填校验均为纯状态', () => {
  const initial = model.createInitialProductPositionState()
  const edited = apply(initial, {
    type: 'update-product',
    patch: { name: 'AI超级助理 · 改', type: '课程 / 训练营' },
  })
  assert.equal(edited.saveState, 'saving')
  assert.equal(edited.items[0]!.name, 'AI超级助理 · 改')
  assert.equal(initial.items[0]!.name, 'AI超级助理')
  assert.equal(model.selectedProduct(edited)?.type, '课程 / 训练营')
  assert.equal(apply(edited, { type: 'save-finish' }).saveState, 'saved')
  assert.equal(model.productPositionReducer(initial, { type: 'save-finish' }), initial)

  const answered = apply(edited, {
    type: 'update-answer',
    key: 'usage',
    value: '新的第 1 题回答（示例）。',
  })
  assert.equal(model.selectedProduct(answered)?.answers.usage, '新的第 1 题回答（示例）。')
  assert.equal(answered.saveState, 'saving')

  const specUpdated = apply(answered, {
    type: 'update-spec',
    specId: 'spec-ai-1',
    patch: { name: '两台电脑', price: '按需报价' },
  })
  assert.equal(model.selectedProduct(specUpdated)?.specs[0]?.name, '两台电脑')
  assert.equal(model.selectedProduct(specUpdated)?.specs[0]?.price, '按需报价')
  const added = apply(specUpdated, { type: 'add-spec' })
  assert.equal(model.selectedProduct(added)?.specs.length, 2)
  assert.equal(model.selectedProduct(added)?.specs[1]?.id, 'spec-local-new-1')
  assert.equal(added.nextSpecSeq, 2)
  // 部分填写的规格行会被校验拦住。
  const partial = apply(added, {
    type: 'update-spec',
    specId: 'spec-local-new-1',
    patch: { name: '只填了名称' },
  })
  assert.equal(model.validateProductFields(model.selectedProduct(partial)!).specs, '每一行的规格与价格都要填写')
  const removed = apply(added, { type: 'remove-spec', specId: 'spec-local-new-1' })
  assert.equal(model.selectedProduct(removed)?.specs.length, 1)
  const removedOnly = apply(removed, { type: 'remove-spec', specId: 'spec-ai-1' })
  assert.equal(model.selectedProduct(removedOnly)?.specs.length, 1)
  assert.equal(model.selectedProduct(removedOnly)?.specs[0]?.name, '')
  assert.equal(model.productPositionReducer(removedOnly, { type: 'remove-spec', specId: 'nope' }), removedOnly)

  // 新建空产品：点击生成会被必填校验拦住，并停留在资料页。
  const created = apply(initial, { type: 'create-product' })
  assert.equal(created.selectedId, 'local-product-1')
  assert.equal(created.mode, 'input')
  assert.equal(created.items.length, 4)
  assert.equal(created.saveState, 'saved')
  assert.equal(created.notice?.action, 'create-product')
  assert.ok(created.notice?.text.includes('UI 预览'))
  const blocked = apply(created, { type: 'start-analyze' })
  assert.equal(blocked.generating, false)
  assert.equal(blocked.mode, 'input')
  assert.deepEqual(blocked.formErrors, {
    name: '请填写产品名称',
    type: '请选择或填写产品类型',
    specs: '至少填写一行规格与价格',
  })
  assert.ok(blocked.analysisError?.includes('请填写产品名称'))
  assert.ok(blocked.notice?.text.includes('请先补齐必填信息'))
  assert.equal(model.checkProductAdequacy(model.selectedProduct(blocked)!).code, 'missing-basic')

  // 填好资料后可以开始示例生成；第 1 题或可读资料至少有一项即可。
  const ready = apply(
    blocked,
    { type: 'update-product', patch: { name: '新品示例', type: '软件 / 工具' } },
    { type: 'update-spec', specId: 'spec-local-1-1', patch: { name: '标准版', price: '示例价 99 元' } },
    { type: 'update-answer', key: 'usage', value: '客户得到一份可执行的清单（示例）。' },
  )
  assert.deepEqual(ready.formErrors, {})
  assert.equal(model.checkProductAdequacy(model.selectedProduct(ready)!).status, 'ok')
  const started = apply(ready, { type: 'start-analyze' })
  assert.equal(started.generating, true)
  assert.equal(started.mode, 'diagnosis')
  assert.equal(started.analysisError, null)
})

test('U8 生成前诊断会区分缺基本信息、缺产品内容，并可通过示例资料补齐', () => {
  const initial = model.createInitialProductPositionState()
  const missing = apply(initial, { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID })
  assert.equal(missing.mode, 'input')
  assert.ok(missing.notice?.text.includes('青柚气泡水 · 蜜桃限定'))
  const before = model.checkProductAdequacy(model.selectedProduct(missing)!)
  assert.equal(before.status, 'insufficient')
  assert.equal(before.code, 'missing-substance')
  assert.ok(before.reason.includes('补充第 1 题'))
  assert.equal(before.checks.length, 3)
  assert.deepEqual(before.checks.map((check) => check.ok), [true, false, false])
  assert.equal(before.filledAnswers, 0)
  assert.equal(before.parsedAttachments, 0)

  const diagnosed = apply(missing, { type: 'start-analyze' })
  assert.equal(diagnosed.mode, 'diagnosis')
  assert.equal(diagnosed.generating, false)
  assert.equal(diagnosed.analysisError, before.reason)
  assert.equal(model.latestReportFor(diagnosed, shared.MISSING_MATERIALS_PRODUCT_ID), null)
  assert.ok(diagnosed.notice?.text.includes('停留在诊断步骤'))

  // 选择示例资料：1 份可读 + 1 份不支持解析；只有可读的参与诊断。
  const opened = apply(diagnosed, { type: 'open-sample-picker' })
  assert.equal(opened.samplePickerOpen, true)
  assert.ok(opened.notice?.text.includes('不读取真实文件'))
  const picked = apply(
    opened,
    { type: 'toggle-sample-pick', id: 'sample-service' },
    { type: 'toggle-sample-pick', id: 'sample-image' },
    { type: 'toggle-sample-pick', id: 'not-a-sample' },
  )
  assert.deepEqual(picked.samplePickIds, ['sample-service', 'sample-image'])
  const confirmed = apply(picked, { type: 'confirm-sample-picker' })
  assert.equal(confirmed.samplePickerOpen, false)
  assert.deepEqual(confirmed.samplePickIds, [])
  const attachments = model.selectedProduct(confirmed)!.attachments
  assert.equal(attachments.length, 2)
  assert.deepEqual(attachments.map((file) => file.status), ['parsed', 'unsupported'])
  assert.ok(attachments[0]?.text?.includes('示例资料'))
  assert.ok(attachments[1]?.error?.includes('仅支持 TXT、Markdown 或 Word(.docx)'))
  assert.ok(confirmed.notice?.text.includes('已加入 2 份示例资料'))
  assert.equal(confirmed.saveState, 'saving')
  const afterAdd = model.checkProductAdequacy(model.selectedProduct(confirmed)!)
  assert.equal(afterAdd.status, 'ok')
  assert.equal(afterAdd.parsedAttachments, 1)

  // 再选同样的两份：按文件名去重，不重复添加。
  const again = apply(
    confirmed,
    { type: 'open-sample-picker' },
    { type: 'toggle-sample-pick', id: 'sample-service' },
    { type: 'toggle-sample-pick', id: 'sample-image' },
    { type: 'confirm-sample-picker' },
  )
  assert.equal(model.selectedProduct(again)!.attachments.length, 2)
  assert.ok(again.notice?.text.includes('所选 2 份示例资料已存在，没有重复添加'))

  // 没选任何资料直接确认：不新增。
  const emptyConfirm = apply(confirmed, { type: 'open-sample-picker' }, { type: 'confirm-sample-picker' })
  assert.equal(model.selectedProduct(emptyConfirm)!.attachments.length, 2)
  assert.ok(emptyConfirm.notice?.text.includes('还没有选择示例资料'))

  // 补充第 1 题也能补齐；移除示例资料后再次不足。
  const usageOnly = apply(missing, {
    type: 'update-answer',
    key: 'usage',
    value: '蜜桃限定气泡水的示例说明。',
  })
  assert.equal(model.checkProductAdequacy(model.selectedProduct(usageOnly)!).status, 'ok')
  const removed = apply(confirmed, { type: 'remove-attachment', id: attachments[0]!.id })
  assert.equal(model.selectedProduct(removed)!.attachments.length, 1)
  assert.ok(removed.notice?.text.includes('仅从当前页面的示例资料中移除'))
  // 只剩不支持解析的那份时，仍缺「产品提供什么」。
  assert.equal(model.checkProductAdequacy(model.selectedProduct(removed)!).status, 'insufficient')
  assert.equal(model.productPositionReducer(removed, { type: 'remove-attachment', id: 'nope' }), removed)
})

/* -------------------------------------------------------------------------- */
/* 纯模型：生成、重新生成、失败与版本                                            */
/* -------------------------------------------------------------------------- */

test('U8 生成流程展示阶段进度并产出示例报告，重新生成会递增示例版本与历史', () => {
  let state = model.createInitialProductPositionState()
  state = apply(state, { type: 'start-analyze' })
  assert.equal(state.generating, true)
  assert.equal(state.mode, 'diagnosis')
  assert.equal(state.stageIndex, 0)
  assert.ok(state.notice?.text.includes('不调用模型'))
  // 重复开始不重置进度；未开始时推进阶段是空操作。
  assert.equal(apply(state, { type: 'start-analyze' }), state)
  assert.equal(model.productPositionReducer(state, { type: 'advance-stage' }).stageIndex, 1)
  assert.equal(
    model.productPositionReducer(model.createInitialProductPositionState(), { type: 'advance-stage' }).stageIndex,
    0,
  )
  let advanced = state
  for (let index = 0; index < 10; index += 1) advanced = apply(advanced, { type: 'advance-stage' })
  assert.equal(advanced.stageIndex, model.PRODUCT_POSITION_STAGES.length - 1)

  const completed = apply(advanced, { type: 'complete-analysis' })
  assert.equal(completed.generating, false)
  assert.equal(completed.mode, 'report')
  assert.equal(completed.stageIndex, 0)
  assert.equal(completed.latestReportId[model.AI_PRODUCT_ID], 'local-report-1')
  assert.equal(completed.nextReportSeq, 2)
  assert.equal(completed.nextHistorySeq, 2)
  const report = model.activeReportFor(completed)!
  assert.equal(report.id, 'local-report-1')
  assert.equal(report.versionLabel, '示例版本 v1.2')
  assert.ok(report.createdAtLabel.includes('本地预览'))
  assert.equal(report.view.chapters.length, 6)
  assert.equal(model.latestReportFor(completed, model.AI_PRODUCT_ID)?.id, 'local-report-1')
  assert.equal(completed.history[model.AI_PRODUCT_ID]?.length, 4)
  assert.equal(completed.history[model.AI_PRODUCT_ID]?.[0]?.kind, 'report')
  assert.equal(completed.history[model.AI_PRODUCT_ID]?.[0]?.reportId, 'local-report-1')
  assert.equal(completed.history[model.AI_PRODUCT_ID]?.[0]?.versionLabel, '示例版本 v1.2')
  assert.ok(completed.notice?.text.includes('已切换到示例定位报告'))
  // 未在生成中的完成事件无效；生成中的旧历史报告不被改写。
  assert.equal(model.productPositionReducer(model.createInitialProductPositionState(), { type: 'complete-analysis' }).latestReportId[model.AI_PRODUCT_ID], 'ai-report-v11')
  assert.equal(initialReportVersion(), '示例版本 v1.1')

  // 再生成一次：版本 v1.3，两份旧版本报告都保留。
  let again = apply(completed, { type: 'start-analyze' })
  again = apply(again, { type: 'complete-analysis' })
  assert.equal(again.latestReportId[model.AI_PRODUCT_ID], 'local-report-2')
  assert.equal(model.activeReportFor(again)?.versionLabel, '示例版本 v1.3')
  assert.equal(again.history[model.AI_PRODUCT_ID]?.length, 5)
  assert.ok(again.reports['local-report-1'])
  assert.equal(model.latestReportFor(completed, model.AI_PRODUCT_ID)?.versionLabel, '示例版本 v1.2')

  // 青柚气泡水的示例报告从 v1.0 递增到 v1.1。
  let demo = apply(model.createInitialProductPositionState(), { type: 'select-product', id: shared.DEMO_PRODUCT_ID })
  assert.equal(demo.mode, 'report')
  demo = apply(demo, { type: 'start-analyze' }, { type: 'complete-analysis' })
  assert.equal(model.activeReportFor(demo)?.versionLabel, '示例版本 v1.1')

  // 历史版本查看与回到最新。
  const viewingOld = apply(
    model.createInitialProductPositionState(),
    { type: 'open-history-entry', id: 'ai-history-1' },
  )
  assert.equal(viewingOld.mode, 'report')
  assert.equal(viewingOld.activeReportId, 'ai-report-v10')
  assert.equal(model.activeReportFor(viewingOld)?.versionLabel, '示例版本 v1.0')
  assert.equal(model.viewingHistoryVersion(viewingOld), true)
  assert.ok(viewingOld.notice?.text.includes('示例历史版本'))
  const backLatest = apply(viewingOld, { type: 'activate-latest-report' })
  assert.equal(backLatest.mode, 'report')
  assert.equal(backLatest.activeReportId, null)
  assert.equal(model.activeReportFor(backLatest)?.versionLabel, '示例版本 v1.1')
  assert.equal(model.viewingHistoryVersion(backLatest), false)

  // 失败分支：保留输入、写入失败历史、不产生报告。
  let failed = apply(model.createInitialProductPositionState(), { type: 'fail-analysis' })
  assert.equal(failed.generating, false)
  assert.equal(failed.mode, 'input')
  assert.ok(failed.analysisError?.includes('示例失败'))
  assert.equal(failed.latestReportId[model.AI_PRODUCT_ID], 'ai-report-v11')
  assert.equal(failed.history[model.AI_PRODUCT_ID]?.[0]?.kind, 'failure')
  assert.equal(failed.history[model.AI_PRODUCT_ID]?.length, 4)
  assert.ok(failed.notice?.text.includes('没有生成报告'))
  assert.equal(apply(failed, { type: 'dismiss-error' }).analysisError, null)
  assert.deepEqual(
    model.productPositionReducer(initialReportState(), { type: 'dismiss-error' }),
    initialReportState(),
  )
  assert.equal(model.productPositionReducer(initialReportState(), { type: 'dismiss-error' }).analysisError, null)
})

function initialReportVersion(): string | undefined {
  return model.latestReportFor(model.createInitialProductPositionState(), model.AI_PRODUCT_ID)?.versionLabel
}

function initialReportState(): model.ProductPositionState {
  return { ...model.createInitialProductPositionState(), analysisError: null }
}

/* -------------------------------------------------------------------------- */
/* 纯模型：切换、删除、历史、原文与 AI 优化                                      */
/* -------------------------------------------------------------------------- */

test('U8 产品切换、删除确认、新建与恢复只影响当前页面预览', () => {
  const initial = model.createInitialProductPositionState()
  // 删除需要二次确认；取消无副作用。
  const requested = apply(initial, { type: 'request-delete', id: model.AI_PRODUCT_ID })
  assert.equal(requested.deleteConfirmId, model.AI_PRODUCT_ID)
  const cancelled = apply(requested, { type: 'cancel-delete' })
  assert.equal(cancelled.deleteConfirmId, null)
  assert.equal(model.productPositionReducer(cancelled, { type: 'cancel-delete' }), cancelled)
  assert.equal(model.productPositionReducer(cancelled, { type: 'confirm-delete' }), cancelled)

  const deleted = apply(requested, { type: 'confirm-delete' })
  assert.deepEqual(deleted.items.map((product) => product.id), [shared.DEMO_PRODUCT_ID, shared.MISSING_MATERIALS_PRODUCT_ID])
  assert.equal(deleted.selectedId, shared.DEMO_PRODUCT_ID)
  assert.equal(deleted.mode, 'report')
  assert.equal(deleted.latestReportId[model.AI_PRODUCT_ID], undefined)
  assert.equal(deleted.history[model.AI_PRODUCT_ID], undefined)
  assert.equal(Object.hasOwn(deleted.reports, 'ai-report-v11'), true)
  assert.equal(deleted.notice?.action, 'delete-product')
  assert.ok(deleted.notice?.text.includes('已切换到「青柚气泡水」'))
  assert.ok(deleted.notice?.text.includes('不删除任何真实档案'))
  assert.equal(initial.items.length, 3)

  // 删除非当前选中产品时不改变选择。
  const selectedDemo = apply(initial, { type: 'select-product', id: shared.DEMO_PRODUCT_ID })
  const otherGone = apply(
    selectedDemo,
    { type: 'request-delete', id: shared.MISSING_MATERIALS_PRODUCT_ID },
    { type: 'confirm-delete' },
  )
  assert.equal(otherGone.selectedId, shared.DEMO_PRODUCT_ID)
  assert.equal(otherGone.mode, 'report')
  assert.deepEqual(otherGone.items.map((product) => product.id), [model.AI_PRODUCT_ID, shared.DEMO_PRODUCT_ID])

  // 删空后回到空态；恢复示例产品后回到确定初始样例。
  let lastGone = selectedDemo
  while (lastGone.items.length > 0) {
    lastGone = apply(
      lastGone,
      { type: 'request-delete', id: lastGone.items[0]!.id },
      { type: 'confirm-delete' },
    )
  }
  assert.deepEqual(lastGone.items, [])
  assert.equal(lastGone.selectedId, null)
  assert.equal(model.selectedProduct(lastGone), null)
  assert.ok(lastGone.notice?.text.includes('已删除全部示例产品'))
  const restored = apply(lastGone, { type: 'restore-samples' })
  assert.deepEqual(restored.items, model.createInitialProductPositionState().items)
  assert.equal(restored.selectedId, model.AI_PRODUCT_ID)
  assert.equal(restored.mode, 'input')
  assert.ok(restored.notice?.text.includes('已恢复全部虚构示例'))

  // 新建第二个产品：id 递增且不与已有产品冲突。
  const created = apply(initial, { type: 'create-product' }, { type: 'create-product' })
  assert.equal(created.selectedId, 'local-product-2')
  assert.equal(created.nextProductSeq, 3)
  assert.equal(created.items.length, 5)
  assert.equal(created.items[0]!.id, 'local-product-2')
  assert.equal(created.items[1]!.id, 'local-product-1')
  assert.equal(apply(initial, { type: 'select-product', id: 'nope' }), initial)
  assert.equal(apply(initial, { type: 'select-product', id: model.AI_PRODUCT_ID }), initial)
  // 切到没有报告的产品后停在资料页；已有报告的产品切过去直接看报告。
  const toMissing = apply(initial, { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID })
  assert.equal(toMissing.mode, 'input')
  // 没有报告时「报告」页签不可进入。
  assert.equal(apply(toMissing, { type: 'set-mode', mode: 'report' }), toMissing)
  assert.equal(apply(toMissing, { type: 'set-mode', mode: 'history' }).mode, 'history')
})

test('U8 历史记录可打开、清空与恢复；失败记录会带回提示', () => {
  const initial = model.createInitialProductPositionState()
  const opened = apply(initial, { type: 'open-history-entry', id: 'ai-history-fail' })
  assert.equal(opened.mode, 'input')
  assert.ok(opened.analysisError?.includes('资料解析超时'))
  assert.ok(opened.notice?.text.includes('未生成报告'))
  assert.equal(apply(initial, { type: 'open-history-entry', id: 'nope' }), initial)

  const cleared = apply(initial, { type: 'clear-history', productId: model.AI_PRODUCT_ID })
  assert.deepEqual(cleared.history[model.AI_PRODUCT_ID], [])
  assert.equal(cleared.history[shared.DEMO_PRODUCT_ID]?.length, 1)
  assert.ok(cleared.notice?.text.includes('可恢复示例历史'))
  assert.equal(model.productPositionReducer(cleared, { type: 'clear-history', productId: model.AI_PRODUCT_ID }), cleared)

  const restored = apply(cleared, { type: 'restore-sample-history', productId: model.AI_PRODUCT_ID })
  assert.equal(restored.history[model.AI_PRODUCT_ID]?.length, 3)
  assert.deepEqual(
    restored.history[model.AI_PRODUCT_ID]?.map((entry) => entry.id),
    ['ai-history-2', 'ai-history-1', 'ai-history-fail'],
  )
  assert.ok(restored.notice?.text.includes('已恢复'))
  assert.equal(
    model.productPositionReducer(initial, { type: 'restore-sample-history', productId: 'local-product-9' }),
    initial,
  )

  // 报告原文弹层是本地开关。
  const original = apply(initial, { type: 'set-show-original', open: true })
  assert.equal(original.showOriginal, true)
  assert.equal(apply(original, { type: 'set-show-original', open: true }), original)
  assert.equal(apply(original, { type: 'set-show-original', open: false }).showOriginal, false)
})

test('U8 AI 优化建议是确定性本地示例，并只写回当前表单', () => {
  assert.equal(model.assistLabel('name'), '产品名称')
  assert.equal(model.assistLabel('usage'), '怎么用？客户最终得到什么？')
  assert.equal(model.assistLabel('specPrice'), '价格与收费方式')

  assert.equal(model.suggestFieldText('name', '', ''), 'AI超级助理')
  assert.equal(model.suggestFieldText('type', '', ''), '软件 / 工具')
  const longUsage = '这是一段较长的示例说明，用来验证更简洁的建议会只保留第一句话。第二句话不应该出现在建议里。'
  const concise = model.suggestFieldText('usage', longUsage, '更简洁')
  assert.ok(concise.endsWith('。'))
  assert.equal(concise.includes('第二句话'), false)
  assert.ok(concise.length < longUsage.length)
  assert.ok(model.suggestFieldText('usage', '已有内容', '更具体').includes('示例补充'))
  assert.ok(model.suggestFieldText('usage', '已有内容', '更专业').includes('适用对象'))
  assert.equal(model.suggestFieldText('usage', '  已有内容  ', ''), '已有内容')
  assert.equal(model.suggestFieldText('usage', '', '更简洁').length > 0, true)
  assert.equal(model.suggestFieldText('usage', '', '').includes('客户获得一套'), true)

  const initial = model.createInitialProductPositionState()
  const named = apply(initial, {
    type: 'apply-field-suggestion',
    target: 'name',
    value: 'AI超级助理（示例建议）',
  })
  assert.equal(model.selectedProduct(named)?.name, 'AI超级助理（示例建议）')
  assert.equal(named.saveState, 'saving')
  assert.equal(named.notice?.action, '采用 AI 优化建议')
  assert.ok(named.notice?.text.includes('未连接真实服务'))
  assert.equal(initial.items[0]!.name, 'AI超级助理')

  const answered = apply(named, {
    type: 'apply-field-suggestion',
    target: 'usage',
    value: '示例建议写回第 1 题。',
  })
  assert.equal(model.selectedProduct(answered)?.answers.usage, '示例建议写回第 1 题。')
  const specApplied = apply(answered, {
    type: 'apply-field-suggestion',
    target: 'specPrice',
    specId: 'spec-ai-1',
    value: '29,800 元 / 套（示例）',
  })
  assert.equal(model.selectedProduct(specApplied)?.specs[0]?.price, '29,800 元 / 套（示例）')
  assert.equal(
    model.productPositionReducer(answered, { type: 'apply-field-suggestion', target: 'specName', value: 'x' }),
    answered,
  )
  const notified = apply(initial, { type: 'notify', notice: shared.createPreviewNotice('测试提示') })
  assert.equal(notified.notice?.action, '测试提示')
  assert.equal(apply(notified, { type: 'dismiss-notice' }).notice, null)
  assert.equal(apply(initial, { type: 'dismiss-notice' }), initial)
})

/* -------------------------------------------------------------------------- */
/* 源码边界：独立组件、无旧服务、无网络 / 存储 / 真实文件                        */
/* -------------------------------------------------------------------------- */

test('U8 产品定位页面只依赖共享只读样例与本地模型，默认导出且有全部预览辅助', () => {
  const page = read(PAGE)
  const pageImports = [...new Set(importSpecifiers(page))].sort()
  assert.deepEqual(pageImports, [
    '../../../local/ui-reference/index.ts',
    './model.ts',
    './product-position-reference.css',
    'lucide-react',
    'react',
  ])
  assert.match(page, /export default function ProductPositionReferencePage\b/)
  assert.ok(page.includes('onNotice?: (notice: UiPreviewNotice) => void'))
  assert.ok(page.includes('onNotice?.(state.notice)'))
  assert.ok(page.includes('initialState?: ProductPositionState'))

  for (const marker of [
    'previewNotice(',
    'createPreviewNotice(',
    'unavailableNotice(',
    'previewFooterNote(',
    'data-preview-notice',
    'aria-live="polite"',
    'role="dialog"',
    'aria-modal="true"',
    'aria-busy=',
    'aria-selected=',
    'aria-pressed=',
    'aria-expanded=',
    'aria-current=',
    'role="tablist"',
    'role="tab"',
    'role="alert"',
    "type: 'set-show-original'",
  ]) {
    assert.ok(page.includes(marker), `页面应包含 ${marker}`)
  }

  // 原页可见文案与新增预览状态。
  for (const text of [
    '产品定位',
    '资料',
    '诊断',
    '报告',
    '历史',
    '产品基本信息',
    '产品名称',
    '产品类型',
    '规格 / 价格',
    '添加规格／套餐',
    '可选：上传产品资料',
    '可选：补充说明（可留空）',
    '怎么用？客户最终得到什么？',
    '客户现在怎么解决？最不满什么？',
    '购买前常犹豫什么？有无退款/停用反馈？',
    '交付到什么算完成？使用前需什么条件？',
    'AI 优化',
    'AI 助手入口',
    'AI超级助理',
    '演示',
    '生成定位分析',
    '重新分析',
    '修改资料',
    '生成前诊断',
    '查看失败示例',
    '查看报告原文 Markdown',
    '报告原文',
    '历史记录',
    '暂无分析历史',
    '从一个产品开始',
    '新建产品',
    '恢复示例产品',
    '查看示例资料',
    '添加所选示例',
    '选择本地文件（未连接）',
    '模板',
    '仅当前页内预览，未上传服务端',
    '删除产品',
    '确认删除（仅预览）',
    '取消',
    '采用建议',
    '不用',
    'AI 优化建议（示例）',
    '产品与定位',
    '客户与购买动机',
    '价值与优势',
    '信任素材',
    '购买与表达',
    '定位分析详情',
    '定位与优势分析报告',
    '复制 Markdown（预览）',
    '查看示例资料',
    '关闭',
  ]) {
    assert.ok(page.includes(text), `页面缺少文案：${text}`)
  }

  // 动态渲染来自模型数据，而非把表单 / 报告写成静态截图。
  for (const marker of [
    'ANSWER_QUESTIONS.map(',
    'TYPE_PRESETS.map(',
    'PRODUCT_POSITION_STAGES.map(',
    'SAMPLE_ATTACHMENTS.map(',
    'REPORT_TABS.map(',
    'report.view.meta.map(',
    'report.view.chapters.find(',
    'product.specs.map(',
    'product.attachments.map(',
    'state.items.map(',
    'history.map(',
    'adequacy?.checks ?? []',
  ]) {
    assert.ok(page.includes(marker), `页面缺少动态渲染标记：${marker}`)
  }

  // 明确的未连接 / 失败示例，不伪造真实生成结果。
  for (const fake of [
    '交给 Codex 真实出图',
    '真实出图成功',
    '已生成真实',
    '真实报告已生成',
    '已保存到真实档案',
    '已上传成功',
  ]) {
    assert.equal(page.includes(fake), false, fake)
  }
  assert.ok(page.includes('查看失败示例'))
  assert.ok(page.includes('示例失败：AI 优化服务暂不可用'))
})

test('U8 产品定位页面与模型没有网络、存储、真实文件、剪贴板或旧服务依赖', () => {
  const page = stripComments(read(PAGE))
  const modelSource = stripComments(read(MODEL))

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /\bXMLHttpRequest\b/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /\bEventSource\b/],
    ['sendBeacon', /\bsendBeacon\b/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['indexedDB', /\bindexedDB\b/],
    ['FileReader', /\bFileReader\b/],
    ['createObjectURL', /\bcreateObjectURL\b/],
    ['navigator', /\bnavigator\b/],
    ['document.', /\bdocument\./],
    ['window.confirm', /\bwindow\.confirm\b/],
    ['window.open', /\bwindow\.open\b/],
    ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
    ['document.cookie', /\bdocument\.cookie\b/],
    ['new Image', /\bnew\s+Image\b/],
    ['new Blob', /\bnew\s+Blob\b/],
    ['new FormData', /\bnew\s+FormData\b/],
    ['eval', /\beval\s*\(/],
    ['new Function', /\bnew\s+Function\b/],
    ['file input', /type\s*=\s*['"{]?file\b/],
    ['accept image', /\baccept\s*=\s*['"]image/],
    ['download attribute', /\bdownload\s*=/],
    ['anchor tag', /<a\b/],
    ['execCommand', /\bexecCommand\b/],
    ['clipboard', /\bclipboard\b/i],
    ['IndexedDB', /\bIndexedDB\b/],
    ['old services path', /(?:@\/services|src\/services|\/services\/product-position|@\/api|src\/api|@\/agent|src\/agent)/],
    ['old auth/persona/agent', /(?:@\/auth|AuthProvider|usePersonaInjection|PersonaBinding|personaInject|workbench-tasks|useWorkbenchTasks|useNavigate|toastSuccess|toastError|toastWarning)/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(page), false, `页面不得使用 ${name}`)
    assert.equal(pattern.test(modelSource), false, `模型不得使用 ${name}`)
  }

  // 页面没有真实文件输入 / 下载锚点；计时器是唯一浏览器全局调用。
  const windowApis = [
    ...new Set([...page.matchAll(/\bwindow\.([A-Za-z]+)/g)].map((match) => match[1]!)),
  ]
  assert.deepEqual(windowApis, [])
  assert.equal(
    /\b(?:localStorage|sessionStorage|indexedDB|URLSearchParams)\b|window\.history|window\.location/.test(page),
    false,
  )

  // 模型纯函数：只导入共享只读 ui-reference；无时间 / 随机数 / 定时器 / DOM / React。
  assert.deepEqual([...new Set(importSpecifiers(modelSource))], ['../../../local/ui-reference/index.ts'])
  for (const token of [
    'Math.random',
    'Date.now',
    'new Date',
    'setTimeout',
    'setInterval',
    'requestAnimationFrame',
    'process.',
    'require(',
    'react',
    'lucide-react',
    'structuredClone',
  ]) {
    assert.equal(modelSource.includes(token), false, `模型不得包含 ${token}`)
  }

  // 不继承原服务 / Agent 的符号名。
  for (const symbol of [
    'getProductPositionOwner',
    'listProducts',
    'saveProduct',
    'deleteProduct',
    'validateProductBasics',
    'checkAdequacy',
    'PRODUCT_POSITIONING_STAGES',
    'enqueueProductPositioning',
    'useWorkbenchTaskActions',
    'getLatestReport',
    'getLatestAttempt',
    'toastError',
    'useNavigate',
    'WorkbenchPageHistoryPanel',
    'Storybook',
  ]) {
    assert.equal(page.includes(symbol), false, `页面不得引用旧符号 ${symbol}`)
    assert.equal(modelSource.includes(symbol), false, `模型不得引用旧符号 ${symbol}`)
  }
})

/* -------------------------------------------------------------------------- */
/* 样式：作用域、主题令牌、响应式与动效                                          */
/* -------------------------------------------------------------------------- */

test('U8 产品定位样式全部限定在 .ppref-root 下并复用本仓主题令牌', () => {
  const css = stripComments(read(CSS))
  const selectors = cssSelectors(css)
  assert.ok(selectors.length > 80, `expected substantial scoped stylesheet, got ${selectors.length}`)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.ppref-root'), `unscoped selector: ${selector}`)
  }
  assert.equal(/(^|[},])\s*(?:body|html|:root)\b/.test(css), false)

  for (const token of [
    'var(--primary)',
    'var(--primary-foreground)',
    'var(--card)',
    'var(--foreground)',
    'var(--muted-foreground)',
    'var(--muted)',
    'var(--border)',
    'var(--background)',
    'var(--ring)',
    'var(--destructive)',
  ]) {
    assert.ok(css.includes(token), `CSS 应复用令牌 ${token}`)
  }
  for (const token of ['--ppref-success:', '--ppref-warning:', '--ppref-danger:']) {
    assert.ok(css.includes(token), `CSS 应在根作用域声明局部令牌 ${token}`)
  }
  assert.ok(css.includes('container-type: inline-size'))
  assert.ok(css.includes('@container'))
  assert.ok(css.includes('@media (max-width: 720px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes(':focus-visible'))

  // 不使用写死颜色、外链资源或 !important。
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false, '不得写死十六进制颜色')
  assert.equal(/@import\b/.test(css), false)
  assert.equal(/\burl\s*\(/.test(css), false)
  assert.equal(/!important/.test(css), false)

  // 所有 keyframes 以 ppref- 开头；类名以 ppref- 或 is- 状态修饰符开头。
  const keyframes = [...css.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map((match) => match[1]!)
  assert.ok(keyframes.length >= 2)
  assert.ok(keyframes.every((name) => name.startsWith('ppref-')), keyframes.join(','))
  const classNames = [...new Set([...css.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((match) => match[1]!))]
  assert.ok(classNames.length > 40)
  for (const className of classNames) {
    assert.ok(className.startsWith('ppref-') || className.startsWith('is-'), `unprefixed class: ${className}`)
  }

  // 页面根不是 fixed；只有弹层遮罩固定。
  assert.equal(/\.ppref-root\s*\{[^}]*position:\s*fixed/.test(css), false)
  assert.ok(/\.ppref-root \.ppref-modal\s*\{[^}]*position:\s*fixed/.test(css))
})

/* -------------------------------------------------------------------------- */
/* SSR：默认、报告、历史、提示、资料选择、弹层与空态                              */
/* -------------------------------------------------------------------------- */

test('U8 产品定位默认页、报告、历史、提示、示例资料与弹层均可本地渲染', async () => {
  const initial = model.createInitialProductPositionState()

  const initialHtml = await render()
  assert.ok(initialHtml.includes('产品定位'))
  assert.ok(initialHtml.includes('UI 预览'))
  assert.ok(initialHtml.includes('AI 助手入口 · AI超级助理'))
  assert.ok(initialHtml.includes('产品基本信息'))
  assert.ok(initialHtml.includes('AI 优化'))
  assert.ok(initialHtml.includes('怎么用？客户最终得到什么？'))
  assert.ok(initialHtml.includes('购买前常犹豫什么？有无退款/停用反馈？'))
  assert.ok(initialHtml.includes('role="tablist"'))
  assert.ok(initialHtml.includes('aria-selected="true"'))
  assert.equal(initialHtml.includes('type="file"'), false)
  assert.equal(initialHtml.includes('<a '), false)
  assert.ok(initialHtml.includes('页面中的产品、图片、文案均为虚构示例'))

  // 报告页：六章、五页签、元信息、Markdown 入口。
  const reportState = apply(
    initial,
    { type: 'start-analyze' },
    { type: 'complete-analysis' },
  )
  const reportHtml = await render(reportState)
  assert.ok(reportHtml.includes('定位与优势分析报告'))
  assert.ok(reportHtml.includes('产品与定位'))
  assert.ok(reportHtml.includes('客户与购买动机'))
  assert.ok(reportHtml.includes('价值与优势'))
  assert.ok(reportHtml.includes('信任素材'))
  assert.ok(reportHtml.includes('购买与表达'))
  assert.ok(reportHtml.includes('定位分析详情'))
  assert.ok(reportHtml.includes('29,800 元 / 套（示例）'))
  assert.ok(reportHtml.includes('模板 v1'))
  assert.ok(reportHtml.includes('仅当前页内预览，未上传服务端'))
  assert.ok(reportHtml.includes('营销表达已通过示例合规检查'))
  assert.ok(reportHtml.includes('查看报告原文 Markdown'))
  assert.ok(reportHtml.includes('生成前诊断') === false)

  // 历史页：报告与失败记录，随后可进入空态。
  const historyHtml = await render(apply(initial, { type: 'set-mode', mode: 'history' }))
  assert.ok(historyHtml.includes('历史记录'))
  assert.ok(historyHtml.includes('示例版本 v1.1'))
  assert.ok(historyHtml.includes('失败示例'))
  assert.ok(historyHtml.includes('示例失败：资料解析超时'))
  const emptyHistoryHtml = await render(
    apply(initial, { type: 'clear-history', productId: model.AI_PRODUCT_ID }, { type: 'set-mode', mode: 'history' }),
  )
  assert.ok(emptyHistoryHtml.includes('暂无分析历史'))
  assert.ok(emptyHistoryHtml.includes('恢复示例历史'))

  // 历史版本横幅。
  const oldVersionHtml = await render(apply(initial, { type: 'open-history-entry', id: 'ai-history-1' }))
  assert.ok(oldVersionHtml.includes('正在查看历史版本：示例版本 v1.0'))
  assert.ok(oldVersionHtml.includes('回到最新版本'))

  // 提示条（选择打开资料列表即可产生共享预览提示）。
  const noticeHtml = await render(apply(initial, { type: 'open-sample-picker' }))
  assert.ok(noticeHtml.includes('data-preview-notice'))
  assert.ok(noticeHtml.includes('aria-live="polite"'))
  assert.ok(noticeHtml.includes('选择示例资料'))
  assert.ok(noticeHtml.includes('添加所选示例'))
  assert.ok(noticeHtml.includes('AI超级助理 · 服务与交付说明（示例）.txt'))
  assert.ok(noticeHtml.includes('选择本地文件（未连接）'))
  assert.ok(noticeHtml.includes('UI 预览'))
  assert.ok(noticeHtml.includes('不读取真实文件'))
  assert.equal(noticeHtml.includes('type="file"'), false)

  // 资料选择后、诊断页、失败示例。
  const pickerHtml = await render(
    apply(
      initial,
      { type: 'open-sample-picker' },
      { type: 'toggle-sample-pick', id: 'sample-price' },
      { type: 'confirm-sample-picker' },
    ),
  )
  assert.ok(pickerHtml.includes('报价与交付清单（示例）.docx'))
  assert.ok(pickerHtml.includes('可读取（示例）'))
  assert.ok(pickerHtml.includes('已加入 1 份示例资料'))

  const diagnosisHtml = await render(
    apply(initial, { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID }, { type: 'start-analyze' }),
  )
  assert.ok(diagnosisHtml.includes('生成前诊断'))
  assert.ok(diagnosisHtml.includes('资料不足'))
  assert.ok(diagnosisHtml.includes('还没有说明这个产品具体提供什么'))
  assert.ok(diagnosisHtml.includes('查看失败示例'))

  const failureHtml = await render(
    apply(model.createInitialProductPositionState(), { type: 'start-analyze' }, { type: 'fail-analysis' }),
  )
  assert.ok(failureHtml.includes('role="alert"'))
  assert.ok(failureHtml.includes('示例失败'))
  assert.ok(failureHtml.includes('关闭提示'))

  // 生成进度。
  const generatingHtml = await render(apply(initial, { type: 'start-analyze' }))
  assert.ok(generatingHtml.includes('aria-busy="true"'))
  assert.ok(generatingHtml.includes('正在生成定位分析（示例）'))
  assert.ok(generatingHtml.includes('准备资料'))
  assert.ok(generatingHtml.includes('第 1 / 5 步'))

  // 报告原文弹层。
  const originalHtml = await render(
    apply(initial, { type: 'open-history-entry', id: 'ai-history-2' }, { type: 'set-show-original', open: true }),
  )
  assert.ok(originalHtml.includes('role="dialog"'))
  assert.ok(originalHtml.includes('aria-modal="true"'))
  assert.ok(originalHtml.includes('报告原文'))
  assert.ok(originalHtml.includes('复制 Markdown（预览）'))
  assert.ok(originalHtml.includes('# AI超级助理'))
  assert.ok(originalHtml.includes('&lt;') === false)

  // 删除确认弹层。
  const deleteHtml = await render(apply(initial, { type: 'request-delete', id: model.AI_PRODUCT_ID }))
  assert.ok(deleteHtml.includes('删除产品'))
  assert.ok(deleteHtml.includes('确认删除（仅预览）'))
  assert.ok(deleteHtml.includes('不会删除任何真实产品档案'))
  assert.ok(deleteHtml.includes('role="dialog"'))

  // 空态与恢复入口。
  let empty = initial
  while (empty.items.length > 0) {
    empty = apply(
      empty,
      { type: 'request-delete', id: empty.items[0]!.id },
      { type: 'confirm-delete' },
    )
  }
  const emptyHtml = await render(empty)
  assert.ok(emptyHtml.includes('从一个产品开始'))
  assert.ok(emptyHtml.includes('新建产品'))
  assert.ok(emptyHtml.includes('恢复示例产品'))
})
