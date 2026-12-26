/**
 * Whole-draft Markdown export for the Xiaohongshu studio.
 *
 * Built only from the current draft fields (title, summary, body, tags) and
 * honest page-image metadata: verified attachment references or explicit
 * idle/failed/running status. No editor controls, HTML, blob URLs, raw image
 * payloads, network calls or publish claims are produced here. The browser
 * Blob download helper is page-local and injectable for tests.
 */
import { isVerifiedXhsPageImage, type XhsExtendedState, type XhsImagePage } from './pages.ts'

export const XHS_MARKDOWN_REVOKE_DELAY_MS = 1500

export function xhsDraftHasExportableContent(state: Pick<XhsExtendedState, 'title' | 'content'>): boolean {
  return Boolean(state.title.trim() || state.content.trim())
}

function safeSingleLine(value: string): string {
  return value.replace(/\r\n?/g, '\n').replace(/\s*\n+\s*/g, ' ').trim()
}

export function xhsPageImageMetadataLine(page: XhsImagePage, index: number): string {
  const role = page.role === 'cover' ? '封面' : '内页'
  const position = `第 ${index + 1} 页（${role}）`
  const caption = safeSingleLine(page.caption) || '（无图注）'
  if (isVerifiedXhsPageImage(page)) {
    return `- ${position}：${caption} — 已核验图片（${page.mediaType}，${page.width}×${page.height}，${page.bytes} 字节，附件 ${page.attachmentId}，会话 ${page.sessionId}）`
  }
  if (page.status === 'failed') {
    return `- ${position}：${caption} — 生成失败（${safeSingleLine(page.error) || '未知原因'}），未包含图片`
  }
  if (page.status === 'running') {
    return `- ${position}：${caption} — 生成中，尚未核验，未包含图片`
  }
  return `- ${position}：${caption} — 尚未生成图片（未核验）`
}

/** Pure whole-article Markdown built from the current draft only. */
export function buildXhsMarkdown(state: XhsExtendedState): string {
  if (!xhsDraftHasExportableContent(state)) return ''
  const lines: string[] = []
  const title = safeSingleLine(state.title)
  if (title) lines.push(`# ${title}`)
  const summary = safeSingleLine(state.summary)
  if (summary) {
    if (lines.length > 0) lines.push('')
    lines.push(`> 摘要：${summary}`)
  }
  const content = state.content.trim()
  if (content) {
    if (lines.length > 0) lines.push('')
    lines.push(content)
  }
  const tags = state.tags.map((tag) => tag.trim()).filter(Boolean)
  if (tags.length > 0) {
    if (lines.length > 0) lines.push('')
    lines.push(tags.map((tag) => `#${tag}`).join(' '))
  }
  if (state.pages.length > 0) {
    if (lines.length > 0) lines.push('')
    lines.push('## 配图（仅元数据）')
    for (let index = 0; index < state.pages.length; index += 1) {
      lines.push(xhsPageImageMetadataLine(state.pages[index]!, index))
    }
  }
  return `${lines.join('\n').trim()}\n`
}

export function xhsMarkdownFileName(state: Pick<XhsExtendedState, 'title' | 'topic'>): string {
  const raw = state.title.trim() || state.topic.trim() || '小红书笔记'
  const safe = raw
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  return `${safe || '小红书笔记'}.md`
}

export interface XhsMarkdownDownloadAnchor {
  href: string
  download: string
  click(): void
  remove?(): void
}

export interface XhsMarkdownDownloadEnvironment {
  createBlob(parts: readonly string[], type: string): Blob
  createObjectURL(blob: Blob): string
  revokeObjectURL(url: string): void
  createAnchor(): XhsMarkdownDownloadAnchor
  attachAnchor?(anchor: XhsMarkdownDownloadAnchor): void
  schedule(task: () => void, delayMs: number): void
}

export function browserXhsMarkdownDownloadEnvironment(): XhsMarkdownDownloadEnvironment {
  return {
    createBlob: (parts, type) => new Blob([...parts], { type }),
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
    createAnchor: () => document.createElement('a'),
    attachAnchor: (anchor) => document.body.appendChild(anchor as HTMLAnchorElement),
    schedule: (task, delayMs) => {
      setTimeout(task, delayMs)
    },
  }
}

/** Browser-safe download; returns false (never throws) when unavailable. */
export function downloadXhsMarkdown(
  filename: string,
  markdown: string,
  env: XhsMarkdownDownloadEnvironment | null = typeof document !== 'undefined' && typeof Blob !== 'undefined'
    && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
    ? browserXhsMarkdownDownloadEnvironment()
    : null,
): boolean {
  if (!env || !markdown.trim()) return false
  try {
    const blob = env.createBlob([markdown], 'text/markdown;charset=utf-8')
    const url = env.createObjectURL(blob)
    const anchor = env.createAnchor()
    anchor.href = url
    anchor.download = filename
    env.attachAnchor?.(anchor)
    anchor.click()
    anchor.remove?.()
    env.schedule(() => env.revokeObjectURL(url), XHS_MARKDOWN_REVOKE_DELAY_MS)
    return true
  } catch {
    return false
  }
}
