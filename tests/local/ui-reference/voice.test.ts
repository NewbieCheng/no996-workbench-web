import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ADVANCED_DEMO_TEXT,
  ADVANCED_STEPS,
  CLONE_NAME_SUGGESTIONS,
  CLONE_STATUS_META,
  DEFAULT_TONE,
  DEMO_VOICE_ID,
  HISTORY_STATUS_LABELS,
  INITIAL_CLONE_VOICES,
  MAX_VOICES_PER_USER,
  PLATFORM_VOICES,
  TONE_PRESETS,
  TONE_PRESET_CUSTOM,
  TTS_DEMO_TEXT,
  TTS_INPUT_MAX,
  TTS_INSTRUCTION_MAX_LEN,
  TTS_PITCH,
  TTS_RATE,
  TTS_VOLUME,
  VOICE_ADVANCED_DOC_MAX,
  VOICE_DUB_MODES,
  VOICE_INSTRUCTION_PRESETS,
  VOICE_LAYOUT_OPTIONS,
  VOICE_PREVIEW_TEXT,
  VOICE_VIEW_TABS,
  VOICE_WAVE_BARS,
  advancedHeaderFor,
  advancedStepStates,
  buildAdvancedHistoryItem,
  buildAdvancedPlan,
  buildDirectHistoryItem,
  cloneStatusLabel,
  cloneVoiceCount,
  createInitialHistory,
  createInitialVoiceState,
  createInitialVoices,
  estimateSpeechSeconds,
  findVoiceLabel,
  formatMmSs,
  historyKindLabel,
  historyMetaLine,
  historyStatusLabel,
  indentManuscript,
  instructionPillLabel,
  isInstructionOverLimit,
  isVoiceSelectable,
  manuscriptCountLabel,
  planDuration,
  rangePercent,
  removeBlankLines,
  sanitizeManuscript,
  selectableVoices,
  splitAdvancedParagraphs,
  toneInstruction,
} from '../../../src/features/voice/ui-reference/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const FEATURE_DIR = 'src/features/voice/ui-reference'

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

/* ------------------------------------------------------------------ */
/* 1. 初始状态与只读样例                                               */
/* ------------------------------------------------------------------ */

test('共享样例形状：音色 / 侧重 / 布局 / 历史 / 原版字体参数齐全', () => {
  assert.equal(DEMO_VOICE_ID, 'longanlingxin')
  assert.deepEqual(VOICE_VIEW_TABS.map((item) => item.label), ['创作', '历史', '音色管理'])
  assert.deepEqual(VOICE_DUB_MODES.map((item) => item.label), ['初级配音', '高级配音'])
  assert.deepEqual(VOICE_LAYOUT_OPTIONS.map((item) => item.label), ['卡片', '列表'])
  assert.deepEqual(ADVANCED_STEPS, ['整理文稿', 'AI 拆段', '校验方案', '逐段配音', '拼接成片', '完成'])
  assert.deepEqual(TTS_RATE, { min: 0.5, max: 2, step: 0.1, default: 1 })
  assert.deepEqual(TTS_VOLUME, { min: 0, max: 100, step: 1, default: 50 })
  assert.deepEqual(TTS_PITCH, { min: 0.5, max: 2, step: 0.1, default: 1 })
  assert.equal(TTS_INPUT_MAX, 10000)
  assert.equal(VOICE_ADVANCED_DOC_MAX, 20000)
  assert.equal(TTS_INSTRUCTION_MAX_LEN, 100)
  assert.equal(MAX_VOICES_PER_USER, 5)
  assert.equal(VOICE_WAVE_BARS.length, 7)
  assert.deepEqual(CLONE_NAME_SUGGESTIONS, ['我的主播音', '日常口播', '产品讲解'])
  assert.ok(VOICE_PREVIEW_TEXT.length > 5)
  assert.ok(TTS_DEMO_TEXT.includes('运营分享'))
  assert.ok(ADVANCED_DEMO_TEXT.split('\n\n').length >= 2)

  assert.equal(PLATFORM_VOICES.length, 4)
  assert.deepEqual(PLATFORM_VOICES.map((item) => item.label), ['龙安灵心（女声）', '龙安欢', '龙安陆风（男声）', '龙安灵犀'])
  assert.ok(PLATFORM_VOICES.every((item) => item.kind === 'platform' && item.ready && item.tag.length > 0))
  assert.equal(INITIAL_CLONE_VOICES.length, 2)
  assert.deepEqual(INITIAL_CLONE_VOICES.map((item) => item.status), ['ready', 'deploying'])
  assert.equal(INITIAL_CLONE_VOICES[1]!.ready, false)
  for (const voice of [...PLATFORM_VOICES, ...INITIAL_CLONE_VOICES]) {
    assert.ok(voice.id && voice.label && voice.tag)
    assert.ok(CLONE_STATUS_META[voice.status].label.length > 0)
    assert.ok(CLONE_STATUS_META[voice.status].detail.length > 0)
  }
  assert.deepEqual(Object.keys(HISTORY_STATUS_LABELS), ['succeeded', 'failed', 'cancelled'])
  for (const value of Object.values(HISTORY_STATUS_LABELS)) assert.ok(value.length > 0)
})

