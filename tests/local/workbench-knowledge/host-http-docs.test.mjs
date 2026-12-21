/**
 * Knowledge Host HTTP — documents (create/read/CAS save), move, soft delete,
 * search (archive excluded by default), path-escape / malformed input guards.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-http-docs.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { rm, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, exists, loadKnowledgeHost, readFile, setEnv, waitMeta, writeFile, mkdir, stat,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()

const sha256 = (value) => createHash('sha256').update(value).digest('hex')

async function setup(t, { includeTemplates = false } = {}) {
  const lab = await createLab(t)
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates })
  return { lab, host, dataRoot }
}

/** Flatten GET /tree into relative paths with their node records. */
function flattenTree(children, out = []) {
  for (const node of children ?? []) {
    out.push(node)
    if (node.children) flattenTree(node.children, out)
  }
  return out
}

test('documents: create/read, CAS conflict 409, stale hash after external edit, concurrent double-submit writes once', async (t) => {
  const { host, dataRoot } = await setup(t)
  const initial = '# 访谈纪要\n客户说：交付速度最重要。'
  const created = await host.post('/document/create', { dir: '03-收集箱/03-聊天记录', name: '访谈纪要', content: initial })
  assert.equal(created.status, 200, created.text.slice(0, 300))
  const rel = created.json.rel
  assert.equal(rel, '03-收集箱/03-聊天记录/访谈纪要.md')
  assert.match(created.json.hash, /^[a-f0-9]{64}$/)
  assert.equal(created.json.hash, sha256(initial))
  const onDisk = join(dataRoot, '03-收集箱', '03-聊天记录', '访谈纪要.md')
  assert.equal(await readFile(onDisk, 'utf8'), initial)

  // Duplicate create is refused, existing bytes untouched.
  const duplicate = await host.post('/document/create', { dir: '03-收集箱/03-聊天记录', name: '访谈纪要', content: '覆盖尝试' })
  assert.equal(duplicate.status, 409)
  assert.equal(duplicate.json.error.code, 'ALREADY_EXISTS')
  assert.equal(await readFile(onDisk, 'utf8'), initial)

  // Read returns the real content and hash.
  const read = await host.post('/document/read', { rel })
  assert.equal(read.status, 200)
  assert.equal(read.json.rel, rel)
  assert.equal(read.json.content, initial)
  assert.equal(read.json.hash, created.json.hash)
  assert.equal(read.json.editable, true)
  assert.equal(read.json.kind, 'document')
  assert.equal((await host.post('/document/read', { rel: '03-收集箱/03-聊天记录/不存在.md' })).status, 404)

  // Invalid extension and names.
  assert.equal((await host.post('/document/create', { dir: '02-用户与客户', name: 'bad.exe', content: 'x' })).status, 400)
  assert.equal((await host.post('/document/create', { dir: '02-用户与客户', name: '..', content: 'x' })).status, 400)
  assert.equal((await host.post('/document/create', { dir: '02-用户与客户', name: 'bad\u0000name', content: 'x' })).status, 400)
  assert.equal((await host.post('/document/save', { rel, content: 123, expectedHash: created.json.hash })).status, 400)

  // CAS: missing hash and wrong hash are refused, file bytes unchanged.
  const noHash = await host.post('/document/save', { rel, content: '无版本校验的覆盖' })
  assert.equal(noHash.status, 409)
  assert.equal(noHash.json.error.code, 'HASH_CONFLICT')
  const wrongHash = await host.post('/document/save', { rel, content: '错误版本校验的覆盖', expectedHash: '0'.repeat(64) })
  assert.equal(wrongHash.status, 409)
  assert.equal(wrongHash.json.error.code, 'HASH_CONFLICT')
  assert.equal(await readFile(onDisk, 'utf8'), initial)

  // Correct CAS save: new hash, new revision, content on disk.
  const v2 = '# 访谈纪要 V2\n更新内容：先做交付排期。'
  const saved = await host.post('/document/save', { rel, content: v2, expectedHash: created.json.hash })
  assert.equal(saved.status, 200, saved.text.slice(0, 300))
  assert.equal(saved.json.hash, sha256(v2))
  assert.notEqual(saved.json.hash, created.json.hash)
  assert.ok(saved.json.revision > created.json.revision, 'revision increments after a content change')
  assert.equal(await readFile(onDisk, 'utf8'), v2)
  const read2 = await host.post('/document/read', { rel })
  assert.equal(read2.json.hash, saved.json.hash)
  assert.equal(read2.json.content, v2)

  // External edit invalidates the old hash: stale save is refused, external bytes survive.
  const external = '# 外部编辑器修改\n负责人新增了下一步：周五评审。'
  await writeFile(onDisk, external)
  await host.post('/sync')
  const stale = await host.post('/document/save', { rel, content: '用旧哈希强行覆盖外部修改', expectedHash: saved.json.hash })
  assert.equal(stale.status, 409)
  assert.equal(stale.json.error.code, 'HASH_CONFLICT')
  assert.equal(await readFile(onDisk, 'utf8'), external)
  const fresh = await host.post('/document/save', { rel, content: '# 重新读取后再保存', expectedHash: sha256(external) })
  assert.equal(fresh.status, 200)
  assert.ok(fresh.json.revision > saved.json.revision)

  // Concurrent double-submit with the same expectedHash: exactly one write wins.
  const baseHash = fresh.json.hash
  const [a, b] = await Promise.all([
    host.post('/document/save', { rel, content: '# 并发写入 A', expectedHash: baseHash }),
    host.post('/document/save', { rel, content: '# 并发写入 B', expectedHash: baseHash }),
  ])
  const statuses = [a.status, b.status].sort((x, y) => x - y)
  assert.deepEqual(statuses, [200, 409], `exactly one concurrent CAS writer wins, got ${a.status}/${b.status}`)
  const final = await readFile(onDisk, 'utf8')
  assert.ok(final === '# 并发写入 A' || final === '# 并发写入 B', 'final file is exactly one of the submitted drafts')
  const winnerHash = sha256(final)
  const loserContent = final === '# 并发写入 A' ? '# 并发写入 B' : '# 并发写入 A'
  const retryAfter = await host.post('/document/save', { rel, content: loserContent, expectedHash: baseHash })
  assert.equal(retryAfter.status, 409, 'the losing stale write remains refused on retry')
  assert.equal(await readFile(onDisk, 'utf8'), final)
  assert.equal(sha256(final), winnerHash)

  // A new document may be created through save with the explicit NEW sentinel.
  const viaSave = await host.post('/document/save', { rel: '03-收集箱/01-随手记录/新想法.md', content: '# 新想法\n先记录下来。', expectedHash: 'NEW' })
  assert.equal(viaSave.status, 200, viaSave.text.slice(0, 300))
  assert.equal(await exists(join(dataRoot, '03-收集箱', '01-随手记录', '新想法.md')), true)
  // Saving with expectedHash NEW against an existing file is a conflict.
  const newAgain = await host.post('/document/save', { rel: '03-收集箱/01-随手记录/新想法.md', content: '覆盖', expectedHash: 'NEW' })
  assert.equal(newAgain.status, 409)
})

