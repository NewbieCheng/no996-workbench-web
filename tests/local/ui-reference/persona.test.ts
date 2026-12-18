import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as ui from '../../../src/local/ui-reference/index.ts'
import * as persona from '../../../src/features/persona/ui-reference/model.ts'
import * as fixtures from '../../../src/features/persona/ui-reference/fixtures.ts'

const FEATURE_DIR = join(process.cwd(), 'src', 'features', 'persona', 'ui-reference')
const TSX_FILES = [
  'PersonaReferencePage.tsx',
  'PersonaFormPanel.tsx',
  'PersonaGeneratingPanel.tsx',
  'PersonaSelectPanel.tsx',
  'PersonaProfilePanel.tsx',
  'WritingMemoryCard.tsx',
  'PersonaPreviewPanel.tsx',
  'PersonaRecordsPanel.tsx',
] as const
const PURE_FILES = ['model.ts', 'fixtures.ts'] as const

function readSource(name: string): string {
  return readFileSync(join(FEATURE_DIR, name), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const fromImports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...fromImports, ...sideEffectImports]
}

function memoryClock() {
  let sequence = 0
  return {
    now: () => '2026-12-17T10:00:00.000Z',
    nextId: (prefix: string) => `${prefix}-test-${(sequence += 1)}`,
  }
}

function demoSource(record = persona.createInitialRecords()[0]!) {
  return {
    name: record.name,
    content: record.content,
    formData: record.formData,
    writingStyle: record.writingStyle,
    writingSamples: record.writingSamples,
    writingMemory: record.writingMemory,
    summary: record.summary,
    updatedAt: record.updatedAt,
  }
}

function withWriting(
  record: persona.PersonaRecord,
  update: persona.WritingMemoryUpdate,
): persona.PersonaRecord {
  return persona.applyWritingUpdate(record, update)
}

test('initial fixtures are fictional local records covering profile / select / questionnaire phases', () => {
  const records = persona.createInitialRecords()
  assert.equal(records.length, 3)
  assert.deepEqual(
    records.map((record) => record.id),
    [fixtures.DEMO_PERSONA_ID, fixtures.DEMO_SELECT_PERSONA_ID, fixtures.DEMO_DRAFT_PERSONA_ID],
  )
  assert.equal(records.filter((record) => record.isActive).length, 1)
  assert.equal(records[0]!.isActive, true)
  assert.equal(records[0]!.mode, 'advanced')
  assert.equal(records[1]!.mode, 'simple')
  assert.equal(records[2]!.mode, 'simple')
  assert.equal(persona.phaseOf(records[0]), 'profile')
  assert.equal(persona.phaseOf(records[1]), 'select')
  assert.equal(persona.phaseOf(records[2]), 'questionnaire')
  assert.equal(persona.phaseOf(null), 'questionnaire')
  assert.equal(persona.phaseOf(undefined), 'questionnaire')

  assert.ok(records[0]!.content.includes('方案 B'))
  assert.ok(records[0]!.content.includes('亲和型'))
  assert.equal(records[0]!.summary, '正在用 AI 做业务增长的操盘手，把做过的事讲明白')
  assert.ok(records[0]!.legacyContent?.includes('旧版人设档案'))
  assert.equal(records[0]!.writingMemory?.versions.length, 1)
  assert.equal(records[0]!.writingMemory?.rules.length, 2)
  assert.equal(records[1]!.candidatesMarkdown, fixtures.DEMO_CANDIDATES_MARKDOWN)
  assert.equal(records[1]!.content, '')
  assert.equal(records[2]!.candidatesMarkdown, '')
  assert.equal(records[2]!.writingStyle, '')

  // 每次调用都重新构造记录，不与 fixture 或上一次调用共享可变引用。
  const again = persona.createInitialRecords()
  assert.notEqual(again[0], records[0])
  assert.notEqual(again[0]!.formData, records[0]!.formData)
  assert.notEqual(again[0]!.formData.accountGoals, records[0]!.formData.accountGoals)
  assert.notEqual(again[0]!.writingMemory, records[0]!.writingMemory)
  assert.notEqual(again[0]!.writingMemory?.rules, records[0]!.writingMemory?.rules)
  assert.notEqual(again[0]!.writingMemory?.versions, records[0]!.writingMemory?.versions)

  records[0]!.formData.publicName = '被本地修改'
  records[0]!.writingMemory!.rules.push({
    id: 'mutated',
    text: '本地修改',
    basis: 'test',
    scope: 'test',
    source: 'manual',
  })
  const fresh = persona.createInitialRecords()
  assert.equal(fresh[0]!.formData.publicName, '四海')
  assert.equal(fresh[0]!.writingMemory!.rules.length, 2)
  assert.equal(fixtures.DEMO_QUESTIONNAIRE.publicName, '四海')
  assert.equal(fixtures.DEMO_WRITING_MEMORY_SEED.rules.length, 2)
})

