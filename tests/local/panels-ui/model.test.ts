import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PANEL_LIMITS,
  PanelSpecSchema,
  PanelWorkSchema,
  RequestIdSchema,
  createPagePanelProposal,
  type PanelOutput,
  type PanelProposal,
  type PanelSpec,
  type PanelWork,
} from '../../../shared/panel-contract.ts'
import {
  DEFAULT_RECEIVE_SOURCE,
  HANDOFF_TRUNCATED_SUFFIX,
  buildHandoffText,
  cloneEditorDraft,
  createBlankEditorDraft,
  createBlockRow,
  createFieldRow,
  createRoleRow,
  createStepRow,
  draftToRaw,
  editorDraftFromProposal,
  editorDraftFromSpec,
  emptyInputsForFields,
  filterLibraryPanels,
  formatOptionsText,
  groupOutputsBySlot,
  hasAnyInputText,
  latestOutputVersion,
  outputSourceMeta,
  parseDependsOnText,
  parseOptionsText,
  serializeInputs,
  sortActivitiesLatestFirst,
  sortPanelsForLibrary,
  sortWorksByUpdatedDesc,
  toggleDependsOn,
  validateEditorDraft,
  workEditFields,
  workStatusMeta,
  worksForPanel,
  type PanelEditorDraft,
} from '../../../src/features/panels/model.ts'

const T0 = '2026-01-02T03:04:05.000Z'
const T1 = '2026-01-02T04:05:06.000Z'
const T2 = '2026-01-02T05:06:07.000Z'

function panelFromProposal(pageId: 'titles' | 'xiaohongshu' = 'titles'): { proposal: PanelProposal; panel: PanelSpec } {
  const proposal = createPagePanelProposal(pageId)
  const rawDraft = draftToRaw(editorDraftFromProposal(proposal))
  const panel = PanelSpecSchema.parse({
    ...rawDraft,
    id: `panel-${pageId}`,
    revision: 2,
    pinned: false,
    archived: false,
    createdAt: T0,
    updatedAt: T1,
  })
  return { proposal, panel }
}

function makeWork(panel: PanelSpec, patch: Partial<PanelWork> = {}): PanelWork {
  return PanelWorkSchema.parse({
    id: 'work-1',
    revision: 1,
    panelId: panel.id,
    panelRevision: panel.revision,
    name: '青柚上新',
    status: 'ready',
    inputs: { topic: '青柚上新', audience: '年轻白领' },
    projectId: null,
    personaId: null,
    productId: null,
    channel: null,
    handoffText: '',
    conversationId: null,
    outputs: [],
    createdAt: T0,
    updatedAt: T1,
    ...patch,
  })
}

function exampleDraft(overrides: Partial<PanelEditorDraft> = {}): PanelEditorDraft {
  return {
    name: '每周上新文案',
    description: '写三条卖点后由本人审核',
    kind: 'collab',
    scope: 'personal',
    projectId: '',
    pageId: '',
    sourceKind: 'assistant',
    defaultView: 'design',
    fields: [
      { rowId: 'f1', key: 'productName', label: '产品名称', kind: 'text', required: true, placeholder: '例如青柚', optionsText: '' },
      { rowId: 'f2', key: 'channel', label: '渠道', kind: 'select', required: false, placeholder: '', optionsText: '小红书\n视频号' },
      { rowId: 'f3', key: 'notes', label: '补充说明', kind: 'textarea', required: false, placeholder: '', optionsText: '这个文本在非下拉时应被忽略' },
    ],
    blocks: [{ rowId: 'b1', id: 'inputs', type: 'inputs', title: '本页输入' }],
    roles: [
      { rowId: 'r1', id: 'writer', name: '文案', brief: '写三条卖点' },
      { rowId: 'r2', id: 'reviewer', name: '审核员', brief: '核对事实与禁语' },
    ],
    steps: [
      { rowId: 's1', key: 'draft', name: '写卖点', roleId: 'writer', dependsOnText: '', instruction: '只写三条卖点到 copyDraft', outputSlot: 'copyDraft', reviewGate: false },
      { rowId: 's2', key: 'review', name: '审核', roleId: 'reviewer', dependsOnText: 'draft', instruction: '审核并给出意见', outputSlot: 'reviewNotes', reviewGate: true },
    ],
    ...overrides,
  }
}

