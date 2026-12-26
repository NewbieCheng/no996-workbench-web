// Exercise the public dispatch client, replacing only its HTTP transport.
import test from 'node:test'
import assert from 'node:assert/strict'
import { dispatchTeamBatch } from '../../../plugins/workbench-brand/src/client/stage3/api.ts'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'

const preview = '/local/v1/stage3/batch/preview'
const confirm = '/local/v1/stage3/batch/confirm'
const digest = 'a'.repeat(64)
const instruction = '合成需求：整理新品资料。'

function mockBatch(t, { plan = {}, receipt = {}, changeRows = rows => rows } = {}) {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(options.method, 'POST')
    assert.equal(options.credentials, 'same-origin')
    const body = JSON.parse(options.body)
    calls.push({ path, body })
    if (path === preview) return Response.json({ ok: true, data: {
      valid: true, planDigest: digest, issues: [], rows: body.rows, ...plan,
    } })
    assert.equal(path, confirm)
    const rows = body.rows.map(({ rowId, actionId }, index) => ({
      rowId, actionId, memberId: `child-${index + 1}`, taskId: `task-${index + 1}`,
    }))
    return Response.json({ ok: true, data: {
      status: 'accepted', rootSessionId: body.leadSessionId, clientMutationId: body.clientMutationId,
      planDigest: body.planDigest, rows: changeRows(rows), ...receipt,
    } })
  })
  return calls
}

for (const [template, actions] of [
  ['quick', [['creator', 'copy:generate', []]]],
  ['parallel', [['text', 'copy:generate', []], ['image', 'product-images:plan', []]]],
  ['delivery', [
    ['planner', 'xiaohongshu:angles', []], ['text', 'copy:generate', ['planner']],
    ['image', 'product-images:plan', ['planner']], ['review', 'copy:review', ['text', 'image']],
  ]],
]) {
  test(`${template}: dispatch previews and confirms the same Skill rows on the selected lead`, async t => {
    const calls = mockBatch(t, { changeRows: rows => rows.reverse() })
    const result = await dispatchTeamBatch('lead-1', template, instruction)
    assert.deepEqual(calls.map(call => call.path), [preview, confirm])
    const rows = buildStudioBatchTemplate(template, {
      topic: instruction, draftText: instruction, criteria: '核对表达是否清楚、是否夸大事实；只给出审核意见，不改写原文。',
    })
    assert.deepEqual(rows.map(row => [row.rowId, row.actionId, row.dependsOn ?? []]), actions)
    assert.deepEqual(calls[0].body, { leadSessionId: 'lead-1', rows })
    const { clientMutationId } = calls[1].body
    assert.match(clientMutationId, /^batch-[a-f0-9-]{36}$/)
    assert.deepEqual(calls[1].body, { ...calls[0].body, clientMutationId, planDigest: digest })
    assert.deepEqual(result, { sessionId: 'lead-1', taskIds: rows.map((_, i) => `task-${i + 1}`) })
  })
}

test('dispatch never confirms an invalid preview or a missing digest', async t => {
  const plan = { valid: false, issues: [{ message: '模型未选择' }] }
  const calls = mockBatch(t, { plan })
  await assert.rejects(dispatchTeamBatch('lead-1', 'quick', instruction), /模型未选择/)
  Object.assign(plan, { valid: true, planDigest: '', issues: [] })
  await assert.rejects(dispatchTeamBatch('lead-1', 'quick', instruction), /预览未通过/)
  assert.deepEqual(calls.map(call => call.path), [preview, preview])
})

test('empty or oversized dispatch cannot start a request', async t => {
  const calls = mockBatch(t)
  for (const [lead, text] of [['', instruction], ['lead-1', '  '], ['lead-1', '字'.repeat(6001)]]) {
    await assert.rejects(dispatchTeamBatch(lead, 'quick', text), /工作指令|6000/)
  }
  assert.deepEqual(calls, [])
})

for (const [reason, options] of [
  ['unaccepted', { receipt: { status: 'ambiguous' } }],
  ['wrong lead', { receipt: { rootSessionId: 'lead-2' } }],
  ['wrong digest', { receipt: { planDigest: 'b'.repeat(64) } }],
  ['wrong mutation', { receipt: { clientMutationId: 'other' } }],
  ['missing row', { changeRows: rows => rows.slice(1) }],
  ['wrong action', { changeRows: ([a,b]) => [a, { ...b, actionId: a.actionId }] }],
  ['duplicate task', { changeRows: ([a,b]) => [a, { ...b, taskId: a.taskId }] }],
  ['duplicate child', { changeRows: ([a,b]) => [a, { ...b, memberId: a.memberId }] }],
  ['lead as child', { changeRows: ([a,b]) => [a, { ...b, memberId: 'lead-1' }] }],
]) {
  test(`invalid receipt: ${reason} is not accepted or automatically retried`, async t => {
    const calls = mockBatch(t, options)
    await assert.rejects(dispatchTeamBatch('lead-1', 'parallel', instruction), /回执不完整/)
    assert.deepEqual(calls.map(call => call.path), [preview, confirm])
  })
}
