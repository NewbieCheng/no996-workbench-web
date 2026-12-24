/**
 * Architecture dependency / cycle / file-size checks.
 *
 * Scope: shared, server, plugins/workbench-<plugin>/src, src/features.
 * Generated bundles (plugins/<plugin>/lib, dist), generated team presets and
 * third-party node_modules are not scanned.
 */
import fs from 'node:fs'
import path from 'node:path'
import { countLines, listFiles, relOf } from './core.mjs'

export const CODE_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']
export const SIZE_EXTS = [...CODE_EXTS, '.css']
export const PRODUCTION_PLUGINS = new Set([
  'workbench-brand', 'workbench-sidebar', 'workbench-business', 'workbench-memory', 'workbench-knowledge', 'workbench-team-presets',
])
export const SCAN_DIRS = [
  'shared',
  'server',
  'plugins/workbench-brand/src',
  'plugins/workbench-sidebar/src',
  'plugins/workbench-business/src',
  'plugins/workbench-memory/src',
  'plugins/workbench-knowledge/src',
  'plugins/workbench-views/src',
  'src/features',
]
export const DEFAULT_LOAD_FILES = [
  'server/workbench-app/adapter.ts',
  'server/workbench-app/bundle-registration.ts',
  'shared/space-contract.ts',
  'config/workbench-web.patch.yml',
  'package.json',
]

function pluginNameOf(rel) {
  const match = /^plugins\/(workbench-[^/]+)\//.exec(rel)
  return match ? match[1] : null
}

function isLocalSpecifier(spec) {
  return spec.startsWith('./') || spec.startsWith('../') || spec.startsWith('/') || spec.startsWith('@/')
}

export function violationKey(v) {
  return `${v.rule}|${v.file}|${v.target ?? ''}`
}

