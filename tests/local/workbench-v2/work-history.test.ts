import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_HISTORY_TIME_ZONE,
  HistoryError,
  PAGE_SHORT_NAMES,
  buildWorkDisplayName,
  effectiveWorkAccess,
  formatHistoryTime,
  formatVersionLabel,
  listVersions,
  listWorks,
  projectKnowledgeIndex,
  readVersion,
  resolveConversation,
  sanitizeWorkTitle,
  type ConversationResolution,
  type HistoryReadScope,
  type HistorySessionPurpose,
  type HistorySessionRecord,
  type HistorySnapshot,
  type HistoryVersionLinkRecord,
  type HistoryVersionRecord,
  type HistoryWorkRecord,
  type KnowledgeIndexInclusion,
} from '../../../server/workbench-v2/work-history.ts'

// Synthetic fixtures only. No real profile, database, file, session or model
// is read or written; the module is a pure projection over these in-memory rows.
const SPACE = 'space-north'
const SOUTH = 'space-south'
const T0 = Date.UTC(2026, 11, 26, 4, 30) // 2026-12-26 12:30 Asia/Shanghai
const MIN = 60_000

const W17 = 'doc-w17'
const W18 = 'doc-w18'
const WBETA = 'doc-wbeta'
const WRO = 'doc-readonly'
const WREV = 'doc-revoked'
const WUNCAT = 'doc-uncat'
const WEMPTY = 'doc-empty'
const WSOUTH = 'doc-south'

const WRITER: HistoryReadScope = {
  spaceId: SPACE,
  projects: { 'prj-alpha': 'write', 'prj-beta': 'write', 'prj-readonly': 'read' },
  uncategorized: 'none',
}
const READER: HistoryReadScope = {
  spaceId: SPACE,
  projects: { 'prj-alpha': 'read', 'prj-beta': 'read', 'prj-readonly': 'read' },
  uncategorized: 'read',
}
const UNCAT_SCOPE: HistoryReadScope = {
  spaceId: SPACE,
  projects: { 'prj-alpha': 'write' },
  uncategorized: 'read',
}

const WORKS: readonly HistoryWorkRecord[] = [
  {
    spaceId: SPACE, projectId: 'prj-alpha', pageId: 'posters', documentId: W17, kind: 'image',
    title: '春茶上新', displayNo: '001', revision: 3, currentVersionId: 'v3', status: 'active',
    createdAt: T0, updatedAt: T0 + 5 * MIN, access: 'write',
  },
  {
    spaceId: SPACE, projectId: 'prj-alpha', pageId: 'wechat-article', documentId: W18, kind: 'article',
    title: '第一杯春茶', displayNo: '002', revision: 1, currentVersionId: 'w18-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 2 * MIN, access: 'write',
  },
  {
    spaceId: SPACE, projectId: 'prj-beta', pageId: 'posters', documentId: WBETA, kind: 'image',
    title: '同名作品', displayNo: '001', revision: 1, currentVersionId: 'beta-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 3 * MIN, access: 'write',
  },
  {
    spaceId: SPACE, projectId: 'prj-readonly', pageId: 'moments', documentId: WRO, kind: 'text',
    title: '只读朋友圈', displayNo: '003', revision: 1, currentVersionId: 'ro-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 1 * MIN, access: 'write',
  },
  {
    spaceId: SPACE, projectId: 'prj-alpha', pageId: 'posters', documentId: WREV, kind: 'image',
    title: '撤权机密稿件', displayNo: '004', revision: 1, currentVersionId: 'rv-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 10 * MIN, access: 'revoked',
  },
  {
    spaceId: SPACE, projectId: null, pageId: 'titles', documentId: WUNCAT, kind: 'text',
    title: '未归类草稿', displayNo: '005', revision: 1, currentVersionId: 'uc-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 1 * MIN, access: 'write',
  },
  {
    spaceId: SPACE, projectId: 'prj-alpha', pageId: 'posters', documentId: WEMPTY, kind: 'image',
    title: '尚未保存', displayNo: '006', revision: 0, currentVersionId: null, status: 'active',
    createdAt: T0, updatedAt: T0 + 20 * MIN, access: 'write',
  },
  {
    spaceId: SOUTH, projectId: 'prj-south', pageId: 'posters', documentId: WSOUTH, kind: 'image',
    title: '南岸同名', displayNo: '001', revision: 1, currentVersionId: 'so-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 20 * MIN, access: 'write',
  },
]

const VERSIONS: readonly HistoryVersionRecord[] = [
  {
    spaceId: SPACE, documentId: W17, versionId: 'v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-v1', snapshotRef: 'studio/w17/v1.json', renderVersion: 'legacy-layout-v1',
    assetRefs: [], createdAt: T0, origin: 'manual', access: 'write',
  },
  {
    spaceId: SPACE, documentId: W17, versionId: 'v2', ordinal: 2, parentVersionId: 'v1',
    baseRevision: 2, mutationId: 'mut-v2', snapshotRef: 'studio/w17/v2.json', renderVersion: 'layout-v2',
    assetRefs: [
      { assetId: 'asset-ok-1', slotId: 'main', status: 'available' },
      { assetId: 'asset-missing-2', slotId: 'side', status: 'missing' },
      { assetId: 'https://temp.example/secret-signed?token=abc', slotId: 'leak', status: 'available' },
    ],
    createdAt: T0 + MIN, origin: 'execution', access: 'write',
  },
  {
    spaceId: SPACE, documentId: W17, versionId: 'v3', ordinal: 3, parentVersionId: 'v1',
    baseRevision: 3, mutationId: 'mut-v3', snapshotRef: 'studio/w17/v3.json', renderVersion: 'layout-v3',
    assetRefs: [], createdAt: T0 + 4 * MIN, origin: 'execution', access: 'write',
  },
  {
    spaceId: SPACE, documentId: W17, versionId: 'v-hidden', ordinal: 4, parentVersionId: 'v3',
    baseRevision: 4, mutationId: 'mut-v4', snapshotRef: 'studio/w17/v4.json', renderVersion: 'layout-v4',
    assetRefs: [], createdAt: T0 + 4.5 * MIN, origin: 'execution', access: 'revoked',
  },
  {
    spaceId: SPACE, documentId: W18, versionId: 'w18-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-w18-1', snapshotRef: 'studio/w18/v1.json', renderVersion: 'article-v1',
    assetRefs: [], createdAt: T0 + MIN, origin: 'manual', access: 'write',
  },
  {
    spaceId: SPACE, documentId: WBETA, versionId: 'beta-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-beta-1', snapshotRef: 'studio/beta/v1.json', renderVersion: 'layout-v1',
    assetRefs: [], createdAt: T0 + 2 * MIN, origin: 'manual', access: 'write',
  },
  {
    spaceId: SPACE, documentId: WRO, versionId: 'ro-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-ro-1', snapshotRef: 'studio/ro/v1.json', renderVersion: 'text-v1',
    assetRefs: [], createdAt: T0, origin: 'manual', access: 'write',
  },
  {
    spaceId: SPACE, documentId: WREV, versionId: 'rv-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-rv-1', snapshotRef: 'studio/rv/v1.json', renderVersion: 'layout-v1',
    assetRefs: [], createdAt: T0, origin: 'manual', access: 'write',
  },
  {
    spaceId: SPACE, documentId: WUNCAT, versionId: 'uc-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-uc-1', snapshotRef: 'studio/uc/v1.json', renderVersion: 'text-v1',
    assetRefs: [], createdAt: T0, origin: 'manual', access: 'write',
  },
  {
    spaceId: SOUTH, documentId: WSOUTH, versionId: 'so-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-so-1', snapshotRef: 'studio/so/v1.json', renderVersion: 'layout-v1',
    assetRefs: [], createdAt: T0, origin: 'manual', access: 'write',
  },
]

function session(
  sessionId: string,
  overrides: Partial<HistorySessionRecord> = {},
): HistorySessionRecord {
  return {
    spaceId: SPACE, sessionId, state: 'available', access: 'write', purpose: 'work-main',
    projectId: 'prj-alpha', ...overrides,
  }
}

const SESSIONS: readonly HistorySessionRecord[] = [
  session('ses-main-8', { documentId: W17, bindingVersion: 3 }),
  session('ses-main-9', { documentId: W17, bindingVersion: 4 }),
  session('ses-exec-41', { purpose: 'work-execution' }),
  session('ses-exec-42', { purpose: 'work-execution' }),
  session('ses-w18-main', { documentId: W18, bindingVersion: 1 }),
  session('ses-beta-main', { projectId: 'prj-beta', documentId: WBETA, bindingVersion: 1 }),
  session('ses-ro-main', { projectId: 'prj-readonly', documentId: WRO, access: 'read', bindingVersion: 1 }),
  session('ses-revoked-main', { documentId: WREV, bindingVersion: 1 }),
  session('ses-uncat-main', { projectId: null, documentId: WUNCAT, bindingVersion: 1 }),
  session('ses-south-main', { spaceId: SOUTH, projectId: 'prj-south', documentId: WSOUTH, bindingVersion: 1 }),
  session('ses-source', { purpose: 'work-source' }),
  session('ses-deleted', { state: 'deleted', purpose: 'work-execution' }),
  session('ses-offline', { state: 'offline', purpose: 'work-execution' }),
  session('ses-unknown', { state: 'unknown', purpose: 'work-execution' }),
  session('ses-denied', { state: 'denied', documentId: W17 }),
  session('ses-revoked', { access: 'revoked', documentId: W17 }),
  session('ses-ordinary', { purpose: 'ordinary' }),
  session('ses-control', { purpose: 'control' }),
  session('ses-other-project', { projectId: 'prj-beta', documentId: W17 }),
  session('ses-other-work', { projectId: 'prj-alpha', documentId: W18 }),
  session('ses-south-only', { spaceId: SOUTH, projectId: 'prj-south', purpose: 'work-execution' }),
  session('ses-duplicate', { purpose: 'work-execution' }),
  session('ses-duplicate', { purpose: 'work-execution' }),
]

