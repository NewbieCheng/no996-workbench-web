/**
 * 脚本复制与本地 Markdown 下载适配。
 *
 * 复制统一走 studios/clipboard.ts 的 copyTextToClipboard；口播稿业务是否 trim
 * 由本模块决定（沿用原脚本页的 trim 语义），提示文案与语气留在本页。
 */
import { copyTextToClipboard } from '../../clipboard.ts'
import { buildLiveCopyText, buildVideoCopyText } from './model.ts'
import { summarizeScriptDurations } from './timing.ts'
import type {
  NoticeTone,
  RestoredLiveSegment,
  RestoredVideoSegment,
  ScriptMode,
} from './types.ts'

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

function safeFileStem(value: string, fallback: string): string {
  const stem = value.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 48)
  return stem || fallback
}

/** Deterministic local filename; no draft content beyond the user-visible title. */
export function scriptDownloadName(product: string, mode: ScriptMode): string {
  if (mode === 'video') {
    const stem = safeFileStem(product.trim(), '原创口播稿')
    return `${stem}-口播稿与分镜.md`
  }
  const stem = safeFileStem(product.trim(), '直播脚本')
  return `${stem}-直播脚本.md`
}

function timingLines(segments: readonly (RestoredVideoSegment | RestoredLiveSegment)[]): string[] {
  const summary = summarizeScriptDurations(segments)
  return [`> 合计时长：${summary.totalLabel}`, `> 计时口径：${summary.basisNote}`]
}

/** Markdown download for the video script. Script text only, never a fake video. */
export function buildVideoDownloadMarkdown(
  segments: readonly RestoredVideoSegment[],
  product = '',
): string {
  if (segments.length === 0) return ''
  const title = product.trim() || '未命名主题'
  return [
    `# 视频脚本｜${title}`,
    '',
    ...timingLines(segments),
    '',
    '本页只导出脚本文本，不包含视频成片、配音或数字人。',
    '',
    buildVideoCopyText(segments),
    '',
  ].join('\n')
}

/** Markdown download for the live script (copy-only was the previous limit). */
export function buildLiveDownloadMarkdown(
  segments: readonly RestoredLiveSegment[],
  product = '',
): string {
  if (segments.length === 0) return ''
  const title = product.trim() || '未命名主题'
  return [
    `# 直播脚本｜${title}`,
    '',
    ...timingLines(segments),
    '',
    '本脚本仅用于提词与人工开播，不会自动开播，也不包含未填写依据的价格或库存。',
    '',
    buildLiveCopyText(segments),
    '',
  ].join('\n')
}
