import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  renameSync, rmSync, statSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import test from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import {
  PROJECT_BACKUP_FORMAT, PROJECT_BACKUP_FORMAT_VERSION, PROJECT_BACKUP_MANIFEST,
  ProjectBackupError, createProjectBackup, previewProjectRestore, restoreProjectBackup, verifyProjectBackup,
} from '../../../server/workbench-v2/backup.ts'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import { initializeV2Root } from '../../../server/workbench-v2/paths.ts'
import { addProjectGrant, removeProjectGrant, resolveProjectGrants, queryConfirmedIndex } from '../../../server/workbench-v2/grants.ts'
import { fileRefFor, sourceIdFor, versionForHash } from '../../../server/workbench-v2/grants-model.ts'
import { createStudioService } from '../../../server/panels/studio.ts'

const ISOLATED = { verified: true } as const
const FIXED = new Date('2026-12-25T14:00:00.000Z')

function hash(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex')
}

function insertProject(catalog: WorkbenchCatalog, input: {
  projectId: string
  displayName: string
  directory: string
  externalRefs?: unknown[]
}): void {
  const now = FIXED.toISOString()
  const metadata = {
    version: 1, externalRefs: input.externalRefs ?? [], directoryName: basename(input.directory),
    directoryIdentity: null, access: 'write', inboxName: null, inboxReal: null, inboxIdentity: null, inboxMode: null,
  }
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real, inbox_ref,
       native_workspace_id, knowledge_ref, external_refs_json, binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'active', 'test', ?, ?)`,
    input.projectId, catalog.spaceId, input.displayName, input.displayName, `dir-${input.projectId}`,
    input.directory, null, null, null, JSON.stringify(metadata), now, now,
  )
}

function seedFile(
  catalog: WorkbenchCatalog,
  projectId: string,
  grant: { grantId: string; grantVersion: number },
  rel: string,
  content: string,
  status: 'indexed' | 'pending' | 'stale' | 'skipped' = 'indexed',
): void {
  const now = FIXED.toISOString()
  const digest = hash(content)
  catalog.run(
    `INSERT INTO project_files(space_id, project_id, source_id, file_ref, version, content_hash, filename,
       first_line, last_line, category, category_source, status, skip_reason, grant_version, confirmed_at, indexed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    catalog.spaceId, projectId, sourceIdFor(grant.grantId, rel), fileRefFor(grant.grantId, rel),
    versionForHash(digest), digest, basename(rel), '首行', '末行',
    status === 'indexed' ? 'product' : null, status === 'indexed' ? 'user' : null,
    status, status === 'indexed' ? null : status === 'stale' ? 'revoked' : 'needs-review',
    grant.grantVersion, status === 'indexed' ? now : null, status === 'indexed' ? now : null, now,
  )
}

function insertSession(catalog: WorkbenchCatalog, input: {
  sessionId: string; projectId: string; use?: string; documentId?: string | null
}): void {
  const now = FIXED.toISOString()
  catalog.run(
    `INSERT INTO sessions(space_id, session_id, use_kind, project_id, page_id, document_id, workspace_id, cwd_ref,
       parent_session_id, root_session_id, native_task_id, native_turn_id, source, binding_version, verification,
       status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, 'test', 1, 'verified', 'active', ?, ?)`,
    catalog.spaceId, input.sessionId, input.use ?? 'project-lead', input.projectId, 'wechat-article',
    input.documentId ?? null, `ws-${input.projectId}`, `dir-${input.projectId}`, now, now,
  )
}

function insertReceipts(catalog: WorkbenchCatalog, input: { projectId: string; sessionId: string; documentId: string; suffix: string }): void {
  const now = FIXED.toISOString()
  catalog.run(
    `INSERT INTO attempts(attempt_id, space_id, request_id, fingerprint, project_id, page_id, document_id,
       action_id, base_revision, input_json, status, native_session_id, native_turn_id, output_json, failure_stage, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'wechat:write', 1, ?, 'saved', ?, NULL, ?, NULL, ?, ?)`,
    `att-${input.suffix}`, catalog.spaceId, `req-${input.suffix}`, `fp-${input.suffix}`, input.projectId,
    'wechat-article', input.documentId, `{"prompt":"SECRET_PROMPT_${input.suffix}"}`, input.sessionId,
    `{"text":"SECRET_OUTPUT_${input.suffix}"}`, now, now,
  )
  catalog.run(
    `INSERT INTO attempt_steps(space_id, attempt_id, step, status, artifact_id, artifact_version, receipt_id, reason, updated_at)
     VALUES (?, ?, 'save', 'done', ?, 2, ?, 'ok', ?)`,
    catalog.spaceId, `att-${input.suffix}`, input.documentId, `receipt-${input.suffix}-1`, now,
  )
  catalog.run(
    `INSERT INTO activity_events(event_id, space_id, occurred_at, recorded_at, actor_type, actor_id, project_id,
       document_id, page_id, action, before_version, after_version, task_id, attempt_id, source, source_event_id,
       result, reason, visibility, target_ref, metadata_json)
     VALUES (?, ?, ?, ?, 'ai', ?, ?, ?, 'wechat-article', 'draft.save', 1, 2, ?, ?, 'studio', ?, 'success', 'ok', 'space', ?, ?)`,
    `evt-${input.suffix}`, catalog.spaceId, now, now, `actor-${input.suffix}`, input.projectId, input.documentId,
    `task-${input.suffix}`, `att-${input.suffix}`, `src-evt-${input.suffix}`, input.documentId,
    `{"secret":"SECRET_META_${input.suffix}"}`,
  )
}