test('questionnaire normalization, progress, presets and simple/advanced validation behave locally', () => {
  assert.deepEqual(persona.normalizeQuestionnaire(null), persona.EMPTY_QUESTIONNAIRE)
  assert.deepEqual(persona.normalizeQuestionnaire(undefined), persona.EMPTY_QUESTIONNAIRE)

  const sanitized = persona.normalizeQuestionnaire({
    publicName: '示例名',
    accountGoals: ['consult', 'consult', 'bogus' as persona.AccountGoal, 'influence'],
    paidStatus: 'maybe' as persona.PaidClientStatus,
    citePermission: 'secret' as persona.CitePermission,
    shareWillingness: 'yes' as persona.ShareWillingness,
  })
  assert.equal(sanitized.publicName, '示例名')
  assert.deepEqual(sanitized.accountGoals, ['consult', 'influence'])
  assert.equal(sanitized.paidStatus, '')
  assert.equal(sanitized.citePermission, '')
  assert.equal(sanitized.shareWillingness, '')

  const clone = persona.cloneQuestionnaire(fixtures.DEMO_QUESTIONNAIRE)
  assert.notEqual(clone, fixtures.DEMO_QUESTIONNAIRE)
  assert.notEqual(clone.accountGoals, fixtures.DEMO_QUESTIONNAIRE.accountGoals)
  clone.accountGoals.push('other')
  assert.deepEqual(fixtures.DEMO_QUESTIONNAIRE.accountGoals, ['influence', 'consult'])

  const legacy = persona.projectLegacyUserForm(clone)
  assert.deepEqual(Object.keys(legacy).sort(), [
    'additionalInfo',
    'clientPainPoints',
    'desiredImage',
    'industry',
    'primaryBusiness',
    'role',
    'targetClients',
  ])
  assert.equal(legacy.industry, clone.industry)

  assert.deepEqual(persona.questionnaireProgress(persona.EMPTY_QUESTIONNAIRE, 'simple'), { filled: 0, total: 7 })
  assert.deepEqual(
    persona.questionnaireProgress({ ...persona.EMPTY_QUESTIONNAIRE, industry: '本地生活', role: '顾问' }, 'simple'),
    { filled: 2, total: 7 },
  )
  assert.deepEqual(persona.questionnaireProgress(fixtures.DEMO_QUESTIONNAIRE, 'advanced'), { filled: 19, total: 19 })
  assert.ok(persona.questionnaireProgress(fixtures.DRAFT_SELECT_QUESTIONNAIRE, 'advanced').filled < 19)

  assert.deepEqual(persona.questionnairePreviewFields(persona.EMPTY_QUESTIONNAIRE, 'simple').map((f) => f.id), [
    'industry',
    'role',
    'primaryBusiness',
    'targetClients',
    'clientPainPoints',
    'desiredImage',
    'additionalInfo',
  ])
  const advancedPreview = persona.questionnairePreviewFields(fixtures.DEMO_QUESTIONNAIRE, 'advanced')
  assert.equal(advancedPreview.find((field) => field.id === 'publicName')?.value, '四海')
  assert.equal(advancedPreview.find((field) => field.id === 'keyword1')?.value, 'AI落地')

  assert.deepEqual(persona.validateSimpleStep(persona.EMPTY_QUESTIONNAIRE, 0), {
    industry: '请填写所在行业。',
    role: '请填写职业身份。',
  })
  assert.deepEqual(Object.keys(persona.validateSimpleStep(persona.EMPTY_QUESTIONNAIRE, 1)).sort(), [
    'primaryBusiness',
    'targetClients',
  ])
  assert.deepEqual(persona.validateSimpleStep(persona.EMPTY_QUESTIONNAIRE, 2), {})
  assert.deepEqual(persona.validateSimpleCore(fixtures.DEMO_QUESTIONNAIRE), {})
  assert.deepEqual(Object.keys(persona.validateSimpleCore(persona.EMPTY_QUESTIONNAIRE)).sort(), [
    'industry',
    'primaryBusiness',
    'role',
    'targetClients',
  ])

  for (let step = 0; step < 4; step += 1) {
    assert.deepEqual(persona.validateAdvancedStep(fixtures.DEMO_QUESTIONNAIRE, step), {}, `demo step ${step}`)
  }
  assert.deepEqual(Object.keys(persona.validateAdvancedStep(persona.EMPTY_QUESTIONNAIRE, 0)).sort(), [
    'cases',
    'occupation',
    'publicName',
    'strengths',
    'workExperience',
  ])
  assert.ok('accountGoals' in persona.validateAdvancedStep(persona.EMPTY_QUESTIONNAIRE, 1))
  assert.deepEqual(persona.validateAdvancedStep(persona.EMPTY_QUESTIONNAIRE, 2), {})
  assert.deepEqual(Object.keys(persona.validateAdvancedStep(persona.EMPTY_QUESTIONNAIRE, 3)).sort(), [
    'contentRedlines',
    'contentThemes',
    'keyword1',
    'keyword2',
    'keyword3',
    'personaRedlines',
    'platforms',
    'styleRedlines',
  ])
  assert.equal(Object.keys(persona.validateAdvancedAll(persona.EMPTY_QUESTIONNAIRE)).length, 19)
  assert.equal(persona.advancedStepForField('publicName'), 0)
  assert.equal(persona.advancedStepForField('audiences'), 1)
  assert.equal(persona.advancedStepForField('platforms'), 3)
  assert.equal(persona.advancedStepForField('not-a-field'), 3)

  const inherited = persona.applySimpleInheritForAdvanced(
    persona.normalizeQuestionnaire({
      industry: '本地生活',
      role: '品牌顾问',
      primaryBusiness: '帮小店做内容',
      targetClients: '社区店主',
      clientPainPoints: '拍了没人看',
      desiredImage: '亲切、懂行',
      additionalInfo: '抖音为主',
    }),
  )
  assert.equal(inherited.occupation, '本地生活 · 品牌顾问')
  assert.equal(inherited.workExperience, '帮小店做内容')
  assert.equal(inherited.products, '帮小店做内容')
  assert.equal(inherited.audiences, '社区店主')
  assert.equal(inherited.clientSituations, '拍了没人看')
  assert.equal(inherited.strengths, '亲切、懂行')
  assert.equal(inherited.platforms, '抖音为主')
  // 只填空，不覆盖高级版已有值。
  const existing = persona.applySimpleInheritForAdvanced({
    ...persona.EMPTY_QUESTIONNAIRE,
    industry: '新行业',
    role: '新身份',
    occupation: '已有职业身份',
    audiences: '已有目标人群',
  })
  assert.equal(existing.occupation, '已有职业身份')
  assert.equal(existing.audiences, '已有目标人群')
})

