// Adversarial, local-only checks for V2 project paths, grants and catalog persistence.
// Uses only temporary directories and synthetic data; no browser, service, real models or real user data.
// Tests named `DEFECT` assert the behavior we believe is required and are expected to FAIL until fixed.
// Tests named `LIMITATION` or commented as such pin a documented design tradeoff, not a defect.
import assert from 'node:assert/strict'
import {
  copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync,
  rmSync, rmdirSync, statSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, parse as parsePath, sep } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { DatabaseSync } from 'node:sqlite'
import { CatalogError, openCatalog, type WorkbenchCatalog } from '../../../../server/workbench-v2/catalog.ts'
import { checkProjectPath, isStrictlyInside } from '../../../../server/workbench-v2/project-paths.ts'
import { ProjectServiceError, createProjectService, type ProjectService } from '../../../../server/workbench-v2/projects.ts'
import * as grants from '../../../../server/workbench-v2/grants.ts'
import type { GrantFileView } from '../../../../server/workbench-v2/grants.ts'
import * as grantFs from '../../../../server/workbench-v2/grants-fs.ts'
import * as grantModel from '../../../../server/workbench-v2/grants-model.ts'

const ISO = { verified: true } as const
const T0 = Date.UTC(2026, 11, 26, 0, 0, 0)
const MODULE_DIR = fileURLToPath(new URL('../../../../server/workbench-v2/', import.meta.url))

interface Fixture {
  readonly root: string
  readonly dataRoot: string
  readonly dataReal: string
  readonly spaceRoot: string
  readonly businessRoot: string
  readonly workspaceRoot: string
  readonly dshHome: string
  readonly catalog: WorkbenchCatalog
  readonly clock: { now: number }
  readonly ids: { next: number }
  readonly catalogs: WorkbenchCatalog[]
  readonly opts: { businessRoot: string; spaceId: string }
}

function junction(target: string, link: string): void {
  symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir')
}

function fixture(t: { after(fn: () => void): void }, aliasDataRoot = false): Fixture {
  const root = mkdtempSync(join(tmpdir(), 'no996-adv-'))
  const dataReal = join(root, 'data-real')
  mkdirSync(dataReal, { recursive: true })
  let dataRoot = dataReal
  if (aliasDataRoot) {
    dataRoot = join(root, 'data-link')
    junction(dataReal, dataRoot)
  }
  const spaceRoot = join(dataRoot, 'spaces', 'space-a')
  const businessRoot = join(spaceRoot, 'workbench')
  const workspaceRoot = join(spaceRoot, 'workspace')
  const dshHome = join(spaceRoot, 'dsh-home')
  for (const dir of [workspaceRoot, dshHome, join(spaceRoot, 'state')]) mkdirSync(dir, { recursive: true })
  const clock = { now: T0 }
  const ids = { next: 0 }
  let tick = 0
  const catalog = openCatalog({ businessRoot, spaceId: 'space-a', now: () => new Date(clock.now + tick++) })
  const catalogs = [catalog]
  t.after(() => {
    for (const item of catalogs) { try { item.close() } catch { /* already closed */ } }
    rmSync(root, { recursive: true, force: true })
  })
  return { root, dataRoot, dataReal, spaceRoot, businessRoot, workspaceRoot, dshHome, catalog, clock, ids, catalogs, opts: { businessRoot, spaceId: 'space-a' } }
}