function projectDigest(catalog: WorkbenchCatalog, projectId: string): string {
  const query = (sql: string, ...params: unknown[]): unknown[] => catalog.all(sql, ...params)
  const rows = {
    project: query('SELECT * FROM projects WHERE space_id=? AND project_id=?', catalog.spaceId, projectId),
    grants: query('SELECT * FROM project_grants WHERE space_id=? AND project_id=? ORDER BY grant_id', catalog.spaceId, projectId),
    files: query('SELECT * FROM project_files WHERE space_id=? AND project_id=? ORDER BY source_id', catalog.spaceId, projectId),
    sessions: query('SELECT * FROM sessions WHERE space_id=? AND project_id=? ORDER BY session_id', catalog.spaceId, projectId),
    attempts: query('SELECT * FROM attempts WHERE space_id=? AND project_id=? ORDER BY attempt_id', catalog.spaceId, projectId),
    events: query('SELECT * FROM activity_events WHERE space_id=? AND project_id=? ORDER BY event_id', catalog.spaceId, projectId),
    bindings: query('SELECT * FROM active_bindings WHERE space_id=? ORDER BY binding_key', catalog.spaceId),
  }
  return hash(JSON.stringify(rows))
}

async function makeWorld(t: { after(fn: () => void): void }) {
  const root = mkdtempSync(join(tmpdir(), 'no996-project-backup-'))
  const closers: (() => void)[] = []
  t.after(() => {
    for (const close of closers.reverse()) { try { close() } catch { /* already closed */ } }
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  })
  const dataRoot = join(root, 'data')
  initializeV2Root(dataRoot, () => FIXED)
  const northBusiness = join(dataRoot, 'spaces', 'space-north', 'workbench')
  const southBusiness = join(dataRoot, 'spaces', 'space-south', 'workbench')
  const north = openCatalog({ businessRoot: northBusiness, spaceId: 'space-north', now: () => FIXED })
  const south = openCatalog({ businessRoot: southBusiness, spaceId: 'space-south', now: () => FIXED })
  closers.push(() => north.close(), () => south.close())
  const docs = join(root, 'docs')
  const northMain = join(docs, 'north-main')
  const northShared = join(docs, 'north-shared')
  const southMain = join(docs, 'south-main')
  const otherMain = join(docs, 'other-main')
  for (const dir of [northMain, join(northMain, 'sub'), northShared, southMain, otherMain]) mkdirSync(dir, { recursive: true })
  const northManual = '# 青杯手册\n\n杯盖可拆洗。\n\nNORTH_SECRET_MANUAL\n'
  const secondSegment = '第二段\n\n杯盖可拆洗。\n'
  const sharedManual = '共享资料\n\nSHARED_MANUAL_SECRET\n'
  const southManual = '南岸手册\n\nSOUTH_SECRET_MANUAL\n'
  const otherManual = '同空间其他项目\n\nOTHER_PROJECT_SECRET\n'
  writeFileSync(join(northMain, '手册.md'), northManual)
  writeFileSync(join(northMain, 'sub', '第二段.md'), secondSegment)
  writeFileSync(join(northMain, '待确认.txt'), '待确认内容\n\nPENDING_NORTH\n')
  writeFileSync(join(northMain, '废弃.md'), '废弃内容\n')
  writeFileSync(join(northMain, '.env'), 'SECRET_DOTENV_SHOULD_NOT_LEAK=1\n')
  writeFileSync(join(northMain, 'late.txt'), 'WAL_ONLY_LATE_FILE\n')
  writeFileSync(join(northShared, '共享手册.md'), sharedManual)
  writeFileSync(join(southMain, '手册.md'), southManual)
  writeFileSync(join(otherMain, '手册.md'), otherManual)

  const northExternalRefs = [
    { kind: 'video-project', projectId: 'openfilm-spring', version: 'v3', unavailableReason: 'not-found' },
    { kind: 'library', url: 'https://library.example.test/qingbei?token=SECRET_QUERY', ref: 'lib-qingbei' },
    { kind: 'secret', apiKey: 'SHOULD_NOT_LEAK', path: 'C:\\Users\\Private\\private.md' },
  ]
  insertProject(north, { projectId: 'prj-north', displayName: '春季新品发布', directory: northMain, externalRefs: northExternalRefs })
  insertProject(south, { projectId: 'prj-south', displayName: '春季新品发布', directory: southMain })
  insertProject(north, { projectId: 'prj-other', displayName: '春季新品发布', directory: otherMain })
  const northMainGrant = addProjectGrant({ catalog: north, projectId: 'prj-north', kind: 'main', isolation: ISOLATED })
  assert.equal(northMainGrant.ok, true)
  if (!northMainGrant.ok) throw new Error('north main grant failed')
  const northSharedGrant = addProjectGrant({ catalog: north, projectId: 'prj-north', kind: 'readonly', path: northShared, isolation: ISOLATED })
  assert.equal(northSharedGrant.ok, true)
  if (!northSharedGrant.ok) throw new Error('north shared grant failed')
  const southGrant = addProjectGrant({ catalog: south, projectId: 'prj-south', kind: 'main', isolation: ISOLATED })
  assert.equal(southGrant.ok, true)
  if (!southGrant.ok) throw new Error('south grant failed')
  const otherGrant = addProjectGrant({ catalog: north, projectId: 'prj-other', kind: 'main', isolation: ISOLATED })
  assert.equal(otherGrant.ok, true)
  if (!otherGrant.ok) throw new Error('other grant failed')

  seedFile(north, 'prj-north', northMainGrant.grant, '手册.md', northManual, 'indexed')
  seedFile(north, 'prj-north', northMainGrant.grant, 'sub/第二段.md', secondSegment, 'indexed')
  seedFile(north, 'prj-north', northMainGrant.grant, '待确认.txt', '待确认内容\n\nPENDING_NORTH\n', 'pending')
  seedFile(north, 'prj-north', northMainGrant.grant, '废弃.md', '废弃内容\n', 'stale')
  seedFile(north, 'prj-north', northSharedGrant.grant, '共享手册.md', sharedManual, 'indexed')
  // A committed row that is present in WAL while the source catalog stays open.
  north.get('PRAGMA wal_autocheckpoint = 0')
  seedFile(north, 'prj-north', northMainGrant.grant, 'late.txt', 'WAL_ONLY_LATE_FILE\n', 'indexed')
  seedFile(south, 'prj-south', southGrant.grant, '手册.md', southManual, 'indexed')
  seedFile(north, 'prj-other', otherGrant.grant, '手册.md', otherManual, 'indexed')

  insertSession(north, { sessionId: 'sess-lead-north', projectId: 'prj-north', documentId: 'draft-north' })
  insertReceipts(north, { projectId: 'prj-north', sessionId: 'sess-lead-north', documentId: 'draft-north', suffix: 'north' })
  north.run(
    `INSERT INTO active_bindings(space_id, binding_key, session_id, binding_version, updated_at)
     VALUES (?, 'project-lead:prj-north', 'sess-lead-north', 1, ?)`,
    north.spaceId, FIXED.toISOString(),
  )
  insertSession(south, { sessionId: 'sess-lead-south', projectId: 'prj-south', documentId: 'draft-south' })
  insertReceipts(south, { projectId: 'prj-south', sessionId: 'sess-lead-south', documentId: 'draft-south', suffix: 'south' })
  south.run(
    `INSERT INTO active_bindings(space_id, binding_key, session_id, binding_version, updated_at)
     VALUES (?, 'project-lead:prj-south', 'sess-lead-south', 1, ?)`,
    south.spaceId, FIXED.toISOString(),
  )
  insertSession(north, { sessionId: 'sess-other', projectId: 'prj-other', documentId: 'draft-other' })
  insertReceipts(north, { projectId: 'prj-other', sessionId: 'sess-other', documentId: 'draft-other', suffix: 'other' })

  const northStudio = createStudioService({ rootDir: northBusiness, layout: 'v2' })
  const scope = { pageId: 'wechat-article', projectId: 'prj-north' }
  const v1 = { content: '开场\n原段\n结尾' }
  const v2 = { content: '开场\n杯盖可拆洗。\n结尾' }
  await northStudio.saveDraft({ ...scope, draftId: 'draft-north', mutationId: 'north-draft-1', expectedRevision: 0, title: '首发稿', data: v1 })
  await northStudio.saveVersion({ ...scope, mutationId: 'north-version-1', title: '首发稿', data: v1 })
  await northStudio.saveDraft({ ...scope, draftId: 'draft-north', mutationId: 'north-draft-2', expectedRevision: 2, title: '首发稿', data: v2 })
  await northStudio.saveVersion({ ...scope, mutationId: 'north-version-2', title: '首发稿', data: v2 })
  await northStudio.saveDraft({ pageId: 'wechat-article', projectId: 'prj-other', draftId: 'draft-other', mutationId: 'other-draft-1', expectedRevision: 0, title: '同空间同名项目稿', data: { content: 'OTHER_PROJECT_SECRET' } })
  const southStudio = createStudioService({ rootDir: southBusiness, layout: 'v2' })
  await southStudio.saveDraft({ pageId: 'wechat-article', projectId: 'prj-south', draftId: 'draft-south', mutationId: 'south-draft-1', expectedRevision: 0, title: '南岸首发稿', data: { content: 'SOUTH_SECRET_MANUAL' } })

  return {
    root, dataRoot, northBusiness, southBusiness, north, south, docs, northMain, northShared, southMain, otherMain,
    northMainGrant: northMainGrant.grant, northSharedGrant: northSharedGrant.grant, southGrant: southGrant.grant, otherGrant: otherGrant.grant,
    northManual, secondSegment, sharedManual, southManual, otherManual, v1, v2,
    registerClose: (fn: () => void) => { closers.push(fn) },
  }
}

