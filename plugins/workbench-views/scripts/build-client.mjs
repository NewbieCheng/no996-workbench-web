/**
 * Build lib/client.js for @no996/workbench-views.
 *
 * - esbuild bundles the retained TSX/CSS sources (27 business preview assets
 *   from operations/content-studios/media-studios + the development preview shell) into the
 *   official `window.__ModuleLoader__.load({ id, factory })` CJS wrapper.
 * - react / react-dom / react/jsx-runtime stay external and resolve through the
 *   host's shared module table (React 19 runtime).
 * - All source CSS is parsed with PostCSS, scoped under [data-no996-views] and
 *   embedded as a string in the bundle; the client injects one <style> element
 *   at plugin apply and removes it on dispose.
 * - Build-time adapters replace only the legacy environment bindings:
 *   Vite `page-registry.ts` -> explicit same-source registry-shim.ts,
 *   `react-router-dom` -> in-memory router-shim.tsx,
 *   official theme bridge is imported directly from the views client,
 *   the public logo URL -> inlined SVG data URL.
 */
import { build } from 'esbuild'
import { dshInspectorPlugin } from '../../../scripts/lib/dsh-inspector.mjs'
import postcss from 'postcss'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pluginRoot = resolve(here, '..')
const repoRoot = resolve(pluginRoot, '..', '..')
const pkg = JSON.parse(readFileSync(resolve(pluginRoot, 'package.json'), 'utf8'))

const CSS_SOURCES = [
  'src/features/super-workbench/super-workbench.css',
  'src/features/super-workbench-pages/operations/operations.css',
  'src/features/super-workbench-pages/content-studios/content-studios.css',
  'src/features/super-workbench-pages/media-studios/media-studios.css',
]