test('move keeps content and stable location; soft delete requires confirm and keeps a recoverable copy outside the visible tree', async (t) => {
  const { host, dataRoot } = await setup(t)
  const content = '# 访谈纪要\n客户原话：希望交付快一点。'
  const created = await host.post('/document/create', { dir: '03-收集箱/03-聊天记录', name: '访谈纪要', content })
  assert.equal(created.status, 200)
  const sourceRel = created.json.rel

  // Move + rename into a formal folder.
  const moved = await host.post('/document/move', { rel: sourceRel, toDir: '02-用户与客户/06-客户沟通记录', newName: '访谈纪要-归位.md' })
  assert.equal(moved.status, 200, moved.text.slice(0, 300))
  assert.equal(moved.json.previousRel, sourceRel)
  assert.equal(moved.json.rel, '02-用户与客户/06-客户沟通记录/访谈纪要-归位.md')
  assert.ok(moved.json.revision > created.json.revision, 'move bumps library revision')
  assert.equal(await exists(join(dataRoot, sourceRel)), false)
  assert.equal(await readFile(join(dataRoot, moved.json.rel), 'utf8'), content)
  const docAfterMove = await host.post('/document/read', { rel: moved.json.rel })
  assert.equal(docAfterMove.json.hash, created.json.hash, 'content hash survives a move')
  assert.equal((await host.post('/document/read', { rel: sourceRel })).status, 404)

  // Move onto an existing file is refused, both files intact.
  const blocker = await host.post('/document/create', { dir: '02-用户与客户/06-客户沟通记录', name: '占用.md', content: '# 已存在' })
  assert.equal(blocker.status, 200)
  const collision = await host.post('/document/move', { rel: moved.json.rel, toDir: '02-用户与客户/06-客户沟通记录', newName: '占用.md' })
  assert.equal(collision.status, 409)
  assert.equal(collision.json.error.code, 'ALREADY_EXISTS')
  assert.equal(await readFile(join(dataRoot, moved.json.rel), 'utf8'), content)
  assert.equal(await readFile(join(dataRoot, blocker.json.rel), 'utf8'), '# 已存在')
  assert.equal((await host.post('/document/move', { rel: '01-关于我/没有这个文件.md', toDir: '01-关于我' })).status, 404)

  // Soft delete: explicit confirm required.
  const noConfirm = await host.post('/document/delete', { rel: moved.json.rel })
  assert.equal(noConfirm.status, 400)
  assert.equal(noConfirm.json.error.code, 'CONFIRM_REQUIRED')
  assert.equal(await exists(join(dataRoot, moved.json.rel)), true)

  const beforeDelete = (await host.get('/meta')).json
  const deleted = await host.post('/document/delete', { rel: moved.json.rel, confirm: true })
  assert.equal(deleted.status, 200, deleted.text.slice(0, 300))
  assert.equal(deleted.json.trashed, true)
  assert.equal(deleted.json.rel, moved.json.rel)
  assert.ok(deleted.json.revision > moved.json.revision, 'delete bumps revision')
  assert.equal(await exists(join(dataRoot, moved.json.rel)), false, 'deleted file leaves the visible library')
  const afterDelete = (await host.get('/meta')).json
  assert.equal(afterDelete.docsCount, beforeDelete.docsCount - 1, 'docs count reflects visible documents only')

  // The original is kept under .no996/trash, not destroyed.
  const trashDir = join(dataRoot, '.no996', 'trash')
  const stamps = await import('node:fs/promises').then((fs) => fs.readdir(trashDir))
  let recovered = null
  for (const stamp of stamps) {
    const candidate = join(trashDir, stamp, moved.json.rel)
    if (await exists(candidate)) recovered = await readFile(candidate, 'utf8')
  }
  assert.equal(recovered, content, 'soft-deleted original preserved in .no996/trash')

  // Not visible in tree or search; .no996 never leaks into the tree.
  const tree = await host.get('/tree')
  const nodes = flattenTree(tree.json.children)
  assert.ok(!nodes.some((n) => n.rel === moved.json.rel), 'deleted file absent from tree')
  assert.ok(!nodes.some((n) => String(n.rel).split('/').some((part) => part === '.no996' || part === '.git' || part === 'node_modules')), 'private/cache dirs hidden from tree')
  const search = await host.post('/search', { query: '交付快一点' })
  assert.equal(search.json.results.some((r) => r.rel === moved.json.rel), false)
  assert.equal(search.json.results.some((r) => r.rel.includes('.no996')), false)
  assert.equal((await host.post('/document/delete', { rel: moved.json.rel, confirm: true })).status, 404, 'already-deleted file is gone')
})