function copyBackup(source: string, destination: string): void {
  cpSync(source, destination, { recursive: true })
}

function sqliteRows<T = Record<string, any>>(file: string, sql: string): T[] {
  const db = new DatabaseSync(file, { readOnly: true })
  try { return db.prepare(sql).all() as unknown as T[] } finally { db.close() }
}

test('exports only the target project, a consistent catalog snapshot, active originals and Studio V1/V2', async (t) => {
  const world = await makeWorld(t)
  const before = projectDigest(world.north, 'prj-north')
  const backupDir = join(world.root, 'out', 'north-backup')
  const walPath = `${world.north.paths.catalogFile}-wal`
  assert.equal(existsSync(walPath), true, 'the source catalog should have an uncheckpointed WAL')
  assert.ok(statSync(walPath).size > 0)
  const result = await createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: backupDir, now: () => FIXED })
  assert.equal(result.ok, true)
  assert.equal(result.manifest.format, PROJECT_BACKUP_FORMAT)
  assert.equal(result.manifest.formatVersion, PROJECT_BACKUP_FORMAT_VERSION)
  assert.deepEqual(result.manifest.projects.map((project) => project.originalProjectId), ['prj-north'])
  assert.equal(result.manifest.source.catalogRevision.length, 64)
  assert.equal(result.manifestSha256, hash(readFileSync(join(backupDir, PROJECT_BACKUP_MANIFEST))))
  const objectNames = result.manifest.objects.filter((object) => object.kind === 'grant-file').map((object) => object.source.relativePath)
  assert.ok(objectNames.includes('手册.md'))
  assert.ok(objectNames.includes('sub/第二段.md'))
  assert.ok(objectNames.includes('待确认.txt'))
  assert.ok(objectNames.includes('late.txt'), 'WAL rows must be in the snapshot')
  assert.ok(objectNames.includes('共享手册.md'))
  assert.equal(objectNames.includes('废弃.md'), false)
  assert.equal(objectNames.some((name) => name.endsWith('.env')), false)
  const manualObject = result.manifest.objects.find((object) => object.source.relativePath === '手册.md')
  assert.ok(manualObject)
  assert.equal(manualObject.version, versionForHash(hash(world.northManual)))
  assert.equal(manualObject.contentHash, hash(world.northManual))
  assert.equal(manualObject.required, true)
  assert.ok(result.manifest.objects.some((object) => object.kind === 'studio-draft' && object.source.draftId === 'draft-north'))
  assert.equal(result.manifest.objects.filter((object) => object.kind === 'studio-version' && object.projectId === 'prj-north').length, 2)
  assert.ok(result.manifest.missing.some((item) => item.kind === 'file' && item.objectId === `file:${sourceIdFor(world.northMainGrant.grantId, '废弃.md')}`))
  const externalMissing = result.manifest.missing.filter((item) => item.kind === 'external')
  assert.equal(externalMissing.length, 2)
  assert.ok(externalMissing.some((item) => item.reason === 'not-found'))
  assert.ok(result.manifest.externalRefs.some((ref) => ref.kind === 'video-project' && ref.externalProjectId === 'openfilm-spring' && ref.version === 'v3'))
  const libraryRef = result.manifest.externalRefs.find((ref) => ref.kind === 'library')
  assert.equal(libraryRef?.url, 'https://library.example.test/qingbei')
  const secretRef = result.manifest.externalRefs.find((ref) => ref.kind === 'secret')
  assert.equal(secretRef?.unavailableReason, 'non-public-reference')
  assert.equal('apiKey' in (secretRef ?? {}), false)
  assert.equal('path' in (secretRef ?? {}), false)
  assert.ok(result.manifest.versionMap.projects['prj-north'].files.some((file) => file.sourceId === manualObject.source.sourceId))

  const manifestText = JSON.stringify(result.manifest)
  for (const forbidden of [
    world.docs, world.northBusiness, world.dataRoot, 'SHOULD_NOT_LEAK', 'SECRET_QUERY', 'SECRET_PROMPT', 'SECRET_OUTPUT',
    'SECRET_META', 'SECRET_DOTENV', 'SOUTH_SECRET_MANUAL', 'OTHER_PROJECT_SECRET', 'prj-south', 'prj-other',
  ]) assert.equal(manifestText.includes(forbidden), false, `manifest leaked ${forbidden}`)
  const snapshotText = JSON.stringify([
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM projects'),
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM project_grants'),
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM project_files'),
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM sessions'),
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM attempts'),
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM attempt_steps'),
    ...sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT * FROM activity_events'),
  ])
  for (const forbidden of [world.docs, world.northBusiness, 'SHOULD_NOT_LEAK', 'SECRET_QUERY', 'SECRET_PROMPT', 'SECRET_OUTPUT', 'SECRET_META', 'SOUTH_SECRET_MANUAL', 'OTHER_PROJECT_SECRET', 'prj-south', 'prj-other']) {
    assert.equal(snapshotText.includes(forbidden), false, `snapshot leaked ${forbidden}`)
  }
  assert.deepEqual(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT project_id FROM projects ORDER BY project_id').map((row) => row.project_id), ['prj-north'])
  assert.equal(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT COUNT(*) AS n FROM active_bindings')[0].n, 0)
  assert.equal(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT COUNT(*) AS n FROM project_previews')[0].n, 0)
  assert.equal(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT path_real FROM project_grants ORDER BY grant_id')[0]?.path_real, 'backup:redacted')
  assert.equal(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT input_json, output_json FROM attempts')[0].input_json, '{}')
  assert.equal(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT input_json, output_json FROM attempts')[0].output_json, null)
  assert.equal(sqliteRows(join(backupDir, 'catalog.sqlite'), 'SELECT metadata_json FROM activity_events')[0].metadata_json, '{}')

  const verification = await verifyProjectBackup(backupDir)
  assert.equal(verification.ok, true, verification.errors.join(','))
  assert.equal((await verifyProjectBackup(backupDir, { expectedManifestSha256: result.manifestSha256 })).ok, true)
  assert.equal((await verifyProjectBackup(backupDir, { expectedManifestSha256: '0'.repeat(64) })).ok, false)
  assert.equal(projectDigest(world.north, 'prj-north'), before, 'backup must not mutate the source project')
  assert.equal(readFileSync(join(world.northMain, '手册.md'), 'utf8'), world.northManual)
})

test('restores into a blank V2 root with new identities, inactive grants/bindings and readable Studio versions', async (t) => {
  const world = await makeWorld(t)
  const before = projectDigest(world.north, 'prj-north')
  const backupDir = join(world.root, 'out', 'north-backup')
  const exported = await createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: backupDir, now: () => FIXED })
  const targetRoot = join(world.root, 'restore-root')
  const preview = await previewProjectRestore({ backupDir, targetDataRoot: targetRoot, newSpaceId: 'space-restored' })
  assert.equal(preview.ok, true, preview.errors.join(','))
  assert.equal(preview.canRestore, true)
  const restored = await restoreProjectBackup({
    backupDir, targetDataRoot: targetRoot, newSpaceId: 'space-restored', expectedManifestSha256: exported.manifestSha256, now: () => FIXED,
  })
  assert.equal(restored.ok, true)
  assert.equal(restored.activeGrants, 0)
  assert.equal(restored.activeBindings, 0)
  const newProjectId = restored.projectId
  assert.notEqual(newProjectId, 'prj-north')
  assert.equal(restored.mappings.projects['prj-north'], newProjectId)
  assert.notEqual(restored.mappings.grants[world.northMainGrant.grantId], world.northMainGrant.grantId)
  assert.equal(restored.restored.projects, 1)
  assert.equal(restored.restored.studioVersions, 2)
  assert.equal(restored.restored.missingExternal.length, 2)
  assert.ok(restored.restored.missingExternal.some((item) => item.reason === 'not-found'))
  const business = restored.target.businessRoot
  const catalog = openCatalog({ businessRoot: business, spaceId: 'space-restored', now: () => FIXED })
  world.registerClose(() => catalog.close())
  const project = catalog.get<any>('SELECT * FROM projects WHERE project_id=?', newProjectId)
  assert.equal(project.status, 'restored')
  assert.equal(project.space_id, 'space-restored')
  assert.equal(project.directory_real.startsWith(restored.target.workspaceRoot), true)
  assert.equal(project.directory_real.startsWith(world.docs), false)
  assert.equal(existsSync(project.directory_real), true)
  assert.equal(project.native_workspace_id, null)
  assert.equal(project.knowledge_ref, null)
  const grants = catalog.all<any>('SELECT * FROM project_grants WHERE project_id=? ORDER BY grant_id', newProjectId)
  assert.equal(grants.length, 2)
  assert.equal(grants.every((grant) => grant.status !== 'active'), true)
  assert.equal(grants.every((grant) => existsSync(grant.path_real)), true)
  assert.equal(catalog.get<any>('SELECT COUNT(*) AS n FROM active_bindings').n, 0)
  assert.equal(catalog.get<any>('SELECT COUNT(*) AS n FROM project_previews').n, 0)
  assert.equal(catalog.get<any>('SELECT COUNT(*) AS n FROM projects').n, 1)
  const newSessionId = restored.mappings.sessions['sess-lead-north']
  const session = catalog.get<any>('SELECT * FROM sessions WHERE session_id=?', newSessionId)
  assert.equal(session.verification, 'offline')
  assert.equal(session.status, 'restored')
  assert.equal(session.workspace_id, null)
  assert.equal(session.cwd_ref, null)
  const attempt = catalog.get<any>('SELECT * FROM attempts WHERE attempt_id=?', restored.mappings.attempts['att-north'])
  assert.equal(attempt.status, 'saved')
  assert.equal(attempt.input_json, '{}')
  assert.equal(attempt.output_json, null)
  assert.equal(attempt.native_session_id, newSessionId)
  const step = catalog.get<any>('SELECT * FROM attempt_steps WHERE attempt_id=? AND step=?', attempt.attempt_id, 'save')
  assert.equal(step.artifact_id, restored.mappings.studioDrafts['draft-north'])
  assert.equal(step.receipt_id, 'receipt-north-1')
  const event = catalog.get<any>('SELECT * FROM activity_events WHERE event_id=?', restored.mappings.events['evt-north'])
  assert.equal(event.document_id, restored.mappings.studioDrafts['draft-north'])
  assert.equal(event.attempt_id, attempt.attempt_id)
  assert.equal(event.metadata_json, '{}')
  const provenance = catalog.all<any>('SELECT * FROM restore_provenance ORDER BY object_kind, old_id')
  assert.ok(provenance.some((row) => row.object_kind === 'project' && row.old_id === 'prj-north' && row.new_id === newProjectId && row.source_space_id === 'space-north'))
  assert.ok(provenance.some((row) => row.object_kind === 'grant' && row.old_id === world.northMainGrant.grantId && row.new_id === restored.mappings.grants[world.northMainGrant.grantId]))
  assert.ok(provenance.some((row) => row.object_kind === 'session' && row.old_id === 'sess-lead-north' && row.new_id === newSessionId))
  assert.ok(provenance.some((row) => row.object_kind === 'studio-version' && row.new_id === restored.mappings.studioVersions[Object.keys(restored.mappings.studioVersions)[0]]))
  const restoredMainGrantId = restored.mappings.grants[world.northMainGrant.grantId]
  const restoredManualPath = join(restored.target.workspaceRoot, 'projects', newProjectId, 'grants', restoredMainGrantId, '手册.md')
  assert.equal(readFileSync(restoredManualPath, 'utf8'), world.northManual)
  assert.equal(readFileSync(restoredManualPath, 'utf8').includes('SOUTH_SECRET_MANUAL'), false)
  const restoredManualRow = catalog.get<any>('SELECT * FROM project_files WHERE source_id=?', restored.mappings.sources[sourceIdFor(world.northMainGrant.grantId, '手册.md')])
  assert.equal(restoredManualRow.version, versionForHash(hash(world.northManual)))
  assert.equal(restoredManualRow.status, 'stale')
  assert.equal(restoredManualRow.skip_reason, 'restored-awaiting-grant')
  assert.equal(resolveProjectGrants({ catalog, projectId: newProjectId, isolation: ISOLATED }).ok, false)
  const index = queryConfirmedIndex({ catalog, projectId: newProjectId, isolation: ISOLATED })
  assert.equal(index.ok, false)

  const studio = createStudioService({ rootDir: business, layout: 'v2' })
  const snapshot = await studio.snapshot({ pageId: 'wechat-article', projectId: newProjectId })
  assert.equal(snapshot.available, true)
  assert.equal(snapshot.draft?.title, '首发稿')
  assert.deepEqual(snapshot.draft?.data, world.v2)
  assert.equal(snapshot.draft?.id, restored.mappings.studioDrafts['draft-north'])
  assert.equal(snapshot.history.length, 2)
  assert.deepEqual(snapshot.history.map((version: any) => version.data), [world.v2, world.v1])
  assert.equal(snapshot.history[0].id, restored.mappings.studioVersions[Object.keys(restored.mappings.studioVersions)[0]])
  assert.equal(snapshot.runs.length, 0)
  assert.equal(snapshot.requests.length, 0)
  assert.equal(snapshot.history.some((version: any) => JSON.stringify(version).includes('SOUTH_SECRET_MANUAL') || JSON.stringify(version).includes('OTHER_PROJECT_SECRET')), false)
  const restoredText = JSON.stringify([
    ...catalog.all<any>('SELECT * FROM projects'), ...catalog.all<any>('SELECT * FROM project_grants'),
    ...catalog.all<any>('SELECT * FROM project_files'), ...catalog.all<any>('SELECT * FROM sessions'),
    ...catalog.all<any>('SELECT * FROM attempts'), ...catalog.all<any>('SELECT * FROM attempt_steps'),
    ...catalog.all<any>('SELECT * FROM activity_events'),
  ])
  for (const forbidden of [world.docs, world.northBusiness, world.dataRoot, 'SHOULD_NOT_LEAK', 'SECRET_QUERY', 'SECRET_PROMPT', 'SECRET_OUTPUT', 'SECRET_META', 'SOUTH_SECRET_MANUAL', 'OTHER_PROJECT_SECRET', 'prj-south', 'prj-other']) {
    assert.equal(restoredText.includes(forbidden), false, `restored catalog leaked ${forbidden}`)
  }
  assert.equal(projectDigest(world.north, 'prj-north'), before, 'restore must not mutate the original project')
  assert.equal(world.north.get<any>('SELECT session_id FROM active_bindings WHERE binding_key=?', 'project-lead:prj-north').session_id, 'sess-lead-north')
  assert.equal(readFileSync(join(world.northMain, '手册.md'), 'utf8'), world.northManual)
  assert.equal((await verifyProjectBackup(backupDir, { expectedManifestSha256: exported.manifestSha256 })).ok, true)
})

test('tampered files, path traversal, unexpected entries, junctions and non-empty roots are refused', async (t) => {
  const world = await makeWorld(t)
  const backupDir = join(world.root, 'out', 'north-backup')
  const exported = await createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: backupDir, now: () => FIXED })
  const originalObject = exported.manifest.objects.find((object) => object.kind === 'grant-file')
  assert.ok(originalObject)

  const tamperedFile = join(world.root, 'tampered-file')
  copyBackup(backupDir, tamperedFile)
  writeFileSync(join(tamperedFile, originalObject.path), 'TAMPERED_BYTES')
  const fileCheck = await verifyProjectBackup(tamperedFile)
  assert.equal(fileCheck.ok, false)
  assert.ok(fileCheck.errors.some((error) => error.startsWith('SIZE_MISMATCH:') || error.startsWith('HASH_MISMATCH:')))
  const fileTarget = join(world.root, 'target-tampered-file')
  await assert.rejects(() => restoreProjectBackup({ backupDir: tamperedFile, targetDataRoot: fileTarget, newSpaceId: 'space-tampered' }), (error: any) => error instanceof ProjectBackupError && error.code === 'RESTORE_PREFLIGHT_FAILED')
  assert.equal(existsSync(fileTarget), false)

  const traversal = join(world.root, 'tampered-traversal')
  copyBackup(backupDir, traversal)
  const traversalManifestPath = join(traversal, PROJECT_BACKUP_MANIFEST)
  const traversalManifest = JSON.parse(readFileSync(traversalManifestPath, 'utf8'))
  traversalManifest.objects[0].path = '../escape'
  traversalManifest.files[0].path = '../escape'
  writeFileSync(traversalManifestPath, JSON.stringify(traversalManifest))
  const traversalCheck = await verifyProjectBackup(traversal)
  assert.equal(traversalCheck.ok, false)
  assert.ok(traversalCheck.errors.some((error) => error.includes('MANIFEST_OBJECT_INVALID') || error.includes('MANIFEST_FILE_RECORD_INVALID')))
  const traversalTarget = join(world.root, 'target-traversal')
  await assert.rejects(() => restoreProjectBackup({ backupDir: traversal, targetDataRoot: traversalTarget, newSpaceId: 'space-traversal' }), (error: any) => error instanceof ProjectBackupError && error.code === 'RESTORE_PREFLIGHT_FAILED')
  assert.equal(existsSync(traversalTarget), false)
  assert.equal(existsSync(join(world.root, 'escape')), false)

  const extra = join(world.root, 'tampered-extra')
  copyBackup(backupDir, extra)
  writeFileSync(join(extra, 'unexpected.txt'), 'extra')
  const extraCheck = await verifyProjectBackup(extra)
  assert.equal(extraCheck.ok, false)
  assert.ok(extraCheck.errors.includes('UNEXPECTED_FILE:unexpected.txt'))

  const junction = join(world.root, 'tampered-junction')
  copyBackup(backupDir, junction)
  let junctionCreated = false
  try {
    renameSync(join(junction, 'originals'), join(junction, 'originals-real'))
    symlinkSync('originals-real', join(junction, 'originals'), process.platform === 'win32' ? 'junction' : 'dir')
    junctionCreated = true
  } catch (error) {
    t.diagnostic(`junction creation unavailable: ${String(error)}`)
  }
  if (junctionCreated) {
    const junctionCheck = await verifyProjectBackup(junction)
    assert.equal(junctionCheck.ok, false)
    assert.ok(junctionCheck.errors.some((error) => error.startsWith('SYMLINK_NOT_ALLOWED:')))
    await assert.rejects(() => restoreProjectBackup({ backupDir: junction, targetDataRoot: join(world.root, 'target-junction'), newSpaceId: 'space-junction' }), (error: any) => error instanceof ProjectBackupError && error.code === 'RESTORE_PREFLIGHT_FAILED')
  }

  const nonEmpty = join(world.root, 'non-empty-root')
  mkdirSync(nonEmpty)
  writeFileSync(join(nonEmpty, 'keep.txt'), 'keep me')
  const nonEmptyPreview = await previewProjectRestore({ backupDir, targetDataRoot: nonEmpty, newSpaceId: 'space-restored' })
  assert.equal(nonEmptyPreview.ok, false)
  assert.ok(nonEmptyPreview.errors.includes('ROOT_NOT_EMPTY'))
  await assert.rejects(() => restoreProjectBackup({ backupDir, targetDataRoot: nonEmpty, newSpaceId: 'space-restored' }), (error: any) => error instanceof ProjectBackupError && error.code === 'RESTORE_PREFLIGHT_FAILED')
  assert.equal(readFileSync(join(nonEmpty, 'keep.txt'), 'utf8'), 'keep me')
  assert.equal(readdirSync(nonEmpty).join(','), 'keep.txt')
  const initializedNonEmpty = join(world.root, 'non-empty-v2-root')
  initializeV2Root(initializedNonEmpty, () => FIXED)
  mkdirSync(join(initializedNonEmpty, 'spaces', 'existing', 'workbench'), { recursive: true })
  const nonEmptyV2 = await previewProjectRestore({ backupDir, targetDataRoot: initializedNonEmpty, newSpaceId: 'space-restored' })
  assert.equal(nonEmptyV2.ok, false)
  assert.ok(nonEmptyV2.errors.includes('ROOT_NOT_EMPTY'))
  assert.equal(existsSync(join(initializedNonEmpty, 'spaces', 'space-restored')), false)
})

