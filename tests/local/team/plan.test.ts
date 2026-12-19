import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createTeamService } from '../../../server/team/index.ts'
import type { Receipt } from '../../../shared/workbench-contract.ts'

test('team plan: DAG cycle rejected, draft requires confirmation, single-flight idempotent dispatch', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-team-plan-'))
  t.after(() => rm(root, { recursive: true, force: true }))

  let submitCalls = 0
  const service = createTeamService({
    rootDir: root,
    principalId: 'local-owner',
    submitTurn: async (_scope, conversationId, body): Promise<Receipt> => {
      submitCalls += 1
      assert.match(body.text, /已确认团队方案/)
      return {
        conversationId,
        runId: randomUUID(),
        requestId: body.requestId,
        state: 'accepted',
      }
    },
  })

  const convId = randomUUID()

  // 1) Cycle rejected (MC14)
  await assert.rejects(() =>
    service.createPlan({
      requestId: randomUUID(),
      conversationId: convId,
      title: '非法环方案',
      steps: [
        { stepKey: 'a', title: '步骤A', roleKey: 'writer', dependsOn: ['b'] },
        { stepKey: 'b', title: '步骤B', roleKey: 'reviewer', dependsOn: ['a'] },
      ],
    }),
  )

  // 2) Valid draft plan does not call submitTurn
  const plan = await service.createPlan({
    requestId: randomUUID(),
    conversationId: convId,
    title: '新品上架协作',
    cardKey: 'new-launch',
    steps: [
      { stepKey: 'step_1', title: '核对卖点', roleKey: 'product', dependsOn: [] },
      { stepKey: 'step_2', title: '起草文案', roleKey: 'writer', dependsOn: ['step_1'] },
    ],
  })
  assert.equal(plan.status, 'draft')
  assert.equal(submitCalls, 0)

  // 3) Confirm once -> dispatches once (WG04)
  const confirmReq = randomUUID()
  const confirmed = await service.confirmPlan({
    requestId: confirmReq,
    planId: plan.id,
    expectedRevision: 1,
    confirmed: true,
  })
  assert.equal(confirmed.status, 'dispatched')
  assert.equal(submitCalls, 1)

  // 4) Idempotent replay with same requestId does NOT re-dispatch
  const replayed = await service.confirmPlan({
    requestId: confirmReq,
    planId: plan.id,
    expectedRevision: 1,
    confirmed: true,
  })
  assert.equal(replayed.id, confirmed.id)
  assert.equal(submitCalls, 1)

  // 5) Duplicate confirm with new requestId is rejected
  await assert.rejects(() =>
    service.confirmPlan({
      requestId: randomUUID(),
      planId: plan.id,
      expectedRevision: 2,
      confirmed: true,
    }),
  )
  assert.equal(submitCalls, 1)
})
