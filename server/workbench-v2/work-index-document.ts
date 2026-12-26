/**
 * Project work index document (plan 8.8): the public pure API for managed
 * `作品索引.md` planning, rendering and update decisions.
 *
 * This module never touches the file system, network, SQLite, Studio state or
 * real credentials/data. Callers pass the existing file text and trusted
 * inclusion entries; callers own any actual write after checking the plan.
 *
 * The managed block is delimited by reserved HTML comments and carries a
 * SHA-256 digest plus a fixed structure. A same-name file without the managed
 * markers is never overwritten, and an edited generated region is reported
 * and blocked instead of being repaired silently. Text outside the markers
 * (handwritten notes, before or after) is preserved byte for byte.
 *
 * Only display-safe cells are rendered: page short label, work short title,
 * version label, time label and source-issued short references. Stable document
 * and version IDs are used only for in-memory de-duplication and ordering and
 * are never written to Markdown. Short references are opaque locator tokens,
 * never permission: readers must resolve them source-side and re-check access.
 * No identifier or short reference is ever synthesized here.
 *
 * Formatting/contract helpers live in `work-index-format.ts` and read-back in
 * `work-index-parse.ts`; both stay internal implementation details while every
 * original export remains available from this module.
 */

import { studioPageLabel, studioWorkTitle } from '../../shared/studio-work-label.ts'
import {
  FIXED_NOTICE_LINES,
  TABLE_HEADER_LINE,
  TABLE_SEPARATOR_LINE,
  WORK_INDEX_BEGIN_MARKER,
  WORK_INDEX_CONVERSATION_ACTION,
  WORK_INDEX_DEFAULT_TIME_ZONE,
  WORK_INDEX_EMPTY_CELL,
  WORK_INDEX_END_MARKER,
  WORK_INDEX_NOTES_HEADING,
  WORK_INDEX_RECORD_ACTION,
  compareText,
  escapeWorkIndexCell,
  formatWorkIndexTime,
  isPositiveInteger,
  isRecord,
  issue,
  normalizeShortRef,
  sha256Hex,
} from './work-index-format.ts'
import type {
  WorkIndexBlockReason,
  WorkIndexEntry,
  WorkIndexIssue,
  WorkIndexParsedDocument,
  WorkIndexRenderOptions,
  WorkIndexSyncCapabilities,
  WorkIndexSyncPlan,
  WorkIndexSyncRequest,
  WorkIndexViewOnlyReason,
} from './work-index-format.ts'
import { parseWorkIndexDocument } from './work-index-parse.ts'

export { parseWorkIndexDocument }
export {
  WORK_INDEX_BEGIN_MARKER,
  WORK_INDEX_COLUMNS,
  WORK_INDEX_CONVERSATION_ACTION,
  WORK_INDEX_DEFAULT_TIME_ZONE,
  WORK_INDEX_EMPTY_CELL,
  WORK_INDEX_END_MARKER,
  WORK_INDEX_FILE_NAME,
  WORK_INDEX_FORMAT_VERSION,
  WORK_INDEX_NOTES_HEADING,
  WORK_INDEX_RECORD_ACTION,
  escapeWorkIndexCell,
  formatWorkIndexTime,
} from './work-index-format.ts'
export type {
  ParsedWorkIndexRow,
  WorkIndexBlockReason,
  WorkIndexDocumentKind,
  WorkIndexEntry,
  WorkIndexIntegrity,
  WorkIndexIssue,
  WorkIndexIssueCode,
  WorkIndexParseOptions,
  WorkIndexParsedDocument,
  WorkIndexRenderOptions,
  WorkIndexSummary,
  WorkIndexSyncAction,
  WorkIndexSyncCapabilities,
  WorkIndexSyncPlan,
  WorkIndexSyncRequest,
  WorkIndexViewOnlyReason,
} from './work-index-format.ts'

interface NormalizedRow {
  readonly documentId: string
  readonly versionId: string
  readonly pageLabel: string
  readonly title: string
  readonly versionLabel: string
  readonly updatedLabel: string
  readonly updatedAt: number
  workRef: string | null
  conversationRef: string | null
  readonly sortKey: string
}

interface NormalizedEntries {
  readonly rows: NormalizedRow[]
  readonly issues: WorkIndexIssue[]
  readonly activeShortRefs: ReadonlySet<string>
}

// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Entry normalization
// ---------------------------------------------------------------------------

