import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BrainDocumentSaveRequestSchema,
  BrainContextPreviewResultSchema,
  BrainSearchRequestSchema,
  BrainTemplateSaveRequestSchema,
  type BrainDocument,
  type BrainProposal,
  type BrainTemplate,
} from '../../../shared/brain-contract.ts'
import {
  buildDocumentSaveRequest,
  buildContextDraft,
  BRAIN_CONTEXT_DRAFT_MAX_CHARS,
  buildProposalOverrides,
  buildSearchRequest,
  buildTemplateSaveRequest,
  computeProposalChanges,
  documentFormFromDocument,
  documentStatusLabels,
  emptyDocumentForm,
  entityName,
  filterDocuments,
  formatDiffValue,
  formatHash,
  matchesProjectScope,
  parseTags,
  pendingProposals,
  serializeBindings,
  summarizeText,
  templateName,
  truncateText,
  validateDocumentForm,
  validateProposalEdit,
  validateTemplateForm,
  type DocumentFormState,
  type TemplateFieldDraft,
} from '../../../src/features/brain/brain-helpers.ts'

const HASH = 'a'.repeat(64)
const HASH_B = 'b'.repeat(64)

const TEMPLATES: BrainTemplate[] = [
  {
    key: 'blank',
    name: '空白笔记',
    description: '',
    fields: [],
    version: 1,
    builtIn: true,
    createdAt: null,
    updatedAt: null,
  },
  {
    key: 'knowledge',
    name: '知识资料',
    description: '',
    fields: [{ key: 'original', label: '资料原文', kind: 'textarea', required: true }],
    version: 3,
    builtIn: true,
    createdAt: null,
    updatedAt: null,
  },
  {
    key: 'custom_note',
    name: '自定义模板',
    description: '',
    fields: [{ key: 'fact', label: '事实', kind: 'text', required: true }],
    version: 2,
    builtIn: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

function makeDoc(overrides: Partial<BrainDocument> = {}): BrainDocument {
  return {
    id: 'mem_alpha',
    revision: 3,
    previousRevision: 2,
    hash: HASH,
    type: 'knowledge',
    title: 'Alpha 标题',
    body: '第一行正文\n第二行正文',
    status: 'active',
    scope: 'project',
    projectId: 'prj_one',
    bindings: { personaId: 'per_a', channel: 'moments', ruleKey: 'opening' },
    templateKey: 'knowledge',
    templateVersion: 1,
    authority: 'user_authored',
    attribution: 'self',
    privacy: 'internal',
    confidence: 'high',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
    validFrom: '2026-01-02T00:00:00.000Z',
    validTo: null,
    tags: ['口播', '朋友圈'],
    sources: [],
    revisionNote: '',
    restoredFrom: null,
    ...overrides,
  }
}

function proposedFrom(doc: BrainDocument) {
  return {
    type: doc.type,
    title: doc.title,
    body: doc.body,
    scope: doc.scope,
    projectId: doc.projectId,
    bindings: doc.bindings,
    templateKey: doc.templateKey,
    templateVersion: doc.templateVersion,
    authority: 'ai_proposed' as const,
    attribution: 'ai' as const,
    privacy: doc.privacy,
    confidence: 'medium' as const,
    validFrom: doc.validFrom,
    validTo: doc.validTo,
    tags: doc.tags,
    sources: doc.sources,
    revisionNote: doc.revisionNote,
  }
}

function makeProposal(
  target: BrainDocument | null,
  overrides: Partial<BrainProposal> = {},
): BrainProposal {
  const doc = target ?? makeDoc()
  return {
    id: 'prop_one',
    kind: 'update',
    status: 'pending',
    sourceKind: 'manual',
    sourceText: '来源原话',
    rationale: '理由',
    targetId: target ? target.id : null,
    baseRevision: target ? target.revision : null,
    proposed: proposedFrom(doc),
    overrides: null,
    diff: null,
    createdAt: '2026-01-04T00:00:00.000Z',
    updatedAt: '2026-01-04T00:00:00.000Z',
    reviewedAt: null,
    acceptedDocumentId: null,
    acceptedRevision: null,
    ...overrides,
  }
}

function baseForm(overrides: Partial<DocumentFormState> = {}): DocumentFormState {
  return { ...emptyDocumentForm(), title: '真实标题', body: '真实正文', ...overrides }
}

/* ------------------------------ 展示与解析辅助 ------------------------------ */

test('formatHash 只展示 8 位短哈希并加省略号', () => {
  assert.equal(formatHash(HASH), 'aaaaaaaa…')
  assert.equal(formatHash('abcdef'), 'abcdef')
})

test('parseTags 支持中英文逗号与换行，去空去重并截断到 30 个', () => {
  assert.deepEqual(parseTags(' 口播, 朋友圈，口播\n干货 ,,  '), ['口播', '朋友圈', '干货'])
  const many = Array.from({ length: 35 }, (_, index) => `t${index}`).join(',')
  const parsed = parseTags(many)
  assert.equal(parsed.length, 30)
  assert.equal(parsed[29], 't29')
})

test('summarizeText 折叠空白并截断，truncateText 保留换行截断', () => {
  assert.equal(summarizeText('  a\n\n b  c ', 20), 'a b c')
  assert.equal(summarizeText('一二三四五', 4), '一二三…')
  assert.equal(truncateText('一二\n三四五', 4), '一二\n…')
  assert.equal(truncateText('短', 4), '短')
})

test('entityName / templateName 未命中时回退到稳定 id 或键', () => {
  const entities = [
    {
      id: 'per_a',
      type: 'persona' as const,
      name: '林姐',
      description: '',
      status: 'active' as const,
      revision: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ]
  assert.equal(entityName(entities, 'per_a'), '林姐')
  assert.equal(entityName(entities, 'prd_missing'), 'prd_missing')
  assert.equal(entityName(entities, null), '')
  assert.equal(templateName(TEMPLATES, 'knowledge'), '知识资料')
  assert.equal(templateName(TEMPLATES, 'missing_key'), 'missing_key')
})

test('documentStatusLabels 按状态、有效期与权限给出真实标签', () => {
  const now = Date.parse('2026-06-01T00:00:00.000Z')
  assert.deepEqual(documentStatusLabels(makeDoc(), now), ['生效'])
  assert.deepEqual(documentStatusLabels(makeDoc({ status: 'archived' }), now), ['已归档'])
  assert.deepEqual(
    documentStatusLabels(makeDoc({ validTo: '2026-01-01T00:00:00.000Z' }), now),
    ['已失效'],
  )
  assert.deepEqual(
    documentStatusLabels(makeDoc({ authority: 'ai_proposed' }), now),
    ['生效', '待复核'],
  )
  assert.deepEqual(
    documentStatusLabels(makeDoc({ status: 'archived', authority: 'ai_proposed' }), now),
    ['已归档', '待复核'],
  )
})

/* ------------------------------ 表单序列化与校验 ------------------------------ */

test('emptyDocumentForm 默认 blank/个人/private，模板键同步默认类型', () => {
  const form = emptyDocumentForm()
  assert.equal(form.templateKey, 'blank')
  assert.equal(form.type, 'blank')
  assert.equal(form.scope, 'personal')
  assert.equal(form.privacy, 'private')
  assert.equal(form.projectId, '')
  const knowledge = emptyDocumentForm({ templateKey: 'knowledge', type: 'knowledge' })
  assert.equal(knowledge.templateKey, 'knowledge')
  assert.equal(knowledge.type, 'knowledge')
})

test('documentFormFromDocument 映射标签与绑定，版本说明留空', () => {
  const form = documentFormFromDocument(makeDoc())
  assert.equal(form.title, 'Alpha 标题')
  assert.equal(form.scope, 'project')
  assert.equal(form.projectId, 'prj_one')
  assert.equal(form.personaId, 'per_a')
  assert.equal(form.productId, '')
  assert.equal(form.channel, 'moments')
  assert.equal(form.ruleKey, 'opening')
  assert.equal(form.tags, '口播, 朋友圈')
  assert.equal(form.revisionNote, '')
  assert.equal(form.privacy, 'internal')
})

test('serializeBindings 去掉首尾空白并忽略空值', () => {
  assert.deepEqual(
    serializeBindings({ personaId: ' per_a ', productId: '', channel: ' moments', ruleKey: ' ' }),
    { personaId: 'per_a', channel: 'moments' },
  )
  assert.deepEqual(serializeBindings({ personaId: '', productId: '', channel: '', ruleKey: '' }), {})
})

test('新建保存请求：不带 id/expectedRevision/expectedHash，非项目范围 projectId 置空', () => {
  const form = baseForm({
    templateKey: 'knowledge',
    type: 'knowledge',
    scope: 'personal',
    projectId: 'prj_should_be_ignored',
    tags: '口播, 干货, 口播',
    privacy: 'private',
    revisionNote: '  首次填写  ',
    personaId: 'per_a',
    channel: 'moments',
  })
  const request = buildDocumentSaveRequest(form, { kind: 'create' }, TEMPLATES)
  assert.equal(request.title, '真实标题')
  assert.equal(request.projectId, null)
  assert.equal(request.templateKey, 'knowledge')
  assert.equal(request.templateVersion, 3)
  assert.deepEqual(request.tags, ['口播', '干货'])
  assert.equal(request.revisionNote, '首次填写')
  assert.deepEqual(request.bindings, { personaId: 'per_a', channel: 'moments' })
  assert.equal('id' in request, false)
  assert.equal('expectedRevision' in request, false)
  assert.equal('expectedHash' in request, false)
  assert.equal(BrainDocumentSaveRequestSchema.safeParse(request).success, true)
})

test('新建项目范围请求：必须保留 projectId 并通过严格 schema', () => {
  const form = baseForm({
    scope: 'project',
    projectId: 'prj_one',
    templateKey: 'blank',
    type: 'decision',
  })
  const request = buildDocumentSaveRequest(form, { kind: 'create' }, TEMPLATES)
  assert.equal(request.projectId, 'prj_one')
  assert.equal(request.templateVersion, 1)
  assert.equal(BrainDocumentSaveRequestSchema.safeParse(request).success, true)
})

test('编辑保存请求：必须携带 id + expectedRevision + expectedHash；模板未变不带 templateVersion', () => {
  const doc = makeDoc()
  const form = documentFormFromDocument(doc)
  form.title = '改后的标题'
  form.body = '改后的正文'
  const request = buildDocumentSaveRequest(form, { kind: 'edit', document: doc }, TEMPLATES)
  assert.equal(request.id, doc.id)
  assert.equal(request.expectedRevision, doc.revision)
  assert.equal(request.expectedHash, doc.hash)
  assert.equal('templateVersion' in request, false)
  assert.equal(request.projectId, 'prj_one')
  assert.equal(BrainDocumentSaveRequestSchema.safeParse(request).success, true)
})

test('编辑保存请求：切换模板时带新模板的 templateVersion', () => {
  const doc = makeDoc()
  const form = documentFormFromDocument(doc)
  form.templateKey = 'custom_note'
  form.type = 'custom_note'
  const request = buildDocumentSaveRequest(form, { kind: 'edit', document: doc }, TEMPLATES)
  assert.equal(request.templateKey, 'custom_note')
  assert.equal(request.templateVersion, 2)
  assert.equal(BrainDocumentSaveRequestSchema.safeParse(request).success, true)
})

test('validateDocumentForm 拦截缺标题、项目范围缺项目、非法类型/绑定/标签长度', () => {
  assert.match(validateDocumentForm(baseForm({ title: '   ' })) ?? '', /标题/)
  assert.match(
    validateDocumentForm(baseForm({ scope: 'project', projectId: '' })) ?? '',
    /项目/,
  )
  assert.match(validateDocumentForm(baseForm({ type: '中文 类型' })) ?? '', /类型/)
  assert.match(validateDocumentForm(baseForm({ templateKey: 'Bad Key' })) ?? '', /模板键/)
  assert.match(validateDocumentForm(baseForm({ ruleKey: 'a b' })) ?? '', /绑定键/)
  assert.match(validateDocumentForm(baseForm({ tags: 'x'.repeat(41) })) ?? '', /标签/)
  assert.match(validateDocumentForm(baseForm({ title: 'x'.repeat(201) })) ?? '', /标题/)
  assert.equal(validateDocumentForm(baseForm()), null)
  assert.equal(
    validateDocumentForm(baseForm({ scope: 'project', projectId: 'prj_one', privacy: 'public' })),
    null,
  )
})

/* ------------------------------ 搜索与过滤 ------------------------------ */

test('buildSearchRequest 只带非空过滤项且符合 strict schema', () => {
  const full = buildSearchRequest('  口播  ', {
    projectId: 'prj_one',
    status: 'active',
    type: 'knowledge',
    templateKey: '',
  })
  assert.equal(full.query, '口播')
  assert.equal(full.mode, 'current')
  assert.deepEqual(full.filters, {
    status: 'active',
    projectId: 'prj_one',
    type: 'knowledge',
  })
  assert.equal(BrainSearchRequestSchema.safeParse(full).success, true)
  const bare = buildSearchRequest('x', { projectId: '', status: 'all', type: '', templateKey: '' })
  assert.deepEqual(bare.filters, { status: 'all' })
  assert.equal(BrainSearchRequestSchema.safeParse(bare).success, true)
})

test('matchesProjectScope：命中项目或通用条目，排除其他项目', () => {
  assert.equal(matchesProjectScope({ scope: 'project', projectId: 'prj_one' }, 'prj_one'), true)
  assert.equal(matchesProjectScope({ scope: 'project', projectId: 'prj_two' }, 'prj_one'), false)
  assert.equal(matchesProjectScope({ scope: 'project', projectId: null }, 'prj_one'), false)
  assert.equal(matchesProjectScope({ scope: 'personal', projectId: null }, 'prj_one'), true)
  assert.equal(matchesProjectScope({ scope: 'workspace', projectId: null }, 'prj_one'), true)
  assert.equal(matchesProjectScope({ scope: 'project', projectId: 'prj_two' }, ''), true)
})

test('filterDocuments 按项目上下文、状态、类型、模板与本地关键词过滤', () => {
  const docA = makeDoc({ id: 'mem_a', title: '项目资料', type: 'knowledge', templateKey: 'knowledge', tags: [] })
  const docB = makeDoc({
    id: 'mem_b',
    title: '口播偏好',
    body: '开头不要用家人们',
    type: 'preference',
    templateKey: 'blank',
    scope: 'personal',
    projectId: null,
    status: 'active',
    tags: ['口播'],
  })
  const docC = makeDoc({ id: 'mem_c', status: 'archived', title: '归档资料', tags: [] })
  const docD = makeDoc({
    id: 'mem_d',
    title: '别的项目',
    scope: 'project',
    projectId: 'prj_two',
    tags: [],
  })
  const docE = makeDoc({
    id: 'mem_e',
    title: '工作区通用',
    scope: 'workspace',
    projectId: null,
    templateKey: 'blank',
    type: 'blank',
    tags: [],
  })
  const docF = makeDoc({
    id: 'mem_f',
    title: '归档的个人偏好',
    scope: 'personal',
    projectId: null,
    status: 'archived',
    templateKey: 'blank',
    type: 'blank',
    tags: [],
  })
  const all = [docA, docB, docC, docD, docE, docF]
  const base = { projectId: '', status: 'all' as const, type: '', templateKey: '', query: '' }

  const ids = (list: BrainDocument[]) => list.map((doc) => doc.id)
  assert.deepEqual(ids(filterDocuments(all, base)), ['mem_a', 'mem_b', 'mem_c', 'mem_d', 'mem_e', 'mem_f'])

  assert.deepEqual(
    ids(filterDocuments(all, { ...base, projectId: 'prj_one' })),
    ['mem_a', 'mem_b', 'mem_c', 'mem_e', 'mem_f'],
  )
  assert.deepEqual(
    ids(filterDocuments(all, { ...base, projectId: 'prj_one', status: 'active' })),
    ['mem_a', 'mem_b', 'mem_e'],
  )
  assert.deepEqual(
    ids(filterDocuments(all, { ...base, status: 'archived' })),
    ['mem_c', 'mem_f'],
  )
  assert.deepEqual(
    ids(filterDocuments(all, { ...base, type: 'preference' })),
    ['mem_b'],
  )
  assert.deepEqual(
    ids(filterDocuments(all, { ...base, templateKey: 'blank', status: 'active' })),
    ['mem_b', 'mem_e'],
  )
  // 本地关键词命中标题 / 正文 / 标签，大小写不敏感
  assert.deepEqual(ids(filterDocuments(all, { ...base, query: 'ALPHA' })), [])
  assert.deepEqual(ids(filterDocuments([makeDoc({ id: 'mem_x', title: 'Alpha 主题' })], { ...base, query: 'alpha' })), ['mem_x'])
  assert.deepEqual(ids(filterDocuments(all, { ...base, query: '家人们' })), ['mem_b'])
  assert.deepEqual(ids(filterDocuments(all, { ...base, query: '口播' })), ['mem_b'])
})

test('pendingProposals 只留 pending 并按创建时间倒序', () => {
  const older = makeProposal(makeDoc(), {
    id: 'prop_a',
    createdAt: '2026-01-01T00:00:00.000Z',
  })
  const newer = makeProposal(makeDoc(), {
    id: 'prop_b',
    createdAt: '2026-01-03T00:00:00.000Z',
  })
  const accepted = makeProposal(makeDoc(), {
    id: 'prop_c',
    status: 'accepted',
    createdAt: '2026-01-05T00:00:00.000Z',
  })
  const sameTimeB = makeProposal(makeDoc(), {
    id: 'prop_d',
    createdAt: '2026-01-03T00:00:00.000Z',
  })
  const sorted = pendingProposals([older, accepted, newer, sameTimeB])
  assert.deepEqual(
    sorted.map((proposal) => proposal.id),
    ['prop_d', 'prop_b', 'prop_a'],
  )
})

/* ------------------------------ 提案差异与覆盖 ------------------------------ */

test('computeProposalChanges 逐字段对比目标当前版本与 proposed', () => {
  const target = makeDoc()
  const same = makeProposal(target)
  assert.deepEqual(computeProposalChanges(same, target), [])

  const changed = makeProposal(target, {
    proposed: {
      ...proposedFrom(target),
      title: '新标题',
      privacy: 'public',
      tags: ['口播'],
      bindings: { personaId: 'per_a', channel: 'wechat', ruleKey: 'opening' },
    },
  })
  const changes = computeProposalChanges(changed, target)
  assert.deepEqual(
    changes.map((change) => change.field),
    ['title', 'bindings', 'privacy', 'tags'],
  )
  const titleChange = changes.find((change) => change.field === 'title')
  assert.equal(titleChange?.before, 'Alpha 标题')
  assert.equal(titleChange?.after, '新标题')
  const privacyChange = changes.find((change) => change.field === 'privacy')
  assert.equal(privacyChange?.before, 'internal')
  assert.equal(privacyChange?.after, 'public')
  const bindingsChange = changes.find((change) => change.field === 'bindings')
  assert.deepEqual(bindingsChange?.before, {
    personaId: 'per_a',
    channel: 'moments',
    ruleKey: 'opening',
  })
  assert.deepEqual(bindingsChange?.after, {
    personaId: 'per_a',
    channel: 'wechat',
    ruleKey: 'opening',
  })
  const tagsChange = changes.find((change) => change.field === 'tags')
  assert.deepEqual(tagsChange?.before, ['口播', '朋友圈'])
  assert.deepEqual(tagsChange?.after, ['口播'])
})

test('computeProposalChanges 无目标时回退服务端 diff，空 diff 返回空数组', () => {
  const target = makeDoc()
  const withDiff = makeProposal(null, {
    diff: {
      baseRevision: null,
      changes: [{ field: 'title', before: '旧', after: '新' }],
    },
  })
  assert.deepEqual(computeProposalChanges(withDiff, null), [
    { field: 'title', before: '旧', after: '新' },
  ])
  const withoutDiff = makeProposal(null)
  assert.deepEqual(computeProposalChanges(withoutDiff, null), [])
  // 有目标时以当前真实文档为准，而不是旧 baseRevision
  const updatedTarget = makeDoc({ revision: 9, title: '对方改过', hash: HASH_B })
  const changes = computeProposalChanges(makeProposal(target), updatedTarget)
  assert.equal(changes.length, 1)
  assert.equal(changes[0].field, 'title')
  assert.equal(changes[0].before, '对方改过')
})

test('formatDiffValue 字符串原样、空值有标注、对象 JSON 化', () => {
  assert.equal(formatDiffValue(null), '（空）')
  assert.equal(formatDiffValue(undefined), '（空）')
  assert.equal(formatDiffValue(''), '（空字符串）')
  assert.equal(formatDiffValue('多行\n文本'), '多行\n文本')
  assert.equal(formatDiffValue(12), '12')
  assert.equal(formatDiffValue(false), 'false')
  assert.equal(formatDiffValue({ a: 1 }), JSON.stringify({ a: 1 }, null, 2))
  assert.equal(formatDiffValue(['x', 'y']), JSON.stringify(['x', 'y'], null, 2))
})

test('buildProposalOverrides 只在标题/正文相对 proposed 变化时生成部分字段', () => {
  const proposal = makeProposal(makeDoc())
  assert.equal(buildProposalOverrides(proposal, proposal.proposed.title, proposal.proposed.body), undefined)
  assert.deepEqual(
    buildProposalOverrides(proposal, '  改后的标题  ', proposal.proposed.body),
    { title: '改后的标题' },
  )
  assert.deepEqual(buildProposalOverrides(proposal, proposal.proposed.title, '改后的正文'), {
    body: '改后的正文',
  })
  assert.deepEqual(buildProposalOverrides(proposal, '新标题', '新正文'), {
    title: '新标题',
    body: '新正文',
  })
  // 仅尾随空白时 trim 后与提案一致，不生成 title override
  assert.deepEqual(
    buildProposalOverrides(proposal, `${proposal.proposed.title}  `, '新正文'),
    { body: '新正文' },
  )
})

test('validateProposalEdit 拦截空标题、超长标题与超长正文', () => {
  assert.match(validateProposalEdit('   ', '正文') ?? '', /标题/)
  assert.match(validateProposalEdit('x'.repeat(201), '正文') ?? '', /标题/)
  assert.match(validateProposalEdit('标题', 'x'.repeat(60_001)) ?? '', /正文/)
  assert.equal(validateProposalEdit('标题', '正文'), null)
})

/* ------------------------------ 自定义模板 ------------------------------ */

test('validateTemplateForm 校验名称、至少一个字段、字段键格式与重复', () => {
  const row: TemplateFieldDraft = { key: 'fact', label: '本人事实', kind: 'text', required: true }
  assert.match(validateTemplateForm('  ', '', [row]) ?? '', /名称/)
  assert.match(validateTemplateForm('模板', '', []) ?? '', /至少/)
  assert.match(validateTemplateForm('模板', '', [{ ...row, key: 'Fact' }]) ?? '', /字段键/)
  assert.match(validateTemplateForm('模板', '', [{ ...row, label: ' ' }]) ?? '', /显示名/)
  assert.match(validateTemplateForm('模板', '', [row, { ...row }]) ?? '', /重复/)
  assert.equal(validateTemplateForm('模板', '说明', [row]), null)
  // 完全空白的行在保存时被忽略
  assert.equal(
    validateTemplateForm('模板', '', [row, { key: ' ', label: '', kind: 'text', required: false }]),
    null,
  )
})

test('buildTemplateSaveRequest 过滤空白行、去空白并符合 strict schema', () => {
  const request = buildTemplateSaveRequest('  我的模板  ', '  说明  ', [
    { key: ' fact ', label: ' 事实 ', kind: 'textarea', required: true },
    { key: '', label: '', kind: 'text', required: false },
  ])
  assert.equal(request.name, '我的模板')
  assert.equal(request.description, '说明')
  assert.deepEqual(request.fields, [
    { key: 'fact', label: '事实', kind: 'textarea', required: true },
  ])
  assert.equal(BrainTemplateSaveRequestSchema.safeParse(request).success, true)
})

/* ------------------------------ 场景预览带入草稿 ------------------------------ */

const EMPTY_COUNTS = {
  evaluated: 2,
  included: 2,
  excludedPrivate: 1,
  excludedValidity: 0,
  excludedArchived: 0,
  excludedProject: 0,
  excludedBinding: 0,
  excludedPurpose: 0,
}

test('buildContextDraft 只组成用户可见草稿：带版本、依据、正文与未发送说明', () => {
  const result = BrainContextPreviewResultSchema.parse({
    selection: { projectId: null, personaId: null, productId: null, channel: 'moments', purpose: '写朋友圈' },
    items: [
      { document: makeDoc({ id: 'mem_a', title: '开头偏好', body: '先写具体场景，不用家人们开头。' }), reasons: ['作用域匹配', '渠道匹配'] },
      { document: makeDoc({ id: 'mem_b', title: '价格口径', body: '价格以原文为准。', revision: 2 }), reasons: ['作用域匹配'] },
    ],
    missing: [],
    counts: { ...EMPTY_COUNTS },
  })
  const { text, truncated } = buildContextDraft(result, [])
  assert.equal(truncated, false)
  assert.match(text, /本地记忆参考 · 由我手动带入，未发送/)
  assert.match(text, /渠道=moments/)
  assert.match(text, /用途=写朋友圈/)
  assert.match(text, /《开头偏好》 v3/)
  assert.match(text, /依据：作用域匹配；渠道匹配/)
  assert.match(text, /先写具体场景，不用家人们开头。/)
  assert.match(text, /《价格口径》 v2/)
  assert.match(text, /以下是我的本次请求/)
  assert.ok(text.length <= BRAIN_CONTEXT_DRAFT_MAX_CHARS + 200)
})

test('buildContextDraft 空结果明确不带入正文；超预算时截断并说明遗漏', () => {
  const empty = BrainContextPreviewResultSchema.parse({
    selection: { projectId: null, personaId: null, productId: null, channel: null, purpose: null },
    items: [],
    missing: ['未登记主体'],
    counts: { ...EMPTY_COUNTS, included: 0 },
  })
  const emptyDraft = buildContextDraft(empty, [])
  assert.equal(emptyDraft.truncated, false)
  assert.match(emptyDraft.text, /没有可用记忆，本段不带入任何正文/)

  const many = Array.from({ length: 12 }, (_, index) => ({
    document: makeDoc({ id: `mem_${index}`, title: `记忆 ${index}`, body: '正文内容'.repeat(900) }),
    reasons: ['作用域匹配'],
  }))
  const big = BrainContextPreviewResultSchema.parse({
    selection: { projectId: null, personaId: null, productId: null, channel: null, purpose: null },
    items: many,
    missing: [],
    counts: { ...EMPTY_COUNTS, evaluated: 12, included: 12 },
  })
  const limited = buildContextDraft(big, [])
  assert.equal(limited.truncated, true)
  assert.match(limited.text, /草稿已达长度上限/)
  assert.match(limited.text, /另有 \d+ 条未带入|部分正文被截断/)
  assert.ok(limited.text.length < BRAIN_CONTEXT_DRAFT_MAX_CHARS + 400)
  assert.ok(limited.text.includes('以下是我的本次请求'))
})

test('buildContextDraft 记录用户未勾选的可用条数，不把它们说成被隐私/权限排除', () => {
  const result = BrainContextPreviewResultSchema.parse({
    selection: { projectId: null, personaId: null, productId: null, channel: null, purpose: null },
    items: [
      { document: makeDoc({ id: 'mem_a', title: '已勾选的规则', body: '正文 A' }), reasons: ['作用域匹配'] },
    ],
    missing: [],
    counts: { ...EMPTY_COUNTS, evaluated: 3, included: 3 },
  })
  const { text } = buildContextDraft(result, [], { skippedByUser: 2 })
  assert.match(text, /可用 3 条（本次勾选带入 1 条，未勾选 2 条；评估 3 条/)
  assert.match(text, /已排除 隐私 1/)
  assert.ok(text.includes('已勾选的规则'))
  assert.ok(!text.includes('未勾选的第二篇'))
})