test('初始状态确定且每次独立：默认音色 / 示例文稿 / 参数 / 四条历史', () => {
  const first = createInitialVoiceState()
  const second = createInitialVoiceState()
  assert.equal(first.view, 'work')
  assert.equal(first.dubMode, 'direct')
  assert.equal(first.selectedVoiceId, DEMO_VOICE_ID)
  assert.equal(first.text, TTS_DEMO_TEXT)
  assert.equal(first.advancedText, ADVANCED_DEMO_TEXT)
  assert.equal(first.tone, DEFAULT_TONE)
  assert.deepEqual(first.params, { rate: 1, volume: 50, pitch: 1, instruction: '' })
  assert.equal(first.skipConfirm, false)
  assert.equal(first.voices.length, 6)
  assert.equal(first.history.length, 4)
  assert.equal(isVoiceSelectable(first.voices, first.selectedVoiceId), true)

  // 返回独立对象：修改第一份不会污染第二份或模块常量
  first.text = '本地修改'
  first.params.rate = 1.5
  first.voices[0]!.label = '本地改名'
  first.history[0]!.title = '本地历史'
  assert.equal(second.text, TTS_DEMO_TEXT)
  assert.equal(second.params.rate, 1)
  assert.equal(second.voices[0]!.label, INITIAL_CLONE_VOICES[0]!.label)
  assert.equal(second.history[0]!.title, '内容创作口播 · 示例')
  assert.equal(createInitialVoiceState().text, TTS_DEMO_TEXT)
  assert.equal(createInitialVoices()[0]!.label, '我的主播音')
  assert.equal(createInitialHistory()[0]!.title, '内容创作口播 · 示例')
})

/* ------------------------------------------------------------------ */
/* 2. 语气与音色选择                                                   */
/* ------------------------------------------------------------------ */

test('语气预设：七个可见选项、指令映射、自定义与省略标签', () => {
  assert.deepEqual(TONE_PRESETS.map((item) => item.label), ['自然', '热情', '沉稳', '亲切', '开心轻松', '新闻播报', '自定义'])
  assert.equal(TONE_PRESET_CUSTOM, '自定义')
  assert.equal(toneInstruction('自然'), '')
  assert.equal(toneInstruction('热情'), '热情洋溢，语调明快，富有亲和力与感染力')
  assert.equal(toneInstruction('沉稳'), '沉稳从容，语速稍慢，重点突出，信任感强')
  assert.equal(toneInstruction('亲切'), '亲切温暖，像朋友近距离交谈，语调柔和上扬')
  assert.equal(toneInstruction('开心轻松'), '用开心、轻松的语气，语速稍快')
  assert.equal(toneInstruction('新闻播报'), '吐字清晰精准，字正腔圆，严肃专业')
  assert.equal(toneInstruction('自定义'), '')
  assert.equal(VOICE_INSTRUCTION_PRESETS.length, 6)
  assert.deepEqual(VOICE_INSTRUCTION_PRESETS.map((item) => item.label), ['默认', '开心轻松', '严肃正式', '温柔舒缓', '热情感染', '新闻播报'])
  assert.equal(VOICE_INSTRUCTION_PRESETS[0]!.value, '')

  assert.equal(instructionPillLabel(''), '默认')
  assert.equal(instructionPillLabel('   '), '默认')
  assert.equal(instructionPillLabel('用开心、轻松的语气'), '开心轻松')
  assert.equal(instructionPillLabel('用严肃、正式的语气'), '严肃正式')
  assert.equal(instructionPillLabel('吐字清晰精准，字正腔圆，适合新闻播报'), '新闻播报')
  assert.equal(instructionPillLabel('短自定义'), '短自定义')
  assert.equal(instructionPillLabel('这是一个超过八个字的自定义语气'), '这是一个超过八…')
  assert.equal(instructionPillLabel('abcdefghijk'), 'abcdefg…')
})

