/**
 * Pure Node coverage for the script-lab modules extracted in the C split:
 * input builders, outcome parsing and export helpers. No React, DOM or browser.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createInitialConfig, normalizeLiveDraft, normalizeVideoDraft } from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/model.ts'
import { buildLiveInput, buildVideoInput } from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/inputs.ts'
import { scriptItems } from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/outcome.ts'
import { downloadTextFile, spokenScriptText } from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/export.ts'

const context = {
  spaceId: 'space-1',
  projectId: 'project-1',
  prefill: { topic: '预填主题', productText: '预填产品', personaText: '预填人设文本' },
  products: [{ id: 'prod-1', label: '通勤保温杯', text: '450ml 保温杯' }],
  personas: [{ id: 'persona-1', label: '理性讲解者', text: '语速平稳' }],
}
const productRef = { id: 'prod-1', label: '通勤保温杯', text: '450ml 保温杯' }
const personaRef = { id: 'persona-1', label: '理性讲解者', text: '语速平稳' }
const videoSegments = [
  { id: 'v1', name: '开场', purpose: '抓注意', spoken: '早上出门你会带什么杯子？', visual: '桌面特写' },
  { id: 'v2', name: '卖点', purpose: '讲保温', spoken: '十二小时长效保温', visual: '杯口热气' },
]
const liveSegments = [
  { id: 'l1', name: '暖场', purpose: '聚人', spoken: '欢迎来到直播间', action: '看镜头' },
]
const liveProducts = [
  { id: 'p1', name: '保温杯', note: '主推' },
  { id: 'p2', name: '  ', note: '' },
]

test('video input builders keep form semantics, reference mode and rewrite targets', () => {
  const base = {
    context, config: createInitialConfig('video', context), segments: videoSegments,
    material: '自有素材：通勤场景', purposeAuto: true, personaOn: true,
    productRef, personaRef, taskMode: 'generate',
  }
  const input = buildVideoInput(base)
  assert.equal(input.pageId, 'video-script')
  assert.equal(input.actionId, 'video-script:generate')
  assert.equal(input.methodId, 'video-script')
  assert.equal(input.mode, 'generate')
  assert.equal(input.goal, '自动判断')
  assert.equal(input.params.goal, '自动判断')
  assert.equal(input.params.structureId, 'auto')
  assert.equal(input.params.intro, '自有素材：通勤场景')
  assert.equal(input.form.topic, '预填主题')
  assert.equal(input.form.productRefId, 'prod-1')
  assert.equal(input.form.personaRefId, 'persona-1')
  assert.equal(input.form.personaText, '理性讲解者')
  assert.equal(input.persona?.id, 'persona-1')
  assert.match(input.params.currentSegments, /1\. 开场：早上出门你会带什么杯子？/)

  const breakdown = buildVideoInput({ ...base, breakdownMode: true, personaOn: false })
  assert.equal(breakdown.params.goal, '参考拆解')
  assert.equal(breakdown.params.structureId, 'breakdown')
  assert.equal(breakdown.form.personaRefId, '')
  assert.equal(breakdown.persona, null)

  const target = videoSegments[1]
  const rewrite = buildVideoInput({ ...base, taskMode: 'rewrite', target, personaOn: false })
  assert.equal(rewrite.actionId, 'video-script:rewrite')
  assert.equal(rewrite.mode, 'rewrite')
  assert.equal(rewrite.targetItemId, 'v2')
  assert.equal(rewrite.targetText, '十二小时长效保温')
  assert.equal(rewrite.params.targetName, '卖点')
  assert.equal(rewrite.params.targetVisual, '杯口热气')
})

test('live input builders include only named products and keep target action fields', () => {
  const config = createInitialConfig('live', context)
  const input = buildLiveInput({
    context, config, segments: liveSegments, products: liveProducts, personaOn: false,
    productRef, personaRef, taskMode: 'generate',
  })
  assert.equal(input.pageId, 'live-script')
  assert.equal(input.actionId, 'live-script:generate')
  assert.equal(input.params.products, '1. 保温杯 — 主推')
  assert.equal(input.form.topic, '预填主题')
  assert.equal(input.persona, null)
  assert.equal(input.form.personaRefId, '')

  const target = liveSegments[0]
  const rewrite = buildLiveInput({
    context, config, segments: liveSegments, products: liveProducts, personaOn: true,
    productRef, personaRef, taskMode: 'rewrite', target,
  })
  assert.equal(rewrite.actionId, 'live-script:rewrite')
  assert.equal(rewrite.targetItemId, 'l1')
  assert.equal(rewrite.targetText, '欢迎来到直播间')
  assert.equal(rewrite.params.targetAction, '看镜头')
  assert.equal(rewrite.params.targetPurpose, '聚人')
})

test('outcome parsing rejects incomplete or empty candidates and preserves whitespace', () => {
  assert.deepEqual(scriptItems({ status: 'completed', items: [{ text: '第一段' }, { text: '  第二段 ' }] }), ['第一段', '  第二段 '])
  assert.throws(() => scriptItems({ status: 'completed', items: [] }), /缺少完整脚本候选/)
  assert.throws(() => scriptItems({ status: 'completed', items: [{ text: '段' }], itemsTruncated: true }), /缺少完整脚本候选/)
  assert.throws(() => scriptItems({ status: 'completed', items: [{ text: '   ' }] }), /脚本候选为空/)
})

test('export helpers trim spoken text, skip empty segments and fail soft without a DOM', () => {
  assert.equal(
    spokenScriptText([
      { ...videoSegments[0], spoken: '  第一句  ' },
      { ...videoSegments[1], spoken: '   ' },
      { ...videoSegments[1], spoken: '第二句' },
    ]),
    '第一句\n\n第二句',
  )
  assert.equal(spokenScriptText([]), '')
  assert.equal(downloadTextFile('a.md', '# a'), false)
})

test('extracted execution modules stay free of React and DOM module-level access', () => {
  const base = 'plugins/workbench-brand/src/client/studios/restored/script-lab/'
  for (const file of ['inputs.ts', 'outcome.ts']) {
    const source = readFileSync(new URL(`../../../${base}${file}`, import.meta.url), 'utf8')
    assert.equal(/from ['"]react/.test(source), false, `${file} must not import React`)
    assert.equal(source.includes('useState') || source.includes('useEffect'), false, `${file} must not use React hooks`)
  }
})

test('draft normalizers keep script-lab shared forms compatible', () => {
  const video = normalizeVideoDraft({ config: { mode: 'video', product: '保温杯' }, segments: videoSegments, material: '素材' })
  assert.equal(video.config.product, '保温杯')
  assert.equal(video.segments.length, 2)
  assert.equal(video.material, '素材')
  const live = normalizeLiveDraft({ config: { mode: 'live', product: '直播主题' }, segments: liveSegments, products: liveProducts })
  assert.equal(live.config.product, '直播主题')
  assert.equal(live.segments.length, 1)
})
