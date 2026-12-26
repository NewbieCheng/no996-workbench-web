/**
 * Read-back and integrity checks for a managed project work index document.
 * Pure parser: it receives the existing Markdown text and never reads or writes
 * a file. Public callers use `parseWorkIndexDocument` from the entry module.
 */

import {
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
  WORK_INDEX_COLUMNS,
  WORK_INDEX_CONVERSATION_ACTION,
  WORK_INDEX_EMPTY_CELL,
  WORK_INDEX_END_MARKER,
  WORK_INDEX_FORMAT_VERSION,
  WORK_INDEX_RECORD_ACTION,
  issue,
  sha256Hex,
  unescapeWorkIndexCell,
} from './work-index-format.ts'
import type {
  ParsedWorkIndexRow,
  WorkIndexIssue,
  WorkIndexIssueCode,
  WorkIndexParseOptions,
  WorkIndexParsedDocument,
} from './work-index-format.ts'

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

interface ScannedLine {
  readonly text: string
  readonly start: number
  readonly end: number
}

function scanLines(content: string): ScannedLine[] {
  const lines: ScannedLine[] = []
  let cursor = 0
  while (cursor < content.length) {
    const newline = content.indexOf('\n', cursor)
    const end = newline === -1 ? content.length : newline + 1
    let text = content.slice(cursor, end)
    if (text.endsWith('\n')) text = text.slice(0, -1)
    if (text.endsWith('\r')) text = text.slice(0, -1)
    lines.push({ text, start: cursor, end })
    cursor = end
  }
  return lines
}

