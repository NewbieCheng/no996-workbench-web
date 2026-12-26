/**
 * B1: script-lab configuration, pure logic and behavior protection.
 *
 * Loads the real TypeScript modules with esbuild, renders both exported pages
 * through react-dom/server, and exercises live pagination plus the teleprompter
 * timer/cleanup paths in headless Chrome against synthetic local data. No model,
 * network, storage backend or real conversation is involved.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

async function loadCjs(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const config = await loadCjs(`${RESTORED_DIR}/script-lab/config.ts`)
const model = await loadCjs(`${RESTORED_DIR}/script-lab/model.ts`)
const studio = await loadCjs(`${RESTORED_DIR}/script-lab.tsx`)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

test('script-lab config keeps video/live goals, platforms, durations, examples, structures and stages', () => {
  assert.deepEqual([...config.VIDEO_GOALS], ['获客', '人设', '观点干货', '转化'])
  assert.deepEqual([...config.LIVE_GOALS], ['获客', '流量', '成交'])
  assert.deepEqual([...config.VIDEO_PLATFORMS], ['抖音', '视频号', '小红书', '快手'])
  assert.deepEqual([...config.LIVE_PLATFORMS], ['抖音', '视频号', '淘宝', '快手'])
  assert.deepEqual(
    config.VIDEO_DURATIONS.map(({ label, seconds, num, unit }) => [label, seconds, num, unit]),
    [
      ['30秒', 30, '30', '秒'],
      ['60秒', 60, '60', '秒'],
      ['120秒', 120, '120', '秒'],
      ['180秒', 180, '180', '秒'],
      ['300秒', 300, '300', '秒'],
    ],
  )
  assert.deepEqual(
    config.LIVE_DURATIONS.map(({ label, seconds, num, unit }) => [label, seconds, num, unit]),
    [
      ['5分钟', 300, '5', '分钟'],
      ['15分钟', 900, '15', '分钟'],
      ['30分钟', 1800, '30', '分钟'],
      ['1小时', 3600, '1', '小时'],
      ['2小时', 7200, '2', '小时'],
    ],
  )
  assert.deepEqual(config.VIDEO_EXAMPLES, ['儿童保温杯', '租房投影仪', '宠物自动喂食器'])
  assert.deepEqual(config.LIVE_EXAMPLES, ['秋冬护手霜', '平价羽绒服', '办公室颈椎枕'])
  assert.equal(config.VIDEO_QUICK_SEGMENTS.length, 8)
  assert.equal(config.LIVE_QUICK_SEGMENTS.length, 9)
  assert.equal(config.LIVE_CHECKLIST_PAGE_SIZE, 6)
  assert.equal(config.LIVE_TIMELINE_PAGE_SIZE, 5)
  assert.deepEqual(config.PROCESS_STAGES.map((stage) => [stage.no, stage.name, stage.tag]), [
    [1, '预填', 'AI 轻量'],
    [2, '策划员', 'AI'],
    [3, '结构师', 'AI + 检索'],
    [4, '编剧', 'AI'],
    [5, '硬校验', '纯算法'],
    [6, '评审', '独立 AI'],
    [7, '编辑', 'AI 循环'],
    [8, '定稿', '纯算法'],
  ])
  for (const platform of config.VIDEO_PLATFORMS) assert.ok(config.PLATFORM_HINTS.video[platform], platform)
  for (const platform of config.LIVE_PLATFORMS) assert.ok(config.PLATFORM_HINTS.live[platform], platform)
  assert.deepEqual(Object.keys(config.GOAL_HINTS), ['获客', '人设', '观点干货', '转化', '流量', '成交'])

  assert.deepEqual(Object.keys(config.VIDEO_STRUCTURES), ['获客', '人设', '观点干货', '转化'])
  assert.deepEqual(Object.values(config.VIDEO_STRUCTURES).map((list) => list.length), [3, 2, 2, 2])
  assert.deepEqual(
    Object.values(config.VIDEO_STRUCTURES).flat().map((structure) => structure.id),
    [
      'acq-audience-callout',
      'acq-problem-diagnosis',
      'acq-scene-rescue',
      'persona-turning-point',
      'persona-behind-scenes',
      'opinion-step-teaching',
      'opinion-counterintuitive',
      'conv-pain-solution',
      'conv-delivery-demo',
    ],
  )
  for (const structure of Object.values(config.VIDEO_STRUCTURES).flat()) {
    assert.ok(structure.name && structure.summary, structure.id)
    assert.ok(Math.abs(structure.segments.reduce((sum, segment) => sum + segment.share, 0) - 1) < 1e-9, structure.id)
  }
  assert.deepEqual(config.LIVE_STRUCTURES.map((structure) => structure.id), [
    'live-five-chapter',
    'live-single-product',
    'live-knowledge',
    'live-qna',
  ])
  assert.deepEqual(config.LIVE_STRUCTURES.map((structure) => Boolean(structure.recommended)), [true, false, false, false])
  for (const structure of config.LIVE_STRUCTURES) {
    assert.ok(Math.abs(structure.segments.reduce((sum, segment) => sum + segment.share, 0) - 1) < 1e-9, structure.id)
  }
})

/* ------------------------------------------------------------------ */
/* Initial config, normalization and draft compatibility               */
/* ------------------------------------------------------------------ */

