/**
 * P1 建立人设：persona:intro 结果解码、来源判定与确认前校验纯函数回归。
 * 只导入纯模块并构造合成结果，不启动浏览器、不连接宿主、不读写真实存储。
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  INTRO_FIELD_KEYS,
  buildIntroEvidence,
  decodeIntroOutcome,
  introGroupConfirmError,
  introSourceFor,
  isIntroPending,
  pendingIntroLabels,
  resolveIntroSources,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/intro.ts'
import {
  INTRO_FIELD_LABELS,
  INTRO_SOURCE_FROM_USER,
  INTRO_SOURCE_SUGGESTED,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/options.ts'

const KEYS = ['所属行业', '职业身份', '核心产品/服务', '业务特色', '年龄段', '客户单次消费水平', '地域', '职业特征', '现状', '困扰', '需求', '障碍']
const PROFILE_KEYS = [
  'industry', 'role', 'products', 'primaryBusiness', 'ageRange', 'priceRange',
  'regions', 'targetClients', 'clientSituations', 'clientPainPoints', 'audiences', 'clientObstacles',
]

test('INTRO_FIELD_KEYS 与 INTRO_GROUPS 三组 12 项固定顺序一致', () => {
  assert.deepEqual(INTRO_FIELD_LABELS, KEYS)
  assert.deepEqual(INTRO_FIELD_KEYS, PROFILE_KEYS)
  assert.equal(INTRO_FIELD_KEYS.length, 12)
})

test('items 非空时按固定顺序逐项映射 12 条文本，不再拼回 JSON 解析', () => {
  const items = KEYS.map((key, index) => ({ text: ` 合成值${index + 1}（${key}） ` }))
  const result = decodeIntroOutcome({ items, text: '{"不是":"旧版 JSON"}' })
  assert.equal(result.ok, true)
  assert.equal(result.legacy, false)
  assert.deepEqual(result.values, KEYS.map((key, index) => `合成值${index + 1}（${key}）`))
  // 顺序完全由固定字段序决定，不依赖 item.id 或文本内容中的字段名。
  assert.deepEqual(result.values[0], `合成值1（${KEYS[0]}）`)
  assert.deepEqual(result.values[11], `合成值12（${KEYS[11]}）`)
})

test('items 数量或形状不合法时保留原档案、给出明确错误，不写半套也不回退 text', () => {
  const validItems = KEYS.map((_, index) => ({ text: `合法值${index + 1}` }))
  const legacyJson = JSON.stringify(Object.fromEntries(KEYS.map((key, index) => [key, `旧版值${index + 1}`])))

  const tooFew = decodeIntroOutcome({ items: validItems.slice(0, 11), text: legacyJson })
  assert.equal(tooFew.ok, false)
  assert.match(tooFew.error, /12/)
  assert.match(tooFew.error, /实际收到 11/)
  assert.match(tooFew.error, /保持不变/)

  const tooMany = decodeIntroOutcome({ items: [...validItems, { text: '多出来' }], text: legacyJson })
  assert.equal(tooMany.ok, false)
  assert.match(tooMany.error, /实际收到 13/)

  const blankItem = validItems.map((item, index) => (index === 4 ? { text: '   ' } : item))
  const blank = decodeIntroOutcome({ items: blankItem, text: legacyJson })
  assert.equal(blank.ok, false)
  assert.match(blank.error, /第 5 项/)
  assert.match(blank.error, /年龄段/)
  assert.match(blank.error, /保持不变/)

  const nonStringItem = validItems.map((item, index) => (index === 0 ? { text: 42 } : item))
  const nonString = decodeIntroOutcome({ items: nonStringItem, text: legacyJson })
  assert.equal(nonString.ok, false)
  assert.match(nonString.error, /第 1 项/)
  assert.match(nonString.error, /缺少文本/)

  const missingText = validItems.map((item, index) => (index === 2 ? {} : item))
  assert.equal(decodeIntroOutcome({ items: missingText, text: legacyJson }).ok, false)
  assert.equal(decodeIntroOutcome({ items: 'bad', text: legacyJson }).ok, false)
  assert.equal(decodeIntroOutcome({ items: validItems.map(() => null) }).ok, false)
})

test('仅当 items 为空或缺失时才回退旧版 JSON 文本，且同样要求恰好 12 个约定字段', () => {
  const legacy = Object.fromEntries(KEYS.map((key, index) => [key, ` 旧版值${index + 1} `]))
  const legacyText = JSON.stringify(legacy)
  for (const items of [undefined, null, []]) {
    const result = decodeIntroOutcome({ items, text: legacyText })
    assert.equal(result.ok, true)
    assert.equal(result.legacy, true)
    assert.deepEqual(result.values, KEYS.map((_, index) => `旧版值${index + 1}`))
  }

  const missingKey = { ...legacy }
  delete missingKey['障碍']
  const missing = decodeIntroOutcome({ text: JSON.stringify(missingKey) })
  assert.equal(missing.ok, false)
  assert.match(missing.error, /12 个约定字段/)
  assert.match(missing.error, /保持不变/)

  const extraKey = { ...legacy, 额外: '多一个' }
  assert.equal(decodeIntroOutcome({ text: JSON.stringify(extraKey) }).ok, false)

  const wrongType = { ...legacy, 需求: 123 }
  const wrong = decodeIntroOutcome({ text: JSON.stringify(wrongType) })
  assert.equal(wrong.ok, false)
  assert.match(wrong.error, /「需求」不是文本/)

  for (const text of ['', '   ', 'not json', '[]', 'null', '"字符串"', '{}{}']) {
    const bad = decodeIntroOutcome({ items: [], text })
    assert.equal(bad.ok, false, `旧版 text 应为非法：${text}`)
    assert.match(bad.error, /保持不变/)
  }
  assert.equal(decodeIntroOutcome({}).ok, false)
  assert.equal(decodeIntroOutcome(null).ok, false)
})

test('待补充判定：空白或以「待补充」开头都不计真实信息', () => {
  for (const pending of ['', '   ', '待补充', '待补充：缺少行业证据', '  待补充：缺少证据', '待补充缺少证据']) {
    assert.equal(isIntroPending(pending), true, `应视为待补充：${pending}`)
  }
  for (const filled of ['茶店店长', '附近上班族', '已核实待补充', '暂无补充说明', '35-45 岁', '待核实：附近上班族为主的推测']) {
    assert.equal(isIntroPending(filled), false, `不应视为待补充：${filled}`)
  }
  assert.equal(isIntroPending(null), true)
  assert.equal(isIntroPending(undefined), true)
})

test('来源判定：只有能在本次介绍或已确认材料中找到依据的值才标来自用户', () => {
  const intro = '我是茶店店长，主要帮附近上班族选茶。'
  assert.equal(introSourceFor('茶店店长', intro), INTRO_SOURCE_FROM_USER)
  assert.equal(introSourceFor('附近上班族', [intro, '已确认材料']), INTRO_SOURCE_FROM_USER)
  assert.equal(introSourceFor('茶店店长，附近上班族', intro), INTRO_SOURCE_FROM_USER)
  assert.equal(introSourceFor('35-45 岁', intro), INTRO_SOURCE_SUGGESTED)
  assert.equal(introSourceFor('茶店店长，年入百万', intro), INTRO_SOURCE_SUGGESTED)
  assert.equal(introSourceFor('茶店店长', ''), INTRO_SOURCE_SUGGESTED)
  // 待补充不得标为来自用户。
  assert.equal(introSourceFor('待补充：缺少行业证据', intro), '')
  assert.equal(introSourceFor('', intro), '')
  assert.notEqual(introSourceFor('待补充：缺少行业证据', intro), INTRO_SOURCE_FROM_USER)
})

test('resolveIntroSources 与 buildIntroEvidence 复用固定顺序和已确认材料边界', () => {
  const values = ['茶店店长', '内容创作者', '待补充：缺少产品证据', '附近上班族选茶']
  const sources = resolveIntroSources(values, '我是茶店店长，主要帮附近上班族选茶。')
  assert.deepEqual(sources, [
    INTRO_SOURCE_FROM_USER, INTRO_SOURCE_SUGGESTED, '', INTRO_SOURCE_FROM_USER,
  ])

  const profile = {
    industry: '茶叶零售',
    role: '茶店店长',
    products: '待补充：缺少产品证据',
    primaryBusiness: '没确认的不算依据',
    ageRange: '30-40岁',
  }
  const confirmed = [true, true, true, false, true]
  const evidence = buildIntroEvidence('我只是随便说说', profile, confirmed)
  assert.ok(evidence.includes('我只是随便说说'))
  assert.ok(evidence.includes('茶叶零售'))
  assert.ok(evidence.includes('茶店店长'))
  assert.ok(evidence.includes('30-40岁'))
  assert.equal(evidence.includes('待补充：缺少产品证据'), false)
  assert.equal(evidence.includes('没确认的不算依据'), false)
  assert.equal(buildIntroEvidence('  ', profile, []), '')

  // 明确选入的资料正文也属于「已确认材料」，可作来源依据。
  const withMaterial = buildIntroEvidence('我是茶店店长。', {}, [], ['门店位于杭州西湖区，主打明前龙井。'])
  assert.ok(withMaterial.includes('我是茶店店长。'))
  assert.ok(withMaterial.includes('门店位于杭州西湖区'))
  assert.equal(introSourceFor('西湖区', withMaterial), INTRO_SOURCE_FROM_USER)
  assert.equal(introSourceFor('明前龙井', withMaterial), INTRO_SOURCE_FROM_USER)
  assert.equal(introSourceFor('年入百万', withMaterial), INTRO_SOURCE_SUGGESTED)
})

test('确认一组前拒绝空白或待补充项并给出中文提示', () => {
  const approved = ['茶叶零售', '茶店店长', '春茶礼盒', '产地直采']
  assert.equal(introGroupConfirmError(approved), '')
  assert.deepEqual(pendingIntroLabels(approved), [])

  const withPending = ['茶叶零售', '待补充：缺少身份证据', '', '产地直采']
  assert.deepEqual(pendingIntroLabels(withPending), ['职业身份', '核心产品/服务'])
  const error = introGroupConfirmError(withPending)
  assert.match(error, /请先补齐本组再确认/)
  assert.match(error, /职业身份/)
  assert.match(error, /核心产品\/服务/)
  assert.match(error, /待补充/)
  assert.equal(error.includes('所属行业'), false)
  assert.equal(error.includes('业务特色'), false)

  const onlyBlank = introGroupConfirmError([' ', '  ', '', '\n'])
  assert.match(onlyBlank, /所属行业/)
  assert.match(onlyBlank, /业务特色/)

  const custom = introGroupConfirmError(['ok', '待补充', 'ok', 'ok'], ['甲', '乙', '丙', '丁'])
  assert.match(custom, /乙/)
  assert.match(custom, /待补充/)
})
