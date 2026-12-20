/**
 * Real clipboard copy with a graceful fallback. Never throws; returns a
 * structured result so the UI can show honest success or failure feedback.
 */

interface MinimalClipboard {
  writeText?: (text: string) => Promise<void>
}

interface MinimalTextarea {
  value: string
  style: Record<string, string>
  setAttribute?: (name: string, value: string) => void
  select?: () => void
  setSelectionRange?: (start: number, end: number) => void
  remove?: () => void
}

interface MinimalDocument {
  createElement: (tag: string) => MinimalTextarea
  body: { appendChild: (node: unknown) => void; removeChild?: (node: unknown) => void } | null
  execCommand?: (command: string) => boolean
}

export interface ClipboardDeps {
  readonly clipboard?: MinimalClipboard | null
  readonly document?: MinimalDocument | null
}

export interface CopyResult {
  readonly ok: boolean
  readonly method?: 'clipboard' | 'execCommand'
  readonly error?: string
}

export async function copyTextToClipboard(text: string, deps?: ClipboardDeps): Promise<CopyResult> {
  if (typeof text !== 'string' || !text) {
    return { ok: false, error: '没有可复制的内容。' }
  }

  const clipboard =
    deps && 'clipboard' in deps
      ? deps.clipboard
      : (globalThis as { navigator?: { clipboard?: MinimalClipboard } }).navigator?.clipboard

  if (clipboard && typeof clipboard.writeText === 'function') {
    try {
      await clipboard.writeText(text)
      return { ok: true, method: 'clipboard' }
    } catch {
      // Fall through to the legacy copy command when available.
    }
  }

  const doc =
    deps && 'document' in deps
      ? deps.document
      : (typeof document !== 'undefined' ? (document as unknown as MinimalDocument) : null)

  if (doc && typeof doc.createElement === 'function' && doc.body) {
    try {
      const area = doc.createElement('textarea')
      area.value = text
      if (typeof area.setAttribute === 'function') area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.top = '-1000px'
      area.style.opacity = '0'
      doc.body.appendChild(area)
      let copied = false
      try {
        if (typeof area.select === 'function') area.select()
        if (typeof area.setSelectionRange === 'function') area.setSelectionRange(0, text.length)
        copied = typeof doc.execCommand === 'function' && doc.execCommand('copy') === true
      } finally {
        if (typeof area.remove === 'function') area.remove()
        else if (typeof doc.body.removeChild === 'function') doc.body.removeChild(area)
      }
      if (copied) return { ok: true, method: 'execCommand' }
    } catch {
      // Fall through to the honest failure result below.
    }
  }

  return { ok: false, error: '当前环境不支持自动复制，请手动选择文本复制。' }
}