test('initial config keeps mode defaults, accepts only valid prefill and never mutates shared state', () => {
  assert.deepEqual(model.createInitialConfig('video', undefined), {
    mode: 'video',
    product: '',
    durationSec: 60,
    goal: '获客',
    platform: '抖音',
    structureId: 'acq-audience-callout',
    customStructure: '',
    intro: '',
    audience: '',
    sellingPoints: '',
    pain: '',
    strength: 50,
    mustWords: '',
    bannedWords: '',
    refGood: '',
    refCompetitor: '',
    offer: '',
    interactionNodes: 3,
  })
  const live = model.createInitialConfig('live', undefined)
  assert.equal(live.mode, 'live')
  assert.equal(live.durationSec, 1800)
  assert.equal(live.goal, '成交')
  assert.equal(live.platform, '抖音')
  assert.equal(live.structureId, 'live-five-chapter')

  const prefilled = model.createInitialConfig('video', {
    prefill: {
      topic: '  春茶礼盒  ',
      productRefId: 'p1',
      goal: '观点干货',
      platform: '小红书',
      params: { audience: ' 茶店老板 ', sellingPoints: '明前采摘', pain: '送礼纠结' },
    },
  })
  assert.equal(prefilled.product, '春茶礼盒')
  assert.equal(prefilled.goal, '观点干货')
  assert.equal(prefilled.platform, '小红书')
  assert.equal(prefilled.structureId, 'opinion-step-teaching')
  assert.equal(prefilled.audience, ' 茶店老板 ')
  assert.equal(prefilled.sellingPoints, '明前采摘')
  assert.equal(prefilled.pain, '送礼纠结')

  const fromProductText = model.createInitialConfig('live', {
    prefill: { productText: ' 直播主题 ', goal: '观点干货', platform: '小红书', params: {} },
  })
  assert.equal(fromProductText.product, '直播主题')
  assert.equal(fromProductText.goal, '成交', 'video-only goal falls back to live default')
  assert.equal(fromProductText.platform, '抖音', 'video-only platform falls back to default')

  const first = model.createInitialConfig('video', prefilled)
  const second = model.createInitialConfig('video', prefilled)
  assert.notEqual(first, second)
})

test('config normalization clamps ranges, slices text, and falls back for unknown persisted values', () => {
  const video = model.normalizeScriptConfig({
    product: 'x'.repeat(250),
    durationSec: 999,
    goal: '不存在',
    platform: '小红书',
    structureId: 'missing',
    customStructure: 'y'.repeat(600),
    intro: 'i'.repeat(450),
    audience: 'a'.repeat(250),
    sellingPoints: 's'.repeat(1200),
    pain: 'p'.repeat(1200),
    strength: 120.4,
    mustWords: 'm'.repeat(450),
    bannedWords: 'b'.repeat(450),
    refGood: 'g'.repeat(4100),
    refCompetitor: 'c'.repeat(4100),
    offer: 'o'.repeat(450),
    interactionNodes: 9,
  }, 'video')
  assert.equal(video.product.length, 200)
  assert.equal(video.durationSec, 60)
  assert.equal(video.goal, '获客')
  assert.equal(video.platform, '小红书')
  assert.equal(video.structureId, 'acq-audience-callout')
  assert.equal(video.customStructure.length, 500)
  assert.equal(video.intro.length, 400)
  assert.equal(video.audience.length, 200)
  assert.equal(video.sellingPoints.length, 1000)
  assert.equal(video.pain.length, 1000)
  assert.equal(video.strength, 100)
  assert.equal(video.mustWords.length, 400)
  assert.equal(video.bannedWords.length, 400)
  assert.equal(video.refGood.length, 4000)
  assert.equal(video.refCompetitor.length, 4000)
  assert.equal(video.offer.length, 400)
  assert.equal(video.interactionNodes, 5)

  const live = model.normalizeScriptConfig({
    durationSec: 300,
    goal: '成交',
    platform: '淘宝',
    structureId: 'custom',
    strength: -3,
    interactionNodes: 0,
  }, 'live')
  assert.equal(live.durationSec, 300)
  assert.equal(live.goal, '成交')
  assert.equal(live.platform, '淘宝')
  assert.equal(live.structureId, 'custom')
  assert.equal(live.strength, 0)
  assert.equal(live.interactionNodes, 1)
  assert.deepEqual(model.normalizeScriptConfig(null, 'live'), model.createInitialConfig('live', undefined))
  assert.deepEqual(model.normalizeScriptConfig(42, 'video'), model.createInitialConfig('video', undefined))
})