function link(
  overrides: Partial<HistoryVersionLinkRecord> & Pick<HistoryVersionLinkRecord, 'linkId' | 'versionId' | 'role'>,
): HistoryVersionLinkRecord {
  return {
    spaceId: SPACE, documentId: W17, bindingVersion: 1, createdAt: T0, ...overrides,
  }
}

const LINKS: readonly HistoryVersionLinkRecord[] = [
  link({ linkId: 'lnk-v1-main', versionId: 'v1', role: 'main', sessionId: 'ses-main-8', bindingVersion: 1 }),
  link({ linkId: 'lnk-v2-main', versionId: 'v2', role: 'main', sessionId: 'ses-main-8', bindingVersion: 1, createdAt: T0 + MIN }),
  link({
    linkId: 'lnk-v2-exec', versionId: 'v2', role: 'execution', sessionId: 'ses-exec-41',
    turnId: 'turn-41-1', attemptId: 'attempt-41', bindingVersion: 1, createdAt: T0 + MIN,
  }),
  link({ linkId: 'lnk-v3-main', versionId: 'v3', role: 'main', sessionId: 'ses-main-9', bindingVersion: 2, createdAt: T0 + 4 * MIN }),
  link({
    linkId: 'lnk-v3-source', versionId: 'v3', role: 'source', sessionId: 'ses-main-8',
    originVersionId: 'v1', bindingVersion: 1, createdAt: T0 + 4 * MIN,
  }),
  link({ linkId: 'lnk-w18-main', versionId: 'w18-v1', role: 'main', documentId: W18, sessionId: 'ses-w18-main' }),
  link({ linkId: 'lnk-wbeta-main', versionId: 'beta-v1', role: 'main', documentId: WBETA, sessionId: 'ses-beta-main' }),
  link({ linkId: 'lnk-wro-main', versionId: 'ro-v1', role: 'main', documentId: WRO, sessionId: 'ses-ro-main' }),
  link({ linkId: 'lnk-wrev-main', versionId: 'rv-v1', role: 'main', documentId: WREV, sessionId: 'ses-revoked-main' }),
  link({ linkId: 'lnk-wuncat-main', versionId: 'uc-v1', role: 'main', documentId: WUNCAT, sessionId: 'ses-uncat-main' }),
  link({ linkId: 'lnk-wother-main', versionId: 'so-v1', role: 'main', spaceId: SOUTH, documentId: WSOUTH, sessionId: 'ses-south-main' }),
]

const BASE: HistorySnapshot = { works: WORKS, versions: VERSIONS, links: LINKS, sessions: SESSIONS }

function withSnapshot(part: Partial<HistorySnapshot>): HistorySnapshot {
  return {
    works: part.works ?? BASE.works,
    versions: part.versions ?? BASE.versions,
    links: part.links ?? BASE.links,
    sessions: part.sessions ?? BASE.sessions,
  }
}

function expectHistoryError(fn: () => unknown, code: string): void {
  assert.throws(fn, (error: unknown) => {
    assert.ok(error instanceof HistoryError)
    assert.equal(error.code, code)
    return true
  })
}

function assertNoSessionLeak(value: unknown, forbidden: readonly string[] = []): void {
  const text = JSON.stringify(value)
  assert.equal(text.includes('ses-'), false, `unexpected session id in ${text}`)
  for (const token of forbidden) assert.equal(text.includes(token), false, `unexpected ${token} in ${text}`)
}

function assertNotVerified(resolution: ConversationResolution | null): asserts resolution is Exclude<ConversationResolution, { status: 'verified' }> {
  assert.ok(resolution !== null)
  assert.notEqual(resolution.status, 'verified')
  assert.equal(Object.hasOwn(resolution, 'sessionId'), false)
}

test('统一显示名：页面短名 · 短题 · 可信稳定序号，改名不重建作品或版本 ID', () => {
  assert.equal(buildWorkDisplayName({ pageId: 'posters', title: ' 春茶\n上新 ', displayNo: '001' }), '营销海报 · 春茶 上新 · 001')
  assert.equal(buildWorkDisplayName({ pageId: 'wechat-article', title: null, displayNo: '002' }), '公众号 · 未命名 · 002')
  assert.equal(buildWorkDisplayName({ pageId: 'posters', title: '春茶', displayNo: 7 }), '营销海报 · 春茶 · 007')
  assert.equal(buildWorkDisplayName({ pageId: 'unknown-page', title: '标题', displayNo: 'A-1' }), 'unknown-page · 标题 · A-1')
  assert.equal(buildWorkDisplayName({ pageId: 'posters', title: '春茶', pageLabel: '自定义\n短名', displayNo: '001' }), '自定义 短名 · 春茶 · 001')
  assert.equal(PAGE_SHORT_NAMES['xhs-missing'], undefined)
  assert.equal(formatVersionLabel(1), 'V1')
  assert.equal(formatVersionLabel(12), 'V12')
  expectHistoryError(() => formatVersionLabel(0), 'INVALID_ORDINAL')
  expectHistoryError(() => formatVersionLabel(1.5), 'INVALID_ORDINAL')
  expectHistoryError(() => buildWorkDisplayName({ pageId: 'posters', title: '春茶', displayNo: '' }), 'INVALID_DISPLAY_NO')
  expectHistoryError(() => buildWorkDisplayName({ pageId: 'posters', title: '春茶', displayNo: 0 }), 'INVALID_DISPLAY_NO')
  expectHistoryError(() => buildWorkDisplayName({ pageId: 'posters', title: '春茶', displayNo: '0 1' }), 'INVALID_DISPLAY_NO')

  // Same title & same trusted number in two projects still carry distinct stable IDs.
  const rows = listWorks(WRITER, BASE).rows
  const alpha = rows.filter((row) => row.documentId === W17)
  const beta = rows.filter((row) => row.documentId === WBETA)
  assert.equal(alpha.length, 1)
  assert.equal(beta.length, 1)
  assert.notEqual(alpha[0]!.documentId, beta[0]!.documentId)
  assert.equal(alpha[0]!.displayName.includes('北岸'), false)

  // Rename changes only the display name; ID, version list and links stay.
  const renamed = withSnapshot({
    works: BASE.works.map((work) => (work.documentId === W17 ? { ...work, title: '春茶上新改名' } : work)),
  })
  const after = listWorks(WRITER, renamed).rows.find((row) => row.documentId === W17)!
  assert.equal(after.documentId, W17)
  assert.equal(after.displayName, '营销海报 · 春茶上新改名 · 001')
  assert.deepEqual(listVersions(WRITER, renamed, W17)!.map((v) => v.versionId), ['v1', 'v2', 'v3'])
  assert.equal(resolveConversation(WRITER, renamed, W17, 'v2', 'main')!.status, 'verified')
})

test('标题去敏：换行/控制/双向字符折叠，链接、邮箱、路径与密钥不进入显示名', () => {
  assert.equal(sanitizeWorkTitle('  春茶\n\n上新\t礼盒  '), '春茶 上新 礼盒')
  assert.equal(sanitizeWorkTitle('春茶\u202E\u200B上新'), '春茶 上新')
  assert.equal(sanitizeWorkTitle(' \n\t '), '未命名')
  assert.equal(sanitizeWorkTitle(null), '未命名')
  assert.equal(sanitizeWorkTitle('第一杯春茶', { fallback: '其他' }), '第一杯春茶')

  const dirty = sanitizeWorkTitle('活动 https://api.example.com/a?token=xyz 联系 owner@example.com 文件 C:\\Users\\me\\secret.txt /Users/me/private.txt sk-abcdefgh12345678', { maxLength: 120 })
  for (const token of ['api.example.com', 'token=xyz', 'owner@example.com', 'C:\\Users', '/Users/', 'sk-abcdefgh']) {
    assert.equal(dirty.includes(token), false, `raw secret leaked: ${token}`)
  }
  for (const replacement of ['[链接]', '[邮箱]', '[路径]', '[密钥]']) assert.ok(dirty.includes(replacement))

  const long = sanitizeWorkTitle('春'.repeat(30))
  assert.equal(Array.from(long).length, 25)
  assert.ok(long.endsWith('…'))
  const emoji = sanitizeWorkTitle('😀'.repeat(30))
  assert.equal(Array.from(emoji).length, 25)
  assert.equal(emoji.includes('\uFFFD'), false)

  const row = listWorks(WRITER, withSnapshot({
    works: BASE.works.map((work) => (work.documentId === W17 ? { ...work, title: '春茶\nhttps://temp.example/a?x=1 上新' } : work)),
  })).rows.find((item) => item.documentId === W17)!
  assert.ok(row.displayName.includes('[链接]'))
  assert.ok(row.displayName.includes('上新'))
  assert.equal(JSON.stringify(row).includes('temp.example'), false)
  assert.equal(JSON.stringify(row).includes('https://'), false)
})

