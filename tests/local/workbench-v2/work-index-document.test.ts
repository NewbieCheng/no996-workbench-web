import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { studioPageLabel, studioWorkTitle } from '../../../shared/studio-work-label.ts'
import {
  WORK_INDEX_BEGIN_MARKER,
  WORK_INDEX_DEFAULT_TIME_ZONE,
  WORK_INDEX_EMPTY_CELL,
  WORK_INDEX_END_MARKER,
  WORK_INDEX_NOTES_HEADING,
  escapeWorkIndexCell,
  formatWorkIndexTime,
  parseWorkIndexDocument,
  planWorkIndexSync,
  renderWorkIndexDocument,
  renderWorkIndexDynamicView,
  renderWorkIndexManagedBlock,
  resolveWorkIndexMode,
  type WorkIndexEntry,
  type WorkIndexSyncCapabilities,
} from '../../../server/workbench-v2/work-index-document.ts'

const T1 = Date.UTC(2026, 11, 26, 4, 30) // 12-26 12:30 Asia/Shanghai
const T2 = Date.UTC(2026, 11, 26, 4, 34) // 12-26 12:34 Asia/Shanghai
const STATIC: WorkIndexSyncCapabilities = {
  mode: 'static',
  readOnly: false,
  directoryWritable: true,
  accessConfirmed: true,
  timeZone: WORK_INDEX_DEFAULT_TIME_ZONE,
}
const PRIVATE_IDS = ['doc-internal-0001', 'ver-internal-0001', 'doc-internal-0002', 'ver-internal-0002']

function entries(): WorkIndexEntry[] {
  return [
    {
      documentId: PRIVATE_IDS[0],
      versionId: PRIVATE_IDS[1],
      pageLabel: '营销海报',
      title: '春茶上新',
      versionOrdinal: 3,
      updatedAt: T1,
      workShortRef: 'R17',
      conversationShortRef: 'R17',
    },
    {
      documentId: PRIVATE_IDS[2],
      versionId: PRIVATE_IDS[3],
      pageLabel: '公众号',
      title: '第一杯春茶',
      versionOrdinal: 1,
      updatedAt: T2,
      workShortRef: 'R18',
      conversationShortRef: null,
    },
  ]
}

/** Recompute the test-file digest, simulating a knowledgeable manual edit. */
function reDigest(content: string): string {
  const lines = content.split('\n')
  const begin = lines.indexOf(WORK_INDEX_BEGIN_MARKER)
  const end = lines.indexOf(WORK_INDEX_END_MARKER)
  assert.ok(begin >= 0 && end > begin, 'fixture must contain one managed block')
  const digestIndex = end - 1
  assert.match(lines[digestIndex] ?? '', /^<!-- no996:work-index:digest sha256:[0-9a-f]{64} -->$/)
  const digest = createHash('sha256').update(lines.slice(begin, digestIndex).join('\n'), 'utf8').digest('hex')
  lines[digestIndex] = `<!-- no996:work-index:digest sha256:${digest} -->`
  return lines.join('\n')
}

function lineWith(content: string, needle: string): number {
  return content.split('\n').findIndex((line) => line.includes(needle))
}