function normalizeEntries(entries: readonly WorkIndexEntry[], timeZone: string): NormalizedEntries {
  const issues: WorkIndexIssue[] = []
  // Validate the zone even when there are no entries to render.
  formatWorkIndexTime(0, timeZone)
  const byDocument = new Map<string, { readonly row: NormalizedRow; readonly ordinal: number }>()
  const input = Array.isArray(entries) ? entries : []

  for (let index = 0; index < input.length; index += 1) {
    const entry: unknown = input[index]
    if (!isRecord(entry)) {
      issues.push(issue('invalid-entry', 'warning', '收录条目形状无效，已跳过'))
      continue
    }
    const documentId = typeof entry.documentId === 'string' ? entry.documentId.trim() : ''
    const versionId = typeof entry.versionId === 'string' ? entry.versionId.trim() : ''
    if (documentId.length === 0 || versionId.length === 0) {
      issues.push(issue('invalid-entry', 'warning', '收录条目缺少可信的作品或版本标识，已跳过'))
      continue
    }
    const ordinal = entry.versionOrdinal
    if (!isPositiveInteger(ordinal)) {
      issues.push(issue('invalid-entry', 'warning', '收录条目的版本序号无效，已跳过'))
      continue
    }
    const updatedAt = entry.updatedAt
    if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) {
      issues.push(issue('invalid-entry', 'warning', '收录条目的更新时间无效，已跳过'))
      continue
    }

    let pageLabel: string
    let title: string
    let updatedLabel: string
    try {
      pageLabel = studioPageLabel(entry.pageLabel)
      title = studioWorkTitle(entry.title)
      updatedLabel = formatWorkIndexTime(updatedAt, timeZone)
    } catch {
      issues.push(issue('invalid-entry', 'warning', '收录条目的显示字段无效，已跳过'))
      continue
    }
    const versionLabel = `V${ordinal}`

    let workRef: string | null = null
    if (entry.workShortRef !== undefined && entry.workShortRef !== null && entry.workShortRef !== '') {
      workRef = normalizeShortRef(entry.workShortRef)
      if (workRef === null) {
        issues.push(issue('invalid-short-ref', 'warning', '作品短引用格式无效，未写入索引'))
      }
    }
    let conversationRef: string | null = null
    const hasConversation = entry.conversationShortRef !== undefined
      && entry.conversationShortRef !== null
      && entry.conversationShortRef !== ''
    if (hasConversation) {
      const normalized = normalizeShortRef(entry.conversationShortRef)
      if (normalized === null) {
        issues.push(issue('invalid-short-ref', 'warning', '原对话短引用格式无效，未写入索引'))
      } else if (workRef === null) {
        issues.push(issue('conversation-without-work-ref', 'warning', '原对话缺少可用的作品短引用，未写入索引'))
      } else if (normalized !== workRef) {
        issues.push(issue('ref-mismatch', 'warning', '原对话短引用与作品版本短引用不一致，未写入索引'))
      } else {
        conversationRef = normalized
      }
    }

    const row: NormalizedRow = {
      documentId,
      versionId,
      pageLabel,
      title,
      versionLabel,
      updatedLabel,
      updatedAt,
      workRef,
      conversationRef,
      sortKey: [pageLabel, title, versionLabel, workRef ?? '', conversationRef ?? '', documentId, versionId].join('\u0000'),
    }
    const previous = byDocument.get(documentId)
    if (previous === undefined) {
      byDocument.set(documentId, { row, ordinal })
      continue
    }
    issues.push(issue('duplicate-work', 'warning', '同一作品出现多条收录条目，仅保留最新收录版本'))
    // One row per work: keep the greatest trusted version ordinal; tie-break on
    // updatedAt then versionId so the choice never depends on input order.
    if (ordinal > previous.ordinal
      || (ordinal === previous.ordinal && (updatedAt > previous.row.updatedAt
        || (updatedAt === previous.row.updatedAt && compareText(versionId, previous.row.versionId) > 0)))) {
      byDocument.set(documentId, { row, ordinal })
    }
  }

  const rows = [...byDocument.values()].map((entry) => entry.row)

  // One short reference names one included work version. Conflicting callers
  // never lead to duplicate references in the file: drop the reference from
  // every conflicted row and leave an explicit issue instead.
  const refRows = new Map<string, NormalizedRow[]>()
  for (const row of rows) {
    if (row.workRef === null) continue
    const list = refRows.get(row.workRef)
    if (list === undefined) refRows.set(row.workRef, [row])
    else list.push(row)
  }
  for (const list of refRows.values()) {
    if (list.length <= 1) continue
    issues.push(issue('duplicate-short-ref', 'warning', '多条作品申请了同一个短引用，已全部清空'))
    for (const row of list) {
      row.workRef = null
      row.conversationRef = null
    }
  }

  rows.sort((a, b) => b.updatedAt - a.updatedAt || compareText(a.sortKey, b.sortKey))
  const activeShortRefs = new Set<string>()
  for (const row of rows) {
    if (row.workRef !== null) activeShortRefs.add(row.workRef)
  }
  return { rows, issues, activeShortRefs }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function summaryLine(rows: readonly NormalizedRow[]): string {
  if (rows.length === 0) return '已收录 0 件作品。'
  return `已收录 ${rows.length} 件作品，最近更新于 ${rows[0]!.updatedLabel}。`
}