test('draft normalization keeps segment/product bounds, ID de-duplication and history flags', () => {
  const video = model.normalizeVideoDraft({
    config: { product: ' 视频 ', goal: '转化' },
    segments: [
      { id: ' a ', name: 'n'.repeat(130), purpose: 'p'.repeat(310), spoken: 's'.repeat(20010), visual: 'v'.repeat(2010) },
      { id: 'a', name: 'dup', spoken: 'x' },
      { id: '   ', spoken: 'missing id' },
      { id: 42 },
      null,
    ],
    editedIds: ['a', 'missing', 'a', 3],
    personaOn: 1,
    resultOrigin: 'ai',
    showResult: false,
  })
  assert.deepEqual(video.segments.map((segment) => segment.id), ['a', 'a-2', 'v-saved-3', 'v-saved-4'])
  assert.equal(video.segments[0].name.length, 120)
  assert.equal(video.segments[0].purpose.length, 300)
  assert.equal(video.segments[0].spoken.length, 20000)
  assert.equal(video.segments[0].visual.length, 2000)
  assert.deepEqual(video.editedIds, ['a'])
  assert.equal(video.personaOn, true)
  assert.equal(video.resultOrigin, 'ai')
  assert.equal(video.showResult, true)
  assert.equal(video.config.goal, '转化')

  const live = model.normalizeLiveDraft({
    config: { product: '直播', platform: '淘宝', goal: '流量' },
    segments: [{ id: 'l1', action: 'a'.repeat(2100), spoken: 's' }],
    products: [
      { id: 'p1', name: 'n'.repeat(130), note: 'x'.repeat(520) },
      { name: '' },
      { id: 'p1', name: 'dup' },
    ],
    editedIds: ['l1', 'l2'],
    resultOrigin: 'restored',
    showResult: false,
  })
  assert.equal(live.segments[0].action.length, 2000)
  assert.deepEqual(live.products.map((product) => product.id), ['p1', 'p-saved-2', 'p1-3'])
  assert.equal(live.products[0].name.length, 120)
  assert.equal(live.products[0].note.length, 500)
  assert.deepEqual(live.editedIds, ['l1'])
  assert.equal(live.resultOrigin, 'manual')
  assert.equal(live.showResult, true)
  assert.equal(model.liveDraftTitle(live), '直播')
  assert.equal(model.liveDraftSummary(live), '1 个环节 · 3 个商品 · 流量 · 淘宝')

  const tooMany = model.normalizeVideoDraft({
    segments: Array.from({ length: 120 }, (_, index) => ({ id: `id-${index}`, spoken: `${index}` })),
  })
  assert.equal(tooMany.segments.length, 100)
  assert.equal(model.normalizeVideoDraft(null).showResult, false)
  assert.equal(model.normalizeVideoDraft(null).resultOrigin, 'manual')
})

/* ------------------------------------------------------------------ */
/* Pure text helpers, history receipts and pagination                  */
/* ------------------------------------------------------------------ */

