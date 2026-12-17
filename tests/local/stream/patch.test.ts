import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const PLUGIN_DIR = join(PROJECT_ROOT, 'plugins', 'assistant-stream')
const PATCH_PATH = join(PLUGIN_DIR, 'cordis.patch.yml')

test('plugin package, patch, and read-only source stay inside the project boundary', () => {
  const manifest = JSON.parse(readFileSync(join(PLUGIN_DIR, 'package.json'), 'utf8')) as Record<string, any>
  assert.equal(manifest.name, 'no996-workbench-assistant-stream')
  assert.equal(manifest.private, true)
  assert.equal(manifest.type, 'module')
  assert.equal(manifest.main, './index.js')
  assert.equal(manifest.dependencies, undefined)

  const patch = readFileSync(PATCH_PATH, 'utf8')
  assert.match(patch, /id:\s*workbench-assistant-stream/)
  assert.match(patch, /name:\s*\.\/index\.js/)
  assert.equal((patch.match(/^\s*-\s+insert:/gm) ?? []).length, 1)

  const source = readFileSync(join(PLUGIN_DIR, 'index.js'), 'utf8')
  assert.match(source, /from 'node:net'/)
  assert.equal(source.includes('@deepseek-ai'), false)
  assert.equal(source.includes('console.'), false)
  assert.equal(source.includes('process.stdout'), false)
  assert.equal(source.includes('fetch('), false)
  assert.equal(source.includes("chunk.type !== 'text-delta'"), true)
  assert.equal(source.includes('reasoning-delta'), false)
  assert.equal(source.includes('tool-call-delta'), false)
})

test('the official DSH loader accepts the local patch for the sdk profile without installing it', () => {
  const dshBin = join(PROJECT_ROOT, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
  assert.equal(existsSync(dshBin), true)
  const home = mkdtempSync(join(tmpdir(), 'no996-stream-patch-'))
  try {
    const result = spawnSync(
      process.execPath,
      [dshBin, '--profile', 'sdk', '--patch', PATCH_PATH, '--dump-config'],
      {
        encoding: 'utf8',
        env: { ...process.env, DSH_HOME: home },
        timeout: 30_000,
        maxBuffer: 16 * 1024 * 1024,
        windowsHide: true,
      },
    )
    assert.equal(result.error, undefined)
    assert.equal(result.status, 0, String(result.stderr).slice(0, 500))
    assert.match(String(result.stdout), /id: workbench-assistant-stream/)
    assert.match(String(result.stdout), /plugins\/assistant-stream\/index\.js/)
    assert.match(String(result.stdout), /name: file:\/\//)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
