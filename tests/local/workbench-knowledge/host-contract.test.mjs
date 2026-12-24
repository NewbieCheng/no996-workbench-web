/**
 * Knowledge Host — pure contract checks on the built artifact.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-contract.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { loadKnowledgeHost, makeTempRoot, exists } from './helpers.mjs'

const host = await loadKnowledgeHost()

/** Formal top-level directories exactly as written in the product spec §3. */
const EXPECTED_TOP = [
  '00-总控台',
  '01-关于我',
  '02-用户与客户',
  '03-收集箱',
  '04-业务项目',
  '05-学习与情报',
  '06-知识与方法论',
  '07-内容资产',
  '08-AI工具与工作流',
  '09-复盘与成长',
  '10-历史归档',
]
const EXPECTED_PROJECT_SUBDIRS = [
  '00-项目说明',
  '01-目标与计划',
  '02-项目资料',
  '03-执行与进度',
  '04-会议与决策',
  '05-成果与交付',
  '06-数据与反馈',
  '07-项目复盘',
]

test('built lib/host.js exports the official route contract', () => {
  assert.equal(host.name, 'no996-workbench-knowledge')
  assert.equal(host.PLUGIN_ID, 'no996-workbench-knowledge')
  assert.deepEqual(host.inject, ['webServer', 'connection'])
  assert.equal(host.API_PREFIX, '/api/workbench-knowledge')
  assert.equal(typeof host.apply, 'function')
  assert.equal(host.LIBRARY_DIRNAME, '超级AI助理')
  assert.equal(host.SKILLS_DIR, '08-AI工具与工作流/01-Skills技能库')
  assert.equal(host.ARCHIVE_DIR, '10-历史归档')
})

test('11 formal top-level directories: exact names and order', () => {
  assert.ok(Array.isArray(host.TOP_DIRS))
  assert.deepEqual(host.TOP_DIRS.map((entry) => entry.name), EXPECTED_TOP)
  for (const entry of host.TOP_DIRS) {
    assert.equal(typeof entry.desc, 'string')
    assert.ok(entry.desc.length > 0, `${entry.name} has a description`)
    assert.ok(Array.isArray(entry.children) && entry.children.length > 0, `${entry.name} offers optional second-level templates`)
    assert.equal(new Set(entry.children).size, entry.children.length, `${entry.name} children are unique`)
  }
  // 03 must route chat excerpts / unresolved items to their documented sub-areas.
  const inbox = host.TOP_DIRS.find((entry) => entry.name === '03-收集箱')
  assert.ok(inbox.children.includes('03-聊天记录'))
  assert.ok(inbox.children.includes('07-待确认与待分类'))
  assert.ok(host.TOP_DIRS.find((entry) => entry.name === '08-AI工具与工作流').children.includes('01-Skills技能库'))
})

test('project template: 8 exact subdirectories', () => {
  assert.deepEqual(host.PROJECT_SUBDIRS, EXPECTED_PROJECT_SUBDIRS)
  assert.equal(host.PROJECT_SUBDIRS.length, 8)
})

test('validateRoot rejects unsafe / conflicting roots and accepts a private temp root', async (t) => {
  const temp = await makeTempRoot(t, 'no996-kb-validate-')
  const env = { DSH_HOME: join(temp, 'dsh-home') }
  const safe = join(temp, '超级AI助理')
  assert.deepEqual(host.validateRoot(safe, env), { ok: true, root: resolve(safe) })
  assert.deepEqual(host.validateRoot(`"${safe}"`, env), { ok: true, root: resolve(safe) })

  const rejects = [
    [undefined, 'DATA_ROOT_REQUIRED'],
    ['', 'DATA_ROOT_REQUIRED'],
    ['   ', 'DATA_ROOT_REQUIRED'],
    ['relative/path', 'DATA_ROOT_NOT_ABSOLUTE'],
    ['./相对', 'DATA_ROOT_NOT_ABSOLUTE'],
    [homedir(), 'DATA_ROOT_UNSAFE'],
    [env.DSH_HOME, 'DATA_ROOT_UNSAFE'],
    [join(temp, 'MyBrain'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, 'MyBrain', 'memory'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, 'workbench', 'memory-engine'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, 'workbench', 'memory-engine', 'state.json'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, '.no996'), 'DATA_ROOT_CONFLICT_MEMORY'],
    [join(temp, '超级AI助理', '.no996', 'cached'), 'DATA_ROOT_CONFLICT_MEMORY'],
  ]
  if (process.platform === 'win32') {
    rejects.push(['C:\\', 'DATA_ROOT_UNSAFE'], ['C:/', 'DATA_ROOT_UNSAFE'], ['D:\\', 'DATA_ROOT_UNSAFE'])
  } else {
    rejects.push(['/', 'DATA_ROOT_UNSAFE'])
  }
  for (const [raw, code] of rejects) {
    const result = host.validateRoot(raw, env)
    assert.equal(result.ok, false, `validateRoot(${JSON.stringify(raw)}) must be rejected`)
    assert.equal(result.code, code, `validateRoot(${JSON.stringify(raw)}) code`)
  }
})

