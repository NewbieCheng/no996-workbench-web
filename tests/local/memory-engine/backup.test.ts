import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createBrainService } from '../../../server/brain/index.ts'
import { createMemoryEngine } from '../../../server/memory-engine/index.ts'
import {
  createBackup,
  MEMORY_BACKUP_SCHEMA,
  previewRestore,
  restoreBackup,
  verifyBackup,
} from '../../../server/memory-engine/backup.ts'

async function temp(t: { after: (fn: () => unknown) => void }, label = 'root') {
  const dir = await mkdtemp(join(tmpdir(), `no996-backup-${label}-`))
  t.after(async () => { await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 }) })
  return dir
}

test('offline backup captures library and engine state with checksums and restores with automatic rollback snapshot', async (t) => {
  const root = await temp(t)
  const backups = await temp(t, 'backups')
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const engine = createMemoryEngine({ rootDir: root, brain })
  t.after(() => engine.close())
  const doc = (await brain.saveDocument({ title: '林姐朋友圈偏好', body: '不要每篇都用家人们开头', type: 'rule', scope: 'workspace', privacy: 'internal', tags: ['writing'] })).document
  await engine.saveSettings({ autoRecall: true, autoCapture: true, expectedRevision: 0 })
  const conversationId = randomUUID()
  await engine.setBinding({ conversationId, scope: { projectId: null, personaId: 'persona_lin', productId: null, channel: 'moments' } })
  const backupDir = join(backups, 'snapshot-1')
  const manifest = await createBackup(root, backupDir)
  assert.equal(manifest.schema, MEMORY_BACKUP_SCHEMA)
  assert.equal(manifest.summary.library.documents, 1)
  assert.equal(manifest.summary.library.activeDocuments, 1)
  assert.equal(manifest.summary.engine.present, true)
  assert.equal(manifest.summary.engine.settingsRevision, 1)
  assert.equal(manifest.summary.engine.bindings, 1)
  assert.ok(manifest.files.some((f) => f.path === 'MyBrain/.brain/state.json'))
  assert.ok(manifest.files.some((f) => f.path === 'workbench/memory-engine/state.json'))
  assert.ok(!manifest.files.some((f) => f.path.includes('plugin-status') || f.path.includes('memories')))
  const rawManifest = await readFile(join(backupDir, 'manifest.json'), 'utf8')
  assert.equal(rawManifest.includes(root), false, 'manifest never stores absolute source paths')
  assert.equal((await verifyBackup(backupDir)).ok, true)

  // Diverge the live library and engine state after the backup.
  await brain.saveDocument({ title: '备份后新增', body: '不应出现在恢复结果', type: 'rule', scope: 'workspace', privacy: 'internal', tags: ['after'] })
  await engine.saveSettings({ autoRecall: false, expectedRevision: 1 })
  const preview = await previewRestore(backupDir, root)
  assert.equal(preview.ok, true)
  assert.ok(preview.conflicts.includes('TARGET_LIBRARY_NEWER'))
  assert.equal(preview.canRestore, false, 'a newer target library requires explicit force')
  assert.equal((await previewRestore(backupDir, root, { force: true })).canRestore, true)
  assert.equal(preview.backup?.library.documents, 1)
  assert.equal(preview.current?.library.documents, 2)
  await assert.rejects(() => restoreBackup(backupDir, root, { confirm: false }), /RESTORE_CONFIRMATION_REQUIRED/)
  const result = await restoreBackup(backupDir, root, { confirm: true, force: true })
  assert.equal(result.ok, true)
  assert.ok(result.safetyBackupDir && existsSync(result.safetyBackupDir))
  assert.equal((await verifyBackup(result.safetyBackupDir!)).ok, true, 'pre-restore safety snapshot is restorable')
  // Running service instances are intentionally not consulted; reopen from disk like a fresh app start.
  engine.close()
  const reopenedBrain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  const reopenedEngine = createMemoryEngine({ rootDir: root, brain: reopenedBrain })
  t.after(() => reopenedEngine.close())
  const snap = await reopenedBrain.snapshot()
  assert.deepEqual(snap.documents.map((d) => d.id), [doc.id])
  assert.equal(snap.documents[0]?.title, '林姐朋友圈偏好')
  const settings = await reopenedEngine.getSettings()
  assert.equal(settings.autoRecall, true)
  assert.equal(settings.revision, 1)
  const binding = await reopenedEngine.getBinding(conversationId)
  assert.equal(binding.scope.personaId, 'persona_lin')
  assert.equal(binding.scope.channel, 'moments')
})

