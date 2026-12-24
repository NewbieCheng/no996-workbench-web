/**
 * Build the client half into the one artifact DSH loads.
 *
 * The host serves `lib/client.js` and the browser executes it; the file must
 * call `window.__ModuleLoader__.load({ id, factory })` and obtain shared
 * modules through the injected `require`. esbuild is resolved from the repo
 * root node_modules (no plugin-local install needed).
 */
import { build } from 'esbuild'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { dshInspectorPlugin } from '../../../scripts/lib/dsh-inspector.mjs'

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'))

const banner = [
  `window.__ModuleLoader__.load({ id: ${JSON.stringify(pkg.name)}, factory: (require) => {`,
  'var module = { exports: {} }; var exports = module.exports;',
].join('\n')
const footer = '\nreturn module.exports; } });'

mkdirSync(join(packageRoot, 'lib'), { recursive: true })

await build({
  entryPoints: [join(packageRoot, 'src/client/index.tsx')],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  outfile: join(packageRoot, 'lib/client.js'),
  loader: { '.css': 'text', '.webp': 'dataurl' },
  jsx: 'automatic',
  external: [
    'react',
    'react-dom',
    'react-dom/client',
    'react/jsx-runtime',
    '@deepseek-ai/cordis',
    '@deepseek-ai/dsh-client-store',
    '@deepseek-ai/dsh-client-ui-slots',
    '@deepseek-ai/dsh-client-ui-primitives',
    '@deepseek-ai/dsh-client-ui-dockkit',
  ],
  banner: { js: banner },
  footer: { js: footer },
  plugins: [dshInspectorPlugin()],
  sourcemap: true,
  logLevel: 'info',
})

const artifactPath = join(packageRoot, 'lib/client.js')
const artifact = readFileSync(artifactPath, 'utf8')
if (!artifact.startsWith('window.__ModuleLoader__.load(')) {
  throw new Error('lib/client.js is missing the __ModuleLoader__ wrapper')
}
if (!artifact.includes(`id: ${JSON.stringify(pkg.name)}`)) {
  throw new Error('lib/client.js is missing the package ModuleLoader id')
}
if (!artifact.includes(footer.trim())) {
  throw new Error('lib/client.js is missing the ModuleLoader factory footer')
}
process.stdout.write(`lib/client.js ready (${pkg.name})\n`)
