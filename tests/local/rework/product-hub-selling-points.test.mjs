/**
 * P2 产品中心：卖点独立确认、候选 3–8 条兼容与上游变更失效。
 *
 * 纯逻辑/组件模型测试；不调用真实模型，不依赖浏览器。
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
const artifacts = await loadModule('product-hub/artifacts.ts')
const extraction = await loadModule('product-hub/extraction.ts')

const upstream = () => ({
  knowledge: {
    content: '母文档正文：陶瓷内胆，450ml。',
    origin: 'ai',
    meta: { generatedAt: 10 },
    confirmed: true,
    confirmedAt: 100,
  },
  insights: {
    content: '洞察正文：久坐办公人群需要随身温水。',
    origin: 'ai',
    meta: { generatedAt: 20 },
    confirmed: true,
    confirmedAt: 200,
  },
  activeStep: 2,
})

function baseDraft() {
  return model.normalizeProductForm({
    name: '无定位也能确认的产品',
    sellingPoints: [
      { id: 'sp1', text: '陶瓷内胆不串味', evidence: '检测报告 GB 4806 合格' },
      { id: 'sp2', text: '只有描述没有依据', evidence: '   ' },
    ],
    analysis: upstream(),
  })
}

function confirmedDraft() {
  const base = baseDraft()
  const confirmation = model.buildSellingPointsConfirmation(base, base.analysis, 1234)
  assert.ok(confirmation)
  return model.normalizeProductForm({
    ...base,
    analysis: {
      ...base.analysis,
      sellingPointsConfirmed: true,
      sellingPointsConfirmedAt: 1234,
      sellingPointsConfirmation: confirmation,
    },
  })
}

test('selling points can be confirmed without any six-chapter positioning', () => {
  const form = baseDraft()
  assert.equal(form.analysis.position, null)
  assert.equal(form.analysis.positionConfirmed, false)
  const pending = model.sellingPointsStatusOf(form, form.analysis)
  assert.equal(pending.state, 'pending')
  assert.equal(pending.label, '待确认')
  assert.equal(pending.filledCount, 2)
  assert.equal(pending.substantiveCount, 1, '只有同时有描述与依据的卖点才算可确认')
  assert.equal(pending.canConfirm, true)
  assert.equal(model.confirmedCountOf(form.analysis), 2)

  const confirmation = model.buildSellingPointsConfirmation(form, form.analysis, 1234)
  assert.ok(confirmation)
  assert.deepEqual(confirmation.points, [{
    id: 'sp1',
    text: '陶瓷内胆不串味',
    evidence: '检测报告 GB 4806 合格',
  }])
  assert.ok(confirmation.upstream.knowledge.length > 0)
  assert.ok(confirmation.upstream.insights.length > 0)

  const confirmed = model.normalizeProductForm({
    ...form,
    analysis: {
      ...form.analysis,
      sellingPointsConfirmed: true,
      sellingPointsConfirmedAt: 1234,
      sellingPointsConfirmation: confirmation,
      activeStep: 2,
    },
  })
  assert.equal(confirmed.analysis.position, null)
  assert.equal(confirmed.analysis.positionConfirmed, false)
  assert.equal(confirmed.analysis.sellingPointsConfirmed, true)
  assert.equal(confirmed.analysis.sellingPointsConfirmedAt, 1234)
  assert.equal(model.confirmedCountOf(confirmed.analysis), 3, '三步完成只看母文档、洞察与卖点确认')

  const status = model.sellingPointsStatusOf(confirmed, confirmed.analysis)
  assert.equal(status.state, 'confirmed')
  assert.equal(status.label, '已确认')
  assert.equal(status.tone, 'ok')
  assert.equal(status.confirmedAt, 1234)
  assert.equal(status.canConfirm, false)

  const built = artifacts.buildProductArtifacts(confirmed, null)
  assert.equal(built.points.produced, true)
  assert.equal(built.points.confirmed, true)
  assert.equal(built.points.statusLabel, '已确认')
  assert.equal(built.points.stateTone, 'ok')
  assert.ok(built.points.markdown.includes('已采用核心卖点 2 条'))
  assert.ok(built.points.markdown.includes('其中 1 条同时填写了描述与依据'))
  assert.equal(built.points.markdown.includes('定位六章'), false, '深入定位已删除，不再出现在卖点卡')
  assert.equal(built.points.markdown.includes('深入定位'), false)
})

test('confirmation requires at least one point with both description and evidence', () => {
  const draft = model.normalizeProductForm({
    name: '缺依据',
    sellingPoints: [
      { id: 'sp1', text: '只有描述', evidence: '  ' },
      { id: 'sp2', text: '', evidence: '只有依据' },
    ],
    analysis: upstream(),
  })
  const status = model.sellingPointsStatusOf(draft, draft.analysis)
  assert.equal(status.state, 'incomplete')
  assert.equal(status.label, '待补充依据')
  assert.equal(status.tone, 'draft')
  assert.equal(status.canConfirm, false)
  assert.equal(model.buildSellingPointsConfirmation(draft, draft.analysis, 1), null)
  assert.equal(artifacts.buildProductArtifacts(draft, null).points.confirmed, false)

  const locked = model.normalizeProductForm({
    ...baseDraft(),
    analysis: {
      ...upstream(),
      insights: { ...upstream().insights, confirmed: false },
    },
  })
  const lockedStatus = model.sellingPointsStatusOf(locked, locked.analysis)
  assert.equal(lockedStatus.canConfirm, false, '阶段 1→2→3 门槛仍然生效')
  assert.equal(model.buildSellingPointsConfirmation(locked, locked.analysis, 1), null)
})

test('legacy positionConfirmed drafts keep positioning but selling points need review', () => {
  const legacy = model.normalizeProductForm({
    name: '旧稿产品',
    sellingPoints: [{ id: 'sp1', text: '陶瓷内胆不串味', evidence: '检测报告' }],
    analysis: {
      ...upstream(),
      position: { rawText: '## 产品与定位\n\n旧定位正文', meta: { generatedAt: 30, sessionId: 'sess-old' } },
      positionConfirmed: true,
      positionConfirmedAt: 300,
      activeStep: 2,
    },
  })
  assert.equal(legacy.analysis.positionConfirmed, true, '旧定位确认保留')
  assert.equal(legacy.analysis.positionConfirmedAt, 300)
  assert.equal(legacy.analysis.position.chapters.length, 6)
  assert.equal(legacy.analysis.position.meta.sessionId, 'sess-old')
  assert.equal(legacy.analysis.sellingPointsConfirmed, false, '旧 positionConfirmed 不当卖点已确认')
  assert.equal(legacy.analysis.sellingPointsNeedsReview, true)
  assert.equal('sellingPointsConfirmation' in legacy.analysis, false)
  assert.equal(model.confirmedCountOf(legacy.analysis), 2)

  const status = model.sellingPointsStatusOf(legacy, legacy.analysis)
  assert.equal(status.state, 'review')
  assert.equal(status.label, '待复核')
  assert.equal(status.tone, 'warn')
  assert.equal(status.canConfirm, true)

  const built = artifacts.buildProductArtifacts(legacy, null).points
  assert.equal(built.produced, true)
  assert.equal(built.confirmed, false)
  assert.equal(built.statusLabel, '待复核')
  assert.equal(built.stateTone, 'warn')
  assert.ok(built.markdown.includes('旧稿迁移：此前确认记录不作为卖点已确认'))
  assert.equal(built.markdown.includes('旧定位正文'), false, '旧定位正文不再并入卖点卡导出')
  assert.equal(built.markdown.includes('sess-old'), false)

  // 新流程里单独确认定位（写入新字段）不应被误判为旧稿迁移。
  const separate = model.normalizeProductForm({
    name: '只确认了定位',
    sellingPoints: [{ id: 'sp1', text: '陶瓷内胆不串味', evidence: '检测报告' }],
    analysis: {
      ...upstream(),
      position: { rawText: '## 产品与定位\n\n定位正文', meta: { generatedAt: 30 } },
      positionConfirmed: true,
      positionConfirmedAt: 300,
      sellingPointsConfirmed: false,
      activeStep: 2,
    },
  })
  assert.equal(separate.analysis.sellingPointsNeedsReview, undefined)
  assert.equal(model.sellingPointsStatusOf(separate, separate.analysis).state, 'pending')
})

test('changing selling points or upstream documents invalidates an existing confirmation', () => {
  const confirmed = confirmedDraft()
  assert.equal(model.sellingPointsStatusOf(confirmed, confirmed.analysis).state, 'confirmed')

  // 卖点内容变化：页面 updateForm 会调用 clearSellingPointsConfirmation(false)。
  const edited = model.normalizeProductForm({
    ...confirmed,
    sellingPoints: [
      { ...confirmed.sellingPoints[0], text: '改过的卖点描述' },
      confirmed.sellingPoints[1],
    ],
    analysis: model.clearSellingPointsConfirmation(confirmed.analysis, false),
  })
  const editedStatus = model.sellingPointsStatusOf(edited, edited.analysis)
  assert.equal(editedStatus.state, 'review')
  assert.equal(editedStatus.label, '已变更 · 待复核')
  assert.equal(editedStatus.tone, 'warn')
  assert.equal(editedStatus.canConfirm, true)
  assert.equal(edited.analysis.sellingPointsConfirmed, false)
  assert.ok(edited.analysis.sellingPointsConfirmation, '保留最近确认记录用于识别待复核')
  const editedArtifact = artifacts.buildProductArtifacts(edited, null).points
  assert.equal(editedArtifact.confirmed, false)
  assert.equal(editedArtifact.statusLabel, '已变更 · 待复核')
  assert.equal(editedArtifact.stateTone, 'warn')
  assert.ok(editedArtifact.markdown.includes('待复核：卖点或确认记录已变化'))

  // 上游母文档变化（即使内容相同、只是重新确认时间变化也会改变指纹）。
  const stale = model.normalizeProductForm({
    ...confirmed,
    analysis: model.clearSellingPointsConfirmation({
      ...confirmed.analysis,
      knowledge: { ...confirmed.analysis.knowledge, content: '母文档正文：陶瓷内胆，500ml。', confirmedAt: 101 },
    }, true),
  })
  const staleStatus = model.sellingPointsStatusOf(stale, stale.analysis)
  assert.equal(staleStatus.state, 'stale')
  assert.equal(staleStatus.label, '上游已更新')
  assert.equal(staleStatus.tone, 'warn')
  assert.equal(staleStatus.canConfirm, true)
  assert.equal(stale.analysis.sellingPointsConfirmed, false)
  const staleArtifact = artifacts.buildProductArtifacts(stale, null).points
  assert.equal(staleArtifact.confirmed, false)
  assert.equal(staleArtifact.statusLabel, '上游已更新')
  assert.equal(staleArtifact.stateTone, 'warn')
  assert.ok(staleArtifact.markdown.includes('上游已更新：请重新核对核心卖点并重新确认阶段 3。'))

  // 上游被编辑为待确认/过期时，即使不显式设置卖点过期标记，旧确认也不能继续生效。
  const upstreamEdited = model.normalizeProductForm({
    ...confirmed,
    analysis: model.clearSellingPointsConfirmation({
      ...confirmed.analysis,
      knowledge: { ...confirmed.analysis.knowledge, confirmed: false },
      insights: { ...confirmed.analysis.insights, confirmed: false, stale: true },
    }, true),
  })
  assert.equal(model.sellingPointsStatusOf(upstreamEdited, upstreamEdited.analysis).state, 'stale')
  assert.equal(artifacts.buildProductArtifacts(upstreamEdited, null).points.confirmed, false)

  // 复核/重新确认后恢复有效。
  const reconfirmed = model.normalizeProductForm({
    ...edited,
    analysis: {
      ...edited.analysis,
      sellingPointsConfirmed: true,
      sellingPointsConfirmedAt: 5678,
      sellingPointsConfirmation: model.buildSellingPointsConfirmation(edited, edited.analysis, 5678),
      sellingPointsStale: false,
      sellingPointsNeedsReview: false,
    },
  })
  const reconfirmedStatus = model.sellingPointsStatusOf(reconfirmed, reconfirmed.analysis)
  assert.equal(reconfirmedStatus.state, 'confirmed')
  assert.equal(reconfirmedStatus.confirmedAt, 5678)
  assert.equal(model.confirmedCountOf(reconfirmed.analysis), 3)
})

test('legacy positioning-only content no longer produces a selling-points artifact', () => {
  const positionOnly = model.normalizeProductForm({
    name: '只有定位',
    analysis: {
      ...upstream(),
      position: { rawText: '## 产品与定位\n\n定位正文', meta: { generatedAt: 30, sessionId: 'sess-pos' } },
      activeStep: 2,
    },
  })
  const built = artifacts.buildProductArtifacts(positionOnly, null).points
  assert.equal(built.produced, false, '深入定位已删除：仅有旧定位内容不再产出卖点档案')
  assert.equal(built.confirmed, false)
  assert.equal(built.statusLabel, '未产出')
  assert.equal(built.stateTone, 'empty')
  assert.equal(built.markdown, '')
  assert.equal(model.sellingPointsStatusOf(positionOnly, positionOnly.analysis).state, 'empty')

  const positionConfirmed = model.normalizeProductForm({
    ...positionOnly,
    analysis: { ...positionOnly.analysis, positionConfirmed: true, positionConfirmedAt: 70 },
  })
  const confirmedArtifact = artifacts.buildProductArtifacts(positionConfirmed, null).points
  assert.equal(confirmedArtifact.produced, false)
  assert.equal(confirmedArtifact.confirmed, false, '定位确认不等于卖点确认')
  assert.equal(confirmedArtifact.statusLabel, '未产出')
  assert.equal(confirmedArtifact.stateTone, 'empty')
  assert.equal(model.confirmedCountOf(positionConfirmed.analysis), 2)
})

test('candidate parsing accepts legacy 3 and new 5/6/8, rejects 9 and malformed evidence', () => {
  const line = (index) => ({ text: `建议：合成卖点候选${index}\n原文：独立包装` })
  for (const count of [3, 5, 6, 8]) {
    const parsed = model.parseSellingPointCandidates(Array.from({ length: count }, (_, index) => line(index)))
    assert.equal(parsed.length, count)
    assert.deepEqual(parsed[0], { text: '建议：合成卖点候选0', evidence: '原文：独立包装' })
  }
  for (const count of [2, 9]) {
    assert.equal(
      model.parseSellingPointCandidates(Array.from({ length: count }, (_, index) => line(index))),
      null,
      `${count} 条候选应被拒绝`,
    )
  }
  assert.equal(model.parseSellingPointCandidates([]), null)
  assert.equal(model.parseSellingPointCandidates(undefined), null)
  assert.equal(model.parseSellingPointCandidates([{ text: '建议：有建议没有原文' }]), null)
  assert.equal(model.parseSellingPointCandidates(Array.from({ length: 3 }, () => ({ text: '建议：\n原文：独立包装' }))), null)
  assert.equal(model.parseSellingPointCandidates(Array.from({ length: 3 }, () => ({ text: '建议：描述\n原文：独立包装\n多余行' }))), null)
  assert.equal(model.parseSellingPointCandidates(Array.from({ length: 3 }, () => ({ text: '不是约定格式' }))), null)
})

test('field extraction that appends a selling point invalidates the confirmation record', () => {
  const source = '产品卖点：陶瓷内胆不串味。'
  const confirmed = model.normalizeProductForm({
    ...confirmedDraft(),
    intake: { text: source, updatedAt: 1 },
  })
  assert.equal(model.sellingPointsStatusOf(confirmed, confirmed.analysis).state, 'confirmed')
  const batch = extraction.parseExtractionItems(
    [{ text: JSON.stringify({ fields: [{ field: 'sellingPoint', value: '杯盖可拆洗', quote: '陶瓷内胆不串味' }] }) }],
    { requestId: 'req-confirm', productKey: '', sourceText: source, now: 1000 },
  )
  assert.ok(batch)
  const candidate = batch.candidates.find((item) => item.field === 'sellingPoint')
  assert.ok(candidate)
  const result = extraction.applyExtractionSelection(confirmed, batch, [candidate.id], 1001, '')
  assert.equal(result.ok, true)
  assert.equal(result.form.sellingPoints.length, 3)
  assert.equal(result.form.analysis.sellingPointsConfirmed, false)
  const status = model.sellingPointsStatusOf(result.form, result.form.analysis)
  assert.equal(status.state, 'review')
  assert.equal(status.label, '已变更 · 待复核')
})

test('normalizeProductForm keeps 3–8 selling points readable from old drafts', () => {
  for (const count of [3, 5, 6, 8]) {
    const normalized = model.normalizeProductForm({
      name: '旧卖点草稿',
      sellingPoints: Array.from({ length: count }, (_, index) => ({
        id: `sp-${index}`,
        text: `卖点${index}`,
        evidence: `依据${index}`,
      })),
    })
    assert.equal(normalized.sellingPoints.length, count)
    assert.equal(model.substantivePointCount(normalized), count)
  }
  const tooMany = model.normalizeProductForm({
    name: '越界草稿',
    sellingPoints: Array.from({ length: 9 }, (_, index) => ({
      id: `sp-${index}`,
      text: `卖点${index}`,
      evidence: `依据${index}`,
    })),
  })
  assert.equal(tooMany.sellingPoints.length, 8, '表单上限 8 条；候选解析对 9 条整体拒绝')
})
