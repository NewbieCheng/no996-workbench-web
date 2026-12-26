import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  V2_ROOT_INIT_LOCK,
  V2_ROOT_MARKER,
  businessPaths,
  initializeV2Root,
  inspectV2Root,
} from '../../../server/workbench-v2/paths.ts'
import { CatalogError, openCatalog } from '../../../server/workbench-v2/catalog.ts'
import { createWorkbenchV2Service } from '../../../server/workbench-v2/service.ts'
import { createStudioService } from '../../../server/panels/studio.ts'
import { DatabaseSync } from 'node:sqlite'

function tempRoot(t: { after(fn: () => void): void }): string {
  const root = mkdtempSync(join(tmpdir(), 'no996-v2-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function treeDigest(root: string): string {
  const hash = createHash('sha256')
  const walk = (dir: string, rel: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name)
      const child = rel ? `${rel}/${name}` : name
      const info = statSync(full)
      hash.update(`${child}:${info.isDirectory() ? 'd' : info.size}\n`)
      if (info.isDirectory()) walk(full, child)
      else hash.update(readFileSync(full))
    }
  }
  walk(root, '')
  return hash.digest('hex')
}

test('empty root initializes exactly once; repeated start is idempotent', (t) => {
  const root = tempRoot(t)
  assert.deepEqual(inspectV2Root(root), { ok: true, state: 'empty', marker: null })
  const first = initializeV2Root(root, () => new Date('2026-12-25T14:00:00.000Z'))
  assert.equal(first.ok, true)
  assert.equal(first.state, 'initialized')
  const marker = JSON.parse(readFileSync(join(root, V2_ROOT_MARKER), 'utf8'))
  assert.equal(marker.format, 'no996-workbench-v2')
  assert.equal(marker.version, 2)
  assert.equal(marker.createdAt, '2026-12-25T14:00:00.000Z')
  const second = initializeV2Root(root, () => new Date('2026-12-26T00:00:00.000Z'))
  assert.equal(second.ok, true)
  assert.equal(second.state, 'existing')
  if (first.ok && second.ok) assert.equal(second.marker.rootId, first.marker.rootId)
})

test('legacy, unknown non-empty, broken marker and busy roots are refused without modification', (t) => {
  const legacy = tempRoot(t)
  mkdirSync(join(legacy, 'spaces', 'space-a'), { recursive: true })
  writeFileSync(join(legacy, '.spaces-registry.json'), '{"version":1,"spaces":[]}')
  const before = treeDigest(legacy)
  const refused = initializeV2Root(legacy)
  assert.equal(refused.ok, false)
  assert.equal(refused.code, 'ROOT_NOT_EMPTY')
  assert.equal(treeDigest(legacy), before)
  assert.equal(existsSync(join(legacy, V2_ROOT_MARKER)), false)
  assert.equal(existsSync(join(legacy, 'spaces', 'space-a', 'workbench', 'workbench')), false)

  const unknown = tempRoot(t)
  writeFileSync(join(unknown, 'notes.txt'), 'keep me')
  assert.equal(inspectV2Root(unknown).ok, false)
  assert.equal(readFileSync(join(unknown, 'notes.txt'), 'utf8'), 'keep me')

  const broken = tempRoot(t)
  writeFileSync(join(broken, V2_ROOT_MARKER), '{not-json')
  const brokenBefore = readFileSync(join(broken, V2_ROOT_MARKER), 'utf8')
  const brokenResult = initializeV2Root(broken)
  assert.equal(brokenResult.ok, false)
  assert.equal(brokenResult.code, 'ROOT_MARKER_INVALID')
  assert.equal(readFileSync(join(broken, V2_ROOT_MARKER), 'utf8'), brokenBefore)

  const busy = tempRoot(t)
  writeFileSync(join(busy, V2_ROOT_INIT_LOCK), 'held')
  const busyResult = initializeV2Root(busy)
  assert.equal(busyResult.ok, false)
  assert.equal(busyResult.code, 'ROOT_BUSY')
  assert.equal(existsSync(join(busy, V2_ROOT_MARKER)), false)
})

test('business paths are one level below B and never B/workbench', (t) => {
  const root = tempRoot(t)
  const b = join(root, 'spaces', 'space-a', 'workbench')
  const paths = businessPaths(b)
  assert.equal(paths.projects, join(b, 'projects'))
  assert.equal(paths.catalogFile, join(b, 'projects', 'catalog.sqlite'))
  assert.equal(paths.studio, join(b, 'studio'))
  assert.equal(paths.memoryEngine, join(b, 'memory-engine'))
  for (const value of Object.values(paths)) {
    if (typeof value === 'string') assert.equal(value.includes(`${b}\\workbench\\`) || value.includes(`${b}/workbench/`), false)
  }
  assert.throws(() => businessPaths('relative/root'))
})

