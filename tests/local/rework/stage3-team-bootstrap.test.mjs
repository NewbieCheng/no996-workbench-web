import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareTeamLead } from '../../../plugins/workbench-brand/src/client/stage3/home/teamBootstrap.ts'
import { teamRootKey } from '../../../plugins/workbench-brand/src/client/stage3/api.ts'

const pin = teamRootKey('synthetic')
const lead = 'no996-team-lead'

function harness(t, initial = '') {
  const data = new Map(initial ? [[pin, initial]] : [])
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  } })
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else delete globalThis.localStorage
  })
  const state = { data, calls: [], enabled: new Set(), created: 0, enableFailure: '', readFailure: '' }
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { method, rpcId, payload: { args } } = JSON.parse(init.body)
    assert.equal(url, `/api/${method}`)
    const id = args.request?.sessionId ?? args.agentId
    state.calls.push([method, id])
    const reply = (value, code) => Response.json({ type: 'server-response', rpcId,
      result: code ? { ok: false, error: { code, message: code } } : { ok: true, value } })
    if (method === 'session/create') {
      assert.deepEqual(args.request, { agentPreset: lead })
      return reply({ sessionId: `lead-${++state.created}`, agentPreset: lead })
    }
    if (method === 'agentTeams/setEnabled') {
      assert.equal(args.enabled, true)
      assert.ok([...data.values()].includes(id), 'pin before enabling')
      if (state.enableFailure !== 'denied') state.enabled.add(id)
      return reply(null, state.enableFailure)
    }
    assert.equal(method, 'session/projections')
    if (state.readFailure) return reply(null, state.readFailure)
    if (id === 'gone') return reply(null, 'SESSION_NOT_FOUND')
    if (id === 'ordinary-no-team') return reply({ values: { agentPreset: 'default' } })
    return reply({ values: { agentPreset: id === 'ordinary' ? 'default' : lead,
      agentTeam: { enabled: state.enabled.has(id), tasks: [] }, subagentCatalog: [] } })
  })
  return state
}

test('concurrent mounts share one confirmed lead; other spaces have independent pins', async t => {
  const state = harness(t)
  const results = await Promise.all(Array.from({ length: 8 }, () => prepareTeamLead(pin)))
  assert.ok(results.every(item => item.rootId === 'lead-1' && item.projection.enabled))
  assert.deepEqual(state.calls, [['session/create', undefined], ['agentTeams/setEnabled', 'lead-1'], ['session/projections', 'lead-1']])
  assert.equal((await prepareTeamLead(teamRootKey('other'))).rootId, 'lead-2')
  assert.equal(state.data.get(pin), 'lead-1')
})

for (const id of ['ordinary', 'ordinary-no-team', 'gone']) {
  test(`replace legacy pin ${id} without mutating original session`, async t => {
    const state = harness(t, id)
    state.enabled.add(id)
    assert.equal((await prepareTeamLead(pin)).rootId, 'lead-1')
    assert.deepEqual(state.calls.filter(([, target]) => target === id), [['session/projections', id]])
    assert.equal(state.data.get(pin), 'lead-1')
  })
}

test('old lead is enabled once; a later explicit disable is respected across visits', async t => {
  const state = harness(t, 'previous')
  assert.ok((await prepareTeamLead(pin)).projection.enabled)
  state.enabled.clear()
  assert.equal((await prepareTeamLead(pin)).projection.enabled, false)
  assert.equal((await prepareTeamLead(pin, 'previous')).projection.enabled, false)
  assert.equal(state.created, 0)
  assert.equal(state.calls.filter(([m]) => m === 'agentTeams/setEnabled').length, 1)
})

test('failed enable retains the receipt; retry reads the same lead and verifies ambiguous success', async t => {
  const state = harness(t)
  state.enableFailure = 'denied'
  await assert.rejects(prepareTeamLead(pin), /denied/)
  assert.equal(state.data.get(pin), 'lead-1')
  state.enableFailure = 'save_unconfirmed'
  const result = await prepareTeamLead(pin)
  assert.equal(result.unconfirmed, true)
  assert.equal(result.projection.enabled, true)
  assert.equal(state.created, 1)
})

test('permission failure and explicit ordinary selection never change the lead', async t => {
  const state = harness(t, 'previous')
  state.readFailure = 'FORBIDDEN'
  await assert.rejects(prepareTeamLead(pin), /FORBIDDEN/)
  state.readFailure = ''
  await assert.rejects(prepareTeamLead(pin, 'ordinary'), { code: 'NON_LEAD_SESSION' })
  assert.equal(state.data.get(pin), 'previous')
  assert.equal(state.created, 0)
  assert.equal((await prepareTeamLead(pin, '')).rootId, 'lead-1')
})
