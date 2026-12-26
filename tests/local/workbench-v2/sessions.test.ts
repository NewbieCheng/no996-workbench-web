import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import {
  SESSION_USES,
  commitActiveBinding,
  registerSessionUse,
  resolveSessionLocation,
  resolveSessionUse,
  sessionBindingKey,
  type SessionUse,
} from '../../../server/workbench-v2/sessions.ts'

const NOW = '2026-12-25T15:00:00.000Z'
const SPACE = 'space-a'

type Cleanup = { after(fn: () => void): void }

function setup(t: Cleanup, spaceId = SPACE): { root: string; catalog: WorkbenchCatalog } {
  const rawRoot = mkdtempSync(join(tmpdir(), 'no996-sessions-'))
  const root = realpathSync.native(rawRoot)
  const catalog = openCatalog({ businessRoot: join(root, 'spaces', spaceId, 'workbench'), spaceId, now: () => new Date(NOW) })
  t.after(() => { catalog.close(); rmSync(rawRoot, { recursive: true, force: true }) })
  return { root, catalog }
}

function insertProject(catalog: WorkbenchCatalog, input: {
  projectId: string; spaceId?: string; directoryRef?: string | null; directoryReal?: string | null
  inboxRef?: string | null; nativeWorkspaceId?: string | null; metadata?: string; bindingVersion?: number; status?: string
}): void {
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real, inbox_ref,
       native_workspace_id, knowledge_ref, external_refs_json, binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.projectId, input.spaceId ?? SPACE, input.projectId, input.projectId, input.directoryRef ?? null,
    input.directoryReal ?? null, input.inboxRef ?? null, input.nativeWorkspaceId ?? null, null, input.metadata ?? '[]',
    input.bindingVersion ?? 1, input.status ?? 'active', 'test', NOW, NOW,
  )
}

