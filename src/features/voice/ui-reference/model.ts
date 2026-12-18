/**
 * U12 配音工坊 UI 参考 · 纯数据与纯函数。
 *
 * 全部为本地虚构样例，只服务于 `VoiceReferencePage.tsx` 与 Node 测试：
 * 不导入旧页面、旧 API、旧任务/存储模块，不发起请求，不调用真实语音合成，
 * 不创建音频对象，不写持久存储，也不下载任何文件。
 */

export type VoiceView = 'work' | 'history' | 'voices'
export type VoiceDubMode = 'direct' | 'advanced'
export type VoiceKind = 'clone' | 'platform'
export type VoiceReadyState = 'ready' | 'deploying' | 'failed'
export type VoiceHistoryStatus = 'succeeded' | 'failed' | 'cancelled'
export type VoiceTonePreset = '自然' | '热情' | '沉稳' | '亲切' | '开心轻松' | '新闻播报' | '自定义'
export type AdvancedPhase = 'input' | 'planning' | 'confirm' | 'synthesizing' | 'done'
export type VoiceLayout = 'cards' | 'list'

export type VoiceOption = {
  id: string
  label: string
  tag: string
  kind: VoiceKind
  ready: boolean
  status: VoiceReadyState
  createdAt?: string
}

export type VoiceParams = {
  rate: number
  volume: number
  pitch: number
  instruction: string
}

export type VoiceTone = {
  label: VoiceTonePreset
  instruction: string
}

export type VoiceHistoryItem = {
  id: string
  kind: 'direct' | 'advanced'
  title: string
  text: string
  voiceId: string
  voiceLabel: string
  tone: VoiceTonePreset
  instruction: string
  rate: number
  volume: number
  pitch: number
  durationSeconds: number
  segments?: number
  status: VoiceHistoryStatus
  createdAt: string
  error?: string
}

export type AdvancedSegment = {
  id: string
  title: string
  text: string
  instruction: string
  estimatedSeconds: number
}

export type VoiceReferenceState = {
  view: VoiceView
  dubMode: VoiceDubMode
  selectedVoiceId: string
  text: string
  advancedText: string
  tone: VoiceTonePreset
  params: VoiceParams
  skipConfirm: boolean
  voices: VoiceOption[]
  history: VoiceHistoryItem[]
}

/* ------------------------------------------------------------------ */
/* 原版可见常量（只取页面实际使用的选项）                               */
/* ------------------------------------------------------------------ */

export const TTS_RATE = { min: 0.5, max: 2, step: 0.1, default: 1 } as const
export const TTS_VOLUME = { min: 0, max: 100, step: 1, default: 50 } as const
export const TTS_PITCH = { min: 0.5, max: 2, step: 0.1, default: 1 } as const
export const TTS_INPUT_MAX = 10000
export const VOICE_ADVANCED_DOC_MAX = 20000
export const TTS_INSTRUCTION_MAX_LEN = 100
export const MAX_VOICES_PER_USER = 5
export const DEMO_VOICE_ID = 'longanlingxin'
export const TONE_PRESET_CUSTOM: VoiceTonePreset = '自定义'
export const DEFAULT_TONE: VoiceTonePreset = '自然'
export const VOICE_LAYOUT_OPTIONS: Array<{ id: VoiceLayout; label: string }> = [
  { id: 'cards', label: '卡片' },
  { id: 'list', label: '列表' },
]
export const VOICE_VIEW_TABS: Array<{ id: VoiceView; label: string }> = [
  { id: 'work', label: '创作' },
  { id: 'history', label: '历史' },
  { id: 'voices', label: '音色管理' },
]
export const VOICE_DUB_MODES: Array<{ id: VoiceDubMode; label: string }> = [
  { id: 'direct', label: '初级配音' },
  { id: 'advanced', label: '高级配音' },
]
export const VOICE_WAVE_BARS = [40, 80, 55, 100, 60, 35, 70] as const
export const CLONE_NAME_SUGGESTIONS = ['我的主播音', '日常口播', '产品讲解'] as const
export const CLONE_SAMPLE_LABEL = '示例样本 · 已选 12 秒朗读片段'
export const VOICE_FIXTURE_NOTE = '本地虚构样例 · 仅 UI 预览'
export const ADVANCED_STEPS = ['整理文稿', 'AI 拆段', '校验方案', '逐段配音', '拼接成片', '完成'] as const

