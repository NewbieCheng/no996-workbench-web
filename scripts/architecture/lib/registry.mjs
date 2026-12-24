/**
 * Panel registry loading, source discovery and registry integrity checks.
 * Discovers studio page IDs from studios/pages.ts, preview IDs from
 * src/features/super-workbench-pages/<group>/register.{ts,tsx} default exports, and
 * slot registrations from plugin client sources using the TS AST.
 */
import fs from 'node:fs'
import path from 'node:path'
import { listFiles, relOf } from './core.mjs'

export const REGISTRY_PATH = 'config/panel-registry.json'
export const PREVIEW_DIR = 'src/features/super-workbench-pages'
export const PREVIEW_SHELL_ENTRY = 'src/features/super-workbench/SuperWorkbenchPreview.tsx'
export const STUDIO_PAGES_FILE = 'plugins/workbench-brand/src/client/studios/pages.ts'
export const NAV_FILE = 'plugins/workbench-brand/src/client/sidebar/nav.ts'
export const SUPER_MODEL_FILE = 'src/features/super-workbench/model.ts'

const ALLOWED_KINDS = new Set(['studio', 'panel', 'settings', 'preview', 'preview-host'])
const TRACKED_SLOTS = new Set(['main', 'sidebar.panellist', 'settings.section'])

export function loadRegistry(root, registryPath = REGISTRY_PATH) {
  const abs = path.join(root, registryPath)
  const text = fs.readFileSync(abs, 'utf8')
  return JSON.parse(text)
}

function propOf(objLit, name) {
  if (!objLit || !objLit.properties) return null
  for (const prop of objLit.properties) {
    if (prop && prop.name && (prop.name.text === name || prop.name.getText?.() === name)) return prop
  }
  return null
}

function unwrapExpr(ts, expr) {
  let current = expr
  while (current && (ts.isAsExpression(current) || ts.isSatisfiesExpression(current) || ts.isParenthesizedExpression(current) || ts.isTypeAssertionExpression(current) || ts.isNonNullExpression(current))) {
    current = current.expression
  }
  return current
}

function propInitializer(ts, objLit, name) {
  const prop = propOf(objLit, name)
  if (!prop || !prop.initializer) return null
  return unwrapExpr(ts, prop.initializer)
}

/** Extract `<id, label>` from the INPUTS array in studios/pages.ts. */
export function discoverStudioPages(project) {
  const abs = path.join(project.root, STUDIO_PAGES_FILE)
  const info = project.getModuleInfo(abs)
  if (!info) return { pages: [], errors: [`missing ${STUDIO_PAGES_FILE}`] }
  const ts = project.ts
  const errors = []
  const pages = []
  let inputs = null
  for (const [name, decl] of info.topDecls) {
    if (name === 'INPUTS' && decl.kind === 'var' && decl.initializer) {
      const init = unwrapExpr(ts, decl.initializer)
      if (ts.isArrayLiteralExpression(init)) inputs = init
    }
  }
  if (!inputs) return { pages: [], errors: [`${STUDIO_PAGES_FILE}: INPUTS array not found`] }
  for (const rawEl of inputs.elements) {
    const el = unwrapExpr(ts, rawEl)
    if (!ts.isArrayLiteralExpression(el) || el.elements.length < 2) {
      errors.push(`${STUDIO_PAGES_FILE}: INPUTS element is not a tuple`)
      continue
    }
    const id = project.stringValue(el.elements[0])
    const label = project.stringValue(el.elements[1])
    if (!id || !label) {
      errors.push(`${STUDIO_PAGES_FILE}: INPUTS tuple missing string pageId/label`)
      continue
    }
    pages.push({ pageId: id, label })
  }
  const ids = new Set()
  for (const page of pages) {
    if (ids.has(page.pageId)) errors.push(`${STUDIO_PAGES_FILE}: duplicate studio pageId ${page.pageId}`)
    ids.add(page.pageId)
  }
  return { pages, errors }
}

