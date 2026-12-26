/**
 * 旧版「深入定位」章节解析与归一化（仅用于旧草稿读取；不进入新卖点确认卡）。
 * 纯逻辑：只按已有 Markdown 标题切分，不生成或补造内容。
 */
import { POSITION_CHAPTERS } from './options.ts'
import { normalizeAnalysisMeta } from './analysis-meta.ts'
import type { PositionChapterDraft, PositionReport } from './types.ts'

export function chapterIdOf(index: number): string {
  return `chapter-${index}`
}

export function chapterIndexOf(raw: string): number | null {
  const text = raw
    .replace(/^[\s#>*_`~-]+/, '')
    .replace(/[*_`~\s]+$/, '')
    .trim()
  if (!text) return null
  for (const spec of POSITION_CHAPTERS) {
    if (text.includes(spec.title)) return spec.index
  }
  const cnMap: Readonly<Record<string, number>> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6 }
  const match = text.match(
    /^(?:第\s*([一二三四五六\d]+)\s*章|([一二三四五六\d]+)\s*[、.．:：)）]|(\d{1,2})\s*[、.．:：)）])/,
  )
  const token = match?.[1] ?? match?.[2] ?? match?.[3]
  if (!token) {
    const bare = text.match(/^(\d{1,2})\s+/)
    if (bare) {
      const number = Number(bare[1])
      return Number.isInteger(number) && number >= 1 && number <= 6 ? number : null
    }
    return null
  }
  if (cnMap[token]) return cnMap[token]
  const number = Number(token)
  return Number.isInteger(number) && number >= 1 && number <= 6 ? number : null
}

export function looksLikeChapterHeading(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed || trimmed.length > 100) return false
  if (/^#{1,6}\s+/.test(trimmed)) return true
  if (/^(?:\*\*|__)?\s*(?:第\s*[一二三四五六\d]+\s*章|[一二三四五六\d]+\s*[、.．:：)）]|\d{1,2}\s*[、.．:：)）])/.test(trimmed)) {
    return true
  }
  const bare = trimmed.replace(/^[*#_\s]+|[*#_\s：:]+$/g, '')
  return POSITION_CHAPTERS.some((spec) => bare === spec.title)
}

export function parsePositionChapters(rawText: string): PositionChapterDraft[] {
  const buckets = new Map<number, string[]>()
  for (const spec of POSITION_CHAPTERS) buckets.set(spec.index, [])
  const preamble: string[] = []
  let current: number | null = null
  for (const line of rawText.split(/\r?\n/)) {
    const index = looksLikeChapterHeading(line) ? chapterIndexOf(line) : null
    if (index !== null) {
      current = index
      continue
    }
    if (current === null) preamble.push(line)
    else buckets.get(current)!.push(line)
  }
  let chapters: PositionChapterDraft[] = POSITION_CHAPTERS.map((spec) => ({
    id: chapterIdOf(spec.index),
    title: spec.title,
    content: buckets.get(spec.index)!.join('\n').trim(),
    origin: 'ai' as const,
  }))
  if (!chapters.some((chapter) => chapter.content.trim().length > 0)) {
    const full = rawText.trim()
    return POSITION_CHAPTERS.map((spec) => ({
      id: chapterIdOf(spec.index),
      title: spec.title,
      content: spec.index === 1 ? full : '',
      origin: 'ai' as const,
    }))
  }
  const preambleText = preamble.join('\n').trim()
  if (preambleText) {
    const first = chapters[0]!
    chapters[0] = {
      ...first,
      content: first.content ? `${preambleText}\n\n${first.content}` : preambleText,
    }
  }
  return chapters
}

export function composePositionReportText(chapters: readonly PositionChapterDraft[]): string {
  return chapters
    .filter((chapter) => chapter.content.trim())
    .map((chapter) => `## ${chapter.title}\n\n${chapter.content.trim()}`)
    .join('\n\n')
}

export function normalizePositionReport(raw: unknown): PositionReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const rawText = typeof value.rawText === 'string' ? value.rawText.slice(0, 90000) : ''
  let chapters: PositionChapterDraft[]
  const rawChapters = Array.isArray(value.chapters) ? value.chapters.slice(0, 12) : []
  if (rawChapters.length > 0) {
    const byId = new Map<string, { content: string; origin: PositionChapterDraft['origin'] }>()
    for (const item of rawChapters) {
      if (!item || typeof item !== 'object') continue
      const record = item as Record<string, unknown>
      const id = typeof record.id === 'string' ? record.id : typeof record.key === 'string' ? record.key : ''
      if (!/^chapter-[1-6]$/.test(id)) continue
      const content = typeof record.content === 'string' ? record.content.slice(0, 30000) : ''
      const origin = record.origin === 'manual' ? 'manual' : 'ai'
      byId.set(id, { content, origin })
    }
    chapters = POSITION_CHAPTERS.map((spec) => {
      const id = chapterIdOf(spec.index)
      const found = byId.get(id)
      return { id, title: spec.title, content: found?.content ?? '', origin: found?.origin ?? 'ai' }
    })
  } else if (rawText.trim()) {
    chapters = parsePositionChapters(rawText)
  } else {
    return null
  }
  if (!chapters.some((chapter) => chapter.content.trim().length > 0)) return null
  return {
    chapters,
    rawText: rawText.trim() ? rawText : composePositionReportText(chapters),
    meta: normalizeAnalysisMeta(value.meta),
  }
}
