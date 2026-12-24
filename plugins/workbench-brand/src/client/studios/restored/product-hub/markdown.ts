/**
 * 章节视图的纯解析：只按 Markdown 标题切分已存在的正文，不生成或猜测内容。
 */
export interface MarkdownSection {
  readonly heading: string
  readonly level: number
  readonly content: string
}

export function splitMarkdownSections(markdown: string): MarkdownSection[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const sections: Array<{ heading: string; level: number; lines: string[] }> = []
  let current: { heading: string; level: number; lines: string[] } | null = null
  for (const line of lines) {
    const match = /^(#{1,4})\s+(.+?)\s*#*\s*$/.exec(line)
    if (match) {
      const heading = match[2]!.trim()
      if (heading) {
        current = { heading, level: match[1]!.length, lines: [] }
        sections.push(current)
        continue
      }
    }
    if (current) current.lines.push(line)
  }
  if (sections.length === 0) {
    const text = markdown.trim()
    return text ? [{ heading: '全文', level: 1, content: text }] : []
  }
  return sections.map((section) => ({
    heading: section.heading,
    level: section.level,
    content: section.lines.join('\n').trim(),
  }))
}