export const TTS_DEMO_TEXT =
  '嗨，欢迎来到今天的运营分享。接下来我会用更好懂、更有画面感的方式，把一个实用方法讲清楚，咱们现在就开始吧。'

export const VOICE_PREVIEW_TEXT = '你好，这是当前音色的试听效果。'

export const ADVANCED_DEMO_TEXT = [
  '大家好，欢迎来到今天的内容分享。今天想用两分钟，介绍一个用 AI 先出内容初稿的做法。',
  '它把个人经历、产品资料和过往作品放进本地资料库，先写出一版初稿，再由本人核对事实、调整措辞。',
  '如果你也想让 AI 先写出一版像自己的初稿，不妨从今天的一条朋友圈开始。',
].join('\n\n')

export const TONE_PRESETS: VoiceTone[] = [
  { label: '自然', instruction: '' },
  { label: '热情', instruction: '热情洋溢，语调明快，富有亲和力与感染力' },
  { label: '沉稳', instruction: '沉稳从容，语速稍慢，重点突出，信任感强' },
  { label: '亲切', instruction: '亲切温暖，像朋友近距离交谈，语调柔和上扬' },
  { label: '开心轻松', instruction: '用开心、轻松的语气，语速稍快' },
  { label: '新闻播报', instruction: '吐字清晰精准，字正腔圆，严肃专业' },
  { label: '自定义', instruction: '' },
]

export const VOICE_INSTRUCTION_PRESETS: Array<{ label: string; value: string }> = [
  { label: '默认', value: '' },
  { label: '开心轻松', value: '用开心、轻松的语气' },
  { label: '严肃正式', value: '用严肃、正式的语气' },
  { label: '温柔舒缓', value: '用温柔、舒缓的语气' },
  { label: '热情感染', value: '用热情、有感染力的语气' },
  { label: '新闻播报', value: '吐字清晰精准，字正腔圆，适合新闻播报' },
]

export const CLONE_STATUS_META: Record<VoiceReadyState, { label: string; detail: string }> = {
  ready: { label: '可用', detail: '可用于配音与试听' },
  deploying: { label: '审核中', detail: '平台审核中，通过后即可使用' },
  failed: { label: '未通过', detail: '审核未通过，可删除后重新复刻' },
}

export const PLATFORM_VOICES: ReadonlyArray<VoiceOption> = [
  { id: 'longanlingxin', label: '龙安灵心（女声）', tag: '知识分享', kind: 'platform', ready: true, status: 'ready' },
  { id: 'longanhuan_v3.6', label: '龙安欢', tag: '教程课程', kind: 'platform', ready: true, status: 'ready' },
  { id: 'longanlufeng', label: '龙安陆风（男声）', tag: '商业口播', kind: 'platform', ready: true, status: 'ready' },
  { id: 'longanlingxi', label: '龙安灵犀', tag: '故事讲述', kind: 'platform', ready: true, status: 'ready' },
]

export const INITIAL_CLONE_VOICES: ReadonlyArray<VoiceOption> = [
  { id: 'clone-host', label: '我的主播音', tag: '我的音色', kind: 'clone', ready: true, status: 'ready', createdAt: '今天 09:30' },
  { id: 'clone-daily', label: '日常口播', tag: '我的音色', kind: 'clone', ready: false, status: 'deploying', createdAt: '昨天 16:12' },
]

export const HISTORY_STATUS_LABELS: Record<VoiceHistoryStatus, string> = {
  succeeded: '已完成',
  failed: '失败',
  cancelled: '已取消',
}