test('restore failures never publish a half-built project and roll back after publish verification failure', async (t) => {
  const world = await makeWorld(t)
  const backupDir = join(world.root, 'out', 'north-backup')
  await createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: backupDir, now: () => FIXED })
  const stagedTarget = join(world.root, 'fail-staged')
  await assert.rejects(() => restoreProjectBackup({
    backupDir, targetDataRoot: stagedTarget, newSpaceId: 'space-fail-staged',
    onPhase: (phase) => { if (phase === 'staged') throw new Error('simulated staged failure') },
  }), /simulated staged failure/)
  assert.equal(existsSync(stagedTarget), false)

  const publishedTarget = join(world.root, 'fail-published')
  await assert.rejects(() => restoreProjectBackup({
    backupDir, targetDataRoot: publishedTarget, newSpaceId: 'space-fail-published',
    onPhase: (phase) => { if (phase === 'published') throw new Error('simulated published failure') },
  }), /simulated published failure/)
  assert.equal(existsSync(publishedTarget), false)

  const emptyExisting = join(world.root, 'fail-empty-existing')
  mkdirSync(emptyExisting)
  await assert.rejects(() => restoreProjectBackup({
    backupDir, targetDataRoot: emptyExisting, newSpaceId: 'space-fail-empty',
    onPhase: (phase) => { if (phase === 'published') throw new Error('simulated existing root failure') },
  }), /simulated existing root failure/)
  assert.equal(existsSync(emptyExisting), true)
  assert.deepEqual(readdirSync(emptyExisting), [])

  const corruptedTarget = join(world.root, 'fail-readback')
  await assert.rejects(() => restoreProjectBackup({
    backupDir, targetDataRoot: corruptedTarget, newSpaceId: 'space-fail-readback',
    onPhase: (phase, rootDir) => {
      if (phase !== 'published') return
      const file = join(rootDir, 'spaces', 'space-fail-readback', 'workspace', 'projects')
      const projectId = readdirSync(file)[0]
      const grantsDir = join(file, projectId, 'grants')
      for (const grantId of readdirSync(grantsDir)) {
        const manual = join(grantsDir, grantId, '手册.md')
        if (existsSync(manual)) writeFileSync(manual, 'CORRUPT_AFTER_PUBLISH')
      }
    },
  }), (error: any) => error instanceof ProjectBackupError && error.code === 'RESTORE_READBACK_FAILED')
  assert.equal(existsSync(corruptedTarget), false)
})

