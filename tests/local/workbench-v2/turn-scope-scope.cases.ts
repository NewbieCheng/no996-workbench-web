import assert from 'node:assert/strict'
import test from 'node:test'
import { removeProjectGrant } from '../../../server/workbench-v2/grants.ts'
import { registerSessionUse } from '../../../server/workbench-v2/sessions.ts'
import { resolveTurnScope, type TurnScopeRequest } from '../../../server/workbench-v2/turn-scope.ts'
import { ISOLATED, OTHER_ROLE, POSTER_ROLE, SPACE, addSession, baseScope, fixture } from './turn-scope-fixture.ts'
test('resolveTurnScope intersects verified session, project, role/action, Skill and grants without sending', async (t) => {
  const f = await fixture(t)
  const scope = resolveTurnScope(f.catalog, baseScope())
  assert.equal(scope.ok, true)
  if (!scope.ok) return
  assert.equal(scope.allowed, true)
  assert.equal(scope.spaceId, SPACE)
  assert.equal(scope.projectId, 'prj-a')
  assert.equal(scope.documentId, 'doc-a')
  assert.equal(scope.use, 'page-run')
  assert.deepEqual(scope.role, { id: 'poster-writer', verified: true })
  assert.equal(scope.action?.actionId, 'posters:plan')
  assert.equal(scope.action?.skillName, 'no996-studio-posters-plan')
  assert.equal(scope.action?.skillVersion, '1.0.0')
  assert.equal(scope.action?.outputContract, 'visual-plan')
  assert.equal(scope.action?.capability, 'writing')
  assert.deepEqual(scope.action?.requiredTools, ['skill'])
  assert.ok(scope.rules.baseCategories.includes('source-grounding'))
  assert.equal(scope.rules.projectGuidance?.projectId, 'prj-a')
  assert.equal(scope.rules.projectGuidance?.projectBindingVersion, 1)
  assert.equal(scope.permissions.permissionVersion?.startsWith('pv_'), true)
  assert.equal(scope.permissions.canReadSources, true)
  assert.equal(scope.permissions.canWrite, true)
  assert.equal(scope.permissions.grants.length, 1)
  assert.equal(scope.permissions.grants[0]?.kind, 'main')
  assert.equal(scope.permissions.grants[0]?.writable, true)
  assert.equal(scope.history.empty, true)
  assert.equal(scope.history.hasSnapshot, false)
  assert.deepEqual(scope.personas, [])
  assert.equal(scope.media.autoImage, false)
  assert.equal(scope.media.autoVideo, false)
  assert.deepEqual(scope.sideEffects, { modelCalls: 0, mediaCalls: 0, sends: 0, writes: 0 })
  assert.ok(scope.limits.includes('no-auto-image'))
  assert.ok(scope.limits.includes('no-model-send'))
  assert.equal(JSON.stringify(scope).includes('甲-731'), false)

  // A plain new ordinary chat still gets base rules; with a project it also gets guidance only.
  const ordinary = resolveTurnScope(f.catalog, {
    spaceId: SPACE, sessionId: 'sess-ordinary', use: 'ordinary', role: { id: 'assistant', verified: true },
    actionId: null, mode: 'new', isolation: ISOLATED,
  })
  assert.equal(ordinary.ok, true)
  if (ordinary.ok) {
    assert.equal(ordinary.action, null)
    assert.equal(ordinary.projectId, null)
    assert.equal(ordinary.rules.projectGuidance, null)
    assert.ok(ordinary.rules.baseCategories.length >= 3)
    assert.equal(ordinary.permissions.canReadSources, false)
    assert.equal(ordinary.history.empty, true)
  }
  await addSession(f.catalog, {
    spaceId: SPACE, sessionId: 'sess-ordinary-project', use: 'ordinary', source: 'test', projectId: 'prj-a',
  })
  const ordinaryProject = resolveTurnScope(f.catalog, {
    spaceId: SPACE, sessionId: 'sess-ordinary-project', projectId: 'prj-a', use: 'ordinary',
    role: { id: 'assistant', verified: true }, actionId: null, mode: 'new', isolation: ISOLATED,
  })
  assert.equal(ordinaryProject.ok, true)
  if (ordinaryProject.ok) {
    assert.equal(ordinaryProject.action, null)
    assert.equal(ordinaryProject.rules.projectGuidance?.projectId, 'prj-a')
    assert.equal(ordinaryProject.permissions.canReadSources, true)
  }
})

