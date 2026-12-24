/**
 * Control-skin gate: domain CSS must not restyle shared workbench-ui controls.
 *
 * The JSX-source gate (reuse.mjs) proves a panel *imports* the shared
 * controls; this gate proves the panel's CSS does not then override their
 * appearance. Three violation shapes are reported:
 *
 * 1. `control-skin` — a selector targets a shared control class
 *    (.wb-btn, .wb-input, .wb-checkbox, ...) and sets a non-layout property.
 * 2. `domain-class-skin` — a domain class that is hung on an approved,
 *    skinned standard component in TSX (cross-referenced per panel) is
 *    styled with non-layout properties. Pressable is exempt: it is the
 *    skinless primitive whose whole purpose is domain styling.
 * 3. `element-control-reset` — a bare element selector (button/input/
 *    textarea/select) sets non-layout properties, i.e. a page-level reset
 *    that fights the shared layer (the historical .no996-restored reset).
 *
 * Pure layout declarations (display/flex/grid/gap/width/margin/position…)
 * on any of the above are allowed. All panels and uncovered production CSS
 * are currently at zero; new violations fail immediately.
 */
import { readFileSync } from 'node:fs'
import { relOf } from './core.mjs'
import {
  APPROVED_STANDARD_SYMBOLS,
  collectStringLiterals,
  isApprovedPrimitiveModule,
} from './reuse.mjs'

export const LAYOUT_PROPS = new Set([
  'display', 'flex', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'order',
  'align-items', 'align-content', 'align-self', 'justify-content', 'justify-items', 'justify-self',
  'gap', 'row-gap', 'column-gap',
  'width', 'min-width', 'max-width',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'margin-inline', 'margin-block',
  'position', 'top', 'right', 'bottom', 'left', 'inset', 'inset-inline', 'inset-block',
  'overflow', 'overflow-x', 'overflow-y', 'box-sizing',
  'grid', 'grid-template-columns', 'grid-template-rows', 'grid-template-areas',
  'grid-column', 'grid-row', 'grid-area', 'grid-auto-flow', 'grid-auto-columns', 'grid-auto-rows',
])