test('search: content + name hits, archive excluded by default and included explicitly, private metadata never searched', async (t) => {
  const { host, dataRoot } = await setup(t)
  const docs = [
    { dir: '06-知识与方法论', name: '本地优先原则', content: '# 本地优先原则\n我们采用琥珀灯塔策略：资料先落本地，再按需共享。' },
    { dir: '10-历史归档/04-旧版本文档', name: '旧版方案', content: '# 旧版方案\n琥珀灯塔策略的早期版本，已经归档不再使用。' },
    { dir: '03-收集箱/01-随手记录', name: '今日灵感', content: '# 今日灵感\n周末去爬山，没有关键词。' },
    { dir: '01-关于我', name: '琥珀灯塔命名由来', content: '# 命名由来\n这一篇只有名字包含关键词。' },
    { dir: '05-学习与情报/04-行业研究', name: 'English Notes', content: '# Notes\nlocal-first token AURORAV1 appears here once.' },
  ]
  for (const doc of docs) {
    const res = await host.post('/document/create', doc)
    assert.equal(res.status, 200, res.text.slice(0, 200))
  }
  // A private metadata file containing the canary must never be indexed or searchable.
  await writeFile(join(dataRoot, '.no996', 'secret-notes.md'), '# 私有元数据\n深海暗号不应被搜索。')
  await host.post('/sync')

  const byContent = await host.post('/search', { query: '琥珀灯塔' })
  assert.equal(byContent.status, 200)
  const rels = byContent.json.results.map((r) => r.rel)
  assert.ok(rels.includes('06-知识与方法论/本地优先原则.md'), 'content hit found')
  assert.ok(rels.includes('01-关于我/琥珀灯塔命名由来.md'), 'name hit found')
  assert.ok(!rels.some((rel) => rel.startsWith('10-历史归档/')), 'archive excluded by default')
  assert.ok(!rels.some((rel) => rel.includes('.no996')), 'private metadata excluded')
  for (const item of byContent.json.results) {
    assert.equal(typeof item.title, 'string')
    assert.equal(typeof item.excerpt, 'string')
    assert.ok(item.excerpt.length > 0)
    assert.ok(item.excerpt.includes('琥珀灯塔'), 'excerpt shows the matched context')
    assert.equal(typeof item.score, 'number')
    assert.equal(typeof item.updatedAt, 'string')
  }
  const multiTerm = await host.post('/search', { query: '本地 琥珀灯塔' })
  assert.equal(multiTerm.status, 200)
  assert.ok(multiTerm.json.results.some((r) => r.rel === '06-知识与方法论/本地优先原则.md'), 'space-separated keywords match across title and content')
  assert.equal(multiTerm.json.results.some((r) => r.rel === '01-关于我/琥珀灯塔命名由来.md'), false, 'all keywords are required, not just any one')

  const withArchive = await host.post('/search', { query: '琥珀灯塔', includeArchive: true })
  assert.equal(withArchive.status, 200)
  assert.ok(withArchive.json.results.some((r) => r.rel === '10-历史归档/04-旧版本文档/旧版方案.md'), 'archive included only when explicitly requested')
  assert.ok(withArchive.json.results.some((r) => r.rel === '06-知识与方法论/本地优先原则.md'))

  // Archive-only canary is invisible by default.
  const archiveOnly = await host.post('/search', { query: '已经归档不再使用' })
  assert.deepEqual(archiveOnly.json.results, [])
  const archiveOnlyIncluded = await host.post('/search', { query: '已经归档不再使用', includeArchive: true })
  assert.ok(archiveOnlyIncluded.json.results.some((r) => r.rel.startsWith('10-历史归档/')))

  // Private metadata canary is never searchable, even with archive included.
  for (const includeArchive of [false, true]) {
    const secret = await host.post('/search', { query: '深海暗号', includeArchive })
    assert.deepEqual(secret.json.results, [], 'private metadata is never searchable')
  }

  // Case-insensitive ASCII, limit respected and clamped, empty/unknown/wildcard queries safe.
  const lower = await host.post('/search', { query: 'aurorav1' })
  assert.ok(lower.json.results.some((r) => r.rel === '05-学习与情报/04-行业研究/English Notes.md'))
  const limited = await host.post('/search', { query: '琥珀灯塔', includeArchive: true, limit: 1 })
  assert.equal(limited.json.results.length, 1)
  const oversized = await host.post('/search', { query: '琥珀灯塔', includeArchive: true, limit: 100000 })
  assert.ok(oversized.json.results.length <= 100)
  assert.deepEqual((await host.post('/search', { query: '' })).json.results, [])
  assert.deepEqual((await host.post('/search', { query: '   ' })).json.results, [])
  assert.deepEqual((await host.post('/search', { query: '完全不存在词zzz' })).json.results, [])
  const wildcard = await host.post('/search', { query: '.*((' })
  assert.equal(wildcard.status, 200, 'regex metacharacters are treated literally, never throw')
  assert.deepEqual(wildcard.json.results, [])
})