test('作品列表：按作品聚合一行，排除撤权/跨空间/无可见版本，撤权版本不计入数量', () => {
  const page = listWorks(WRITER, BASE)
  assert.equal(page.spaceId, SPACE)
  assert.equal(page.total, 4)
  assert.deepEqual(page.rows.map((row) => row.documentId), [W17, WBETA, W18, WRO])
  assert.equal(page.nextCursor, null)

  const w17 = page.rows.find((row) => row.documentId === W17)!
  assert.equal(w17.title, '春茶上新')
  assert.equal(w17.displayName, '营销海报 · 春茶上新 · 001')
  assert.equal(w17.pageLabel, '营销海报')
  assert.equal(w17.projectId, 'prj-alpha')
  assert.equal(w17.displayNo, '001')
  assert.equal(w17.versionCount, 3, 'revoked v-hidden must not be counted')
  assert.equal(w17.latestVersionId, 'v3')
  assert.equal(w17.latestOrdinal, 3)
  assert.equal(w17.latestVersionLabel, 'V3')
  assert.equal(w17.latestVersionAt, T0 + 4 * MIN)
  assert.equal(w17.revision, 3)
  assert.equal(w17.currentVersionVisible, true)
  assert.equal(w17.readOnly, false)
  assert.deepEqual(w17.actions, { canOpen: true, canContinue: true, canRename: true, canOpenConversation: true })

  // Revoked work, cross-space work, unsaved work with zero versions, hidden versions.
  const all = JSON.stringify(page)
  for (const token of ['撤权机密稿件', WREV, '南岸同名', WSOUTH, '尚未保存', WEMPTY, 'v-hidden', 'ses-main-8', 'ses-main-9', 'studio/']) {
    assert.equal(all.includes(token), false, `leaked ${token}`)
  }
  const wro = page.rows.find((row) => row.documentId === WRO)!
  assert.equal(wro.readOnly, true)
  assert.deepEqual(wro.actions, { canOpen: true, canContinue: false, canRename: false, canOpenConversation: true })
  // Readonly session can still open its verified conversation; readonly work cannot be continued.
})

test('列表筛选：项目分区、页面、状态、显示名搜索先限权再过滤，不匹配内部 ID 或提示词', () => {
  assert.deepEqual(listWorks(WRITER, BASE, { projectId: 'prj-alpha' }).rows.map((row) => row.documentId), [W17, W18])
  assert.deepEqual(listWorks(WRITER, BASE, { pageId: 'posters' }).rows.map((row) => row.documentId), [W17, WBETA])
  assert.deepEqual(listWorks(WRITER, BASE, { pageId: 'titles' }).rows, [])
  assert.deepEqual(listWorks(WRITER, BASE, { query: '春茶' }).rows.map((row) => row.documentId), [W17, W18])
  assert.deepEqual(listWorks(WRITER, BASE, { query: '营销海报' }).rows.map((row) => row.documentId), [W17, WBETA])
  assert.deepEqual(listWorks(WRITER, BASE, { query: '  ' }).rows.length, 4)
  assert.equal(listWorks(WRITER, BASE, { query: W17 }).total, 0, 'internal IDs are not searchable')
  assert.equal(listWorks(WRITER, BASE, { query: '顶级机密提示词' }).total, 0)
  assert.equal(listWorks(WRITER, BASE, { query: '撤权机密稿件' }).total, 0, 'revoked titles never match')
  assert.equal(JSON.stringify(listWorks(WRITER, BASE, { query: '撤权' })).includes('撤权'), false)

  const archived = withSnapshot({
    works: BASE.works.map((work) => (work.documentId === W18 ? { ...work, status: 'archived' as const } : work)),
  })
  assert.deepEqual(listWorks(WRITER, archived, { status: 'archived' }).rows.map((row) => row.documentId), [W18])
  assert.deepEqual(listWorks(WRITER, archived, { status: 'active' }).rows.map((row) => row.documentId), [W17, WBETA, WRO])

  // Uncategorized is a deliberate partition, never derived from missing/failed access.
  assert.equal(listWorks(WRITER, BASE, { projectId: null }).total, 0)
  const uncat = listWorks(UNCAT_SCOPE, BASE, { projectId: null })
  assert.deepEqual(uncat.rows.map((row) => row.documentId), [WUNCAT])
  assert.equal(uncat.rows[0]!.readOnly, true)
  assert.equal(uncat.rows[0]!.actions.canContinue, false)
  assert.deepEqual(listWorks(READER, BASE, { projectId: null }).rows.map((row) => row.documentId), [WUNCAT])
  assert.equal(listWorks(UNCAT_SCOPE, BASE).rows.some((row) => row.documentId === WUNCAT), true)
  // Project key absent from trusted scope means no access, not read-only.
  const limited: HistoryReadScope = { spaceId: SPACE, projects: { 'prj-alpha': 'write' }, uncategorized: 'none' }
  assert.deepEqual(listWorks(limited, BASE).rows.map((row) => row.documentId), [W17, W18])

  // Full-width / case folding applies to display names only.
  const titled = withSnapshot({
    works: BASE.works.map((work) => (work.documentId === W18 ? { ...work, title: 'Launch Plan 春茶' } : work)),
  })
  assert.deepEqual(listWorks(WRITER, titled, { query: 'ＬＡＵＮＣＨ' }).rows.map((row) => row.documentId), [W18])

  expectHistoryError(() => listWorks(WRITER, BASE, { projectId: '' }), 'INVALID_FILTER')
  expectHistoryError(() => listWorks(WRITER, BASE, { pageId: '' }), 'INVALID_FILTER')
  expectHistoryError(() => listWorks(WRITER, BASE, { status: 'deleted' as never }), 'INVALID_FILTER')
  expectHistoryError(() => listWorks(WRITER, BASE, { query: 7 as never }), 'INVALID_FILTER')
})

test('排序与游标分页：更新时间倒序、作品 ID 破平，过滤后分页，total 只统计可见命中', () => {
  const first = listWorks(WRITER, BASE, { limit: 2 })
  assert.deepEqual(first.rows.map((row) => row.documentId), [W17, WBETA])
  assert.equal(first.total, 4)
  assert.equal(typeof first.nextCursor, 'string')
  const second = listWorks(WRITER, BASE, { limit: 2, cursor: first.nextCursor })
  assert.deepEqual(second.rows.map((row) => row.documentId), [W18, WRO])
  assert.equal(second.total, 4)
  assert.equal(second.nextCursor, null)

  const filtered = listWorks(WRITER, BASE, { projectId: 'prj-alpha', limit: 1 })
  assert.deepEqual(filtered.rows.map((row) => row.documentId), [W17])
  assert.equal(filtered.total, 2)
  const filteredRest = listWorks(WRITER, BASE, { projectId: 'prj-alpha', limit: 1, cursor: filtered.nextCursor })
  assert.deepEqual(filteredRest.rows.map((row) => row.documentId), [W18])
  assert.equal(filteredRest.nextCursor, null)

  // Equal updatedAt falls back to documentId ascending, deterministic across pages.
  const tied = withSnapshot({
    works: BASE.works.map((work) => (work.documentId === W17 || work.documentId === WBETA ? { ...work, updatedAt: T0 + 99 * MIN } : work)),
  })
  assert.deepEqual(listWorks(WRITER, tied).rows.slice(0, 2).map((row) => row.documentId), [W17, WBETA])
  assert.deepEqual(listWorks(WRITER, tied, { limit: 1, cursor: listWorks(WRITER, tied, { limit: 1 }).nextCursor }).rows.map((row) => row.documentId), [WBETA])

  expectHistoryError(() => listWorks(WRITER, BASE, { limit: 0 }), 'INVALID_LIMIT')
  expectHistoryError(() => listWorks(WRITER, BASE, { limit: 101 }), 'INVALID_LIMIT')
  expectHistoryError(() => listWorks(WRITER, BASE, { limit: 1.5 }), 'INVALID_LIMIT')
  expectHistoryError(() => listWorks(WRITER, BASE, { cursor: 'not-a-cursor' }), 'INVALID_CURSOR')
  expectHistoryError(() => listWorks(WRITER, BASE, { cursor: '' }), 'INVALID_CURSOR')
  expectHistoryError(() => listWorks(WRITER, BASE, { cursor: Buffer.from('{"v":2}').toString('base64url') }), 'INVALID_CURSOR')
})

