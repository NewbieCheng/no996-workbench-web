/**
 * Development source-location instrumentation for the Workbench's own DSH
 * client plugins.
 *
 * esbuild's automatic JSX transform does not expose TSX line information on
 * DOM elements. This plugin injects the public `data-insp-path` attribute on
 * intrinsic JSX tags at build time so ElementTrace can read a truthful
 * `file:line:column:tag` position after the bundle is served on any port.
 * Source text is otherwise preserved byte-for-byte; only attributes are added.
 */
import { readFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const INSPECTOR_ATTR = 'data-insp-path'
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const INTRINSIC_TAG = /^[a-z][a-zA-Z0-9-]*$/u

function normalizeSlashes(value) {
  return value.split(sep).join('/')
}

function escapeAttribute(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
}

/**
 * Insert `data-insp-path` before the closing delimiter of every intrinsic JSX
 * opening tag. Nested tags and existing attributes are left intact.
 * @param {string} sourceText - TSX/JSX source.
 * @param {string} filePath - absolute path used for parsing positions.
 * @param {string} displayPath - path embedded in the attribute.
 * @returns {string} instrumented source (or the input when nothing matched).
 */
export function annotateTsx(sourceText, filePath, displayPath) {
  const kind = filePath.toLowerCase().endsWith('.jsx') ? ts.ScriptKind.JSX : ts.ScriptKind.TSX
  const sf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, kind)
  if (Array.isArray(sf.parseDiagnostics) && sf.parseDiagnostics.length > 0) return sourceText
  const inserts = []

  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName
      if (ts.isIdentifier(tag) && INTRINSIC_TAG.test(tag.text)) {
        const hasAttribute = node.attributes.properties.some(property =>
          ts.isJsxAttribute(property) && property.name.getText(sf) === INSPECTOR_ATTR)
        if (!hasAttribute) {
          const start = node.getStart(sf)
          const end = node.getEnd()
          const closingOffset = ts.isJsxSelfClosingElement(node) ? 2 : 1
          const at = sf.getLineAndCharacterOfPosition(start)
          const value = `${displayPath}:${at.line + 1}:${at.character + 1}:${tag.text}`
          inserts.push({ position: end - closingOffset, text: ` ${INSPECTOR_ATTR}="${escapeAttribute(value)}"` })
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)

  let output = sourceText
  for (const insert of inserts.sort((left, right) => right.position - left.position)) {
    output = output.slice(0, insert.position) + insert.text + output.slice(insert.position)
  }
  return output
}

/**
 * Build the esbuild plugin.
 * @param {{ root?: string, enabled?: boolean, pathMode?: 'absolute' | 'relative' }} [options]
 * @returns {import('esbuild').Plugin}
 */
export function dshInspectorPlugin(options = {}) {
  const enabled = options.enabled ?? (process.env.WORKBENCH_INSPECTOR !== '0' && process.env.NODE_ENV !== 'production')
  const root = resolve(options.root ?? REPO_ROOT)
  const pathMode = options.pathMode ?? (process.env.WORKBENCH_INSPECTOR_PATHS === 'relative' ? 'relative' : 'absolute')
  return {
    name: 'dsh-element-trace-inspector',
    setup(build) {
      if (!enabled) return
      // esbuild filters are Go RE2 expressions: no `u` flag or `(?:)` groups.
      build.onLoad({ filter: /\.(tsx|jsx)$/ }, async (args) => {
        const filePath = resolve(args.path)
        if (/(?:^|[\\/])node_modules(?:[\\/]|$)/u.test(filePath)) return undefined
        const sourceText = await readFile(filePath, 'utf8')
        if (!sourceText.includes('<')) return undefined
        const displayPath = pathMode === 'relative'
          ? normalizeSlashes(relative(root, filePath))
          : normalizeSlashes(filePath)
        const contents = annotateTsx(sourceText, filePath, displayPath)
        if (contents === sourceText) return undefined
        return {
          contents,
          loader: filePath.toLowerCase().endsWith('.jsx') ? 'jsx' : 'tsx',
          resolveDir: dirname(filePath),
        }
      })
    },
  }
}
