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
import {
  STAGE3_PRESET_ENTRIES,
  STAGE3_TEAM_TEMPLATES,
  getStage3Template,
  validateStage3Template,
} from '../../../shared/stage3-contract.ts'
import {
  DEFAULT_OUT_DIR,
  PRESET_BUNDLE_FILES,
  PRESET_PACKAGE_NAME,
  assertStage3ProfessionalMapping,
  buildCordisPatch,
  buildPresetBundleFiles,
  buildPresetIndexJs,
  buildPresetPackageJson,
  buildPresetReadme,
  buildStage3Persona,
  checkPresetBundle,
} from '../../../scripts/generate-team-presets.mjs'
import {
  STAGE3_ROLE_PROFESSIONAL_MAPPINGS,
  STAGE3_SKILL_ROUTING_CANDIDATES,
  validateStage3ProfessionalMapping,
} from '../../../shared/stage3-routing.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..', '..', '..')
const BUNDLE_DIR = join(REPO_ROOT, 'plugins', 'workbench-team-presets')
const GENERATOR = join(REPO_ROOT, 'scripts', 'generate-team-presets.mjs')
const EXPECTED_FILES = ['README.md', 'cordis.patch.yml', 'index.js', 'package.json']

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
  assert.equal(pkg.version, '1.0.0')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'index.js')
  assert.deepEqual(pkg.exports, {
    '.': './index.js',
    './cordis.patch.yml': './cordis.patch.yml',
    './package.json': './package.json',
  })
  assert.equal(pkg.dsh.manifestVersion, 1)
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.engines.dsh, '>=0.3.0-rc.4 <0.4.0-0')
  assert.deepEqual(pkg.files, ['index.js', 'cordis.patch.yml', 'README.md'])
  assert.deepEqual(Object.keys(pkg.dsh).sort(), ['bundle', 'manifestVersion'])
  assert.equal(pkg.dependencies, undefined)
  assert.equal(pkg.scripts, undefined)
  assert.deepEqual(pkg, buildPresetPackageJson())
  // The package directory itself is valid for the official CLI's package.json lookup.
  assert.equal(DEFAULT_OUT_DIR, BUNDLE_DIR)
})

