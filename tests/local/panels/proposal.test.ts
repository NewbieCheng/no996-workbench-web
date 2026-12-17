import test from 'node:test'
import assert from 'node:assert/strict'
import { PanelProposalSchema } from '../../../shared/panel-contract.ts'
import { createHarness } from './helpers.ts'

test('proposalFromText: weekly writing group with review and publish boundary', async () => {
  const h = await createHarness()
  try {
    const proposal = await h.service.proposalFromText({
      text: '建个每周写稿小组，每周写三条文案，先写然后审核，不要发布',
    })
    assert.equal(PanelProposalSchema.safeParse(proposal).success, true)
    assert.equal(proposal.generatedBy, 'local-rule')
    assert.match(proposal.notice, /未调用模型/)
    assert.match(proposal.notice, /本地规则/)
    assert.equal(proposal.name, '每周写稿面板')
    assert.equal(proposal.kind, 'collab')
    assert.equal(proposal.defaultView, 'design')
    assert.equal(proposal.scope, 'personal')
    assert.equal(proposal.projectId, null)

    const cadence = proposal.fields.find((field) => field.key === 'cadence')
    assert.equal(cadence?.kind, 'select')
    assert.equal(cadence?.placeholder, '每周')
    assert.deepEqual(cadence?.options, ['每日', '每周', '每月'])
    const quantity = proposal.fields.find((field) => field.key === 'quantity')
    assert.equal(quantity?.kind, 'number')
    assert.equal(quantity?.placeholder, '3')
    assert.equal(proposal.fields.find((field) => field.key === 'topic')?.required, true)

    assert.deepEqual(proposal.roles.map((role) => role.id), ['writer', 'reviewer'])
    assert.deepEqual(proposal.steps.map((step) => step.key), ['write', 'review'])
    assert.deepEqual(proposal.steps[0]!.dependsOn, [])
    assert.deepEqual(proposal.steps[1]!.dependsOn, ['write'])
    assert.equal(proposal.steps[0]!.reviewGate, false)
    assert.equal(proposal.steps[1]!.reviewGate, true)
    assert.equal(proposal.steps[0]!.roleId, 'writer')
    assert.equal(proposal.steps[1]!.roleId, 'reviewer')
    assert.equal(proposal.steps[0]!.outputSlot, 'draft')
    assert.equal(proposal.steps[1]!.outputSlot, 'reviewNotes')

    assert.deepEqual(proposal.blocks.map((block) => block.type), ['inputs', 'steps', 'outputs', 'review', 'notes'])
    assert.match(proposal.description, /未调用模型/)
    assert.match(proposal.description, /不自动发布/)
    assert.match(proposal.steps[0]!.instruction, /不对外发布/)
    assert.equal(proposal.pageId, null)
    assert.equal(proposal.sourceKind, 'assistant')
  } finally {
    await h.cleanup()
  }
})

test('proposalFromText: infers page fields, slots and cadence from page keywords', async () => {
  const h = await createHarness()
  try {
    const proposal = await h.service.proposalFromText({ text: '每天写两份朋友圈文案，先写再审核' })
    assert.equal(proposal.pageId, 'moments')
    assert.equal(proposal.sourceKind, 'assistant')
    assert.equal(proposal.name, '每日朋友圈面板')
    assert.deepEqual(proposal.fields.slice(0, 4).map((field) => field.key), ['persona', 'product', 'channelRules', 'momentsGoal'])
    const cadence = proposal.fields.find((field) => field.key === 'cadence')
    assert.equal(cadence?.placeholder, '每日')
    const quantity = proposal.fields.find((field) => field.key === 'quantity')
    assert.equal(quantity?.placeholder, '2')
    assert.match(quantity?.label ?? '', /份/)
    assert.deepEqual(proposal.steps.map((step) => step.outputSlot), ['momentsDraft', 'reviewNotes'])
    assert.deepEqual(proposal.roles.map((role) => role.id), ['writer', 'reviewer'])

    const explicit = await h.service.proposalFromText({ text: '写三条标题并审核', pageId: 'titles' })
    assert.equal(explicit.pageId, 'titles')
    assert.equal(explicit.sourceKind, 'page')
    assert.equal(explicit.kind, 'collab')
    assert.deepEqual(explicit.steps.map((step) => step.outputSlot), ['titleDraft', 'reviewNotes'])
    assert.equal(explicit.name, '标题面板')
  } finally {
    await h.cleanup()
  }
})