/** Extract all module references from one parsed file. */
function collectModuleRefs(project, abs) {
  const info = project.getModuleInfo(abs)
  if (!info) return []
  const ts = project.ts
  const sf = info.sf
  const refs = []
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1
  for (const stmt of sf.statements) {
    if (ts.isImportDeclaration(stmt) && stmt.moduleSpecifier && ts.isStringLiteralLike(stmt.moduleSpecifier)) {
      refs.push({ spec: stmt.moduleSpecifier.text, kind: 'import', line: lineOf(stmt) })
    } else if (ts.isExportDeclaration(stmt) && stmt.moduleSpecifier && ts.isStringLiteralLike(stmt.moduleSpecifier)) {
      refs.push({ spec: stmt.moduleSpecifier.text, kind: 'reexport', line: lineOf(stmt) })
    } else if (ts.isImportEqualsDeclaration(stmt) && ts.isExternalModuleReference(stmt.moduleReference) && stmt.moduleReference.expression && ts.isStringLiteralLike(stmt.moduleReference.expression)) {
      refs.push({ spec: stmt.moduleReference.expression.text, kind: 'import-equals', line: lineOf(stmt) })
    }
  }
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const first = node.arguments[0]
      if (ts.isStringLiteralLike(first)) {
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          refs.push({ spec: first.text, kind: 'dynamic-import', line: lineOf(node) })
        } else if (ts.isIdentifier(node.expression) && node.expression.text === 'require') {
          refs.push({ spec: first.text, kind: 'require', line: lineOf(node) })
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return refs
}

/** Inspect production default-load configuration for preview references. */
function checkDefaultLoading(project) {
  const violations = []
  const ts = project.ts
  const suspicious = [
    /no996-workbench-views/,
    /@no996\/workbench-views/,
    /(?:^|\/)workbench-views(?:\/|$)/,
    /src\/features/,
    /super-workbench/,
  ]
  for (const rel of DEFAULT_LOAD_FILES) {
    const abs = path.join(project.root, rel)
    if (!project.isFile(abs)) continue
    const text = project.readText(abs) ?? ''
    if (rel.endsWith('.ts') || rel.endsWith('.tsx') || rel.endsWith('.js') || rel.endsWith('.mjs')) {
      const sf = project.getSourceFile(abs)
      if (!sf) continue
      const visit = (node) => {
        if (ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
          const value = node.text ?? node.getText()
          if (suspicious.some((re) => re.test(value))) {
            const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1
            violations.push({ rule: 'preview-default-load', file: rel, target: value, line, detail: 'production default-load source references preview plugin or src/features' })
          }
        }
        ts.forEachChild(node, visit)
      }
      visit(sf)
    } else if (rel.endsWith('.json')) {
      let parsed
      try {
        parsed = JSON.parse(text)
      } catch {
        continue
      }
      for (const section of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
        for (const [name, version] of Object.entries(parsed?.[section] ?? {})) {
          if (suspicious.some((re) => re.test(name) || re.test(String(version)))) {
            violations.push({ rule: 'preview-default-load', file: rel, target: `${section}.${name}`, line: 0, detail: 'preview package declared as production dependency' })
          }
        }
      }
    } else {
      const lines = text.split(/\r?\n/)
      lines.forEach((lineText, index) => {
        const trimmed = lineText.trim()
        if (!trimmed || trimmed.startsWith('#')) return
        if (suspicious.some((re) => re.test(trimmed))) {
          violations.push({ rule: 'preview-default-load', file: rel, target: trimmed.slice(0, 120), line: index + 1, detail: 'production default-load config references preview plugin or src/features' })
        }
      })
    }
  }
  return violations
}

function tarjanSccs(nodes, edges) {
  let index = 0
  const stack = []
  const onStack = new Set()
  const indices = new Map()
  const low = new Map()
  const sccs = []
  const strongConnect = (v) => {
    indices.set(v, index)
    low.set(v, index)
    index += 1
    stack.push(v)
    onStack.add(v)
    for (const w of edges.get(v) ?? []) {
      if (!indices.has(w)) {
        strongConnect(w)
        low.set(v, Math.min(low.get(v), low.get(w)))
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v), indices.get(w)))
      }
    }
    if (low.get(v) === indices.get(v)) {
      const comp = []
      let w
      do {
        w = stack.pop()
        onStack.delete(w)
        comp.push(w)
      } while (w !== v)
      sccs.push(comp)
    }
  }
  for (const v of [...nodes].sort()) {
    if (!indices.has(v)) strongConnect(v)
  }
  return sccs
}