test('读取范围校验与只读权限：只读仍可看历史，但不能继续编辑/改名', () => {
  assert.equal(effectiveWorkAccess(WRITER, WORKS[0]!), 'write')
  assert.equal(effectiveWorkAccess(READER, WORKS[0]!), 'read')
  assert.equal(effectiveWorkAccess(WRITER, WORKS[4]!), null)
  assert.equal(effectiveWorkAccess({ spaceId: SPACE, projects: {} }, WORKS[0]!), null)
  assert.equal(effectiveWorkAccess({ spaceId: SPACE, projects: { 'prj-alpha': 'write' }, uncategorized: 'none' }, WORKS[5]!), null)

  const readOnlyRows = listWorks(READER, BASE)
  assert.equal(readOnlyRows.total, 5)
  const w17 = readOnlyRows.rows.find((row) => row.documentId === W17)!
  assert.equal(w17.readOnly, true)
  assert.deepEqual(w17.actions, { canOpen: true, canContinue: false, canRename: false, canOpenConversation: true })
  const versions = listVersions(READER, BASE, W17)!
  assert.equal(versions.length, 3)
  assert.ok(versions.every((v) => v.readOnly && v.actions.canRead && !v.actions.canContinueFrom && !v.actions.canRename))
  const detail = readVersion(READER, BASE, W17, 'v3')!
  assert.equal(detail.readOnly, true)
  assert.equal(detail.actions.canContinueFrom, false)
  assert.equal(detail.actions.canRename, false)
  assert.equal(detail.canOpenConversation, true)
  assert.equal(resolveConversation(READER, BASE, W17, 'v3', 'main')!.status, 'verified')

  // A work-level read flag narrows a writable scope; a read-only version still
  // blocks "continue from this version" while siblings stay continuable.
  const partial = withSnapshot({
    works: BASE.works.map((work) => (work.documentId === W18 ? { ...work, access: 'read' as const } : work)),
    versions: BASE.versions.map((version) => (version.versionId === 'v1' ? { ...version, access: 'read' as const } : version)),
  })
  const w18 = listWorks(WRITER, partial).rows.find((row) => row.documentId === W18)!
  assert.equal(w18.readOnly, true)
  assert.equal(w18.actions.canContinue, false)
  const items = listVersions(WRITER, partial, W17)!
  assert.equal(items.find((v) => v.versionId === 'v1')!.readOnly, true)
  assert.equal(items.find((v) => v.versionId === 'v1')!.actions.canContinueFrom, false)
  assert.equal(items.find((v) => v.versionId === 'v2')!.readOnly, false)
  assert.equal(items.find((v) => v.versionId === 'v2')!.actions.canContinueFrom, true)
  assert.equal(readVersion(WRITER, partial, W17, 'v1')!.actions.canContinueFrom, false)
  assert.equal(readVersion(WRITER, partial, W17, 'v2')!.actions.canContinueFrom, true)

  expectHistoryError(() => listWorks({ spaceId: '', projects: {} }, BASE), 'INVALID_SCOPE')
  expectHistoryError(() => listWorks({ spaceId: SPACE, projects: [] as never }, BASE), 'INVALID_SCOPE')
  expectHistoryError(() => listWorks({ spaceId: SPACE, projects: {}, uncategorized: 'maybe' as never }, BASE), 'INVALID_SCOPE')
  assert.equal(listWorks({ ...WRITER, spaceId: 'space-unknown' }, BASE).total, 0)
})

test('版本列表：稳定排序、父版与当前版独立、已撤权版本与整作撤权均不泄露', () => {
  const asc = listVersions(WRITER, BASE, W17)!
  assert.deepEqual(asc.map((v) => [v.versionId, v.ordinal, v.label, v.isCurrent, v.readOnly]), [
    ['v1', 1, 'V1', false, false],
    ['v2', 2, 'V2', false, false],
    ['v3', 3, 'V3', true, false],
  ])
  assert.equal(asc[2]!.parentVersionId, 'v1', 'V3 branched from V1, not V2')
  assert.equal(asc[2]!.renderVersion, 'layout-v3')
  assert.equal(asc[0]!.actions.canContinueFrom, true)
  assert.equal(asc[0]!.canOpenConversation, true)
  assert.deepEqual(listVersions(WRITER, BASE, W17, { order: 'desc' })!.map((v) => v.versionId), ['v3', 'v2', 'v1'])
  const text = JSON.stringify(asc)
  for (const token of ['ses-main-8', 'studio/', 'mut-v1', 'v-hidden']) assert.equal(text.includes(token), false, `leaked ${token}`)

  assert.equal(listVersions(WRITER, BASE, 'doc-unknown'), null)
  assert.equal(listVersions(WRITER, BASE, WREV), null)
  assert.equal(listVersions(WRITER, BASE, WSOUTH), null)
  assert.equal(listVersions(WRITER, BASE, WEMPTY), null)
  expectHistoryError(() => listVersions(WRITER, BASE, W17, { order: 'sideways' as never }), 'INVALID_FILTER')

  // Latest visible version falls back when a newer historical version is revoked.
  const partial = withSnapshot({
    versions: VERSIONS.map((version) => (version.versionId === 'v3' ? { ...version, access: 'revoked' as const } : version)),
  })
  const row = listWorks(WRITER, partial).rows.find((item) => item.documentId === W17)!
  assert.equal(row.versionCount, 2)
  assert.equal(row.latestVersionId, 'v2')
  assert.equal(row.latestVersionLabel, 'V2')
  assert.equal(row.currentVersionVisible, false)

  // All versions revoked: the work disappears from history and direct reads fail closed.
  const allRevoked = withSnapshot({
    versions: VERSIONS.map((version) => (version.documentId === W17 ? { ...version, access: 'revoked' as const } : version)),
  })
  assert.equal(listWorks(WRITER, allRevoked).rows.some((item) => item.documentId === W17), false)
  assert.equal(listWorks(WRITER, allRevoked).total, 3)
  assert.equal(listVersions(WRITER, allRevoked, W17), null)
  assert.equal(readVersion(WRITER, allRevoked, W17, 'v3'), null)
  assert.equal(resolveConversation(WRITER, allRevoked, W17, 'v3', 'main'), null)

  // Duplicate/ambiguous trusted identity rows are hidden, never merged by title.
  const duplicate = withSnapshot({ works: [...BASE.works, { ...BASE.works[0]!, title: '重复行' }] })
  assert.equal(listWorks(WRITER, duplicate).rows.some((item) => item.documentId === W17), false)
  assert.equal(listVersions(WRITER, duplicate, W17), null)
  const duplicateVersion = withSnapshot({ versions: [...BASE.versions, { ...BASE.versions[2]!, renderVersion: 'different' }] })
  assert.equal(listVersions(WRITER, duplicateVersion, W17)!.some((v) => v.versionId === 'v3'), false)
  assert.equal(readVersion(WRITER, duplicateVersion, W17, 'v3'), null)
  // Malformed display no fails closed instead of inventing a sequence from list order.
  const badNo = withSnapshot({ works: BASE.works.map((work) => (work.documentId === W17 ? { ...work, displayNo: '' } : work)) })
  assert.equal(listWorks(WRITER, badNo).rows.some((item) => item.documentId === W17), false)
})

test('版本详情：旧稿保留旧渲染版本，图失效只标该图，不返回路径/会话 ID/临时 URL', () => {
  const v2 = readVersion(WRITER, BASE, W17, 'v2')!
  assert.equal(v2.versionId, 'v2')
  assert.equal(v2.workTitle, '春茶上新')
  assert.equal(v2.workDisplayName, '营销海报 · 春茶上新 · 001')
  assert.equal(v2.parent && v2.parent.versionId, 'v1')
  assert.deepEqual(v2.parent, { versionId: 'v1', available: true, ordinal: 1, label: 'V1' })
  assert.equal(v2.renderVersion, 'layout-v2')
  assert.deepEqual(v2.assets, [
    { assetId: 'asset-ok-1', slotId: 'main', available: true, reason: null },
    { assetId: 'asset-missing-2', slotId: 'side', available: false, reason: 'missing' },
  ])
  const text = JSON.stringify(v2)
  for (const token of ['temp.example', 'secret-signed', 'studio/', 'mut-v2', 'snapshotRef', 'ses-', 'sessionId']) {
    assert.equal(text.includes(token), false, `detail leaked ${token}`)
  }
  assert.ok(text.includes('asset-missing-2'))
  assert.deepEqual(v2.links.map((l) => [l.role, l.linkId, l.available, l.conversationStatus, l.reason]), [
    ['main', 'lnk-v2-main', true, 'verified', null],
    ['execution', 'lnk-v2-exec', true, 'verified', null],
  ])
  assert.equal(v2.links.find((l) => l.role === 'execution')!.attemptId, 'attempt-41')
  assert.equal(v2.links.find((l) => l.role === 'execution')!.turnId, 'turn-41-1')
  assert.deepEqual(v2.actions, { canRead: true, canContinueFrom: true, canRename: false })

  const v1 = readVersion(WRITER, BASE, W17, 'v1')!
  assert.equal(v1.renderVersion, 'legacy-layout-v1')
  assert.equal(v1.parent, null)
  const v3 = readVersion(WRITER, BASE, W17, 'v3')!
  assert.equal(v3.parent!.versionId, 'v1')
  assert.equal(v3.parent!.label, 'V1')
  assert.deepEqual(v3.links.map((l) => [l.role, l.available]), [['main', true], ['source', true]])
  assert.equal(v3.links.find((l) => l.role === 'source')!.originVersionId, 'v1')

  // Missing parent is marked missing on the detail, without guessing the newest sibling.
  const orphan = withSnapshot({
    versions: VERSIONS.map((version) => (version.versionId === 'v3' ? { ...version, parentVersionId: 'v-ghost' } : version)),
  })
  assert.deepEqual(readVersion(WRITER, orphan, W17, 'v3')!.parent, { versionId: 'v-ghost', available: false, ordinal: null, label: null })

  // Unknown asset status degrades to unavailable; legacy rows without assets still read.
  const legacy = withSnapshot({
    versions: VERSIONS.map((version) => (version.versionId === 'v1'
      ? { ...version, renderVersion: undefined, assetRefs: [{ assetId: 'asset-odd', status: 'queued' as never }] }
      : version)),
  })
  const legacyV1 = readVersion(WRITER, legacy, W17, 'v1')!
  assert.equal(legacyV1.renderVersion, null)
  assert.deepEqual(legacyV1.assets, [{ assetId: 'asset-odd', slotId: null, available: false, reason: 'unavailable' }])

  assert.equal(readVersion(WRITER, BASE, W17, 'v-hidden'), null)
  assert.equal(readVersion(WRITER, BASE, W17, 'v-ghost'), null)
  assert.equal(readVersion(WRITER, BASE, WREV, 'rv-v1'), null)
  assert.equal(readVersion(READER, BASE, W17, 'v3')!.actions.canContinueFrom, false)
})

