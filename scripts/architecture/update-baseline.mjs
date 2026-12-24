#!/usr/bin/env node
/**
 * Manual baseline maintenance tool (never run automatically by a gate).
 *
 *   node scripts/architecture/update-baseline.mjs
 *
 * Refreshing a baseline is a reviewed decision. Do not use it to hide new
 * violations, cycles or oversized files; the gates intentionally fail first.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createProject } from './lib/core.mjs'
import { loadRegistry, validateRegistry, REGISTRY_PATH } from './lib/registry.mjs'
import { evaluatePanel } from './lib/panel-check.mjs'
import { scanArchitecture, buildArchitectureBaseline } from './lib/architecture.mjs'
import { BASE_ARCH } from './lib/architecture-paths.mjs'

function parseArgs(argv) {
  const options = { root: process.cwd(), panels: true, architecture: true }
  for (const arg of argv) {
    if (arg === '--panels-only') options.architecture = false
    else if (arg === '--architecture-only') options.panels = false
    else if (arg.startsWith('--root=')) options.root = path.resolve(arg.slice('--root='.length))
    else if (arg === '--root') throw new Error('use --root=<dir>')
    else throw new Error(`unknown argument: ${arg}`)
  }
  return options
}

function main() {
  const options = parseArgs(process.argv.slice(2))
  const root = options.root
  const project = createProject(root)
  const registry = loadRegistry(root)
  const validation = validateRegistry(project, registry)
  if (validation.issues.length > 0) {
    console.error('[update-baseline] registry has integrity issues; refusing to write baseline:')
    for (const issue of validation.issues) console.error(`  - ${issue}`)
    process.exit(1)
  }
  if (options.panels) {
    for (const panel of registry.panels) {
      const zeroed = {
        ...panel,
        strict: false,
        migrated: false,
        baseline: { standard: { numerator: 0, denominator: 0, violations: 0 }, composite: { numerator: 0, denominator: 0, missing: 0 }, buttonSkin: { violations: 0 }, controlSkin: { violations: 0 } },
      }
      const fresh = evaluatePanel(project, zeroed, registry, validation.computed.get(panel.id) ?? null)
      const hardIssues = fresh.issues.filter((issue) => !issue.includes('grew') && !issue.includes('regressed'))
      if ((panel.strict === true || panel.migrated === true) && (fresh.standard.violations.length > 0 || fresh.composite.missing > 0 || fresh.buttonSkin.violations > 0)) {
        console.error(`[update-baseline] strict panel '${panel.id}' has violations=${fresh.standard.violations.length}, composite missing=${fresh.composite.missing}, buttonSkin=${fresh.buttonSkin.violations}; refusing to write a non-zero strict baseline.`)
        process.exit(1)
      }
      // controlSkin is a recorded only-decrease debt budget (like oversized
      // files): recording the current count is the reviewed step; the gate
      // then fails any growth. New overrides must still be migrated, not recorded.
      if (fresh.standard.denominator === 0 && fresh.standard.baseline.violations > 0) {
        console.error(`[update-baseline] panel '${panel.id}' has no applicable standard control sites`)
        process.exit(1)
      }
      const slotErrors = fresh.composite.slots.flatMap((slot) => (slot.errors ?? []).map((e) => `${slot.id}: ${e}`))
      if (slotErrors.length > 0) {
        console.error(`[update-baseline] panel '${panel.id}' composite slot errors: ${slotErrors.join('; ')}`)
        process.exit(1)
      }
      panel.baseline = {
        standard: {
          numerator: fresh.standard.numerator,
          denominator: fresh.standard.denominator,
          violations: fresh.standard.violations.length,
        },
        composite: {
          numerator: fresh.composite.numerator,
          denominator: fresh.composite.denominator,
          missing: fresh.composite.missing,
        },
        buttonSkin: { violations: fresh.buttonSkin.violations },
        controlSkin: { violations: fresh.controlSkin.violations },
      }
      console.log(`panel ${panel.id}: standard ${panel.baseline.standard.numerator}/${panel.baseline.standard.denominator} violations=${panel.baseline.standard.violations}; composite ${panel.baseline.composite.numerator}/${panel.baseline.composite.denominator}${fresh.composite.status === 'N/A' ? ' (N/A)' : ''}; buttonSkin=${panel.baseline.buttonSkin.violations}; controlSkin=${panel.baseline.controlSkin.violations}`)
    }
    fs.writeFileSync(path.join(root, REGISTRY_PATH), `${JSON.stringify(registry, null, 2)}\n`, 'utf8')
    console.log(`wrote ${REGISTRY_PATH}`)
  }
  if (options.architecture) {
    const scan = scanArchitecture(project)
    const baseline = buildArchitectureBaseline(scan)
    fs.writeFileSync(path.join(root, BASE_ARCH), `${JSON.stringify(baseline, null, 2)}\n`, 'utf8')
    console.log(`wrote ${BASE_ARCH}: violations=${baseline.dependencyViolations.length} cycles=${baseline.cycles.length} oversized=${Object.keys(baseline.oversizedFiles).length}`)
  }
}

main()
