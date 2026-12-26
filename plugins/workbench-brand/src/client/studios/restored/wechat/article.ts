/**
 * Pure article-block helpers for the WeChat studio: block splitting, image
 * block detection and inline-styled clipboard HTML assembly. No React, DOM,
 * network or host access.
 */

export const IMAGE_BLOCK = /^!\[([^\]]*)\]\(([^)]+)\)$/
export const MAX_IMAGE_DATA_URL_LENGTH = 1_200_000

export interface ImageBlockRef {
  readonly blockIndex: number
  readonly alt: string
  readonly url: string
  /** Stable block identity when the caller supplies aligned block IDs. */
  readonly id?: string
}

export function splitBlocks(content: string): string[] {
  return content.replace(/\r\n?/g, '\n').split(/\n{2,}/).map((block) => block.trim()).filter(Boolean)
}

export function escapeHtmlText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function clipboardInline(text: string): string {
  return escapeHtmlText(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

/**
 * 为「复制到公众号」组装内联样式 HTML 片段（仅 section/p/img，无 class/脚本）。
 * 主题 CSS 变量在剪贴板中无法解析，这里使用固定可读色；图片为本地 data URL，
 * 粘贴后是否保留取决于公众号编辑器，界面文案会如实提示确认。
 */
export function buildWechatClipboardHtml(title: string, content: string): string {
  const parts: string[] = []
  if (title) {
    parts.push(
      `<section style="margin:0 0 24px;"><p style="margin:0;font-size:22px;line-height:1.5;font-weight:700;color:#192e38;">${escapeHtmlText(title)}</p></section>`,
    )
  }
  for (const block of splitBlocks(content)) {
    const image = IMAGE_BLOCK.exec(block)
    if (image) {
      parts.push(
        `<section style="margin:16px 0;text-align:center;"><img src="${escapeHtmlText(image[2] ?? '')}" alt="${escapeHtmlText(image[1] ?? '')}" style="max-width:100%;height:auto;display:block;margin:0 auto;border-radius:8px;" /></section>`,
      )
      continue
    }
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean)
    for (const line of lines) {
      const heading = /^(#{1,6})\s+(.+)$/.exec(line)
      if (heading) {
        const size = heading[1].length <= 1 ? 20 : heading[1].length === 2 ? 18 : 16
        parts.push(
          `<section style="margin:24px 0 10px;border-left:4px solid #007e73;padding-left:10px;"><p style="margin:0;font-size:${size}px;line-height:1.6;font-weight:700;color:#192e38;">${clipboardInline(heading[2] ?? '')}</p></section>`,
        )
        continue
      }
      if (/^(?:---+|\*\*\*+)$/.test(line)) {
        parts.push('<section style="margin:24px 0;border-top:1px solid #dfe8e9;"></section>')
        continue
      }
      const quote = /^>\s?(.*)$/.exec(line)
      if (quote) {
        parts.push(
          `<section style="margin:16px 0;padding:10px 14px;background:#f4f8f8;border-left:3px solid #9fc9c2;"><p style="margin:0;font-size:15px;line-height:1.85;color:#37474f;">${clipboardInline(quote[1] ?? '')}</p></section>`,
        )
        continue
      }
      const item = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line)
      if (item) {
        parts.push(
          `<p style="margin:8px 0;font-size:15px;line-height:1.85;color:#37474f;">· ${clipboardInline(item[1] ?? '')}</p>`,
        )
        continue
      }
      parts.push(
        `<p style="margin:12px 0;font-size:15px;line-height:1.9;color:#37474f;letter-spacing:0.5px;">${clipboardInline(line)}</p>`,
      )
    }
  }
  return `<section style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#37474f;line-height:1.8;">${parts.join('')}</section>`
}

export function listImages(content: string, blockIds?: readonly string[]): ImageBlockRef[] {
  const images: ImageBlockRef[] = []
  splitBlocks(content).forEach((block, blockIndex) => {
    const match = IMAGE_BLOCK.exec(block)
    if (match) {
      const id = blockIds?.[blockIndex]
      images.push({
        blockIndex,
        alt: match[1] ?? '',
        url: match[2] ?? '',
        ...(typeof id === 'string' && id ? { id } : {}),
      })
    }
  })
  return images
}