test('proposalFromText: missing intentions default to one role, one output and a review gate', async () => {
  const h = await createHarness()
  try {
    const proposal = await h.service.proposalFromText({ text: '帮我做个面板' })
    assert.equal(proposal.generatedBy, 'local-rule')
    assert.equal(proposal.name, '我的工作面板')
    assert.equal(proposal.kind, 'quick')
    assert.equal(proposal.roles.length, 1)
    assert.equal(proposal.roles[0]!.id, 'owner')
    assert.equal(proposal.steps.length, 1)
    assert.equal(proposal.steps[0]!.key, 'deliver')
    assert.equal(proposal.steps[0]!.roleId, 'owner')
    assert.deepEqual(proposal.steps[0]!.dependsOn, [])
    assert.equal(proposal.steps[0]!.outputSlot, 'deliverable')
    assert.equal(proposal.steps[0]!.reviewGate, true)
    assert.deepEqual(proposal.blocks.map((block) => block.id), ['inputs', 'steps', 'outputs', 'review'])
    assert.ok(proposal.missing.length > 0)
    assert.ok(proposal.missing.some((item) => item.includes('审核')))
    assert.ok(proposal.missing.some((item) => item.includes('默认 1 个执行岗')))
    const topic = proposal.fields.find((field) => field.key === 'topic')
    assert.equal(topic?.required, true)

    const writeOnly = await h.service.proposalFromText({ text: '写三条脚本' })
    assert.equal(writeOnly.roles.length, 1)
    assert.equal(writeOnly.roles[0]!.id, 'writer')
    assert.equal(writeOnly.steps.length, 1)
    assert.equal(writeOnly.steps[0]!.key, 'write')
    assert.equal(writeOnly.steps[0]!.reviewGate, true)
    assert.ok(writeOnly.missing.some((item) => item.includes('审核')))
    assert.equal(writeOnly.kind, 'quick')
  } finally {
    await h.cleanup()
  }
})

test('proposalFromText: review-only and read-only page proposals', async () => {
  const h = await createHarness()
  try {
    const reviewOnly = await h.service.proposalFromText({ text: '复核这批稿件' })
    assert.equal(reviewOnly.roles.length, 1)
    assert.equal(reviewOnly.roles[0]!.id, 'reviewer')
    assert.deepEqual(reviewOnly.steps.map((step) => step.key), ['review'])
    assert.equal(reviewOnly.steps[0]!.outputSlot, 'reviewNotes')
    assert.equal(reviewOnly.steps[0]!.reviewGate, true)

    const account = await h.service.proposalFromText({ text: '读取账号资产', pageId: 'account' })
    assert.equal(account.name, '账号与资产工作面板')
    assert.deepEqual(account.fields.map((field) => field.key), ['accountRef', 'assetScope'])
    assert.deepEqual(account.steps.map((step) => step.outputSlot), ['assetSummary'])
    assert.equal(account.kind, 'quick')
  } finally {
    await h.cleanup()
  }
})

test('proposalFromText validates input and never writes to storage', async () => {
  const h = await createHarness()
  try {
    await h.service.proposalFromText({ text: '每周写两条文案' })
    await h.service.proposalFromText({ text: '写三条标题', pageId: 'titles' })
    const snapshot = await h.service.snapshot()
    assert.equal(snapshot.panels.length, 0)
    assert.equal(snapshot.works.length, 0)
    assert.equal(snapshot.activities.length, 0)

    await assert.rejects(() => h.service.proposalFromText({ text: '<script>alert(1)</script>' }), (error: any) => error.code === 'INVALID_INPUT')
    await assert.rejects(() => h.service.proposalFromText({ text: '写三条', pageId: 'not-a-page' as any }), (error: any) => error.code === 'INVALID_INPUT')
    await assert.rejects(() => h.service.proposalFromText({ text: '   ' }), (error: any) => error.code === 'INVALID_INPUT')
    await assert.rejects(() => h.service.proposalFromText({ text: '写三条', extra: true } as any), (error: any) => error.code === 'INVALID_INPUT')
    await assert.rejects(() => h.service.proposalFromText({ text: '写'.repeat(4001) }), (error: any) => error.code === 'INVALID_INPUT')
  } finally {
    await h.cleanup()
  }
})

test('proposalFromText is stable across calls apart from its fresh proposalId', async () => {
  const h = await createHarness()
  try {
    const text = '先写三条文案，然后审核，不要发布'
    const first = await h.service.proposalFromText({ text })
    const second = await h.service.proposalFromText({ text })
    assert.notEqual(first.proposalId, second.proposalId)
    const strip = (proposal: Record<string, any>) => {
      const { proposalId, ...rest } = proposal
      return rest
    }
    assert.deepEqual(strip(first), strip(second))
  } finally {
    await h.cleanup()
  }
})
