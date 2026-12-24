/**
 * Persona-as-knowledge contract:
 * - no hard-coded examples/seeds in the persona page output or bundle
 * - pure persona/template classification, archive marking, workspace preference
 * - fail-closed current persona resolution (missing/moved/hash changed/not role)
 * - brand knowledge client folder/create + persona catalog/init calls
 * - knowledge library UI exposes new-folder entry in both UI modes (readonly disabled)
 *
 * Synthetic fixtures only; no browser storage, Host or network is touched.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

import {
  PERSONA_KNOWLEDGE_DIR,
  PERSONA_KNOWLEDGE_KIND,
  PERSONA_KNOWLEDGE_TEMPLATE_VERSION,
  PERSONA_TEMPLATE_KNOWLEDGE_DIR,
  PERSONA_TEMPLATE_KNOWLEDGE_KIND,
  buildPersonaInstructionBlock,
  classifyPersonaKnowledgeDoc,
  clearPersonaPreference,
  loadWorkspacePersona,
  parseSimpleFrontmatter,
  personaKnowledgeExcerpt,
  personaKnowledgeTitle,
  personaPreferenceStorageKey,
  readPersonaPreference,
  resolveCurrentPersona,
  verifyCurrentPersonaRead,
  withPersonaDocumentKind,
  writePersonaPreference,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge/persona.ts'
import {
  STUDIO_KNOWLEDGE_API_PREFIX,
  createStudioKnowledgeClient,
} from '../../../plugins/workbench-brand/src/client/studio-knowledge.ts'
import {
  PERSONA_KIND,
  PERSONA_TEMPLATE_DIR,
  PERSONA_TEMPLATE_KIND,
  PERSONA_TEMPLATE_VERSION,
} from '../../../plugins/workbench-knowledge/src/server/config.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const HASH_A = 'a'.repeat(64)
const HASH_B = 'b'.repeat(64)

function memoryStorage() {
  const map = new Map()
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)) },
    removeItem: (key) => { map.delete(key) },
  }
}

function role(overrides = {}) {
  return {
    rel: '05-角色/甲.md',
    title: '甲角色',
    hash: HASH_A,
    revision: 3,
    updatedAt: null,
    kind: 'persona',
    excerpt: '摘要',
    ...overrides,
  }
}

function catalog(overrides = {}) {
  return {
    available: true,
    initialized: true,
    libraryId: 'lib-1',
    revision: 3,
    readOnly: false,
    lockConflict: null,
    templateDir: PERSONA_TEMPLATE_KNOWLEDGE_DIR,
    templateVersion: PERSONA_KNOWLEDGE_TEMPLATE_VERSION,
    templateInit: { done: true, version: PERSONA_KNOWLEDGE_TEMPLATE_VERSION, at: '2026-01-01T00:00:00.000Z', dir: PERSONA_TEMPLATE_KNOWLEDGE_DIR },
    roles: [role()],
    templates: [{ ...role({ rel: `${PERSONA_TEMPLATE_KNOWLEDGE_DIR}/role-template.md`, title: '模板', kind: 'persona-template', hash: HASH_B }), content: '---\nkind: persona-template\n---\n\n# 模板\n' }],
    reason: null,
    ...overrides,
  }
}

test('persona constants match the knowledge Host; classification mirrors Host rules without the persona key', () => {
  assert.equal(PERSONA_KNOWLEDGE_KIND, PERSONA_KIND)
  assert.equal(PERSONA_TEMPLATE_KNOWLEDGE_KIND, PERSONA_TEMPLATE_KIND)
  assert.equal(PERSONA_TEMPLATE_KNOWLEDGE_DIR, PERSONA_TEMPLATE_DIR)
  assert.equal(PERSONA_KNOWLEDGE_TEMPLATE_VERSION, PERSONA_TEMPLATE_VERSION)
  assert.equal(PERSONA_KNOWLEDGE_DIR, '01-关于我')
  assert.equal(PERSONA_TEMPLATE_KNOWLEDGE_DIR, '01-关于我/人设模板')

  assert.equal(classifyPersonaKnowledgeDoc('任意/位置.md', '---\nkind: persona\n---\n# 甲'), 'persona')
  assert.equal(classifyPersonaKnowledgeDoc('任意/位置.md', '---\nkind: persona-template\n---\n# 模板'), 'persona-template')
  assert.equal(classifyPersonaKnowledgeDoc('01-关于我/旧档案.md', '# 旧档案'), 'persona')
  assert.equal(classifyPersonaKnowledgeDoc('01-关于我/01-个人档案/旧档案.md', '# 旧档案'), 'persona')
  assert.equal(classifyPersonaKnowledgeDoc('01-关于我/人设模板/无标记.md', '# 模板'), null)
  assert.equal(classifyPersonaKnowledgeDoc('05-角色/甲.md', '---\npersona: per_1\n---\n# 甲'), null, 'persona frontmatter key is a scope id, not a role marker')
  assert.equal(classifyPersonaKnowledgeDoc('05-角色/甲.md', '---\nkind: note\n---\n# 甲'), null)
  assert.equal(classifyPersonaKnowledgeDoc('02-业务/资料.md', '# 普通资料'), null)

  assert.equal(personaKnowledgeTitle('a/fallback.md', '---\ntitle: "声明标题"\n---\n# 正文标题'), '声明标题')
  assert.equal(personaKnowledgeTitle('a/fallback.md', '# 正文标题\n正文'), '正文标题')
  assert.equal(personaKnowledgeTitle('a/fallback.md', '正文'), 'fallback')
  assert.equal(personaKnowledgeExcerpt('---\ntitle: x\n---\n# 标题\n\n- 正文一\n- 正文二'), '正文一 正文二')
  assert.deepEqual(parseSimpleFrontmatter('---\nkind: persona\ntitle: "T"\n---\n# B').data, { kind: 'persona', title: 'T' })
})

test('withPersonaDocumentKind marks archived/template-copied drafts as persona and never mutates input', () => {
  const template = '---\nkind: persona-template\ntitle: "通用模板"\ncategory: x\n---\n\n# 通用模板\n\n正文\n'
  const archived = withPersonaDocumentKind(template, 'persona', '我的角色')
  assert.match(archived, /^---\nkind: persona\ntitle: "我的角色"\ncategory: x\n---\n\n# 通用模板\n\n正文\n$/)
  assert.equal((archived.match(/^kind:/gm) ?? []).length, 1)
  assert.equal(template.includes('kind: persona-template'), true)
  const blank = withPersonaDocumentKind('# 空白\n\n正文', 'persona', '新角色')
  assert.equal(blank, '---\nkind: persona\ntitle: "新角色"\n---\n\n# 空白\n\n正文')
  const noTitle = withPersonaDocumentKind('---\nkind: persona-template\ntitle: "旧"\n---\n正文', 'persona')
  assert.equal(noTitle, '---\nkind: persona\n---\n\n正文')
})

test('workspace persona preference is scoped by space + workspace marker + libraryId and stores only a reference', () => {
  const storage = memoryStorage()
  const scope = { spaceId: 'space-1', libraryId: 'lib-1' }
  const key = personaPreferenceStorageKey(scope)
  assert.ok(key.startsWith('no996.workbench.persona.current.v1:'))
  assert.ok(key.includes('space=space-1'))
  assert.ok(key.includes('ws=space'), 'falls back to space scope when no workspace marker is provided')
  assert.ok(key.includes('library=lib-1'))
  assert.notEqual(personaPreferenceStorageKey({ ...scope, workspaceRef: 'ws-other' }), key)
  assert.notEqual(personaPreferenceStorageKey({ ...scope, libraryId: 'lib-2' }), key)
  assert.notEqual(personaPreferenceStorageKey({ ...scope, spaceId: 'space-2' }), key)

  const saved = writePersonaPreference(storage, scope, { rel: '05-角色/甲.md', title: '甲角色', hash: HASH_A, selectedAt: '2026-01-02T00:00:00.000Z' })
  assert.ok(saved)
  const raw = storage.getItem(key)
  assert.equal(raw.includes('正文'), false)
  assert.equal(raw.includes('content'), false)
  assert.deepEqual(Object.keys(JSON.parse(raw)).sort(), ['hash', 'libraryId', 'rel', 'selectedAt', 'title'])
  assert.deepEqual(readPersonaPreference(storage, scope), saved)
  assert.equal(readPersonaPreference(storage, { ...scope, libraryId: 'lib-2' }), null, 'another library never reads the old reference')
  assert.equal(readPersonaPreference(storage, { ...scope, workspaceRef: 'ws-other' }), null)

  // Corrupt or library-mismatched records fail closed.
  storage.setItem(key, '{bad json')
  assert.equal(readPersonaPreference(storage, scope), null)
  storage.setItem(key, JSON.stringify({ ...saved, libraryId: 'lib-other' }))
  assert.equal(readPersonaPreference(storage, scope), null)
  const broken = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') }, removeItem() { throw new Error('blocked') } }
  assert.equal(readPersonaPreference(broken, scope), null)
  assert.equal(writePersonaPreference(broken, scope, { rel: 'x', hash: HASH_A }), null)
  assert.equal(clearPersonaPreference(broken, scope), false)

  writePersonaPreference(storage, scope, { rel: '05-角色/甲.md', title: '甲角色', hash: HASH_A })
  assert.equal(clearPersonaPreference(storage, scope), true)
  assert.equal(readPersonaPreference(storage, scope), null)
  assert.equal(writePersonaPreference(null, scope, { rel: 'x', hash: HASH_A }), null)
})

test('current persona resolution fails closed on unavailable/missing/changed/template/library mismatch and never selects another persona', () => {
  const pref = { rel: '05-角色/甲.md', title: '甲角色', hash: HASH_A, libraryId: 'lib-1', selectedAt: 'now' }
  const ok = resolveCurrentPersona({ preference: pref, catalog: catalog() })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.canInject, true)
  assert.equal(ok.persona.rel, pref.rel)

  const none = resolveCurrentPersona({ preference: null, catalog: catalog() })
  assert.equal(none.status, 'none')
  assert.equal(none.canInject, false)

  const uninit = resolveCurrentPersona({ preference: pref, catalog: catalog({ available: false, initialized: false, reason: 'NOT_INITIALIZED', roles: [], templates: [] }) })
  assert.equal(uninit.status, 'uninitialized')
  assert.equal(uninit.canInject, false)
  const offline = resolveCurrentPersona({ preference: pref, catalog: catalog({ available: false, reason: 'ROOT_MISSING', roles: [], templates: [] }) })
  assert.equal(offline.status, 'unavailable')

  const switched = resolveCurrentPersona({ preference: pref, catalog: catalog({ libraryId: 'lib-2' }) })
  assert.equal(switched.status, 'library-changed')
  assert.equal(switched.canInject, false)

  const changed = resolveCurrentPersona({ preference: pref, catalog: catalog({ roles: [role({ hash: HASH_B })] }) })
  assert.equal(changed.status, 'hash-changed')
  assert.equal(changed.canInject, false)
  assert.match(changed.message, /已停止注入/)

  const missing = resolveCurrentPersona({ preference: { ...pref, rel: '05-角色/被移走.md' }, catalog: catalog() })
  assert.equal(missing.status, 'missing')
  assert.equal(missing.canInject, false)

  const templatePref = { ...pref, rel: `${PERSONA_TEMPLATE_KNOWLEDGE_DIR}/role-template.md`, hash: HASH_B }
  const asTemplate = resolveCurrentPersona({ preference: templatePref, catalog: catalog() })
  assert.equal(asTemplate.status, 'not-role')
  assert.equal(asTemplate.canInject, false)

  const nonRole = resolveCurrentPersona({ preference: pref, catalog: catalog({ roles: [role({ kind: 'persona-template' })] }) })
  assert.equal(nonRole.status, 'not-role')
  assert.equal(nonRole.canInject, false)
})

test('loadWorkspacePersona, verifyCurrentPersonaRead and required instruction block', async () => {
  const storage = memoryStorage()
  const scope = { spaceId: 'space-1', libraryId: 'lib-1', storage }
  writePersonaPreference(storage, scope, { rel: '05-角色/甲.md', title: '甲角色', hash: HASH_A })
  const stub = { personaCatalog: async () => catalog() }
  const state = await loadWorkspacePersona(stub, scope)
  assert.equal(state.resolution.status, 'ok')
  assert.equal(state.preference.rel, '05-角色/甲.md')

  const content = '---\nkind: persona\ntitle: "甲角色"\n---\n\n# 甲角色\n\n正文内容\n'
  const readOk = { rel: '05-角色/甲.md', content, hash: HASH_A, libraryId: 'lib-1' }
  assert.deepEqual(verifyCurrentPersonaRead({ read: readOk, persona: role(), libraryId: 'lib-1' }), { ok: true, content })
  assert.equal(verifyCurrentPersonaRead({ read: { ...readOk, rel: '05-角色/乙.md' }, persona: role() }).ok, false)
  assert.equal(verifyCurrentPersonaRead({ read: { ...readOk, hash: HASH_B }, persona: role() }).reason, 'PERSONA_CHANGED')
  assert.equal(verifyCurrentPersonaRead({ read: { ...readOk, libraryId: 'lib-2' }, persona: role(), libraryId: 'lib-1' }).reason, 'LIBRARY_CHANGED')
  assert.equal(verifyCurrentPersonaRead({ read: { ...readOk, content: '---\nkind: persona-template\n---\n正文' }, persona: role() }).reason, 'PERSONA_NOT_ROLE')
  assert.equal(verifyCurrentPersonaRead({ read: null, persona: role() }).ok, false)

  const block = buildPersonaInstructionBlock(role(), '内容'.repeat(100), 40)
  assert.ok(block.startsWith('【当前人设 · 必需已验证引用】'))
  assert.ok(block.includes('05-角色/甲.md'))
  assert.ok(block.includes(`${HASH_A.slice(0, 16)}…`))
  assert.ok(block.includes('不替代用户当前指令'))
  assert.ok(block.includes('已截断'))
  assert.ok(block.length < 500)
})

test('brand knowledge client sends folder/create and persona catalog/init contracts; malformed responses fail closed', async () => {
  const calls = []
  const responses = [
    { rel: '01-关于我/人设模板', name: '人设模板', parent: '01-关于我', created: true, revision: 7 },
    {
      available: true, initialized: true, libraryId: 'lib-1', revision: 7, readOnly: false, lockConflict: null,
      templateDir: '01-关于我/人设模板', templateVersion: 1,
      templateInit: { done: false, version: null, at: null, dir: '01-关于我/人设模板' },
      roles: [{ rel: '05-角色/甲.md', title: '甲角色', hash: HASH_A, revision: 7, updatedAt: null, kind: 'persona', excerpt: '摘要', content: 'should-be-dropped' }],
      templates: [{ rel: '01-关于我/人设模板/role-template.md', title: '模板', hash: HASH_B, kind: 'persona-template', revision: 7, excerpt: '模板', content: '---\nkind: persona-template\n---\n# 模板\n' }],
      reason: null,
    },
    { ok: true, alreadyInitialized: false, created: ['01-关于我/人设模板/role-template.md'], existing: [], dir: '01-关于我/人设模板', version: 1, libraryId: 'lib-1', revision: 8 },
  ]
  const request = async (method, path, body) => {
    calls.push({ method, path, body })
    return responses[calls.length - 1]
  }
  const client = createStudioKnowledgeClient({ request })

  const folder = await client.createFolder({ parent: '01-关于我', name: ' 人设模板 ' })
  assert.equal(folder.rel, '01-关于我/人设模板')
  assert.equal(folder.created, true)
  const cat = await client.personaCatalog()
  assert.equal(cat.available, true)
  assert.equal(cat.libraryId, 'lib-1')
  assert.equal(cat.roles.length, 1)
  assert.equal('content' in cat.roles[0], false, 'role catalog entries never carry body content')
  assert.equal(cat.templates[0].kind, 'persona-template')
  assert.equal(cat.templates[0].content.includes('kind: persona-template'), true)
  const init = await client.initPersonaTemplates()
  assert.equal(init.ok, true)
  assert.deepEqual(init.created, ['01-关于我/人设模板/role-template.md'])

  assert.deepEqual(calls, [
    { method: 'POST', path: `${STUDIO_KNOWLEDGE_API_PREFIX}/folder/create`, body: { name: '人设模板', parent: '01-关于我' } },
    { method: 'GET', path: `${STUDIO_KNOWLEDGE_API_PREFIX}/persona/catalog`, body: undefined },
    { method: 'POST', path: `${STUDIO_KNOWLEDGE_API_PREFIX}/persona/templates/init`, body: {} },
  ])

  await assert.rejects(() => client.createFolder({ parent: '', name: '   ' }), (error) => error.code === 'INVALID_NAME')
  await assert.rejects(() => client.createFolder({ name: 'x', parent: 42 }), (error) => error.code === 'INVALID_PATH')
  const malformed = createStudioKnowledgeClient({ request: async () => ({ available: 'yes', roles: [{ rel: 'no-title' }], templates: [{ rel: 't.md', title: 'T', kind: 'persona-template' }] }) })
  const normalized = await malformed.personaCatalog()
  assert.equal(normalized.available, false, 'non-boolean availability fails closed')
  assert.deepEqual(normalized.roles, [])
  assert.deepEqual(normalized.templates, [], 'template entries need rel/title/hash')
})

test('persona page SSR and source bundle contain no fixed example drafts/cards or fictional people; draft starts blank', async () => {
  const source = read('plugins/workbench-brand/src/client/studios/restored/persona.tsx')
  assert.equal(existsSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/persona/examples.ts')), false)
  for (const token of ['PERSONA_SEED_CARDS', 'EXAMPLE_DRAFT', 'PERSONA_EXAMPLE_INTRO', '内容表达默认人设', '专业顾问默认人设', '轻量表达预览', '完整档案预览', '对话口吻预览', '林峰', '大健康研究院']) {
    assert.equal(source.includes(token), false, `persona.tsx still references example: ${token}`)
  }
  const catalogHookSource = read('plugins/workbench-brand/src/client/studios/restored/persona/hooks/usePersonaCatalog.ts')
  assert.ok(catalogHookSource.includes('personaCatalog()') || catalogHookSource.includes('loadWorkspacePersona') || catalogHookSource.includes('client.personaCatalog'), 'reads live catalog from bound knowledge base')
  assert.ok(catalogHookSource.includes('initPersonaTemplates'), 'triggers one-time default template initialization')
  assert.ok(catalogHookSource.includes('resolveCurrentPersona'), 'resolves workspace current persona fail-closed')
  assert.ok(source.includes('withPersonaDocumentKind'), 'archive marks kind: persona')

  const result = await build({
    entryPoints: [resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/persona.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const bundleText = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', bundleText)(require, module, module.exports)
  const html = renderToStaticMarkup(React.createElement(module.exports.RestoredPersonaStudio, {
    context: { spaceId: 'persona-test-space' },
    injectStyle: false,
  }))
  assert.ok(html.includes('data-persona-view="home"'))
  assert.ok(html.includes('data-persona-knowledge-status="loading"'))
  assert.ok(html.includes('data-persona-new=""'))
  assert.equal((html.match(/data-persona-card="/g) ?? []).length, 0)
  assert.equal((html.match(/data-persona-role="/g) ?? []).length, 0)
  assert.equal((html.match(/data-persona-template="/g) ?? []).length, 0)
  const introMatch = /data-persona-intro-input=""[^>]*>([\s\S]*?)<\/textarea>/.exec(html)
  assert.ok(introMatch, 'intro textarea is present')
  assert.equal(introMatch[1], '', 'initial draft intro is blank')
  for (const forbidden of [
    '内容表达默认人设', '专业顾问默认人设', '轻量表达预览', '完整档案预览', '对话口吻预览',
    '林峰', '大健康研究院', 'EXAMPLE_DRAFT', 'PERSONA_SEED_CARDS', 'PERSONA_EXAMPLE_INTRO',
    '填入示例', '还原示例介绍',
  ]) {
    assert.equal(bundleText.includes(forbidden), false, `built persona bundle must not contain: ${forbidden}`)
    assert.equal(html.includes(forbidden), false, `SSR DOM must not contain: ${forbidden}`)
  }
  // Client bundle knows the live knowledge endpoints (not inlined cards).
  assert.ok(bundleText.includes('/persona/catalog'))
  assert.ok(bundleText.includes('/persona/templates/init'))
})

test('knowledge library UI provides new-folder entry/form in both modes, disabled for readonly', () => {
  const indexSrc = [
    'plugins/workbench-knowledge/src/client/index.tsx',
    'plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx',
    'plugins/workbench-knowledge/src/client/knowledge/library-dialogs.tsx',
    'plugins/workbench-knowledge/src/client/knowledge/use-knowledge-editor.ts',
  ].map(read).join('\n')
  const css = read('plugins/workbench-knowledge/src/client/styles.css')
  for (const token of [
    'data-nkb-toggle-new-folder',
    'data-nkb-new-folder',
    'data-nkb-new-folder-parent',
    'data-nkb-new-folder-name',
    'data-nkb-new-folder-create',
    "api('/folder/create'",
    'setShowNewFolder',
    'setNewFolderParent',
    'setFolderName',
  ]) {
    if (token === 'setFolderName') continue
    assert.ok(indexSrc.includes(token), `knowledge index missing folder UI token: ${token}`)
  }
  assert.ok(indexSrc.includes('setNewFolderName'), 'folder name state exists')
  assert.ok(indexSrc.includes("setNewFolderParent(currentDir)"), 'parent defaults to current document directory')
  assert.ok(indexSrc.includes('disabled={readOnly}'), 'readonly disables write actions')
  // The folder entry is not gated by the user/developer mode switch.
  const folderButtonStart = indexSrc.indexOf('data-nkb-toggle-new-folder')
  assert.ok(folderButtonStart > 0)
  const around = indexSrc.slice(folderButtonStart - 450, folderButtonStart + 120)
  assert.equal(around.includes('uiMode'), false, 'new folder exists in both user and developer modes')
  assert.ok(around.includes('disabled={readOnly}'))
  assert.ok(around.includes('onClick={() => {') || around.includes('onClick={() =>'))
  assert.ok(css.includes('.nkb-library__sidehead') || css.includes('.nkb-library__tree'), 'existing library tree CSS scope remains')
})
