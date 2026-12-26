/**
 * Standalone HTML export for the WeChat article studio.
 *
 * The exported document is built only from the current title and article
 * content: safe inline-styled markup, no editor controls, selection outlines,
 * data attributes, external assets or scripts. The Blob download helper is
 * page-local and injectable for tests.
 */
import { buildWechatClipboardHtml, escapeHtmlText } from './article.ts'

export const WECHAT_EXPORT_REVOKE_DELAY_MS = 1500

export interface WechatHtmlDownloadAnchor {
  href: string
  download: string
  click(): void
  remove?(): void
}

export interface WechatHtmlDownloadEnvironment {
  createBlob(parts: readonly string[], type: string): Blob
  createObjectURL(blob: Blob): string
  revokeObjectURL(url: string): void
  createAnchor(): WechatHtmlDownloadAnchor
  attachAnchor?(anchor: WechatHtmlDownloadAnchor): void
  schedule(task: () => void, delayMs: number): void
}

export function browserWechatHtmlDownloadEnvironment(): WechatHtmlDownloadEnvironment {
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

/** A readable, filesystem-safe `.html` filename derived from the real title. */
export function wechatHtmlFileName(title: string): string {
  const safe = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  return `${safe || '公众号文章'}.html`
}

/**
 * Wrap the rendered inline-styled article in a minimal standalone document.
 * Only content-derived markup and static safe styles are included.
 */
export function buildWechatStandaloneHtml(title: string, content: string): string {
  const heading = title.trim()
  const safeTitle = escapeHtmlText(heading || '公众号文章')
  const headingHtml = heading
    ? `<h1 style="margin:0 0 24px;font-size:26px;line-height:1.4;font-weight:700;color:#192e38;">${escapeHtmlText(heading)}</h1>`
    : ''
  const body = buildWechatClipboardHtml('', content)
  return [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${safeTitle}</title>`,
    '<style>',
    '*{box-sizing:border-box}',
    'html{background:#f2f5f5}',
    'body{margin:0;padding:24px 16px;background:#f2f5f5}',
    'article{max-width:680px;margin:0 auto;padding:32px 24px;border-radius:10px;background:#ffffff}',
    '@media (max-width:480px){body{padding:12px 8px}article{padding:20px 16px}}',
    '</style>',
    '</head>',
    '<body>',
    `<article>${headingHtml}${body}</article>`,
    '</body>',
    '</html>',
  ].join('\n')
}

export function downloadWechatHtml(
  filename: string,
  html: string,
  env: WechatHtmlDownloadEnvironment = browserWechatHtmlDownloadEnvironment(),
): boolean {
  try {
    const blob = env.createBlob([html], 'text/html;charset=utf-8')
    const url = env.createObjectURL(blob)
    const anchor = env.createAnchor()
    anchor.href = url
    anchor.download = filename
    env.attachAnchor?.(anchor)
    anchor.click()
    anchor.remove?.()
    env.schedule(() => env.revokeObjectURL(url), WECHAT_EXPORT_REVOKE_DELAY_MS)
    return true
  } catch {
    return false
  }
}
