/**
 * Human-readable export of a persisted history entry's existing preview.
 * Pure text assembly plus a browser download helper; no network or new data.
 */
import type { StudioHistoryEntry } from './model.ts'
import type { HistoryPreviewSection } from './format.ts'

function sectionText(section: HistoryPreviewSection): string {
  if (section.kind === 'text') return section.text?.trim() ?? ''
  if (section.kind === 'fields') {
    return (section.fields ?? []).map((field) => `- ${field.label}：${field.value}`).join('\n')
  }
  if (section.kind === 'items') {
    return (section.items ?? []).map((item, index) =>
      `${index + 1}. ${item.text}${item.detail ? `\n   ${item.detail}` : ''}`).join('\n')
  }
  if (section.kind === 'article') {
    return (section.blocks ?? []).map((block) => [
      block.title ? `### ${block.title}` : '',
      block.subtitle ? block.subtitle : '',
      ...(block.paragraphs ?? []),
      ...(block.fields ?? []).map((field) => `- ${field.label}：${field.value}`),
    ].filter(Boolean).join('\n\n')).join('\n\n')
  }
  return ''
}

export function buildHistoryExportMarkdown(
  entry: StudioHistoryEntry<unknown>,
  preview: readonly HistoryPreviewSection[],
): string {
  const title = (entry.title || '').trim() || '未命名版本'
  const lines = [`# ${title}`]
  if (entry.summary?.trim()) lines.push(entry.summary.trim())
  lines.push(`- 页面：${entry.pageId}`, `- 保存时间：${new Date(entry.savedAt).toLocaleString()}`)
  if (entry.source?.kind === 'ai') lines.push('- 来源：AI 生成（版本记录，不是已完成团队任务）')
  else if (entry.source?.delivery) lines.push('- 来源：已核验的 Studio 交付')
  else lines.push('- 来源：手动保存或本地采用')
  for (const section of preview) {
    const body = sectionText(section).trim()
    if (!body) continue
    lines.push(`\n## ${section.label}\n\n${body}`)
  }
  return `${lines.join('\n')}\n`
}

export function historyExportFileName(entry: Pick<StudioHistoryEntry<unknown>, 'title' | 'id'>): string {
  const safe = (entry.title || '未命名版本')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60) || '未命名版本'
  return `${safe}-${entry.id.replace(/[^A-Za-z0-9._-]/g, '').slice(-8) || 'version'}.md`
}

export function downloadHistoryText(filename: string, content: string): boolean {
  if (
    typeof document === 'undefined'
    || typeof Blob === 'undefined'
    || typeof URL === 'undefined'
    || typeof URL.createObjectURL !== 'function'
  ) return false
  try {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    return true
  } catch {
    return false
  }
}
