/**
 * Global production-UI reuse guard.
 *
 * Every TypeScript UI source under plugin client entrypoints (and the
 * super-workbench preview shell) must either belong to a registered panel
 * (which has its own strict reuse gate) or be explicitly allowlisted here.
 * This closes the historical hole where UI components outside panel roots
 * could introduce raw controls or local wrapper components unnoticed.
 */
import { listFiles, relOf } from './core.mjs'
import { collectPanelCssFiles, collectPanelFiles } from './panel-check.mjs'
import { scanFileReuse } from './reuse.mjs'
import {
  GLOBAL_CONTROL_SKIN_BASELINE,
  collectDomainControlClasses,
  evaluateControlSkin,
} from './control-skin.mjs'

export const GLOBAL_REUSE_ALLOWLIST = [
  {
    prefix: 'plugins/workbench-sidebar/src/client/',
    reason: 'Protected official-sidebar fork; source is read-only in this workspace.',
  },
]

const TEST_FILE_RE = /\.(?:test|spec)\.[cm]?[jt]sx?$/
const IGNORED_SEGMENT_RE = /(?:^|\/)(?:__tests__|__mocks__)\//

function isProductionUiFile(rel) {
  if (rel.endsWith('.d.ts')) return false
  if (TEST_FILE_RE.test(rel) || IGNORED_SEGMENT_RE.test(rel)) return false
  if (/^plugins\/[^/]+\/src\/client\//.test(rel)) return true
  if (/^src\/features\/super-workbench(?:[-/]|$)/.test(rel) && /\.(?:ts|tsx)$/.test(rel)) return true
  return false
}

function isProductionCssFile(rel) {
  if (/^plugins\/[^/]+\/src\/client\//.test(rel)) return true
  if (/^src\/features\/super-workbench(?:[-/]|$)/.test(rel)) return true
  return false
}

function isAllowlisted(rel) {
  return GLOBAL_REUSE_ALLOWLIST.some((entry) => rel === entry.prefix || rel.startsWith(entry.prefix))
}

export function evaluateGlobalReuse(project, registry, computed = null) {
  const root = project.root
  const covered = new Set()
  const coveredCss = new Set()
  for (const panel of Array.isArray(registry?.panels) ? registry.panels : []) {
    const entry = computed?.get?.(panel.id) ?? null
    for (const abs of collectPanelFiles(project, panel, entry)) covered.add(relOf(root, abs))
    for (const abs of collectPanelCssFiles(project, panel, entry)) coveredCss.add(relOf(root, abs))
  }

  const candidates = new Map()
  for (const abs of listFiles(root, 'plugins', { extensions: ['.ts', '.tsx'] })) {
    const rel = relOf(root, abs)
    if (isProductionUiFile(rel)) candidates.set(rel, abs)
  }
  for (const abs of listFiles(root, 'src/features', { extensions: ['.ts', '.tsx'] })) {
    const rel = relOf(root, abs)
    if (isProductionUiFile(rel)) candidates.set(rel, abs)
  }

  const adapters = Array.isArray(registry?.approvedAdapters) ? registry.approvedAdapters : []
  const violations = []
  const allowlisted = []
  const scanned = []
  let coveredCount = 0
  const productionTsAbs = []
  for (const [rel, abs] of [...candidates.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (!isAllowlisted(rel)) productionTsAbs.push(abs)
    if (covered.has(rel)) {
      coveredCount += 1
      continue
    }
    if (isAllowlisted(rel)) {
      allowlisted.push(rel)
      continue
    }
    scanned.push(rel)
    const result = scanFileReuse(project, abs, adapters)
    for (const site of result.sites) {
      if (!site.approved) violations.push(site)
      else if (site.buttonSkin) violations.push({ ...site, rule: 'button-skin' })
    }
  }

  // Control-skin guard for CSS files not owned by any registered panel:
  // the baseline is empty, so every uncovered production CSS file must have
  // zero skin sites.
  const cssCandidates = new Map()
  for (const abs of listFiles(root, 'plugins', { extensions: ['.css'] })) {
    const rel = relOf(root, abs)
    if (isProductionCssFile(rel)) cssCandidates.set(rel, abs)
  }
  for (const abs of listFiles(root, 'src/features', { extensions: ['.css'] })) {
    const rel = relOf(root, abs)
    if (isProductionCssFile(rel)) cssCandidates.set(rel, abs)
  }
  const uncoveredCss = []
  const allowlistedCss = []
  let coveredCssCount = 0
  for (const [rel, abs] of [...cssCandidates.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (coveredCss.has(rel)) { coveredCssCount += 1; continue }
    if (isAllowlisted(rel)) { allowlistedCss.push(rel); continue }
    uncoveredCss.push([rel, abs])
  }
  const globalDomainClasses = collectDomainControlClasses(project, productionTsAbs)
  const controlSkinSites = evaluateControlSkin(project, uncoveredCss.map(([, abs]) => abs), globalDomainClasses)
  const sitesByFile = new Map()
  for (const site of controlSkinSites) sitesByFile.set(site.file, (sitesByFile.get(site.file) ?? 0) + 1)
  const excessFiles = new Set()
  for (const [file, count] of sitesByFile) {
    if (count > (GLOBAL_CONTROL_SKIN_BASELINE[file] ?? 0)) excessFiles.add(file)
  }
  const controlSkinViolations = controlSkinSites.filter((site) => excessFiles.has(site.file))
  const controlSkin = {
    ok: excessFiles.size === 0,
    candidateFiles: cssCandidates.size,
    coveredFiles: coveredCssCount,
    allowlistedFiles: allowlistedCss.length,
    scannedFiles: uncoveredCss.length,
    baselineFiles: Object.keys(GLOBAL_CONTROL_SKIN_BASELINE).length,
    excessFiles: [...excessFiles].sort(),
    violations: controlSkinViolations,
    sites: controlSkinSites,
  }

  return {
    ok: violations.length === 0 && controlSkin.ok,
    candidateFiles: candidates.size,
    coveredFiles: coveredCount,
    allowlistedFiles: allowlisted.length,
    scannedFiles: scanned.length,
    allowlist: GLOBAL_REUSE_ALLOWLIST,
    violations,
    controlSkin,
  }
}