test('选项文本转换：换行、中英文逗号、分号、顿号均可分隔并去空白', () => {
  assert.deepEqual(parseOptionsText('选项一, 选项二\n选项三，选项四; 选项五、\n'), [
    '选项一',
    '选项二',
    '选项三',
    '选项四',
    '选项五',
  ])
  assert.deepEqual(parseOptionsText(' , \n '), [])
  assert.equal(formatOptionsText(['甲', '乙']), '甲\n乙')
  assert.equal(formatOptionsText(undefined), '')
})

test('dependsOn 文本转换与多选切换', () => {
  assert.deepEqual(parseDependsOnText('draft, fact，review、done;  '), ['draft', 'fact', 'review', 'done'])
  assert.equal(toggleDependsOn('', 'draft'), 'draft')
  assert.equal(toggleDependsOn('draft', 'review'), 'draft, review')
  assert.equal(toggleDependsOn('draft, review', 'draft'), 'review')
  assert.equal(toggleDependsOn('draft, review', 'draft'), 'review')
  assert.equal(toggleDependsOn('draft', '  '), 'draft')
})

test('PanelSpec -> 可编辑草稿是无损往返，且不改动已保存对象', () => {
  const { panel } = panelFromProposal('titles')
  const draft = editorDraftFromSpec(panel)
  assert.equal(draft.name, panel.name)
  assert.equal(draft.pageId, 'titles')
  assert.equal(draft.fields.length, panel.fields.length)
  assert.equal(draft.steps[0]?.dependsOnText, '')
  const validation = validateEditorDraft(draft)
  assert.equal(validation.ok, true)
  assert.equal(validation.value?.name, panel.name)
  const copy = cloneEditorDraft(draft)
  copy.name = '改过的副本'
  copy.fields[0]!.label = '改了'
  assert.equal(draft.name, panel.name)
  assert.notEqual(draft.fields[0]!.label, '改了')
})

test('空白草稿符合真实新建入口，新增行列生成安全唯一键', () => {
  const blank = createBlankEditorDraft()
  assert.equal(blank.name, '')
  assert.equal(blank.fields.length, 0)
  assert.equal(blank.blocks.length, 0)
  assert.equal(blank.roles.length, 0)
  assert.equal(blank.steps.length, 0)
  const invalid = validateEditorDraft(blank)
  assert.equal(invalid.ok, false)
  assert.ok(invalid.issues?.some((issue) => issue.path === 'name'))

  const f1 = createFieldRow(blank)
  const f2 = createFieldRow({ ...blank, fields: [f1] })
  assert.equal(f1.key, 'field')
  assert.equal(f2.key, 'field2')
  const b1 = createBlockRow(blank)
  assert.equal(b1.id, 'block')
  assert.equal(b1.type, 'notes')
  const r1 = createRoleRow(blank)
  assert.equal(r1.id, 'role')
  const s1 = createStepRow({ ...blank, roles: [r1] })
  assert.equal(s1.key, 'step')
  assert.equal(s1.roleId, 'role')
  assert.equal(s1.outputSlot, 'slot')
  const s2 = createStepRow({ ...blank, roles: [r1], steps: [s1] })
  assert.equal(s2.key, 'step2')
  assert.equal(s2.outputSlot, 'slot2')
})

test('draftToRaw：裁剪文本、个人范围强制 projectId=null、非下拉不保存选项、空占位符省略', () => {
  const draft = exampleDraft({ name: '  周报  ', description: ' 说明 ', projectId: 'should-be-ignored' })
  const raw = draftToRaw(draft)
  assert.equal(raw.name, '周报')
  assert.equal(raw.description, '说明')
  assert.equal(raw.projectId, null)
  assert.equal(raw.pageId, null)
  const fields = raw.fields ?? []
  assert.deepEqual(fields[1]?.options, ['小红书', '视频号'])
  assert.equal('options' in (fields[2] ?? {}), false)
  assert.equal('placeholder' in (fields[1] ?? {}), false)
  const personal = validateEditorDraft(draft)
  assert.equal(personal.ok, true)
})

test('PanelDraft 校验：字段键重复与行映射明确', () => {
  const draft = exampleDraft()
  draft.fields.push({ rowId: 'f4', key: 'productName', label: '重复字段', kind: 'text', required: false, placeholder: '', optionsText: '' })
  const result = validateEditorDraft(draft)
  assert.equal(result.ok, false)
  const duplicate = result.issues?.find((issue) => issue.message.includes('字段键重复'))
  assert.ok(duplicate)
  assert.equal(duplicate?.rowKind, 'field')
  assert.equal(duplicate?.rowId, 'f4')
  assert.ok(duplicate?.message.includes('字段 4'))
  assert.ok(duplicate?.path.startsWith('fields.3'))
})

