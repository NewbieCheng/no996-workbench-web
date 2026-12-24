/**
 * AST-based reuse analysis for one panel's owned source files.
 *
 * Metric 1 (standard primitive reuse):
 *   numerator   = JSX/createElement call sites that resolve to an approved
 *                 implementation exported by shared/workbench-ui/client/ui.tsx
 *                 or shared/workbench-ui/client/ui/* (or a reviewed adapter).
 *   denominator = every applicable standard-control call site: native
 *                 button/input/textarea/select/option, plus standard-control
 *                 same-name / near-name wrappers from non-approved sources.
 *
 * Metric 2 (domain composite reuse):
 *   evaluates registry `compositeSlots`: each slot names a domain composite
 *   module + exported symbols; it is counted only when a real call site in the
 *   panel's owned files resolves to that symbol from that module.
 */
import path from 'node:path'
import { relOf } from './core.mjs'

export const APPROVED_PRIMITIVE_MODULES = [
  'shared/workbench-ui/client/ui.tsx',
  'shared/workbench-ui/client/ui/',
]

export const APPROVED_STANDARD_SYMBOLS = new Set([
  'Button', 'IconButton', 'Pressable', 'Segmented', 'SearchField', 'Input',
  'TextArea', 'Checkbox', 'CheckboxGroup', 'Switch', 'Select', 'MenuButton', 'Dialog', 'ConfirmDialog', 'SideSheet',
])

/**
 * Button "skin" budget: public buttons must not carry domain *btn* classes
 * (their appearance comes from shared Button variant/tone/size), and the
 * variant/tone/size vocabularies are closed. Absent attributes are fine
 * (defaults apply); expressions without any string literal are not judged.
 */
export const BUTTON_SKIN_SYMBOLS = new Set(['Button', 'IconButton', 'MenuButton'])
export const APPROVED_BUTTON_VARIANTS = new Set(['primary', 'secondary'])
export const APPROVED_BUTTON_TONES = new Set(['neutral', 'danger'])
export const APPROVED_BUTTON_SIZES = new Set(['md', 'sm'])

/** Collect every string-literal text inside an expression (ternaries and template spans included). */
export function collectStringLiterals(ts, node) {
  const out = []
  if (!node) return out
  const visit = (n) => {
    if (ts.isStringLiteralLike(n)) out.push(n.text)
    ts.forEachChild(n, visit)
  }
  visit(node)
  return out
}

function jsxAttrValueLiterals(ts, node, name) {
  const attr = node.attributes?.properties?.find(
    (p) => ts.isJsxAttribute(p) && p.name.getText() === name,
  )
  if (!attr || !attr.initializer) return null
  return collectStringLiterals(ts, attr.initializer)
}

function uniqueSorted(values) {
  return [...new Set(values)].sort()
}

/**
 * Skin violations for one approved Button/IconButton/MenuButton call site,
 * or undefined when the site is clean. Definition files under
 * shared/workbench-ui/client/ forward props internally and are exempt.
 */
export function buttonSkinForNode(ts, node, symbol, fileRel) {
  if (!BUTTON_SKIN_SYMBOLS.has(symbol)) return undefined
  if (String(fileRel).replace(/\\/g, '/').startsWith('shared/workbench-ui/client/')) return undefined
  const classes = []
  const classLiterals = jsxAttrValueLiterals(ts, node, 'className')
  if (classLiterals) {
    for (const text of classLiterals) {
      for (const token of text.split(/\s+/)) {
        if (token && /btn/i.test(token) && !token.startsWith('wb-')) classes.push(token)
      }
    }
  }
  const variants = (jsxAttrValueLiterals(ts, node, 'variant') ?? []).filter((v) => !APPROVED_BUTTON_VARIANTS.has(v))
  const tones = (jsxAttrValueLiterals(ts, node, 'tone') ?? []).filter((v) => !APPROVED_BUTTON_TONES.has(v))
  const sizes = (jsxAttrValueLiterals(ts, node, 'size') ?? []).filter((v) => !APPROVED_BUTTON_SIZES.has(v))
  const skin = {
    classes: uniqueSorted(classes),
    variants: uniqueSorted(variants),
    tones: uniqueSorted(tones),
    sizes: uniqueSorted(sizes),
  }
  return skin.classes.length || skin.variants.length || skin.tones.length || skin.sizes.length ? skin : undefined
}