test('原对话绑定：按版本冻结的主会话定位，不因当前主会话切换回填或替换', () => {
  const v1Main = resolveConversation(WRITER, BASE, W17, 'v1', 'main')!
  assert.equal(v1Main.status, 'verified')
  assert.equal(v1Main.role, 'main')
  assert.equal(v1Main.linkId, 'lnk-v1-main')
  assert.equal(v1Main.sessionId, 'ses-main-8')
  assert.equal(v1Main.bindingVersion, 1)
  assert.equal(v1Main.retryable, false)
  assert.equal(v1Main.canStartNewConversation, false)

  // S8's current bindingVersion is 3 and W17's current version V3 uses S9,
  // yet V2 still resolves to its own frozen S8 with its frozen bindingVersion 1.
  const v2Main = resolveConversation(WRITER, BASE, W17, 'v2', 'main')!
  assert.equal(v2Main.status, 'verified')
  assert.equal(v2Main.sessionId, 'ses-main-8')
  assert.equal(v2Main.bindingVersion, 1)
  assert.equal(v2Main.linkId, 'lnk-v2-main')
  assert.equal(v2Main.turnId, null)
  assert.equal(v2Main.attemptId, null)

  const v3Main = resolveConversation(WRITER, BASE, W17, 'v3', 'main')!
  assert.equal(v3Main.status, 'verified')
  assert.equal(v3Main.sessionId, 'ses-main-9')
  assert.equal(v3Main.bindingVersion, 2)
  assert.equal(v3Main.linkId, 'lnk-v3-main')

  const menu = listVersions(WRITER, BASE, W17)!
  assert.deepEqual(menu.map((v) => v.canOpenConversation), [true, true, true])

  // Switching/deleting the new main S9 must not rewrite V2 or substitute S8/S9.
  const s9Gone = withSnapshot({
    sessions: BASE.sessions.map((row) => (row.sessionId === 'ses-main-9' ? { ...row, state: 'deleted' as const } : row)),
  })
  const v2After = resolveConversation(WRITER, s9Gone, W17, 'v2', 'main')!
  assert.equal(v2After.status, 'verified')
  assert.equal(v2After.sessionId, 'ses-main-8')
  const v3After = resolveConversation(WRITER, s9Gone, W17, 'v3', 'main')!
  assertNotVerified(v3After)
  assert.equal(v3After.status, 'unavailable')
  assert.equal(v3After.reason, 'session-deleted')
  assert.equal(v3After.canStartNewConversation, true)
  assert.equal(v3After.linkId, 'lnk-v3-main')
  assertNoSessionLeak(v3After, ['ses-main-8', 'ses-main-9'])
  assert.deepEqual(resolveConversation(WRITER, s9Gone, W17, 'v3', 'main'), v3After)

  // A different work resolves only to its own session, never W17's.
  const w18Main = resolveConversation(WRITER, BASE, W18, 'w18-v1', 'main')!
  assert.equal(w18Main.status, 'verified')
  assert.equal(w18Main.sessionId, 'ses-w18-main')
  assert.equal(listWorks(WRITER, s9Gone).rows.find((row) => row.documentId === W17)!.actions.canOpenConversation, false)
})

test('执行与原稿来源角色：一个版本多个执行需选定 linkId，不拿主会话冒充执行', () => {
  const exec = resolveConversation(WRITER, BASE, W17, 'v2', 'execution')!
  assert.equal(exec.status, 'verified')
  assert.equal(exec.role, 'execution')
  assert.equal(exec.sessionId, 'ses-exec-41')
  assert.equal(exec.linkId, 'lnk-v2-exec')
  assert.equal(exec.turnId, 'turn-41-1')
  assert.equal(exec.attemptId, 'attempt-41')
  assert.equal(exec.canStartNewConversation, false)

  const source = resolveConversation(WRITER, BASE, W17, 'v3', 'source')!
  assert.equal(source.status, 'verified')
  assert.equal(source.role, 'source')
  assert.equal(source.sessionId, 'ses-main-8') // frozen main session allowed as source
  assert.equal(source.linkId, 'lnk-v3-source')
  assert.equal(source.originVersionId, 'v1')

  const secondExec = link({
    linkId: 'lnk-v2-exec-2', versionId: 'v2', role: 'execution', sessionId: 'ses-exec-42',
    turnId: 'turn-42-1', attemptId: 'attempt-42', bindingVersion: 1, createdAt: T0 + 2 * MIN,
  })
  const multi = withSnapshot({ links: [...BASE.links, secondExec] })
  const ambiguous = resolveConversation(WRITER, multi, W17, 'v2', 'execution')!
  assert.equal(ambiguous.status, 'unavailable')
  assert.equal(ambiguous.reason, 'link-selection-required')
  assert.deepEqual(ambiguous.candidateLinkIds, ['lnk-v2-exec', 'lnk-v2-exec-2'])
  assertNotVerified(ambiguous)
  assertNoSessionLeak(ambiguous, ['ses-exec-41', 'ses-exec-42'])

  const pickedA = resolveConversation(WRITER, multi, W17, 'v2', 'execution', { linkId: 'lnk-v2-exec' })!
  assert.equal(pickedA.status, 'verified')
  assert.equal(pickedA.sessionId, 'ses-exec-41')
  const pickedB = resolveConversation(WRITER, multi, W17, 'v2', 'execution', { linkId: 'lnk-v2-exec-2' })!
  assert.equal(pickedB.status, 'verified')
  assert.equal(pickedB.sessionId, 'ses-exec-42')
  assert.equal(pickedB.attemptId, 'attempt-42')
  const missing = resolveConversation(WRITER, multi, W17, 'v2', 'execution', { linkId: 'lnk-nope' })!
  assert.equal(missing.status, 'unavailable')
  assert.equal(missing.reason, 'link-not-found')
  assertNotVerified(missing)

  // Detail projects both execution links without choosing one or revealing session IDs.
  const detail = readVersion(WRITER, multi, W17, 'v2')!
  assert.deepEqual(detail.links.filter((l) => l.role === 'execution').map((l) => [l.linkId, l.available, l.attemptId]), [
    ['lnk-v2-exec', true, 'attempt-41'],
    ['lnk-v2-exec-2', true, 'attempt-42'],
  ])
  assertNoSessionLeak(detail, ['ses-exec-41', 'ses-exec-42'])
  assert.equal(resolveConversation(WRITER, multi, W17, 'v2', 'main')!.status, 'verified')

  // A main-purpose session cannot be opened through an execution link.
  const wrongPurpose = link({ linkId: 'lnk-exec-main', versionId: 'v3', role: 'execution', sessionId: 'ses-main-9' })
  const bad = resolveConversation(WRITER, withSnapshot({ links: [...BASE.links, wrongPurpose] }), W17, 'v3', 'execution')!
  assert.equal(bad.status, 'unavailable')
  assert.equal(bad.reason, 'session-purpose-mismatch')
  assertNotVerified(bad)
  assertNoSessionLeak(bad, ['ses-main-9'])
})

