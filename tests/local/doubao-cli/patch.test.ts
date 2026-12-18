import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findDoubaoCliPatch, DOUBAO_CLI_PATCH_RELATIVE } from '../../../server/runtime/doubao-cli.ts'

const PROJECT_ROOT = resolve(fileURLToPath(new URL('../../..', import.meta.url)))
const PLUGIN_DIR = join(PROJECT_ROOT, 'plugins', 'doubao-cli')

test('doubao-cli Cordis patch registers its provider plugin beside the patch file', () => {
  const patchPath = findDoubaoCliPatch()
  assert.ok(patchPath)
  assert.equal(patchPath, join(PROJECT_ROOT, DOUBAO_CLI_PATCH_RELATIVE))
  assert.equal(existsSync(patchPath), true)
  const patch = readFileSync(patchPath, 'utf8')
  assert.match(patch, /id:\s*workbench-doubao-cli/)
  assert.match(patch, /name:\s*\.\/index\.js/)
  assert.match(patch, /permissionMode:\s*ask_always/)

  const manifest = JSON.parse(readFileSync(join(PLUGIN_DIR, 'package.json'), 'utf8')) as {
    name: string
    main: string
  }
  assert.equal(manifest.name, 'no996-workbench-doubao-cli')
  assert.equal(manifest.main, './index.js')
  assert.equal(existsSync(join(PLUGIN_DIR, 'index.js')), true)
})

test('doubao-cli plugin exports the Cordis inject surface and provider id', async () => {
  const plugin = await import('../../../plugins/doubao-cli/index.js')
  assert.equal(plugin.name, 'workbench-doubao-cli')
  assert.deepEqual(plugin.inject, ['llm'])
  assert.equal(plugin.PROVIDER_ID, 'doubao-cli')
  assert.equal(typeof plugin.apply, 'function')
})