test('音色列表：仅可用音色可选，平台音色 + 已就绪克隆共五个可选；标签与计数', () => {
  const voices = createInitialVoices()
  assert.equal(isVoiceSelectable(voices, 'longanlingxin'), true)
  assert.equal(isVoiceSelectable(voices, 'clone-host'), true)
  assert.equal(isVoiceSelectable(voices, 'clone-daily'), false)
  assert.equal(isVoiceSelectable(voices, 'not-exist'), false)
  assert.deepEqual(selectableVoices(voices).map((item) => item.id), [
    'clone-host',
    'longanlingxin',
    'longanhuan_v3.6',
    'longanlufeng',
    'longanlingxi',
  ])
  assert.equal(findVoiceLabel(voices, 'longanlufeng'), '龙安陆风（男声）')
  assert.equal(findVoiceLabel(voices, 'not-exist'), '')
  assert.equal(cloneVoiceCount(voices), 2)
  assert.equal(cloneStatusLabel(voices[0]!), '可用')
  assert.equal(cloneStatusLabel(voices[1]!), '审核中')
  assert.equal(voices[1]!.createdAt, '昨天 16:12')
  assert.equal(voices[0]!.kind, 'clone')
  assert.equal(voices[2]!.kind, 'platform')
})

test('参数边界：范围百分比与钳制、步长常量', () => {
  assert.equal(rangePercent(50, 0, 100), 50)
  assert.equal(rangePercent(0, 0, 100), 0)
  assert.equal(rangePercent(100, 0, 100), 100)
  assert.equal(rangePercent(180, 0, 100), 100)
  assert.equal(rangePercent(-20, 0, 100), 0)
  assert.equal(rangePercent(5, 5, 5), 0)
  assert.equal(rangePercent(Number.NaN, 0, 100), 0)
  assert.ok(TTS_RATE.min < TTS_RATE.default && TTS_RATE.default < TTS_RATE.max)
  assert.ok(TTS_PITCH.min < TTS_PITCH.default && TTS_PITCH.default < TTS_PITCH.max)
  assert.ok(TTS_VOLUME.min < TTS_VOLUME.default && TTS_VOLUME.default <= TTS_VOLUME.max)
})

/* ------------------------------------------------------------------ */
/* 3. 文稿工具与时长                                                   */
/* ------------------------------------------------------------------ */

test('文稿清理：Markdown 标题 / 粗斜体 / 引用 / 列表 / 链接 / 分隔线转为纯文本', () => {
  assert.equal(sanitizeManuscript('## 标题\n**加粗** 和 *斜体*'), '标题\n加粗 和 斜体')
  assert.equal(sanitizeManuscript('> 引用\n- 第一项\n1. 第二项'), '引用\n第一项\n第二项')
  assert.equal(sanitizeManuscript('[官网](example) 与 ![示意图](x)'), '官网 与 示意图')
  assert.equal(sanitizeManuscript('---\n内容\n---'), '内容')
  assert.equal(sanitizeManuscript('  \n\t\n  '), '')
  assert.equal(sanitizeManuscript('**__~~``'), '')
  assert.equal(sanitizeManuscript('`行内代码` 与 ~~删除~~'), '行内代码 与 删除')
  // HTML 片段按纯文本保留，不解析、不执行
  assert.equal(sanitizeManuscript('<b>粗体</b> 和 <img src=x onerror=alert(1)>'), '<b>粗体</b> 和 <img src=x onerror=alert(1)>')
  assert.equal(sanitizeManuscript('第一行\n\n\n\n第二行'), '第一行\n\n第二行')
})