test('concurrent original edits, corrupt required originals and concurrent catalog writes abort the batch', async (t) => {
  const world = await makeWorld(t)
  const outDir = join(world.root, 'out', 'north-backup')
  await assert.rejects(() => createProjectBackup({
    catalog: world.north, projectIds: ['prj-north'], outputDir: outDir, now: () => FIXED,
    onPhase: (phase) => {
      if (phase === 'originals') writeFileSync(join(world.northMain, '手册.md'), `${world.northManual}CONCURRENT_EDIT`)
    },
  }), (error: any) => error instanceof ProjectBackupError && error.code === 'SOURCE_CHANGED')
  assert.equal(existsSync(outDir), false)
  assert.equal(existsSync(join(world.root, 'out', '.north-backup.tmp')), false)

  const corruptWorld = await makeWorld(t)
  const corruptOut = join(corruptWorld.root, 'out', 'north-backup')
  writeFileSync(join(corruptWorld.northMain, '手册.md'), `${corruptWorld.northManual}CORRUPTED_BEFORE_READ`)
  await assert.rejects(() => createProjectBackup({ catalog: corruptWorld.north, projectIds: ['prj-north'], outputDir: corruptOut, now: () => FIXED }), (error: any) => error instanceof ProjectBackupError && error.code === 'REQUIRED_ORIGINAL_UNAVAILABLE')
  assert.equal(existsSync(corruptOut), false)

  const catalogWorld = await makeWorld(t)
  const catalogOut = join(catalogWorld.root, 'out', 'north-backup')
  await assert.rejects(() => createProjectBackup({
    catalog: catalogWorld.north, projectIds: ['prj-north'], outputDir: catalogOut, now: () => FIXED,
    onPhase: (phase) => {
      if (phase === 'snapshot') catalogWorld.north.run('UPDATE projects SET binding_version=binding_version+1 WHERE project_id=?', 'prj-north')
    },
  }), (error: any) => error instanceof ProjectBackupError && error.code === 'SOURCE_CHANGED')
  assert.equal(existsSync(catalogOut), false)
})

