/**
 * Build both halves of the No996 Workbench Memory plugin.
 *
 * Host:   src/host.js + existing server/brain + server/memory-engine (TS)
 *         -> lib/host.js (ESM, self-contained except Node built-ins).
 * Client: src/client/index.tsx -> lib/client.js wrapped in the official
 *         `window.__ModuleLoader__.load({ id, factory })` contract, with React
 *         shared from the host module table (never bundled twice).
 *
 * Usage: node scripts/build.mjs [--host-only|--client-only]
 */
import { build } from 'esbuild'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dshInspectorPlugin } from '../../../scripts/lib/dsh-inspector.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const pkgRoot = resolve(here, '..')
const pkg = JSON.parse(readFileSync(resolve(pkgRoot, 'package.json'), 'utf8'))
const only = process.argv.includes('--host-only') ? 'host' : process.argv.includes('--client-only') ? 'client' : 'all'

mkdirSync(resolve(pkgRoot, 'lib'), { recursive: true })

if (only === 'all' || only === 'host') {
  const outfile = resolve(pkgRoot, 'lib/host.js')
  rmSync(outfile, { force: true })
  await build({
    entryPoints: [resolve(pkgRoot, 'src/host.js')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    outfile,
    // Node built-ins (node:sqlite, node:fs, ...) remain external automatically
    // with platform: 'node'. No npm runtime dependency is left external: zod
    // and the existing TS domain services are compiled from THIS repo.
    logLevel: 'info',
  })
  const hostArtifact = readFileSync(outfile, 'utf8')
  if (!hostArtifact.includes('handleBrainRoute') || !hostArtifact.includes('handleMemoryRoute')) {
    throw new Error('lib/host.js is missing the existing brain/memory-engine handlers')
  }
  process.stdout.write('lib/host.js ready\n')
}

if (only === 'all' || only === 'client') {
  const outfile = resolve(pkgRoot, 'lib/client.js')
  rmSync(outfile, { force: true })
  const banner = [
    `window.__ModuleLoader__.load({ id: ${JSON.stringify(pkg.name)}, factory: (require) => {`,
    'var module = { exports: {} }; var exports = module.exports;',
  ].join('\n')
  const footer = 'return module.exports; } });'
  await build({
    entryPoints: [resolve(pkgRoot, 'src/client/index.tsx')],
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    outfile,
    loader: { '.css': 'text' },
    external: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react-dom/client',
      '@deepseek-ai/cordis',
      '@deepseek-ai/dsh-client-ui-slots',
      '@deepseek-ai/dsh-client-ui-primitives',
    ],
    banner: { js: banner },
    footer: { js: footer },
    jsx: 'automatic',
    plugins: [dshInspectorPlugin()],
    sourcemap: false,
    logLevel: 'info',
  })
  const artifact = readFileSync(outfile, 'utf8')
  if (!artifact.startsWith('window.__ModuleLoader__.load')) {
    throw new Error('lib/client.js is missing the __ModuleLoader__ wrapper')
  }
  if (!artifact.includes(`id: ${JSON.stringify(pkg.name)}`)) {
    throw new Error('lib/client.js wrapper id does not match package name')
  }
  process.stdout.write('lib/client.js ready\n')
}