/** Run the full architecture scan (no baseline comparison). */
export function scanArchitecture(project) {
  const codeFiles = []
  const sizeFiles = []
  for (const dir of SCAN_DIRS) {
    const found = listFiles(project.root, dir, { extensions: SIZE_EXTS })
    for (const abs of found) {
      sizeFiles.push(abs)
      if (CODE_EXTS.includes(path.extname(abs))) codeFiles.push(abs)
    }
  }
  const sortedCode = [...new Set(codeFiles)].sort()
  const sortedSize = [...new Set(sizeFiles)].sort()
  const codeSet = new Set(sortedCode.map((abs) => relOf(project.root, abs)))

  const violations = []
  const rawEdges = new Map()
  for (const abs of sortedCode) {
    const fromRel = relOf(project.root, abs)
    const refs = collectModuleRefs(project, abs)
    const fromPlugin = pluginNameOf(fromRel)
    for (const ref of refs) {
      const { spec, line } = ref
      if (!isLocalSpecifier(spec)) {
        // Rule 1: shared outside the UI client layer must stay free of React / official UI components.
        if (fromRel.startsWith('shared/') && !fromRel.startsWith('shared/workbench-ui/client/')) {
          if (/^react(?:-dom)?(?:\/|$)/.test(spec)) {
            violations.push({ rule: 'shared-react-outside-ui', file: fromRel, target: spec, line, detail: 'shared/** may only depend on react inside shared/workbench-ui/client/**' })
          } else if (spec.startsWith('@deepseek-ai/')) {
            violations.push({ rule: 'shared-official-ui-outside-ui', file: fromRel, target: spec, line, detail: 'shared/** may only depend on official UI primitives inside shared/workbench-ui/client/**' })
          }
        }
        continue
      }
      const targetAbs = project.resolveLocal(abs, spec)
      if (!targetAbs) {
        violations.push({ rule: 'missing-local-import', file: fromRel, target: spec, line, detail: `unresolved local import '${spec}'` })
        continue
      }
      const targetRel = relOf(project.root, targetAbs)
      // Rule 1: shared reverse dependency.
      if (fromRel.startsWith('shared/') && (targetRel.startsWith('plugins/') || targetRel.startsWith('src/features/') || targetRel.startsWith('server/'))) {
        violations.push({ rule: 'shared-reverse-dependency', file: fromRel, target: targetRel, line, detail: `shared/** must not depend on ${targetRel.split('/')[0]}/**` })
      }
      const targetPlugin = pluginNameOf(targetRel)
      // Rule 2: cross-plugin deep import.
      if (fromPlugin && targetPlugin && fromPlugin !== targetPlugin) {
        violations.push({ rule: 'cross-plugin-deep-import', file: fromRel, target: targetRel, line, detail: `plugin ${fromPlugin} must not import internals of ${targetPlugin}` })
      }
      // Rule 3: production plugin -> offline preview.
      if (fromPlugin && PRODUCTION_PLUGINS.has(fromPlugin) && (targetRel.startsWith('src/features/') || targetPlugin === 'workbench-views')) {
        violations.push({ rule: 'production-imports-preview', file: fromRel, target: targetRel, line, detail: `production plugin ${fromPlugin} must not depend on offline preview` })
      }
      // Preview isolation: offline preview src/features must not depend on production plugins/** or server/**.
      // The dedicated dev-only preview plugin (workbench-views) is its paired host and stays allowed.
      if (fromRel.startsWith('src/features/') && (targetRel.startsWith('server/') || (targetPlugin && PRODUCTION_PLUGINS.has(targetPlugin)))) {
        violations.push({ rule: 'preview-imports-production', file: fromRel, target: targetRel, line, detail: 'offline preview src/features must not depend on production plugins/server' })
      }
      if (CODE_EXTS.includes(path.extname(targetAbs)) && codeSet.has(targetRel)) {
        if (!rawEdges.has(fromRel)) rawEdges.set(fromRel, new Set())
        rawEdges.get(fromRel).add(targetRel)
      }
    }
  }
  // Rule 4: preview plugin / src/features must not be loaded by production defaults.
  violations.push(...checkDefaultLoading(project))
  // Dedupe violations by stable key (first occurrence wins) so duplicate imports don't inflate.
  const seenViolation = new Set()
  const uniqueViolations = []
  for (const v of violations) {
    const key = violationKey(v)
    if (seenViolation.has(key)) continue
    seenViolation.add(key)
    uniqueViolations.push(v)
  }

  // Rule 5: module-level cycles.
  const cycles = []
  for (const comp of tarjanSccs(new Set(sortedCode.map((abs) => relOf(project.root, abs))), rawEdges)) {
    const isCycle = comp.length > 1 || (comp.length === 1 && (rawEdges.get(comp[0])?.has(comp[0]) ?? false))
    if (!isCycle) continue
    const files = [...comp].sort()
    cycles.push({ signature: files.join(' | '), files })
  }
  cycles.sort((a, b) => (a.signature < b.signature ? -1 : a.signature > b.signature ? 1 : 0))

  // Rule 7: file sizes.
  const sizes = new Map()
  const oversizedFiles = {}
  const warningsOver500 = {}
  for (const abs of sortedSize) {
    const rel = relOf(project.root, abs)
    const text = project.readText(abs) ?? ''
    const lines = countLines(text)
    sizes.set(rel, lines)
    if (lines > 1000) oversizedFiles[rel] = lines
    else if (lines > 500) warningsOver500[rel] = lines
  }

  return {
    scope: { dirs: SCAN_DIRS, codeFiles: sortedCode.length, sizeFiles: sortedSize.length },
    violations: uniqueViolations,
    cycles,
    oversizedFiles,
    warningsOver500,
    sizes,
  }
}

