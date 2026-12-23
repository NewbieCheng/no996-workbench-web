import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const modelsDir = 'plugins/workbench-brand/src/client/studios/restored'

async function loadModel(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${modelsDir}/${relative}`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    external: ['react', 'react/jsx-runtime'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(module, module.exports, createRequire(resolve(repoRoot, 'package.json')))
  return module.exports
}

const voice = await loadModel('voice/model.ts')
const digitalHuman = await loadModel('digital-human/model.ts')
const copy = await loadModel('copy/model.ts')

test('voice model keeps defaults, clamps ranges and bounds text', () => {
  const fallback = voice.normalizeVoiceDraft(null)
  assert.equal(fallback.manuscript, '')
  assert.equal(fallback.dubMode, 'direct')
  assert.equal(fallback.tone, '自然')
  assert.equal(fallback.rate, 1)
  assert.equal(fallback.volume, 50)
  assert.equal(fallback.pitch, 1)
  const raw = {
    manuscript: '字'.repeat(voice.TTS_INPUT_MAX + 10),
    dubMode: 'advanced',
    tone: voice.CUSTOM_TONE,
    instruction: 'x'.repeat(120),
    rate: 9,
    volume: -2,
    pitch: 0,
    skipConfirm: 1,
  }
  const bounded = voice.normalizeVoiceDraft(raw)
  assert.equal(bounded.manuscript.length, voice.TTS_INPUT_MAX)
  assert.equal(bounded.instruction.length, 100)
  assert.equal(bounded.dubMode, 'advanced')
  assert.equal(bounded.tone, voice.CUSTOM_TONE)
  assert.equal(bounded.rate, 2)
  assert.equal(bounded.volume, 0)
  assert.equal(bounded.pitch, 0.5)
  assert.equal(bounded.skipConfirm, true)
  assert.equal(voice.normalizeVoiceDraft({ tone: '不存在' }).tone, '自然')
})

test('voice model keeps titles, summaries, timing and markdown cleanup', () => {
  const draft = { ...voice.normalizeVoiceDraft({}), manuscript: '\n  第一行标题\n第二行', dubMode: 'advanced', tone: voice.CUSTOM_TONE, instruction: '温柔' }
  assert.equal(voice.voiceTitleOf(draft), '第一行标题')
  assert.equal(voice.voiceSummaryOf(draft), `${draft.manuscript.length} 字 · 高级配音 · 自定义（温柔）`)
  assert.equal(voice.voiceTitleOf(voice.normalizeVoiceDraft({})), '配音文稿草稿')
  assert.equal(voice.estimateSpeechSeconds(0, 1), 0)
  assert.equal(voice.estimateSpeechSeconds(45, 1), 10)
  assert.equal(voice.estimateSpeechSeconds(45, 2), 5)
  assert.equal(voice.formatMmSs(65.9), '1:05')
  assert.equal(voice.sanitizeMarkdown('# 标题\n\n**重点** [链接](https://example.test)'), '标题\n\n重点 链接')
  assert.ok(voice.DEMO_MANUSCRIPT.includes('运营分享'))
  assert.equal(voice.TONE_PRESETS.find((item) => item.label === '自然')?.instruction, '')
})

test('digital-human model normalizes segments and preserves active segment fallback', () => {
  const fallback = digitalHuman.normalizeDigitalHumanDraft(null)
  assert.deepEqual(fallback.segments, [{ id: 'seg-1', text: '' }])
  assert.equal(fallback.activeSegmentId, 'seg-1')
  assert.equal(fallback.dubMode, 'ai')
  const raw = {
    segments: [
      { id: ' a ', text: 'x'.repeat(digitalHuman.SCRIPT_MAX + 5) },
      { id: 'a', text: 'duplicate' },
      { id: '   ', text: 'invalid' },
      { id: 'b', text: '第二段' },
    ],
    activeSegmentId: 'missing',
    dubMode: 'import',
    portraitAuthorized: 1,
  }
  const normalized = digitalHuman.normalizeDigitalHumanDraft(raw)
  assert.equal(normalized.segments.length, 2)
  assert.equal(normalized.segments[0].id, 'a')
  assert.equal(normalized.segments[0].text.length, digitalHuman.SCRIPT_MAX)
  assert.equal(normalized.activeSegmentId, 'a')
  assert.equal(normalized.dubMode, 'import')
  assert.equal(normalized.portraitAuthorized, true)
  const tooMany = digitalHuman.normalizeDigitalHumanDraft({
    segments: Array.from({ length: 120 }, (_, index) => ({ id: `id-${index}`, text: `${index}` })),
  })
  assert.equal(tooMany.segments.length, digitalHuman.SEGMENT_MAX_COUNT)
})

test('digital-human model splits, previews and summarizes without changing text semantics', () => {
  assert.deepEqual(digitalHuman.splitScriptIntoSegments('  第一段\n\n第二段  '), ['第一段', '第二段'])
  assert.deepEqual(digitalHuman.splitScriptIntoSegments(''), [])
  const split = digitalHuman.splitScriptIntoSegments('长句。'.repeat(200))
  assert.ok(split.length > 1)
  assert.ok(split.every((segment) => segment.length <= digitalHuman.SCRIPT_MAX))
  assert.equal(digitalHuman.previewSegmentText('  你好  世界 \n again  ', 4), '你好 世…')
  assert.equal(digitalHuman.previewSegmentText('abc', 3), 'abc')
  const draft = digitalHuman.normalizeDigitalHumanDraft({ segments: [{ id: 'x', text: ' 标题 第一段 ' }], dubMode: 'import' })
  assert.equal(digitalHuman.digitalHumanTitleOf(draft), '标题 第一段')
  assert.equal(digitalHuman.digitalHumanSummaryOf(draft), '1 段台词 · 导入配音')
  assert.equal(digitalHuman.digitalHumanTitleOf(digitalHuman.normalizeDigitalHumanDraft(null)), '数字人台词草稿')
})

test('copy model resolves aliases and keeps unknown values conservative', () => {
  assert.equal(copy.resolvePlatform(' 小红书 '), 'xiaohongshu')
  assert.equal(copy.resolvePlatform('DOUYIN'), 'douyin')
  assert.equal(copy.resolvePlatform('不存在'), 'xiaohongshu')
  assert.equal(copy.resolvePlatform(undefined), 'xiaohongshu')
  assert.equal(copy.resolveStyle('干货教程'), 'tutorial')
  assert.equal(copy.resolveStyle('unknown'), 'conversion')
  assert.equal(copy.resolveGoal('建立信任'), 'trust')
  assert.equal(copy.resolveGoal('unknown'), 'conversion')
  assert.equal(copy.platformLabelOf('wechat'), '公众号')
  assert.equal(copy.platformLabelOf('other'), 'other')
  assert.equal(copy.styleLabelOf('story'), '故事共鸣')
  assert.equal(copy.goalLabelOf('education'), '干货科普')
  assert.equal(copy.validRefId([{ id: 'p1' }], 'p1'), 'p1')
  assert.equal(copy.validRefId([{ id: 'p1' }], 'missing'), '')
  assert.equal(copy.validRefId(undefined, 'p1'), '')
})

test('copy model normalizes drafts and formats titles, summaries and completed output', () => {
  const raw = { topic: ' topic ', sellingPoints: 'x'.repeat(2100), platform: '公众号', style: '故事共鸣', goal: '建立信任', output: ' 输出\n' }
  const draft = copy.normalizeCopyDraft(raw)
  assert.equal(draft.sellingPoints.length, 2000)
  assert.equal(draft.platform, 'wechat')
  assert.equal(draft.style, 'story')
  assert.equal(draft.goal, 'trust')
  assert.equal(draft.topic, ' topic ')
  assert.equal(copy.copyTitleOf(draft), 'topic')
  assert.equal(copy.copyTitleOf({ ...draft, topic: '  ' }), '公众号 · 故事共鸣')
  assert.equal(copy.copySummaryOf(draft), '公众号 · 故事共鸣 · 含 2 字文案')
  assert.equal(copy.copySummaryOf({ ...draft, output: '  ' }), '公众号 · 故事共鸣 · 尚无文案')
  assert.equal(copy.completedCopyOf({ text: ' 主文案 ', items: [{ text: '候选项' }] }), '主文案')
  assert.equal(copy.completedCopyOf({ items: [{ text: ' 第一项 ' }, { text: '' }, { text: '第二项' }] }), '第一项\n\n第二项')
  assert.equal(copy.completedCopyOf({}), '')
  assert.equal(copy.scopeKeyOf({ spaceId: 's', projectId: 'p', projectName: 'n' }), 's::p::n')
})
