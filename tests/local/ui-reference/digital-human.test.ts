import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DH_BUSY_STATUSES,
  DH_DEFAULT_HISTORY_LAYOUTS,
  DH_DEFAULT_TEMPLATE_ID,
  DH_DUB_SOURCE_MODES,
  DH_IMPORT_SAMPLES,
  DH_SOURCE_TEMPLATES,
  DH_STATUS_LABELS,
  DH_VOICES,
  DIGITAL_HUMAN_SCRIPT_LIMIT,
  activeVersion,
  appendVersion,
  applySourceAssetToProject,
  applyTemplateToProject,
  audioVersionFor,
  buildProjectFromTemplate,
  clearProjectSource,
  countScriptCharacters,
  createBlankProject,
  createEmptySegment,
  createInitialDigitalHumanState,
  createInitialHistory,
  createInitialProjects,
  createVoiceList,
  estimateRetalkCredits,
  estimateScriptDurationSeconds,
  estimateVoiceCredits,
  findTemplate,
  formatSecondsLabel,
  formatSegmentPreview,
  generateAudioBlockReason,
  generateSceneBlockReason,
  historyTaskStatusLabel,
  isBusyStatus,
  moveSegment,
  moveSegmentByOffset,
  nextProjectName,
  readySegmentsCount,
  removeProject,
  removeSegment,
  renameProject,
  resolveScriptDurationDisplay,
  sceneRunningVersion,
  sceneSucceededVersion,
  segmentHasAudio,
  segmentHasVideo,
  segmentRailState,
  selectVersion,
  sourceAssetFromTemplate,
  splitDigitalHumanScript,
  statusLabel,
  taskFromSegment,
  updateSegmentInProject,
} from '../../../src/features/digital-human/ui-reference/model.ts'
import type { DhProject, DhSegment } from '../../../src/features/digital-human/ui-reference/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const FEATURE_DIR = 'src/features/digital-human/ui-reference'

function readSource(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const cleaned = stripComments(source)
  const fromImports = [...cleaned.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...cleaned.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...new Set([...fromImports, ...sideEffectImports])]
}

function cloneProject(project: DhProject): DhProject {
  return JSON.parse(JSON.stringify(project)) as DhProject
}

/* ------------------------------------------------------------------ */
/* 1. 初始状态、模板与项目                                              */
/* ------------------------------------------------------------------ */

