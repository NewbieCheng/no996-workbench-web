/**
 * A2 人设拆分回归：验证 P1 静态配置/示例/种子卡与 P2 纯逻辑模块保持拆分前行为。
 *
 * 纯模块直接以 Node 类型擦除加载，不编译页面、不连接宿主或网络；
 * 所有数据均为合成草稿/示例，不触碰真实档案、知识库或记忆库。
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import * as options from '../../../plugins/workbench-brand/src/client/studios/restored/persona/options.ts'
import * as examples from '../../../plugins/workbench-brand/src/client/studios/restored/persona/examples.ts'
import * as draft from '../../../plugins/workbench-brand/src/client/studios/restored/persona/draft.ts'
import * as candidates from '../../../plugins/workbench-brand/src/client/studios/restored/persona/candidates.ts'
import * as archive from '../../../plugins/workbench-brand/src/client/studios/restored/persona/archive.ts'
import * as proposal from '../../../plugins/workbench-brand/src/client/studios/restored/persona/proposal.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const personaDir = resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/persona')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const sha256 = (value) => createHash('sha256').update(value).digest('hex')
const hashJson = (value) => sha256(JSON.stringify(value))

const SEED0 = examples.PERSONA_SEED_CARDS[0].draft

test('P1 静态配置、选项、步骤与示例种子与拆分前快照一致', () => {
  // 拆分前从 persona.tsx 原实现直接计算的快照哈希，覆盖值、顺序与默认标记。
  assert.equal(hashJson(examples.PERSONA_SEED_CARDS), 'cc414f31b18f2b051d1fd715136b9883c9c82059b0e6e6b4adc7642fe67a7ffe')
  assert.equal(hashJson(draft.emptyDraft()), '54b6d9ed6cfc562381e2010d83ad4f4d3e1bd6f552fb53ff38c5338a5675c25a')
  assert.equal(hashJson(draft.emptyModuleValues()), '9fd54523a0e6c95e06bd944d198517cb6dbc38e10feb3550d614bd9975f64fdd')
  assert.equal(hashJson(examples.EXAMPLE_DRAFT), '308fb392020b4feaee9de1dac47eaafdc246b36816227f872cb6ccd748b15b48')
  assert.equal(
    hashJson({
      POSITIONING_IDS: options.POSITIONING_IDS,
      POSITIONING_LABELS: options.POSITIONING_LABELS,
      PACKAGING_IDS: options.PACKAGING_IDS,
      PACKAGING_LABELS: options.PACKAGING_LABELS,
      POSITIONING_FIELDS: options.POSITIONING_FIELDS,
      PACKAGING_FIELDS: options.PACKAGING_FIELDS,
      AUDIENCE_FIELDS: options.AUDIENCE_FIELDS,
      ADVANTAGE_FIELDS: options.ADVANTAGE_FIELDS,
      REDLINE_FIELDS: options.REDLINE_FIELDS,
      MODULE_DEFS: options.MODULE_DEFS,
      SIMPLE_STEPS: options.SIMPLE_STEPS,
      ADVANCED_STEPS: options.ADVANCED_STEPS,
      INDUSTRY_OPTIONS: options.INDUSTRY_OPTIONS,
      ROLE_OPTIONS: options.ROLE_OPTIONS,
      ACCOUNT_GOALS: options.ACCOUNT_GOALS,
      PAID_STATUS_OPTIONS: options.PAID_STATUS_OPTIONS,
      INTRO_GROUPS: options.INTRO_GROUPS,
      INTRO_FIELD_LABELS: options.INTRO_FIELD_LABELS,
    }),
    '4b1b379050f5722eecd24e0eb498fde5e2d6574993d78afca9acf86f739f83e1',
  )

  assert.deepEqual(options.POSITIONING_IDS, ['A', 'B', 'C'])
  assert.deepEqual(options.PACKAGING_IDS, ['professional', 'warm', 'differentiated'])
  assert.deepEqual(options.MODULE_DEFS.map((def) => [def.id, def.num, def.title]), [
    ['advantages', '01', '人物优势'],
    ['audience', '02', '目标人群与需求'],
    ['positioning', '03', '人设定位方案'],
    ['packaging', '04', '账号包装建议'],
    ['redlines', '05', '禁止事项与表达红线'],
  ])
  assert.deepEqual(options.MODULE_DEFS[0].fields, ['真实优势', '可放大的竞争力'])
  assert.deepEqual(options.MODULE_DEFS[1].fields, ['核心客户', '典型场景', '三大痛点', '当前替代方案及其不足', '购买动机'])
  assert.deepEqual(options.MODULE_DEFS[2].fields, [
    '基础身份',
    '核心优势',
    '精准用户',
    '核心需求',
    '细分赛道',
    '差异化价值',
    '可信背书',
    '产品承接',
    '一句话专业定位',
    '三个人格标签',
    '一句记忆点表达',
  ])
  assert.deepEqual(options.MODULE_DEFS[3].fields, ['账号昵称建议', '账号简介', '置顶内容主题'])
  assert.deepEqual(options.MODULE_DEFS[4].fields, ['人设红线', '内容红线', '风格红线'])
  assert.deepEqual(options.SIMPLE_STEPS.map((step) => step.id), ['identity', 'business', 'edge'])
  assert.deepEqual(options.ADVANCED_STEPS.map((step) => step.id), ['identity', 'audience', 'method', 'account'])
  assert.equal(options.INDUSTRY_OPTIONS.length, 12)
  assert.equal(options.ROLE_OPTIONS.length, 10)
  assert.deepEqual(options.ACCOUNT_GOALS.map((item) => [item.value, item.label]), [
    ['consult', '获取咨询'],
    ['service', '销售服务'],
    ['product', '销售产品'],
    ['influence', '建立影响力'],
    ['other', '其他'],
  ])
  assert.deepEqual(options.PAID_STATUS_OPTIONS.map((item) => item.value), ['yes', 'none', 'unsure'])
  assert.equal(options.INTRO_GROUPS.length, 3)
  assert.equal(options.INTRO_FIELD_LABELS.length, 12)
  assert.equal(options.PROFILE_TEXT_MAX, 4000)
  assert.equal(options.INTRO_TEXT_MAX, 4000)
  assert.equal(options.MODULE_VALUE_MAX, 4000)
  assert.equal(options.MAX_PERSONA_CANDIDATES, 60)
  assert.equal(options.PERSONA_PROPOSAL_TITLE_MAX, 200)
  assert.equal(options.PERSONA_PROPOSAL_BODY_MAX, 60000)
  assert.equal(options.PERSONA_PROPOSAL_SOURCE_MAX, 20000)
  assert.equal(options.PERSONA_MEMORY_ENTITY_NAME_MAX, 80)

  assert.equal(examples.PERSONA_SEED_UPDATED_AT, Date.UTC(2026, 0, 1, 9, 0, 0))
  assert.equal(examples.PERSONA_OPENING_TITLE, '当前正在建立人设')
  assert.equal(examples.PERSONA_OPENING_CONTENT, '当前正在建立人设')
  assert.equal(examples.PERSONA_OPENING_SOURCE, '助手开场提示')
  assert.equal(
    examples.PERSONA_EXAMPLE_INTRO,
    '我是林峰博士，大健康研究院院长，也有自己的生产工厂。我们帮大健康品牌方和渠道商从零开始做产品，提供研发、生产、供应链和产品策划一体化服务。',
  )
  assert.deepEqual(
    examples.PERSONA_SEED_CARDS.map((card) => [card.id, card.name, card.versionLabel, card.isDefault]),
    [
      ['default-content', '内容表达默认人设', '默认', true],
      ['default-advisor', '专业顾问默认人设', '默认', true],
      ['preview-simple', '轻量表达预览', '简易版', false],
      ['preview-archive', '完整档案预览', '档案版', false],
      ['preview-dialogue', '对话口吻预览', '对话版', false],
    ],
  )
  assert.equal(examples.EXAMPLE_DRAFT.industry, '内容营销')
  assert.equal(examples.EXAMPLE_DRAFT.publicName, '示例名称（占位）')
  assert.equal('accountGoals' in examples.EXAMPLE_DRAFT, false, '示例草稿只覆盖示例字段')
})

test('默认草稿、模块容器与种子卡每次创建互不共享可变对象', () => {
  assert.deepEqual(Object.keys(draft.emptyDraft()), [
    'industry', 'role', 'primaryBusiness', 'targetClients', 'clientPainPoints', 'desiredImage',
    'additionalInfo', 'cases', 'taboos', 'sources', 'publicName', 'occupation', 'workExperience',
    'strengths', 'education', 'audiences', 'clientSituations', 'paidStatus', 'products', 'delivery',
    'accountGoals', 'methods', 'competitors', 'differentiation', 'platforms', 'keyword1', 'keyword2',
    'keyword3', 'contentThemes', 'personaRedlines', 'contentRedlines', 'styleRedlines',
    'memoryConfirm', 'memorySuggestion', 'ageRange', 'priceRange', 'regions', 'clientObstacles',
  ])
  const first = draft.emptyDraft()
  const second = draft.emptyDraft()
  assert.notEqual(first, second)
  assert.notEqual(first.accountGoals, second.accountGoals)
  first.accountGoals.push('consult')
  first.publicName = '本地修改'
  assert.deepEqual(second.accountGoals, [])
  assert.equal(second.publicName, '')

  const modulesA = draft.emptyModuleValues()
  const modulesB = draft.emptyModuleValues()
  assert.notEqual(modulesA, modulesB)
  assert.deepEqual(Object.keys(modulesA), ['advantages', 'audience', 'positioning', 'packaging', 'redlines'])
  for (const def of options.MODULE_DEFS) {
    assert.notEqual(modulesA[def.id], modulesB[def.id])
    assert.deepEqual(Object.keys(modulesA[def.id]), [...def.fields])
  }
  modulesA.advantages['真实优势'] = '只改第一份'
  assert.equal(modulesB.advantages['真实优势'], '')

  // 工厂每次创建独立草稿；页面加载种子后也只从规范化副本编辑，不改写种子常量本身。
  const builtA = examples.makeSeedDraft({ id: 'iso-a', profile: { publicName: '隔离甲', accountGoals: ['consult'] }, modules: { positioning: { '基础身份': '甲' } } })
  const builtB = examples.makeSeedDraft({ id: 'iso-a', profile: { publicName: '隔离甲', accountGoals: ['consult'] }, modules: { positioning: { '基础身份': '甲' } } })
  assert.deepEqual(builtA, builtB)
  assert.notEqual(builtA, builtB)
  assert.notEqual(builtA.profile, builtB.profile)
  assert.notEqual(builtA.profile.accountGoals, builtB.profile.accountGoals)
  assert.notEqual(builtA.modules, builtB.modules)
  assert.notEqual(builtA.modules.positioning, builtB.modules.positioning)
  builtA.profile.publicName = '临时改名'
  builtA.profile.accountGoals.push('other')
  builtA.modules.positioning['基础身份'] = '临时身份'
  assert.equal(builtB.profile.publicName, '隔离甲')
  assert.deepEqual(builtB.profile.accountGoals, ['consult'])
  assert.equal(builtB.modules.positioning['基础身份'], '甲')

  for (const key of ['profile', 'modules', 'accountGoals', 'materialIds']) {
    const refs = examples.PERSONA_SEED_CARDS.map((card) => key === 'accountGoals'
      ? card.draft.profile.accountGoals
      : key === 'materialIds'
        ? card.draft.materialIds
        : card.draft[key])
    assert.equal(new Set(refs).size, refs.length, `种子卡共享了 ${key} 对象`)
  }
  const seedModuleRefs = examples.PERSONA_SEED_CARDS.flatMap((card) => Object.values(card.draft.modules))
  assert.equal(new Set(seedModuleRefs).size, seedModuleRefs.length, '种子卡共享了模块字段对象')

  const raw = {
    profile: { publicName: '原始', accountGoals: ['consult'] },
    modules: { advantages: { '真实优势': '原始优势' } },
    materialIds: ['m1'],
    candidates: [{ id: 'c1', moduleId: 'advantages', field: '真实优势', text: '候选' }],
  }
  const normalizedA = draft.normalizePersonaDraft(raw)
  const normalizedB = draft.normalizePersonaDraft(raw)
  assert.notEqual(normalizedA, normalizedB)
  assert.notEqual(normalizedA.profile, raw.profile)
  assert.notEqual(normalizedA.profile.accountGoals, raw.profile.accountGoals)
  assert.notEqual(normalizedA.modules, raw.modules)
  assert.notEqual(normalizedA.modules.advantages, raw.modules.advantages)
  assert.notEqual(normalizedA.candidates, raw.candidates)
  assert.notEqual(normalizedA.materialIds, raw.materialIds)
  normalizedA.profile.publicName = '改后'
  normalizedA.profile.accountGoals.push('other')
  normalizedA.modules.advantages['真实优势'] = '改后优势'
  assert.equal(raw.profile.publicName, '原始')
  assert.deepEqual(raw.profile.accountGoals, ['consult'])
  assert.equal(raw.modules.advantages['真实优势'], '原始优势')
  assert.equal(normalizedB.profile.publicName, '原始')
})

test('上下文初值、引用格式化与步骤推进保持原行为', () => {
  assert.deepEqual(draft.initDraftFromContext(undefined), draft.emptyDraft())
  const context = {
    prefill: {
      topic: '主题', productText: '产品资料', personaText: '人设文本', goal: '目标', platform: '平台',
      params: { industry: '行业', role: '角色', audiences: '人群', materialIds: ' m1, m2，m1\nm3 unknown ' },
    },
    personas: [{ id: 'a', label: '甲' }, { id: 'b', label: '乙' }],
    products: [{ id: 'p', label: '产品' }],
    materials: [{ id: 'm1', label: '素材1' }, { id: 'm2', label: '素材2' }],
    defaultPersonaId: 'b',
    defaultProductId: 'p',
  }
  const fromContext = draft.initDraftFromContext(context)
  assert.equal(fromContext.primaryBusiness, '主题')
  assert.equal(fromContext.products, '产品资料')
  assert.equal(fromContext.occupation, '人设文本')
  assert.equal(fromContext.desiredImage, '目标')
  assert.equal(fromContext.platforms, '平台')
  assert.equal(fromContext.industry, '行业')
  assert.equal(fromContext.role, '角色')
  assert.equal(fromContext.audiences, '人群')
  assert.equal(fromContext.publicName, '')
  assert.equal(draft.initPersonaRef(context), 'b')
  assert.equal(draft.initProductRef(context), 'p')
  assert.deepEqual(draft.initMaterialIds(context), ['m1', 'm2'])
  assert.equal(draft.initPersonaRef({ ...context, prefill: { personaRefId: 'a' } }), 'a')
  assert.equal(draft.initPersonaRef({ ...context, prefill: { personaRefId: 'missing' } }), '', '显式失效引用不回退默认人设')
  assert.equal(draft.initPersonaRef({ ...context, prefill: {} }), 'b')
  assert.equal(draft.initPersonaRef({}), '')
  assert.equal(draft.initProductRef({ products: [{ id: 'p', label: 'P' }], prefill: { productRefId: 'missing' }, defaultProductId: 'p' }), '')
  assert.equal(draft.initProductRef({ products: [{ id: 'p', label: 'P' }], prefill: {}, defaultProductId: 'p' }), 'p')
  assert.equal(draft.initProductRef({}), '')
  assert.deepEqual(draft.initMaterialIds({ materials: [{ id: 'm2', label: 'M2' }], prefill: { params: { materialRefIds: 'm1, m2, m3' } } }), ['m2'])
  assert.deepEqual(draft.initMaterialIds({ prefill: { params: { materialIds: 'a, b' } } }), ['a', 'b'])
  assert.deepEqual(draft.initMaterialIds({ prefill: { params: { materialIds: 123 } } }), [])

  assert.deepEqual(draft.findRef(context.personas, 'a'), { id: 'a', label: '甲' })
  assert.equal(draft.findRef(context.personas, ''), null)
  assert.equal(draft.findRef(context.personas, 'nope'), null)
  assert.equal(draft.findRef(undefined, 'a'), null)
  assert.equal(draft.formatRef({ id: 'p', label: '产品', version: 'v1' }), '产品（ID p · 版本 v1）')
  assert.equal(draft.formatRef({ id: 'p', label: '产品' }), '产品（ID p）')

  assert.equal(draft.nextIntroGroup(Array(12).fill(false), 0), 1)
  assert.equal(draft.nextIntroGroup(Array(12).fill(false), 2), -1)
  assert.equal(draft.nextIntroGroup([true, true, true, true, false, false, false, false, false, false, false, false], 0), 1)
  assert.equal(draft.nextIntroGroup([true, true, true, true, true, true, true, true, false, false, false, false], 0), 2)
  assert.equal(draft.nextIntroGroup(Array(12).fill(true), 0), -1)
})

test('未知字段、非法值与超长文本按原上限截断或回退', () => {
  const oversized = 'x'.repeat(5000)
  const profile = draft.normalizePersonaProfile({
    industry: oversized,
    role: 42,
    publicName: ' 名称 ',
    accountGoals: ['consult', 'consult', 'bad', 7, 'consult'],
    paidStatus: 'bogus',
    memoryConfirm: 'true',
    memorySuggestion: 1,
    unknownField: '被丢弃',
  })
  assert.equal(profile.industry.length, 4000)
  assert.equal(profile.industry, 'x'.repeat(4000))
  assert.equal(profile.role, '')
  assert.equal(profile.publicName, ' 名称 ')
  assert.deepEqual(profile.accountGoals, ['consult'])
  assert.equal(profile.paidStatus, '')
  assert.equal(profile.memoryConfirm, false)
  assert.equal(profile.memorySuggestion, false)
  assert.equal('unknownField' in profile, false)
  assert.equal(draft.normalizePersonaProfile({ accountGoals: ['other', null, 'service', 'service'] }).accountGoals.join(','), 'other,service')
  assert.equal(draft.normalizePersonaProfile({ paidStatus: 'none' }).paidStatus, 'none')
  assert.equal(draft.normalizePersonaProfile({ memoryConfirm: true, memorySuggestion: true }).memoryConfirm, true)

  const emptyModules = draft.emptyModuleValues()
  for (const def of options.MODULE_DEFS) {
    assert.deepEqual(Object.keys(emptyModules[def.id]), [...def.fields])
    assert.ok(Object.values(emptyModules[def.id]).every((value) => value === ''))
  }

  const modules = draft.normalizeModuleValues({
    advantages: { '真实优势': oversized, '可放大的竞争力': 5, unknown: '丢弃' },
    audience: null,
    unknownModule: { '任意': '丢弃' },
  })
  assert.equal(modules.advantages['真实优势'].length, 4000)
  assert.equal(modules.advantages['可放大的竞争力'], '')
  assert.equal('unknown' in modules.advantages, false)
  assert.equal('unknownModule' in modules, false)
  assert.deepEqual(Object.keys(modules.audience), [...options.AUDIENCE_FIELDS])

  const candidates60 = Array.from({ length: 70 }, (_, index) => ({
    id: index % 5 === 0 ? 'same' : `id-${index}`,
    moduleId: 'advantages',
    field: '真实优势',
    text: `第${index}条`,
    selected: index % 2 === 0,
  }))
  const normalizedCandidates = candidates.normalizePersonaCandidates(candidates60)
  assert.equal(normalizedCandidates.length, 60)
  assert.equal(new Set(normalizedCandidates.map((item) => item.id)).size, 60, '重复候选 ID 必须逐个去重')
  assert.equal(normalizedCandidates[0].id, 'same')
  assert.equal(normalizedCandidates[1].id, 'id-1')
  assert.equal(normalizedCandidates[5].id, 'same-6')
  assert.equal(normalizedCandidates[0].selected, true)
  assert.equal(normalizedCandidates[1].selected, false)

  const normalizedCandidatesEdge = candidates.normalizePersonaCandidates([
    { id: ' a ', moduleId: 'positioning', field: '基础身份', text: ' 内容 ', selected: false, note: ' 备注 ' },
    { id: 'a', moduleId: 'bad', text: 'x' },
    { moduleId: 'audience', field: 'badfield', text: 'y'.repeat(5000), note: 'n'.repeat(300) },
    { moduleId: 'packaging', text: '   ' },
    { moduleId: 'redlines', field: '内容红线', text: 'v', note: '' },
  ])
  assert.equal(normalizedCandidatesEdge.length, 4, '空白文本候选被丢弃')
  assert.equal(normalizedCandidatesEdge[0].id, 'a')
  assert.equal(normalizedCandidatesEdge[0].note, '备注')
  assert.equal(normalizedCandidatesEdge[0].selected, false)
  assert.equal(normalizedCandidatesEdge[1].id, 'a-2')
  assert.equal(normalizedCandidatesEdge[1].moduleId, '')
  assert.equal(normalizedCandidatesEdge[1].field, '')
  assert.equal(normalizedCandidatesEdge[1].selected, true)
  assert.equal(normalizedCandidatesEdge[2].moduleId, 'audience')
  assert.equal(normalizedCandidatesEdge[2].field, '核心客户')
  assert.equal(normalizedCandidatesEdge[2].text.length, 4000)
  assert.equal(normalizedCandidatesEdge[2].note.length, 200)
  assert.equal('note' in normalizedCandidatesEdge[3], false)

  const testedRawDraft = {
    profile: { publicName: ' 甲 ', industry: 'i'.repeat(5000), accountGoals: ['consult', 'consult'] },
    modules: { advantages: { '真实优势': 'v' }, unknown: { x: 'y' } },
    mode: 'advanced',
    phase: 'select',
    cardId: ' card-1 ',
    temporary: true,
    assistantOpening: ' open ',
    assistantOpeningSource: ' src ',
    personaRefId: ' pref '.repeat(100),
    productRefId: 'p'.repeat(200),
    materialIds: ['m1', ' m1 ', 'm2', 'bad', 4, 'm1', 'm2', 'x'.repeat(300)],
    injectOn: true,
    selectedPositioning: 'B',
    selectedPackaging: 'warm',
    candidates: [{ id: 'c1', moduleId: 'audience', field: '核心客户', text: '客户' }],
    knowledgeDoc: { rel: 'a.md', hash: 'h', revision: 3, libraryId: 'lib' },
    memoryProposal: { proposalId: 'p', status: 'pending', title: 't' },
    intro: ' intro ',
    introConfirmed: [true, false, true],
    introSource: ['来自你的描述', 'bad', '补全示例 · 待确认', 5],
  }
  const normalizedDraft = draft.normalizePersonaDraft(testedRawDraft)
  assert.equal(hashJson(normalizedDraft), '41481aa010295d4535d4df7e635ac6b99bdfc393c09913b7d00ffa54f5008a27')
  assert.equal(normalizedDraft.profile.industry.length, 4000)
  assert.deepEqual(normalizedDraft.profile.accountGoals, ['consult'])
  assert.equal(normalizedDraft.mode, 'advanced')
  assert.equal(normalizedDraft.phase, 'select')
  assert.equal(normalizedDraft.cardId, 'card-1')
  assert.equal(normalizedDraft.assistantOpening, 'open')
  assert.equal(normalizedDraft.assistantOpeningSource, 'src')
  assert.equal(normalizedDraft.personaRefId.length, 160)
  assert.equal(normalizedDraft.productRefId.length, 160)
  assert.deepEqual(normalizedDraft.materialIds, ['m1', 'm2', 'bad', 'x'.repeat(160)])
  assert.equal(normalizedDraft.selectedPositioning, 'B')
  assert.equal(normalizedDraft.selectedPackaging, 'warm')
  assert.equal(normalizedDraft.injectOn, true)
  assert.equal(normalizedDraft.intro, ' intro ')
  assert.deepEqual(normalizedDraft.introConfirmed, [true, false, true, false, false, false, false, false, false, false, false, false])
  assert.deepEqual(normalizedDraft.introSource, ['来自你的描述', '', '补全示例 · 待确认', '', '', '', '', '', '', '', '', ''])
  assert.deepEqual(normalizedDraft.knowledgeDoc, { rel: 'a.md', hash: 'h', revision: 3, libraryId: 'lib' })
  assert.deepEqual(normalizedDraft.memoryProposal, { proposalId: 'p', status: 'pending', title: 't', entityId: '', entityName: '', createdAt: '' })

  const materialContext = { materials: [{ id: 'm1', label: 'M1' }, { id: 'm2', label: 'M2' }] }
  const manyMaterials = Array.from({ length: 55 }, (_, index) => `m${index}`)
  const capped = draft.normalizePersonaDraft({ materialIds: manyMaterials, profile: { publicName: 'many' } })
  assert.equal(capped.materialIds.length, 50)
  assert.equal(capped.materialIds[49], 'm49')
  const filtered = draft.normalizePersonaDraft({ materialIds: manyMaterials, profile: { publicName: 'many' } }, materialContext)
  assert.deepEqual(filtered.materialIds, ['m1', 'm2'])
  const deduped = draft.normalizePersonaDraft({ profile: { publicName: 'ctx' }, materialIds: ['m2', 'm1', 'm2', 'm4', 'm1', 'm2', 'm1'] }, materialContext)
  assert.deepEqual(deduped.materialIds, ['m2', 'm1'])
  assert.equal(deduped.mode, 'simple')
  assert.equal(deduped.phase, 'questionnaire')

  const fallbackDraft = draft.normalizePersonaDraft({
    mode: 'bad', phase: 'bad', selectedPositioning: 'Z', selectedPackaging: 'Z', injectOn: 'true',
    temporary: 'true', materialIds: 'm1', candidates: 'bad', introConfirmed: 'bad', introSource: 'bad',
    cardId: '   ', assistantOpening: '   ', intro: '   ',
  })
  assert.equal(fallbackDraft.mode, 'simple')
  assert.equal(fallbackDraft.phase, 'questionnaire')
  assert.equal(fallbackDraft.selectedPositioning, '')
  assert.equal(fallbackDraft.selectedPackaging, '')
  assert.equal(fallbackDraft.injectOn, false)
  assert.equal(fallbackDraft.temporary, undefined)
  assert.deepEqual(fallbackDraft.materialIds, [])
  assert.deepEqual(fallbackDraft.candidates, [])
  assert.equal(fallbackDraft.introConfirmed, undefined)
  assert.equal(fallbackDraft.introSource, undefined)
  assert.equal(fallbackDraft.cardId, undefined)
  assert.equal(fallbackDraft.assistantOpening, undefined)
  assert.equal(fallbackDraft.intro, undefined)
  assert.equal(fallbackDraft.knowledgeDoc, undefined)
  assert.equal(fallbackDraft.memoryProposal, undefined)

  const legacyFlat = draft.normalizePersonaDraft({ publicName: '旧扁平草稿', role: '旧角色' })
  assert.equal(legacyFlat.profile.publicName, '旧扁平草稿')
  assert.equal(legacyFlat.profile.role, '旧角色')
  assert.equal(hashJson(draft.normalizePersonaDraft({})), '5061c57a4305602d7962505a1789e34bae5bb960aaa915c98fec9ac60c7d5bb7')

  assert.equal(draft.normalizePersonaDraft({ intro: 'i'.repeat(5000) }).intro.length, 4000)
  assert.equal(draft.extractVerifiedKnowledgeDoc(null), null)
  assert.equal(draft.extractVerifiedKnowledgeDoc({ rel: 'a', hash: 'h', revision: -1, libraryId: 'l' }), null)
  assert.equal(draft.extractVerifiedKnowledgeDoc({ rel: 'a', hash: 'h', revision: Infinity, libraryId: 'l' }), null)
  assert.equal(draft.extractVerifiedKnowledgeDoc({ rel: 'a', hash: 'h', revision: '1', libraryId: 'l' }), null)
  assert.equal(draft.extractVerifiedKnowledgeDoc({ rel: 'a', hash: '', revision: 1, libraryId: 'l' }), null)
  const longDoc = draft.extractVerifiedKnowledgeDoc({ rel: 'r'.repeat(2000), hash: 'h'.repeat(800), revision: 2.5, libraryId: 'l'.repeat(400) })
  assert.equal(longDoc.rel.length, 1024)
  assert.equal(longDoc.hash.length, 512)
  assert.equal(longDoc.libraryId.length, 256)
  assert.equal(longDoc.revision, 2.5)

  assert.equal(draft.extractMemoryProposalReceipt({ proposalId: '', status: 'pending' }), null)
  const receipt = draft.extractMemoryProposalReceipt({ proposalId: ' p1 ', status: 'pending', title: 't'.repeat(300), entityId: ' e ', entityName: 'n'.repeat(100), createdAt: ' c '.repeat(50) })
  assert.equal(receipt.proposalId, 'p1')
  assert.equal(receipt.title.length, 200)
  assert.equal(receipt.entityId, 'e')
  assert.equal(receipt.entityName.length, 80)
  assert.equal(receipt.createdAt.length, 64)
})

test('AI 候选解析保持标签映射、回退字段顺序与 60 条上限', () => {
  assert.deepEqual(candidates.personaSkillFieldTargets(), [
    { moduleId: 'advantages', field: '可放大的竞争力' },
    { moduleId: 'audience', field: '核心客户' },
    { moduleId: 'positioning', field: '一句话专业定位' },
    { moduleId: 'packaging', field: '账号简介' },
    { moduleId: 'redlines', field: '内容红线' },
  ])
  const parsed = candidates.parsePersonaSkillCandidates({
    text: '1. 真实优势: 能做事\n2、核心客户：小团队\n- 账号简介：介绍\n* 内容红线：不夸大\n未知：忽略',
  })
  assert.deepEqual(parsed, [
    { moduleId: 'advantages', field: '真实优势', text: '能做事' },
    { moduleId: 'packaging', field: '账号简介', text: '介绍' },
    { moduleId: 'redlines', field: '内容红线', text: '不夸大' },
  ])
  assert.equal(hashJson(parsed), 'f9ca7e3fda4fc1e90e58e11cb796cfd417d828960494b9ac7e2a86f527d182c8')

  const fallback = candidates.parsePersonaSkillCandidates({
    items: [{ text: '段一' }, { text: '段二' }, { text: '段三' }, { text: '段四' }, { text: '段五' }],
  })
  assert.deepEqual(fallback, [
    { moduleId: 'advantages', field: '可放大的竞争力', text: '段一' },
    { moduleId: 'audience', field: '核心客户', text: '段二' },
    { moduleId: 'positioning', field: '一句话专业定位', text: '段三' },
    { moduleId: 'packaging', field: '账号简介', text: '段四' },
    { moduleId: 'redlines', field: '内容红线', text: '段五' },
  ])
  const itemsWin = candidates.parsePersonaSkillCandidates({
    items: [{ text: '真实优势：来自 items' }, { text: '  核心客户：  小团队  ' }, { text: '' }],
    text: '真实优势：来自 text 应忽略',
  })
  assert.deepEqual(itemsWin, [
    { moduleId: 'advantages', field: '真实优势', text: '来自 items' },
    { moduleId: 'audience', field: '核心客户', text: '小团队' },
  ])
  const manyLines = candidates.parsePersonaSkillCandidates({
    text: Array.from({ length: 70 }, (_, index) => `真实优势：第${index}条`).join('\n'),
  })
  assert.equal(manyLines.length, 60)
  assert.equal(manyLines[59].text, '第59条')
  assert.deepEqual(candidates.parsePersonaSkillCandidates({ text: '   ' }), [])
  assert.deepEqual(candidates.parsePersonaSkillCandidates({ text: '未知标签：内容\n真实优势：保留' }), [
    { moduleId: 'advantages', field: '真实优势', text: '保留' },
  ])
  const plainFallback = candidates.parsePersonaSkillCandidates({ items: [{ text: '   ' }], text: '真实优势：回退到 text' })
  assert.deepEqual(plainFallback, [{ moduleId: 'advantages', field: '真实优势', text: '回退到 text' }])
})

test('草稿进度、摘要、引用文本与存档 Markdown 与拆分前一致', () => {
  assert.equal(archive.buildPersonaArchiveMarkdown(SEED0), archive.buildPersonaArchiveMarkdown(examples.PERSONA_SEED_CARDS[0].draft))
  assert.equal(sha256(archive.buildPersonaArchiveMarkdown(SEED0)), '464f99f21c82a37a36800f66e685314394d4a9c20a3ddc45b9af573090aa192f')
  assert.equal(sha256(archive.buildPersonaArchiveMarkdown(draft.normalizePersonaDraft({}))), '3e0c5a5135a8397fac7ce899bca2bd6b074de463dfca2d141caa67248a6c3744')
  assert.equal(sha256(archive.personaReferenceText(SEED0)), 'bd29b4c336c437ae7962d5be18d81d02afc4be6fa83c8b38c1a516398f167209')
  assert.equal(sha256(archive.personaReferenceText(draft.normalizePersonaDraft({}))), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  assert.equal(sha256(archive.personaSummaryOf(SEED0)), '3cf6c99001ed14c6b32589d9b50354fa29821bd40cea592e1cbafb1b2bfcea33')
  assert.equal(sha256(archive.moduleValuesText(SEED0.modules)), '3dc9062c2ceb09e6a82e95259e6cf39c96de3f06b92a26f050c0f2bd7c7de183')
  assert.equal(sha256(archive.composeModuleMarkdown(SEED0.modules, SEED0.selectedPositioning, SEED0.selectedPackaging)), 'bd29b4c336c437ae7962d5be18d81d02afc4be6fa83c8b38c1a516398f167209')
  assert.equal(sha256(JSON.stringify(archive.personaCardProgress(SEED0))), '77647a02def10563e2c31788efa1ed84e39c0ac4e2cf121bdb1cae9fefc52fb4')
  assert.equal(archive.personaSummaryOf(SEED0), '24 项模块内容 · 定位 A · 包装 专业型')

  const emptyDraft = draft.normalizePersonaDraft({})
  assert.deepEqual(archive.personaCardProgress(emptyDraft), { filled: 0, total: 54 })
  assert.equal(archive.personaTitleOf(emptyDraft), '人设账号卡草稿')
  assert.equal(archive.personaTitleOf(draft.normalizePersonaDraft({ profile: { role: ' 顾问 ' } })), '顾问')
  assert.equal(archive.personaTitleOf(draft.normalizePersonaDraft({ profile: { industry: ' 行业 ' } })), '行业')
  assert.equal(archive.personaReferenceText(emptyDraft), '')
  assert.match(archive.formatPersonaCardTime(0), /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/)

  const withKnowledge = draft.normalizePersonaDraft({
    profile: { publicName: '带原件' },
    modules: { positioning: { '基础身份': '第一行\n第二行', '核心优势': ' x ' } },
    selectedPositioning: 'B',
    selectedPackaging: 'differentiated',
    knowledgeDoc: { rel: '01-关于我/档案.md', hash: 'h', revision: 2, libraryId: 'lib' },
  })
  const markdown = archive.buildPersonaArchiveMarkdown(withKnowledge)
  assert.ok(markdown.startsWith('# 带原件\n'))
  assert.ok(markdown.includes('## 一、人物优势'))
  assert.ok(markdown.includes('## 三、人设定位方案｜方案 B：垂直细分型'))
  assert.ok(markdown.includes('## 四、账号包装建议｜差异化型'))
  assert.ok(markdown.includes('- 基础身份：第一行\n  第二行'))
  assert.ok(markdown.includes('- 已验证知识库原件（更新前）：01-关于我/档案.md'))
  assert.ok(markdown.endsWith('\n'))
  assert.ok(archive.personaReferenceText(withKnowledge).startsWith('# 人设定位 Profile'))
  const fallbackPairs = archive.personaReferenceText(draft.normalizePersonaDraft({ profile: { publicName: '仅基础', role: '角色' } }))
  assert.equal(fallbackPairs, '仅基础\n公开姓名/昵称：仅基础\n职业身份：角色')

  const sanitizedName = archive.personaArchiveDefaultName('  my/card:name*?"<>|\r\n  ', 'fallback')
  assert.equal(sanitizedName.startsWith('my_card_name'), true)
  assert.equal(/[\\/:*?"<>|\r\n]/.test(sanitizedName), false)
  assert.equal(sanitizedName.endsWith('_'), true)
  assert.equal(archive.personaArchiveDefaultName('   ', 'fallback'), 'fallback')
  assert.equal(archive.personaArchiveDefaultName('', 'fallback'), 'fallback')
  assert.equal(archive.personaArchiveDefaultName('  正常  名称  ', 'fallback'), '正常 名称')
  assert.equal(archive.moduleTitle(options.MODULE_DEFS[2], 'C', ''), '方案 C：实战差异化型')
  assert.equal(archive.moduleTitle(options.MODULE_DEFS[3], '', 'warm'), '亲和型')
  assert.equal(archive.moduleTitle(options.MODULE_DEFS[0], 'A', 'warm'), '人物优势')
})

test('提案标题、正文、来源与记忆回执解析保持原截断和校验', () => {
  assert.equal(sha256(proposal.buildPersonaProposalTitle(SEED0)), '760cae5cd73b20835e628cf5d14e09a5765b05e7bb6c7e6ef1c3bcafdcde2ad9')
  assert.equal(sha256(proposal.buildPersonaProposalTitle(draft.normalizePersonaDraft({}))), '9e05a899c894ce3a5c6474426f695ae2c5137792fd15c61924d100c495ca6054')
  assert.equal(sha256(proposal.buildPersonaProposalBody(SEED0)), 'b696dd1f9a65db0c2a72cf8ed9a240aa332f60e02f1c7abc46716068273a30d3')
  assert.equal(sha256(proposal.buildPersonaProposalBody(draft.normalizePersonaDraft({}))), 'bd9aeb22ed8a58c6baf9030d6585b0b020567b253192eadd7cbae1aa8765bb5f')
  assert.equal(sha256(proposal.buildPersonaProposalSourceText(SEED0)), '2218e83c075135aad9ba6fe1ff2d924ffea69a31a7eccc9b3ee6a0f0e21d7c3d')
  assert.equal(sha256(proposal.buildPersonaProposalSourceText(draft.normalizePersonaDraft({}))), 'f3ee60fd7b2338e97e3db180898ebb2035f2d49627c686ef5ae18bb4c7e53d4a')
  assert.equal(sha256(proposal.buildPersonaMemoryEntityName(SEED0)), '72b906766e7b6cea20c236755fb6b61b75f5237f1bec52c76a1cbedeb7f0870c')
  assert.equal(proposal.buildPersonaProposalTitle(SEED0), '人设记忆提案｜内容表达默认人设')
  assert.equal(proposal.buildPersonaMemoryEntityName(SEED0), '内容表达默认人设')

  const body = proposal.buildPersonaProposalBody(SEED0)
  assert.ok(body.startsWith('以下内容整理自当前人设账号卡创作草稿'))
  assert.ok(body.includes('## 基础信息'))
  assert.ok(body.includes('## 已选方向'))
  assert.ok(body.includes('## 人设模块'))
  assert.ok(body.includes('### 三、人设定位方案｜方案 A：专业权威型'))
  assert.ok(body.includes('### 四、账号包装建议｜专业型'))
  assert.ok(body.includes('提交后只创建待本人确认提案'))
  const source = proposal.buildPersonaProposalSourceText(SEED0)
  assert.ok(source.startsWith('来源：当前人设账号卡创作草稿｜内容表达默认人设'))
  assert.ok(source.endsWith('备注：以上只来自当前页面人设草稿，未包含未采用的 AI 候选建议。'))
  assert.ok(source.includes('已选定位方案：A：专业权威型'))
  assert.ok(source.includes('已选账号包装：专业型'))

  assert.equal(proposal.limitProposalText('abc', 5, '…'), 'abc')
  assert.equal(proposal.limitProposalText('abcdef', 5, '…'), 'abcd…')
  assert.equal(proposal.limitProposalText('abcdef', 2, '…'), 'a…')
  assert.equal(proposal.limitProposalText('abcdef', 2, 'LONGNOTE'), 'ab')
  assert.equal(proposal.limitProposalText('a'.repeat(50), 10, '（截断）'), `${'a'.repeat(6)}（截断）`)

  // 超长合成草稿只验证长度上限与截断尾注，不改变原有边界。
  const modules = {}
  for (const def of options.MODULE_DEFS) {
    modules[def.id] = Object.fromEntries(def.fields.map((label) => [label, `${label}-内容\n第二行`.repeat(900)]))
  }
  const longDraft = draft.normalizePersonaDraft({
    profile: { publicName: '名'.repeat(5000), role: '角色\n换行', clientPainPoints: '痛点'.repeat(7000), accountGoals: ['consult'] },
    modules,
    selectedPositioning: 'A',
    selectedPackaging: 'warm',
    intro: 'i'.repeat(5000),
  })
  assert.equal(longDraft.profile.publicName.length, 4000)
  const longTitle = proposal.buildPersonaProposalTitle(longDraft)
  assert.ok(longTitle.length <= 200)
  assert.ok(longTitle.endsWith('…'))
  const longBody = proposal.buildPersonaProposalBody(longDraft)
  assert.ok(longBody.length <= 60000)
  assert.ok(longBody.endsWith('\n\n（正文超过长度上限，已截断；请精简后重新提交。）\n'))
  const longSource = proposal.buildPersonaProposalSourceText(longDraft)
  assert.ok(longSource.length <= 20000)
  assert.ok(longSource.endsWith('\n（来源文本超过长度上限，已截断。）'))
  assert.ok(proposal.buildPersonaMemoryEntityName(longDraft).length <= 80)

  const controlTitle = proposal.buildPersonaProposalTitle(draft.normalizePersonaDraft({ profile: { publicName: '甲\u0000\n\t 乙' } }))
  assert.equal(controlTitle, '人设记忆提案｜甲 乙')
  assert.equal(proposal.buildPersonaMemoryEntityName(draft.normalizePersonaDraft({ profile: { publicName: '甲\u0000\n\t 乙' } })), '甲 乙')

  const snapshot = proposal.parseMemorySnapshot({
    entities: [
      null, 1, 'x', [], { type: 'other', id: 'o' },
      { type: 'persona', id: ' p1 ', name: ' 甲 ', status: 'active', description: ' d '.repeat(500) },
      { type: 'persona', id: 'p1', name: 'duplicate' },
      { type: 'persona', id: 'p2', name: '', status: '' },
      { type: 'persona', id: 'p3', status: 'archived' },
      { type: 'persona', id: '   ', name: 'none' },
      { type: 'persona', id: 'p4'.repeat(100), name: 'n'.repeat(200), status: 'pending', description: 'x'.repeat(500) },
    ],
    proposals: [
      null, {}, { id: 'pr1', status: 'pending', proposed: { title: ' 标题 '.repeat(100) } },
      { id: 'pr2', status: 'done' }, { id: 'pr1', status: 'dup' }, { id: '   ', status: 'x' },
      { id: 'pr3', status: '' }, { id: 'pr4'.repeat(100), status: 's'.repeat(50), proposed: 'notobject' },
      { id: 'pr5', status: 'pending', proposed: { title: 123 } },
    ],
  })
  assert.equal(snapshot.entities.length, 3)
  assert.equal(snapshot.entities[0].id, 'p1')
  assert.equal(snapshot.entities[0].name, '甲')
  assert.equal(snapshot.entities[0].description.length, 240)
  assert.equal(snapshot.entities[1].name, 'p2', '空名称回退 ID')
  assert.equal(snapshot.entities[1].status, 'active')
  assert.equal(snapshot.entities[2].id.length, 64)
  assert.equal(snapshot.entities[2].name.length, 80)
  assert.equal(snapshot.proposals.length, 5)
  assert.equal(snapshot.proposals[0].title.length, 200)
  assert.equal(snapshot.proposals[1].title, '')
  assert.equal(snapshot.proposals[2].id, 'pr1')
  assert.equal(snapshot.proposals[3].id.length, 160)
  assert.equal(snapshot.proposals[3].status.length, 32)
  assert.equal(snapshot.proposals[2].title, '')
  assert.equal(snapshot.proposals[3].title, '')
  assert.equal(snapshot.proposals[4].title, '')
  assert.equal(proposal.parseMemorySnapshot(null), null)
  assert.equal(proposal.parseMemorySnapshot({ entities: 'x', proposals: 'y' }).entities.length, 0)

  const entity = { id: 'per_abc123', name: '合成实体', status: 'active', description: '' }
  assert.deepEqual(proposal.extractCreatedPersonaEntity({ entity: { ...entity, type: 'persona', id: ' per_abc123 ', name: ' 实体 ' } }), {
    id: 'per_abc123', name: '实体', status: 'active', description: '',
  })
  assert.equal(proposal.extractCreatedPersonaEntity({ entity: { id: 'persona-1', type: 'persona' } }), null)
  assert.equal(proposal.extractCreatedPersonaEntity({ entity: { id: 'per_', type: 'persona' } }), null)
  assert.equal(proposal.extractCreatedPersonaEntity({ entity: { id: 'per_abc', type: 'other' } }), null)
  assert.equal(proposal.extractCreatedPersonaEntity(null), null)
  const fallbackNameEntity = proposal.extractCreatedPersonaEntity({ entity: { id: 'per_abc', name: '  ', status: 'pending', description: 'd'.repeat(400) } })
  assert.equal(fallbackNameEntity.name, 'per_abc')
  assert.equal(fallbackNameEntity.description.length, 240)

  assert.equal(proposal.parseProposalCreateResult(null, '回退', entity), null)
  assert.equal(proposal.parseProposalCreateResult({ proposal: null }, '回退', entity), null)
  const created = proposal.parseProposalCreateResult({
    created: true,
    proposal: { id: ' pr1 ', status: ' pending ', createdAt: ' 2026 ', proposed: { title: ' 标题 ' } },
  }, '回退标题', entity)
  assert.equal(created.created, true)
  assert.deepEqual(created.receipt, {
    proposalId: 'pr1', status: 'pending', title: ' 标题 ', entityId: 'per_abc123', entityName: '合成实体', createdAt: '2026',
  })
  const fallbackCreated = proposal.parseProposalCreateResult({ created: 'true', proposal: { id: 'pr2', status: 'done', proposed: null } }, '回退标题', entity)
  assert.equal(fallbackCreated.created, false)
  assert.equal(fallbackCreated.receipt.title, '回退标题')
  const longCreated = proposal.parseProposalCreateResult({
    created: false,
    proposal: { id: 'p'.repeat(200), status: 's'.repeat(50), createdAt: 'c'.repeat(100), proposed: { title: 't'.repeat(300) } },
  }, '回退标题', entity)
  assert.equal(longCreated.receipt.proposalId.length, 160)
  assert.equal(longCreated.receipt.status.length, 32)
  assert.equal(longCreated.receipt.title.length, 200)
  assert.equal(longCreated.receipt.createdAt.length, 64)
  assert.equal(proposal.parseProposalCreateResult({ created: true, proposal: { id: '  ', status: 'pending' } }, '回退标题', entity), null)
  assert.equal(proposal.parseProposalCreateResult({ created: true, proposal: { id: 'pr3', status: 'pending', proposed: [] } }, '回退标题', entity).receipt.title, '回退标题')

  assert.match(proposal.describeMemoryError({ code: 'NETWORK_ERROR' }, '读取记忆库快照'), /无法连接当前空间的记忆服务/)
  assert.match(proposal.describeMemoryError({ code: 'TIMEOUT' }, '读取记忆库快照'), /当前人设草稿已保留/)
  assert.match(proposal.describeMemoryError(Object.assign(new Error('bad'), { code: 'INVALID_INPUT' }), '提交待确认提案'), /记忆服务拒绝了提交待确认提案请求（INVALID_INPUT）：bad/)
  assert.match(proposal.describeMemoryError(Object.assign(new Error('冲突'), { code: 'REQUEST_CONFLICT' }), '提交待确认提案'), /请求冲突（REQUEST_CONFLICT）：冲突/)
  assert.match(proposal.describeMemoryError({ code: 'INVALID_INPUT', message: 'bad' }, '提交待确认提案'), /记忆服务拒绝了提交待确认提案请求（INVALID_INPUT）；/)
  assert.match(proposal.describeMemoryError({ code: 'NOT_FOUND' }, '创建人设实体'), /未找到要操作的对象（NOT_FOUND）/)
  assert.match(proposal.describeMemoryError({ code: 'STORAGE_UNAVAILABLE' }, '提交待确认提案'), /记忆服务暂时不可用（STORAGE_UNAVAILABLE）/)
  assert.match(proposal.describeMemoryError({ code: 'INTERNAL_ERROR' }, '提交待确认提案'), /记忆服务暂时不可用（INTERNAL_ERROR）/)
  assert.match(proposal.describeMemoryError(new Error('boom'), '读取记忆库快照'), /读取记忆库快照失败：boom；未确认写入，当前人设草稿已保留。/)
  assert.match(proposal.describeMemoryError(null, '读取记忆库快照'), /读取记忆库快照失败；未确认写入，当前人设草稿已保留。/)
})

test('拆出的模块无 React/DOM 依赖，persona.tsx 保留原路径、入口与 JSX', () => {
  const moduleFiles = readdirSync(personaDir).filter((name) => name.endsWith('.ts')).sort()
  assert.deepEqual(moduleFiles, ['archive.ts', 'candidates.ts', 'draft.ts', 'examples.ts', 'options.ts', 'proposal.ts', 'types.ts'])
  const allowedSpecifiers = new Set([
    './types.ts', './options.ts', './draft.ts', './candidates.ts', './archive.ts', './proposal.ts', '../../types.ts',
  ])
  for (const file of moduleFiles) {
    const source = readFileSync(resolve(personaDir, file), 'utf8')
    assert.equal(/\b(from|require\()\s*['"]react/.test(source), false, `${file} must not import React`)
    assert.equal(source.includes('jsx-runtime'), false, `${file} must not use JSX runtime`)
    assert.equal(source.includes('<div'), false, `${file} must not contain JSX markup`)
    for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      assert.ok(allowedSpecifiers.has(match[1]), `${file} imports unexpected module ${match[1]}`)
    }
    for (const line of source.split(/\r?\n/)) {
      if (line.includes("from '../../types.ts'")) assert.ok(line.startsWith('import type '), `${file} must type-only import studio types`)
      if (line.includes("from './types.ts'")) assert.ok(line.startsWith('import type '), `${file} must type-only import persona types`)
    }
    assert.equal(/\b(document|window|localStorage|sessionStorage|fetch)\b/.test(source), false, `${file} must not touch DOM/host APIs`)
  }

  const personaSource = read('plugins/workbench-brand/src/client/studios/restored/persona.tsx')
  assert.ok(personaSource.includes('export function RestoredPersonaStudio'))
  for (const token of ['<RestoredHeader', '<RestoredBody', '<RestoredTopbarButton', '<RestoredSelect']) {
    assert.ok(personaSource.includes(token), `persona.tsx missing ${token}`)
  }
  for (const subpath of ['./persona/types.ts', './persona/options.ts', './persona/examples.ts', './persona/draft.ts', './persona/candidates.ts', './persona/archive.ts', './persona/proposal.ts']) {
    assert.ok(personaSource.includes(`from '${subpath}'`), `persona.tsx missing explicit import ${subpath}`)
  }
  for (const moved of [
    'function normalizePersonaDraft', 'function parsePersonaSkillCandidates', 'function buildPersonaArchiveMarkdown',
    'function buildPersonaProposalBody', 'const PERSONA_SEED_CARDS', 'const MODULE_DEFS', 'const EXAMPLE_DRAFT',
  ]) {
    assert.equal(personaSource.includes(moved), false, `persona.tsx still defines moved code: ${moved}`)
  }
  assert.equal(personaSource.includes('React.'), false, 'persona.tsx must not insert React namespace calls')
})
