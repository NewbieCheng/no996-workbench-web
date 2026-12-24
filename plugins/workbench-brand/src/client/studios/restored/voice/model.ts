/**
 * 配音工坊的配置与草稿纯逻辑。
 *
 * 这里不引入 React、DOM 或宿主上下文，页面只负责交互和持久化。
 */
export const TTS_INPUT_MAX = 10000
export const RATE = { min: 0.5, max: 2, step: 0.1, default: 1 } as const
export const VOLUME = { min: 0, max: 100, step: 1, default: 50 } as const
export const PITCH = { min: 0.5, max: 2, step: 0.1, default: 1 } as const
export const CUSTOM_TONE = '自定义'

export const TONE_PRESETS = [
  { label: '自然', instruction: '' },
  { label: '热情', instruction: '热情洋溢，语调明快，富有亲和力与感染力' },
  { label: '沉稳', instruction: '沉稳从容，语速稍慢，重点突出，信任感强' },
  { label: '亲切', instruction: '亲切温暖，像朋友近距离交谈，语调柔和上扬' },
  { label: '开心轻松', instruction: '用开心、轻松的语气，语速稍快' },
  { label: '新闻播报', instruction: '吐字清晰精准，字正腔圆，严肃专业' },
] as const

export const DEMO_MANUSCRIPT =
  '嗨，欢迎来到今天的运营分享。接下来我会用更好懂、更有画面感的方式，把一个实用方法讲清楚，咱们现在就开始吧。'

export type DubMode = 'direct' | 'advanced'

export interface VoiceDraft {
  readonly manuscript: string
  readonly dubMode: DubMode
  readonly tone: string
  readonly instruction: string
  readonly rate: number
  readonly volume: number
  readonly pitch: number
  readonly skipConfirm: boolean
}

export function estimateSpeechSeconds(charCount: number, rate: number): number {
  if (charCount <= 0) return 0
  return Math.max(0, Math.round(charCount / 4.5 / rate))
}

export function formatMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback
}

export function normalizeVoiceDraft(raw: unknown): VoiceDraft {
  const value = raw && typeof raw === 'object' ? (raw as Partial<VoiceDraft>) : {}
  const toneValue =
    typeof value.tone === 'string' &&
    (TONE_PRESETS.some((preset) => preset.label === value.tone) || value.tone === CUSTOM_TONE)
      ? value.tone
      : '自然'
  return {
    manuscript: typeof value.manuscript === 'string' ? value.manuscript.slice(0, TTS_INPUT_MAX) : '',
    dubMode: value.dubMode === 'advanced' ? 'advanced' : 'direct',
    tone: toneValue,
    instruction: typeof value.instruction === 'string' ? value.instruction.slice(0, 100) : '',
    rate: Math.round(clampNumber(value.rate, RATE.min, RATE.max, RATE.default) * 10) / 10,
    volume: Math.round(clampNumber(value.volume, VOLUME.min, VOLUME.max, VOLUME.default)),
    pitch: Math.round(clampNumber(value.pitch, PITCH.min, PITCH.max, PITCH.default) * 10) / 10,
    skipConfirm: Boolean(value.skipConfirm),
  }
}

export function voiceTitleOf(data: VoiceDraft): string {
  const firstLine = data.manuscript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean)
  return firstLine ? firstLine.slice(0, 30) : '配音文稿草稿'
}

export function voiceSummaryOf(data: VoiceDraft): string {
  const toneText =
    data.tone === CUSTOM_TONE && data.instruction.trim()
      ? `自定义（${data.instruction.trim()}）`
      : data.tone
  return `${data.manuscript.length} 字 · ${data.dubMode === 'advanced' ? '高级配音' : '初级配音'} · ${toneText}`
}

export function sanitizeMarkdown(input: string): string {
  return input
    .replace(/```[a-zA-Z0-9-]*\n?/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[*_~`]+/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