function tableRowLine(row: NormalizedRow): string {
  const workCell = row.workRef === null
    ? WORK_INDEX_EMPTY_CELL
    : `${WORK_INDEX_RECORD_ACTION} · ${escapeWorkIndexCell(row.workRef)}`
  const conversationCell = row.conversationRef === null
    ? WORK_INDEX_EMPTY_CELL
    : `${WORK_INDEX_CONVERSATION_ACTION} · ${escapeWorkIndexCell(row.conversationRef)}`
  const cells = [
    escapeWorkIndexCell(row.pageLabel),
    escapeWorkIndexCell(row.title),
    escapeWorkIndexCell(row.versionLabel),
    escapeWorkIndexCell(row.updatedLabel),
    workCell,
    conversationCell,
  ]
  return `| ${cells.join(' | ')} |`
}

function renderBlockFromRows(rows: readonly NormalizedRow[]): string {
  const beforeDigest = [
    WORK_INDEX_BEGIN_MARKER,
    ...FIXED_NOTICE_LINES,
    '',
    summaryLine(rows),
    '',
    TABLE_HEADER_LINE,
    TABLE_SEPARATOR_LINE,
    ...rows.map(tableRowLine),
    '',
  ]
  const digest = sha256Hex(beforeDigest.join('\n'))
  return [
    ...beforeDigest,
    `<!-- no996:work-index:digest sha256:${digest} -->`,
    WORK_INDEX_END_MARKER,
  ].join('\n')
}

/** Render only the managed block (begin marker through end marker, no trailing newline). */
export function renderWorkIndexManagedBlock(
  entries: readonly WorkIndexEntry[],
  options: WorkIndexRenderOptions = {},
): string {
  const timeZone = options.timeZone ?? WORK_INDEX_DEFAULT_TIME_ZONE
  const normalized = normalizeEntries(entries, timeZone)
  return renderBlockFromRows(normalized.rows)
}

/** Render a new managed file: managed block plus an empty handwritten-notes section. */
export function renderWorkIndexDocument(
  entries: readonly WorkIndexEntry[],
  options: WorkIndexRenderOptions = {},
): string {
  return `${renderWorkIndexManagedBlock(entries, options)}

${WORK_INDEX_NOTES_HEADING}
`
}

function viewOnlyNotice(reason: WorkIndexViewOnlyReason): string {
  switch (reason) {
    case 'read-only':
      return '> 当前知识库为只读，下表仅在内存中实时生成，不会写入知识库目录或覆盖「作品索引.md」。'
    case 'directory-not-writable':
      return '> 目标目录不可写，下表仅为动态视图，不会写入知识库目录或生成「作品索引.md」。'
    case 'access-unconfirmed':
      return '> 尚未确认目录可写且读者范围受控，下表仅为动态视图，不会写入知识库目录或生成「作品索引.md」。'
    default:
      return '> 当前为动态视图，下表按当前权限实时生成，不会写入知识库目录或生成「作品索引.md」。'
  }
}

function renderDynamicFromRows(rows: readonly NormalizedRow[], reason: WorkIndexViewOnlyReason): string {
  return [
    viewOnlyNotice(reason),
    '> 动态表不启用受管标记或短引用打开动作；短引用仅用于受控定位，不授予权限。',
    '',
    summaryLine(rows),
    '',
    TABLE_HEADER_LINE,
    TABLE_SEPARATOR_LINE,
    ...rows.map(tableRowLine),
    '',
  ].join('\n')
}

/** Render the read-only/dynamic view used when writing is not permitted. Never a file. */
export function renderWorkIndexDynamicView(
  entries: readonly WorkIndexEntry[],
  options: WorkIndexRenderOptions & { readonly reason?: WorkIndexViewOnlyReason | null } = {},
): string {
  const timeZone = options.timeZone ?? WORK_INDEX_DEFAULT_TIME_ZONE
  const normalized = normalizeEntries(entries, timeZone)
  return renderDynamicFromRows(normalized.rows, options.reason ?? 'dynamic-mode-requested')
}