test('手工稿与无绑定：合法无会话可读，只对主角色提示可新对话继续', () => {
  const manualWork: HistoryWorkRecord = {
    spaceId: SPACE, projectId: 'prj-alpha', pageId: 'copy', documentId: 'doc-manual', kind: 'text',
    title: '手工稿', displayNo: '007', revision: 1, currentVersionId: 'manual-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 6 * MIN, access: 'write',
  }
  const manualVersion: HistoryVersionRecord = {
    spaceId: SPACE, documentId: 'doc-manual', versionId: 'manual-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-manual-1', renderVersion: 'text-v1', assetRefs: [], createdAt: T0, origin: 'manual',
  }
  const manual = withSnapshot({
    works: [...BASE.works, manualWork],
    versions: [...BASE.versions, manualVersion],
  })
  const row = listWorks(WRITER, manual).rows.find((item) => item.documentId === 'doc-manual')!
  assert.equal(row.displayName, '文案 · 手工稿 · 007')
  assert.equal(row.versionCount, 1)
  assert.equal(row.actions.canContinue, true)
  assert.equal(row.actions.canOpenConversation, false)
  assert.equal(row.latestVersionId, 'manual-v1')

  for (const role of ['main', 'execution', 'source'] as const) {
    const resolution = resolveConversation(WRITER, manual, 'doc-manual', 'manual-v1', role)!
    assert.equal(resolution.status, 'unbound')
    assert.equal(resolution.reason, 'no-session-link')
    assert.equal(resolution.linkId, null)
    assert.equal(resolution.retryable, false)
    assert.equal(resolution.canStartNewConversation, role === 'main')
    assertNotVerified(resolution)
  }
  const detail = readVersion(WRITER, manual, 'doc-manual', 'manual-v1')!
  assert.deepEqual(detail.links, [])
  assert.equal(detail.actions.canContinueFrom, true)
  assert.equal(detail.canOpenConversation, false)
  assert.equal(listVersions(WRITER, manual, 'doc-manual')![0]!.canOpenConversation, false)

  // A link kept without a sessionId is unbound, never a made-up session.
  const bare = link({ linkId: 'lnk-bare-main', versionId: 'manual-v1', role: 'main', documentId: 'doc-manual', sessionId: null })
  const withBare = withSnapshot({
    works: manual.works, versions: manual.versions, links: [...manual.links, bare],
  })
  const unbound = resolveConversation(WRITER, withBare, 'doc-manual', 'manual-v1', 'main')!
  assert.equal(unbound.status, 'unbound')
  assert.equal(unbound.linkId, 'lnk-bare-main')
  assert.equal(unbound.canStartNewConversation, true)
  assertNotVerified(unbound)
})

test('失联与未知会话：返回可重试离线态，不给 sessionId，不误判已删或自动新开', () => {
  function linkFor(sessionId: string | null, versionId = 'v2', role: 'execution' | 'main' = 'execution'): HistoryVersionLinkRecord {
    return link({ linkId: `lnk-${versionId}-${role}-offline`, versionId, role, sessionId, createdAt: T0 + 3 * MIN })
  }
  const offline = withSnapshot({ links: [...BASE.links, linkFor('ses-offline')] })
  const offlineRes = resolveConversation(WRITER, offline, W17, 'v2', 'execution', { linkId: 'lnk-v2-execution-offline' })!
  assert.equal(offlineRes.status, 'offline')
  assert.equal(offlineRes.reason, 'session-offline')
  assert.equal(offlineRes.retryable, true)
  assert.equal(offlineRes.canStartNewConversation, false)
  assertNotVerified(offlineRes)

  const unknown = withSnapshot({ links: [...BASE.links, linkFor('ses-unknown')] })
  const unknownRes = resolveConversation(WRITER, unknown, W17, 'v2', 'execution', { linkId: 'lnk-v2-execution-offline' })!
  assert.equal(unknownRes.status, 'offline')
  assert.equal(unknownRes.reason, 'session-unverified')
  assert.equal(unknownRes.retryable, true)

  const missing = withSnapshot({
    links: [...BASE.links.filter((l) => l.linkId !== 'lnk-v3-main'), linkFor('ses-not-in-snapshot', 'v3', 'main')],
  })
  const missingRes = resolveConversation(WRITER, missing, W17, 'v3', 'main')!
  assert.equal(missingRes.status, 'offline')
  assert.equal(missingRes.reason, 'session-unverified')
  assert.equal(missingRes.retryable, true)
  assert.equal(missingRes.canStartNewConversation, false)
  assertNotVerified(missingRes)

  // Work/version stays readable with its original render; link projection says offline.
  const detail = readVersion(WRITER, missing, W17, 'v3')!
  assert.equal(detail.renderVersion, 'layout-v3')
  assert.equal(detail.links.find((l) => l.role === 'main')!.conversationStatus, 'offline')
  assert.equal(detail.links.find((l) => l.role === 'main')!.available, false)
  assert.equal(detail.links.find((l) => l.role === 'main')!.reason, 'session-unverified')
  assert.equal(listWorks(WRITER, missing).rows.find((row) => row.documentId === W17)!.actions.canOpenConversation, false)
  assertNoSessionLeak(detail, ['ses-not-in-snapshot'])
})

test('撤回/拒绝/用途或归属不符的会话：明确不可用且不回显任何真实会话 ID', () => {
  function probe(
    sessionId: string,
    options: { readonly role?: 'main' | 'execution' | 'source'; readonly versionId?: string } = {},
  ): Exclude<ConversationResolution, { status: 'verified' }> {
    const role = options.role ?? 'execution'
    const versionId = options.versionId ?? 'v2'
    const extra = link({ linkId: 'lnk-probe', versionId, role, sessionId, createdAt: T0 + 3 * MIN })
    const snapshot = withSnapshot({
      links: [
        ...BASE.links.filter((item) => !(item.role === role && item.versionId === versionId && item.documentId === W17)),
        extra,
      ],
    })
    const result = resolveConversation(WRITER, snapshot, W17, versionId, role, { linkId: 'lnk-probe' })!
    assertNotVerified(result)
    assertNoSessionLeak(result, [sessionId])
    return result
  }

  const deleted = probe('ses-deleted')
  assert.equal(deleted.status, 'unavailable')
  assert.equal(deleted.reason, 'session-deleted')
  assert.equal(deleted.canStartNewConversation, false) // execution role never offers main fallback

  const deletedMain = probe('ses-deleted', { role: 'main' })
  assert.equal(deletedMain.status, 'unavailable')
  assert.equal(deletedMain.reason, 'session-deleted')
  assert.equal(deletedMain.canStartNewConversation, true)

  const denied = probe('ses-denied', { role: 'main' })
  assert.equal(denied.status, 'unavailable')
  assert.equal(denied.reason, 'session-denied')
  assert.equal(denied.canStartNewConversation, false)

  const revoked = probe('ses-revoked', { role: 'main' })
  assert.equal(revoked.status, 'unavailable')
  assert.equal(revoked.reason, 'session-access-revoked')
  assert.equal(revoked.canStartNewConversation, false)

  const ordinary = probe('ses-ordinary')
  assert.equal(ordinary.status, 'unavailable')
  assert.equal(ordinary.reason, 'session-purpose-mismatch')

  const control = probe('ses-control', { role: 'main' })
  assert.equal(control.status, 'unavailable')
  assert.equal(control.reason, 'session-purpose-mismatch')

  const wrongProject = probe('ses-other-project', { role: 'main' })
  assert.equal(wrongProject.status, 'unavailable')
  assert.equal(wrongProject.reason, 'session-project-mismatch')

  const wrongWork = probe('ses-other-work', { role: 'main' })
  assert.equal(wrongWork.status, 'unavailable')
  assert.equal(wrongWork.reason, 'session-work-mismatch')

  const wrongSpace = probe('ses-south-only')
  assert.equal(wrongSpace.status, 'unavailable')
  assert.equal(wrongSpace.reason, 'session-space-mismatch')

  const ambiguousSession = probe('ses-duplicate')
  assert.equal(ambiguousSession.status, 'unavailable')
  assert.equal(ambiguousSession.reason, 'session-ambiguous')

  // Dedicated source-purpose session works; ordinary/execution cannot back source.
  const sourceLink = link({ linkId: 'lnk-source-good', versionId: 'v1', role: 'source', sessionId: 'ses-source' })
  const sourceOk = resolveConversation(WRITER, withSnapshot({ links: [...BASE.links, sourceLink] }), W17, 'v1', 'source', { linkId: 'lnk-source-good' })!
  assert.equal(sourceOk.status, 'verified')
  assert.equal(sourceOk.role, 'source')
  const sourceBad = link({ linkId: 'lnk-source-bad', versionId: 'v1', role: 'source', sessionId: 'ses-exec-41' })
  const sourceMismatch = resolveConversation(WRITER, withSnapshot({ links: [...BASE.links, sourceBad] }), W17, 'v1', 'source', { linkId: 'lnk-source-bad' })!
  assert.equal(sourceMismatch.status, 'unavailable')
  assert.equal(sourceMismatch.reason, 'session-purpose-mismatch')
  assertNotVerified(sourceMismatch)
  assertNoSessionLeak(sourceMismatch, ['ses-exec-41'])
})

