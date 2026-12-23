/**
 * Starter memories for a brand-new MyBrain vault.
 *
 * Only temporary directories and synthetic data are used. These tests cover the
 * opt-in `starterDocuments` capability of server/brain (default behavior stays
 * empty), the plugin's 16 generic starter memories, real MyBrain persistence
 * and editability, no re-seeding after edits/archive/permanent delete, and the
 * writable-only wiring in the Host runtime factory.
 */
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  BRAIN_BUILTIN_TEMPLATE_KEYS,
  BrainDeleteConfirmResultSchema,
  BrainDocumentSchema,
  BrainHistorySchema,
  BrainSaveResultSchema,
  BrainSnapshotSchema,
  BrainStatusSchema,
} from '../../../shared/brain-contract.ts'
import { createBrainService } from '../../../server/brain/index.ts'
import {
  STARTER_MEMORIES,
  STARTER_MEMORY_SOURCE_TEXT,
  STARTER_MEMORY_TAGS,
} from '../../../plugins/workbench-memory/src/server/starter-memories.js'
import { memoryCategoryOf } from '../../../plugins/workbench-memory/src/client/overview-model.ts'
import {
  closeRuntime,
  createRuntimeFactory,
} from '../../../plugins/workbench-memory/src/server/runtime.js'

const PRINCIPAL = 'test'
const STARTER_COUNT = 16

function makeRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'no996-memory-starter-'))
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 }))
  return root
}

function openBrain(root, starterDocuments) {
  return createBrainService({
    rootDir: root,
    principalId: PRINCIPAL,
    ...(starterDocuments === undefined ? {} : { starterDocuments }),
  })
}

const statePath = (root) => join(root, 'MyBrain', '.brain', 'state.json')
const memoryDir = (root) => join(root, 'MyBrain', 'memory')
const tombstonePath = (root, id) => join(root, 'MyBrain', '.brain', 'tombstones', `${id}.json`)
const readState = (root) => JSON.parse(readFileSync(statePath(root), 'utf8'))