test('a backup can be restored into a brand-new data root (move) without touching DSH profiles', async (t) => {
  const source = await temp(t, 'source')
  const target = await temp(t, 'target')
  const backups = await temp(t, 'backups')
  const brain = createBrainService({ rootDir: source, principalId: 'local-owner' })
  const created = (await brain.saveDocument({ title: '可搬家的记忆', body: '新目录恢复同版正文', type: 'rule', scope: 'workspace', privacy: 'internal' })).document
  const backupDir = join(backups, 'move-me')
  await createBackup(source, backupDir)
  const preview = await previewRestore(backupDir, target)
  assert.equal(preview.ok, true)
  assert.equal(preview.current?.library.documents, 0)
  const restored = await restoreBackup(backupDir, target, { confirm: true })
  assert.equal(restored.safetyBackupDir, null)
  assert.equal(restored.restoredFiles, 2)
  const targetBrain = createBrainService({ rootDir: target, principalId: 'local-owner' })
  const snap = await targetBrain.snapshot()
  assert.deepEqual(snap.documents.map((d) => d.id), [created.id])
  assert.equal(snap.documents[0]?.body, '新目录恢复同版正文')
})

test('tampered or path-traversal backups are rejected and newer target data requires explicit force', async (t) => {
  const root = await temp(t, 'root')
  const backups = await temp(t, 'backups')
  const brain = createBrainService({ rootDir: root, principalId: 'local-owner' })
  await brain.saveDocument({ title: 'V1', body: '备份时版本', type: 'rule', scope: 'workspace', privacy: 'internal' })
  const backupDir = join(backups, 'snap')
  await createBackup(root, backupDir)
  await brain.saveDocument({ title: 'V2', body: '目标较新', type: 'rule', scope: 'workspace', privacy: 'internal' })
  const newer = await previewRestore(backupDir, root)
  assert.ok(newer.conflicts.includes('TARGET_LIBRARY_NEWER'))
  assert.equal(newer.canRestore, false)
  await assert.rejects(() => restoreBackup(backupDir, root, { confirm: true }), /RESTORE_PREVIEW_FAILED:TARGET_LIBRARY_NEWER/)
  const forced = await previewRestore(backupDir, root, { force: true })
  assert.equal(forced.canRestore, true)

  // Tampering with a backed-up file is detected before any write.
  const stateFile = join(backupDir, 'MyBrain', '.brain', 'state.json')
  const original = await readFile(stateFile, 'utf8')
  await writeFile(stateFile, `${original} `)
  const tampered = await verifyBackup(backupDir)
  assert.equal(tampered.ok, false)
  assert.ok(tampered.errors.some((e) => e.startsWith('SIZE_MISMATCH:MyBrain/.brain/state.json') || e.startsWith('HASH_MISMATCH:MyBrain/.brain/state.json')))
  assert.equal((await previewRestore(backupDir, join(backups, 'fresh-target'))).canRestore, false)

  // Manifest path traversal is rejected without reading outside the backup.
  const manifestPath = join(backupDir, 'manifest.json')
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  manifest.files.push({ path: '../outside.txt', size: 1, sha256: '0'.repeat(64) })
  await writeFile(manifestPath, JSON.stringify(manifest))
  const traversal = await verifyBackup(backupDir)
  assert.equal(traversal.ok, false)
  assert.ok(traversal.errors.some((e) => e.startsWith('PATH_INVALID:')))
})
