import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import YAML from 'yaml'
import { TEAM_PRESETS } from '../../../shared/team-presets.ts'
import { BUNDLED_TEAM_SKILLS, DEPARTMENT_SKILLS } from '../../../shared/department-skills.ts'
import {
  DEFAULT_OUT_DIR,
  PRESET_BUNDLE_FILES,
  PRESET_PACKAGE_NAME,
  assertAllDepartmentsBackedByRealSkills,
  buildCordisPatch,
  buildPresetBundleFiles,
  buildPresetIndexJs,
  buildPresetPackageJson,
  buildPresetReadme,
  buildStage3Persona,
  checkPresetBundle,
} from '../../../scripts/generate-team-presets.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..', '..')
const BUNDLE_DIR = join(REPO_ROOT, 'plugins', 'workbench-team-presets')
const GENERATOR = join(REPO_ROOT, 'scripts', 'generate-team-presets.mjs')
const EXPECTED_FILES = ['README.md', 'cordis.patch.yml', 'department-skills.json', 'index.js', 'locale', 'package.json', 'skills']

function readBundleFile(name) {
  return readFileSync(join(BUNDLE_DIR, name), 'utf8')
}

function runGenerator(args, options = {}) {
  return spawnSync(process.execPath, ['--experimental-strip-types', GENERATOR, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    ...options,
  })
}

function parsePatchRows() {
  const doc = YAML.parse(readBundleFile('cordis.patch.yml'))
  assert.ok(Array.isArray(doc), 'cordis.patch.yml must be a YAML sequence')
  assert.equal(doc.length, 1, 'patch must contain exactly one top-level insert operation')
  assert.deepEqual(Object.keys(doc[0]), ['insert'])
  assert.ok(Array.isArray(doc[0].insert))
  return doc[0].insert
}

test('package.json declares the official static bundle manifest for no996-workbench-team-presets', () => {
  const pkg = JSON.parse(readBundleFile('package.json'))
  assert.equal(pkg.name, 'no996-workbench-team-presets')
  assert.equal(pkg.private, true)
  assert.equal(pkg.version, '2.2.0')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'index.js')
  assert.deepEqual(pkg.exports, {
    '.': './index.js',
    './cordis.patch.yml': './cordis.patch.yml',
    './department-skills.json': './department-skills.json',
    './locale/*.json': './locale/*.json',
    './skills/*': './skills/*',
    './package.json': './package.json',
  })
  assert.equal(pkg.dsh.manifestVersion, 1)
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.engines.dsh, '>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-0 <0.5.0-0 || >=0.5.0-0 <0.6.0-0')
  assert.deepEqual(pkg.files, ['index.js', 'cordis.patch.yml', 'department-skills.json', 'skills', 'README.md', 'locale'])
  assert.deepEqual(Object.keys(pkg.dsh).sort(), ['bundle', 'manifestVersion'])
  assert.equal(pkg.dependencies, undefined)
  assert.equal(pkg.scripts, undefined)
  assert.deepEqual(pkg, buildPresetPackageJson())
  // The package directory itself is valid for the official CLI's package.json lookup.
  assert.equal(DEFAULT_OUT_DIR, BUNDLE_DIR)
})

