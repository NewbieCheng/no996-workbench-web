/**
 * v4.3 foundation: unified context & permission receipt through the real bridge.
 * Synthetic injected RPC only — no model, no DSH process, no personal data.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readStudioSkills } from '../../../scripts/studio-skills.mjs'

const { createStudioExecutionBridge } = await import('../../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts')
const { STUDIO_SKILLS } = await import('../../../shared/studio-skill-manifest.ts')

const definitions = new Map(readStudioSkills().definitions.map((item) => [item.name, item]))
const PERSONA_KEYS = ['所属行业', '职业身份', '核心产品/服务', '业务特色', '年龄段', '客户单次消费水平', '地域', '职业特征', '现状', '困扰', '需求', '障碍']

function personaJson() {
  return JSON.stringify(Object.fromEntries(PERSONA_KEYS.map((key, index) => [key, `${key}有依据的合成描述`])))
}

function modelRecords(requestText, skill, answerText) {
  const envelope = { source: { kind: 'model' }, content: [{ type: 'text', text: answerText }] }
  return [
    { event: { seq: 1, type: 'turn/start', data: {} } },
    { event: { seq: 2, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: requestText }] } } },
    {
      event: {
        seq: 3,
        type: 'user/message',
        data: {
          source: { kind: 'skill-invocation', name: skill.name, form: 'instructions' },
          content: [{ type: 'text', text: `<skill_instructions>\n${skill.content}\n</skill_instructions>` }],
        },
      },
    },
    { event: { seq: 4, type: 'assistant/message', data: { turn: 1, message: envelope } } },
    { event: { seq: 5, type: 'turn/end', data: {} } },
  ]
}

async function runOnce(input, answerText, options = {}) {
  const name = STUDIO_SKILLS.find((item) => item.actionId === input.actionId).name
  const skill = definitions.get(name)
  const pin = STUDIO_SKILLS.find((item) => item.name === name)
  const calls = []
  const persisted = []
  let promptText = ''
  const rpc = async (method, args) => {
    calls.push({ method, args })
    if (method === 'session/create') return { sessionId: 'session-context' }
    if (method === 'session/state') return { cursor: 1 }
    if (method === 'session/prompt') {
      promptText = args.request.content[0].text
      return { accepted: true }
    }
    if (method === 'session/wait') return { reason: 'idle', state: { cursor: 5 }, output: { records: [] } }
    if (method === 'session/events') {
      return { hasMore: false, records: modelRecords(promptText, skill, answerText) }
    }
    return {}
  }
  const bridge = createStudioExecutionBridge({
    pageId: input.pageId,
    spaceId: 'space-ctx',
    rpc,
    checkAvailability: async () => true,
    checkSession: async () => ({
      skill: { name: skill.name, version: pin.version, contentHash: pin.contentHash, provider: 'runtime' },
      presetId: 'no996-text',
      model: { provider: 'synthetic', model: 'synthetic-1' },
    }),
    persistRun: (run) => persisted.push(run),
    ...options,
  })
  await bridge.refreshAvailability()
  const outcome = await bridge.adapter.submit(input, { signal: new AbortController().signal, timeoutMs: 30_000 })
  return { bridge, outcome, promptText, calls, persisted }
}

test('persona:intro sends only the selected evidence and records the unified context receipt', async () => {
  const input = {
    pageId: 'persona',
    actionId: 'persona:intro',
    methodId: 'persona-intro',
    mode: 'generate',
    form: {
      topic: '我是合成茶店店长，服务附近上班族。',
      productRefId: 'product-old',
      productText: 'OLD_PRODUCT_SECRET',
      personaRefId: 'persona-old',
      personaText: 'OLD_PERSONA_SECRET',
      goal: '一句话生成人设卡',
      platform: '通用',
      params: { conversation: '[{"role":"user","text":"我是合成茶店店长"}]', profile: '{}' },
    },
    persona: { id: 'persona-old', label: '旧作者', version: 'v3', content: '旧作者的口吻描述', contentHash: 'a'.repeat(64) },
    product: { id: 'product-old', label: '旧产品', version: 'v2', content: 'OLD_PRODUCT_SECRET', contentHash: 'b'.repeat(64) },
    materials: [{ id: 'm-1', label: '本人履历', version: 'v1', content: '合成履历摘录', contentHash: 'c'.repeat(64), sourceRel: '履历.md' }],
    goal: 'intro-persona',
    goalLabel: '一句话生成人设卡',
    platform: '通用',
    params: { conversation: '[{"role":"user","text":"我是合成茶店店长"}]', profile: '{}' },
    projectId: 'proj-a',
    spaceId: 'space-ctx',
    documentId: 'doc-persona-1',
  }
  const { bridge, outcome, promptText } = await runOnce(input, personaJson())
  assert.equal(outcome.status, 'completed', outcome.error || outcome.message || 'persona:intro failed')
  // Outgoing request: selected material only; legacy author/product never sent.
  assert.match(promptText, /合成履历摘录/)
  assert.equal(promptText.includes('旧作者的口吻描述'), false)
  assert.equal(promptText.includes('OLD_PRODUCT_SECRET'), false)
  const context = bridge.getSnapshot().context
  assert.ok(context, 'receipt must exist on the run snapshot')
  assert.equal(context.workId, 'space-ctx:proj-a:persona:doc-persona-1')
  assert.equal(context.scope.projectState, 'bound')
  assert.equal(context.action.actionId, 'persona:intro')
  assert.equal(context.execution.skillName, 'no996-studio-persona-intro')
  assert.equal(context.execution.skillVersion, '1.2.0')
  assert.equal(context.included.persona, null)
  assert.equal(context.included.product, null)
  assert.deepEqual(context.included.materials.map((item) => item.id), ['m-1'])
  assert.equal(context.rejected.some((item) => item.kind === 'persona'), true)
  assert.equal(context.rejected.some((item) => item.kind === 'product'), true)
  assert.equal(context.memory.mode, 'off')
  assert.equal(JSON.stringify(context).includes('合成履历摘录'), false, 'receipt must not copy reference text')
  assert.match(context.summary, /资料 1 份/)
  assert.match(context.summary, /记忆关/)
})

test('xiaohongshu:generate records persona, product and materials; persisted run carries the same workId', async () => {
  const input = {
    pageId: 'xiaohongshu',
    actionId: 'xiaohongshu:generate',
    methodId: 'xhs-generate',
    mode: 'generate',
    form: {
      topic: '春茶怎么选',
      productRefId: 'product-1',
      productText: '春茶事实资料',
      personaRefId: 'persona-1',
      personaText: '克制、具体的表达',
      goal: '一篇图文笔记',
      platform: '小红书',
      params: { format: '图文', structure: '自动', material: '客户常见问题' },
    },
    product: { id: 'product-1', label: '春茶', version: 'v2', content: '春茶事实资料', contentHash: 'b'.repeat(64) },
    persona: { id: 'persona-1', label: '店长阿青', version: 'v3', content: '克制、具体的表达', contentHash: 'a'.repeat(64) },
    materials: [{ id: 'm-2', label: '客户问答', content: '客户问题正文', contentHash: 'd'.repeat(64) }],
    goal: '一篇图文笔记',
    goalLabel: '生成主稿',
    platform: '小红书',
    params: {},
    projectId: null,
    spaceId: 'space-ctx',
  }
  const answer = JSON.stringify({ title: '春茶怎么选｜三个日常判断', content: '先看干茶，再看香气。', summary: '选茶建议', tags: ['春茶', '选茶'] })
  const { bridge, outcome, persisted } = await runOnce(input, answer)
  assert.equal(outcome.status, 'completed')
  const context = bridge.getSnapshot().context
  assert.equal(context.workId, 'space-ctx:unbound:xiaohongshu:draft')
  assert.equal(context.scope.projectState, 'unbound')
  assert.equal(context.included.persona?.label, '店长阿青')
  assert.equal(context.included.product?.label, '春茶')
  assert.equal(context.included.materials.length, 1)
  assert.equal(context.knowledge.included, 3)
  assert.equal(context.knowledge.selected, 3)
  const last = persisted.at(-1)
  assert.equal(last.workId, context.workId)
  assert.deepEqual(last.context, context)
  assert.equal(last.status, 'completed')
})
