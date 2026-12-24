/**
 * Memory client split contract (pure Node; no browser, Host, network or model).
 *
 * Guards the entry-delegation boundary after the controlled-view split:
 *  - entry stays composition/registration and delegates to memory modules
 *  - extracted modules stay <= 500 lines and never import the entry back
 *  - all memory TSX stays free of native controls / raw colors
 *  - a fresh in-memory bundle keeps the public data hooks and slot contract
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const clientDir = join(root, 'plugins/workbench-memory/src/client')
const readFile = (rel) => readFileSync(join(clientDir, rel), 'utf8')
const lineCount = (text) => text.replace(/\s+$/, '').split(/\r?\n/).length

const NEW_MODULES = [
  'transport.ts',
  'memory/glyphs.tsx',
  'memory/panel-views.tsx',
  'memory/session-store.ts',
  'memory/activity-views.tsx',
  'memory/input-toggle.tsx',
  'memory/memories-view.tsx',
  'memory/proposals-view.tsx',
  'memory/developer-traces-view.tsx',
  'memory/user-traces-view.tsx',
  'memory/settings-view.tsx',
  'memory/editor-sheet.tsx',
]

function walkTsx(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkTsx(full))
    else if (entry.name.endsWith('.tsx')) out.push(full)
  }
  return out.sort()
}

test('entry delegates to <=500-line modules with one-way imports', () => {
  const index = readFile('index.tsx')
  assert.ok(lineCount(index) <= 1500, `memory index stays <=1500 lines (got ${lineCount(index)})`)
  for (const rel of NEW_MODULES) {
    const source = readFile(rel)
    assert.ok(lineCount(source) <= 500, `${rel} stays <=500 lines (got ${lineCount(source)})`)
    assert.equal(/from\s+['"](?:\.\.?\/)+index(?:\.tsx)?['"]/.test(source), false, `${rel} must not import the entry`)
  }
  for (const imported of [
    './transport', './memory/glyphs', './memory/panel-views', './memory/session-store',
    './memory/activity-views', './memory/input-toggle', './memory/memories-view',
    './memory/proposals-view', './memory/developer-traces-view', './memory/user-traces-view',
    './memory/settings-view', './memory/editor-sheet',
  ]) {
    assert.ok(index.includes(`from '${imported}'`), `index imports ${imported}`)
  }
  // Business entry points remain exported.
  assert.ok(index.includes("export const name = 'no996-workbench-memory-client'"))
  assert.ok(index.includes("export const inject = ['slots', 'layout']"))
  assert.ok(index.includes('export function apply(ctx: any)'))
})

test('all memory client TSX avoids native form controls and raw colors', () => {
  for (const file of walkTsx(clientDir)) {
    const source = readFileSync(file, 'utf8')
    const name = relative(clientDir, file)
    const native = source.match(/<(select|option|input|textarea|button)(?=[\s>/])/g)
    assert.equal(native, null, `${name} uses shared controls/Pressable (found ${native?.join(', ')})`)
    assert.equal(/createElement\(\s*['"](select|option|input|textarea|button)['"]/.test(source), false, `${name} builds no native controls`)
    assert.equal(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/.test(source), false, `${name} uses theme tokens only`)
  }
})

test('fresh bundle keeps memory data hooks and single MyBrain write route', async () => {
  const result = await build({
    entryPoints: [join(clientDir, 'index.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/dsh-client-ui-primitives', '@deepseek-ai/cordis'],
    jsx: 'automatic',
    logLevel: 'silent',
  })
  const decoded = result.outputFiles[0].text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  for (const marker of [
    'data-workbench-memory-panel', 'data-workbench-memory-summary', 'data-workbench-memory-toggle',
    'data-nwm-action="save-document"', 'data-nwm-action="accept"', 'data-nwm-action="reject"',
    'data-nwm-action="restore-source"', 'data-nwm-side-control="aggregate"',
    'data-nwm-auto-setting="retentionDays"', 'data-nwm-stage=step.key', '/brain/document/save',
  ]) {
    const attrs = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
    assert.ok(decoded.includes(marker) || attrs.includes(marker), `fresh bundle carries ${marker}`)
  }
  assert.equal(decoded.includes('我的记忆'), false)
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(decoded), false)
})