/** Extract preview page definitions from src/features/super-workbench/model.ts. */
export function discoverSuperPages(project) {
  const abs = path.join(project.root, SUPER_MODEL_FILE)
  const info = project.getModuleInfo(abs)
  if (!info) return { pages: [], errors: [`missing ${SUPER_MODEL_FILE}`] }
  const ts = project.ts
  const errors = []
  const pages = []
  let defs = null
  for (const [name, decl] of info.topDecls) {
    if (name === 'definitions' && decl.kind === 'var' && decl.initializer) {
      const init = unwrapExpr(ts, decl.initializer)
      if (ts.isArrayLiteralExpression(init)) defs = init
    }
  }
  if (!defs) return { pages: [], errors: [`${SUPER_MODEL_FILE}: definitions array not found`] }
  for (const rawEl of defs.elements) {
    const el = unwrapExpr(ts, rawEl)
    if (!ts.isArrayLiteralExpression(el) || el.elements.length < 3) {
      errors.push(`${SUPER_MODEL_FILE}: definitions entry is not a tuple`)
      continue
    }
    const id = project.stringValue(el.elements[0])
    const group = project.stringValue(el.elements[1])
    const label = project.stringValue(el.elements[2])
    if (!id || !group || !label) {
      errors.push(`${SUPER_MODEL_FILE}: definitions entry missing id/group/label`)
      continue
    }
    pages.push({ id, group, label })
  }
  const ids = new Set()
  for (const page of pages) {
    if (ids.has(page.id)) errors.push(`${SUPER_MODEL_FILE}: duplicate preview pageId ${page.id}`)
    ids.add(page.id)
  }
  return { pages, errors }
}

/** Parse default export of a preview register.tsx and return registered pageIds. */
function parsePreviewRegister(project, abs) {
  const info = project.getModuleInfo(abs)
  const ts = project.ts
  const rel = relOf(project.root, abs)
  if (!info) return { file: rel, dir: path.basename(path.dirname(abs)), pageIds: [], errors: [`${rel}: cannot read module`] }
  const errors = []
  const pageIds = []
  let exportExpr = null
  for (const stmt of info.sf.statements) {
    if (ts.isExportAssignment(stmt) && !stmt.isExportEquals) {
      exportExpr = unwrapExpr(ts, stmt.expression)
    } else if (ts.isFunctionDeclaration(stmt) && stmt.name && ts.getModifiers?.(stmt)?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
      errors.push(`${rel}: default export must be defineSuperPages(...) or a page registration array`)
    } else if (ts.isVariableStatement(stmt)) {
      const isDefault = (ts.getModifiers?.(stmt) ?? []).some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
      if (isDefault) errors.push(`${rel}: default export must be defineSuperPages(...) or a page registration array`)
    }
  }
  if (!exportExpr) {
    return { file: rel, dir: path.basename(path.dirname(abs)), pageIds, errors: [...errors, `${rel}: missing default export (register must default-export defineSuperPages(...) or an array)`] }
  }
  let entries = null
  if (ts.isCallExpression(exportExpr)) {
    if (!ts.isIdentifier(exportExpr.expression) || exportExpr.expression.text !== 'defineSuperPages') {
      errors.push(`${rel}: default export call must be defineSuperPages(...)`)
    }
    entries = exportExpr.arguments
  } else if (ts.isArrayLiteralExpression(exportExpr)) {
    entries = exportExpr.elements
  } else {
    errors.push(`${rel}: default export must be defineSuperPages(...) or an array literal`)
  }
  if (entries) {
    for (const rawEntry of entries) {
      const entry = unwrapExpr(ts, rawEntry)
      if (!ts.isObjectLiteralExpression(entry)) {
        errors.push(`${rel}: registration entry is not an object literal`)
        continue
      }
      const pageProp = propInitializer(ts, entry, 'pageId')
      const pageId = pageProp ? project.stringValue(pageProp) : null
      const compProp = propOf(entry, 'component')
      if (!pageId) {
        errors.push(`${rel}: registration entry missing string pageId`)
        continue
      }
      if (!compProp) errors.push(`${rel}: page ${pageId} registration missing component`)
      pageIds.push(pageId)
    }
  }
  return { file: rel, dir: path.basename(path.dirname(abs)), pageIds, errors }
}

