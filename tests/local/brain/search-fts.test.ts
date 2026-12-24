import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createBrainService } from '../../../server/brain/index.ts'
import { memoryIndexStatus, readMemoryIndexRevision } from '../../../server/brain/search-index.ts'

async function setup(t: { after: (fn: () => unknown) => void }, withIndex = true) {
  const root = await mkdtemp(join(tmpdir(), 'no996-brain-fts-'))
  const indexPath = join(root, 'workbench', 'brain', 'search-index.sqlite')
  const brain = createBrainService({
    rootDir: root,
    principalId: 'local-owner',
    ...(withIndex ? { searchIndexPath: indexPath } : {}),
  })
  t.after(async () => { await rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 }) })
  return { root, indexPath, brain }
}

test('BrainService.search uses FTS candidates but keeps filters, private exclusion and scoring semantics', async (t) => {
  const { indexPath, brain } = await setup(t)
  const lin = (await brain.saveDocument({ title: '朋友圈写作偏好', body: '以后用林姐人设写朋友圈，不要用家人们开头，Hello-writing', type: 'rule', scope: 'workspace', privacy: 'internal', bindings: { personaId: 'persona_lin', channel: 'moments' }, tags: ['writing-preference'] })).document
  const other = (await brain.saveDocument({ title: '公众号规则', body: '朋友圈 写作 模板', type: 'rule', scope: 'workspace', privacy: 'internal', bindings: { personaId: 'persona_other', channel: 'wechat-article' }, tags: ['other'] })).document
  const priv = (await brain.saveDocument({ title: '朋友圈私人', body: '林姐 朋友 私人日记', type: 'note', scope: 'workspace', privacy: 'private', tags: ['private'] })).document
  const archivedDoc = (await brain.saveDocument({ title: '归档规则', body: '林姐 朋友 归档后', type: 'rule', scope: 'workspace', privacy: 'internal', tags: ['old'] })).document
  await brain.archive({ id: archivedDoc.id, expectedRevision: archivedDoc.revision, archived: true })
  // First search builds the cache from the current persisted snapshot.
  const first = await brain.search({ query: '林姐 朋友' })
  assert.equal(memoryIndexStatus(indexPath), 'ready')
  const status = await brain.status()
  assert.equal(status.engine.searchBackend, 'sqlite-fts5')
  assert.equal(status.engine.indexState, 'ready')
  assert.equal(status.engine.state, 'ready')
  assert.equal(status.engine.lastErrorCode, null)
  const snap = await brain.snapshot()
  assert.equal(snap.engine.searchBackend, 'sqlite-fts5')
  assert.equal(snap.engine.indexState, 'ready')
  assert.deepEqual(first.items.map((i) => i.document.id), [lin.id], 'only contiguous phrases match; private and other docs excluded')
  assert.equal(first.total, 1)

  const bindingsFiltered = await brain.search({ query: '朋友圈', filters: { personaId: 'persona_other', channel: 'wechat-article' } })
  assert.deepEqual(bindingsFiltered.items.map((i) => i.document.id), [other.id])
  const tagFiltered = await brain.search({ query: 'Message', filters: { tag: 'writing-preference' } })
  assert.equal(tagFiltered.items.length, 0)
  const latinSubstring = await brain.search({ query: 'ello-writ' })
  assert.deepEqual(latinSubstring.items.map((i) => i.document.id), [lin.id])
  const privateQuery = await brain.search({ query: '私人日记' })
  assert.equal(privateQuery.items.length, 0)
  const historyMode = await brain.search({ query: '朋友圈', mode: 'history' })
  assert.ok(historyMode.items.length >= 2)
})

