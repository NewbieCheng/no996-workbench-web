/**
 * Pure Node tests for dependency rules, module cycles, missing imports,
 * file-size gates and architecture baseline comparison.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createProject } from '../../../scripts/architecture/lib/core.mjs'
import { scanArchitecture, compareArchitecture, buildArchitectureBaseline, violationKey } from '../../../scripts/architecture/lib/architecture.mjs'
import { makeTempProject, removeTempProject } from './helpers/fixture.mjs'

function baseFiles() {
  return {
    'shared/contract.ts': 'export const ok = 1\n',
    'shared/workbench-ui/client/ui/Button.tsx': "import { useState } from 'react'\nexport function Button() { return <button type=\"button\" /> }\n",
    'server/app.ts': "import { ok } from '../shared/contract.ts'\nexport const x = ok\n",
    'plugins/workbench-brand/src/client/index.ts': "import { ok } from '../../../../shared/contract.ts'\nexport const brand = ok\n",
    'plugins/workbench-brand/src/other.ts': 'export const other = 1\n',
    'plugins/workbench-sidebar/src/client/index.ts': 'export const sidebar = 1\n',
    'plugins/workbench-business/src/host.js': 'export const business = 1\n',
    'plugins/workbench-memory/src/client/index.ts': 'export const memory = 1\n',
    'plugins/workbench-knowledge/src/client/index.ts': 'export const knowledge = 1\n',
    'plugins/workbench-views/src/client/index.tsx': "import Shell from '../../../../src/features/super-workbench/Shell.tsx'\nexport const views = Shell\n",
    'src/features/super-workbench/Shell.tsx': "import { createRoot } from 'react-dom/client'\nexport default function Shell() { return null }\n",
    'src/features/super-workbench/uses-views.ts': "import '../../../plugins/workbench-views/src/client/index.tsx'\nexport const ok = 1\n",
    'server/workbench-app/adapter.ts': "// workbench-views and src/features stay out of the default plugin list\nexport const DEFAULT_WORKBENCH_PLUGINS = ['no996-workbench-brand']\n",
    'server/workbench-app/bundle-registration.ts': 'export const WORKBENCH_BUNDLE_PLUGIN_IDS = []\n',
    'shared/space-contract.ts': "export const WORKBENCH_PLUGIN_POLICY_IDS = ['no996-workbench-brand']\n",
    'config/workbench-web.patch.yml': '# workbench-views: not loaded\nextra:\n  - no996-workbench-brand\n',
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { react: '^18.3.1' } }, null, 2),
  }
}

function scanWith(extra = {}, replace = {}) {
  const files = { ...baseFiles(), ...extra }
  for (const [rel, content] of Object.entries(replace)) files[rel] = content
  const root = makeTempProject(files, 'no996-arch-check-')
  try {
    const project = createProject(root)
    return { scan: scanArchitecture(project), project, root }
  } finally {
    removeTempProject(root)
  }
}

const emptyArchBaseline = () => ({ schemaVersion: 1, dependencyViolations: [], cycles: [], oversizedFiles: {} })

test('compliant fixture: no violations, no cycles, no oversized files; empty baseline passes', () => {
  const { scan, project, root } = scanWith()
  try {
    assert.deepEqual(scan.violations, [])
    assert.deepEqual(scan.cycles, [])
    assert.deepEqual(scan.oversizedFiles, {})
    const result = compareArchitecture(project, emptyArchBaseline(), scan)
    assert.equal(result.ok, true, result.issues.join('\n'))
  } finally {
    removeTempProject(root)
  }
})

test('shared rules: reverse dependency, React/official UI only inside shared/workbench-ui/client', () => {
  const { scan } = scanWith({
    'shared/bad-reverse.ts': "import '../plugins/workbench-brand/src/client/index.ts'\nexport const a = 1\n",
    'shared/bad-server.ts': "import '../server/app.ts'\nexport const b = 1\n",
    'shared/bad-preview.ts': "import '../src/features/super-workbench/Shell.tsx'\nexport const c = 1\n",
    'shared/bad-react.ts': "import { useState } from 'react'\nexport const d = useState\n",
    'shared/bad-official.ts': "import { Button } from '@deepseek-ai/dsh-client-ui-primitives'\nexport const e = Button\n",
    'shared/workbench-ui/client/good-ui.tsx': "import { useState } from 'react'\nimport { Button } from '@deepseek-ai/dsh-client-ui-primitives'\nexport const good = [useState, Button]\n",
  })
  const byRule = new Map()
  for (const v of scan.violations) {
    if (!byRule.has(v.rule)) byRule.set(v.rule, [])
    byRule.get(v.rule).push(v)
  }
  assert.equal(byRule.get('shared-reverse-dependency')?.length, 3)
  assert.deepEqual(new Set(byRule.get('shared-reverse-dependency').map((v) => v.target.split('/')[0])), new Set(['plugins', 'server', 'src']))
  assert.equal(byRule.get('shared-react-outside-ui')?.length, 1)
  assert.equal(byRule.get('shared-react-outside-ui')[0].file, 'shared/bad-react.ts')
  assert.equal(byRule.get('shared-official-ui-outside-ui')?.length, 1)
  assert.equal(byRule.get('shared-official-ui-outside-ui')[0].file, 'shared/bad-official.ts')
  assert.equal(scan.violations.some((v) => v.file === 'shared/workbench-ui/client/good-ui.tsx'), false, 'shared/workbench-ui/client may use react + official primitives')
})

test('cross-plugin deep imports fail; own-plugin, shared and package imports stay allowed', () => {
  const { scan } = scanWith({
    'plugins/workbench-brand/src/client/deep.ts': "import '../../../workbench-sidebar/src/client/index.ts'\nimport { other } from '../other.ts'\nimport { ok } from '../../../../shared/contract.ts'\nimport { useState } from 'react'\nexport const deep = [other, ok, useState]\n",
  })
  const cross = scan.violations.filter((v) => v.rule === 'cross-plugin-deep-import')
  assert.equal(cross.length, 1)
  assert.equal(cross[0].file, 'plugins/workbench-brand/src/client/deep.ts')
  assert.equal(cross[0].target, 'plugins/workbench-sidebar/src/client/index.ts')
  assert.equal(scan.violations.some((v) => v.file.includes('other.ts')), false)
})

test('production plugins must not depend on offline preview (src/features or preview plugin)', () => {
  const { scan } = scanWith({
    'plugins/workbench-brand/src/client/uses-preview.ts': "import '../../../../src/features/super-workbench/Shell.tsx'\nexport const a = 1\n",
    'plugins/workbench-memory/src/client/uses-preview.ts': "import '../../../../src/features/super-workbench/Shell.tsx'\nexport const b = 1\n",
    'plugins/workbench-brand/src/client/uses-views.ts': "import '../../../workbench-views/src/client/index.tsx'\nexport const c = 1\n",
  })
  const prodPreview = scan.violations.filter((v) => v.rule === 'production-imports-preview')
  assert.equal(prodPreview.length, 3, JSON.stringify(prodPreview))
  assert.ok(prodPreview.some((v) => v.file === 'plugins/workbench-brand/src/client/uses-views.ts' && v.target === 'plugins/workbench-views/src/client/index.tsx'))
})

test('offline preview src/features must not depend on production plugins or server; the dev-only views plugin remains allowed', () => {
  const { scan } = scanWith({
    'src/features/super-workbench/uses-brand.ts': "import '../../../plugins/workbench-brand/src/client/index.ts'\nexport const a = 1\n",
    'src/features/super-workbench/uses-memory.ts': "import '../../../plugins/workbench-memory/src/client/index.ts'\nexport const b = 1\n",
    'src/features/super-workbench/uses-server.ts': "import '../../../server/app.ts'\nexport const c = 1\n",
  })
  const bad = scan.violations.filter((v) => v.rule === 'preview-imports-production')
  assert.equal(bad.length, 3, JSON.stringify(scan.violations))
  assert.equal(scan.violations.some((v) => v.file.endsWith('uses-views.ts')), false, 'views plugin is the paired dev-only preview host')
})

test('production default-load config must not reference preview plugin or src/features (comments ignored)', () => {
  const bad = scanWith({
    'server/workbench-app/adapter.ts': "export const DEFAULT_WORKBENCH_PLUGINS = [{ id: 'no996-workbench-views', dir: 'plugins/workbench-views' }]\n",
    'package.json': JSON.stringify({ name: 'fixture', dependencies: { '@no996/workbench-views': 'file:plugins/workbench-views' } }, null, 2),
    'config/workbench-web.patch.yml': '# comment mentions workbench-views only\nplugins:\n  - src/features/super-workbench\n',
  })
  const load = bad.scan.violations.filter((v) => v.rule === 'preview-default-load')
  const files = new Set(load.map((v) => v.file))
  assert.ok(files.has('server/workbench-app/adapter.ts'))
  assert.ok(files.has('package.json'))
  assert.ok(files.has('config/workbench-web.patch.yml'))
  assert.ok(load.length >= 4)
})

test('missing local imports (relative, alias) are reported; missing packages are not local imports', () => {
  const { scan } = scanWith({
    'server/app.ts': "import './missing.ts'\nimport { x } from '@/also-missing.ts'\nimport fs from 'node:fs'\nimport pkg from 'some-package'\nexport const y = [fs, pkg]\n",
    'src/features/super-workbench/local-css.ts': "import './Shell.css'\nexport const css = 1\n",
    'src/features/super-workbench/Shell.css': '.x { color: red; }\n',
  })
  const missing = scan.violations.filter((v) => v.rule === 'missing-local-import')
  assert.equal(missing.length, 2, JSON.stringify(missing))
  assert.ok(missing.some((v) => v.target === './missing.ts'))
  assert.ok(missing.some((v) => v.target === '@/also-missing.ts'))
  assert.equal(missing.some((v) => v.target.includes('node:') || v.target.includes('some-package')), false)
})

test('module cycles: static, re-export, dynamic import, require and self-loop are detected', () => {
  const files = {
    'shared/cycle/a.ts': "import './b.ts'\nexport const a = 1\n",
    'shared/cycle/b.ts': "import './a.ts'\nexport const b = 1\n",
    'shared/cycle/c1.ts': "export * from './c2.ts'\n",
    'shared/cycle/c2.ts': "export { value } from './c1.ts'\nexport const value = 1\n",
    'shared/cycle/d1.ts': "export function d1() { return import('./d2.ts') }\n",
    'shared/cycle/d2.ts': "export function d2() { return import('./d1.ts') }\n",
    'shared/cycle/e1.cjs': "module.exports = require('./e2.cjs')\n",
    'shared/cycle/e2.cjs': "module.exports = require('./e1.cjs')\n",
    'shared/cycle/self.ts': "import './self.ts'\nexport const self = 1\n",
  }
  const { scan, project, root } = scanWith(files)
  try {
    const signatures = scan.cycles.map((c) => c.signature)
    assert.equal(scan.cycles.length, 5, JSON.stringify(signatures))
    assert.ok(signatures.includes('shared/cycle/a.ts | shared/cycle/b.ts'))
    assert.ok(signatures.includes('shared/cycle/c1.ts | shared/cycle/c2.ts'))
    assert.ok(signatures.includes('shared/cycle/d1.ts | shared/cycle/d2.ts'))
    assert.ok(signatures.includes('shared/cycle/e1.cjs | shared/cycle/e2.cjs'))
    assert.ok(signatures.includes('shared/cycle/self.ts'))

    const fresh = compareArchitecture(project, emptyArchBaseline(), scan)
    assert.equal(fresh.ok, false)
    assert.equal(fresh.cycles.new.length, 5)

    const frozenBaseline = { ...emptyArchBaseline(), cycles: scan.cycles.map((c) => ({ signature: c.signature, files: c.files })) }
    assert.equal(compareArchitecture(project, frozenBaseline, scan).ok, true)

    // Adding a third file into an existing cycle changes its signature and fails as a new cycle.
    const original = files['shared/cycle/b.ts']
    const root2 = makeTempProject({
      ...baseFiles(),
      ...files,
      'shared/cycle/a.ts': "import './b.ts'\nimport './c1.ts'\nexport const a = 1\n",
      'shared/cycle/b.ts': original + "import './a.ts'\n",
      'shared/cycle/c2.ts': "export { value } from './c1.ts'\nexport { a } from './a.ts'\nexport const value = 1\n",
    }, 'no996-arch-cycle-')
    try {
      const scan2 = scanArchitecture(createProject(root2))
      const compared = compareArchitecture(createProject(root2), frozenBaseline, scan2)
      assert.equal(compared.cycles.new.length >= 1, true)
      assert.equal(compared.ok, false)
    } finally {
      removeTempProject(root2)
    }
  } finally {
    removeTempProject(root)
  }
})

test('file size gate: new >1000 line file fails, baseline freeze allows debt but blocks growth, shrink resolves; >500 warns only', () => {
  const lines = (n) => '// filler line\n'.repeat(n)
  const initial = { 'shared/huge.ts': lines(1001), 'shared/warn.ts': lines(600), 'shared/edge.ts': lines(1000) }
  const { scan, project, root } = scanWith(initial)
  try {
    assert.deepEqual(scan.oversizedFiles, { 'shared/huge.ts': 1001 })
    assert.deepEqual(scan.warningsOver500, { 'shared/warn.ts': 600, 'shared/edge.ts': 1000 })
    assert.equal(compareArchitecture(project, emptyArchBaseline(), scan).ok, false)

    const frozen = { ...emptyArchBaseline(), oversizedFiles: { 'shared/huge.ts': 1001 } }
    const ok = compareArchitecture(project, frozen, scan)
    assert.equal(ok.ok, true, ok.issues.join('\n'))

    const grown = scanWith({ ...initial, 'shared/huge.ts': lines(1001) + '// added\n' })
    const growResult = compareArchitecture(grown.project, frozen, grown.scan)
    try {
      assert.equal(growResult.ok, false)
      assert.equal(growResult.files.grownOversized.length, 1)
      assert.ok(growResult.issues.some((i) => i.includes('baseline oversized file grew: shared/huge.ts 1001 -> 1002')))
    } finally {
      removeTempProject(grown.root)
    }

    const shrunk = scanWith({ ...initial, 'shared/huge.ts': lines(800) })
    try {
      const shrunkResult = compareArchitecture(shrunk.project, frozen, shrunk.scan)
      assert.equal(shrunkResult.ok, true, shrunkResult.issues.join('\n'))
      assert.equal(shrunkResult.files.resolvedOversized.length, 1)
      assert.equal(shrunkResult.files.warningsOver500['shared/huge.ts'], 800)
    } finally {
      removeTempProject(shrunk.root)
    }

    const freshOversized = { ...initial, 'shared/new-huge.ts': lines(1500) }
    const newResult = scanWith(freshOversized)
    try {
      const compared = compareArchitecture(newResult.project, frozen, newResult.scan)
      assert.equal(compared.ok, false)
      assert.equal(compared.files.newOversized[0].file, 'shared/new-huge.ts')
    } finally {
      removeTempProject(newResult.root)
    }
  } finally {
    removeTempProject(root)
  }
})

test('architecture baseline freezes existing violations without masking new ones', () => {
  const violationFiles = { 'shared/bad-react.ts': "import { useState } from 'react'\nexport const d = useState\n" }
  const { scan, project, root } = scanWith(violationFiles)
  try {
    assert.equal(scan.violations.length, 1)
    const fresh = compareArchitecture(project, emptyArchBaseline(), scan)
    assert.equal(fresh.ok, false)
    assert.equal(fresh.violations.new.length, 1)
    const built = buildArchitectureBaseline(scan)
    const frozen = compareArchitecture(project, built, scan)
    assert.equal(frozen.ok, true)
    assert.equal(frozen.violations.baseline, 1)
    assert.equal(frozen.violations.new.length, 0)

    const more = scanWith({ ...violationFiles, 'shared/bad-server.ts': "import '../server/app.ts'\nexport const s = 1\n" })
    try {
      const compared = compareArchitecture(more.project, built, more.scan)
      assert.equal(compared.ok, false)
      assert.equal(compared.violations.new.length, 1)
      assert.equal(compared.violations.new[0].rule, 'shared-reverse-dependency')
      assert.equal(violationKey(compared.violations.new[0]).startsWith('shared-reverse-dependency|shared/bad-server.ts|'), true)
    } finally {
      removeTempProject(more.root)
    }

    // Resolving a baselined violation is reported as improvement and still passes.
    const resolved = compareArchitecture(project, { ...built, dependencyViolations: [...built.dependencyViolations, { rule: 'missing-local-import', file: 'shared/old-gone.ts', target: './gone.ts' }] }, scan)
    assert.equal(resolved.ok, true)
    assert.equal(resolved.violations.resolved.length, 1)
  } finally {
    removeTempProject(root)
  }
})
