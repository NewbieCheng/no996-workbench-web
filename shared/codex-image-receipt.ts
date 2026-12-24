/**
 * Pure contract helpers for verifying official `codex_image_generate` receipts
 * produced by `dsh-codex-subscription`.
 *
 * Mirrors the exact tool return shape in
 * `node_modules/dsh-codex-subscription/lib/index.js`:
 * `{ requestedModel, requestedSize?, reportedModel?, image, original, localPath, size, quality?, background? }`.
 *
 * Zero network calls, zero credential reads, zero side effects.
 */

export const CODEX_IMAGE_TOOL_NAME = 'codex_image_generate'
const ATTACHMENT_ID_RE = /^sha256:[0-9a-f]{64}$/i

export interface CodexImageReceipt {
  readonly attachmentId: string
  readonly bytes: number
  readonly mediaType: string
  readonly size: string
  readonly requestedModel: string
  readonly reportedModel?: string
  readonly requestedSize?: string
  readonly quality?: string
  readonly background?: string
  readonly localPath?: string
  readonly assetId?: string
  readonly simulated?: true
}

export type CodexImageReceiptParseResult =
  | { readonly ok: true; readonly receipt: CodexImageReceipt }
  | { readonly ok: false; readonly code: string; readonly message: string }

export type CodexImageErrorKind = 'quota_exhausted' | 'auth_required' | 'network' | 'invalid_input' | 'unknown'