test('account card and main profile markdown parse, compose and patch immutably', () => {
  const parsed = persona.parseAccountCard(fixtures.DEMO_CANDIDATES_MARKDOWN)
  assert.ok(parsed)
  const leads = persona.POSITIONING_IDS.map((id) => persona.fieldValue(parsed.positioning[id], '一句话专业定位'))
  assert.equal(new Set(leads).size, 2)
  assert.ok(leads.every((lead) => lead.length > 8))
  assert.ok(persona.PACKAGING_IDS.every((id) => persona.fieldValue(parsed.packaging[id], '账号简介').length > 8))
  assert.equal(persona.fieldValue(parsed.redlines, '风格红线'), '不用“颠覆”“革命”“降维打击”“认知升级”等大词，不用“云股东”“公司自救”旧话术')
  assert.equal(persona.parseAccountCard(''), null)
  assert.equal(persona.parseAccountCard('只有一段文字'), null)

  const composed = persona.composeMainProfile(parsed, 'A', 'professional')
  assert.ok(composed.startsWith('# 人设定位 Profile'))
  assert.ok(composed.includes('方案 A：专业权威型'))
  assert.ok(composed.includes('四、账号包装建议｜专业型'))
  assert.ok(composed.includes(leads[0]!))
  const main = persona.parseMainProfile(composed)
  assert.ok(main)
  assert.equal(main.positioningId, 'A')
  assert.equal(main.packagingId, 'professional')
  assert.equal(persona.fieldValue(main.positioning, '一句话专业定位'), leads[0])
  assert.equal(
    persona.fieldValue(main.packaging, '账号简介'),
    persona.fieldValue(parsed.packaging.professional, '账号简介'),
  )
  assert.equal(persona.parseMainProfile('# 旧版\n\n## 个人基础信息\n\n- 所属行业：本地生活'), null)
  assert.equal(persona.parseMainProfile(''), null)

  // 5 个模块的字段集合与旧版结构一致。
  assert.deepEqual([...persona.ADVANTAGE_FIELDS], ['真实优势', '可放大的竞争力'])
  assert.equal(persona.AUDIENCE_FIELDS.length, 5)
  assert.equal(persona.POSITIONING_FIELDS.length, 11)
  assert.deepEqual([...persona.PACKAGING_FIELDS], ['账号昵称建议', '账号简介', '置顶内容主题'])
  assert.deepEqual([...persona.REDLINE_FIELDS], ['人设红线', '内容红线', '风格红线'])
  assert.deepEqual([...persona.ACCOUNT_CARD_MODULES], ['advantages', 'audience', 'positioning', 'packaging', 'redlines'])

  const patched = persona.patchMainProfileModule(composed, 'advantages', [
    { label: '真实优势', value: '本地改写的优势' },
    { label: '可放大的竞争力', value: '本地改写的竞争力' },
  ])
  const patchedMain = persona.parseMainProfile(patched)
  assert.equal(persona.fieldValue(patchedMain?.advantages, '真实优势'), '本地改写的优势')
  assert.equal(persona.fieldValue(patchedMain?.advantages, '可放大的竞争力'), '本地改写的竞争力')
  assert.equal(persona.fieldValue(patchedMain?.positioning, '一句话专业定位'), leads[0])
  assert.equal(patchedMain?.positioningId, 'A')
  assert.equal(persona.fieldValue(patchedMain?.audience, '核心客户'), persona.fieldValue(parsed.audience, '核心客户'))

  const patchedPositioning = persona.patchMainProfileModule(composed, 'positioning', [
    ...persona.POSITIONING_FIELDS.map((label) => ({
      label,
      value: label === '一句话专业定位' ? '改写后的一句话定位' : persona.fieldValue(parsed.positioning.A, label),
    })),
  ])
  const patchedPositioningMain = persona.parseMainProfile(patchedPositioning)
  assert.equal(persona.fieldValue(patchedPositioningMain?.positioning, '一句话专业定位'), '改写后的一句话定位')
  assert.equal(patchedPositioningMain?.positioningId, 'A')
  // 输入 Markdown 没有被就地修改。
  assert.ok(composed.includes(leads[0]!))
  assert.equal(composed.includes('改写后的一句话定位'), false)
})

