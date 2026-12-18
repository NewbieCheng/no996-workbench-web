import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PAGE_IDS,
  PAGE_REGISTRY,
  PageDefinitionSchema,
  PanelProposalSchema,
  PanelSpecSchema,
  PanelWorkSchema,
  SafeKeySchema,
  createPagePanelProposal,
  declaredOutputSlots,
  findStepDependencyCycle,
  findUnsafeText,
  pickWhitelistedPageInputs,
} from '../../../shared/panel-contract.ts'
import { panelDraft, createHarness } from './helpers.ts'

const EXPECTED_PAGE_IDS = [
  'control', 'team', 'memory', 'knowledge', 'projects', 'persona', 'product-hub',
  'product-images', 'template-posters', 'poster-remake', 'detail-page', 'product-position',
  'titles', 'video-script', 'live-script', 'xiaohongshu', 'wechat-article', 'moments',
  'voice', 'digital-human', 'extension', 'account', 'membership',
]

test('23 page registry: exact ids, static whitelist and template factory for every page', async () => {
  assert.deepEqual([...PAGE_IDS], EXPECTED_PAGE_IDS)
  assert.equal(PAGE_IDS.length, 23)
  assert.deepEqual(Object.keys(PAGE_REGISTRY).sort(), [...EXPECTED_PAGE_IDS].sort())

  const labels = new Set<string>()
  for (const pageId of PAGE_IDS) {
    const page = PAGE_REGISTRY[pageId]
    assert.equal(page.id, pageId)
    const parsed = PageDefinitionSchema.safeParse(page)
    assert.equal(parsed.success, true, `page definition for ${pageId} must satisfy the strict schema`)
    assert.equal(labels.has(page.label), false, `page labels must be unique: ${page.label}`)
    labels.add(page.label)
    assert.equal(SafeKeySchema.safeParse(page.primaryActionKey).success, true)
    assert.ok(page.inputFields.length > 0, `${pageId} needs input fields for generic prefill`)
    assert.ok(page.outputSlotKeys.length > 0, `${pageId} needs output slots for backfill`)
    assert.equal(new Set(page.inputFields).size, page.inputFields.length)
    assert.equal(new Set(page.outputSlotKeys).size, page.outputSlotKeys.length)

    const proposal = createPagePanelProposal(pageId)
    assert.equal(PanelProposalSchema.safeParse(proposal).success, true)
    assert.equal(proposal.generatedBy, 'page-template')
    assert.equal(proposal.name, `${page.label}工作面板`)
    assert.equal(proposal.pageId, pageId)
    assert.equal(proposal.sourceKind, 'page')
    assert.equal(proposal.scope, 'personal')
    assert.equal(proposal.projectId, null)
    assert.match(proposal.notice, /未调用模型/)
    assert.deepEqual(proposal.fields.map((field) => field.key), [...page.inputFields])
    assert.deepEqual(declaredOutputSlots(proposal), [page.outputSlotKeys[0]])
    assert.ok(page.outputSlotKeys.includes(proposal.steps[0]!.outputSlot))
    assert.equal(PROPOSAL_HAS_NO_PERSISTED_METADATA(proposal), true)
  }
})

function PROPOSAL_HAS_NO_PERSISTED_METADATA(proposal: Record<string, any>): boolean {
  // Unsaved proposals never include saved-panel identity/revision/timestamps.
  for (const key of ['id', 'revision', 'pinned', 'archived', 'createdAt', 'updatedAt']) {
    assert.equal(key in proposal, false, `proposal must not contain ${key}`)
  }
  return true
}

test('page template factory never writes to storage', async () => {
  const h = await createHarness()
  try {
    for (const pageId of PAGE_IDS) createPagePanelProposal(pageId)
    const snapshot = await h.service.snapshot()
    assert.deepEqual(snapshot, { panels: [], works: [], activities: [] })
  } finally {
    await h.cleanup()
  }
})

