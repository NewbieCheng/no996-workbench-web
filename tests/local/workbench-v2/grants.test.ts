import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import {
  addProjectGrant,
  assessGrantIsolation,
  confirmCategories,
  extractEdges,
  listGrantedFiles,
  queryConfirmedIndex,
  removeProjectGrant,
  resolveGrantExecutionRoot,
  resolveProjectGrants,
  suggestCategory,
  type GrantFileView,
} from '../../../server/workbench-v2/grants.ts'

const ISOLATED = { verified: true } as const
const MARKERS = [
  'MIDDLE_SECRET_01_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_02_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_03_DO_NOT_CLASSIFY',
  'MIDDLE_SECRET_04_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_05_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_06_DO_NOT_CLASSIFY',
  'MIDDLE_SECRET_07_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_08_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_09_DO_NOT_CLASSIFY',
  'MIDDLE_SECRET_10_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_11_DO_NOT_CLASSIFY', 'MIDDLE_SECRET_12_DO_NOT_CLASSIFY',
]

function fixture(t: { after(fn: () => void): void }) {
  const root = mkdtempSync(join(tmpdir(), 'no996-grants-'))
  const businessRoot = join(root, 'spaces', 'space-a', 'workbench')
  let tick = 0
  const catalog = openCatalog({
    businessRoot, spaceId: 'space-a',
    now: () => new Date(Date.UTC(2026, 11, 25, 14, 0, tick++)),
  })
  t.after(() => {
    try { catalog.close() } finally { rmSync(root, { recursive: true, force: true }) }
  })
  return { root, businessRoot, catalog }
}