test('PanelDraft 校验：下拉字段必须有选项；选项重复被拒绝', () => {
  const missing = exampleDraft()
  missing.fields[1] = { ...missing.fields[1]!, optionsText: '' }
  const missingResult = validateEditorDraft(missing)
  assert.equal(missingResult.ok, false)
  assert.ok(missingResult.issues?.some((issue) => issue.message.includes('下拉字段必须提供选项')))
  assert.equal(missingResult.issues?.find((issue) => issue.message.includes('下拉字段必须提供选项'))?.rowId, 'f2')

  const dup = exampleDraft()
  dup.fields[1] = { ...dup.fields[1]!, optionsText: '甲, 甲' }
  const dupResult = validateEditorDraft(dup)
  assert.equal(dupResult.ok, false)
  assert.ok(dupResult.issues?.some((issue) => issue.message.includes('下拉字段的选项不能重复')))
})

test('PanelDraft 校验：项目范围缺 projectId 明确报错', () => {
  const draft = exampleDraft({ scope: 'project', projectId: '   ' })
  const result = validateEditorDraft(draft)
  assert.equal(result.ok, false)
  assert.ok(result.issues?.some((issue) => issue.message.includes('项目范围的面板必须绑定 projectId')))
  const ok = validateEditorDraft({ ...draft, projectId: 'project-1' })
  assert.equal(ok.ok, true)
  assert.equal(ok.value?.projectId, 'project-1')
})

test('PanelDraft 校验：缺失岗位引用与依赖环由契约指出', () => {
  const unknownRole = exampleDraft()
  unknownRole.steps[0] = { ...unknownRole.steps[0]!, roleId: 'ghost' }
  const unknownResult = validateEditorDraft(unknownRole)
  assert.equal(unknownResult.ok, false)
  assert.ok(unknownResult.issues?.some((issue) => issue.message.includes('步骤引用了未登记的岗位：ghost')))
  assert.equal(unknownResult.issues?.find((issue) => issue.message.includes('未登记的岗位'))?.rowId, 's1')

  const cycle = exampleDraft()
  cycle.steps[0] = { ...cycle.steps[0]!, dependsOnText: 'review' }
  cycle.steps[1] = { ...cycle.steps[1]!, dependsOnText: 'draft' }
  const cycleResult = validateEditorDraft(cycle)
  assert.equal(cycleResult.ok, false)
  const cycleIssue = cycleResult.issues?.find((issue) => issue.message.includes('步骤依赖存在循环'))
  assert.ok(cycleIssue)
  assert.equal(cycleIssue?.path, 'steps')
})

test('PanelDraft 校验：缺失依赖、重复 dependson 与 unsafe 文本被拒绝，且原始草稿不被修改', () => {
  const draft = exampleDraft()
  draft.steps[1] = { ...draft.steps[1]!, dependsOnText: 'draft, missing' }
  const snapshotBefore = JSON.stringify(draft)
  const result = validateEditorDraft(draft)
  assert.equal(result.ok, false)
  assert.ok(result.issues?.some((issue) => issue.message.includes('步骤依赖了不存在的步骤：missing')))
  assert.equal(JSON.stringify(draft), snapshotBefore)

  const dupDep = exampleDraft()
  dupDep.steps[1] = { ...dupDep.steps[1]!, dependsOnText: 'draft, draft' }
  assert.ok(validateEditorDraft(dupDep).issues?.some((issue) => issue.message.includes('dependsOn 不能重复')))

  const unsafe = exampleDraft({ name: '<script>alert(1)</script>' })
  const unsafeResult = validateEditorDraft(unsafe)
  assert.equal(unsafeResult.ok, false)
  assert.ok(unsafeResult.issues?.some((issue) => issue.message.includes('不允许的内容')))
})

function patched(panel: PanelSpec, patch: Partial<PanelSpec>): PanelSpec {
  return { ...panel, ...patch }
}

