/**
 * Build the Host half of the No996 Workbench Business plugin.
 *
 * `src/host.js` + the existing `server/team`, `server/panels`,
 * `server/deliverables`, `server/business/routes.ts` and capability
 * modules (TS) -> `index.js` (ESM, self-contained except Node built-ins).
 *
 * The output sits at the plugin package root on purpose: the existing
 * `server/business/system-overview.ts` derives the repository root from
 * `import.meta.url` two levels up, which stays correct for
 * `<repo>/plugins/workbench-business/index.js`.
 *
 * Usage: node scripts/build.mjs
 */
import { build } from 'esbuild'
import { studioSkillBuild } from '../../../scripts/studio-skills.mjs'
import { readFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkgRoot = resolve(here, '..')
const outfile = resolve(pkgRoot, 'index.js')
const studioSkills = studioSkillBuild()
rmSync(outfile, { force: true })

await build({
  entryPoints: [resolve(pkgRoot, 'src/host.js')],
  define: { __STUDIO_SKILL_ASSETS__: JSON.stringify(studioSkills) },
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node24',
  outfile,
  // Node built-ins stay external automatically with platform: 'node'.
  // No npm runtime dependency is left external: zod and the existing TS
  // domain services are compiled from THIS repository.
  logLevel: 'info',
})

const artifact = readFileSync(outfile, 'utf8')
for (const marker of [
  'createTeamService',
  'handleTeamRoute',
  'createPanelService',
  'handlePanelRoute',
  'createStudioService',
  'studio/snapshot',
  'createDeliverableService',
  'handleDeliverableRoute',
  'createBusinessRouteHandler',
  'buildCapabilityCatalog',
  'readSystemOverview',
  'createStage3Service',
  'handleStage3Route',
  'createStudioBatchHandler',
  'studio-batch',
  'createCollaborationService',
  'handleCollaborationRoute',
  'createWorkbenchV2Service',
  'handleV2Route',
  'demo-lingzhi',
]) {
  if (!artifact.includes(marker)) {
    throw new Error(`index.js is missing existing module marker: ${marker}`)
  }
}

const loaded = await import(pathToFileURL(outfile).href)
if (loaded.name !== 'no996-workbench-business' || typeof loaded.apply !== 'function') {
  throw new Error('index.js does not expose the expected Host plugin exports')
}
if (!Array.isArray(loaded.ROUTE_REGISTRATIONS) || loaded.ROUTE_REGISTRATIONS.length !== 10) {
  throw new Error('index.js route table is incomplete')
}
process.stdout.write('index.js ready\n')