test('validateRoot rejects a root that already contains MyBrain (cross-containment) without creating anything', async (t) => {
  const temp = await makeTempRoot(t, 'no996-kb-cross-')
  const env = { DSH_HOME: join(temp, 'dsh-home') }
  // A data root with a sibling 超级AI助理 is the normal workbench layout and is allowed.
  const dataRoot = join(temp, 'data')
  const sibling = join(dataRoot, '超级AI助理')
  assert.equal(host.validateRoot(sibling, env).ok, true)

  // Pointing the library at a directory that itself already holds MyBrain would
  // mix the two stores; it must be refused (sibling layout above stays legal).
  const { mkdir } = await import('node:fs/promises')
  await mkdir(join(sibling, 'MyBrain'), { recursive: true })
  const result = host.validateRoot(sibling, env)
  assert.equal(result.ok, false, 'root containing a MyBrain child is refused')
  assert.equal(result.code, 'DATA_ROOT_CONFLICT_MEMORY')
})

test('safeRel accepts only relative in-library resource identifiers', () => {
  const { safeRel } = host
  assert.equal(safeRel('00-总控台/05-项目管理/项目索引.md'), '00-总控台/05-项目管理/项目索引.md')
  assert.equal(safeRel('04-业务项目\\04-客户交付\\项目\\00-项目说明\\README.md'), '04-业务项目/04-客户交付/项目/00-项目说明/README.md')
  assert.equal(safeRel('./01-关于我/长期事实.md'), '01-关于我/长期事实.md')
  for (const bad of [
    undefined, null, '', '   ', '/etc/passwd', 'C:/Windows/win.ini', 'C:\\Windows\\win.ini', 'D:relative.md',
    '../outside.md', '00-总控台/../../outside.md', '00-总控台/..', '00-总控台\\..\\..\\outside.md',
    '.no996/knowledge-state.json', '00-总控台/.no996/state.json', '.git/config', '00-总控台/node_modules/x.js',
    '\\\\server\\share\\file.md', '//server/share/file.md', '.', './', '00-总控台/file\u0000.md',
  ]) {
    assert.equal(safeRel(bad), null, `safeRel(${JSON.stringify(bad)}) must be null`)
  }
})

test('resolveConfiguredRoot precedence (lead ruling): config > explicit env > persisted settings > workbench sibling suggestion', async (t) => {
  const temp = await makeTempRoot(t, 'no996-kb-resolve-')
  const env = { DSH_HOME: join(temp, 'dsh-home') }
  const configRoot = join(temp, 'from-config')
  const envRoot = join(temp, 'from-env')
  const wbRoot = join(temp, 'from-workbench')
  const settingsRoot = join(temp, 'from-settings')

  assert.deepEqual(host.resolveConfiguredRoot({}, {}, {}), {
    ok: false,
    code: 'DATA_ROOT_UNCONFIGURED',
    root: null,
    source: null,
  })

  const fromConfig = host.resolveConfiguredRoot({ dataRoot: configRoot }, { ...env, WORKBENCH_KNOWLEDGE_DATA_ROOT: envRoot, NO996_WORKBENCH_DATA_ROOT: wbRoot }, { dataRoot: settingsRoot })
  assert.equal(fromConfig.ok, true)
  assert.equal(fromConfig.source, 'config')
  assert.equal(fromConfig.root, resolve(configRoot))

  const fromEnv = host.resolveConfiguredRoot({}, { ...env, WORKBENCH_KNOWLEDGE_DATA_ROOT: envRoot, NO996_WORKBENCH_DATA_ROOT: wbRoot }, { dataRoot: settingsRoot })
  assert.equal(fromEnv.ok, true)
  assert.equal(fromEnv.source, `env:${host.DATA_ROOT_ENV}`)
  assert.equal(fromEnv.root, resolve(envRoot))

  // The workbench env is only a suggestion: a user-confirmed persisted setting wins over it.
  const settingsOverWorkbench = host.resolveConfiguredRoot({}, { ...env, NO996_WORKBENCH_DATA_ROOT: wbRoot }, { dataRoot: settingsRoot })
  assert.equal(settingsOverWorkbench.ok, true)
  assert.equal(settingsOverWorkbench.source, 'settings')
  assert.equal(settingsOverWorkbench.root, resolve(settingsRoot))

  // Without any persisted setting the unconfirmed sibling suggestion is presented, never created.
  const fromWorkbench = host.resolveConfiguredRoot({}, { ...env, NO996_WORKBENCH_DATA_ROOT: wbRoot }, {})
  assert.equal(fromWorkbench.ok, true)
  assert.equal(fromWorkbench.source, 'workbench')
  assert.equal(fromWorkbench.root, resolve(join(wbRoot, '超级AI助理')))
  assert.equal(await exists(join(wbRoot, '超级AI助理')), false, 'suggested sibling root is not created before confirmation')

  const fromSettings = host.resolveConfiguredRoot({}, env, { dataRoot: settingsRoot })
  assert.equal(fromSettings.ok, true)
  assert.equal(fromSettings.source, 'settings')
  assert.equal(fromSettings.root, resolve(settingsRoot))
})

test('settingsDir: explicit dir > explicit DSH_HOME, never guessed HOME in these tests', async (t) => {
  const temp = await makeTempRoot(t, 'no996-kb-settings-dir-')
  const explicit = join(temp, 'settings-explicit')
  const dshHome = join(temp, 'dsh-home')
  assert.equal(host.settingsDir({ [host.SETTINGS_DIR_ENV]: explicit, DSH_HOME: dshHome }), resolve(explicit))
  assert.equal(host.settingsDir({ DSH_HOME: dshHome }), resolve(join(dshHome, 'plugin-data')))
  // An explicit relative settings dir is ignored in favour of DSH_HOME.
  assert.equal(host.settingsDir({ [host.SETTINGS_DIR_ENV]: 'relative', DSH_HOME: dshHome }), resolve(join(dshHome, 'plugin-data')))
})
