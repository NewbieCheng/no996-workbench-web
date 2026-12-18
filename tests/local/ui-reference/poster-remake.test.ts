import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { POSTER_REMAKE_STEPS, demoImages, demoProductList, getDemoImage } from '../../../src/local/ui-reference/index.ts'
import {
  REMAKE_CONFIRM_KEYS,
  REMAKE_FIELD_LIMITS,
  REMAKE_HISTORY_PRESETS,
  REMAKE_REFERENCE_SAMPLES,
  REMAKE_SIZE_OPTIONS,
  allConfirmedRemake,
  buildAnalysisPreset,
  buildExportSummary,
  buildRemakePrompt,
  canGenerateRemake,
  createInitialPosterRemakeState,
  fitRemakePreview,
  getDraftCompleteness,
  getGenerateBlockReason,
  getRemakeChecks,
  getSafeDemoImage,
  getStepBlockReason,
  pickSamplePosterForDraft,
  pointsToText,
  posterRemakeReducer,
  runRemakeChecks,
  textToPoints,
} from '../../../src/features/poster-remake/model.ts'
import type {
  PosterRemakeAction,
  PosterRemakeState,
  RemakeConfirmKey,
} from '../../../src/features/poster-remake/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

function run(state: PosterRemakeState, action: PosterRemakeAction): PosterRemakeState {
  return posterRemakeReducer(state, action)
}

function readyState(sampleId = 'poster-reference'): PosterRemakeState {
  let state = createInitialPosterRemakeState()
  state = run(state, { type: 'choose-reference', sampleId })
  state = run(state, { type: 'analysis-resolved' })
  return state
}

function confirmAll(state: PosterRemakeState): PosterRemakeState {
  let next = state
  for (const key of REMAKE_CONFIRM_KEYS) next = run(next, { type: 'toggle-confirm', key, checked: true })
  return next
}

function generatedState(): PosterRemakeState {
  let state = readyState()
  state = run(state, { type: 'go-step', step: 'quality-check' })
  state = confirmAll(state)
  state = run(state, { type: 'begin-generate' })
  state = run(state, { type: 'generate-resolved' })
  return state
}

