/**
 * Evaluate registered panels (reuse metrics + historical baseline gate).
 */
import path from 'node:path'
import { listFiles, relOf } from './core.mjs'
import { validateAdapters, scanFileReuse, evaluateCompositeSlot } from './reuse.mjs'
import { collectDomainControlClasses, evaluateControlSkin } from './control-skin.mjs'

function isExcluded(rel, excludes) {
  return excludes.some((ex) => {
    const exNorm = String(ex).replace(/\\/g, '/').replace(/\/+$/, '')
    return rel === exNorm || rel.startsWith(`${exNorm}/`)
  })
}

export function collectPanelFiles(project, panel, computedEntry = null) {
  const roots = computedEntry?.resolvedRoots ?? panel.roots ?? []
  const excludes = panel.excludes ?? []
  const files = new Set()
  for (const root of roots) {
    for (const abs of listFiles(project.root, root)) {
      const rel = relOf(project.root, abs)
      if (isExcluded(rel, excludes)) continue
      if (/\.(?:ts|tsx|js|jsx|mjs|cjs)$/.test(rel) && !rel.endsWith('.d.ts')) files.add(abs)
    }
  }
  return [...files].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

export function collectPanelCssFiles(project, panel, computedEntry = null) {
  const roots = computedEntry?.resolvedRoots ?? panel.roots ?? []
  const excludes = panel.excludes ?? []
  const files = new Set()
  for (const root of roots) {
    for (const abs of listFiles(project.root, root, { extensions: ['.css'] })) {
      const rel = relOf(project.root, abs)
      if (isExcluded(rel, excludes)) continue
      if (rel.endsWith('.css')) files.add(abs)
    }
  }
  return [...files].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

function matchException(exception, site) {
  if (exception.file !== site.file) return false
  if (exception.tag !== site.tag && exception.tag !== site.symbol) return false
  if (exception.line !== undefined && exception.line !== null && Number(exception.line) !== site.line) return false
  return true
}

export function evaluatePanel(project, panel, registry, computedEntry = null, options = {}) {
  const issues = []
  const adapterErrors = validateAdapters(registry.approvedAdapters ?? [])
  if (adapterErrors.length > 0) issues.push(...adapterErrors.map((e) => `approvedAdapters: ${e}`))
  const adapters = Array.isArray(registry.approvedAdapters) ? registry.approvedAdapters : []
  const files = collectPanelFiles(project, panel, computedEntry)
  const allSites = []
  for (const abs of files) {
    const result = scanFileReuse(project, abs, adapters)
    allSites.push(...result.sites)
  }

  // Exceptions only apply to non-approved sites and must each match at least one real violation.
  const declaredExceptions = Array.isArray(panel.exceptions) ? panel.exceptions : []
  const nonApprovedSites = allSites.filter((s) => !s.approved)
  const exceptionHits = new Map()
  for (const exc of declaredExceptions) {
    const hits = nonApprovedSites.filter((site) => matchException(exc, site))
    exceptionHits.set(exc.id ?? `${exc.file}#${exc.tag}`, hits)
    if (hits.length === 0) issues.push(`stale/unknown exception '${exc.id ?? exc.tag}' in ${panel.id}: matches no current violation (${exc.file} ${exc.tag})`)
  }
  const exemptKeys = new Set()
  const appliedExceptions = []
  for (const exc of declaredExceptions) {
    const hits = exceptionHits.get(exc.id ?? `${exc.file}#${exc.tag}`) ?? []
    for (const h of hits) {
      exemptKeys.add(h)
      appliedExceptions.push({ id: exc.id, file: h.file, line: h.line, column: h.column, tag: h.tag, rule: h.rule, reason: exc.reason, owner: exc.owner, approvedBy: exc.approvedBy, expiresAt: exc.expiresAt })
    }
  }
  const violations = nonApprovedSites.filter((s) => !exemptKeys.has(s))
  const numerator = allSites.length - nonApprovedSites.length
  const denominator = allSites.length
  const ratio = denominator === 0 ? null : numerator / denominator
  const standardReason = denominator === 0
    ? (typeof panel.standardNotApplicableReason === 'string' && panel.standardNotApplicableReason.trim() ? panel.standardNotApplicableReason : null)
    : null
  const standard = {
    numerator,
    denominator,
    ratio,
    percent: ratio === null ? null : Number((ratio * 100).toFixed(2)),
    reason: standardReason,
    violations,
    exemptionCount: appliedExceptions.length,
    exemptions: appliedExceptions,
    baseline: panel.baseline?.standard ?? null,
  }

  // Button skin budget (parallel sub-violation; never flips approved status).
  // Baseline defaults to 0, so migrated panels are zero-tolerance by default.
  const buttonSkinSites = allSites.filter((s) => s.buttonSkin)
  const buttonSkin = {
    violations: buttonSkinSites.length,
    baseline: panel.baseline?.buttonSkin?.violations ?? 0,
    sites: buttonSkinSites,
  }

  // Control-skin budget: domain CSS must not restyle shared controls.
  // Baseline defaults to 0; recorded debt is only-decrease (see control-skin.mjs).
  const cssFiles = collectPanelCssFiles(project, panel, computedEntry)
  const domainClasses = collectDomainControlClasses(project, files)
  const controlSkinSites = evaluateControlSkin(project, cssFiles, domainClasses)
  const controlSkin = {
    violations: controlSkinSites.length,
    baseline: panel.baseline?.controlSkin?.violations ?? 0,
    sites: controlSkinSites,
  }

  // Composite metric
  const slots = Array.isArray(panel.compositeSlots) ? panel.compositeSlots : []
  const slotResults = []
  let compositeNumerator = 0
  for (const slot of slots) {
    const result = evaluateCompositeSlot(project, slot, files)
    slotResults.push(result)
    if (result.errors && result.errors.length > 0) issues.push(...result.errors.map((e) => `compositeSlot ${slot?.id}: ${e}`))
    if (result.numerator) compositeNumerator += 1
  }
  const compositeDenominator = slots.length
  const compositeMissing = compositeDenominator - compositeNumerator
  const compositeRatio = compositeDenominator === 0 ? null : compositeNumerator / compositeDenominator
  const compositeReason = compositeDenominator === 0
    ? (typeof panel.compositeNotApplicableReason === 'string' && panel.compositeNotApplicableReason.trim()
      ? panel.compositeNotApplicableReason
      : null)
    : null
  if (compositeDenominator === 0 && !compositeReason) {
    issues.push(`metric 2 is N/A for ${panel.id} but registry is missing 'compositeNotApplicableReason'`)
  }
  const composite = {
    status: compositeDenominator === 0 ? 'N/A' : 'measured',
    numerator: compositeNumerator,
    denominator: compositeDenominator,
    ratio: compositeRatio,
    percent: compositeRatio === null ? null : Number((compositeRatio * 100).toFixed(2)),
    missing: compositeMissing,
    reason: compositeReason,
    slots: slotResults,
    baseline: panel.baseline?.composite ?? null,
  }

  // Historical baseline & strict gate
  const base = panel.baseline ?? { standard: { numerator: 0, denominator: 0, violations: 0 }, composite: { numerator: 0, denominator: 0, missing: 0 } }
  const strict = panel.strict === true || panel.migrated === true
  if (strict) {
    if (violations.length > 0) issues.push(`strict panel has ${violations.length} unexempted standard-control violation(s); strict/migrated panels require 0`)
    if (compositeDenominator > 0 && compositeMissing > 0) issues.push(`strict panel has ${compositeMissing} missing registered composite slot(s); strict/migrated panels require 0`)
  }
  if (denominator > 0) {
    if (violations.length > base.standard.violations) {
      issues.push(`standard violations grew: current ${violations.length} > baseline ${base.standard.violations}`)
    }
    if (numerator < base.standard.numerator) {
      issues.push(`standard reuse numerator regressed: current ${numerator} < baseline ${base.standard.numerator}`)
    }
  } else if (base.standard.violations > 0 || base.standard.numerator > 0) {
    issues.push(`standard metric has no applicable call sites but baseline recorded ${base.standard.numerator}/${base.standard.denominator}`)
  }
  if (compositeDenominator < base.composite.denominator) {
    issues.push(`composite applicable slots shrank below baseline: current ${compositeDenominator} < baseline ${base.composite.denominator} (registered slots cannot be dropped)`)
  }
  if (compositeMissing > base.composite.missing) {
    issues.push(`composite missing slots grew: current ${compositeMissing} > baseline ${base.composite.missing}`)
  }
  if (compositeNumerator < base.composite.numerator) {
    issues.push(`composite reuse numerator regressed: current ${compositeNumerator} < baseline ${base.composite.numerator}`)
  }
  if (buttonSkin.violations > buttonSkin.baseline) {
    issues.push(`button skin violations grew: current ${buttonSkin.violations} > baseline ${buttonSkin.baseline}`)
  }
  if (controlSkin.violations > controlSkin.baseline) {
    issues.push(`control skin violations grew: current ${controlSkin.violations} > baseline ${controlSkin.baseline}`)
  }

  return {
    id: panel.id,
    label: panel.label,
    plugin: panel.plugin,
    kind: panel.kind,
    surface: panel.surface,
    strict,
    migrated: panel.migrated === true,
    legacy: panel.legacy === true,
    entry: panel.entry,
    roots: computedEntry?.resolvedRoots ?? panel.roots,
    filesScanned: files.length,
    baseline: base,
    standard,
    composite,
    buttonSkin,
    controlSkin,
    issues,
    ok: issues.length === 0,
  }
}

export function evaluateAllPanels(project, registry, computed = null, options = {}) {
  const panels = Array.isArray(registry.panels) ? registry.panels : []
  const results = panels.map((panel) => evaluatePanel(project, panel, registry, computed?.get(panel.id) ?? null, options))
  const preview = results.filter((r) => r.kind === 'preview' || r.kind === 'preview-host')
  const production = results.filter((r) => r.kind !== 'preview' && r.kind !== 'preview-host')
  return { results, production, preview }
}

export function formatPanelHuman(result, maxViolations = 20) {
  const lines = []
  const tag = result.ok ? 'PASS' : 'FAIL'
  const strictLabel = result.strict ? 'strict' : `legacy${result.migrated ? '' : ''}`
  lines.push(`[${tag}] ${result.id}  ${result.label}  (kind=${result.kind}, surface=${result.surface}, ${strictLabel}, files=${result.filesScanned})`)
  const pct = (v) => (v === null ? 'N/A' : `${v.toFixed(1)}%`)
  const b = result.baseline
  lines.push(`  before: 标准控件 ${b.standard.numerator}/${b.standard.denominator} 违规=${b.standard.violations} | 业务组合 ${b.composite.numerator}/${b.composite.denominator} 缺失=${b.composite.missing}`)
  const s = result.standard
  lines.push(`  after : 标准控件 ${s.denominator === 0 ? `N/A${s.reason ? ` (${s.reason})` : ''}` : `${s.numerator}/${s.denominator} = ${pct(s.percent)} 违规=${s.violations.length} 豁免=${s.exemptionCount}`} | 业务组合 ${result.composite.status === 'N/A' ? `N/A (${result.composite.reason})` : `${result.composite.numerator}/${result.composite.denominator} = ${pct(result.composite.percent)} 缺失=${result.composite.missing}`}`)
  if (result.buttonSkin) {
    lines.push(`  button-skin: 违规=${result.buttonSkin.violations} 基线=${result.buttonSkin.baseline}`)
    for (const v of result.buttonSkin.sites.slice(0, maxViolations)) {
      const skin = v.buttonSkin
      const detail = [
        skin.classes.length ? `classes=[${skin.classes.join(' ')}]` : '',
        skin.variants.length ? `variant=[${skin.variants.join(' ')}]` : '',
        skin.tones.length ? `tone=[${skin.tones.join(' ')}]` : '',
        skin.sizes.length ? `size=[${skin.sizes.join(' ')}]` : '',
      ].filter(Boolean).join(' ')
      lines.push(`    button-skin ${v.file}:${v.line}:${v.column} <${v.tag}> ${detail}`)
    }
  }
  if (result.controlSkin) {
    lines.push(`  control-skin: 违规=${result.controlSkin.violations} 基线=${result.controlSkin.baseline}`)
    for (const v of result.controlSkin.sites.slice(0, maxViolations)) {
      lines.push(`    control-skin ${v.file}:${v.line} ${v.rule} ${v.selector} { ${v.props.join(', ')} }`)
    }
  }
  for (const slot of result.composite.slots) {
    const locs = slot.locations && slot.locations.length > 0
      ? slot.locations.slice(0, 3).map((l) => `${l.file}:${l.line}`).join(', ') + (slot.locations.length > 3 ? ` +${slot.locations.length - 3}` : '')
      : '未检测到'
    lines.push(`    composite ${slot.used ? 'USED' : 'MISSING'} ${slot.id} [${(slot.expected?.symbols ?? []).join(', ')}] <- ${slot.expected?.module ?? '?'} @ ${locs}`)
  }
  if (result.standard.exemptions.length > 0) {
    for (const ex of result.standard.exemptions.slice(0, 5)) {
      lines.push(`    exception ${ex.id}: ${ex.file}:${ex.line} <${ex.tag}> (${ex.rule}) reason=${ex.reason}`)
    }
  }
  const list = result.standard.violations
  if (list.length > 0) {
    const shown = list.slice(0, maxViolations)
    for (const v of shown) {
      lines.push(`    violation ${v.file}:${v.line}:${v.column} <${v.tag}> ${v.rule}${v.module ? ` (source: ${v.module})` : ''}`)
    }
    if (list.length > shown.length) lines.push(`    ... 还有 ${list.length - shown.length} 条违规，使用 --json 查看全部`)
  }
  for (const issue of result.issues) lines.push(`  ISSUE: ${issue}`)
  lines.push(`  结论: ${tag}`)
  return lines.join('\n')
}

export function summarize(results) {
  const violations = results.reduce((sum, r) => sum + r.standard.violations.length, 0)
  const num = results.reduce((sum, r) => sum + r.standard.numerator, 0)
  const den = results.reduce((sum, r) => sum + r.standard.denominator, 0)
  const cNum = results.reduce((sum, r) => sum + r.composite.numerator, 0)
  const cDen = results.reduce((sum, r) => sum + r.composite.denominator, 0)
  return {
    panels: results.length,
    passed: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    standard: { numerator: num, denominator: den, percent: den === 0 ? null : Number(((num / den) * 100).toFixed(2)), violations },
    composite: { numerator: cNum, denominator: cDen, percent: cDen === 0 ? null : Number(((cNum / cDen) * 100).toFixed(2)), naPanels: results.filter((r) => r.composite.status === 'N/A').length },
    buttonSkin: { violations: results.reduce((sum, r) => sum + (r.buttonSkin?.violations ?? 0), 0) },
    controlSkin: { violations: results.reduce((sum, r) => sum + (r.controlSkin?.violations ?? 0), 0) },
  }
}
