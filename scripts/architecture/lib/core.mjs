/**
 * Shared TypeScript-compiler-API helpers for architecture gates.
 * Pure Node: no browser, no network, no model calls.
 */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

export const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']
export const ASSET_EXTENSIONS = ['.json', '.css']
export const RESOLVE_EXTENSIONS = [...CODE_EXTENSIONS, '.d.ts', ...ASSET_EXTENSIONS]

export function toPosix(value) {
  return String(value).split(path.sep).join('/')
}

export function relOf(root, abs) {
  return toPosix(path.relative(root, abs))
}

export function countLines(text) {
  if (!text) return 0
  let lines = 0
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) lines += 1
  if (!text.endsWith('\n')) lines += 1
  return lines
}

export function isCodeFile(file) {
  if (file.endsWith('.d.ts')) return false
  return CODE_EXTENSIONS.includes(path.extname(file))
}

export function scriptKindOf(file) {
  const ext = path.extname(file)
  if (ext === '.tsx') return ts.ScriptKind.TSX
  if (ext === '.jsx') return ts.ScriptKind.JSX
  if (ext === '.js' || ext === '.mjs' || ext === '.cjs') return ts.ScriptKind.JS
  return ts.ScriptKind.TS
}

/** Recursively list files under a file/dir root, skipping generated/ignored folders. */
export function listFiles(root, targetRel, { extensions = CODE_EXTENSIONS, skipDirs = ['node_modules', 'lib', 'dist'] } = {}) {
  const out = []
  const start = path.isAbsolute(targetRel) ? targetRel : path.join(root, targetRel)
  let stat
  try {
    stat = fs.statSync(start)
  } catch {
    return out
  }
  if (stat.isFile()) {
    const ext = path.extname(start)
    if (extensions.includes(ext) && !start.endsWith('.d.ts')) out.push(start)
    return out
  }
  const walk = (dir) => {
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (skipDirs.includes(entry.name)) continue
        walk(path.join(dir, entry.name))
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name)
        if (extensions.includes(ext) && !entry.name.endsWith('.d.ts')) out.push(path.join(dir, entry.name))
      }
    }
  }
  walk(start)
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

