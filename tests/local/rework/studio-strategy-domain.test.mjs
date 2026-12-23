import test from 'node:test'
import assert from 'node:assert/strict'
import { strategyDomain } from '../../../shared/studio-domains/strategy.ts'

const persona = { redlines: '不承诺整理后的效果', positioning: '帮助新手规划通勤收纳', packaging: '分享装备选择心得', audience: '背包通勤的职场新人', advantages: '可用真实收纳演示讲解' }
const productText = '轻量杯身，350ml 容量，可拆杯盖'
const points = [
  {suggestion: '让读者对照包内空间选杯', quote: '350ml 容量'},
  {suggestion: '示范杯盖拆装步骤', quote: '可拆杯盖'},
  {suggestion: '建议实测空杯重量', quote: '轻量杯身'},
]
const chapters = Object.fromEntries(Array.from({length: 6}, (_, i) => [`chapter-${6-i}`, `第${6-i}章建议先访谈通勤人群，再确认需求。`]))

test('strategy: all actions use closed object schemas and declare required fields', () => {
  assert.equal(Object.keys(strategyDomain).length, 10)
  for (const {inputs,required,validate} of Object.values(strategyDomain)) {
    assert.ok(required.length && required.every(k => inputs.includes(k)))
    assert.equal(inputs.length, new Set(inputs).size)
    for (const invalid of ['完成', null, [], {error:'材料不足'}, {text:'没有结构'}]) {
      assert.throws(() => validate(invalid, {}), /INVALID_OUTPUT/)
    }
  }
})

test('persona: fixed module order despite shuffled output and no silent remapping', () => {
  const {validate} = strategyDomain['persona:generate']
  assert.deepEqual(validate(persona, {}), [persona.advantages,persona.audience,persona.positioning,persona.packaging,persona.redlines])
  for (const invalid of [{...persona, name:'多一个字段'}, {...persona,packaging:persona.advantages+'！'}, {...persona,audience:' '}]) {
    assert.throws(() => validate(invalid, {}), /INVALID_OUTPUT/)
  }
})

test('persona:intro: exact 12 ordered Chinese fields with bounded length', () => {
  const {validate} = strategyDomain['persona:intro']
  const keys = ['所属行业','职业身份','核心产品/服务','业务特色','年龄段','客户单次消费水平','地域','职业特征','现状','困扰','需求','障碍']
  const card = Object.fromEntries(keys.map((key, i) => [key, `待补充：缺少第${i + 1}项证据`]))
  assert.deepEqual(validate(card, {}), Object.values(card))
  const missing = {...card}; delete missing['障碍']
  for (const invalid of [{...card, 备注:'多一个字段'}, missing, {...card, 需求:'一'}, {...card, 需求:'甲'.repeat(4001)}]) {
    assert.throws(() => validate(invalid, {}), /INVALID_OUTPUT/)
  }
})

test('persona: rewrite requires the original module, keys and a substantive change', () => {
  const {validate} = strategyDomain['persona:rewrite']
  const input = {targetItemId:'advantages',targetText:JSON.stringify({真实优势:'整理背包',可放大的竞争力:'讲解收纳'})}
  const result = {moduleId:'advantages',fields:{可放大的竞争力:'演示收纳',真实优势:'整理通勤包'}}
  assert.deepEqual(validate(result,input), ['整理通勤包','演示收纳'])
  for (const invalid of [{...result,moduleId:'audience'}, {...result,fields:{真实优势:'单条建议'}}, {...result,fields:{真实优势:'整理背包！',可放大的竞争力:'讲解收纳'}}]) {
    assert.throws(() => validate(invalid,input), /INVALID_OUTPUT/)
  }
})

test('selling points: suggestions are distinct from verbatim evidence, not invented endorsements', () => {
  const {validate} = strategyDomain['product-hub:generate']
  assert.deepEqual(validate({points},{productText}), points.map(p=>`建议：${p.suggestion}\n原文：${p.quote}`))
  for (const invalid of [points.slice(1), [...points, points[0]], [...points,{...points[1],quote:'市场第一'}], [...points,{suggestion:'增加新说法',quote:'轻量\n杯身'}]]) {
    assert.throws(() => validate({points:invalid},{productText}), /INVALID_OUTPUT/)
  }
})

test('position: six unique chapters in order; rewrite only the requested chapter', () => {
  const {validate} = strategyDomain['position:generate']
  const sections = validate(chapters,{})
  assert.deepEqual(sections, Object.values(chapters).reverse())
  assert.throws(()=>validate({...chapters,'chapter-6':sections[0]},{}), /INVALID_OUTPUT/)
  const rewrite = strategyDomain['position:rewrite'].validate
  const input = {targetItemId:'chapter-1',targetText:sections[0]}
  const result = {chapterId:'chapter-1',content:'建议从携带场景入手，进一步验证杯盖密封情况。'}
  assert.deepEqual(rewrite(result,input), [result.content])
  for (const invalid of [{...result,chapterId:'chapter-2'}, {...result,content:sections[0]}, {...result,content:'## 标题\n'+result.content}]) {
    assert.throws(()=>rewrite(invalid,input), /INVALID_OUTPUT/)
  }
})