test('revoking a shared readonly grant excludes its original and restored permissions stay inactive', async (t) => {
  const world = await makeWorld(t)
  const before = await createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: join(world.root, 'out', 'before-revoke'), now: () => FIXED })
  assert.ok(before.manifest.objects.some((object) => object.kind === 'grant-file' && object.source.relativePath === '共享手册.md'))
  const removed = removeProjectGrant({ catalog: world.north, projectId: 'prj-north', grantId: world.northSharedGrant.grantId, isolation: ISOLATED })
  assert.equal(removed.ok, true)
  const afterDir = join(world.root, 'out', 'after-revoke')
  const after = await createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: afterDir, now: () => FIXED })
  assert.equal(after.manifest.objects.some((object) => object.kind === 'grant-file' && object.source.relativePath === '共享手册.md'), false)
  assert.ok(after.manifest.missing.some((item) => item.kind === 'file' && item.reference.includes('共享手册.md') && item.reason.includes('revoked')))
  const backupText = JSON.stringify(after.manifest) + JSON.stringify([
    ...sqliteRows(join(afterDir, 'catalog.sqlite'), 'SELECT * FROM projects'),
    ...sqliteRows(join(afterDir, 'catalog.sqlite'), 'SELECT * FROM project_grants'),
    ...sqliteRows(join(afterDir, 'catalog.sqlite'), 'SELECT * FROM project_files'),
  ])
  assert.equal(backupText.includes('SHARED_MANUAL_SECRET'), false)
  const restored = await restoreProjectBackup({ backupDir: afterDir, targetDataRoot: join(world.root, 'restored-after-revoke'), newSpaceId: 'space-after-revoke', now: () => FIXED })
  const restoredCatalog = openCatalog({ businessRoot: restored.target.businessRoot, spaceId: 'space-after-revoke', now: () => FIXED })
  world.registerClose(() => restoredCatalog.close())
  const grants = restoredCatalog.all<any>('SELECT * FROM project_grants WHERE project_id=?', restored.projectId)
  assert.equal(grants.some((grant) => grant.status === 'active'), false)
  assert.equal(grants.some((grant) => grant.grant_id === restored.mappings.grants[world.northSharedGrant.grantId] && grant.status === 'revoked'), true)
  assert.equal(restoredCatalog.get<any>('SELECT COUNT(*) AS n FROM active_bindings').n, 0)
  const restoredText = JSON.stringify([
    ...restoredCatalog.all<any>('SELECT * FROM projects'), ...restoredCatalog.all<any>('SELECT * FROM project_grants'),
    ...restoredCatalog.all<any>('SELECT * FROM project_files'),
  ])
  assert.equal(restoredText.includes('SHARED_MANUAL_SECRET'), false)
  assert.equal(restored.restored.missingExternal.length, 2)
  assert.equal((await verifyProjectBackup(afterDir)).ok, true)
})

test('refuses output inside the source business root and refuses to overwrite an existing backup', async (t) => {
  const world = await makeWorld(t)
  const inside = join(world.northBusiness, 'backup-inside-source')
  await assert.rejects(() => createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: inside }), (error: any) => error instanceof ProjectBackupError && error.code === 'BACKUP_TARGET_INSIDE_SOURCE')
  assert.equal(existsSync(inside), false)
  const insideGrant = join(world.northMain, 'backup-inside-grant')
  await assert.rejects(() => createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: insideGrant }), (error: any) => error instanceof ProjectBackupError && error.code === 'BACKUP_TARGET_INSIDE_GRANT')
  assert.equal(existsSync(insideGrant), false)
  const output = join(world.root, 'out', 'existing')
  mkdirSync(output, { recursive: true })
  writeFileSync(join(output, 'keep.txt'), 'keep')
  await assert.rejects(() => createProjectBackup({ catalog: world.north, projectIds: ['prj-north'], outputDir: output }), (error: any) => error instanceof ProjectBackupError && error.code === 'BACKUP_TARGET_EXISTS')
  assert.equal(readFileSync(join(output, 'keep.txt'), 'utf8'), 'keep')
})
