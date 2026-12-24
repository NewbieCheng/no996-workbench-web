import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeamInitializer } from '../../../plugins/workbench-business/src/initialize-team.js'

test('legacy quick/parallel/delivery route is a thin adapter over sharing batch preview/confirm templates', async () => {
  const calls = []
  const batch = async (action) => {
    calls.push(action)
    if (action.path.endsWith('/preview')) {
      return {
        status: 200,
        body: { ok: true, data: { valid: true, planDigest: 'a'.repeat(64), issues: [], rows: [] } },
      }
    }
    if (action.path.endsWith('/confirm')) {
      const rows = action.body.rows.map((row, index) => ({
        rowId: row.rowId, actionId: row.actionId, memberId: `child-${index + 1}`, taskId: `task-${index + 1}`,
      }))
      return { status: 200, body: { ok: true, data: { status: 'accepted', rows, clientMutationId: action.body.clientMutationId } } }
    }
    throw Error(`unexpected ${action.path}`)
  }
  const initializer = createTeamInitializer(batch)
  const signal = new AbortController().signal
  const result = await initializer({ method: 'POST', body: { sessionId: 'lead-1', architecture: 'quick', quickKind: 'text', instruction: '合成需求' } }, signal)
  assert.equal(result.status, 200)
  assert.deepEqual(result.body.data, { sessionId: 'lead-1', members: [{ name: 'creator', id: 'child-1' }], taskIds: ['task-1'] })
  assert.deepEqual(calls.map((call) => call.path), [
    '/local/v1/stage3/batch/preview', '/local/v1/stage3/batch/confirm',
  ])
  assert.deepEqual(calls[0].body.rows.map((row) => [row.rowId, row.actionId]), [['creator', 'copy:generate']])
  assert.equal(calls[1].body.leadSessionId, 'lead-1')
  assert.match(calls[1].body.clientMutationId, /^legacy-/)
  assert.equal(calls[1].body.planDigest, 'a'.repeat(64))

  calls.length = 0
  const delivery = await initializer({ method: 'POST', body: { sessionId: 'lead-2', architecture: 'delivery', instruction: '合成完整需求' } }, signal)
  assert.equal(delivery.status, 200)
  assert.deepEqual(calls[0].body.rows.map((row) => row.rowId), ['planner', 'text', 'image', 'review'])
  assert.deepEqual(calls[0].body.rows.find((row) => row.rowId === 'review').dependsOn, ['text', 'image'])
  assert.deepEqual(delivery.body.data.members.map((member) => member.name), ['planner', 'text', 'image', 'review'])

  calls.length = 0
  const image = await initializer({ method: 'POST', body: { sessionId: 'lead-3', architecture: 'quick', quickKind: 'image', instruction: '合成图片需求' } }, signal)
  assert.equal(image.status, 409)
  assert.match(image.body.error.message, /图片创作需要授权生图工具/)
  assert.equal(calls.length, 0)
  const bad = await initializer({ method: 'POST', body: { sessionId: 'lead-3', architecture: 'quick', instruction: 'x', preset: 'no996-image' } }, signal)
  assert.equal(bad.status, 400)
})
