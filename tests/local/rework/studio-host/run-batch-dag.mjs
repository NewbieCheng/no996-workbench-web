import assert from 'node:assert/strict'
import { isolated } from './live.mjs'

await isolated(async ({ page, rpc }) => {
  const callLocal = (path, body) =>
    page.evaluate(async ({ path, body }) => {
      const res = await fetch(path, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      })
      let parsed = null
      try { parsed = await res.json() } catch { /* handled below */ }
      return { status: res.status, body: parsed }
    }, { path, body })

  // Set the space default model without claiming or reusing a lead root.
  const seed = await rpc('session/create', { request: { agentPreset: 'no996-text' } })
  await rpc('session/selectModel', { request: { sessionId: seed.sessionId, provider: 'opencode-go', model: 'subq-savant-1.4-free' } })

  const rows = [
    {
      rowId: 'angles', actionId: 'xiaohongshu:angles',
      input: { topic: '雨天通勤杯收纳' },
    },
    {
      rowId: 'outline', actionId: 'xiaohongshu:outline', dependsOn: ['angles'],
      input: { topic: '雨天通勤杯收纳', imageCount: '3' },
    },
  ]
  const preview = await callLocal('/local/v1/stage3/batch/preview', { rows })
  assert.equal(preview.status, 200, JSON.stringify(preview.body))
  assert.equal(preview.body.data.valid, true, JSON.stringify(preview.body.data.issues))
  assert.equal(preview.body.data.lead.mode, 'new')
  const plan = preview.body.data

  const clientMutationId = `batch-dag-${crypto.randomUUID()}`
  const confirmed = await callLocal('/local/v1/stage3/batch/confirm', {
    rows, clientMutationId, planDigest: plan.planDigest,
  })
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body))
  const receipt = confirmed.body.data
  assert.equal(receipt.leadCreated, true)
  assert.equal(receipt.status, 'accepted')
  assert.ok(receipt.rootSessionId)
  const root = receipt.rootSessionId
  const anglesRow = receipt.rows.find((row) => row.rowId === 'angles')
  const outlineRow = receipt.rows.find((row) => row.rowId === 'outline')
  assert.deepEqual(anglesRow.dependsOn, [])
  assert.deepEqual(outlineRow.dependsOn, ['angles'])
  const projection = await rpc('session/projections', { request: { sessionId: root } })
  assert.equal(projection.values.agentPreset, 'no996-team-lead')
  assert.equal(projection.values.agentTeam.enabled, true)
  const tasks = projection.values.agentTeam.tasks
  assert.equal(tasks.length, 2)
  const outlineTask = tasks.find((task) => task.id === outlineRow.taskId)
  assert.deepEqual(outlineTask.blockedBy, [anglesRow.taskId], 'downstream task links the official blockedBy')
  assert.equal(projection.values.subagentCatalog.length, 2)

  let snapshot
  for (let i = 0; i < 70; i++) {
    const listed = await callLocal('/local/v1/stage3/batch/status', { clientMutationId })
    assert.equal(listed.status, 200, JSON.stringify(listed.body))
    snapshot = listed.body.data
    console.log('status', i, snapshot.rows.map((row) => [row.rowId, row.status, row.task?.status, row.error?.code ?? '']))
    if (i % 10 === 9) {
      for (const row of snapshot.rows) {
        if (!row.memberId) continue
        const debug = await rpc('session/events', { request: { address: { kind: 'subagent', parentSessionId: root, childSessionId: row.memberId, mode: 'continuable' }, maxMessages: 120 } }).catch((error) => ({ error: error.message }))
        const events = debug.records?.map((record) => record.event).filter(Boolean) ?? []
        if (debug.error) { console.log('debug', row.rowId, debug.error); continue }
        console.log('debug', row.rowId, events.filter((event) => ['tool/call', 'tool/result', 'assistant/message', 'turn/end'].includes(event.type)).map((event) => {
          if (event.type === 'tool/call') return [event.seq, event.data?.name, String(event.data?.arguments).slice(0, 130)]
          if (event.type === 'tool/result') return [event.seq, 'result', event.data?.message?.isError, (event.data?.message?.content ?? []).map((part) => part.text ?? '').join('').slice(0, 130)]
          if (event.type === 'assistant/message') return [event.seq, 'assistant', (event.data?.message?.content ?? []).filter((part) => part.type === 'text').map((part) => part.text).join('').slice(0, 130)]
          return [event.seq, event.type]
        }))
      }
    }
    if (snapshot.rows.every((row) => row.status === 'candidate' || row.status === 'failed')) break
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
  for (const row of snapshot.rows) {
    console.log('final row', row.rowId, row.status, row.task?.status, row.error ?? '', row.invocation ?? '')
  }
  assert.deepEqual(snapshot.rows.map((row) => row.status), ['candidate', 'candidate'], JSON.stringify(snapshot.rows.map((row) => [row.rowId, row.error])))
  assert.ok(snapshot.rows[0].task.status === 'completed' && snapshot.rows[1].task.status === 'completed')
  for (const row of snapshot.rows) {
    assert.equal(row.evidence.invocation.mode, 'tool')
    assert.equal(row.evidence.validation, 'passed')
    assert.ok(row.candidate.items.length >= 3)
  }
  console.log('batch DAG with new root + mixed downstream handoff passed')
})