test('共享样例形状：3 个模板 / 4 个音色 / 3 条历史 / 4 个口播项目状态', () => {
  assert.deepEqual(DH_VOICES.map((voice) => voice.label), ['龙安灵心（女声）', '龙安欢', '龙安陆风（男声）', '龙安灵犀'])
  assert.equal(DH_SOURCE_TEMPLATES.length, 3)
  assert.deepEqual(DH_SOURCE_TEMPLATES.map((item) => item.id), ['product-talk', 'knowledge-share', 'brand-story'])
  assert.deepEqual(DH_SOURCE_TEMPLATES.map((item) => item.name), ['新品口播 · 15 秒', '知识分享 · 20 秒', '品牌故事 · 18 秒'])
  for (const template of DH_SOURCE_TEMPLATES) {
    assert.ok(template.description.length > 8)
    assert.ok(template.script.split('\n\n').length >= 2)
    assert.equal(template.palette.length, 2)
    assert.ok(template.palette.every((color) => /^#[0-9a-f]{6}$/i.test(color)))
    assert.ok(template.duration >= 10 && template.duration <= 30)
    assert.ok(template.width >= 640 && template.height >= 640)
    assert.ok(DH_VOICES.some((voice) => voice.id === template.suggestedVoiceId), `${template.name} 的建议音色应存在`)
    const asset = sourceAssetFromTemplate(template)
    assert.equal(asset.id, `source-${template.id}`)
    assert.equal(asset.duration, template.duration)
    assert.equal(asset.width, template.width)
    assert.equal(asset.height, template.height)
    assert.deepEqual(asset.palette, template.palette)
    assert.ok(asset.name.includes(template.name))
  }
  assert.equal(DH_DEFAULT_TEMPLATE_ID, 'product-talk')
  assert.equal(findTemplate('knowledge-share')?.name, '知识分享 · 20 秒')
  assert.equal(findTemplate('not-exist'), undefined)
  assert.equal(DH_IMPORT_SAMPLES.length, 2)
  for (const sample of DH_IMPORT_SAMPLES) {
    assert.ok(sample.title && sample.voiceLabel && sample.text && sample.createdAt)
    assert.ok(sample.durationSeconds > 0)
  }
  assert.deepEqual(DH_DEFAULT_HISTORY_LAYOUTS.map((item) => item.label), ['卡片', '列表'])
  assert.deepEqual(DH_DUB_SOURCE_MODES.map((item) => item.label), ['自己配音', '导入配音'])
  assert.ok(DH_BUSY_STATUSES.includes('RUNNING') && !DH_BUSY_STATUSES.includes('SUCCEEDED'))
  assert.equal(DIGITAL_HUMAN_SCRIPT_LIMIT, 350)
  assert.ok(DH_STATUS_LABELS.SUCCEEDED && DH_STATUS_LABELS.FAILED && DH_STATUS_LABELS.audio_ready)
  assert.equal(createVoiceList().length, 4)
})

test('初始状态确定且各份独立：选中示例项目第 1 镜 / 原始形象预览 / 三条历史', () => {
  const first = createInitialDigitalHumanState()
  const second = createInitialDigitalHumanState()
  assert.equal(first.view, 'work')
  assert.equal(first.layout, 'cards')
  assert.equal(first.selectedProjectId, 'project-demo')
  assert.equal(first.selectedSegmentId, 'project-demo-seg-1')
  assert.equal(first.preview, 'source')
  assert.equal(first.dubSourceMode, 'ai')
  assert.equal(first.loop, true)
  assert.equal(first.timelineCollapsed, false)
  assert.equal(first.selectedTemplateId, 'product-talk')
  assert.equal(first.history.length, 3)
  assert.equal(first.projects.length, 3)
  assert.deepEqual(first.projects.map((project) => project.id), ['project-demo', 'project-error', 'project-blank'])

  const demo = first.projects.find((project) => project.id === 'project-demo')!
  assert.equal(demo.name, '新品介绍 · 第一版')
  assert.ok(demo.source)
  assert.deepEqual(demo.source, sourceAssetFromTemplate(DH_SOURCE_TEMPLATES[0]!))
  assert.equal(demo.authorized, true)
  assert.equal(demo.videoExtension, true)
  assert.equal(demo.voiceId, 'longanlingxin')
  assert.equal(demo.segments.length, 2)
  assert.equal(demo.segments[0]!.id, 'project-demo-seg-1')
  assert.equal(demo.segments[0]!.text, DH_SOURCE_TEMPLATES[0]!.script.split('\n\n')[0])
  assert.equal(demo.segments[1]!.text, DH_SOURCE_TEMPLATES[0]!.script.split('\n\n')[1])
  assert.ok(demo.segments[1]!.versions.length === 0, '第二段保持待配音状态')
  const demoVersion = activeVersion(demo.segments[0]!)
  assert.ok(demoVersion)
  assert.equal(demoVersion!.status, 'SUCCEEDED')
  assert.equal(demoVersion!.hasAudio, true)
  assert.equal(demoVersion!.hasVideo, true)
  assert.equal(demoVersion!.voiceId, 'longanlingxin')
  assert.equal(demoVersion!.sourceName, '示例成片 · 第 1 镜')
  assert.equal(segmentHasAudio(demo.segments[0]!), true)
  assert.equal(segmentHasVideo(demo.segments[0]!), true)
  assert.equal(segmentHasAudio(demo.segments[1]!), false)
  assert.equal(readySegmentsCount(demo), 1)

  const failed = first.projects.find((project) => project.id === 'project-error')!
  assert.equal(failed.name, '教程口播 · 失败示例')
  assert.equal(failed.source?.id, 'source-knowledge-share')
  const failedVersion = activeVersion(failed.segments[0]!)!
  assert.equal(failedVersion.status, 'FAILED')
  assert.equal(failedVersion.hasVideo, false)
  assert.equal(failedVersion.hasAudio, true)
  assert.ok(failedVersion.error?.includes('示例失败'))
  assert.equal(readySegmentsCount(failed), 0)

  const blank = first.projects.find((project) => project.id === 'project-blank')!
  assert.equal(blank.name, '口播项目1')
  assert.equal(blank.source, null)
  assert.equal(blank.segments.length, 1)
  assert.equal(blank.segments[0]!.id, 'project-blank-seg-1')
  assert.equal(blank.segments[0]!.text, '')
  assert.equal(blank.segments[0]!.versions.length, 0)
  assert.equal(readySegmentsCount(blank), 0)

  // 修改第一份不污染第二份 / 模块常量
  demo.name = '本地改名'
  demo.segments[0]!.text = '本地改稿'
  demo.segments[0]!.versions[0]!.hasVideo = false
  first.history[0]!.title = '本地历史'
  assert.equal(second.projects[0]!.name, '新品介绍 · 第一版')
  assert.equal(second.projects[0]!.segments[0]!.text, DH_SOURCE_TEMPLATES[0]!.script.split('\n\n')[0])
  assert.equal(second.projects[0]!.segments[0]!.versions[0]!.hasVideo, true)
  assert.equal(second.history[0]!.title, '新品介绍 · 第 1 镜口型')
  assert.equal(createInitialProjects()[0]!.name, '新品介绍 · 第一版')
  assert.equal(createInitialHistory()[0]!.title, '新品介绍 · 第 1 镜口型')
})

test('模板构建：素材 / 台词 / 建议音色；无成片 / 有成片 / 失败示例三种首镜状态', () => {
  const template = DH_SOURCE_TEMPLATES[1]!
  const plain = buildProjectFromTemplate(template, '测试项目', { id: 'project-test' })
  assert.equal(plain.id, 'project-test')
  assert.equal(plain.name, '测试项目')
  assert.equal(plain.source?.id, 'source-knowledge-share')
  assert.equal(plain.voiceId, 'longanhuan_v3.6')
  assert.equal(plain.segments.length, 2)
  assert.deepEqual(plain.segments.map((item) => item.id), ['project-test-seg-1', 'project-test-seg-2'])
  assert.equal(plain.segments[0]!.activeVersionId, 'project-test-seg-1-version-1')
  const plainVersion = activeVersion(plain.segments[0]!)!
  assert.equal(plainVersion.status, 'audio_ready')
  assert.equal(plainVersion.hasAudio, true)
  assert.equal(plainVersion.hasVideo, false)
  assert.equal(plainVersion.voiceLabel, '龙安欢')
  assert.ok((plainVersion.audioDuration ?? 0) >= 1)
  assert.equal(readySegmentsCount(plain), 0)

  const result = buildProjectFromTemplate(template, '成片项目', { id: 'project-result', withResult: true })
  const resultVersion = activeVersion(result.segments[0]!)!
  assert.equal(resultVersion.status, 'SUCCEEDED')
  assert.equal(resultVersion.hasVideo, true)
  assert.equal(resultVersion.sourceName, '示例成片 · 第 1 镜')
  assert.equal(readySegmentsCount(result), 1)

  const failed = buildProjectFromTemplate(template, '失败项目', { id: 'project-fail', failed: true })
  const failedVersion = activeVersion(failed.segments[0]!)!
  assert.equal(failedVersion.status, 'FAILED')
  assert.equal(failedVersion.hasVideo, false)
  assert.ok(failedVersion.error?.includes('素材时长不足'))

  // 模板应用保留当前项目 id / 名称 / 授权 / 延展设置
  const original = createInitialProjects()[0]!
  original.authorized = false
  original.videoExtension = false
  original.referenceName = '自定义参考图.png'
  const applied = applyTemplateToProject(original, template, { withResult: true })
  assert.equal(applied.id, 'project-demo')
  assert.equal(applied.name, '新品介绍 · 第一版')
  assert.equal(applied.authorized, false)
  assert.equal(applied.videoExtension, false)
  assert.equal(applied.referenceName, '自定义参考图.png')
  assert.equal(applied.source?.id, 'source-knowledge-share')
  assert.equal(applied.voiceId, 'longanhuan_v3.6')
  assert.equal(applied.segments[0]!.text, template.script.split('\n\n')[0])
  assert.equal(activeVersion(applied.segments[0]!)?.hasVideo, true)

  const withSource = applySourceAssetToProject(createBlankProject('p', '空白'), template)
  assert.equal(withSource.source?.id, 'source-knowledge-share')
  assert.equal(withSource.segments[0]!.text, '')
  const cleared = clearProjectSource({ ...withSource, sourceUrl: '示例公网地址' })
  assert.equal(cleared.source, null)
  assert.equal(cleared.sourceUrl, '')
})

test('项目管理：新建空白项目、自动命名、重命名、删除与最后一个项目的兜底', () => {
  const blank = createBlankProject('project-x', '新项目')
  assert.equal(blank.name, '新项目')
  assert.equal(blank.source, null)
  assert.equal(blank.authorized, true)
  assert.equal(blank.segments.length, 1)
  assert.equal(blank.segments[0]!.id, 'project-x-seg-1')
  assert.equal('语音' in blank, false)

  assert.equal(nextProjectName([]), '口播项目1')
  assert.equal(nextProjectName([{ name: '口播项目1' }]), '口播项目2')
  assert.equal(nextProjectName([{ name: '口播项目3' }, { name: '口播项目2' }]), '口播项目4')
  assert.equal(nextProjectName(createInitialProjects()), '口播项目2')
  assert.equal(nextProjectName([{ name: '自定义名称' }]), '口播项目1')

  const projects = createInitialProjects()
  const renamed = renameProject(projects, 'project-demo', '重命名后的项目')
  assert.equal(renamed.find((item) => item.id === 'project-demo')?.name, '重命名后的项目')
  assert.equal(renamed.find((item) => item.id === 'project-demo')?.updatedLabel, '刚刚')
  assert.equal(projects[0]!.name, '新品介绍 · 第一版')
  assert.equal(renamed.find((item) => item.id === 'project-error')?.name, '教程口播 · 失败示例')

  const removed = removeProject(projects, 'project-demo')
  assert.equal(removed.projects.length, 2)
  assert.equal(removed.selectedProjectId, 'project-error')
  assert.equal(projects.length, 3)
  const removedAll = removeProject([blank], 'project-x')
  assert.equal(removedAll.projects.length, 1)
  assert.notEqual(removedAll.projects[0]!.id, 'project-x')
  assert.equal(removedAll.selectedProjectId, removedAll.projects[0]!.id)
  assert.equal(removedAll.projects[0]!.name, '口播项目1')
  assert.equal(removedAll.projects[0]!.segments.length, 1)
})

/* ------------------------------------------------------------------ */
/* 2. 稿件、时长与积分                                                 */
/* ------------------------------------------------------------------ */

test('稿件拆分：按空行分段，超 350 字在标点处切片，空文稿返回空数组', () => {
  const parts = splitDigitalHumanScript('第一段。\n\n第二段。', 'test')
  assert.equal(parts.length, 2)
  assert.deepEqual(parts.map((item) => item.id), ['test-1', 'test-2'])
  assert.deepEqual(parts.map((item) => item.text), ['第一段。', '第二段。'])
  assert.ok(parts.every((item) => item.versions.length === 0 && !item.activeVersionId))
  assert.deepEqual(splitDigitalHumanScript('  \n\n  ', 'x'), [])
  assert.deepEqual(splitDigitalHumanScript('单段没有空行', 'x'), [{ id: 'x-1', text: '单段没有空行', versions: [] }])

  const plainLong = '啊'.repeat(400)
  const longParts = splitDigitalHumanScript(plainLong, 'long')
  assert.equal(longParts.length, 2)
  assert.equal(Array.from(longParts[0]!.text).length, 350)
  assert.equal(Array.from(longParts[1]!.text).length, 50)
  assert.equal(longParts.map((item) => item.text).join(''), plainLong)

  const withPunctuation = `${'甲'.repeat(100)}。${'乙'.repeat(300)}`
  const cutParts = splitDigitalHumanScript(withPunctuation, 'cut')
  assert.equal(cutParts.length, 2)
  assert.equal(Array.from(cutParts[0]!.text).length, 101)
  assert.ok(cutParts[0]!.text.endsWith('。'))
  assert.equal(Array.from(cutParts[1]!.text).length, 300)
  assert.ok(cutParts.every((item) => Array.from(item.text).length <= DIGITAL_HUMAN_SCRIPT_LIMIT))
})

test('字数、时长与积分：码点计数、可读字/停顿估算、优先采用实测配音时长', () => {
  assert.equal(countScriptCharacters('你好，世界。'), 6)
  assert.equal(countScriptCharacters('😀😀'), 2)
  assert.equal(countScriptCharacters(''), 0)
  assert.equal(estimateScriptDurationSeconds('', 1), 0)
  assert.equal(estimateScriptDurationSeconds('   ', 1), 0)
  assert.equal(estimateScriptDurationSeconds('你好世界'), 1)
  assert.equal(estimateScriptDurationSeconds('大家好，今天分享一个方法。'), 2)
  assert.equal(estimateScriptDurationSeconds('大家好，今天分享一个方法。', 0.5), 4)
  assert.equal(estimateScriptDurationSeconds('大家好，今天分享一个方法。', 2), 1)
  assert.ok(estimateScriptDurationSeconds('大家好，今天分享一个方法。'.repeat(3)) > 2)

  assert.deepEqual(resolveScriptDurationDisplay({ text: '当前文案', versionText: '当前文案', audioDuration: 6.4 }), { seconds: 6, approximate: false })
  const estimated = resolveScriptDurationDisplay({ text: '当前文案', versionText: '旧文案', audioDuration: 6.4 })
  assert.equal(estimated.approximate, true)
  assert.equal(estimated.seconds, estimateScriptDurationSeconds('当前文案'))
  assert.equal(resolveScriptDurationDisplay({ text: '当前文案' }).approximate, true)
  assert.equal(resolveScriptDurationDisplay({ text: '当前文案', versionText: '当前文案', audioDuration: 0 }).approximate, true)

  assert.equal(estimateVoiceCredits(0), 1)
  assert.equal(estimateVoiceCredits(1), 1)
  assert.equal(estimateVoiceCredits(100), 1)
  assert.equal(estimateVoiceCredits(101), 2)
  assert.equal(estimateVoiceCredits(250), 3)
  assert.equal(estimateRetalkCredits(undefined), 4)
  assert.equal(estimateRetalkCredits(0), 4)
  assert.equal(estimateRetalkCredits(2), 2)
  assert.equal(estimateRetalkCredits(10), 5)
  assert.equal(formatSecondsLabel(5.6), '5.6 秒')
})

test('段落预览与省略：压成单行并按码点截断，空文本返回空串', () => {
  assert.equal(formatSegmentPreview(''), '')
  assert.equal(formatSegmentPreview('   '), '')
  assert.equal(formatSegmentPreview('  第一行\n第二行  '), '第一行 第二行')
  assert.equal(formatSegmentPreview('abcdefghij', 4), 'abcd…')
  assert.equal(formatSegmentPreview('😀'.repeat(5), 3), '😀😀😀…')
  assert.equal(formatSegmentPreview('短文本', 32), '短文本')
})

/* ------------------------------------------------------------------ */
/* 3. 版本与生成前置条件                                               */
/* ------------------------------------------------------------------ */

test('版本工具：activeVersion 回退匹配、追加/切换版本、音频与成片状态补丁', () => {
  const segment = createEmptySegment('seg-a')
  segment.text = '示例文稿。'
  const version = audioVersionFor(segment, DH_VOICES[0]!, { id: 'v1', now: 10 })
  assert.equal(version.id, 'v1')
  assert.equal(version.text, '示例文稿。')
  assert.equal(version.hasAudio, true)
  assert.equal(version.hasVideo, false)
  assert.equal(version.status, 'audio_ready')
  assert.equal(version.voiceLabel, '龙安灵心（女声）')
  assert.equal(version.createdAt, 10)
  assert.ok((version.audioDuration ?? 0) >= 1)

  let next = appendVersion(segment, version)
  assert.equal(next.activeVersionId, 'v1')
  assert.equal(next.versions.length, 1)
  assert.equal(activeVersion(next)?.id, 'v1')
  assert.equal(segment.versions.length, 0, '不修改原分段对象')

  const second = { ...version, id: 'v2', hasVideo: true, status: 'SUCCEEDED' as const }
  next = appendVersion(next, second)
  assert.equal(next.activeVersionId, 'v2')
  assert.equal(next.versions.length, 2)
  const selected = selectVersion(next, 'v1')
  assert.equal(selected.activeVersionId, 'v1')
  assert.equal(activeVersion(selected)?.id, 'v1')

  // activeVersionId 缺失时回退到文本匹配的最新版本
  const fallback = { ...next, activeVersionId: undefined }
  assert.equal(activeVersion(fallback)?.id, 'v2')
  assert.equal(activeVersion({ ...fallback, text: '不同文本' }), undefined)

  const running = sceneRunningVersion(second)
  assert.equal(running.status, 'RUNNING')
  assert.equal(running.hasVideo, false)
  const succeeded = sceneSucceededVersion(running, '示例成片 · 第 2 镜')
  assert.equal(succeeded.status, 'SUCCEEDED')
  assert.equal(succeeded.hasVideo, true)
  assert.equal(succeeded.sourceName, '示例成片 · 第 2 镜')
  assert.equal(succeeded.error, undefined)
  assert.equal(second.status, 'SUCCEEDED', '不修改旧版本')
})

test('状态标签与时间线状态：成片 / 配音 / 待配音 / 草稿四种分段态', () => {
  assert.equal(statusLabel(undefined), '待准备')
  assert.equal(statusLabel('draft'), '待准备')
  assert.equal(statusLabel('audio_ready'), '配音已就绪')
  assert.equal(statusLabel('SUCCEEDED'), '口型已完成')
  assert.equal(statusLabel('FAILED'), '口型生成失败')
  assert.equal(statusLabel('RUNNING'), '口型合成中')
  assert.equal(statusLabel('自定义状态'), '自定义状态')
  assert.equal(isBusyStatus('RUNNING'), true)
  assert.equal(isBusyStatus('SUBMITTED'), true)
  assert.equal(isBusyStatus('SUCCEEDED'), false)
  assert.equal(isBusyStatus('audio_ready'), false)
  assert.equal(isBusyStatus(undefined), false)

  const projects = createInitialProjects()
  assert.deepEqual(segmentRailState(projects[0]!.segments[0]!), { kind: 'video', label: '成片' })
  assert.deepEqual(segmentRailState(projects[0]!.segments[1]!), { kind: 'script', label: '待配音' })
  assert.deepEqual(segmentRailState(projects[2]!.segments[0]!), { kind: 'draft', label: '草稿' })
  const source = { id: 's', text: '示例文稿。', versions: [] }
  const audioOnly = appendVersion(source, audioVersionFor(source, DH_VOICES[0]!, { id: 'v' }))
  const rail = segmentRailState(audioOnly)
  assert.equal(rail.kind, 'audio')
  assert.ok(rail.label.startsWith('配音 '))
  assert.ok(rail.label.endsWith('s'))
  assert.equal(segmentHasAudio(audioOnly), true)
  assert.equal(segmentHasVideo(audioOnly), false)
})

test('生成前置条件：缺底模 / 未授权 / 空文稿 / 缺配音 / 忙碌均有明确原因，示例项目可直接生成', () => {
  const projects = createInitialProjects()
  const demo = projects[0]!
  const blank = projects[2]!
  assert.equal(generateAudioBlockReason(demo, demo.segments[0]!), null)
  assert.equal(generateAudioBlockReason(demo, demo.segments[1]!), null)
  assert.equal(generateAudioBlockReason(demo, demo.segments[0]!, true), '当前有示例任务正在处理，请稍候。')
  assert.ok(generateAudioBlockReason(blank, blank.segments[0]!)!.includes('上传人物视频'))
  const denied: DhProject = { ...demo, authorized: false }
  assert.ok(generateAudioBlockReason(denied, denied.segments[0]!)!.includes('肖像合规'))
  const emptySegment = createEmptySegment('empty')
  assert.ok(generateAudioBlockReason(demo, emptySegment)!.includes('口播文稿'))
  const blankTextProject: DhProject = { ...demo, segments: [{ ...demo.segments[0]!, text: '   ' }] }
  assert.ok(generateAudioBlockReason(blankTextProject, blankTextProject.segments[0]!)!.includes('口播文稿'))
  const onlyUrl: DhProject = { ...blank, sourceUrl: '示例地址', segments: [{ ...blank.segments[0]!, text: '示例文稿。' }] }
  assert.equal(generateAudioBlockReason(onlyUrl, onlyUrl.segments[0]!), null)

  assert.equal(generateSceneBlockReason(demo, demo.segments[0]!), null)
  assert.ok(generateSceneBlockReason(demo, demo.segments[1]!)!.includes('先生成本段配音'))
  assert.ok(generateSceneBlockReason(blank, blank.segments[0]!)!.includes('上传人物视频'))
  assert.ok(generateSceneBlockReason(denied, denied.segments[0]!)!.includes('肖像合规'))
  assert.equal(generateSceneBlockReason(demo, demo.segments[0]!, true), '当前有示例任务正在处理，请稍候。')
})

/* ------------------------------------------------------------------ */
/* 4. 分段编辑、重排与历史记录                                         */
/* ------------------------------------------------------------------ */

test('分段编辑和重排：只改目标项目/分段；上移、下移、交换、删除与至少保留一段', () => {
  const projects = createInitialProjects()
  const demo = projects[0]!
  const updated = updateSegmentInProject(demo, 'project-demo-seg-2', (segment) => ({ ...segment, text: '新的第二段。' }))
  assert.equal(updated.segments[1]!.text, '新的第二段。')
  assert.equal(updated.segments[0]!.text, demo.segments[0]!.text)
  assert.equal(updated.updatedLabel, '刚刚')
  assert.equal(demo.segments[1]!.text, DH_SOURCE_TEMPLATES[0]!.script.split('\n\n')[1], '不修改原项目')

  const a: DhSegment = { id: 'a', text: 'A', versions: [] }
  const b: DhSegment = { id: 'b', text: 'B', versions: [] }
  const c: DhSegment = { id: 'c', text: 'C', versions: [] }
  assert.deepEqual(moveSegmentByOffset([a, b, c], 'a', 1).map((item) => item.id), ['b', 'a', 'c'])
  assert.deepEqual(moveSegmentByOffset([a, b, c], 'b', -1).map((item) => item.id), ['b', 'a', 'c'])
  assert.deepEqual(moveSegmentByOffset([a, b, c], 'a', -1).map((item) => item.id), ['a', 'b', 'c'])
  assert.deepEqual(moveSegmentByOffset([a, b, c], 'c', 1).map((item) => item.id), ['a', 'b', 'c'])
  assert.deepEqual(moveSegment([a, b, c], 'c', 'a').map((item) => item.id), ['c', 'a', 'b'])
  assert.deepEqual(moveSegment([a, b, c], 'a', 'a').map((item) => item.id), ['a', 'b', 'c'])
  assert.deepEqual(moveSegment([a, b, c], 'missing', 'a').map((item) => item.id), ['a', 'b', 'c'])
  assert.deepEqual(removeSegment([a, b, c], 'b').map((item) => item.id), ['a', 'c'])
  assert.deepEqual(removeSegment([a], 'a').map((item) => item.id), ['a'], '至少保留一段')
  assert.equal([a, b, c].length, 3, '纯函数不修改输入数组')
})

test('历史记录：初始三条含成功与失败；任务构造含项目 / 分段 / 时长；状态标签', () => {
  const history = createInitialHistory()
  assert.equal(history.length, 3)
  assert.equal(new Set(history.map((item) => item.id)).size, 3)
  assert.equal(history.filter((item) => item.status === 'succeeded').length, 2)
  assert.equal(history.filter((item) => item.status === 'failed').length, 1)
  assert.ok(history.find((item) => item.status === 'failed')!.error?.includes('示例失败'))
  for (const task of history) {
    assert.ok(task.title && task.projectId && task.projectName && task.segmentId && task.createdAt)
    assert.ok(task.durationSeconds > 0)
  }
  assert.equal(historyTaskStatusLabel(history[0]!), '已完成')
  assert.equal(historyTaskStatusLabel(history[1]!), '任务失败')

  const projects = createInitialProjects()
  const demo = projects[0]!
  const task = taskFromSegment(demo, demo.segments[0]!, 'task-new')
  assert.equal(task.id, 'task-new')
  assert.equal(task.title, '新品介绍 · 第一版 · 第 1 镜口型')
  assert.equal(task.projectId, 'project-demo')
  assert.equal(task.projectName, '新品介绍 · 第一版')
  assert.equal(task.segmentId, 'project-demo-seg-1')
  assert.equal(task.status, 'succeeded')
  assert.equal(task.createdAt, '刚刚')
  assert.equal(task.durationSeconds, activeVersion(demo.segments[0]!)!.audioDuration)
  const secondTask = taskFromSegment(demo, demo.segments[1]!, 'task-second')
  assert.equal(secondTask.title, '新品介绍 · 第一版 · 第 2 镜口型')

  history[0]!.title = '本地修改'
  assert.equal(createInitialHistory()[0]!.title, '新品介绍 · 第 1 镜口型')
})

/* ------------------------------------------------------------------ */
/* 5. 组件内容、导入边界与安全约束                                     */
/* ------------------------------------------------------------------ */

test('组件源码覆盖原版主要状态：模板 / 素材 / 参数 / 预览 / 配音 / 分段 / 历史 / 弹窗', () => {
  const page = readSource(`${FEATURE_DIR}/DigitalHumanReferencePage.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const all = `${page}\n${model}`
  const requiredInPage = [
    'export default function DigitalHumanReferencePage',
    'DigitalHumanReferencePageProps',
    'onNotice',
    "import './digital-human-reference.css'",
    '数字人',
    '创作',
    '合成历史',
    '当前项目',
    '新建项目',
    '重命名',
    '删除项目',
    'UI 预览草稿 · 不写入本机存储',
    '模板与示例素材',
    '选择数字人模板',
    '载入模板素材',
    '载入成片演示示例',
    '原始形象',
    '合成成片',
    '底模设置',
    '底模设置与参数',
    '上传本地底模视频',
    '更换本地底模视频',
    '载入官方示例素材',
    '循环预览原视频',
    '高级设置（人脸参考图 / 延展模式）',
    '先放入你的人物视频',
    '上传人物视频',
    '官方示例',
    '删除底模视频',
    '肖像合规',
    '待授权',
    'SHOT',
    '镜 · 台词与口播配音',
    '配音方式',
    '选择配音音色',
    '生成本段配音',
    '确认配音，生成场景',
    '场景生成中…',
    '配音生成中…',
    '重新生成配音',
    '试听配音',
    '删除配音',
    '文案已修改，与当前配音不一致',
    '恢复该版本文稿',
    '文案工具',
    '导入文档（.txt / .md / .docx）',
    '导入官方示例（底模+配音+台词）',
    '按空行拆为多段',
    '从脚本创作历史导入',
    '一键顺序生成整篇（配音与口型）',
    '配音工坊',
    '本地上传',
    '公网音频',
    '示例配音',
    '导入来源',
    '口播段落',
    '合并成片',
    '增加口播段',
    '暂无台词',
    '删除此片段',
    '下载口型视频',
    '底模高级参数',
    '人物视频公网地址',
    '目标人脸参考图',
    '上传本地参考图',
    '允许原视频正放 / 倒放交替延长',
    '完成设置',
    '配音工坊录音',
    '选用到本镜',
    '或使用公网音频地址',
    '读取并使用该音频',
    '暂无数字人合成历史任务，请在「创作」面板合成口播视频',
    '在工作台查看成片',
    '卡片',
    '列表',
    '关闭提示',
    'aria-label="口播文稿"',
    'aria-label="切换口播项目"',
    'aria-label="配音方式"',
    'aria-label="选择配音音色"',
    'aria-label="选择数字人模板"',
    'aria-label="肖像合规授权"',
    'aria-modal="true"',
    'aria-live="polite"',
    'role="tablist"',
    'role="dialog"',
    'aria-expanded={sourceMenuOpen}',
    'aria-expanded={scriptToolsOpen}',
    'aria-selected={preview === \'source\'}',
  ]
  for (const text of requiredInPage) {
    assert.ok(all.includes(text), `数字人组件缺少预期内容：${text}`)
  }
  assert.ok(page.includes('DH_SOURCE_TEMPLATES.map'))
  assert.ok(page.includes('DH_VOICES.map'))
  assert.ok(page.includes('project.segments.map'))
  assert.ok(page.includes('history.map'))
  assert.ok(page.includes('DH_IMPORT_SAMPLES.map'))
  assert.ok(page.includes('readyCount >= 2'))
  assert.ok(page.includes('project.segments.length <= 1'))
  assert.ok(page.includes('version?.hasVideo'))
  assert.ok(page.includes('version?.status === \'FAILED\''))
  assert.ok(page.includes('version?.status === \'EXPIRED\''))
  assert.ok(page.includes('history.length === 0'))
  assert.ok(page.includes('createEmptySegment'))
  assert.ok(page.includes('isBusyStatus(item.status)'))
  assert.ok(page.includes('data-preview={preview}'))
  assert.ok(page.includes('data-status={railState.kind}'))
  assert.ok(page.includes('data-authorized={project.authorized}'))
  assert.ok(page.includes('data-kind=') === false)
})

test('交互与反馈：所有业务动作只改页内状态并提示；模拟任务有竞态与计时器清理', () => {
  const page = readSource(`${FEATURE_DIR}/DigitalHumanReferencePage.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const cleaned = stripComments(page)
  assert.ok(cleaned.includes('const notify ='))
  assert.ok(cleaned.includes('setNotice({ text, tone })'))
  assert.ok(cleaned.includes('onNotice?.(text)'))
  assert.ok(cleaned.includes('setNotice(null)'))
  assert.ok(cleaned.includes('{notice.text}'))
  assert.ok((cleaned.match(/\bnotify\(/g) ?? []).length >= 30, '每个交互应有明确反馈')
  assert.ok((cleaned.match(/onClick=\{/g) ?? []).length >= 55, '控件均应可点击')
  assert.ok((cleaned.match(/onChange=\{/g) ?? []).length >= 15, '编辑区为受控输入')
  assert.ok(cleaned.includes('window.setTimeout('), '示例流程使用本地计时器')
  assert.ok(cleaned.includes('window.clearTimeout('), '组件卸载时清理计时器')
  assert.ok(cleaned.includes('timersRef'), '计时器统一登记与释放')
  assert.ok(cleaned.includes('runRef'), '旧任务回包不串到新状态')
  assert.ok(cleaned.includes('useEffect('), '支持卸载清理与 Escape 关闭弹窗')
  assert.ok(cleaned.includes("event.key === 'Escape'"))
  assert.ok(cleaned.includes('useState<DhProject[]>(() => createInitialProjects())'))
  assert.ok(cleaned.includes('useState<DhHistoryTask[]>(() => createInitialHistory())'))
  assert.ok(cleaned.includes("useState<DigitalHumanPreviewTab>('source')"))
  assert.ok(cleaned.includes('setBusy(\'audio\')'))
  assert.ok(cleaned.includes('setBusy(\'scene\')'))
  assert.ok(cleaned.includes('setBusy(\'\')'))
  assert.ok(cleaned.includes('setHistory((previous) => [task, ...previous])'))
  assert.ok(cleaned.includes('setHistory((previous) => previous.filter('))
  assert.ok(cleaned.includes("setModal({ kind: 'advanced' })"))
  assert.ok(cleaned.includes("setModal({ kind: 'workshop' })"))
  assert.ok(cleaned.includes("setModal({ kind: 'audio-url' })"))
  assert.equal(/\basync\b|\bawait\b/.test(`${cleaned}\n${stripComments(model)}`), false, '不应使用异步/真实调用')
  assert.equal(/\bnew\s+(?:Audio|Video|Blob|File)\b|\bAudioContext\b|\bMediaRecorder\b|\.play\s*\(/.test(cleaned), false)
  assert.ok(cleaned.includes('sceneRunningVersion(entry)'))
  assert.ok(cleaned.includes('sceneSucceededVersion(entry, sourceName)'))
  assert.ok(cleaned.includes('Timers') === false)
})

test('安全渲染：无 HTML 注入 / 无网络 / 无存储 / 无文件读取与下载 / 无真实媒体对象', () => {
  const files = readdirSync(join(ROOT, FEATURE_DIR)).filter((name) => /\.(?:tsx?|css)$/.test(name))
  assert.deepEqual(files.sort(), ['DigitalHumanReferencePage.tsx', 'digital-human-reference.css', 'model.ts'])
  const raw = files.map((name) => readSource(`${FEATURE_DIR}/${name}`)).join('\n')
  const page = readSource(`${FEATURE_DIR}/DigitalHumanReferencePage.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const css = readSource(`${FEATURE_DIR}/digital-human-reference.css`)
  const cleanedTs = `${stripComments(page)}\n${stripComments(model)}`

  for (const token of ['dangerouslySetInnerHTML', 'innerHTML', 'outerHTML', 'document.write', 'insertAdjacentHTML', 'eval(', 'new Function', 'javascript:', 'srcdoc']) {
    assert.equal(raw.includes(token), false, `源码不应出现 ${token}`)
  }
  assert.equal(/https?:\/\//i.test(raw), false, '源码不应包含外网地址')

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /XMLHttpRequest/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /EventSource/],
    ['sendBeacon', /navigator\.sendBeacon/],
    ['localStorage', /localStorage/],
    ['sessionStorage', /sessionStorage/],
    ['indexedDB', /indexedDB/],
    ['document.cookie', /document\.cookie/],
    ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
    ['innerHTML / outerHTML', /(?:inner|outer)HTML/],
    ['Blob / File', /\bnew\s+Blob\b|\bnew\s+File\b/],
    ['writeFile', /\bwriteFile/],
    ['createObjectURL / revokeObjectURL', /URL\.(?:create|revoke)ObjectURL/],
    ['anchor download property', /\.download\s*=/],
    ['download attribute', /setAttribute\(\s*['"]download['"]|\bdownload\s*=/],
    ['dynamic anchor', /document\.createElement\(['"]a['"]\)/],
    ['programmatic click', /\.click\s*\(/],
    ['window.open', /window\.open\s*\(/],
    ['clipboard', /navigator\.clipboard/],
    ['eval', /\beval\s*\(/],
    ['new Function', /new Function\s*\(/],
    ['FileReader', /FileReader/],
    ['file picker API', /show(?:Open|Save)FilePicker/],
    ['file input', /type=['"]file['"]/],
    ['input element hidden file', /<input[^>]*\btype=['"]file['"]/],
    ['audio element', /<audio[\s>]/],
    ['video element', /<video[\s>]/],
    ['new Audio / Video', /\bnew\s+(?:Audio|Video|Blob|File)\b/],
    ['AudioContext', /\bAudioContext\b/],
    ['HTMLMediaElement', /\bHTML(?:Audio|Video)Element\b/],
    ['MediaRecorder', /\bMediaRecorder\b/],
    ['media play()', /\.play\s*\(/],
    ['setInterval', /setInterval\s*\(/],
    ['old service import', /from ['"][^'"]*(?:\/services\/|\/api\/|\/auth\/|\/agent\/|@\/features\/home|\/lib\/project-store)/],
    ['old project store', /project-store|no996-workbench-digital-human/],
    ['DSH / model SDK', /@deepseek-ai\/|dsh-sdk|runPrompt/i],
    ['network import', /from ['"][^'"]*(?:axios|ws|socket\.io|node-fetch)/],
    ['random id', /Math\.random/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(cleanedTs), false, `数字人组件 / model 不应出现 ${name}`)
  }
  // CSS 不加载外部资源、不覆盖全局壳层
  assert.equal(/@import|url\s*\(|https?:\/\//i.test(stripComments(css)), false)
  assert.equal(css.includes('!important'), false)

  // 模型层保持纯净：不依赖 React / DOM / 定时器 / 网络
  assert.deepEqual(importsOf(model), [])
  assert.equal(/\b(?:window|document|React|setTimeout|setInterval|fetch|localStorage|indexedDB)\b/.test(stripComments(model)), false)

  // 受控输入与纯文本渲染
  assert.ok(page.includes('value={segment.text}'))
  assert.ok(page.includes('value={segment.instruction}') === false)
  assert.ok(page.includes('value={modalInput}'))
  assert.ok(page.includes('value={publicAudioInput}'))
  assert.ok(page.includes('value={project.sourceUrl}'))
  assert.ok(page.includes('value={project.referenceUrl}'))
  assert.ok(page.includes('checked={project.authorized}'))
  assert.ok(page.includes('checked={project.videoExtension !== false}'))
  assert.ok(page.includes('checked={project.authorized}'))
  assert.equal(/<img[\s>]/i.test(page), false, '页面不渲染真实或外部图片')
  // 示例视觉全部由本地 CSS 图形 + 模板色板构成
  assert.ok(page.includes('function StageArt('))
  assert.ok(page.includes('--dhr-art-a'))
  assert.ok(page.includes('--dhr-art-b'))
})

test('导入边界与 scoped CSS：仅 React / 图标 / 自身 model 与 CSS；所有选择器以 .dhr-page 开头', () => {
  const pageSource = readSource(`${FEATURE_DIR}/DigitalHumanReferencePage.tsx`)
  const modelSource = readSource(`${FEATURE_DIR}/model.ts`)
  assert.deepEqual(importsOf(pageSource).sort(), ['./digital-human-reference.css', './model.ts', 'lucide-react', 'react'].sort())
  assert.deepEqual(importsOf(modelSource), [])
  for (const spec of importsOf(pageSource)) {
    if (spec.startsWith('.')) assert.match(spec, /\.(?:ts|tsx|css)$/, `相对导入应显式带扩展名：${spec}`)
  }
  for (const source of [pageSource, modelSource]) {
    assert.equal(/@no996|react-i18next|react-router|@\/i18n|@\/services|@\/api|@\/auth|@\/agent/.test(stripComments(source)), false)
  }

  const css = stripComments(readSource(`${FEATURE_DIR}/digital-human-reference.css`))
  let scoped = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  scoped = scoped.replace(/@media[^{]*\{/g, '')
  const selectors: string[] = []
  for (const match of scoped.matchAll(/([^{}]+)\{/g)) {
    for (const part of match[1]!.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  assert.ok(selectors.length > 120, `应解析到足够的 scoped 规则（实际 ${selectors.length}）`)
  const scopedResets = new Set(['.dhr-page *', '.dhr-page *::before', '.dhr-page *::after'])
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.dhr-page'), `digital-human-reference.css 选择器必须以 .dhr-page 开头，发现：${selector}`)
    if (scopedResets.has(selector)) continue
    assert.equal(
      /(?:^|[,\s>+~])(?:body|html|:root|\*)(?:$|[\s,.:#[\s>+~])/.test(selector.replace(/\.dhr-page\s*/, '')),
      false,
      `不应夹带全局选择器：${selector}`,
    )
  }
  // 唯一允许的 fixed 定位是弹窗遮罩，且仍位于页面根节点内
  assert.equal([...css.matchAll(/position:\s*fixed/g)].length, 1)
  assert.ok(css.includes('.dhr-page .dhr-modal-backdrop {'))
  for (const marker of [
    'var(--card)',
    'var(--border)',
    'var(--foreground)',
    'var(--primary)',
    'var(--muted-foreground)',
    'var(--primary-foreground)',
    'color-mix(',
    'var(--dhr-art-a)',
    'var(--dhr-art-b)',
    '@media (max-width: 1080px)',
    '@media (max-width: 760px)',
    '@media (prefers-reduced-motion: reduce)',
    '@keyframes dhr-spin',
    '@keyframes dhr-dance',
    '@keyframes dhr-sweep',
    'overflow-x: auto',
  ]) {
    assert.ok(css.includes(marker), `digital-human-reference.css 缺少预期样式：${marker}`)
  }
})
