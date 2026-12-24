/**
 * 脚本复制与本地 Markdown 下载适配。
 *
 * 复制统一走 studios/clipboard.ts 的 copyTextToClipboard；口播稿业务是否 trim
 * 由本模块决定（沿用原脚本页的 trim 语义），提示文案与语气留在本页。
 */
import { copyTextToClipboard } from '../../clipboard.ts'
import type { NoticeTone, RestoredVideoSegment } from './types.ts'

type Announce = (text: string, tone?: NoticeTone) => void

export async function copyScriptText(text: string, announce: Announce): Promise<void> {
  const value = text.trim()
  if (!value) {
    announce('没有可复制的内容。', 'warning')
    return
  }
  const result = await copyTextToClipboard(value)
  if (result.ok) {
    announce('已复制到剪贴板。', 'ok')
    return
  }
  if (result.error === '当前环境不支持自动复制，请手动选择文本复制。') {
    announce(result.error, 'warning')
    return
  }
  announce('复制失败，请手动选择文本复制。', 'error')
}

export function spokenScriptText(segments: readonly RestoredVideoSegment[]): string {
  return segments
    .map((segment) => segment.spoken.trim())
    .filter(Boolean)
    .join('\n\n')
}

export function downloadTextFile(filename: string, content: string): boolean {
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