test('面板库过滤：固定优先、全部、个人/项目、搜索与已归档分离', () => {
  const { panel: base } = panelFromProposal('titles')
  const { panel: xhs } = panelFromProposal('xiaohongshu')
  const pinnedProject = patched(base, {
    id: 'pinned-project',
    name: '固定项目面板',
    scope: 'project',
    projectId: 'proj-a',
    pinned: true,
    updatedAt: T0,
  })
  const freshPersonal = patched(base, {
    id: 'fresh-personal',
    name: '最新个人面板',
    pageId: 'titles',
    scope: 'personal',
    projectId: null,
    pinned: false,
    updatedAt: T2,
  })
  const archivedPinned = patched(xhs, {
    id: 'archived-one',
    name: '已归档的小红书面板',
    archived: true,
    pinned: true,
    updatedAt: T2,
  })
  const all = [freshPersonal, archivedPinned, pinnedProject]
  const active = filterLibraryPanels(all)
  assert.deepEqual(active.map((panel) => panel.id), ['pinned-project', 'fresh-personal'])
  const pinnedOnly = filterLibraryPanels(all, { pinnedOnly: true })
  assert.deepEqual(pinnedOnly.map((panel) => panel.id), ['pinned-project'])
  assert.deepEqual(filterLibraryPanels(all, { scope: 'project' }).map((panel) => panel.id), ['pinned-project'])
  assert.deepEqual(filterLibraryPanels(all, { scope: 'personal' }).map((panel) => panel.id), ['fresh-personal'])
  assert.deepEqual(filterLibraryPanels(all, { search: '小红书' }).map((panel) => panel.id), [])
  assert.deepEqual(
    filterLibraryPanels(all, { search: '小红书', archived: 'only' }).map((panel) => panel.id),
    ['archived-one'],
  )
  assert.deepEqual(filterLibraryPanels(all, { archived: 'include' }).map((panel) => panel.id), [
    'archived-one',
    'pinned-project',
    'fresh-personal',
  ])
  assert.deepEqual(sortPanelsForLibrary(all).map((panel) => panel.id), [
    'archived-one',
    'pinned-project',
    'fresh-personal',
  ])
})

test('工作输入：新工作空表单、序列化只保留登记字段、任何文本可判断非空', () => {
  const fields = ['topic', 'audience'] as const
  const empty = emptyInputsForFields(fields)
  assert.deepEqual(empty, { topic: '', audience: '' })
  assert.equal(hasAnyInputText(empty), false)
  assert.equal(hasAnyInputText({ topic: '  ', audience: '\n' }), false)
  assert.equal(hasAnyInputText({ topic: '青柚' }), true)
  assert.deepEqual(serializeInputs(fields, { topic: '青柚', unknown: '丢弃', audience: '' }), {
    topic: '青柚',
    audience: '',
  })
  assert.deepEqual(serializeInputs(fields, {}), { topic: '', audience: '' })
})

test('工作编辑字段遵循固定模板修订：同修订显示当前字段，旧修订只编辑已有键', () => {
  const { panel } = panelFromProposal('titles')
  const same = makeWork(panel, { panelRevision: panel.revision })
  assert.deepEqual(
    workEditFields(panel, same).map((field) => field.key),
    panel.fields.map((field) => field.key),
  )
  const old = makeWork(panel, { panelRevision: 1, inputs: { topic: '旧主题', legacyKey: '旧值' } })
  const fields = workEditFields(panel, old)
  assert.deepEqual(fields.map((field) => field.key), ['topic', 'legacyKey'])
  assert.equal(fields.find((field) => field.key === 'topic')?.label, '主题与选题')
  assert.deepEqual(fields.find((field) => field.key === 'legacyKey'), {
    key: 'legacyKey',
    label: 'legacyKey',
    kind: 'textarea',
    required: false,
  })
})