function readSource(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

test('初始状态：参考海报空态、默认产品草稿与步骤文案', () => {
  const state = createInitialPosterRemakeState()
  assert.equal(state.step, 'reference')
  assert.equal(state.reference, null)
  assert.equal(state.analysis.status, 'idle')
  assert.equal(state.productId, 'demo-product')
  assert.equal(state.draft?.copyId, 'copy-selling')
  assert.equal(state.draft?.productName, 'AI超级助理')
  assert.equal(state.draft?.size, '3:4')
  assert.equal(getDraftCompleteness(state.draft).complete, true)
  assert.equal(state.confirmations.noOriginalBrand, false)
  assert.equal(state.confirmations.noCopyrightCopy, false)
  assert.equal(state.confirmations.productFidelity, false)
  assert.equal(state.generated, null)
  assert.equal(state.view, 'layout')
  assert.equal(state.generating, false)
  assert.deepEqual(state.savedWorks, [])
  assert.equal(state.dialog, null)
  assert.equal(state.notice, null)
  assert.equal(getStepBlockReason(state, 'reference'), null)
  assert.ok(getStepBlockReason(state, 'breakdown'))
  assert.ok(getStepBlockReason(state, 'copy'))
  assert.ok(getStepBlockReason(state, 'quality-check'))
  assert.deepEqual(
    POSTER_REMAKE_STEPS.map((item) => item.label),
    ['参考海报', '拆解要点', '我的文案', '质检生成'],
  )
  assert.deepEqual(
    REMAKE_SIZE_OPTIONS.map((item) => item.id),
    ['3:4', '9:16', '1:1'],
  )
})

test('步骤门禁与示例拆解：未选参考不能进后续步骤，拆解完成后可走到质检', () => {
  let state = createInitialPosterRemakeState()
  state = run(state, { type: 'go-step', step: 'copy' })
  assert.equal(state.step, 'reference')
  assert.match(state.notice?.text ?? '', /还没有选择参考海报/)
  state = run(state, { type: 'go-step', step: 'quality-check' })
  assert.equal(state.step, 'reference')

  state = run(state, { type: 'choose-reference', sampleId: 'poster-reference' })
  assert.equal(state.step, 'breakdown')
  assert.equal(state.analysis.status, 'loading')
  assert.equal(state.analysis.simulatedFailure, false)
  assert.equal(state.reference?.sampleId, 'poster-reference')
  assert.equal(state.reference?.width, 720)
  assert.equal(state.reference?.height, 960)
  assert.equal(state.reference?.size, '3:4')
  assert.equal(state.notice?.action, 'select-reference-poster')
  assert.equal(getStepBlockReason(state, 'copy'), '参考海报拆解尚未完成')

  state = run(state, { type: 'go-step', step: 'copy' })
  assert.equal(state.step, 'breakdown')
  assert.match(state.notice?.text ?? '', /拆解尚未完成/)

  state = run(state, { type: 'analysis-resolved' })
  assert.equal(state.analysis.status, 'ready')
  assert.equal(state.analysis.ratio, '3:4')
  assert.ok(state.analysis.summary.length > 20)
  assert.equal(state.analysis.palette.length, 5)
  assert.equal(state.analysis.items.length, 6)
  assert.deepEqual(
    [...new Set(state.analysis.items.map((item) => item.dimension))].sort(),
    ['color', 'layout', 'text'],
  )
  assert.equal(state.analysis.items.filter((item) => item.editable).length, 5)
  assert.equal(state.analysis.items.find((item) => !item.editable)?.id, 'breakdown-color-main')
  assert.deepEqual(state.analysis.colorNotes, [...state.analysis.colorNotes])
  assert.match(state.notice?.text ?? '', /已切换到示例拆解/)
  assert.match(state.notice?.text ?? '', /未连接真实服务/)
  assert.equal(getStepBlockReason(state, 'copy'), null)
  assert.equal(getStepBlockReason(state, 'quality-check'), null)

  state = run(state, { type: 'go-step', step: 'copy' })
  assert.equal(state.step, 'copy')
  state = run(state, { type: 'go-step', step: 'quality-check' })
  assert.equal(state.step, 'quality-check')
})

test('拆解加载与失败示例：选择、失败、重试与立即失败都可回到 ready', () => {
  let state = createInitialPosterRemakeState()
  state = run(state, { type: 'choose-reference', sampleId: 'poster-work-selling-red-white', simulateFailure: true })
  assert.equal(state.step, 'breakdown')
  assert.equal(state.analysis.status, 'loading')
  assert.equal(state.analysis.simulatedFailure, true)
  assert.equal(state.reference?.size, '9:16')
  assert.equal(state.reference?.width, 720)
  assert.equal(state.reference?.height, 1280)
  assert.equal(state.draft?.size, '9:16')

  const blockedStep = run(state, { type: 'go-step', step: 'copy' })
  assert.equal(blockedStep.step, 'breakdown')

  const failed = run(state, { type: 'analysis-resolved' })
  assert.equal(failed.analysis.status, 'failed')
  assert.match(failed.analysis.errorMessage ?? '', /模拟/)
  assert.match(failed.analysis.errorMessage ?? '', /没有发起任何真实请求/)
  assert.equal(getGenerateBlockReason(failed), '参考海报拆解失败，请先重试示例拆解')
  assert.equal(getRemakeChecks(failed).find((item) => item.id === 'analysis')?.level, 'fail')

  const retrying = run(failed, { type: 'retry-analysis' })
  assert.equal(retrying.analysis.status, 'loading')
  assert.equal(retrying.analysis.simulatedFailure, false)
  const retried = run(retrying, { type: 'analysis-resolved' })
  assert.equal(retried.analysis.status, 'ready')
  assert.equal(retried.analysis.items.length, 6)
  assert.equal(retrying.notice?.action, '重试拆解示例')

  const loadingAgain = run(retried, { type: 'show-analysis-failure' })
  assert.equal(loadingAgain.step, 'breakdown')
  assert.equal(loadingAgain.analysis.status, 'loading')
  assert.equal(loadingAgain.analysis.simulatedFailure, true)
  const failedAgain = run(loadingAgain, { type: 'analysis-resolved' })
  assert.equal(failedAgain.analysis.status, 'failed')

  let immediate = run(createInitialPosterRemakeState(), { type: 'choose-reference', sampleId: 'poster-reference' })
  immediate = run(immediate, { type: 'analysis-failed' })
  assert.equal(immediate.analysis.status, 'failed')
  assert.equal(immediate.analysis.simulatedFailure, false)
  assert.match(immediate.analysis.errorMessage ?? '', /示例拆解失败/)
  // 非 loading 状态下 analysis-failed / analysis-resolved 不应改变状态
  assert.equal(run(immediate, { type: 'analysis-failed' }).analysis.status, 'failed')
  assert.equal(run(immediate, { type: 'analysis-resolved' }), run(immediate, { type: 'analysis-resolved' }))
})

test('示例参考图选择、清空与重选：尺寸信息来自共享本地图片', () => {
  assert.equal(REMAKE_REFERENCE_SAMPLES.length, 4)
  for (const sample of REMAKE_REFERENCE_SAMPLES) {
    const image = getDemoImage(sample.imageId)
    assert.ok(image, `${sample.imageId} 应在 demoImages 中`)
    assert.equal(sample.width, image!.width)
    assert.equal(sample.height, image!.height)
    assert.equal(sample.posterId, sample.id)
    const safe = getSafeDemoImage(sample.imageId)
    assert.ok(safe)
    assert.match(safe!.src, /^data:image\/svg\+xml;charset=utf-8,/)
  }
  assert.equal(getDemoImage('poster-reference')?.width, 720)
  assert.equal(getDemoImage('poster-reference')?.height, 960)
  assert.equal(getSafeDemoImage('https://example.invalid/poster.png'), null)
  assert.equal(getSafeDemoImage('not-an-image-id'), null)

  let state = readyState('poster-work-ingredient-emerald')
  assert.equal(state.draft?.size, '1:1')
  assert.equal(state.reference?.width, 720)
  assert.equal(state.reference?.height, 720)
  assert.equal(state.analysis.status, 'ready')
  assert.match(state.analysis.summary, /1:1/)

  const cleared = run(state, { type: 'clear-reference' })
  assert.equal(cleared.reference, null)
  assert.equal(cleared.analysis.status, 'idle')
  assert.equal(cleared.analysis.items.length, 0)
  assert.equal(cleared.step, 'reference')
  assert.equal(cleared.generated, null)
  assert.equal(cleared.view, 'layout')
  assert.equal(cleared.draft?.productId, 'demo-product')
  assert.equal(cleared.draft?.size, '1:1')
  assert.match(cleared.notice?.text ?? '', /清空参考海报/)

  const reselected = run(cleared, { type: 'choose-reference', sampleId: 'poster-reference' })
  assert.equal(reselected.analysis.status, 'loading')
  assert.equal(reselected.step, 'breakdown')
  assert.equal(reselected.draft?.size, '3:4')
  const resolved = run(reselected, { type: 'analysis-resolved' })
  assert.equal(resolved.analysis.status, 'ready')
  assert.equal(resolved.analysis.posterId, 'poster-reference')

  // 未知样张 id 不改变状态，只给出提示
  const unknown = run(resolved, { type: 'choose-reference', sampleId: 'missing-sample' })
  assert.equal(unknown.draft, resolved.draft)
  assert.equal(unknown.reference, resolved.reference)
  assert.match(unknown.notice?.text ?? '', /没有找到该示例参考图/)
})

test('拆解编辑：三组拆解点可选择，只有可编辑项可改，选项 / 取色 / 细节同步更新', () => {
  const base = readyState()
  const colorItem = base.analysis.items.find((item) => !item.editable)!
  const editable = base.analysis.items.find((item) => item.editable)!

  // 不可编辑项：选中只给提示，值不会被修改
  const selectedLocked = run(base, { type: 'select-breakdown-item', itemId: colorItem.id })
  assert.equal(selectedLocked.analysis.selectedItemId, colorItem.id)
  assert.match(selectedLocked.notice?.text ?? '', /不可编辑/)
  const lockedAttempt = run(selectedLocked, { type: 'update-breakdown-item', itemId: colorItem.id, value: '被篡改' })
  assert.equal(lockedAttempt, selectedLocked)

  // 可编辑项：更新值、记录已手改，原状态与共享样例不受影响
  const selected = run(base, { type: 'select-breakdown-item', itemId: editable.id })
  assert.equal(selected.analysis.selectedItemId, editable.id)
  const edited = run(selected, { type: 'update-breakdown-item', itemId: editable.id, value: '新的拆解要点' })
  assert.equal(edited.analysis.items.find((item) => item.id === editable.id)?.value, '新的拆解要点')
  assert.equal(edited.analysis.lastEditedItemId, editable.id)
  assert.equal(edited.notice?.action, 'edit-breakdown')
  assert.equal(base.analysis.items.find((item) => item.id === editable.id)?.value, editable.value)
  const tooLong = run(edited, { type: 'update-breakdown-item', itemId: editable.id, value: '字'.repeat(200) })
  assert.equal(
    tooLong.analysis.items.find((item) => item.id === editable.id)?.value.length,
    REMAKE_FIELD_LIMITS.breakdownValue,
  )

  // 复刻强度 / 构图 / 标题位置
  let state = run(tooLong, { type: 'set-analysis-option', key: 'strength', value: 'full' })
  assert.equal(state.analysis.strength, 'full')
  state = run(state, { type: 'set-analysis-option', key: 'composition', value: 'left' })
  assert.equal(state.analysis.composition, 'left')
  state = run(state, { type: 'set-analysis-option', key: 'titlePosition', value: 'bottom' })
  assert.equal(state.analysis.titlePosition, 'bottom')
  assert.equal(run(state, { type: 'set-analysis-option', key: 'composition', value: 'diagonal' as never }), state)

  // 取色：色板内可设强调色，色板外忽略；颜色输入校验十六进制
  const paletteAccent = state.analysis.palette[1]!
  const swatch = run(state, { type: 'select-swatch', value: paletteAccent })
  assert.equal(swatch.analysis.accent, paletteAccent)
  assert.equal(run(swatch, { type: 'select-swatch', value: '#123456' }), swatch)
  const bg = run(swatch, { type: 'select-analysis-color', key: 'bg', value: '#abcdef' })
  assert.equal(bg.analysis.bg, '#abcdef')
  assert.equal(run(bg, { type: 'select-analysis-color', key: 'bg', value: 'red' }), bg)
  assert.equal(run(bg, { type: 'select-analysis-color', key: 'fg', value: '#fff' }).analysis.fg, '#fff')

  // 更多细节：限长 + 补全待核对项
  const detail = run(bg, { type: 'set-analysis-detail', key: 'lighting', value: ' 顶光 '.repeat(80) })
  assert.equal(detail.analysis.lighting.length, REMAKE_FIELD_LIMITS.analysisDetail)

  const alt = readyState('poster-work-scene-warm-brown')
  assert.equal(getRemakeChecks(alt).find((item) => item.id === 'analysis')?.level, 'warn')
  assert.equal(alt.analysis.items.length, 6)
  const filled = run(alt, { type: 'autofill-analysis' })
  assert.equal(getRemakeChecks(filled).find((item) => item.id === 'analysis')?.level, 'pass')
  assert.equal(/待核对/.test(filled.analysis.background), false)
  assert.equal(/待核对/.test(alt.analysis.background), true)
  assert.equal(buildAnalysisPreset('poster-reference')?.status, 'ready')
  assert.equal(buildAnalysisPreset('no-such-poster'), null)
})

test('文案编辑：草稿选择、字段限长、自定义标记与未填完提示', () => {
  let state = readyState()
  assert.equal(state.draft?.copyId, 'copy-selling')
  assert.equal(state.draft?.sourceId, 'selling-point-card')
  assert.equal(state.draft?.callToAction.length > 0, true)
  assert.equal(state.draft?.points.every((point) => point.title.length > 0), true)

  const picked = run(state, { type: 'pick-copy', copyId: 'copy-scene' })
  assert.equal(picked.draft?.copyId, 'copy-scene')
  assert.equal(picked.draft?.sourceId, 'user-insight-card')
  assert.match(picked.draft?.headline ?? '', /每天写内容/)
  assert.equal(picked.draft?.size, '3:4')
  assert.equal(picked.notice?.action, 'edit-remake-copy')

  let edited = run(picked, { type: 'update-draft', patch: { headline: '自定义标题' } })
  assert.equal(edited.draft?.headline, '自定义标题')
  assert.equal(edited.draft?.copyId, 'custom')
  assert.equal(edited.notice?.action, 'edit-remake-copy')

  // 各字段限长
  edited = run(edited, { type: 'update-draft', patch: { headline: '长'.repeat(120) } })
  assert.equal(edited.draft?.headline.length, REMAKE_FIELD_LIMITS.headline)
  const clippedDesc = run(edited, {
    type: 'update-draft',
    patch: { subline: '副'.repeat(120), callToAction: '行'.repeat(120), footnote: '注'.repeat(120), badge: '标'.repeat(60), signature: '款'.repeat(60) },
  })
  assert.equal(clippedDesc.draft?.subline.length, REMAKE_FIELD_LIMITS.subline)
  assert.equal(clippedDesc.draft?.callToAction.length, REMAKE_FIELD_LIMITS.callToAction)
  assert.equal(clippedDesc.draft?.footnote.length, REMAKE_FIELD_LIMITS.footnote)
  assert.equal(clippedDesc.draft?.badge.length, REMAKE_FIELD_LIMITS.badge)
  assert.equal(clippedDesc.draft?.signature.length, REMAKE_FIELD_LIMITS.signature)
  const clippedPoints = run(edited, {
    type: 'update-draft',
    patch: {
      points: [
        { title: '一'.repeat(40), desc: '二'.repeat(80) },
        { title: '二', desc: '' },
        { title: '三', desc: '' },
        { title: '四', desc: '' },
        { title: '五', desc: '' },
        { title: '六', desc: '' },
      ],
    },
  })
  assert.equal(clippedPoints.draft?.points.length, REMAKE_FIELD_LIMITS.maxPoints)
  assert.equal(clippedPoints.draft?.points[0]?.title.length, REMAKE_FIELD_LIMITS.pointTitle)
  assert.equal(clippedPoints.draft?.points[0]?.desc.length, REMAKE_FIELD_LIMITS.pointDesc)

  // 未填完：清空标题 / 卖点 / 行动语
  const noHeadline = run(edited, { type: 'update-draft', patch: { headline: '' } })
  assert.equal(getDraftCompleteness(noHeadline.draft).complete, false)
  assert.ok(getDraftCompleteness(noHeadline.draft).missing.includes('主标题'))
  assert.equal(getRemakeChecks(noHeadline).find((item) => item.id === 'copy-title')?.level, 'fail')
  const noPoints = run(edited, { type: 'update-draft', patch: { points: [] } })
  assert.ok(getDraftCompleteness(noPoints.draft).missing.includes('卖点条'))
  assert.equal(getRemakeChecks(noPoints).find((item) => item.id === 'copy-points')?.level, 'fail')
  const noCta = run(edited, { type: 'update-draft', patch: { callToAction: '  ' } })
  assert.ok(getDraftCompleteness(noCta.draft).missing.includes('行动语'))
  const emptyTitlePoint = run(edited, { type: 'update-draft', patch: { points: [{ title: '', desc: '仅有说明' }] } })
  assert.equal(getRemakeChecks(emptyTitlePoint).find((item) => item.id === 'copy-points')?.level, 'fail')

  // 只改比例不改自定义文案标记
  let resized = run(edited, { type: 'update-draft', patch: { size: '9:16' } })
  assert.equal(resized.draft?.size, '9:16')
  assert.equal(resized.draft?.copyId, 'custom')
  assert.equal(resized.notice?.action, 'switch-size')
  resized = run(resized, { type: 'update-draft', patch: { size: '16:9' as never } })
  assert.equal(resized.draft?.size, '9:16')

  // 资料来源：仅更新展示标记
  const sourced = run(edited, { type: 'select-source', sourceId: 'product-master-doc' })
  assert.equal(sourced.draft?.sourceId, 'product-master-doc')
  assert.equal(sourced.draft?.copyId, 'custom')
  assert.equal(sourced.notice?.action, '切换资料来源')

  // 文案草稿选择列表与卖点文本往返
  assert.equal(pointsToText([{ title: 'A', desc: 'B' }, { title: 'C', desc: '' }]), 'A｜B\nC')
  assert.deepEqual(textToPoints('A｜B\nC\n\nD|E|F\nG｜H\nI｜J\nK｜L'), [
    { title: 'A', desc: 'B' },
    { title: 'C', desc: '' },
    { title: 'D', desc: 'E|F' },
    { title: 'G', desc: 'H' },
    { title: 'I', desc: 'J' },
  ])
  assert.deepEqual(textToPoints('   \n  '), [])
  assert.deepEqual(textToPoints('标题｜'), [{ title: '标题', desc: '' }])
})

test('产品切换：无产品空态与缺资料示例，回到完整产品恢复对应状态', () => {
  let state = readyState()
  assert.equal(demoProductList.length, 2)

  const missing = run(state, { type: 'select-product', productId: 'missing-materials-product' })
  assert.equal(missing.productId, 'missing-materials-product')
  assert.equal(missing.draft?.productId, 'missing-materials-product')
  assert.equal(missing.draft?.copyId, 'custom')
  assert.deepEqual(missing.draft?.points, [])
  assert.equal(missing.draft?.callToAction, '')
  assert.equal(missing.draft?.productName, 'AI超级助理 · 待补资料版')
  assert.equal(missing.generated, null)
  assert.equal(missing.view, 'layout')
  assert.equal(missing.notice?.action, 'select-product')
  assert.match(missing.notice?.text ?? '', /缺资料示例/)
  const missingCompleteness = getDraftCompleteness(missing.draft)
  assert.equal(missingCompleteness.complete, false)
  assert.ok(missingCompleteness.missing.includes('卖点条'))
  assert.ok(missingCompleteness.missing.includes('行动语'))
  const missingChecks = getRemakeChecks(missing)
  assert.equal(missingChecks.find((item) => item.id === 'product')?.level, 'warn')
  assert.equal(missingChecks.find((item) => item.id === 'copy-title')?.level, 'fail')
  assert.equal(missingChecks.find((item) => item.id === 'copy-points')?.level, 'fail')
  assert.equal(canGenerateRemake(missing), false)

  // 在缺资料产品上主动选示例草稿：仍保留缺资料警告，但文案字段可编辑
  const picked = run(missing, { type: 'pick-copy', copyId: 'copy-ingredient' })
  assert.equal(picked.draft?.copyId, 'copy-ingredient')
  assert.equal(picked.draft?.productId, 'missing-materials-product')
  assert.equal(picked.draft?.productName, 'AI超级助理 · 待补资料版')
  assert.equal(getRemakeChecks(picked).find((item) => item.id === 'product')?.level, 'warn')

  // 切到无产品空态
  const empty = run(picked, { type: 'select-product', productId: null })
  assert.equal(empty.productId, null)
  assert.equal(empty.draft, null)
  assert.equal(empty.generated, null)
  assert.equal(empty.reference?.sampleId, 'poster-reference')
  assert.equal(empty.analysis.status, 'ready')
  assert.match(empty.notice?.text ?? '', /无产品空态示例/)
  const emptyChecks = getRemakeChecks(empty)
  assert.equal(emptyChecks.find((item) => item.id === 'product')?.level, 'fail')
  assert.equal(emptyChecks.find((item) => item.id === 'copy-title')?.level, 'fail')
  assert.equal(emptyChecks.find((item) => item.id === 'copy-points')?.level, 'fail')
  assert.equal(canGenerateRemake(empty), false)
  assert.equal(run(empty, { type: 'go-step', step: 'copy' }).step, 'breakdown')
  assert.match(run(empty, { type: 'go-step', step: 'copy' }).notice?.text ?? '', /还没有选择产品/)
  const blockedPick = run(empty, { type: 'pick-copy', copyId: 'copy-scene' })
  assert.equal(blockedPick.draft, null)
  assert.match(blockedPick.notice?.text ?? '', /无产品空态/)
  const blockedSave = run(empty, { type: 'save-work' })
  assert.equal(blockedSave.savedWorks.length, 0)
  const blockedExport = run(empty, { type: 'open-export', format: 'png' })
  assert.equal(blockedExport.dialog, null)

  // 重新选择产品，还原默认草稿；未知产品不改变状态
  const restored = run(empty, { type: 'select-product', productId: 'demo-product' })
  assert.equal(restored.draft?.productId, 'demo-product')
  assert.equal(restored.draft?.copyId, 'copy-selling')
  assert.equal(getDraftCompleteness(restored.draft).complete, true)
  assert.equal(restored.analysis.status, 'ready')
  assert.equal(restored.reference?.sampleId, 'poster-reference')
  const unknownProduct = run(restored, { type: 'select-product', productId: 'not-a-product' })
  assert.equal(unknownProduct.draft, restored.draft)
  assert.match(unknownProduct.notice?.text ?? '', /没有找到该示例产品/)
})

test('三项确认门禁：未全部勾选不能生成；全部勾选且质检无 fail 才能拼装预置样张', () => {
  let state = readyState()
  state = run(state, { type: 'go-step', step: 'quality-check' })
  assert.equal(allConfirmedRemake(state.confirmations), false)
  assert.equal(canGenerateRemake(state), false)
  assert.match(getGenerateBlockReason(state) ?? '', /三项版权与质检确认/)

  const blocked = run(state, { type: 'begin-generate' })
  assert.equal(blocked.generating, false)
  assert.equal(blocked.generated, null)
  assert.equal(blocked.step, 'quality-check')
  assert.match(blocked.notice?.text ?? '', /未能进入示例生成/)
  assert.match(blocked.notice?.text ?? '', /三项/)

  const keys: RemakeConfirmKey[] = ['noOriginalBrand', 'noCopyrightCopy', 'productFidelity']
  for (const [index, key] of keys.entries()) {
    state = run(state, { type: 'toggle-confirm', key, checked: true })
    assert.equal(state.notice?.action, 'toggle-remake-confirm')
    assert.equal(canGenerateRemake(state), index === keys.length - 1)
  }
  assert.equal(allConfirmedRemake(state.confirmations), true)
  assert.equal(getRemakeChecks(state).find((item) => item.id === 'copyright')?.level, 'pass')
  assert.equal(canGenerateRemake(state), true)

  // 取消一项后重新被拦截
  const unchecked = run(state, { type: 'toggle-confirm', key: 'noCopyrightCopy', checked: false })
  assert.equal(canGenerateRemake(unchecked), false)
  assert.equal(getRemakeChecks(unchecked).find((item) => item.id === 'copyright')?.level, 'warn')
  state = run(unchecked, { type: 'toggle-confirm', key: 'noCopyrightCopy', checked: true })
  assert.equal(canGenerateRemake(state), true)

  let generating = run(state, { type: 'begin-generate' })
  assert.equal(generating.generating, true)
  assert.equal(generating.generated, null)
  assert.equal(canGenerateRemake(generating), false)
  assert.equal(generating.dialog, null)
  assert.match(generating.notice?.text ?? '', /正在拼装预置示例样张/)
  assert.equal(run(generating, { type: 'generate-resolved' }).generating, false)

  const done = run(generating, { type: 'generate-resolved' })
  assert.equal(done.generating, false)
  assert.ok(done.generated)
  assert.equal(done.view, 'ai')
  assert.equal(done.generated?.size, '3:4')
  assert.equal(done.generated?.imageId, pickSamplePosterForDraft(done.draft!).previewImageId)
  assert.ok(getSafeDemoImage(done.generated!.imageId))
  assert.match(done.notice?.text ?? '', /预置示例样张/)
  assert.match(done.notice?.text ?? '', /未连接真实服务/)
  assert.equal(done.notice?.action, 'generate-remake')

  // layout / ai 对照
  const layout = run(done, { type: 'switch-view', view: 'layout' })
  assert.equal(layout.view, 'layout')
  assert.equal(layout.notice?.action, 'switch-remake-view')
  const ai = run(layout, { type: 'switch-view', view: 'ai' })
  assert.equal(ai.view, 'ai')

  // 尚未生成时不能切到“生成结果”
  const noResult = run(state, { type: 'switch-view', view: 'ai' })
  assert.equal(noResult.view, 'layout')
  assert.match(noResult.notice?.text ?? '', /尚无预置示例结果/)

  // 有 fail 时即使三项全勾选也不能生成；带 warn 允许生成
  const failing = run(state, { type: 'update-draft', patch: { headline: '' } })
  assert.equal(canGenerateRemake(failing), false)
  assert.match(getGenerateBlockReason(failing) ?? '', /质检有未通过项/)
  const blockedByFail = run(failing, { type: 'begin-generate' })
  assert.equal(blockedByFail.generating, false)
  assert.equal(blockedByFail.generated, null)
  assert.equal(blockedByFail.step, 'quality-check')

  const alt = readyState('poster-work-selling-red-white')
  let altReady = run(alt, { type: 'go-step', step: 'quality-check' })
  altReady = confirmAll(altReady)
  assert.equal(getRemakeChecks(altReady).some((item) => item.level === 'warn'), true)
  assert.equal(canGenerateRemake(altReady), true)
  let altGen = run(altReady, { type: 'begin-generate' })
  altGen = run(altGen, { type: 'generate-resolved' })
  assert.equal(altGen.generated?.size, '9:16')
  assert.equal(altGen.generated?.imageId, 'poster-finished-selling')

  // 取消生成
  const cancelled = run(generating, { type: 'cancel-generate' })
  assert.equal(cancelled.generating, false)
  assert.equal(cancelled.generated, null)
  assert.match(cancelled.notice?.text ?? '', /取消示例生成/)
  assert.equal(run(createInitialPosterRemakeState(), { type: 'cancel-generate' }).generating, false)

  // 每种画幅对应唯一共享成品样张
  const size169 = run(state, { type: 'update-draft', patch: { size: '9:16' } })
  const size11 = run(state, { type: 'update-draft', patch: { size: '1:1' } })
  assert.equal(pickSamplePosterForDraft(size169.draft!).previewImageId, 'poster-finished-selling')
  assert.equal(pickSamplePosterForDraft(size11.draft!).previewImageId, 'poster-finished-ingredient')
  const fit34 = fitRemakePreview('3:4')
  assert.deepEqual([fit34.previewW, fit34.previewH], [300, 400])
  const fit916 = fitRemakePreview('9:16')
  assert.deepEqual([fit916.previewW, fit916.previewH], [248, 440])
  const fit11 = fitRemakePreview('1:1')
  assert.deepEqual([fit11.previewW, fit11.previewH], [300, 300])
})

test('作品库与复刻历史：保存快照、再次打开、预置样张、移除与空结果', () => {
  const generated = generatedState()
  assert.equal(generated.step, 'quality-check')
  const originalHeadline = generated.draft!.headline

  const saved = run(generated, { type: 'save-work' })
  assert.equal(saved.savedWorks.length, 1)
  assert.equal(saved.savedCounter, 1)
  assert.match(saved.notice?.text ?? '', /本次会话示例/)
  const work = saved.savedWorks[0]!
  assert.equal(work.draft.headline, originalHeadline)
  assert.equal(work.generated?.imageId, generated.generated?.imageId)
  assert.equal(work.reference?.sampleId, 'poster-reference')
  assert.equal(allConfirmedRemake(work.draft ? generated.confirmations : generated.confirmations), true)

  // 保存后继续编辑不应污染快照；打开快照恢复保存时状态并重置三项确认
  const edited = run(saved, { type: 'update-draft', patch: { headline: '保存后修改的标题' } })
  assert.notEqual(edited.draft?.headline, originalHeadline)
  assert.equal(edited.savedWorks[0]!.draft.headline, originalHeadline)
  const reopened = run(edited, { type: 'open-work', workId: work.id })
  assert.equal(reopened.draft?.headline, originalHeadline)
  assert.equal(reopened.draft?.copyId, generated.draft!.copyId)
  assert.equal(reopened.generated?.imageId, generated.generated?.imageId)
  assert.equal(reopened.view, 'ai')
  assert.equal(reopened.step, saved.step)
  assert.equal(allConfirmedRemake(reopened.confirmations), false)
  assert.equal(reopened.dialog, null)
  assert.match(reopened.notice?.text ?? '', /三项确认已重置/)

  // 打开预置历史样张
  assert.equal(REMAKE_HISTORY_PRESETS.length, 3)
  assert.ok(REMAKE_HISTORY_PRESETS.some((preset) => preset.id === 'poster-work-selling-red-white'))
  const preset = run(reopened, { type: 'open-work', workId: 'poster-work-selling-red-white' })
  assert.equal(preset.draft?.size, '9:16')
  assert.equal(preset.draft?.copyId, 'copy-selling')
  assert.equal(preset.generated?.imageId, 'poster-finished-selling')
  assert.equal(preset.analysis.status, 'ready')
  assert.equal(preset.view, 'ai')
  assert.equal(preset.step, 'quality-check')
  assert.equal(preset.reference?.sampleId, 'poster-reference')
  assert.equal(allConfirmedRemake(preset.confirmations), false)
  assert.ok(getSafeDemoImage('poster-finished-selling'))
  assert.match(preset.notice?.text ?? '', /已打开预置历史样张/)

  const bogus = run(preset, { type: 'open-work', workId: 'not-a-work' })
  assert.equal(bogus.draft, preset.draft)
  assert.match(bogus.notice?.text ?? '', /不存在/)

  // 删除仅影响本地作品库
  const deleted = run(saved, { type: 'delete-work', workId: work.id })
  assert.equal(deleted.savedWorks.length, 0)
  assert.match(deleted.notice?.text ?? '', /移除/)

  // 弹层开关与历史筛选
  let dialog = run(createInitialPosterRemakeState(), { type: 'open-history' })
  assert.deepEqual(dialog.dialog, { type: 'history', filter: 'all' })
  assert.equal(dialog.notice?.action, 'open-remake-history')
  dialog = run(dialog, { type: 'set-history-filter', filter: 'saved' })
  assert.equal(dialog.historyFilter, 'saved')
  assert.deepEqual(dialog.dialog, { type: 'history', filter: 'saved' })
  dialog = run(dialog, { type: 'set-history-filter', filter: 'nonsense' as never })
  assert.equal(dialog.historyFilter, 'saved')
  assert.equal(run(dialog, { type: 'close-dialog' }).dialog, null)
  const picker = run(dialog, { type: 'open-reference-picker' })
  assert.deepEqual(picker.dialog, { type: 'reference-picker' })
  assert.equal(picker.notice?.action, '选择示例参考图')
  assert.equal(run(picker, { type: 'close-dialog' }).dialog, null)
  const reopenedHistory = run(picker, { type: 'open-history', filter: 'presets' })
  assert.deepEqual(reopenedHistory.dialog, { type: 'history', filter: 'presets' })

  // 尚未拆解时不能保存
  const notReady = run(createInitialPosterRemakeState(), { type: 'save-work' })
  assert.equal(notReady.savedWorks.length, 0)
  assert.match(notReady.notice?.text ?? '', /尚无可保存/)
})

test('导出预览与提示词：只打开页内弹层，纯文本摘要不含可执行 HTML', () => {
  const state = generatedState()
  let exportState = run(state, { type: 'open-export', format: 'png' })
  assert.deepEqual(exportState.dialog, { type: 'export', format: 'png' })
  assert.equal(exportState.notice?.action, 'export-remake')
  assert.match(exportState.notice?.text ?? '', /不会生成、保存或下载图片文件/)
  exportState = run(exportState, { type: 'open-export', format: 'html' })
  assert.deepEqual(exportState.dialog, { type: 'export', format: 'html' })
  assert.match(exportState.notice?.text ?? '', /HTML 导出预览弹层/)

  const failing = run(state, { type: 'update-draft', patch: { headline: '' } })
  const blockedPng = run(failing, { type: 'open-export', format: 'png' })
  assert.equal(blockedPng.dialog, null)
  assert.match(blockedPng.notice?.text ?? '', /质检有未通过项/)
  const stillHtml = run(failing, { type: 'open-export', format: 'html' })
  assert.deepEqual(stillHtml.dialog, { type: 'export', format: 'html' })

  const summary = buildExportSummary(state.draft!, state.analysis, state.generated)
  assert.match(summary, /纯文本示例/)
  assert.match(summary, /预置示例样张/)
  assert.equal(/<script|<!doctype|<html|onerror=/i.test(summary), false)
  assert.equal(/https?:\/\//i.test(summary), false)

  const prompt = buildRemakePrompt(state.draft!, state.analysis)
  assert.match(prompt, /参考海报拆解/)
  assert.match(prompt, /最高优先级原则/)
  assert.match(prompt, /行动语：/)
  assert.equal(/<script/i.test(prompt), false)
  assert.equal(/https?:\/\//i.test(prompt), false)

  // 自定义文案包含尖括号时，在模型里仍是普通字符串，不会拼成 HTML/脚本
  const text = '<img src=x onerror=alert(1)>'
  const custom = run(state, { type: 'update-draft', patch: { headline: text } })
  assert.equal(custom.draft?.headline, text)
  const customSummary = buildExportSummary(custom.draft!, custom.analysis, custom.generated)
  assert.ok(customSummary.includes(text))
  assert.equal(typeof customSummary, 'string')
})

test('质检清单：pass / warn / fail 与原页检查项覆盖标题、卖点、产品、拆解、版权', () => {
  const base = readyState()
  const checks = getRemakeChecks(base)
  assert.deepEqual(checks.map((item) => item.id), ['copy-title', 'copy-points', 'product', 'analysis', 'copyright'])
  assert.equal(checks.find((item) => item.id === 'copy-title')?.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'copy-points')?.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'product')?.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'analysis')?.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'copyright')?.level, 'warn')

  const longTitle = run(base, { type: 'update-draft', patch: { headline: '这是一个超过十八个字的主标题用来触发版式提醒' } })
  assert.equal(getRemakeChecks(longTitle).find((item) => item.id === 'copy-title')?.level, 'warn')
  const tooManyPoints = run(base, {
    type: 'update-draft',
    patch: { points: [{ title: '一', desc: '' }, { title: '二', desc: '' }, { title: '三', desc: '' }, { title: '四', desc: '' }] },
  })
  assert.equal(getRemakeChecks(tooManyPoints).find((item) => item.id === 'copy-points')?.level, 'warn')

  const notReady = run(createInitialPosterRemakeState(), { type: 'begin-generate' })
  const idleChecks = getRemakeChecks(notReady)
  assert.equal(idleChecks.find((item) => item.id === 'product')?.level, 'pass')
  assert.equal(idleChecks.find((item) => item.id === 'analysis')?.level, 'fail')
  assert.equal(notReady.step, 'reference')
  assert.match(notReady.notice?.text ?? '', /请先选择一张示例参考海报/)

  // runRemakeChecks 可直接处理空状态（纯函数）
  const bare = runRemakeChecks(null, null, null, { noOriginalBrand: false, noCopyrightCopy: false, productFidelity: false })
  assert.equal(bare.filter((item) => item.level === 'fail').length, 4)
  assert.equal(bare.find((item) => item.id === 'copyright')?.level, 'warn')
})