test('writing memory summarizes persona, previews candidates without changing style, and confirms/rejects rules', () => {
  const record = persona.createInitialRecords()[0]!
  const source = demoSource(record)
  const base = persona.buildPersonaSummary(source)
  assert.ok(base.summary.includes('四海'))
  assert.ok(base.summary.includes('AI 落地操盘手'))
  assert.ok(base.summary.includes('九江双蒸 AI 落地项目'))
  assert.ok(base.alignedFields.length >= 8)
  assert.equal(base.alignedFields.find((field) => field.field === 'publicName')?.value, '四海')
  assert.equal(base.alignedFields.find((field) => field.field === 'styleRedlines')?.value, '不用“颠覆”“革命”“降维打击”“认知升级”等大词；不写成功学鸡血、官方通告腔、空泛口号或密集术语；不用“云股东”“公司自救”旧话术。')
  assert.deepEqual(base.todoItems, [])

  const emptyBase = persona.buildPersonaSummary({
    ...source,
    name: '',
    formData: persona.EMPTY_QUESTIONNAIRE,
  })
  assert.equal(emptyBase.identity, '未命名账号')
  assert.ok(emptyBase.summary.includes('优势尚未补充'))
  assert.ok(emptyBase.todoItems.some((item) => item.includes('身份缺少')))
  assert.ok(emptyBase.todoItems.some((item) => item.includes('目标人群未填')))
  assert.ok(emptyBase.todoItems.some((item) => item.includes('案例或结果')))
  assert.ok(emptyBase.todoItems.some((item) => item.includes('风格避用项')))
  assert.equal(emptyBase.alignedFields.length, 0)

  const normalized = persona.normalizeWritingMemory(source)
  assert.equal(normalized.rules.length, 2)
  assert.equal(normalized.versions.length, 1)
  assert.deepEqual(normalized.pendingCandidates, [])
  const legacy = persona.normalizeWritingMemory({
    ...source,
    writingMemory: undefined,
    writingStyle: '只写短句。',
  })
  assert.equal(legacy.rules.length, 1)
  assert.equal(legacy.rules[0]!.id, 'legacy-style')
  assert.equal(legacy.rules[0]!.source, 'legacy')
  assert.equal(legacy.rules[0]!.text, '只写短句。')

  const clock = memoryClock()
  const extraction = persona.extractWritingMemory(
    source,
    `${fixtures.DEMO_WRITING_SAMPLES}\n\n${fixtures.DEMO_WRITING_SAMPLES_SECOND}`,
    '不要用问句，先说缘由再给安排。',
    clock,
  )
  assert.ok(extraction.candidates.length >= 4)
  assert.ok(extraction.candidates.some((candidate) => candidate.text === '不要用问句'))
  assert.ok(extraction.candidates.some((candidate) => candidate.text === '先说缘由再给安排'))
  assert.ok(extraction.originalSentences.some((sentence) => sentence.source === 'sample'))
  assert.ok(extraction.originalSentences.some((sentence) => sentence.source === 'correction'))
  assert.equal(extraction.analysis.lines.length, 4)
  assert.ok(extraction.analysis.avoidItems.includes('不要用问句'))
  assert.deepEqual(extraction.unchanged, [])
  assert.ok(extraction.candidates.every((candidate) => candidate.id.startsWith('cand-test-')))
  assert.ok(extraction.candidates.every((candidate) => candidate.createdAt === '2026-12-17T10:00:00.000Z'))

  const emptyExtraction = persona.extractWritingMemory(source, '', '', memoryClock())
  // 没有样文与明确纠正时，候选只来自问卷里的风格红线（3 条）。
  assert.equal(emptyExtraction.candidates.length, 3)
  assert.ok(emptyExtraction.candidates.every((candidate) => candidate.source === 'questionnaire'))
  assert.deepEqual(
    emptyExtraction.candidates.map((candidate) => candidate.text).sort(),
    [
      '不用“颠覆”“革命”“降维打击”“认知升级”等大词',
      '不写成功学鸡血、官方通告腔、空泛口号或密集术语',
      '不用“云股东”“公司自救”旧话术',
    ].sort(),
  )
  assert.ok(emptyExtraction.todoItems.some((item) => item.includes('还没有作者样文')))
  assert.ok(emptyExtraction.todoItems.some((item) => item.includes('没有明确纠正')))
  assert.equal(emptyExtraction.analysis.lines[0], '句长：本次未提供有效样文句子')

  // 预览只把候选与摘要写入 pendingCandidates，不改写 writingStyle。
  const preview = persona.previewWritingMemory(
    source,
    `${fixtures.DEMO_WRITING_SAMPLES}\n\n${fixtures.DEMO_WRITING_SAMPLES_SECOND}`,
    '不要用问句，先说缘由再给安排。',
    clock,
  )
  assert.equal(preview.writingStyle, source.writingStyle)
  assert.equal(preview.writingMemory.pendingCandidates.length, preview.extraction.candidates.length)
  assert.deepEqual(preview.writingMemory.lastAnalysis, preview.extraction.analysis.lines)
  assert.ok(preview.writingMemory.lastSentences?.some((line) => line.startsWith('明确纠正：不要用问句')))
  assert.ok(preview.writingSamples.endsWith(fixtures.DEMO_WRITING_SAMPLES_SECOND))
  assert.equal(preview.summary, source.summary)

  // 拒绝一条、采用其余：拒绝项进入 rejected 且不写回风格；采用项进入规则并生成版本。
  const pending = preview.extraction.candidates
  const rejectedCandidate = pending.find((candidate) => candidate.text === '先说缘由再给安排')!
  const decisions = Object.fromEntries(
    pending.map((candidate) => [candidate.id, candidate.id === rejectedCandidate.id ? 'reject' : 'accept']),
  ) as Record<string, persona.CandidateDecision>
  const previewedSource = { ...source, writingMemory: preview.writingMemory }
  const confirmed = persona.confirmWritingMemory(previewedSource, decisions, pending, clock)
  assert.equal(confirmed.acceptedCount, pending.length - 1)
  assert.equal(confirmed.rejectedCount, 1)
  assert.equal(confirmed.writingMemory.pendingCandidates.length, 0)
  assert.ok(confirmed.writingMemory.rejected.some((rule) => rule.text === '先说缘由再给安排'))
  assert.equal(confirmed.writingMemory.rules.length, source.writingMemory!.rules.length + pending.length - 1)
  assert.ok(confirmed.writingStyle.includes('不要用问句'))
  assert.equal(confirmed.writingStyle.includes('先说缘由再给安排'), false)
  assert.equal(confirmed.writingMemory.versions.length, source.writingMemory!.versions.length + 1)
  assert.equal(confirmed.writingMemory.versions[0]!.label, '确认写作规则')
  assert.equal(confirmed.writingMemory.versions[0]!.writingStyle, confirmed.writingStyle)
  assert.equal(confirmed.summary, source.summary)

  const confirmedRecord = withWriting(record, confirmed)
  assert.equal(confirmedRecord.writingStyle, confirmed.writingStyle)
  assert.equal(confirmedRecord.writingMemory?.versions.length, confirmed.writingMemory.versions.length)

  // 再次提取：已拒绝的不会重新出现，已采用的不会重复成为候选。
  const reExtract = persona.extractWritingMemory(
    demoSource(confirmedRecord),
    `${fixtures.DEMO_WRITING_SAMPLES}\n\n${fixtures.DEMO_WRITING_SAMPLES_SECOND}`,
    '不要用问句，先说缘由再给安排。',
    memoryClock(),
  )
  assert.equal(reExtract.candidates.some((candidate) => candidate.text === '先说缘由再给安排'), false)
  assert.equal(reExtract.candidates.some((candidate) => candidate.text === '不要用问句'), false)
  assert.ok(reExtract.unchanged.includes('不要用问句'))

  // 全部拒绝：writingStyle 与版本保持不变，pending 清空，拒绝项记入 rejected。
  const allRejected = Object.fromEntries(pending.map((candidate) => [candidate.id, 'reject'])) as Record<
    string,
    persona.CandidateDecision
  >
  const rejectedOnly = persona.confirmWritingMemory(previewedSource, allRejected, pending, clock)
  assert.equal(rejectedOnly.acceptedCount, 0)
  assert.equal(rejectedOnly.rejectedCount, pending.length)
  assert.equal(rejectedOnly.writingStyle, source.writingStyle)
  assert.equal(rejectedOnly.writingMemory.versions.length, source.writingMemory!.versions.length)
  assert.equal(rejectedOnly.writingMemory.rules.length, source.writingMemory!.rules.length)
  assert.equal(rejectedOnly.writingMemory.pendingCandidates.length, 0)
})