test('path escape / traversal / private paths are refused on reads and writes, no leakage of content or absolute paths', async (t) => {
  const { lab, host, dataRoot } = await setup(t)
  const outsideDir = join(lab.temp, 'outside')
  await mkdir(outsideDir, { recursive: true })
  const canary = 'OUTSIDE-CANARY-9137'
  const outsideFile = join(outsideDir, 'secret.md')
  await writeFile(outsideFile, `# 外部机密\n${canary}`)
  const outsideRootFile = join(lab.temp, 'outside-secret.md')
  await writeFile(outsideRootFile, `# 根外部\n${canary}`)
  await host.post('/document/create', { dir: '01-关于我', name: '正常文档', content: '# 正常\n在库内。' })

  const readAttempts = [
    '../outside-secret.md', '..\\outside-secret.md', '01-关于我/../../outside-secret.md',
    '01-关于我/..\\..\\outside-secret.md', outsideRootFile, 'C:/Windows/win.ini', '/etc/passwd',
    '.no996/knowledge-state.json', '01-关于我/.no996/x.md', '.git/config', '\\\\server\\share\\x.md',
    '', 123, null, { rel: 'x' },
  ]
  for (const rel of readAttempts) {
    const res = await host.post('/document/read', { rel })
    assert.equal(res.status, 400, `read ${JSON.stringify(rel)} must be 400, got ${res.status}`)
    assert.ok(!res.text.includes(canary), 'no outside content in refusal')
    assert.ok(!res.text.includes(lab.temp), 'no absolute temp path leaked')
    assert.ok(!res.json?.content, 'no content field on refusal')
  }

  const writeAttempts = [
    () => host.post('/document/save', { rel: '../evil-save.md', content: canary, expectedHash: 'NEW' }),
    () => host.post('/document/save', { rel: '..\\evil-save.md', content: canary, expectedHash: 'NEW' }),
    () => host.post('/document/save', { rel: '01-关于我/../../evil-save.md', content: canary, expectedHash: 'NEW' }),
    () => host.post('/document/save', { rel: join(lab.temp, 'evil-abs.md'), content: canary, expectedHash: 'NEW' }),
    () => host.post('/document/save', { rel: '.no996/knowledge-state.json', content: '{}', expectedHash: 'NEW' }),
    () => host.post('/document/create', { dir: '..', name: 'evil-create', content: canary }),
    () => host.post('/document/create', { dir: '01-关于我', name: '../../evil-create', content: canary }),
    () => host.post('/document/create', { dir: '01-关于我', name: '..\\evil-create', content: canary }),
    () => host.post('/document/create', { dir: '..\\..', name: 'evil-create', content: canary }),
    () => host.post('/document/move', { rel: '01-关于我/正常文档.md', toDir: '../', newName: 'evil-move.md' }),
    () => host.post('/document/move', { rel: '01-关于我/正常文档.md', toDir: '01-关于我', newName: '../../evil-move.md' }),
    () => host.post('/document/delete', { rel: '../outside-secret.md', confirm: true }),
    () => host.post('/document/delete', { rel: '.no996/knowledge-state.json', confirm: true }),
  ]
  for (const attempt of writeAttempts) {
    const res = await attempt()
    assert.ok([400, 403].includes(res.status), `escape write refused, got ${res.status} ${res.text.slice(0, 160)}`)
    assert.ok(!res.text.includes(canary), 'refusal never echoes request content')
    assert.ok(!res.text.includes(lab.temp), 'refusal never echoes absolute paths')
  }
  for (const escaped of ['evil-save.md', 'evil-create.md', 'evil-move.md']) {
    assert.equal(await exists(join(lab.temp, escaped)), false, `${escaped} was not created outside`)
    assert.equal(await exists(join(lab.temp, '..', escaped)), false, `${escaped} was not created outside temp`)
  }
  assert.equal(await readFile(outsideFile, 'utf8'), `# 外部机密\n${canary}`, 'outside file untouched')
  assert.equal(await readFile(outsideRootFile, 'utf8'), `# 根外部\n${canary}`, 'outside root file untouched')
  const doc = await host.post('/document/read', { rel: '01-关于我/正常文档.md' })
  assert.equal(doc.status, 200)
  assert.equal(doc.json.content, '# 正常\n在库内。', 'failed escape attempts left the library intact')
  assert.ok((await exists(join(dataRoot, '.no996', 'knowledge-state.json'))))
})