/** Compare the current scan against the committed architecture baseline. */
export function compareArchitecture(project, baseline, scan = null) {
  const current = scan ?? scanArchitecture(project)
  const issues = []
  const baseViolations = Array.isArray(baseline?.dependencyViolations) ? baseline.dependencyViolations : []
  const baseViolationByKey = new Map(baseViolations.map((v) => [violationKey(v), v]))
  const currentViolationByKey = new Map(current.violations.map((v) => [violationKey(v), v]))
  const newViolations = current.violations.filter((v) => !baseViolationByKey.has(violationKey(v)))
  const resolvedViolations = baseViolations.filter((v) => !currentViolationByKey.has(violationKey(v)))
  for (const v of newViolations) {
    issues.push(`new dependency violation [${v.rule}] ${v.file}${v.line ? `:${v.line}` : ''} -> ${v.target}${v.detail ? ` (${v.detail})` : ''}`)
  }

  const baseCycles = Array.isArray(baseline?.cycles) ? baseline.cycles : []
  const baseCycleSigs = new Set(baseCycles.map((c) => (typeof c === 'string' ? c : c.signature)))
  const currentCycleSigs = new Set(current.cycles.map((c) => c.signature))
  const newCycles = current.cycles.filter((c) => !baseCycleSigs.has(c.signature))
  const resolvedCycles = [...baseCycleSigs].filter((sig) => !currentCycleSigs.has(sig))
  for (const c of newCycles) issues.push(`new module cycle: ${c.signature}`)

  const baseOversized = baseline?.oversizedFiles && typeof baseline.oversizedFiles === 'object' ? baseline.oversizedFiles : {}
  const newOversized = []
  const grownOversized = []
  const shrunkOversized = []
  const resolvedOversized = []
  for (const [rel, lines] of Object.entries(current.oversizedFiles)) {
    if (!(rel in baseOversized)) {
      newOversized.push({ file: rel, lines })
      issues.push(`new oversized file (>1000 lines): ${rel} (${lines} lines)`)
    } else if (lines > baseOversized[rel]) {
      grownOversized.push({ file: rel, baseline: baseOversized[rel], lines })
      issues.push(`baseline oversized file grew: ${rel} ${baseOversized[rel]} -> ${lines} lines`)
    } else if (lines < baseOversized[rel]) {
      shrunkOversized.push({ file: rel, baseline: baseOversized[rel], lines })
    }
  }
  for (const [rel, lines] of Object.entries(baseOversized)) {
    if (!(rel in current.oversizedFiles)) resolvedOversized.push({ file: rel, baseline: lines, current: current.sizes.get(rel) ?? null })
  }

  return {
    ok: issues.length === 0,
    issues,
    scope: current.scope,
    violations: {
      baseline: baseViolations.length,
      current: current.violations.length,
      new: newViolations,
      resolved: resolvedViolations,
      all: current.violations,
    },
    cycles: {
      baseline: baseCycles.length,
      current: current.cycles.length,
      new: newCycles,
      resolved: resolvedCycles,
      all: current.cycles,
    },
    files: {
      baselineOversized: Object.keys(baseOversized).length,
      currentOversized: Object.keys(current.oversizedFiles).length,
      newOversized,
      grownOversized,
      shrunkOversized,
      resolvedOversized,
      warningsOver500: current.warningsOver500,
      oversizedFiles: current.oversizedFiles,
    },
  }
}

/** Build baseline payload from a fresh scan (used only by the manual baseline refresh tool). */
export function buildArchitectureBaseline(scan) {
  return {
    schemaVersion: 1,
    description: 'Architecture baseline: existing dependency violations, module cycles and >1000-line files. New entries require review; never refresh to hide regressions.',
    dependencyViolations: scan.violations.map((v) => ({ rule: v.rule, file: v.file, target: v.target, detail: v.detail ?? '' })),
    cycles: scan.cycles.map((c) => ({ signature: c.signature, files: c.files })),
    oversizedFiles: { ...scan.oversizedFiles },
  }
}