test('manual writing edits version the style; rollback restores a previous snapshot', () => {
  const record = persona.createInitialRecords()[0]!
  const source = demoSource(record)
  const clock = memoryClock()

  const manual = persona.applyManualWritingEdit(
    source,
    { writingStyle: '  新的表达偏好：先给结论，再补一句依据。  ', writingSamples: '  一条新样文。  ' },
    clock,
  )
  assert.equal(manual.writingStyle, '新的表达偏好：先给结论，再补一句依据。')
  assert.equal(manual.writingSamples, '一条新样文。')
  assert.equal(manual.writingMemory.rules.length, 1)
  assert.equal(manual.writingMemory.rules[0]!.source, 'manual')
  assert.equal(manual.writingMemory.rules[0]!.text, manual.writingStyle)
  assert.equal(manual.writingMemory.rules[0]!.basis, '作者手动维护')
  assert.equal(manual.writingMemory.versions.length, source.writingMemory!.versions.length + 1)
  assert.equal(manual.writingMemory.versions[0]!.label, '手动修改写作资料')
  assert.equal(manual.writingMemory.versions[0]!.writingStyle, manual.writingStyle)
  assert.equal(manual.summary, source.summary)

  const manualRecord = withWriting(record, manual)
  assert.equal(manualRecord.writingStyle, manual.writingStyle)
  assert.equal(manualRecord.writingMemory?.rules[0]!.text, manual.writingStyle)

  // 只改样文、不改写法时不新增版本，也不改动规则。
  const samplesOnly = persona.applyManualWritingEdit(
    demoSource(manualRecord),
    { writingStyle: manual.writingStyle, writingSamples: '只改样文。' },
    memoryClock(),
  )
  assert.equal(samplesOnly.writingStyle, manual.writingStyle)
  assert.equal(samplesOnly.writingSamples, '只改样文。')
  assert.equal(samplesOnly.writingMemory.versions.length, manual.writingMemory.versions.length)
  assert.equal(samplesOnly.writingMemory.rules.length, manual.writingMemory.rules.length)

  // 回退到初始版本：恢复早先写法与空规则，并追加一条回退快照。
  const rollback = persona.rollbackWritingMemory(demoSource(manualRecord), fixtures.DEMO_WRITING_VERSION_ID, memoryClock())
  assert.ok(rollback)
  assert.equal(rollback.restoredLabel, '手动修改写作资料')
  assert.equal(rollback.writingStyle, '早先的写法：先铺背景，再给结论。')
  assert.deepEqual(rollback.writingMemory.rules, [])
  assert.equal(rollback.writingMemory.versions.length, manual.writingMemory.versions.length + 1)
  assert.equal(rollback.writingMemory.versions[0]!.label, '回退：手动修改写作资料')
  assert.equal(rollback.writingMemory.pendingCandidates.length, 0)
  assert.equal(rollback.summary, '四海，AI 落地的创业者，真实、口语、短句。')

  assert.equal(persona.rollbackWritingMemory(source, 'missing-version', memoryClock()), null)

  // 回退记录本身也能再次回退。
  const rolledRecord = withWriting(manualRecord, rollback)
  const secondRollback = persona.rollbackWritingMemory(demoSource(rolledRecord), manual.writingMemory.versions[0]!.id, memoryClock())
  assert.ok(secondRollback)
  assert.equal(secondRollback.writingStyle, manual.writingStyle)
  assert.equal(secondRollback.writingMemory.rules.length, 1)
  assert.equal(secondRollback.writingMemory.rules[0]!.text, manual.writingStyle)
})