export function createProject(root) {
  const rootAbs = path.resolve(root)
  const textCache = new Map()
  const sourceCache = new Map()
  const moduleCache = new Map()
  const exportCache = new Map()
  const statCache = new Map()

  function readText(abs) {
    if (textCache.has(abs)) return textCache.get(abs)
    let text = null
    try {
      text = fs.readFileSync(abs, 'utf8')
    } catch {
      text = null
    }
    textCache.set(abs, text)
    return text
  }

  function statOf(abs) {
    if (statCache.has(abs)) return statCache.get(abs)
    let stat = null
    try {
      stat = fs.statSync(abs)
    } catch {
      stat = null
    }
    statCache.set(abs, stat)
    return stat
  }

  function isFile(abs) {
    const stat = statOf(abs)
    return Boolean(stat && stat.isFile())
  }

  function isDirectory(abs) {
    const stat = statOf(abs)
    return Boolean(stat && stat.isDirectory())
  }

  function resolveLocal(fromAbs, specifier) {
    if (typeof specifier !== 'string' || specifier.length === 0) return null
    let base
    if (specifier.startsWith('@/')) {
      base = path.join(rootAbs, 'src', specifier.slice(2))
    } else if (specifier.startsWith('./') || specifier.startsWith('../') || specifier.startsWith('/')) {
      base = specifier.startsWith('/') ? path.normalize(specifier) : path.resolve(path.dirname(fromAbs), specifier)
    } else {
      return null
    }
    const clean = base.split('?')[0].split('#')[0]
    if (isFile(clean)) return clean
    for (const ext of RESOLVE_EXTENSIONS) {
      if (isFile(clean + ext)) return clean + ext
    }
    // TypeScript ESM convention: importing `./foo.js` can point at `foo.ts`/`foo.tsx`.
    const ext = path.extname(clean)
    if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
      const stem = clean.slice(0, -ext.length)
      for (const alt of ['.ts', '.tsx', '.mts', '.cts']) {
        if (isFile(stem + alt)) return stem + alt
      }
    }
    if (isDirectory(clean)) {
      for (const ext of RESOLVE_EXTENSIONS) {
        const candidate = path.join(clean, `index${ext}`)
        if (isFile(candidate)) return candidate
      }
    }
    return null
  }

  function getSourceFile(abs) {
    if (sourceCache.has(abs)) return sourceCache.get(abs)
    const text = readText(abs)
    if (text === null) {
      sourceCache.set(abs, null)
      return null
    }
    const sf = ts.createSourceFile(abs, text, ts.ScriptTarget.Latest, true, scriptKindOf(abs))
    sf.__text = text
    sourceCache.set(abs, sf)
    return sf
  }

  function hasModifier(node, kind) {
    const mods = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined
    return Boolean(mods && mods.some((mod) => mod.kind === kind))
  }

  function propName(name) {
    if (!name) return null
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) || ts.isPrivateIdentifier(name)) {
      return name.text
    }
    return null
  }

  function collectBindingNames(nameNode, out) {
    if (ts.isIdentifier(nameNode)) {
      out.push(nameNode)
    } else if (ts.isObjectBindingPattern(nameNode) || ts.isArrayBindingPattern(nameNode)) {
      for (const el of nameNode.elements) {
        if (ts.isBindingElement(el)) collectBindingNames(el.name, out)
      }
    }
  }

  function stringValue(expr) {
    if (!expr) return null
    if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return expr.text
    if (ts.isParenthesizedExpression(expr)) return stringValue(expr.expression)
    if (ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr) || ts.isTypeAssertionExpression(expr)) {
      return stringValue(expr.expression)
    }
    return null
  }

  function getModuleInfo(abs) {
    if (moduleCache.has(abs)) return moduleCache.get(abs)
    const sf = getSourceFile(abs)
    if (!sf) {
      moduleCache.set(abs, null)
      return null
    }
    const imports = []
    const importMap = new Map()
    const topDecls = new Map()
    const exports = new Map()
    const starExports = []
    let hasDefaultExport = false

    for (const stmt of sf.statements) {
      if (ts.isImportDeclaration(stmt) && stmt.moduleSpecifier && ts.isStringLiteralLike(stmt.moduleSpecifier)) {
        const source = stmt.moduleSpecifier.text
        const clause = stmt.importClause
        if (!clause) continue
        const clauseTypeOnly = Boolean(clause.isTypeOnly)
        if (clause.name) {
          const binding = { kind: 'default', source, importedName: 'default', local: clause.name.text, typeOnly: clauseTypeOnly, line: sf.getLineAndCharacterOfPosition(stmt.getStart(sf)).line + 1 }
          imports.push(binding)
          importMap.set(clause.name.text, binding)
        }
        const nb = clause.namedBindings
        if (nb && ts.isNamespaceImport(nb)) {
          const binding = { kind: 'namespace', source, importedName: '*', local: nb.name.text, typeOnly: clauseTypeOnly, line: sf.getLineAndCharacterOfPosition(stmt.getStart(sf)).line + 1 }
          imports.push(binding)
          importMap.set(nb.name.text, binding)
        } else if (nb && ts.isNamedImports(nb)) {
          for (const el of nb.elements) {
            const importedName = (el.propertyName ?? el.name).text
            const local = el.name.text
            const binding = { kind: 'named', source, importedName, local, typeOnly: clauseTypeOnly || Boolean(el.isTypeOnly), line: sf.getLineAndCharacterOfPosition(el.getStart(sf)).line + 1 }
            imports.push(binding)
            importMap.set(local, binding)
          }
        }
      } else if (ts.isExportDeclaration(stmt)) {
        const source = stmt.moduleSpecifier && ts.isStringLiteralLike(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : null
        const declTypeOnly = Boolean(stmt.isTypeOnly)
        if (stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
          for (const el of stmt.exportClause.elements) {
            const exportedName = el.name.text
            const importedName = (el.propertyName ?? el.name).text
            const typeOnly = declTypeOnly || Boolean(el.isTypeOnly)
            if (source) exports.set(exportedName, { kind: 'reexport', source, importedName, typeOnly })
            else exports.set(exportedName, { kind: 'local', localName: importedName, typeOnly })
          }
        } else if (stmt.exportClause && ts.isNamespaceExport(stmt.exportClause)) {
          const exportedName = stmt.exportClause.name.text
          if (source) exports.set(exportedName, { kind: 'namespace-reexport', source, typeOnly: declTypeOnly })
        } else if (!stmt.exportClause && source) {
          starExports.push({ source, typeOnly: declTypeOnly })
        }
      } else if (ts.isExportAssignment(stmt)) {
        hasDefaultExport = true
        const expr = stmt.expression
        exports.set('default', { kind: 'default-expr', expr: ts.isIdentifier(expr) ? expr.text : null, typeOnly: false })
      } else if (ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt) || ts.isEnumDeclaration(stmt)) {
        if (stmt.name) {
          const name = stmt.name.text
          const isDefault = hasModifier(stmt, ts.SyntaxKind.DefaultKeyword)
          topDecls.set(name, { kind: ts.isFunctionDeclaration(stmt) ? 'function' : ts.isClassDeclaration(stmt) ? 'class' : 'enum', node: stmt })
          if (hasModifier(stmt, ts.SyntaxKind.ExportKeyword)) {
            exports.set(name, { kind: 'local', localName: name, typeOnly: false })
            if (isDefault) exports.set('default', { kind: 'local', localName: name, typeOnly: false })
          }
        }
      } else if (ts.isVariableStatement(stmt)) {
        const exported = hasModifier(stmt, ts.SyntaxKind.ExportKeyword)
        for (const decl of stmt.declarationList.declarations) {
          if (ts.isIdentifier(decl.name)) {
            topDecls.set(decl.name.text, { kind: 'var', node: decl, initializer: decl.initializer ?? null })
            if (exported) exports.set(decl.name.text, { kind: 'local', localName: decl.name.text, typeOnly: false })
          } else {
            const names = []
            collectBindingNames(decl.name, names)
            for (const id of names) topDecls.set(id.text, { kind: 'destructured', node: decl, initializer: null })
          }
        }
      } else if (ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt)) {
        if (stmt.name && hasModifier(stmt, ts.SyntaxKind.ExportKeyword)) {
          exports.set(stmt.name.text, { kind: 'local', localName: stmt.name.text, typeOnly: true })
        }
      } else if (ts.isModuleDeclaration(stmt)) {
        const name = stmt.name && ts.isIdentifier(stmt.name) ? stmt.name.text : null
        if (name) topDecls.set(name, { kind: 'namespace', node: stmt })
      }
    }
    const info = {
      abs,
      rel: relOf(rootAbs, abs),
      sf,
      text: readText(abs) ?? '',
      imports,
      importMap,
      topDecls,
      exports,
      starExports,
      hasDefaultExport,
    }
    moduleCache.set(abs, info)
    return info
  }

  function resolveExport(abs, exportName, seen = new Set()) {
    const cacheKey = `${abs}#${exportName}`
    if (seen.size === 0 && exportCache.has(cacheKey)) return exportCache.get(cacheKey)
    if (seen.has(cacheKey)) return { kind: 'unresolved', moduleAbs: abs, module: relOf(rootAbs, abs), name: exportName, reason: 'cycle' }
    seen.add(cacheKey)
    const info = getModuleInfo(abs)
    if (!info) return { kind: 'unresolved', moduleAbs: abs, module: relOf(rootAbs, abs), name: exportName, reason: 'missing-file' }
    let result = null
    const exp = info.exports.get(exportName)
    if (exp) {
      if (exp.kind === 'local') {
        if (exp.localName === 'default' || exp.typeOnly) {
          result = { kind: exp.typeOnly ? 'type' : 'local', moduleAbs: abs, module: relOf(rootAbs, abs), name: exportName }
        } else {
          result = { kind: 'local', moduleAbs: abs, module: relOf(rootAbs, abs), name: exportName }
        }
      } else if (exp.kind === 'default-expr') {
        result = { kind: 'local', moduleAbs: abs, module: relOf(rootAbs, abs), name: 'default' }
      } else if (exp.kind === 'reexport') {
        const target = resolveLocal(abs, exp.source)
        if (!target) {
          result = { kind: 'external', module: exp.source, name: exp.importedName }
        } else {
          result = resolveExport(target, exp.importedName, seen)
        }
      } else if (exp.kind === 'namespace-reexport') {
        const target = resolveLocal(abs, exp.source)
        result = target ? { kind: 'namespace', moduleAbs: target, module: relOf(rootAbs, target), name: exportName } : { kind: 'external', module: exp.source, name: exportName }
      }
    }
    if (!result && exportName !== 'default') {
      for (const star of info.starExports) {
        if (star.typeOnly) continue
        const target = resolveLocal(abs, star.source)
        if (!target) continue
        const candidate = resolveExport(target, exportName, seen)
        if (candidate && candidate.kind !== 'unresolved') {
          result = candidate
          break
        }
      }
    }
    if (!result) result = { kind: 'unresolved', moduleAbs: abs, module: relOf(rootAbs, abs), name: exportName }
    if (seen.size === 1) exportCache.set(cacheKey, result)
    return result
  }

  function resolveIdentifier(abs, name, seen = new Set()) {
    const guard = `${abs}#id:${name}`
    if (seen.has(guard)) return { kind: 'unknown', moduleAbs: abs, module: relOf(rootAbs, abs), name }
    seen.add(guard)
    const info = getModuleInfo(abs)
    if (!info) return { kind: 'unknown', moduleAbs: abs, module: relOf(rootAbs, abs), name }
    const binding = info.importMap.get(name)
    if (binding) {
      if (binding.kind === 'namespace') {
        const target = resolveLocal(abs, binding.source)
        return target ? { kind: 'namespace', moduleAbs: target, module: relOf(rootAbs, target), name: '*' } : { kind: 'external', module: binding.source, name: '*' }
      }
      const target = resolveLocal(abs, binding.source)
      if (!target) {
        return { kind: 'external', module: binding.source, name: binding.importedName, line: binding.line, typeOnly: binding.typeOnly }
      }
      const resolved = resolveExport(target, binding.importedName, new Set())
      return { ...resolved, typeOnly: Boolean(resolved.typeOnly || binding.typeOnly) }
    }
    const decl = info.topDecls.get(name)
    if (!decl) return { kind: 'unknown', moduleAbs: abs, module: relOf(rootAbs, abs), name }
    if (decl.kind === 'var' && decl.initializer) {
      let init = decl.initializer
      while (init && (ts.isAsExpression(init) || ts.isSatisfiesExpression(init) || ts.isParenthesizedExpression(init))) init = init.expression
      if (init && ts.isIdentifier(init)) {
        return resolveIdentifier(abs, init.text, seen)
      }
      if (init && ts.isPropertyAccessExpression(init) && ts.isIdentifier(init.expression)) {
        const ns = resolveIdentifier(abs, init.expression.text, seen)
        if (ns.kind === 'namespace' && ns.moduleAbs) {
          const resolved = resolveExport(ns.moduleAbs, init.name.text, new Set())
          return resolved
        }
      }
      return { kind: 'local', moduleAbs: abs, module: relOf(rootAbs, abs), name }
    }
    return { kind: 'local', moduleAbs: abs, module: relOf(rootAbs, abs), name }
  }

  function resolveTag(abs, tagNameNode) {
    if (ts.isIdentifier(tagNameNode)) {
      return resolveIdentifier(abs, tagNameNode.text)
    }
    if (ts.isPropertyAccessExpression(tagNameNode) && ts.isIdentifier(tagNameNode.expression)) {
      const base = resolveIdentifier(abs, tagNameNode.expression.text)
      const member = tagNameNode.name.text
      if (base.kind === 'namespace' && base.moduleAbs) {
        return { ...resolveExport(base.moduleAbs, member, new Set()) }
      }
      return { kind: 'external', module: base.module || tagNameNode.expression.text, name: member }
    }
    if (ts.isPropertyAccessExpression(tagNameNode)) {
      return { kind: 'external', module: tagNameNode.getText().split('.')[0], name: tagNameNode.name.text }
    }
    return null
  }

  return {
    root: rootAbs,
    readText,
    isFile,
    getSourceFile,
    getModuleInfo,
    resolveLocal,
    resolveExport,
    resolveIdentifier,
    resolveTag,
    stringValue,
    propName,
    ts,
  }
}