test('文稿工具：自动缩进 / 去除空行 / 字数与时长标签', () => {
  assert.equal(indentManuscript('第一行\n\n  第二行'), '　　第一行\n\n　　第二行')
  assert.equal(indentManuscript('\u3000\u3000已经缩进'), '　　已经缩进')
  assert.equal(removeBlankLines('第一行\n\n  \n第二行\r\n第三行\n'), '第一行\n第二行\n第三行')
  assert.equal(removeBlankLines('   '), '')
  assert.equal(formatMmSs(0), '0:00')
  assert.equal(formatMmSs(7), '0:07')
  assert.equal(formatMmSs(65), '1:05')
  assert.equal(formatMmSs(125.9), '2:05')
  assert.equal(formatMmSs(-3), '0:00')
  assert.equal(estimateSpeechSeconds(0, 1), 0)
  assert.equal(estimateSpeechSeconds(-5, 1), 0)
  assert.equal(estimateSpeechSeconds(22, 1), 5)
  assert.equal(estimateSpeechSeconds(45, 1), 10)
  assert.equal(estimateSpeechSeconds(45, 1.5), 7)
  assert.equal(estimateSpeechSeconds(45, 0), 10)
  assert.equal(manuscriptCountLabel('abc', 100, 1), '3 / 100 字 · 约 0:01')
  assert.equal(manuscriptCountLabel(TTS_DEMO_TEXT, TTS_INPUT_MAX, 1), `${TTS_DEMO_TEXT.length} / 10000 字 · 约 ${formatMmSs(estimateSpeechSeconds(TTS_DEMO_TEXT.length, 1))}`)
})

/* ------------------------------------------------------------------ */
/* 4. 高阶配音：拆段与步骤                                             */
/* ------------------------------------------------------------------ */

test('高阶拆段：优先按空行，其次按句，长段合并为三段；空文稿返回空数组', () => {
  assert.deepEqual(splitAdvancedParagraphs(''), [])
  assert.deepEqual(splitAdvancedParagraphs('  \n\n  '), [])
  assert.deepEqual(splitAdvancedParagraphs('第一段。\n\n第二段。\n\n第三段。'), ['第一段。', '第二段。', '第三段。'])
  assert.deepEqual(splitAdvancedParagraphs('第一句。第二句！第三句？'), ['第一句。', '第二句！', '第三句？'])
  assert.deepEqual(splitAdvancedParagraphs('一。二。三。四。'), ['一。二。', '三。四。'])
  assert.deepEqual(splitAdvancedParagraphs('没有标点的一整段文字'), ['没有标点的一整段文字'])
  // Markdown 符号先被清理
  assert.deepEqual(splitAdvancedParagraphs('**第一段**\n\n第二段'), ['第一段', '第二段'])

  const plan = buildAdvancedPlan('第一段。\n\n第二段。\n\n第三段。', 'demo')
  assert.equal(plan.length, 3)
  assert.deepEqual(plan.map((item) => item.id), ['demo-1', 'demo-2', 'demo-3'])
  assert.deepEqual(plan.map((item) => item.title), ['段落 1', '段落 2', '段落 3'])
  assert.deepEqual(plan.map((item) => item.text), ['第一段。', '第二段。', '第三段。'])
  assert.ok(plan.every((item) => item.instruction.length > 0 && item.estimatedSeconds >= 2))
  assert.ok(plan[0]!.instruction.includes('自然开场'))
  assert.ok(plan[1]!.instruction.includes('重点突出'))
  assert.equal(planDuration(plan), plan.reduce((total, item) => total + item.estimatedSeconds, 0))
  assert.equal(planDuration([]), 0)
  assert.equal(isInstructionOverLimit('a'.repeat(100)), false)
  assert.equal(isInstructionOverLimit('a'.repeat(101)), true)
})

test('高阶步骤：六步标签与各阶段的 done / active / waiting 分布', () => {
  assert.deepEqual(advancedStepStates('input').map((item) => item.state), Array(6).fill('waiting'))
  assert.deepEqual(advancedStepStates('planning').map((item) => item.state), ['done', 'active', 'waiting', 'waiting', 'waiting', 'waiting'])
  assert.deepEqual(advancedStepStates('confirm').map((item) => item.state), ['done', 'done', 'active', 'waiting', 'waiting', 'waiting'])
  assert.deepEqual(advancedStepStates('synthesizing').map((item) => item.state), ['done', 'done', 'done', 'active', 'waiting', 'waiting'])
  assert.deepEqual(advancedStepStates('done').map((item) => item.state), Array(6).fill('done'))
  for (const phase of ['input', 'planning', 'confirm', 'synthesizing', 'done'] as const) {
    assert.deepEqual(advancedStepStates(phase).map((item) => item.label), [...ADVANCED_STEPS])
  }
  assert.equal(advancedHeaderFor('planning').title, 'AI 拆段预览')
  assert.equal(advancedHeaderFor('confirm').title, '检查分段')
  assert.equal(advancedHeaderFor('synthesizing').title, '合成进度')
  assert.equal(advancedHeaderFor('done').title, '分段试听')
  assert.ok(advancedHeaderFor('confirm').sub.includes('播读风格说明'))
})