function registerProject(catalog: WorkbenchCatalog, projectId: string, directoryReal: string | null, spaceId = catalog.spaceId): void {
  const now = catalog.nowIso()
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_real, binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, 'active', 'test', ?, ?)`,
    projectId, spaceId, projectId, projectId, directoryReal, now, now,
  )
}

function writeText(dir: string, name: string, first: string, marker: string, last: string): void {
  writeFileSync(join(dir, name), `${first}\n\n${marker}\n\n${last}\n`, 'utf8')
}

function buildFifteenFixtures(root: string): { mainDir: string; extraDir: string } {
  const mainDir = join(root, 'main-project')
  const extraDir = join(root, 'extra-grant')
  mkdirSync(mainDir, { recursive: true })
  mkdirSync(extraDir, { recursive: true })
  const docs: Array<[string, string, string, string]> = [
    ['01-product-spec.txt', '产品规格说明书：青杯 500ml。', '请按产品说明书使用。', 'txt'],
    ['02-product-manual.md', '产品使用手册与参数说明。', '产品材质与型号以本手册为准。', 'txt'],
    ['03-brand-poster.txt', '品牌海报文案草案。', '品牌传播口径待确认。', 'txt'],
    ['04-brand-copy.md', '品牌营销推广文案。', '海报视觉与品牌口号。', 'txt'],
    ['06-sales-quote.txt', '销售报价单：客户渠道价格。', '报价有效期以订单为准。', 'txt'],
    ['07-sales-order.md', '销售订单与客户交付信息。', '销售话术仅供内部参考。', 'txt'],
    ['08-operations-sop.txt', '运营流程与库存排期计划。', '交付前完成质检流程。', 'txt'],
    ['09-legal-contract.md', '法务合同协议条款。', '合规与隐私授权须复核。', 'txt'],
    ['10-finance-invoice.txt', '财务发票与预算成本。', '报销付款以发票为准。', 'txt'],
  ]
  for (let index = 0; index < docs.length; index += 1) {
    const [name, first, last] = docs[index]
    writeText(mainDir, name, first, MARKERS[Number(name.slice(0, 2)) - 1], last)
  }
  writeFileSync(join(mainDir, '05-product-data.json'), JSON.stringify({
    title: '产品规格数据。', middle: MARKERS[4], closing: '以上为产品参数。',
  }, null, 2))
  writeText(extraDir, '11-product-notes.txt', '产品补充说明与规格。', MARKERS[10], '请结合产品说明书阅读。')
  writeFileSync(join(extraDir, '12-brand-plan.json'), JSON.stringify({
    title: '品牌营销计划。', middle: MARKERS[11], closing: '品牌推广排期待确认。',
  }, null, 2))
  writeFileSync(join(mainDir, '13-unsupported.bin'), Buffer.from([1, 2, 3, 4, 5]))
  writeFileSync(join(mainDir, '14-empty.txt'), '')
  writeFileSync(join(mainDir, '15-invalid.txt'), Buffer.from([0xff, 0xfe, 0xfd]))
  return { mainDir, extraDir }
}

function counts(catalog: WorkbenchCatalog, projectId: string): Record<string, number> {
  const rows = catalog.all<{ status: string; n: number }>(
    'SELECT status, COUNT(*) AS n FROM project_files WHERE space_id = ? AND project_id = ? GROUP BY status',
    catalog.spaceId, projectId,
  )
  return Object.fromEntries(rows.map((row) => [row.status, Number(row.n)]))
}

function byFilename(files: readonly GrantFileView[], filename: string): GrantFileView {
  const found = files.find((file) => file.filename === filename)
  assert.ok(found, `missing file view: ${filename}`)
  return found
}

test('15 files: 12 pending/3 skipped, middle marker never enters light classification', (t) => {
  const { root, catalog } = fixture(t)
  const { mainDir, extraDir } = buildFifteenFixtures(root)
  registerProject(catalog, 'prj-spring', mainDir)
  const main = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'main', isolation: ISOLATED })
  assert.equal(main.ok, true)
  if (!main.ok) return
  assert.equal(main.grant.writable, true)
  const extra = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'additional', path: extraDir, isolation: ISOLATED })
  assert.equal(extra.ok, true)
  if (!extra.ok) return
  assert.notEqual(extra.permissionVersion, main.permissionVersion)
  const resolved = resolveProjectGrants({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(resolved.ok, true)
  if (resolved.ok) {
    assert.equal(resolved.main.length, 1)
    assert.equal(resolved.additional.length, 1)
    assert.equal(resolved.readonly.length, 0)
    assert.equal(resolved.grants.find((grant) => grant.kind === 'readonly'), undefined)
  }
  const listed = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(listed.ok, true)
  if (!listed.ok) return
  assert.deepEqual(listed.progress, { processed: 15, total: 15, pending: 12, indexed: 0, skipped: 3, failed: 0 })
  assert.equal(listed.files.length, 15)
  assert.equal(listed.batch.hasMore, false)
  assert.equal(JSON.stringify(listed).includes(root), false)
  const pending = listed.files.filter((file) => file.status === 'pending')
  for (const file of pending) {
    assert.equal(file.firstLine.includes('MIDDLE_SECRET'), false)
    assert.equal(file.lastLine.includes('MIDDLE_SECRET'), false)
    const edges = extractEdges(file)
    assert.equal(edges.ok, true)
    if (edges.ok) {
      assert.equal(JSON.stringify(edges).includes('MIDDLE_SECRET'), false)
      const suggestion = suggestCategory(edges.edges)
      assert.equal(JSON.stringify(suggestion).includes('MIDDLE_SECRET'), false)
    }
    assert.equal(file.fileRef.includes(root), false)
  }
  assert.equal(pending.some((file) => file.firstLine.includes('MIDDLE_SECRET')), false)
  assert.equal(byFilename(listed.files, '01-product-spec.txt').category, 'product')
  assert.equal(byFilename(listed.files, '03-brand-poster.txt').category, 'brand')
  const skipped = listed.files.filter((file) => file.status === 'skipped')
  assert.deepEqual(new Set(skipped.map((file) => file.skipReason)), new Set(['unsupported-type', 'empty-text', 'invalid-utf8']))
  const hash = createHash('sha256').update(readFileSync(join(mainDir, '01-product-spec.txt'))).digest('hex')
  const stored = catalog.get<{ content_hash: string; version: string }>(
    "SELECT content_hash, version FROM project_files WHERE filename = '01-product-spec.txt'",
  )
  assert.equal(stored?.content_hash, hash)
  assert.equal(stored?.version, `sha256:${hash}`)
  assert.equal(JSON.stringify(listed).includes('MIDDLE_SECRET_01'), false)
})

test('confirm two, unchanged rescan stays 2 indexed/10 pending/3 skipped; replacement invalidates old confirmation', (t) => {
  const { root, catalog } = fixture(t)
  const { mainDir, extraDir } = buildFifteenFixtures(root)
  registerProject(catalog, 'prj-spring', mainDir)
  const main = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'main', isolation: ISOLATED })
  const extra = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'additional', path: extraDir, isolation: ISOLATED })
  assert.equal(main.ok, true)
  assert.equal(extra.ok, true)
  if (!main.ok || !extra.ok) return
  const first = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(first.ok, true)
  if (!first.ok) return
  const a = byFilename(first.files, '01-product-spec.txt')
  const b = byFilename(first.files, '03-brand-poster.txt')
  const unconfirmed = confirmCategories({
    catalog, projectId: 'prj-spring', confirmed: false, isolation: ISOLATED,
    selections: [{ sourceId: a.sourceId, category: 'product' }, { sourceId: b.sourceId, category: 'brand' }],
  })
  assert.equal(unconfirmed.ok, false)
  assert.equal(unconfirmed.code, 'CONFIRMATION_REQUIRED')
  assert.equal(unconfirmed.indexed, 0)
  const confirmed = confirmCategories({
    catalog, projectId: 'prj-spring', confirmed: true, isolation: ISOLATED,
    selections: [{ sourceId: a.sourceId, category: 'product' }, { sourceId: b.sourceId, category: 'brand' }],
  })
  assert.equal(confirmed.ok, true)
  assert.equal(confirmed.indexed, 2)
  assert.equal(confirmed.rejected, 0)
  assert.deepEqual(counts(catalog, 'prj-spring'), { indexed: 2, pending: 10, skipped: 3 })
  const query = queryConfirmedIndex({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(query.ok, true)
  if (query.ok) {
    assert.equal(query.items.length, 2)
    assert.deepEqual(query.items.map((item) => item.category).sort(), ['brand', 'product'])
    assert.equal(JSON.stringify(query).includes('MIDDLE_SECRET'), false)
    assert.equal(JSON.stringify(query).includes(root), false)
    assert.equal(JSON.stringify(query).includes('第一句'), false)
  }
  const rescan = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(rescan.ok, true)
  if (!rescan.ok) return
  assert.deepEqual(rescan.progress, { processed: 15, total: 15, pending: 10, indexed: 2, skipped: 3, failed: 0 })
  assert.deepEqual(counts(catalog, 'prj-spring'), { indexed: 2, pending: 10, skipped: 3 })
  assert.equal(catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM project_files WHERE project_id = ?', 'prj-spring')?.n, 15)

  writeText(mainDir, '01-product-spec.txt', '产品规格已更新。', 'REPLACED_SECRET_MIDDLE', '请按新版说明书使用。')
  const staleConfirm = confirmCategories({
    catalog, projectId: 'prj-spring', confirmed: true, isolation: ISOLATED,
    selections: [{ sourceId: a.sourceId, category: 'product' }],
  })
  assert.equal(staleConfirm.ok, false)
  assert.equal(staleConfirm.indexed, 0)
  assert.equal(staleConfirm.results[0]?.code, 'FILE_CHANGED')
  const afterReplace = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(afterReplace.ok, true)
  if (!afterReplace.ok) return
  assert.deepEqual(afterReplace.progress, { processed: 15, total: 15, pending: 11, indexed: 1, skipped: 3, failed: 0 })
  assert.deepEqual(counts(catalog, 'prj-spring'), { indexed: 1, pending: 11, skipped: 3 })
  const replaced = afterReplace.files.find((file) => file.sourceId === a.sourceId)
  assert.equal(replaced?.status, 'pending')
  assert.equal(replaced?.skipReason, 'stale:version-changed')
  assert.equal(replaced?.confirmedAt, null)
  assert.equal(replaced?.indexedAt, null)
  const afterQuery = queryConfirmedIndex({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(afterQuery.ok, true)
  if (afterQuery.ok) {
    assert.equal(afterQuery.items.length, 1)
    assert.equal(afterQuery.items[0]?.sourceId, b.sourceId)
  }
  const revoked = removeProjectGrant({ catalog, projectId: 'prj-spring', grantId: main.grant.grantId, isolation: ISOLATED })
  assert.equal(revoked.ok, true)
  if (revoked.ok) assert.ok(revoked.revokedFiles > 0)
  assert.equal(counts(catalog, 'prj-spring').indexed, undefined)
  const afterRevokeQuery = queryConfirmedIndex({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(afterRevokeQuery.ok, true)
  if (afterRevokeQuery.ok) assert.equal(afterRevokeQuery.items.length, 0)
  const onlyExtra = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(onlyExtra.ok, true)
  if (!onlyExtra.ok) return
  assert.deepEqual(onlyExtra.progress, { processed: 2, total: 2, pending: 2, indexed: 0, skipped: 0, failed: 0 })
  assert.equal(onlyExtra.grants.length, 1)
  assert.equal(onlyExtra.grants[0]?.kind, 'additional')
  const again = removeProjectGrant({ catalog, projectId: 'prj-spring', grantId: main.grant.grantId, isolation: ISOLATED })
  assert.equal(again.ok, true)
  if (again.ok) assert.equal(again.alreadyRevoked, true)
})

test('readonly is not writable, cross-space/sensitive/business paths are rejected, isolation is fail-closed', (t) => {
  const { root, businessRoot, catalog } = fixture(t)
  const mainDir = join(root, 'main-project')
  const readonlyDir = join(root, 'reference')
  const otherSpace = join(root, 'spaces', 'space-b', 'workbench', 'private')
  const sensitive = join(mainDir, '.git')
  for (const dir of [mainDir, readonlyDir, otherSpace, sensitive]) mkdirSync(dir, { recursive: true })
  writeText(mainDir, 'isolation-product.txt', '产品规格资料。', 'MIDDLE_SECRET_ISOLATION', '产品说明结束。')
  registerProject(catalog, 'prj-spring', mainDir)
  registerProject(catalog, 'prj-other', null, 'space-b')
  const main = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'main', isolation: ISOLATED })
  assert.equal(main.ok, true)
  const readonly = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'readonly', path: readonlyDir, isolation: ISOLATED })
  assert.equal(readonly.ok, true)
  if (!main.ok || !readonly.ok) return
  assert.equal(readonly.grant.writable, false)
  const readOnlyWrite = resolveGrantExecutionRoot({ catalog, projectId: 'prj-spring', grantId: readonly.grant.grantId, mode: 'write', isolation: ISOLATED })
  assert.equal(readOnlyWrite.ok, false)
  if (!readOnlyWrite.ok) assert.equal(readOnlyWrite.code, 'GRANT_READONLY')
  const readOnlyRead = resolveGrantExecutionRoot({ catalog, projectId: 'prj-spring', grantId: readonly.grant.grantId, mode: 'read', isolation: ISOLATED })
  assert.equal(readOnlyRead.ok, true)
  const crossSpace = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'additional', path: otherSpace, isolation: ISOLATED })
  assert.equal(crossSpace.ok, false)
  if (!crossSpace.ok) assert.equal(crossSpace.code, 'GRANT_CROSS_SPACE')
  const wrongProject = addProjectGrant({ catalog, projectId: 'prj-other', kind: 'additional', path: readonlyDir, isolation: ISOLATED })
  assert.equal(wrongProject.ok, false)
  if (!wrongProject.ok) assert.equal(wrongProject.code, 'PROJECT_SPACE_MISMATCH')
  const business = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'additional', path: businessRoot, isolation: ISOLATED })
  assert.equal(business.ok, false)
  if (!business.ok) assert.equal(business.code, 'GRANT_INSIDE_BUSINESS_DATA')
  const sensitiveGrant = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'additional', path: sensitive, isolation: ISOLATED })
  assert.equal(sensitiveGrant.ok, false)
  if (!sensitiveGrant.ok) assert.equal(sensitiveGrant.code, 'GRANT_SENSITIVE_PATH')
  const mainGrant = resolveProjectGrants({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(mainGrant.ok, true)
  const elevated = resolveProjectGrants({ catalog, projectId: 'prj-spring', isolation: { elevated: true } })
  assert.equal(elevated.ok, true)
  if (elevated.ok) {
    assert.equal(elevated.isolation.isolated, false)
    assert.equal(elevated.isolation.marker, 'unisolated')
  }
  assert.equal(assessGrantIsolation({ platform: 'win32' }).marker, 'isolation-unverified')
  assert.equal(assessGrantIsolation({ platform: 'win32', elevated: true }).isolated, false)
  assert.equal(assessGrantIsolation({ platform: 'linux', uid: 0 }).marker, 'unisolated')
  assert.equal(assessGrantIsolation({ platform: 'linux', uid: 1000 }).isolated, true)
  const listed = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(listed.ok, true)
  if (!listed.ok) return
  const source = listed.files.find((file) => file.status === 'pending')
  assert.ok(source)
  const blocked = confirmCategories({
    catalog, projectId: 'prj-spring', confirmed: true, isolation: { elevated: true },
    selections: [{ sourceId: source!.sourceId, category: 'product' }],
  })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.code, 'ISOLATION_UNVERIFIED')
  assert.equal(blocked.indexed, 0)
  assert.equal(mainGrant.ok && mainGrant.grants.length, 2)
})

test('directory junction is never followed and cannot be a grant root', (t) => {
  const { root, catalog } = fixture(t)
  const mainDir = join(root, 'main-project')
  const outside = join(root, 'outside')
  mkdirSync(mainDir, { recursive: true })
  mkdirSync(outside, { recursive: true })
  writeText(mainDir, 'safe.txt', '产品规格安全文件。', 'MIDDLE_SECRET_JUNCTION', '产品说明结束。')
  writeText(outside, 'secret.txt', '外部敏感资料。', 'MIDDLE_SECRET_OUTSIDE', '不应被读取。')
  const nestedLink = join(mainDir, 'linked-outside')
  const rootLink = join(root, 'linked-root')
  const linkType = process.platform === 'win32' ? 'junction' : 'dir'
  try {
    symlinkSync(outside, nestedLink, linkType)
    symlinkSync(mainDir, rootLink, linkType)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'EPERM' || code === 'EACCES') {
      t.skip(`cannot create directory link: ${code}`)
      return
    }
    throw error
  }
  registerProject(catalog, 'prj-spring', mainDir)
  const main = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'main', isolation: ISOLATED })
  assert.equal(main.ok, true)
  const linkedRoot = addProjectGrant({ catalog, projectId: 'prj-spring', kind: 'additional', path: rootLink, isolation: ISOLATED })
  assert.equal(linkedRoot.ok, false)
  if (!linkedRoot.ok) assert.equal(linkedRoot.code, 'GRANT_SYMLINK')
  const listed = listGrantedFiles({ catalog, projectId: 'prj-spring', isolation: ISOLATED })
  assert.equal(listed.ok, true)
  if (!listed.ok) return
  assert.equal(listed.files.some((file) => file.filename === 'secret.txt'), false)
  const linkEntry = listed.files.find((file) => file.filename === 'linked-outside')
  assert.equal(linkEntry?.status, 'skipped')
  assert.equal(linkEntry?.skipReason, 'symlink-not-followed')
  assert.equal(JSON.stringify(listed).includes('MIDDLE_SECRET_OUTSIDE'), false)
})

test('more than 100 files is split into <=100 batches and rejects invalid limit', (t) => {
  const { root, catalog } = fixture(t)
  const mainDir = join(root, 'many')
  mkdirSync(mainDir, { recursive: true })
  for (let index = 0; index < 105; index += 1) {
    const name = `doc-${String(index).padStart(3, '0')}.txt`
    writeText(mainDir, name, '产品资料。', `MIDDLE_SECRET_MANY_${index}`, '产品说明结束。')
  }
  registerProject(catalog, 'prj-many', mainDir)
  const grant = addProjectGrant({ catalog, projectId: 'prj-many', kind: 'main', isolation: ISOLATED })
  assert.equal(grant.ok, true)
  const tooLarge = listGrantedFiles({ catalog, projectId: 'prj-many', limit: 101, isolation: ISOLATED })
  assert.equal(tooLarge.ok, false)
  if (!tooLarge.ok) assert.equal(tooLarge.code, 'BATCH_LIMIT_INVALID')
  const first = listGrantedFiles({ catalog, projectId: 'prj-many', isolation: ISOLATED })
  assert.equal(first.ok, true)
  if (!first.ok) return
  assert.equal(first.files.length, 100)
  assert.deepEqual(first.progress, { processed: 100, total: 105, pending: 100, indexed: 0, skipped: 0, failed: 0 })
  assert.equal(first.batch.hasMore, true)
  assert.equal(first.batch.nextOffset, 100)
  const second = listGrantedFiles({ catalog, projectId: 'prj-many', offset: 100, isolation: ISOLATED })
  assert.equal(second.ok, true)
  if (!second.ok) return
  assert.equal(second.files.length, 5)
  assert.deepEqual(second.progress, { processed: 5, total: 105, pending: 5, indexed: 0, skipped: 0, failed: 0 })
  assert.equal(second.batch.hasMore, false)
  assert.equal(second.batch.nextOffset, null)
  assert.equal(catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM project_files WHERE project_id = ?', 'prj-many')?.n, 105)
})