/** Names that, when taken from a non-approved source, are standard-control look-alikes. */
export const STANDARD_LOOKALIKE_NAMES = new Set([
  ...APPROVED_STANDARD_SYMBOLS,
  'Switch', 'SegmentedControl', 'TextField', 'TextAreaField', 'Textarea', 'SelectField',
  'Dropdown', 'Modal', 'Drawer', 'Radio', 'RadioGroup', 'Slider', 'Toggle', 'Combobox', 'Popover',
])

/** Wrapper naming convention used by the workbench (KitButton, RestoredTopbarButton, RestoredSelect...). */
export const WRAPPER_COMPONENT_RE = /^(?:Kit|Restored|Base|Shared)[A-Za-z0-9]*(?:Button|Select|Input|TextField|TextArea|Dialog|Modal|Sheet|Checkbox|Switch|Toggle|Dropdown|MenuButton|Segmented)$/

export const NATIVE_CONTROL_TAGS = new Set(['button', 'input', 'textarea', 'select', 'option'])
const ICON_ONLY_MODULES = new Set(['lucide-react'])

export function normalizeModule(moduleName) {
  return String(moduleName || '').replace(/\\/g, '/')
}

export function isApprovedPrimitiveModule(moduleName) {
  const mod = normalizeModule(moduleName)
  return mod === APPROVED_PRIMITIVE_MODULES[0] || mod.startsWith(APPROVED_PRIMITIVE_MODULES[1])
}

export function isStandardCandidateName(name) {
  return typeof name === 'string' && name.length > 0
    && (STANDARD_LOOKALIKE_NAMES.has(name) || WRAPPER_COMPONENT_RE.test(name))
}

export function validateAdapters(adapters = []) {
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
    const evidence = adapter.evidence
    if (!evidence || typeof evidence !== 'object') {
      errors.push(`${where}: evidence is required (reviewer, decision, rationale, tests)`)
    } else {
      for (const key of ['reviewer', 'decision', 'rationale']) {
        if (typeof evidence[key] !== 'string' || evidence[key].trim().length === 0) {
          errors.push(`${where}: evidence.${key} is required`)
        }
      }
      if (!Array.isArray(evidence.tests) || evidence.tests.length === 0 || evidence.tests.some((t) => typeof t !== 'string' || !t.trim())) {
        errors.push(`${where}: evidence.tests must list at least one real test reference`)
      }
    }
    const key = `${adapter.module}#${adapter.symbol}`
    if (seen.has(key)) errors.push(`${where}: duplicate adapter ${key}`)
    seen.add(key)
  })
  return errors
}

function classifyTag(project, abs, tagName, adapters, approvedPrimitivePrefixCheck = isApprovedPrimitiveModule) {
  const tagText = tagName.getText()
  const symbol = project.resolveTag(abs, tagName)
  if (!symbol) return null
  const localLeaf = tagNameName(tagName)
  if (symbol.kind === 'external' && ICON_ONLY_MODULES.has(symbol.module)) return null
  let approved = false
  if (symbol.kind === 'local' && symbol.moduleAbs && symbol.name && approvedPrimitivePrefixCheck(symbol.module) && APPROVED_STANDARD_SYMBOLS.has(symbol.name)) {
    approved = true
  } else if (symbol.moduleAbs && symbol.name && adapters.some((adapter) => adapter.symbol === symbol.name && normalizeModule(adapter.module) === normalizeModule(symbol.module))) {
    approved = true
  }
  const names = [localLeaf, symbol.name].filter(Boolean)
  const isCandidate = names.some((name) => isStandardCandidateName(name))
  if (!isCandidate) return null
  return {
    tag: tagText,
    name: symbol.name || localLeaf,
    resolvedKind: symbol.kind,
    module: symbol.module || null,
    moduleAbs: symbol.moduleAbs || null,
    approved,
    localLeaf,
  }
}