export interface CodexImageErrorInfo {
  readonly kind: CodexImageErrorKind
  readonly retryableAfterReset: boolean
  readonly message: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readPositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function readNonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

export function parseCodexImageReceipt(raw: unknown): CodexImageReceiptParseResult {
  if (!isRecord(raw)) {
    return { ok: false, code: 'INVALID_PAYLOAD', message: '生图回执不是有效的 JSON 对象。' }
  }
  const image = isRecord(raw.image) ? raw.image : null
  const original = isRecord(raw.original) ? raw.original : null

  const rawAttachmentId =
    readNonEmptyString(image?.attachmentId)
    ?? readNonEmptyString(raw.attachmentId)
  if (!rawAttachmentId) {
    return { ok: false, code: 'MISSING_ATTACHMENT_ID', message: '生图回执缺少 attachmentId。' }
  }
  const normalizedAttachmentId = rawAttachmentId.startsWith('sha256:')
    ? rawAttachmentId.toLowerCase()
    : `sha256:${rawAttachmentId.toLowerCase()}`
  if (!ATTACHMENT_ID_RE.test(normalizedAttachmentId)) {
    return { ok: false, code: 'INVALID_ATTACHMENT_ID', message: 'attachmentId 格式无效（应为 sha256:<64位十六进制>）。' }
  }

  const bytes = readPositiveNumber(image?.bytes) ?? readPositiveNumber(original?.bytes) ?? readPositiveNumber(raw.bytes)
  if (bytes === null) {
    return { ok: false, code: 'INVALID_BYTES', message: '生图回执缺少有效的图片字节数（必须 > 0）。' }
  }

  const size =
    readNonEmptyString(raw.size)
    ?? (original && readPositiveNumber(original.width) && readPositiveNumber(original.height)
      ? `${original.width}x${original.height}`
      : 'unknown')
  const requestedModel = readNonEmptyString(raw.requestedModel) ?? 'unknown'
  const mediaType =
    readNonEmptyString(image?.mediaType)
    ?? readNonEmptyString(original?.mediaType)
    ?? 'image/png'

  const receipt: CodexImageReceipt = {
    attachmentId: normalizedAttachmentId,
    bytes,
    mediaType,
    size,
    requestedModel,
    ...(readNonEmptyString(raw.reportedModel) ? { reportedModel: readNonEmptyString(raw.reportedModel) } : {}),
    ...(readNonEmptyString(raw.requestedSize) ? { requestedSize: readNonEmptyString(raw.requestedSize) } : {}),
    ...(readNonEmptyString(raw.quality) ? { quality: readNonEmptyString(raw.quality) } : {}),
    ...(readNonEmptyString(raw.background) ? { background: readNonEmptyString(raw.background) } : {}),
    ...(readNonEmptyString(raw.localPath) ? { localPath: readNonEmptyString(raw.localPath) } : {}),
    ...(readNonEmptyString(original?.assetId) ? { assetId: readNonEmptyString(original?.assetId) } : {}),
    ...(raw.simulated === true ? { simulated: true as const } : {}),
  }
  return { ok: true, receipt }
}

/**
 * Extract verified `codex_image_generate` receipts from official DSH
 * `session/events` records.
 */
export function extractCodexImageReceiptsFromRecords(records: readonly unknown[]): CodexImageReceipt[] {
  const results: CodexImageReceipt[] = []
  for (const entry of records) {
    if (!isRecord(entry)) continue
    const event = isRecord(entry.event) ? entry.event : entry
    if (event.type !== 'tool/result') continue
    const data = isRecord(event.data) ? event.data : null
    if (!data) continue
    const toolName = readNonEmptyString(data.name) ?? readNonEmptyString(data.toolName)
    if (toolName && toolName !== CODEX_IMAGE_TOOL_NAME) continue
    const rawResult = data.result ?? data.output
    let payload: unknown = rawResult
    if (typeof rawResult === 'string') {
      try {
        payload = JSON.parse(rawResult)
      } catch {
        continue
      }
    }
    const parsed = parseCodexImageReceipt(payload)
    if (parsed.ok) results.push(parsed.receipt)
  }
  return results
}

export function classifyCodexImageError(rawError: unknown): CodexImageErrorInfo {
  const text = rawError instanceof Error ? rawError.message : String(rawError ?? '')
  if (/quota|rate.?limit|usage.?limit|exhausted|429|额度|已用尽/i.test(text)) {
    return {
      kind: 'quota_exhausted',
      retryableAfterReset: true,
      message: 'Codex 订阅当前额度已用尽（请等待额度窗口重置后再发起真实生图测试）。',
    }
  }
  if (/unauth|not signed in|login|401|403|token.*expired|认证失效|未登录/i.test(text)) {
    return {
      kind: 'auth_required',
      retryableAfterReset: false,
      message: 'Codex 订阅未登录或认证已失效，请前往官方设置重新连接账号。',
    }
  }
  if (/fetch|network|econn|timeout|timed out|abort/i.test(text)) {
    return {
      kind: 'network',
      retryableAfterReset: true,
      message: '生图接口网络连接异常或超时，请确认网络恢复后重试。',
    }
  }
  if (/invalid|missing|bad request|400/i.test(text)) {
    return {
      kind: 'invalid_input',
      retryableAfterReset: false,
      message: `生图请求参数无效：${text.slice(0, 160)}`,
    }
  }
  return {
    kind: 'unknown',
    retryableAfterReset: false,
    message: text.trim() ? text.trim().slice(0, 200) : '生图调用失败（未知错误）。',
  }
}

/**
 * Offline dry-run simulator ONLY. Explicitly marks `simulated: true` so
 * downstream code can never mistake it for a real delivery receipt.
 */
export function createSimulatedCodexImageReceipt(
  prompt: string,
  size = '1024x1024',
): {
  readonly prompt: string
  readonly toolName: typeof CODEX_IMAGE_TOOL_NAME
  readonly simulated: true
  readonly requestedModel: string
  readonly reportedModel: string
  readonly size: string
  readonly image: { readonly attachmentId: string; readonly mediaType: string; readonly bytes: number }
  readonly original: { readonly assetId: string; readonly width: number; readonly height: number; readonly mediaType: string; readonly bytes: number }
} {
  const [wStr, hStr] = size.split('x')
  const width = Number.parseInt(wStr ?? '1024', 10) || 1024
  const height = Number.parseInt(hStr ?? '1024', 10) || 1024
  const digest = '0'.repeat(64)
  return {
    prompt: prompt.trim() || '模拟测试图',
    toolName: CODEX_IMAGE_TOOL_NAME,
    simulated: true,
    requestedModel: 'gpt-image-1',
    reportedModel: 'gpt-image-1',
    size: `${width}x${height}`,
    image: {
      attachmentId: `sha256:${digest}`,
      mediaType: 'image/png',
      bytes: 245760,
    },
    original: {
      assetId: 'sim-asset-001',
      width,
      height,
      mediaType: 'image/png',
      bytes: 245760,
    },
  }
}