const DARK_PREFIX = ':is(html.dark, body[data-ds-dark-theme]) [data-no996-views]'
const SCOPE = '[data-no996-views]'

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Scope one selector under [data-no996-views] and adapt the dark root prefix. */
function scopeSelector(selector) {
  const trimmed = selector.trim()
  if (trimmed.length === 0) return trimmed
  if (trimmed.startsWith('html.dark')) {
    return `${DARK_PREFIX}${trimmed.slice('html.dark'.length)}`
  }
  if (trimmed.startsWith('html.dark,')) {
    throw new Error(`unsupported dark selector list: ${trimmed}`)
  }
  if (trimmed.startsWith(':root')) {
    return `${SCOPE}${trimmed.slice(':root'.length)}`
  }
  const htmlRoot = /^html(?=[\s>+~.:[#]|$)/.exec(trimmed)
  if (htmlRoot !== null) {
    return `html ${SCOPE}${trimmed.slice(htmlRoot[0].length)}`
  }
  const bodyRoot = /^body(?=[\s>+~.:[#]|$)/.exec(trimmed)
  if (bodyRoot !== null) {
    return `body ${SCOPE}${trimmed.slice(bodyRoot[0].length)}`
  }
  return `${SCOPE} ${trimmed}`
}

function buildScopedCss() {
  const raw = CSS_SOURCES.map((relative) => readFileSync(resolve(repoRoot, relative), 'utf8')).join('\n')
  const root = postcss.parse(raw, { from: 'no996-views-sources.css' })

  const keyframeNames = new Set()
  root.walkAtRules((atRule) => {
    if (/^(-\w+-)?keyframes$/i.test(atRule.name)) {
      const original = atRule.params.trim()
      const renamed = `no996-${original}`
      keyframeNames.add(original)
      atRule.params = renamed
    }
  })
  if (keyframeNames.size > 0) {
    root.walkDecls((decl) => {
      if (decl.prop !== 'animation' && decl.prop !== 'animation-name') return
      let value = decl.value
      for (const original of keyframeNames) {
        value = value.replace(new RegExp(`(^|[^\\w-])${escapeRegExp(original)}(?=$|[^\\w-])`, 'g'), `$1no996-${original}`)
      }
      decl.value = value
    })
  }

  let scopedRules = 0
  root.walkRules((rule) => {
    if (rule.parent !== undefined && rule.parent.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return
    const selectors = rule.selectors
    const mapped = selectors.map(scopeSelector)
    for (const selector of mapped) {
      if (!selector.includes(SCOPE)) {
        throw new Error(`unscoped CSS selector escaped the build guard: ${selector}`)
      }
    }
    rule.selectors = mapped
    scopedRules += 1
  })

  // Guard against any remaining global at-rule that could affect the host.
  root.walkAtRules((atRule) => {
    if (/^(import|font-face|property|page|counter-style)$/i.test(atRule.name)) {
      throw new Error(`unsupported global CSS at-rule in source: @${atRule.name}`)
    }
  })

  const scoped = root.toString()
  const bridge = readFileSync(resolve(pluginRoot, 'src/client/bridge.css'), 'utf8')
  return { css: `${scoped}\n${bridge}\n`, scopedRules, keyframes: [...keyframeNames], bytes: Buffer.byteLength(scoped) + Buffer.byteLength(bridge) }
}

const { css, scopedRules, keyframes, bytes } = buildScopedCss()

const normalizePath = (value) => value.replace(/\\/g, '/')
const sourcePreview = resolve(repoRoot, 'src/features/super-workbench/SuperWorkbenchPreview.tsx')
const logoPath = resolve(repoRoot, 'public/brand/logo-symbol-color.svg')

const adapterPlugin = {
  name: 'no996-workbench-views-adapters',
  setup(api) {
    api.onResolve({ filter: /^virtual:no996-views-css$/ }, () => ({ path: 'virtual:no996-views-css', namespace: 'no996-css' }))
    api.onLoad({ filter: /.*/, namespace: 'no996-css' }, () => ({ contents: `export default ${JSON.stringify(css)}`, loader: 'js' }))

    // Source CSS files (operations.css ...) are embedded by the virtual module
    // above. Shared workbench-ui tokens are injected at runtime by
    // acquireSharedStyle() and must stay out of the PostCSS-scoped CSS_SOURCES,
    // so ui.tsx's CSS text import is embedded raw instead of being scoped or
    // dropped. Every other CSS import stays a no-op module.
    api.onResolve({ filter: /\.css$/ }, (args) => {
      const importer = normalizePath(args.importer)
      if (importer.endsWith('/shared/workbench-ui/client/ui.tsx') && /(^|\/)tokens\.css$/.test(args.path)) {
        return { path: resolve(repoRoot, 'shared/workbench-ui/client/tokens.css'), namespace: 'no996-shared-css' }
      }
      return { path: 'no996-css-noop', namespace: 'no996-css-noop' }
    })
    api.onLoad({ filter: /.*/, namespace: 'no996-shared-css' }, (args) => ({
      contents: readFileSync(args.path, 'utf8'),
      loader: 'text',
    }))
    api.onLoad({ filter: /.*/, namespace: 'no996-css-noop' }, () => ({ contents: 'export default ""', loader: 'js' }))

    api.onResolve({ filter: /^react-router-dom$/ }, () => ({ path: resolve(pluginRoot, 'src/client/router-shim.tsx') }))
    api.onResolve({ filter: /^\.\/page-registry\.ts$/ }, (args) => {
      if (normalizePath(args.importer).endsWith('/src/features/super-workbench/SuperWorkbenchPreview.tsx')) {
        return { path: resolve(pluginRoot, 'src/client/registry-shim.ts') }
      }
      return undefined
    })

    api.onResolve({ filter: /^virtual:no996-logo$/ }, () => ({ path: 'virtual:no996-logo', namespace: 'no996-logo' }))
    api.onLoad({ filter: /.*/, namespace: 'no996-logo' }, () => {
      const svg = readFileSync(logoPath)
      return {
        contents: `export default ${JSON.stringify(`data:image/svg+xml;base64,${svg.toString('base64')}`)}`,
        loader: 'js',
      }
    })

    api.onLoad({ filter: /SuperWorkbenchPreview\.tsx$/ }, (args) => {
      if (normalizePath(args.path) !== normalizePath(sourcePreview)) return undefined
      const original = readFileSync(args.path, 'utf8')
      const logoExpression = '`${import.meta.env.BASE_URL}brand/logo-symbol-color.svg`'
      if (!original.includes(logoExpression)) {
        throw new Error('SuperWorkbenchPreview logo expression changed; update the build-time asset adapter')
      }
      const legacyBadge = '<span className="swb-badge">布局预览</span>'
      if (!original.includes(legacyBadge)) {
        throw new Error('SuperWorkbenchPreview preview badge changed; update the build-time label adapter')
      }
      const adapted = `import __no996LogoUrl from 'virtual:no996-logo'\n`
        + original.replace(logoExpression, '__no996LogoUrl')
          .replace(legacyBadge, '<span className="swb-badge">UI 预览 · 布局</span>')
      return { contents: adapted, loader: 'tsx', resolveDir: dirname(args.path) }
    })
  },
}

const banner = [
  `window.__ModuleLoader__.load({ id: ${JSON.stringify(pkg.name)}, factory: (require) => {`,
  'var module = { exports: {} }; var exports = module.exports;',
].join('\n')
const footer = 'return module.exports; } });'

const outFile = resolve(pluginRoot, 'lib/client.js')
mkdirSync(dirname(outFile), { recursive: true })

const result = await build({
  absWorkingDir: pluginRoot,
  entryPoints: ['src/client/index.tsx'],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  charset: 'utf8',
  outfile: outFile,
  external: [
    'react',
    'react/jsx-runtime',
    'react-dom',
    'react-dom/client',
    '@deepseek-ai/cordis',
    '@deepseek-ai/dsh-client-store',
    '@deepseek-ai/dsh-client-ui-slots',
    '@deepseek-ai/dsh-client-ui-primitives',
    '@deepseek-ai/dsh-client-ui-dockkit',
  ],
  banner: { js: banner },
  footer: { js: footer },
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  sourcemap: false,
  logLevel: 'info',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [adapterPlugin, dshInspectorPlugin()],
})

if (result.errors.length > 0) {
  throw new Error(`esbuild failed with ${result.errors.length} error(s)`)
}

const artifact = readFileSync(outFile, 'utf8')
if (!artifact.startsWith('window.__ModuleLoader__.load')) {
  throw new Error('lib/client.js is missing the __ModuleLoader__ wrapper')
}
if (!artifact.includes(`id: ${JSON.stringify(pkg.name)}`)) {
  throw new Error('lib/client.js does not register the package id')
}
const forbidden = [
  { label: 'Vite import.meta.env', pattern: /import\.meta\.env/ },
  { label: 'import.meta.glob', pattern: /import\.meta\.glob/ },
  { label: 'iframe element', pattern: /<iframe/i },
  { label: 'ReactDOM.createRoot', pattern: /\.createRoot\s*\(/ },
]
for (const check of forbidden) {
  if (check.pattern.test(artifact)) throw new Error(`lib/client.js contains forbidden ${check.label}`)
}
for (const externalName of ['react', 'react-dom', 'react/jsx-runtime']) {
  if (!artifact.includes(`require(${JSON.stringify(externalName)})`) && !artifact.includes(`require("${externalName}")`)) {
    // react/jsx-runtime may be absent when the runtime helper got inlined; react and react-dom must be external.
    if (externalName !== 'react/jsx-runtime') throw new Error(`lib/client.js must require ${externalName} through the host module table`)
  }
}

writeFileSync(outFile, artifact)
process.stdout.write([
  `lib/client.js ready (${(Buffer.byteLength(artifact) / 1024).toFixed(1)} KiB)`,
  `scoped CSS: ${CSS_SOURCES.length} source files, ${scopedRules} rules, ${keyframes.length} keyframe set(s), ${(bytes / 1024).toFixed(1)} KiB embedded`,
  `package: ${pkg.name} ${pkg.version}; engines.dsh ${pkg.engines.dsh}`,
].join('\n') + '\n')
