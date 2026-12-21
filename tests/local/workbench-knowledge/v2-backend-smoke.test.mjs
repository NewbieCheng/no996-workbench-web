/**
 * Knowledge Host V2 minimal backend smoke checks (inspect / copy-import /
 * bootstrap run+job / multi-library registry / session selection / readonly
 * external state / bridge routing + turn sources).
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/v2-backend-smoke.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, exists, loadKnowledgeHost, mkdir, readFile, setEnv, waitFor, waitMeta, writeFile,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()

function baseEnv(temp) {
  return {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'settings'),
    DSH_HOME: join(temp, 'dsh-home'),
  }
}

async function waitJob(host, jobId, timeout = 10000) {
  return waitFor(async () => {
    const res = await host.get(`/bootstrap/job?id=${encodeURIComponent(jobId)}`)
    assert.equal(res.status, 200, res.text.slice(0, 300))
    return res.json && res.json.state !== 'running' ? res.json : null
  }, { timeout, interval: 30, label: `bootstrap job ${jobId}` })
}

async function runJob(host, body) {
  const started = await host.post('/bootstrap/run', body)
  assert.equal(started.status, 200, started.text.slice(0, 300))
  assert.ok(started.json.jobId)
  return waitJob(host, started.json.jobId)
}

test('inspect/preview/copy-import: read-only classification, permissions, plan, safe copy and refusals', async (t) => {
  const lab = await createLab(t, 'no996-kb-v2-inspect-')
  setEnv(t, baseEnv(lab.temp))
  const host = await lab.mount(hostModule, {})
  await waitMeta(host, (m) => m.configured === false)

  const source = join(lab.temp, 'obsidian-vault')
  await mkdir(join(source, '.obsidian'), { recursive: true })
  await mkdir(join(source, 'node_modules', 'pkg'), { recursive: true })
  await mkdir(join(source, '.no996', 'trash'), { recursive: true })
  await writeFile(join(source, 'note.md'), '# 笔记\n可索引内容')
  await writeFile(join(source, 'data.txt'), '纯文本')
  await writeFile(join(source, 'image.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  await writeFile(join(source, '.obsidian', 'app.json'), '{}')
  await writeFile(join(source, 'node_modules', 'pkg', 'index.js'), 'module.exports = 1')
  await writeFile(join(source, '.no996', 'knowledge-state.json'), '{}')
  await writeFile(join(source, '.no996', 'host.lock'), '{"pid":1}')
  await writeFile(join(source, '.no996', 'trash', 'old.md'), 'old')

  const inspected = await host.post('/bootstrap/inspect', { dataRoot: source })
  assert.equal(inspected.status, 200, inspected.text.slice(0, 400))
  const info = inspected.json
  assert.equal(info.kind, 'other-kb')
  assert.equal(typeof info.kindLabel, 'string')
  assert.equal(info.recommendedMode, 'copy')
  assert.equal(info.permission, 'readwrite')
  assert.equal(info.permissions.readable, true)
  assert.equal(info.permissions.writable, true)
  assert.equal(info.permissions.lockConflict, false)
  assert.ok(info.stats.indexable >= 2, 'note.md + data.txt (plus vault metadata json) are indexable text')
  assert.equal(info.stats.markdown, 1)
  assert.ok(info.stats.otherText >= 1)
  assert.equal(info.stats.images, 1)
  assert.ok(info.stats.excluded >= 3, 'excluded dirs count files')
  assert.ok(info.fileTypes.some((entry) => entry.ext === '.md' && entry.count === 1 && entry.indexable === true))
  assert.ok(info.excludedRules.some((entry) => entry.rule.includes('node_modules')))
  assert.equal(typeof info.copyTarget, 'string')
  assert.equal(await exists(info.copyTarget), false, 'inspect suggests a writable copy target without creating it')

  // preview keeps the old fields and adds the new analysis.
  const preview = await host.post('/bootstrap/preview', { dataRoot: source })
  assert.equal(preview.status, 200)
  assert.equal(preview.json.rootExists, true)
  assert.equal(preview.json.rootIsDir, true)
  assert.equal(preview.json.rootConflict, false)
  assert.equal(preview.json.dirs.length, 11)
  assert.equal(preview.json.kind, 'other-kb')
  assert.equal(typeof preview.json.permissions.summary, 'string')
  assert.ok(Array.isArray(preview.json.plan.createDirs))

  // Plain markdown folder -> index recommended; missing folder -> standard, still no writes.
  const markdown = join(lab.temp, 'plain-md')
  await mkdir(join(markdown, 'sub'), { recursive: true })
  await writeFile(join(markdown, 'a.md'), '# A')
  await writeFile(join(markdown, 'sub', 'b.md'), '# B')
  const mdInfo = (await host.post('/bootstrap/inspect', { dataRoot: markdown })).json
  assert.equal(mdInfo.kind, 'markdown')
  assert.equal(mdInfo.recommendedMode, 'index')
  assert.deepEqual(mdInfo.plan.createDirs, [])
  assert.equal(mdInfo.plan.willIndex, 2)
  const missingRoot = join(lab.temp, 'missing-root')
  const missingInfo = (await host.post('/bootstrap/inspect', { dataRoot: missingRoot })).json
  assert.equal(missingInfo.kind, 'empty')
  assert.equal(missingInfo.permission, 'missing')
  assert.equal(missingInfo.recommendedMode, 'standard')
  assert.equal(missingInfo.plan.createDirs.length, 11)
  assert.equal(await exists(missingRoot), false, 'inspect never creates the inspected root')

  // copy-import: skip .git/node_modules/.no996 host.lock+trash, report real counts.
  const target = join(lab.temp, 'copied-vault')
  const copied = await host.post('/library/copy-import', { source, target })
  assert.equal(copied.status, 200, copied.text.slice(0, 400))
  assert.equal(copied.json.ok, true)
  assert.equal(copied.json.target, target)
  assert.ok(copied.json.copiedFiles >= 4, `copied files ${copied.json.copiedFiles}`)
  assert.ok(copied.json.bytes > 0)
  assert.equal(await exists(join(target, 'note.md')), true)
  assert.equal(await exists(join(target, 'node_modules')), false)
  assert.equal(await exists(join(target, '.no996', 'host.lock')), false)
  assert.equal(await exists(join(target, '.no996', 'trash')), false)
  assert.equal(await readFile(join(target, 'data.txt'), 'utf8'), '纯文本')

  const again = await host.post('/library/copy-import', { source, target })
  assert.equal(again.status, 409)
  assert.equal(again.json.error.code, 'TARGET_EXISTS')
  assert.equal((await host.post('/library/copy-import', { source, target: source })).json.error.code, 'TARGET_IS_SOURCE')
  assert.equal((await host.post('/library/copy-import', { source, target: join(source, 'nested') })).json.error.code, 'TARGET_NESTED')
  const missing = await host.post('/library/copy-import', { source: join(lab.temp, 'nope'), target: join(lab.temp, 'x') })
  assert.equal(missing.status, 404)
  assert.equal(missing.json.error.code, 'SOURCE_MISSING')
})

test('bootstrap/run: real async stages, index mode, standard mode, readonly external state, job errors', async (t) => {
  const lab = await createLab(t, 'no996-kb-v2-run-')
  setEnv(t, baseEnv(lab.temp))
  const host = await lab.mount(hostModule, {})
  await waitMeta(host, (m) => m.configured === false)

  // index mode preserves the folder structure and creates only the state file.
  const docsRoot = join(lab.temp, 'my-notes')
  await mkdir(join(docsRoot, 'sub'), { recursive: true })
  await writeFile(join(docsRoot, 'a.md'), '# A\n索引关键词 ALPHA-RUN')
  await writeFile(join(docsRoot, 'sub', 'b.md'), '# B\n普通内容')
  await writeFile(join(docsRoot, 'c.txt'), '文本 C')
  const indexJob = await runJob(host, { dataRoot: docsRoot, mode: 'index' })
  assert.equal(indexJob.state, 'done', JSON.stringify(indexJob.error))
  assert.equal(indexJob.stage, 'done')
  assert.equal(indexJob.processed, 3)
  assert.equal(indexJob.total, 3)
  for (const stage of ['permission', 'config', 'index', 'verify']) {
    assert.ok(indexJob.logs.some((entry) => entry.stage === stage), `job logs include ${stage}`)
  }
  assert.ok(indexJob.logs.every((entry) => typeof entry.at === 'string' && typeof entry.message === 'string' && ['info', 'warn', 'error'].includes(entry.level)))
  assert.equal(indexJob.result.initialized, true)
  assert.equal(indexJob.result.structure, 'custom')
  assert.equal(indexJob.result.mode, 'readwrite')
  assert.equal(await exists(join(docsRoot, '00-总控台')), false, 'index mode creates no 11 standard dirs')
  assert.equal(await exists(join(docsRoot, '.no996', 'knowledge-state.json')), true)
  const search = await host.post('/search', { query: 'ALPHA-RUN' })
  assert.ok(search.json.results.some((result) => result.rel === 'a.md'))

  const libs = await host.get('/libraries')
  assert.equal(libs.status, 200)
  assert.equal(libs.json.libraries.length, 1)
  assert.equal(libs.json.activeId, indexJob.result.libraryId)
  assert.equal(libs.json.libraries[0].status.initialized, true)
  assert.equal(libs.json.libraries[0].status.docsCount, 3)

  // standard mode on a missing root creates the 11 directories + state.
  const stdRoot = join(lab.temp, 'standard-lib')
  const stdJob = await runJob(host, { dataRoot: stdRoot, mode: 'standard' })
  assert.equal(stdJob.state, 'done', JSON.stringify(stdJob.error))
  assert.equal(stdJob.result.structure, 'standard')
  assert.equal(await exists(join(stdRoot, '00-总控台')), true)
  assert.equal(await exists(join(stdRoot, '10-历史归档')), true)
  assert.equal(await exists(join(stdRoot, '.no996', 'knowledge-state.json')), true)

  // readonly mode: metadata lives outside the docs root; docs writes are 403 READ_ONLY; search/binding work.
  const roRoot = join(lab.temp, 'readonly-docs')
  await mkdir(roRoot, { recursive: true })
  await writeFile(join(roRoot, 'doc.md'), '# 只读文档\nREADONLY-TOKEN')
  const roJob = await runJob(host, { dataRoot: roRoot, mode: 'index', readOnly: true })
  assert.equal(roJob.state, 'done', JSON.stringify(roJob.error))
  const roMeta = roJob.result
  assert.equal(roMeta.mode, 'readonly')
  assert.equal(roMeta.readOnly, true)
  assert.equal(roMeta.structure, 'custom')
  const roId = roMeta.libraryId
  assert.equal(await exists(join(roRoot, '.no996')), false, 'readonly library never writes .no996 into the docs root')
  const externalState = join(lab.temp, 'settings', 'library-state', roId, 'knowledge-state.json')
  assert.equal(await exists(externalState), true, 'readonly metadata lives under settings/library-state/<id>')
  const roSearch = await host.post('/search', { query: 'READONLY-TOKEN' })
  assert.ok(roSearch.json.results.some((result) => result.rel === 'doc.md'))
  const save = await host.post('/document/save', { rel: 'doc.md', content: 'changed', expectedHash: 'x' })
  assert.equal(save.status, 403)
  assert.equal(save.json.error.code, 'READ_ONLY')
  const create = await host.post('/document/create', { dir: '', name: 'new', content: 'x' })
  assert.equal(create.status, 403)
  assert.equal(create.json.error.code, 'READ_ONLY')
  const bindingSet = await host.post('/session/binding/set', { sessionId: 'session-ro-1', pinned: ['doc.md'] })
  assert.equal(bindingSet.status, 200, bindingSet.text.slice(0, 300))
  const bindingGet = await host.post('/session/binding/get', { sessionId: 'session-ro-1' })
  assert.equal(bindingGet.status, 200)
  assert.deepEqual(bindingGet.json.binding.pinned, ['doc.md'])
  assert.equal(bindingGet.json.libraryId, roId)
  assert.equal(bindingGet.json.enabled, true)
  const persisted = JSON.parse(await readFile(externalState, 'utf8'))
  assert.equal(persisted.sessionBindings['session-ro-1'].pinned[0], 'doc.md')
  // session selection + bridge can route to the readonly external-state library.
  const selectRo = await host.post('/session/selection/set', { sessionId: 'session-ro-1', libraryId: roId, enabled: true })
  assert.equal(selectRo.status, 200, selectRo.text.slice(0, 300))
  const roBridge = await host.state.services.no996KnowledgeV1.searchAuthorized('READONLY-TOKEN', { scope: { sessionId: 'session-ro-1', turn: 1 } })
  assert.equal(roBridge.available, true)
  assert.equal(roBridge.libraryId, roId)
  assert.ok(roBridge.items.some((item) => item.rel === 'doc.md'))

  // job validation / lookup errors.
  assert.equal((await host.post('/bootstrap/run', { dataRoot: docsRoot, mode: 'weird' })).status, 400)
  assert.equal((await host.get('/bootstrap/job?id=job_missing')).status, 404)
})

test('multi-library registry, session selection, bridge routing, turn sources and binding compatibility', async (t) => {
  const lab = await createLab(t, 'no996-kb-v2-libs-')
  setEnv(t, baseEnv(lab.temp))
  const rootA = join(lab.temp, 'lib-a')
  const rootB = join(lab.temp, 'lib-b')
  await mkdir(rootA, { recursive: true })
  await mkdir(rootB, { recursive: true })
  await writeFile(join(rootA, 'a.md'), '# A\nALPHA-TOKEN 内容')
  await writeFile(join(rootB, 'b.md'), '# B\nBETA-TOKEN 内容')
  const host = await lab.mount(hostModule, {})
  await waitMeta(host, (m) => m.configured === false)
  const jobA = await runJob(host, { dataRoot: rootA, mode: 'index' })
  assert.equal(jobA.state, 'done', JSON.stringify(jobA.error))
  const idA = jobA.result.libraryId
  const jobB = await runJob(host, { dataRoot: rootB, mode: 'index' })
  assert.equal(jobB.state, 'done', JSON.stringify(jobB.error))
  const idB = jobB.result.libraryId
  assert.notEqual(idA, idB)

  const listed = await host.get('/libraries')
  assert.equal(listed.json.activeId, idB)
  assert.equal(listed.json.libraries.length, 2)
  assert.equal(listed.json.libraries.find((lib) => lib.id === idA).active, false)
  assert.equal(listed.json.libraries.find((lib) => lib.id === idB).active, true)
  assert.match(idA, /^kb_[0-9a-f]{16}$/)

  // default selection follows active initialized library
  const sel0 = await host.post('/session/selection/get', { sessionId: 'session-one' })
  assert.equal(sel0.status, 200)
  assert.equal(sel0.json.enabled, true)
  assert.equal(sel0.json.libraryId, idB)
  assert.equal(sel0.json.library.id, idB)
  assert.equal(sel0.json.libraries.length, 2)

  // select library A for this session; persisted in registry.sessions
  const selA = await host.post('/session/selection/set', { sessionId: 'session-one', libraryId: idA })
  assert.equal(selA.status, 200, selA.text.slice(0, 300))
  assert.equal(selA.json.enabled, true)
  assert.equal(selA.json.libraryId, idA)
  const registryDisk = JSON.parse(await readFile(join(lab.temp, 'settings', 'libraries.json'), 'utf8'))
  assert.equal(registryDisk.sessions['session-one'].libraryId, idA)
  assert.equal(registryDisk.version, 1)

  // bridge routes by scope.sessionId/libraryId and records merged turn sources.
  const service = host.state.services.no996KnowledgeV1
  const r1 = await service.searchAuthorized('ALPHA-TOKEN', { limit: 5, scope: { sessionId: 'session-one', turn: 7, libraryId: idA } })
  assert.equal(r1.available, true)
  assert.equal(r1.libraryId, idA)
  assert.equal(r1.libraryName, 'lib-a')
  assert.ok(r1.items.length >= 1)
  assert.equal(r1.items[0].libraryId, idA)
  assert.equal(r1.items[0].libraryName, 'lib-a')
  const rBeta = await service.searchAuthorized('BETA-TOKEN', { limit: 5, scope: { sessionId: 'session-one', turn: 7 } })
  assert.equal(rBeta.available, true)
  assert.equal(rBeta.libraryId, idA, 'session selection still routes to A')
  assert.deepEqual(rBeta.items, [], 'B content is not visible through A')
  const r2 = await service.searchAuthorized('内容', { limit: 5, sessionId: 'session-one', turn: 7 })
  assert.equal(r2.available, true)
  assert.equal(r2.libraryId, idA)
  assert.ok(r2.items.length >= 1)
  const sources = service.getTurnSources('session-one', 7)
  assert.equal(sources.libraryName, 'lib-a')
  assert.ok(sources.items.length >= 1)
  assert.ok(sources.items.every((item) => item.libraryId === idA && item.libraryName === 'lib-a'))
  const sourcesHttp = await host.post('/session/sources', { sessionId: 'session-one', turn: 7 })
  assert.equal(sourcesHttp.status, 200)
  assert.equal(sourcesHttp.json.sessionId, 'session-one')
  assert.equal(sourcesHttp.json.turn, 7)
  assert.equal(sourcesHttp.json.libraryName, 'lib-a')
  assert.ok(sourcesHttp.json.items.length >= 1)
  assert.ok(typeof sourcesHttp.json.at === 'string')
  const emptySources = await host.post('/session/sources', { sessionId: 'session-one', turn: 999 })
  assert.deepEqual(emptySources.json.items, [])

  // resolveAuthorized accepts scope.sessionId/turn and routes to A; ref libraryId mismatch fails closed.
  const resolved = await service.resolveAuthorized('a.md', { scope: { sessionId: 'session-one', turn: 7 } })
  assert.equal(resolved.available, true)
  assert.equal(resolved.libraryId, idA)
  assert.equal(resolved.libraryName, 'lib-a')
  const resolvedWrong = await service.resolveAuthorized({ rel: 'a.md', libraryId: idB }, { scope: { sessionId: 'session-one', turn: 7 } })
  assert.equal(resolvedWrong.available, false)
  assert.equal(resolvedWrong.reason, 'LIBRARY_CHANGED')
  // top-level libraryId also routes without a session selection.
  const viaTop = await service.searchAuthorized('ALPHA-TOKEN', { libraryId: idA, sessionId: 'session-one', turn: 8 })
  assert.equal(viaTop.available, true)
  assert.equal(viaTop.libraryId, idA)

  // binding get keeps old fields and adds enabled/libraryId/libraryName; service binding matches.
  const bindingSet = await host.post('/session/binding/set', { sessionId: 'session-one', pinned: ['a.md'] })
  assert.equal(bindingSet.status, 200, bindingSet.text.slice(0, 300))
  const bindingGet = await host.post('/session/binding/get', { sessionId: 'session-one' })
  assert.equal(bindingGet.status, 200)
  assert.equal(bindingGet.json.binding.pinned[0], 'a.md')
  assert.equal(bindingGet.json.enabled, true)
  assert.equal(bindingGet.json.libraryId, idA)
  assert.equal(bindingGet.json.libraryName, 'lib-a')
  const serviceBinding = await service.getSessionBinding('session-one')
  assert.equal(serviceBinding.available, true)
  assert.equal(serviceBinding.enabled, true)
  assert.equal(serviceBinding.libraryId, idA)
  assert.equal(serviceBinding.libraryName, 'lib-a')
  assert.deepEqual(serviceBinding.pinned, ['a.md'])

  // disabling selection -> SESSION_DISABLED everywhere.
  const disabled = await host.post('/session/selection/set', { sessionId: 'session-one', enabled: false })
  assert.equal(disabled.status, 200)
  assert.equal(disabled.json.enabled, false)
  const deniedSearch = await service.searchAuthorized('ALPHA-TOKEN', { scope: { sessionId: 'session-one', turn: 9 } })
  assert.equal(deniedSearch.available, false)
  assert.equal(deniedSearch.reason, 'SESSION_DISABLED')
  assert.deepEqual(deniedSearch.items, [])
  const deniedResolve = await service.resolveAuthorized('a.md', { scope: { sessionId: 'session-one' } })
  assert.equal(deniedResolve.available, false)
  assert.equal(deniedResolve.reason, 'SESSION_DISABLED')
  const deniedBinding = await service.getSessionBinding('session-one')
  assert.equal(deniedBinding.available, true)
  assert.equal(deniedBinding.enabled, false)
  assert.equal(deniedBinding.reason, 'SESSION_DISABLED')
  // legacy no-session call still uses the active library and old item shape.
  const legacy = await service.searchAuthorized('BETA-TOKEN')
  assert.equal(legacy.available, true)
  assert.equal(legacy.libraryId, idB)
  assert.deepEqual(Object.keys(legacy.items[0]).sort(), ['excerpt', 'hash', 'id', 'rel', 'revision', 'title'])

  // unknown/uninitialized selection validation
  assert.equal((await host.post('/session/selection/set', { sessionId: 'session-one', libraryId: 'kb_missing' })).status, 404)
  const rootC = join(lab.temp, 'lib-c')
  await mkdir(rootC, { recursive: true })
  const configuredC = await host.post('/config', { dataRoot: rootC })
  assert.equal(configuredC.status, 200)
  const listedC = await host.get('/libraries')
  const idC = listedC.json.libraries.find((lib) => lib.root === rootC).id
  const uninitSelect = await host.post('/session/selection/set', { sessionId: 'session-two', libraryId: idC })
  assert.equal(uninitSelect.status, 409)
  assert.equal(uninitSelect.json.error.code, 'LIBRARY_NOT_INITIALIZED')

  // activate / rename / remove
  const activated = await host.post('/libraries/activate', { id: idA })
  assert.equal(activated.status, 200, activated.text.slice(0, 300))
  assert.equal(activated.json.root, rootA)
  assert.equal(activated.json.libraryId, idA)
  const renamed = await host.post('/libraries/rename', { id: idA, name: 'A 库重命名' })
  assert.deepEqual(renamed.json, { ok: true })
  const afterRename = await host.get('/libraries')
  assert.equal(afterRename.json.libraries.find((lib) => lib.id === idA).name, 'A 库重命名')
  const removed = await host.post('/libraries/remove', { id: idB })
  assert.deepEqual(removed.json, { ok: true })
  const afterRemove = await host.get('/libraries')
  assert.equal(afterRemove.json.libraries.some((lib) => lib.id === idB), false)
  assert.equal(await exists(join(rootB, 'b.md')), true, 'remove never deletes library files')
  assert.equal(await exists(join(rootB, '.no996', 'knowledge-state.json')), true)

  // legacy /bootstrap/confirm still works and persists binding in the active library.
  const legacyRoot = join(lab.temp, 'legacy-lib')
  const legacyBoot = await bootstrapLibrary(host, { dataRoot: legacyRoot })
  assert.equal(legacyBoot.initialized, true)
  assert.equal(legacyBoot.structure, 'standard')
  assert.equal(legacyBoot.mode, 'readwrite')
})