test('链接证据校验：主会话冲突/无效/撤权不猜一个，执行撤权或坏版本可被明确区分', () => {
  const twoMain = link({ linkId: 'lnk-v3-main-second', versionId: 'v3', role: 'main', sessionId: 'ses-main-8', bindingVersion: 2 })
  const ambiguous = withSnapshot({ links: [...BASE.links, twoMain] })
  const res = resolveConversation(WRITER, ambiguous, W17, 'v3', 'main')!
  assert.equal(res.status, 'unavailable')
  assert.equal(res.reason, 'link-ambiguous')
  assert.equal(res.linkId, null)
  assertNotVerified(res)
  assertNoSessionLeak(res, ['ses-main-8', 'ses-main-9'])
  const detail = readVersion(WRITER, ambiguous, W17, 'v3')!
  const mains = detail.links.filter((l) => l.role === 'main')
  assert.equal(mains.length, 2)
  assert.ok(mains.every((l) => !l.available && l.reason === 'link-ambiguous'))
  assert.equal(listWorks(WRITER, ambiguous).rows.find((row) => row.documentId === W17)!.actions.canOpenConversation, false)

  const invalidBinding = withSnapshot({
    links: [...BASE.links.filter((l) => l.linkId !== 'lnk-v3-main'), link({ linkId: 'lnk-v3-main', versionId: 'v3', role: 'main', sessionId: 'ses-main-9', bindingVersion: 0 })],
  })
  const invalid = resolveConversation(WRITER, invalidBinding, W17, 'v3', 'main')!
  assert.equal(invalid.status, 'unavailable')
  assert.equal(invalid.reason, 'link-invalid')
  assertNotVerified(invalid)
  assert.deepEqual(readVersion(WRITER, invalidBinding, W17, 'v3')!.links.filter((l) => l.role === 'main'), [])

  const revokedLink = withSnapshot({
    links: BASE.links.map((l) => (l.linkId === 'lnk-v3-main' ? { ...l, access: 'revoked' as const } : l)),
  })
  const revoked = resolveConversation(WRITER, revokedLink, W17, 'v3', 'main')!
  assert.equal(revoked.status, 'unavailable')
  assert.equal(revoked.reason, 'link-access-revoked')
  assertNotVerified(revoked)
  assertNoSessionLeak(revoked, ['ses-main-9'])
  assert.deepEqual(readVersion(WRITER, revokedLink, W17, 'v3')!.links.filter((l) => l.role === 'main'), [])

  // One revoked execution does not invalidate another valid execution.
  const mixedExec = withSnapshot({
    links: [...BASE.links, link({ linkId: 'lnk-v2-exec-revoked', versionId: 'v2', role: 'execution', sessionId: 'ses-exec-42', access: 'revoked' })],
  })
  const exec = resolveConversation(WRITER, mixedExec, W17, 'v2', 'execution')!
  assert.equal(exec.status, 'verified')
  assert.equal(exec.sessionId, 'ses-exec-41')
  const onlyRevoked = withSnapshot({
    links: BASE.links.map((l) => (l.linkId === 'lnk-v2-exec' ? { ...l, access: 'revoked' as const } : l)),
  })
  const gone = resolveConversation(WRITER, onlyRevoked, W17, 'v2', 'execution')!
  assert.equal(gone.status, 'unavailable')
  assert.equal(gone.reason, 'link-access-revoked')
  assertNotVerified(gone)

  // Selection errors + cross-space/unauthorized object returns null (no existence leak).
  for (const [versionId, role] of [['v2', 'execution'], ['v3', 'main'], ['v1', 'main']] as const) {
    const notFound = resolveConversation(WRITER, BASE, W17, versionId, role, { linkId: 'lnk-nope' })!
    assertNotVerified(notFound)
    assert.equal(notFound.reason, 'link-not-found')
  }
  assert.equal(resolveConversation(WRITER, BASE, WREV, 'rv-v1', 'main'), null)
  assert.equal(resolveConversation(WRITER, BASE, WSOUTH, 'so-v1', 'main'), null)
  assert.equal(resolveConversation(WRITER, BASE, W17, 'v-hidden', 'main'), null)
  assert.equal(resolveConversation(WRITER, BASE, W17, 'ghost', 'main'), null)
  expectHistoryError(() => resolveConversation(WRITER, BASE, W17, 'v1', 'control' as never), 'INVALID_ROLE')
  expectHistoryError(() => resolveConversation(WRITER, BASE, W17, 'v1', 'main', { linkId: '' }), 'INVALID_FILTER')
})

test('知识库静态索引：仅明确收录且已保存/采用/可公开的最新合格版，短码行动作不含真实 ID', () => {
  const inclusions: readonly KnowledgeIndexInclusion[] = [
    { documentId: W17, versionId: 'v1', shortRef: 'R20', included: true, saved: true, adopted: true, publicToDirectory: false },
    { documentId: W17, versionId: 'v2', shortRef: 'R19', included: true, saved: true, adopted: true, publicToDirectory: true },
    { documentId: W17, versionId: 'v3', shortRef: 'R17', included: true, saved: true, adopted: true, publicToDirectory: true },
    { documentId: W18, versionId: 'w18-v1', shortRef: 'R18', included: true, saved: true, adopted: true, publicToDirectory: true },
  ]
  const result = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'static',
    directory: { writable: true, accessConfirmed: true },
  })
  assert.equal(result.mode, 'static')
  assert.equal(result.projectId, 'prj-alpha')
  assert.equal(result.timeZone, DEFAULT_HISTORY_TIME_ZONE)
  assert.equal(result.writesPerformed, 0)
  assert.deepEqual(result.rows, [
    {
      workTitle: '春茶上新', pageLabel: '营销海报', versionLabel: 'V3', updatedAt: T0 + 5 * MIN, updatedLabel: '12-26 12:35',
      shortRef: 'R17', detail: { label: '打开', ref: 'R17' }, conversation: { label: '查看', ref: 'R17' },
    },
    {
      workTitle: '第一杯春茶', pageLabel: '公众号', versionLabel: 'V1', updatedAt: T0 + 2 * MIN, updatedLabel: '12-26 12:32',
      shortRef: 'R18', detail: { label: '打开', ref: 'R18' }, conversation: { label: '查看', ref: 'R18' },
    },
  ])
  const serialized = JSON.stringify(result.rows)
  for (const token of ['ses-', W17, W18, 'prj-alpha', 'studio/', 'http', 'C:\\\\', '/Users/', 'v3', 'w18-v1']) {
    assert.equal(serialized.includes(token), false, `index row leaked ${token}`)
  }
  assert.equal(JSON.stringify(result).includes('sessionId'), false)

  // Latest confirmed/eligible version wins: making V3 non-public falls back to V2 (R19).
  const v3Private = inclusions.map((item) => (item.versionId === 'v3' ? { ...item, publicToDirectory: false } : item))
  const fallback = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions: v3Private, projectId: 'prj-alpha', requestedMode: 'static',
    directory: { writable: true, accessConfirmed: true },
  })
  assert.equal(fallback.mode, 'static')
  assert.equal(fallback.rows[0]!.workTitle, '春茶上新')
  assert.equal(fallback.rows[0]!.versionLabel, 'V2')
  assert.equal(fallback.rows[0]!.shortRef, 'R19')
  assert.equal(fallback.rows[0]!.conversation!.ref, 'R19')

  // No eligible confirmed version for W17 -> omitted entirely, including its work row.
  const noneW17 = inclusions.map((item) => (item.documentId === W17 ? { ...item, included: false } : item))
  const omitted = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions: noneW17, projectId: 'prj-alpha', requestedMode: 'static',
    directory: { writable: true, accessConfirmed: true },
  })
  assert.deepEqual(omitted.rows.map((row) => row.shortRef), ['R18'])

  // Each confirmation guard is mandatory for static publication.
  for (const field of ['included', 'saved', 'adopted', 'publicToDirectory'] as const) {
    const blocked = inclusions.map((item) => (item.documentId === W18 ? { ...item, [field]: false } : item))
    const projected = projectKnowledgeIndex({
      scope: WRITER, snapshot: BASE, inclusions: blocked, projectId: 'prj-alpha', requestedMode: 'static',
      directory: { writable: true, accessConfirmed: true },
    })
    assert.equal(projected.rows.some((row) => row.shortRef === 'R18'), false, `${field}=false must block static row`)
    assert.equal(projected.rows.some((row) => row.shortRef === 'R17'), true)
  }

  // Revoked work never appears, even with a confirmed-looking inclusion.
  const revokedInclusion: KnowledgeIndexInclusion = {
    documentId: WREV, versionId: 'rv-v1', shortRef: 'RX1', included: true, saved: true, adopted: true, publicToDirectory: true,
  }
  const withRevoked = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions: [...inclusions, revokedInclusion], projectId: 'prj-alpha', requestedMode: 'static',
    directory: { writable: true, accessConfirmed: true },
  })
  assert.equal(withRevoked.rows.some((row) => row.shortRef === 'RX1' || row.workTitle.includes('撤权')), false)
  assert.equal(JSON.stringify(withRevoked.rows).includes('RX1'), false)
})

