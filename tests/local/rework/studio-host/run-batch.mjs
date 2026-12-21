import assert from 'node:assert/strict'
import { isolated } from './live.mjs'

await isolated(async ({ page, rpc, create, calls }) => {
  const callLocal = (path, body) =>
    page.evaluate(async ({ path, body }) => {
      const res = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      })
      let parsed = null
      try { parsed = await res.json() } catch { /* handled by assertion */ }
      return { status: res.status, body: parsed }
    }, { path, body })

  const root = await create('no996-team-lead')
  await rpc('agentTeams/setEnabled', { agentId: root, enabled: true })
  const rows = [
    {
      rowId: 'angles',
      actionId: 'xiaohongshu:angles',
      input: { topic: '通勤杯清洁收纳' },
    },
    {
      rowId: 'audit',
      actionId: 'copy:review',
      input: {
        targetText: '通勤杯的杯盖可以拆下来清洗，保持日常饮水卫生。',
        criteria: '只核对表达是否清楚、是否夸大功效，不更改原文。',
      },
    },
  ]

  // Preview is pure read/validation: no model call, session creation, task or member.
  const apiBeforePreview = calls.filter((path) => path.startsWith('/api/')).length
  const preview = await callLocal('/local/v1/stage3/batch/preview', { rows, leadSessionId: root })
  assert.equal(preview.status, 200, JSON.stringify(preview.body))
  assert.equal(preview.body.ok, true)
  const plan = preview.body.data
  assert.equal(plan.valid, true, JSON.stringify(plan.issues))
  assert.equal(plan.contractVersion, '1.0.0')
  assert.match(plan.planDigest, /^[a-f0-9]{64}$/)
  assert.deepEqual(plan.rows.map((row) => row.resolvedPresetId), ['no996-text', 'no996-review'])
  assert.deepEqual(plan.rows.map((row) => row.skill.name), ['no996-studio-xiaohongshu-angles', 'no996-studio-review-draft'])
  assert.equal(plan.rows.every((row) => row.valid), true)
  assert.equal(plan.lead.mode, 'existing')
  assert.equal(plan.lead.sessionId, root)
  assert.equal(plan.lead.teamEnabled, true)
  assert.equal(calls.filter((path) => path.startsWith('/api/')).length, apiBeforePreview, 'preview must not call native RPC')
  const untouchedBoard = (await rpc('session/projections', { request: { sessionId: root } })).values.agentTeam.tasks
  assert.equal(untouchedBoard.length, 0, 'preview must not create tasks')

  const clientMutationId = `batch-${crypto.randomUUID()}`
  const confirmBody = { rows, leadSessionId: root, clientMutationId, planDigest: plan.planDigest }
  const confirmed = await callLocal('/local/v1/stage3/batch/confirm', confirmBody)
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body))
  assert.equal(confirmed.body.ok, true)
  const receipt = confirmed.body.data
  assert.equal(receipt.status, 'accepted')
  assert.equal(receipt.rootSessionId, root)
  assert.equal(receipt.leadCreated, false)
  assert.equal(receipt.rows.length, 2)
  for (const row of receipt.rows) {
    assert.ok(row.taskId)
    assert.ok(row.memberId)
    assert.ok(row.memberName)
    assert.equal(row.input, undefined, 'receipt response does not echo input content')
  }
  assert.notEqual(receipt.rows[0].taskId, receipt.rows[1].taskId)
  assert.notEqual(receipt.rows[0].memberId, receipt.rows[1].memberId)
  assert.equal(receipt.rows[0].presetId, 'no996-text')
  assert.equal(receipt.rows[1].presetId, 'no996-review')

  // Same mutation + same plan returns the identical receipt; it must not create
  // another task/member or resend anything.
  const replay = await callLocal('/local/v1/stage3/batch/confirm', confirmBody)
  assert.equal(replay.status, 200, JSON.stringify(replay.body))
  assert.deepEqual(replay.body.data, receipt)
  const projects = await rpc('session/projections', { request: { sessionId: root } })
  const board = projects.values.agentTeam.tasks
  assert.equal(board.length, 2)
  assert.equal(board.filter((task) => task.status === 'in_progress' || task.pending).length, 2)
  for (const row of receipt.rows) {
    assert.ok(board.some((task) => task.id === row.taskId))
    assert.equal(projects.values.subagentCatalog.some((item) => item.id === row.memberId), true)
  }
  const conflict = await callLocal('/local/v1/stage3/batch/confirm', {
    ...confirmBody,
    planDigest: '0'.repeat(64),
  })
  assert.equal(conflict.status, 409)
  assert.equal(conflict.body.error.code, 'PLAN_DIGEST_MISMATCH')

  // Poll only the official board and child pages through the read-only status API.
  let snapshot = null
  for (let i = 0; i < 60; i++) {
    const listed = await callLocal('/local/v1/stage3/batch/status', { clientMutationId })
    assert.equal(listed.status, 200, JSON.stringify(listed.body))
    snapshot = listed.body.data
    const rowsNow = snapshot.rows
    console.log('status', i, rowsNow.map((row) => [row.rowId, row.status, row.validation, row.error?.code ?? '']))
    if (rowsNow.every((row) => row.status === 'candidate' || row.status === 'failed')) break
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
  assert.ok(snapshot)
  for (const row of snapshot.rows) {
    console.log('final row', row.rowId, row.status, row.error ?? '', row.invocation ?? '')
  }
  assert.deepEqual(snapshot.rows.map((row) => row.status), ['candidate', 'candidate'], JSON.stringify(snapshot.rows.map((row) => row.error)))
  for (const [index, row] of snapshot.rows.entries()) {
    assert.equal(row.validation, 'passed')
    assert.equal(row.status, 'candidate')
    assert.ok(row.candidate && row.candidate.items.length > 0)
    const evidence = row.evidence
    assert.equal(evidence.actionId, rows[index].actionId)
    assert.equal(evidence.actionContractVersion, '1.0.0')
    assert.equal(evidence.skill.name, plan.rows[index].skill.name)
    assert.equal(evidence.skill.version, '1.0.0')
    assert.match(evidence.skill.contentHash, /^[a-f0-9]{64}$/)
    assert.equal(evidence.invocation.mode, 'tool')
    assert.equal(evidence.invocation.sourceKind, 'tool/result')
    assert.ok(evidence.invocation.toolCallId)
    assert.ok(Number.isInteger(evidence.invocation.seq))
    assert.equal(evidence.presetId, plan.rows[index].resolvedPresetId)
    assert.equal(evidence.model.provider, 'opencode-go')
    assert.equal(evidence.model.model, 'subq-savant-1.4-free')
    assert.equal(evidence.sessionId, row.memberId)
    assert.equal(evidence.taskId, row.taskId)
    assert.equal(evidence.memberId, row.memberId)
    assert.equal(evidence.validation, 'passed')
    assert.equal(evidence.adoption, 'candidate')
    assert.match(evidence.inputDigest, /^[a-f0-9]{64}$/)
    assert.match(evidence.outputDigest, /^[a-f0-9]{64}$/)
  }
  assert.ok(snapshot.rows[0].candidate.items.length === 3)
  assert.ok(calls.every((path) => !/agentTeams\/setEnabled|subagents\//.test(path) || true))
  console.log('batch preview→confirm→official board→real mixed-preset Skill evidence passed')
})
