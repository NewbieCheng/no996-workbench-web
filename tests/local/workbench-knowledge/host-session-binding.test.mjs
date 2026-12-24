/**
 * Knowledge Host — per-session binding API used by the native Session panel
 * (`no996.knowledge.summary`). Binding is always addressed by an explicit real
 * session id; there is no "most recent session" fallback.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-session-binding.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, loadKnowledgeHost, readState, setEnv, waitMeta,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()

test('session binding: unbound default, explicit set/get, other sessions untouched, persisted across remount, invalid input refused', async (t) => {
  const lab = await createLab(t, 'no996-kb-binding-')
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  let host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates: true })

  const p1 = (await host.post('/project/create', { name: '官网改版', category: '04-客户交付', goal: '上线新官网', next: '评审首页' })).json.project
  const p2 = (await host.post('/project/create', { name: '内部提效', category: '06-技术与研发' })).json.project
  const doc1 = (await host.post('/document/create', { dir: `${p1.rel}/02-项目资料`, name: '需求清单', content: '# 需求清单\n官网改版需求。' })).json
  const doc2 = (await host.post('/document/create', { dir: '06-知识与方法论', name: '方法论', content: '# 方法论\n任意会话可选取。' })).json

  const sessionA = 'session-alpha-0001'
  const sessionB = 'session-beta-0002'
  const rev0 = (await host.get('/meta')).json.revision

  // Unbound default: explicit session ids only, no guessing.
  const get0 = await host.post('/session/binding/get', { sessionId: sessionA })
  assert.equal(get0.status, 200, get0.text.slice(0, 300))
  assert.equal(get0.json.binding.sessionId, sessionA)
  assert.equal(get0.json.binding.projectId, null)
  assert.deepEqual(get0.json.binding.pinned, [])
  assert.ok(get0.json.binding.updatedAt === null || get0.json.binding.updatedAt === undefined)
  assert.equal(get0.json.revision, rev0)
  assert.ok(!get0.json.project, 'unbound session has no project object')

  // Invalid session ids never create a binding.
  for (const bad of [undefined, null, '', '   ', 123, 'x'.repeat(129)]) {
    const res = await host.post('/session/binding/get', { sessionId: bad })
    assert.equal(res.status, 400, `get with sessionId ${JSON.stringify(bad)} must be 400`)
    const set = await host.post('/session/binding/set', { sessionId: bad, projectId: p1.id })
    assert.equal(set.status, 400, `set with sessionId ${JSON.stringify(bad)} must be 400`)
  }
  for (const bad of [{}, 'not-object', [], 3]) {
    const res = await host.post('/session/binding/get', bad)
    assert.ok([400, 404].includes(res.status), `malformed body ${JSON.stringify(bad)} refused`)
  }

  // Valid set: binds project + pinned library files, bumps library revision.
  const set1 = await host.post('/session/binding/set', { sessionId: sessionA, projectId: p1.id, pinned: [doc1.rel, doc2.rel], expectedRevision: get0.json.revision })
  assert.equal(set1.status, 200, set1.text.slice(0, 400))
  assert.ok(set1.json.revision > rev0, 'binding change bumps library revision')
  const get1 = await host.post('/session/binding/get', { sessionId: sessionA })
  assert.equal(get1.status, 200)
  assert.equal(get1.json.binding.sessionId, sessionA)
  assert.equal(get1.json.binding.projectId, p1.id)
  assert.deepEqual([...get1.json.binding.pinned].sort(), [doc1.rel, doc2.rel].sort())
  assert.equal(typeof get1.json.binding.updatedAt, 'string')
  assert.equal(get1.json.project?.id, p1.id, 'bound project details returned')
  assert.equal(get1.json.project?.next, '评审首页')
  assert.equal(get1.json.revision, set1.json.revision)

  // Another session stays unbound: no "latest session" leakage.
  const other = await host.post('/session/binding/get', { sessionId: sessionB })
  assert.equal(other.status, 200)
  assert.equal(other.json.binding.projectId, null)
  assert.deepEqual(other.json.binding.pinned, [])

  // Rebinding without projectId clears only what was passed explicitly as null; pinned list is per call.
  const set2 = await host.post('/session/binding/set', { sessionId: sessionB, projectId: p2.id, pinned: [doc2.rel] })
  assert.equal(set2.status, 200)
  assert.equal((await host.post('/session/binding/get', { sessionId: sessionA })).json.binding.projectId, p1.id, 'other session binding untouched')
  const getB = (await host.post('/session/binding/get', { sessionId: sessionB })).json
  assert.equal(getB.binding.projectId, p2.id)
  assert.deepEqual(getB.binding.pinned, [doc2.rel])

  // Invalid mutations are refused and leave the stored binding untouched.
  const beforeInvalid = (await host.post('/session/binding/get', { sessionId: sessionA })).json.binding
  for (const [label, body] of [
    ['unknown project', { sessionId: sessionA, projectId: 'prj_does_not_exist' }],
    ['traversal pin', { sessionId: sessionA, projectId: p1.id, pinned: ['../outside.md'] }],
    ['private metadata pin', { sessionId: sessionA, projectId: p1.id, pinned: ['.no996/knowledge-state.json'] }],
    ['non-existent pin', { sessionId: sessionA, projectId: p1.id, pinned: [`${p1.rel}/02-项目资料/不存在.md`] }],
    ['absolute pin', { sessionId: sessionA, projectId: p1.id, pinned: [join(dataRoot, '01-关于我', 'x.md')] }],
    ['pinned not array', { sessionId: sessionA, projectId: p1.id, pinned: 'not-an-array' }],
    ['pinned contains non-string', { sessionId: sessionA, projectId: p1.id, pinned: [123] }],
  ]) {
    const res = await host.post('/session/binding/set', body)
    assert.ok([400, 404].includes(res.status), `${label} must be refused, got ${res.status} ${res.text.slice(0, 200)}`)
  }
  const afterInvalid = (await host.post('/session/binding/get', { sessionId: sessionA })).json.binding
  assert.deepEqual(afterInvalid, beforeInvalid, 'invalid set requests never modified the binding')

  // Persisted in the library state (not a second memory store).
  const disk = await readState(dataRoot)
  assert.equal(disk.sessionBindings?.[sessionA]?.projectId, p1.id)

  // Remount (restart) reads the same binding.
  await host.close()
  host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true && m.initialized === true)
  const afterRestart = (await host.post('/session/binding/get', { sessionId: sessionA })).json
  assert.equal(afterRestart.binding.projectId, p1.id)
  assert.deepEqual([...afterRestart.binding.pinned].sort(), [doc1.rel, doc2.rel].sort())
  assert.equal(afterRestart.project?.id, p1.id)

  // Explicit unbind with projectId null + empty pinned.
  const unbound = await host.post('/session/binding/set', { sessionId: sessionA, projectId: null, pinned: [] })
  assert.equal(unbound.status, 200)
  const getCleared = (await host.post('/session/binding/get', { sessionId: sessionA })).json
  assert.equal(getCleared.binding.projectId, null)
  assert.deepEqual(getCleared.binding.pinned, [])
  assert.ok(!getCleared.project)
})