const INITIAL_HISTORY: ReadonlyArray<VoiceHistoryItem> = [
  {
    id: 'history-direct-1',
    kind: 'direct',
    title: '内容创作口播 · 示例',
    text: '写朋友圈之前，先把今天的素材交给 AI超级助理，让它先写一版像你的初稿。',
    voiceId: 'longanlingxin',
    voiceLabel: '龙安灵心（女声）',
    tone: '自然',
    instruction: '',
    rate: 1,
    volume: 50,
    pitch: 1,
    durationSeconds: 7,
    status: 'succeeded',
    createdAt: '今天 10:24',
  },
  {
    id: 'history-advanced-1',
    kind: 'advanced',
    title: '新品发布 · 拆段示例',
    text: '大家好，今天聊聊怎么把日常素材交给 AI超级助理。\n\n它参考你的语气写出初稿，你再核对事实、改措辞。',
    voiceId: 'longanlufeng',
    voiceLabel: '龙安陆风（男声）',
    tone: '自然',
    instruction: '',
    rate: 1,
    volume: 50,
    pitch: 1,
    durationSeconds: 21,
    segments: 3,
    status: 'succeeded',
    createdAt: '昨天 18:05',
  },
  {
    id: 'history-direct-2',
    kind: 'direct',
    title: '教程口播 · 失败示例',
    text: '这是一条用于展示失败状态的本地示例文稿。',
    voiceId: 'longanhuan_v3.6',
    voiceLabel: '龙安欢',
    tone: '亲切',
    instruction: '亲切温暖，像朋友近距离交谈，语调柔和上扬',
    rate: 1.1,
    volume: 70,
    pitch: 1,
    durationSeconds: 5,
    status: 'failed',
    createdAt: '昨天 09:10',
    error: '示例：音色暂不可用（未调用真实服务）',
  },
  {
    id: 'history-direct-3',
    kind: 'direct',
    title: '品牌故事 · 示例',
    text: '把一件简单的小事认真做好，时间会替你留下答案。',
    voiceId: 'longanlingxi',
    voiceLabel: '龙安灵犀',
    tone: '沉稳',
    instruction: '沉稳从容，语速稍慢，重点突出，信任感强',
    rate: 0.9,
    volume: 60,
    pitch: 1,
    durationSeconds: 9,
    status: 'succeeded',
    createdAt: '前天 20:40',
  },
]

/* ------------------------------------------------------------------ */
/* 初始状态与复制                                                       */
/* ------------------------------------------------------------------ */

export function createInitialVoices(): VoiceOption[] {
  return [...INITIAL_CLONE_VOICES, ...PLATFORM_VOICES].map((voice) => ({ ...voice }))
}

export function createInitialHistory(): VoiceHistoryItem[] {
  return INITIAL_HISTORY.map((item) => ({ ...item }))
}

export function createInitialVoiceState(): VoiceReferenceState {
  return {
    view: 'work',
    dubMode: 'direct',
    selectedVoiceId: DEMO_VOICE_ID,
    text: TTS_DEMO_TEXT,
    advancedText: ADVANCED_DEMO_TEXT,
    tone: DEFAULT_TONE,
    params: {
      rate: TTS_RATE.default,
      volume: TTS_VOLUME.default,
      pitch: TTS_PITCH.default,
      instruction: '',
    },
    skipConfirm: false,
    voices: createInitialVoices(),
    history: createInitialHistory(),
  }
}

/* ------------------------------------------------------------------ */
/* 音色与语气                                                           */
/* ------------------------------------------------------------------ */

export function isVoiceSelectable(voices: ReadonlyArray<VoiceOption>, voiceId: string): boolean {
  const voice = voices.find((item) => item.id === voiceId)
  return Boolean(voice && voice.ready)
}

export function selectableVoices(voices: ReadonlyArray<VoiceOption>): VoiceOption[] {
  return voices.filter((voice) => voice.kind === 'platform' || voice.ready)
}

export function findVoiceLabel(voices: ReadonlyArray<VoiceOption>, voiceId: string): string {
  return voices.find((voice) => voice.id === voiceId)?.label ?? ''
}

export function cloneVoiceCount(voices: ReadonlyArray<VoiceOption>): number {
  return voices.filter((voice) => voice.kind === 'clone').length
}

export function cloneStatusLabel(voice: VoiceOption): string {
  return CLONE_STATUS_META[voice.status].label
}

export function cloneStatusDetail(voice: VoiceOption): string {
  return CLONE_STATUS_META[voice.status].detail
}

export function toneInstruction(tone: VoiceTonePreset): string {
  return TONE_PRESETS.find((preset) => preset.label === tone)?.instruction ?? ''
}

