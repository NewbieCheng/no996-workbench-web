/**
 * Real-repository gate tests (pure Node static analysis).
 * These guard package wiring, registry completeness, reusable baseline gate
 * and both CLI entry points. No browser, no model calls, no writes.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..', '..')

function runCli(relScript, args = [], timeout = 120000) {
  const result = spawnSync(process.execPath, [path.join(root, relScript), ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: '1' },
  })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
}

function parseJson(stdout, label) {
  try {
    return JSON.parse(stdout)
  } catch (error) {
    assert.fail(`${label} did not emit valid JSON: ${error.message}\nstdout(first 800): ${stdout.slice(0, 800)}\nstderr(first 800): ${String(stdout ? '' : '').slice(0, 0)}`)
  }
}

test('package.json wires test:panel-reuse and test:architecture to the architecture CLIs', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.scripts['test:panel-reuse'], 'node scripts/architecture/panel-reuse.mjs')
  assert.equal(pkg.scripts['test:architecture'], 'node scripts/architecture/architecture-check.mjs')
})

test('panel registry is the structured single source of truth with all required panels', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'config/panel-registry.json'), 'utf8'))
  assert.equal(registry.schemaVersion, 1)
  assert.ok(Array.isArray(registry.panels))
  assert.equal(registry.panels.length, 56)
  const ids = registry.panels.map((p) => p.id)
  assert.equal(new Set(ids).size, ids.length, 'panel ids must be unique')

  const required = [
    'persona', 'product-hub', 'product-images', 'posters', 'poster-remake', 'detail-page', 'position', 'titles',
    'video-script', 'live-script', 'xiaohongshu', 'wechat-article', 'moments', 'copy', 'voice', 'digital-human', 'extension',
  ]
  const studio = registry.panels.filter((p) => p.kind === 'studio')
  assert.deepEqual(studio.map((p) => p.expectedPageIds[0]).sort(), [...required].sort())
  assert.equal(studio.length, 17)
  for (const panel of registry.panels) {
    for (const field of ['id', 'label', 'plugin', 'kind', 'surface', 'entry']) assert.equal(typeof panel[field], 'string', `${panel.id}.${field}`)
    assert.ok(Array.isArray(panel.roots) && panel.roots.length > 0, `${panel.id}.roots`)
    assert.ok(Array.isArray(panel.expectedPageIds), `${panel.id}.expectedPageIds`)
    assert.ok(panel.baseline?.standard && panel.baseline?.composite, `${panel.id}.baseline`)
    assert.ok(Array.isArray(panel.compositeSlots), `${panel.id}.compositeSlots`)
    assert.ok(Array.isArray(panel.exceptions), `${panel.id}.exceptions`)
    assert.equal(typeof panel.strict, 'boolean', `${panel.id}.strict`)
    assert.equal(typeof panel.migrated, 'boolean', `${panel.id}.migrated`)
  }
  const requiredWorkbench = ['control', 'tasks', 'team', 'projects', 'panels', 'legal', 'business', 'memory', 'knowledge', 'no996-brand', 'no996-extensions-guide']
  for (const id of requiredWorkbench) assert.ok(ids.includes(id), `workbench/settings panel ${id} registered`)
  const previews = registry.panels.filter((p) => p.kind === 'preview')
  assert.equal(previews.length, 27)
  assert.equal(new Set(previews.map((p) => p.expectedPageIds[0])).size, 27)
  assert.ok(registry.panels.some((p) => p.kind === 'preview-host' && p.id === 'preview-host'))
  assert.ok(Array.isArray(registry.approvedAdapters))
  assert.ok(registry.panels.every((p) => p.id.startsWith('preview:') || p.exceptions.every((e) => e.reason && e.owner && e.approvedBy && e.expiresAt)), 'exceptions carry reason/owner/approval/expiry')
})

test('npm run test:panel-reuse (node CLI) passes on the real repository and emits per-panel JSON', () => {
  const run = runCli('scripts/architecture/panel-reuse.mjs', ['--json'])
  const report = parseJson(run.stdout, 'panel-reuse --json')
  assert.equal(run.status, 0, `panel-reuse exit=${run.status}\n${report.registry?.issues?.join('\n')}\n${(report.results ?? []).filter((r) => !r.ok).map((r) => `${r.id}: ${r.issues.join('; ')}`).join('\n')}`)
  assert.equal(report.ok, true)
  assert.equal(report.command, 'test:panel-reuse')
  assert.deepEqual(report.registry.issues, [])
  assert.deepEqual(report.registry.warnings, [], 'preview directories must already be migrated to operations/content-studios/media-studios')
  assert.equal(report.summary.panels, 56)
  assert.equal(report.production.length, 28)
  assert.equal(report.preview.length, 28)
  assert.equal(report.preview.filter((r) => r.kind === 'preview').length, 27)
  assert.equal(report.production.filter((r) => r.kind === 'studio').length, 17)
  for (const result of report.results) {
    assert.equal(typeof result.standard.numerator, 'number')
    assert.equal(typeof result.standard.denominator, 'number')
    assert.ok(result.standard.numerator <= result.standard.denominator)
    assert.ok(result.composite.status === 'N/A' || result.composite.denominator > 0)
    if (result.strict) assert.equal(result.standard.violations.length, 0, `${result.id} strict violations`)
  }
  assert.ok(report.summary.standard.denominator > 0)
  assert.ok(report.summary.composite.denominator > 0)
  for (const result of report.results) {
    if (result.issues.length > 0) assert.fail(`${result.id} issues: ${result.issues.join('; ')}`)
  }
})

test('panel-reuse --panel selects one panel and rejects unknown panel ids with non-zero exit', () => {
  const single = runCli('scripts/architecture/panel-reuse.mjs', ['--json', '--panel', 'persona'])
  const report = parseJson(single.stdout, 'panel-reuse --panel persona --json')
  assert.equal(single.status, 0, single.stderr)
  assert.equal(report.ok, true)
  assert.equal(report.panel, 'persona')
  assert.equal(report.result.id, 'persona')
  assert.equal(report.result.kind, 'studio')
  assert.ok(report.result.standard.denominator > 0)

  const previewSingle = runCli('scripts/architecture/panel-reuse.mjs', ['--json', '--panel', 'preview:persona'])
  assert.equal(previewSingle.status, 0, previewSingle.stderr)
  assert.equal(parseJson(previewSingle.stdout, 'preview single').result.kind, 'preview')

  const unknown = runCli('scripts/architecture/panel-reuse.mjs', ['--panel', 'definitely-not-a-registered-panel'])
  assert.notEqual(unknown.status, 0, 'unknown panel id must exit non-zero')
  assert.match(unknown.stderr, /unknown panel id/)
  const human = runCli('scripts/architecture/panel-reuse.mjs', ['--panel', 'knowledge'])
  assert.equal(human.status, 0, human.stderr)
  assert.match(human.stdout, /知识库/)
  assert.match(human.stdout, /结论: PASS/)
  assert.match(human.stdout, /composite USED knowledge-reader/)
})

test('npm run test:architecture (node CLI) runs architecture + registry + per-panel reuse and passes on the real repository', () => {
  const run = runCli('scripts/architecture/architecture-check.mjs', ['--json'])
  const report = parseJson(run.stdout, 'architecture-check --json')
  assert.equal(run.status, 0, `architecture exit=${run.status}\n${(report.architecture?.issues ?? []).join('\n')}\n${(report.registry?.issues ?? []).join('\n')}\n${(report.reuse?.results ?? []).filter((r) => !r.ok).map((r) => `${r.id}: ${r.issues.join('; ')}`).join('\n')}`)
  assert.equal(report.ok, true)
  assert.equal(report.command, 'test:architecture')
  assert.deepEqual(report.registry.issues, [])
  assert.equal(report.architecture.ok, true)
  assert.deepEqual(report.architecture.issues, [])
  assert.equal(report.globalReuse.ok, true)
  assert.deepEqual(report.globalReuse.violations, [])
  assert.ok(report.globalReuse.scannedFiles > 50)
  assert.ok(report.globalReuse.coveredFiles > 300)
  assert.equal(report.globalReuse.allowlistedFiles, 16)
  assert.equal(report.globalReuse.candidateFiles, report.globalReuse.coveredFiles + report.globalReuse.allowlistedFiles + report.globalReuse.scannedFiles)
  assert.equal(report.architecture.violations.new.length, 0)
  assert.equal(report.architecture.cycles.new.length, 0)
  assert.equal(report.architecture.files.newOversized.length, 0)
  assert.equal(report.architecture.files.grownOversized.length, 0)
  assert.ok(report.architecture.scope.codeFiles > 500)
  assert.equal(report.reuse.results.length, 56)
  assert.equal(report.reuse.results.every((r) => r.ok), true)
  assert.equal(report.reuse.summary.panels, 56)
  assert.ok(report.architecture.violations.current <= report.architecture.violations.baseline)
  assert.ok(report.architecture.files.currentOversized <= report.architecture.files.baselineOversized)
})