const CONTROL_CLASS_RE = /\.wb-(?:btn|icon-btn|input|textarea|checkbox|select|seg|dialog|sheet|field|search|menu|switch|chip|banner|empty|skeleton|stat|navrow|help)(?:__|--|\b)/
const ELEMENT_IN_COMPOUND_RE = /^(button|input|textarea|select)(?=$|[\s.#:\[])/

/** Components whose appearance is owned by the shared layer (Pressable excluded on purpose). */
export const SKINNED_STANDARD_SYMBOLS = new Set(
  [...APPROVED_STANDARD_SYMBOLS].filter((name) => name !== 'Pressable'),
)

/**
 * Collect domain class tokens hung on approved skinned standard components
 * in the given TS/TSX files. Dynamic className expressions without string
 * literals are not judged (same boundary as the button-skin budget).
 */
export function collectDomainControlClasses(project, absFiles) {
  const classes = new Set()
  const ts = project.ts
  for (const abs of absFiles) {
    const info = project.getModuleInfo(abs)
    if (!info) continue
    const visit = (node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const symbol = project.resolveTag(abs, node.tagName)
        const name = symbol?.name
        const approved = symbol?.kind === 'local' && symbol.moduleAbs && name
          && isApprovedPrimitiveModule(symbol.module)
          && SKINNED_STANDARD_SYMBOLS.has(name)
        if (approved) {
          const attr = node.attributes?.properties?.find(
            (p) => ts.isJsxAttribute(p) && p.name.getText() === 'className',
          )
          if (attr?.initializer) {
            for (const text of collectStringLiterals(ts, attr.initializer)) {
              for (const token of text.split(/\s+/)) {
                if (token && !token.startsWith('wb-') && /^[_a-zA-Z][\w-]*$/.test(token)) classes.add(token)
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(info.sf)
  }
  return classes
}

function stripCommentsPreservingOffsets(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
}

function lineAt(text, index) {
  let line = 1
  for (let i = 0; i < index; i += 1) if (text[i] === '\n') line += 1
  return line
}

function splitTopLevel(text, separatorRe) {
  const parts = []
  let depthParen = 0
  let depthBracket = 0
  let quote = null
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") { quote = ch; continue }
    if (ch === '(') depthParen += 1
    else if (ch === ')') depthParen = Math.max(0, depthParen - 1)
    else if (ch === '[') depthBracket += 1
    else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1)
    else if (depthParen === 0 && depthBracket === 0 && separatorRe.test(ch)) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts
}

function lastCompound(selectorPart) {
  const compounds = splitTopLevel(selectorPart, /[\s>+~]/).map((s) => s.trim()).filter(Boolean)
  return compounds.length ? compounds[compounds.length - 1] : ''
}

function parseDeclarations(blockText) {
  const props = []
  for (const raw of splitTopLevel(blockText, /;/)) {
    const idx = raw.indexOf(':')
    if (idx <= 0) continue
    const prop = raw.slice(0, idx).trim().toLowerCase()
    if (/^[a-z-]+$/.test(prop)) props.push(prop)
  }
  return props
}

const GROUPING_AT_RULES = new Set(['media', 'supports', 'layer', 'container', 'scope'])

/**
 * Scan one CSS text for control-skin sites.
 * @returns sites: {file,line,column,rule,selector,props}
 */
export function scanCssControlSkin(cssText, relFile, domainClasses = new Set()) {
  const text = stripCommentsPreservingOffsets(String(cssText))
  const sites = []

  const recordRule = (selectorText, selectorIndex, declText) => {
    const props = parseDeclarations(declText)
    if (!props.length) return
    const nonLayout = [...new Set(props.filter((p) => !LAYOUT_PROPS.has(p)))]
    if (!nonLayout.length) return
    for (const rawPart of splitTopLevel(selectorText, /,/)) {
      const part = rawPart.trim()
      if (!part || part.startsWith('@')) continue
      const compound = lastCompound(part)
      let rule = null
      if (CONTROL_CLASS_RE.test(part)) rule = 'control-skin'
      else if (ELEMENT_IN_COMPOUND_RE.test(compound)) rule = 'element-control-reset'
      const classTokens = [...compound.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1])
      if (!rule && classTokens.some((token) => domainClasses.has(token))) rule = 'domain-class-skin'
      if (!rule) continue
      sites.push({
        file: relFile,
        line: lineAt(text, selectorIndex),
        column: 1,
        rule,
        tag: compound.slice(0, 80),
        selector: part.slice(0, 160),
        props: nonLayout,
      })
    }
  }

  const walkBlock = (start, end) => {
    let i = start
    while (i < end) {
      // Scan to the next top-level '{' or ';' (statement), skipping strings.
      let j = i
      let quote = null
      let brace = -1
      let semi = -1
      while (j < end) {
        const ch = text[j]
        if (quote) {
          if (ch === '\\') j += 1
          else if (ch === quote) quote = null
        } else if (ch === '"' || ch === "'") quote = ch
        else if (ch === '{') { brace = j; break }
        else if (ch === ';') { semi = j; break }
        else if (ch === '}') break
        j += 1
      }
      if (semi >= 0) { i = semi + 1; continue }
      if (brace < 0) return
      const selectorRaw = text.slice(i, brace)
      const selectorStart = i + (selectorRaw.length - selectorRaw.trimStart().length)
      const selectorText = selectorRaw.trim()
      // Find matching close brace.
      let depth = 1
      let k = brace + 1
      quote = null
      while (k < end && depth > 0) {
        const ch = text[k]
        if (quote) {
          if (ch === '\\') k += 1
          else if (ch === quote) quote = null
        } else if (ch === '"' || ch === "'") quote = ch
        else if (ch === '{') depth += 1
        else if (ch === '}') depth -= 1
        k += 1
      }
      const blockEnd = depth === 0 ? k - 1 : end
      if (selectorText.startsWith('@')) {
        const atName = /^@([\w-]+)/.exec(selectorText)?.[1]?.toLowerCase() ?? ''
        if (GROUPING_AT_RULES.has(atName)) walkBlock(brace + 1, blockEnd)
        // @keyframes/@font-face/@page and friends carry no control selectors.
      } else if (selectorText) {
        recordRule(selectorText, selectorStart, text.slice(brace + 1, blockEnd))
      }
      i = k
    }
  }

  walkBlock(0, text.length)
  return sites
}

/** Scan CSS files (absolute paths) against a domain-class set. */
export function evaluateControlSkin(project, cssAbsFiles, domainClasses = new Set()) {
  const sites = []
  for (const abs of cssAbsFiles) {
    let cssText
    try { cssText = readFileSync(abs, 'utf8') } catch { continue }
    sites.push(...scanCssControlSkin(cssText, relOf(project.root, abs), domainClasses))
  }
  sites.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line))
  return sites
}

/**
 * Global (uncovered-file) control-skin baseline, recorded per file.
 * Empty: every uncovered production CSS file must have zero skin sites.
 * Never add a count merely to silence an override — remove the skin CSS.
 */
export const GLOBAL_CONTROL_SKIN_BASELINE = {}