test('resolveTurnScope rejects wrong role, image action, Skill/use/page/persona/session mismatches', async (t) => {
  const f = await fixture(t)
  const cases: Array<[Partial<TurnScopeRequest>, string]> = [
    [{ role: OTHER_ROLE }, 'ROLE_NOT_ALLOWED'],
    [{ role: { ...POSTER_ROLE, verified: false } }, 'ROLE_UNVERIFIED'],
    [{ actionId: 'posters:generate' }, 'ACTION_BLOCKED'],
    [{ actionId: 'xiaohongshu:image' }, 'MEDIA_ACTION_BLOCKED'],
    [{ expectedSkill: { name: 'no996-studio-product-images-plan' } }, 'SKILL_MISMATCH'],
    [{ expectedSkill: { version: '9.9.9' } }, 'SKILL_MISMATCH'],
    [{ sessionId: 'sess-ordinary', projectId: null, documentId: null, use: 'ordinary' }, 'SESSION_USE_NOT_ALLOWED_FOR_ACTION'],
    [{ sessionId: 'sess-ordinary' }, 'SESSION_USE_MISMATCH'],
    [{ projectId: 'prj-b' }, 'SESSION_PROJECT_MISMATCH'],
    [{ documentId: 'doc-other' }, 'SESSION_DOCUMENT_MISMATCH'],
    [{ documentId: null }, 'SESSION_DOCUMENT_MISMATCH'],
    [{ expectedSessionBindingVersion: 99 }, 'SESSION_BINDING_STALE'],
    [{ sessionId: 'sess-wrong-page' }, 'SESSION_PAGE_MISMATCH'],
    [{ selectedPersonaIds: ['persona-old'] }, 'PERSONA_NOT_ALLOWED'],
    [{ spaceId: 'space-south' }, 'SPACE_MISMATCH'],
  ]
  for (const [overrides, code] of cases) {
    const result = resolveTurnScope(f.catalog, baseScope(overrides))
    assert.equal(result.ok, false, `expected ${code}`)
    if (!result.ok) assert.equal(result.code, code, `expected ${code}, got ${result.code}: ${result.message}`)
  }

  // A session that has not passed native verification cannot become a turn scope.
  const pending = registerSessionUse(f.catalog, {
    spaceId: SPACE, sessionId: 'sess-pending', use: 'page-run', source: 'test',
    projectId: 'prj-a', pageId: 'posters', documentId: 'doc-a',
  })
  assert.equal(pending.ok, true)
  const unverified = resolveTurnScope(f.catalog, baseScope({ sessionId: 'sess-pending' }))
  assert.equal(unverified.ok, false)
  if (!unverified.ok) assert.equal(unverified.code, 'SESSION_NOT_VERIFIED')

  // A read-only project cannot satisfy a write request even though its session is verified.
  f.catalog.run("UPDATE projects SET external_refs_json = ? WHERE project_id = 'prj-a'", JSON.stringify({ access: 'read' }))
  const readOnly = resolveTurnScope(f.catalog, baseScope({ requiresWrite: true }))
  assert.equal(readOnly.ok, false)
  if (!readOnly.ok) assert.equal(readOnly.code, 'PROJECT_READONLY')

  // A project whose main grant was revoked cannot supply sources.
  f.catalog.run("UPDATE projects SET external_refs_json = ? WHERE project_id = 'prj-a'", JSON.stringify({ access: 'write' }))
  const revoked = removeProjectGrant({ catalog: f.catalog, projectId: 'prj-a', grantId: f.grants.a, isolation: ISOLATED })
  assert.equal(revoked.ok, true)
  const noGrants = resolveTurnScope(f.catalog, baseScope())
  assert.equal(noGrants.ok, false)
  if (!noGrants.ok) assert.equal(noGrants.code, 'NO_ACTIVE_GRANTS')
})

