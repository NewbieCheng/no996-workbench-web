/**
 * Work history internal core: validation, display text, access evaluation,
 * visible-context selection and frozen version-link resolution.
 * Pure over injected snapshots. Public callers use `work-history.ts`.
 */
import {
  DEFAULT_HISTORY_TIME_ZONE,
  DEFAULT_WORK_TITLE_MAX_LENGTH,
  PAGE_SHORT_NAMES,
  ROLE_SESSION_PURPOSES,
  UNNAMED_WORK_TITLE,
  HistoryError,
  type ConversationResolution,
  type ConversationUnavailableReason,
  type EffectiveWorkAccess,
  type HistoryAccess,
  type HistoryLinkRole,
  type HistoryReadScope,
  type HistorySnapshot,
  type HistoryVersionLinkRecord,
  type HistoryVersionRecord,
  type HistoryWorkRecord,
  type UnavailableConversation,
  type UnboundConversation,
} from './work-history-types.ts'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

export function isFiniteTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
}

export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

export function isHistoryAccess(value: unknown): value is HistoryAccess {
  return value === 'write' || value === 'read' || value === 'revoked'
}

export function assertScope(scope: HistoryReadScope): void {
  if (!isRecord(scope) || !isNonEmptyString(scope.spaceId) || !isRecord(scope.projects) || Array.isArray(scope.projects)) {
    throw new HistoryError('INVALID_SCOPE', '读取范围必须包含可信 spaceId 与 projects 授权表')
  }
  if (scope.uncategorized !== undefined && scope.uncategorized !== 'none' && scope.uncategorized !== 'read' && scope.uncategorized !== 'write') {
    throw new HistoryError('INVALID_SCOPE', '未归类分区必须是 none/read/write')
  }
}

export function isLinkRole(value: unknown): value is HistoryLinkRole {
  return value === 'main' || value === 'execution' || value === 'source'
}

const PROJECT_ACCESS: Readonly<Record<string, 'read' | 'write'>> = {
  read: 'read',
  write: 'write',
}

export function scopeProjectAccess(scope: HistoryReadScope, projectId: string | null): 'read' | 'write' | null {
  if (projectId === null) {
    const u = scope.uncategorized ?? 'none'
    return u === 'none' ? null : u
  }
  if (!isNonEmptyString(projectId)) return null
  if (!Object.hasOwn(scope.projects, projectId)) return null
  const raw = scope.projects[projectId]
  return typeof raw === 'string' && Object.hasOwn(PROJECT_ACCESS, raw) ? PROJECT_ACCESS[raw]! : null
}

/** Narrowest access between the caller's project grant and the trusted work row. */
export function effectiveWorkAccess(scope: HistoryReadScope, work: HistoryWorkRecord): EffectiveWorkAccess | null {
  if (!isNonEmptyString(scope.spaceId) || !work || work.spaceId !== scope.spaceId) return null
  if (work.status !== 'active' && work.status !== 'archived') return null
  if (!isNonEmptyString(work.documentId) || !isNonEmptyString(work.pageId) || !isNonEmptyString(work.kind)) return null
  if (!isFiniteTimestamp(work.createdAt) || !isFiniteTimestamp(work.updatedAt)) return null
  if (!isNonNegativeInteger(work.revision)) return null
  if (work.projectId !== null && !isNonEmptyString(work.projectId)) return null
  if (!isHistoryAccess(work.access) || work.access === 'revoked') return null
  if (work.currentVersionId !== undefined && work.currentVersionId !== null && !isNonEmptyString(work.currentVersionId)) return null
  const projectAccess = scopeProjectAccess(scope, work.projectId)
  if (projectAccess === null) return null
  return work.access === 'read' || projectAccess === 'read' ? 'read' : 'write'
}

/** `V{ordinal}` label; ordinals are trusted positive integers, never list indexes. */
export function formatVersionLabel(ordinal: number): string {
  if (!isPositiveInteger(ordinal)) throw new HistoryError('INVALID_ORDINAL', '版本序号必须是正整数')
  return `V${ordinal}`
}