test('index.js is an inert Host entry: exports name, empty apply(), no imports or side effects', async () => {
  const source = readBundleFile('index.js')
  assert.match(source, /export const name = 'no996-workbench-team-presets'/)
  assert.match(source, /export function apply\(\) \{\}/)
  assert.doesNotMatch(source, /\bimport\b|\bexport\s+\{|\brequire\(|\bprocess\.|\bfetch\(|node:|\bconsole\./)
  assert.equal(source, buildPresetIndexJs())
  const loaded = await import(pathToFileURL(join(BUNDLE_DIR, 'index.js')).href)
  assert.equal(loaded.name, PRESET_PACKAGE_NAME)
  assert.equal(typeof loaded.apply, 'function')
  assert.equal(loaded.apply(), undefined)
  assert.deepEqual(Object.keys(loaded).sort(), ['apply', 'name'])
})

test('cordis.patch.yml parses into one official insert with 29 preset rows, 29 non-empty personas and stable orders', () => {
  const rows = parsePatchRows()
  assert.equal(rows.length, 29)
  assert.equal(STAGE3_PRESET_ENTRIES.length, 29)

  const byPresetId = new Map()
  const rowIds = new Set()
  for (const row of rows) {
    assert.equal(typeof row.id, 'string')
    assert.equal(rowIds.has(row.id), false, `duplicate row id ${row.id}`)
    rowIds.add(row.id)
    assert.equal(row.name, '@deepseek-ai/dsh-agent-preset')
    assert.ok(row.config && typeof row.config === 'object')
    assert.deepEqual(Object.keys(row.config).sort(), ['description', 'id', 'name', 'order', 'plugins'])
    assert.equal(typeof row.config.id, 'string')
    assert.equal(byPresetId.has(row.config.id), false, `duplicate config.id ${row.config.id}`)
    assert.equal(row.id, `preset-${row.config.id}`)
    assert.match(row.id, /^preset-no996-[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.equal(Number.isInteger(row.config.order), true)
    byPresetId.set(row.config.id, row)
  }
  assert.equal(byPresetId.size, 29)

  const expectedPresetIds = STAGE3_PRESET_ENTRIES.map((entry) => entry.presetId)
  assert.deepEqual([...byPresetId.keys()], expectedPresetIds, 'row order follows template then role order')
  assert.deepEqual(
    rows.map((row) => row.config.order),
    Array.from({ length: 29 }, (_, index) => 900 + index),
    'orders are high, contiguous and stable',
  )

  for (const entry of STAGE3_PRESET_ENTRIES) {
    const template = getStage3Template(entry.templateId)
    assert.ok(template)
    const role = template.roles.find((candidate) => candidate.id === entry.roleId)
    assert.ok(role)
    // The embedded template is always valid contract data.
    assert.equal(validateStage3Template(template).ok, true)
    const row = byPresetId.get(entry.presetId)
    assert.ok(row, `missing row for ${entry.presetId}`)
    assert.equal(row.config.id, role.presetId)
    assert.equal(row.config.id, `no996-${template.shortId}-${role.id}`)
    assert.equal(row.config.name, `${role.name} · ${template.name}`)
    assert.equal(row.config.order, entry.order)
    assert.equal(typeof row.config.description, 'string')
    assert.ok(row.config.description.trim().length > 0)
    assert.ok(row.config.description.includes(entry.presetId))
    assert.ok(row.config.description.includes(template.name))
    assert.ok(row.config.description.includes(role.name))
    assert.ok(row.config.description.includes(template.id))

    assert.ok(Array.isArray(row.config.plugins))
    const persona = row.config.plugins.find((plugin) => plugin.id === 'persona')
    assert.ok(persona, `${entry.presetId} has persona plugin`)
    assert.equal(persona.name, '@deepseek-ai/dsh-persona')
    assert.ok(persona.config && typeof persona.config === 'object')
    const prefix = persona.config.prefix
    assert.equal(typeof prefix, 'string')
    assert.ok(prefix.trim().length > 0, 'persona prefix must be non-empty')
    assert.equal(prefix, buildStage3Persona(template, role))
    assert.ok(prefix.startsWith(`你是${template.name}的${role.name}。`), 'prefix starts with template and role names')
    for (const section of ['职责：', '工作说明：', '输入：', '输出：', '可用资料与工具：', '验收：', '交接：']) {
      assert.ok(prefix.includes(section), `${entry.presetId} prefix has ${section}`)
    }
    assert.ok(prefix.includes(`职责：${role.duty}`))
    assert.ok(prefix.includes(role.brief))
    for (const item of role.inputs) assert.ok(prefix.includes(item), `prefix includes input ${item}`)
    for (const item of role.outputs) assert.ok(prefix.includes(item), `prefix includes output ${item}`)
    for (const item of role.acceptance) assert.ok(prefix.includes(item), `prefix includes acceptance ${item}`)
    for (const targetId of role.handoffTo) {
      const targetName = template.roles.find((candidate) => candidate.id === targetId).name
      assert.ok(prefix.includes(targetName), `prefix names handoff target ${targetName}`)
    }
    if (role.reviewer) {
      assert.ok(prefix.includes('独立于作者'))
      assert.ok(prefix.includes('不修改原稿'))
    }
    if (role.lead) {
      assert.ok(prefix.includes('allowedAgentPresets'))
      assert.ok(prefix.includes('唯一负责人'))
    } else {
      assert.equal(prefix.includes('唯一负责人'), false)
    }
  }
})

test('only the five leads declare official tool-subagent with allowedAgentPresets limited to their own template non-lead roles', () => {
  const rows = parsePatchRows()
  const rowIds = new Set(rows.map((row) => row.config.id))
  const allowedPluginNames = new Set([
    '@deepseek-ai/dsh-persona',
    '@deepseek-ai/dsh-tool-subagent-control',
    '@deepseek-ai/dsh-tool-subagent',
  ])
  const pluginNameCounts = new Map()
  for (const row of rows) {
    const template = STAGE3_TEAM_TEMPLATES.find((candidate) =>
      candidate.roles.some((role) => role.presetId === row.config.id),
    )
    assert.ok(template, `${row.config.id} belongs to a template`)
    const role = template.roles.find((candidate) => candidate.presetId === row.config.id)
    const plugins = row.config.plugins
    assert.equal(Array.isArray(plugins), true)
    assert.deepEqual(plugins.map((plugin) => plugin.id), role.lead ? ['persona', 'tool-subagent-control', 'tool-subagent'] : ['persona', 'tool-subagent-control'])
    for (const plugin of plugins) {
      assert.equal(allowedPluginNames.has(plugin.name), true, `unexpected plugin name ${plugin.name}`)
      pluginNameCounts.set(plugin.name, (pluginNameCounts.get(plugin.name) ?? 0) + 1)
    }
    const persona = plugins[0]
    assert.equal(persona.id, 'persona')
    assert.equal(persona.name, '@deepseek-ai/dsh-persona')
    assert.deepEqual(Object.keys(persona.config), ['prefix'])

    const control = plugins.find((plugin) => plugin.id === 'tool-subagent-control')
    assert.ok(control)
    assert.equal(control.name, '@deepseek-ai/dsh-tool-subagent-control')
    assert.deepEqual(control.config, { interrupt: false })

    const subagent = plugins.find((plugin) => plugin.id === 'tool-subagent')
    if (!role.lead) {
      assert.equal(subagent, undefined, `${role.presetId} is not a lead and must not declare tool-subagent`)
      continue
    }
    assert.ok(subagent, `${role.presetId} lead declares tool-subagent`)
    assert.equal(subagent.name, '@deepseek-ai/dsh-tool-subagent')
    assert.deepEqual(Object.keys(subagent.config).sort(), ['allowedAgentPresets', 'provider', 'toolName'])
    assert.equal(subagent.config.provider, 'spawn')
    assert.equal(subagent.config.toolName, 'subagent')
    assert.ok(Array.isArray(subagent.config.allowedAgentPresets))
    const expectedAllowed = template.roles.filter((candidate) => !candidate.lead).map((candidate) => candidate.presetId)
    assert.deepEqual(subagent.config.allowedAgentPresets, expectedAllowed)
    assert.equal(new Set(subagent.config.allowedAgentPresets).size, expectedAllowed.length)
    assert.equal(subagent.config.allowedAgentPresets.includes(role.presetId), false, 'lead cannot dispatch itself')
    for (const allowed of subagent.config.allowedAgentPresets) {
      assert.ok(rowIds.has(allowed), `allowed preset ${allowed} must exist in the bundle`)
      assert.ok(allowed.startsWith(`no996-${template.shortId}-`), 'allowed presets stay inside the same template')
      assert.equal(allowed, template.roles.find((candidate) => candidate.presetId === allowed).presetId)
    }
    for (const other of STAGE3_TEAM_TEMPLATES) {
      if (other.id === template.id) continue
      for (const candidate of other.roles) {
        assert.equal(subagent.config.allowedAgentPresets.includes(candidate.presetId), false, 'no cross-template dispatch')
      }
    }
  }
  assert.equal(pluginNameCounts.get('@deepseek-ai/dsh-persona'), 29)
  assert.equal(pluginNameCounts.get('@deepseek-ai/dsh-tool-subagent-control'), 29)
  assert.equal(pluginNameCounts.get('@deepseek-ai/dsh-tool-subagent'), 5)

  const leadIds = rows.filter((row) => row.config.plugins.some((plugin) => plugin.id === 'tool-subagent')).map((row) => row.config.id)
  assert.deepEqual(leadIds, [
    'no996-ecommerce-commander',
    'no996-selfmedia-chief-editor',
    'no996-audience-strategy-lead',
    'no996-brand-commander',
    'no996-review-ops-lead',
  ])
  const allowedCounts = rows
    .filter((row) => row.config.plugins.some((plugin) => plugin.id === 'tool-subagent'))
    .map((row) => row.config.plugins.find((plugin) => plugin.id === 'tool-subagent').config.allowedAgentPresets.length)
  assert.deepEqual(allowedCounts, [6, 3, 4, 6, 5])
  const reviewerRow = rows.find((row) => row.config.id === 'no996-brand-independent-reviewer')
  assert.ok(reviewerRow)
  assert.deepEqual(reviewerRow.config.plugins.map((plugin) => plugin.id), ['persona', 'tool-subagent-control'])
  assert.equal(reviewerRow.config.name, '独立审核岗 · 品牌整案交付组')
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
  assert.equal(check.files.length, 4)

  const readme = readBundleFile('README.md')
  assert.ok(readme.includes('dsh plugin --profile web add ./plugins/workbench-team-presets'))
  assert.ok(readme.includes('./` 前缀不能省略'))
  assert.ok(readme.includes('重启'))
  assert.ok(readme.includes('每个空间'))
  assert.ok(readme.includes('不会自动启动模型'))
  assert.ok(readme.includes('不会自动启动模型、发送消息或派工'))
  for (const entry of STAGE3_PRESET_ENTRIES) {
    assert.ok(readme.includes(entry.presetId), `README lists ${entry.presetId}`)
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
  assert.equal(patch.split('\n').filter((line) => /^    - id: "preset-no996-/.test(line)).length, 29)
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
  assert.match(result.stdout, /29 presets across 5 templates are up to date/)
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
    assert.match(first.stdout, /written: package\.json, index\.js, cordis\.patch\.yml, README\.md/)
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
    assert.match(second.stdout, /unchanged: package\.json, index\.js, cordis\.patch\.yml, README\.md/)
    for (const name of PRESET_BUNDLE_FILES) {
      assert.equal(readFileSync(join(outDir, name), 'utf8'), before[name].content)
      assert.equal(statSync(join(outDir, name)).mtimeMs, before[name].mtimeMs, 'idempotent write must leave files untouched')
    }

    const cleanCheck = runGenerator(['--check', '--out', outDir])
    assert.equal(cleanCheck.status, 0, cleanCheck.stderr)
    assert.equal(cleanCheck.stderr, '')
    assert.match(cleanCheck.stdout, /29 presets across 5 templates are up to date/)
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

test('generated README documents the machine-checked 29-role professional mapping and missing skill state while legacy presets stay active', () => {
  const validation = assertStage3ProfessionalMapping()
  assert.equal(validation.ok, true)
  assert.deepEqual(validation.errors, [])
  assert.equal(validation.legacyRoleCount, 29)
  assert.equal(validation.legacyPresetCount, 29)
  assert.equal(validation.activeTargetPresetIds.length, 11)
  assert.deepEqual(validation.sharedTargetPresetIds, [
    'no996-pro-content-creation',
    'no996-pro-product-planning',
    'no996-pro-visual-design',
  ])
  assert.equal(STAGE3_ROLE_PROFESSIONAL_MAPPINGS.length, 29)
  assert.equal(validateStage3ProfessionalMapping().ok, true)

  // Current emitted bundle remains the compatible 29 legacy presets, not the planned shared set.
  const rows = parsePatchRows()
  assert.equal(rows.length, 29)
  assert.deepEqual(
    rows.map((row) => row.config.id),
    STAGE3_ROLE_PROFESSIONAL_MAPPINGS.map((row) => row.legacyPresetId),
  )
  for (const row of STAGE3_ROLE_PROFESSIONAL_MAPPINGS) {
    assert.equal(rows.some((patchRow) => patchRow.config.id === row.professionalPresetId && row.professionalPresetId !== row.legacyPresetId), false, 'shared professional presets are not emitted before caller migration')
  }

  const readme = readBundleFile('README.md')
  assert.ok(readme.includes('29 岗位到可复用专业预设的映射'))
  assert.ok(readme.includes('旧 29 个岗位预设 ID'))
  assert.ok(readme.includes('active-compat-alias'))
  assert.ok(readme.includes('缺失 Skill'))
  assert.ok(readme.includes('迁移完成后的活动预设数为 11'))
  for (const row of STAGE3_ROLE_PROFESSIONAL_MAPPINGS) {
    assert.ok(readme.includes(row.legacyPresetId), `mapping README lists legacy ${row.legacyPresetId}`)
    assert.ok(readme.includes(row.professionalPresetId), `mapping README lists target ${row.professionalPresetId}`)
    assert.ok(readme.includes(row.capabilityFamily), `mapping README lists family ${row.capabilityFamily}`)
    assert.ok(readme.includes(row.reason), `mapping README lists reason for ${row.legacyPresetId}`)
  }
  for (const candidate of STAGE3_SKILL_ROUTING_CANDIDATES) {
    assert.ok(readme.includes(candidate.pageId))
    assert.ok(readme.includes(candidate.businessMode))
    assert.ok(readme.includes(candidate.professionalPresetId))
    assert.ok(readme.includes(candidate.status))
  }
  assert.equal(readBundleFile('README.md'), buildPresetReadme())
})
