/**
 * Pure Markdown destination resolution for the knowledge reader.
 *
 * Relative image / document links are resolved against the current document's
 * directory. Anything outside the library root (../ escape, absolute paths,
 * URLs with a protocol, drive letters) resolves to null and stays inert.
 * The reader itself still renders through the official MarkdownText; raw URL
 * construction stays in the client entry so this module performs no DOM reads.
 */

export const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg|bmp|avif|ico)$/i
export const DOC_EXT_RE = /\.(md|markdown|txt)$/i

export function safeDecodeURI(value: string): string {
  try { return decodeURIComponent(value) } catch { return value }
}

export function normalizeDocRelative(fromRel: string, rawDestination: string): string | null {
  if (typeof rawDestination !== 'string') return null
  let value = rawDestination.trim()
  if (!value) return null
  const hashIndex = value.indexOf('#')
  if (hashIndex >= 0) value = value.slice(0, hashIndex)
  const queryIndex = value.indexOf('?')
  if (queryIndex >= 0) value = value.slice(0, queryIndex)
  if (!value) return null
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return null
  if (/^[\\/]/.test(value)) return null
  value = safeDecodeURI(value).replace(/\\/g, '/')
  if (!value || /^[\\/]/.test(value) || /^[a-zA-Z]:\//.test(value)) return null
  const baseDir = fromRel.includes('/') ? fromRel.slice(0, fromRel.lastIndexOf('/')) : ''
  const parts = baseDir ? baseDir.split('/').filter(Boolean) : []
  for (const segment of value.split('/')) {
    if (!segment || segment === '.') continue
    if (segment === '..') {
      if (parts.length === 0) return null
      parts.pop()
      continue
    }
    parts.push(segment)
  }
  if (parts.length === 0) return null
  return parts.join('/')
}

export function resolveLocalImageUrl(
  fromRel: string,
  destination: string,
  rawUrlOf: (rel: string) => string,
): string | undefined {
  const rel = normalizeDocRelative(fromRel, destination)
  if (!rel || !IMAGE_EXT_RE.test(rel)) return undefined
  const url = rawUrlOf(rel)
  return url || undefined
}

export function resolveLocalDocumentRel(fromRel: string, destination: string): string | null {
  if (typeof destination !== 'string' || destination.trim().startsWith('#')) return null
  const rel = normalizeDocRelative(fromRel, destination)
  if (!rel || !DOC_EXT_RE.test(rel)) return null
  return rel
}

export function resolveMentionRel(
  fromRel: string,
  token: string,
  knownFiles?: ReadonlySet<string> | null,
): string | null {
  if (typeof token !== 'string') return null
  const trimmed = token.trim()
  if (!trimmed || /\s/.test(trimmed) || !DOC_EXT_RE.test(trimmed)) return null
  const rel = normalizeDocRelative(fromRel, trimmed)
  if (!rel) return null
  if (knownFiles && !knownFiles.has(rel)) return null
  return rel
}