test('structure, duration, strength and optional-field helpers keep their exact semantics', () => {
  assert.deepEqual(model.splitStructureText('开场 + 痛点＋演示 +  + 收尾'), ['开场', '痛点', '演示', '收尾'])
  assert.deepEqual(model.splitStructureText('   '), [])
  assert.equal(model.videoTargetChars(60), 250)
  assert.equal(model.videoTargetChars(30), 125)
  assert.equal(model.videoTargetChars(180), 750)
  assert.equal(model.strengthText(0), '软种草')
  assert.equal(model.strengthText(33), '软种草')
  assert.equal(model.strengthText(34), '平衡')
  assert.equal(model.strengthText(66), '平衡')
  assert.equal(model.strengthText(67), '强促单')
  assert.equal(model.strengthText(100), '强促单')
  assert.equal(model.durationLabelOf('video', 60), '60秒')
  assert.equal(model.durationLabelOf('video', 45), '45秒')
  assert.equal(model.durationLabelOf('live', 900), '15分钟')
  assert.equal(model.durationLabelOf('live', 100), '2分钟')
  assert.equal(model.durationLabelOf('live', 10), '1分钟')
  assert.deepEqual(model.durationOptions('video').map((item) => item.seconds), [30, 60, 120, 180, 300])
  assert.deepEqual(model.durationOptions('live').map((item) => item.seconds), [300, 900, 1800, 3600, 7200])
  assert.equal(model.resolveStructures('video', '不存在')[0].id, 'acq-audience-callout')
  assert.equal(model.resolveStructures('live', '不存在')[0].id, 'live-five-chapter')
  assert.equal(model.defaultStructureId('video', '转化'), 'conv-pain-solution')
  assert.equal(model.defaultStructureId('live', '获客'), 'live-five-chapter')

  const base = model.createInitialConfig('video', undefined)
  const full = {
    ...base,
    intro: '介绍',
    audience: '人群',
    sellingPoints: '卖点',
    pain: '痛点',
    strength: 70,
    mustWords: '必须',
    bannedWords: '避免',
    refGood: '样稿',
    refCompetitor: '对标',
    offer: '福利',
    interactionNodes: 5,
  }
  assert.equal(model.optionalFieldCount(base), 0)
  assert.equal(model.optionalFieldCount(full), 8, 'video keeps its original eight-field slice')
  const liveFull = { ...full, mode: 'live' }
  assert.equal(model.optionalFieldCount(liveFull), 11)
  assert.equal(model.optionalFieldCount({ ...model.createInitialConfig('live', undefined), offer: '福利' }), 1)
  assert.equal(model.optionalFieldCount({ ...model.createInitialConfig('live', undefined), interactionNodes: 4 }), 1)

  assert.equal(model.nextLocalId('v', []), 'v-1')
  assert.equal(model.nextLocalId('v', [{ id: 'v-1' }, { id: 'v-2' }]), 'v-3')
  assert.equal(model.nextLocalId('l', [{ id: 'l-2' }]), 'l-3')

  assert.deepEqual(model.structureSummaryLines({ ...base, goal: '转化' })[0], {
    name: '具体问题',
    purpose: '提出具体问题，不放大焦虑',
    share: 0.16,
  })
  assert.deepEqual(model.structureSummaryLines({ ...base, structureId: 'custom', customStructure: '痛点 + 演示' }), [
    { name: '痛点', purpose: '自定义环节' },
    { name: '演示', purpose: '自定义环节' },
  ])
  const fallback = model.structureSummaryLines({ ...base, structureId: 'missing' })
  assert.equal(fallback.length, 5)
  assert.equal(fallback[0].name, '点名人群')
})