test('resolveTurnScope enforces spawn model/location, fork snapshot/mixed-history, and sensitive isolation', async (t) => {
  const f = await fixture(t)
  const verifiedModel = { provider: 'synthetic', modelId: 'test-model', verified: true }
  const verifiedLocation = { verified: true, kind: 'workspace', ref: 'ws-a' } as const

  const forkValid = resolveTurnScope(f.catalog, baseScope({
    sessionId: 'sess-fork', mode: 'fork',
    fork: {
      parentSessionId: 'sess-parent', parentRootSessionId: 'sess-root',
      completedTurns: 2, snapshotRef: 'snap-1', mixedHistory: false,
    },
  }))
  assert.equal(forkValid.ok, true)
  if (forkValid.ok) {
    assert.equal(forkValid.history.hasSnapshot, true)
    assert.equal(forkValid.history.snapshotRef, 'snap-1')
    assert.equal(forkValid.history.empty, false)
    assert.equal(forkValid.history.mixedHistory, false)
  }

  const forkMixedSensitive = resolveTurnScope(f.catalog, baseScope({
    sessionId: 'sess-fork', mode: 'fork', sensitivity: 'sensitive',
    memory: { scope: 'isolated', recall: true }, tools: { isolated: true },
    fork: {
      parentSessionId: 'sess-parent', parentRootSessionId: 'sess-root',
      completedTurns: 2, snapshotRef: 'snap-1', mixedHistory: true,
    },
  }))
  assert.equal(forkMixedSensitive.ok, false)
  if (!forkMixedSensitive.ok) assert.equal(forkMixedSensitive.code, 'MIXED_HISTORY_FORK_BLOCKED')

  const forkNoSnapshot = resolveTurnScope(f.catalog, baseScope({
    sessionId: 'sess-fork', mode: 'fork',
    fork: { parentSessionId: 'sess-parent', completedTurns: 0, snapshotRef: '' },
  }))
  assert.equal(forkNoSnapshot.ok, false)
  if (!forkNoSnapshot.ok) assert.equal(forkNoSnapshot.code, 'FORK_SNAPSHOT_MISSING')

  const forkWrongParent = resolveTurnScope(f.catalog, baseScope({
    sessionId: 'sess-fork', mode: 'fork',
    fork: { parentSessionId: 'sess-other-parent', completedTurns: 2, snapshotRef: 'snap-1' },
  }))
  assert.equal(forkWrongParent.ok, false)
  if (!forkWrongParent.ok) assert.equal(forkWrongParent.code, 'FORK_PARENT_MISMATCH')

  const spawnBase: TurnScopeRequest = {
    spaceId: SPACE, sessionId: 'sess-ordinary', use: 'ordinary', role: { id: 'assistant', verified: true },
    actionId: null, mode: 'spawn', isolation: ISOLATED,
  }
  const spawnNoModel = resolveTurnScope(f.catalog, spawnBase)
  assert.equal(spawnNoModel.ok, false)
  if (!spawnNoModel.ok) assert.equal(spawnNoModel.code, 'MODEL_UNVERIFIED')
  const spawnNoLocation = resolveTurnScope(f.catalog, { ...spawnBase, model: verifiedModel })
  assert.equal(spawnNoLocation.ok, false)
  if (!spawnNoLocation.ok) assert.equal(spawnNoLocation.code, 'SPAWN_LOCATION_UNVERIFIED')
  const spawnBlankRef = resolveTurnScope(f.catalog, {
    ...spawnBase, model: verifiedModel, location: { verified: true, kind: 'workspace', ref: '' },
  })
  assert.equal(spawnBlankRef.ok, false)
  if (!spawnBlankRef.ok) assert.equal(spawnBlankRef.code, 'SPAWN_LOCATION_UNVERIFIED')
  const spawnValid = resolveTurnScope(f.catalog, {
    ...spawnBase, model: verifiedModel, location: verifiedLocation,
  })
  assert.equal(spawnValid.ok, true)
  if (spawnValid.ok) {
    assert.equal(spawnValid.history.empty, true)
    assert.equal(spawnValid.history.hasSnapshot, false)
  }

  const sensitiveValid = resolveTurnScope(f.catalog, baseScope({
    sensitivity: 'sensitive', memory: { scope: 'isolated', recall: true }, tools: { isolated: true },
  }))
  assert.equal(sensitiveValid.ok, true)
  const memoryShared = resolveTurnScope(f.catalog, baseScope({
    sensitivity: 'sensitive', memory: { scope: 'shared', recall: true }, tools: { isolated: true },
  }))
  assert.equal(memoryShared.ok, false)
  if (!memoryShared.ok) assert.equal(memoryShared.code, 'MEMORY_NOT_ISOLATED')
  const toolsShared = resolveTurnScope(f.catalog, baseScope({
    sensitivity: 'sensitive', memory: { scope: 'isolated', recall: true }, tools: { isolated: false },
  }))
  assert.equal(toolsShared.ok, false)
  if (!toolsShared.ok) assert.equal(toolsShared.code, 'TOOLS_NOT_ISOLATED')
  const isolationUnverified = resolveTurnScope(f.catalog, baseScope({
    sensitivity: 'sensitive', isolation: { verified: false }, memory: { scope: 'isolated', recall: true }, tools: { isolated: true },
  }))
  assert.equal(isolationUnverified.ok, false)
  if (!isolationUnverified.ok) assert.equal(isolationUnverified.code, 'ISOLATION_UNVERIFIED')
})

