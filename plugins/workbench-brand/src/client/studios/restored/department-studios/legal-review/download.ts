/** 文本文件下载小适配：Blob、文件名、object URL 创建与延迟释放均可注入测试。 */
export type TextDownloadEnvironment = {
  createBlob(parts: readonly string[], type: string): Blob
  createObjectURL(blob: Blob): string
  revokeObjectURL(url: string): void
  createAnchor(): { href: string; download: string; click(): void }
  schedule(task: () => void, delayMs: number): void
}

export const DOWNLOAD_REVOKE_DELAY_MS = 2000

export function reviewFilename(channel: string, label: string): string {
  return `${channel}-${label}.txt`
}

export function browserDownloadEnvironment(): TextDownloadEnvironment {
  return {
    createBlob: (parts, type) => new Blob([...parts], { type }),
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
    createAnchor: () => document.createElement('a'),
    schedule: (task, delayMs) => {
      setTimeout(task, delayMs)
    },
  }
}

export function downloadTextFile(
  filename: string,
  text: string,
  env: TextDownloadEnvironment = browserDownloadEnvironment(),
): void {
  const blob = env.createBlob(['\uFEFF', text], 'text/plain;charset=utf-8')
  const url = env.createObjectURL(blob)
  const anchor = env.createAnchor()
  anchor.href = url
  anchor.download = filename
  anchor.click()
  env.schedule(() => env.revokeObjectURL(url), DOWNLOAD_REVOKE_DELAY_MS)
}
