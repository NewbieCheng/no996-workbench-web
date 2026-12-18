import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as script from '../../../src/features/script-lab/ui-reference/model.ts'
import type { QuickMaterial, ReferenceScriptConfig } from '../../../src/features/script-lab/ui-reference/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const UI_DIR = 'src/features/script-lab/ui-reference'

function readSource(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function videoReadyConfig(): ReferenceScriptConfig {
  let config = script.createDefaultConfig('video')
  config = { ...config, product: 'AI超级助理' }
  config = script.selectPurpose(config, 'acquisition')
  config = script.selectStructurePreset(config, 'acq-audience-callout')
  return script.fillSampleDetails(config)
}

test('默认配置与可见选项：视频/直播时长、平台、四类目的与结构都保留', () => {
  const video = script.createDefaultConfig('video')
  assert.equal(video.mode, 'video')
  assert.equal(video.product, '')
  assert.equal(video.durationSec, 60)
  assert.equal(video.goal, '获客')
  assert.equal(video.purpose, undefined)
  assert.deepEqual(video.structure, { kind: 'auto' })
  assert.equal(video.platform, '抖音')
  assert.equal(video.strength, 50)
  assert.equal(video.interactionNodes, 3)
  assert.deepEqual(video.materials, {})
  assert.deepEqual(video.mustWords, [])
  assert.deepEqual(video.bannedWords, [])

  const live = script.createDefaultConfig('live')
  assert.equal(live.mode, 'live')
  assert.equal(live.durationSec, 1800)
  assert.equal(live.goal, '成交')
  assert.equal(live.platform, '抖音')
  assert.equal(live.purpose, undefined)
  assert.deepEqual(live.structure, { kind: 'auto' })

  assert.deepEqual(script.VIDEO_DURATIONS.map((item) => item.seconds), [30, 60, 120, 180, 300])
  assert.deepEqual(script.VIDEO_DURATIONS.map((item) => item.label), ['30秒', '60秒', '120秒', '180秒', '300秒'])
  assert.deepEqual(script.LIVE_DURATIONS.map((item) => item.seconds), [300, 900, 1800, 3600, 7200])
  assert.deepEqual(script.LIVE_DURATIONS.map((item) => item.label), ['5分钟', '15分钟', '30分钟', '1小时', '2小时'])
  assert.deepEqual([...script.VIDEO_PLATFORMS], ['抖音', '视频号', '小红书', '快手'])
  assert.deepEqual([...script.LIVE_PLATFORMS], ['抖音', '视频号', '淘宝', '快手'])
  assert.deepEqual([...script.LIVE_GOALS], ['获客', '流量', '成交'])
  assert.equal(script.PLATFORM_HINT_TABLE.video['抖音']?.tagline, '前 3 秒留人')
  assert.equal(script.PLATFORM_HINT_TABLE.live['淘宝']?.tagline, '成交场')

  assert.deepEqual(script.SCRIPT_PURPOSES.map((purpose) => purpose.id), [
    'acquisition',
    'persona',
    'opinion',
    'conversion',
  ])
  assert.deepEqual(script.SCRIPT_PURPOSES.map((purpose) => purpose.label), [
    '获客型',
    '人设型',
    '观点·干货型',
    '转化型',
  ])
  const structureIds: string[] = []
  for (const purpose of script.SCRIPT_PURPOSES) {
    assert.equal(purpose.structures.length, 4, `${purpose.label} 应有四套结构`)
    assert.ok(purpose.summary.length > 0)
    for (const structure of purpose.structures) {
      structureIds.push(structure.id)
      assert.ok(structure.name.length > 0 && structure.summary.length > 0)
      assert.ok(structure.segments.length >= 4, `${structure.name} 至少四段`)
      assert.ok(Math.abs(sum(structure.segments.map((segment) => segment.share)) - 1) < 1e-9)
      assert.ok(structure.segments.every((segment) => segment.name && segment.purpose && segment.share > 0))
    }
    const required = purpose.materials.filter((field) => field.required)
    assert.ok(required.length >= 2, `${purpose.label} 应保留关键事实必填项`)
  }
  assert.equal(structureIds.length, 16)
  assert.equal(new Set(structureIds).size, 16)
  assert.deepEqual(
    script.SCRIPT_PURPOSES.flatMap((purpose) => purpose.structures.slice(0, 1).map((item) => item.name)),
    ['人群点名型', '经历转折型', '反常识论证型', '痛点解决型（PAS）'],
  )

  assert.deepEqual(script.QUICK_VIDEO_FRAMEWORKS.map((item) => item.name), [
    '痛点反转型',
    '干货清单型',
    '观点表达型',
    '故事经历型',
    '避坑提醒型',
  ])
  for (const framework of script.QUICK_VIDEO_FRAMEWORKS) {
    assert.ok(framework.suitableFor.length > 0)
    assert.ok(framework.segments.length >= 4)
    assert.ok(framework.segments.every((segment) => segment.label && segment.timing && segment.hint))
  }
  assert.deepEqual(script.QUICK_VIDEO_PURPOSES.map((item) => item.name), [
    '观点干货型',
    '获客型',
    '转化型',
    '人设型',
  ])
  assert.ok(script.QUICK_VIDEO_PURPOSES.every((item) => item.structures.length === 4))
  assert.deepEqual(script.QUICK_REPLICA_LENGTH_OPTIONS.map((item) => item.value), ['auto', 'short', 'deep'])
  assert.deepEqual(script.QUICK_REPLICA_LENGTH_OPTIONS.map((item) => item.label), ['按素材决定', '短稿', '深度稿'])

  assert.deepEqual(script.LIVE_STRUCTURE_PRESETS.map((item) => item.id), [
    'live-five-chapter',
    'live-single-product',
    'live-knowledge',
    'live-qna',
  ])
  assert.deepEqual(script.LIVE_STRUCTURE_PRESETS.map((item) => item.name), [
    '固定五章',
    '单品爆破',
    '知识直播',
    '答疑直播',
  ])
  assert.deepEqual(script.LIVE_STRUCTURE_PRESETS.filter((item) => item.recommended).map((item) => item.id), [
    'live-five-chapter',
  ])
  assert.ok(script.LIVE_STRUCTURE_PRESETS.every((item) => item.segmentLabels.length === item.shares.length))
  assert.equal(script.VIDEO_QUICK_SEGMENTS.length, 9)
  assert.equal(script.LIVE_QUICK_SEGMENTS.length, 11)
  assert.deepEqual(script.MAX_CUSTOM_SEGMENTS, { video: 7, live: 10 })
  assert.deepEqual(script.DEFAULT_CUSTOM_VIDEO_LABELS, ['痛点', '共情', '干货', '送钩子'])
  assert.deepEqual(script.DEFAULT_CUSTOM_LIVE_LABELS, ['开场暖场', '产品介绍', '互动问答', '促单环节', '复盘收尾'])
})

test('目的选择：同步目标并清空旧结构；结构化预设在视频与直播下解析一致', () => {
  let config = script.createDefaultConfig('video')
  config = { ...config, product: 'AI超级助理' }
  config = script.selectPurpose(config, 'acquisition')
  assert.equal(config.goal, '获客')
  assert.equal(config.purpose, 'acquisition')
  assert.deepEqual(config.structure, { kind: 'auto' })
  assert.deepEqual(
    script.checkReadiness(config).map((issue) => issue.field),
    ['structure', 'materials.problem', 'materials.method', 'materials.channel'],
  )

  config = script.selectStructurePreset(config, 'acq-audience-callout')
  assert.deepEqual(config.structure, { kind: 'preset', presetId: 'acq-audience-callout' })
  assert.deepEqual(
    script.resolveStructureSegments(config).map((segment) => segment.name),
    ['点名人群', '具体困境', '原因判断', '可执行办法', '沟通入口'],
  )
  assert.ok(Math.abs(sum(script.resolveStructureSegments(config).map((segment) => segment.share)) - 1) < 1e-9)
  const preview = script.previewSegmentsFor(config)
  assert.deepEqual(preview.map((segment) => segment.name), [
    '点名人群',
    '具体困境',
    '原因判断',
    '可执行办法',
    '沟通入口',
  ])
  assert.equal(sum(preview.map((segment) => segment.seconds)), 60)
  assert.ok(preview.every((segment) => segment.seconds >= 1 && segment.flexWeight > 0))

  // 改时长后预览跟着变。
  const longer = script.previewSegmentsFor({ ...config, durationSec: 120 })
  assert.equal(sum(longer.map((segment) => segment.seconds)), 120)

  // 换目的必须清空旧结构并同步 goal；因此不会出现「人设型 + 获客结构」。
  const persona = script.selectPurpose(config, 'persona')
  assert.equal(persona.goal, '人设')
  assert.equal(persona.structure.kind, 'auto')
  assert.deepEqual(script.resolveStructureSegments(persona), [])
  assert.ok(script.validateAdvancedRequest(persona).ok === false)
  assert.ok(script.validateAdvancedRequest({ ...persona, product: 'AI超级助理' }).ok === false)

  // 16 套结构都能解析为合法分段。
  for (const purpose of script.SCRIPT_PURPOSES) {
    let next = script.selectPurpose({ ...config, product: 'AI超级助理' }, purpose.id)
    for (const structure of purpose.structures) {
      next = script.selectStructurePreset(next, structure.id)
      const resolved = script.resolveStructureSegments(next)
      assert.deepEqual(resolved.map((segment) => segment.name), structure.segments.map((segment) => segment.name))
      assert.ok(Math.abs(sum(script.previewSegmentsFor(next).map((segment) => segment.seconds)) - 60) <= 2)
    }
  }

  // 直播：产品名 + 目标即可提交；默认结构与预设、自定义都能解析。
  let live = script.createDefaultConfig('live')
  live = { ...live, product: 'AI超级助理 · 家庭装' }
  assert.equal(script.checkReadiness(live).length, 0)
  assert.deepEqual(script.validateAdvancedRequest(live), { ok: true })
  assert.equal(script.activeLivePresetId(live), 'live-five-chapter')
  const livePreview = script.previewSegmentsFor(live)
  assert.deepEqual(livePreview.map((segment) => segment.name), [
    '开场暖场',
    '产品介绍',
    '痛点共鸣',
    '促单环节',
    '复盘收尾',
  ])
  assert.deepEqual(livePreview.map((segment) => segment.seconds), [180, 450, 360, 540, 270])
  assert.ok(livePreview[0]!.highlight)

  live = script.selectStructurePreset(live, 'live-knowledge')
  assert.equal(script.activeLivePresetId(live), 'live-knowledge')
  assert.deepEqual(script.previewSegmentsFor(live).map((segment) => segment.name), [
    '开场提问',
    '问题拆解',
    '方法讲解',
    '案例演示',
    '答疑互动',
    '复盘收尾',
  ])
  // 不存在的 preset 回落到固定五章，而不是空预览。
  assert.equal(script.activeLivePresetId(script.selectStructurePreset(live, 'not-exist')), 'live-five-chapter')
})

test('资料完整性检查：视频关键事实必填、直播只校验产品名，前后步骤可定位', () => {
  const empty = script.createDefaultConfig('video')
  assert.deepEqual(script.validateAdvancedRequest(empty), {
    ok: false,
    message: '请先填写产品或主题。',
    step: 0,
  })

  let config: ReferenceScriptConfig = { ...empty, product: 'AI超级助理' }
  assert.deepEqual(script.checkReadiness(config).map((issue) => issue.field), ['purpose', 'structure'])
  assert.equal(script.validateAdvancedRequest(config).step, 1)
  assert.match(script.validateAdvancedRequest(config).message ?? '', /还缺 2 项：创作目的、叙事结构/)

  config = script.selectPurpose(config, 'conversion')
  assert.equal(script.validateAdvancedRequest(config).step, 2)
  assert.match(script.validateAdvancedRequest(config).message ?? '', /还缺 4 项：叙事结构、实际交付/)
  config = script.selectStructurePreset(config, 'conv-pain-solution')
  const missingFacts = script.validateAdvancedRequest(config)
  assert.equal(missingFacts.ok, false)
  assert.equal(missingFacts.step, 2)
  assert.match(missingFacts.message ?? '', /还缺 3 项：实际交付、适合对象、唯一行动入口/)
  assert.ok(script.checkReadiness(config).every((issue) => issue.step === 2))

  config = { ...config, intro: '我自己的介绍，不能被覆盖' }
  const filled = script.fillSampleDetails(config)
  assert.equal(filled.intro, '我自己的介绍，不能被覆盖')
  assert.equal(filled.audience, script.FIELD_PRESETS.audience[0])
  assert.equal(filled.sellingPoints, script.FIELD_PRESETS.sellingPoints[0])
  assert.equal(filled.pain, script.FIELD_PRESETS.pain[0])
  assert.equal(filled.materials.delivery, script.SAMPLE_MATERIALS.conversion.delivery)
  assert.equal(filled.materials.fitFor, script.SAMPLE_MATERIALS.conversion.fitFor)
  assert.equal(filled.materials.action, script.SAMPLE_MATERIALS.conversion.action)
  assert.deepEqual(filled, script.fillSampleDetails(filled), '示例填充应可重复而不改已填内容')
  assert.deepEqual(script.validateAdvancedRequest(filled), { ok: true })
  assert.equal(script.checkReadiness(filled).length, 0)

  // 每个目的补全后都能走到「示例结果」。
  for (const purpose of script.SCRIPT_PURPOSES) {
    let next = script.selectPurpose({ ...empty, product: 'AI超级助理' }, purpose.id)
    next = script.selectStructurePreset(next, purpose.structures[0]!.id)
    next = script.fillSampleDetails(next)
    assert.deepEqual(script.validateAdvancedRequest(next), { ok: true }, purpose.label)
  }

  assert.equal(script.strengthLabel(33), '轻度种草')
  assert.equal(script.strengthLabel(34), '平衡')
  assert.equal(script.strengthLabel(66), '平衡')
  assert.equal(script.strengthLabel(67), '强促单')
  assert.deepEqual(script.parseWordList('真实青柚汁、细密气泡\n0 蔗糖，低糖'), [
    '真实青柚汁',
    '细密气泡',
    '0 蔗糖',
    '低糖',
  ])
  assert.equal(script.formatWordList(['真实青柚汁', '细密气泡']), '真实青柚汁、细密气泡')
  assert.equal(script.videoTargetChars(60), 250)
  assert.equal(script.formatTimecode(0), '00:00')
  assert.equal(script.formatTimecode(65), '01:05')
})

test('选填项计数与配置签名：改任何关键设置都会让旧结果变为「设置已更改」', () => {
  const base = script.createDefaultConfig('video')
  assert.deepEqual(script.countFilledOptionalFields(base), { filled: 0, total: 8 })
  const filled = script.fillSampleDetails(videoReadyConfig())
  assert.deepEqual(script.countFilledOptionalFields(filled), { filled: 4, total: 8 })
  const live = script.createDefaultConfig('live')
  assert.deepEqual(script.countFilledOptionalFields(live), { filled: 0, total: 11 })
  assert.deepEqual(
    script.countFilledOptionalFields({ ...live, offer: '真实福利', interactionNodes: 5 }),
    { filled: 2, total: 11 },
  )

  const signature = script.configurationSignature(filled)
  assert.equal(typeof signature, 'string')
  assert.equal(script.configurationSignature(script.cloneConfig(filled)), signature)
  assert.notEqual(script.configurationSignature({ ...filled, audience: '另一类人' }), signature)
  assert.notEqual(script.configurationSignature({ ...filled, purpose: 'opinion' }), signature)
  assert.notEqual(
    script.configurationSignature({ ...filled, materials: { ...filled.materials, problem: '换一个问题' } }),
    signature,
  )
  assert.notEqual(script.configurationSignature({ ...filled, durationSec: 120 }), signature)
  assert.notEqual(script.configurationSignature({ ...filled, strength: 51 }), signature)

  // cloneConfig 必须深拷贝 materials / structure / 数组，页面编辑不污染快照。
  const clone = script.cloneConfig(filled)
  assert.notEqual(clone, filled)
  assert.notEqual(clone.materials, filled.materials)
  assert.notEqual(clone.mustWords, filled.mustWords)
  assert.notEqual(clone.structure, filled.structure)
  clone.materials.problem = '本地改写'
  clone.mustWords.push('新词')
  assert.notEqual(filled.materials.problem, '本地改写')
  assert.equal(filled.mustWords.includes('新词'), false)
  assert.equal(script.configurationSignature(clone) === signature, false)
})

test('自定义结构：至少两段、去重、最多 7（视频）/10（直播）段，并进入预览', () => {
  assert.deepEqual(script.parseCustomSegments('痛点 + 共情＋干货+送钩子'), ['痛点', '共情', '干货', '送钩子'])
  assert.deepEqual(script.normalizeCustomSegments([' 开场 ', '产品介绍', '开场', ''], 'live'), ['开场', '产品介绍'])
  assert.equal(script.normalizeCustomSegments(['只有一段'], 'video'), null)
  assert.equal(script.normalizeCustomSegments([], 'live'), null)
  assert.equal(script.normalizeCustomSegments(Array.from({ length: 12 }, (_, i) => `段${i}`), 'live')?.length, 10)
  assert.equal(script.normalizeCustomSegments(Array.from({ length: 12 }, (_, i) => `段${i}`), 'video')?.length, 7)

  let live = script.createDefaultConfig('live')
  live = { ...live, product: 'AI超级助理 · 家庭装' }
  const unchanged = script.commitCustomSegments(live, ['只一段'])
  assert.equal(unchanged, live, '少于两段时不修改原配置')
  live = script.commitCustomSegments(live, ['开场', '讲干货', '答疑', '收尾'])
  assert.deepEqual(live.structure, { kind: 'custom', text: '开场 + 讲干货 + 答疑 + 收尾' })
  assert.equal(script.activeLivePresetId(live), 'custom')
  assert.deepEqual(script.resolveStructureSegments(live).map((segment) => segment.name), [
    '开场',
    '讲干货',
    '答疑',
    '收尾',
  ])
  assert.ok(Math.abs(sum(script.resolveStructureSegments(live).map((segment) => segment.share)) - 1) < 1e-9)
  assert.equal(sum(script.previewSegmentsFor(live).map((segment) => segment.seconds)), 1800)

  let video = videoReadyConfig()
  video = script.commitCustomSegments(video, ['钩子', '讲清做法', '行动'])
  assert.equal(video.structure.kind, 'custom')
  assert.deepEqual(script.resolveStructureSegments(video).map((segment) => segment.name), ['钩子', '讲清做法', '行动'])
  assert.equal(script.previewSegmentsFor(video).length, 3)

  assert.equal(script.isHookSegment('开场暖场'), true)
  assert.equal(script.isHookSegment('痛点场景'), true)
  assert.equal(script.isHookSegment('产品介绍'), false)
  assert.ok(script.quickSegmentsFor('live').includes('福利发放'))
  assert.equal(script.quickSegmentsFor('live').includes('烹饪过程'), false)
  assert.ok(script.quickSegmentsFor('video').includes('痛点场景'))
  assert.ok(script.quickSegmentsFor('video').includes('自然引导'))
})

test('视频示例结果：分镜、时间码、评审、指标与硬校验全部来自本地样例', () => {
  const config = script.createPresetSampleConfig('video', 0)
  assert.equal(config.purpose, 'conversion')
  assert.equal(config.structure.kind, 'preset')
  assert.deepEqual(script.validateAdvancedRequest(config), { ok: true })

  const result = script.buildSampleResult(config)
  assert.equal(result.usedMock, true)
  assert.match(result.assumption, /未调用任何模型/)
  assert.equal(result.segments.length, 5)
  assert.deepEqual(result.segments.map((segment) => segment.name), [
    '具体问题',
    '现实影响',
    '解决机制',
    '实际交付与边界',
    '适配与唯一行动',
  ])
  assert.equal(result.segments[0]!.startSec, 0)
  for (let index = 1; index < result.segments.length; index += 1) {
    assert.equal(result.segments[index]!.startSec, result.segments[index - 1]!.endSec)
  }
  assert.equal(result.segments.at(-1)!.endSec, config.durationSec)
  assert.ok(Math.abs(sum(result.segments.map((segment) => segment.share)) - 1) < 1e-9)
  assert.ok(result.segments.every((segment) => segment.spoken.length > 10 && segment.visual && segment.purpose))
  assert.ok(result.segments.every((segment) => segment.versions.length === 1 && segment.versions[0]!.round === 1))
  assert.equal(result.review.length, result.segments.length)
  assert.ok(result.review.every((item) => item.retention >= 0 && item.retention <= 100 && item.primaryIssue))
  assert.equal(result.review.filter((item) => item.mustFix).length, 1)
  assert.equal(result.rounds.length, 1)
  assert.equal(result.rounds[0]!.retentionPoints.length, result.segments.length)
  assert.equal(result.rounds[0]!.composite, Math.round((result.rounds[0]!.averageRetention + result.rounds[0]!.conversion) / 2))
  assert.equal(result.hardCheck.pass, true)
  assert.deepEqual(result.hardCheck.hits, [])
  const expectedChars = result.segments.map((segment) => segment.spoken.replace(/\s/g, '').length).reduce((a, b) => a + b, 0)
  assert.equal(result.hardCheck.charCount, expectedChars)
  assert.match(result.config.product, /AI超级助理/)

  // 结果里的配置是独立快照：改原配置不会反向改结果。
  const before = result.config.product
  config.product = '被改掉的产品名'
  config.materials.delivery = '被改掉的事实'
  assert.equal(result.config.product, before)
  assert.notEqual(result.config.materials.delivery, '被改掉的事实')
  assert.notEqual(result.config, config)

  // 自定义结构进入结果：段数、名称、时间码跟着变。
  const custom = script.commitCustomSegments(config, ['钩子', '干货', '行动'])
  const customResult = script.buildSampleResult(custom)
  assert.deepEqual(customResult.segments.map((segment) => segment.name), ['钩子', '干货', '行动'])
  assert.equal(customResult.segments.length, 3)
  assert.equal(customResult.segments.at(-1)!.endSec, config.durationSec)

  const alternate = script.alternateSpoken(result.segments[0]!)
  assert.notEqual(alternate, result.segments[0]!.spoken)
  assert.ok(alternate.length > 0)
})

test('直播示例结果：固定五章/知识直播/自定义结构都有时间轴、节点与控场清单素材', () => {
  const config = script.createPresetSampleConfig('live', 0)
  assert.equal(config.goal, '成交')
  assert.equal(script.checkReadiness(config).length, 0)
  const result = script.buildSampleResult(config)
  assert.deepEqual(result.segments.map((segment) => segment.name), [
    '开场暖场',
    '产品介绍',
    '痛点共鸣',
    '促单环节',
    '复盘收尾',
  ])
  assert.deepEqual(result.segments.map((segment) => segment.startSec), [0, 180, 630, 990, 1530])
  assert.deepEqual(result.segments.map((segment) => segment.endSec), [180, 630, 990, 1530, 1800])
  assert.ok(result.segments.every((segment) => segment.spoken.length > 10 && segment.action && segment.purpose))
  assert.ok(result.segments.every((segment) => segment.versions.length === 1))
  const nodeTypes = result.segments.flatMap((segment) => segment.nodes ?? []).map((node) => node.type)
  assert.ok(nodeTypes.length >= 3)
  assert.ok(nodeTypes.every((type) => ['互动', '福利', '促单', '演示'].includes(type)))
  assert.ok(result.segments.some((segment) => (segment.nodes ?? []).some((node) => node.action.length > 0)))
  assert.ok(Math.abs(sum(result.segments.map((segment) => segment.share)) - 1) < 1e-9)
  assert.equal(result.review.length, 5)
  assert.equal(result.hardCheck.pass, true)
  assert.match(result.assumption, /本地虚构样例/)

  const knowledge = script.buildSampleResult(script.createPresetSampleConfig('live', 1))
  assert.deepEqual(knowledge.segments.map((segment) => segment.name), [
    '开场提问',
    '问题拆解',
    '方法讲解',
    '案例演示',
    '答疑互动',
    '复盘收尾',
  ])
  assert.equal(knowledge.segments.at(-1)!.endSec, 900)

  const custom = script.commitCustomSegments(
    { ...script.createDefaultConfig('live'), product: 'AI超级助理 · 家庭装' },
    ['开场', '讲干货', '答疑', '收尾'],
  )
  const customResult = script.buildSampleResult(custom)
  assert.deepEqual(customResult.segments.map((segment) => segment.name), ['开场', '讲干货', '答疑', '收尾'])
  assert.equal(customResult.segments.at(-1)!.endSec, custom.durationSec)
  assert.equal(customResult.usedMock, true)
})

test('历史示例：两条独立快照，打开前可验证，示例配置互相不污染', () => {
  const videoHistory = script.createInitialHistory('video')
  assert.equal(videoHistory.length, 2)
  assert.equal(new Set(videoHistory.map((item) => item.id)).size, 2)
  assert.ok(videoHistory.every((item) => item.mode === 'video' && item.title.includes('示例')))
  assert.ok(videoHistory.every((item) => item.createdAtLabel.includes('示例记录')))
  assert.deepEqual(videoHistory.map((item) => item.config.goal), ['转化', '观点干货'])
  assert.equal(videoHistory[0]!.config.purpose, 'conversion')
  assert.equal(videoHistory[1]!.config.purpose, 'opinion')
  for (const item of videoHistory) {
    assert.deepEqual(script.validateAdvancedRequest(item.config), { ok: true })
    assert.ok(script.buildSampleResult(item.config).segments.length >= 3)
  }
  assert.notEqual(videoHistory[0]!.config, videoHistory[1]!.config)
  assert.notEqual(videoHistory[0]!.config.materials, videoHistory[1]!.config.materials)

  videoHistory[0]!.config.product = '本地改写'
  videoHistory[0]!.config.materials.delivery = '本地改写'
  const freshVideoHistory = script.createInitialHistory('video')
  assert.equal(freshVideoHistory[0]!.config.product, 'AI超级助理')
  assert.notEqual(freshVideoHistory[0]!.config.materials.delivery, '本地改写')

  const liveHistory = script.createInitialHistory('live')
  assert.equal(liveHistory.length, 2)
  assert.ok(liveHistory.every((item) => item.mode === 'live'))
  assert.deepEqual(liveHistory.map((item) => item.config.goal), ['成交', '获客'])
  assert.ok(liveHistory.every((item) => item.config.durationSec > 0))
  assert.ok(liveHistory.every((item) => script.validateAdvancedRequest(item.config).ok))
})

test('快捷创作校验：空想法、无结构、空参考稿、缺自己观点与链接正文都说清楚', () => {
  const empty = script.validateQuickRequest({
    replicaOpen: false,
    replicaText: '',
    input: '',
    materials: [],
    purposeId: '',
    structureId: '',
  })
  assert.equal(empty.ok, false)
  assert.equal(empty.field, 'input')
  assert.match(empty.message ?? '', /先写点想法/)

  const fileMaterial: QuickMaterial = {
    id: 'm-1',
    kind: 'file',
    label: '示例素材.txt',
    content: '这是一段本地虚构的产品素材。',
  }
  assert.deepEqual(
    script.validateQuickRequest({
      replicaOpen: false,
      replicaText: '',
      input: '',
      materials: [fileMaterial],
      purposeId: '',
      structureId: '',
    }),
    { ok: true },
  )

  const emptyReference = script.validateQuickRequest({
    replicaOpen: true,
    replicaText: '   ',
    input: '',
    materials: [],
    purposeId: '',
    structureId: '',
  })
  assert.equal(emptyReference.ok, false)
  assert.equal(emptyReference.field, 'reference')
  assert.equal(emptyReference.message, '请先粘贴参考口播稿全文')

  // 还没拆解的参考稿可以先进拆解这一步，不要求自己先写观点。
  assert.deepEqual(
    script.validateQuickRequest({
      replicaOpen: true,
      replicaText: script.SAMPLE_REFERENCE_TEXT,
      input: '',
      materials: [],
      purposeId: '',
      structureId: '',
    }),
    { ok: true },
  )

  const breakdown = script.analyzeReplicaText(script.SAMPLE_REFERENCE_TEXT)
  assert.ok(breakdown)
  const missingIdea = script.validateQuickRequest({
    replicaOpen: true,
    replicaText: script.SAMPLE_REFERENCE_TEXT,
    breakdown,
    input: '',
    materials: [],
    purposeId: '',
    structureId: '',
  })
  assert.equal(missingIdea.ok, false)
  assert.equal(missingIdea.field, 'input')
  assert.match(missingIdea.message ?? '', /请补充你这次想讲的观点/)
  assert.deepEqual(
    script.validateQuickRequest({
      replicaOpen: true,
      replicaText: script.SAMPLE_REFERENCE_TEXT,
      breakdown,
      input: '',
      materials: [fileMaterial],
      purposeId: '',
      structureId: '',
    }),
    { ok: true },
  )

  const missingStructure = script.validateQuickRequest({
    replicaOpen: false,
    replicaText: '',
    input: '想讲讲怎么挑气泡水',
    materials: [],
    purposeId: 'opinion',
    structureId: '',
  })
  assert.equal(missingStructure.ok, false)
  assert.equal(missingStructure.field, 'structure')
  assert.equal(missingStructure.message, '已选创作目的，请再选择一个叙事结构')
  assert.deepEqual(
    script.validateQuickRequest({
      replicaOpen: false,
      replicaText: '',
      input: '想讲讲怎么挑气泡水',
      materials: [],
      purposeId: 'opinion',
      structureId: 'opinion-step-teaching',
    }),
    { ok: true },
  )

  const linkMaterial: QuickMaterial = { id: 'm-2', kind: 'link', label: '一个本地示例链接条目' }
  const withLink = script.validateQuickRequest({
    replicaOpen: false,
    replicaText: '',
    input: '想讲讲怎么挑气泡水',
    materials: [fileMaterial, linkMaterial],
    purposeId: '',
    structureId: '',
  })
  assert.equal(withLink.ok, false)
  assert.equal(withLink.field, 'materials')
  assert.match(withLink.message ?? '', /链接正文不会联网读取/)

  // 爆款复刻路径不要求选创作目的/叙事结构。
  assert.deepEqual(
    script.validateQuickRequest({
      replicaOpen: true,
      replicaText: script.SAMPLE_REFERENCE_TEXT,
      breakdown,
      input: '我自己的观点',
      materials: [],
      purposeId: 'opinion',
      structureId: '',
    }),
    { ok: true },
  )
})

test('爆款拆解：本地规则识别钩子、要点、技巧、可复用结构与逐段替换槽位', () => {
  assert.equal(script.analyzeReplicaText(''), null)
  assert.equal(script.analyzeReplicaText('只有一句话，没有第二个句子'), null)
  const twoSentences = script.analyzeReplicaText('这是第一句。这是第二句！')
  assert.ok(twoSentences)
  assert.equal(twoSentences.segments.length, 2)
  assert.equal(twoSentences.segments[0]!.role, '开头钩子')

  const breakdown = script.analyzeReplicaText(script.SAMPLE_REFERENCE_TEXT)
  assert.ok(breakdown)
  assert.equal(breakdown.hook, '你有没有发现，同样一个 AI 工具，有人用它写出像自己的内容，有人用几次就放下了？')
  assert.equal(breakdown.charCount, 142)
  assert.equal(breakdown.estimatedSeconds, Math.max(5, Math.round(breakdown.charCount / 4.5)))
  assert.equal(breakdown.segments[0]!.role, '开头钩子')
  assert.deepEqual(breakdown.segments.map((segment) => segment.role), [
    '开头钩子',
    '观点 / 解释',
    '要点展开',
    '要点展开',
    '要点展开',
    '论证说明',
  ])
  assert.ok(breakdown.segments.every((segment) => segment.text.length > 0))
  assert.ok(breakdown.techniques.includes('开头用问句，先把观众留住'))
  assert.ok(breakdown.techniques.includes('开头直接对着「你」说，像在跟一个人聊天'))
  assert.ok(breakdown.techniques.includes('用了具体数字，增强可信度'))
  assert.equal(breakdown.repeatable.length, 3)
  assert.ok(breakdown.repeatable.some((item) => item.includes('只复刻结构和节奏')))
  assert.equal(breakdown.slots.length, breakdown.segments.length)
  assert.ok(breakdown.slots.every((slot) => slot.role && slot.source && slot.fillWith))
  assert.match(breakdown.breakdown, /全文约 142 字/)
  assert.ok(breakdown.breakdown.includes('开头钩子'))
  assert.match(breakdown.transfer, /不照抄原句/)

  const short = script.buildReplicaVariant({
    breakdown,
    productName: 'AI超级助理',
    idea: '',
    length: 'short',
  })
  const auto = script.buildReplicaVariant({
    breakdown,
    productName: 'AI超级助理',
    idea: '',
    length: 'auto',
  })
  const deep = script.buildReplicaVariant({
    breakdown,
    productName: 'AI超级助理',
    idea: '',
    length: 'deep',
  })
  assert.ok(short.length > 0)
  assert.ok(short.length <= auto.length && auto.length <= deep.length)
  assert.ok(short.includes('AI超级助理'))
  assert.ok(deep.includes('AI超级助理'))
  assert.ok(short.split('\n\n').length <= deep.split('\n\n').length)
  assert.equal(short.includes('开头钩子'), false, '正文不应把段落标签写进去')

  const withIdea = script.buildReplicaVariant({
    breakdown,
    productName: 'AI超级助理',
    idea: '我自己的观点先放第一句。',
    length: 'short',
  })
  assert.ok(withIdea.startsWith('我自己的观点先放第一句。'))
  assert.ok(withIdea.includes('AI超级助理'))
})

test('快捷草稿：创作目的/结构、内容框架、爆款复刻都产出两份或一份示例口播与资料摘要', () => {
  const purposeDraft = script.buildQuickDraft({
    productName: 'AI超级助理',
    productLabel: 'AI超级助理（本地示例）',
    input: '今天想讲讲怎么挑气泡水',
    purposeId: 'opinion',
    structureId: 'opinion-step-teaching',
    replicaOpen: false,
    replicaLength: 'auto',
    personaUsed: true,
    personaName: script.SAMPLE_PERSONA_NAME,
    materialCount: 2,
    materialLabels: ['示例素材 A', '示例素材 B'],
  })
  assert.equal(purposeDraft.productName, 'AI超级助理')
  assert.equal(purposeDraft.input, '今天想讲讲怎么挑气泡水')
  assert.equal(purposeDraft.frameworkName, '观点干货型 · 步骤教学型')
  assert.equal(purposeDraft.variants.length, 2)
  assert.equal(purposeDraft.replica, false)
  assert.equal(purposeDraft.personaUsed, true)
  assert.equal(purposeDraft.materialCount, 2)
  assert.ok(purposeDraft.variants.every((variant) => variant.includes('AI超级助理')))
  assert.ok(purposeDraft.variants.every((variant) => variant.includes('今天想讲讲怎么挑气泡水')))
  assert.notEqual(purposeDraft.variants[0], purposeDraft.variants[1])
  const context = purposeDraft.contextText
  assert.match(context, /【本次示例使用的创作资料】/)
  assert.match(context, /产品：AI超级助理（本地示例）/)
  assert.match(context, /人设：四海（示例）/)
  assert.match(context, /示例素材 A/)
  assert.match(context, /创作目的：观点干货型/)
  assert.match(context, /叙事结构：步骤教学型/)
  assert.match(context, /不会发送给模型、服务或第三方/)

  const frameworkDraft = script.buildQuickDraft({
    productName: 'AI超级助理',
    input: '挑气泡水先看这三处',
    frameworkId: 'list',
    replicaOpen: false,
    replicaLength: 'auto',
    personaUsed: false,
    materialCount: 0,
  })
  assert.equal(frameworkDraft.frameworkName, '干货清单型')
  assert.equal(frameworkDraft.variants.length, 2)
  assert.ok(frameworkDraft.variants.every((variant) => variant.includes('AI超级助理')))
  assert.ok(frameworkDraft.variants[0]!.split('\n\n').length >= 4)
  assert.match(frameworkDraft.contextText, /人设：未注入人设/)
  assert.match(frameworkDraft.contextText, /内容框架：干货清单型/)

  const genericDraft = script.buildQuickDraft({
    productName: '',
    input: '随便聊聊',
    replicaOpen: false,
    replicaLength: 'auto',
    personaUsed: false,
    materialCount: 0,
  })
  assert.equal(genericDraft.productName, '自由创作')
  assert.equal(genericDraft.frameworkName, '通用口播')
  assert.equal(genericDraft.variants.length, 2)

  const breakdown = script.analyzeReplicaText(script.SAMPLE_REFERENCE_TEXT)
  assert.ok(breakdown)
  const replicaDraft = script.buildQuickDraft({
    productName: 'AI超级助理',
    input: '我自己的观点',
    purposeId: 'opinion',
    structureId: 'opinion-step-teaching',
    replicaOpen: true,
    replicaLength: 'short',
    breakdown,
    personaUsed: false,
    materialCount: 0,
  })
  assert.equal(replicaDraft.frameworkName, '爆款复刻')
  assert.equal(replicaDraft.replica, true)
  assert.equal(replicaDraft.variants.length, 1)
  assert.ok(replicaDraft.variants[0]!.startsWith('我自己的观点'))
  assert.ok(replicaDraft.variants[0]!.includes('AI超级助理'))
  assert.match(replicaDraft.contextText, /爆款复刻：已开启（成稿篇幅：短稿）/)
  assert.equal(/Codex|豆包/.test(replicaDraft.variants.join('\n') + replicaDraft.contextText), false)

  const work = script.createQuickWork(purposeDraft, 3)
  assert.equal(work.id, 'quick-work-3')
  assert.equal(work.createdAtLabel, '本页示例')
  assert.equal(work.productName, purposeDraft.productName)
  assert.notEqual(work.variants, purposeDraft.variants, '作品应复制数组，不共享引用')
  work.variants.push('本地追加')
  assert.equal(purposeDraft.variants.includes('本地追加'), false)
})

test('快捷想法与框架文案：本地模板循环、带入产品和选择的框架', () => {
  const generic0 = script.pickQuickIdea({ productName: 'AI超级助理', round: 0 })
  const generic1 = script.pickQuickIdea({ productName: 'AI超级助理', round: 1 })
  assert.ok(generic0.includes('AI超级助理'))
  assert.ok(generic1.includes('AI超级助理'))
  assert.notEqual(generic0, generic1)
  assert.equal(script.pickQuickIdea({ round: 0 }).includes('你的产品'), true)
  assert.equal(script.pickQuickIdea({ productName: 'AI超级助理', round: 0 }), script.pickQuickIdea({ productName: 'AI超级助理', round: 4 }))

  const opinion = script.pickQuickIdea({ productName: 'AI超级助理', purposeId: 'opinion', round: 0 })
  assert.ok(opinion.includes('AI超级助理'))
  assert.notEqual(opinion, generic0)
  for (const purposeId of ['opinion', 'acquisition', 'conversion', 'persona'] as const) {
    const idea = script.pickQuickIdea({ productName: 'AI超级助理', purposeId, round: 0 })
    assert.ok(idea.includes('AI超级助理'), purposeId)
  }
  for (const framework of script.QUICK_VIDEO_FRAMEWORKS) {
    const idea = script.pickQuickIdea({ productName: 'AI超级助理', frameworkId: framework.id, round: 0 })
    assert.ok(idea.includes('AI超级助理'), framework.id)
    assert.ok(script.quickFrameworkStructureText(framework).includes('→'))
    assert.ok(script.quickFrameworkById(framework.id) === framework)
  }
  assert.equal(script.quickFrameworkById('not-exist'), null)
  assert.equal(script.quickStructureById('opinion', 'opinion-step-teaching')?.name, '步骤教学型')
  assert.equal(script.quickStructureById('', 'opinion-step-teaching'), null)
  assert.equal(script.QUICK_VIDEO_FRAMEWORKS[0]!.segments[0]!.label, '痛点场景')
  assert.equal(script.QUICK_VIDEO_FRAMEWORKS[0]!.segments[0]!.timing, '0–3 秒')
  assert.match(script.quickFrameworkStructureText(script.QUICK_VIDEO_FRAMEWORKS[0]!), /痛点场景（0–3 秒） → 反常识观点/)
})

test('源码边界：页面 / 数据 / 模型 / 样式无网络、存储、文件读写、剪贴板、下载或危险 HTML', () => {
  const page = readSource(`${UI_DIR}/ScriptLabReferencePage.tsx`)
  const data = readSource(`${UI_DIR}/data.ts`)
  const model = readSource(`${UI_DIR}/model.ts`)
  const css = readSource(`${UI_DIR}/script-lab-reference.css`)
  const combined = stripComments(`${page}\n${data}\n${model}`)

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
    ['SpeechRecognition', /SpeechRecognition/],
    ['old script-lab agent/component import', /from ['"][^'"]*\/script-lab\/(?:agent|components|lib)\//],
    ['old service/API import', /from ['"][^'"]*(?:\/services\/|\/api\/)/],
    ['old ScriptLabPage import', /from ['"][^'"]*ScriptLabPage/],
    ['old codex helper', /generateWithCodex|analyzeReplica\(|writeReplica\(|runScriptFlow\s*\(/],
    ['external URL', /https?:\/\//],
    ['innerHTML assignment', /\.innerHTML\s*=/],
    ['旧模型名称', /Codex|豆包/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `页面 / 数据 / 模型不应出现 ${name}`)
  }

  // 样式全部限定在 .slr-page 下，不触碰全局 body / html / :root。
  const cleanCss = stripComments(css)
  assert.ok((cleanCss.match(/\.slr-page/g) ?? []).length > 80, '样式应全部使用 .slr-page 作用域')
  for (const globalSelector of ['\nbody', '\nhtml', '\n:root', '\n* {', '\n.dark', '\n:where(body', '\nbutton {', '\ninput {']) {
    assert.equal(cleanCss.includes(globalSelector), false, `样式不应包含全局选择器 ${globalSelector.trim()}`)
  }
  const selectorLines = cleanCss
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('{') && !line.startsWith('@'))
  assert.ok(selectorLines.length > 80)
  for (const line of selectorLines) {
    const selectorList = line.slice(0, -1).trim()
    for (const selector of selectorList.split(',').map((item) => item.trim()).filter(Boolean)) {
      assert.ok(selector.startsWith('.slr-page'), `不允许未限定作用域的选择器：${selector}`)
    }
  }
  // 只有弹层允许 position: fixed，其余布局保持页面文档流内。
  assert.equal((cleanCss.match(/position:\s*fixed/g) ?? []).length, 1)
  assert.match(cleanCss, /\.slr-page \.slr-overlay\s*\{[^}]*position:\s*fixed/)

  // 页面结构、关键文案与原版/补丁的可见状态都在。
  const requiredInPage = [
    'export default function ScriptLabReferencePage',
    "'./script-lab-reference.css'",
    'previewFooterNote()',
    '快捷创作',
    '高级设置（原短视频脚本向导）',
    '爆款复刻：贴入别人的爆款口播文案',
    '创作目的',
    '叙事结构',
    '内容框架',
    '没有想法？让 AI 帮我选',
    '存为作品',
    '最近存的作品',
    '拆解参考稿',
    '按拆解生成口播稿',
    '写产品',
    '定时长',
    '补细节',
    '定场次',
    '补控场',
    '脚本预览 · 实时更新',
    '脚本预览 · 示例',
    '预演节奏',
    '预演流程',
    '控场清单（',
    '打开全屏提词器',
    '导出提词器 HTML',
    '流程画布',
    '历史记录（',
    '暂无历史示例',
    '示例结果',
    '演示样例',
    '合规校验通过',
    '拖动编号可调整顺序',
    '返回结构模板',
    'role="dialog"',
    'aria-modal="true"',
    "event.key === 'Escape'",
    'onDragStart',
    'aria-expanded={quickReplicaOpen}',
    'role="radiogroup"',
    'placeholder="粘贴参考口播全文。把你自己的观点、案例或口述放在上方素材框里。"',
    '没有想法？让 AI 帮我选',
    '本页不读本机文件',
  ]
  for (const text of requiredInPage) {
    assert.ok(page.includes(text), `ScriptLabReferencePage.tsx 缺少预期内容：${text}`)
  }

  const requiredInModel = [
    '未调用模型',
    '爆款复刻',
    '请先粘贴参考口播稿全文',
    '已选创作目的，请再选择一个叙事结构',
    '链接正文不会联网读取',
    '请先填写产品或主题。',
    '只复刻结构和节奏，具体事实、观点、产品全部换成你自己的',
    '本地虚构样例',
  ]
  for (const text of requiredInModel) {
    assert.ok(model.includes(text), `model.ts 缺少预期内容：${text}`)
  }
  assert.ok(data.includes('SAMPLE_REFERENCE_TEXT'))
  assert.ok(data.includes('AI超级助理'))
  assert.ok(data.includes('痛点反转型') && data.includes('避坑提醒型'))
  assert.ok(data.includes('福利说明') && data.includes('常见问题一'))
  assert.ok(page.includes('key={mode}'), '切换 mode 时应重置内部状态')
  assert.ok(page.includes('<ScriptLabReferenceInner key={mode} mode={mode} />'))
})