test('index.js registers bundled department Skills safely when Host provides skills service', async () => {
  const source = readBundleFile('index.js')
  assert.match(source, /export const name = 'no996-workbench-team-presets'/)
  assert.match(source, /export function apply\(ctx\)/)
  assert.doesNotMatch(source, /\bimport\b|\brequire\(|\bprocess\.|\bfetch\(|node:|\bconsole\./)
  assert.equal(source, buildPresetIndexJs())
  const loaded = await import(pathToFileURL(join(BUNDLE_DIR, 'index.js')).href)
  assert.equal(loaded.name, PRESET_PACKAGE_NAME)
  assert.equal(typeof loaded.apply, 'function')
  // Safe no-op without Host context
  assert.equal(loaded.apply(), undefined)
  // Registers every bundled department skill via ctx.inject(['skills'], ...)
  const registered = []
  let disposed = 0
  loaded.apply({
    inject(deps, fn) {
      assert.deepEqual(deps, ['skills'])
      const cleanup = fn({
        skills: {
          register(def) {
            registered.push(def)
            return () => { disposed += 1 }
          },
        },
      })
      cleanup()
    },
  })
  assert.equal(registered.length, BUNDLED_TEAM_SKILLS.length)
  assert.equal(disposed, BUNDLED_TEAM_SKILLS.length)
  assert.doesNotThrow(() => assertAllDepartmentsBackedByRealSkills())
  for (const dept of DEPARTMENT_SKILLS) {
    assert.ok(dept.skills.length >= 1, `department ${dept.name} must bind at least one real skill`)
  }
})

test('eight native presets are stable, distinct and keep delegation exclusive to the lead', () => {
  const [skills, ...rows] = parsePatchRows()
  assert.deepEqual(skills, { id: 'no996-department-skills', name: './index.js' })
  const ids = ['no996-team-lead', 'no996-text', 'no996-image', 'no996-review', 'no996-advisor', 'no996-dispatcher', 'no996-business', 'no996-product-ops']
  assert.deepEqual(rows.map(row => row.config.id), ids)
  assert.deepEqual(rows.map(row => row.config.name), ['团队主管', '文本创作', '图片生成', '独立审核', '总参谋', '调度员', '商务部', '产品运营部'])
  assert.deepEqual(rows.map(row => row.config.order), ids.map((_, index) => 900 + index))
  for (const [index, row] of rows.entries()) {
    const { config } = row
    assert.equal(row.id, `preset-${config.id}`)
    assert.equal(row.name, '@deepseek-ai/dsh-agent-preset')
    assert.deepEqual(Object.keys(config).sort(), ['description', 'id', 'name', 'order', 'plugins'])
    assert.ok(config.description.trim())
    const expected = [
      { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: buildStage3Persona(TEAM_PRESETS[index]) } },
      { id: 'tool-subagent-control', name: '@deepseek-ai/dsh-tool-subagent-control', config: { interrupt: false } },
    ]
    if (index === 0) expected.push({
      id: 'tool-subagent', name: '@deepseek-ai/dsh-tool-subagent',
      config: { provider: 'spawn', toolName: 'subagent', agentPreset: 'no996-text', allowedAgentPresets: [...ids.slice(1), 'openfilm-video-editing'] },
    })
    if (['no996-text', 'no996-image', 'no996-review', 'no996-business', 'no996-product-ops'].includes(config.id)) expected.push({ id: 'tool-skill', name: '@deepseek-ai/dsh-tool-skill' })
    assert.deepEqual(config.plugins, expected)
    assert.ok(config.plugins[0].config.prefix.startsWith(`你是不加班工作台的${config.name}。`))
  }
  const [lead, text, image, review] = rows.map(row => row.config.plugins[0].config.prefix)
  for (const keyword of ['按需求自动选择方案', '明确指定或切换', '快速创作', '图文协作', '完整交付', 'team_task_create', 'team_task_update', 'agent_preset', 'send_message', ...ids.slice(1)]) {
    assert.ok(lead.includes(keyword), keyword)
  }
  assert.match(text, /Skill/)
  assert.match(lead, /video-script:no996-text.*video-edit:openfilm-video-editing/)
  assert.match(lead, /blocked_by.*优先复用.*team_task_get.*最新 revision.*复审/)
  assert.match(image, /codex_image_generate.*回执与附件/)
  assert.match(review, /独立于作者.*不修改原稿/)
  assert.equal(JSON.parse(readBundleFile('locale/zh.json')).meta.title, '不加班 · 团队预设')
  assert.ok(JSON.parse(readBundleFile('locale/en.json')).meta.description)
})

test('generated files match the generator byte-for-byte, are deterministic, and contain no machine absolute paths', () => {
  const files = buildPresetBundleFiles()
  assert.deepEqual(Object.keys(files), PRESET_BUNDLE_FILES)
  assert.deepEqual(buildPresetBundleFiles(), files, 'builder is deterministic')
  assert.deepEqual(buildCordisPatch(), buildCordisPatch(), 'patch builder is deterministic')
  assert.equal(buildPresetReadme(), files['README.md'])
  assert.equal(buildPresetIndexJs(), files['index.js'])
  assert.equal(`${JSON.stringify(buildPresetPackageJson(), null, 2)}\n`, files['package.json'])
  assert.deepEqual(readdirSync(BUNDLE_DIR).sort(), EXPECTED_FILES)
  for (const name of PRESET_BUNDLE_FILES) {
    assert.equal(readBundleFile(name), files[name], `${name} must match the generator output`)
  }
  const check = checkPresetBundle()
  assert.equal(check.ok, true)
  assert.deepEqual(check.mismatches, [])
  assert.equal(check.files.length, PRESET_BUNDLE_FILES.length)

  const readme = readBundleFile('README.md')
  assert.ok(readme.includes('dsh plugin --profile web add ./plugins/workbench-team-presets'))
  assert.ok(readme.includes('./` 前缀不能省略'))
  assert.ok(readme.includes('重启'))
  assert.ok(readme.includes('每个空间'))
  assert.ok(readme.includes('不会自动启动模型'))
  assert.ok(readme.includes('不会自动启动模型、发送消息或派工'))
  for (const entry of TEAM_PRESETS) {
    assert.ok(readme.includes(entry.id), `README lists ${entry.id}`)
  }
  const forbidden = [/[A-Za-z]:[\\/]/, /(?:^|[\s(`])\/(?:Users|home|root|tmp|var)\//, /\\\\[A-Za-z0-9._-]+\\/]
  for (const name of PRESET_BUNDLE_FILES) {
    const content = readBundleFile(name)
    assert.equal(content.includes(REPO_ROOT), false, `${name} must not embed the repository absolute path`)
    assert.equal(content.includes(REPO_ROOT.replaceAll('\\', '/')), false)
    for (const pattern of forbidden) {
      assert.equal(pattern.test(content), false, `${name} must not contain machine absolute paths (${pattern})`)
    }
    assert.equal(content.includes('\r\n'), false, `${name} uses LF newlines`)
    assert.ok(content.endsWith('\n'), `${name} ends with newline`)
  }
  const patch = readBundleFile('cordis.patch.yml')
  assert.ok(patch.startsWith('# Generated by scripts/generate-team-presets.mjs'))
  assert.equal(patch.split('\n').filter((line) => /^    - id: "preset-no996-/.test(line)).length, 8)
})

test('generator --check validates the committed bundle without writing', () => {
  const before = Object.fromEntries(
    PRESET_BUNDLE_FILES.map((name) => {
      const path = join(BUNDLE_DIR, name)
      return [name, { content: readFileSync(path, 'utf8'), mtimeMs: statSync(path).mtimeMs, size: statSync(path).size }]
    }),
  )
  const result = runGenerator(['--check'])
  assert.equal(result.status, 0, `check failed: ${result.stderr}`)
  assert.equal(result.stderr, '')
  assert.match(result.stdout, /8 presets are up to date/)
  for (const name of PRESET_BUNDLE_FILES) {
    const path = join(BUNDLE_DIR, name)
    assert.equal(readFileSync(path, 'utf8'), before[name].content)
    assert.equal(statSync(path).mtimeMs, before[name].mtimeMs, '--check must not rewrite files')
    assert.equal(statSync(path).size, before[name].size)
  }
})

test('generator writes deterministic files to --out, is idempotent, and --check fails read-only on drift', () => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'no996-team-presets-'))
  const outDir = join(tempRoot, 'out')
  try {
    // 1) First generation into a temp directory equals the committed bundle.
    const first = runGenerator(['--out', outDir])
    assert.equal(first.status, 0, first.stderr)
    assert.match(first.stdout, /written: package\.json, index\.js, cordis\.patch\.yml, department-skills\.json, README\.md/)
    assert.deepEqual(readdirSync(outDir).sort(), EXPECTED_FILES)
    const committed = buildPresetBundleFiles()
    for (const name of PRESET_BUNDLE_FILES) {
      assert.equal(readFileSync(join(outDir, name), 'utf8'), committed[name])
    }

    // 2) Re-running is a no-op: content, size and mtime are unchanged.
    const before = Object.fromEntries(
      PRESET_BUNDLE_FILES.map((name) => [name, { content: readFileSync(join(outDir, name), 'utf8'), mtimeMs: statSync(join(outDir, name)).mtimeMs }]),
    )
    const second = runGenerator(['--out', outDir])
    assert.equal(second.status, 0, second.stderr)
    assert.match(second.stdout, /written: \(none\)/)
    assert.match(second.stdout, /unchanged: package\.json, index\.js, cordis\.patch\.yml, department-skills\.json, README\.md/)
    for (const name of PRESET_BUNDLE_FILES) {
      assert.equal(readFileSync(join(outDir, name), 'utf8'), before[name].content)
      assert.equal(statSync(join(outDir, name)).mtimeMs, before[name].mtimeMs, 'idempotent write must leave files untouched')
    }

    const cleanCheck = runGenerator(['--check', '--out', outDir])
    assert.equal(cleanCheck.status, 0, cleanCheck.stderr)
    assert.equal(cleanCheck.stderr, '')
    assert.match(cleanCheck.stdout, /8 presets are up to date/)
    assert.deepEqual(readdirSync(outDir).sort(), EXPECTED_FILES, '--check does not create files')

    // 3) Drift: --check reports both a modified file and a missing file, exits non-zero and never repairs them.
    const dirtyYaml = `${committed['cordis.patch.yml']}# manual drift\n`
    writeFileSync(join(outDir, 'cordis.patch.yml'), dirtyYaml, 'utf8')
    rmSync(join(outDir, 'index.js'))
    const drift = runGenerator(['--check', '--out', outDir])
    assert.notEqual(drift.status, 0)
    assert.match(drift.stderr, /MISMATCH/)
    assert.match(drift.stderr, /cordis\.patch\.yml: content-mismatch/)
    assert.match(drift.stderr, /index\.js: missing/)
    assert.equal(readFileSync(join(outDir, 'cordis.patch.yml'), 'utf8'), dirtyYaml, '--check must not overwrite drift')
    assert.equal(existsSync(join(outDir, 'index.js')), false, '--check must not create missing files')
    assert.equal(checkPresetBundle(outDir).ok, false)

    // 4) Regeneration repairs drift, then --check passes again.
    const repaired = runGenerator(['--out', outDir])
    assert.equal(repaired.status, 0, repaired.stderr)
    assert.match(repaired.stdout, /written: index\.js, cordis\.patch\.yml/)
    assert.equal(readFileSync(join(outDir, 'cordis.patch.yml'), 'utf8'), committed['cordis.patch.yml'])
    assert.equal(readFileSync(join(outDir, 'index.js'), 'utf8'), committed['index.js'])
    const finalCheck = runGenerator(['--check', '--out', outDir])
    assert.equal(finalCheck.status, 0, finalCheck.stderr)

    // 5) Read-only checks on a directory that does not exist do not create it.
    const absentDir = join(tempRoot, 'absent')
    const absentCheck = runGenerator(['--check', '--out', absentDir])
    assert.notEqual(absentCheck.status, 0)
    assert.match(absentCheck.stderr, /missing/)
    assert.equal(existsSync(absentDir), false)

    // 6) CLI argument validation.
    const help = runGenerator(['--help'])
    assert.equal(help.status, 0)
    assert.match(help.stdout, /Usage:/)
    const unknown = runGenerator(['--bogus'])
    assert.notEqual(unknown.status, 0)
    assert.match(unknown.stderr, /未知参数/)
    const missingValue = runGenerator(['--out'])
    assert.notEqual(missingValue.status, 0)
    assert.match(missingValue.stderr, /--out 需要一个目录参数/)
  } finally {
    rmSync(tempRoot, { recursive: true, force: true })
  }
})