export function normalizeDisplayNo(value: string | number): string {
  if (typeof value === 'number') {
    if (!isPositiveInteger(value) || value > 999999) {
      throw new HistoryError('INVALID_DISPLAY_NO', '作品稳定序号必须由可信范围分配为正整数或短编号')
    }
    return String(value).padStart(3, '0')
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.length >= 1 && trimmed.length <= 16 && !/[\s\u0000-\u001F\u007F]/.test(trimmed)) return trimmed
  }
  throw new HistoryError('INVALID_DISPLAY_NO', '作品稳定序号必须由可信范围分配，不能留空或依赖列表长度')
}

const CONTROL_AND_FORMAT = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g
const WHITESPACE_RUN = /\s+/g
const SENSITIVE_TEXT_PATTERNS: readonly (readonly [RegExp, string])[] = [
  [/https?:\/\/[^\s]+/gi, '[链接]'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[邮箱]'],
  [/[A-Za-z]:\\[^\s]+/g, '[路径]'],
  [/\/(?:Users|home|etc|var|tmp|mnt|Volumes)\/[^\s]+/gi, '[路径]'],
  [/\b(?:sk|pk|ghp|gho|xox[baprs])[-_][A-Za-z0-9_-]{8,}\b/gi, '[密钥]'],
  [/\b[A-Za-z0-9_\-+/=]{24,}\b/g, '[已脱敏]'],
]

export interface SanitizeTitleOptions {
  readonly fallback?: string
  readonly maxLength?: number
}

/**
 * Display-safe title: strips control/bidi characters, collapses line breaks,
 * redacts links/e-mails/paths/key-like tokens, then truncates by code point.
 * Never used to derive identity or search raw prompt text.
 */
export function sanitizeWorkTitle(raw: unknown, options: SanitizeTitleOptions = {}): string {
  const fallback = options.fallback ?? UNNAMED_WORK_TITLE
  const maxLength = options.maxLength ?? DEFAULT_WORK_TITLE_MAX_LENGTH
  let text = typeof raw === 'string' ? raw.normalize('NFC') : ''
  text = text.replace(CONTROL_AND_FORMAT, ' ')
  for (const [pattern, replacement] of SENSITIVE_TEXT_PATTERNS) text = text.replace(pattern, replacement)
  text = text.replace(WHITESPACE_RUN, ' ').trim()
  if (text.length === 0) text = fallback
  const chars = Array.from(text)
  if (chars.length > maxLength) text = `${chars.slice(0, maxLength).join('')}…`
  return text
}

export interface DisplayNameParts {
  readonly pageId: string
  readonly pageLabel?: string | null
  readonly title?: string | null
  readonly displayNo: string | number
}

/** `页面短名 · 作品短题 · 项目内稳定序号`, e.g. 营销海报 · 春茶上新 · 001. */
export function buildWorkDisplayName(parts: DisplayNameParts): string {
  const override = typeof parts.pageLabel === 'string' ? parts.pageLabel : ''
  const pageLabel = sanitizeWorkTitle(override.length > 0 ? override : (Object.hasOwn(PAGE_SHORT_NAMES, parts.pageId) ? PAGE_SHORT_NAMES[parts.pageId] : parts.pageId), {
    fallback: '其他页面',
    maxLength: 12,
  })
  const title = sanitizeWorkTitle(parts.title)
  const displayNo = normalizeDisplayNo(parts.displayNo)
  return `${pageLabel} · ${title} · ${displayNo}`
}

export function pageLabelFor(work: HistoryWorkRecord): string {
  const override = typeof work.pageLabel === 'string' ? work.pageLabel.trim() : ''
  if (override.length > 0) return sanitizeWorkTitle(override, { fallback: '其他页面', maxLength: 12 })
  const mapped = Object.hasOwn(PAGE_SHORT_NAMES, work.pageId) ? PAGE_SHORT_NAMES[work.pageId] : work.pageId
  return sanitizeWorkTitle(mapped, { fallback: '其他页面', maxLength: 12 })
}

/** Format a timestamp as `MM-DD HH:mm` in an explicit IANA time zone. */
export function formatHistoryTime(timestamp: number, timeZone: string = DEFAULT_HISTORY_TIME_ZONE): string {
  if (!isFiniteTimestamp(timestamp)) throw new HistoryError('INVALID_TIME_ZONE', '时间戳必须是有限数字')
  let formatter: Intl.DateTimeFormat
  try {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
  } catch {
    throw new HistoryError('INVALID_TIME_ZONE', '无效的 IANA 时区')
  }
  const parts: Record<string, string> = {}
  for (const part of formatter.formatToParts(new Date(timestamp))) {
    if (part.type !== 'literal') parts[part.type] = part.value
  }
  const month = parts.month ?? '01'
  const day = parts.day ?? '01'
  const hour = parts.hour ?? '00'
  const minute = parts.minute ?? '00'
  return `${month}-${day} ${hour}:${minute}`
}

// ---------------------------------------------------------------------------
// Visibility, version selection and conversation resolution internals
// ---------------------------------------------------------------------------

export interface VisibleVersion {
  readonly version: HistoryVersionRecord
  readonly access: EffectiveWorkAccess
}

export interface VisibleWorkContext {
  readonly work: HistoryWorkRecord
  readonly access: EffectiveWorkAccess
  readonly versions: readonly VisibleVersion[]
}

export function countKey(spaceId: string, documentId: string, versionId?: string): string {
  return versionId === undefined ? `${spaceId}\u0000${documentId}` : `${spaceId}\u0000${documentId}\u0000${versionId}`
}

export function visibleWorkContexts(scope: HistoryReadScope, snapshot: HistorySnapshot): VisibleWorkContext[] {
  assertScope(scope)
  const workCounts = new Map<string, number>()
  for (const work of snapshot.works) {
    if (!work || typeof work.spaceId !== 'string' || !isNonEmptyString(work.documentId)) continue
    const key = countKey(work.spaceId, work.documentId)
    workCounts.set(key, (workCounts.get(key) ?? 0) + 1)
  }
  const versionCounts = new Map<string, number>()
  for (const version of snapshot.versions) {
    if (!version || !isNonEmptyString(version.spaceId) || !isNonEmptyString(version.documentId) || !isNonEmptyString(version.versionId)) continue
    const key = countKey(version.spaceId, version.documentId, version.versionId)
    versionCounts.set(key, (versionCounts.get(key) ?? 0) + 1)
  }

  const contexts: VisibleWorkContext[] = []
  const seen = new Set<string>()
  for (const work of snapshot.works) {
    if (!work || !isNonEmptyString(work.spaceId) || !isNonEmptyString(work.documentId)) continue
    const workKey = countKey(work.spaceId, work.documentId)
    if (workCounts.get(workKey) !== 1 || seen.has(workKey)) continue
    seen.add(workKey)
    const access = effectiveWorkAccess(scope, work)
    if (access === null) continue
    // The trusted display number is part of every work's contract; reject
    // malformed rows fail-closed instead of inventing a fallback number.
    try {
      buildWorkDisplayName(work)
    } catch {
      continue
    }
    const versions: VisibleVersion[] = []
    for (const version of snapshot.versions) {
      if (!version || version.spaceId !== scope.spaceId || version.documentId !== work.documentId) continue
      if (!isNonEmptyString(version.versionId) || !isPositiveInteger(version.ordinal)) continue
      if (versionCounts.get(countKey(version.spaceId, version.documentId, version.versionId)) !== 1) continue
      if (version.parentVersionId !== undefined && version.parentVersionId !== null && !isNonEmptyString(version.parentVersionId)) continue
      if (!isFiniteTimestamp(version.createdAt) || !isNonNegativeInteger(version.baseRevision)) continue
      let versionAccess: HistoryAccess = 'write'
      if (version.access !== undefined) {
        if (!isHistoryAccess(version.access)) continue
        versionAccess = version.access
      }
      if (versionAccess === 'revoked') continue
      const effective: EffectiveWorkAccess = access === 'read' || versionAccess === 'read' ? 'read' : 'write'
      versions.push({ version, access: effective })
    }
    versions.sort((a, b) =>
      a.version.ordinal - b.version.ordinal
      || a.version.createdAt - b.version.createdAt
      || (a.version.versionId < b.version.versionId ? -1 : a.version.versionId > b.version.versionId ? 1 : 0))
    if (versions.length === 0) continue
    contexts.push({ work, access, versions })
  }
  return contexts
}

export function findVisibleContext(contexts: readonly VisibleWorkContext[], documentId: string): VisibleWorkContext | null {
  if (!isNonEmptyString(documentId)) return null
  return contexts.find((ctx) => ctx.work.documentId === documentId) ?? null
}

export function isSafeAssetRef(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false
  if (value.length > 256) return false
  if (/[\s\u0000-\u001F\u007F]/.test(value)) return false
  if (/^(?:https?|blob|data|file):/i.test(value)) return false
  return true
}

export function isSafeShortRef(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z][A-Za-z0-9_-]{1,23}$/.test(value)
}