test('输出分组：按槽位稳定分组、按接收顺序编号、最新版本在最后', () => {
  const outputs: PanelOutput[] = [
    { slot: 'copyDraft', text: '第一稿', source: DEFAULT_RECEIVE_SOURCE, updatedAt: T0 },
    { slot: 'reviewNotes', text: '审核意见', source: '审核员', updatedAt: T1 },
    { slot: 'copyDraft', text: '第二稿', source: '助手草稿', updatedAt: T2 },
  ]
  const groups = groupOutputsBySlot(outputs)
  assert.deepEqual(groups.map((group) => group.slot), ['copyDraft', 'reviewNotes'])
  assert.deepEqual(groups[0]?.versions.map((version) => version.version), [1, 2])
  assert.equal(groups[0]?.versions[0]?.output.text, '第一稿')
  assert.equal(groups[0]?.versions[1]?.output.text, '第二稿')
  assert.equal(latestOutputVersion(groups[0]!)?.version, 2)
  assert.equal(latestOutputVersion({ slot: 'empty', versions: [] }), null)
  assert.deepEqual(outputSourceMeta(DEFAULT_RECEIVE_SOURCE), { label: '本人接收', tone: 'ok' })
  assert.deepEqual(outputSourceMeta('助手草稿·待审'), { label: '待审', tone: 'warn' })
  assert.deepEqual(outputSourceMeta('已校对'), { label: '本人接收', tone: 'ok' })
  assert.deepEqual(workStatusMeta('draft'), { label: '草稿', tone: 'warn' })
  assert.deepEqual(workStatusMeta('ready'), { label: '可交接', tone: 'ok' })
  assert.deepEqual(workStatusMeta('archived'), { label: '已归档', tone: 'muted' })
})

test('工作排序与筛选：按更新时间倒序，不混入其他面板工作', () => {
  const { panel } = panelFromProposal('titles')
  const w1 = makeWork(panel, { id: 'w1', updatedAt: T0 })
  const w2 = makeWork(panel, { id: 'w2', updatedAt: T2 })
  const other = makeWork(panel, { id: 'w3', panelId: 'other-panel', updatedAt: T1 })
  assert.deepEqual(worksForPanel([w1, other, w2], panel.id).map((work) => work.id), ['w2', 'w1'])
  assert.deepEqual(sortWorksByUpdatedDesc([w1, w2, other]).map((work) => work.id), ['w2', 'w3', 'w1'])

  const acts = sortActivitiesLatestFirst([
    { id: 'act-1', at: T0, action: 'panel.save', actor: 'owner', panelId: panel.id, workId: null, requestId: null, summary: '新建' },
    { id: 'act-2', at: T2, action: 'work.create', actor: 'owner', panelId: panel.id, workId: 'w1', requestId: null, summary: '新建工作' },
  ])
  assert.deepEqual(acts.map((item) => item.id), ['act-2', 'act-1'])
})

test('交接文本：包含面板/工作/输入/岗位/步骤/最新交付、未发送提醒，且不超长度上限', () => {
  const { panel } = panelFromProposal('titles')
  const work = makeWork(panel, {
    inputs: { topic: '青柚上新', audience: '年轻白领', platform: '小红书', bannedWords: '最, 第一' },
    outputs: [
      { slot: 'titleDraft', text: '旧标题', source: DEFAULT_RECEIVE_SOURCE, updatedAt: T0 },
      { slot: 'titleDraft', text: '新标题', source: '助手草稿·待审', updatedAt: T2 },
    ],
  })
  const text = buildHandoffText(panel, work)
  assert.ok(text.includes('未发送'))
  assert.ok(text.includes(panel.name))
  assert.ok(text.includes('青柚上新'))
  assert.ok(text.includes('年轻白领'))
  assert.ok(text.includes(panel.steps[0]!.name))
  assert.ok(text.includes(panel.roles[0]!.name))
  assert.ok(text.includes('titleDraft'))
  assert.ok(text.includes('第 2 版'))
  assert.ok(text.includes('新标题'))
  assert.ok(!text.includes('旧标题'))
  assert.ok(text.includes('不会自动派发'))
  assert.ok(text.includes('不会自动修改原页面控件'))
  assert.ok(Array.from(text).length <= PANEL_LIMITS.handoffText)

  const huge = makeWork(panel, {
    inputs: { topic: '长'.repeat(3900) },
    outputs: [
      { slot: 'titleDraft', text: '稿'.repeat(12000), source: DEFAULT_RECEIVE_SOURCE, updatedAt: T2 },
    ],
  })
  const clamped = buildHandoffText(panel, huge)
  assert.ok(Array.from(clamped).length <= PANEL_LIMITS.handoffText)
  assert.ok(clamped.endsWith(HANDOFF_TRUNCATED_SUFFIX))
})

test('请求 id 生成与共享 RequestIdSchema 兼容', async () => {
  const { newRequestId } = await import('../../../src/features/panels/api.ts')
  const first = newRequestId()
  const second = newRequestId()
  assert.notEqual(first, second)
  assert.equal(RequestIdSchema.safeParse(first).success, true)
  assert.equal(RequestIdSchema.safeParse(second).success, true)
})