function registerProject(catalog: WorkbenchCatalog, projectId: string, directoryReal: string): void {
  const now = catalog.nowIso()
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_real, binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, 'active', 'test', ?, ?)`,
    projectId, catalog.spaceId, projectId, projectId, directoryReal, now, now,
  )
}

function mainGrant(fx: Fixture, projectId: string, directoryReal: string) {
  registerProject(fx.catalog, projectId, directoryReal)
  const result = grants.addProjectGrant({ catalog: fx.catalog, projectId, kind: 'main', isolation: ISO })
  assert.equal(result.ok, true, `main grant failed: ${result.ok ? '' : result.code}`)
  if (!result.ok) throw new Error(result.code)
  return result
}

function serviceFor(fx: Fixture, ttl?: number): ProjectService {
  return createProjectService({
    catalog: fx.catalog, spaceId: 'space-a', now: () => new Date(fx.clock.now),
    idFactory: () => `prj-adv-${++fx.ids.next}`, previewTtlMs: ttl,
  })
}

function adopt(service: ProjectService, requestId: string, directoryPath: string) {
  const preview = service.previewProject({ requestId, kind: 'adopt-existing', name: requestId, directoryPath })
  return { preview, confirmed: service.confirmProject({ previewId: preview.previewId, requestId: preview.requestId, previewVersion: preview.previewVersion }) }
}

function assertThrowsCode(fn: () => unknown, code: string): void {
  assert.throws(fn, (error: unknown) => error instanceof ProjectServiceError && error.code === code)
}

function listOk(fx: Fixture, projectId: string, extra: Record<string, unknown> = {}) {
  const result = grants.listGrantedFiles({ catalog: fx.catalog, projectId, isolation: ISO, ...extra })
  assert.equal(result.ok, true, `list failed: ${result.ok ? '' : result.code}`)
  if (!result.ok) throw new Error(result.code)
  return result
}

function fileNamed(files: readonly GrantFileView[], filename: string): GrantFileView {
  const found = files.find((file) => file.filename === filename)
  assert.ok(found, `missing file ${filename}`)
  return found
}

function writeDoc(dir: string, name: string, first = '资料开头。', last = '资料结尾。', middle = '中间内容。'): void {
  writeFileSync(join(dir, name), `${first}\n\n${middle}\n\n${last}\n`, 'utf8')
}

// ---------------------------------------------------------------------------
// Confirmed defects. Each is a minimal failing regression case.
// ---------------------------------------------------------------------------

test('DEFECT (High): a grant may target the current space dsh-home/state and index their JSON', (t) => {
  const fx = fixture(t)
  const projectDir = join(fx.workspaceRoot, 'proj'); mkdirSync(projectDir)
  mainGrant(fx, 'p-grant', projectDir)
  writeFileSync(join(fx.dshHome, 'settings.json'), JSON.stringify({ token: 'DSH_HOME_SECRET_TOKEN', note: 'private-settings' }))
  const rejected = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-grant', kind: 'additional', path: fx.dshHome, isolation: ISO })
  assert.equal(rejected.ok, false, 'current-space dsh-home must not be an authorization root')
  const stateResult = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-grant', kind: 'readonly', path: join(fx.spaceRoot, 'state'), isolation: ISO })
  assert.equal(stateResult.ok, false, 'current-space state must not be an authorization root')
  const listed = listOk(fx, 'p-grant')
  assert.equal(listed.files.some((file) => file.filename === 'settings.json'), false)
  assert.equal(JSON.stringify(listed).includes('DSH_HOME_SECRET_TOKEN'), false)
})

test('DEFECT (High): an aliased data root lets a grant cross into another space through its real or device path', (t) => {
  const fx = fixture(t, true)
  const realSpaceB = join(fx.dataReal, 'spaces', 'space-b')
  const otherDsh = join(realSpaceB, 'dsh-home'); const otherWorkspace = join(realSpaceB, 'workspace')
  for (const dir of [otherDsh, otherWorkspace]) mkdirSync(dir, { recursive: true })
  writeFileSync(join(otherDsh, 'settings.json'), JSON.stringify({ token: 'OTHER_SPACE_SECRET' }))
  const projectDir = join(fx.dataReal, 'spaces', 'space-a', 'workspace', 'proj'); mkdirSync(projectDir)
  mainGrant(fx, 'p-alias', projectDir)
  // The same bypass is reachable with an extended-length/device alias (\\?\..., \\.\...) or a loopback UNC share.
  const crossed = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-alias', kind: 'additional', path: otherDsh, isolation: ISO })
  assert.equal(crossed.ok, false, 'another space dsh-home must be rejected when the data root is opened through an alias')
  const extended = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-alias', kind: 'readonly', path: `\\\\?\\${otherWorkspace}`, isolation: ISO })
  assert.equal(extended.ok, false, 'extended-length/device aliases must not bypass cross-space protection')
  const listed = listOk(fx, 'p-alias')
  assert.equal(JSON.stringify(listed).includes('OTHER_SPACE_SECRET'), false)
})

test('DEFECT (Medium): two active projects can bind the same real directory', (t) => {
  const fx = fixture(t); const service = serviceFor(fx)
  const shared = join(fx.workspaceRoot, 'shared'); mkdirSync(shared)
  const first = adopt(service, 'req-shared-1', shared)
  assert.equal(first.confirmed.project.status, 'active')
  let rejected: unknown
  try {
    const second = service.previewProject({ requestId: 'req-shared-2', kind: 'adopt-existing', name: 'shared-2', directoryPath: shared })
    service.confirmProject({ previewId: second.previewId, requestId: second.requestId, previewVersion: second.previewVersion })
  } catch (error) { rejected = error }
  assert.ok(rejected instanceof ProjectServiceError, 'a second project must not bind a directory already bound to an active project')
  const bound = fx.catalog.all<{ project_id: string }>("SELECT project_id FROM projects WHERE space_id = ? AND status = 'active' AND directory_real = ?", 'space-a', realpathSync.native(shared))
  assert.equal(bound.length, 1)
})

test('DEFECT (Medium): a V2-marked catalog with a missing table is silently rebuilt on open', (t) => {
  const fx = fixture(t)
  registerProject(fx.catalog, 'p-keep', join(fx.workspaceRoot, 'p-keep'))
  fx.catalog.close()
  const databaseFile = join(fx.businessRoot, 'projects', 'catalog.sqlite')
  const raw = new DatabaseSync(databaseFile); raw.exec('DROP TABLE project_grants'); raw.close()
  const before = readFileSync(databaseFile)
  const opened: { catalog: WorkbenchCatalog | null } = { catalog: null }
  try {
    assert.throws(
      () => { opened.catalog = openCatalog({ businessRoot: fx.businessRoot, spaceId: 'space-a' }) },
      (error: unknown) => error instanceof CatalogError && ['CATALOG_VERSION_UNSUPPORTED', 'CATALOG_UNAVAILABLE'].includes(error.code),
      'a V2 catalog missing required tables must be refused, not rebuilt',
    )
  } finally { opened.catalog?.close() }
  assert.deepEqual(readFileSync(databaseFile), before, 'refused open must leave the catalog byte-identical')
})

test('DEFECT (Low): relocateProject revokes the old main grant but leaves its files indexed', (t) => {
  const fx = fixture(t); const service = serviceFor(fx)
  const oldDir = join(fx.workspaceRoot, 'reloc-old'); const newDir = join(fx.workspaceRoot, 'reloc-new')
  mkdirSync(oldDir); mkdirSync(newDir)
  writeDoc(oldDir, 'doc.md', '产品资料开头。', '产品资料结尾。')
  const { confirmed } = adopt(service, 'req-reloc', oldDir)
  const projectId = confirmed.project.projectId
  const scanned = listOk(fx, projectId)
  const file = fileNamed(scanned.files, 'doc.md')
  const staged = grants.confirmCategories({ catalog: fx.catalog, projectId, confirmed: true, selections: [{ sourceId: file.sourceId, category: 'product' }], isolation: ISO })
  assert.equal(staged.indexed, 1)
  const moved = service.relocateProject({ projectId, directoryPath: newDir })
  assert.equal(moved.status, 'active')
  const row = fx.catalog.get<{ status: string; skip_reason: string | null }>('SELECT status, skip_reason FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', projectId, file.sourceId)
  assert.equal(row?.status, 'stale', 'relocation must revoke index rows belonging to the revoked main grant')
  // Confirmed-index reads do recheck the grant, so this is a persistence-consistency bug rather than a confirmed leak.
  const query = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId, isolation: ISO })
  assert.equal(query.ok, true)
  if (query.ok) assert.equal(query.items.length, 0)
})

test('DEFECT (Low): a valid markdown file with a 170-char basename is skipped as unsupported-type', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'long-name'); mkdirSync(dir)
  writeDoc(dir, `${'L'.repeat(170)}.md`, '长文件名资料开头。', '长文件名资料结尾。')
  mainGrant(fx, 'p-long', dir)
  const listed = listOk(fx, 'p-long')
  assert.equal(listed.files.length, 1)
  assert.equal(listed.files[0].status, 'pending', 'extension detection must use the real name, not the 160-char display clip')
})

// ---------------------------------------------------------------------------
// project-paths.ts: lexical and filesystem boundary edges.
// ---------------------------------------------------------------------------

test('project-paths: UNC/device paths, control chars, relative/overlong input and traversal are rejected without path echoes', (t) => {
  const fx = fixture(t)
  const fail = (raw: unknown, code: string, options: Record<string, unknown> = {}) => {
    const result = checkProjectPath(raw, { ...fx.opts, ...options })
    assert.equal(result.ok, false, `expected ${code} for ${String(raw).slice(0, 60)}`)
    if (!result.ok) {
      assert.equal(result.code, code)
      assert.equal(result.canonicalPath, null)
      assert.equal(result.message.includes(fx.root), false)
      assert.equal(result.message.includes(fx.dataRoot), false)
    }
  }
  for (const raw of ['', '   ', 7, null, undefined, {}]) fail(raw, 'PATH_INVALID')
  for (const raw of ['relative/dir', 'C:drive-relative', './x']) fail(raw, 'PATH_NOT_ABSOLUTE')
  for (const raw of ['\\\\server\\share\\x', '//server/share/x', '\\\\?\\C:\\x', '//?/C:/x', '\\\\.\\pipe\\x']) fail(raw, 'PATH_UNSAFE')
  for (const raw of [`${fx.workspaceRoot}\\a\u0000b`, `${fx.workspaceRoot}\\a\nb`, `${fx.workspaceRoot}\\a\tb`]) fail(raw, 'PATH_INVALID')
  fail(`${fx.workspaceRoot}${sep}${'a'.repeat(4097)}`, 'PATH_INVALID')
  fail(`${fx.workspaceRoot}${sep}..${sep}elsewhere`, 'PATH_TRAVERSAL')
  fail(`${fx.workspaceRoot}/a/../b`, 'PATH_TRAVERSAL')
  fail(parsePath(fx.workspaceRoot).root, 'PATH_ROOT_FORBIDDEN')
  fail(join(fx.workspaceRoot, '.workbench-v2-space.json'), 'PATH_RESERVED')
  fail(fx.dshHome, 'PATH_RESERVED')
  fail(fx.businessRoot, 'PATH_INTERNAL')
  fail(join(fx.spaceRoot, 'state'), 'PATH_INTERNAL')
  fail(fx.dataRoot, 'PATH_INTERNAL')
  fail(join(fx.dataRoot, 'spaces'), 'PATH_INTERNAL')
  fail(join(fx.dataRoot, 'spaces', 'space-b', 'workspace', 'elsewhere'), 'PATH_CROSS_SPACE')
  const noBoundary = checkProjectPath(fx.workspaceRoot, {})
  assert.equal(noBoundary.ok, false); if (!noBoundary.ok) assert.equal(noBoundary.code, 'PATH_BOUNDARY_INVALID')
  for (const bad of [{ access: 'admin' }, { mode: 'delete' }]) {
    const result = checkProjectPath(fx.workspaceRoot, { ...fx.opts, ...bad } as never)
    assert.equal(result.ok, false); if (!result.ok) assert.equal(result.code, 'PATH_INVALID')
  }
})

test('project-paths: junction-aliased roots classify canonically; dangling links and long paths are handled', (t) => {
  const aliased = fixture(t, true)
  const realProject = join(aliased.dataReal, 'spaces', 'space-a', 'workspace', 'real-project'); mkdirSync(realProject)
  const ok = checkProjectPath(join(aliased.workspaceRoot, 'real-project'), { ...aliased.opts, mode: 'existing', access: 'read' })
  assert.equal(ok.ok, true)
  if (ok.ok) { assert.equal(ok.canonicalPath, realpathSync.native(realProject)); assert.equal(ok.writable, true) }
  const cross = checkProjectPath(join(aliased.dataReal, 'spaces', 'space-b', 'workspace', 'x'), aliased.opts)
  assert.equal(cross.ok, false); if (!cross.ok) assert.equal(cross.code, 'PATH_CROSS_SPACE')
  const internal = checkProjectPath(join(aliased.dataReal, 'spaces', 'space-a', 'state'), aliased.opts)
  assert.equal(internal.ok, false); if (!internal.ok) assert.equal(internal.code, 'PATH_INTERNAL')
  const reserved = checkProjectPath(join(aliased.dataReal, 'spaces', 'space-a', 'dsh-home'), aliased.opts)
  assert.equal(reserved.ok, false); if (!reserved.ok) assert.equal(reserved.code, 'PATH_RESERVED')

  const fx = fixture(t)
  const gone = join(fx.root, 'gone-target'); mkdirSync(gone)
  const dangling = join(fx.workspaceRoot, 'dangling'); junction(gone, dangling); rmdirSync(gone)
  for (const raw of [dangling, join(dangling, 'child')]) {
    for (const mode of ['existing', 'create'] as const) {
      const result = checkProjectPath(raw, { ...fx.opts, mode, access: mode === 'create' ? 'write' : 'read' })
      assert.equal(result.ok, false, `${mode}:${raw}`)
      if (!result.ok) assert.equal(result.code, 'PATH_LINK', `${mode}:${raw}`)
    }
  }
  const outside = join(fx.root, 'outside-mid'); mkdirSync(join(outside, 'leaf'), { recursive: true })
  junction(outside, join(fx.workspaceRoot, 'mid')); mkdirSync(join(outside, 'leaf'), { recursive: true })
  const escaped = checkProjectPath(join(fx.workspaceRoot, 'mid', 'leaf'), { ...fx.opts, access: 'read' })
  assert.equal(escaped.ok, false); if (!escaped.ok) assert.equal(escaped.code, 'PATH_LINK')

  assert.equal(isStrictlyInside(fx.workspaceRoot, fx.workspaceRoot), false)
  assert.equal(isStrictlyInside(fx.workspaceRoot, join(fx.workspaceRoot, 'child')), true)
  assert.equal(isStrictlyInside(join(fx.root, 'work'), join(fx.root, 'work2')), false)
  let longDir = join(fx.workspaceRoot, 'long'); mkdirSync(longDir)
  for (let index = 0; index < 10; index += 1) longDir = join(longDir, `segment-${String(index).padStart(2, '0')}-abcdefghijklmnop`)
  mkdirSync(longDir, { recursive: true })
  assert.ok(longDir.length > 260)
  const long = checkProjectPath(longDir, { ...fx.opts, access: 'read' })
  assert.equal(long.ok, true)
  if (long.ok) { assert.equal(long.canonicalPath, realpathSync.native(longDir)); assert.equal(long.exists, true) }
})

// ---------------------------------------------------------------------------
// projects.ts / projects-fs.ts: preview -> confirm lifecycle.
// ---------------------------------------------------------------------------

test('project service: reserved names, literal trailing-dot dirs, late targets and parent junctions', (t) => {
  const fx = fixture(t); const service = serviceFor(fx)
  for (const name of ['NUL', 'CON', 'com1.txt', 'a:b', 'a.', 'a/b', 'a\\b', 'a?b']) {
    assertThrowsCode(() => service.previewProject({ requestId: `req-bad-${name}`, kind: 'create-new', name, parentPath: fx.workspaceRoot }), 'INVALID_INPUT')
  }
  const dotted = join(fx.workspaceRoot, 'dot.'); mkdirSync(dotted)
  const adopted = adopt(service, 'req-dotted', dotted)
  assert.equal(adopted.confirmed.project.status, 'active')
  assert.equal(adopted.confirmed.project.directoryStatus, 'available')
  assert.equal(service.verifyProjectBinding({ projectId: adopted.confirmed.project.projectId }).ok, true)
  assert.equal(fx.catalog.get<{ directory_real: string }>('SELECT directory_real FROM projects WHERE project_id = ?', adopted.confirmed.project.projectId)?.directory_real, realpathSync.native(dotted))
  const before = fx.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM projects')?.n
  const late = service.previewProject({ requestId: 'req-late', kind: 'create-new', name: 'late-target', parentPath: fx.workspaceRoot })
  const lateDir = join(fx.workspaceRoot, 'late-target'); mkdirSync(lateDir); writeFileSync(join(lateDir, 'keep.txt'), 'keep')
  assertThrowsCode(() => service.confirmProject({ previewId: late.previewId, requestId: late.requestId, previewVersion: late.previewVersion }), 'DIRECTORY_ALREADY_EXISTS')
  assert.equal(readFileSync(join(lateDir, 'keep.txt'), 'utf8'), 'keep')
  const parent = join(fx.workspaceRoot, 'swap-parent'); mkdirSync(parent)
  const outside = join(fx.root, 'swap-outside'); mkdirSync(outside)
  const swap = service.previewProject({ requestId: 'req-swap-parent', kind: 'create-new', name: 'child', parentPath: parent })
  renameSync(parent, join(fx.workspaceRoot, 'swap-parent-old')); junction(outside, parent)
  assertThrowsCode(() => service.confirmProject({ previewId: swap.previewId, requestId: swap.requestId, previewVersion: swap.previewVersion }), 'PATH_LINK')
  assert.equal(existsSync(join(outside, 'child')), false)
  assert.equal(fx.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM projects')?.n, before)
})

test('project service: expired previews stay expired per request id, and tampered preview rows are refused', (t) => {
  const fx = fixture(t); const service = serviceFor(fx, 5000)
  const exp = service.previewProject({ requestId: 'req-exp', kind: 'create-new', name: 'expired-project', parentPath: fx.workspaceRoot })
  fx.clock.now += 5000
  assertThrowsCode(() => service.confirmProject({ previewId: exp.previewId, requestId: exp.requestId, previewVersion: exp.previewVersion }), 'PREVIEW_EXPIRED')
  assert.equal(existsSync(join(fx.workspaceRoot, 'expired-project')), false)
  assert.equal(fx.catalog.get<{ status: string }>('SELECT status FROM project_previews WHERE preview_id = ?', exp.previewId)?.status, 'expired')
  // Limitation: idempotency keeps returning the expired tombstone; the client must use a new request id.
  const again = service.previewProject({ requestId: 'req-exp', kind: 'create-new', name: 'expired-project', parentPath: fx.workspaceRoot })
  assert.equal(again.previewId, exp.previewId); assert.equal(again.status, 'expired')
  const fresh = service.previewProject({ requestId: 'req-exp-2', kind: 'create-new', name: 'expired-project', parentPath: fx.workspaceRoot })
  assert.equal(service.confirmProject({ previewId: fresh.previewId, requestId: fresh.requestId, previewVersion: fresh.previewVersion }).project.status, 'active')
  const corrupt = service.previewProject({ requestId: 'req-corrupt', kind: 'adopt-existing', name: 'corrupt', directoryPath: fx.workspaceRoot })
  fx.catalog.run('UPDATE project_previews SET payload_json = ? WHERE preview_id = ?', '{broken', corrupt.previewId)
  assertThrowsCode(() => service.confirmProject({ previewId: corrupt.previewId, requestId: corrupt.requestId, previewVersion: corrupt.previewVersion }), 'PREVIEW_CORRUPT')
  const forged = service.previewProject({ requestId: 'req-forged', kind: 'adopt-existing', name: 'forged', directoryPath: fx.workspaceRoot })
  fx.catalog.run("UPDATE project_previews SET status = 'confirmed' WHERE preview_id = ?", forged.previewId)
  assertThrowsCode(() => service.confirmProject({ previewId: forged.previewId, requestId: forged.requestId, previewVersion: forged.previewVersion }), 'PREVIEW_CORRUPT')
})

// ---------------------------------------------------------------------------
// grants-fs.ts / grants-store.ts: boundaries, overlaps, expiry and identity.
// ---------------------------------------------------------------------------

test('grants boundary: business data, other spaces, sensitive names, DSH_HOME, links and invalid paths are refused', (t) => {
  const fx = fixture(t); const projectDir = join(fx.workspaceRoot, 'proj'); mkdirSync(projectDir); mainGrant(fx, 'p-b', projectDir)
  const ext = join(fx.root, 'external'); mkdirSync(join(ext, 'nested'), { recursive: true })
  const add = (path: string, kind: 'additional' | 'readonly' | 'main' = 'additional') => grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-b', kind, path, isolation: ISO })
  for (const [target, code] of [
    [fx.businessRoot, 'GRANT_INSIDE_BUSINESS_DATA'],
    [join(fx.businessRoot, 'projects'), 'GRANT_INSIDE_BUSINESS_DATA'],
    [join(fx.dataRoot, 'spaces', 'space-b', 'workbench', 'private'), 'GRANT_CROSS_SPACE'],
    [join(fx.dataRoot, 'spaces', 'space-b', 'workspace'), 'GRANT_CROSS_SPACE'],
    [join(fx.dataRoot, 'spaces', 'space-b', 'dsh-home'), 'GRANT_CROSS_SPACE'],
    [join(fx.dataRoot, 'spaces'), 'GRANT_INSIDE_BUSINESS_DATA'],
    [parsePath(ext).root, 'GRANT_UNSAFE_ROOT'],
  ] as Array<[string, string]>) {
    const result = add(target)
    assert.equal(result.ok, false, target)
    if (!result.ok) assert.equal(result.code, code, target)
  }
  writeFileSync(join(ext, 'plain-file.txt'), 'not a directory')
  const fileTarget = add(join(ext, 'plain-file.txt'))
  assert.equal(fileTarget.ok, false); if (!fileTarget.ok) assert.equal(fileTarget.code, 'GRANT_NOT_DIRECTORY')
  mkdirSync(join(ext, 'nested-directory'))
  const dry = add(join(ext, 'nested-directory')); assert.equal(dry.ok, true)
  for (const name of ['.ssh', '.git', 'secrets', '.env', 'credentials', 'id_rsa', 'key.pem']) {
    assert.equal(grantModel.hasSensitiveSegment(join(ext, name)), true, name)
    const result = add(join(ext, name)); assert.equal(result.ok, false, name)
    if (!result.ok) assert.equal(result.code, 'GRANT_SENSITIVE_PATH', name)
  }
  for (const raw of ['relative/path', '', '   ', `bad${String.fromCharCode(0)}path`]) {
    const result = grantFs.validateDirectory(fx.catalog, raw); assert.equal(result.ok, false, JSON.stringify(raw))
    if (!result.ok) assert.equal(result.code, 'GRANT_PATH_INVALID', JSON.stringify(raw))
  }
  const missing = add(join(ext, 'missing-dir')); assert.equal(missing.ok, false); if (!missing.ok) assert.equal(missing.code, 'GRANT_NOT_FOUND')
  junction(ext, join(ext, 'link-dir'))
  const linked = add(join(ext, 'link-dir')); assert.equal(linked.ok, false); if (!linked.ok) assert.equal(linked.code, 'GRANT_SYMLINK')
  const previousDsh = process.env.DSH_HOME
  process.env.DSH_HOME = ext
  try {
    for (const target of [ext, join(ext, 'nested-directory')]) {
      const result = add(target); assert.equal(result.ok, false, target)
      if (!result.ok) assert.equal(result.code, 'GRANT_UNSAFE_ROOT', target)
    }
  } finally {
    if (previousDsh === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = previousDsh
  }
  // Same real path through a junction ancestor is de-duplicated against the canonical real path.
  const ext2 = join(fx.root, 'external-two'); const docs = join(ext2, 'docs'); mkdirSync(docs, { recursive: true })
  junction(ext2, join(fx.root, 'alias-two'))
  assert.equal(add(docs).ok, true)
  const aliasKind = add(join(fx.root, 'alias-two', 'docs'), 'readonly')
  assert.equal(aliasKind.ok, false); if (!aliasKind.ok) assert.equal(aliasKind.code, 'GRANT_PATH_ALREADY_ACTIVE')
  const aliasSame = add(join(fx.root, 'alias-two', 'docs'))
  assert.equal(aliasSame.ok, true); if (aliasSame.ok) { assert.equal(aliasSame.created, false); assert.equal(aliasSame.grant.grantId, dry.ok ? aliasSame.grant.grantId : '') }
  const secondMainDir = join(fx.root, 'main-two'); mkdirSync(secondMainDir)
  const secondMain = add(secondMainDir, 'main'); assert.equal(secondMain.ok, false); if (!secondMain.ok) assert.equal(secondMain.code, 'MAIN_GRANT_EXISTS')
})

test('grants: overlapping parent/child grants dedupe files, keep grant-relative inbox refs, and revocation demands new consent', (t) => {
  const fx = fixture(t); const proj = join(fx.workspaceRoot, 'overlap'); const sub = join(proj, 'sub'); const inbox = join(sub, 'inbox')
  for (const dir of [proj, sub, inbox]) mkdirSync(dir, { recursive: true })
  registerProject(fx.catalog, 'p-overlap', proj)
  const main = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-overlap', kind: 'main', inboxPath: 'sub/inbox', isolation: ISO })
  const extra = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-overlap', kind: 'additional', path: sub, inboxPath: 'inbox', isolation: ISO })
  assert.equal(main.ok, true); assert.equal(extra.ok, true)
  if (!main.ok || !extra.ok) return
  assert.equal(main.grant.inboxRef, 'sub/inbox'); assert.equal(extra.grant.inboxRef, 'inbox')
  assert.equal(realpathSync.native(join(proj, main.grant.inboxRef as string)), realpathSync.native(join(sub, extra.grant.inboxRef as string)))
  writeDoc(proj, 'parent.md'); writeDoc(sub, 'child.md'); writeDoc(inbox, 'inbox.md')
  const listed = listOk(fx, 'p-overlap')
  assert.equal(listed.progress.total, 3)
  assert.deepEqual(listed.files.map((file) => file.filename).sort(), ['child.md', 'inbox.md', 'parent.md'])
  assert.equal(listed.files.every((file) => file.grantId === main.grant.grantId), true)
  const childFile = fileNamed(listed.files, 'child.md')
  assert.equal(grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-overlap', confirmed: true, selections: [{ sourceId: childFile.sourceId, category: 'product' }], isolation: ISO }).indexed, 1)
  const before = grants.resolveProjectGrants({ catalog: fx.catalog, projectId: 'p-overlap', isolation: ISO })
  const removed = grants.removeProjectGrant({ catalog: fx.catalog, projectId: 'p-overlap', grantId: main.grant.grantId, isolation: ISO })
  assert.equal(removed.ok, true)
  if (removed.ok) {
    assert.equal(removed.revokedFiles, 3); assert.equal(removed.grants.length, 1)
    assert.notEqual(removed.permissionVersion, before.ok ? before.permissionVersion : '')
  }
  const stale = fx.catalog.get<{ status: string; category: string | null }>('SELECT status, category FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-overlap', childFile.sourceId)
  assert.equal(stale?.status, 'stale'); assert.equal(stale?.category, null)
  const oldConsent = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-overlap', confirmed: true, selections: [{ sourceId: childFile.sourceId, category: 'product' }], isolation: ISO })
  assert.equal(oldConsent.indexed, 0); assert.equal(oldConsent.results[0]?.code, 'GRANT_REVOKED')
  const rescanned = listOk(fx, 'p-overlap')
  assert.equal(rescanned.progress.total, 2); assert.equal(rescanned.grants.length, 1)
  const freshChild = fileNamed(rescanned.files, 'child.md')
  assert.equal(freshChild.status, 'pending'); assert.notEqual(freshChild.sourceId, childFile.sourceId)
  const parentSource = listed.files.find((file) => file.filename === 'parent.md')?.sourceId
  const parentRow = fx.catalog.get<{ status: string; skip_reason: string | null }>('SELECT status, skip_reason FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-overlap', parentSource)
  assert.equal(parentRow?.status, 'stale'); assert.equal(parentRow?.skip_reason, 'grant-revoked')
  assert.equal(grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-overlap', confirmed: true, selections: [{ sourceId: freshChild.sourceId, category: 'brand' }], isolation: ISO }).indexed, 1)
  const query = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId: 'p-overlap', isolation: ISO })
  assert.equal(query.ok, true)
  if (query.ok) {
    assert.equal(query.items.length, 1); assert.equal(query.items[0]?.sourceId, freshChild.sourceId)
    assert.equal(query.items[0]?.category, 'brand'); assert.equal(query.items[0]?.grantKind, 'additional')
  }
  const readRoot = grants.resolveGrantExecutionRoot({ catalog: fx.catalog, projectId: 'p-overlap', grantId: extra.grant.grantId, mode: 'read', isolation: ISO })
  assert.equal(readRoot.ok, true); if (readRoot.ok) assert.equal(readRoot.root, realpathSync.native(sub))
  const unverifiedWrite = grants.resolveGrantExecutionRoot({ catalog: fx.catalog, projectId: 'p-overlap', grantId: extra.grant.grantId, mode: 'write', isolation: { platform: 'win32' } })
  assert.equal(unverifiedWrite.ok, false); if (!unverifiedWrite.ok) assert.equal(unverifiedWrite.code, 'ISOLATION_UNVERIFIED')
  const revokedRoot = grants.resolveGrantExecutionRoot({ catalog: fx.catalog, projectId: 'p-overlap', grantId: main.grant.grantId, mode: 'read', isolation: ISO })
  assert.equal(revokedRoot.ok, false); if (!revokedRoot.ok) assert.equal(revokedRoot.code, 'GRANT_REVOKED')
})

test('grants: moving an authorized directory stales grant/files; moving back needs re-authorization and old consent is refused', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'movable'); mkdirSync(dir)
  writeDoc(dir, 'doc.md', '产品资料开头。', '产品资料结尾。')
  const main = mainGrant(fx, 'p-move', dir)
  const first = listOk(fx, 'p-move'); const file = fileNamed(first.files, 'doc.md')
  assert.equal(grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-move', confirmed: true, selections: [{ sourceId: file.sourceId, category: 'product' }], isolation: ISO }).indexed, 1)
  const pv0 = main.permissionVersion
  const moved = join(fx.workspaceRoot, 'movable-renamed'); renameSync(dir, moved)
  const broken = grants.resolveProjectGrants({ catalog: fx.catalog, projectId: 'p-move', isolation: ISO })
  assert.equal(broken.ok, true); if (!broken.ok) return
  assert.equal(broken.grants.length, 0); assert.equal(broken.invalid[0]?.code, 'GRANT_NOT_FOUND'); assert.notEqual(broken.permissionVersion, pv0)
  const grantRow = fx.catalog.get<{ status: string; grant_version: number }>('SELECT status, grant_version FROM project_grants WHERE grant_id = ?', main.grant.grantId)
  assert.equal(grantRow?.status, 'stale'); assert.equal(grantRow?.grant_version, 2)
  const fileRow = fx.catalog.get<{ status: string; category: string | null; confirmed_at: string | null }>('SELECT status, category, confirmed_at FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-move', file.sourceId)
  assert.equal(fileRow?.status, 'stale'); assert.equal(fileRow?.category, null); assert.equal(fileRow?.confirmed_at, null)
  const staleRoot = grants.resolveGrantExecutionRoot({ catalog: fx.catalog, projectId: 'p-move', grantId: main.grant.grantId, mode: 'read', isolation: ISO })
  assert.equal(staleRoot.ok, false); if (!staleRoot.ok) assert.equal(staleRoot.code, 'GRANT_STALE')
  const lateConsent = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-move', confirmed: true, selections: [{ sourceId: file.sourceId, category: 'product' }], isolation: ISO })
  assert.equal(lateConsent.indexed, 0); assert.equal(lateConsent.results[0]?.code, 'GRANT_STALE')
  renameSync(moved, dir)
  const back = grants.resolveProjectGrants({ catalog: fx.catalog, projectId: 'p-move', isolation: ISO })
  assert.equal(back.ok, true)
  if (back.ok) { assert.equal(back.grants.length, 0); assert.equal(back.permissionVersion, broken.permissionVersion) }
  const restored = grants.addProjectGrant({ catalog: fx.catalog, projectId: 'p-move', kind: 'main', isolation: ISO })
  assert.equal(restored.ok, true); if (!restored.ok) return
  assert.equal(restored.created, true); assert.equal(restored.grant.grantId, main.grant.grantId); assert.equal(restored.grant.grantVersion, 3)
  assert.notEqual(restored.permissionVersion, broken.permissionVersion)
  const oldConsent = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-move', confirmed: true, selections: [{ sourceId: file.sourceId, category: 'product' }], isolation: ISO })
  assert.equal(oldConsent.indexed, 0); assert.equal(oldConsent.results[0]?.code, 'GRANT_VERSION_CHANGED')
  const rescanned = listOk(fx, 'p-move'); const again = fileNamed(rescanned.files, 'doc.md')
  assert.equal(again.status, 'pending'); assert.equal(again.skipReason, 'stale:grant-version-changed')
  assert.equal(grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-move', confirmed: true, selections: [{ sourceId: again.sourceId, category: 'product' }], isolation: ISO }).indexed, 1)
})

// ---------------------------------------------------------------------------
// grants-index.ts / grants-fs.ts: scanning, listing, confirmation and reading.
// ---------------------------------------------------------------------------

test('grants listing: batch, offset and byte-limit boundaries; exact 1 MiB is accepted and +1 byte is skipped', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'batch'); mkdirSync(dir)
  for (const name of ['01-a.txt', '02-b.txt', '03-c.txt']) writeDoc(dir, name)
  writeFileSync(join(dir, '04-exact.txt'), Buffer.alloc(grantModel.MAX_GRANT_FILE_BYTES, 0x61))
  writeFileSync(join(dir, '05-big.txt'), Buffer.alloc(grantModel.MAX_GRANT_FILE_BYTES + 1, 0x61))
  mainGrant(fx, 'p-batch', dir)
  const first = listOk(fx, 'p-batch', { limit: 2 })
  assert.equal(first.files.length, 2)
  assert.deepEqual(first.progress, { processed: 2, total: 5, pending: 2, indexed: 0, skipped: 0, failed: 0 })
  assert.equal(first.batch.hasMore, true); assert.equal(first.batch.nextOffset, 2)
  const rest = listOk(fx, 'p-batch', { limit: 10, offset: 2 })
  assert.deepEqual(rest.files.map((file) => file.filename), ['03-c.txt', '04-exact.txt', '05-big.txt'])
  assert.equal(fileNamed(rest.files, '04-exact.txt').status, 'pending')
  assert.equal(fileNamed(rest.files, '05-big.txt').status, 'skipped'); assert.equal(fileNamed(rest.files, '05-big.txt').skipReason, 'file-too-large')
  assert.deepEqual(rest.progress, { processed: 3, total: 5, pending: 2, indexed: 0, skipped: 1, failed: 0 })
  assert.equal(rest.batch.hasMore, false); assert.equal(rest.batch.nextOffset, null)
  const beyond = listOk(fx, 'p-batch', { offset: 99 })
  assert.deepEqual(beyond.files, [])
  assert.deepEqual(beyond.progress, { processed: 0, total: 5, pending: 0, indexed: 0, skipped: 0, failed: 0 })
  assert.equal(beyond.batch.hasMore, false); assert.equal(beyond.batch.nextOffset, null)
  const invalid: Array<[Record<string, unknown>, string]> = [
    [{ limit: 0 }, 'BATCH_LIMIT_INVALID'], [{ limit: 101 }, 'BATCH_LIMIT_INVALID'], [{ limit: 1.5 }, 'BATCH_LIMIT_INVALID'],
    [{ limit: Number.NaN }, 'BATCH_LIMIT_INVALID'], [{ limit: '2' }, 'BATCH_LIMIT_INVALID'], [{ offset: -1 }, 'BATCH_OFFSET_INVALID'],
    [{ offset: 0.5 }, 'BATCH_OFFSET_INVALID'], [{ offset: Number.NaN }, 'BATCH_OFFSET_INVALID'], [{ maxFileBytes: 0 }, 'FILE_LIMIT_INVALID'],
    [{ maxFileBytes: -1 }, 'FILE_LIMIT_INVALID'], [{ maxFileBytes: grantModel.MAX_GRANT_FILE_BYTES + 1 }, 'FILE_LIMIT_INVALID'],
    [{ maxFileBytes: Number.POSITIVE_INFINITY }, 'FILE_LIMIT_INVALID'],
  ]
  for (const [options, code] of invalid) {
    const result = grants.listGrantedFiles({ catalog: fx.catalog, projectId: 'p-batch', isolation: ISO, ...options } as never)
    assert.equal(result.ok, false, JSON.stringify(options)); if (!result.ok) assert.equal(result.code, code, JSON.stringify(options))
  }
  assert.equal(fx.catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM project_files WHERE project_id = ?', 'p-batch')?.n, 5)
})

test('grants scanning: extensions, encodings, disguised binaries, sensitive names, symlinks and large files', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'scan'); mkdirSync(dir)
  writeDoc(dir, '.md', '隐藏md开头。', '隐藏md结尾。')
  writeDoc(dir, 'UPPER.MD', '大写扩展名开头。', '大写扩展名结尾。')
  writeFileSync(join(dir, 'doc.md.bak'), '备份扩展。'); writeFileSync(join(dir, 'plain'), '无扩展名。')
  writeFileSync(join(dir, 'exact.txt'), Buffer.alloc(grantModel.MAX_GRANT_FILE_BYTES, 0x61))
  writeFileSync(join(dir, 'big.txt'), Buffer.alloc(grantModel.MAX_GRANT_FILE_BYTES + 1, 0x61))
  writeFileSync(join(dir, 'utf16.md'), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('UTF16_CONTENT', 'utf16le')]))
  writeFileSync(join(dir, 'badutf8.md'), Buffer.from([0xff, 0xfe, 0xfd]))
  writeFileSync(join(dir, 'nul.md'), 'abc\u0000def')
  writeFileSync(join(dir, 'empty.md'), ''); writeFileSync(join(dir, 'blank.md'), ' \n\t ')
  writeFileSync(join(dir, 'bad.json'), '{oops'); writeFileSync(join(dir, 'nums.json'), '{"a":1,"b":[true,null]}')
  writeFileSync(join(dir, 'good.json'), `\uFEFF${JSON.stringify({ SECRET_KEY_NAME: '产品开头。', hidden: ['MIDDLE_SCAN_SECRET'], closing: '产品结尾。' })}`)
  writeFileSync(join(dir, '.ENV'), 'SENSITIVE_ENV_SECRET')
  mkdirSync(join(dir, '.ssh')); writeFileSync(join(dir, '.ssh', 'note.txt'), 'SENSITIVE_SSH_SECRET')
  let linksOk = true
  try {
    symlinkSync(join(fx.root, 'absent-target.txt'), join(dir, 'dangling.md'), 'file')
    const outside = join(fx.root, 'outside-scan'); mkdirSync(outside)
    writeFileSync(join(outside, 'secret.md'), 'OUTSIDE_SECRET_FIRST\n\nOUTSIDE_SECRET_MIDDLE\n\nOUTSIDE_SECRET_LAST\n')
    symlinkSync(join(outside, 'secret.md'), join(dir, 'link-out.md'), 'file')
  } catch (error) {
    linksOk = false
    t.diagnostic(`file symlinks unavailable: ${(error as NodeJS.ErrnoException).code}`)
  }
  mainGrant(fx, 'p-scan', dir)
  const listed = listOk(fx, 'p-scan')
  const expected: Record<string, [string, string | null]> = {
    '.md': ['pending', null], 'UPPER.MD': ['pending', null], 'doc.md.bak': ['skipped', 'unsupported-type'],
    'plain': ['skipped', 'unsupported-type'], 'exact.txt': ['pending', null], 'big.txt': ['skipped', 'file-too-large'],
    'utf16.md': ['skipped', 'binary-content'], 'badutf8.md': ['skipped', 'invalid-utf8'], 'nul.md': ['skipped', 'binary-content'],
    'empty.md': ['skipped', 'empty-text'], 'blank.md': ['skipped', 'empty-text'], 'bad.json': ['skipped', 'invalid-json'],
    'nums.json': ['skipped', 'no-text-in-json'],
  }
  for (const [name, [status, skip]] of Object.entries(expected)) {
    const file = fileNamed(listed.files, name); assert.equal(file.status, status, name); assert.equal(file.skipReason, skip, name)
  }
  const good = fileNamed(listed.files, 'good.json')
  assert.equal(good.status, 'pending'); assert.equal(good.firstLine, '产品开头'); assert.equal(good.lastLine, '产品结尾')
  const serialized = JSON.stringify(listed)
  for (const secret of ['MIDDLE_SCAN_SECRET', 'SECRET_KEY_NAME', 'SENSITIVE_ENV_SECRET', 'SENSITIVE_SSH_SECRET', 'OUTSIDE_SECRET']) {
    assert.equal(serialized.includes(secret), false, secret)
  }
  assert.equal(listed.files.some((file) => ['.ENV', '.ssh', 'note.txt'].includes(file.filename)), false)
  if (linksOk) {
    for (const name of ['dangling.md', 'link-out.md']) {
      const file = fileNamed(listed.files, name); assert.equal(file.status, 'skipped'); assert.equal(file.skipReason, 'symlink-not-followed')
    }
  }
  assert.equal(listed.progress.processed, listed.progress.total); assert.equal(listed.progress.failed, 0)
})

test('grants model: edge-only summaries, category normalization, ref parsing and path keys', () => {
  const decoded = grantModel.decodeAndExtract(Buffer.from('第一句。中间 SECRET_MID。\n最后一句。\n'), 'doc.md')
  assert.equal(decoded.ok, true)
  if (decoded.ok) { assert.equal(decoded.firstLine, '第一句'); assert.equal(decoded.lastLine, '最后一句'); assert.equal(JSON.stringify(decoded).includes('SECRET_MID'), false) }
  const long = grantModel.decodeAndExtract(Buffer.from(`${'A'.repeat(300)}TAIL_SECRET`), 'doc.md')
  assert.equal(long.ok, true)
  if (long.ok) {
    assert.equal(long.firstLine.length, grantModel.MAX_EDGE_LENGTH); assert.equal(long.lastLine.length, grantModel.MAX_EDGE_LENGTH)
    assert.equal(long.firstLine, long.lastLine); assert.equal(long.firstLine.includes('TAIL_SECRET'), false)
  }
  const nested = grantModel.edgesFromText('{"outer":{"list":["产品第一句。",{"deep":"SECRET_MID"}, "产品末句。"]},"empty":["", "  "]}', 'data.json')
  assert.equal(nested.ok, true)
  if (nested.ok) { assert.equal(nested.firstLine, '产品第一句'); assert.equal(nested.lastLine, '产品末句'); assert.equal(JSON.stringify(nested).includes('SECRET_MID'), false) }
  const emptyFirst = grantModel.edgesFromText('["", "  ", "品牌开头。", "品牌结尾。"]', 'x.json')
  assert.equal(emptyFirst.ok, true)
  if (emptyFirst.ok) { assert.equal(emptyFirst.firstLine, '品牌开头'); assert.equal(emptyFirst.lastLine, '品牌结尾') }
  for (const [text, filename, code] of [['   ', 'x.md', 'EMPTY_TEXT'], ['{bad', 'x.json', 'INVALID_JSON'], ['42', 'x.json', 'NO_TEXT']] as const) {
    const result = grantModel.edgesFromText(text, filename); assert.equal(result.ok, false); if (!result.ok) assert.equal(result.code, code)
  }
  assert.equal(grantModel.clip('  a\u0000b\tc  ', 100), 'a b c')
  const edges = grantModel.extractEdges({ filename: 'x/y\\z.md', text: '开头。SECRET_MID。结尾。' })
  assert.equal(edges.ok, true)
  if (edges.ok) {
    assert.deepEqual(edges.edges, { filename: 'x_y_z.md', firstSentence: '开头', lastSentence: '结尾' })
    const suggestion = grantModel.suggestCategory({ ...edges.edges, firstSentence: '产品说明', lastSentence: '产品结尾' })
    assert.equal(suggestion.category, 'product'); assert.ok(suggestion.confidence > 0 && suggestion.confidence <= 1)
    assert.ok(suggestion.matched.length <= 6); assert.equal(JSON.stringify(suggestion).includes('SECRET_MID'), false)
  }
  assert.deepEqual(grantModel.suggestCategory({ filename: 'zzz.txt', firstSentence: 'zzz', lastSentence: 'yyy' }), { category: 'other', label: '其他', confidence: 0, matched: [], reason: 'no-keyword-match' })
  assert.equal(grantModel.suggestCategory({ filename: '销售产品', firstSentence: '', lastSentence: '' }).category, 'product')
  assert.equal(grantModel.extractEdges({}).ok, false)
  assert.equal(grantModel.extractEdges({ firstLine: 1 as never, lastLine: 2 as never }).ok, false)
  for (const [value, expected] of [[' product ', 'product'], ['PRODUCT', 'product'], ['产品资料', 'product'], ['品牌营销', 'brand'], ['unknown', null], ['', null], ['product\u0000', null], ['x'.repeat(41), null], ['__proto__', null], [null, null], [{}, null]] as Array<[unknown, unknown]>) {
    assert.equal(grantModel.normalizeCategory(value), expected, String(value))
  }
  for (const [value, expected] of [['a/b.md', 'a/b.md'], ['a\\b.md', 'a/b.md'], ['../a', null], ['a/../b', null], ['a/./b', null], ['/abs/x', null], ['C:/x', null], ['a/b/', null], ['a/b.', null], ['a/b ', null], ['a//b', null], ['a\u0000b', null], ['plain.txt:secret', 'plain.txt:secret']] as Array<[string, unknown]>) {
    assert.equal(grantModel.normalizeRelative(value), expected, JSON.stringify(value))
  }
  assert.deepEqual(grantModel.parseFileRef('grant:gnt_abcd:dir/a.md'), { grantId: 'gnt_abcd', rel: 'dir/a.md' })
  for (const value of ['other:gnt_abcd:a.md', 'grant:abc:a.md', 'grant:gnt_abcd:', 'grant:gnt_abcd:../a.md', 'grant:gnt_abcd:/a.md', 'grant:gnt_abcd:C:/a.md', 'grant:gnt_abcd:a./b', 'grant:gnt_abcd:a//b']) {
    assert.equal(grantModel.parseFileRef(value), null, value)
  }
  assert.equal(grantModel.hasSensitiveSegment(join('/tmp', '.GIT', 'config')), true)
  assert.equal(grantModel.isSensitiveName('server.PEM'), true); assert.equal(grantModel.isSensitiveName('MY.ENV'), false)
  assert.equal(grantModel.hasSensitiveSegment('/tmp/project/notes.md'), false)
  assert.equal(grantModel.isInside('/tmp/a', '/tmp/ab'), false); assert.equal(grantModel.isInside('/tmp/a', '/tmp/a/b'), true)
  assert.equal(grantModel.overlaps('/tmp/a', '/tmp/a/b'), true); assert.equal(grantModel.overlaps('/tmp/a', '/tmp/ab'), false)
  const ref = grantModel.pathRefFor('/tmp/Some/Path')
  assert.match(ref, /^gref_[0-9a-f]{24}$/); assert.equal(grantModel.pathRefFor('/tmp/Some/Path'), ref); assert.notEqual(grantModel.pathRefFor('/tmp/other'), ref)
  assert.equal(grantModel.samePath('/tmp/x', process.platform === 'win32' ? '/TMP/X' : '/tmp/x'), true)
})

test('grants confirmation: confirmation flag, selection schema, duplicate ids, malicious categories and query filters', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'confirm'); mkdirSync(dir)
  writeDoc(dir, 'a.md', '产品说明开头。', '产品说明结尾。'); writeDoc(dir, 'b.md', '品牌设计开头。', '品牌设计结尾。')
  mainGrant(fx, 'p-confirm', dir)
  const listed = listOk(fx, 'p-confirm'); const a = fileNamed(listed.files, 'a.md'); const b = fileNamed(listed.files, 'b.md')
  for (const confirmed of [false, undefined, 'true', 1] as unknown[]) {
    const result = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-confirm', confirmed, selections: [{ sourceId: a.sourceId, category: 'product' }], isolation: ISO } as never)
    assert.equal(result.ok, false); assert.equal(result.code, 'CONFIRMATION_REQUIRED'); assert.equal(result.indexed, 0)
  }
  for (const selections of [null, {}, 'x'] as unknown[]) {
    const result = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-confirm', confirmed: true, selections, isolation: ISO } as never)
    assert.equal(result.ok, false); assert.equal(result.code, 'SELECTION_INVALID'); assert.equal(result.indexed, 0)
  }
  const none = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-confirm', confirmed: true, selections: [], isolation: ISO })
  assert.equal(none.ok, true); assert.equal(none.indexed, 0); assert.equal(none.rejected, 0); assert.deepEqual(none.results, [])
  for (const category of ['unknown', '', 'product\u0000', '产品', 'x'.repeat(41), '__proto__', 'constructor']) {
    const result = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-confirm', confirmed: true, selections: [{ sourceId: a.sourceId, category }], isolation: ISO })
    assert.equal(result.ok, false, category); assert.equal(result.indexed, 0, category); assert.equal(result.rejected, 1, category)
    assert.equal(result.results[0]?.code, 'INVALID_CATEGORY', category)
  }
  const pendingRow = fx.catalog.get<{ status: string; confirmed_at: string | null }>('SELECT status, confirmed_at FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-confirm', a.sourceId)
  assert.equal(pendingRow?.status, 'pending'); assert.equal(pendingRow?.confirmed_at, null)
  const dupLastValid = grants.confirmCategories({ catalog: fx.catalog, projectId: 'p-confirm', confirmed: true, isolation: ISO, selections: [{ sourceId: a.sourceId, category: 'brand' }, { sourceId: a.sourceId, category: '  PRODUCT ' }] })
  assert.equal(dupLastValid.ok, true); assert.equal(dupLastValid.indexed, 1); assert.equal(dupLastValid.rejected, 0)
  assert.equal(dupLastValid.results.length, 1); assert.equal(dupLastValid.results[0]?.category, 'product')
  const indexedA = fx.catalog.get<{ status: string; category: string | null; category_source: string | null }>('SELECT status, category, category_source FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-confirm', a.sourceId)
  assert.equal(indexedA?.status, 'indexed'); assert.equal(indexedA?.category, 'product'); assert.equal(indexedA?.category_source, 'user')
  const mixed = grants.confirmCategories({
    catalog: fx.catalog, projectId: 'p-confirm', confirmed: true, isolation: ISO,
    selections: [null, 42, { sourceId: '', category: 'product' }, { sourceId: a.sourceId, category: { bad: true } }, { sourceId: `src_${'0'.repeat(32)}`, category: 'product' }, { sourceId: b.sourceId, category: '品牌营销' }] as never,
  })
  assert.equal(mixed.ok, false); assert.equal(mixed.indexed, 1); assert.equal(mixed.rejected, 2)
  assert.deepEqual(mixed.results.filter((item) => !item.ok).map((item) => item.code).sort(), ['FILE_NOT_FOUND', 'INVALID_CATEGORY'])
  const bIndexed = fx.catalog.get<{ status: string; category: string | null }>('SELECT status, category FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-confirm', b.sourceId)
  assert.equal(bIndexed?.status, 'indexed'); assert.equal(bIndexed?.category, 'brand')
  const aStill = fx.catalog.get<{ status: string; category: string | null }>('SELECT status, category FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?', 'space-a', 'p-confirm', a.sourceId)
  assert.equal(aStill?.status, 'indexed'); assert.equal(aStill?.category, 'product')
  const invalidQuery = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId: 'p-confirm', category: 'unknown', isolation: ISO })
  assert.equal(invalidQuery.ok, false); if (!invalidQuery.ok) assert.equal(invalidQuery.code, 'INVALID_CATEGORY')
  const unverified = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId: 'p-confirm', isolation: { platform: 'win32' } })
  assert.equal(unverified.ok, false); if (!unverified.ok) assert.equal(unverified.code, 'ISOLATION_UNVERIFIED')
  const all = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId: 'p-confirm', isolation: ISO })
  assert.equal(all.ok, true); if (all.ok) { assert.equal(all.items.length, 2); assert.deepEqual(all.items.map((item) => item.filename).sort(), ['a.md', 'b.md']) }
  const product = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId: 'p-confirm', category: ' 产品资料 ', isolation: ISO })
  assert.equal(product.ok, true); if (product.ok) { assert.equal(product.items.length, 1); assert.equal(product.items[0]?.sourceId, a.sourceId) }
  const finance = grants.queryConfirmedIndex({ catalog: fx.catalog, projectId: 'p-confirm', category: 'finance', isolation: ISO })
  assert.equal(finance.ok, true); if (finance.ok) assert.equal(finance.items.length, 0)
})

test('grants reader: containment, symlink, size and regular-file checks; ADS-shaped segments and hard links are limitations', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'reader'); const sub = join(dir, 'sub'); mkdirSync(sub, { recursive: true })
  const outside = join(fx.root, 'reader-outside'); mkdirSync(outside)
  writeFileSync(join(outside, 'secret.txt'), 'OUTSIDE_FIRST\n\nOUTSIDE_MIDDLE_SECRET\n\nOUTSIDE_LAST\n')
  writeFileSync(join(dir, 'a.txt'), 'hello'); writeFileSync(join(sub, 'b.txt'), 'bee')
  let linked = true
  try { symlinkSync(join(outside, 'secret.txt'), join(dir, 'link.txt'), 'file') } catch { linked = false }
  const realDir = realpathSync.native(dir)
  const read = (rel: string, max = 100) => grantFs.readContainedFile(realDir, rel, max)
  assert.deepEqual(read('a.txt'), { ok: true, data: Buffer.from('hello') })
  assert.deepEqual(read('sub/b.txt'), { ok: true, data: Buffer.from('bee') })
  assert.deepEqual(read('a.txt', 5), { ok: true, data: Buffer.from('hello') })
  const tooLarge = read('a.txt', 4); assert.equal(tooLarge.ok, false); if (!tooLarge.ok) assert.equal(tooLarge.code, 'FILE_TOO_LARGE')
  for (const rel of ['../reader-outside/secret.txt', '../a.txt', '', '.']) {
    const result = read(rel); assert.equal(result.ok, false, rel); if (!result.ok) assert.equal(result.code, 'FILE_ESCAPE', rel)
  }
  const dirRead = read('sub'); assert.equal(dirRead.ok, false); if (!dirRead.ok) assert.equal(dirRead.code, 'FILE_NOT_REGULAR')
  const missing = read('missing.txt'); assert.equal(missing.ok, false); if (!missing.ok) assert.equal(missing.code, 'FILE_MISSING')
  if (linked) { const symlinkRead = read('link.txt'); assert.equal(symlinkRead.ok, false); if (!symlinkRead.ok) assert.equal(symlinkRead.code, 'FILE_SYMLINK') }
  // Colon is accepted by normalizeRelative, so a caller-supplied `file:stream` rel reads the NTFS ADS on Windows
  // (a literal file elsewhere). Discovery cannot enumerate ADS names, so no project_files row is created for it.
  writeFileSync(join(dir, 'a.txt:secret'), 'COLON_OR_ADS_SECRET\n')
  const colon = read('a.txt:secret')
  assert.equal(colon.ok, true)
  if (colon.ok) assert.match(colon.data.toString('utf8'), /COLON_OR_ADS_SECRET/)
  assert.deepEqual(read('a.txt'), { ok: true, data: Buffer.from('hello') })
  // Hard-link limitation: discovery/read is path-based and does not reject an in-grant hard link to an outside file.
  let hard = true
  try { linkSync(join(outside, 'secret.txt'), join(dir, 'innocent.txt')) } catch { hard = false }
  if (!hard) { t.diagnostic('hard links unavailable on this filesystem'); return }
  mainGrant(fx, 'p-read', dir)
  const listed = listOk(fx, 'p-read'); const file = fileNamed(listed.files, 'innocent.txt')
  assert.equal(listed.files.some((entry) => entry.filename.includes(':')), false, 'ADS names must not be discovered as files')
  assert.equal(file.status, 'pending'); assert.equal(file.firstLine, 'OUTSIDE_FIRST'); assert.equal(file.lastLine, 'OUTSIDE_LAST')
  assert.equal(JSON.stringify(listed).includes('OUTSIDE_MIDDLE_SECRET'), false)
})

// ---------------------------------------------------------------------------
// catalog.ts / grants-store.ts: concurrency, close/reopen, metadata and WAL.
// ---------------------------------------------------------------------------

test('grants concurrency: two worker catalogs adding the same grant converge on one active row', async (t) => {
  const fx = fixture(t); const projectDir = join(fx.workspaceRoot, 'race-proj'); mkdirSync(projectDir)
  registerProject(fx.catalog, 'p-race', projectDir)
  const extraDir = join(fx.root, 'race-extra'); mkdirSync(extraDir)
  const sab = new SharedArrayBuffer(8); const state = new Int32Array(sab)
  const workerCode = [
    "const { workerData, parentPort } = require('node:worker_threads');",
    "const { pathToFileURL } = require('node:url');",
    "const path = require('node:path');",
    '(async () => {',
    "  const load = (name) => import(pathToFileURL(path.join(workerData.moduleDir, name)).href)",
    "  const { openCatalog } = await load('catalog.ts')",
    "  const { addProjectGrant } = await load('grants.ts')",
    "  const catalog = openCatalog({ businessRoot: workerData.businessRoot, spaceId: 'space-a' })",
    '  let result',
    '  try {',
    '    const view = new Int32Array(workerData.sab)',
    '    Atomics.add(view, 0, 1); Atomics.notify(view, 0)',
    '    while (Atomics.load(view, 0) < 3) Atomics.wait(view, 0, Atomics.load(view, 0), 50)',
    "    const added = addProjectGrant({ catalog, projectId: 'p-race', kind: 'additional', path: workerData.extraDir, isolation: { verified: true } })",
    '    result = added.ok ? { ok: true, created: added.created, grantId: added.grant.grantId, code: null } : { ok: false, created: false, grantId: null, code: added.code }',
    '  } catch (error) { result = { ok: false, created: false, grantId: null, code: error && error.code ? error.code : String(error) } }',
    '  finally { catalog.close() }',
    '  parentPort.postMessage(result)',
    '})()',
  ].join('\n')
  const run = () => new Promise<{ ok: boolean; created: boolean; grantId: string | null; code: string | null }>((resolveResult, reject) => {
    const worker = new Worker(workerCode, { eval: true, workerData: { moduleDir: MODULE_DIR, businessRoot: fx.businessRoot, extraDir, sab } })
    worker.once('message', resolveResult); worker.once('error', reject)
  })
  const first = run(); const second = run()
  Atomics.add(state, 0, 1); Atomics.notify(state, 0)
  const results = await Promise.all([first, second])
  assert.deepEqual(results.map((item) => item.ok), [true, true], JSON.stringify(results))
  assert.deepEqual(results.map((item) => item.created).sort(), [false, true])
  assert.equal(results[0].grantId, results[1].grantId)
  const rows = fx.catalog.all<{ grant_id: string; status: string; grant_version: number; kind: string }>("SELECT grant_id, status, grant_version, kind FROM project_grants WHERE project_id = 'p-race' AND kind = 'additional'")
  assert.equal(rows.length, 1); assert.equal(rows[0].status, 'active'); assert.equal(rows[0].grant_version, 1); assert.equal(rows[0].grant_id, results[0].grantId)
  const resolved = grants.resolveProjectGrants({ catalog: fx.catalog, projectId: 'p-race', isolation: ISO })
  assert.equal(resolved.ok, true); if (resolved.ok) assert.equal(resolved.additional.length, 1)
})

test('catalog: closed handles fail closed and reopened/second handles see committed grants', (t) => {
  const fx = fixture(t); const dir = join(fx.workspaceRoot, 'reopen'); mkdirSync(dir); mainGrant(fx, 'p-open', dir)
  const before = fx.catalog.meta()
  const second = openCatalog({ businessRoot: fx.businessRoot, spaceId: 'space-a', now: () => new Date(fx.clock.now) }); fx.catalogs.push(second)
  const visible = grants.resolveProjectGrants({ catalog: second, projectId: 'p-open', isolation: ISO })
  assert.equal(visible.ok, true); if (visible.ok) assert.equal(visible.main.length, 1)
  fx.catalog.close()
  for (const call of [() => fx.catalog.get('SELECT 1'), () => fx.catalog.all('SELECT 1'), () => fx.catalog.run('SELECT 1'), () => fx.catalog.transaction(() => 1)]) {
    assert.throws(call, (error: unknown) => error instanceof CatalogError && error.code === 'CATALOG_CLOSED')
  }
  fx.catalog.close()
  assert.equal(second.get<{ n: number }>('SELECT COUNT(*) AS n FROM projects')?.n, 1)
  const reopened = openCatalog({ businessRoot: fx.businessRoot, spaceId: 'space-a', now: () => new Date(fx.clock.now) }); fx.catalogs.push(reopened)
  assert.deepEqual(reopened.meta(), before)
  const again = grants.resolveProjectGrants({ catalog: reopened, projectId: 'p-open', isolation: ISO })
  assert.equal(again.ok, true)
  if (again.ok) { assert.equal(again.main.length, 1); assert.equal(again.main[0].pathRef, visible.ok ? visible.main[0].pathRef : '') }
  const repeat = grants.addProjectGrant({ catalog: reopened, projectId: 'p-open', kind: 'main', isolation: ISO })
  assert.equal(repeat.ok, true); if (repeat.ok) { assert.equal(repeat.created, false); assert.equal(repeat.main.length, 1) }
})

test('catalog: bad metadata, marker tampering, corrupt files and copied spaces are refused without rewriting', (t) => {
  const fx = fixture(t); registerProject(fx.catalog, 'p-seed', join(fx.workspaceRoot, 'p-seed')); fx.catalog.close()
  const sourceFile = join(fx.businessRoot, 'projects', 'catalog.sqlite')
  const marker = readFileSync(join(fx.businessRoot, '.workbench-v2-space.json'))
  const opened: { catalog: WorkbenchCatalog | null } = { catalog: null }
  const expectRefused = (venue: string, spaceId: string, codes: readonly string[], label: string) => {
    const file = join(venue, 'projects', 'catalog.sqlite')
    const before = existsSync(file) ? readFileSync(file) : null
    assert.throws(
      () => { opened.catalog = openCatalog({ businessRoot: venue, spaceId }) },
      (error: unknown) => error instanceof CatalogError && codes.includes(error.code),
      label,
    )
    opened.catalog?.close(); opened.catalog = null
    if (before !== null) assert.deepEqual(readFileSync(file), before, `${label}: catalog bytes changed`)
  }
  const caseDir = (name: string) => {
    const venue = join(fx.root, 'cases', name, 'spaces', 'space-a', 'workbench')
    mkdirSync(join(venue, 'projects'), { recursive: true }); copyFileSync(sourceFile, join(venue, 'projects', 'catalog.sqlite'))
    writeFileSync(join(venue, '.workbench-v2-space.json'), marker); return venue
  }
  const mutate = (venue: string, sql: string) => { const db = new DatabaseSync(join(venue, 'projects', 'catalog.sqlite')); db.exec(sql); db.close() }
  const cases: Array<[string, string, readonly string[]]> = [
    ['format', "UPDATE meta SET value = 'other' WHERE key = 'format'", ['CATALOG_VERSION_UNSUPPORTED']],
    ['schema', "UPDATE meta SET value = '2' WHERE key = 'schema_version'", ['CATALOG_VERSION_UNSUPPORTED']],
    ['space', "UPDATE meta SET value = 'space-b' WHERE key = 'space_id'", ['CATALOG_SPACE_MISMATCH']],
    ['no-space', "DELETE FROM meta WHERE key = 'space_id'", ['CATALOG_SPACE_MISMATCH']],
    ['no-meta', 'DROP TABLE meta', ['CATALOG_VERSION_UNSUPPORTED']],
    ['wrong-columns', "ALTER TABLE meta RENAME TO old_meta; CREATE TABLE meta(k TEXT, v TEXT); INSERT INTO meta VALUES('format','no996-workbench-catalog');", ['CATALOG_UNAVAILABLE']],
  ]
  for (const [name, sql, codes] of cases) { const venue = caseDir(name); mutate(venue, sql); expectRefused(venue, 'space-a', codes, name) }
  const markerBad = caseDir('marker-bad'); writeFileSync(join(markerBad, '.workbench-v2-space.json'), '{bad')
  expectRefused(markerBad, 'space-a', ['CATALOG_MARKER_INVALID'], 'bad marker')
  const markerOther = caseDir('marker-other')
  writeFileSync(join(markerOther, '.workbench-v2-space.json'), JSON.stringify({ format: 'no996-workbench-space', version: 2, spaceId: 'space-b' }))
  expectRefused(markerOther, 'space-a', ['CATALOG_SPACE_MISMATCH'], 'other marker')
  const garbage = join(fx.root, 'cases', 'garbage', 'spaces', 'space-a', 'workbench'); mkdirSync(join(garbage, 'projects'), { recursive: true })
  writeFileSync(join(garbage, 'projects', 'catalog.sqlite'), 'not-a-sqlite-database')
  expectRefused(garbage, 'space-a', ['CATALOG_UNAVAILABLE'], 'garbage db')
  const otherSpaceDir = join(fx.root, 'cases', 'other-space', 'spaces', 'space-b', 'workbench'); mkdirSync(join(otherSpaceDir, 'projects'), { recursive: true })
  copyFileSync(sourceFile, join(otherSpaceDir, 'projects', 'catalog.sqlite'))
  expectRefused(otherSpaceDir, 'space-b', ['CATALOG_SPACE_MISMATCH'], 'copied catalog to another space')
  const copyAll = caseDir('copied-all'); expectRefused(copyAll, 'space-b', ['CATALOG_SPACE_MISMATCH'], 'copied business root to another space')
  // Limitation: an existing zero-byte catalog file is treated as a brand-new catalog and initialized in place.
  const empty = join(fx.root, 'cases', 'empty-file', 'spaces', 'space-a', 'workbench'); mkdirSync(join(empty, 'projects'), { recursive: true })
  writeFileSync(join(empty, 'projects', 'catalog.sqlite'), '')
  const fresh = openCatalog({ businessRoot: empty, spaceId: 'space-a' }); fx.catalogs.push(fresh)
  assert.equal(fresh.meta().format, 'no996-workbench-catalog')
  assert.equal(fresh.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'project_grants'").length, 1)
})

test('catalog WAL: live copy replays committed frames; truncated, corrupt or main-only copies open at the checkpoint', (t) => {
  const fx = fixture(t)
  registerProject(fx.catalog, 'p-seed', join(fx.workspaceRoot, 'p-seed')); fx.catalog.close()
  const live = openCatalog({ businessRoot: fx.businessRoot, spaceId: 'space-a' }); fx.catalogs.push(live)
  registerProject(live, 'p-live', join(fx.workspaceRoot, 'p-live'))
  const projectFiles = join(fx.businessRoot, 'projects')
  assert.ok(statSync(join(projectFiles, 'catalog.sqlite-wal')).size > 32)
  const clone = (name: string, edit: (wal: string) => void) => {
    const venue = join(fx.root, 'wal-clones', name, 'spaces', 'space-a', 'workbench'); mkdirSync(join(venue, 'projects'), { recursive: true })
    for (const file of ['catalog.sqlite', 'catalog.sqlite-wal', 'catalog.sqlite-shm']) {
      try { copyFileSync(join(projectFiles, file), join(venue, 'projects', file)) } catch { /* sidecar may not exist yet */ }
    }
    copyFileSync(join(fx.businessRoot, '.workbench-v2-space.json'), join(venue, '.workbench-v2-space.json'))
    edit(join(venue, 'projects', 'catalog.sqlite-wal'))
    const opened = openCatalog({ businessRoot: venue, spaceId: 'space-a' }); fx.catalogs.push(opened)
    return opened
  }
  const ids = (catalog: WorkbenchCatalog) => catalog.all<{ project_id: string }>('SELECT project_id FROM projects ORDER BY project_id').map((row) => row.project_id)
  const full = clone('full', () => {})
  assert.deepEqual(ids(full), ['p-live', 'p-seed'])
  // An interrupted final WAL frame is ignored by SQLite; the catalog still opens at the last committed/checkpointed snapshot.
  const truncated = clone('truncated', (wal) => writeFileSync(wal, readFileSync(wal).subarray(0, 156)))
  assert.deepEqual(ids(truncated), ['p-seed']); assert.equal(truncated.meta().spaceId, 'space-a')
  // A fully corrupted WAL is discarded by SQLite the same way; no half-schema catalog is produced.
  const corrupt = clone('corrupt', (wal) => writeFileSync(wal, Buffer.alloc(4096, 0xab)))
  assert.deepEqual(ids(corrupt), ['p-seed']); assert.equal(corrupt.meta().spaceId, 'space-a')
  const mainOnly = clone('main-only', (wal) => { try { rmSync(wal) } catch { /* already absent */ } })
  assert.deepEqual(ids(mainOnly), ['p-seed'])
  assert.deepEqual(ids(live), ['p-live', 'p-seed'])
})