test('record helpers rename, set default, create, compose, edit modules and attach writing state', () => {
  const records = persona.createInitialRecords()
  const main = records[0]!

  assert.equal(persona.displayNameOf(main), '四海 · AI落地创业者')
  assert.equal(persona.displaySummaryOf(main), '正在用 AI 做业务增长的操盘手，把做过的事讲明白')
  assert.equal(persona.displaySummaryOf(records[1]!), '公众号主理人')
  assert.equal(persona.displaySummaryOf(persona.createRecordFromForm(persona.EMPTY_QUESTIONNAIRE, 'simple', [])), '尚未添加简介')
  assert.equal(persona.positioningNameOf(main), '方案 B｜垂直细分型')
  assert.equal(persona.packagingNameOf(main), '亲和型')
  assert.equal(persona.packagingNameOf(records[1]!), '—')
  assert.equal(persona.formatDateTime('2026-12-15T09:30:00.000Z'), '2026-12-15 09:30')
  assert.equal(persona.formatDate('2026-12-15T09:30:00.000Z'), '2026-12-15')
  assert.equal(persona.formatDateTime(''), '')

  assert.equal(persona.validateRecordName('   '), '请输入档案名称。')
  assert.equal(persona.validateRecordName('新名称'), null)

  const renamed = persona.renameRecord(records, main.id, '  四海的新档案  ')
  assert.equal(renamed.find((record) => record.id === main.id)?.name, '四海的新档案')
  assert.equal(records[0]!.name, '四海 · AI落地创业者')
  assert.equal(renamed.find((record) => record.id === records[1]!.id)?.name, records[1]!.name)
  assert.throws(() => persona.renameRecord(records, main.id, '   '), /请输入档案名称/)

  const defaulted = persona.setDefaultRecord(records, records[1]!.id)
  assert.equal(defaulted.find((record) => record.id === records[1]!.id)?.isActive, true)
  assert.equal(defaulted.find((record) => record.id === main.id)?.isActive, false)
  assert.equal(records[0]!.isActive, true)
  assert.equal(persona.setDefaultRecord(records, 'missing-id'), records)

  const created = persona.createRecordFromForm(
    { ...persona.EMPTY_QUESTIONNAIRE, publicName: ' 新作者 ', role: '顾问' },
    'simple',
    records.map((record) => record.id),
    { now: '2026-12-17T11:00:00.000Z' },
  )
  assert.equal(created.id, 'persona-new-4')
  assert.equal(created.name, '新作者')
  assert.equal(created.mode, 'simple')
  assert.equal(created.isActive, false)
  assert.equal(created.content, '')
  assert.equal(created.candidatesMarkdown, '')
  assert.equal(created.updatedAt, '2026-12-17T11:00:00.000Z')
  assert.equal(persona.phaseOf(created), 'questionnaire')
  assert.equal(created.formData.publicName, ' 新作者 ')
  assert.equal(persona.createRecordFromForm(persona.EMPTY_QUESTIONNAIRE, 'simple', []).name, '未命名人设')
  assert.equal(
    persona.createRecordFromForm({ ...persona.EMPTY_QUESTIONNAIRE, role: '内容编辑' }, 'simple', []).name,
    '内容编辑',
  )

  const upserted = persona.upsertRecord(records, created)
  assert.equal(upserted.length, 4)
  assert.equal(upserted[0]!.id, created.id)
  const replaced = persona.upsertRecord(records, { ...main, summary: '替换后的摘要' })
  assert.equal(replaced.length, 3)
  assert.equal(replaced[0]!.summary, '替换后的摘要')

  const combo = persona.applyMainCombo(main, 'A', 'differentiated', { now: '2026-12-17T12:00:00.000Z' })
  assert.equal(combo.selectedPositioning, 'A')
  assert.equal(combo.selectedPackaging, 'differentiated')
  assert.equal(combo.summary, '用真实的项目实践，陪老板把 AI 落到业务增长里')
  assert.ok(combo.content.includes('方案 A：专业权威型'))
  assert.ok(combo.content.includes('四、账号包装建议｜差异化型'))
  assert.equal(combo.updatedAt, '2026-12-17T12:00:00.000Z')
  assert.equal(main.selectedPositioning, 'B')
  assert.equal(main.selectedPackaging, 'warm')
  assert.equal(main.summary, '正在用 AI 做业务增长的操盘手，把做过的事讲明白')
  assert.throws(
    () => persona.applyMainCombo({ ...main, candidatesMarkdown: '' }, 'A', 'warm'),
    /候选方案内容缺失/,
  )

  const editedModule = persona.applyModuleEdit(
    main,
    'redlines',
    [
      { label: '人设红线', value: '本地改写的人设红线' },
      { label: '内容红线', value: '本地改写的内容红线' },
      { label: '风格红线', value: '本地改写的风格红线' },
    ],
    { now: '2026-12-17T12:30:00.000Z' },
  )
  const editedParsed = persona.parseMainProfile(editedModule.content)
  assert.equal(persona.fieldValue(editedParsed?.redlines, '人设红线'), '本地改写的人设红线')
  assert.equal(persona.fieldValue(editedParsed?.positioning, '一句话专业定位'), '正在用 AI 做业务增长的操盘手，把做过的事讲明白')
  assert.equal(editedModule.updatedAt, '2026-12-17T12:30:00.000Z')
  assert.throws(
    () => persona.applyModuleEdit({ ...main, content: '不是结构化主档' }, 'advantages', []),
    /不是结构化人设主档/,
  )

  const sampled = persona.applySampleCandidates(records[2]!, { now: '2026-12-17T13:00:00.000Z' })
  assert.equal(sampled.candidatesMarkdown, fixtures.DEMO_CANDIDATES_MARKDOWN)
  assert.equal(persona.phaseOf(sampled), 'select')
  assert.equal(sampled.updatedAt, '2026-12-17T13:00:00.000Z')

  const writing = persona.applyManualWritingEdit(
    demoSource(main),
    { writingStyle: '记录用新写法。', writingSamples: '新样文。' },
    memoryClock(),
  )
  const writingUpdated = persona.applyWritingUpdate(main, writing)
  assert.equal(writingUpdated.writingStyle, '记录用新写法。')
  assert.equal(writingUpdated.writingSamples, '新样文。')
  assert.equal(writingUpdated.writingMemory?.rules[0]!.text, '记录用新写法。')
  assert.equal(writingUpdated.summary, main.summary)
  assert.equal(main.writingStyle, fixtures.DEMO_WRITING_STYLE)
})