/** Discover every src/features/super-workbench-pages/<group>/register.{ts,tsx}. */
export function discoverPreviewRegisters(project) {
  const base = path.join(project.root, PREVIEW_DIR)
  const errors = []
  const registers = []
  let entries = []
  try {
    entries = fs.readdirSync(base, { withFileTypes: true })
  } catch {
    return { registers, pageToDir: new Map(), errors: [`missing preview directory ${PREVIEW_DIR}`] }
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const dirAbs = path.join(base, entry.name)
    const candidates = ['register.tsx', 'register.ts'].map((f) => path.join(dirAbs, f)).filter((f) => project.isFile(f))
    if (candidates.length === 0) {
      errors.push(`${PREVIEW_DIR}/${entry.name}: missing register.tsx`)
      continue
    }
    if (candidates.length > 1) errors.push(`${PREVIEW_DIR}/${entry.name}: both register.ts and register.tsx exist`)
    const parsed = parsePreviewRegister(project, candidates[0])
    registers.push(parsed)
    errors.push(...parsed.errors)
  }
  registers.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
  const pageToDir = new Map()
  const pageToRegister = new Map()
  const seen = new Map()
  for (const reg of registers) {
    for (const pageId of reg.pageIds) {
      if (seen.has(pageId)) {
        errors.push(`duplicate preview pageId '${pageId}' in ${seen.get(pageId)} and ${reg.file}`)
        continue
      }
      seen.set(pageId, reg.file)
      pageToDir.set(pageId, reg.dir)
      pageToRegister.set(pageId, reg.file)
    }
  }
  return { registers, pageToDir, pageToRegister, errors }
}

function resolveStaticString(project, abs, rawExpr, seen = new Set()) {
  if (!rawExpr) return null
  const ts = project.ts
  const expr = unwrapExpr(ts, rawExpr)
  const direct = project.stringValue(expr)
  if (direct !== null) return direct
  if (ts.isIdentifier(expr)) {
    const guard = `${abs}#${expr.text}`
    if (seen.has(guard)) return null
    seen.add(guard)
    const info = project.getModuleInfo(abs)
    if (!info) return null
    const binding = info.importMap.get(expr.text)
    if (binding && binding.kind === 'named') {
      const target = project.resolveLocal(abs, binding.source)
      if (!target) return null
      const targetInfo = project.getModuleInfo(target)
      const decl = targetInfo?.topDecls.get(binding.importedName)
      if (decl && decl.kind === 'var' && decl.initializer) return resolveStaticString(project, target, decl.initializer, seen)
      return null
    }
    const decl = info.topDecls.get(expr.text)
    if (decl && decl.kind === 'var' && decl.initializer) return resolveStaticString(project, abs, unwrapExpr(ts, decl.initializer), seen)
  }
  return null
}

