/**
 * Pure Node tests for the AST reuse analyzer, composite-slot checks and
 * historical baseline gate. No browser, no model calls, no real source edits.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { createProject } from '../../../scripts/architecture/lib/core.mjs'
import { scanFileReuse, evaluateCompositeSlot, validateAdapters } from '../../../scripts/architecture/lib/reuse.mjs'
import { evaluatePanel } from '../../../scripts/architecture/lib/panel-check.mjs'
import { makeTempProject, removeTempProject, emptyBaseline } from './helpers/fixture.mjs'

const UI = 'shared/workbench-ui/client/ui.tsx'
const CLIENT = 'plugins/workbench-brand/src/client'

function reuseFixture() {
  return {
    [UI]: [
      'export const Button = (props: any) => <button {...props} />',
      'export const IconButton = (props: any) => <button {...props} />',
      'export const MenuButton = (props: any) => <button {...props} />',
      'export const Input = (props: any) => <input {...props} />',
      'export const Pressable = (props: any) => <button {...props} />',
      'export const Select = (props: any) => <div role="combobox" />',
      'export function Dialog() { return null }',
      'export function ConfirmDialog() { return null }',
      'export const CheckboxGroup = (props: any) => <div {...props} />',
    ].join('\n'),
    'shared/workbench-ui/client/ui/base.tsx': 'export const Button = (props: any) => <button {...props} />\n',
    'shared/workbench-ui/client/ui-mode.tsx': 'export function UiModeSwitch() { return null }\n',
    [`${CLIENT}/good-alias.tsx`]: [
      "import { Button as PrimaryButton, Input as SharedInput } from '../../../../shared/workbench-ui/client/ui.tsx'",
      'export function Good() { return <><PrimaryButton>ok</PrimaryButton><SharedInput value="x" /></> }',
    ].join('\n'),
    [`${CLIENT}/good-checkbox-group.tsx`]: [
      "import { CheckboxGroup } from '../../../../shared/workbench-ui/client/ui.tsx'",
      'export function GoodGroup() { return <CheckboxGroup id="g" label="组" value={[]} options={[]} onChange={() => {}} /> }',
    ].join('\n'),
    [`${CLIENT}/fake-checkbox-group.tsx`]: [
      'function CheckboxGroup() { return <div className="fake-group" /> }',
      'export function FakeGroup() { return <CheckboxGroup /> }',
    ].join('\n'),
    [`${CLIENT}/good-namespace.tsx`]: [
      "import * as UI from '../../../../shared/workbench-ui/client/ui.tsx'",
      'export function GoodNs() { return <><UI.Button>ok</UI.Button><UI.Pressable /></> }',
    ].join('\n'),
    [`${CLIENT}/facade.tsx`]: "export { Button as PrimaryButton } from '../../../../shared/workbench-ui/client/ui.tsx'\n",
    [`${CLIENT}/good-reexport.tsx`]: [
      "import { PrimaryButton } from './facade.tsx'",
      'export function GoodRe() { return <><PrimaryButton>ok</PrimaryButton><PrimaryButton>再次</PrimaryButton></> }',
    ].join('\n'),
    [`${CLIENT}/local-button.tsx`]: [
      'function Button() { return <button className="local-btn">b</button> }',
      'export function UseLocal() { return <Button /> }',
    ].join('\n'),
    [`${CLIENT}/uses-local-button.tsx`]: [
      "import { Button } from './local-button.tsx'",
      'export function Consumer() { return <Button /> }',
    ].join('\n'),
    [`${CLIENT}/copied-jsx.tsx`]: [
      "import './copied.css'",
      'function BrandAction(props: any) { return <button className="brand-action" style={{ color: \'var(--dsw-alias-brand-primary)\' }}>{props.children}</button> }',
      'export function Page() { return <BrandAction>go</BrandAction> }',
    ].join('\n'),
    [`${CLIENT}/copied.css`]: '.brand-action { color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-1); }\n',
    [`${CLIENT}/color-only.tsx`]: [
      'function Button() { return <span role="button" className="color-only">x</span> }',
      'export function Page() { return <Button /> }',
    ].join('\n'),
    [`${CLIENT}/kit.tsx`]: 'export function KitButton(props: any) { return <button {...props} className="kit-btn" /> }\n',
    [`${CLIENT}/uses-kit.tsx`]: [
      "import { KitButton } from './kit.tsx'",
      'export function Page() { return <KitButton>ok</KitButton> }',
    ].join('\n'),
    [`${CLIENT}/uses-restored.tsx`]: [
      "import { RestoredSelect } from './not-approved-controls.tsx'",
      'export function Page() { return <RestoredSelect value="a" /> }',
    ].join('\n'),
    [`${CLIENT}/not-approved-controls.tsx`]: 'export function RestoredSelect(props: any) { return <select {...props} /> }\n',
    [`${CLIENT}/create-element.tsx`]: [
      "import React, { createElement } from 'react'",
      "import { Button as SharedButton } from '../../../../shared/workbench-ui/client/ui.tsx'",
      'export function Page() {',
      "  return <>{createElement('button', null, 'native')}{React.createElement('input')}{React.createElement(SharedButton, null, 'shared-via-ce')}</>",
      '}',
    ].join('\n'),
    [`${CLIENT}/native-all.tsx`]: [
      'export function Page() {',
      '  return <form><button>b</button><input /><textarea /><select><option>o</option></select></form>',
      '}',
    ].join('\n'),
    [`${CLIENT}/shared/combo.tsx`]: 'export function Combo(props: any) { return <div className="combo">{props.children}</div> }\n',
    [`${CLIENT}/local-combo.tsx`]: 'export function Combo() { return <div className="fake-combo">copy</div> }\n',
    [`${CLIENT}/combo-good.tsx`]: [
      "import { Combo as C } from './shared/combo.tsx'",
      'export function Panel() { return <C>content</C> }',
    ].join('\n'),
    [`${CLIENT}/combo-missing.tsx`]: [
      "import { Combo } from './local-combo.tsx'",
      'export function Panel() { return <Combo /> }',
    ].join('\n'),
    [`${CLIENT}/adapters.tsx`]: 'export function SharedSelect(props: any) { return <div role="combobox" {...props} /> }\n',
    [`${CLIENT}/uses-adapter.tsx`]: [
      "import { SharedSelect } from './adapters.tsx'",
      'export function Page() { return <SharedSelect value="a" /> }',
    ].join('\n'),
    [`${CLIENT}/panel.tsx`]: [
      "import { Button, Dialog as SharedDialog, ConfirmDialog } from '../../../../shared/workbench-ui/client/ui.tsx'",
      'export function Panel() { return <><Button>ok</Button><button type="button">bad</button><ConfirmDialog /></> }',
    ].join('\n'),
    [`${CLIENT}/panel-extra-native.tsx`]: 'export function Extra() { return <input /> }\n',
    [`${CLIENT}/button-skin.tsx`]: [
      "import { Button, IconButton } from '../../../../shared/workbench-ui/client/ui.tsx'",
      'export function Skin({ flag }: { flag: boolean }) {',
      '  return (<>',
      '    <Button variant="primary" size="sm" className="wb-layout">clean</Button>',
      '    <Button variant="ghost">old-variant</Button>',
      '    <Button className="slr-btn slr-btn--sm">old-class</Button>',
      "    <Button variant={flag ? 'primary' : 'secondary'} tone=\"danger\">clean-expr</Button>",
      "    <Button variant={flag ? 'outline' : 'primary'} size=\"lg\">bad-expr</Button>",
      '    <Button tone="warn">bad-tone</Button>',
      '    <IconButton label="x" icon={null} variant="ghost" />',
      "    <Button className={`row ${flag ? 'x-btn' : ''}`}>tpl</Button>",
      '    <Button className="wb-btn--sm layout-only">clean-wb</Button>',
      '  </>)',
      '}',
    ].join('\n'),
  }
}

const fixtureRoot = makeTempProject(reuseFixture(), 'no996-reuse-')
const project = createProject(fixtureRoot)

test.after(() => removeProject())

function removeProject() {
  removeTempProject(fixtureRoot)
}

function scan(rel) {
  return scanFileReuse(project, path.join(fixtureRoot, rel), [])
}

function count(result) {
  const approved = result.sites.filter((s) => s.approved).length
  const violations = result.sites.filter((s) => !s.approved)
  return { approved, violations, denominator: result.sites.length }
}

test('approved primitive: direct import, import alias, namespace import and re-export facade count as reuse', () => {
  for (const rel of ['good-alias.tsx', 'good-namespace.tsx', 'good-reexport.tsx']) {
    const c = count(scan(`${CLIENT}/${rel}`))
    assert.equal(c.approved, 2, `${rel} approved sites`)
    assert.equal(c.violations.length, 0, `${rel} has no violation`)
  }
})

test('CheckboxGroup: shared facade import counts as reuse, local same-name copy does not', () => {
  const good = count(scan(`${CLIENT}/good-checkbox-group.tsx`))
  assert.equal(good.approved, 1, 'shared CheckboxGroup is an approved standard site')
  assert.equal(good.violations.length, 0)
  const fake = scan(`${CLIENT}/fake-checkbox-group.tsx`)
  assert.equal(count(fake).approved, 0, 'local CheckboxGroup copy earns no reuse')
  assert.ok(fake.sites.some((s) => s.rule === 'non-approved-standard-control' && s.symbol === 'CheckboxGroup'))
})

test('non-approved look-alikes: same-name local component fails (and its native element is counted)', () => {
  const local = scan(`${CLIENT}/local-button.tsx`)
  assert.equal(count(local).approved, 0)
  const localViolations = local.sites.filter((s) => !s.approved)
  assert.equal(localViolations.length, 2)
  assert.ok(localViolations.some((v) => v.rule === 'native-control' && v.tag === 'button'))
  assert.ok(localViolations.some((v) => v.rule === 'non-approved-standard-control' && v.tag === 'Button' && v.resolvedKind === 'local'))
  const consumer = scan(`${CLIENT}/uses-local-button.tsx`)
  assert.equal(count(consumer).approved, 0, 'importing a local same-name component is not reuse')
  assert.equal(consumer.sites[0].rule, 'non-approved-standard-control')
})

test('copied JSX/CSS renamed still fails: native element inside the copy is an unapproved site', () => {
  const c = count(scan(`${CLIENT}/copied-jsx.tsx`))
  assert.equal(c.approved, 0)
  assert.equal(c.violations.length, 1)
  assert.equal(c.violations[0].rule, 'native-control')
  assert.equal(c.violations[0].tag, 'button')
})

test('using shared theme color variables alone does not count as component reuse', () => {
  const c = count(scan(`${CLIENT}/color-only.tsx`))
  assert.equal(c.approved, 0)
  assert.equal(c.violations.length, 1)
  assert.equal(c.violations[0].rule, 'non-approved-standard-control')
  assert.equal(c.violations[0].tag, 'Button')
})

test('stub wrappers (KitButton / RestoredSelect) are non-approved standard controls plus their native implementation', () => {
  const kitDef = scan(`${CLIENT}/kit.tsx`)
  assert.equal(count(kitDef).approved, 0)
  assert.equal(count(kitDef).violations.length, 1)
  assert.equal(count(kitDef).violations[0].rule, 'native-control')
  const kitUse = scan(`${CLIENT}/uses-kit.tsx`)
  assert.equal(count(kitUse).approved, 0)
  assert.equal(count(kitUse).violations.length, 1)
  assert.equal(kitUse.sites[0].rule, 'non-approved-standard-control')
  assert.equal(kitUse.sites[0].symbol, 'KitButton')
  const restoredUse = scan(`${CLIENT}/uses-restored.tsx`)
  assert.equal(count(restoredUse).approved, 0)
  assert.equal(restoredUse.sites[0].rule, 'non-approved-standard-control')
  assert.equal(restoredUse.sites[0].symbol, 'RestoredSelect')
  const restoredDef = scan(`${CLIENT}/not-approved-controls.tsx`)
  assert.equal(restoredDef.sites[0].rule, 'native-control')
  assert.equal(restoredDef.sites[0].tag, 'select')
})

test('createElement bypass never earns numerator; native tags and shared components via createElement are violations', () => {
  const c = count(scan(`${CLIENT}/create-element.tsx`))
  assert.equal(c.approved, 0)
  assert.equal(c.violations.length, 3)
  assert.deepEqual(c.violations.map((v) => v.rule), ['create-element-bypass', 'create-element-bypass', 'create-element-bypass'])
  assert.deepEqual(c.violations.map((v) => v.tag), ['button', 'input', 'SharedButton'])
})

test('all five native control tags are applicable points', () => {
  const c = count(scan(`${CLIENT}/native-all.tsx`))
  assert.equal(c.denominator, 5)
  assert.equal(c.approved, 0)
  assert.deepEqual([...new Set(c.violations.map((v) => v.tag))].sort(), ['button', 'input', 'option', 'select', 'textarea'])
})

test('composite slot counts only real calls resolved to the expected module/symbol (aliases allowed, fake copies missing)', () => {
  const slot = { id: 'combo', capability: 'shared combo', expected: { module: `${CLIENT}/shared/combo.tsx`, symbols: ['Combo'], mode: 'all' } }
  const goodFile = path.join(fixtureRoot, `${CLIENT}/combo-good.tsx`)
  const missingFile = path.join(fixtureRoot, `${CLIENT}/combo-missing.tsx`)
  const good = evaluateCompositeSlot(project, slot, [goodFile])
  assert.equal(good.used, true)
  assert.equal(good.numerator, 1)
  assert.equal(good.denominator, 1)
  assert.equal(good.locations[0].line, 2)
  const missing = evaluateCompositeSlot(project, slot, [missingFile])
  assert.equal(missing.used, false)
  assert.equal(missing.numerator, 0)
  assert.equal(missing.denominator, 1)
  assert.deepEqual(missing.missing, ['Combo'])
  const invalid = evaluateCompositeSlot(project, { ...slot, expected: { module: `${CLIENT}/shared/combo.tsx`, symbols: ['DoesNotExist'] } }, [goodFile])
  assert.ok(invalid.errors.length > 0, 'invalid expected symbol is reported as a registry error')
})

test('approved adapters require explicit evidence and only then count as reuse', () => {
  const adapterFile = path.join(fixtureRoot, `${CLIENT}/uses-adapter.tsx`)
  const without = scanFileReuse(project, adapterFile, [])
  assert.equal(without.sites.length, 1)
  assert.equal(without.sites[0].approved, false, 'without an approved adapter SharedSelect is a violation')
  assert.equal(without.sites[0].symbol, 'SharedSelect')
  const adapter = {
    symbol: 'SharedSelect',
    module: `${CLIENT}/adapters.tsx`,
    evidence: { reviewer: 'R', decision: 'approved-adapter', rationale: 'delegates to shared Select with identical keyboard behavior', tests: ['tests/local/architecture/reuse-analyzer.test.mjs'] },
  }
  assert.deepEqual(validateAdapters([adapter]), [])
  const withAdapter = scanFileReuse(project, adapterFile, [adapter])
  assert.equal(withAdapter.sites[0].approved, true)
  assert.ok(validateAdapters([{ symbol: 'SharedSelect', module: `${CLIENT}/adapters.tsx` }]).length >= 1, 'adapter without evidence is rejected')
  assert.ok(validateAdapters([adapter, adapter]).some((e) => e.includes('duplicate adapter')))
})

const baseline = (standard, composite) => ({ standard: { ...emptyBaseline().standard, ...standard }, composite: { ...emptyBaseline().composite, ...composite } })
const panelConfig = (extra = {}) => ({
  id: 'fixture-panel',
  label: '夹具面板',
  plugin: 'workbench-brand',
  kind: 'panel',
  surface: 'main',
  entry: `${CLIENT}/panel.tsx`,
  roots: [`${CLIENT}/panel.tsx`],
  expectedPageIds: [],
  compositeSlots: [],
  compositeNotApplicableReason: 'fixture has no composite slot',
  exceptions: [],
  strict: false,
  migrated: false,
  legacy: true,
  baseline: baseline(),
  ...extra,
})
const zeroRegistry = { approvedAdapters: [], panels: [] }

test('historical baseline freezes violations: same count passes, a new native control fails', () => {
  const base = baseline({ numerator: 2, denominator: 3, violations: 1 })
  const pass = evaluatePanel(project, panelConfig({ baseline: base }), zeroRegistry)
  assert.equal(pass.ok, true, pass.issues.join('; '))
  assert.equal(pass.standard.numerator, 2)
  assert.equal(pass.standard.denominator, 3)
  assert.equal(pass.standard.violations.length, 1)
  const failZero = evaluatePanel(project, panelConfig({ baseline: baseline() }), zeroRegistry)
  assert.equal(failZero.ok, false)
  assert.ok(failZero.issues.some((i) => i.includes('violations grew')))
  const grown = evaluatePanel(project, panelConfig({ roots: [`${CLIENT}/panel.tsx`, `${CLIENT}/panel-extra-native.tsx`], baseline: base }), zeroRegistry)
  assert.equal(grown.ok, false)
  assert.ok(grown.issues.some((i) => i.includes('violations grew: current 2 > baseline 1')))
})

test('button skin: domain *btn* classes and closed variant/tone/size vocabularies are flagged on approved sites', () => {
  const result = scan(`${CLIENT}/button-skin.tsx`)
  const approved = result.sites.filter((s) => s.approved)
  assert.equal(approved.length, 9)
  const skins = approved.map((s) => s.buttonSkin)
  assert.equal(skins[0], undefined, 'primary/sm/wb-layout is clean')
  assert.deepEqual(skins[1], { classes: [], variants: ['ghost'], tones: [], sizes: [] })
  assert.deepEqual(skins[2], { classes: ['slr-btn', 'slr-btn--sm'], variants: [], tones: [], sizes: [] })
  assert.equal(skins[3], undefined, 'ternary primary/secondary + danger tone is clean')
  assert.deepEqual(skins[4], { classes: [], variants: ['outline'], tones: [], sizes: ['lg'] })
  assert.deepEqual(skins[5], { classes: [], variants: [], tones: ['warn'], sizes: [] })
  assert.deepEqual(skins[6], { classes: [], variants: ['ghost'], tones: [], sizes: [] })
  assert.deepEqual(skins[7], { classes: ['x-btn'], variants: [], tones: [], sizes: [] })
  assert.equal(skins[8], undefined, 'wb-* classes are allowed')
  // Skin never flips approved status or the standard numerator.
  assert.equal(count(result).violations.length, 0)
})

test('button skin baseline: absent means zero tolerance, frozen count passes, growth fails', () => {
  const roots = [`${CLIENT}/button-skin.tsx`]
  const standard = { numerator: 9, denominator: 9, violations: 0 }
  const zero = evaluatePanel(project, panelConfig({ roots, baseline: baseline(standard) }), zeroRegistry)
  assert.equal(zero.buttonSkin.violations, 6)
  assert.equal(zero.ok, false)
  assert.ok(zero.issues.some((i) => i.includes('button skin violations grew: current 6 > baseline 0')))
  const frozenBase = { ...baseline(standard), buttonSkin: { violations: 6 } }
  const frozen = evaluatePanel(project, panelConfig({ roots, baseline: frozenBase }), zeroRegistry)
  assert.equal(frozen.ok, true, frozen.issues.join('; '))
  const shrunkBase = { ...baseline(standard), buttonSkin: { violations: 5 } }
  const shrunk = evaluatePanel(project, panelConfig({ roots, baseline: shrunkBase }), zeroRegistry)
  assert.equal(shrunk.ok, false)
  assert.ok(shrunk.issues.some((i) => i.includes('button skin violations grew: current 6 > baseline 5')))
})

test('baseline numerator cannot regress even when violation count is frozen', () => {
  const regressed = evaluatePanel(project, panelConfig({
    roots: [`${CLIENT}/native-all.tsx`],
    baseline: baseline({ numerator: 1, denominator: 5, violations: 5 }),
  }), zeroRegistry)
  assert.equal(regressed.standard.numerator, 0)
  assert.equal(regressed.ok, false)
  assert.ok(regressed.issues.some((i) => i.includes('numerator regressed')))
})

test('strict/migrated panel requires zero unexempted violations; registered exception is listed and exempted', () => {
  const base = baseline({ numerator: 2, denominator: 3, violations: 0 })
  const strictFail = evaluatePanel(project, panelConfig({ strict: true, migrated: true, baseline: baseline({ numerator: 2, denominator: 3, violations: 1 }) }), zeroRegistry)
  assert.equal(strictFail.ok, false)
  assert.ok(strictFail.issues.some((i) => i.includes('strict panel has 1 unexempted')))
  const exception = {
    id: 'ex-native-button', file: `${CLIENT}/panel.tsx`, tag: 'button', reason: '专用例外夹具', owner: 'test', approvedBy: 'test-reviewer', expiresAt: '2099-12-31',
  }
  const withException = evaluatePanel(project, panelConfig({ strict: true, migrated: true, baseline: base, exceptions: [exception] }), zeroRegistry)
  assert.equal(withException.ok, true, withException.issues.join('; '))
  assert.equal(withException.standard.violations.length, 0)
  assert.equal(withException.standard.exemptionCount, 1)
  assert.equal(withException.standard.exemptions[0].tag, 'button')
  const stale = evaluatePanel(project, panelConfig({ exceptions: [{ ...exception, id: 'stale-ex', tag: 'textarea' }] }), zeroRegistry)
  assert.equal(stale.ok, false)
  assert.ok(stale.issues.some((i) => i.includes('stale/unknown exception')))
})

test('metric 2 composite: missing growth fails, baseline freeze allows historical debt, strict requires zero, N/A needs reason', () => {
  const comboSlot = { id: 'combo', capability: 'shared combo', expected: { module: `${CLIENT}/shared/combo.tsx`, symbols: ['Combo'], mode: 'all' } }
  const missing = evaluatePanel(project, panelConfig({
    roots: [`${CLIENT}/combo-missing.tsx`],
    compositeSlots: [comboSlot],
    compositeNotApplicableReason: undefined,
    baseline: baseline({}, { numerator: 0, denominator: 1, missing: 0 }),
  }), zeroRegistry)
  assert.equal(missing.composite.status, 'measured')
  assert.equal(missing.composite.numerator, 0)
  assert.equal(missing.composite.denominator, 1)
  assert.equal(missing.composite.missing, 1)
  assert.equal(missing.ok, false)
  assert.ok(missing.issues.some((i) => i.includes('composite missing slots grew')))
  const frozen = evaluatePanel(project, panelConfig({
    roots: [`${CLIENT}/combo-missing.tsx`],
    compositeSlots: [comboSlot],
    baseline: baseline({}, { numerator: 0, denominator: 1, missing: 1 }),
  }), zeroRegistry)
  assert.equal(frozen.ok, true, frozen.issues.join('; '))
  const strictMissing = evaluatePanel(project, panelConfig({
    roots: [`${CLIENT}/combo-missing.tsx`],
    compositeSlots: [comboSlot],
    strict: true,
    migrated: true,
    baseline: baseline({}, { numerator: 0, denominator: 1, missing: 1 }),
  }), zeroRegistry)
  assert.equal(strictMissing.ok, false)
  assert.ok(strictMissing.issues.some((i) => i.includes('missing registered composite slot')))
  const used = evaluatePanel(project, panelConfig({
    roots: [`${CLIENT}/combo-good.tsx`],
    compositeSlots: [comboSlot],
    baseline: baseline({}, { numerator: 1, denominator: 1, missing: 0 }),
  }), zeroRegistry)
  assert.equal(used.ok, true, used.issues.join('; '))
  assert.equal(used.composite.percent, 100)
  const naBaseline = baseline({ numerator: 2, denominator: 3, violations: 1 })
  const naNoReason = evaluatePanel(project, panelConfig({ compositeSlots: [], compositeNotApplicableReason: undefined, baseline: naBaseline }), zeroRegistry)
  assert.equal(naNoReason.ok, false)
  const naWithReason = evaluatePanel(project, panelConfig({ baseline: naBaseline }), zeroRegistry)
  assert.equal(naWithReason.ok, true, naWithReason.issues.join('; '))
  assert.equal(naWithReason.composite.status, 'N/A')
  assert.equal(naWithReason.composite.ratio, null)
})
