import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import {
  createCatalogWorkScopeStore,
  freezeWorkTarget,
  normalizeWorkTarget,
  resolveWorkScope,
  routeLateWorkResponse,
  verifyWorkTarget,
  workScopeKey,
  workTargetKey,
  type LateWorkRouteResult,
  type NormalizeWorkTargetResult,
  type ResolveWorkScopeInput,
  type ResolveWorkScopeResult,
  type WorkDocumentRecord,
  type WorkDocumentStore,
  type WorkGrantRecord,
  type WorkProjectRecord,
  type WorkScope,
  type WorkScopeStore,
} from '../../../server/workbench-v2/work-scope.ts'

// Every row below is synthetic. The catalog lives in a throwaway temp dir and
// the work registry is injected in memory; no real profile or data is touched.
const NOW = new Date('2026-12-25T15:00:00.000Z')
const AT = '2026-12-25T15:00:00.000Z'
const SPACE = 'space-north'

class MemoryDocuments implements WorkDocumentStore {
  readonly rows: Map<string, WorkDocumentRecord>

  constructor(rows: readonly WorkDocumentRecord[]) {
    this.rows = new Map(rows.map((row) => [row.documentId, { ...row }]))
  }

  get(documentId: string): WorkDocumentRecord | undefined {
    const row = this.rows.get(documentId)
    return row === undefined ? undefined : { ...row }
  }

  /** Test-only competing edit/move; the module itself never writes. */
  put(row: WorkDocumentRecord): void {
    this.rows.set(row.documentId, { ...row })
  }
}

const PROJECTS: readonly {
  projectId: string; name: string; status: string; access: 'read' | 'write'; directoryRef: string
}[] = [
  { projectId: 'prj-alpha', name: '北岸·同名项目', status: 'active', access: 'write', directoryRef: 'dir-prj-alpha' },
  { projectId: 'prj-beta', name: '北岸·同名项目', status: 'active', access: 'write', directoryRef: 'dir-prj-beta' },
  { projectId: 'prj-readonly', name: '只读项目', status: 'active', access: 'read', directoryRef: 'dir-prj-readonly' },
  { projectId: 'prj-inactive', name: '停用项目', status: 'archived', access: 'write', directoryRef: 'dir-prj-inactive' },
  { projectId: 'prj-revoked', name: '撤权项目', status: 'active', access: 'write', directoryRef: 'dir-prj-revoked' },
  { projectId: 'prj-stale', name: '失效项目', status: 'active', access: 'write', directoryRef: 'dir-prj-stale' },
  { projectId: 'prj-nomain', name: '缺授权项目', status: 'active', access: 'write', directoryRef: 'dir-prj-nomain' },
  { projectId: 'prj-ambiguous', name: '双主授权项目', status: 'active', access: 'write', directoryRef: 'dir-prj-ambiguous' },
  { projectId: 'prj-mismatch', name: '目录不一致项目', status: 'active', access: 'write', directoryRef: 'dir-project-main' },
]

const GRANTS: readonly {
  grantId: string; projectId: string; kind: 'main' | 'additional' | 'readonly'; status: 'active' | 'revoked' | 'stale'; pathRef: string
}[] = [
  { grantId: 'grt-alpha', projectId: 'prj-alpha', kind: 'main', status: 'active', pathRef: 'dir-prj-alpha' },
  { grantId: 'grt-beta', projectId: 'prj-beta', kind: 'main', status: 'active', pathRef: 'dir-prj-beta' },
  { grantId: 'grt-readonly', projectId: 'prj-readonly', kind: 'main', status: 'active', pathRef: 'dir-prj-readonly' },
  { grantId: 'grt-inactive', projectId: 'prj-inactive', kind: 'main', status: 'active', pathRef: 'dir-prj-inactive' },
  { grantId: 'grt-revoked', projectId: 'prj-revoked', kind: 'main', status: 'revoked', pathRef: 'dir-prj-revoked' },
  { grantId: 'grt-stale', projectId: 'prj-stale', kind: 'main', status: 'stale', pathRef: 'dir-prj-stale' },
  { grantId: 'grt-ambiguous-a', projectId: 'prj-ambiguous', kind: 'main', status: 'active', pathRef: 'dir-prj-ambiguous' },
  { grantId: 'grt-ambiguous-b', projectId: 'prj-ambiguous', kind: 'main', status: 'active', pathRef: 'dir-prj-ambiguous-second' },
  { grantId: 'grt-mismatch', projectId: 'prj-mismatch', kind: 'main', status: 'active', pathRef: 'dir-other' },
]

