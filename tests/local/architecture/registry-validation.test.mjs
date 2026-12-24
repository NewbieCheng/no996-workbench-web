/**
 * Registry integrity tests: bidirectional source<->registry coverage,
 * preview register default exports, unregistered panel detection and
 * exception/adapter approval rules.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createProject } from '../../../scripts/architecture/lib/core.mjs'
import { validateRegistry } from '../../../scripts/architecture/lib/registry.mjs'
import { evaluatePanel } from '../../../scripts/architecture/lib/panel-check.mjs'
import { makeTempProject, removeTempProject, registryFixture, registryFixtureFiles, writeProjectFile } from './helpers/fixture.mjs'

function fixtureProject(files = registryFixtureFiles(), mutate = null) {
  if (mutate) mutate(files)
  const root = makeTempProject(files, 'no996-registry-')
  return { root, project: createProject(root) }
}

function issueText(result) {
  return result.issues.join('\n')
}

test('valid registry fixture passes bidirectional registration checks', () => {
  const { root, project } = fixtureProject()
  try {
    const result = validateRegistry(project, registryFixture(), { now: '2026-12-24T00:00:00Z' })
    assert.deepEqual(result.issues, [])
    assert.equal(result.studioPages.length, 2)
    assert.equal(result.superPages.length, 2)
  } finally {
    removeTempProject(root)
  }
})

test('missing studio registry entry is rejected (source page not registered)', () => {
  const { root, project } = fixtureProject()
  try {
    const registry = registryFixture()
    registry.panels = registry.panels.filter((p) => p.id !== 'home')
    const result = validateRegistry(project, registry)
    assert.match(issueText(result), /source studio page 'home'.*not registered/)
    assert.match(issueText(result), /unregistered main panel 'no996\.studio\.home'/)
  } finally {
    removeTempProject(root)
  }
})

test('new studio page added to source without registry fails', () => {
  const { root, project } = fixtureProject(registryFixtureFiles(), (files) => {
    files['plugins/workbench-brand/src/client/studios/pages.ts'] += "\nconst EXTRA = ['extra', '额外页'] as const\n"
    files['plugins/workbench-brand/src/client/studios/pages.ts'] = files['plugins/workbench-brand/src/client/studios/pages.ts']
      .replace("  ['merge', '合并页'],", "  ['merge', '合并页'],\n  ['extra', '额外页'],")
  })
  try {
    const result = validateRegistry(project, registryFixture())
    assert.match(issueText(result), /source studio page 'extra'.*not registered/)
    assert.match(issueText(result), /unregistered main panel 'no996\.studio\.extra'/)
  } finally {
    removeTempProject(root)
  }
})

test('registry studio pageId absent from source fails and registered-but-nonexistent root fails', () => {
  const { root, project } = fixtureProject()
  try {
    const registry = registryFixture()
    registry.panels.find((p) => p.id === 'home').expectedPageIds = ['ghost']
    registry.panels.find((p) => p.id === 'merge').roots = ['plugins/workbench-brand/src/client/does-not-exist']
    registry.panels.find((p) => p.id === 'merge').entry = 'plugins/workbench-brand/src/client/no-entry.tsx'
    const result = validateRegistry(project, registry)
    const text = issueText(result)
    assert.match(text, /studio pageId 'ghost' is not declared/)
    assert.match(text, /root does not exist/)
    assert.match(text, /entry file does not exist/)
    assert.match(text, /source studio page 'home'.*not registered/)
  } finally {
    removeTempProject(root)
  }
})

test('new unregistered main/settings registration fails', () => {
  const { root, project } = fixtureProject(registryFixtureFiles(), (files) => {
    files['plugins/workbench-brand/src/client/index.tsx'] = files['plugins/workbench-brand/src/client/index.tsx'].replace(
      '  ctx.slots.register({ name: \'settings.section\', id: \'no996-brand\', label: () => \'自定义侧栏\' }, SettingsComp)',
      '  ctx.slots.register({ name: \'settings.section\', id: \'no996-brand\', label: () => \'自定义侧栏\' }, SettingsComp)\n  ctx.slots.register({ name: \'main\', key: \'no996.newpanel\' }, NewComp)\n  ctx.slots.register({ name: \'settings.section\', id: \'no996-new-settings\' }, NewComp)',
    )
  })
  try {
    const result = validateRegistry(project, registryFixture())
    assert.match(issueText(result), /unregistered main panel 'no996\.newpanel'/)
    assert.match(issueText(result), /unregistered settings\.section panel 'no996-new-settings'/)
  } finally {
    removeTempProject(root)
  }
})

test('registered panel whose source registration disappeared fails', () => {
  const { root, project } = fixtureProject(registryFixtureFiles(), (files) => {
    files['plugins/workbench-brand/src/client/index.tsx'] = files['plugins/workbench-brand/src/client/index.tsx'].replace(
      "  ctx.slots.register({ name: 'main', key: 'no996.workbench' }, StageComp)\n", '',
    )
  })
  try {
    const result = validateRegistry(project, registryFixture())
    assert.match(issueText(result), /expected source registration not found: main no996\.workbench/)
  } finally {
    removeTempProject(root)
  }
})

test('preview register without default export fails', () => {
  const { root, project } = fixtureProject(registryFixtureFiles(), (files) => {
    files['src/features/super-workbench-pages/operations/register.tsx'] = files['src/features/super-workbench-pages/operations/register.tsx']
      .replace('export default defineSuperPages(', 'export const pages = defineSuperPages(')
  })
  try {
    const result = validateRegistry(project, registryFixture())
    const text = issueText(result)
    assert.match(text, /missing default export/)
    assert.match(text, /preview page 'p-one' from .* has no register\.tsx registration/)
    assert.match(text, /preview page 'p-one' has no register default export/)
  } finally {
    removeTempProject(root)
  }
})

test('preview register with unknown pageId, duplicate pageId, or extra unregistered page fails', () => {
  const variants = [
    {
      name: 'unknown',
      mutate: (files) => {
        files['src/features/super-workbench-pages/operations/register.tsx'] = files['src/features/super-workbench-pages/operations/register.tsx'].replace(
          "{ pageId: 'p-two', component: B },",
          "{ pageId: 'p-two', component: B },\n  { pageId: 'ghost', component: A },",
        )
      },
      expect: /unknown pageId 'ghost'/,
    },
    {
      name: 'duplicate',
      mutate: (files) => {
        files['src/features/super-workbench-pages/operations/register.tsx'] = files['src/features/super-workbench-pages/operations/register.tsx'].replace(
          "{ pageId: 'p-two', component: B },",
          "{ pageId: 'p-two', component: B },\n  { pageId: 'p-one', component: A },",
        )
      },
      expect: /duplicate preview pageId 'p-one'/,
    },
    {
      name: 'unregistered source page',
      mutate: (files) => {
        files['src/features/super-workbench/model.ts'] = files['src/features/super-workbench/model.ts'].replace(
          "  ['p-two', 'tools', '预览二', 'd2'],",
          "  ['p-two', 'tools', '预览二', 'd2'],\n  ['p-three', 'tools', '预览三', 'd3'],",
        )
        files['src/features/super-workbench-pages/operations/register.tsx'] = files['src/features/super-workbench-pages/operations/register.tsx'].replace(
          "{ pageId: 'p-two', component: B },",
          "{ pageId: 'p-two', component: B },\n  { pageId: 'p-three', component: A },",
        )
      },
      expect: /source preview page 'p-three'.*not registered/,
    },
  ]
  for (const variant of variants) {
    const { root, project } = fixtureProject(registryFixtureFiles(), variant.mutate)
    try {
      const result = validateRegistry(project, registryFixture())
      assert.match(issueText(result), variant.expect, variant.name)
    } finally {
      removeTempProject(root)
    }
  }
})

test('duplicate panel ids, non-strict new panels, and strict panels with baseline debt are rejected', () => {
  const { root, project } = fixtureProject()
  try {
    const registry = registryFixture()
    registry.panels.push(structuredClone(registry.panels.find((p) => p.id === 'control')))
    const extra = structuredClone(registry.panels.find((p) => p.id === 'legal'))
    extra.id = 'new-panel'
    extra.legacy = false
    extra.strict = false
    extra.migrated = false
    registry.panels.push(extra)
    const strictDebt = structuredClone(registry.panels.find((p) => p.id === 'control'))
    strictDebt.id = 'strict-with-debt'
    strictDebt.strict = true
    strictDebt.migrated = true
    strictDebt.baseline.standard.violations = 2
    registry.panels.push(strictDebt)
    const result = validateRegistry(project, registry)
    const text = issueText(result)
    assert.match(text, /duplicate panel id/)
    assert.match(text, /new production panels must be strict=true\/migrated=true/)
    assert.match(text, /strict\/migrated panel cannot carry baseline standard violations/)
  } finally {
    removeTempProject(root)
  }
})

test('exceptions: expired or unapproved entries fail registry validation; stale entries fail evaluation', () => {
  const { root, project } = fixtureProject()
  try {
    const registry = registryFixture()
    registry.panels.find((p) => p.id === 'control').exceptions = [
      { id: 'expired-ex', file: 'plugins/workbench-brand/src/client/Stage.tsx', tag: 'button', reason: 'r', owner: 'o', approvedBy: 'reviewer', expiresAt: '2020-01-01' },
      { id: 'unapproved-ex', file: 'plugins/workbench-brand/src/client/Stage.tsx', tag: 'button', reason: 'r', owner: 'o', approvedBy: '', expiresAt: '2099-01-01', status: 'pending' },
    ]
    const validation = validateRegistry(project, registry, { now: '2026-12-24T00:00:00Z' })
    const text = issueText(validation)
    assert.match(text, /exception 'expired-ex' expired on 2020-01-01/)
    assert.match(text, /exception 'unapproved-ex' is not approved/)
    assert.match(text, /'approvedBy' is required/)
    const panel = registry.panels.find((p) => p.id === 'control')
    const evaluated = evaluatePanel(project, panel, registry, validation.computed.get('control'))
    assert.match(evaluated.issues.join('\n'), /stale\/unknown exception 'expired-ex'/)
  } finally {
    removeTempProject(root)
  }
})

test('approved adapter entries require evidence, and adapter registry errors surface on panels', () => {
  const { root, project } = fixtureProject()
  try {
    const registry = registryFixture({ approvedAdapters: [{ symbol: 'SharedSelect', module: 'plugins/workbench-brand/src/client/adapters.tsx' }] })
    const validation = validateRegistry(project, registry)
    assert.match(issueText(validation), /approvedAdapters\[0\]: evidence is required/)
    const evaluated = evaluatePanel(project, registry.panels[2], registry, validation.computed.get('control'))
    assert.ok(evaluated.issues.some((i) => i.includes('evidence is required')))
  } finally {
    removeTempProject(root)
  }
})

test('preview roots resolve by discovered directory, so pre-migration directory names only warn', () => {
  const files = {}
  for (const [rel, content] of Object.entries(registryFixtureFiles())) {
    files[rel.replace('super-workbench-pages/operations/', 'super-workbench-pages/ui02/')] = content
  }
  const { root, project } = fixtureProject(files)
  try {
    const result = validateRegistry(project, registryFixture())
    assert.deepEqual(result.issues, [])
    assert.ok(result.warnings.some((w) => w.includes("preview directory 'ui02' differs from logical group 'operations'")))
    assert.equal(result.computed.get('preview:p-one').resolvedRoots[0], 'src/features/super-workbench-pages/ui02')
  } finally {
    removeTempProject(root)
  }
})