function insertGrant(catalog: WorkbenchCatalog, input: {
  grantId: string; projectId: string; kind?: 'main' | 'additional' | 'readonly'; pathRef: string; pathReal: string
  inboxRef?: string | null; status?: 'active' | 'revoked' | 'stale'; grantVersion?: number
}): void {
  catalog.run(
    `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref,
       grant_version, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.grantId, SPACE, input.projectId, input.kind ?? 'main', input.pathRef, input.pathReal,
    input.inboxRef ?? null, input.grantVersion ?? 1, input.status ?? 'active', NOW, NOW,
  )
}

function countRows(catalog: WorkbenchCatalog, table: string): number {
  return catalog.get<{ count: number }>(`SELECT COUNT(*) AS count FROM ${table}`)?.count ?? 0
}

function activeBinding(catalog: WorkbenchCatalog, key: string): { session_id: string; binding_version: number } | undefined {
  return catalog.get('SELECT session_id, binding_version FROM active_bindings WHERE space_id = ? AND binding_key = ?', SPACE, key)
}

async function registerVerified(catalog: WorkbenchCatalog, input: {
  sessionId: string; use: SessionUse; projectId?: string; pageId?: string; documentId?: string
}): Promise<void> {
  const registered = registerSessionUse(catalog, {
    spaceId: SPACE, sessionId: input.sessionId, use: input.use, source: 'test',
    projectId: input.projectId, pageId: input.pageId, documentId: input.documentId,
  })
  assert.equal(registered.ok, true, `register ${input.sessionId}`)
  const verified = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: input.sessionId, verifyNativeTarget: () => 'available' })
  assert.equal(verified.allowed, true, `verify ${input.sessionId}`)
}

test('registerSessionUse validates space/project, stores only refs, is idempotent and versions changes', async (t) => {
  const { root, catalog } = setup(t)
  const main = join(root, 'alpha')
  mkdirSync(main, { recursive: true })
  insertProject(catalog, { projectId: 'prj-a', directoryRef: 'dir-a', directoryReal: main })
  insertProject(catalog, { projectId: 'prj-other', spaceId: 'space-b', directoryRef: 'dir-b', directoryReal: main })
  insertGrant(catalog, { grantId: 'g-main', projectId: 'prj-a', pathRef: 'dir-a', pathReal: main })

  const base = { spaceId: SPACE, sessionId: 'ses-1', use: 'space-lead' as const, source: 'team' }
  const first = registerSessionUse(catalog, base)
  assert.equal(first.ok, true)
  if (!first.ok) return
  assert.equal(first.created, true)
  assert.equal(first.changed, true)
  assert.equal(first.idempotent, false)
  assert.equal(first.session.bindingVersion, 1)
  assert.equal(first.session.verification, 'pending')
  assert.equal(first.session.status, 'active')

  const again = registerSessionUse(catalog, base)
  assert.equal(again.ok, true)
  if (again.ok) {
    assert.equal(again.created, false)
    assert.equal(again.changed, false)
    assert.equal(again.idempotent, true)
    assert.equal(again.session.bindingVersion, 1)
  }

  const verified = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 'ses-1', verifyNativeTarget: () => 'available' })
  assert.equal(verified.allowed, true)
  assert.equal(verified.session?.verification, 'verified')
  const changed = registerSessionUse(catalog, { ...base, source: 'team-reconnect' })
  assert.equal(changed.ok, true)
  if (changed.ok) {
    assert.equal(changed.changed, true)
    assert.equal(changed.created, false)
    assert.equal(changed.session.bindingVersion, 2)
    assert.equal(changed.session.verification, 'pending', 'a changed binding must be verified again')
    assert.equal(changed.session.source, 'team-reconnect')
  }

  const full = registerSessionUse(catalog, {
    spaceId: SPACE, sessionId: 'ses-full', use: 'member', source: 'team', projectId: 'prj-a',
    pageId: 'page-1', documentId: 'doc-1', workspaceId: 'ws-1', parentSessionId: 'ses-1', rootSessionId: 'ses-1',
    nativeTaskId: 'task-1', nativeTurnId: 'turn-1', messages: ['secret chat body'],
  } as Parameters<typeof registerSessionUse>[1])
  assert.equal(full.ok, true)
  if (full.ok) {
    assert.equal(full.session.use, 'member')
    assert.equal(full.session.parentSessionId, 'ses-1')
    assert.equal(full.session.rootSessionId, 'ses-1')
    assert.equal(full.session.nativeTaskId, 'task-1')
    assert.equal(full.session.nativeTurnId, 'turn-1')
    assert.equal(full.session.workspaceId, 'ws-1')
    assert.equal(JSON.stringify(full.session).includes('secret chat body'), false)
    assert.equal('messages' in full.session, false)
  }
  const stored = catalog.get<Record<string, unknown>>('SELECT * FROM sessions WHERE space_id = ? AND session_id = ?', SPACE, 'ses-full')
  assert.equal('messages' in (stored ?? {}), false)

  const badCwd = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ses-cwd-bad', use: 'page-run', source: 'studio', projectId: 'prj-a', pageId: 'p', cwdRef: 'C:/unapproved/path' })
  assert.equal(badCwd.ok, false)
  if (!badCwd.ok) assert.equal(badCwd.code, 'CWD_REF_NOT_APPROVED')
  const goodCwd = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ses-cwd', use: 'page-run', source: 'studio', projectId: 'prj-a', pageId: 'p', cwdRef: 'dir-a' })
  assert.equal(goodCwd.ok, true)
  if (goodCwd.ok) assert.equal(goodCwd.session.cwdRef, 'dir-a')
  const both = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ses-both', use: 'page-run', source: 'studio', projectId: 'prj-a', pageId: 'p', workspaceId: 'ws-1', cwdRef: 'dir-a' })
  assert.equal(both.ok, false)
  if (!both.ok) assert.equal(both.code, 'WORKSPACE_CWD_CONFLICT')

  const badSpace = registerSessionUse(catalog, { spaceId: 'space-b', sessionId: 'x', use: 'ordinary', source: 'manual' })
  assert.equal(badSpace.ok, false)
  if (!badSpace.ok) assert.equal(badSpace.code, 'SPACE_MISMATCH')
  const missingProject = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'x', use: 'ordinary', source: 'manual', projectId: 'missing' })
  assert.equal(missingProject.ok, false)
  if (!missingProject.ok) assert.equal(missingProject.code, 'PROJECT_NOT_FOUND')
  const otherProject = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'x', use: 'ordinary', source: 'manual', projectId: 'prj-other' })
  assert.equal(otherProject.ok, false)
  if (!otherProject.ok) assert.equal(otherProject.code, 'PROJECT_SPACE_MISMATCH')
  const badUse = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'x', use: 'bogus' as SessionUse, source: 'manual' })
  assert.equal(badUse.ok, false)
  if (!badUse.ok) assert.equal(badUse.code, 'SESSION_USE_INVALID')
  const badSource = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'x', use: 'ordinary', source: '   ' })
  assert.equal(badSource.ok, false)
  if (!badSource.ok) assert.equal(badSource.code, 'SESSION_SOURCE_INVALID')
  const badId = registerSessionUse(catalog, { spaceId: SPACE, sessionId: '', use: 'ordinary', source: 'manual' })
  assert.equal(badId.ok, false)
  if (!badId.ok) assert.equal(badId.code, 'SESSION_ID_INVALID')
})

test('use kinds are distinct; ordinary chats cannot become leads and keys isolate uses/documents', async (t) => {
  const { catalog } = setup(t)
  for (const use of SESSION_USES) {
    const result = registerSessionUse(catalog, { spaceId: SPACE, sessionId: `use-${use}`, use, source: 'test' })
    assert.equal(result.ok, true)
    if (result.ok) assert.equal(result.session.use, use)
  }
  assert.equal(new Set(SESSION_USES.map((use) => sessionBindingKey({ use }))).size, 5)
  assert.equal(sessionBindingKey({ use: 'space-lead', projectId: 'p', pageId: 'x', documentId: 'd' }), sessionBindingKey({ use: 'space-lead' }))
  assert.notEqual(sessionBindingKey({ use: 'page-run', projectId: 'p', pageId: 'x', documentId: 'd1' }), sessionBindingKey({ use: 'page-run', projectId: 'p', pageId: 'x', documentId: 'd2' }))

  const ordinary = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ord', use: 'ordinary', source: 'chat' })
  assert.equal(ordinary.ok, true)
  const promoted = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ord', use: 'space-lead', source: 'chat' })
  assert.equal(promoted.ok, false)
  if (!promoted.ok) assert.equal(promoted.code, 'ORDINARY_CANNOT_BE_LEAD')
  const asProjectLead = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ord', use: 'project-lead', source: 'chat' })
  assert.equal(asProjectLead.ok, false)
  if (!asProjectLead.ok) assert.equal(asProjectLead.code, 'ORDINARY_CANNOT_BE_LEAD')
  const asPageRun = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'ord', use: 'page-run', source: 'chat' })
  assert.equal(asPageRun.ok, false)
  if (!asPageRun.ok) assert.equal(asPageRun.code, 'SESSION_USE_IMMUTABLE')
  const member = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'mem', use: 'member', source: 'team' })
  assert.equal(member.ok, true)
  const memberAsLead = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'mem', use: 'space-lead', source: 'team' })
  assert.equal(memberAsLead.ok, false)
  if (!memberAsLead.ok) assert.equal(memberAsLead.code, 'SESSION_USE_IMMUTABLE')

  const verified = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 'ord', verifyNativeTarget: () => 'available' })
  assert.equal(verified.allowed, true)
  const expectedLead = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 'ord', expectedUse: 'space-lead' })
  assert.equal(expectedLead.allowed, false)
  assert.equal(expectedLead.code, 'ORDINARY_CANNOT_BE_LEAD')
  assert.ok(expectedLead.reasons.includes('ORDINARY_CANNOT_BE_LEAD'))
  const commit = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'ord', use: 'space-lead', bindingVersion: 0 })
  assert.equal(commit.ok, false)
  if (!commit.ok) {
    assert.equal(commit.code, 'ORDINARY_CANNOT_BE_LEAD')
    assert.equal(commit.status, 409)
  }
  assert.equal(countRows(catalog, 'active_bindings'), 0)
})

test('resolveSessionUse normalizes native states, updates verification and never creates a session', async (t) => {
  const { catalog } = setup(t)
  const registered = registerSessionUse(catalog, { spaceId: SPACE, sessionId: 's-state', use: 'ordinary', source: 'chat' })
  assert.equal(registered.ok, true)
  const before = countRows(catalog, 'sessions')
  const cases: Array<[string, string, boolean, string, string[]]> = [
    ['available', 'verified', true, 'SESSION_USABLE', []],
    ['archived', 'archived', false, 'SESSION_ARCHIVED', ['SESSION_ARCHIVED']],
    ['missing', 'missing', false, 'SESSION_MISSING', ['SESSION_MISSING']],
    ['denied', 'denied', false, 'SESSION_DENIED', ['SESSION_DENIED']],
    ['offline', 'offline', false, 'SESSION_OFFLINE', ['SESSION_OFFLINE']],
    ['unknown', 'unknown', false, 'SESSION_UNKNOWN', ['SESSION_UNKNOWN']],
  ]
  for (const [native, verification, allowed, code, reasons] of cases) {
    const result = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 's-state', verifyNativeTarget: () => native as never })
    assert.equal(result.allowed, allowed, native)
    assert.equal(result.verification, verification, native)
    assert.equal(result.code, code, native)
    assert.deepEqual(result.reasons, reasons, native)
    const row = catalog.get<{ verification: string }>('SELECT verification FROM sessions WHERE space_id = ? AND session_id = ?', SPACE, 's-state')
    assert.equal(row?.verification, verification, native)
  }

  let seen: Record<string, unknown> | undefined
  const verified = await resolveSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-state',
    verifyNativeTarget: (session) => { seen = session as unknown as Record<string, unknown>; return { state: 'available' } },
  })
  assert.equal(verified.allowed, true)
  assert.equal(verified.nativeState, 'available')
  assert.equal(seen?.sessionId, 's-state')
  assert.equal(seen?.use, 'ordinary')
  assert.equal('messages' in (seen ?? {}), false)
  assert.equal('content' in (seen ?? {}), false)

  const offline = await resolveSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-state',
    verifyNativeTarget: () => { throw Object.assign(new Error('connection refused'), { code: 'ECONNREFUSED' }) },
  })
  assert.equal(offline.allowed, false)
  assert.equal(offline.verification, 'offline')
  assert.ok(offline.reasons.includes('NATIVE_OFFLINE'))
  assert.ok(offline.reasons.includes('SESSION_OFFLINE'))
  assert.equal(countRows(catalog, 'sessions'), before)

  const timedOut = await resolveSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-state', timeoutMs: 10, verifyNativeTarget: () => new Promise<never>(() => {}),
  })
  assert.equal(timedOut.allowed, false)
  assert.equal(timedOut.verification, 'unknown')
  assert.ok(timedOut.reasons.includes('NATIVE_VERIFY_TIMEOUT'))
  assert.equal(timedOut.verifiedNow, true)

  const invalid = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 's-state', verifyNativeTarget: () => 'bogus' as never })
  assert.equal(invalid.allowed, false)
  assert.equal(invalid.verification, 'unknown')
  assert.ok(invalid.reasons.includes('NATIVE_STATE_INVALID'))
  assert.equal(countRows(catalog, 'sessions'), before, 'failed verification must not create a replacement session')

  const missing = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 'not-registered', verifyNativeTarget: () => 'available' })
  assert.equal(missing.allowed, false)
  assert.equal(missing.code, 'SESSION_NOT_FOUND')
  assert.equal(missing.session, null)
  assert.equal(countRows(catalog, 'sessions'), before)

  await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 's-state', verifyNativeTarget: () => 'available' })
  const stale = await resolveSessionUse(catalog, { spaceId: SPACE, sessionId: 's-state', expectedBindingVersion: 99 })
  assert.equal(stale.allowed, false)
  assert.ok(stale.reasons.includes('SESSION_BINDING_STALE'))
  const wrongSpace = await resolveSessionUse(catalog, { spaceId: 'space-b', sessionId: 's-state' })
  assert.equal(wrongSpace.allowed, false)
  assert.equal(wrongSpace.code, 'SPACE_MISMATCH')
})

test('commitActiveBinding enforces optimistic concurrency and never overwrites another use', async (t) => {
  const { root, catalog } = setup(t)
  const main = join(root, 'alpha')
  mkdirSync(main, { recursive: true })
  insertProject(catalog, { projectId: 'prj-a', directoryRef: 'dir-a', directoryReal: main })
  insertProject(catalog, { projectId: 'prj-b', directoryRef: 'dir-b', directoryReal: main })
  await registerVerified(catalog, { sessionId: 'lead-a', use: 'space-lead' })
  await registerVerified(catalog, { sessionId: 'lead-b', use: 'space-lead' })
  await registerVerified(catalog, { sessionId: 'proj-a', use: 'project-lead', projectId: 'prj-a' })
  await registerVerified(catalog, { sessionId: 'proj-b', use: 'project-lead', projectId: 'prj-b' })
  await registerVerified(catalog, { sessionId: 'run-a', use: 'page-run', projectId: 'prj-a', pageId: 'page-1', documentId: 'doc-1' })

  const first = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'lead-a', use: 'space-lead', bindingVersion: 0 })
  assert.equal(first.ok, true)
  if (first.ok) {
    assert.equal(first.status, 200)
    assert.equal(first.idempotent, false)
    assert.equal(first.binding.bindingVersion, 1)
    assert.equal(first.previousBindingVersion, 0)
    assert.equal(first.binding.bindingKey, sessionBindingKey({ use: 'space-lead' }))
  }
  const projectLead = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'proj-a', use: 'project-lead', projectId: 'prj-a', bindingVersion: 0 })
  assert.equal(projectLead.ok, true)
  const pageRun = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'run-a', use: 'page-run', projectId: 'prj-a', pageId: 'page-1', documentId: 'doc-1', bindingVersion: 0 })
  assert.equal(pageRun.ok, true)
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'space-lead' }))?.session_id, 'lead-a')
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'project-lead', projectId: 'prj-a' }))?.session_id, 'proj-a')
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'page-run', projectId: 'prj-a', pageId: 'page-1', documentId: 'doc-1' }))?.session_id, 'run-a')

  const conflict = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'lead-b', use: 'space-lead', bindingVersion: 0 })
  assert.equal(conflict.ok, false)
  if (!conflict.ok) {
    assert.equal(conflict.code, 'BINDING_VERSION_CONFLICT')
    assert.equal(conflict.status, 409)
    assert.equal(conflict.currentBindingVersion, 1)
    assert.equal(conflict.currentSessionId, 'lead-a')
  }
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'space-lead' }))?.session_id, 'lead-a', 'loser must not overwrite the winner')

  const reloaded = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'lead-b', use: 'space-lead', bindingVersion: 1 })
  assert.equal(reloaded.ok, true)
  if (reloaded.ok) {
    assert.equal(reloaded.idempotent, false)
    assert.equal(reloaded.binding.bindingVersion, 2)
    assert.equal(reloaded.previousSessionId, 'lead-a')
    assert.equal(reloaded.previousBindingVersion, 1)
  }
  const retry = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'lead-b', use: 'space-lead', bindingVersion: 0 })
  assert.equal(retry.ok, true)
  if (retry.ok) {
    assert.equal(retry.idempotent, true)
    assert.equal(retry.binding.bindingVersion, 2)
  }
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'space-lead' }))?.session_id, 'lead-b')
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'project-lead', projectId: 'prj-a' }))?.session_id, 'proj-a')
  assert.equal(activeBinding(catalog, sessionBindingKey({ use: 'page-run', projectId: 'prj-a', pageId: 'page-1', documentId: 'doc-1' }))?.session_id, 'run-a')

  const mismatch = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'proj-a', use: 'project-lead', projectId: 'prj-b', bindingVersion: 0 })
  assert.equal(mismatch.ok, false)
  if (!mismatch.ok) assert.equal(mismatch.code, 'SESSION_TARGET_MISMATCH')
  const wrongUse = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'proj-a', use: 'member', projectId: 'prj-a', bindingVersion: 0 })
  assert.equal(wrongUse.ok, false)
  if (!wrongUse.ok) assert.equal(wrongUse.code, 'SESSION_USE_MISMATCH')
  registerSessionUse(catalog, { spaceId: SPACE, sessionId: 'pending-lead', use: 'space-lead', source: 'test' })
  const unverified = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'pending-lead', use: 'space-lead', bindingVersion: 2 })
  assert.equal(unverified.ok, false)
  if (!unverified.ok) assert.equal(unverified.code, 'SESSION_NOT_VERIFIED')
  const badVersion = commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'lead-a', use: 'space-lead', bindingVersion: -1 })
  assert.equal(badVersion.ok, false)
  if (!badVersion.ok) assert.equal(badVersion.status, 400)
})

test('two catalog connections competing for one slot: exactly one commit succeeds', async (t) => {
  const rawRoot = mkdtempSync(join(tmpdir(), 'no996-sessions-race-'))
  const root = realpathSync.native(rawRoot)
  const businessRoot = join(root, 'spaces', SPACE, 'workbench')
  const a = openCatalog({ businessRoot, spaceId: SPACE, now: () => new Date(NOW) })
  const b = openCatalog({ businessRoot, spaceId: SPACE, now: () => new Date(NOW) })
  t.after(() => { a.close(); b.close(); rmSync(rawRoot, { recursive: true, force: true }) })
  for (const sessionId of ['lead-a', 'lead-b']) {
    registerSessionUse(a, { spaceId: SPACE, sessionId, use: 'space-lead', source: 'test' })
    assert.equal((await resolveSessionUse(a, { spaceId: SPACE, sessionId, verifyNativeTarget: () => 'available' })).allowed, true)
  }
  const first = commitActiveBinding(a, { spaceId: SPACE, sessionId: 'lead-a', use: 'space-lead', bindingVersion: 0 })
  const second = commitActiveBinding(b, { spaceId: SPACE, sessionId: 'lead-b', use: 'space-lead', bindingVersion: 0 })
  assert.equal(first.ok, true)
  assert.equal(second.ok, false)
  if (!second.ok) {
    assert.equal(second.code, 'BINDING_VERSION_CONFLICT')
    assert.equal(second.status, 409)
  }
  const row = b.get<{ session_id: string }>('SELECT session_id FROM active_bindings WHERE space_id = ? AND binding_key = ?', SPACE, sessionBindingKey({ use: 'space-lead' }))
  assert.equal(row?.session_id, 'lead-a')
})

function makeProjectDirs(root: string) {
  const parent = join(root, 'projects')
  const main = join(parent, 'alpha')
  const extra = join(parent, 'alpha-extra')
  const readonly = join(parent, 'alpha-ref')
  const inbox = join(main, '收集箱')
  const gone = join(parent, 'gone')
  const goneExtra = join(parent, 'gone-extra')
  for (const dir of [main, extra, readonly, inbox]) mkdirSync(dir, { recursive: true })
  return { parent, main, extra, readonly, inbox, gone, goneExtra }
}

async function locationFixture(t: Cleanup) {
  const { root, catalog } = setup(t)
  const dirs = makeProjectDirs(root)
  const project = (input: Parameters<typeof insertProject>[1]) => insertProject(catalog, input)
  const grant = (input: Parameters<typeof insertGrant>[1]) => insertGrant(catalog, input)
  project({ projectId: 'prj-ws', directoryRef: 'dir-ws', directoryReal: dirs.main, nativeWorkspaceId: 'ws-alpha', metadata: JSON.stringify({ version: 1, access: 'write', inboxReal: dirs.inbox }) })
  grant({ grantId: 'g-main-ws', projectId: 'prj-ws', pathRef: 'dir-ws', pathReal: dirs.main })
  grant({ grantId: 'g-add-ws', projectId: 'prj-ws', kind: 'additional', pathRef: 'gref-extra', pathReal: dirs.extra })
  grant({ grantId: 'g-ro-ws', projectId: 'prj-ws', kind: 'readonly', pathRef: 'gref-ro', pathReal: dirs.readonly })
  project({ projectId: 'prj-dir', directoryRef: 'dir-dir', directoryReal: dirs.main })
  grant({ grantId: 'g-main-dir', projectId: 'prj-dir', pathRef: 'dir-dir', pathReal: dirs.main })
  project({ projectId: 'prj-revoked', directoryRef: 'dir-rev', directoryReal: dirs.main })
  grant({ grantId: 'g-main-rev', projectId: 'prj-revoked', pathRef: 'dir-rev', pathReal: dirs.main, status: 'revoked' })
  project({ projectId: 'prj-stale', directoryRef: 'dir-stale', directoryReal: dirs.main })
  grant({ grantId: 'g-main-stale', projectId: 'prj-stale', pathRef: 'dir-stale', pathReal: dirs.main, status: 'stale' })
  project({ projectId: 'prj-readonly', directoryRef: 'dir-ro', directoryReal: dirs.readonly })
  grant({ grantId: 'g-ro-only', projectId: 'prj-readonly', kind: 'readonly', pathRef: 'dir-ro', pathReal: dirs.readonly })
  project({ projectId: 'prj-access-read', directoryRef: 'dir-access', directoryReal: dirs.main, metadata: JSON.stringify({ version: 1, access: 'read', inboxReal: null }) })
  grant({ grantId: 'g-main-access', projectId: 'prj-access-read', pathRef: 'dir-access', pathReal: dirs.main })
  project({ projectId: 'prj-no-grant', directoryRef: 'dir-none', directoryReal: dirs.main })
  project({ projectId: 'prj-inbox', directoryRef: 'dir-inbox', directoryReal: dirs.inbox, metadata: JSON.stringify({ version: 1, access: 'write', inboxReal: dirs.inbox }) })
  grant({ grantId: 'g-main-inbox', projectId: 'prj-inbox', pathRef: 'dir-inbox', pathReal: dirs.inbox })
  project({ projectId: 'prj-parent', directoryRef: 'dir-parent', directoryReal: dirs.parent })
  grant({ grantId: 'g-main-parent', projectId: 'prj-parent', pathRef: 'dir-parent', pathReal: dirs.main })
  project({ projectId: 'prj-mismatch', directoryRef: 'dir-mismatch', directoryReal: dirs.extra })
  grant({ grantId: 'g-main-mismatch', projectId: 'prj-mismatch', pathRef: 'dir-mismatch', pathReal: dirs.main })
  project({ projectId: 'prj-gone', directoryRef: 'dir-gone', directoryReal: dirs.gone })
  grant({ grantId: 'g-main-gone', projectId: 'prj-gone', pathRef: 'dir-gone', pathReal: dirs.gone })
  project({ projectId: 'prj-add-bad', directoryRef: 'dir-addbad', directoryReal: dirs.main, nativeWorkspaceId: 'ws-bad' })
  grant({ grantId: 'g-main-addbad', projectId: 'prj-add-bad', pathRef: 'dir-addbad', pathReal: dirs.main })
  grant({ grantId: 'g-add-bad', projectId: 'prj-add-bad', kind: 'additional', pathRef: 'gref-bad', pathReal: dirs.goneExtra })
  project({ projectId: 'prj-inactive', directoryRef: 'dir-inactive', directoryReal: dirs.main, status: 'archived' })
  grant({ grantId: 'g-main-inactive', projectId: 'prj-inactive', pathRef: 'dir-inactive', pathReal: dirs.main })
  project({ projectId: 'prj-ref-mismatch', directoryRef: 'dir-ref-x', directoryReal: dirs.main })
  grant({ grantId: 'g-main-refm', projectId: 'prj-ref-mismatch', pathRef: 'dir-ref-y', pathReal: dirs.main })
  project({ projectId: 'prj-unverified', directoryRef: null, directoryReal: null })
  grant({ grantId: 'g-main-unverified', projectId: 'prj-unverified', pathRef: 'dir-unverified', pathReal: dirs.main })
  project({ projectId: 'prj-binding', directoryRef: 'dir-binding', directoryReal: dirs.main, bindingVersion: 3 })
  grant({ grantId: 'g-main-binding', projectId: 'prj-binding', pathRef: 'dir-binding', pathReal: dirs.main })

  await registerVerified(catalog, { sessionId: 'lead-ws', use: 'project-lead', projectId: 'prj-ws' })
  assert.equal(commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'lead-ws', use: 'project-lead', projectId: 'prj-ws', bindingVersion: 0 }).ok, true)
  await registerVerified(catalog, { sessionId: 'run-dir', use: 'page-run', projectId: 'prj-dir', pageId: 'posters', documentId: 'doc-1' })
  assert.equal(commitActiveBinding(catalog, { spaceId: SPACE, sessionId: 'run-dir', use: 'page-run', projectId: 'prj-dir', pageId: 'posters', documentId: 'doc-1', bindingVersion: 0 }).ok, true)
  return { root, catalog, dirs }
}

test('resolveSessionLocation returns workspaceId or cwdRef exclusively from trusted main grants', async (t) => {
  const { catalog, dirs } = await locationFixture(t)
  const workspace = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws', bindingVersion: 1 })
  assert.equal(workspace.ok, true)
  if (workspace.ok && workspace.kind === 'workspace') {
    assert.equal(workspace.workspaceId, 'ws-alpha')
    assert.equal(workspace.projectId, 'prj-ws')
    assert.equal(workspace.projectBindingVersion, 1)
    assert.equal(workspace.activeBindingVersion, 1)
    assert.equal(workspace.mainGrantId, 'g-main-ws')
    assert.equal('cwdRef' in workspace, false)
    assert.equal('cwdReal' in workspace, false)
    assert.equal('default' in workspace, false)
  } else {
    assert.fail(`expected workspace location, got ${JSON.stringify(workspace)}`)
  }
  const confirmedWorkspace = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws' }, { workspaceMainDir: () => dirs.main })
  assert.equal(confirmedWorkspace.ok, true)
  if (confirmedWorkspace.ok) assert.equal(confirmedWorkspace.kind, 'workspace')
  const movedWorkspace = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws' }, { workspaceMainDir: () => dirs.extra })
  assert.equal(movedWorkspace.ok, false)
  if (!movedWorkspace.ok) assert.equal(movedWorkspace.code, 'WORKSPACE_DIRECTORY_MISMATCH')
  const missingWorkspace = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws' }, { workspaceMainDir: () => null })
  assert.equal(missingWorkspace.ok, false)
  if (!missingWorkspace.ok) assert.equal(missingWorkspace.code, 'WORKSPACE_NOT_FOUND')

  const cwd = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'page-run', projectId: 'prj-dir', pageId: 'posters', documentId: 'doc-1', bindingVersion: 1 })
  assert.equal(cwd.ok, true)
  if (cwd.ok && cwd.kind === 'cwd') {
    assert.equal(cwd.cwdRef, 'dir-dir')
    assert.equal(cwd.cwdReal, realpathSync.native(dirs.main))
    assert.equal(cwd.activeBindingVersion, 1)
    assert.equal(cwd.mainGrantId, 'g-main-dir')
    assert.equal('workspaceId' in cwd, false)
    assert.equal('default' in cwd, false)
  } else {
    assert.fail(`expected cwd location, got ${JSON.stringify(cwd)}`)
  }
  const fresh = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws' })
  assert.equal(fresh.ok, true)
  if (fresh.ok) assert.equal(fresh.kind, 'workspace')
})

test('resolveSessionLocation allows default only for ordinary chats and only when the Host approves it', async (t) => {
  const { catalog } = await locationFixture(t)
  const blocked = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'ordinary' })
  assert.equal(blocked.ok, false)
  if (!blocked.ok) assert.equal(blocked.code, 'DEFAULT_LOCATION_NOT_APPROVED')
  const allowed = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'ordinary' }, { defaultLocationApproved: true })
  assert.equal(allowed.ok, true)
  if (allowed.ok && allowed.kind === 'default') {
    assert.equal(allowed.default, true)
    assert.equal(allowed.use, 'ordinary')
    assert.equal('workspaceId' in allowed, false)
    assert.equal('cwdRef' in allowed, false)
    assert.equal('cwdReal' in allowed, false)
  } else {
    assert.fail('expected default location')
  }
  const associated = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'ordinary', projectId: 'prj-ws' }, { defaultLocationApproved: true })
  assert.equal(associated.ok, true)
  if (associated.ok) assert.equal(associated.kind, 'default', 'an ordinary chat stays at its default cwd even when associated with a project')
  const missingProject = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead' })
  assert.equal(missingProject.ok, false)
  if (!missingProject.ok) assert.equal(missingProject.code, 'PROJECT_REQUIRED')
  const spaceLead = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'space-lead' })
  assert.equal(spaceLead.ok, false)
  if (!spaceLead.ok) assert.equal(spaceLead.code, 'PROJECT_REQUIRED')
})

test('resolveSessionLocation blocks missing, revoked, readonly, stale, inbox, parent and lost directories', async (t) => {
  const { catalog, dirs } = await locationFixture(t)
  const expectCode = async (projectId: string | undefined, code: string, options = {}) => {
    const result = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', ...(projectId ? { projectId } : {}) }, options)
    assert.equal(result.ok, false, `${projectId ?? '(missing project)'} should be blocked`)
    if (!result.ok) assert.equal(result.code, code, projectId)
  }
  await expectCode('prj-revoked', 'GRANT_REVOKED')
  await expectCode('prj-stale', 'GRANT_STALE')
  await expectCode('prj-readonly', 'GRANT_READONLY_NOT_EXECUTABLE')
  await expectCode('prj-access-read', 'PROJECT_READONLY')
  await expectCode('prj-no-grant', 'MAIN_GRANT_MISSING')
  await expectCode('prj-inbox', 'INBOX_NOT_EXECUTABLE')
  await expectCode('prj-parent', 'UNAPPROVED_PARENT_DIRECTORY')
  await expectCode('prj-mismatch', 'DIRECTORY_MISMATCH')
  await expectCode('prj-gone', 'DIRECTORY_MISSING')
  await expectCode('prj-add-bad', 'ADDITIONAL_GRANT_INVALID')
  await expectCode('prj-inactive', 'PROJECT_INACTIVE')
  await expectCode('prj-ref-mismatch', 'DIRECTORY_REF_MISMATCH')
  await expectCode('prj-unverified', 'PROJECT_DIRECTORY_UNVERIFIED')
  await expectCode('missing', 'PROJECT_NOT_FOUND')
  await expectCode(undefined, 'PROJECT_REQUIRED')

  const moved = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-dir' }, {
    fs: { exists: () => true, realpath: () => dirs.extra },
  })
  assert.equal(moved.ok, false)
  if (!moved.ok) assert.equal(moved.code, 'DIRECTORY_CHANGED')
  const vanished = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-dir' }, {
    fs: { exists: () => false, realpath: () => dirs.main },
  })
  assert.equal(vanished.ok, false)
  if (!vanished.ok) assert.equal(vanished.code, 'DIRECTORY_MISSING')

  const stale = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws', bindingVersion: 99 })
  assert.equal(stale.ok, false)
  if (!stale.ok) {
    assert.equal(stale.code, 'BINDING_VERSION_CONFLICT')
    assert.equal(stale.status, 409)
  }
  const oldZero = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws', bindingVersion: 0 })
  assert.equal(oldZero.ok, false)
  if (!oldZero.ok) assert.equal(oldZero.code, 'BINDING_VERSION_CONFLICT')
  catalog.run('UPDATE projects SET binding_version = 2 WHERE project_id = ?', 'prj-ws')
  const projectVersion = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-ws', bindingVersion: 2 })
  assert.equal(projectVersion.ok, true, 'a caller may pin the current project binding version')

  const bindingOk = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-binding', bindingVersion: 3 })
  assert.equal(bindingOk.ok, true)
  const bindingStale = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-binding', bindingVersion: 2 })
  assert.equal(bindingStale.ok, false)
  if (!bindingStale.ok) assert.equal(bindingStale.code, 'BINDING_VERSION_CONFLICT')
  const bindingNew = await resolveSessionLocation(catalog, { spaceId: SPACE, use: 'project-lead', projectId: 'prj-binding', bindingVersion: 0 })
  assert.equal(bindingNew.ok, true)
})

test('resolveSessionLocation is read-only and ignores caller-supplied paths', async (t) => {
  const { catalog, dirs } = await locationFixture(t)
  const tables = ['sessions', 'active_bindings', 'projects', 'project_grants']
  const before = tables.map((table) => countRows(catalog, table))
  const result = await resolveSessionLocation(catalog, {
    spaceId: SPACE, use: 'page-run', projectId: 'prj-dir', pageId: 'posters', documentId: 'doc-1',
    cwd: dirs.extra, cwdRef: 'evil-ref', workspaceId: 'evil-workspace', path: 'C:/evil/path',
  } as Parameters<typeof resolveSessionLocation>[1])
  assert.equal(result.ok, true)
  if (result.ok && result.kind === 'cwd') {
    assert.equal(result.cwdRef, 'dir-dir')
    assert.equal(result.cwdReal, realpathSync.native(dirs.main))
  }
  assert.deepEqual(tables.map((table) => countRows(catalog, table)), before)
  const wrongSpace = await resolveSessionLocation(catalog, { spaceId: 'space-b', use: 'ordinary' }, { defaultLocationApproved: true })
  assert.equal(wrongSpace.ok, false)
  if (!wrongSpace.ok) assert.equal(wrongSpace.code, 'SPACE_MISMATCH')
})