export function isSafeLinkBase(
  link: HistoryVersionLinkRecord,
  scope: HistoryReadScope,
  work: HistoryWorkRecord,
  versionId: string,
  role: HistoryLinkRole,
): boolean {
  return isRecord(link)
    && link.spaceId === scope.spaceId
    && link.documentId === work.documentId
    && link.versionId === versionId
    && link.role === role
    && isNonEmptyString(link.linkId)
    && isPositiveInteger(link.bindingVersion)
    && (link.access === undefined || isHistoryAccess(link.access))
    && (link.sessionId === undefined || link.sessionId === null || typeof link.sessionId === 'string')
    && (link.turnId === undefined || link.turnId === null || typeof link.turnId === 'string')
    && (link.attemptId === undefined || link.attemptId === null || typeof link.attemptId === 'string')
    && (link.originVersionId === undefined || link.originVersionId === null || typeof link.originVersionId === 'string')
    && (link.createdAt === undefined || link.createdAt === null || isFiniteTimestamp(link.createdAt))
}

export function unboundResolution(role: HistoryLinkRole, documentId: string, versionId: string, linkId: string | null): UnboundConversation {
  return {
    status: 'unbound',
    role,
    documentId,
    versionId,
    linkId,
    reason: 'no-session-link',
    retryable: false,
    canStartNewConversation: role === 'main',
  }
}

