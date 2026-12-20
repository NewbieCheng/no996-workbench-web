/**
 * Page-to-preset recipe table for all 17 studio pages.
 *
 * Maps each business page to one of the four official DSH capability presets
 * (`no996-text`, `no996-image`, `no996-team-lead`, `no996-review`), compiles
 * structured prompts from the page's form inputs + references, and parses the
 * real assistant output into editable result items.
 */
import { TEAM_IMAGE_PRESET, TEAM_LEAD_PRESET, TEAM_REVIEW_PRESET, TEAM_TEXT_PRESET } from '../../../../../shared/team-presets.ts'
import type { StudioExecutionInput, StudioPageId } from './types.ts'

export type StudioPresetId =
  | typeof TEAM_LEAD_PRESET
  | typeof TEAM_TEXT_PRESET
  | typeof TEAM_IMAGE_PRESET
  | typeof TEAM_REVIEW_PRESET

export interface StudioRecipe {
  readonly pageId: StudioPageId
  readonly label: string
  readonly presetId: StudioPresetId
  readonly presetLabel: string
  readonly estimatedRange: string
  /** Reserved hook for future packaged SKILL.md bundles. */
  readonly skillName?: string
  readonly outputHint: string
}

export const STUDIO_RECIPES: Readonly<Record<StudioPageId, StudioRecipe>> = {
  persona: {
    pageId: 'persona',
    label: '人设账号卡',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 10–25 秒',
    outputHint: '请输出清晰的账号定位、目标人群、语言风格与表达边界，每条单独成行。',
  },
  'product-hub': {
    pageId: 'product-hub',
    label: '产品中心',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 10–25 秒',
    outputHint: '请提炼核心卖点并区分「已核实事实」与「建议表达」，每条单独成行。',
  },
  position: {
    pageId: 'position',
    label: '产品定位',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 12–30 秒',
    outputHint: '请按核心人群、高频场景、痛点与差异化卖点结构化输出。',
  },
  'product-images': {
    pageId: 'product-images',
    label: '产品细节图',
    presetId: TEAM_IMAGE_PRESET,
    presetLabel: '图片生成',
    estimatedRange: '约 25–60 秒',
    outputHint: '请调用当前 Host 已授权的 codex_image_generate 生成图片并返回真实附件与构图说明；若无工具请如实说明待配图。',
  },
  posters: {
    pageId: 'posters',
    label: '模板海报',
    presetId: TEAM_IMAGE_PRESET,
    presetLabel: '图片生成',
    estimatedRange: '约 25–60 秒',
    outputHint: '请调用 codex_image_generate 制作海报并返回真实图片附件与标题文案建议；若无工具请如实说明。',
  },
  'poster-remake': {
    pageId: 'poster-remake',
    label: '海报复刻',
    presetId: TEAM_IMAGE_PRESET,
    presetLabel: '图片生成',
    estimatedRange: '约 25–60 秒',
    outputHint: '仅在用户提供了有权使用的参考图时调用 codex_image_generate 复刻构图；缺少参考图时请直接提示补充。',
  },
  'detail-page': {
    pageId: 'detail-page',
    label: '电商详情页',
    presetId: TEAM_IMAGE_PRESET,
    presetLabel: '图片生成',
    estimatedRange: '约 25–60 秒',
    outputHint: '请按分屏结构产出每屏主标题、副标题与画面要求；需要出图时调用 codex_image_generate 并附真实回执。',
  },
  titles: {
    pageId: 'titles',
    label: '爆款标题',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 8–20 秒',
    outputHint: '请直接给出 6–10 条不同切入角度的标题，每行一条，用「1. 」「2. 」编号，不要额外寒暄。',
  },
  'video-script': {
    pageId: 'video-script',
    label: '视频脚本',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 12–30 秒',
    outputHint: '请按分镜输出文字脚本（每段含画面建议与口播文案），不要生成音频或视频文件。',
  },
  'live-script': {
    pageId: 'live-script',
    label: '直播脚本',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 12–30 秒',
    outputHint: '请按开场留人、痛点演示、成交促单、互动答疑分环节输出口播话术。',
  },
  xiaohongshu: {
    pageId: 'xiaohongshu',
    label: '小红书工坊',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 12–30 秒',
    outputHint: '请输出吸引点击的标题、分段正文、标签建议及封面配图思路。',
  },
  'wechat-article': {
    pageId: 'wechat-article',
    label: '公众号工坊',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 15–35 秒',
    outputHint: '请输出文章标题、摘要、小标题结构与完整分段正文。',
  },
  moments: {
    pageId: 'moments',
    label: '朋友圈运营',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 8–20 秒',
    outputHint: '请输出 3–5 条可直接发送的朋友圈短文案，每条用空行隔开，简洁自然。',
  },
  copy: {
    pageId: 'copy',
    label: '通用文案',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 10–25 秒',
    outputHint: '请按需求直接输出可编辑文案，区分已确认事实与建议表达。',
  },
  voice: {
    pageId: 'voice',
    label: '语音工坊',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 8–20 秒',
    outputHint: '当前仅产出可朗读的口播文稿与停顿节奏建议，不伪造音频成品。',
  },
  'digital-human': {
    pageId: 'digital-human',
    label: '数字人工坊',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 10–25 秒',
    outputHint: '当前仅产出数字人口播稿与画面说明，不伪造视频成品。',
  },
  extension: {
    pageId: 'extension',
    label: '素材拓展',
    presetId: TEAM_TEXT_PRESET,
    presetLabel: '文本创作',
    estimatedRange: '约 10–25 秒',
    outputHint: '请整理可复用的素材主题、关键词标签与延展角度。',
  },
}

