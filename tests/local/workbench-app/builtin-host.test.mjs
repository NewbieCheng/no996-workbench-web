// Uses the real CLI and Host, a synthetic workspace and a throwaway DSH_HOME.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfficialRuntimeFactory } from '../../../server/workbench-app/adapter.ts'
import { TEAM_PRESETS } from '../../../shared/team-presets.ts'

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
const names = ['no996-workbench-memory', 'no996-workbench-knowledge', 'no996-workbench-team-presets']

async function checkComponents(instance) {
  const { origin } = instance.endpoint
  const login = await fetch(instance.issueEntry({ windowId: 'test', epoch: 0 }).url, { redirect: 'manual' })
  const cookie = login.headers.get('set-cookie').split(';')[0]
  async function rpc(method) {
    const rpcId = randomUUID()
    const response = await fetch(`${origin}/api/${method}`, {
      method: 'POST', headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args: {} } }),
    })
    const { result } = await response.json()
    assert.equal(result.ok, true, method)
    return result.value
  }
  const bundles = await rpc('pluginManager/listBundles')
  const plugins = await rpc('pluginManager/listPlugins')
  for (const name of names) {
    const matches = bundles.filter(b => b.name === name)
    assert.equal(matches.length, 1, name)
    const [bundle] = matches
    assert.equal(bundle.installed, true, name)
    assert.equal(bundle.enabled, true, name)
    // One department-skills entry plus one Host entry per generated preset.
    assert.equal(bundle.rows.length, name === names[2] ? 1 + TEAM_PRESETS.length : 1, name)
    for (const row of bundle.rows) {
      const states = plugins.filter(p => p.entryId === row.entryId).map(p => [p.enabled, p.fiberPhase])
      assert.deepEqual(states, [[true, 'active']], row.entryId)
    }
  }
}

test('official Host: bundled memory, knowledge and presets start once on fresh and reused spaces', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-builtin-'))
  try {
    const request = { spaceId: 'isolated', signal: new AbortController().signal }
    for (const dir of ['dshHome', 'workspace', 'workbench', 'state']) {
      request[dir] = join(root, dir)
      await mkdir(request[dir])
    }
    // Older previews can override the managed bundle list or explicitly pass a built-in patch.
    const legacy = { bundlePluginIds: [names[2]], extraPatches: ['plugins/workbench-memory/cordis.patch.yml'] }
    for (const options of [{}, legacy]) {
      const events = []
      const { runtimeFactory } = createOfficialRuntimeFactory({ repoRoot, ...options, onEvent: e => events.push(e) })
      const instance = await runtimeFactory.start(request)
      try {
        assert.equal(events.some(e => e.type === 'plugin-overlay' && names.includes(e.detail)), false)
        assert.equal(events.filter(e => e.type === 'bundle-registered').length, options === legacy ? 0 : 5)
        await checkComponents(instance)
      } finally { await instance.close() }
    }
  } finally { await rm(root, { recursive: true, force: true, maxRetries: 3 }) }
})
