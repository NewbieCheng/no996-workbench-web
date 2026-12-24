/** Build @no996/workbench-sidebar client bundle into lib/client.js. */
import { build } from 'esbuild'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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
  loader: { '.css': 'text' },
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
  ],
  banner: { js: banner },
  footer: { js: footer },
  plugins: [dshInspectorPlugin()],
  sourcemap: true,
  logLevel: 'info',
})

process.stdout.write(`lib/client.js ready (${pkg.name})\n`)