export function instructionPillLabel(instruction: string): string {
  const trimmed = instruction.trim()
  if (!trimmed) return '默认'
  const preset = VOICE_INSTRUCTION_PRESETS.find((item) => item.value && item.value === trimmed)
  if (preset) return preset.label
  return trimmed.length <= 8 ? trimmed : `${trimmed.slice(0, 7)}…`
}

export function clampParam(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function rangePercent(value: number, min: number, max: number): number {
  if (max <= min) return 0
  return Math.round(clampParam(((value - min) / (max - min)) * 100, 0, 100))
}

/* ------------------------------------------------------------------ */
/* 文稿工具与时长估算                                                   */
/* ------------------------------------------------------------------ */

export function sanitizeManuscript(text: string): string {
  let next = text.replace(/\r\n?/g, '\n')
  next = next.replace(/```[^\n]*\n?/g, '')
  next = next.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
  next = next.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  next = next.replace(/^\s{0,3}#{1,6}\s+/gm, '')
  next = next.replace(/^\s{0,3}>\s?/gm, '')
  next = next.replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
  next = next.replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, '')
  next = next.replace(/[*_~`]/g, '')
  next = next.replace(/&nbsp;/gi, ' ')
  next = next.replace(/[ \t]+$/gm, '').replace(/[ \t]{2,}/g, ' ')
  next = next.replace(/\n{3,}/g, '\n\n')
  return next.trim()
}

export function indentManuscript(text: string): string {
  return text.replace(/^(?=[^\r\n]*\S)[ \t\u3000]*/gm, '　　')
}

export function removeBlankLines(text: string): string {
  return text
    .split(/\r\n|\n|\r/)
    .filter((line) => line.trim())
    .join('\n')
}