function splitTableRow(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null
  const inner = trimmed.slice(1, -1)
  const rawCells: string[] = []
  let current = ''
  for (let index = 0; index < inner.length; index += 1) {
    const char = inner[index]!
    if (char === '\\' && index + 1 < inner.length) {
      current += char + inner[index + 1]!
      index += 1
      continue
    }
    if (char === '|') {
      rawCells.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  rawCells.push(current.trim())
  return rawCells.map(unescapeWorkIndexCell)
}

interface ParsedRefCell {
  readonly ref: string | null
  readonly code: WorkIndexIssueCode | null
}

function parseRefCell(cell: string, action: string, empty: string): ParsedRefCell {
  if (cell === empty) return { ref: null, code: null }
  const prefix = `${action} · `
  if (!cell.startsWith(prefix)) return { ref: null, code: 'invalid-reference-cell' }
  const token = cell.slice(prefix.length)
  if (!SHORT_REF_PATTERN.test(token)) return { ref: null, code: 'invalid-short-ref' }
  return { ref: token, code: null }
}

function absentDocument(): WorkIndexParsedDocument {
  return {
    kind: 'absent',
    integrity: 'unknown',
    formatVersion: null,
    rows: [],
    issues: [],
    summary: null,
    block: null,
    prefix: null,
    suffix: null,
  }
}

/**
 * Read back an existing index document without trusting its content.
 * Same-name files without managed markers are `unmanaged`; broken marker pairs
 * are `malformed`; a changed digest/shape is `managed` + `modified`. Rows are
 * only exposed as usable references when the row itself has no issue.
 */
export function parseWorkIndexDocument(
  content: string | null | undefined,
  options: WorkIndexParseOptions = {},
): WorkIndexParsedDocument {
  if (content === null || content === undefined) return absentDocument()
  if (typeof content !== 'string') {
    return {
      ...absentDocument(),
      kind: 'unmanaged',
      issues: [issue('unmanaged-file', 'error', '同名文件不是本服务生成的作品索引，未托管也不覆盖')],
    }
  }

  const lines = scanLines(content)
  const begins: { readonly index: number; readonly version: number }[] = []
  const ends: number[] = []
  const reserved: number[] = []
  lines.forEach((line, index) => {
    if (!RESERVED_COMMENT_PATTERN.test(line.text)) return
    reserved.push(index)
    const beginMatch = BEGIN_LINE_PATTERN.exec(line.text)
    if (beginMatch !== null) {
      begins.push({ index, version: Number(beginMatch[1]) })
      return
    }
    if (END_LINE_PATTERN.test(line.text)) ends.push(index)
  })

  if (reserved.length === 0) {
    return {
      ...absentDocument(),
      kind: 'unmanaged',
      issues: [issue('unmanaged-file', 'error', '同名文件不是本服务生成的作品索引，未托管也不覆盖')],
    }
  }

  const malformed = (code: 'invalid-markers' | 'unsupported-format-version', message: string): WorkIndexParsedDocument => ({
    ...absentDocument(),
    kind: 'malformed',
    block: null,
    issues: [issue(code, 'error', message)],
  })

  if (begins.length !== 1 || ends.length !== 1 || ends[0]! <= begins[0]!.index) {
    return malformed('invalid-markers', '受管起止标记缺失、重复或顺序错误，已停止自动维护')
  }
  const beginIndex = begins[0]!.index
  const endIndex = ends[0]!
  if (begins[0]!.version !== WORK_INDEX_FORMAT_VERSION) {
    return malformed('unsupported-format-version', '索引格式版本不受支持，已停止自动维护')
  }
  const digestLine = lines[endIndex - 1]
  const hasDigestLine = endIndex - 1 > beginIndex && digestLine !== undefined && DIGEST_LINE_PATTERN.test(digestLine.text)
  for (const index of reserved) {
    if (index === beginIndex || index === endIndex) continue
    if (hasDigestLine && index === endIndex - 1) continue
    return malformed('invalid-markers', '受管区内出现未识别的保留标记，已停止自动维护')
  }

  const regionLines = lines.slice(beginIndex, endIndex + 1).map((line) => line.text)
  const block = regionLines.join('\n')
  const prefix = content.slice(0, lines[beginIndex]!.start)
  const suffix = content.slice(lines[endIndex]!.end)
  const base = {
    kind: 'managed' as const,
    formatVersion: WORK_INDEX_FORMAT_VERSION,
    block,
    prefix,
    suffix,
  }

  if (!hasDigestLine) {
    return {
      ...base,
      integrity: 'modified',
      rows: [],
      summary: null,
      issues: [issue('missing-digest', 'error', '受管区缺少校验摘要，可能已被手动修改，已停止自动覆盖')],
    }
  }
  const claimedDigest = DIGEST_LINE_PATTERN.exec(digestLine.text)![1]!
  const signedLines = regionLines.slice(0, regionLines.length - 2)
  const actualDigest = sha256Hex(signedLines.join('\n'))
  if (actualDigest !== claimedDigest) {
    return {
      ...base,
      integrity: 'modified',
      rows: [],
      summary: null,
      issues: [issue('digest-mismatch', 'error', '受管区校验摘要不一致，可能已被手动修改，已停止自动覆盖')],
    }
  }

  const rowCount = regionLines.length - 12
  const structurallyValid = rowCount >= 0
    && regionLines[1] === FIXED_NOTICE_LINES[0]
    && regionLines[2] === FIXED_NOTICE_LINES[1]
    && regionLines[3] === FIXED_NOTICE_LINES[2]
    && regionLines[4] === ''
    && regionLines[6] === ''
    && regionLines[7] === TABLE_HEADER_LINE
    && regionLines[8] === TABLE_SEPARATOR_LINE
    && regionLines[regionLines.length - 3] === ''
    && regionLines[regionLines.length - 1] === WORK_INDEX_END_MARKER
  if (!structurallyValid) {
    return {
      ...base,
      integrity: 'modified',
      rows: [],
      summary: null,
      issues: [issue('invalid-generated-structure', 'error', '受管区结构不符合当前格式，已停止自动覆盖')],
    }
  }
  const summaryMatch = SUMMARY_LINE_PATTERN.exec(regionLines[5]!)
  if (summaryMatch === null || Number(summaryMatch[1]) !== rowCount
    || (rowCount === 0 ? summaryMatch[2] !== undefined : summaryMatch[2] === undefined)) {
    return {
      ...base,
      integrity: 'modified',
      rows: [],
      summary: null,
      issues: [issue('invalid-generated-structure', 'error', '受管区摘要与表格不一致，已停止自动覆盖')],
    }
  }

  const issues: WorkIndexIssue[] = []
  const rows: ParsedWorkIndexRow[] = []
  let structuralRowError = false
  const rawLineRows = regionLines.slice(9, regionLines.length - 3)
  for (let index = 0; index < rawLineRows.length; index += 1) {
    const rowNumber = index + 1
    const cells = splitTableRow(rawLineRows[index]!)
    const rowIssues: WorkIndexIssue[] = []
    const addRowIssue = (code: WorkIndexIssueCode, message: string): void => {
      if (rowIssues.some((item) => item.code === code)) return
      rowIssues.push(issue(code, 'error', message, rowNumber))
    }
    let pageLabel = ''
    let title = ''
    let versionLabel = ''
    let updatedLabel = ''
    let workRef: string | null = null
    let conversationRef: string | null = null
    if (cells === null || cells.length !== WORK_INDEX_COLUMNS.length) {
      structuralRowError = true
      addRowIssue('invalid-field', '表格行列数不符合索引格式')
    } else {
      pageLabel = cells[0]!
      title = cells[1]!
      versionLabel = cells[2]!
      updatedLabel = cells[3]!
      if (pageLabel.length === 0 || title.length === 0) addRowIssue('invalid-field', '表格行缺少页面短名或标题')
      if (!VERSION_LABEL_PATTERN.test(versionLabel)) addRowIssue('invalid-field', '版本号格式无效')
      if (!TIME_LABEL_PATTERN.test(updatedLabel)) addRowIssue('invalid-field', '更新时间格式无效')
      const workCell = parseRefCell(cells[4]!, WORK_INDEX_RECORD_ACTION, WORK_INDEX_EMPTY_CELL)
      const conversationCell = parseRefCell(cells[5]!, WORK_INDEX_CONVERSATION_ACTION, WORK_INDEX_EMPTY_CELL)
      if (workCell.code !== null) addRowIssue(workCell.code, '作品短引用单元格格式无效或短码非法')
      if (conversationCell.code !== null) addRowIssue(conversationCell.code, '原对话短引用单元格格式无效或短码非法')
      workRef = workCell.ref
      conversationRef = conversationCell.ref
      if (conversationRef !== null && (workRef === null || conversationRef !== workRef)) {
        addRowIssue('ref-mismatch', '原对话短引用与作品版本短引用不一致，已忽略原对话引用')
        conversationRef = null
      }
    }
    if (rowIssues.some((item) => item.code === 'invalid-field' || item.code === 'invalid-reference-cell' || item.code === 'invalid-short-ref')) {
      structuralRowError = true
    }
    rows.push({
      pageLabel,
      title,
      versionLabel,
      updatedLabel,
      workRef,
      conversationRef,
      issues: rowIssues.map((item) => item.code),
      valid: rowIssues.length === 0,
    })
  }

  // Exact duplicate rows are ambiguous; every duplicate is reported.
  const seenRows = new Map<string, number[]>()
  for (let index = 0; index < rawLineRows.length; index += 1) {
    const parsed = rows[index]!
    const key = [parsed.pageLabel, parsed.title, parsed.versionLabel, parsed.updatedLabel, parsed.workRef ?? '', parsed.conversationRef ?? ''].join('\u0000')
    const list = seenRows.get(key)
    if (list === undefined) seenRows.set(key, [index])
    else list.push(index)
  }
  const rowIssueCodes = rows.map((row) => [...row.issues])
  const pushRowIssue = (index: number, code: WorkIndexIssueCode, message: string): void => {
    if (rowIssueCodes[index]!.includes(code)) return
    rowIssueCodes[index]!.push(code)
  }
  for (const list of seenRows.values()) {
    if (list.length <= 1) continue
    for (const index of list) pushRowIssue(index, 'duplicate-row', '索引表格出现完全重复的行，已拒绝这些行')
  }

  // A short reference may identify only one row's work version.
  const refUsage = new Map<string, number[]>()
  for (let index = 0; index < rows.length; index += 1) {
    const ref = rows[index]!.workRef
    if (ref === null) continue
    const list = refUsage.get(ref)
    if (list === undefined) refUsage.set(ref, [index])
    else list.push(index)
  }
  for (const list of refUsage.values()) {
    if (list.length <= 1) continue
    for (const index of list) pushRowIssue(index, 'duplicate-short-ref', '同一短引用在多行重复出现，已拒绝这些引用')
  }

  const activeRefs = options.activeShortRefs === undefined
    ? null
    : new Set(options.activeShortRefs.filter((ref): ref is string => typeof ref === 'string' && SHORT_REF_PATTERN.test(ref)))

  const finalized: ParsedWorkIndexRow[] = rows.map((row, index) => {
    const codes = rowIssueCodes[index]!
    // Any semantic issue except staleness means the generated table was
    // altered or is corrupt: the planner must stop instead of overwriting.
    const tampered = codes.some((code) => code !== 'stale-short-ref')
    // Resolve staleness after duplicate/mismatch handling, using the refs that
    // would otherwise be usable by a reader.
    let workRef = codes.length === 0 ? row.workRef : null
    let conversationRef = codes.length === 0 ? row.conversationRef : null
    if (codes.length === 0 && activeRefs !== null) {
      if (workRef !== null && !activeRefs.has(workRef)) {
        pushRowIssue(index, 'stale-short-ref', '短引用已失效或不属于当前收录范围，已拒绝该引用')
        workRef = null
        conversationRef = null
      }
    }
    const finalCodes = rowIssueCodes[index]!
    const valid = !tampered && finalCodes.length === 0
    return {
      pageLabel: row.pageLabel,
      title: row.title,
      versionLabel: row.versionLabel,
      updatedLabel: row.updatedLabel,
      workRef: valid ? workRef : null,
      conversationRef: valid ? conversationRef : null,
      issues: finalCodes,
      valid,
    }
  })

  let tamperedStructure = structuralRowError
  for (let index = 0; index < finalized.length; index += 1) {
    const row = finalized[index]!
    if (!row.valid) {
      // Staleness is a normal authorization/registry change, not tampering.
      if (row.issues.some((code) => code !== 'stale-short-ref')) tamperedStructure = true
      for (const code of row.issues) {
        const message = row.issues.length === 1 && code === 'stale-short-ref'
          ? '短引用已失效或不属于当前收录范围，已拒绝该引用'
          : code === 'duplicate-row'
            ? '索引表格出现完全重复的行，已拒绝这些行'
            : code === 'duplicate-short-ref'
              ? '同一短引用在多行重复出现，已拒绝这些引用'
              : code === 'ref-mismatch'
                ? '原对话短引用与作品版本短引用不一致，已忽略原对话引用'
                : '受管表格行的字段或引用格式无效，已停止自动覆盖'
        issues.push(issue(code, 'error', message, index + 1))
      }
    }
  }
  if (tamperedStructure) {
    issues.unshift(issue('invalid-generated-structure', 'error', '受管区表格包含损坏或冲突的内容，已停止自动覆盖'))
  }
  if (rowCount > 0) {
    const firstUpdated = finalized[0]?.updatedLabel ?? ''
    if (summaryMatch[2] !== firstUpdated) {
      tamperedStructure = true
      issues.unshift(issue('invalid-generated-structure', 'error', '受管区摘要时间与表格不一致，已停止自动覆盖'))
    }
  }

  return {
    ...base,
    integrity: tamperedStructure ? 'modified' : 'valid',
    rows: finalized,
    summary: {
      workCount: rowCount,
      updatedLabel: rowCount > 0 ? (summaryMatch[2] ?? null) : null,
    },
    issues,
  }
}