test('draft/copy builders keep formatting, named-product filtering and empty-state copy', () => {
  const videoConfig = {
    ...model.createInitialConfig('video', undefined),
    product: ' 春茶礼盒 ',
    durationSec: 120,
    goal: '转化',
    platform: '视频号',
    structureId: 'custom',
    customStructure: '痛点 + 演示',
    strength: 70,
    intro: '介绍',
    audience: '送礼人群',
    sellingPoints: '明前',
    pain: '怕踩坑',
    mustWords: '春茶',
    bannedWords: '最',
    refGood: '自己样稿',
    refCompetitor: '对标样稿',
    offer: '优惠',
    interactionNodes: 5,
  }
  const videoText = model.buildVideoDraftText(videoConfig, [
    { id: 'v1', name: ' 开场 ', purpose: ' 提问 ', spoken: ' 第一句 ', visual: ' 展示 ' },
    { id: 'v2', name: '', purpose: '', spoken: '', visual: '' },
  ])
  assert.ok(videoText.startsWith([
    '【视频脚本草稿】',
    '产品/主题：春茶礼盒',
    '时长：120秒（目标字数约 500 字）',
    '目标：转化',
    '平台：视频号',
    '结构：痛点 + 演示',
    '转化强度：强促单（70）',
    '',
  ].join('\n')))
  assert.ok(videoText.includes([
    '产品介绍：介绍',
    '目标人群：送礼人群',
    '核心卖点：明前',
    '用户痛点：怕踩坑',
    '必须出现：春茶',
    '避免出现：最',
    '参考脚本（自己）：自己样稿',
    '对标脚本：对标样稿',
  ].join('\n')))
  assert.ok(videoText.includes('当前分镜（2 段）：\n1. 开场（提问）\n   口播：第一句\n   画面：展示\n2. 未命名分镜\n   口播：（未填写）'))
  assert.equal(videoText.includes('福利或优惠'), false)
  const emptyVideo = model.buildVideoDraftText(videoConfig, [])
  assert.ok(emptyVideo.includes('分镜：暂无。请按上面的配置生成可拍摄分镜与口播，不要虚构产品事实。'))
  const unnamedStructure = model.buildVideoDraftText({ ...videoConfig, customStructure: '   ' }, [])
  assert.ok(unnamedStructure.includes('结构：自定义结构（未填写）'))

  const liveConfig = {
    ...model.createInitialConfig('live', undefined),
    product: ' 护手霜 ',
    goal: '成交',
    platform: '淘宝',
    structureId: 'custom',
    customStructure: '开场 + 促单',
    strength: 50,
    offer: '买一送一',
    interactionNodes: 4,
  }
  const liveText = model.buildLiveDraftText(liveConfig, [
    { id: 'l1', name: ' 开场 ', purpose: ' 暖场 ', spoken: ' 大家好 ', action: ' 举手 ' },
    { id: 'l2', name: '', purpose: '', spoken: '', action: '' },
  ], [
    { id: 'p1', name: ' 护手霜 ', note: ' 两支装 ' },
    { id: 'p2', name: '', note: '' },
    { id: 'p3', name: '', note: ' 赠品 ' },
  ])
  assert.ok(liveText.startsWith([
    '【直播脚本草稿】',
    '产品/主题：护手霜',
    '时长：30分钟',
    '目标：成交',
    '平台：淘宝',
    '结构：开场 + 促单',
    '转化强度：平衡（50）',
    '互动节点数量：4',
    '',
  ].join('\n')))
  assert.ok(liveText.includes('福利或优惠（真实）：买一送一'))
  assert.ok(liveText.includes('本场商品（2 个）：\n1. 护手霜 — 两支装\n2. 未命名商品 — 赠品'))
  assert.ok(liveText.includes('当前环节（2 个）：\n1. 开场（暖场）\n   口播：大家好\n   互动与动作：举手\n2. 未命名环节\n   口播：（未填写）\n   互动与动作：（未填写）'))
  assert.ok(model.buildLiveDraftText(liveConfig, [], []).includes('环节：暂无。请按上面的配置生成可开播的章节脚本、提词稿与控场清单。'))

  assert.equal(model.buildVideoCopyText([
    { id: '1', name: ' 开场 ', purpose: '', spoken: ' 第一句 ', visual: ' 画面A ' },
    { id: '2', name: '', purpose: '', spoken: ' 第二句 ', visual: '' },
  ]), '1. 开场\n画面：画面A\n第一句\n\n2. 未命名分镜\n第二句')
  assert.equal(model.buildLiveCopyText([
    { id: '1', name: ' 开场暖场 ', purpose: '', spoken: ' 口播A ', action: ' 举手 ' },
    { id: '2', name: '', purpose: '', spoken: ' 口播B ', action: '' },
  ]), '第 1 章 开场暖场\n互动与动作：举手\n口播A\n\n第 2 章 未命名环节\n口播B')

  const videoDraft = model.normalizeVideoDraft({
    config: { product: '  ' },
    segments: [{ id: 'v1', name: '开场', spoken: ' 口播 ' }],
  })
  assert.equal(model.videoDraftTitle(videoDraft), '视频脚本草稿')
  assert.equal(model.videoDraftSummary(videoDraft), '1 个分镜 · 获客 · 抖音')
  assert.equal(model.videoReferenceText(videoDraft), '1. 开场\n口播')
  assert.equal(model.videoDraftTitle({ config: { product: ' 主题 ' } }), '主题')
  const liveDraft = model.normalizeLiveDraft({
    config: { product: '  ', platform: '淘宝' },
    segments: [{ id: 'l1', name: '开场', spoken: ' 口播 ' }],
  })
  assert.equal(model.liveDraftTitle(liveDraft), '直播脚本草稿')
  assert.equal(model.liveReferenceText(liveDraft), '第 1 章 开场\n口播')
})

test('reference lookup, pending labels and AI receipt mapping keep history provenance intact', () => {
  const refs = [{ id: 'p1', label: '春茶', version: 'v2' }, { id: 'p2', label: '无版本' }]
  assert.deepEqual(model.pickScriptRef(refs, 'p1'), refs[0])
  assert.equal(model.pickScriptRef(refs, 'missing'), null)
  assert.equal(model.pickScriptRef(refs, 12), null)
  assert.equal(model.pickScriptRef(undefined, 'p1'), null)
  assert.equal(model.scriptRefDisplay(refs[0]), '春茶（v2）')
  assert.equal(model.scriptRefDisplay(refs[1]), '无版本')
  assert.equal(model.scriptRefDisplay(null), '')

  assert.equal(model.pendingStatusLabel('accepted'), '已受理')
  assert.equal(model.pendingStatusLabel('processing'), '处理中')
  assert.equal(model.pendingStatusLabel('input-required'), '需要你补充确认')
  assert.equal(model.pendingStatusLabel('failed'), '等待官方返回')
  assert.equal(model.pendingStatusLabel(undefined), '等待官方返回')

  assert.deepEqual(
    model.aiSourceFromOutcome({ status: 'completed', receiptId: 'r1', sessionId: 's1', turn: 2, seq: 0 }),
    { kind: 'ai', runId: 'r1', sessionId: 's1', turn: 2, seq: 0 },
  )
  assert.deepEqual(
    model.aiSourceFromOutcome({ status: 'completed', receiptId: '', sessionId: '', turn: undefined, seq: undefined }),
    { kind: 'ai' },
  )
  assert.deepEqual(model.aiSourceFromOutcome({ status: 'failed' }), { kind: 'ai' })
})