export function unavailableResolution(
  role: HistoryLinkRole,
  documentId: string,
  versionId: string,
  linkId: string | null,
  reason: ConversationUnavailableReason,
  extra: { readonly canStartNewConversation?: boolean; readonly candidateLinkIds?: readonly string[] } = {},
): UnavailableConversation {
  return {
    status: 'unavailable',
    role,
    documentId,
    versionId,
    linkId,
    reason,
    retryable: false,
    canStartNewConversation: extra.canStartNewConversation ?? false,
    ...(extra.candidateLinkIds ? { candidateLinkIds: extra.candidateLinkIds } : {}),
  }
}

/**
 * Resolve one already-selected, structurally valid frozen link to a verified
 * conversation target, or to an explicit non-verified state. The only function
 * that can put a real native session ID into a result.
 */
export function resolveSelectedLink(
  scope: HistoryReadScope,
  snapshot: HistorySnapshot,
  work: HistoryWorkRecord,
  role: HistoryLinkRole,
  link: HistoryVersionLinkRecord,
): ConversationResolution {
  const documentId = work.documentId
  const versionId = link.versionId
  const linkId = link.linkId
  const sessionId = link.sessionId
  if (!isNonEmptyString(sessionId)) {
    // No evidence: never mint a session ID. Manual versions legitimately land
    // here; a main-role caller may explicitly start a new conversation instead.
    return unboundResolution(role, documentId, versionId, linkId)
  }
  const matches = Array.isArray(snapshot.sessions)
    ? snapshot.sessions.filter((session) => session !== null && typeof session === 'object' && session.sessionId === sessionId)
    : []
  if (matches.length === 0) {
    return {
      status: 'offline',
      role,
      documentId,
      versionId,
      linkId,
      reason: 'session-unverified',
      retryable: true,
      canStartNewConversation: false,
    }
  }
  if (matches.length > 1) {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-ambiguous')
  }
  const session = matches[0]!
  if (session.spaceId !== scope.spaceId) {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-space-mismatch')
  }
  if (session.state === 'offline' || session.state === 'unknown') {
    return {
      status: 'offline',
      role,
      documentId,
      versionId,
      linkId,
      reason: session.state === 'offline' ? 'session-offline' : 'session-unverified',
      retryable: true,
      canStartNewConversation: false,
    }
  }
  if (session.state === 'deleted') {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-deleted', {
      canStartNewConversation: role === 'main',
    })
  }
  if (session.state === 'denied') {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-denied')
  }
  if (session.state !== 'available') {
    // Unknown/malformed state: retry verification, never assume deleted or open.
    return {
      status: 'offline',
      role,
      documentId,
      versionId,
      linkId,
      reason: 'session-unverified',
      retryable: true,
      canStartNewConversation: false,
    }
  }
  if (!isHistoryAccess(session.access) || session.access === 'revoked') {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-access-revoked')
  }
  const allowedPurposes = ROLE_SESSION_PURPOSES[role]
  if (!allowedPurposes.includes(session.purpose)) {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-purpose-mismatch')
  }
  if (session.projectId !== undefined && session.projectId !== work.projectId) {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-project-mismatch')
  }
  if (role === 'main' && session.documentId !== undefined && session.documentId !== null && session.documentId !== work.documentId) {
    return unavailableResolution(role, documentId, versionId, linkId, 'session-work-mismatch')
  }
  return {
    status: 'verified',
    role,
    documentId,
    versionId,
    linkId,
    sessionId: session.sessionId,
    turnId: isNonEmptyString(link.turnId) ? link.turnId : null,
    attemptId: isNonEmptyString(link.attemptId) ? link.attemptId : null,
    originVersionId: isNonEmptyString(link.originVersionId) ? link.originVersionId : null,
    bindingVersion: link.bindingVersion as number,
    retryable: false,
    canStartNewConversation: false,
  }
}

