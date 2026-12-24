/**
 * 合规审核规则/词库/引擎/报告等价保护。
 * 冻结的摘要与规则正则来自重构前原实现（2026-12-24），不依赖浏览器或真实模型。
 * Run: node --experimental-strip-types --test tests/local/rework/legal-review-equivalence.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { buildRules, findIssues } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/rules.ts'
import { LEXICON_CATEGORIES, COMPILED_LEXICON, groupNames, lexicon, healthTerms } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/lexicon.ts'
import { reviewEngine } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/review-engine.ts'
import { buildReviewReport } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/report.ts'
import { sample, products, initial, groupLabels } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/model.ts'

const hash = (value) =>
  createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex')

const LEGACY = {
  lexiconDigest: 'c7b6652523f76aefd0513fd5d495325312b9e92802975099f6cf2c4826bf45b7',
  patternDigest: '3727e72b8d26d2f069f6af620ca42bcc8e6fa37909f9972fd1965782c8283e51',
  matrixDigest: '4bb16d3146f05adaaed0ffed9bc5caa261ba0a404e5be9d96730511a9d627a1d',
  engineDigest: '2868fdf39f9cb56d968250e72ce5149ed76a455eb594d95b2e505eb2ac9079e9',
  reports: {
    tea0: '8653a10cab43ba319f580ff1000631a0d6caca8ad64bf4f3d36936fcd5298dfb',
    tea1: '2e3bffc5a22cb9e8e2b01ad48fb0900c8b6c3d971db7b68b589cea5ac839286f',
    vitamin0: '4f24c4c987a080db87f01b01027e0d3908a56650c395096d60d1a3c447a3d94f',
    course0: 'abde24fc64e95ed05883d3956531add4cadfcd9f095480ac0b970268a5dc5ac3',
  },
}

const LEGACY_PATTERNS = [
  '治愈|根治|治疗|预防疾病|治失眠|替代药物|停药|抗癌|包治|逆转糖尿病|药到病除|代替吃药|治疗失眠|治好|消炎止痛',
  '(?:增强|提高|提升|调节|改善|加强)(?:人体|身体|自身)?免疫力|改善睡眠|促进睡眠|助眠|降(?:低)?(?:血糖|血压|血脂|三高)|调节血糖|祛湿|养胃|排毒|瘦身|减肥|保护肝脏|缓解疲劳|补气血|降压|控糖',
  '无副作用|没有副作用|\\d+天见效|[一二三四五六七八九十]+天见效|立刻见效|百分百有效|100%有效|人人适用|老少皆宜|绝对安全|吃了就瘦',
  '医生推荐|专家推荐|院士推荐|临床证实|医学证明|研究表明|实验表明|医师推荐',
  '全网最低价?|全网最便宜|全网第一|销量冠军|行业第一|全国第一|史上最低|最低价|第一品牌|世界第一',
  '保证学会|包教包会|保证赚钱|稳赚|零风险|绝对有效|保证有效|最高级|国家级|顶级|最好的?|最佳|100%成功|百分百成功|保证通过|百分之百有效',
  '加(?:我|我的)?(?:微信|微|好友|v信|V信)|微信号|私信.{0,8}(?:下单|付款|链接|微信)|扫码.{0,6}(?:加|下单|进群)|直接转账|线下交易|私下转账|加群下单|主页.{0,6}联系',
  '点赞.{0,6}(?:送|抽奖|领取)|关注.{0,6}(?:送|领取|领奖)|转发.{0,6}(?:送|领奖|抽奖)',
  '原料研究|原料.{0,10}(研究|实验|功效)|含有.{0,16}(所以|因此|就能)|动物实验|细胞实验|体外实验|药典|本草纲目|药食同源.{0,8}(效果|有效|疗效|功能)',
  '亲测有效|患者自述|用户反馈|喝前喝后|吃前吃后|服用前后|前后对比|见证效果|瘦了.{0,4}[斤公斤]|好评率.{0,5}%',
  '有效率|临床试验|人体试验|\\d+(?:\\.\\d+)?[%％].{0,8}(用户|患者|受试者|有效|改善)',
]

const CURATED = [
  '这款产品能治愈糖尿病。',
  '这是普通食品，不能宣称增强免疫力。',
  '我们保证三天见效，人人适用。',
  '医生推荐这款，临床证实有效。',
  '全网最低价，销量第一。',
  '零基础也包教包会，保证赚钱。',
  '加我微信，私信下单，扫码进群。',
  '点赞抽奖，关注送礼。',
  '原料研究表明有效，动物实验显示功效。',
  '亲测有效，喝前喝后对比。',
  '临床试验证明有效率98%。',
  '今天全网最低价。',
  '加我微信，直接转账下单更便宜。',
  '零基础也保证学会！',
  '每天一杯，帮你增强免疫力。',
  '这款产品有绝对安全、无副作用、立刻见效。',
  '百分之百有效，保证通过，最高级。',
  '好评率99%，瘦了3斤，患者自述。',
  '研究表明，实验表明，医学证明。',
  '关注领取奖品，转发抽奖，点赞送福利。',
]

const canonHit = (rule) => [
  rule.group,
  rule.title,
  rule.pattern?.source ?? null,
  rule.pattern?.flags ?? null,
  rule.highRisk,
  rule.advice,
  rule.evidence,
  rule.sourceUrl ?? null,
]

const canonIssue = (issue) => [
  issue.start,
  issue.end,
  issue.sentence,
  issue.caution,
  issue.suggestion,
  issue.high,
  issue.hits.map(canonHit),
]

test('词库保持 8 个具名分类、逐字词条与编译顺序不变', () => {
  assert.deepEqual(
    LEXICON_CATEGORIES.map((category) => [category.id, category.name, category.words.length]),
    [
      ['disease-treatment', '疾病治疗类', 70],
      ['health-function-claims', '保健功能声称类', 60],
      ['tcm-effects-constitution', '中医功效与体质类', 64],
      ['exaggerated-absolute', '夸大绝对化类', 43],
      ['ingredient-identity', '原料身份与概念混淆类', 32],
      ['population-endorsement', '人群/机构/背书类', 22],
      ['data-research-citation', '数据与研究引用类', 25],
      ['platform-marketing', '平台营销话术类', 23],
    ],
  )
  assert.equal(
    hash(LEXICON_CATEGORIES.map((category) => [category.name, [...category.words]])),
    LEGACY.lexiconDigest,
    '词条逐字与旧 wordGroups 等价',
  )
  assert.deepEqual(groupNames, LEXICON_CATEGORIES.map((category) => category.name))
  assert.deepEqual(COMPILED_LEXICON.map((category) => category.id), LEXICON_CATEGORIES.map((category) => category.id))
  assert.equal(lexicon.length, 8)
  assert.ok(
    lexicon.every(
      (pattern, index) =>
        pattern.flags === 'i' && pattern.source === new RegExp(LEXICON_CATEGORIES[index].words.join('|'), 'i').source,
    ),
  )
  assert.equal(
    healthTerms.source,
    '保健食品|药食同源|免疫力|血糖|血脂|血压|睡眠|失眠|减肥|瘦身|降三高|治愈|根治|治疗|祛湿|排毒|养胃|胶囊|黄芪|疗效|花草茶|脂肪肝|降压|疾病|抗癌|缓解疼痛',
  )
})

test('规则使用稳定 ID 与具名字段，11 条正则顺序/源码与旧规则等价', () => {
  const rules = buildRules(0, '普通食品')
  assert.equal(rules.length, 11)
  assert.deepEqual(
    rules.map((rule) => rule.id),
    [
      'health.disease-treatment',
      'health.health-function',
      'health.effect-safety-guarantee',
      'health.professional-endorsement',
      'ad.price-or-ranking-basis',
      'ad.absolute-or-result-guarantee',
      'platform.off-site-transaction',
      'platform.interaction-condition',
      'health.ingredient-research-to-product',
      'health.experience-comparison',
      'health.research-data-sample',
    ],
  )
  assert.deepEqual(rules.map((rule) => rule.pattern.source), LEGACY_PATTERNS)
  assert.ok(rules.every((rule) => rule.pattern.flags === '' && rule.title && rule.advice && rule.evidence && rule.group))
  assert.equal(hash(rules.map((rule) => [rule.pattern.source, rule.pattern.flags])), LEGACY.patternDigest)
  assert.equal(rules[1].highRisk, true, '普通食品的保健功能规则保持高优先级')
  assert.equal(rules[1].sourceUrl, 'https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/tssps/art/2023/art_5b42f4a552f644ffa556ab431f68b262.html')
  const supplement = buildRules(0, '保健食品')
  assert.equal(supplement[1].title, '核对批准的保健功能')
  assert.equal(supplement[1].highRisk, false)
  assert.equal(supplement[1].sourceUrl, 'https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/fgs/art/2023/art_4ca076ac0eeb4a9e9204e0cee26e359b.html')
  assert.equal(buildRules(0, '类别待确认')[1].title, '核对产品身份和功效依据')
})

test('同组合成样稿在规则/词库/开关组合矩阵下与旧实现输出摘要一致', () => {
  const words = LEXICON_CATEGORIES.flatMap((category) => category.words).map((word) => '测试：' + word + '。')
  const sentences = [...new Set([...CURATED, ...words])]
  assert.equal(sentences.length, 359)
  const configs = [
    { product: null, active: 0, id: '普通食品', healthOn: true, enabled: { 大健康: true, 平台: true, 通用广告: true } },
    { product: null, active: 1, id: '普通食品', healthOn: false, enabled: { 大健康: true, 平台: true, 通用广告: true } },
    { product: null, active: 0, id: '普通食品', healthOn: true, enabled: { 大健康: false, 平台: false, 通用广告: true } },
    { product: null, active: 2, id: '保健食品', healthOn: true, enabled: { 大健康: false, 平台: true, 通用广告: false } },
  ]
  const matrix = sentences.map((sentence) =>
    configs.map((config) =>
      findIssues(sentence, sentence, config.active, config.product, config.id, config.healthOn, config.enabled).map(canonIssue),
    ),
  )
  assert.equal(hash(matrix), LEGACY.matrixDigest)
})

test('引擎结果投影（健康开关/类别/平台/备注/检查项）保持旧摘要一致', () => {
  const variants = [
    sample(0),
    sample(1),
    sample(2),
    { ...sample(0), manualHealth: false },
    { ...sample(0), platformCheck: false, adCheck: false, manualHealth: true },
    { ...sample(1), category: '其他健康产品', product: null },
    { ...sample(1), category: '营养补充剂', legal: '保健食品' },
    { ...sample(0), category: '类别待确认', product: null },
    { ...initial, title: '', body: '普通内容。', manualHealth: null },
    { ...sample(0), product: ['自选茶', '普通食品'], notes: '' },
  ]
  const texts = ['', '普通内容。', '每天一杯，帮你增强免疫力。', '治愈，根治，降三高。', '加我微信。']
  const cases = []
  for (const [i, form] of variants.entries()) {
    for (const active of [0, 1, 3]) {
      const engine = reviewEngine(form, active)
      for (const text of [engine.original, ...texts]) {
        const hits = engine.scan(text)
        cases.push({
          i,
          active,
          text,
          original: engine.original,
          settings: engine.settings,
          reason: engine.reason(text),
          health: engine.health(text),
          identity: engine.identity(),
          healthGuide: engine.healthGuide(),
          changes: engine.changes(hits),
          checks: engine.checks(),
          groups: Object.keys(groupLabels).map((key) => [key, engine.groupState(key, hits, text), engine.enabledGroup(key, text)]),
          healthItems: engine.healthItems(text),
        })
      }
    }
  }
  assert.equal(hash(cases), LEGACY.engineDigest)
})

test('复检记录全文与旧 report 下载内容逐字一致', () => {
  const cases = [
    ['tea0', sample(0), 0],
    ['tea1', sample(0), 1],
    ['vitamin0', sample(1), 0],
    ['course0', sample(2), 0],
  ]
  for (const [key, form, active] of cases) {
    const engine = reviewEngine(form, active)
    const hits = engine.scan(engine.original)
    const report = buildReviewReport(engine, engine.original, hits)
    assert.equal(hash(report), LEGACY.reports[key], `${key} 报告全文等价`)
    assert.ok(report.startsWith(engine.channel + '\n\n'))
    assert.ok(report.includes('本地文字预审，未核验现行平台规则，不代表通过。'))
    assert.ok(report.includes('\n\n原稿\n\n' + engine.original + '\n\n当前稿\n\n' + engine.original))
  }
})

test('合成茶饮样稿的逐句命中快照保持不变', () => {
  const engine = reviewEngine(sample(0), 0)
  const snapshot = engine.scan(engine.original).map((issue) => ({
    start: issue.start,
    end: issue.end,
    sentence: issue.sentence,
    high: issue.high,
    caution: issue.caution,
    suggestion: issue.suggestion,
    hits: issue.hits.map((rule) => [rule.group, rule.title]),
  }))
  assert.deepEqual(snapshot, [
    {
      start: 36,
      end: 49,
      sentence: '每天一杯，帮你增强免疫力。',
      high: true,
      caution: false,
      suggestion: '这是我下午常喝的一款茶。',
      hits: [['大健康', '普通食品涉及保健功能']],
    },
    {
      start: 50,
      end: 58,
      sentence: '今天全网最低价。',
      high: false,
      caution: false,
      suggestion: '购买前请先核对实际价格。',
      hits: [['通用广告', '价格或排名依据不足']],
    },
    {
      start: 59,
      end: 74,
      sentence: '加我微信，直接转账下单更便宜。',
      high: false,
      caution: false,
      suggestion: '请先核对商品或服务信息，再决定是否购买。',
      hits: [['平台', '可能引导站外交易']],
    },
  ])
  assert.equal(products.length, 3)
})