test('live checklist and pagination helpers preserve page sizes, boundaries and per-page slices', () => {
  const segments = Array.from({ length: 12 }, (_, index) => ({
    id: `ch-${index + 1}`,
    name: index === 1 ? '  ' : ` 章节-${index + 1} `,
    purpose: '',
    spoken: `口播-${index + 1}`,
    action: index % 3 === 0 ? ` 动作-${index + 1} ` : '',
  }))
  const checklist = model.buildLiveChecklist(segments)
  assert.equal(checklist.length, 13)
  assert.deepEqual(checklist[0], { key: 'pre', label: '开播前', text: '检查灯光、产品、福利链接与网络。' })
  assert.deepEqual(checklist[1], { key: 'ch-1-a', label: '第 1 章 · 章节-1', text: '动作-1' })
  assert.deepEqual(checklist[2], {
    key: 'ch-2-n',
    label: '第 2 章',
    text: '未填写互动与动作（在中间提词面板补充）',
  })
  assert.equal(model.liveChecklistDone(checklist, {}), 0)
  assert.equal(model.liveChecklistDone(checklist, { pre: true, 'ch-1-a': true, missing: true }), 2)

  const checklistPages = [0, 1, 2, 3, -1].map((page) => model.paginateLiveChecklist(checklist, page))
  assert.deepEqual(checklistPages.map((result) => result.pageCount), [3, 3, 3, 3, 3])
  assert.deepEqual(checklistPages.map((result) => result.items.length), [6, 6, 1, 1, 0])
  assert.deepEqual(checklistPages.map((result) => result.page), [0, 1, 2, 2, -1])
  assert.equal(checklistPages[0].items[0].key, 'pre')
  assert.equal(checklistPages[0].items[5].key, 'ch-5-n')
  assert.equal(checklistPages[1].items[0].key, 'ch-6-n')
  assert.equal(checklistPages[1].items[5].key, 'ch-11-n')
  assert.equal(checklistPages[2].items[0].key, 'ch-12-n')

  const timelinePages = [0, 1, 2, 9].map((page) => model.paginateLiveTimeline(segments, page))
  assert.deepEqual(timelinePages.map((result) => result.pageCount), [3, 3, 3, 3])
  assert.deepEqual(timelinePages.map((result) => result.page), [0, 1, 2, 2])
  assert.deepEqual(timelinePages.map((result) => result.items.length), [5, 5, 2, 2])
  assert.deepEqual(timelinePages[0].items.map((item) => item.id), ['ch-1', 'ch-2', 'ch-3', 'ch-4', 'ch-5'])
  assert.deepEqual(timelinePages[1].items.map((item) => item.id), ['ch-6', 'ch-7', 'ch-8', 'ch-9', 'ch-10'])
  assert.deepEqual(timelinePages[2].items.map((item) => item.id), ['ch-11', 'ch-12'])
  assert.deepEqual([0, 4, 5, 9, 10, 11].map((active) => model.timelinePageOfActive(active)), [0, 0, 1, 1, 2, 2])
  assert.deepEqual(model.paginateLiveTimeline([], 0), { page: 0, pageCount: 1, items: [] })
})

/* ------------------------------------------------------------------ */
/* SSR behavior and source boundaries                                  */
/* ------------------------------------------------------------------ */

test('both exported pages keep their shared frame and SSR seeded drafts honestly', () => {
  const videoHtml = renderToStaticMarkup(React.createElement(studio.RestoredVideoScriptStudio, {
    context: { spaceId: 'test-space' },
    initialSegments: [
      { id: 'v1', name: '第一镜', purpose: '提出问题', spoken: '第一句口播可编辑', visual: '展示产品' },
      { id: 'v2', name: '第二镜', purpose: '', spoken: '第二句口播', visual: '' },
    ],
  }))
  assert.match(videoHtml, /data-studio-page="video-script"/)
  assert.match(videoHtml, /data-no996-restored=""/)
  assert.match(videoHtml, /短视频创作/)
  assert.match(videoHtml, /第一句口播可编辑/)
  assert.match(videoHtml, /第二句口播/)
  assert.match(videoHtml, /展示产品/)
  assert.ok(videoHtml.indexOf('第一镜') < videoHtml.indexOf('第二镜'), 'storyboard order must follow segment order')
  assert.match(videoHtml, /口播稿/)
  assert.match(videoHtml, /分镜表/)
  assert.match(videoHtml, /爆款复刻/)
  assert.match(videoHtml, /data-no996-width-handle="left"/)
  assert.match(videoHtml, /data-no996-width-handle="right"/)
  assert.match(videoHtml, /仅带到 AI 对话/)
  assert.equal(/(已生成|生成成功)/.test(videoHtml), false)

  const liveSegments = Array.from({ length: 12 }, (_, index) => ({
    id: `ch-${index + 1}`,
    name: `章节-${String(index + 1).padStart(2, '0')}`,
    purpose: '',
    spoken: `口播-${index + 1}`,
    action: index % 3 === 0 ? `动作-${index + 1}` : '',
  }))
  const liveHtml = renderToStaticMarkup(React.createElement(studio.RestoredLiveScriptStudio, {
    context: { spaceId: 'test-space' },
    initialSegments: liveSegments,
    initialProducts: [{ id: 'p1', name: '商品甲', note: '备注甲' }, { id: 'p2', name: '商品乙', note: '' }],
  }))
  assert.match(liveHtml, /data-studio-page="live-script"/)
  assert.match(liveHtml, /直播脚本/)
  for (const name of ['章节-01', '章节-02', '章节-03', '章节-04', '章节-05']) assert.ok(liveHtml.includes(name), name)
  assert.equal(liveHtml.includes('章节-06'), false, 'first SSR page must not leak later chapters')
  assert.match(liveHtml, /控场清单（0\/13）/)
  assert.equal((liveHtml.match(/1 \/ 3/g) || []).length, 2, 'timeline and checklist both show page 1 of 3')
  assert.match(liveHtml, /商品甲/)
  assert.match(liveHtml, /备注甲/)
  assert.match(liveHtml, /商品乙/)
  assert.equal(liveHtml.includes('slr-prompter'), false, 'teleprompter stays closed until requested')
})