/** Mirrors the service's canonical serialization so hashes are checked independently. */
function stableStringify(value) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return 'null'
    return JSON.stringify(value) ?? 'null'
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item === undefined ? null : item)).join(',')}]`
  }
  const entries = Object.entries(value)
    .filter(([, entryValue]) => entryValue !== undefined)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${stableStringify(entryValue)}`).join(',')}}`
}

function expectedDocHash(doc) {
  const { hash: _hash, ...body } = doc
  return createHash('sha256').update(stableStringify(body), 'utf8').digest('hex')
}

test('starter catalogue: 16 unique, generic, editable documents cover all four overview categories', () => {
  assert.equal(STARTER_MEMORIES.length, STARTER_COUNT)
  assert.equal(new Set(STARTER_MEMORIES.map((doc) => doc.title)).size, STARTER_COUNT, 'titles are unique')
  assert.equal(new Set(STARTER_MEMORIES.map((doc) => doc.body)).size, STARTER_COUNT, 'bodies are unique')

  const counts = { profile: 0, preference: 0, business: 0, experience: 0, uncategorized: 0 }
  for (const doc of STARTER_MEMORIES) {
    assert.ok(BRAIN_BUILTIN_TEMPLATE_KEYS.includes(doc.templateKey), `${doc.title}: existing template ${doc.templateKey}`)
    assert.ok(BRAIN_BUILTIN_TEMPLATE_KEYS.includes(doc.type), `${doc.title}: existing type ${doc.type}`)
    assert.equal(doc.type, doc.templateKey)
    assert.equal(doc.scope, 'personal')
    assert.equal(doc.authority, 'imported')
    assert.equal(doc.attribution, 'other')
    assert.equal(doc.confidence, 'medium')
    assert.equal(doc.privacy, 'internal')
    assert.deepEqual(doc.tags, [...STARTER_MEMORY_TAGS])
    assert.deepEqual(doc.sources, [{ kind: 'import', text: STARTER_MEMORY_SOURCE_TEXT }])

    assert.ok(typeof doc.title === 'string' && doc.title.trim().length > 0 && doc.title.length <= 200)
    assert.ok(typeof doc.body === 'string' && doc.body.trim().length > 0)
    const sentences = doc.body.split('。').map((part) => part.trim()).filter(Boolean)
    assert.ok(sentences.length >= 1 && sentences.length <= 3, `${doc.title}: 1–3 sentences`)
    assert.doesNotMatch(doc.title, /[\r\n]/, `${doc.title}: single-line title`)

    // No credentials, contact details, URLs or local filesystem paths.
    const text = `${doc.title}\n${doc.body}`
    assert.doesNotMatch(
      text,
      /(?:[A-Za-z]:[\\/]|\/Users\/|\/home\/|https?:\/\/|(?:api[_-]?key|password|passwd|secret|token)\s*[:=]|1[3-9]\d{9}|[\w.+-]+@[\w-]+\.[A-Za-z]{2,})/i,
      `${doc.title}: no credentials, contacts, URLs or local paths`,
    )
    assert.equal(/[A-Za-z]:\\/.test(text), false)

    counts[memoryCategoryOf(doc)] += 1
  }
  assert.deepEqual(counts, {
    profile: 3,
    preference: 7,
    business: 3,
    experience: 3,
    uncategorized: 0,
  })
})

test('blank vault: starter memories become real active MyBrain documents with valid hashes and projections', async (t) => {
  const root = makeRoot(t)
  const svc = openBrain(root, STARTER_MEMORIES)
  const snapshot = BrainSnapshotSchema.parse(await svc.snapshot())

  assert.equal(snapshot.documents.length, STARTER_COUNT)
  assert.equal(snapshot.documents.length, STARTER_MEMORIES.length)
  assert.equal(snapshot.revision, STARTER_COUNT)
  assert.deepEqual(
    snapshot.documents.map((doc) => doc.title).sort(),
    STARTER_MEMORIES.map((doc) => doc.title).sort(),
  )

  const counts = { profile: 0, preference: 0, business: 0, experience: 0, uncategorized: 0 }
  for (const doc of snapshot.documents) {
    assert.equal(BrainDocumentSchema.safeParse(doc).success, true, `${doc.title}: valid BrainDocument`)
    assert.equal(doc.hash, expectedDocHash(doc), `${doc.title}: hash matches canonical content`)
    assert.match(doc.hash, /^[0-9a-f]{64}$/)
    assert.equal(doc.status, 'active')
    assert.equal(doc.revision, 1)
    assert.equal(doc.previousRevision, null)
    assert.equal(doc.restoredFrom, null)
    assert.equal(doc.authority, 'imported')
    assert.equal(doc.attribution, 'other')
    assert.equal(doc.confidence, 'medium')
    assert.equal(doc.scope, 'personal')
    assert.equal(doc.privacy, 'internal')
    assert.equal(doc.projectId, null)
    assert.equal(doc.validTo, null)
    assert.deepEqual(doc.tags, [...STARTER_MEMORY_TAGS])
    assert.ok(doc.sources.some((source) => source.kind === 'import' && source.text === STARTER_MEMORY_SOURCE_TEXT))
    counts[memoryCategoryOf(doc)] += 1

    // Real human-readable projection, same as any document created through the API.
    const projection = join(memoryDir(root), `${doc.id}.md`)
    assert.equal(existsSync(projection), true, `${doc.title}: .md projection exists`)
    const markdown = readFileSync(projection, 'utf8')
    assert.ok(markdown.includes(JSON.stringify(doc.title)), 'projection front matter carries the title')
    assert.ok(markdown.includes(doc.body), 'projection body carries the full text')
  }
  assert.deepEqual(counts, { profile: 3, preference: 7, business: 3, experience: 3, uncategorized: 0 })

  const state = readState(root)
  assert.equal(state.snapshotRevision, STARTER_COUNT)
  assert.equal(Object.keys(state.documents).length, STARTER_COUNT)
  assert.equal(Object.keys(state.revisions).length, STARTER_COUNT)
  for (const versions of Object.values(state.revisions)) {
    assert.equal(versions.length, 1)
    assert.equal(versions[0].revision, 1)
    assert.equal(versions[0].previousRevision, null)
  }
  assert.equal(state.activities.length, STARTER_COUNT)
  assert.deepEqual([...new Set(state.activities.map((item) => item.kind))], ['document.created'])
  assert.equal(state.deleteTickets.length, 0)
  assert.deepEqual(state.tombstones, {})
  assert.deepEqual(state.consumedTickets, {})
  assert.equal(readdirSync(memoryDir(root)).filter((name) => name.endsWith('.md')).length, STARTER_COUNT)

  const status = BrainStatusSchema.parse(await svc.status())
  assert.equal(status.counts.documents, STARTER_COUNT)
  assert.equal(status.counts.activeDocuments, STARTER_COUNT)
  assert.equal(status.counts.archivedDocuments, 0)
  assert.equal(status.counts.revisions, STARTER_COUNT)
  assert.equal(status.counts.activities, STARTER_COUNT)

  const activity = await svc.activity({ limit: 50 })
  assert.equal(activity.items.length, STARTER_COUNT)
  assert.ok(activity.items.every((item) => item.kind === 'document.created'))
})

test('editing a starter memory persists across reopen and never duplicates the seeds', async (t) => {
  const root = makeRoot(t)
  const first = openBrain(root, STARTER_MEMORIES)
  const before = await first.snapshot()
  const target = before.documents.find((doc) => doc.title === '回答先给结论，再展开说明')
  assert.ok(target)
  assert.equal(target.templateKey, 'preference')

  const saved = BrainSaveResultSchema.parse(
    await first.saveDocument({
      id: target.id,
      expectedRevision: target.revision,
      expectedHash: target.hash,
      title: '我的回答结构：先结论后展开',
      body: '先给出结论或建议，再解释原因。最后列出可以直接执行的下一步。',
    }),
  )
  assert.equal(saved.created, false)
  assert.equal(saved.changed, true)
  assert.equal(saved.document.id, target.id)
  assert.equal(saved.document.revision, 2)
  assert.equal(saved.document.previousRevision, 1)
  assert.equal(saved.document.title, '我的回答结构：先结论后展开')
  assert.equal(saved.document.body, '先给出结论或建议，再解释原因。最后列出可以直接执行的下一步。')
  assert.equal(saved.document.hash, expectedDocHash(saved.document))
  assert.notEqual(saved.document.hash, target.hash)
  assert.deepEqual(saved.document.tags, [...STARTER_MEMORY_TAGS])
  assert.deepEqual(saved.document.sources, target.sources)

  const history = BrainHistorySchema.parse(await first.history(target.id))
  assert.equal(history.revisions.length, 2)
  assert.equal(history.revisions[0].document.title, '回答先给结论，再展开说明')
  assert.equal(history.revisions[1].document.title, '我的回答结构：先结论后展开')
  assert.equal(history.revisions[1].document.revision, 2)

  const reopened = openBrain(root, STARTER_MEMORIES)
  const after = BrainSnapshotSchema.parse(await reopened.snapshot())
  assert.equal(after.documents.length, STARTER_COUNT, 'reopen does not append another seed batch')
  assert.equal(after.revision, before.revision + 1, 'reopen adds no snapshot revisions')
  const kept = after.documents.find((doc) => doc.id === target.id)
  assert.ok(kept)
  assert.equal(kept.revision, 2)
  assert.equal(kept.title, '我的回答结构：先结论后展开')
  assert.equal(kept.body, '先给出结论或建议，再解释原因。最后列出可以直接执行的下一步。')
  assert.equal(kept.hash, saved.document.hash)
  assert.equal(after.documents.filter((doc) => doc.title === '回答先给结论，再展开说明').length, 0)
  assert.equal(after.documents.filter((doc) => doc.title.startsWith('我的回答结构')).length, 1)

  const state = readState(root)
  assert.equal(state.activities.length, STARTER_COUNT + 1)
  assert.equal(state.activities.filter((item) => item.kind === 'document.updated').length, 1)
  assert.equal(Object.keys(state.documents).length, STARTER_COUNT)
  assert.ok(readFileSync(join(memoryDir(root), `${target.id}.md`), 'utf8').includes('我的回答结构：先结论后展开'))

  // A third open is still idempotent.
  const reopenedAgain = openBrain(root, STARTER_MEMORIES)
  const finalSnapshot = await reopenedAgain.snapshot()
  assert.equal(finalSnapshot.documents.length, STARTER_COUNT)
  assert.equal(finalSnapshot.revision, after.revision)
  assert.equal(finalSnapshot.activities.length, STARTER_COUNT + 1)
})

test('archive and permanent delete survive reopen: no re-seed, no resurrection, no duplicate activity', async (t) => {
  const root = makeRoot(t)
  const svc = openBrain(root, STARTER_MEMORIES)
  const initial = await svc.snapshot()
  assert.equal(initial.documents.length, STARTER_COUNT)
  const [archivedTarget, deletedTarget] = initial.documents
  assert.ok(archivedTarget && deletedTarget && archivedTarget.id !== deletedTarget.id)

  const archived = await svc.archive({
    id: archivedTarget.id,
    expectedRevision: archivedTarget.revision,
    archived: true,
  })
  assert.equal(archived.document.status, 'archived')
  assert.equal(archived.document.revision, 2)

  const reopenedAfterArchive = openBrain(root, STARTER_MEMORIES)
  const afterArchive = BrainSnapshotSchema.parse(await reopenedAfterArchive.snapshot())
  assert.equal(afterArchive.documents.length, STARTER_COUNT)
  assert.equal(afterArchive.documents.filter((doc) => doc.status === 'active').length, STARTER_COUNT - 1)
  const stillArchived = afterArchive.documents.find((doc) => doc.id === archivedTarget.id)
  assert.equal(stillArchived?.status, 'archived')
  assert.equal(stillArchived?.revision, 2)
  assert.equal(afterArchive.revision, initial.revision + 1, 'archive adds one revision; reopen adds none')
  assert.equal(afterArchive.activities.length, STARTER_COUNT + 1)

  const preview = await reopenedAfterArchive.deletePreview({
    id: deletedTarget.id,
    expectedRevision: deletedTarget.revision,
    expectedHash: deletedTarget.hash,
  })
  const deleted = BrainDeleteConfirmResultSchema.parse(
    await reopenedAfterArchive.deleteConfirm({
      id: deletedTarget.id,
      ticket: preview.ticket,
      requestId: randomUUID(),
    }),
  )
  assert.equal(deleted.deleted, true)
  assert.equal(deleted.documentId, deletedTarget.id)

  const reopenedAfterDelete = openBrain(root, STARTER_MEMORIES)
  const afterDelete = BrainSnapshotSchema.parse(await reopenedAfterDelete.snapshot())
  assert.equal(afterDelete.documents.length, STARTER_COUNT - 1, 'deleted starter memory stays deleted')
  assert.equal(afterDelete.documents.some((doc) => doc.id === deletedTarget.id), false)
  assert.equal(afterDelete.documents.filter((doc) => doc.status === 'active').length, STARTER_COUNT - 2)
  assert.equal(afterDelete.documents.find((doc) => doc.id === archivedTarget.id)?.status, 'archived')
  assert.equal(afterDelete.revision, initial.revision + 2, 'delete confirms once; reopen adds none')
  assert.equal(afterDelete.activities.length, STARTER_COUNT + 2)
  assert.equal(afterDelete.activities.filter((item) => item.kind === 'document.created').length, STARTER_COUNT)
  assert.equal(afterDelete.activities.filter((item) => item.kind === 'document.deleted').length, 1)
  assert.equal(existsSync(join(memoryDir(root), `${deletedTarget.id}.md`)), false)
  assert.equal(existsSync(tombstonePath(root, deletedTarget.id)), true)
  assert.ok(readState(root).tombstones[deletedTarget.id])
  assert.equal(readState(root).activities.length, STARTER_COUNT + 2)

  // Reopening a second time remains stable.
  const reopenedAgain = openBrain(root, STARTER_MEMORIES)
  const stable = await reopenedAgain.snapshot()
  assert.equal(stable.documents.length, STARTER_COUNT - 1)
  assert.equal(stable.revision, afterDelete.revision)
  assert.equal(stable.activities.length, afterDelete.activities.length)
})

test('existing non-empty vault is never seeded with starter memories', async (t) => {
  const root = makeRoot(t)
  const existing = openBrain(root)
  const created = await existing.saveDocument({
    title: '我已有的正式记忆',
    body: '这条记忆在启用初始记忆之前就已存在。',
    type: 'preference',
    scope: 'personal',
    privacy: 'internal',
  })
  assert.equal(created.created, true)

  const reopened = openBrain(root, STARTER_MEMORIES)
  const snapshot = BrainSnapshotSchema.parse(await reopened.snapshot())
  assert.equal(snapshot.documents.length, 1)
  assert.equal(snapshot.documents[0].id, created.document.id)
  assert.equal(snapshot.documents[0].title, '我已有的正式记忆')
  assert.equal(snapshot.revision, 1)
  assert.equal(snapshot.activities.length, 1)
  assert.equal(snapshot.activities.some((item) => item.summary.includes('初始记忆')), false)
  assert.equal(readState(root).activities.length, 1)
})

test('default createBrainService keeps the historical empty-vault behavior', async (t) => {
  const root = makeRoot(t)
  const plain = openBrain(root)
  const snapshot = BrainSnapshotSchema.parse(await plain.snapshot())
  assert.equal(snapshot.documents.length, 0)
  assert.equal(snapshot.revision, 0)
  assert.equal(snapshot.activities.length, 0)
  const status = BrainStatusSchema.parse(await plain.status())
  assert.equal(status.counts.documents, 0)
  assert.equal(status.counts.activities, 0)
  assert.equal(existsSync(statePath(root)), true, 'the service still creates its blank state on first open')
  assert.deepEqual(
    readdirSync(memoryDir(root)).filter((name) => name.endsWith('.md')),
    [],
  )

  const emptyList = BrainSnapshotSchema.parse(
    await openBrain(root, []).snapshot(),
  )
  assert.equal(emptyList.documents.length, 0, 'an explicit empty starter list also seeds nothing')
})

test('an already initialized but completely blank vault is seeded on the first starter-enabled open', async (t) => {
  const root = makeRoot(t)
  const first = openBrain(root)
  const blank = await first.snapshot()
  assert.equal(blank.documents.length, 0)
  assert.equal(existsSync(statePath(root)), true)
  assert.deepEqual(readState(root).documents, {})
  assert.deepEqual(readState(root).activities, [])

  const seeded = openBrain(root, STARTER_MEMORIES)
  const snapshot = BrainSnapshotSchema.parse(await seeded.snapshot())
  assert.equal(snapshot.documents.length, STARTER_COUNT)
  assert.equal(snapshot.revision, STARTER_COUNT)
  assert.equal(snapshot.activities.length, STARTER_COUNT)
  assert.ok(snapshot.documents.every((doc) => doc.status === 'active'))
  assert.equal(readState(root).snapshotRevision, STARTER_COUNT)

  const reopened = openBrain(root, STARTER_MEMORIES)
  const again = await reopened.snapshot()
  assert.equal(again.documents.length, STARTER_COUNT)
  assert.equal(again.revision, STARTER_COUNT)
  assert.equal(again.activities.length, STARTER_COUNT)
  assert.equal(existsSync(join(root, 'MyBrain', 'memory', `${again.documents[0].id}.md`)), true)
})

test('a vault emptied by permanent deletion is not re-seeded because tombstones/activities remain', async (t) => {
  const root = makeRoot(t)
  const plain = openBrain(root)
  const created = await plain.saveDocument({
    title: '准备永久删除的唯一文档',
    body: '删除后状态里只应留下墓碑与活动，不应重新出现初始记忆。',
  })
  const preview = await plain.deletePreview({
    id: created.document.id,
    expectedRevision: created.document.revision,
    expectedHash: created.document.hash,
  })
  await plain.deleteConfirm({ id: created.document.id, ticket: preview.ticket })
  const emptied = await plain.snapshot()
  assert.equal(emptied.documents.length, 0)
  assert.equal(emptied.revision, 2)

  const state = readState(root)
  assert.equal(Object.keys(state.documents).length, 0)
  assert.ok(state.tombstones[created.document.id])
  assert.ok(state.activities.length > 0)

  const reopened = openBrain(root, STARTER_MEMORIES)
  const snapshot = BrainSnapshotSchema.parse(await reopened.snapshot())
  assert.equal(snapshot.documents.length, 0, 'tombstoned/used vault never receives starter seeds')
  assert.equal(snapshot.revision, 2)
  assert.equal(snapshot.activities.length, 2)
  assert.equal(existsSync(tombstonePath(root, created.document.id)), true)
  assert.deepEqual(
    readdirSync(memoryDir(root)).filter((name) => name.endsWith('.md')),
    [],
  )
})

test('runtime factory only hands starter documents to writable runtimes', async (t) => {
  const writableRoot = makeRoot(t)
  const readOnlyRoot = makeRoot(t)
  const make = (allowWrites) =>
    createRuntimeFactory({
      allowWrites,
      env: { NO996_SPACE_ID: 'starter-test' },
      knowledgeProvider: null,
    })

  const writable = make(undefined)({ configured: true, root: writableRoot })
  try {
    assert.ok(writable.brain)
    const snapshot = await writable.brain.snapshot()
    assert.equal(snapshot.documents.length, STARTER_COUNT)
    assert.ok(snapshot.documents.every((doc) => doc.status === 'active'))
    assert.deepEqual(
      snapshot.documents.map((doc) => doc.title).sort(),
      STARTER_MEMORIES.map((doc) => doc.title).sort(),
    )
    assert.ok(existsSync(statePath(writableRoot)))
  } finally {
    closeRuntime(writable)
  }

  const readOnly = make(false)({ configured: true, root: readOnlyRoot })
  try {
    assert.ok(readOnly.brain)
    assert.equal(readOnly.auto, null)
    const snapshot = await readOnly.brain.snapshot()
    assert.equal(snapshot.documents.length, 0, 'allowWrites: false must not seed')
    assert.equal(snapshot.activities.length, 0)
    assert.deepEqual(
      readdirSync(memoryDir(readOnlyRoot)).filter((name) => name.endsWith('.md')),
      [],
    )
  } finally {
    closeRuntime(readOnly)
  }
})
