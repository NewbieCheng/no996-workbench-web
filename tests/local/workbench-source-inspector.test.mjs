/** Build-time ElementTrace coordinates for Workbench's own client plugins. */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { build } from 'esbuild'
import { annotateTsx, dshInspectorPlugin } from '../../scripts/lib/dsh-inspector.mjs'

const SAMPLE = [
  'export function Demo() {',
  '  return (',
  '    <div className="root">',
  '      <span title="a > b">Hello</span>',
  '      <Panel icon={<svg />} />',
  '    </div>',
  '  )',
  '}',
  '',
].join('\n')

test('annotateTsx injects real 1-based line and column positions only on intrinsic tags', () => {
  const file = 'F:/workbench/plugins/workbench-brand/src/client/Demo.tsx'
  const output = annotateTsx(SAMPLE, file, file)
  assert.ok(output.includes(`<div className="root" data-insp-path="${file}:3:5:div">`))
  assert.ok(output.includes(`<span title="a > b" data-insp-path="${file}:4:7:span">`))
  assert.ok(output.includes(`data-insp-path="${file}:5:20:svg"`))
  assert.ok(output.includes('<Panel icon={<svg'), 'custom components remain untagged')
  assert.equal(output.replace(/ data-insp-path="[^"]*"/g, ''), SAMPLE, 'only the attribute was inserted')
})

test('existing inspector attributes are never duplicated', () => {
  const file = 'F:/workbench/Demo.tsx'
  const once = annotateTsx(SAMPLE, file, file)
  assert.equal(annotateTsx(once, file, file), once)
})

test('esbuild plugin leaves the ModuleLoader-compatible output and embeds the source location', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'workbench-inspector-'))
  try {
    const entry = join(dir, 'Demo.tsx')
    writeFileSync(entry, SAMPLE, 'utf8')
    const result = await build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'browser',
      jsx: 'automatic',
      external: ['react/jsx-runtime'],
      plugins: [dshInspectorPlugin({ enabled: true, pathMode: 'absolute' })],
      logLevel: 'silent',
    })
    const output = result.outputFiles[0].text
    const normalized = entry.replaceAll('\\', '/')
    assert.ok(output.includes('data-insp-path'))
    assert.ok(output.includes(`${normalized}:3:5:div`))
    assert.ok(readFileSync(entry, 'utf8') === SAMPLE, 'the source file on disk is untouched')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