test('symlink/junction inside the library pointing outside is never read, written, searched or listed', async (t) => {
  const { lab, host, dataRoot } = await setup(t)
  const outsideDir = join(lab.temp, 'linked-outside')
  await mkdir(outsideDir, { recursive: true })
  const canary = 'LINKED-CANARY-5521'
  await writeFile(join(outsideDir, 'linked-secret.md'), `# 外链机密\n${canary}`)
  const linkPath = join(dataRoot, '00-总控台', 'link-out')
  let linked = false
  try {
    await symlink(outsideDir, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
    linked = true
  } catch (error) {
    t.diagnostic(`symlink/junction creation unavailable in this environment: ${error.code ?? error.message}`)
  }
  if (!linked) return
  // (Even when the OS refuses to create the link the remaining assertions in this test are skipped.)
  t.after(async () => { await rm(linkPath, { recursive: true, force: true }).catch(() => {}) })

  for (const rel of ['00-总控台/link-out/linked-secret.md']) {
    const res = await host.post('/document/read', { rel })
    assert.ok([400, 403].includes(res.status), `reading through an escaping link is refused, got ${res.status}`)
    assert.ok(!res.text.includes(canary), 'linked outside content never returned')
    assert.ok(!res.text.includes(lab.temp), 'no absolute path leaked')
  }
  const save = await host.post('/document/save', { rel: '00-总控台/link-out/evil.md', content: canary, expectedHash: 'NEW' })
  assert.ok([400, 403].includes(save.status), 'writing through an escaping link is refused')
  assert.equal(await exists(join(outsideDir, 'evil.md')), false, 'nothing written outside through the link')
  const create = await host.post('/document/create', { dir: '00-总控台/link-out', name: 'evil2', content: canary })
  assert.ok([400, 403].includes(create.status), 'creating through an escaping link is refused')
  assert.equal(await exists(join(outsideDir, 'evil2.md')), false, 'nothing created outside through the link')

  await host.post('/sync')
  const search = await host.post('/search', { query: canary.slice(0, 10), includeArchive: true })
  assert.equal(search.status, 200)
  assert.ok(!search.text.includes(canary), 'linked outside file is not indexed/searchable')
  const tree = await host.get('/tree')
  assert.ok(!JSON.stringify(tree.json).includes('link-out'), 'escaping link is not listed in the tree')
  assert.ok(!JSON.stringify(tree.json).includes('linked-secret'), 'linked content not listed')
  const read = await host.post('/document/read', { rel: '00-总控台/link-out/linked-secret.md' })
  assert.notEqual(read.status, 200)
})

test('malformed / non-object JSON 400, oversized body 413, oversized document 413, unknown routes 404', async (t) => {
  const { host } = await setup(t)
  for (const rawBody of ['{bad json', '[]', '"just a string"', '123', 'null', 'true']) {
    const res = await host.post('/document/read', undefined, { rawBody })
    assert.equal(res.status, 400, `body ${rawBody.slice(0, 20)} must be 400, got ${res.status}`)
    assert.ok(res.json?.error?.code, 'structured error on malformed body')
  }
  // A raw body slightly over the 2 MiB request cap is refused with 413 before parsing.
  const hugeBody = JSON.stringify({ rel: '00-总控台/a.md', content: 'x', padding: 'a'.repeat(2 * 1024 * 1024 + 64) })
  const huge = await host.post('/document/save', undefined, { rawBody: hugeBody })
  assert.equal(huge.status, 413)
  assert.equal(huge.json.error.code, 'BODY_TOO_LARGE')
  // A JSON body under 2 MiB but a document over the 1 MiB text limit is also 413.
  const bigDoc = JSON.stringify({ dir: '00-总控台', name: '超大文档', content: '长'.repeat(400 * 1024) })
  assert.ok(Buffer.byteLength(bigDoc, 'utf8') < 2 * 1024 * 1024, 'request itself fits under body cap')
  const tooBig = await host.post('/document/create', undefined, { rawBody: bigDoc })
  assert.equal(tooBig.status, 413)
  assert.ok(!(await host.get('/tree')).text.includes('超大文档'), 'oversized create leaves no document behind')

  assert.equal((await host.get('/unknown-route')).status, 404)
  assert.equal((await host.post('/unknown-route', { rel: '00-总控台/a.md' })).status, 404)
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const res = await host.request('/api/workbench-knowledge/document/read', { method, body: method === 'GET' ? undefined : { rel: '00-总控台/x.md' } })
    assert.ok([404, 405].includes(res.status), `${method} /document/read is not accepted (got ${res.status})`)
  }
  // Content-Type is set to JSON and caching is forbidden on errors too.
  const error = await host.post('/document/read', { rel: '../x' })
  assert.match(error.headers.get('content-type') ?? '', /application\/json/)
  assert.equal(error.headers.get('cache-control'), 'no-store')
  assert.equal(error.headers.get('x-content-type-options'), 'nosniff')
})