test('catalog binds one space, survives restart and refuses another space or marker mismatch', (t) => {
  const root = tempRoot(t)
  const b = join(root, 'spaces', 'space-a', 'workbench')
  const catalog = openCatalog({ businessRoot: b, spaceId: 'space-a', now: () => new Date('2026-12-25T14:00:00.000Z') })
  assert.deepEqual(catalog.meta(), { format: 'no996-workbench-catalog', schemaVersion: 1, spaceId: 'space-a' })
  catalog.transaction(() => {
    catalog.run(
      `INSERT INTO projects(project_id, space_id, name, display_name, binding_version, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'prj-1', 'space-a', '春季新品发布', '春季新品发布', 1, 'active', 'test', '2026-12-25T14:00:00.000Z', '2026-12-25T14:00:00.000Z',
    )
  })
  catalog.close()
  const reopened = openCatalog({ businessRoot: b, spaceId: 'space-a' })
  assert.equal(reopened.get<{ count: number }>('SELECT COUNT(*) AS count FROM projects')?.count, 1)
  reopened.close()
  assert.throws(() => openCatalog({ businessRoot: b, spaceId: 'space-b' }), (error: any) => error instanceof CatalogError && error.code === 'CATALOG_SPACE_MISMATCH')
  writeFileSync(join(b, '.workbench-v2-space.json'), JSON.stringify({ format: 'no996-workbench-space', version: 2, spaceId: 'space-b' }))
  assert.throws(() => openCatalog({ businessRoot: b, spaceId: 'space-a' }), (error: any) => error instanceof CatalogError && error.code === 'CATALOG_SPACE_MISMATCH')
})

test('existing SQLite without V2 metadata is rejected byte-for-byte, not adopted or switched to WAL', (t) => {
  const root = tempRoot(t)
  const b = join(root, 'spaces', 'space-a', 'workbench')
  mkdirSync(join(b, 'projects'), { recursive: true })
  const file = join(b, 'projects', 'catalog.sqlite')
  const old = new DatabaseSync(file)
  old.exec("CREATE TABLE legacy_notes(id INTEGER PRIMARY KEY, body TEXT); INSERT INTO legacy_notes(body) VALUES ('keep-me'); PRAGMA journal_mode = DELETE;")
  old.close()
  const before = readFileSync(file)
  assert.throws(
    () => openCatalog({ businessRoot: b, spaceId: 'space-a' }),
    (error: any) => error instanceof CatalogError && error.code === 'CATALOG_VERSION_UNSUPPORTED',
  )
  assert.deepEqual(readFileSync(file), before)
  const verify = new DatabaseSync(file, { readOnly: true })
  assert.equal((verify.prepare('SELECT COUNT(*) AS count FROM legacy_notes').get() as { count: number }).count, 1)
  assert.equal((verify.prepare('PRAGMA journal_mode').get() as { journal_mode: string }).journal_mode, 'delete')
  assert.equal(verify.prepare("SELECT name FROM sqlite_master WHERE name='projects'").get(), undefined)
  verify.close()
})

test('V2 studio uses B/studio, survives restart and does not create B/workbench', async (t) => {
  const root = tempRoot(t)
  const b = join(root, 'spaces', 'space-a', 'workbench')
  const service = createStudioService({ rootDir: b, layout: 'v2' })
  const scope = { pageId: 'wechat-article', projectId: 'prj-spring' }
  const saved = await service.saveDraft({
    ...scope, draftId: 'draft-qingbei', mutationId: 'draft-1', expectedRevision: 0,
    title: '青杯草稿', data: { content: '开场\n原段\n结尾' },
  })
  assert.equal(saved.revision, 1)
  assert.equal(existsSync(join(b, 'studio', 'state.json')), true)
  assert.equal(existsSync(join(b, 'workbench')), false)
  const restarted = createStudioService({ rootDir: b, layout: 'v2' })
  const readback = await restarted.snapshot(scope)
  assert.equal(readback.draft?.title, '青杯草稿')
  assert.deepEqual(readback.draft?.data, { content: '开场\n原段\n结尾' })
})

test('V2 service status exposes only relative categories and catalog ownership', (t) => {
  const root = tempRoot(t)
  const b = join(root, 'spaces', 'space-a', 'workbench')
  const service = createWorkbenchV2Service({ businessRoot: b, spaceId: 'space-a' })
  const status = service.status()
  assert.equal(status.format, 'no996-workbench-v2')
  assert.equal(status.layout, 'v2')
  assert.equal(status.catalog.spaceId, 'space-a')
  assert.equal(status.categories.includes('studio'), true)
  assert.equal(JSON.stringify(status).includes(root), false)
  service.close()
})