export function formatMmSs(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function estimateSpeechSeconds(charCount: number, rate: number): number {
  if (charCount <= 0) return 0
  const safeRate = rate > 0 ? rate : 1
  return Math.max(0, Math.round(charCount / 4.5 / safeRate))
}

export function manuscriptCountLabel(text: string, maxChars: number, rate: number): string {
  return `${text.length} / ${maxChars} 字 · 约 ${formatMmSs(estimateSpeechSeconds(text.length, rate))}`
}

/* ------------------------------------------------------------------ */
/* 高阶配音：拆段、校验与步骤                                           */
/* ------------------------------------------------------------------ */

export const DEFAULT_SEGMENT_INSTRUCTIONS = [
  '自然开场，语气亲切，语速适中',
  '重点突出，关键信息稍微放慢，语气沉稳',
  '收尾干脆，尾音自然落下，整体保持轻松',
] as const

export function splitAdvancedParagraphs(text: string): string[] {
  const cleaned = sanitizeManuscript(text)
  if (!cleaned) return []
  const paragraphs = cleaned
    .split(/\n\s*\n/)
    .map((item) => item.trim())
    .filter(Boolean)
  if (paragraphs.length > 1) return paragraphs
  const sentences =
    cleaned.match(/[^。！？!?\n]+[。！？!?]?/g)?.map((item) => item.trim()).filter(Boolean) ?? [cleaned]
  if (sentences.length <= 3) return sentences
  const chunks: string[] = []
  const perChunk = Math.ceil(sentences.length / 3)
  for (let index = 0; index < sentences.length; index += perChunk) {
    chunks.push(sentences.slice(index, index + perChunk).join(''))
  }
  return chunks
}

export function buildAdvancedPlan(text: string, prefix = 'plan'): AdvancedSegment[] {
  return splitAdvancedParagraphs(text).map((segmentText, index) => ({
    id: `${prefix}-${index + 1}`,
    title: `段落 ${index + 1}`,
    text: segmentText,
    instruction: DEFAULT_SEGMENT_INSTRUCTIONS[index % DEFAULT_SEGMENT_INSTRUCTIONS.length] ?? '',
    estimatedSeconds: Math.max(2, Math.round(segmentText.length / 3.5)),
  }))
}

export function isInstructionOverLimit(instruction: string): boolean {
  return instruction.length > TTS_INSTRUCTION_MAX_LEN
}

export function planDuration(segments: ReadonlyArray<AdvancedSegment>): number {
  return segments.reduce((total, segment) => total + segment.estimatedSeconds, 0)
}

export function advancedStepStates(
  phase: AdvancedPhase,
): Array<{ label: string; state: 'done' | 'active' | 'waiting' }> {
  const activeIndex: Record<AdvancedPhase, number> = {
    input: -1,
    planning: 1,
    confirm: 2,
    synthesizing: 3,
    done: ADVANCED_STEPS.length,
  }
  const active = activeIndex[phase]
  return ADVANCED_STEPS.map((label, index) => ({
    label,
    state: index < active || phase === 'done' ? 'done' : index === active ? 'active' : 'waiting',
  }))
}

export function advancedHeaderFor(phase: AdvancedPhase): { title: string; sub: string } {
  if (phase === 'planning') {
    return { title: 'AI 拆段预览', sub: '正在规划分段，请稍候…' }
  }
  if (phase === 'confirm') {
    return { title: '检查分段', sub: '可调整各段正文与播读风格说明，确认后点击「开始配音」' }
  }
  if (phase === 'synthesizing') {
    return { title: '合成进度', sub: '正在逐段合成，请稍候…' }
  }
  return { title: '分段试听', sub: '示例成片已就绪，仅用于界面状态预览' }
}

/* ------------------------------------------------------------------ */
/* 历史记录                                                             */
/* ------------------------------------------------------------------ */

export function historyKindLabel(kind: VoiceHistoryItem['kind']): string {
  return kind === 'advanced' ? '高级配音' : '初级配音'
}

export function historyStatusLabel(status: VoiceHistoryStatus): string {
  return HISTORY_STATUS_LABELS[status]
}

export function historyMetaLine(item: VoiceHistoryItem): string {
  const common = [item.voiceLabel, formatMmSs(item.durationSeconds), historyStatusLabel(item.status)]
  if (item.kind === 'advanced') {
    return [item.voiceLabel, `${item.segments ?? 0} 段`, formatMmSs(item.durationSeconds), historyStatusLabel(item.status)]
      .filter(Boolean)
      .join(' · ')
  }
  return [
    item.voiceLabel,
    item.instruction.trim() ? `语气 ${instructionPillLabel(item.instruction)}` : null,
    `语速 ${item.rate.toFixed(1)}×`,
    item.volume === 0 ? '静音' : `音量 ${item.volume}`,
    `音调 ${item.pitch.toFixed(1)}×`,
    formatMmSs(item.durationSeconds),
    historyStatusLabel(item.status),
  ]
    .filter(Boolean)
    .join(' · ') || common.join(' · ')
}

export function buildDirectHistoryItem(input: {
  id: string
  text: string
  voiceId: string
  voiceLabel: string
  tone: VoiceTonePreset
  params: VoiceParams
  createdAt?: string
}): VoiceHistoryItem {
  const flat = input.text.replace(/\s+/g, ' ').trim()
  return {
    id: input.id,
    kind: 'direct',
    title: flat.length > 14 ? `${flat.slice(0, 14)}…` : flat || '未命名示例配音',
    text: input.text,
    voiceId: input.voiceId,
    voiceLabel: input.voiceLabel,
    tone: input.tone,
    instruction: input.params.instruction,
    rate: input.params.rate,
    volume: input.params.volume,
    pitch: input.params.pitch,
    durationSeconds: estimateSpeechSeconds(input.text.length, input.params.rate),
    status: 'succeeded',
    createdAt: input.createdAt ?? '刚刚',
  }
}

export function buildAdvancedHistoryItem(input: {
  id: string
  text: string
  voiceId: string
  voiceLabel: string
  params: VoiceParams
  segments: ReadonlyArray<AdvancedSegment>
  createdAt?: string
}): VoiceHistoryItem {
  const flat = input.text.replace(/\s+/g, ' ').trim()
  return {
    id: input.id,
    kind: 'advanced',
    title: flat.length > 14 ? `${flat.slice(0, 14)}…` : flat || '未命名示例高阶配音',
    text: input.text,
    voiceId: input.voiceId,
    voiceLabel: input.voiceLabel,
    tone: DEFAULT_TONE,
    instruction: input.params.instruction,
    rate: input.params.rate,
    volume: input.params.volume,
    pitch: input.params.pitch,
    durationSeconds: planDuration(input.segments),
    segments: input.segments.length,
    status: 'succeeded',
    createdAt: input.createdAt ?? '刚刚',
  }
}