/** Collect panel slot registrations from client sources plus static sidebar nav entries. */
export function collectRegistrations(project, studioPages = []) {
  const ts = project.ts
  const registrations = []
  const errors = []
  const pluginRoots = fs.readdirSync(path.join(project.root, 'plugins'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('workbench-'))
    .map((entry) => entry.name)
  let dynamicStudioMain = false
  for (const plugin of pluginRoots) {
    if (plugin === 'workbench-team-presets') continue
    const clientDir = path.join(project.root, 'plugins', plugin, 'src', 'client')
    for (const abs of listFiles(project.root, clientDir)) {
      if (!abs.endsWith('.ts') && !abs.endsWith('.tsx')) continue
      const info = project.getModuleInfo(abs)
      if (!info) continue
      const visit = (node, ancestors = []) => {
        if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'register') {
          const arg = node.arguments[0]
          if (arg && ts.isObjectLiteralExpression(arg)) {
            const nameProp = propOf(arg, 'name')
            const slot = nameProp && nameProp.initializer ? project.stringValue(nameProp.initializer) : null
            if (slot && TRACKED_SLOTS.has(slot)) {
              const keyProp = propOf(arg, 'key')
              const idProp = propOf(arg, 'id')
              const keyInit = keyProp ? ('initializer' in keyProp ? keyProp.initializer : ts.isShorthandPropertyAssignment(keyProp) ? keyProp.name : null) : null
              const idInit = idProp ? ('initializer' in idProp ? idProp.initializer : ts.isShorthandPropertyAssignment(idProp) ? idProp.name : null) : null
              let key = keyInit ? resolveStaticString(project, abs, keyInit) : null
              const id = idInit ? resolveStaticString(project, abs, idInit) : null
              const text = keyInit ? keyInit.getText() : ''
              const line = info.sf.getLineAndCharacterOfPosition(node.getStart(info.sf)).line + 1
              let dynamicStudio = false
              if (slot === 'main' && keyInit && key === null) {
                if (/studioKey\s*\(\s*page\.pageId\s*\)/.test(text)) {
                  dynamicStudio = true
                } else {
                  // `const key = studioKey(page.pageId)` inside `for (const page of STUDIO_PAGES)`
                  for (const anc of [...ancestors].reverse()) {
                    if (anc && ts.isForOfStatement(anc)) {
                      if (anc.expression.getText() === 'STUDIO_PAGES') dynamicStudio = true
                      break
                    }
                  }
                }
                if (dynamicStudio) dynamicStudioMain = true
              }
              if (dynamicStudio) {
                if (studioPages.length === 0) errors.push(`${info.rel}: dynamic studio registration found but no studio pages discovered`)
                for (const page of studioPages) {
                  registrations.push({ slot: 'main', key: `no996.studio.${page.pageId}`, file: info.rel, line, dynamicStudio: true })
                }
              } else {
                // Expand `key: dept.key` inside `for (const dept of [{ key: '...' }, ...])`.
                let expanded = false
                if (slot === 'main' && keyInit && key === null && ts.isPropertyAccessExpression(keyInit) && ts.isIdentifier(keyInit.expression)) {
                  const loopVar = keyInit.expression.text
                  const member = keyInit.name.text
                  for (const anc of [...ancestors].reverse()) {
                    if (anc && ts.isForOfStatement(anc) && ts.isVariableDeclarationList(anc.initializer) && ts.isIdentifier(anc.initializer.declarations[0]?.name) && anc.initializer.declarations[0].name.text === loopVar) {
                      const arr = unwrapExpr(ts, anc.expression)
                      if (ts.isArrayLiteralExpression(arr)) {
                        for (const rawEl of arr.elements) {
                          const el = unwrapExpr(ts, rawEl)
                          if (!ts.isObjectLiteralExpression(el)) continue
                          const memberInit = propInitializer(ts, el, member)
                          const value = memberInit ? project.stringValue(memberInit) : null
                          if (value) registrations.push({ slot: 'main', key: value, file: info.rel, line, dynamicLoop: true })
                        }
                        expanded = true
                      }
                      break
                    }
                  }
                }
                if (!expanded) registrations.push({ slot, key, id, file: info.rel, line })
              }
            }
          }
        }
        const nextAncestors = [...ancestors, node]
        ts.forEachChild(node, (child) => visit(child, nextAncestors))
      }
      visit(info.sf)
    }
  }
  // Static sidebar nav catalog entries (dynamic studio/derived entries are verified separately).
  let dynamicStudioNav = false
  const navAbs = path.join(project.root, NAV_FILE)
  const navInfo = project.getModuleInfo(navAbs)
  if (!navInfo) {
    errors.push(`missing ${NAV_FILE}`)
  } else {
    const visitNav = (node) => {
      if (ts.isTemplateExpression(node)) {
        const head = node.head.text
        if (head.startsWith('no996.studio.')) dynamicStudioNav = true
      }
      if (ts.isObjectLiteralExpression(node)) {
        const idProp = propOf(node, 'id')
        const labelProp = propOf(node, 'label')
        const descProp = propOf(node, 'description')
        const groupProp = propOf(node, 'defaultGroup')
        if (idProp && labelProp && descProp && groupProp) {
          const id = project.stringValue(idProp.initializer)
          const label = project.stringValue(labelProp.initializer)
          if (id && label) {
            const line = navInfo.sf.getLineAndCharacterOfPosition(node.getStart(navInfo.sf)).line + 1
            registrations.push({ slot: 'sidebar.panellist', id, label, file: navInfo.rel, line, fromNavCatalog: true })
          }
        }
      }
      ts.forEachChild(node, visitNav)
    }
    visitNav(navInfo.sf)
  }
  return { registrations, errors, dynamicStudioMain, dynamicStudioNav }
}

function isNonNegativeInt(value) {
  return Number.isInteger(value) && value >= 0
}

/**
 * Validate the registry against real sources.
 * Returns { issues, warnings, computed } where computed carries resolved roots etc.
 */
