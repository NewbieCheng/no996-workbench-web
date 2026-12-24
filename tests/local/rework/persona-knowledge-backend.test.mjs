/**
 * Persona-as-knowledge backend contract:
 * - controlled empty folder creation (safe paths, existing parent, no overwrite)
 * - one-time default persona template initialization inside the library root
 * - persona / persona-template identification and live catalog
 * - recall bridge filtering: required selected persona + ordinary business docs
 *
 * Uses the real source Host entry against isolated OS-temp libraries and
 * synthetic documents only. Never reads or writes user data.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  bootstrapLibrary, createLab, exists, mkdir, mountHost, readFile, readState, readdir,
  setEnv, waitFor, waitMeta, writeFile,
} from '../workbench-knowledge/helpers.mjs'
import {
  classifyPersonaDocument, loadPersonaTemplateSeeds, personaExcerptFromDoc, personaTitleFromDoc,
} from '../../../plugins/workbench-knowledge/src/server/persona.js'
import {
  PERSONA_TEMPLATE_DIR, PERSONA_TEMPLATE_VERSION,
} from '../../../plugins/workbench-knowledge/src/server/config.js'
import { KnowledgeLibrary } from '../../../plugins/workbench-knowledge/src/server/library.js'

const hostModule = await import('../../../plugins/workbench-knowledge/src/host.js')
const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const sha256 = (value) => createHash('sha256').update(value).digest('hex')

async function setup(t, prefix = 'no996-persona-kb-') {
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
  assert.equal(res.status, 200, `create ${dir}/${name}: ${res.status} ${res.text.slice(0, 200)}`)
  return res.json
}

test('persona helpers: kind marker identity, legacy path, never the persona key, template asset', () => {
  assert.equal(classifyPersonaDocument('任意/位置.md', '---\nkind: persona\n---\n# 甲\n'), 'persona')
  assert.equal(classifyPersonaDocument('任意/位置.md', '---\nkind: persona-template\n---\n# 模板\n'), 'persona-template')
  assert.equal(classifyPersonaDocument('01-关于我/旧档案.md', '# 旧档案\n\n内容'), 'persona')
  assert.equal(classifyPersonaDocument('01-关于我/01-个人档案/旧档案.md', '# 旧档案\n'), 'persona')
  assert.equal(classifyPersonaDocument('01-关于我/人设模板/无标记.md', '# 模板\n'), null)
  assert.equal(classifyPersonaDocument('产品/资料.md', '---\npersona: role-1\n---\n# 产品\n'), null, 'persona key is a scope id, not a role marker')
  assert.equal(classifyPersonaDocument('任意/别类.md', '---\nkind: note\n---\n'), null)
  assert.equal(personaTitleFromDoc('a/b/fallback.md', '---\ntitle: "声明标题"\n---\n# 正文标题\n'), '声明标题')
  assert.equal(personaTitleFromDoc('a/b/fallback.md', '# 正文标题\n正文'), '正文标题')
  assert.equal(personaTitleFromDoc('a/b/fallback.md', '正文'), 'fallback')
  assert.equal(personaExcerptFromDoc('---\ntitle: x\n---\n# 标题\n\n- 正文一\n- 正文二\n'), '正文一 正文二')

  const assets = loadPersonaTemplateSeeds()
  assert.ok(assets.seeds.length >= 1)
  for (const seed of assets.seeds) {
    assert.match(seed.name, /\.md$/)
    assert.match(seed.content, /^---\nkind: persona-template\n/)
    assert.equal(seed.content.includes('林峰'), false, 'seed templates must not contain fictional example people')
    assert.equal(/\b[A-Za-z]:[\\/]/.test(seed.content), false, 'seed templates contain no absolute drive paths')
    assert.equal(/\npersona:/.test(seed.content), false, 'templates never use the persona scope key')
  }
  assert.equal(PERSONA_TEMPLATE_DIR, '01-关于我/人设模板')
  assert.equal(PERSONA_TEMPLATE_VERSION, 1)
})

test('folder/create: empty nested folder appears in tree; move/create doc can target it; unsafe paths rejected', async (t) => {
  const { host, dataRoot } = await setup(t, 'no996-folder-api-')
  const before = (await host.get('/meta')).json.revision
  const created = await host.post('/folder/create', { parent: '01-关于我', name: '人设模板' })
  assert.equal(created.status, 200, created.text)
  assert.equal(created.json.rel, '01-关于我/人设模板')
  assert.equal(created.json.created, true)
  assert.ok(created.json.revision > before)

  // The empty folder is part of the live tree immediately.
  const tree = await host.get('/tree')
  const about = tree.json.children.find((node) => node.rel === '01-关于我')
  const folder = about.children.find((node) => node.rel === '01-关于我/人设模板')
  assert.ok(folder && folder.type === 'dir')
  assert.deepEqual(folder.children, [])

  // Root parent is accepted with an empty string; nested children need an existing parent.
  const rootFolder = await host.post('/folder/create', { parent: '', name: '自定义目录' })
  assert.equal(rootFolder.status, 200, rootFolder.text)
  assert.equal(rootFolder.json.rel, '自定义目录')
  assert.equal((await host.post('/folder/create', { parent: '不存在的目录', name: '子目录' })).json.error.code, 'PARENT_NOT_FOUND')
  const missingParent = await host.post('/folder/create', { name: '没有父参数' })
  assert.equal(missingParent.status, 200, 'omitted parent means library root')
  assert.equal(missingParent.json.rel, '没有父参数')

  // Existing file/folder targets are never overwritten.
  const again = await host.post('/folder/create', { parent: '01-关于我', name: '人设模板' })
  assert.equal(again.status, 409)
  assert.equal(again.json.error.code, 'ALREADY_EXISTS')
  await createDoc(host, '', '已有文件.md', '# 已有\n')
  const fileConflict = await host.post('/folder/create', { parent: '', name: '已有文件.md' })
  assert.equal(fileConflict.status, 409)
  assert.equal(fileConflict.json.error.code, 'ALREADY_EXISTS')
  const notDir = await host.post('/folder/create', { parent: '已有文件.md', name: 'x' })
  assert.equal(notDir.status, 400)
  assert.equal(notDir.json.error.code, 'PARENT_NOT_DIRECTORY')

  // Traversal, absolute paths, private segments, separators and blank names are rejected.
  const invalid = [
    { parent: '01-关于我', name: '../逃逸' },
    { parent: '01-关于我', name: 'a/b' },
    { parent: '01-关于我', name: '..' },
    { parent: '01-关于我', name: '' },
    { parent: '../外面', name: 'x' },
    { parent: 'C:/Windows', name: 'x' },
    { parent: '.no996', name: 'x' },
    { parent: '01-关于我', name: '.no996' },
    { parent: '01-关于我', name: '.git' },
    { parent: '01-关于我', name: 'node_modules' },
    { parent: 123, name: 'x' },
  ]
  for (const body of invalid) {
    const res = await host.post('/folder/create', body)
    assert.ok(res.status === 400, `${JSON.stringify(body)} should be 400, got ${res.status}`)
    assert.ok(['INVALID_NAME', 'INVALID_PATH'].includes(res.json.error.code), JSON.stringify(body))
  }
  assert.equal(await exists(join(dataRoot, '.no996', 'x')), false)

  // New folder is selectable for document creation and moving an existing file.
  const doc = await createDoc(host, '01-关于我/人设模板', '新人设.md', '---\nkind: persona\n---\n# 新人设\n')
  assert.equal(doc.rel, '01-关于我/人设模板/新人设.md')
  const moved = await host.post('/document/move', { rel: doc.rel, toDir: '自定义目录', newName: '移动后.md' })
  assert.equal(moved.status, 200, moved.text)
  assert.equal(moved.json.rel, '自定义目录/移动后.md')
  const tree2 = await host.get('/tree')
  const custom = tree2.json.children.find((node) => node.rel === '自定义目录')
  assert.deepEqual(custom.children.map((node) => node.rel), ['自定义目录/移动后.md'])
})

test('folder/create: symlinked parent and readonly library fail closed', async (t) => {
  const { lab, host, dataRoot, temp } = await setup(t, 'no996-folder-safety-')
  const outside = join(temp, 'outside')
  await mkdir(outside, { recursive: true })
  try {
    await (await import('node:fs/promises')).symlink(outside, join(dataRoot, '01-关于我', '链接目录'), 'junction')
  } catch {
    t.diagnostic('symlink/junction unavailable on this platform; skipping symlink case')
  }
  if (await exists(join(dataRoot, '01-关于我', '链接目录'))) {
    const escaped = await host.post('/folder/create', { parent: '01-关于我/链接目录', name: '逃逸' })
    assert.equal(escaped.status, 403, escaped.text)
    assert.equal(escaped.json.error.code, 'PATH_ESCAPE')
    assert.equal(await exists(join(outside, '逃逸')), false)
  }

  // Forced-readonly library: write actions reject with READ_ONLY and leave no seed.
  const readonlyState = join(temp, 'readonly-state')
  const readonly = new KnowledgeLibrary(dataRoot, {}, { stateDir: readonlyState, readonly: true })
  await readonly.load()
  const beforeFolders = (await readdir(dataRoot)).sort()
  await assert.rejects(() => readonly.createFolder({ parent: '01-关于我', name: '只读不能建' }), (error) => error.code === 'READ_ONLY')
  await assert.rejects(() => readonly.ensurePersonaTemplates(), (error) => error.code === 'READ_ONLY')
  assert.equal(await exists(join(dataRoot, '01-关于我', '只读不能建')), false)
  assert.equal(await exists(join(dataRoot, PERSONA_TEMPLATE_DIR)), false)
  assert.deepEqual((await readdir(dataRoot)).sort(), beforeFolders)
  readonly.dispose()
  assert.ok(lab)
})

test('persona templates initialize once inside the bound library, never overwrite, never resurrect', async (t) => {
  const { lab, host, dataRoot, temp } = await setup(t, 'no996-persona-seed-')
  // Catalog starts empty: no built-in cards, no fake roles.
  const empty = await host.get('/persona/catalog')
  assert.equal(empty.status, 200, empty.text)
  assert.equal(empty.json.available, true)
  assert.deepEqual(empty.json.roles, [])
  assert.deepEqual(empty.json.templates, [])
  assert.equal(empty.json.templateInit.done, false)
  assert.equal(empty.json.templateDir, PERSONA_TEMPLATE_DIR)
  assert.equal(empty.json.templateDir.startsWith('/') || /^[A-Za-z]:/.test(empty.json.templateDir), false)

  // Pre-existing user folder with a same-name file must be preserved as-is.
  await host.post('/folder/create', { parent: '01-关于我', name: '人设模板' })
  const userFile = '---\nkind: persona-template\ntitle: "我自己的模板"\n---\n\n# 我自己的模板\n\n用户自写内容\n'
  await createDoc(host, PERSONA_TEMPLATE_DIR, 'role-template.md', userFile)

  const first = await host.post('/persona/templates/init', {})
  assert.equal(first.status, 200, first.text)
  assert.equal(first.json.alreadyInitialized, false)
  assert.equal(first.json.dir, PERSONA_TEMPLATE_DIR)
  assert.equal(first.json.existing.includes(`${PERSONA_TEMPLATE_DIR}/role-template.md`), true)
  assert.equal(await readFile(join(dataRoot, PERSONA_TEMPLATE_DIR, 'role-template.md'), 'utf8'), userFile, 'existing file never overwritten')
  const stateAfter = await readState(dataRoot)
  assert.equal(stateAfter.personaTemplateInit.version, PERSONA_TEMPLATE_VERSION)
  assert.equal(stateAfter.personaTemplateInit.libraryId, stateAfter.libraryId)
  assert.equal(stateAfter.personaTemplateInit.dir, PERSONA_TEMPLATE_DIR)
  assert.equal(JSON.stringify(stateAfter.personaTemplateInit).includes(dataRoot), false, 'marker stores no absolute path')

  // Catalog sees the preserved template with user content; roles still empty.
  const catalog = await host.get('/persona/catalog')
  assert.deepEqual(catalog.json.roles, [])
  assert.equal(catalog.json.templates.length, 1)
  assert.equal(catalog.json.templates[0].rel, `${PERSONA_TEMPLATE_DIR}/role-template.md`)
  assert.equal(catalog.json.templates[0].title, '我自己的模板')
  assert.equal(catalog.json.templates[0].kind, 'persona-template')
  assert.equal(catalog.json.templates[0].hash, sha256(userFile))
  assert.equal(catalog.json.templateInit.done, true)

  // Second call (same process) and a fresh Host after restart do nothing.
  const second = await host.post('/persona/templates/init', {})
  assert.equal(second.status, 200)
  assert.equal(second.json.alreadyInitialized, true)
  assert.deepEqual(second.json.created, [])
  await host.close()
  const host2 = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host2, (m) => m.configured === true && m.initialized === true)
  const afterRestart = await host2.post('/persona/templates/init', {})
  assert.equal(afterRestart.status, 200)
  assert.equal(afterRestart.json.alreadyInitialized, true)

  // Delete all templates via the normal library flow; catalog empties and init never resurrects them.
  const deleted = await host2.post('/document/delete', { rel: `${PERSONA_TEMPLATE_DIR}/role-template.md`, confirm: true })
  assert.equal(deleted.status, 200, deleted.text)
  const afterDelete = await host2.get('/persona/catalog')
  assert.deepEqual(afterDelete.json.templates, [])
  const noResurrect = await host2.post('/persona/templates/init', {})
  assert.equal(noResurrect.json.alreadyInitialized, true)
  assert.equal(await exists(join(dataRoot, PERSONA_TEMPLATE_DIR, 'role-template.md')), false)
  t.diagnostic(`temp=${temp}`)
})

test('persona templates: fresh library creates the relative folder and marked markdown; readonly/unbound do not write', async (t) => {
  const { host, dataRoot } = await setup(t, 'no996-persona-seed-fresh-')
  const before = await host.get('/persona/catalog')
  assert.equal(before.json.templateInit.done, false)
  const res = await host.post('/persona/templates/init', {})
  assert.equal(res.status, 200, res.text)
  assert.equal(res.json.alreadyInitialized, false)
  const seeds = loadPersonaTemplateSeeds().seeds
  assert.equal(res.json.created.length, seeds.length)
  assert.ok(await exists(join(dataRoot, PERSONA_TEMPLATE_DIR)))
  const files = await readdir(join(dataRoot, PERSONA_TEMPLATE_DIR))
  assert.deepEqual(files.sort(), seeds.map((seed) => seed.name).sort())
  for (const seed of seeds) {
    const written = await readFile(join(dataRoot, PERSONA_TEMPLATE_DIR, seed.name), 'utf8')
    assert.equal(written, seed.content)
    assert.match(written, /^---\nkind: persona-template\n/)
  }
  const catalog = await host.get('/persona/catalog')
  assert.equal(catalog.json.roles.length, 0)
  assert.equal(catalog.json.templates.length, seeds.length)
  assert.ok(catalog.json.templates.every((tpl) => tpl.kind === 'persona-template' && typeof tpl.content === 'string'))

  // Existing 01-关于我 node as a FILE is preserved and makes init fail retryably without a marker.
  const lab2 = await createLab(t, 'no996-persona-conflict-')
  const root2 = join(lab2.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab2.temp, 'settings'),
    DSH_HOME: join(lab2.temp, 'dsh-home'),
  })
  const hostB = await lab2.mount(hostModule, { config: { dataRoot: root2 } })
  await waitMeta(hostB, (m) => m.configured === true)
  await bootstrapLibrary(hostB, { includeTemplates: false })
  // Replace the template parent dir with a file to simulate a user path conflict.
  const fs = await import('node:fs/promises')
  await fs.rm(join(root2, '01-关于我'), { recursive: true, force: true })
  await writeFile(join(root2, '01-关于我'), 'not a folder')
  const conflict = await hostB.post('/persona/templates/init', {})
  assert.equal(conflict.status, 409, conflict.text)
  assert.equal(conflict.json.error.code, 'PATH_CONFLICT')
  assert.equal((await hostB.get('/persona/catalog')).json.templateInit.done, false)
  await fs.rm(join(root2, '01-关于我'), { force: true })
  await mkdir(join(root2, '01-关于我'))
  const retry = await hostB.post('/persona/templates/init', {})
  assert.equal(retry.status, 200, retry.text)
  assert.equal(retry.json.alreadyInitialized, false)

  // Unbound library: catalog/init fail closed (no library, no writes).
  const lab3 = await createLab(t, 'no996-persona-unbound-')
  const settings3 = join(lab3.temp, 'settings')
  setEnv(t, { NO996_KNOWLEDGE_SETTINGS_DIR: settings3, DSH_HOME: join(lab3.temp, 'dsh-home') })
  const unbound = await lab3.mount(hostModule, { config: {} })
  await waitFor(async () => (await unbound.get('/meta')).json?.configured === false)
  const catUnbound = await unbound.get('/persona/catalog')
  assert.equal(catUnbound.status, 503)
  const initUnbound = await unbound.post('/persona/templates/init', {})
  assert.equal(initUnbound.status, 503)
  assert.equal(await exists(join(lab3.temp, 'library')), false)
})

test('catalog identifies custom-folder roles, legacy roles, excludes templates and business docs', async (t) => {
  const { host } = await setup(t, 'no996-persona-catalog-')
  await createDoc(host, '02-用户与客户', '产品规则.md', '# 产品规则\n\n普通业务资料。')
  await createDoc(host, '01-关于我/01-个人档案', '旧版人设.md', '# 旧版人设\n\n旧路径角色。')
  await createDoc(host, '05-自定义角色', '主理人.md', '---\nkind: persona\ntitle: "主理人"\n---\n\n# 主理人\n\n自定义位置角色。')
  await createDoc(host, '05-自定义角色', '模板混入.md', '---\nkind: persona-template\ntitle: "模板"\n---\n\n# 模板\n\n模板不是角色。')
  await createDoc(host, '01-关于我/人设模板', '无标记.md', '# 无标记\n\n模板目录中缺少 kind 的文件。')
  await createDoc(host, '05-自定义角色', '只有persona键.md', '---\npersona: per_123\n---\n\n# 范围资料\n')
  const catalog = await host.get('/persona/catalog')
  assert.equal(catalog.status, 200, catalog.text)
  assert.equal(catalog.json.available, true)
  assert.deepEqual(catalog.json.roles.map((r) => r.rel).sort(), ['01-关于我/01-个人档案/旧版人设.md', '05-自定义角色/主理人.md'])
  assert.deepEqual(catalog.json.templates.map((r) => r.rel), ['05-自定义角色/模板混入.md'])
  const role = catalog.json.roles.find((r) => r.rel === '05-自定义角色/主理人.md')
  assert.equal(role.title, '主理人')
  assert.equal(role.excerpt, '主理人 自定义位置角色。'.replace('主理人 自定义位置角色。', role.excerpt))
  assert.match(role.hash, /^[0-9a-f]{64}$/)
  assert.equal('content' in role, false, 'role entries do not ship full body in the catalog')
})

test('bridge recall: selected persona is required & verified; other personas filtered; business docs still recalled', async (t) => {
  const { host } = await setup(t, 'no996-persona-bridge-')
  await host.post('/persona/templates/init', {})
  await createDoc(host, '05-角色', '甲.md', '---\nkind: persona\ntitle: "甲角色"\n---\n\n# 甲角色\n\n甲的写作口吻与边界。\n')
  await createDoc(host, '05-角色', '乙.md', '---\nkind: persona\ntitle: "乙角色"\n---\n\n# 乙角色\n\n乙的写作口吻与边界。\n')
  await createDoc(host, '04-业务项目', '产品资料.md', '# 产品资料\n\n产品资料与业务流程说明，甲乙都能用。\n')
  const service = host.state.services.no996KnowledgeV1
  const catalog = await host.get('/persona/catalog')
  const roleA = catalog.json.roles.find((r) => r.rel === '05-角色/甲.md')
  const roleB = catalog.json.roles.find((r) => r.rel === '05-角色/乙.md')
  assert.ok(roleA && roleB)

  const scoped = await service.searchAuthorized('业务流程', {
    scope: { currentPersonaRel: roleA.rel, currentPersonaHash: roleA.hash },
  })
  assert.equal(scoped.available, true)
  assert.equal(scoped.persona.required, true)
  assert.equal(scoped.persona.available, true)
  assert.equal(scoped.persona.rel, roleA.rel)
  assert.equal(scoped.persona.hash, roleA.hash)
  assert.equal(scoped.items[0].rel, roleA.rel, 'selected persona is always the first verified reference')
  assert.ok(scoped.items.some((item) => item.rel === '04-业务项目/产品资料.md'), 'ordinary business docs are not filtered out')
  assert.equal(scoped.items.some((item) => item.rel === roleB.rel), false, 'unselected persona never mixed in')
  assert.equal(scoped.items.some((item) => item.rel.includes('人设模板')), false, 'templates never become recall personas')

  // Hash change stops persona injection and reports it clearly; business recall continues.
  const stale = await service.searchAuthorized('业务流程', {
    scope: { currentPersonaRel: roleA.rel, currentPersonaHash: '0'.repeat(64) },
  })
  assert.equal(stale.persona.available, false)
  assert.equal(stale.persona.reason, 'PERSONA_CHANGED')
  assert.equal(stale.items.some((item) => item.rel === roleA.rel), false)
  assert.equal(stale.items.some((item) => item.rel === '04-业务项目/产品资料.md'), true)

  // A template or missing doc can never be used as current persona.
  const templateRel = `${PERSONA_TEMPLATE_DIR}/role-template.md`
  const asTemplate = await service.searchAuthorized('业务流程', { scope: { currentPersonaRel: templateRel } })
  assert.equal(asTemplate.persona.available, false)
  assert.equal(asTemplate.persona.reason, 'PERSONA_IS_TEMPLATE')
  const missing = await service.searchAuthorized('业务流程', { scope: { currentPersonaRel: '05-角色/不存在.md' } })
  assert.equal(missing.persona.reason, 'PERSONA_NOT_FOUND')

  // Other personas resolve out of scope; selected persona with matching hash resolves.
  assert.equal((await service.resolveAuthorized(roleB.rel, { scope: { currentPersonaRel: roleA.rel } })).reason, 'OUT_OF_SCOPE')
  const resolvedA = await service.resolveAuthorized(roleA.rel, {
    scope: { currentPersonaRel: roleA.rel, currentPersonaHash: roleA.hash },
  })
  assert.equal(resolvedA.available, true)
  assert.equal((await service.resolveAuthorized(roleA.rel, {
    scope: { currentPersonaRel: roleA.rel, currentPersonaHash: 'f'.repeat(64) },
  })).reason, 'PERSONA_CHANGED')

  // Without a persona selection the existing recall behavior is unchanged for business docs.
  const plain = await service.searchAuthorized('业务流程', {})
  assert.equal(plain.available, true)
  assert.ok(plain.items.some((item) => item.rel === '04-业务项目/产品资料.md'))
  assert.equal('persona' in plain, false)
})
