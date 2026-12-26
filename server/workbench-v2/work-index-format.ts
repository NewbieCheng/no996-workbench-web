/**
 * Shared contract, constants and pure text helpers for the managed project
 * work index (`作品索引.md`). No file system, network or real data access.
 * The public entry module re-exports the contract and keeps this split
 * internal to the implementation.
 */

import { createHash } from 'node:crypto'

export const WORK_INDEX_FILE_NAME = '作品索引.md' as const
export const WORK_INDEX_FORMAT_VERSION = 1
export const WORK_INDEX_BEGIN_MARKER = '<!-- no996:work-index:begin v1 -->'
export const WORK_INDEX_END_MARKER = '<!-- no996:work-index:end -->'
export const WORK_INDEX_NOTES_HEADING = '## 我的备注'
export const WORK_INDEX_DEFAULT_TIME_ZONE = 'Asia/Shanghai'
export const WORK_INDEX_COLUMNS = [
  '页面短名',
  '标题',
  '版本',
  '更新时间',
  '作品短引用',
  '原对话短引用',
] as const
export const WORK_INDEX_RECORD_ACTION = '打开' as const
export const WORK_INDEX_CONVERSATION_ACTION = '查看' as const
export const WORK_INDEX_EMPTY_CELL = '—' as const

const FIXED_NOTICE_LINES = [
  '> 本区由「不加班 AI 工作台」自动生成并维护，仅列出已确认收录、可对目录读者展示的作品版本。',
  '> 请勿手动修改起止标记之间的内容；个人备注请写在标记之外，重新生成时会原样保留。',
  '> 短引用仅用于受控定位，不授予权限；打开作品或查看原对话前会重新校验。',
] as const
const TABLE_HEADER_LINE = `| ${WORK_INDEX_COLUMNS.join(' | ')} |`
const TABLE_SEPARATOR_LINE = `| ${WORK_INDEX_COLUMNS.map(() => '---').join(' | ')} |`
const SHORT_REF_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{1,23}$/
const DIGEST_LINE_PATTERN = /^<!-- no996:work-index:digest sha256:([0-9a-f]{64}) -->$/
const RESERVED_COMMENT_PATTERN = /^<!--\s*no996:work-index:/
const BEGIN_LINE_PATTERN = /^<!--\s*no996:work-index:begin\s+v(\d+)\s*-->$/
const END_LINE_PATTERN = /^<!--\s*no996:work-index:end\s*-->$/
const SUMMARY_LINE_PATTERN = /^已收录 (\d+) 件作品(?:，最近更新于 (\d{2}-\d{2} \d{2}:\d{2}))?。$/
const VERSION_LABEL_PATTERN = /^V[1-9]\d{0,5}$/
const TIME_LABEL_PATTERN = /^\d{2}-\d{2} \d{2}:\d{2}$/
/** Markdown special characters neutralized inside one table cell. */
const MARKDOWN_CELL_SPECIAL = /[\\`*_[\]<>|~]/g

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/** One trusted inclusion row supplied by the caller (already permission-filtered). */
export interface WorkIndexEntry {
  /** Stable work identity; used only for in-memory de-duplication, never rendered. */
  readonly documentId: string
  /** Stable version identity; used only for ordering ties, never rendered. */
  readonly versionId: string
  /** Human-readable page name, for example「营销海报」. */
  readonly pageLabel?: string | null
  /** User-facing work title; never a file, document or session identifier. */
  readonly title?: string | null
  /** Trusted 1-based version ordinal rendered as V1, V2, ... */
  readonly versionOrdinal: number
  /** Last saved time as a finite epoch-millisecond timestamp. */
  readonly updatedAt: number
  /** Source-issued short reference for this work version, e.g. R17; never invented. */
  readonly workShortRef?: string | null
  /** Source-issued short reference for its verified main conversation, or null. */
  readonly conversationShortRef?: string | null
}

export interface WorkIndexRenderOptions {
  /** Explicit IANA time zone used for the `MM-DD HH:mm` time column. */
  readonly timeZone?: string
}

export interface WorkIndexParseOptions {
  /**
   * Short references the source currently accepts. When supplied, references
   * in the document that are no longer active are reported as stale and are
   * not exposed as usable row references.
   */
  readonly activeShortRefs?: readonly string[]
}

export type WorkIndexIssueCode =
  | 'unmanaged-file'
  | 'invalid-markers'
  | 'unsupported-format-version'
  | 'missing-digest'
  | 'digest-mismatch'
  | 'invalid-generated-structure'
  | 'invalid-field'
  | 'invalid-reference-cell'
  | 'invalid-short-ref'
  | 'duplicate-row'
  | 'duplicate-short-ref'
  | 'ref-mismatch'
  | 'stale-short-ref'
  | 'invalid-entry'
  | 'duplicate-work'
  | 'conversation-without-work-ref'

export interface WorkIndexIssue {
  readonly code: WorkIndexIssueCode
  readonly severity: 'error' | 'warning'
  readonly message: string
  /** 1-based data row index for document diagnostics. */
  readonly row?: number
}

export type WorkIndexDocumentKind = 'absent' | 'unmanaged' | 'malformed' | 'managed'
export type WorkIndexIntegrity = 'valid' | 'modified' | 'unknown'

export interface ParsedWorkIndexRow {
  readonly pageLabel: string
  readonly title: string
  readonly versionLabel: string
  readonly updatedLabel: string
  /** Usable work short reference, or null when absent/invalid/duplicated/stale. */
  readonly workRef: string | null
  /** Usable conversation short reference; only present when it equals the work ref. */
  readonly conversationRef: string | null
  readonly issues: readonly WorkIndexIssueCode[]
  /** True when the row may be used as-is for display and controlled actions. */
  readonly valid: boolean
}

export interface WorkIndexSummary {
  readonly workCount: number
  readonly updatedLabel: string | null
}

export interface WorkIndexParsedDocument {
  readonly kind: WorkIndexDocumentKind
  readonly integrity: WorkIndexIntegrity
  readonly formatVersion: number | null
  readonly rows: readonly ParsedWorkIndexRow[]
  readonly issues: readonly WorkIndexIssue[]
  readonly summary: WorkIndexSummary | null
  /** Normalized managed block (begin marker through end marker), when present. */
  readonly block: string | null
  /** Text before the begin marker, preserved verbatim on update. */
  readonly prefix: string | null
  /** Text after the end marker, preserved verbatim on update. */
  readonly suffix: string | null
}

export type WorkIndexViewOnlyReason =
  | 'read-only'
  | 'dynamic-mode-requested'
  | 'directory-not-writable'
  | 'access-unconfirmed'

export type WorkIndexBlockReason =
  | 'unmanaged-file'
  | 'invalid-markers'
  | 'unsupported-format-version'
  | 'generated-region-modified'

export interface WorkIndexSyncCapabilities {
  /** Static writing is opt-in; omitted or dynamic never writes. */
  readonly mode?: 'static' | 'dynamic'
  readonly readOnly?: boolean
  readonly directoryWritable?: boolean
  readonly accessConfirmed?: boolean
  readonly timeZone?: string
}

export interface WorkIndexSyncRequest extends WorkIndexSyncCapabilities {
  /** Current file text, or null/undefined when the managed file does not exist. */
  readonly existing: string | null | undefined
  readonly entries: readonly WorkIndexEntry[]
}

export type WorkIndexSyncAction = 'create' | 'update' | 'noop' | 'blocked' | 'view-only'

export interface WorkIndexSyncPlan {
  readonly action: WorkIndexSyncAction
  readonly mode: 'static' | 'dynamic'
  readonly reason: WorkIndexViewOnlyReason | WorkIndexBlockReason | null
  /** True only for `create` and `update`: the caller may perform one CAS write. */
  readonly writeRequired: boolean
  /** Always 0: this module has no file-system side effects. */
  readonly writesPerformed: 0
  /** Content to write when `writeRequired`; otherwise null. */
  readonly content: string | null
  /** Readable Markdown: dynamic view, no-op document, planned content, or null when blocked. */
  readonly markdown: string | null
  readonly document: WorkIndexParsedDocument
  readonly issues: readonly WorkIndexIssue[]
}

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Escape Markdown/table special characters inside one table cell. */
export function escapeWorkIndexCell(value: string): string {
  return value.replace(MARKDOWN_CELL_SPECIAL, (char) => `\\${char}`)
}

function unescapeWorkIndexCell(value: string): string {
  return value.replace(/\\(.)/g, '$1')
}

function issue(code: WorkIndexIssueCode, severity: 'error' | 'warning', message: string, row?: number): WorkIndexIssue {
  return row === undefined ? { code, severity, message } : { code, severity, message, row }
}

function normalizeShortRef(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return SHORT_REF_PATTERN.test(trimmed) ? trimmed : null
}

/** Format a finite epoch-millisecond timestamp as `MM-DD HH:mm` in an explicit IANA zone. */
export function formatWorkIndexTime(
  timestamp: number,
  timeZone: string = WORK_INDEX_DEFAULT_TIME_ZONE,
): string {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) {
    throw new RangeError('时间戳必须是有限数字')
  }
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
    throw new RangeError('无效的 IANA 时区')
  }
  const parts: Record<string, string> = {}
  for (const part of formatter.formatToParts(new Date(timestamp))) {
    if (part.type !== 'literal') parts[part.type] = part.value
  }
  return `${parts.month ?? '01'}-${parts.day ?? '01'} ${parts.hour ?? '00'}:${parts.minute ?? '00'}`
}

// Internal helpers shared with the parser and document planner. The entry
// module re-exports only its original public surface from this module.
export {
  BEGIN_LINE_PATTERN,
  DIGEST_LINE_PATTERN,
  END_LINE_PATTERN,
  FIXED_NOTICE_LINES,
  RESERVED_COMMENT_PATTERN,
  SHORT_REF_PATTERN,
  SUMMARY_LINE_PATTERN,
  TABLE_HEADER_LINE,
  TABLE_SEPARATOR_LINE,
  TIME_LABEL_PATTERN,
  VERSION_LABEL_PATTERN,
  compareText,
  isPositiveInteger,
  isRecord,
  issue,
  normalizeShortRef,
  sha256Hex,
  unescapeWorkIndexCell,
}