/* ------------------------------------------------------------------ */
/* 5. 历史条目与映射                                                   */
/* ------------------------------------------------------------------ */

test('初始历史：四条虚构记录，含初级 / 高级、成功 / 失败与元信息', () => {
  const history = createInitialHistory()
  assert.equal(history.length, 4)
  assert.deepEqual(new Set(history.map((item) => item.id)).size, 4)
  assert.equal(history.filter((item) => item.kind === 'advanced').length, 1)
  assert.equal(history.filter((item) => item.kind === 'direct').length, 3)
  assert.equal(history.filter((item) => item.status === 'succeeded').length, 3)
  assert.equal(history.filter((item) => item.status === 'failed').length, 1)
  assert.ok(history.find((item) => item.status === 'failed')!.error!.includes('未调用真实服务'))
  for (const item of history) {
    assert.ok(item.title && item.text && item.voiceLabel && item.createdAt)
    assert.ok(item.rate >= TTS_RATE.min && item.rate <= TTS_RATE.max)
    assert.ok(item.pitch >= TTS_PITCH.min && item.pitch <= TTS_PITCH.max)
    assert.ok(item.volume >= TTS_VOLUME.min && item.volume <= TTS_VOLUME.max)
    assert.ok(item.durationSeconds >= 0)
  }
  assert.equal(historyKindLabel('direct'), '初级配音')
  assert.equal(historyKindLabel('advanced'), '高级配音')
  assert.equal(historyStatusLabel('succeeded'), '已完成')
  assert.equal(historyStatusLabel('failed'), '失败')
  assert.equal(historyStatusLabel('cancelled'), '已取消')

  const directMeta = historyMetaLine(history[0]!)
  assert.ok(directMeta.includes('龙安灵心（女声）'))
  assert.ok(directMeta.includes('语速 1.0×'))
  assert.ok(directMeta.includes('音量 50'))
  assert.ok(directMeta.includes('音调 1.0×'))
  assert.ok(directMeta.includes('0:07'))
  assert.ok(directMeta.includes('已完成'))
  const failedMeta = historyMetaLine(history[2]!)
  assert.ok(failedMeta.includes('语气 亲切'))
  assert.ok(failedMeta.includes('语速 1.1×'))
  assert.ok(failedMeta.includes('失败'))
  const advancedMeta = historyMetaLine(history[1]!)
  assert.ok(advancedMeta.includes('3 段'))
  assert.ok(advancedMeta.includes('0:21'))
  assert.equal(historyMetaLine({ ...history[0]!, volume: 0 }).includes('静音'), true)
})

test('由当前设置构造历史条目：纯函数、不改输入、标题截断与段数/时长汇总', () => {
  const params = { rate: 1.2, volume: 60, pitch: 0.9, instruction: '用开心、轻松的语气' }
  const direct = buildDirectHistoryItem({
    id: 'local-1',
    text: '这是一段用于检查历史标题截断的示例文稿',
    voiceId: 'longanlingxin',
    voiceLabel: '龙安灵心（女声）',
    tone: '开心轻松',
    params,
  })
  assert.equal(direct.id, 'local-1')
  assert.equal(direct.kind, 'direct')
  assert.equal(direct.status, 'succeeded')
  assert.equal(direct.createdAt, '刚刚')
  assert.equal(direct.title, '这是一段用于检查历史标题截断…')
  assert.equal(direct.text, '这是一段用于检查历史标题截断的示例文稿')
  assert.equal(direct.instruction, params.instruction)
  assert.equal(direct.durationSeconds, estimateSpeechSeconds(direct.text.length, 1.2))
  assert.equal(direct.tone, '开心轻松')
  assert.equal(params.rate, 1.2)
  assert.notEqual(direct.voiceLabel, '')
  const short = buildDirectHistoryItem({
    id: 'local-2',
    text: '   ',
    voiceId: 'longanlingxin',
    voiceLabel: '龙安灵心（女声）',
    tone: '自然',
    params: { rate: 1, volume: 50, pitch: 1, instruction: '' },
  })
  assert.equal(short.title, '未命名示例配音')

  const plan = buildAdvancedPlan('第一段。\n\n第二段。\n\n第三段。', 'p')
  const advanced = buildAdvancedHistoryItem({
    id: 'local-3',
    text: '第一段。第二段。第三段。',
    voiceId: 'longanlufeng',
    voiceLabel: '龙安陆风（男声）',
    params,
    segments: plan,
  })
  assert.equal(advanced.kind, 'advanced')
  assert.equal(advanced.segments, 3)
  assert.equal(advanced.durationSeconds, planDuration(plan))
  assert.equal(advanced.tone, '自然')
  assert.equal(advanced.voiceId, 'longanlufeng')
  assert.equal(advanced.status, 'succeeded')
})