test('renders a managed project table with fixed header, markers and only display-safe cells', () => {
  const content = renderWorkIndexDocument(entries())
  assert.ok(content.startsWith(WORK_INDEX_BEGIN_MARKER))
  assert.ok(content.includes(WORK_INDEX_END_MARKER))
  assert.ok(content.indexOf(WORK_INDEX_BEGIN_MARKER) < content.indexOf(WORK_INDEX_END_MARKER))
  assert.ok(content.includes('| 页面短名 | 标题 | 版本 | 更新时间 | 作品短引用 | 原对话短引用 |'))
  assert.ok(content.includes('| 营销海报 | 春茶上新 | V3 | 12-26 12:30 | 打开 · R17 | 查看 · R17 |'))
  assert.ok(content.includes('| 公众号 | 第一杯春茶 | V1 | 12-26 12:34 | 打开 · R18 | — |'))
  assert.ok(content.includes('已收录 2 件作品，最近更新于 12-26 12:34。'))
  assert.ok(content.includes('请勿手动修改起止标记之间的内容'))
  assert.ok(content.includes(WORK_INDEX_NOTES_HEADING))
  for (const id of PRIVATE_IDS) assert.ok(!content.includes(id), 'internal IDs must never be rendered')
  assert.ok(!/https?:\/\//.test(content))
  assert.ok(!/[A-Za-z]:\\/.test(content))
  // Newest first, deterministic.
  assert.ok(content.indexOf('第一杯春茶') < content.indexOf('春茶上新'))
})

test('time formatting uses the explicit IANA zone, not the host clock zone', () => {
  assert.equal(formatWorkIndexTime(T1, 'Asia/Shanghai'), '12-26 12:30')
  assert.equal(formatWorkIndexTime(T1, 'UTC'), '12-26 04:30')
  assert.throws(() => formatWorkIndexTime(T1, 'Not/AZone'), RangeError)
  assert.throws(() => formatWorkIndexTime(Number.NaN), RangeError)
  const utc = renderWorkIndexManagedBlock([{
    documentId: 'd', versionId: 'v', pageLabel: '海报', title: '茶',
    versionOrdinal: 1, updatedAt: T1, workShortRef: 'R1',
  }], { timeZone: 'UTC' })
  assert.ok(utc.includes('| 海报 | 茶 | V1 | 12-26 04:30 | 打开 · R1 | — |'))
})

test('escapes Markdown special characters and round-trips the exact display labels', () => {
  const rawTitle = '春茶 \\ *上新* | [限时] <b> `促` _v_ ~x~'
  const rawPage = '海报|加急'
  assert.ok([...rawTitle].length <= 32)
  assert.equal(studioWorkTitle(rawTitle), rawTitle)
  const entry: WorkIndexEntry = {
    documentId: 'private-doc', versionId: 'private-ver',
    pageLabel: rawPage, title: rawTitle, versionOrdinal: 7, updatedAt: T1,
    workShortRef: 'R_17', conversationShortRef: 'R_17',
  }
  const content = renderWorkIndexDocument([entry])
  const row = content.split('\n').find((line) => line.includes('R'))!
  for (const escaped of ['\\|', '\\*', '\\[', '\\<', '\\`', '\\_', '\\~', '\\\\']) {
    assert.ok(row.includes(escaped), `row should escape ${escaped}`)
  }
  assert.ok(!row.includes('private-doc'))
  assert.ok(!row.includes('private-ver'))
  const parsed = parseWorkIndexDocument(content, { activeShortRefs: ['R_17'] })
  assert.equal(parsed.integrity, 'valid')
  assert.equal(parsed.rows.length, 1)
  assert.equal(parsed.rows[0]!.pageLabel, studioPageLabel(rawPage))
  assert.equal(parsed.rows[0]!.title, studioWorkTitle(rawTitle))
  assert.equal(parsed.rows[0]!.workRef, 'R_17')
  assert.equal(parsed.rows[0]!.conversationRef, 'R_17')
  assert.equal(parsed.rows[0]!.valid, true)
  assert.equal(escapeWorkIndexCell('a|b'), 'a\\|b')
  // Control characters and overlong labels are flattened by shared studio labels.
  const dirty = renderWorkIndexDocument([{
    documentId: 'd2', versionId: 'v2', pageLabel: '\n', title: `春茶\u202e\n${'很长'.repeat(40)}`,
    versionOrdinal: 1, updatedAt: T1,
  }])
  const dirtyParsed = parseWorkIndexDocument(dirty)
  assert.equal(dirtyParsed.rows[0]!.pageLabel, '创作')
  assert.equal(dirtyParsed.rows[0]!.title, studioWorkTitle(`春茶\u202e\n${'很长'.repeat(40)}`))
  assert.ok([...dirtyParsed.rows[0]!.title].length <= 32)
  assert.ok(!dirty.includes('\u202e'))
})

test('creates with explicit static capability and otherwise only returns a non-writing view', () => {
  const created = planWorkIndexSync({ existing: null, entries: entries(), ...STATIC })
  assert.equal(created.action, 'create')
  assert.equal(created.mode, 'static')
  assert.equal(created.writeRequired, true)
  assert.equal(created.writesPerformed, 0)
  assert.equal(created.content, renderWorkIndexDocument(entries()))
  assert.equal(created.markdown, created.content)
  assert.ok(created.content!.endsWith(`${WORK_INDEX_NOTES_HEADING}\n`))

  const cases: Array<[WorkIndexSyncCapabilities, 'read-only' | 'dynamic-mode-requested' | 'directory-not-writable' | 'access-unconfirmed']> = [
    [{ ...STATIC, readOnly: true }, 'read-only'],
    [{}, 'dynamic-mode-requested'],
    [{ ...STATIC, mode: 'dynamic' }, 'dynamic-mode-requested'],
    [{ ...STATIC, directoryWritable: false }, 'directory-not-writable'],
    [{ ...STATIC, accessConfirmed: false }, 'access-unconfirmed'],
  ]
  for (const [caps, expectedReason] of cases) {
    const plan = planWorkIndexSync({ existing: created.content, entries: entries(), ...caps })
    assert.equal(plan.action, 'view-only', expectedReason)
    assert.equal(plan.mode, 'dynamic', expectedReason)
    assert.equal(plan.reason, expectedReason, expectedReason)
    assert.equal(plan.writeRequired, false, expectedReason)
    assert.equal(plan.content, null, expectedReason)
    assert.equal(plan.writesPerformed, 0, expectedReason)
    assert.ok(plan.markdown!.includes('不会写入'), expectedReason)
    assert.ok(!plan.markdown!.includes(WORK_INDEX_BEGIN_MARKER), expectedReason)
    assert.ok(!plan.markdown!.includes(WORK_INDEX_END_MARKER), expectedReason)
    assert.ok(plan.markdown!.includes('春茶上新'), expectedReason)
    assert.equal(resolveWorkIndexMode(caps).reason, expectedReason)
  }

  // A read-only request on an existing managed file must not echo a writable plan.
  const readonly = planWorkIndexSync({
    existing: created.content, entries: entries(), ...STATIC, readOnly: true,
  })
  assert.equal(readonly.action, 'view-only')
  assert.equal(readonly.content, null)
  assert.match(readonly.markdown!, /当前知识库为只读/)
  assert.ok(readonly.markdown!.includes('已收录 2 件作品，最近更新于 12-26 12:34。'))
  for (const id of PRIVATE_IDS) assert.ok(!readonly.markdown!.includes(id))

  const dynamic = renderWorkIndexDynamicView(entries(), { timeZone: 'Asia/Shanghai' })
  assert.ok(dynamic.includes('不会写入'))
  assert.ok(!dynamic.includes('no996:work-index'))
  assert.ok(dynamic.includes('| 营销海报 | 春茶上新 | V3 | 12-26 12:30 | 打开 · R17 | 查看 · R17 |'))
  assert.equal(resolveWorkIndexMode(STATIC).mode, 'static')
})

test('no-op when entries are unchanged and update when they change, preserving handwritten notes verbatim', () => {
  const first = planWorkIndexSync({ existing: null, entries: entries(), ...STATIC })
  const created = first.content!
  const prefix = '> 用户手写前言：这段在标记之外。\n\n'
  const suffix = '\n\n## 我的备注\n\n- 保留这段 *原文*，不要改写 `代码`。\n'
  const existing = `${prefix}${created.trimEnd()}${suffix}`

  const same = planWorkIndexSync({ existing, entries: entries(), ...STATIC })
  assert.equal(same.action, 'noop')
  assert.equal(same.writeRequired, false)
  assert.equal(same.content, null)
  assert.equal(same.markdown, existing)
  assert.equal(same.writesPerformed, 0)
  assert.equal(same.document.kind, 'managed')
  assert.equal(same.document.integrity, 'valid')
  assert.ok(same.document.prefix!.includes('用户手写前言'))
  assert.ok(same.document.suffix!.includes('保留这段 *原文*'))

  const changedEntries = entries().map((entry, index) => index === 0
    ? { ...entry, title: '春茶上新（修订）', versionOrdinal: 4, updatedAt: T2 + 60_000, workShortRef: 'R19', conversationShortRef: 'R19' }
    : entry)
  const updated = planWorkIndexSync({ existing, entries: changedEntries, ...STATIC })
  assert.equal(updated.action, 'update')
  assert.equal(updated.writeRequired, true)
  assert.equal(updated.writesPerformed, 0)
  assert.ok(updated.content!.startsWith(prefix), 'handwritten prefix is preserved byte for byte')
  assert.ok(updated.content!.endsWith(suffix), 'handwritten suffix has not changed')
  assert.ok(updated.content!.includes('| 营销海报 | 春茶上新（修订） | V4 | 12-26 12:35 | 打开 · R19 | 查看 · R19 |'))
  assert.ok(!updated.content!.includes('R17'))
  assert.ok(!updated.content!.includes(PRIVATE_IDS[0]))

  const settled = planWorkIndexSync({ existing: updated.content, entries: changedEntries, ...STATIC })
  assert.equal(settled.action, 'noop')
  assert.equal(settled.content, null)
  assert.equal(settled.markdown, updated.content)
  assert.equal(settled.document.integrity, 'valid')

  // Removing a work is a normal update, not a blocked conflict.
  const removed = planWorkIndexSync({ existing: updated.content, entries: [changedEntries[0]!], ...STATIC })
  assert.equal(removed.action, 'update')
  assert.ok(!removed.content!.includes('第一杯春茶'))
  assert.ok(removed.content!.endsWith(suffix))
})

test('empty project renders a valid empty table and stays a no-op on repeat', () => {
  const created = planWorkIndexSync({ existing: null, entries: [], ...STATIC })
  assert.equal(created.action, 'create')
  assert.ok(created.content!.includes('已收录 0 件作品。'))
  assert.ok(created.content!.includes(`| 页面短名 | 标题 | 版本 | 更新时间 | 作品短引用 | 原对话短引用 |`))
  const parsed = parseWorkIndexDocument(created.content)
  assert.equal(parsed.kind, 'managed')
  assert.equal(parsed.integrity, 'valid')
  assert.deepEqual(parsed.rows, [])
  assert.deepEqual(parsed.summary, { workCount: 0, updatedLabel: null })
  const again = planWorkIndexSync({ existing: created.content, entries: [], ...STATIC })
  assert.equal(again.action, 'noop')
  assert.equal(again.content, null)
})

test('never treats a same-name unmanaged file as managed, including empty files', () => {
  for (const existing of ['# 私人笔记\n\n我自己的内容，不能覆盖。\n', '', '\r\n', '| 页面 | 标题 |\n|---|---|\n| 海报 | 茶 |\n']) {
    const parsed = parseWorkIndexDocument(existing)
    assert.equal(parsed.kind, 'unmanaged')
    assert.equal(parsed.integrity, 'unknown')
    assert.ok(parsed.issues.some((item) => item.code === 'unmanaged-file'))
    assert.deepEqual(parsed.rows, [])
    const plan = planWorkIndexSync({ existing, entries: entries(), ...STATIC })
    assert.equal(plan.action, 'blocked')
    assert.equal(plan.reason, 'unmanaged-file')
    assert.equal(plan.content, null)
    assert.equal(plan.markdown, null)
    assert.equal(plan.writeRequired, false)
    assert.equal(plan.writesPerformed, 0)
  }
})

test('blocks when the generated region is manually edited or markers/digest are broken', () => {
  const created = renderWorkIndexDocument(entries())

  const handEdited = created.replace('| 营销海报 | 春茶上新 | V3 |', '| 营销海报 | 被手改 | V3 |')
  assert.notEqual(handEdited, created)
  const editedParse = parseWorkIndexDocument(handEdited, { activeShortRefs: ['R17', 'R18'] })
  assert.equal(editedParse.kind, 'managed')
  assert.equal(editedParse.integrity, 'modified')
  assert.deepEqual(editedParse.rows, [])
  assert.ok(editedParse.issues.some((item) => item.code === 'digest-mismatch'))
  const blocked = planWorkIndexSync({ existing: handEdited, entries: entries(), ...STATIC })
  assert.equal(blocked.action, 'blocked')
  assert.equal(blocked.reason, 'generated-region-modified')
  assert.equal(blocked.content, null)
  assert.equal(blocked.markdown, null)
  assert.equal(blocked.document.integrity, 'modified')

  const noDigest = created.split('\n').filter((line) => !line.includes('no996:work-index:digest')).join('\n')
  const missing = parseWorkIndexDocument(noDigest)
  assert.equal(missing.integrity, 'modified')
  assert.ok(missing.issues.some((item) => item.code === 'missing-digest'))
  assert.equal(planWorkIndexSync({ existing: noDigest, entries: entries(), ...STATIC }).reason, 'generated-region-modified')

  const doubleEnd = `${created}\n${WORK_INDEX_END_MARKER}\n`
  const brokenMarkers = parseWorkIndexDocument(doubleEnd)
  assert.equal(brokenMarkers.kind, 'malformed')
  assert.ok(brokenMarkers.issues.some((item) => item.code === 'invalid-markers'))
  assert.equal(planWorkIndexSync({ existing: doubleEnd, entries: entries(), ...STATIC }).reason, 'invalid-markers')

  const noEnd = created.replace(WORK_INDEX_END_MARKER, '')
  assert.equal(parseWorkIndexDocument(noEnd).kind, 'malformed')
  assert.equal(planWorkIndexSync({ existing: noEnd, entries: entries(), ...STATIC }).action, 'blocked')

  const future = created.replace('begin v1', 'begin v2')
  const futureParse = parseWorkIndexDocument(future)
  assert.equal(futureParse.kind, 'malformed')
  assert.ok(futureParse.issues.some((item) => item.code === 'unsupported-format-version'))
  const futurePlan = planWorkIndexSync({ existing: future, entries: entries(), ...STATIC })
  assert.equal(futurePlan.reason, 'unsupported-format-version')
  assert.equal(futurePlan.content, null)

  // A reserved marker appearing in handwritten notes outside the block is unsafe to manage.
  const markerInNotes = `${created}\n<!-- no996:work-index:future -->\n`
  assert.equal(parseWorkIndexDocument(markerInNotes).kind, 'malformed')

  // Editing only handwritten text outside the markers is allowed and stays a no-op.
  const notesEdited = `${created}\n我的备注已经修改。\n`
  const notesPlan = planWorkIndexSync({ existing: notesEdited, entries: entries(), ...STATIC })
  assert.equal(notesPlan.action, 'noop')
  assert.equal(notesPlan.markdown, notesEdited)
})

test('detects duplicate or malformed references even if the file checksum was recomputed', () => {
  const base = renderWorkIndexDocument(entries())
  const duplicate = reDigest(base.split('\n').map((line) => (
    line.includes('第一杯春茶') ? line.replaceAll('R18', 'R17') : line
  )).join('\n'))
  const duplicateParsed = parseWorkIndexDocument(duplicate, { activeShortRefs: ['R17'] })
  assert.equal(duplicateParsed.integrity, 'modified')
  assert.ok(duplicateParsed.issues.some((item) => item.code === 'duplicate-short-ref'))
  for (const row of duplicateParsed.rows) {
    assert.equal(row.valid, false)
    assert.equal(row.workRef, null)
    assert.equal(row.conversationRef, null)
  }
  const duplicatePlan = planWorkIndexSync({ existing: duplicate, entries: entries(), ...STATIC })
  assert.equal(duplicatePlan.action, 'blocked')
  assert.equal(duplicatePlan.content, null)

  const mismatch = reDigest(base.split('\n').map((line) => (
    line.includes('春茶上新') ? line.replace('查看 · R17', '查看 · R18') : line
  )).join('\n'))
  const mismatchParsed = parseWorkIndexDocument(mismatch, { activeShortRefs: ['R17', 'R18'] })
  assert.equal(mismatchParsed.integrity, 'modified')
  assert.ok(mismatchParsed.issues.some((item) => item.code === 'ref-mismatch'))
  assert.equal(mismatchParsed.rows.find((row) => row.title === '春茶上新')!.conversationRef, null)
  assert.equal(mismatchParsed.rows.find((row) => row.title === '春茶上新')!.workRef, null)

  const badCell = reDigest(base.split('\n').map((line) => (
    line.includes('春茶上新') ? line.replace('打开 · R17', '打开 R17') : line
  )).join('\n'))
  const badCellParsed = parseWorkIndexDocument(badCell)
  assert.equal(badCellParsed.integrity, 'modified')
  assert.ok(badCellParsed.issues.some((item) => item.code === 'invalid-reference-cell'))
  assert.equal(badCellParsed.rows.find((row) => row.title === '春茶上新')!.workRef, null)
  assert.equal(planWorkIndexSync({ existing: badCell, entries: entries(), ...STATIC }).action, 'blocked')

  const badRef = reDigest(base.split('\n').map((line) => (
    line.includes('春茶上新') ? line.replaceAll('R17', 'not a ref!') : line
  )).join('\n'))
  const badRefParsed = parseWorkIndexDocument(badRef)
  assert.equal(badRefParsed.integrity, 'modified')
  assert.ok(badRefParsed.issues.some((item) => item.code === 'invalid-short-ref'))

  const duplicateRow = (() => {
    const lines = base.split('\n')
    const rowIndex = lineWith(base, '春茶上新')
    lines.splice(rowIndex, 0, lines[rowIndex]!)
    const withRow = lines.join('\n').replace('已收录 2 件作品', '已收录 3 件作品')
    return reDigest(withRow)
  })()
  const dupRowParsed = parseWorkIndexDocument(duplicateRow)
  assert.equal(dupRowParsed.integrity, 'modified')
  assert.ok(dupRowParsed.issues.some((item) => item.code === 'duplicate-row'))
  assert.equal(dupRowParsed.rows.filter((row) => row.issues.includes('duplicate-row')).length, 2)

  const badSummary = reDigest(base.replace('已收录 2 件作品', '已收录 9 件作品'))
  const summaryParsed = parseWorkIndexDocument(badSummary)
  assert.equal(summaryParsed.integrity, 'modified')
  assert.ok(summaryParsed.issues.some((item) => item.code === 'invalid-generated-structure'))
  assert.deepEqual(summaryParsed.rows, [])
})

test('reports stale references but still lets a normal sync clean the managed rows', () => {
  const created = renderWorkIndexDocument(entries())
  const stale = parseWorkIndexDocument(created, { activeShortRefs: ['R17'] })
  assert.equal(stale.kind, 'managed')
  assert.equal(stale.integrity, 'valid')
  const withdrawn = stale.rows.find((row) => row.title === '第一杯春茶')!
  assert.equal(withdrawn.valid, false)
  assert.deepEqual(withdrawn.issues, ['stale-short-ref'])
  assert.equal(withdrawn.workRef, null)
  assert.equal(withdrawn.conversationRef, null)
  assert.ok(stale.issues.some((item) => item.code === 'stale-short-ref' && item.row === 1))
  assert.equal(stale.rows.find((row) => row.title === '春茶上新')!.valid, true)

  const cleaned = planWorkIndexSync({ existing: created, entries: [entries()[0]!], ...STATIC })
  assert.equal(cleaned.action, 'update')
  assert.equal(cleaned.writeRequired, true)
  assert.ok(cleaned.content!.includes('打开 · R17'))
  assert.ok(!cleaned.content!.includes('第一杯春茶'))
  assert.ok(!cleaned.content!.includes('R18'))
  const reparsed = parseWorkIndexDocument(cleaned.content, { activeShortRefs: ['R17'] })
  assert.equal(reparsed.integrity, 'valid')
  assert.equal(reparsed.rows.length, 1)
  assert.equal(reparsed.rows[0]!.valid, true)
  assert.ok(!reparsed.issues.some((item) => item.code === 'stale-short-ref'))
  assert.equal(planWorkIndexSync({ existing: cleaned.content, entries: [entries()[0]!], ...STATIC }).action, 'noop')
})

test('de-duplicates works by stable ID, keeps the latest version and rejects invalid entries/refs', () => {
  const t0 = T1 - 60_000
  const messy = [
    {
      documentId: 'doc-a', versionId: 'ver-a1', pageLabel: '营销海报', title: '旧版标题',
      versionOrdinal: 1, updatedAt: t0, workShortRef: 'R01', conversationShortRef: 'R01',
    },
    {
      documentId: 'doc-a', versionId: 'ver-a2', pageLabel: '营销海报', title: '春茶上新',
      versionOrdinal: 3, updatedAt: T1, workShortRef: 'R17', conversationShortRef: 'R17',
    },
    {
      documentId: 'doc-b', versionId: 'ver-b1', pageLabel: '公众号', title: '第一杯春茶',
      versionOrdinal: 1, updatedAt: T2, workShortRef: 'R18', conversationShortRef: 'R18',
    },
    {
      documentId: 'doc-dupe-work', versionId: 'ver-dupe-work', pageLabel: '海报', title: '重复短码',
      versionOrdinal: 1, updatedAt: T1, workShortRef: 'R18', conversationShortRef: 'R18',
    },
    {
      documentId: 'doc-bad-ref', versionId: 'ver-bad-ref', pageLabel: '文案', title: '坏短码',
      versionOrdinal: 1, updatedAt: T1, workShortRef: 'bad ref!', conversationShortRef: 'R19',
    },
    {
      documentId: 'doc-mismatch', versionId: 'ver-mismatch', pageLabel: '文案', title: '不一致',
      versionOrdinal: 1, updatedAt: T1, workShortRef: 'R20', conversationShortRef: 'R21',
    },
    null,
    { documentId: 'doc-missing-version', versionId: '', pageLabel: '海报', title: '缺版本', versionOrdinal: 1, updatedAt: T1 },
    { documentId: 'doc-bad-ordinal', versionId: 'ver-c', pageLabel: '海报', title: '坏序号', versionOrdinal: 0, updatedAt: T1 },
    { documentId: 'doc-bad-time', versionId: 'ver-d', pageLabel: '海报', title: '坏时间', versionOrdinal: 1, updatedAt: Number.NaN },
  ] as unknown as readonly WorkIndexEntry[]
  const plan = planWorkIndexSync({ existing: null, entries: messy, ...STATIC })
  assert.equal(plan.action, 'create')
  assert.equal(plan.writeRequired, true)
  const codes = plan.issues.map((item) => item.code)
  assert.ok(codes.includes('duplicate-work'))
  assert.ok(codes.includes('duplicate-short-ref'))
  assert.ok(codes.includes('invalid-short-ref'))
  assert.ok(codes.includes('conversation-without-work-ref'))
  assert.ok(codes.includes('ref-mismatch'))
  assert.ok(codes.filter((code) => code === 'invalid-entry').length >= 4)
  assert.ok(!plan.content!.includes('旧版标题'), 'older version of the same work is replaced')
  assert.ok(!plan.content!.includes('R01'))
  assert.ok(!plan.content!.includes('bad ref!'))
  assert.ok(!plan.content!.includes('not a ref'))
  const rows = parseWorkIndexDocument(plan.content).rows
  assert.equal(rows.length, 5)
  assert.ok(rows.some((row) => row.title === '春茶上新' && row.versionLabel === 'V3' && row.workRef === 'R17'))
  // Two works requested R18, so neither keeps it.
  const dupes = rows.filter((row) => ['第一杯春茶', '重复短码'].includes(row.title))
  for (const row of dupes) {
    assert.equal(row.workRef, null)
    assert.equal(row.conversationRef, null)
  }
  assert.equal(rows.find((row) => row.title === '坏短码')!.workRef, null)
  assert.equal(rows.find((row) => row.title === '不一致')!.workRef, 'R20')
  assert.equal(rows.find((row) => row.title === '不一致')!.conversationRef, null)
  assert.ok(rows.find((row) => row.title === '不一致')!.valid)
})

test('handles CRLF input equivalently and does not rewrite a matching managed block', () => {
  const created = renderWorkIndexDocument(entries())
  const crlf = created.replace(/\n/g, '\r\n')
  const parsed = parseWorkIndexDocument(crlf, { activeShortRefs: ['R17', 'R18'] })
  assert.equal(parsed.kind, 'managed')
  assert.equal(parsed.integrity, 'valid')
  assert.equal(parsed.rows.length, 2)
  const plan = planWorkIndexSync({ existing: crlf, entries: entries(), ...STATIC })
  assert.equal(plan.action, 'noop')
  assert.equal(plan.content, null)
})

test('the module reads no real state and exposes only deterministic text helpers', () => {
  assert.equal(WORK_INDEX_EMPTY_CELL, '—')
  assert.equal(typeof parseWorkIndexDocument(null), 'object')
  assert.equal(parseWorkIndexDocument(undefined).kind, 'absent')
})