export function validateRegistry(project, registry, options = {}) {
  const now = options.now ? new Date(options.now) : new Date()
  const issues = []
  const warnings = []
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())

  if (!registry || typeof registry !== 'object') {
    return { issues: ['registry root must be an object'], warnings, computed: {}, studioPages: [], superPages: [], preview: { registers: [], pageToDir: new Map(), pageToRegister: new Map() }, registrations: { registrations: [], errors: [], dynamicStudioMain: false, dynamicStudioNav: false } }
  }
  if (registry.schemaVersion !== 1) issues.push('registry.schemaVersion must be 1')
  if (!Array.isArray(registry.panels)) {
    issues.push('registry.panels must be an array')
    return { issues, warnings, computed: {}, studioPages: [], superPages: [], preview: { registers: [], pageToDir: new Map(), pageToRegister: new Map() }, registrations: { registrations: [], errors: [], dynamicStudioMain: false, dynamicStudioNav: false } }
  }
  for (const err of validateAdapterList(registry.approvedAdapters ?? [])) issues.push(err)

  const studios = discoverStudioPages(project)
  const supers = discoverSuperPages(project)
  const preview = discoverPreviewRegisters(project)
  const regs = collectRegistrations(project, studios.pages)
  issues.push(...studios.errors, ...supers.errors, ...preview.errors, ...regs.errors)

  const studioIds = new Set(studios.pages.map((p) => p.pageId))
  const superIds = new Set(supers.pages.map((p) => p.id))
  const registeredPreviewIds = new Set(preview.pageToDir.keys())
  for (const page of supers.pages) {
    if (!registeredPreviewIds.has(page.id)) issues.push(`preview page '${page.id}' from ${SUPER_MODEL_FILE} has no register.tsx registration`)
  }
  for (const pageId of registeredPreviewIds) {
    if (!superIds.has(pageId)) issues.push(`preview register registers unknown pageId '${pageId}' not present in ${SUPER_MODEL_FILE}`)
  }

  const seenIds = new Set()
  const studioCovered = new Map()
  const previewCovered = new Map()
  const claimedRegistrations = new Set()
  const computed = new Map()

  const panels = registry.panels
  panels.forEach((panel, index) => {
    const where = `panels[${index}]${panel && panel.id ? ` (${panel.id})` : ''}`
    if (!panel || typeof panel !== 'object') {
      issues.push(`${where}: must be an object`)
      return
    }
    const requiredStrings = ['id', 'label', 'plugin', 'kind', 'surface', 'entry']
    for (const field of requiredStrings) {
      if (typeof panel[field] !== 'string' || !panel[field].trim()) issues.push(`${where}: '${field}' must be a non-empty string`)
    }
    if (typeof panel.id === 'string') {
      if (seenIds.has(panel.id)) issues.push(`${where}: duplicate panel id`)
      seenIds.add(panel.id)
    }
    if (!ALLOWED_KINDS.has(panel.kind)) issues.push(`${where}: unknown kind '${panel.kind}'`)
    if (!Array.isArray(panel.roots) || panel.roots.length === 0 || panel.roots.some((r) => typeof r !== 'string' || !r.trim())) {
      issues.push(`${where}: 'roots' must be a non-empty string array`)
    }
    if (!Array.isArray(panel.expectedPageIds) || panel.expectedPageIds.some((id) => typeof id !== 'string')) {
      issues.push(`${where}: 'expectedPageIds' must be a string array`)
    }
    if (!Array.isArray(panel.compositeSlots)) issues.push(`${where}: 'compositeSlots' must be an array`)
    if (!Array.isArray(panel.exceptions)) issues.push(`${where}: 'exceptions' must be an array`)
    if (typeof panel.strict !== 'boolean') issues.push(`${where}: 'strict' must be boolean`)
    if (typeof panel.migrated !== 'boolean') issues.push(`${where}: 'migrated' must be boolean`)
    if (!panel.baseline || typeof panel.baseline !== 'object') {
      issues.push(`${where}: 'baseline' object with standard/composite metrics is required`)
    } else {
      const std = panel.baseline.standard
      const comp = panel.baseline.composite
      if (!std || !isNonNegativeInt(std.numerator) || !isNonNegativeInt(std.denominator) || !isNonNegativeInt(std.violations) || std.numerator > std.denominator) {
        issues.push(`${where}: baseline.standard must be {numerator, denominator, violations} non-negative integers with numerator <= denominator`)
      }
      if (!comp || !isNonNegativeInt(comp.numerator) || !isNonNegativeInt(comp.denominator) || !isNonNegativeInt(comp.missing) || comp.numerator > comp.denominator) {
        issues.push(`${where}: baseline.composite must be {numerator, denominator, missing} non-negative integers with numerator <= denominator`)
      }
      const skinBaseline = panel.baseline.buttonSkin
      if (skinBaseline !== undefined && (!skinBaseline || typeof skinBaseline !== 'object' || !isNonNegativeInt(skinBaseline.violations))) {
        issues.push(`${where}: baseline.buttonSkin must be {violations} non-negative integer when present (absent means 0)`)
      }
      const controlSkinBaseline = panel.baseline.controlSkin
      if (controlSkinBaseline !== undefined && (!controlSkinBaseline || typeof controlSkinBaseline !== 'object' || !isNonNegativeInt(controlSkinBaseline.violations))) {
        issues.push(`${where}: baseline.controlSkin must be {violations} non-negative integer when present (absent means 0)`)
      }
    }
    const isPreview = panel.kind === 'preview' || panel.kind === 'preview-host'
    if (!isPreview) {
      if (panel.strict !== true && panel.legacy !== true) {
        issues.push(`${where}: new production panels must be strict=true/migrated=true; historical legacy debt requires explicit legacy=true`)
      }
      const strictGate = panel.strict === true || panel.migrated === true
      if (strictGate) {
        if (panel.baseline?.standard?.violations > 0) issues.push(`${where}: strict/migrated panel cannot carry baseline standard violations`)
        if (panel.baseline?.composite?.missing > 0) issues.push(`${where}: strict/migrated panel cannot carry baseline missing composite slots`)
        if (panel.migrated !== true) issues.push(`${where}: strict panel must be migrated=true`)
      }
    }

    if (typeof panel.entry === 'string' && panel.entry.trim()) {
      if (!project.isFile(path.join(project.root, panel.entry))) issues.push(`${where}: entry file does not exist: ${panel.entry}`)
    }

    // Resolve roots (preview root token uses the discovered directory for the panel's pageId).
    const resolvedRoots = []
    let previewDir = null
    if (panel.kind === 'preview') {
      const pageIds = Array.isArray(panel.expectedPageIds) ? panel.expectedPageIds : []
      if (pageIds.length !== 1) issues.push(`${where}: preview panel must have exactly one expectedPageIds entry`)
      const pid = pageIds[0]
      previewDir = preview.pageToDir.get(pid) || null
      if (pid && typeof panel.previewGroup === 'string') {
        const reg = preview.registers.find((r) => r.dir === previewDir)
        const mismatched = previewDir && reg ? reg.pageIds.filter((id) => {
          const other = panels.find((p) => p && p.kind === 'preview' && Array.isArray(p.expectedPageIds) && p.expectedPageIds[0] === id)
          return other && other.previewGroup !== panel.previewGroup
        }) : []
        if (mismatched.length > 0) issues.push(`${where}: preview register ${reg?.file} mixes previewGroup values (${mismatched.join(', ')})`)
        if (previewDir && previewDir !== panel.previewGroup) {
          warnings.push(`${where}: preview directory '${previewDir}' differs from logical group '${panel.previewGroup}' (pending directory migration)`)
        }
      }
      if (!previewDir && pid) issues.push(`${where}: preview page '${pid}' has no register default export`)
    }
    if (Array.isArray(panel.roots)) {
      for (const root of panel.roots) {
        if (typeof root !== 'string') continue
        let resolved = root
        if (panel.kind === 'preview') {
          if (root.includes('{previewGroup}')) {
            if (!previewDir) {
              issues.push(`${where}: cannot resolve placeholder root '${root}' without preview register`)
              continue
            }
            resolved = root.replaceAll('{previewGroup}', previewDir)
          }
        }
        const abs = path.join(project.root, resolved)
        if (!fs.existsSync(abs)) {
          issues.push(`${where}: root does not exist: ${resolved}`)
          continue
        }
        resolvedRoots.push(resolved)
      }
    }
    if (Array.isArray(panel.excludes)) {
      for (const ex of panel.excludes) {
        if (typeof ex !== 'string' || !fs.existsSync(path.join(project.root, ex))) {
          issues.push(`${where}: exclude path does not exist: ${ex}`)
        }
      }
    }

    // Kind-specific page coverage.
    if (panel.kind === 'studio') {
      const pageIds = Array.isArray(panel.expectedPageIds) ? panel.expectedPageIds : []
      if (pageIds.length !== 1) issues.push(`${where}: studio panel must have exactly one expectedPageIds entry`)
      for (const pid of pageIds) {
        if (!studioIds.has(pid)) issues.push(`${where}: studio pageId '${pid}' is not declared in ${STUDIO_PAGES_FILE}`)
        if (studioCovered.has(pid)) issues.push(`${where}: studio pageId '${pid}' already registered by '${studioCovered.get(pid)}'`)
        studioCovered.set(pid, panel.id)
      }
    }
    if (panel.kind === 'preview') {
      const pageIds = Array.isArray(panel.expectedPageIds) ? panel.expectedPageIds : []
      for (const pid of pageIds) {
        if (!registeredPreviewIds.has(pid)) issues.push(`${where}: preview pageId '${pid}' has no register default export`)
        if (previewCovered.has(pid)) issues.push(`${where}: preview pageId '${pid}' already registered by '${previewCovered.get(pid)}'`)
        previewCovered.set(pid, panel.id)
      }
    }

    // Registration expectations.
    if (Array.isArray(panel.registrations)) {
      for (const expectation of panel.registrations) {
        if (!expectation || typeof expectation.slot !== 'string') {
          issues.push(`${where}: each registration expectation needs a slot`)
          continue
        }
        const match = regs.registrations.some((r) => r.slot === expectation.slot
          && (expectation.key !== undefined ? r.key === expectation.key : true)
          && (expectation.id !== undefined ? r.id === expectation.id : true)
          && (expectation.key !== undefined || expectation.id !== undefined))
        if (!match) {
          const label = expectation.key ?? expectation.id
          issues.push(`${where}: expected source registration not found: ${expectation.slot} ${label}`)
        } else {
          claimedRegistrations.add(`${expectation.slot}|${expectation.key ?? ''}|${expectation.id ?? ''}`)
        }
      }
    }

    // Composite slot shape.
    const slotIds = new Set()
    if (Array.isArray(panel.compositeSlots)) {
      panel.compositeSlots.forEach((slot, slotIndex) => {
        const sw = `${where}.compositeSlots[${slotIndex}]`
        if (!slot || typeof slot.id !== 'string' || !slot.id) issues.push(`${sw}: id is required`)
        else if (slotIds.has(slot.id)) issues.push(`${sw}: duplicate composite slot id '${slot.id}'`)
        else slotIds.add(slot.id)
        if (typeof slot?.capability !== 'string' || !slot.capability.trim()) issues.push(`${sw}: capability description is required`)
        const exp = slot?.expected
        if (!exp || typeof exp.module !== 'string' || !exp.module || !Array.isArray(exp.symbols) || exp.symbols.length === 0 || exp.symbols.some((s) => typeof s !== 'string' || !s)) {
          issues.push(`${sw}: expected.module and non-empty expected.symbols are required`)
        } else if (exp.mode !== undefined && exp.mode !== 'all' && exp.mode !== 'any') {
          issues.push(`${sw}: expected.mode must be 'all' or 'any'`)
        }
      })
    }

    // Exceptions shape, approval and expiry.
    const exceptionIds = new Set()
    if (Array.isArray(panel.exceptions)) {
      panel.exceptions.forEach((exc, excIndex) => {
        const ew = `${where}.exceptions[${excIndex}]`
        if (!exc || typeof exc !== 'object') {
          issues.push(`${ew}: must be an object`)
          return
        }
        for (const field of ['id', 'file', 'tag', 'reason', 'owner', 'approvedBy', 'expiresAt']) {
          if (typeof exc[field] !== 'string' || !exc[field].trim()) issues.push(`${ew}: '${field}' is required`)
        }
        if (typeof exc.id === 'string') {
          if (exceptionIds.has(exc.id)) issues.push(`${ew}: duplicate exception id '${exc.id}'`)
          exceptionIds.add(exc.id)
        }
        if (typeof exc.file === 'string' && exc.file.trim() && !project.isFile(path.join(project.root, exc.file))) {
          issues.push(`${ew}: exception file does not exist: ${exc.file}`)
        }
        if (typeof exc.expiresAt === 'string') {
          const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(exc.expiresAt)
          if (!match) {
            issues.push(`${ew}: expiresAt must be YYYY-MM-DD`)
          } else {
            const expiryUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
            if (Number.isNaN(expiryUtc) || expiryUtc < todayUtc) issues.push(`${ew}: exception '${exc.id}' expired on ${exc.expiresAt}`)
          }
        }
        if (exc.status !== undefined && exc.status !== 'approved') issues.push(`${ew}: exception '${exc.id}' is not approved`)
      })
    }

    computed.set(panel.id, { resolvedRoots, previewDir })
  })

  // Source completeness: every discovered studio/preview page must be registered (bidirectional).
  for (const page of studios.pages) {
    if (!studioCovered.has(page.pageId)) issues.push(`source studio page '${page.pageId}' (${STUDIO_PAGES_FILE}) is not registered in panel-registry.json`)
  }
  for (const page of supers.pages) {
    if (!previewCovered.has(page.id)) issues.push(`source preview page '${page.id}' (${SUPER_MODEL_FILE}) is not registered in panel-registry.json`)
  }
  for (const [pageId] of preview.pageToDir) {
    if (!previewCovered.has(pageId)) issues.push(`source preview page '${pageId}' (register default export) is not registered in panel-registry.json`)
  }
  for (const [pageId, panelId] of previewCovered) {
    if (!preview.pageToDir.has(pageId)) issues.push(`registry preview panel '${panelId}' references preview pageId '${pageId}' which is absent from register default exports`)
  }
  for (const [pageId, panelId] of studioCovered) {
    if (!studioIds.has(pageId)) issues.push(`registry studio panel '${panelId}' references studio pageId '${pageId}' absent from ${STUDIO_PAGES_FILE}`)
  }

  // Unregistered panel detection: every actual main/sidebar/settings registration must be claimed.
  const claimedMain = new Set()
  const claimedSidebar = new Set()
  const claimedSettings = new Set()
  for (const panel of panels) {
    if (!panel || !Array.isArray(panel.registrations)) continue
    for (const exp of panel.registrations) {
      if (exp.slot === 'main' && exp.key) claimedMain.add(exp.key)
      if (exp.slot === 'sidebar.panellist' && exp.id) claimedSidebar.add(exp.id)
      if (exp.slot === 'settings.section' && exp.id) claimedSettings.add(exp.id)
    }
  }
  for (const reg of regs.registrations) {
    if (reg.slot === 'main' && reg.key && !claimedMain.has(reg.key)) {
      issues.push(`unregistered main panel '${reg.key}' (${reg.file}:${reg.line})`)
    } else if (reg.slot === 'sidebar.panellist' && reg.id && !claimedSidebar.has(reg.id)) {
      issues.push(`unregistered sidebar.panellist entry '${reg.id}' (${reg.file}:${reg.line})`)
    } else if (reg.slot === 'settings.section' && reg.id && !claimedSettings.has(reg.id)) {
      issues.push(`unregistered settings.section panel '${reg.id}' (${reg.file}:${reg.line})`)
    }
  }

  return { issues, warnings, computed, studioPages: studios.pages, superPages: supers.pages, preview, registrations: regs }
}