test('源码边界：页面 / 模型 / 样式无网络、存储、真实下载、上传读盘或危险 HTML', () => {
  const page = readSource('src/features/poster-remake/PosterRemakePage.tsx')
  const model = readSource('src/features/poster-remake/model.ts')
  const css = readSource('src/features/poster-remake/poster-remake.css')
  const stripComments = (source: string) =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
  const combined = `${stripComments(page)}\n${stripComments(model)}`

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /XMLHttpRequest/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /EventSource/],
    ['localStorage', /localStorage/],
    ['sessionStorage', /sessionStorage/],
    ['indexedDB', /indexedDB/],
    ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
    ['html-to-image / toPng', /html-to-image|\btoPng\b/],
    ['clipboard', /navigator\.clipboard/],
    ['createObjectURL', /URL\.(?:create|revoke)ObjectURL/],
    ['anchor download', /\.download\s*=/],
    ['dynamic anchor', /document\.createElement\(['"]a['"]\)/],
    ['window.open', /window\.open\s*\(/],
    ['eval', /\beval\s*\(/],
    ['new Function', /new Function\s*\(/],
    ['FileReader', /FileReader/],
    ['file picker API', /show(?:Open|Save)FilePicker/],
    ['file input', /type=['"]file['"]/],
    ['old service import', /from ['"][^'"]*(?:\/services\/|\/api\/|poster-remake\/codex)/],
    ['old codex helper', /generateRemakePosterWithCodex/],
    ['external URL in code', /https?:\/\//],
    ['innerHTML assignment', /\.innerHTML\s*=/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `PosterRemakePage.tsx / model.ts 不应出现 ${name}`)
  }

  // 样式限定在 .pr-page 内，不触碰全局 body / html / :root
  assert.ok((css.match(/\.pr-page/g) ?? []).length > 40)
  for (const globalSelector of ['\nbody', '\nhtml', '\n:root', '\n* {', '\n.dark', '\n:where(body']) {
    assert.equal(css.includes(globalSelector), false, `poster-remake.css 不应包含全局选择器 ${globalSelector.trim()}`)
  }
  assert.equal(/position:\s*fixed/.test(css.replace(/\.pr-page \.pr-modal-overlay\s*\{[^}]*\}/, '')), false)

  // 页面结构与原页关键内容存在
  const requiredInPage = [
    'export default function PosterRemakePage',
    'onNotice',
    "'./poster-remake.css'",
    'previewFooterNote()',
    'POSTER_REMAKE_STEPS',
    '上传一张你觉得好的参考海报',
    '换一张参考海报',
    '清空参考海报',
    '核对参考海报拆解',
    '拆解摘要',
    '更多细节（陈列、光影、字体等，可对照参考图补充）',
    '复刻强度',
    '构图',
    '标题位置',
    '我的文案',
    '换成我的文案',
    '资料来源',
    '从产品档案选一条作为起点',
    '行动语',
    '文案未填完',
    '质检与版权确认',
    '生成前三项确认',
    '直接生成海报',
    '复刻预览',
    '生成结果',
    '版式预览',
    '导出 PNG',
    'HTML',
    '存为作品',
    '复刻历史',
    '查看拆解失败示例',
    '重试拆解示例',
    '没有可展示的历史作品（空结果示例）',
    '不读取、不上传本机文件',
    '不会创建、保存或下载任何真实文件',
    'role="dialog"',
    'aria-modal="true"',
    "event.key === 'Escape'",
    'getSafeDemoImage',
  ]
  for (const text of requiredInPage) {
    assert.ok(page.includes(text), `PosterRemakePage.tsx 缺少预期内容：${text}`)
  }
  const requiredInModel = [
    '成图中不会出现参考海报的原品牌 Logo、原商品名称或原文案',
    '只借鉴构图、配色与版式逻辑，不照搬参考海报中受版权保护的角色、插画或独特标识',
    '成图里的产品外观会与我的真实实拍逐项核对，不改造型、不编造文字',
    '示例拆解失败',
    'view: \'ai\'',
  ]
  for (const text of requiredInModel) {
    assert.ok(model.includes(text), `model.ts 缺少预期内容：${text}`)
  }

  // 页面里的图片只通过受限 helper 取共享示例图，不接用户输入或外链
  assert.match(page, /getSafeDemoImage\(/)
  assert.equal(/<img[^>]*\bsrc=\{(?!referenceImage\.src|generatedImage\.src|image\.src)/.test(page), false)
  // every static image id used for images is present in the shared demo image index
  for (const id of ['poster-reference', 'poster-finished-scene', 'poster-finished-selling', 'poster-finished-ingredient']) {
    assert.ok(demoImages[id], `${id} 应在共享 demoImages`)
  }
})

test('共享样例不被改写：多次 reducer 调用后共享对象保持原值', () => {
  const before = JSON.stringify({
    analysis: getRemakeChecks,
    headline: createInitialPosterRemakeState().draft?.headline,
  })
  let state = readyState('poster-work-selling-red-white')
  state = run(state, { type: 'set-analysis-detail', key: 'background', value: '本地修改' })
  state = run(state, { type: 'update-draft', patch: { headline: '本地修改标题' } })
  state = run(state, { type: 'pick-copy', copyId: 'copy-scene' })
  state = run(state, { type: 'autofill-analysis' })
  state = run(state, { type: 'autofill-analysis' })
  const fresh = readyState('poster-work-selling-red-white')
  assert.equal(fresh.analysis.background.includes('待核对'), true)
  assert.equal(state.analysis.background.includes('待核对'), false)
  assert.notEqual(getDemoImage('poster-reference'), undefined)
  const after = JSON.stringify({
    analysis: getRemakeChecks,
    headline: createInitialPosterRemakeState().draft?.headline,
  })
  assert.equal(after, before)
  // 共享预设每次返回新对象，修改一个不影响另一个
  const p1 = buildAnalysisPreset('poster-reference')!
  const p2 = buildAnalysisPreset('poster-reference')!
  p1.items[0]!.value = '本地改写'
  p1.colorNotes.push('本地追加')
  assert.notEqual(p2.items[0]!.value, '本地改写')
  assert.equal(p2.colorNotes.includes('本地追加'), false)
})