export function rawLinksFor(
  snapshot: HistorySnapshot,
  scope: HistoryReadScope,
  documentId: string,
  versionId: string,
  role: HistoryLinkRole,
): HistoryVersionLinkRecord[] {
  if (!Array.isArray(snapshot.links)) return []
  return snapshot.links.filter((link) => isRecord(link)
    && link.spaceId === scope.spaceId
    && link.documentId === documentId
    && link.versionId === versionId
    && link.role === role)
}

// ---------------------------------------------------------------------------
// 8.7 read template: list works, list/read versions, resolve conversation
// ---------------------------------------------------------------------------

export interface WorkCursor {
  readonly updatedAt: number
  readonly documentId: string
}

export function encodeCursor(cursor: WorkCursor): string {
  return Buffer.from(JSON.stringify({ v: 1, u: cursor.updatedAt, d: cursor.documentId }), 'utf8').toString('base64url')
}

export function decodeCursor(raw: unknown): WorkCursor {
  if (!isNonEmptyString(raw)) throw new HistoryError('INVALID_CURSOR', '游标无效')
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))
    if (!isRecord(parsed) || parsed.v !== 1 || !isFiniteTimestamp(parsed.u) || !isNonEmptyString(parsed.d)) {
      throw new Error('bad cursor shape')
    }
    return { updatedAt: parsed.u, documentId: parsed.d }
  } catch {
    throw new HistoryError('INVALID_CURSOR', '游标损坏或不属于本查询')
  }
}

export function compareWorkOrder(a: { readonly updatedAt: number; readonly documentId: string }, b: { readonly updatedAt: number; readonly documentId: string }): number {
  if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt
  return a.documentId < b.documentId ? -1 : a.documentId > b.documentId ? 1 : 0
}

export function normalizeSearch(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const folded = value.normalize('NFKC').replace(WHITESPACE_RUN, ' ').trim().toLowerCase()
  return folded.length === 0 ? null : folded.slice(0, 100)
}
