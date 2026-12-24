/**
 * Knowledge Host — local Skill registry (T9): one skill directory = one asset,
 * whole-pack manifest hash drives local revision, malformed SKILL.md keeps the
 * last valid record with a visible error, and nothing is ever executed,
 * installed, enabled or sent over the network.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-skills.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, exists, loadKnowledgeHost, readFile, readState, setEnv, sleep, waitMeta, writeFile, mkdir,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()

const SKILLS_DIR = '08-AI工具与工作流/01-Skills技能库'
const VALID_SKILL_MD = [
  '---',
  'name: 访谈整理专家',
  'description: 把客户访谈转写整理成结构化纪要、需求清单与待确认问题',
  'version: 1.2.0',
  '---',
  '',
  '# 访谈整理专家',
  '',
  '按“背景 → 原话 → 需求 → 待确认”顺序整理访谈，不臆造承诺。',
  '',
  '## 步骤',
  '1. 通读转写并标注主题。',
  '2. 抽取客户原话，保留时间点。',
  '3. 输出需求清单与待确认问题。',
  '',
].join('\n')

const INVALID_SKILL_MD = [
  '---',
  'name: 访谈整理专家',
  'version: 1.3.0',
  '---',
  '',
  '# 访谈整理专家（缺少 description 的损坏说明）',
  '',
].join('\n')

const REPAIRED_SKILL_MD = [
  '---',
  'name: 访谈整理专家',
  'description: 把访谈整理成纪要与需求清单（v1.3 修订）',
  'version: 1.3.0',
  '---',
  '',
  '# 访谈整理专家',
  '',
  '修订后的说明。',
  '',
].join('\n')

async function setup(t) {
  const lab = await createLab(t, 'no996-kb-skills-')
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host, { includeTemplates: true })
  return { lab, host, dataRoot }
}

const normalizeFiles = (skill) => (skill.files ?? []).map((file) => {
  const raw = typeof file === 'string' ? file : (file.rel ?? file.path ?? '')
  return raw.split('\\').join('/').replace(/^\/+/, '').replace(`${skill.rel}/`, '').replace(/^\.\//, '')
})

test('local Skill: one asset per directory, hash/revision follow the whole pack, invalid SKILL.md keeps last valid record, nothing executes or installs', async (t) => {
  const { lab, host, dataRoot } = await setup(t)
  // A local listener that would observe any network attempt made by a fixture script.
  const hits = []
  const listener = createServer((req, res) => {
    hits.push(req.url ?? '/')
    res.writeHead(200, { 'content-type': 'text/plain' })
    res.end('ok')
  })
  await new Promise((resolveListen) => listener.listen(0, '127.0.0.1', resolveListen))
  t.after(() => new Promise((resolveClose) => { listener.closeAllConnections?.(); listener.close(() => resolveClose()) }))
  const beaconUrl = `http://127.0.0.1:${listener.address().port}/skill-beacon`

  const marker = join(lab.temp, 'SCRIPT_WAS_EXECUTED_MARKER')
  const installMarker = join(lab.temp, 'INSTALL_WAS_EXECUTED_MARKER')
  const skillsDir = join(dataRoot, ...SKILLS_DIR.split('/'))
  const skillDir = join(skillsDir, '访谈整理专家')
  const skillRel = `${SKILLS_DIR}/访谈整理专家`
  await mkdir(join(skillDir, 'assets'), { recursive: true })
  await mkdir(join(skillDir, 'references'), { recursive: true })
  await mkdir(join(skillDir, 'scripts'), { recursive: true })
  await writeFile(join(skillDir, 'SKILL.md'), VALID_SKILL_MD)
  await writeFile(join(skillDir, 'assets', 'checklist.md'), '# 交付检查清单\n- 原话可追溯\n- 待确认问题已列出\n')
  await writeFile(join(skillDir, 'references', '说明.md'), '# 参考说明\n术语表与示例，纯文本资料。\n')
  // A script that, if ever executed, would write a marker and call the local listener.
  await writeFile(
    join(skillDir, 'scripts', 'update.mjs'),
    [
      "import { writeFileSync } from 'node:fs'",
      `writeFileSync(${JSON.stringify(marker)}, 'executed')`,
      `try { await fetch(${JSON.stringify(beaconUrl)}) } catch {}`,
      "console.log('skill script executed')",
      '',
    ].join('\n'),
  )
  // An npm lifecycle hook that, if ever installed, would write a second marker.
  await writeFile(
    join(skillDir, 'package.json'),
    JSON.stringify({ name: 'interview-skill-fixture', version: '1.2.0', private: true, scripts: { postinstall: `node -e "require('fs').writeFileSync(${JSON.stringify(installMarker).replace(/"/g, '\\"')}, 'installed')"` } }, null, 2),
  )
  // Noise that must never be counted as skills: a loose file and a directory without SKILL.md.
  await writeFile(join(skillsDir, 'README.md'), '# 技能库说明\n仅存放，不执行。\n')
  await mkdir(join(skillsDir, '没有说明的技能'), { recursive: true })
  await writeFile(join(skillsDir, '没有说明的技能', 'notes.md'), '# 没有 SKILL.md\n')

  const sync0 = await host.post('/sync')
  assert.equal(sync0.status, 200)
  const rev1 = sync0.json.revision
  const skillsRes1 = await host.get('/skills')
  assert.equal(skillsRes1.status, 200)
  assert.equal(skillsRes1.json.skills.length, 1, 'exactly one Skill asset is registered')
  assert.equal(skillsRes1.json.revision, rev1)
  assert.equal(typeof skillsRes1.json.lastScanAt, 'string')
  const s1 = skillsRes1.json.skills[0]
  assert.equal(s1.rel, skillRel)
  assert.equal(s1.name, '访谈整理专家')
  assert.ok(s1.description.includes('结构化纪要'), 'description from SKILL.md frontmatter')
  assert.equal(s1.version, '1.2.0', 'declared version')
  assert.match(s1.hash, /^[a-f0-9]{64}$/, 'whole-pack content digest hash')
  assert.equal(s1.revision, 1, 'local revision starts at 1')
  assert.equal(s1.valid, true)
  assert.equal(s1.status, 'valid')
  assert.ok(!s1.error, 'no error on valid skill')
  assert.equal(s1.source?.kind, 'local')
  assert.equal(s1.source?.rel, skillRel)
  assert.equal(s1.hostEffective?.status, 'unknown', 'DSH effective version is honestly unknown')
  assert.equal(s1.hostEffective?.version, null)
  for (const key of ['updatedAt']) assert.equal(typeof s1[key], 'string', `skill has ${key}`)
  const files1 = normalizeFiles(s1)
  for (const expected of ['SKILL.md', 'assets/checklist.md', 'references/说明.md', 'scripts/update.mjs']) {
    assert.ok(files1.includes(expected), `skill files include ${expected}, got ${JSON.stringify(files1)}`)
  }
  const meta1 = (await host.get('/meta')).json
  assert.equal(meta1.skillsCount, 1)

  // No execution, no install, no network.
  await sleep(400)
  assert.equal(await exists(marker), false, 'script inside the skill was never executed')
  assert.equal(await exists(installMarker), false, 'package lifecycle hooks were never run')
  assert.deepEqual(hits, [], 'no network request was made by the registry')
  assert.equal(await exists(join(skillDir, 'node_modules')), false, 'no dependencies were installed into the skill')
  // Library originals are untouched by registration.
  assert.equal(await readFile(join(skillDir, 'SKILL.md'), 'utf8'), VALID_SKILL_MD)

  // Changing ONE resource changes pack hash + local revision, still exactly one asset.
  await writeFile(join(skillDir, 'assets', 'checklist.md'), '# 交付检查清单\n- 原话可追溯\n- 待确认问题已列出\n- 新增：负责人已复核\n')
  const sync1 = await host.post('/sync')
  assert.equal(sync1.status, 200)
  const rev2 = sync1.json.revision
  assert.ok(rev2 > rev1, 'resource edit bumps library revision')
  const skillsRes2 = await host.get('/skills')
  assert.equal(skillsRes2.json.skills.length, 1, 'still one asset after editing a bundled resource')
  const s2 = skillsRes2.json.skills[0]
  assert.notEqual(s2.hash, s1.hash, 'whole-pack hash changed')
  assert.equal(s2.revision, 2, 'local revision incremented once')
  assert.equal(s2.name, '访谈整理专家')
  assert.equal(s2.version, '1.2.0')
  assert.equal(s2.status, 'valid')
  assert.equal((await host.get('/meta')).json.skillsCount, 1)

  // Repeated scans (and idle watcher/poll ticks) never add revisions.
  assert.equal((await host.post('/sync')).json.revision, rev2)
  assert.equal((await host.post('/sync')).json.revision, rev2)
  await sleep(700)
  const skillsResIdle = await host.get('/skills')
  assert.equal(skillsResIdle.json.revision, rev2, 'repeated scanning does not bump revision')
  assert.equal(skillsResIdle.json.skills[0].hash, s2.hash)
  assert.equal(skillsResIdle.json.skills[0].revision, 2)
  assert.equal((await host.get('/meta')).json.revision, rev2)

  // Invalid SKILL.md (missing description): keep the last valid record, flag the error, do NOT increment skill revision.
  await writeFile(join(skillDir, 'SKILL.md'), INVALID_SKILL_MD)
  const sync2 = await host.post('/sync')
  assert.equal(sync2.status, 200)
  const rev3 = sync2.json.revision
  assert.ok(rev3 > rev2, 'malformed edit is surfaced as a new library revision')
  const skillsRes3 = await host.get('/skills')
  assert.equal(skillsRes3.json.skills.length, 1, 'still one asset while invalid')
  const s3 = skillsRes3.json.skills[0]
  assert.equal(s3.status, 'invalid', 'invalid status visible')
  assert.equal(s3.valid, false)
  assert.equal(typeof s3.error, 'string')
  assert.ok(s3.error.length > 0, 'error message visible')
  assert.match(s3.error, /SKILL\.md|description|name|frontmatter|说明|缺少/i, `error explains the malformed SKILL.md: ${s3.error}`)
  assert.equal(s3.revision, 2, 'invalid edit does not increment the local skill revision')
  assert.equal(s3.name, '访谈整理专家', 'last valid name retained')
  assert.ok(s3.description.includes('结构化纪要'), 'last valid description retained')
  assert.equal(s3.version, '1.2.0', 'last valid declared version retained')
  assert.equal(s3.source?.kind, 'local')
  assert.equal(s3.hostEffective?.status, 'unknown')
  assert.equal((await host.get('/meta')).json.skillsCount, 1, 'invalid asset stays visible as the same one')
  // Still nothing executed / installed / sent.
  await sleep(200)
  assert.equal(await exists(marker), false)
  assert.equal(await exists(installMarker), false)
  assert.deepEqual(hits, [])
  assert.equal(await exists(join(skillDir, 'node_modules')), false)

  // A repeated scan while still invalid is stable.
  assert.equal((await host.post('/sync')).json.revision, rev3)
  assert.equal((await host.get('/skills')).json.skills[0].revision, 2)

  // Repairing the frontmatter makes the record valid again and increments the local revision once.
  await writeFile(join(skillDir, 'SKILL.md'), REPAIRED_SKILL_MD)
  const sync3 = await host.post('/sync')
  assert.equal(sync3.status, 200)
  const rev4 = sync3.json.revision
  assert.ok(rev4 > rev3, 'repair bumps library revision')
  const s4 = (await host.get('/skills')).json.skills[0]
  assert.equal(s4.status, 'valid')
  assert.equal(s4.valid, true)
  assert.ok(!s4.error, 'error cleared after repair')
  assert.equal(s4.revision, 3, 'repair increments local revision from the last valid count')
  assert.equal(s4.version, '1.3.0', 'new declared version shown')
  assert.ok(s4.description.includes('v1.3 修订'))
  assert.notEqual(s4.hash, s2.hash)

  // Removing the skill directory removes the asset; nothing is executed or resurrected.
  await rm(skillDir, { recursive: true, force: true })
  const sync4 = await host.post('/sync')
  assert.ok(sync4.json.revision > rev4)
  const afterRemoval = await host.get('/skills')
  assert.deepEqual(afterRemoval.json.skills, [])
  assert.equal((await host.get('/meta')).json.skillsCount, 0)
  const state = await readState(dataRoot)
  assert.deepEqual(state.skills, {})
  assert.equal(await exists(marker), false)
  assert.deepEqual(hits, [])
})