/* ------------------------------------------------------------------ */
/* 6. 组件内容、导入边界与安全约束                                     */
/* ------------------------------------------------------------------ */

test('组件源码覆盖原版主要控件与状态：页签 / 音色 / 文稿 / 试听 / 历史 / 音色管理 / 克隆 / 高阶流程', () => {
  const page = readSource(`${FEATURE_DIR}/VoiceReferencePage.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const all = `${page}\n${model}`
  const requiredInPage = [
    'export default function VoiceReferencePage',
    'VoiceReferencePageProps',
    'onNotice',
    "import './voice-reference.css'",
    '配音工坊',
    '创作',
    '历史',
    '音色管理',
    '初级配音',
    '高级配音',
    '音色选择',
    '全局音色',
    '音色列表',
    '试听',
    '克隆',
    '声音克隆',
    '高级设置',
    '语气底色',
    '语速',
    '音量',
    '音调',
    '自定义语气描述',
    '开始配音',
    '开始拆段',
    '处理中…',
    '拆段后自动合成',
    '文稿工具',
    '填入示例',
    '上传文稿',
    '自动缩进',
    '去除空行',
    '清理 # / Markdown 符号',
    '撤销上一步',
    '清空文稿',
    '恢复示例文稿',
    '配音文稿',
    '生成历史',
    '卡片',
    '列表',
    '下载',
    '复制地址',
    '删除',
    '我的音色',
    '刷新',
    '重命名',
    '去克隆声音',
    '创建音色',
    '下一步：命名并创建',
    '上一步',
    '音色名称',
    '最近结果',
    '高阶配音流程',
    '高阶配音说明',
    '修改文案',
    '重新拆段',
    '再做一条',
    '下载成片 WAV',
    '播读风格说明',
    '排队中',
    '合成中…',
    '检查分段',
    '合成进度',
    '分段试听',
    'AI 拆段预览',
    'aria-label="配音文稿"',
    'aria-label="语气底色预设"',
    'aria-label="自定义语气描述"',
    'aria-label="音色列表"',
    'aria-label="配音方式"',
    'aria-label="关闭提示"',
    'role="radiogroup"',
    'role="dialog"',
    'aria-modal="true"',
    'aria-live="polite"',
    'aria-expanded={!settingsCollapsed}',
    'aria-checked={selected}',
    'aria-pressed={historyLayout === option.id}',
  ]
  for (const text of requiredInPage) {
    assert.ok(all.includes(text), `配音组件缺少预期内容：${text}`)
  }
  assert.ok(page.includes('sanitizeManuscript(text)'))
  assert.ok(page.includes('selectableVoices(voices)'))
  assert.ok(page.includes('TONE_PRESETS.map'))
  assert.ok(page.includes('VOICE_DUB_MODES.map'))
  assert.ok(page.includes('steps.map'))
  assert.ok(page.includes('history.map'))
  assert.ok(page.includes('ownVoices.map'))
  assert.ok(page.includes('lastResult'))
  assert.ok(page.includes('history.length === 0'))
  assert.ok(page.includes('ownVoices.length === 0'))
  assert.ok(page.includes('advancedPlan.some((segment) => !segment.text.trim())'))
  assert.ok(page.includes('advancedPhase === \'done\''))
  assert.ok(page.includes('data-kind={voice.kind}'))
  assert.ok(page.includes('data-modal={target.kind}'))
})

test('交互与反馈：全部业务动作只改页内状态并给出提示；无异步真实调用', () => {
  const page = readSource(`${FEATURE_DIR}/VoiceReferencePage.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const cleaned = stripComments(page)
  assert.ok(cleaned.includes('const notify ='))
  assert.ok(cleaned.includes('setNotice({ text: nextText, tone: toneValue })'))
  assert.ok(cleaned.includes('onNotice?.(nextText)'))
  assert.ok(cleaned.includes('setNotice(null)'), '提示条可关闭')
  assert.ok(cleaned.includes('{notice.text}'), '提示以纯文本渲染')
  assert.ok((cleaned.match(/\bnotify\(/g) ?? []).length >= 25, '每个交互应有明确反馈')
  assert.ok((cleaned.match(/onClick=\{/g) ?? []).length >= 40, '控件均应可点击')
  assert.ok((cleaned.match(/onChange=\{/g) ?? []).length >= 10, '编辑区为受控输入')
  assert.ok(cleaned.includes('window.setTimeout('), '模拟流程使用本地计时器')
  assert.ok(cleaned.includes('window.clearTimeout('), '组件卸载时清理计时器')
  assert.ok(cleaned.includes('timersRef'), '计时器统一登记与释放')
  assert.ok(cleaned.includes('directRunRef'), '旧直配结果不串到新任务')
  assert.ok(cleaned.includes('advancedRunRef'), '旧高阶流程不串到新文稿')
  assert.ok(cleaned.includes('useEffect('), '支持卸载清理与 Escape 关闭弹窗')
  assert.ok(cleaned.includes("event.key === 'Escape'"))
  assert.ok(cleaned.includes('useState<VoiceOption[]>(() => createInitialVoices())'))
  assert.ok(cleaned.includes('useState<VoiceHistoryItem[]>(() => createInitialHistory())'))
  assert.ok(cleaned.includes('setHistory((previous) => [item, ...previous])'), '模拟生成写入页内历史')
  assert.ok(cleaned.includes('setHistory((previous) => previous.filter('), '历史可本地删除')
  assert.ok(cleaned.includes('setVoices((previous) => previous.filter('), '音色可本地删除')
  assert.ok(cleaned.includes('setVoices((previous) => [...previous, nextVoice])'), '克隆只写入页内音色列表')
  assert.equal(/\basync\b|\bawait\b/.test(`${cleaned}\n${stripComments(model)}`), false, '不应使用异步/真实调用')
  assert.equal(/\bnew\s+Audio\b|\bAudioContext\b|\bHTMLAudioElement\b|\.play\s*\(/.test(cleaned), false)
  assert.ok(page.includes('setPreviewVoiceId(targetId)'))
  assert.ok(page.includes('setDirectBusy(true)'))
  assert.ok(page.includes('setDirectBusy(false)'))
  assert.ok(page.includes('setAdvancedPhase(\'planning\')'))
  assert.ok(page.includes('setAdvancedPhase(\'confirm\')'))
  assert.ok(page.includes('setAdvancedPhase(\'done\')'))
  assert.ok(cleaned.includes("setModal({ kind: 'clone' })"))
  assert.ok(cleaned.includes("setModal({ kind: 'rename', voiceId: voice.id })"))
  assert.ok(cleaned.includes("setModal({ kind: 'delete', voiceId: voice.id })"))
})

test('安全渲染：无 HTML 注入、无网络/存储/下载/真实音频或外部资源', () => {
  const files = readdirSync(join(ROOT, FEATURE_DIR)).filter((name) => /\.(?:tsx?|css)$/.test(name))
  assert.deepEqual(files.sort(), ['VoiceReferencePage.tsx', 'model.ts', 'voice-reference.css'])
  const raw = files.map((name) => readSource(`${FEATURE_DIR}/${name}`)).join('\n')
  const page = readSource(`${FEATURE_DIR}/VoiceReferencePage.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const css = readSource(`${FEATURE_DIR}/voice-reference.css`)
  const cleaned = `${stripComments(page)}\n${stripComments(model)}`

  for (const token of ['dangerouslySetInnerHTML', 'innerHTML', 'outerHTML', 'document.write', 'insertAdjacentHTML', 'eval(', 'new Function', 'javascript:', 'srcdoc']) {
    assert.equal(raw.includes(token), false, `源码不应出现 ${token}`)
  }
  // 不出现外部 URL 字面量（测试自身也不应依赖外网地址）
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
    ['Audio element / player', /<audio[\s>]/i],
    ['new Audio', /\bnew\s+Audio\b/],
    ['AudioContext', /\bAudioContext\b/],
    ['HTMLAudioElement', /\bHTMLAudioElement\b/],
    ['media play()', /\.play\s*\(/],
    ['MediaRecorder', /\bMediaRecorder\b/],
    ['old service import', /from ['"][^'"]*(?:\/services\/|\/api\/|\/auth\/|\/agent\/|@\/features\/home)/],
    ['DSH / model SDK', /@deepseek-ai\/|dsh-sdk|runPrompt/i],
    ['network import', /from ['"][^'"]*(?:axios|ws|socket\.io|node-fetch)/],
    ['timer global setInterval', /setInterval\s*\(/],
    ['Date.now random id', /Math\.random|Date\.now/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(cleaned), false, `配音组件 / model 不应出现 ${name}`)
  }
  // CSS 不加载外部资源、不覆盖全局壳层
  assert.equal(/@import|url\s*\(|https?:\/\//i.test(stripComments(css)), false)
  assert.equal(css.includes('!important'), false)

  // 模型层保持纯净：不依赖 React / DOM / 定时器 / 网络
  assert.deepEqual(importsOf(model), [])
  assert.equal(/\b(?:window|document|React|setTimeout|setInterval|fetch|Audio)\b/.test(stripComments(model)), false)

  // 受控输入与纯文本渲染
  for (const field of ['activeText', 'params.instruction', 'cloneName', 'renameInput', 'segment.text', 'segment.instruction']) {
    assert.ok(page.includes(field), `页面应绑定字段 ${field}`)
  }
  assert.ok(page.includes('value={activeText}'))
  assert.ok(page.includes('value={segment.text}'))
  assert.ok(page.includes('value={cloneName}'))
  assert.ok(page.includes('value={renameInput}'))
  assert.ok(page.includes('checked={skipConfirm}'))
  assert.ok(page.includes('checked={cloneAuthorized}'))
  assert.equal(/<img[\s>]/i.test(page), false, '页面不渲染真实或外部图片')
})

test('导入边界与 scoped CSS：仅 React / 图标 / 自身 model 与 CSS；所有选择器以 .vr-page 开头', () => {
  const pageSource = readSource(`${FEATURE_DIR}/VoiceReferencePage.tsx`)
  const modelSource = readSource(`${FEATURE_DIR}/model.ts`)
  assert.deepEqual(importsOf(pageSource).sort(), ['./model.ts', './voice-reference.css', 'lucide-react', 'react'].sort())
  assert.deepEqual(importsOf(modelSource), [])
  for (const spec of importsOf(pageSource)) {
    if (spec.startsWith('.')) assert.match(spec, /\.(?:ts|tsx|css)$/, `相对导入应显式带扩展名：${spec}`)
  }
  for (const source of [pageSource, modelSource]) {
    assert.equal(/@no996|react-i18next|react-router|@\/i18n|@\/services|@\/api|@\/auth|@\/agent/.test(stripComments(source)), false)
  }

  const css = stripComments(readSource(`${FEATURE_DIR}/voice-reference.css`))
  let scoped = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  scoped = scoped.replace(/@media[^{]*\{/g, '')
  const selectors: string[] = []
  for (const match of scoped.matchAll(/([^{}]+)\{/g)) {
    for (const part of match[1]!.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  assert.ok(selectors.length > 110, `应解析到足够的 scoped 规则（实际 ${selectors.length}）`)
  const scopedResets = new Set(['.vr-page *', '.vr-page *::before', '.vr-page *::after'])
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.vr-page'), `voice-reference.css 选择器必须以 .vr-page 开头，发现：${selector}`)
    if (scopedResets.has(selector)) continue
    assert.equal(
      /(?:^|[,\s>+~])(?:body|html|:root|\*)(?:$|[\s,.:#[\s>+~])/.test(selector.replace(/\.vr-page\s*/, '')),
      false,
      `不应夹带全局选择器：${selector}`,
    )
  }
  // 唯一允许的 fixed 定位是弹窗遮罩，且仍位于页面根节点内
  assert.equal([...css.matchAll(/position:\s*fixed/g)].length, 1)
  assert.ok(css.includes('.vr-page .vr-modal-backdrop {'))
  assert.ok(css.includes('position: fixed;'))
  for (const marker of [
    'var(--card)',
    'var(--border)',
    'var(--foreground)',
    'var(--primary)',
    'var(--muted-foreground)',
    'var(--primary-foreground)',
    'color-mix(',
    '@media (max-width: 1040px)',
    '@media (max-width: 720px)',
    '@media (prefers-reduced-motion: reduce)',
    '@keyframes vr-spin',
    '@keyframes vr-wave',
    '-webkit-line-clamp',
  ]) {
    assert.ok(css.includes(marker), `voice-reference.css 缺少预期样式：${marker}`)
  }
})