function validateAdapterList(adapters) {
  // Local import to avoid a circular static dependency elsewhere.
  const errors = []
  if (!Array.isArray(adapters)) return ['approvedAdapters must be an array']
  const seen = new Set()
  adapters.forEach((adapter, index) => {
    const where = `approvedAdapters[${index}]`
    if (!adapter || typeof adapter !== 'object') {
      errors.push(`${where}: must be an object`)
      return
    }
    if (typeof adapter.symbol !== 'string' || !adapter.symbol) errors.push(`${where}: symbol is required`)
    if (typeof adapter.module !== 'string' || !adapter.module) errors.push(`${where}: module is required`)
    const ev = adapter.evidence
    if (!ev || typeof ev !== 'object') {
      errors.push(`${where}: evidence is required`)
    } else {
      for (const field of ['reviewer', 'decision', 'rationale']) {
        if (typeof ev[field] !== 'string' || ev[field].trim().length === 0) errors.push(`${where}: evidence.${field} is required`)
      }
      if (!Array.isArray(ev.tests) || ev.tests.length === 0 || ev.tests.some((t) => typeof t !== 'string' || !t.trim())) {
        errors.push(`${where}: evidence.tests must list at least one real test reference`)
      }
    }
    const key = `${adapter.module}#${adapter.symbol}`
    if (seen.has(key)) errors.push(`${where}: duplicate adapter ${key}`)
    seen.add(key)
  })
  return errors
}
