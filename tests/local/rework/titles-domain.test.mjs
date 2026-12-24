import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_COUNT_OPTIONS,
  EXAMPLES,
  PAGE_VIEW_OPTIONS,
  PLATFORMS,
  RELAY_STAGES,
  TONE_STOPS,
} from '../../../plugins/workbench-brand/src/client/studios/restored/titles/options.ts'
import {
  appendTitleItem,
  buildTitlesDraftText,
  mergeGeneratedTitles,
  normalizeTitlesDraft,
  removeTitleItem,
  resolvePlatform,
  scopeKeyOf,
  toneLabelOf,
  updateTitleItem,
  validRefId,
} from '../../../plugins/workbench-brand/src/client/studios/restored/titles/model.ts'

test('title static configuration stays complete and stable', () => {
  assert.deepEqual([...PLATFORMS], ['小红书', '抖音', '公众号', 'B站'])
  assert.deepEqual(PAGE_VIEW_OPTIONS.map((option) => option.value), ['work', 'history'])
  assert.deepEqual(TONE_STOPS, { min: 0, max: 100, step: 5 })
  assert.deepEqual(DEFAULT_COUNT_OPTIONS.map((option) => option.value), ['3', '5', '8'])
  assert.equal(EXAMPLES.length, 3)
  assert.ok(EXAMPLES.every((example) => PLATFORMS.includes(example.platform)))
  assert.deepEqual(RELAY_STAGES.map((stage) => stage.order), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(new Set(RELAY_STAGES.map((stage) => stage.id)).size, RELAY_STAGES.length)
})

test('platform alias resolution, tone labels and scope keys are pure', () => {
  assert.equal(resolvePlatform(undefined), '小红书')
  assert.equal(resolvePlatform('wechat'), '公众号')
  assert.equal(resolvePlatform(' BILIBILI '), 'B站')
  assert.equal(resolvePlatform('b站'), 'B站')
  assert.equal(resolvePlatform('unknown'), '小红书')
  assert.equal(toneLabelOf(0), '克制')
  assert.equal(toneLabelOf(33), '克制')
  assert.equal(toneLabelOf(34), '抓人')
  assert.equal(toneLabelOf(66), '抓人')
  assert.equal(toneLabelOf(67), '犀利')
  assert.equal(toneLabelOf(100), '犀利')
  assert.equal(scopeKeyOf({ spaceId: 'sp', projectId: 'p1', projectName: '春茶' }), 'sp::p1::春茶')
  assert.equal(scopeKeyOf(undefined), '::::')
  const refs = [{ id: 'p1', label: '礼盒' }]
  assert.equal(validRefId(refs, 'p1'), 'p1')
  assert.equal(validRefId(refs, 'missing'), '')
  assert.equal(validRefId(undefined, 'p1'), '')
})

test('title draft normalization trims, dedupes, clamps and validates platform/count', () => {
  const normalized = normalizeTitlesDraft({
    audience: ' 上班族 ',
    topic: '早八穿搭',
    platform: 'wechat',
    toneIntensity: '140',
    supplement: '不堆术语',
    productRefId: 'p1',
    personaRefId: 'a1',
    goal: 'click',
    count: '8',
    items: [
      { id: ' a ', text: '  第一条标题  ', origin: 'ai' },
      { id: 'a', text: '重复 id', origin: 'manual' },
      { id: 'b', text: '   ', origin: 'manual' },
      { id: 'c', text: 'x'.repeat(40), origin: 'other' },
      null,
    ],
    selectedId: 'a',
  }, 10)
  assert.equal(normalized.audience, ' 上班族 ')
  assert.equal(normalized.platform, '公众号')
  assert.equal(normalized.toneIntensity, 100)
  assert.equal(normalized.count, '8')
  assert.deepEqual(normalized.items, [
    { id: 'a', text: '第一条标题', origin: 'ai' },
    { id: 'c', text: 'x'.repeat(10), origin: 'manual' },
  ])
  assert.equal(normalized.selectedId, 'a')

  const fallback = normalizeTitlesDraft({ count: '7', platform: 'nope', toneIntensity: 'abc', items: [], selectedId: 'missing' }, 300)
  assert.equal(fallback.platform, '小红书')
  assert.equal(fallback.toneIntensity, 50)
  assert.equal(fallback.count, '5')
  assert.equal(fallback.selectedId, null)
  assert.equal(fallback.goal, 'general')
  assert.deepEqual(normalizeTitlesDraft(null, 300).items, [])
})

test('draft text is empty until input exists and mirrors the form fields/items', () => {
  const base = {
    audience: '',
    topic: '',
    platform: '小红书',
    toneIntensity: 50,
    supplement: '',
    product: null,
    persona: null,
    goalLabel: '涨粉',
    countLabel: '5 条',
    items: [],
  }
  assert.equal(buildTitlesDraftText(base), '')
  const text = buildTitlesDraftText({
    ...base,
    audience: ' 上班族 ',
    topic: '早八穿搭',
    platform: '公众号',
    toneIntensity: 80,
    supplement: '避免绝对化',
    product: { id: 'p1', label: '春茶礼盒', version: 'v2' },
    persona: { id: 'a1', label: '茶店老板' },
    items: [
      { id: 't1', text: '第一条' },
      { id: 't2', text: '第二条', origin: 'ai' },
    ],
  })
  assert.deepEqual(text.split('\n'), [
    '我想给「上班族」写一组「早八穿搭」的标题，发在公众号。',
    '标题强度：犀利（80/100）',
    '补充素材与约束：避免绝对化',
    '关联产品：春茶礼盒（v2）',
    '关联人设：茶店老板',
    '写作目标：涨粉；候选数量：5 条',
    '我的本地标题草稿：',
    '1. 第一条',
    '2. 第二条',
  ])
  assert.equal(buildTitlesDraftText({ ...base, topic: '   ' }), '')
  assert.match(buildTitlesDraftText({ ...base, topic: '主题' }), /^我想给「未填写受众」写一组「主题」的标题，发在小红书。/)
  assert.match(buildTitlesDraftText({ ...base, supplement: '素材' }), /^请帮我写一组爆款标题。\n标题强度：抓人（50\/100）\n补充素材与约束：素材\n写作目标：涨粉；候选数量：5 条$/)
  assert.equal(buildTitlesDraftText({ ...base, product: { id: 'p', label: '产品' } }).split('\n')[1], '标题强度：抓人（50/100）')
})

test('manual title edits keep trim/duplicate/empty rules and AI merge semantics', () => {
  const items = [{ id: 't1', text: '已有标题', origin: 'manual' }]
  const empty = appendTitleItem(items, '   ', 't2', 20)
  assert.equal(empty.error, 'empty')
  assert.deepEqual(empty.items, items)
  const duplicate = appendTitleItem(items, ' 已有标题 ', 't2', 20)
  assert.equal(duplicate.error, 'duplicate')
  assert.deepEqual(duplicate.items, items)
  const added = appendTitleItem(items, ' 第二条 ', 't2', 4)
  assert.equal(added.error, null)
  assert.deepEqual(added.items, [...items, { id: 't2', text: '第二条' }])
  // maxLen slices after trim on append, mirroring the page handler.
  const sliced = appendTitleItem(items, '123456', 't2', 4)
  assert.equal(sliced.items[1].text, '1234')

  const edited = updateTitleItem([{ id: 't1', text: '旧', origin: 'ai' }], 't1', ' 新标题 ')
  assert.equal(edited.error, null)
  assert.deepEqual(edited.items, [{ id: 't1', text: '新标题' }])
  assert.equal(updateTitleItem(items, 't1', '  ').error, 'empty')
  assert.deepEqual(removeTitleItem(added.items, 't1').map((item) => item.id), ['t2'])

  const generated = [
    { id: 'g1', text: 'AI 新一', origin: 'ai' },
    { id: 'g2', text: 'AI 新二', origin: 'ai' },
  ]
  const manualAndOldAi = [
    { id: 't1', text: '手写', origin: 'manual' },
    { id: 'old', text: '旧 AI', origin: 'ai' },
  ]
  const rewrite = mergeGeneratedTitles(manualAndOldAi, [generated[0]], 't1')
  assert.deepEqual(rewrite, {
    items: [
      { id: 't1', text: 'AI 新一', origin: 'ai' },
      { id: 'old', text: '旧 AI', origin: 'ai' },
    ],
    selectedId: 't1',
  })
  const fresh = mergeGeneratedTitles(manualAndOldAi, generated, null)
  assert.deepEqual(fresh, {
    items: [
      { id: 't1', text: '手写', origin: 'manual' },
      { id: 'g1', text: 'AI 新一', origin: 'ai' },
      { id: 'g2', text: 'AI 新二', origin: 'ai' },
    ],
    selectedId: 'g1',
  })
  // Unknown rewrite target falls back to fresh-generation merge.
  assert.equal(mergeGeneratedTitles(items, generated, 'missing').selectedId, 'g1')
})