test('FTS cache freshness follows snapshotRevision across create, edit, archive, restore and permanent delete', async (t) => {
  const { indexPath, brain } = await setup(t)
  const created = (await brain.saveDocument({ title: '林姐朋友圈偏好', body: '不要每篇都用家人们开头', type: 'rule', scope: 'workspace', privacy: 'internal', tags: ['writing'] })).document
  assert.equal((await brain.search({ query: '家人们' })).items.length, 1)
  const rev1 = readMemoryIndexRevision(indexPath)
  assert.equal(typeof rev1, 'number')

  // Edit body: old phrase must disappear, new phrase must match, generating a new head revision.
  const updated = (await brain.saveDocument({
    id: created.id,
    expectedRevision: created.revision,
    expectedHash: created.hash,
    title: created.title,
    body: '可以偶尔用家人们，但尽量生活化',
    type: 'rule',
    scope: 'workspace',
    privacy: 'internal',
    tags: ['writing'],
    revisionNote: 'update',
  })).document
  assert.ok(updated.revision > created.revision)
  assert.equal((await brain.search({ query: '不要每篇' })).items.length, 0)
  assert.equal((await brain.search({ query: '可以偶尔' })).items.length, 1)
  assert.notEqual(readMemoryIndexRevision(indexPath), rev1, 'cache rebuilt for the new snapshot revision')

  // Archive: default current search excludes archived; status filter archived finds it via FTS candidates.
  const archived = (await brain.archive({ id: updated.id, expectedRevision: updated.revision, archived: true })).document
  assert.equal(archived.status, 'archived')
  assert.equal((await brain.search({ query: '可以偶尔' })).items.length, 0)
  const archivedSearch = await brain.search({ query: '可以偶尔', filters: { status: 'archived' } })
  assert.deepEqual(archivedSearch.items.map((i) => i.document.id), [updated.id])

  // Restore (unarchive) then permanently delete: next search must not surface stale content.
  const restored = (await brain.archive({ id: archived.id, expectedRevision: archived.revision, archived: false })).document
  assert.equal((await brain.search({ query: '可以偶尔' })).items.length, 1)
  const preview = await brain.deletePreview({ id: restored.id, expectedRevision: restored.revision, expectedHash: restored.hash })
  await brain.deleteConfirm({ id: restored.id, ticket: preview.ticket, requestId: crypto.randomUUID() })
  assert.equal((await brain.search({ query: '可以偶尔' })).items.length, 0)
  assert.equal((await brain.search({ query: '家人们', mode: 'history' })).items.length, 0, 'deleted revisions are gone')
})

test('missing or corrupt index self-heals, and failure falls back to linear scan without stale results', async (t) => {
  const { indexPath, brain } = await setup(t)
  const doc = (await brain.saveDocument({ title: '产品卖点', body: '这是一段独一无二的卖点正文', type: 'rule', scope: 'workspace', privacy: 'internal', tags: ['selling'] })).document
  assert.equal(memoryIndexStatus(indexPath), 'not_built')
  assert.equal((await brain.search({ query: '独一无二' })).items[0]?.document.id, doc.id)
  assert.equal(memoryIndexStatus(indexPath), 'ready', 'missing index built on first search')
  assert.ok(existsSync(indexPath))

  // Corrupt the cache file: service rebuilds from memory and still returns the right result.
  const before = statSync(indexPath).mtimeMs
  await writeFile(indexPath, 'corrupted cache bytes')
  const dirtyStatus = await brain.status()
  assert.equal(dirtyStatus.engine.indexState, 'dirty')
  assert.equal(dirtyStatus.engine.state, 'degraded')
  assert.equal(dirtyStatus.engine.lastErrorCode, 'SEARCH_INDEX_DIRTY')
  const afterCorrupt = await brain.search({ query: '卖点' })
  assert.deepEqual(afterCorrupt.items.map((i) => i.document.id), [doc.id])
  assert.equal(memoryIndexStatus(indexPath), 'ready')
  assert.equal((await brain.status()).engine.indexState, 'ready')
  assert.ok(statSync(indexPath).mtimeMs >= before)

  // No index path: legacy linear scan still returns the same result.
  const legacy = await setup(t, false)
  const legacyDoc = (await legacy.brain.saveDocument({ title: '旧模式', body: '旧模式线性搜索仍工作', type: 'rule', scope: 'workspace', privacy: 'internal' })).document
  assert.equal((await legacy.brain.search({ query: '线性搜索' })).items[0]?.document.id, legacyDoc.id)
  assert.equal(memoryIndexStatus(legacy.indexPath), 'not_built')
})