test('pure modules stay React/DOM free and the entry keeps both exported entries', () => {
  for (const file of ['types.ts', 'config.ts', 'model.ts']) {
    const source = read(`${RESTORED_DIR}/script-lab/${file}`)
    assert.equal(/from ['"]react/.test(source), false, `${file} must not import React`)
    assert.equal(/document\.|window\./.test(source), false, `${file} must not touch DOM globals`)
  }
  const entry = read(`${RESTORED_DIR}/script-lab.tsx`)
  assert.ok(entry.includes('export function RestoredVideoScriptStudio'))
  assert.ok(entry.includes('export function RestoredLiveScriptStudio'))
  const teleprompter = read(`${RESTORED_DIR}/script-lab/teleprompter.tsx`)
  assert.ok(teleprompter.includes("document.removeEventListener('keydown', onKey)"))
  assert.ok(teleprompter.includes('document.body.style.overflow = previous'))
  assert.ok(teleprompter.includes('window.clearInterval(timer)'))
})

/* ------------------------------------------------------------------ */
/* Browser behavior: live pages and teleprompter timer cleanup         */
/* ------------------------------------------------------------------ */

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { RestoredLiveScriptStudio } from './plugins/workbench-brand/src/client/studios/restored/script-lab.tsx'

const nativeSetInterval = window.setInterval.bind(window)
const nativeClearInterval = window.clearInterval.bind(window)
const activeTimers = new Map()
window.__timers = { created: [], cleared: 0, active: 0 }
window.setInterval = (fn, ms) => {
  const id = nativeSetInterval(fn, ms)
  activeTimers.set(id, ms)
  window.__timers.created.push(ms)
  window.__timers.active = activeTimers.size
  return id
}
window.clearInterval = (id) => {
  if (activeTimers.delete(id)) window.__timers.cleared += 1
  window.__timers.active = activeTimers.size
  nativeClearInterval(id)
}

let root = null
const calls = { notify: [], handoff: [] }
window.__calls = calls
const segments = Array.from({ length: 12 }, (_, index) => ({
  id: 'ch-' + (index + 1),
  name: '章节-' + String(index + 1).padStart(2, '0'),
  purpose: index % 2 === 0 ? '目的-' + (index + 1) : '',
  spoken: '口播-' + (index + 1),
  action: index % 3 === 0 ? '动作-' + (index + 1) : '',
}))
const products = [
  { id: 'p1', name: '商品甲', note: '备注甲' },
  { id: 'p2', name: '商品乙', note: '' },
]
window.__mountLive = () => {
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(RestoredLiveScriptStudio, {
    context: { spaceId: 'script-lab-b1' },
    actions: {
      notify: (message, tone) => calls.notify.push({ message, tone }),
      bringToConversation: () => {},
      onBack: () => {},
    },
    initialSegments: segments,
    initialProducts: products,
  }))
}
window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}
`

let server = null
let baseUrl = ''
let browser = null
let setupError = null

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
        sourcefile: 'script-lab-b1-harness.tsx',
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
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>script lab b1</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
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

test('browser: live pagination, checklist paging and teleprompter timers/cleanup stay stable', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountLive === 'function')
    await page.evaluate(() => window.__mountLive())
    await page.waitForSelector('[data-studio-page="live-script"]')

    const timelineNames = () => page.locator('.slr-tl__block b').allTextContents()
    assert.deepEqual(await timelineNames(), ['章节-01', '章节-02', '章节-03', '章节-04', '章节-05'])
    assert.equal((await page.locator('.slr-tl__pager .slr-side-pager__meta').textContent()).trim(), '1 / 3')
    await page.locator('.slr-tl__pager button[aria-label="下一页"]').click()
    await page.waitForFunction(() => document.querySelector('.slr-tl__block b')?.textContent === '章节-06')
    assert.deepEqual(await timelineNames(), ['章节-06', '章节-07', '章节-08', '章节-09', '章节-10'])
    assert.equal((await page.locator('.slr-tl__pager .slr-side-pager__meta').textContent()).trim(), '2 / 3')
    await page.locator('.slr-tl__pager button[aria-label="下一页"]').click()
    await page.waitForFunction(() => document.querySelector('.slr-tl__block b')?.textContent === '章节-11')
    assert.deepEqual(await timelineNames(), ['章节-11', '章节-12'])
    assert.equal((await page.locator('.slr-tl__pager .slr-side-pager__meta').textContent()).trim(), '3 / 3')
    assert.equal(await page.locator('.slr-tl__pager button[aria-label="下一页"]').isDisabled(), true)
    await page.locator('.slr-tl__block').last().click()
    await page.waitForFunction(() => document.querySelector('.slr-pm__head')?.textContent?.includes('第 12 章'))
    assert.equal(await page.locator('.slr-pm__body').textContent(), '口播-12')

    // Checklist paging: page 1 = pre + chapters 1..5, page 2 = chapters 6..11, page 3 = chapter 12.
    assert.equal((await page.locator('.slr-ck h5').textContent()).trim(), '控场清单（0/13）')
    assert.deepEqual(await page.locator('.slr-ck__list label small').allTextContents(), [
      '开播前', '第 1 章 · 章节-01', '第 2 章 · 章节-02', '第 3 章 · 章节-03', '第 4 章 · 章节-04', '第 5 章 · 章节-05',
    ])
    await page.locator('.slr-ck__pager button[aria-label="下一页"]').click()
    await page.waitForFunction(() => document.querySelector('.slr-ck__list label small')?.textContent === '第 6 章 · 章节-06')
    assert.deepEqual(await page.locator('.slr-ck__list label small').allTextContents(), [
      '第 6 章 · 章节-06', '第 7 章 · 章节-07', '第 8 章 · 章节-08', '第 9 章 · 章节-09', '第 10 章 · 章节-10', '第 11 章 · 章节-11',
    ])
    await page.locator('.slr-ck__list input[type="checkbox"]').first().check()
    await page.waitForFunction(() => document.querySelector('.slr-ck h5')?.textContent?.includes('1/13'))

    // Open teleprompter, verify the 30ms scroll interval ticks, pause, then Esc cleanup.
    assert.equal(await page.evaluate(() => window.__timers.active), 0)
    await page.locator('.slr-resultHead__actions button', { hasText: '全屏提词器' }).click()
    await page.waitForSelector('.slr-prompter')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.slr-prompter')).position === 'fixed')
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
    const metrics = await page.locator('.slr-prompter__stage').evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }))
    assert.ok(metrics.scrollHeight > metrics.clientHeight, 'teleprompter stage must overflow for scroll testing')
    await page.locator('.slr-prompter__actions button[aria-pressed]').click()
    await page.waitForFunction(() => window.__timers.active === 1)
    assert.deepEqual(await page.evaluate(() => window.__timers.created), [30])
    await page.waitForTimeout(160)
    const scrolled = await page.locator('.slr-prompter__stage').evaluate((el) => el.scrollTop)
    assert.ok(scrolled > 0, `teleprompter should scroll while playing, got ${scrolled}`)
    await page.locator('.slr-prompter__actions button[aria-pressed]').click()
    await page.waitForFunction(() => window.__timers.active === 0)
    assert.ok((await page.evaluate(() => window.__timers.cleared)) >= 1)
    const pausedAt = await page.locator('.slr-prompter__stage').evaluate((el) => el.scrollTop)
    await page.waitForTimeout(120)
    assert.equal(await page.locator('.slr-prompter__stage').evaluate((el) => el.scrollTop), pausedAt)
    await page.locator('.slr-prompter__actions button[aria-pressed]').click()
    await page.waitForFunction(() => window.__timers.active === 1)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.slr-prompter', { state: 'detached' })
    await page.waitForFunction(() => window.__timers.active === 0 && document.body.style.overflow === '')

    // Reopen, start scrolling, then unmount the page: timer and body lock must be released.
    await page.locator('.slr-resultHead__actions button', { hasText: '全屏提词器' }).click()
    await page.waitForSelector('.slr-prompter')
    await page.locator('.slr-prompter__actions button[aria-pressed]').click()
    await page.waitForFunction(() => window.__timers.active === 1)
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => window.__timers.active === 0 && document.body.style.overflow === '' && !document.querySelector('.slr-prompter'))
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