test('page whitelist helpers only pass registered, safe keys/values', () => {
  assert.equal(PAGE_REGISTRY.moments.inputFields.includes('persona'), true)
  assert.equal(pickWhitelistedPageInputs('moments', {
    persona: '阿言',
    product: 'AI超级助理',
    unknownField: 'should be dropped',
    channelRules: '<script>alert(1)</script>',
  } as Record<string, string>).persona, '阿言')
  assert.deepEqual(Object.keys(pickWhitelistedPageInputs('moments', {
    persona: '阿言',
    unknownField: 'x',
    channelRules: '<script>alert(1)</script>',
  } as Record<string, string>)), ['persona'])
  assert.equal(PAGE_REGISTRY.membership.outputSlotKeys.includes('rightsSummary'), true)
})

test('safety scanner rejects scripts, HTML, path traversal and dynamic code', () => {
  const unsafe = [
    '<script>alert(1)</script>',
    'hello <b>world</b>',
    '<img src=x onerror=alert(1)>',
    '<!-- comment -->',
    'javascript:alert(1)',
    'data:text/html,<h1>x</h1>',
    'onerror=alert(1)',
    '../../etc/passwd',
    '..\\..\\Windows\\System32',
    'a/../b',
    '%2e%2e%2fsecret',
    'file:///C:/secret.txt',
    'C:\\Users\\someone\\secret',
    '\\\\server\\share\\file',
    "eval('1+1')",
    "new Function('return 1')()",
    "require('node:fs')",
    '`${process.env.SECRET}`',
    '{{constructor}}',
    '=> fetch(1)',
    'bad\u0000value',
  ]
  for (const value of unsafe) {
    assert.notEqual(findUnsafeText(value), null, `should reject: ${value}`)
  }
  const safe = [
    '先写三条再审核，不要发布',
    '每周写两条朋友圈文案',
    '价格 < 100 元',
    '3 份文案 / 每天',
    'https://example.com/a/b?x=1',
    '等等..还没想好',
    '先写后审',
  ]
  for (const value of safe) {
    assert.equal(findUnsafeText(value), null, `should accept: ${value}`)
  }
})

test('findStepDependencyCycle detects self, two-node and three-node cycles', () => {
  assert.equal(findStepDependencyCycle([
    { key: 'write', dependsOn: [] },
    { key: 'review', dependsOn: ['write'] },
  ]), null)
  assert.deepEqual(findStepDependencyCycle([{ key: 'a', dependsOn: ['a'] }]), ['a', 'a'])
  const two = findStepDependencyCycle([
    { key: 'a', dependsOn: ['b'] },
    { key: 'b', dependsOn: ['a'] },
  ])
  assert.ok(two && two.length === 3 && two[0] === two[two.length - 1])
  const three = findStepDependencyCycle([
    { key: 'a', dependsOn: ['c'] },
    { key: 'b', dependsOn: ['a'] },
    { key: 'c', dependsOn: ['b'] },
  ])
  assert.ok(three && three.length === 4 && three[0] === three[three.length - 1])
})

test('panel/work schemas are strict: unknown keys are rejected', () => {
  const valid = {
    id: '11111111-1111-4111-8111-111111111111',
    revision: 1,
    ...(panelDraft() as Record<string, unknown>),
    pinned: false,
    archived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  assert.equal(PanelSpecSchema.safeParse(valid).success, true)
  assert.equal(PanelSpecSchema.safeParse({ ...valid, unexpected: true }).success, false)
  assert.equal(PanelSpecSchema.safeParse({
    ...valid,
    fields: [{ key: 'product', label: '产品', kind: 'text', required: true, onClick: 'evil' }],
  }).success, false)
  const work = {
    id: '11111111-1111-4111-8111-111111111112',
    revision: 1,
    panelId: valid.id,
    panelRevision: 1,
    name: '本次工作',
    status: 'draft',
    inputs: {},
    projectId: null,
    personaId: null,
    productId: null,
    channel: null,
    handoffText: '',
    conversationId: null,
    outputs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  assert.equal(PanelWorkSchema.safeParse(work).success, true)
  assert.equal(PanelWorkSchema.safeParse({ ...work, outputs: [{ slot: 'copyDraft', text: '稿', source: 'me', updatedAt: work.createdAt, version: 1 }] }).success, false)
  assert.equal(PanelWorkSchema.safeParse({ ...work, extra: 1 }).success, false)
})
