import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PAGE_IDS,
  PAGE_REGISTRY,
  PANEL_LIMITS,
  PanelInputsSchema,
  PanelSnapshotSchema,
  SavePanelRequestSchema,
  SourceSchema,
  WorkCreateRequestSchema,
  WorkHandoffRequestSchema,
  WorkReceiveRequestSchema,
  createPagePanelProposal,
  declaredOutputSlots,
  findUnsafeText,
  type PanelSpec,
  type PanelWork,
} from '../../../shared/panel-contract.ts'
import {
  DEFAULT_RECEIVE_SOURCE,
  PAGE_BRIDGE_PATHS,
  buildHandoffDraft,
  buildHandoffRequest,
  buildReceiveRequest,
  buildSavePanelRequest,
  buildWorkCreateRequest,
  buildWorkName,
  collectPanelInputs,
  declaredSlotsForWork,
  filterPagePanels,
  filterPageWorks,
  formatWorkStamp,
  isCurrentPageWork,
  isRegisteredPageId,
  normalizeReceiveSource,
  pageBridgeTitle,
  panelForWork,
  resolveWorkbenchPageId,
  sortOutputsNewestFirst,
  sortWorksNewestFirst,
  workOptionLabel,
} from '../../../src/features/panels/page-bridge/helpers.ts'