function tagNameName(tagName) {
  if (tagName && typeof tagName.getText === 'function') {
    const text = tagName.getText()
    const dot = text.lastIndexOf('.')
    return dot >= 0 ? text.slice(dot + 1) : text
  }
  return null
}

function isCreateElementCallee(project, abs, call, info) {
  const callee = call.expression
  if (callee.kind === project.ts.SyntaxKind.Identifier) {
    if (callee.getText() !== 'createElement') return false
    const binding = info.importMap.get('createElement')
    return !binding || binding.source === 'react'
  }
  if (callee.kind === project.ts.SyntaxKind.PropertyAccessExpression) {
    return callee.name.getText() === 'createElement' && callee.expression.getText() === 'React'
  }
  return false
}

/**
 * Scan one file and return all standard-control call sites.
 * @returns {{file:string, sites:Array<object>}}
 */
export function scanFileReuse(project, abs, adapters = []) {
  const info = project.getModuleInfo(abs)
  if (!info) return { file: relOf(project.root, abs), lineCount: 0, sites: [] }
  const sf = info.sf
  const ts = project.ts
  const sites = []
  const locationOf = (node) => {
    const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf))
    return { line: pos.line + 1, column: pos.character + 1 }
  }
  const push = (node, payload) => sites.push({ file: info.rel, ...locationOf(node), ...payload })

  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName
      const tagText = tagName.getText()
      if (ts.isIdentifier(tagName) && NATIVE_CONTROL_TAGS.has(tagText)) {
        push(node, { rule: 'native-control', tag: tagText, symbol: tagText, approved: false })
      } else {
        const classified = classifyTag(project, abs, tagName, adapters)
        if (classified) {
          if (classified.approved) {
            const buttonSkin = buttonSkinForNode(ts, node, classified.name, info.rel)
            push(node, { rule: 'approved-standard-component', tag: classified.tag, symbol: classified.name, module: classified.module, approved: true, ...(buttonSkin ? { buttonSkin } : {}) })
          } else {
            push(node, { rule: 'non-approved-standard-control', tag: classified.tag, symbol: classified.name, module: classified.module, resolvedKind: classified.resolvedKind, approved: false })
          }
        }
      }
    } else if (ts.isCallExpression(node) && isCreateElementCallee(project, abs, node, info)) {
      const first = node.arguments[0]
      if (first) {
        const literal = ts.isStringLiteralLike(first) ? first.text : null
        if (literal && NATIVE_CONTROL_TAGS.has(literal)) {
          push(node, { rule: 'create-element-bypass', tag: literal, symbol: literal, approved: false })
        } else if (ts.isIdentifier(first) || ts.isPropertyAccessExpression(first)) {
          const classified = classifyTag(project, abs, first, adapters)
          if (classified) {
            push(node, {
              rule: classified.approved ? 'create-element-bypass' : 'non-approved-standard-control',
              tag: classified.tag,
              symbol: classified.name,
              module: classified.module,
              approved: false,
            })
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return { file: info.rel, lineCount: info.text.split('\n').length, sites }
}

/**
 * Evaluate one registered composite slot against panel-owned files.
 * `expected.module` is the public module path call sites import from.
 */
export function evaluateCompositeSlot(project, slot, files, rootOverride = null) {
  const errors = []
  const ts = project.ts
  const expected = slot && slot.expected
  if (!expected || typeof expected.module !== 'string' || !Array.isArray(expected.symbols) || expected.symbols.length === 0) {
    return { id: slot?.id ?? '(invalid)', error: 'composite slot requires expected.module and non-empty expected.symbols', errors: ['invalid composite slot definition'] }
  }
  const expectedModuleRel = normalizeModule(expected.module)
  const expectedModuleAbs = path.join(project.root, expectedModuleRel)
  if (!project.isFile(expectedModuleAbs)) {
    return { id: slot.id, errors: [`expected module does not exist: ${expectedModuleRel}`], expected: { module: expectedModuleRel, symbols: [...expected.symbols] } }
  }
  const expectedInfo = project.getModuleInfo(expectedModuleAbs)
  for (const sym of expected.symbols) {
    const exported = expectedInfo?.exports.get(sym)
    const localDecl = expectedInfo?.topDecls.get(sym)
    // A composite may be module-local (e.g. MarkdownReader used twice inside index.tsx);
    // otherwise it must actually be exported by the expected module.
    if (!localDecl && !exported) {
      const resolved = project.resolveExport(expectedModuleAbs, sym)
      if (!resolved || resolved.kind === 'unresolved') {
        errors.push(`expected symbol ${sym} is not declared/exported by ${expectedModuleRel}`)
      }
    }
  }
  const mode = expected.mode === 'any' ? 'any' : 'all'
  const symbolSet = new Set(expected.symbols)
  const locations = []
  const perSymbol = Object.fromEntries(expected.symbols.map((s) => [s, []]))
  for (const fileAbs of files) {
    const info = project.getModuleInfo(fileAbs)
    if (!info) continue
    const sf = info.sf
    const isExpectedSelf = relOf(project.root, fileAbs) === expectedModuleRel
    const visit = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tagName = node.tagName
        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf))
        const loc = { file: info.rel, line: pos.line + 1, column: pos.character + 1, tag: tagName.getText() }
        if (ts.isIdentifier(tagName)) {
          const local = tagName.text
          const binding = info.importMap.get(local)
          if (binding) {
            if (binding.kind === 'named') {
              const target = project.resolveLocal(fileAbs, binding.source)
              if (target && relOf(project.root, target) === expectedModuleRel && symbolSet.has(binding.importedName)) {
                locations.push({ ...loc, symbol: binding.importedName })
                perSymbol[binding.importedName].push({ file: info.rel, line: pos.line + 1, column: pos.character + 1 })
              }
            }
            // default/namespace handled below for namespace member tags
          } else if (isExpectedSelf && symbolSet.has(local) && info.topDecls.has(local)) {
            // Local helper component used inside the same module (e.g. MarkdownReader in index.tsx).
            locations.push({ ...loc, symbol: local })
            perSymbol[local].push({ file: info.rel, line: pos.line + 1, column: pos.character + 1 })
          }
        } else if (ts.isPropertyAccessExpression(tagName) && ts.isIdentifier(tagName.expression)) {
          const local = tagName.expression.text
          const binding = info.importMap.get(local)
          if (binding && binding.kind === 'namespace') {
            const target = project.resolveLocal(fileAbs, binding.source)
            if (target && relOf(project.root, target) === expectedModuleRel && symbolSet.has(tagName.name.text)) {
              locations.push({ ...loc, symbol: tagName.name.text })
              perSymbol[tagName.name.text].push({ file: info.rel, line: pos.line + 1, column: pos.character + 1 })
            }
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(sf)
  }
  const missing = expected.symbols.filter((sym) => perSymbol[sym].length === 0)
  const used = mode === 'any' ? locations.length > 0 : missing.length === 0
  return {
    id: slot.id,
    capability: slot.capability ?? '',
    expected: { module: expectedModuleRel, symbols: [...expected.symbols], mode },
    used,
    numerator: used ? 1 : 0,
    denominator: 1,
    locations,
    missing: used ? [] : (mode === 'any' ? ['(any expected symbol)'] : missing),
    errors,
  }
}