export function getStudioRecipe(pageId: StudioPageId): StudioRecipe {
  return STUDIO_RECIPES[pageId] ?? STUDIO_RECIPES.copy
}

export function buildStudioPrompt(input: StudioExecutionInput): string {
  const recipe = getStudioRecipe(input.pageId)
  const lines: string[] = [
    `【页面任务】${recipe.label}（预设：${recipe.presetLabel}）`,
    `【操作模式】${input.mode === 'rewrite' ? '局部重写' : '生成内容'}`,
  ]
  if (input.topic?.trim()) lines.push(`【主题/背景】${input.topic.trim()}`)
  if (input.productText?.trim()) lines.push(`【产品信息】${input.productText.trim()}`)
  if (input.personaText?.trim()) lines.push(`【人设/口吻】${input.personaText.trim()}`)
  if (input.goal?.trim()) lines.push(`【目标】${input.goal.trim()}`)
  if (input.platform?.trim()) lines.push(`【平台】${input.platform.trim()}`)
  if (input.params && Object.keys(input.params).length > 0) {
    const pairs = Object.entries(input.params)
      .filter(([, value]) => typeof value === 'string' && value.trim().length > 0)
      .map(([key, value]) => `- ${key}: ${value.trim()}`)
    if (pairs.length > 0) {
      lines.push('【页面参数】')
      lines.push(...pairs)
    }
  }
  if (input.targetItem?.text?.trim()) {
    lines.push(`【待重写条目】${input.targetItem.text.trim()}`)
  }
  lines.push(`【输出要求】${recipe.outputHint}`)
  return lines.join('\n')
}

export function extractTextFromHistoryRecords(records: readonly unknown[]): string {
  const assistantTexts: string[] = []
  for (const record of records) {
    if (!record || typeof record !== 'object') continue
    const rec = record as Record<string, unknown>
    const event = (rec.event && typeof rec.event === 'object' ? rec.event : rec) as Record<string, unknown>
    const role = event.role ?? (event.message && typeof event.message === 'object' ? (event.message as Record<string, unknown>).role : undefined)
    if (role && role !== 'assistant') continue
    const content = event.content ?? (event.message && typeof event.message === 'object' ? (event.message as Record<string, unknown>).content : undefined)
    if (typeof content === 'string' && content.trim()) {
      assistantTexts.push(content.trim())
      continue
    }
    if (Array.isArray(content)) {
      const parts: string[] = []
      for (const part of content) {
        if (typeof part === 'string' && part.trim()) parts.push(part.trim())
        else if (part && typeof part === 'object') {
          const p = part as Record<string, unknown>
          if (p.type === 'text' && typeof p.text === 'string' && p.text.trim()) parts.push(p.text.trim())
        }
      }
      if (parts.length > 0) assistantTexts.push(parts.join('\n'))
    }
  }
  return assistantTexts[assistantTexts.length - 1] ?? assistantTexts.join('\n\n')
}

export function parseStudioItems(pageId: StudioPageId, text: string): Array<{ id: string; text: string }> {
  const cleaned = text.trim()
  if (!cleaned) return []
  if (pageId === 'titles') {
    const rows = cleaned
      .split(/\r?\n+/)
      .map((line) => line.replace(/^\s*(?:\d+[.)、]|[-•*])\s*/, '').trim())
      .filter((line) => line.length >= 2)
    return rows.map((line, idx) => ({ id: `title-${Date.now()}-${idx}`, text: line }))
  }
  if (pageId === 'moments') {
    const blocks = cleaned
      .split(/\r?\n\s*\r?\n+/)
      .map((b) => b.trim())
      .filter((b) => b.length >= 2)
    return (blocks.length > 0 ? blocks : [cleaned]).map((b, idx) => ({ id: `moment-${Date.now()}-${idx}`, text: b }))
  }
  return cleaned
    .split(/\r?\n\s*\r?\n+/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0)
    .map((b, idx) => ({ id: `block-${Date.now()}-${idx}`, text: b }))
}
