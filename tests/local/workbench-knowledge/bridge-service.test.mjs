/**
 * M2 knowledge bridge — isolated Host checks for the optional in-process
 * `no996KnowledgeV1` service (authorized read-only search/resolve, restricted
 * pending collection, change notifications, rebind and dispose).
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/bridge-service.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, exists, loadKnowledgeHost, mkdir, readFile, readState, readdir, rename, rm,
  setEnv, waitFor, waitMeta, writeFile,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()
const sha256 = (value) => createHash('sha256').update(value).digest('hex')
const SERVICE_NAME = 'no996KnowledgeV1'

function serviceOf(host) {
  const service = host.state.services?.[SERVICE_NAME]
  assert.ok(service, `ctx.provide(${SERVICE_NAME}) registered the internal service`)
  return service
}

async function setup(t, prefix = 'no996-kb-bridge-') {
  const lab = await createLab(t, prefix)
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates: true })
  return { lab, host, dataRoot, temp: lab.temp }
}

async function createDoc(host, dir, name, content) {
  const res = await host.post('/document/create', { dir, name, content })
  assert.equal(res.status, 200, `create ${dir}/${name} failed: ${res.status} ${res.text.slice(0, 300)}`)
  return res.json
}

test('apply provides no996KnowledgeV1 in-process only; HTTP routes stay unchanged; dispose releases the service', async (t) => {
  const { lab, host, temp } = await setup(t, 'no996-kb-bridge-wire-')
  assert.deepEqual(host.state.provideCalls, [SERVICE_NAME], 'apply registers exactly one internal service')
  const service = serviceOf(host)
  assert.equal(hostModule.BRIDGE_SERVICE, SERVICE_NAME)
  assert.equal(hostModule.KNOWLEDGE_BRIDGE_SERVICE, SERVICE_NAME)
  assert.equal(typeof hostModule.createKnowledgeBridge, 'function')
  assert.equal(service.version, 1)
  for (const method of ['searchAuthorized', 'resolveAuthorized', 'offerCollection', 'onChange', 'search', 'resolve']) {
    assert.equal(typeof service[method], 'function', `service.${method} is callable`)
  }
  // The existing HTTP surface is untouched and the bridge is NOT exposed as a route.
  assert.equal((await host.get('/meta')).status, 200)
  assert.equal((await host.post('/search', { query: 'x' })).status, 200)
  for (const probe of ['/service', '/bridge', '/searchAuthorized', '/resolveAuthorized', '/offerCollection', '/search-authorized', '/resolve']) {
    const res = await host.get(probe)
    assert.equal(res.status, 404, `GET ${probe} must stay unknown (not an HTTP route)`)
    assert.ok(!res.text.includes('searchAuthorized'), 'no internal method name leaks through HTTP')
  }
  assert.equal((await host.post('/offerCollection', { turnKey: 'x' })).status, 404, 'offerCollection is not an HTTP route')
  assert.equal((await host.post('/resolveAuthorized', { rel: 'x' })).status, 404)

  // createKnowledgeServer also exposes the same in-process service for isolated tests.
  const factory = hostModule.createKnowledgeServer({
    config: { dataRoot: join(temp, 'factory-library') },
    env: { NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'factory-settings'), DSH_HOME: join(temp, 'factory-home') },
    watch: false,
  })
  await factory.ready
  assert.ok(factory.service, 'createKnowledgeServer exposes .service')
  assert.equal(typeof factory.service.searchAuthorized, 'function')
  const factorySearch = await factory.service.searchAuthorized('x')
  assert.equal(factorySearch.available, false)
  assert.equal(factorySearch.reason, 'ROOT_MISSING')
  assert.deepEqual(factorySearch.items, [])
  factory.close()

  // ctx.provide release + controller dispose: the captured service degrades honestly.
  host.dispose()
  assert.equal(host.state.services[SERVICE_NAME], undefined, 'ctx.provide service is released on unmount')
  const afterSearch = await service.searchAuthorized('任何词')
  assert.equal(afterSearch.available, false)
  assert.equal(afterSearch.reason, 'LIBRARY_DISPOSED')
  assert.deepEqual(afterSearch.items, [])
  const afterResolve = await service.resolveAuthorized('06-知识与方法论/任意.md')
  assert.equal(afterResolve.available, false)
  assert.equal(afterResolve.reason, 'LIBRARY_DISPOSED')
  const afterOffer = await service.offerCollection({ turnKey: 'after-dispose', sessionId: 's', content: '停用后不能写入。', sources: [] })
  assert.equal(afterOffer.ok, false)
  assert.equal(afterOffer.duplicate, false)
  assert.equal(afterOffer.status, 'rejected')
  assert.equal(afterOffer.error.code, 'LIBRARY_DISPOSED')
  const lateUnsub = service.onChange(() => {})
  assert.equal(typeof lateUnsub, 'function')
  lateUnsub()
})

test('searchAuthorized: formal scanned docs only (no archive/inbox/private/unreadable), scope filters, limit, safe errors', async (t) => {
  const { lab, host, dataRoot, temp } = await setup(t, 'no996-kb-bridge-search-')
  const service = serviceOf(host)
  const project = (await host.post('/project/create', { name: '官网改版', category: '04-客户交付', goal: '上线新官网', next: '评审首页' })).json.project
  const projectDoc = await createDoc(host, `${project.rel}/02-项目资料`, '需求清单', '# 需求清单\n星河项目资料：琥珀灯塔项目专属。')
  const formalA = await createDoc(host, '06-知识与方法论', '本地优先原则', '# 本地优先原则\n我们采用琥珀灯塔策略：资料先落本地，再按需共享。')
  const formalB = await createDoc(host, '01-关于我', '个人偏好', '# 个人偏好\n写作偏好：表达简洁，琥珀灯塔示例。')
  const nameOnly = await createDoc(host, '01-关于我', '琥珀灯塔命名由来.md', '# 命名由来\n这一篇只有文件名包含关键词，正文没有那四个字。')
  const inboxDoc = await createDoc(host, '03-收集箱/03-聊天记录', '待审摘录', '# 待审摘录\n琥珀灯塔待确认摘录，不应自动成为正式知识。')
  const archiveDoc = await createDoc(host, '10-历史归档/04-旧版本文档', '旧版方案', '# 旧版方案\n琥珀灯塔历史归档内容。')
  // Private metadata and non-document / oversized files must never be served.
  await writeFile(join(dataRoot, '.no996', 'secret-notes.md'), '# 私有元数据\n琥珀灯塔私密暗号。')
  await writeFile(join(dataRoot, '07-内容资产', '图片.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]))
  await writeFile(join(dataRoot, '06-知识与方法论', '超大文档.md'), `# 超大文档\n琥珀灯塔${'长'.repeat(1024 * 1024 + 32)}`)
  // Canary outside the library must never be readable or leaked.
  const outsideFile = join(temp, 'outside-secret.md')
  await writeFile(outsideFile, '# 外部机密\n琥珀灯塔 OUTSIDE-BRIDGE-7731')
  await host.post('/sync')

  const meta = (await host.get('/meta')).json
  const result = await service.searchAuthorized('琥珀灯塔')
  assert.equal(result.available, true)
  assert.equal(result.items.length, 4, `expected 4 formal scanned docs, got ${JSON.stringify(result.items.map((i) => i.rel))}`)
  assert.equal(result.libraryId, meta.libraryId)
  assert.equal(result.revision, meta.revision)
  const rels = result.items.map((item) => item.rel)
  assert.ok(rels.includes(projectDoc.rel) && rels.includes(formalA.rel) && rels.includes(formalB.rel))
  // Name-only hit has no content match but is still found through its title (title has no keyword, rel does).
  assert.ok(rels.includes(nameOnly.rel), 'filename/rel hit is included')
  for (const excluded of [inboxDoc.rel, archiveDoc.rel]) {
    assert.ok(!rels.includes(excluded), `default search excludes ${excluded}`)
  }
  assert.ok(!rels.some((rel) => rel.includes('.no996') || rel.endsWith('.png') || rel.endsWith('超大文档.md')), 'private/binary/oversized files excluded')
  const json = JSON.stringify(result)
  assert.ok(!json.includes('.no996'), 'no private metadata path in result')
  assert.ok(!json.includes(dataRoot) && !json.includes(temp), 'no absolute path leaks in search result')
  assert.ok(!json.includes('OUTSIDE-BRIDGE-7731'), 'outside content never leaks')

  const itemA = result.items.find((item) => item.rel === formalA.rel)
  assert.deepEqual(Object.keys(itemA).sort(), ['excerpt', 'hash', 'id', 'rel', 'revision', 'title'])
  assert.equal(itemA.id, `kb:${formalA.rel}`)
  assert.equal(itemA.rel, formalA.rel)
  assert.equal(itemA.title, '本地优先原则')
  assert.ok(itemA.excerpt.includes('琥珀灯塔'), 'excerpt shows the matched context')
  assert.equal(itemA.hash, sha256(Buffer.from('# 本地优先原则\n我们采用琥珀灯塔策略：资料先落本地，再按需共享。')))
  assert.equal(itemA.hash, sha256(await readFile(join(dataRoot, ...formalA.rel.split('/')))))
  assert.equal(itemA.revision, meta.revision)
  const nameItem = result.items.find((item) => item.rel === nameOnly.rel)
  assert.ok(nameItem.excerpt.startsWith(`${nameOnly.rel} · `), 'name-only hit excerpt is relative to the library')

  // Scope: rel prefix, multiple prefixes, projectId, explicit pending inbox.
  const byProjectPrefix = await service.searchAuthorized('琥珀灯塔', { scope: '04-业务项目' })
  assert.deepEqual(byProjectPrefix.items.map((i) => i.rel), [projectDoc.rel])
  const byProjectId = await service.searchAuthorized('琥珀灯塔', { scope: { projectId: project.id } })
  assert.deepEqual(byProjectId.items.map((i) => i.rel), [projectDoc.rel])
  const byProjectIds = await service.searchAuthorized('琥珀灯塔', { scope: { projectIds: [project.id] } })
  assert.deepEqual(byProjectIds.items.map((i) => i.rel), [projectDoc.rel])
  const byPrefixes = await service.searchAuthorized('琥珀灯塔', { scope: { relPrefix: ['06-知识与方法论', '01-关于我'] } })
  assert.deepEqual(byPrefixes.items.map((i) => i.rel).sort(), [formalA.rel, formalB.rel, nameOnly.rel].sort())
  const byAliasPrefix = await service.searchAuthorized('琥珀灯塔', { scope: { prefix: '06-知识与方法论' } })
  assert.deepEqual(byAliasPrefix.items.map((i) => i.rel), [formalA.rel])
  const byPrefixArray = await service.searchAuthorized('琥珀灯塔', { scope: ['06-知识与方法论'] })
  assert.deepEqual(byPrefixArray.items.map((i) => i.rel), [formalA.rel])
  const unknownProject = await service.searchAuthorized('琥珀灯塔', { scope: { projectId: 'prj_missing' } })
  assert.equal(unknownProject.available, true)
  assert.deepEqual(unknownProject.items, [])
  const archiveScope = await service.searchAuthorized('琥珀灯塔', { scope: '10-历史归档' })
  assert.equal(archiveScope.available, true)
  assert.deepEqual(archiveScope.items, [], 'archive is never returned even when explicitly scoped')
  const inboxDefault = await service.searchAuthorized('待确认摘录')
  assert.ok(!inboxDefault.items.some((i) => i.rel === inboxDoc.rel), 'pending inbox excluded by default')
  const inboxScoped = await service.searchAuthorized('待确认摘录', { scope: '03-收集箱/03-聊天记录' })
  assert.deepEqual(inboxScoped.items.map((i) => i.rel), [inboxDoc.rel], 'explicit inbox scope can surface pending notes')
  const inboxIncluded = await service.searchAuthorized('琥珀灯塔', { scope: { includeInbox: true } })
  assert.ok(inboxIncluded.items.some((i) => i.rel === inboxDoc.rel))
  assert.ok(!inboxIncluded.items.some((i) => i.rel === archiveDoc.rel), 'includeInbox still excludes archive')
  const emptyScope = await service.searchAuthorized('琥珀灯塔', { scope: {} })
  assert.equal(emptyScope.items.length, 4, 'empty scope falls back to the default formal scope')
  for (const badScope of ['../outside.md', { relPrefix: '../../outside' }, { relPrefix: ['.no996'] }, { projectId: 7 }, { includeInbox: 'yes' }, 42]) {
    const res = await service.searchAuthorized('琥珀灯塔', { scope: badScope })
    assert.equal(res.available, true)
    assert.deepEqual(res.items, [], `invalid scope ${JSON.stringify(badScope)} fails closed`)
    assert.equal(res.reason, 'INVALID_SCOPE')
    assert.ok(!JSON.stringify(res).includes(temp))
  }

  // Limits: default 5, explicit clamp, junk falls back to default.
  for (let i = 0; i < 7; i += 1) {
    await createDoc(host, '09-复盘与成长/01-每日记录', `批量命中-${i}`, `# 批量命中 ${i}\n批量关键词BATCHKW 第 ${i} 条。`)
  }
  await host.post('/sync')
  const defaultLimit = await service.searchAuthorized('BATCHKW')
  assert.equal(defaultLimit.items.length, 5, 'default limit is 5')
  const limit2 = await service.searchAuthorized('BATCHKW', { limit: 2 })
  assert.equal(limit2.items.length, 2)
  const limitBig = await service.searchAuthorized('BATCHKW', { limit: 100000 })
  assert.equal(limitBig.items.length, 7, 'generous limit returns all matches, clamped high')
  const limitZero = await service.searchAuthorized('BATCHKW', { limit: 0 })
  assert.equal(limitZero.items.length, 1, 'zero is clamped to one')
  const limitJunk = await service.searchAuthorized('BATCHKW', { limit: 'not-a-number' })
  assert.equal(limitJunk.items.length, 5, 'invalid limit falls back to default')
  // Items expose current library revision on all hits.
  const currentRevision = (await host.get('/meta')).json.revision
  for (const item of limitBig.items) assert.equal(item.revision, currentRevision)

  // Malformed queries and hostile options never throw or leak.
  for (const [query, options] of [
    [undefined, undefined], [null, {}], [123, {}], [{}, {}], ['', {}], ['   ', {}], ['.*((', { limit: 3 }],
    ['琥珀灯塔', null], ['琥珀灯塔', 'not-an-object'], ['琥珀灯塔', { limit: NaN }],
  ]) {
    const res = await service.searchAuthorized(query, options)
    assert.equal(res.available, true, `query ${JSON.stringify(query)} degrades to an empty available result`)
    assert.ok(Array.isArray(res.items))
    for (const item of res.items) assert.ok(typeof item.excerpt === 'string')
  }
  assert.deepEqual((await service.searchAuthorized('.*((')).items, [])
  assert.ok(!JSON.stringify(await service.searchAuthorized('琥珀灯塔 OUTSIDE')).includes('OUTSIDE-BRIDGE-7731'))
  // Alias behaves identically.
  const alias = await service.search('BATCHKW', { limit: 1 })
  assert.equal(alias.items.length, 1)
  assert.equal(alias.items[0].id, defaultLimit.items[0].id)
})

test('searchAuthorized/resolveAuthorized report available:false with stable reasons while uninitialized', async (t) => {
  const lab = await createLab(t, 'no996-kb-bridge-uninit-')
  const dataRoot = join(lab.temp, 'empty-but-present-root')
  await mkdir(dataRoot, { recursive: true })
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  const service = serviceOf(host)
  const search = await service.searchAuthorized('任何词')
  assert.equal(search.available, false)
  assert.equal(search.reason, 'NOT_INITIALIZED')
  assert.deepEqual(search.items, [])
  const resolve = await service.resolveAuthorized('06-知识与方法论/任意.md')
  assert.equal(resolve.available, false)
  assert.equal(resolve.reason, 'NOT_INITIALIZED')
})

test('resolveAuthorized: live content sha256, revision from library, missing/deleted/archive/traversal unavailable', async (t) => {
  const { host, dataRoot, temp } = await setup(t, 'no996-kb-bridge-resolve-')
  const service = serviceOf(host)
  const rel = '06-知识与方法论/本地优先原则.md'
  const v1 = '# 本地优先原则\n第一版：琥珀灯塔。'
  const created = await createDoc(host, '06-知识与方法论', '本地优先原则', v1)
  assert.equal(created.rel, rel)
  const meta1 = (await host.get('/meta')).json

  const byId = await service.resolveAuthorized(`kb:${rel}`)
  assert.equal(byId.available, true)
  assert.equal(byId.id, `kb:${rel}`)
  assert.equal(byId.rel, rel)
  assert.equal(byId.title, '本地优先原则')
  assert.equal(byId.hash, sha256(v1))
  assert.equal(byId.revision, meta1.revision)
  assert.equal(byId.libraryId, meta1.libraryId)
  const byRel = await service.resolveAuthorized(rel)
  assert.equal(byRel.available, true)
  assert.equal(byRel.hash, byId.hash)
  const byObject = await service.resolveAuthorized({ id: byId.id, rel })
  assert.equal(byObject.available, true)
  assert.equal(byObject.hash, byId.hash)
  const alias = await service.resolve({ id: `kb:${rel}` })
  assert.equal(alias.available, true)
  assert.equal(alias.hash, byId.hash)
  const withLib = await service.resolveAuthorized({ rel, libraryId: meta1.libraryId })
  assert.equal(withLib.available, true)
  const wrongLib = await service.resolveAuthorized({ rel, libraryId: 'kb_other_library' })
  assert.equal(wrongLib.available, false)
  assert.equal(wrongLib.reason, 'LIBRARY_CHANGED')

  // Real-time hash: external edit without any reconcile/notification already shows the new hash.
  const filePath = join(dataRoot, ...rel.split('/'))
  const v2 = '# 本地优先原则\n第二版：外部编辑器直接修改。'
  await writeFile(filePath, v2)
  const live = await service.resolveAuthorized(rel)
  assert.equal(live.available, true)
  assert.equal(live.hash, sha256(v2))
  assert.notEqual(live.hash, byId.hash, 'hash changes immediately with file content')
  assert.equal(live.revision, meta1.revision, 'revision stays the current indexed library revision until reconcile')

  // Search also reads current content and hashes the live bytes.
  const liveSearch = await service.searchAuthorized('外部编辑器直接修改')
  const liveItem = liveSearch.items.find((item) => item.rel === rel)
  assert.ok(liveItem, 'search sees externally edited content even before reconcile')
  assert.equal(liveItem.hash, sha256(v2))
  assert.equal(liveItem.revision, meta1.revision)

  // Reconcile bumps library revision; resolve reflects the new revision.
  assert.equal((await host.post('/sync')).status, 200)
  const meta2 = (await host.get('/meta')).json
  assert.ok(meta2.revision > meta1.revision)
  const afterSync = await service.resolveAuthorized(rel)
  assert.equal(afterSync.available, true)
  assert.equal(afterSync.revision, meta2.revision)
  assert.equal(afterSync.hash, sha256(v2))

  // External deletion without reconcile: unavailable immediately.
  await rm(filePath)
  const gone = await service.resolveAuthorized(rel)
  assert.equal(gone.available, false)
  assert.equal(gone.reason, 'NOT_FOUND')
  assert.equal(typeof gone.hash, 'undefined')
  await host.post('/sync')
  const goneIndexed = await service.resolveAuthorized(rel)
  assert.equal(goneIndexed.available, false)
  assert.equal(goneIndexed.reason, 'NOT_INDEXED')

  // Recreate + soft delete through the Host: deleted document is unavailable.
  await writeFile(filePath, v1)
  await host.post('/sync')
  assert.equal((await service.resolveAuthorized(rel)).available, true)
  const deleted = await host.post('/document/delete', { rel, confirm: true })
  assert.equal(deleted.status, 200)
  assert.equal(deleted.json.trashed, true)
  const afterDelete = await service.resolveAuthorized(rel)
  assert.equal(afterDelete.available, false)
  assert.ok(['NOT_INDEXED', 'NOT_FOUND'].includes(afterDelete.reason))

  // Archived documents are never resolvable, and an old path moved into the archive stops resolving too.
  const beforeArchive = '06-知识与方法论/待归档.md'
  const archDoc = await createDoc(host, '06-知识与方法论', '待归档', '# 待归档\n琥珀灯塔归档前。')
  assert.equal(archDoc.rel, beforeArchive)
  assert.equal((await service.resolveAuthorized(beforeArchive)).available, true)
  const moved = await host.post('/document/move', { rel: beforeArchive, toDir: '10-历史归档/04-旧版本文档', newName: '已归档.md' })
  assert.equal(moved.status, 200, moved.text.slice(0, 300))
  const archivedRel = moved.json.rel
  assert.ok(archivedRel.startsWith('10-历史归档/'))
  const oldRef = await service.resolveAuthorized(beforeArchive)
  assert.equal(oldRef.available, false)
  const archiveRef = await service.resolveAuthorized(archivedRel)
  assert.equal(archiveRef.available, false)
  assert.equal(archiveRef.reason, 'ARCHIVED')
  // A directly written archive doc is also refused even if the index knows it.
  await createDoc(host, '10-历史归档/01-已结束项目', '直接归档', '# 直接归档\n琥珀灯塔。')
  await host.post('/sync')
  assert.equal((await service.resolveAuthorized('10-历史归档/01-已结束项目/直接归档.md')).available, false)

  // Binary file in docs is not resolvable as a document.
  await writeFile(join(dataRoot, '07-内容资产', '图片.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  await host.post('/sync')
  const binRef = await service.resolveAuthorized('07-内容资产/图片.png')
  assert.equal(binRef.available, false)
  assert.equal(binRef.reason, 'NOT_DOCUMENT')

  // Traversal, absolute paths, private metadata, outside files, malformed refs: unavailable, no throw, no path leak.
  const outsideFile = join(temp, 'outside-resolve.md')
  await writeFile(outsideFile, '# 外部\n不可读取。')
  const badRefs = [
    '../outside-resolve.md', '06-知识与方法论/../../outside-resolve.md', outsideFile,
    join(dataRoot, rel), '.no996/knowledge-state.json', '06-知识与方法论/.no996/x.md',
    '.git/config', '00-总控台/node_modules/x.md', '\\\\server\\share\\x.md', '//server/share/x.md',
    '', '   ', 'kb:', 'kb:   ', null, undefined, 123, true, [], {}, { id: 5 }, { rel: 42 }, { ref: null },
    '06-知识与方法论/不存在.md',
  ]
  for (const bad of badRefs) {
    const res = await service.resolveAuthorized(bad)
    assert.equal(res.available, false, `resolve ${JSON.stringify(bad)} must be unavailable`)
    assert.equal(typeof res.reason, 'string')
    assert.equal(typeof res.hash, 'undefined')
    assert.ok(!JSON.stringify(res).includes(temp), 'resolve refusal never leaks absolute temp paths')
  }
})

test('offerCollection: pending-only write under 03-收集箱/03-聊天记录, idempotent memory:<turnKey>, metadata limited to sources, reflects state.offers', async (t) => {
  const { host, dataRoot, temp } = await setup(t, 'no996-kb-bridge-offer-')
  const service = serviceOf(host)
  const sourceDoc = await createDoc(host, '06-知识与方法论', '本地优先原则', '# 本地优先原则\n琥珀灯塔策略。')
  const sourceSearch = await service.searchAuthorized('琥珀灯塔')
  const sourceItem = sourceSearch.items.find((item) => item.rel === sourceDoc.rel)
  assert.ok(sourceItem)
  const before = (await host.get('/meta')).json
  const inboxDir = join(dataRoot, '03-收集箱', '03-聊天记录')
  const filesBefore = (await readdir(inboxDir)).sort()

  const turnKey = 'space-1:workspace-1:session-1:turn-7:msg-0001'
  const payload = {
    turnKey,
    sessionId: 'session-0001',
    title: '官网改版/评审会议纪要?',
    content: '目标：六月底上线新官网。\n结果：评审通过首页方案。\n未完成：交付排期待确认。',
    sources: [
      { id: sourceItem.id, rel: sourceItem.rel, hash: sourceItem.hash, title: sourceItem.title, revision: sourceItem.revision, excerpt: 'must-be-dropped' },
      { kind: 'memory', id: 'mem_abc123', version: 1, title: '来源记忆' },
      { id: 'kb:04-业务项目/仅引用.md', hash: 'f'.repeat(64), title: '仅引用' },
    ],
    reason: 'execution-summary',
  }
  const first = await service.offerCollection(payload)
  assert.equal(first.ok, true, JSON.stringify(first))
  assert.equal(first.duplicate, false)
  assert.equal(first.status, 'pending')
  assert.equal(first.libraryId, before.libraryId)
  assert.ok(first.revision > before.revision, 'new pending doc increments library revision')
  assert.ok(first.rel.startsWith('03-收集箱/03-聊天记录/'), `offer target stays in 03: ${first.rel}`)
  assert.ok(first.rel.endsWith('.md'))
  const fileName = first.rel.slice('03-收集箱/03-聊天记录/'.length)
  assert.ok(!fileName.includes('/') && !fileName.includes('\\') && !fileName.includes('..'), 'filename is a single safe segment')
  const absPath = join(dataRoot, ...first.rel.split('/'))
  assert.equal(await exists(absPath), true, 'pending note exists only under 03-收集箱')
  assert.equal(await exists(join(temp, 'evil')), false)
  const text = await readFile(absPath, 'utf8')
  assert.match(text, /^---\r?\n/)
  assert.match(text, /\nstatus: pending\r?\n/)
  assert.match(text, /\nsource: memory-collection\r?\n/)
  assert.ok(text.includes(payload.content), 'short excerpt content is recorded')
  assert.match(text, /\nsources: \[\{/, 'source metadata is recorded')
  assert.ok(!text.includes('must-be-dropped'), 'unknown source fields are not persisted')
  // Only the allowed source metadata keys survive, in state.offers and on disk.
  const stateAfter = await readState(dataRoot)
  const key = `memory:${turnKey}`
  const offer = stateAfter.offers[key]
  assert.ok(offer, 'state.offers reflects the bridge collection under memory:<turnKey>')
  assert.equal(offer.rel, first.rel)
  assert.equal(offer.status, 'pending')
  assert.equal(offer.sessionId, 'session-0001')
  assert.equal(offer.turnKey, turnKey)
  const kbSource = offer.sources.find((source) => source.rel === sourceItem.rel)
  assert.deepEqual(Object.keys(kbSource).sort(), ['hash', 'id', 'rel', 'title'])
  assert.equal(kbSource.hash, sourceItem.hash)
  const memorySource = offer.sources.find((source) => source.id === 'mem_abc123')
  assert.deepEqual(Object.keys(memorySource).sort(), ['id', 'title'])
  assert.equal(memorySource.title, '来源记忆')
  assert.ok(stateAfter.docs[first.rel], 'pending note is scanned into docs as an inbox document')
  // Pending note is never auto-confirmed: default authorized search excludes it, explicit inbox scope finds it.
  const searchDefault = await service.searchAuthorized('评审通过首页方案')
  assert.ok(!searchDefault.items.some((item) => item.rel === first.rel), 'pending collection is not formal knowledge by default')
  const searchInbox = await service.searchAuthorized('评审通过首页方案', { scope: '03-收集箱/03-聊天记录' })
  assert.ok(searchInbox.items.some((item) => item.rel === first.rel))
  // Persisted state reflects pending: no status field is auto-promoted.
  assert.equal((await readState(dataRoot)).offers[key].status, 'pending')

  // Second offer for the same turnKey: duplicate, same rel, no new file, bytes untouched.
  const filesAfterFirst = (await readdir(inboxDir)).sort()
  assert.equal(filesAfterFirst.length, filesBefore.length + 1)
  const second = await service.offerCollection({ ...payload, title: '完全不同的标题', content: '不同的摘记内容，不应覆盖。' })
  assert.equal(second.ok, true)
  assert.equal(second.duplicate, true)
  assert.equal(second.rel, first.rel)
  assert.equal(second.status, 'pending')
  assert.equal(second.revision, first.revision)
  assert.deepEqual((await readdir(inboxDir)).sort(), filesAfterFirst, 'duplicate writes no second file')
  assert.equal(await readFile(absPath, 'utf8'), text, 'existing pending note is never overwritten')
  // Trimmed turnKey resolves to the same dedupe key.
  const trimmed = await service.offerCollection({ ...payload, turnKey: `  ${turnKey}  ` })
  assert.equal(trimmed.ok, true)
  assert.equal(trimmed.duplicate, true)
  assert.equal(trimmed.rel, first.rel)
  // A different turnKey creates its own pending file.
  const otherTurn = await service.offerCollection({ ...payload, turnKey: 'turn-other-0002', title: '另一轮', content: '另一轮摘记。' })
  assert.equal(otherTurn.ok, true)
  assert.equal(otherTurn.duplicate, false)
  assert.notEqual(otherTurn.rel, first.rel)
  assert.equal((await readdir(inboxDir)).length, filesBefore.length + 2)

  // Reflects offers already present in state.offers (e.g. written through the old HTTP inbox/offer).
  const legacy = await host.post('/inbox/offer', {
    dedupeKey: 'memory:legacy-turn-9', title: '旧摘录', content: '旧入口写入的待确认摘录。', source: { kind: 'legacy' },
  })
  assert.equal(legacy.status, 200, legacy.text.slice(0, 200))
  const legacyRel = legacy.json.rel
  const dupLegacy = await service.offerCollection({ turnKey: 'legacy-turn-9', sessionId: 'session-legacy', content: '新的摘记内容', sources: [] })
  assert.equal(dupLegacy.ok, true)
  assert.equal(dupLegacy.duplicate, true)
  assert.equal(dupLegacy.rel, legacyRel)
  assert.equal(dupLegacy.status, 'pending')
  assert.equal(await readFile(join(dataRoot, ...legacyRel.split('/')), 'utf8').then((value) => value.includes('旧入口写入的待确认摘录')), true)

  // Adversarial title stays a safe single filename segment inside 03.
  const weird = await service.offerCollection({ turnKey: 'weird-title-1', sessionId: 's', title: '../../evil\\name<script>', content: '标题清洗测试。', sources: [] })
  assert.equal(weird.ok, true)
  assert.ok(weird.rel.startsWith('03-收集箱/03-聊天记录/'))
  const weirdName = weird.rel.slice('03-收集箱/03-聊天记录/'.length)
  assert.ok(!weirdName.includes('/') && !weirdName.includes('\\') && !weirdName.includes('..') && !/[<>:"|?*]/.test(weirdName))
  assert.equal(await exists(join(temp, 'evil')), false)
  assert.equal(await exists(join(temp, 'evil-name-script')), false)
  // Exactly 4000 code points accepted; every content is a short generated note.
  const maxContent = '字'.repeat(4000)
  const maxOk = await service.offerCollection({ turnKey: 'max-content-4000', sessionId: 's', content: maxContent, sources: [] })
  assert.equal(maxOk.ok, true)
  assert.ok((await readFile(join(dataRoot, ...maxOk.rel.split('/')), 'utf8')).includes(maxContent))
})

test('offerCollection validation: explicit structured errors, nothing written on rejection', async (t) => {
  const { host, dataRoot, temp } = await setup(t, 'no996-kb-bridge-invalid-')
  const service = serviceOf(host)
  const inboxDir = join(dataRoot, '03-收集箱', '03-聊天记录')
  const base = { turnKey: 'valid-turn', sessionId: 'session-1', title: '摘记', content: '短摘记内容。', sources: [] }
  const before = (await readdir(inboxDir)).sort()
  const stateBefore = await readFile(join(dataRoot, '.no996', 'knowledge-state.json'), 'utf8')
  const invalid = [
    [null, 'INVALID_INPUT'],
    ['not-an-object', 'INVALID_INPUT'],
    [[], 'INVALID_INPUT'],
    [{ ...base, turnKey: '' }, 'INVALID_TURN_KEY'],
    [{ ...base, turnKey: '   ' }, 'INVALID_TURN_KEY'],
    [{ ...base, turnKey: 123 }, 'INVALID_TURN_KEY'],
    [{ ...base, turnKey: 't'.repeat(201) }, 'INVALID_TURN_KEY'],
    [{ ...base, turnKey: 'bad\nturn' }, 'INVALID_TURN_KEY'],
    [{ ...base, sessionId: undefined }, 'INVALID_SESSION_ID'],
    [{ ...base, sessionId: '' }, 'INVALID_SESSION_ID'],
    [{ ...base, sessionId: 's'.repeat(201) }, 'INVALID_SESSION_ID'],
    [{ ...base, title: 123 }, 'INVALID_TITLE'],
    [{ ...base, title: 'x'.repeat(401) }, 'INVALID_TITLE'],
    [{ ...base, content: undefined }, 'INVALID_CONTENT'],
    [{ ...base, content: 42 }, 'INVALID_CONTENT'],
    [{ ...base, content: '   ' }, 'INVALID_CONTENT'],
    [{ ...base, content: 'bad\u0000content' }, 'INVALID_CONTENT'],
    [{ ...base, content: '字'.repeat(4001) }, 'CONTENT_TOO_LONG'],
    [{ ...base, sources: 'nope' }, 'INVALID_SOURCES'],
    [{ ...base, sources: undefined }, 'INVALID_SOURCES'],
    [{ ...base, sources: [null] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ title: '只有标题' }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ id: '' }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ id: 'x'.repeat(201) }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ rel: '../outside.md' }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ rel: '.no996/knowledge-state.json' }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ rel: '10-历史归档/旧.md' }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ rel: 42 }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ id: 'kb:x', hash: 'bad hash!' }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ id: 'kb:x', hash: 7 }] }, 'INVALID_SOURCES'],
    [{ ...base, sources: [{ id: 'kb:x', title: 9 }] }, 'INVALID_SOURCES'],
    [{ ...base, reason: 9 }, 'INVALID_REASON'],
    [{ ...base, reason: 'r'.repeat(401) }, 'INVALID_REASON'],
    [{ ...base, sources: Array.from({ length: 21 }, (_, index) => ({ id: `kb:x${index}` })) }, 'TOO_MANY_SOURCES'],
  ]
  for (const [input, code] of invalid) {
    const res = await service.offerCollection(input)
    assert.equal(res.ok, false, `input ${JSON.stringify(input)?.slice(0, 90)} must be rejected`)
    assert.equal(res.duplicate, false)
    assert.equal(res.status, 'rejected')
    assert.equal(res.error.code, code, `expected ${code}, got ${res.error.code}`)
    assert.equal(typeof res.error.message, 'string')
    assert.ok(res.error.message.length > 0)
    assert.ok(!JSON.stringify(res).includes(temp), 'validation error never leaks absolute paths')
  }
  assert.deepEqual((await readdir(inboxDir)).sort(), before, 'rejected offers create no files')
  assert.equal(await readFile(join(dataRoot, '.no996', 'knowledge-state.json'), 'utf8'), stateBefore, 'rejected offers leave state untouched')
  // 20 sources is the inclusive maximum and is accepted.
  const twenty = Array.from({ length: 20 }, (_, index) => ({ id: `kb:doc-${index}`, title: `来源 ${index}` }))
  const ok20 = await service.offerCollection({ ...base, turnKey: 'twenty-sources', sources: twenty })
  assert.equal(ok20.ok, true)
  assert.equal((await readState(dataRoot)).offers['memory:twenty-sources'].sources.length, 20)
})

test('offerCollection failures: uninitialized, missing root and read-only second instance refuse cleanly without writing', async (t) => {
  const lab = await createLab(t, 'no996-kb-bridge-refuse-')
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const payload = { turnKey: 'turn-refuse', sessionId: 'session-refuse', title: '不应写入', content: '不应写入收集箱的摘记。', sources: [] }

  // Uninitialized but present root.
  await mkdir(dataRoot, { recursive: true })
  const hostU = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(hostU, (m) => m.configured === true)
  const serviceU = serviceOf(hostU)
  const uninit = await serviceU.offerCollection(payload)
  assert.equal(uninit.ok, false)
  assert.equal(uninit.duplicate, false)
  assert.equal(uninit.status, 'rejected')
  assert.equal(uninit.error.code, 'NOT_INITIALIZED')
  assert.equal(await exists(join(dataRoot, '03-收集箱')), false, 'uninitialized refusal creates nothing')
  assert.equal(await exists(join(dataRoot, '.no996')), false, 'uninitialized refusal does not even create metadata')
  await hostU.close()

  // Initialized library held by host A; host B is the read-only second instance.
  const root2 = join(lab.temp, 'library2')
  const hostA = await lab.mount(hostModule, { config: { dataRoot: root2 } })
  await waitMeta(hostA, (m) => m.configured === true)
  await bootstrapLibrary(hostA, { includeTemplates: true })
  const doc = await createDoc(hostA, '06-知识与方法论', '原则', '# 原则\n琥珀灯塔原则。')
  const serviceA = serviceOf(hostA)
  const hostB = await lab.mount(hostModule, { config: { dataRoot: root2 } })
  const metaB = await waitMeta(hostB, (m) => m.configured === true && m.readOnly === true)
  assert.ok(metaB.lockConflict, 'second instance is a read-only lock contender')
  const serviceB = serviceOf(hostB)
  const inboxB = join(root2, '03-收集箱', '03-聊天记录')
  const inboxBefore = (await readdir(inboxB)).sort()
  const stateBefore = await readFile(join(root2, '.no996', 'knowledge-state.json'), 'utf8')

  const bSearch = await serviceB.searchAuthorized('琥珀灯塔')
  assert.equal(bSearch.available, false)
  assert.equal(bSearch.reason, 'LIBRARY_LOCKED')
  assert.deepEqual(bSearch.items, [])
  const bResolve = await serviceB.resolveAuthorized(doc.rel)
  assert.equal(bResolve.available, false)
  assert.equal(bResolve.reason, 'LIBRARY_LOCKED')
  const bOffer = await serviceB.offerCollection({ ...payload, turnKey: 'readonly-turn' })
  assert.equal(bOffer.ok, false)
  assert.equal(bOffer.duplicate, false)
  assert.equal(bOffer.error.code, 'LIBRARY_LOCKED')
  assert.equal(bOffer.error.status, 423)
  assert.deepEqual((await readdir(inboxB)).sort(), inboxBefore, 'read-only instance writes no inbox file')
  assert.equal(await readFile(join(root2, '.no996', 'knowledge-state.json'), 'utf8'), stateBefore, 'read-only instance leaves holder state byte-identical')
  assert.deepEqual(await readdir(join(root2, '03-收集箱')), await readdir(join(root2, '03-收集箱')), 'sanity')
  assert.equal(await exists(join(lab.temp, 'evil')), false)

  // Holder still serves the bridge normally while the contender is mounted.
  const aSearch = await serviceA.searchAuthorized('琥珀灯塔')
  assert.equal(aSearch.available, true)
  assert.deepEqual(aSearch.items.map((item) => item.rel), [doc.rel])
  const aResolve = await serviceA.resolveAuthorized(doc.rel)
  assert.equal(aResolve.available, true)

  // Missing root: offline is reported explicitly, never treated as an implicit write location.
  const offlineRoot = join(lab.temp, 'library2-offline')
  await rename(root2, offlineRoot)
  const missingOffer = await serviceA.offerCollection({ ...payload, turnKey: 'missing-root-turn' })
  assert.equal(missingOffer.ok, false)
  assert.equal(missingOffer.duplicate, false)
  assert.equal(missingOffer.error.code, 'ROOT_MISSING')
  assert.equal(missingOffer.error.status, 409)
  const missingSearch = await serviceA.searchAuthorized('琥珀灯塔')
  assert.equal(missingSearch.available, false)
  assert.equal(missingSearch.reason, 'ROOT_MISSING')
  assert.deepEqual(missingSearch.items, [])
  const missingResolve = await serviceA.resolveAuthorized(doc.rel)
  assert.equal(missingResolve.available, false)
  assert.equal(missingResolve.reason, 'ROOT_MISSING')
  assert.equal(await exists(root2), false, 'offline service never recreates a missing root')
  assert.equal(await exists(join(root2, '03-收集箱')), false, 'nothing is written into a missing root')
  // Recover: root back; reconcile restores normal service.
  await rename(offlineRoot, root2)
  const sync = await hostA.post('/sync')
  assert.equal(sync.status, 200)
  const recovered = await serviceA.searchAuthorized('琥珀灯塔')
  assert.equal(recovered.available, true)
  assert.deepEqual(recovered.items.map((item) => item.rel), [doc.rel])
  const recoveredOffer = await serviceA.offerCollection({ ...payload, turnKey: 'after-recover-turn' })
  assert.equal(recoveredOffer.ok, true)
  assert.equal(recoveredOffer.duplicate, false)
  assert.equal(await exists(join(root2, ...recoveredOffer.rel.split('/'))), true)
})

test('onChange: reconcile notifications for edit/archive/delete, unsubscribe, listener faults isolated, dispose event', async (t) => {
  const { lab, host, dataRoot } = await setup(t, 'no996-kb-bridge-change-')
  const service = serviceOf(host)
  const events = []
  const off = service.onChange((event) => { events.push(event) })
  const offBroken = service.onChange(() => { throw new Error('listener boom') })
  const asyncReject = service.onChange(async () => { throw new Error('async listener boom') })

  // Added document (through the existing HTTP route) triggers docs-changed with a real revision.
  const rel = '06-知识与方法论/原则.md'
  const created = await createDoc(host, '06-知识与方法论', '原则', '# 原则\n初始内容 AURORAC1。')
  assert.equal(created.rel, rel)
  const added = events.find((event) => event.type === 'docs-changed' && event.changes?.some((change) => change.rel === rel && change.type === 'added'))
  assert.ok(added, `added notification received: ${JSON.stringify(events)}`)
  assert.equal(typeof added.libraryId, 'string')
  assert.equal(typeof added.revision, 'number')
  assert.equal(typeof added.at, 'string')
  assert.ok(Date.parse(added.at) > 0)
  assert.ok(added.changes.every((change) => change.revision === added.revision && typeof change.type === 'string' && typeof change.rel === 'string'))

  // External edit detected by reconcile (sync) → updated entry.
  events.length = 0
  const filePath = join(dataRoot, ...rel.split('/'))
  await writeFile(filePath, '# 原则\n外部修改 AURORAC2。')
  const syncRes = await host.post('/sync')
  assert.equal(syncRes.status, 200)
  const updated = events.find((event) => event.type === 'docs-changed' && event.changes?.some((change) => change.rel === rel && change.type === 'updated'))
  assert.ok(updated, `updated notification received: ${JSON.stringify(events)}`)
  assert.equal(updated.revision, syncRes.json.revision)
  assert.equal(updated.reason, 'manual')

  // Archive via move → removed old rel + added archive rel in one batch.
  events.length = 0
  const moved = await host.post('/document/move', { rel, toDir: '10-历史归档/04-旧版本文档', newName: '原则-归档.md' })
  assert.equal(moved.status, 200, moved.text.slice(0, 200))
  const archived = moved.json.rel
  assert.ok(events.some((event) => event.type === 'docs-changed' && event.changes?.some((change) => change.type === 'removed' && change.rel === rel)), 'archive move reports removed old path')
  assert.ok(events.some((event) => event.type === 'docs-changed' && event.changes?.some((change) => change.type === 'added' && change.rel === archived)), 'archive move reports added archive path')

  // Soft delete → removed notification.
  const delRel = '06-知识与方法论/待删.md'
  await createDoc(host, '06-知识与方法论', '待删', '# 待删\n删除测试。')
  events.length = 0
  const deleted = await host.post('/document/delete', { rel: delRel, confirm: true })
  assert.equal(deleted.status, 200)
  assert.ok(events.some((event) => event.type === 'docs-changed' && event.changes?.some((change) => change.type === 'removed' && change.rel === delRel)), 'delete reports removed entry')
  for (const event of events) {
    assert.ok(['docs-changed', 'library-rebound', 'library-disposed'].includes(event.type))
    assert.equal(typeof event.revision, 'number')
    assert.ok(event.revision >= 0)
    assert.ok(!JSON.stringify(event).includes(dataRoot) && !JSON.stringify(event).includes(lab.temp), 'events never include absolute paths')
  }

  // External edit discovered by the Host's own watcher/poll (no /sync) notifies too.
  const autoRel = '06-知识与方法论/自动监听.md'
  await createDoc(host, '06-知识与方法论', '自动监听', '# 自动监听\n外部写入 AUTO-WATCH-1。')
  events.length = 0
  await writeFile(join(dataRoot, ...autoRel.split('/')), '# 自动监听\n外部写入后由监听自动发现 AUTO-WATCH-222。')
  const autoEvent = await waitFor(() => events.find((event) => event.type === 'docs-changed' && event.changes?.some((change) => change.rel === autoRel && change.type === 'updated')), { timeout: 7000, label: 'watcher-driven docs-changed' })
  assert.ok(autoEvent)
  assert.ok(['watch', 'poll'].includes(autoEvent.reason), `watcher reconcile reason: ${autoEvent.reason}`)
  assert.ok(autoEvent.revision > 0)

  // Unsubscribe stops delivery.
  off()
  events.length = 0
  await createDoc(host, '06-知识与方法论', '退订后', '# 退订后\n不应通知。')
  assert.deepEqual(events, [], 'unsubscribed listener receives nothing')

  // Listener failures never broke the Host: reads/writes still work; a valid listener stays registered.
  const afterFaults = await service.searchAuthorized('退订后')
  assert.equal(afterFaults.available, true)
  assert.equal(afterFaults.items.length, 1)
  // Non-function listeners are ignored safely.
  assert.equal(typeof service.onChange(null), 'function')
  assert.equal(typeof service.onChange('not-a-function'), 'function')
  // Remaining listeners (including the async rejecting one) receive dispose; then the set is cleared.
  const disposeEvents = []
  const offDispose = service.onChange((event) => { disposeEvents.push(event) })
  host.dispose()
  const disposedEvent = disposeEvents.find((event) => event.type === 'library-disposed')
  assert.ok(disposedEvent, `dispose notification received: ${JSON.stringify(disposeEvents)}`)
  assert.equal(typeof disposedEvent.libraryId, 'string')
  assert.equal(service._listenerCount, 0, 'listeners cleared on dispose')
  offDispose(); offBroken(); asyncReject()
  assert.equal((await service.searchAuthorized('退订后')).reason, 'LIBRARY_DISPOSED')
})

test('rebind: the same service follows the current library; old root references fail closed; writes go to the new root only', async (t) => {
  const lab = await createLab(t, 'no996-kb-bridge-rebind-')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const rootA = join(lab.temp, 'library-a')
  const rootB = join(lab.temp, 'library-b')
  await mkdir(rootA, { recursive: true })
  await mkdir(rootB, { recursive: true })
  const host = await lab.mount(hostModule, { config: {} })
  const service = serviceOf(host)
  const events = []
  const off = service.onChange((event) => events.push(event))

  // Unconfigured root: unavailable, no crash, offer rejected.
  const preSearch = await service.searchAuthorized('琥珀灯塔')
  assert.equal(preSearch.available, false)
  assert.equal(preSearch.reason, 'DATA_ROOT_UNCONFIGURED')
  assert.deepEqual(preSearch.items, [])
  const preResolve = await service.resolveAuthorized('06-知识与方法论/x.md')
  assert.equal(preResolve.available, false)
  assert.equal(preResolve.reason, 'DATA_ROOT_UNCONFIGURED')
  const preOffer = await service.offerCollection({ turnKey: 'pre', sessionId: 's', content: 'x', sources: [] })
  assert.equal(preOffer.ok, false)
  assert.equal(preOffer.error.code, 'DATA_ROOT_UNCONFIGURED')

  // Configure + initialize root A through the existing HTTP routes.
  const cfgA = await host.post('/config', { dataRoot: rootA })
  assert.equal(cfgA.status, 200, cfgA.text.slice(0, 300))
  const bootA = await host.post('/bootstrap/confirm', {})
  assert.equal(bootA.status, 200, bootA.text.slice(0, 300))
  const libraryA = bootA.json.libraryId
  assert.ok(libraryA)
  const docA = await createDoc(host, '06-知识与方法论', 'A库原则', '# A库原则\n琥珀灯塔只属于 A 库，OLDROOT-ONLY-A。')
  const resolveA = await service.resolveAuthorized(docA.rel)
  assert.equal(resolveA.available, true)
  assert.equal(resolveA.libraryId, libraryA)
  const searchA = await service.searchAuthorized('OLDROOT-ONLY-A')
  assert.equal(searchA.available, true)
  assert.equal(searchA.items.length, 1)
  assert.equal(searchA.libraryId, libraryA)

  // Rebind to root B through bootstrap/confirm {dataRoot}: host is unlocked so it persists and rebinds.
  events.length = 0
  const bootB = await host.post('/bootstrap/confirm', { dataRoot: rootB })
  assert.equal(bootB.status, 200, bootB.text.slice(0, 300))
  const libraryB = bootB.json.libraryId
  assert.ok(libraryB && libraryB !== libraryA)
  assert.ok(events.some((event) => event.type === 'library-rebound' && event.libraryId === libraryB), `rebind event received: ${JSON.stringify(events)}`)
  assert.equal((await host.get('/meta')).json.root, rootB)

  // Same service object now points at root B.
  const searchOld = await service.searchAuthorized('OLDROOT-ONLY-A')
  assert.equal(searchOld.available, true)
  assert.equal(searchOld.libraryId, libraryB)
  assert.deepEqual(searchOld.items, [], 'old root content is not visible through the rebound service')
  const resolveOld = await service.resolveAuthorized(docA.rel)
  assert.equal(resolveOld.available, false)
  assert.equal(resolveOld.reason, 'NOT_INDEXED')
  const resolveOldById = await service.resolveAuthorized({ id: `kb:${docA.rel}`, libraryId: libraryA })
  assert.equal(resolveOldById.available, false)
  assert.equal(resolveOldById.reason, 'LIBRARY_CHANGED')
  // Old root file is untouched; nothing was deleted or copied during rebind.
  assert.equal(await exists(join(rootA, ...docA.rel.split('/'))), true)
  assert.equal(await readFile(join(rootA, ...docA.rel.split('/')), 'utf8'), '# A库原则\n琥珀灯塔只属于 A 库，OLDROOT-ONLY-A。')
  assert.equal(await exists(join(rootB, ...docA.rel.split('/'))), false)

  // New root works through the same service; collection writes only into root B.
  const docB = await createDoc(host, '06-知识与方法论', 'B库原则', '# B库原则\n琥珀灯塔属于 B 库，NEWROOT-ONLY-B。')
  const searchB = await service.searchAuthorized('琥珀灯塔')
  assert.equal(searchB.available, true)
  assert.equal(searchB.libraryId, libraryB)
  assert.deepEqual(searchB.items.map((item) => item.rel), [docB.rel])
  assert.equal(searchB.items[0].hash, sha256('# B库原则\n琥珀灯塔属于 B 库，NEWROOT-ONLY-B。'))
  const offerB = await service.offerCollection({
    turnKey: 'rebind-turn-1',
    sessionId: 'session-b',
    title: 'B 库摘记',
    content: '只写入 B 库的待确认摘记。',
    sources: [{ id: searchB.items[0].id, rel: searchB.items[0].rel, hash: searchB.items[0].hash, title: searchB.items[0].title }],
  })
  assert.equal(offerB.ok, true, JSON.stringify(offerB))
  assert.equal(offerB.libraryId, libraryB)
  assert.equal(await exists(join(rootB, ...offerB.rel.split('/'))), true)
  assert.equal(await exists(join(rootA, ...offerB.rel.split('/'))), false)
  const stateB = await readState(rootB)
  assert.ok(stateB.offers['memory:rebind-turn-1'])
  assert.ok(stateB.docs[offerB.rel])
  const stateA = await readState(rootA)
  assert.ok(!stateA.offers['memory:rebind-turn-1'])
  // Search/resolve on the rebound service never leak the old root's libraryId.
  assert.equal((await service.resolveAuthorized(docB.rel)).libraryId, libraryB)
  // Listener remains attached to the same service after rebind.
  events.length = 0
  await createDoc(host, '06-知识与方法论', 'B 库新增', '# 新增\nNOTIFY-AFTER-REBIND。')
  assert.ok(events.some((event) => event.type === 'docs-changed' && event.libraryId === libraryB))
  off()
})