test('知识库动态降级：只读/目录不可写/权限未确认/未归类均不写静态表，动态仅按当前查看者限权', () => {
  const inclusions: readonly KnowledgeIndexInclusion[] = [
    { documentId: W17, versionId: 'v3', shortRef: 'R17', included: true, saved: true, adopted: true, publicToDirectory: true },
    { documentId: W18, versionId: 'w18-v1', shortRef: 'R18', included: true, saved: true, adopted: true, publicToDirectory: true },
  ]
  const directory = { writable: true, accessConfirmed: true }
  const downgrades = [
    projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', directory }),
    projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'dynamic', directory }),
    projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'static' }),
    projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'static', directory: { writable: false, accessConfirmed: true } }),
    projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'static', directory: { writable: true, accessConfirmed: false } }),
    projectKnowledgeIndex({ scope: READER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'static', directory }),
    projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: null, requestedMode: 'static', directory }),
  ]
  for (const result of downgrades) assert.equal(result.mode, 'dynamic')

  const dynamic = downgrades[0]!
  assert.deepEqual(dynamic.rows.map((row) => [row.workTitle, row.versionLabel, row.shortRef, row.detail, row.conversation]), [
    ['春茶上新', 'V3', 'R17', { label: '打开', ref: 'R17' }, { label: '查看', ref: 'R17' }],
    ['第一杯春茶', 'V1', 'R18', { label: '打开', ref: 'R18' }, { label: '查看', ref: 'R18' }],
  ])
  assert.equal(JSON.stringify(dynamic.rows).includes('ses-'), false)
  // WBETA has no explicit inclusion: dynamic still shows the visible work
  // with no fabricated short code or action, while static never invents one.
  const noInclusions = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions: [], projectId: 'prj-alpha', requestedMode: 'dynamic',
  })
  assert.deepEqual(noInclusions.rows.map((row) => [row.workTitle, row.versionLabel, row.shortRef, row.detail, row.conversation]), [
    ['春茶上新', 'V3', null, null, null],
    ['第一杯春茶', 'V1', null, null, null],
  ])
  const betaDynamic = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions: [], projectId: 'prj-beta', requestedMode: 'dynamic',
  })
  assert.deepEqual(betaDynamic.rows.map((row) => [row.workTitle, row.shortRef, row.detail]), [['同名作品', null, null]])

  // Dynamic does include a visible draft/not-adopted work, but static never does.
  const draftWork: HistoryWorkRecord = {
    spaceId: SPACE, projectId: 'prj-alpha', pageId: 'posters', documentId: 'doc-draft', kind: 'image',
    title: '草稿春茶', displayNo: '008', revision: 1, currentVersionId: 'draft-v1', status: 'active',
    createdAt: T0, updatedAt: T0 + 6 * MIN, access: 'write',
  }
  const draftVersion: HistoryVersionRecord = {
    spaceId: SPACE, documentId: 'doc-draft', versionId: 'draft-v1', ordinal: 1, parentVersionId: null,
    baseRevision: 1, mutationId: 'mut-draft-1', renderVersion: 'layout-draft', assetRefs: [], createdAt: T0 + 6 * MIN, origin: 'manual',
  }
  const withDraft = withSnapshot({ works: [...BASE.works, draftWork], versions: [...BASE.versions, draftVersion] })
  const draftInclusion: KnowledgeIndexInclusion = {
    documentId: 'doc-draft', versionId: 'draft-v1', shortRef: 'RD1', included: true, saved: true, adopted: false, publicToDirectory: true,
  }
  const staticDraft = projectKnowledgeIndex({
    scope: WRITER, snapshot: withDraft, inclusions: [...inclusions, draftInclusion], projectId: 'prj-alpha',
    requestedMode: 'static', directory,
  })
  assert.equal(staticDraft.rows.some((row) => row.shortRef === 'RD1'), false)
  assert.deepEqual(staticDraft.rows.map((row) => row.shortRef), ['R17', 'R18'])
  const dynamicDraft = projectKnowledgeIndex({
    scope: WRITER, snapshot: withDraft, inclusions: [...inclusions, draftInclusion], projectId: 'prj-alpha', requestedMode: 'dynamic',
  })
  assert.equal(dynamicDraft.rows[0]!.shortRef, 'RD1')
  assert.deepEqual(dynamicDraft.rows[0]!.detail, { label: '打开', ref: 'RD1' })
  assert.equal(dynamicDraft.rows[0]!.conversation, null)

  // Another project's static table only contains its own works.
  const betaTable = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-beta', requestedMode: 'static', directory,
  })
  assert.equal(betaTable.mode, 'static')
  assert.deepEqual(betaTable.rows, [])

  // Uncategorized dynamic view follows explicit uncategorized read permission.
  const uncat = projectKnowledgeIndex({ scope: UNCAT_SCOPE, snapshot: BASE, inclusions, projectId: null, requestedMode: 'dynamic' })
  assert.deepEqual(uncat.rows.map((row) => [row.workTitle, row.shortRef, row.detail]), [['未归类草稿', null, null]])
  const uncatWithout = projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: null, requestedMode: 'dynamic' })
  assert.deepEqual(uncatWithout.rows, [])

  // Invalid project/mode inputs are rejected before any projection.
  expectHistoryError(() => projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: '' as never }), 'INVALID_PROJECT_ID')
  expectHistoryError(() => projectKnowledgeIndex({ scope: WRITER, snapshot: BASE, inclusions, projectId: 'prj-alpha', requestedMode: 'write' as never }), 'INVALID_FILTER')
})

test('知识库动作门禁：无有效短码不伪造动作，会话未核验时仅保留详情、原对话列为空', () => {
  const baseInclusion: KnowledgeIndexInclusion = {
    documentId: W18, versionId: 'w18-v1', shortRef: 'R18', included: true, saved: true, adopted: true, publicToDirectory: true,
  }
  const directory = { writable: true, accessConfirmed: true }
  const request = {
    scope: WRITER, snapshot: BASE, inclusions: [baseInclusion], projectId: 'prj-alpha', requestedMode: 'static', directory,
  } as const

  // Valid short code but offline main conversation: static table keeps the row but no conversation action.
  const offline = withSnapshot({
    sessions: BASE.sessions.map((row) => (row.sessionId === 'ses-w18-main' ? { ...row, state: 'offline' as const } : row)),
  })
  const offlineRow = projectKnowledgeIndex({ ...request, snapshot: offline }).rows[0]!
  assert.equal(offlineRow.shortRef, 'R18')
  assert.deepEqual(offlineRow.detail, { label: '打开', ref: 'R18' })
  assert.equal(offlineRow.conversation, null)
  // In dynamic mode, the version must not borrow W17's verified session.
  const offlineDynamic = projectKnowledgeIndex({ ...request, snapshot: offline, requestedMode: 'dynamic' }).rows.find((row) => row.workTitle === '第一杯春茶')!
  assert.deepEqual(offlineDynamic.detail, { label: '打开', ref: 'R18' })
  assert.equal(offlineDynamic.conversation, null)
  assert.equal(JSON.stringify(offlineDynamic).includes('ses-'), false)

  // Unbound main -> no conversation action.
  const noMain = withSnapshot({ links: BASE.links.filter((l) => l.linkId !== 'lnk-w18-main') })
  const noMainRow = projectKnowledgeIndex({ ...request, snapshot: noMain }).rows[0]!
  assert.deepEqual(noMainRow.conversation, null)
  assert.deepEqual(noMainRow.detail, { label: '打开', ref: 'R18' })

  // Short codes that look like URLs/paths/whitespace are ignored, never echoed.
  for (const bad of ['https://evil.test/x', '../R18', 'R 18', 'R18/', '', 'R18\n']) {
    const badInclusion = { ...baseInclusion, shortRef: bad }
    const staticBad = projectKnowledgeIndex({ ...request, inclusions: [badInclusion] })
    assert.deepEqual(staticBad.rows, [], `static must omit invalid shortRef ${JSON.stringify(bad)}`)
    const dynamicBad = projectKnowledgeIndex({ ...request, inclusions: [badInclusion], requestedMode: 'dynamic' })
    const row = dynamicBad.rows.find((item) => item.workTitle === '第一杯春茶')!
    assert.equal(row.shortRef, null)
    assert.equal(row.detail, null)
    assert.equal(row.conversation, null)
    if (bad.length > 0) assert.equal(JSON.stringify(row).includes(bad.replace(/\n/g, '\\n')), false)
  }

  // Duplicate/conflicting confirmations are ambiguous and fail closed for actions/static.
  const duplicate = projectKnowledgeIndex({ ...request, inclusions: [baseInclusion, { ...baseInclusion, shortRef: 'R99' }] })
  assert.deepEqual(duplicate.rows, [])
  const duplicateDynamic = projectKnowledgeIndex({
    ...request, inclusions: [baseInclusion, { ...baseInclusion, shortRef: 'R99' }], requestedMode: 'dynamic',
  })
  assert.equal(duplicateDynamic.rows.find((item) => item.workTitle === '第一杯春茶')!.shortRef, null)
})

test('时间格式：按显式 IANA 时区输出 MM-DD HH:mm，跨日/跨年与非法时区处理明确', () => {
  assert.equal(formatHistoryTime(T0), '12-26 12:30')
  assert.equal(formatHistoryTime(T0, 'Asia/Shanghai'), '12-26 12:30')
  assert.equal(formatHistoryTime(T0, 'America/New_York'), '12-25 23:30')
  assert.equal(formatHistoryTime(Date.UTC(2026, 11, 31, 16, 5), 'Asia/Shanghai'), '01-01 00:05')
  expectHistoryError(() => formatHistoryTime(T0, 'Mars/Olympus'), 'INVALID_TIME_ZONE')
  expectHistoryError(() => formatHistoryTime(Number.NaN), 'INVALID_TIME_ZONE')

  const result = projectKnowledgeIndex({
    scope: WRITER, snapshot: BASE,
    inclusions: [{ documentId: W18, versionId: 'w18-v1', shortRef: 'R18', included: true, saved: true, adopted: true, publicToDirectory: true }],
    projectId: 'prj-alpha', requestedMode: 'static', directory: { writable: true, accessConfirmed: true }, timeZone: 'America/New_York',
  })
  assert.equal(result.timeZone, 'America/New_York')
  assert.equal(result.rows[0]!.updatedLabel, '12-25 23:32') // T0 + 2min = 04:32 UTC -> 23:32 EST
})