/** Decide whether a static managed file may be written; everything else is a live view. */
export function resolveWorkIndexMode(options: WorkIndexSyncCapabilities = {}): {
  readonly mode: 'static' | 'dynamic'
  readonly reason: WorkIndexViewOnlyReason | null
} {
  if (options.readOnly === true) return { mode: 'dynamic', reason: 'read-only' }
  if (options.mode !== 'static') return { mode: 'dynamic', reason: 'dynamic-mode-requested' }
  if (options.directoryWritable !== true) return { mode: 'dynamic', reason: 'directory-not-writable' }
  if (options.accessConfirmed !== true) return { mode: 'dynamic', reason: 'access-unconfirmed' }
  return { mode: 'static', reason: null }
}

function blockedPlan(
  reason: WorkIndexBlockReason,
  document: WorkIndexParsedDocument,
  generationIssues: readonly WorkIndexIssue[],
): WorkIndexSyncPlan {
  return {
    action: 'blocked',
    mode: 'static',
    reason,
    writeRequired: false,
    writesPerformed: 0,
    content: null,
    markdown: null,
    document,
    issues: [...document.issues, ...generationIssues],
  }
}

/**
 * Plan the next state of one project's managed index file.
 *
 * - Writing is opt-in: `mode:'static'` AND a writable, access-confirmed
 *   directory AND not read-only. Otherwise the result is `view-only` with a
 *   dynamic Markdown view and `content:null`; nothing may be written.
 * - A missing file is created; an unchanged managed block is a no-op
 *   (`content:null`, `writeRequired:false`); changed entries produce `update`.
 * - A same-name unmanaged/malformed file or a modified generated region is
 *   `blocked` with `content:null`; existing text is never overwritten.
 * - Handwritten text outside the markers is carried over untouched.
 */
export function planWorkIndexSync(request: WorkIndexSyncRequest): WorkIndexSyncPlan {
  const timeZone = request.timeZone ?? WORK_INDEX_DEFAULT_TIME_ZONE
  const decision = resolveWorkIndexMode(request)
  const existing = request.existing ?? null
  const normalized = normalizeEntries(request.entries, timeZone)
  const document = parseWorkIndexDocument(existing, { activeShortRefs: [...normalized.activeShortRefs] })

  if (decision.mode === 'dynamic') {
    return {
      action: 'view-only',
      mode: 'dynamic',
      reason: decision.reason,
      writeRequired: false,
      writesPerformed: 0,
      content: null,
      markdown: renderDynamicFromRows(normalized.rows, decision.reason ?? 'dynamic-mode-requested'),
      document,
      issues: [...document.issues, ...normalized.issues],
    }
  }

  if (existing === null) {
    const content = `${renderBlockFromRows(normalized.rows)}

${WORK_INDEX_NOTES_HEADING}
`
    return {
      action: 'create',
      mode: 'static',
      reason: null,
      writeRequired: true,
      writesPerformed: 0,
      content,
      markdown: content,
      document,
      issues: [...document.issues, ...normalized.issues],
    }
  }

  if (document.kind === 'unmanaged') {
    return blockedPlan('unmanaged-file', document, normalized.issues)
  }
  if (document.kind === 'malformed') {
    const unsupported = document.issues.some((item) => item.code === 'unsupported-format-version')
    return blockedPlan(unsupported ? 'unsupported-format-version' : 'invalid-markers', document, normalized.issues)
  }
  if (document.kind !== 'managed' || document.integrity !== 'valid' || document.block === null) {
    return blockedPlan('generated-region-modified', document, normalized.issues)
  }

  const nextBlock = renderBlockFromRows(normalized.rows)
  const allIssues = [...document.issues, ...normalized.issues]
  if (document.block === nextBlock) {
    return {
      action: 'noop',
      mode: 'static',
      reason: null,
      writeRequired: false,
      writesPerformed: 0,
      content: null,
      markdown: existing,
      document,
      issues: allIssues,
    }
  }
  const prefix = document.prefix ?? ''
  const suffix = document.suffix ?? ''
  const content = prefix + nextBlock + (suffix.length > 0 ? suffix : '\n')
  return {
    action: 'update',
    mode: 'static',
    reason: null,
    writeRequired: true,
    writesPerformed: 0,
    content,
    markdown: content,
    document,
    issues: allIssues,
  }
}