const DOCUMENTS: readonly WorkDocumentRecord[] = [
  { spaceId: SPACE, documentId: 'doc-alpha-1', projectId: 'prj-alpha', pageId: 'titles', revision: 3, status: 'active', title: '首发稿' },
  { spaceId: SPACE, documentId: 'doc-alpha-2', projectId: 'prj-alpha', pageId: 'titles', revision: 1, status: 'active', title: '首发稿' },
  { spaceId: SPACE, documentId: 'doc-beta-1', projectId: 'prj-beta', pageId: 'titles', revision: 2, status: 'active', title: '首发稿' },
  { spaceId: SPACE, documentId: 'doc-alpha-moments', projectId: 'prj-alpha', pageId: 'moments', revision: 1, status: 'active', title: '首发稿' },
  { spaceId: SPACE, documentId: 'doc-free', projectId: null, pageId: 'titles', revision: 0, status: 'active', title: '首发稿' },
  { spaceId: SPACE, documentId: 'doc-readonly', projectId: 'prj-readonly', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-inactive', projectId: 'prj-inactive', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-revoked', projectId: 'prj-revoked', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-stale', projectId: 'prj-stale', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-nomain', projectId: 'prj-nomain', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-ambiguous', projectId: 'prj-ambiguous', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-mismatch', projectId: 'prj-mismatch', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-orphan-project', projectId: 'prj-not-registered', pageId: 'titles', revision: 1, status: 'active' },
  { spaceId: SPACE, documentId: 'doc-archived', projectId: 'prj-alpha', pageId: 'titles', revision: 1, status: 'archived' },
]

interface Fixture {
  readonly catalog: WorkbenchCatalog
  readonly documents: MemoryDocuments
  readonly store: WorkScopeStore
}

function insertProject(catalog: WorkbenchCatalog, project: (typeof PROJECTS)[number]): void {
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real, inbox_ref,
       native_workspace_id, knowledge_ref, external_refs_json, binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, 1, ?, 'test', ?, ?)`,
    project.projectId, SPACE, project.name, project.name, project.directoryRef,
    JSON.stringify({ version: 1, externalRefs: [], access: project.access }), project.status, AT, AT,
  )
}

function insertGrant(catalog: WorkbenchCatalog, grant: (typeof GRANTS)[number]): void {
  catalog.run(
    `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref,
       grant_version, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, 1, ?, ?, ?)`,
    grant.grantId, SPACE, grant.projectId, grant.kind, grant.pathRef, `synthetic/${grant.projectId}`, grant.status, AT, AT,
  )
}

function fixture(t: TestContext): Fixture {
  const root = mkdtempSync(join(tmpdir(), 'no996-work-scope-'))
  const catalog = openCatalog({ businessRoot: join(root, 'workbench'), spaceId: SPACE, now: () => NOW })
  t.after(() => {
    try { catalog.close() } finally { rmSync(root, { recursive: true, force: true }) }
  })
  for (const project of PROJECTS) insertProject(catalog, project)
  for (const grant of GRANTS) insertGrant(catalog, grant)
  const documents = new MemoryDocuments(DOCUMENTS)
  return { catalog, documents, store: createCatalogWorkScopeStore(catalog, documents) }
}

function memoryStore(spaceId: string, seed: {
  projects?: readonly WorkProjectRecord[]
  grants?: readonly WorkGrantRecord[]
  documents?: readonly WorkDocumentRecord[]
}): WorkScopeStore {
  const projects = seed.projects ?? []
  const grants = seed.grants ?? []
  const documents = seed.documents ?? []
  return {
    spaceId,
    getProject: (projectId) => projects.find((project) => project.projectId === projectId),
    listGrants: (projectId) => grants.filter((grant) => grant.projectId === projectId),
    getDocument: (documentId) => documents.find((document) => document.documentId === documentId),
  }
}

function base(documentId: string, projectId: string | null = 'prj-alpha'): ResolveWorkScopeInput {
  return { spaceId: SPACE, projectId, pageId: 'titles', documentId }
}

function scopeOf(result: ResolveWorkScopeResult): WorkScope {
  if (!result.ok) assert.fail(`expected resolved scope, got ${result.code}: ${result.message}`)
  return result.scope
}

function expectFailure(
  result: ResolveWorkScopeResult | NormalizeWorkTargetResult | LateWorkRouteResult,
  code: string,
): void {
  if (result.ok) assert.fail(`expected failure ${code}, got success`)
  assert.equal(result.code, code, result.message)
  assert.equal(result.allowed, false)
  assert.deepEqual(result.reasons, [code])
}

test('same-title works stay isolated by project, work ID and uncategorized bucket', (t) => {
  const fx = fixture(t)
  const alpha = scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1')))
  const beta = scopeOf(resolveWorkScope(fx.store, base('doc-beta-1', 'prj-beta')))
  const secondInAlpha = scopeOf(resolveWorkScope(fx.store, base('doc-alpha-2')))
  const uncategorized = scopeOf(resolveWorkScope(fx.store, base('doc-free', null)))

  assert.deepEqual(
    { projectId: alpha.projectId, pageId: alpha.pageId, documentId: alpha.documentId, baseRevision: alpha.baseRevision },
    { projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1', baseRevision: 3 },
  )
  assert.equal(alpha.uncategorized, false)
  assert.equal(alpha.mainGrantId, 'grt-alpha')
  assert.equal(alpha.projectBindingVersion, 1)
  assert.equal(beta.projectId, 'prj-beta')
  assert.equal(beta.documentId, 'doc-beta-1')
  assert.equal(secondInAlpha.documentId, 'doc-alpha-2')
  assert.equal(uncategorized.projectId, null)
  assert.equal(uncategorized.documentId, 'doc-free')
  assert.equal(uncategorized.uncategorized, true)
  assert.equal(uncategorized.projectBindingVersion, null)
  assert.equal(uncategorized.mainGrantId, null)
  assert.equal(uncategorized.baseRevision, 0)

  const keys = [alpha.scopeKey, beta.scopeKey, secondInAlpha.scopeKey, uncategorized.scopeKey]
  assert.equal(new Set(keys).size, 4)
  assert.equal(alpha.scopeKey, workScopeKey({ spaceId: SPACE, projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1' }))
  // Same title "首发稿" everywhere; identity never contains it.
  for (const key of keys) assert.equal(key.includes('首发稿'), false)
})

test('renaming a project or work, or bumping a revision, keeps the same work ID and scope key', (t) => {
  const fx = fixture(t)
  const before = scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1')))

  fx.catalog.run("UPDATE projects SET display_name = ? WHERE project_id = 'prj-alpha'", '北岸·改名后')
  fx.documents.put({ ...DOCUMENTS[0], title: '改名后的稿子' })
  const afterRename = scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1')))
  assert.equal(afterRename.scopeKey, before.scopeKey)
  assert.equal(afterRename.documentId, 'doc-alpha-1')

  fx.documents.put({ ...DOCUMENTS[0], title: '改名后的稿子', revision: 4 })
  const afterRevision = scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1')))
  assert.equal(afterRevision.scopeKey, before.scopeKey)
  assert.equal(afterRevision.documentId, 'doc-alpha-1')
  assert.equal(afterRevision.baseRevision, 4)
  // The previously observed base revision is now stale.
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedRevision: 3 }), 'REVISION_CONFLICT')
})

test('a missing or malformed project binding never becomes uncategorized', (t) => {
  const fx = fixture(t)
  const omitted = { spaceId: SPACE, pageId: 'titles', documentId: 'doc-alpha-1' } as ResolveWorkScopeInput
  expectFailure(resolveWorkScope(fx.store, omitted), 'PROJECT_BINDING_MISSING')
  const omittedFree = { spaceId: SPACE, pageId: 'titles', documentId: 'doc-free' } as ResolveWorkScopeInput
  expectFailure(resolveWorkScope(fx.store, omittedFree), 'PROJECT_BINDING_MISSING')

  for (const projectId of ['', '   ', 42, 'prj alpha', 'prj/alpha'] as unknown[]) {
    expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), projectId } as ResolveWorkScopeInput), 'PROJECT_ID_INVALID')
  }
  // Explicit null cannot downgrade a project work; a project cannot claim an uncategorized work.
  expectFailure(resolveWorkScope(fx.store, base('doc-alpha-1', null)), 'DOCUMENT_PROJECT_MISMATCH')
  expectFailure(resolveWorkScope(fx.store, base('doc-free', 'prj-alpha')), 'DOCUMENT_PROJECT_MISMATCH')
  expectFailure(resolveWorkScope(fx.store, base('doc-alpha-1', 'prj-beta')), 'DOCUMENT_PROJECT_MISMATCH')
  expectFailure(
    resolveWorkScope(fx.store, { ...base('doc-free', null), expectedProjectBindingVersion: 1 }),
    'PROJECT_BINDING_MISMATCH',
  )
})

test('work lookup enforces page, space, status and well-formed IDs', (t) => {
  const fx = fixture(t)
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), pageId: 'moments' }), 'DOCUMENT_PAGE_MISMATCH')
  expectFailure(resolveWorkScope(fx.store, base('doc-missing')), 'DOCUMENT_NOT_FOUND')
  expectFailure(resolveWorkScope(fx.store, base('doc-archived')), 'DOCUMENT_INACTIVE')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), spaceId: 'space-south' }), 'SPACE_MISMATCH')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), pageId: 'bad page' }), 'PAGE_ID_INVALID')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), pageId: '../titles' }), 'PAGE_ID_INVALID')
  expectFailure(resolveWorkScope(fx.store, base('a/b')), 'DOCUMENT_ID_INVALID')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), spaceId: undefined } as unknown as ResolveWorkScopeInput), 'INVALID_INPUT')
  expectFailure(resolveWorkScope(fx.store, null as unknown as ResolveWorkScopeInput), 'INVALID_INPUT')
})

test('project status, grants and directory binding each block write-back', (t) => {
  const fx = fixture(t)
  expectFailure(resolveWorkScope(fx.store, base('doc-inactive', 'prj-inactive')), 'PROJECT_INACTIVE')
  expectFailure(resolveWorkScope(fx.store, base('doc-revoked', 'prj-revoked')), 'GRANT_REVOKED')
  expectFailure(resolveWorkScope(fx.store, base('doc-stale', 'prj-stale')), 'GRANT_STALE')
  expectFailure(resolveWorkScope(fx.store, base('doc-nomain', 'prj-nomain')), 'GRANT_MISSING')
  expectFailure(resolveWorkScope(fx.store, base('doc-ambiguous', 'prj-ambiguous')), 'GRANT_AMBIGUOUS')
  expectFailure(resolveWorkScope(fx.store, base('doc-mismatch', 'prj-mismatch')), 'PROJECT_BINDING_MISMATCH')
  expectFailure(resolveWorkScope(fx.store, base('doc-orphan-project', 'prj-not-registered')), 'PROJECT_NOT_FOUND')
})

test('read-only projects block writes only; revocation blocks reads and writes', (t) => {
  const fx = fixture(t)
  expectFailure(resolveWorkScope(fx.store, base('doc-readonly', 'prj-readonly')), 'PROJECT_READONLY')
  const read = scopeOf(resolveWorkScope(fx.store, { ...base('doc-readonly', 'prj-readonly'), mode: 'read' }))
  assert.equal(read.projectId, 'prj-readonly')

  expectFailure(resolveWorkScope(fx.store, { ...base('doc-revoked', 'prj-revoked'), mode: 'read' }), 'GRANT_REVOKED')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-inactive', 'prj-inactive'), mode: 'read' }), 'PROJECT_INACTIVE')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), mode: 'delete' as 'write' }), 'INVALID_INPUT')
})

test('catalog re-reads expose later revocation, status changes and read-only access', (t) => {
  const fx = fixture(t)
  assert.equal(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))).projectId, 'prj-alpha')

  fx.catalog.run("UPDATE projects SET status = 'archived' WHERE project_id = 'prj-alpha'")
  expectFailure(resolveWorkScope(fx.store, base('doc-alpha-1')), 'PROJECT_INACTIVE')
  fx.catalog.run("UPDATE projects SET status = 'active' WHERE project_id = 'prj-alpha'")

  fx.catalog.run("UPDATE projects SET external_refs_json = ? WHERE project_id = 'prj-alpha'", JSON.stringify({ access: 'read' }))
  expectFailure(resolveWorkScope(fx.store, base('doc-alpha-1')), 'PROJECT_READONLY')
  assert.equal(scopeOf(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), mode: 'read' })).mainGrantId, 'grt-alpha')
  fx.catalog.run("UPDATE projects SET external_refs_json = ? WHERE project_id = 'prj-alpha'", JSON.stringify({ access: 'write' }))

  fx.catalog.run("UPDATE project_grants SET status = 'revoked' WHERE project_id = 'prj-alpha' AND kind = 'main'")
  expectFailure(resolveWorkScope(fx.store, base('doc-alpha-1')), 'GRANT_REVOKED')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), mode: 'read' }), 'GRANT_REVOKED')
})

test('base revision and project binding version must match what the caller observed', (t) => {
  const fx = fixture(t)
  const exact = scopeOf(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedRevision: 3, expectedProjectBindingVersion: 1 }))
  assert.equal(exact.baseRevision, 3)
  assert.equal(exact.projectBindingVersion, 1)

  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedRevision: 2 }), 'REVISION_CONFLICT')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedRevision: 4 }), 'REVISION_CONFLICT')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedRevision: -1 }), 'REVISION_INVALID')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedRevision: 1.5 }), 'REVISION_INVALID')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedProjectBindingVersion: 2 }), 'PROJECT_BINDING_STALE')
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedProjectBindingVersion: 0 }), 'BINDING_VERSION_INVALID')

  fx.catalog.run("UPDATE projects SET binding_version = 2 WHERE project_id = 'prj-alpha'")
  expectFailure(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedProjectBindingVersion: 1 }), 'PROJECT_BINDING_STALE')
  assert.equal(scopeOf(resolveWorkScope(fx.store, { ...base('doc-alpha-1'), expectedProjectBindingVersion: 2 })).projectBindingVersion, 2)
})

test('scope keys are ID-only and reject missing project or empty IDs', () => {
  const key = workScopeKey({ spaceId: SPACE, projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1' })
  assert.equal(key, workScopeKey({ spaceId: SPACE, projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1' }))
  assert.notEqual(key, workScopeKey({ spaceId: 'space-south', projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1' }))
  assert.notEqual(key, workScopeKey({ spaceId: SPACE, projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-2' }))
  assert.notEqual(key, workScopeKey({ spaceId: SPACE, projectId: null, pageId: 'titles', documentId: 'doc-alpha-1' }))
  assert.notEqual(key, workScopeKey({ spaceId: SPACE, projectId: 'prj-alpha', pageId: 'moments', documentId: 'doc-alpha-1' }))

  assert.throws(() => workScopeKey({ spaceId: SPACE, projectId: undefined as unknown as null, pageId: 'titles', documentId: 'doc-alpha-1' }), TypeError)
  assert.throws(() => workScopeKey({ spaceId: SPACE, projectId: '', pageId: 'titles', documentId: 'doc-alpha-1' }), TypeError)
  assert.throws(() => workScopeKey({ spaceId: SPACE, projectId: 'prj-alpha', pageId: 'titles', documentId: '' }), TypeError)
  assert.throws(() => workScopeKey({ spaceId: 'bad space', projectId: null, pageId: 'titles', documentId: 'doc-free' }), TypeError)
})

test('freeze captures target and versions immutably at launch', (t) => {
  const fx = fixture(t)
  const scope = scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1')))
  const frozen = freezeWorkTarget(scope)
  assert.equal(Object.isFrozen(frozen), true)
  assert.deepEqual(
    { scopeKey: frozen.scopeKey, projectId: frozen.projectId, pageId: frozen.pageId, documentId: frozen.documentId,
      baseRevision: frozen.baseRevision, projectBindingVersion: frozen.projectBindingVersion, uncategorized: frozen.uncategorized },
    { scopeKey: scope.scopeKey, projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1',
      baseRevision: 3, projectBindingVersion: 1, uncategorized: false },
  )
  assert.throws(() => { (frozen as { documentId: string }).documentId = 'doc-beta-1' }, TypeError)

  fx.documents.put({ ...DOCUMENTS[0], revision: 9, title: '新标题' })
  fx.catalog.run("UPDATE projects SET binding_version = 5, display_name = '新名字' WHERE project_id = 'prj-alpha'")
  assert.equal(frozen.baseRevision, 3)
  assert.equal(frozen.projectBindingVersion, 1)
  assert.equal(frozen.documentId, 'doc-alpha-1')

  const free = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-free', null))))
  assert.equal(free.projectBindingVersion, null)
  assert.equal(free.uncategorized, true)
  assert.throws(() => freezeWorkTarget({ ...scope, scopeKey: 'v2:wrong' }), TypeError)
  assert.throws(() => freezeWorkTarget({ ...scope, projectId: undefined } as unknown as WorkScope), TypeError)
})

test('late response after a page switch returns only to the original object', (t) => {
  const fx = fixture(t)
  const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
  const current = { spaceId: SPACE, projectId: 'prj-beta', pageId: 'titles', documentId: 'doc-beta-1' }
  const before = JSON.stringify([...fx.documents.rows.values()])

  const echoed = routeLateWorkResponse(fx.store, {
    frozen,
    response: { target: { ...current, projectId: 'prj-alpha', documentId: 'doc-alpha-1', baseRevision: 3 } },
    current,
  })
  if (!echoed.ok) assert.fail(`expected routed response, got ${echoed.code}`)
  assert.equal(echoed.destination.scopeKey, frozen.scopeKey)
  assert.equal(echoed.destination.documentId, 'doc-alpha-1')
  assert.equal(echoed.destination.projectId, 'prj-alpha')
  assert.notEqual(echoed.destination.scopeKey, workScopeKey(current))
  assert.equal(echoed.currentStillSelected, false)
  assert.equal(echoed.scopeKey, frozen.scopeKey)
  assert.equal(JSON.stringify([...fx.documents.rows.values()]), before, 'routing helper must not write any work')

  const plain = routeLateWorkResponse(fx.store, { frozen, current })
  if (!plain.ok) assert.fail(`expected routed plain response, got ${plain.code}`)
  assert.equal(plain.destination.scopeKey, frozen.scopeKey)
  assert.equal(plain.currentStillSelected, false)

  // A response claiming a project NAME instead of an ID is not trusted for routing.
  const nameOnly = routeLateWorkResponse(fx.store, {
    frozen,
    response: { target: { projectName: '南岸项目' } as unknown as { projectId: string } },
    current,
  })
  if (!nameOnly.ok) assert.fail(`expected frozen routing despite name echo, got ${nameOnly.code}`)
  assert.equal(nameOnly.destination.documentId, 'doc-alpha-1')
  assert.equal(nameOnly.currentStillSelected, false)

  const samePage = routeLateWorkResponse(fx.store, { frozen, current: { ...frozen } })
  if (!samePage.ok) assert.fail(`expected routed response, got ${samePage.code}`)
  assert.equal(samePage.currentStillSelected, true)
})

test('late response rejects a forged target echo or mismatched version', (t) => {
  const fx = fixture(t)
  const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
  const route = (response: unknown) => routeLateWorkResponse(fx.store, { frozen, response: response as never })

  expectFailure(route({ target: { documentId: 'doc-beta-1' } }), 'RESPONSE_TARGET_MISMATCH')
  expectFailure(route({ target: { projectId: 'prj-beta' } }), 'RESPONSE_TARGET_MISMATCH')
  expectFailure(route({ target: { projectId: '北岸·同名项目' } }), 'RESPONSE_TARGET_MISMATCH')
  expectFailure(route({ target: { projectId: null } }), 'RESPONSE_TARGET_MISMATCH')
  expectFailure(route({ target: { pageId: 'moments' } }), 'RESPONSE_TARGET_MISMATCH')
  expectFailure(route({ target: { spaceId: 'space-south' } }), 'RESPONSE_TARGET_MISMATCH')
  expectFailure(route({ target: 'doc-beta-1' }), 'RESPONSE_TARGET_INVALID')
  expectFailure(route('not-an-object'), 'RESPONSE_TARGET_INVALID')
  expectFailure(route({ baseRevision: 2 }), 'RESPONSE_VERSION_MISMATCH')
  expectFailure(route({ baseRevision: -1 }), 'RESPONSE_VERSION_MISMATCH')
  expectFailure(route({ target: { baseRevision: 2 } }), 'RESPONSE_VERSION_MISMATCH')

  const matching = route({ baseRevision: 3, target: { spaceId: SPACE, projectId: 'prj-alpha', pageId: 'titles', documentId: 'doc-alpha-1', baseRevision: 3 } })
  if (!matching.ok) assert.fail(`expected matching echo to route, got ${matching.code}`)
  assert.equal(matching.destination.documentId, 'doc-alpha-1')
})

test('late response is blocked when the original work changed or lost authorization', (t) => {
  {
    const fx = fixture(t)
    const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
    fx.documents.put({ ...DOCUMENTS[0], revision: 4 })
    expectFailure(routeLateWorkResponse(fx.store, { frozen }), 'REVISION_CONFLICT')
  }
  {
    const fx = fixture(t)
    const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
    fx.catalog.run("UPDATE project_grants SET status = 'revoked' WHERE project_id = 'prj-alpha' AND kind = 'main'")
    expectFailure(routeLateWorkResponse(fx.store, { frozen }), 'GRANT_REVOKED')
  }
  {
    const fx = fixture(t)
    const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
    fx.catalog.run("UPDATE projects SET status = 'archived' WHERE project_id = 'prj-alpha'")
    expectFailure(routeLateWorkResponse(fx.store, { frozen }), 'PROJECT_INACTIVE')
  }
  {
    const fx = fixture(t)
    const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
    fx.catalog.run("UPDATE projects SET binding_version = 2 WHERE project_id = 'prj-alpha'")
    expectFailure(routeLateWorkResponse(fx.store, { frozen }), 'PROJECT_BINDING_STALE')
  }
  {
    const fx = fixture(t)
    const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
    fx.documents.put({ ...DOCUMENTS[0], projectId: 'prj-beta' })
    expectFailure(routeLateWorkResponse(fx.store, { frozen }), 'DOCUMENT_PROJECT_MISMATCH')
  }
  {
    const fx = fixture(t)
    const frozen = freezeWorkTarget(scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))))
    fx.documents.put({ ...DOCUMENTS[0], pageId: 'moments' })
    expectFailure(routeLateWorkResponse(fx.store, { frozen }), 'DOCUMENT_PAGE_MISMATCH')
  }
})

test('team target normalization accepts documentId and revision, rejects unknown fields', () => {
  const normalized = normalizeWorkTarget({
    pageId: ' titles ', projectId: ' prj-alpha ', documentId: ' doc-alpha-1 ', revision: 3, deliverableRef: ' deliverable-1 ',
  })
  if (!normalized.ok) assert.fail(`expected normalized target, got ${normalized.code}`)
  assert.deepEqual(normalized.target, {
    pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3, deliverableRef: 'deliverable-1',
  })
  assert.equal(normalized.targetKey, workTargetKey(normalized.target))
  assert.equal(normalizeWorkTarget(normalized.target).ok, true)
  const same = normalizeWorkTarget({ ...normalized.target, deliverableRef: 'deliverable-1' })
  if (!same.ok) assert.fail(`expected normalized target, got ${same.code}`)
  assert.equal(same.targetKey, normalized.targetKey)
  const newer = normalizeWorkTarget({ ...normalized.target, revision: 4 })
  if (!newer.ok) assert.fail(`expected normalized target, got ${newer.code}`)
  assert.notEqual(newer.targetKey, normalized.targetKey)
  assert.throws(() => workTargetKey({ ...normalized.target, projectId: undefined as unknown as null }), TypeError)
  assert.throws(() => workTargetKey({ ...normalized.target, revision: -1 }), TypeError)

  const uncategorized = normalizeWorkTarget({ pageId: 'titles', projectId: null, documentId: 'doc-free', revision: 0 })
  if (!uncategorized.ok) assert.fail(`expected normalized target, got ${uncategorized.code}`)
  assert.equal(uncategorized.target.projectId, null)
  assert.equal('deliverableRef' in uncategorized.target, false)

  expectFailure(normalizeWorkTarget(null), 'TARGET_INVALID')
  expectFailure(normalizeWorkTarget([]), 'TARGET_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3, title: '首发稿' }), 'TARGET_FIELD_UNKNOWN')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3, projectName: '北岸' }), 'TARGET_FIELD_UNKNOWN')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3, path: '/tmp/x' }), 'TARGET_FIELD_UNKNOWN')
  expectFailure(normalizeWorkTarget({ projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3 }), 'TARGET_PAGE_MISSING')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', revision: 3 }), 'TARGET_DOCUMENT_MISSING')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1' }), 'TARGET_REVISION_MISSING')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', documentId: 'doc-alpha-1', revision: 3 }), 'TARGET_PROJECT_MISSING')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: '', documentId: 'doc-alpha-1', revision: 3 }), 'TARGET_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 7, documentId: 'doc-alpha-1', revision: 3 }), 'TARGET_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'bad id', revision: 3 }), 'TARGET_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: -1 }), 'TARGET_REVISION_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 1.5 }), 'TARGET_REVISION_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: '3' }), 'TARGET_REVISION_INVALID')
  expectFailure(normalizeWorkTarget({ pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3, deliverableRef: '   ' }), 'TARGET_INVALID')
})

test('team target verification uses the same trusted binding as scope resolution', (t) => {
  const fx = fixture(t)
  const target = { pageId: 'titles', projectId: 'prj-alpha', documentId: 'doc-alpha-1', revision: 3 }
  const scope = scopeOf(verifyWorkTarget(fx.store, target))
  assert.equal(scope.scopeKey, scopeOf(resolveWorkScope(fx.store, base('doc-alpha-1'))).scopeKey)

  expectFailure(verifyWorkTarget(fx.store, { ...target, revision: 2 }), 'REVISION_CONFLICT')
  expectFailure(verifyWorkTarget(fx.store, { ...target, documentId: 'doc-beta-1' }), 'DOCUMENT_PROJECT_MISMATCH')
  expectFailure(verifyWorkTarget(fx.store, { ...target, projectId: 'prj-beta' }), 'DOCUMENT_PROJECT_MISMATCH')
  expectFailure(verifyWorkTarget(fx.store, { pageId: 'titles', documentId: 'doc-alpha-1', revision: 3 }), 'TARGET_PROJECT_MISSING')

  const free = scopeOf(verifyWorkTarget(fx.store, { pageId: 'titles', projectId: null, documentId: 'doc-free', revision: 0 }))
  assert.equal(free.uncategorized, true)

  expectFailure(
    verifyWorkTarget(fx.store, { pageId: 'titles', projectId: 'prj-readonly', documentId: 'doc-readonly', revision: 1 }),
    'PROJECT_READONLY',
  )
  const read = scopeOf(verifyWorkTarget(
    fx.store,
    { pageId: 'titles', projectId: 'prj-readonly', documentId: 'doc-readonly', revision: 1 },
    { mode: 'read' },
  ))
  assert.equal(read.projectId, 'prj-readonly')
})

test('forged cross-space project or work IDs are rejected, never treated as uncategorized', () => {
  const store = memoryStore('space-south', {
    projects: [
      { spaceId: 'space-south', projectId: 'prj-south', status: 'active', bindingVersion: 1, access: 'write' },
      { spaceId: SPACE, projectId: 'prj-north-only', status: 'active', bindingVersion: 1, access: 'write' },
    ],
    grants: [
      { grantId: 'grt-south', spaceId: 'space-south', projectId: 'prj-south', kind: 'main', status: 'active', grantVersion: 1 },
      { grantId: 'grt-north', spaceId: SPACE, projectId: 'prj-north-only', kind: 'main', status: 'active', grantVersion: 1 },
    ],
    documents: [
      { spaceId: 'space-south', documentId: 'doc-south', projectId: 'prj-south', pageId: 'titles', revision: 1 },
      { spaceId: 'space-south', documentId: 'doc-claims-north', projectId: 'prj-north-only', pageId: 'titles', revision: 1 },
      { spaceId: SPACE, documentId: 'doc-north-only', projectId: 'prj-south', pageId: 'titles', revision: 1 },
      { spaceId: SPACE, documentId: 'doc-north-project', projectId: 'prj-north-only', pageId: 'titles', revision: 1 },
    ],
  })

  const south = (documentId: string, projectId: string | null): ResolveWorkScopeInput => ({
    spaceId: 'space-south', projectId, pageId: 'titles', documentId,
  })
  assert.equal(scopeOf(resolveWorkScope(store, south('doc-south', 'prj-south'))).projectId, 'prj-south')
  expectFailure(resolveWorkScope(store, south('doc-claims-north', 'prj-north-only')), 'PROJECT_SPACE_MISMATCH')
  expectFailure(resolveWorkScope(store, south('doc-north-only', 'prj-south')), 'DOCUMENT_SPACE_MISMATCH')
  expectFailure(resolveWorkScope(store, south('doc-north-project', null)), 'DOCUMENT_SPACE_MISMATCH')
  expectFailure(resolveWorkScope(store, { ...base('doc-south', 'prj-south'), spaceId: SPACE }), 'SPACE_MISMATCH')

  expectFailure(
    verifyWorkTarget(store, { pageId: 'titles', projectId: 'prj-north-only', documentId: 'doc-claims-north', revision: 1 }),
    'PROJECT_SPACE_MISMATCH',
  )
  expectFailure(
    verifyWorkTarget(store, { pageId: 'titles', projectId: 'prj-south', documentId: 'doc-north-only', revision: 1 }),
    'DOCUMENT_SPACE_MISMATCH',
  )
  expectFailure(
    verifyWorkTarget(store, { pageId: 'titles', projectId: null, documentId: 'doc-north-project', revision: 1 }),
    'DOCUMENT_SPACE_MISMATCH',
  )
  expectFailure(
    verifyWorkTarget(store, { pageId: 'titles', projectId: null, documentId: 'doc-claims-north', revision: 1 }),
    'DOCUMENT_PROJECT_MISMATCH',
  )
})