test('preview notices used by the page carry the shared UI preview contract', () => {
  assert.equal(ui.UI_REFERENCE_LABEL, 'UI 预览')
  const notice = ui.createPreviewNotice('保存写作资料', { target: '四海', effect: '仅更新本页内存。' })
  assert.ok(notice.text.includes('UI 预览'))
  assert.ok(notice.text.includes('未连接真实服务'))
  assert.ok(notice.text.includes('不会调用模型'))
  assert.ok(notice.text.includes('写入持久存储'))
  const blocked = ui.unavailableNotice('添加简历 / 案例附件', { target: '人设问卷' })
  assert.equal(blocked.kind, 'unsupported')
  assert.ok(blocked.text.includes('暂未连接真实服务'))
  assert.ok(ui.previewFooterNote('zh-CN').includes('虚构示例'))
})

test('persona reference source stays scoped, non-network, non-persistent and free of HTML injection', () => {
  const files = readdirSync(FEATURE_DIR).filter((name) => /\.(tsx?|css)$/.test(name))
  assert.deepEqual(
    [...files].sort(),
    [...TSX_FILES, ...PURE_FILES, 'persona-reference.css'].sort(),
    'only the scoped UI-reference files live in this directory',
  )

  const page = readSource('PersonaReferencePage.tsx')
  assert.match(page, /export default function PersonaReferencePage\(\)\s*\{/)
  assert.ok(page.includes('data-testid="persona-reference-page"'))
  assert.ok(page.includes('createPreviewNotice('))
  assert.ok(page.includes('unavailableNotice('))
  assert.ok(page.includes("previewFooterNote('zh-CN')"))
  assert.ok(page.includes('UI_REFERENCE_LABEL'))

  for (const name of TSX_FILES) {
    const source = readSource(name)
    assert.match(source, /export default /, `${name} default export`)
  }

  const tsxCode = TSX_FILES.map((name) => stripComments(readSource(name))).join('\n')
  const modelCode = stripComments(readSource('model.ts'))
  const fixtureCode = stripComments(readSource('fixtures.ts'))
  const allCode = `${tsxCode}\n${modelCode}\n${fixtureCode}`

  // 唯一允许的导入：React、lucide 图标、本页模型 / fixture / CSS、共享只读提示底座。
  for (const name of TSX_FILES) {
    const source = readSource(name)
    for (const specifier of importsOf(source)) {
      const allowed =
        specifier === 'react' ||
        specifier === 'lucide-react' ||
        specifier === './model.ts' ||
        specifier === './fixtures.ts' ||
        specifier === './persona-reference.css' ||
        specifier === '../../../local/ui-reference/index.ts' ||
        /^\.\/[A-Za-z]+\.tsx$/.test(specifier)
      assert.equal(allowed, true, `${name} unexpected import ${specifier}`)
    }
  }
  for (const [name, source] of [
    ['model.ts', readSource('model.ts')],
    ['fixtures.ts', readSource('fixtures.ts')],
  ] as const) {
    for (const specifier of importsOf(source)) {
      const allowed = specifier === './fixtures.ts' || specifier === './model.ts'
      assert.equal(allowed, true, `${name} unexpected import ${specifier}`)
    }
  }

  // 不调用旧服务、Agent、旧 API、IndexedDB、网络、存储、下载或剪贴板。
  assert.equal(
    /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|openDatabase)\b/.test(
      allCode,
    ),
    false,
  )
  assert.equal(/services\/|@\/api|@\/app|@\/services|workbench-tasks|src\/agent|react-router|from ['"]@\//.test(allCode), false)
  assert.equal(
    /dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|srcDoc|<iframe|eval\s*\(|new Function\s*\(/.test(allCode),
    false,
  )
  assert.equal(
    /URL\.createObjectURL|document\.createElement|\.download\s*=|navigator\.clipboard|toPng|html-to-image|html2canvas|window\.open\b/.test(
      allCode,
    ),
    false,
  )
  assert.equal(/https?:\/\//.test(allCode), false, 'no remote URLs in page/model/fixtures')
  assert.equal(/from\s+['"]@no996\/ui/.test(allCode), false, 'does not depend on UI package internals')

  // 页面不读取共享产品样例，也不导入其它业务页面。
  assert.equal(/demoProduct|demoImages|posterCopies|detailHandoff/.test(allCode), false)
  assert.equal(/features\/(?!persona\/ui-reference)/.test(allCode), false)

  // 原版主要状态与补丁新增写作记忆卡的可见文案全部存在。
  const allSource = `${allCode}\n${readSource('persona-reference.css')}`
  for (const label of [
    '人设与写作记忆',
    '人设摘要',
    '已对齐问卷字段',
    '表达偏好',
    '近期同类样文',
    '明确纠正（本次提取用，可留空）',
    '保存写作资料',
    '提取候选并预览差异',
    '第 1–3 步：摘原句与归纳',
    '表达习惯归纳',
    '第 4–5 步：预览差异与确认候选',
    '采用',
    '拒绝',
    '确认应用（采用',
    '待确认项 / 缺口',
    '已确认写法规则',
    '版本记录',
    '回退至此版本',
    '简易版',
    '高级版',
    '工作台',
    '记录',
    '新建人设',
    '保存草稿',
    '填入示例资料',
    '填入示例问卷',
    '下一步',
    '上一步',
    '生成示例方案',
    '正在为',
    '查看示例生成结果',
    '取消并返回问卷',
    '选择主定位与表达风格',
    '保存主定位与表达风格',
    '返回编辑问卷',
    '查看上下文：人物优势 / 目标人群与需求 / 表达红线',
    '人物优势',
    '目标人群与需求',
    '禁止事项与表达红线',
    '编辑本模块',
    '全局编辑',
    '保存本模块',
    '更换主定位与表达风格',
    '编辑问卷',
    '复制全文',
    '导出 .md',
    '包含旧版人设档案记录',
    '查看历史完整原文',
    '已保存',
    '默认人设',
    '演示数据',
    '主定位',
    '表达风格',
    '账号卡预览',
    '档案目录导航',
    '我的人设档案',
    '卡片',
    '列表',
    '查看档案',
    '设为默认',
    '重命名',
    '保存名称',
    '还没有人设档案',
    '正在读取本页人设记录',
    '清空示例记录',
    '恢复示例数据',
    '演示保存失败',
    '清空本页记录',
    '新建空白人设',
    '示例错误',
    'UI 预览',
    '不调用模型',
  ]) {
    assert.ok(allSource.includes(label), `source should include ${label}`)
  }

  // 补丁 02 写作记忆卡的关键 data-* 钩子。
  for (const hook of [
    'data-testid="writing-profile-card"',
    'data-writing-memory="true"',
    'data-testid="persona-summary"',
    'data-testid="writing-memory-preview"',
    'data-testid="original-sentences"',
    'data-testid="writing-analysis"',
    'data-testid="writing-candidates"',
    'data-testid="writing-todo"',
    'data-testid="writing-memory-rules"',
    'data-testid="writing-memory-versions"',
    'data-writing-action="save-profile"',
    'data-writing-action="extract"',
    'data-writing-action="confirm"',
    'data-decision="accept"',
    'data-decision="reject"',
    'data-rollback-version=',
    'data-version-id=',
    'data-writing-rule=',
    'data-aligned-field=',
    'data-candidate-id=',
    'data-candidate-decision=',
  ]) {
    assert.ok(allSource.includes(hook), `source should include ${hook}`)
  }

  // 主档与记录的状态钩子。
  for (const hook of [
    'data-testid="persona-form"',
    'data-testid="persona-generating"',
    'data-testid="persona-select"',
    'data-testid="persona-profile"',
    'data-testid="persona-profile-legacy"',
    'data-testid="persona-profile-empty"',
    'data-testid="persona-preview-card"',
    'data-testid="persona-preview-toc"',
    'data-testid="persona-records"',
    'data-testid="persona-records-empty"',
    'data-persona-id=',
    'data-module=',
    'data-record-id=',
  ]) {
    assert.ok(allSource.includes(hook), `source should include ${hook}`)
  }

  // CSS 只作用在 .persona-ref 与 .dark .persona-ref 上，不覆盖全局。
  const css = readSource('persona-reference.css')
  assert.ok(css.includes('.persona-ref {'))
  assert.equal(/^\s*(?:html|body|:root|#root)\b/m.test(css), false)
  assert.equal(/^\.pr-/m.test(css), false, 'every rule is prefixed by .persona-ref')
  assert.equal(/@import|url\s*\(/i.test(css), false)
  assert.equal(/https?:\/\//.test(css), false)
  const rootBlock = css.match(/\.persona-ref\s*\{([^}]*)\}/)?.[1] ?? ''
  assert.equal(/position\s*:\s*fixed/.test(rootBlock), false)
  assert.ok(css.includes('.dark .persona-ref'))
  assert.ok(css.includes('@media (max-width: 1080px)'))
  assert.ok(css.includes('@media (max-width: 720px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  for (const token of [
    'var(--primary',
    'var(--primary-foreground',
    'var(--border)',
    'var(--card)',
    'var(--foreground)',
    'var(--muted-foreground)',
    'var(--background)',
    'var(--destructive',
    'var(--ring)',
  ]) {
    assert.ok(css.includes(token), `css uses workspace token ${token}`)
  }
  // 没有硬编码的十六进制色值 / rgb 颜色，全部走令牌或 color-mix。
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false)
  assert.equal(/\brgba?\(/.test(css), false)

  // 页面根不允许整页固定定位。
  const pageCssRoot = css.slice(css.indexOf('.persona-ref {'), css.indexOf('}', css.indexOf('.persona-ref {')))
  assert.equal(/position\s*:\s*fixed/.test(pageCssRoot), false)
})