function makePanel(overrides: Partial<PanelSpec> & Pick<PanelSpec, 'id' | 'name'>): PanelSpec {
  return {
    revision: 1,
    description: '',
    kind: 'quick',
    scope: 'personal',
    projectId: null,
    pageId: 'titles',
    sourceKind: 'page',
    fields: [],
    blocks: [],
    roles: [],
    steps: [],
    defaultView: 'design',
    pinned: false,
    archived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeWork(overrides: Partial<PanelWork> & Pick<PanelWork, 'id' | 'panelId'>): PanelWork {
  return {
    revision: 1,
    panelRevision: 1,
    name: '一份工作',
    status: 'draft',
    inputs: {},
    projectId: null,
    personaId: null,
    productId: null,
    channel: null,
    handoffText: '',
    conversationId: null,
    outputs: [],
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

test('resolveWorkbenchPageId only accepts the 23 registered /workbench/<pageId> routes', () => {
  assert.equal(PAGE_IDS.length, 23)
  for (const pageId of PAGE_IDS) {
    assert.equal(resolveWorkbenchPageId(`/workbench/${pageId}`), pageId)
    assert.equal(resolveWorkbenchPageId(`/workbench/${pageId}/`), pageId)
    assert.equal(isRegisteredPageId(pageId), true)
  }
  assert.equal(resolveWorkbenchPageId('/workbench/video-script'), 'video-script')
  assert.equal(resolveWorkbenchPageId('/workbench/live-script'), 'live-script')
  assert.equal(resolveWorkbenchPageId('/workbench/script-lab'), null)
  assert.equal(resolveWorkbenchPageId('/workbench/panels'), null)
  assert.equal(resolveWorkbenchPageId('/workbench'), null)
  assert.equal(resolveWorkbenchPageId('/'), null)
  assert.equal(resolveWorkbenchPageId('/workbench/titles/extra'), null)
  assert.equal(resolveWorkbenchPageId('/workbench/titles?x=1'), null)
  assert.equal(resolveWorkbenchPageId('workbench/titles'), null)
  assert.equal(isRegisteredPageId('script-lab'), false)
  assert.equal(isRegisteredPageId('panels'), false)
})

test('pageBridgeTitle and work stamps stay deterministic and within limits', () => {
  assert.equal(pageBridgeTitle({ label: '爆款标题' }), '爆款标题 · 本页工作台')
  const date = new Date(2026, 11, 18, 9, 5, 0)
  assert.equal(formatWorkStamp(date), '2026-12-18 09:05')
  assert.equal(formatWorkStamp(new Date(Number.NaN)), '时间未知')
  assert.equal(buildWorkName('爆款标题', date), '爆款标题 · 2026-12-18 09:05')

  const longLabel = '很长'.repeat(60)
  const longName = buildWorkName(longLabel, date)
  assert.ok([...longName].length <= PANEL_LIMITS.workName)
  assert.ok(longName.endsWith(' · 2026-12-18 09:05'))
})

test('every page template builds a valid /panels/save body with only allowed keys', () => {
  const expectedKeys = [
    'blocks',
    'defaultView',
    'description',
    'fields',
    'kind',
    'name',
    'pageId',
    'projectId',
    'requestId',
    'roles',
    'scope',
    'sourceKind',
    'steps',
  ]
  const bodyKeys = Object.keys(buildSavePanelRequest(createPagePanelProposal('titles'), 'rid')).sort()
  assert.deepEqual(bodyKeys, expectedKeys)

  for (const pageId of PAGE_IDS) {
    const proposal = createPagePanelProposal(pageId)
    assert.equal(proposal.pageId, pageId)
    assert.equal(proposal.name, `${PAGE_REGISTRY[pageId].label}工作面板`)
    const requestId = '11111111-1111-4111-8111-111111111111'
    const body = buildSavePanelRequest(proposal, requestId)
    assert.deepEqual(Object.keys(body).sort(), expectedKeys)
    assert.equal(body.requestId, requestId)
    assert.equal(body.pageId, pageId)
    assert.equal('proposalId' in body, false)
    assert.equal('notice' in body, false)
    assert.equal('missing' in body, false)
    assert.equal('generatedBy' in body, false)
    assert.equal(SavePanelRequestSchema.safeParse(body).success, true)
  }
})

test('buildSavePanelRequest never shares mutable arrays with the proposal', () => {
  const proposal = createPagePanelProposal('video-script')
  const body = buildSavePanelRequest(proposal, 'request-0001')
  assert.ok(body.fields && body.fields.length === proposal.fields.length)
  assert.ok(body.steps && body.steps[0])
  assert.ok(body.blocks && body.blocks[0])
  assert.notEqual(body.fields, proposal.fields)
  assert.notEqual(body.fields[0], proposal.fields[0])
  assert.notEqual(body.steps[0], proposal.steps[0])
  assert.notEqual(body.steps[0]!.dependsOn, proposal.steps[0]!.dependsOn)
})

test('buildHandoffDraft names panel and page, lists every field and asks the user to verify before sending', () => {
  const proposal = createPagePanelProposal('titles')
  const text = buildHandoffDraft({
    pageLabel: '爆款标题',
    panelName: '爆款标题工作面板',
    fields: proposal.fields,
    values: {
      topic: '秋季通勤穿搭',
      audience: '一线城市上班族',
      platform: '小红书',
      bannedWords: '',
    },
    stamp: '2026-12-18 09:05',
  })
  assert.ok(text.includes('面板：爆款标题工作面板'))
  assert.ok(text.includes('页面：爆款标题'))
  assert.ok(text.includes('2026-12-18 09:05'))
  for (const field of proposal.fields) {
    assert.ok(text.includes(`- ${field.label}：`), `missing field label ${field.label}`)
  }
  assert.ok(text.includes('- 主题与选题：秋季通勤穿搭'))
  assert.ok(text.includes('- 目标受众：一线城市上班族'))
  assert.ok(text.includes('- 平台：小红书'))
  assert.ok(text.includes('- 禁语与禁用词：（未填写）'))
  assert.ok(text.includes('尚未发送'))
  assert.ok(text.includes('核对'))
  assert.ok(text.includes('发送'))
  assert.ok(text.includes('回填'))
  assert.equal(findUnsafeText(text), null)
  assert.ok([...text].length <= PANEL_LIMITS.handoffText)
  assert.equal(WorkHandoffRequestSchema.safeParse({
    requestId: 'request-0001',
    workId: 'work-a',
    expectedRevision: 1,
    text,
    conversationId: null,
  }).success, true)
})

test('buildHandoffDraft keeps its instructions and the length limit with huge inputs', () => {
  const fields = Array.from({ length: 24 }, (_, index) => ({
    key: `field${index}`,
    label: `字段${index + 1}`,
  }))
  const values: Record<string, string> = {}
  for (const field of fields) values[field.key] = '稿'.repeat(PANEL_LIMITS.inputValue)
  const text = buildHandoffDraft({
    pageLabel: '朋友圈运营',
    panelName: '超长影子的朋友圈面板',
    fields,
    values,
    stamp: '2026-12-18 09:05',
  })
  assert.ok([...text].length <= PANEL_LIMITS.handoffText)
  assert.ok(text.includes('面板：超长影子的朋友圈面板'))
  assert.ok(text.includes('页面：朋友圈运营'))
  assert.ok(text.includes('请先核对'))
  assert.ok(text.includes('尚未发送的交接草稿'))
  assert.ok(text.includes('回填'))
  for (const field of fields) assert.ok(text.includes(`- ${field.label}：`))
  assert.equal(findUnsafeText(text), null)

  const empty = buildHandoffDraft({
    pageLabel: '我的项目',
    panelName: '空面板',
    fields: [],
    values: {},
    stamp: '2026-12-18 09:05',
  })
  assert.ok(empty.includes('（此面板没有输入字段）'))
  assert.ok(empty.includes('尚未发送'))
})

test('buildHandoffDraft normalizes line endings and marks whitespace-only values blank', () => {
  const text = buildHandoffDraft({
    pageLabel: '小红书工坊',
    panelName: '笔记面板',
    fields: [
      { key: 'body', label: '正文' },
      { key: 'note', label: '备注' },
    ],
    values: { body: '第一行\r\n第二行', note: '   ' },
    stamp: '2026-12-18 09:05',
  })
  assert.ok(text.includes('- 正文：第一行\n第二行'))
  assert.ok(text.includes('- 备注：（未填写）'))
  assert.equal(text.includes('\r'), false)
})

test('collectPanelInputs omits blank optional fields and reports missing or oversized fields', () => {
  const fields = [
    { key: 'productName', label: '产品名称', required: true },
    { key: 'sellingPoints', label: '卖点', required: false },
    { key: 'specs', label: '规格与事实', required: true },
  ]
  const collected = collectPanelInputs(fields, {
    productName: '   ',
    sellingPoints: '青柚清香',
    specs: '330 mL',
    extra: 'not a declared field',
  })
  assert.deepEqual(collected.missing, ['产品名称'])
  assert.deepEqual(collected.tooLong, [])
  assert.deepEqual(collected.inputs, { sellingPoints: '青柚清香', specs: '330 mL' })
  assert.equal(PanelInputsSchema.safeParse(collected.inputs).success, true)

  const tooLong = collectPanelInputs(fields, {
    productName: '青柚',
    sellingPoints: 'x'.repeat(PANEL_LIMITS.inputValue + 1),
    specs: '330 mL',
  })
  assert.deepEqual(tooLong.missing, [])
  assert.deepEqual(tooLong.tooLong, ['卖点'])
  assert.equal('sellingPoints' in tooLong.inputs, false)

  const blankOptional = collectPanelInputs(fields, { productName: '青柚', specs: '330 mL' })
  assert.deepEqual(blankOptional.inputs, { productName: '青柚', specs: '330 mL' })
})

test('filterPagePanels keeps current-page panels, drops archived, and sorts pinned then newest', () => {
  const panels: PanelSpec[] = [
    makePanel({ id: 'panel-a', name: 'A', pageId: 'titles', updatedAt: '2026-12-03T00:00:00.000Z' }),
    makePanel({ id: 'panel-b', name: 'B', pageId: 'titles', pinned: true, updatedAt: '2026-12-02T00:00:00.000Z' }),
    makePanel({ id: 'panel-c', name: 'C', pageId: 'titles', archived: true, updatedAt: '2026-12-06T00:00:00.000Z' }),
    makePanel({ id: 'panel-d', name: 'D', pageId: 'voice', updatedAt: '2026-12-07T00:00:00.000Z' }),
  ]
  const visible = filterPagePanels(panels, 'titles')
  assert.deepEqual(visible.map((panel) => panel.id), ['panel-b', 'panel-a'])
  assert.deepEqual(filterPagePanels(panels, 'voice').map((panel) => panel.id), ['panel-d'])
  assert.deepEqual(filterPagePanels(panels, 'moments'), [])
})

test('filterPageWorks matches the current page or the selected panel id and keeps history', () => {
  const pa = makePanel({ id: 'panel-a', name: 'A', pageId: 'titles' })
  const pb = makePanel({ id: 'panel-b', name: 'B', pageId: 'voice' })
  const panels = [pa, pb]
  const w1 = makeWork({ id: 'work-a1', panelId: 'panel-a', updatedAt: '2026-12-02T00:00:00.000Z' })
  const w2 = makeWork({ id: 'work-b1', panelId: 'panel-b', updatedAt: '2026-12-04T00:00:00.000Z' })
  const w3 = makeWork({ id: 'work-x1', panelId: 'missing-panel', updatedAt: '2026-12-01T00:00:00.000Z' })
  const w4 = makeWork({ id: 'work-a2', panelId: 'panel-a', updatedAt: '2026-12-05T00:00:00.000Z' })
  const works = [w1, w2, w3, w4]

  assert.deepEqual(
    filterPageWorks(works, panels, 'titles').map((work) => work.id),
    ['work-a1', 'work-a2'],
  )
  assert.deepEqual(
    filterPageWorks(works, panels, 'titles', 'panel-b').map((work) => work.id),
    ['work-a1', 'work-b1', 'work-a2'],
  )
  assert.deepEqual(
    filterPageWorks(works, panels, 'titles', 'missing-panel').map((work) => work.id),
    ['work-a1', 'work-x1', 'work-a2'],
  )
  assert.deepEqual(
    filterPageWorks(works, panels, 'voice').map((work) => work.id),
    ['work-b1'],
  )
  assert.deepEqual(
    sortWorksNewestFirst(filterPageWorks(works, panels, 'titles')).map((work) => work.id),
    ['work-a2', 'work-a1'],
  )
  assert.deepEqual(works.map((work) => work.id), ['work-a1', 'work-b1', 'work-x1', 'work-a2'])
})

test('declared slots, panel lookup, page origin and work labels come from the static panel snapshot', () => {
  const withSteps = makePanel({
    id: 'panel-steps',
    name: '带步骤',
    pageId: 'titles',
    steps: [
      {
        key: 'draft',
        name: '起草',
        roleId: 'owner',
        dependsOn: [],
        instruction: '写标题',
        outputSlot: 'titleDraft',
        reviewGate: true,
      },
      {
        key: 'review',
        name: '复核',
        roleId: 'owner',
        dependsOn: ['draft'],
        instruction: '核对标题',
        outputSlot: 'reviewNotes',
        reviewGate: true,
      },
      {
        key: 'rewrite',
        name: '改写',
        roleId: 'owner',
        dependsOn: ['review'],
        instruction: '再写一版',
        outputSlot: 'titleDraft',
        reviewGate: true,
      },
    ],
  })
  const withBlock = makePanel({
    id: 'panel-block',
    name: '快速面板',
    pageId: 'moments',
    blocks: [
      { id: 'inputs', type: 'inputs', title: '输入' },
      { id: 'deliverable', type: 'outputs', title: '交付' },
    ],
  })
  const noSlots = makePanel({ id: 'panel-none', name: '无槽', pageId: 'titles' })
  const panels = [withSteps, withBlock, noSlots]
  const workSteps = makeWork({ id: 'work-1', panelId: 'panel-steps' })
  const workBlock = makeWork({ id: 'work-2', panelId: 'panel-block' })
  const workNone = makeWork({ id: 'work-3', panelId: 'panel-none' })
  const workMissing = makeWork({ id: 'work-4', panelId: 'missing-panel' })

  assert.equal(panelForWork(workSteps, panels)?.name, '带步骤')
  assert.equal(panelForWork(workMissing, panels), undefined)
  assert.deepEqual(declaredSlotsForWork(workSteps, panels, declaredOutputSlots), ['titleDraft', 'reviewNotes'])
  assert.deepEqual(declaredSlotsForWork(workBlock, panels, declaredOutputSlots), ['deliverable'])
  assert.deepEqual(declaredSlotsForWork(workNone, panels, declaredOutputSlots), [])
  assert.deepEqual(declaredSlotsForWork(workMissing, panels, declaredOutputSlots), [])

  assert.equal(isCurrentPageWork(workSteps, panels, 'titles'), true)
  assert.equal(isCurrentPageWork(workBlock, panels, 'titles'), false)
  assert.equal(isCurrentPageWork(workBlock, panels, 'moments'), true)
  assert.equal(isCurrentPageWork(workMissing, panels, 'titles'), false)

  assert.equal(workOptionLabel({ name: '秋季上新', revision: 3, status: 'ready' }, '爆款标题工作面板'), '秋季上新 · 爆款标题工作面板 · 可继续 · 修订 3')
  assert.equal(workOptionLabel({ name: '无面板工作', revision: 1, status: 'archived' }, null), '无面板工作 · 未知面板 · 已归档 · 修订 1')
})

test('normalizeReceiveSource trims, collapses whitespace and defaults blank to 本人粘贴·已审', () => {
  assert.equal(DEFAULT_RECEIVE_SOURCE, '本人粘贴·已审')
  assert.equal(normalizeReceiveSource(''), DEFAULT_RECEIVE_SOURCE)
  assert.equal(normalizeReceiveSource('   \n\t '), DEFAULT_RECEIVE_SOURCE)
  assert.equal(normalizeReceiveSource('  本人整理\n  已核对  '), '本人整理 已核对')
  const normalized = normalizeReceiveSource('同事 · 复核')
  assert.equal(SourceSchema.safeParse(normalized).success, true)
  assert.equal(SourceSchema.safeParse(DEFAULT_RECEIVE_SOURCE).success, true)
})

test('sortOutputsNewestFirst orders by updatedAt desc, breaks ties by later append and does not mutate', () => {
  const outputs = [
    { slot: 'titleDraft', text: '旧稿', source: '本人粘贴·已审', updatedAt: '2026-12-01T00:00:00.000Z' },
    { slot: 'titleDraft', text: '并列先入', source: '本人粘贴·已审', updatedAt: '2026-12-03T00:00:00.000Z' },
    { slot: 'reviewNotes', text: '最新', source: '本人整理', updatedAt: '2026-12-04T00:00:00.000Z' },
    { slot: 'titleDraft', text: '并列后入', source: '本人粘贴·已审', updatedAt: '2026-12-03T00:00:00.000Z' },
  ]
  const sorted = sortOutputsNewestFirst(outputs)
  assert.deepEqual(sorted.map((output) => output.text), ['最新', '并列后入', '并列先入', '旧稿'])
  assert.deepEqual(outputs.map((output) => output.text), ['旧稿', '并列先入', '最新', '并列后入'])
  assert.deepEqual(sortOutputsNewestFirst([]), [])
})

test('request builders match the shared strict request schemas and the actual panel routes', () => {
  assert.deepEqual(PAGE_BRIDGE_PATHS, {
    snapshot: '/panels/snapshot',
    save: '/panels/save',
    proposalFromText: '/panels/proposal-from-text',
    workCreate: '/panels/work/create',
    workHandoff: '/panels/work/handoff',
    workReceive: '/panels/work/receive',
  })

  const panel = makePanel({ id: 'panel-a', name: '标题面板', pageId: 'titles', projectId: 'project-1', scope: 'project' })
  const createBody = buildWorkCreateRequest(panel, '爆款标题 · 2026-12-18 09:05', { topic: '秋季通勤' }, 'request-0001')
  assert.deepEqual(Object.keys(createBody).sort(), ['inputs', 'name', 'panelId', 'projectId', 'requestId'])
  assert.equal(createBody.projectId, 'project-1')
  assert.equal(WorkCreateRequestSchema.safeParse(createBody).success, true)

  const work = makeWork({ id: 'work-a', panelId: 'panel-a', revision: 2 })
  const handoffText = buildHandoffDraft({
    pageLabel: '爆款标题',
    panelName: '标题面板',
    fields: [{ key: 'topic', label: '主题与选题' }],
    values: { topic: '秋季通勤' },
    stamp: '2026-12-18 09:05',
  })
  const handoffBody = buildHandoffRequest(work, handoffText, 'request-0002')
  assert.deepEqual(Object.keys(handoffBody).sort(), ['conversationId', 'expectedRevision', 'requestId', 'text', 'workId'])
  assert.equal(handoffBody.expectedRevision, 2)
  assert.equal(handoffBody.conversationId, null)
  assert.equal(WorkHandoffRequestSchema.safeParse(handoffBody).success, true)

  const receiveBody = buildReceiveRequest(
    work,
    { slot: 'titleDraft', text: '三版标题', source: DEFAULT_RECEIVE_SOURCE },
    'request-0003',
  )
  assert.deepEqual(Object.keys(receiveBody).sort(), ['expectedRevision', 'requestId', 'slot', 'source', 'text', 'workId'])
  assert.equal(receiveBody.expectedRevision, 2)
  assert.equal(receiveBody.slot, 'titleDraft')
  assert.equal(WorkReceiveRequestSchema.safeParse(receiveBody).success, true)
})

test('PanelSnapshotSchema accepts a snapshot built from helper inputs (panel + work shape)', () => {
  const proposal = createPagePanelProposal('moments')
  const saveBody = SavePanelRequestSchema.parse(buildSavePanelRequest(proposal, 'request-0001'))
  const saved: PanelSpec = {
    ...saveBody,
    description: saveBody.description ?? '',
    kind: saveBody.kind ?? 'quick',
    scope: saveBody.scope ?? 'personal',
    projectId: saveBody.projectId ?? null,
    pageId: saveBody.pageId ?? null,
    sourceKind: saveBody.sourceKind ?? 'blank',
    fields: saveBody.fields ?? [],
    blocks: saveBody.blocks ?? [],
    roles: saveBody.roles ?? [],
    steps: saveBody.steps ?? [],
    defaultView: saveBody.defaultView ?? 'design',
    id: 'panel-moments',
    revision: 1,
    pinned: false,
    archived: false,
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
  }
  delete (saved as unknown as Record<string, unknown>).requestId
  const work = makeWork({
    id: 'work-moments',
    panelId: 'panel-moments',
    inputs: { momentsGoal: '上新预热' },
    outputs: [
      { slot: 'momentsDraft', text: '三稿已审', source: DEFAULT_RECEIVE_SOURCE, updatedAt: '2026-12-18T01:00:00.000Z' },
    ],
  })
  const snapshot = PanelSnapshotSchema.parse({ panels: [saved], works: [work], activities: [] })
  assert.deepEqual(filterPagePanels(snapshot.panels, 'moments').map((panel) => panel.id), ['panel-moments'])
  assert.deepEqual(filterPageWorks(snapshot.works, snapshot.panels, 'moments').map((item) => item.id), ['work-moments'])
  assert.deepEqual(
    declaredSlotsForWork(snapshot.works[0]!, snapshot.panels, declaredOutputSlots),
    ['momentsDraft'],
  )
})
