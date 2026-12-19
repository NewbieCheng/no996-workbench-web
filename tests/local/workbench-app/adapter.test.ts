import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  DEFAULT_WORKBENCH_PLUGINS,
  discoverPluginRows,
  renderPluginOverlay,
  resolveDefaultDataRoot,
} from '../../../server/workbench-app/adapter.ts'

test('discoverPluginRows skips disabled/missing/unbuilt plugins without guessing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-app-adapter-'))
  try {
    const specs = [
      { id: 'brand', dir: 'plugins/brand' },
      { id: 'views', dir: 'plugins/views' },
      { id: 'memory', dir: 'plugins/memory' },
      { id: 'business', dir: 'plugins/business' },
    ]
    await mkdir(join(root, 'plugins', 'brand', 'src'), { recursive: true })
    await writeFile(join(root, 'plugins', 'brand', 'package.json'), JSON.stringify({ name: '@no996/brand', main: 'src/index.js', dsh: { bundle: { patch: './cordis.patch.yml' } } }))
    await writeFile(join(root, 'plugins', 'brand', 'src', 'index.js'), 'export function apply() {}\n')
    await writeFile(join(root, 'plugins', 'brand', 'cordis.patch.yml'), '- insert: []\n')
    await mkdir(join(root, 'plugins', 'views', 'src'), { recursive: true })
    // views 有清单但入口/补丁未构建：应跳过
    await writeFile(join(root, 'plugins', 'views', 'package.json'), JSON.stringify({ name: '@no996/views', main: 'src/index.js' }))
    await mkdir(join(root, 'plugins', 'business'), { recursive: true })
    await writeFile(join(root, 'plugins', 'business', 'package.json'), JSON.stringify({ name: 'business', main: './index.js' }))
    await writeFile(join(root, 'plugins', 'business', 'index.js'), 'export function apply() {}\n')
    await writeFile(join(root, 'plugins', 'business', 'cordis.patch.yml'), '- insert: []\n')

    const found = discoverPluginRows(root, specs, ['memory'])
    assert.deepEqual(found.rows.map((row) => row.id), ['brand', 'business'])
    assert.equal(found.rows[0].hostEntry, resolve(root, 'plugins', 'brand', 'src', 'index.js'))
    assert.equal(found.rows[0].patchPaths.length, 1)
    assert.deepEqual(found.skipped.map((item) => [item.id, item.reason]), [
      ['views', 'not-built-or-missing-entry'],
      ['memory', 'disabled'],
    ])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('renderPluginOverlay emits absolute quoted host entry paths and escapes single quotes', () => {
  const text = renderPluginOverlay([
    { id: 'brand', dir: '/tmp/brand', hostEntry: 'C:/work/it\'s-brand/src/index.js', patchPaths: [], packageName: 'brand' },
    { id: 'memory', dir: '/tmp/memory', hostEntry: 'C:/work/memory/lib/host.js', patchPaths: [], packageName: 'memory' },
  ])
  assert.match(text, /^- insert:\n/m)
  assert.ok(text.includes("C:/work/it''s-brand/src/index.js"))
  assert.ok(text.includes("'C:/work/memory/lib/host.js'"))
  assert.equal(text.includes('\r\n'), false)
})

test('default plugin list names the four workbench plugins in stable order', () => {
  assert.deepEqual(DEFAULT_WORKBENCH_PLUGINS.map((item) => item.id), [
    'no996-workbench-brand',
    'no996-workbench-views',
    'no996-workbench-memory',
    'no996-workbench-business',
  ])
})

test('resolveDefaultDataRoot prefers explicit env and chooses product-owned roots', () => {
  assert.equal(resolveDefaultDataRoot({ WORKBENCH_HOME: 'C:/data/no996-test' }, 'win32'), resolve('C:/data/no996-test'))
  assert.equal(resolveDefaultDataRoot({ LOCALAPPDATA: 'C:/Users/tester/AppData/Local' }, 'win32'), resolve('C:/Users/tester/AppData/Local', 'No996Workbench'))
  assert.equal(resolveDefaultDataRoot({ HOME: '/home/tester' }, 'linux'), resolve('/home/tester', '.no996-workbench'))
})
