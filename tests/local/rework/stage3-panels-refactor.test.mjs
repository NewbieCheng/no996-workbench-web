/**
 * E2 stage3 panels refactor guard.
 *
 * Covers the extracted pure models (batch draft/request rules, work-group
 * recipient and filtering rules, board node entries/runtime state, panorama
 * anchors/edge geometry/stored preferences), SSR of the original panel entries
 * and controlled presentational components, and the public delegation seams.
 *
 * No browser storage, network, model or DSH process is used; localStorage is
 * replaced with an in-memory map only where the pure helpers require it.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const STAGE3 = 'plugins/workbench-brand/src/client/stage3'

const primitivesStub = (() => {
  const Icon = (props) => React.createElement('svg', { 'aria-hidden': 'true', ...props })
  const Modal = ({ open, children, title, description, footer }) => {
    if (!open) return null
    return React.createElement('div', { role: 'dialog', 'data-stub-modal': '' },
      React.createElement('h2', null, title),
      description ? React.createElement('p', { 'data-stub-description': '' }, description) : null,
      children,
      footer)
  }
  return {
    IconCheckOutlineRegular: Icon,
    IconChevronDownOutlineRegular: Icon,
    IconChevronLeftOutlineRegular: Icon,
    IconChevronRightOutlineRegular: Icon,
    IconCloseOutlineRegular: Icon,
    IconInfoOutlineRegular: Icon,
    IconSearchOutlineRegular: Icon,
    IconWarningOutlineRegular: Icon,
    Modal,
    Tooltip: ({ children }) => children ?? null,
  }
})()

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'text' },
    external: [
      'react',
      'react/jsx-runtime',
      'react-dom',
      'react-dom/server',
      '@deepseek-ai/dsh-client-ui-primitives',
    ],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  const customRequire = (id) => {
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return primitivesStub
    return require(id)
  }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(customRequire, module, module.exports)
  return module.exports
}

const batchModel = await loadModule(`${STAGE3}/batch/model.ts`)
const batchPanel = await loadModule(`${STAGE3}/studioBatchPanel.tsx`)
const batchPreview = await loadModule(`${STAGE3}/batch/BatchPreviewSection.tsx`)
const batchStatusView = await loadModule(`${STAGE3}/batch/BatchStatusView.tsx`)

const groupModel = await loadModule(`${STAGE3}/group/model.ts`)
const groupWork = await loadModule(`${STAGE3}/groupWork.tsx`)
const groupHeader = await loadModule(`${STAGE3}/group/GroupWorkHeader.tsx`)
const groupTaskList = await loadModule(`${STAGE3}/group/TaskList.tsx`)
const groupEmptyTeam = await loadModule(`${STAGE3}/group/EmptyTeam.tsx`)
const groupMemberActions = await loadModule(`${STAGE3}/group/MemberActions.tsx`)

const boardModel = await loadModule(`${STAGE3}/board/model.ts`)
const boardCanvas = await loadModule(`${STAGE3}/boardCanvas.tsx`)
const boardNode = await loadModule(`${STAGE3}/board/BoardRoleNode.tsx`)
const boardEdgeLayer = await loadModule(`${STAGE3}/board/BoardEdgeLayer.tsx`)
const boardChrome = await loadModule(`${STAGE3}/board/BoardChrome.tsx`)
const boardHub = await loadModule(`${STAGE3}/board/BoardTaskBoardHub.tsx`)

const panoModel = await loadModule(`${STAGE3}/panorama/panels/model.ts`)
const panorama = await loadModule(`${STAGE3}/panorama/PanoramaCanvas.tsx`)
const panoMiniBar = await loadModule(`${STAGE3}/panorama/panels/PanoramaMiniBar.tsx`)
const panoDeptCard = await loadModule(`${STAGE3}/panorama/panels/PanoramaDeptCard.tsx`)
const panoDeptDialog = await loadModule(`${STAGE3}/panorama/panels/PanoramaDeptSkillsDialog.tsx`)
const panoReportDialog = await loadModule(`${STAGE3}/panorama/panels/PanoramaReportDialog.tsx`)
const panoSourcesSheet = await loadModule(`${STAGE3}/panorama/panels/PanoramaSourcesSheet.tsx`)

const contract = await loadModule('shared/stage3-contract.ts')
const departmentSkills = await loadModule('shared/department-skills.ts')

const html = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))

/* -------------------------------------------------------------------------- */
/* Batch panel: static config, draft model, request rows, storage pointer      */
/* -------------------------------------------------------------------------- */

test('batch model keeps labels, action catalog, draft defaults and row ids stable', () => {
  assert.equal(batchModel.MAX_ROWS, 8)
  assert.ok(batchModel.AI_ACTIONS.length > 0)
  assert.ok(batchModel.AI_ACTIONS.every((action) => action.kind === 'skill-ai'))
  assert.equal(batchModel.ACTION_BY_ID.get('titles:generate'), batchModel.AI_ACTIONS.find((a) => a.actionId === 'titles:generate'))
  assert.equal(batchModel.FIELD_LABELS.topic, '主题 / 需求')
  assert.equal(batchModel.FIELD_LABELS.targetText, '原文 / 待审文本')
  assert.equal(batchModel.FIELD_LABELS.instruction, '补充要求')
  assert.equal(batchModel.fieldLabel('topic'), '主题 / 需求')
  assert.equal(batchModel.fieldLabel('customFieldX'), 'customFieldX')
  assert.equal(batchModel.pageName('titles'), '爆款标题')
  assert.equal(batchModel.pageName('copy'), '爆款文案')
  assert.equal(batchModel.pageName('unknown-page'), 'unknown-page')
  assert.equal(batchModel.isLongField('targetText'), true)
  assert.equal(batchModel.isLongField('productText'), true)
  assert.equal(batchModel.isLongField('topic'), false)
  assert.equal(batchModel.errorText(new Error('boom')), 'boom')
  assert.equal(batchModel.errorText('plain'), 'plain')

  const titles = batchModel.ACTION_BY_ID.get('titles:generate')
  assert.deepEqual(batchModel.initialFields(titles), { count: '3' })
  assert.deepEqual(batchModel.initialFields(batchModel.ACTION_BY_ID.get('copy:generate')), {})

  const fresh = batchModel.freshDraft()
  assert.deepEqual(fresh, {
    rowId: 'r1',
    actionId: 'copy:generate',
    fields: {},
    instruction: '',
    dependsOn: [],
    refsText: '',
    targetProjectId: '',
    targetDeliverable: '',
  })
  const freshTitles = batchModel.freshDraft('titles:generate')
  assert.equal(freshTitles.actionId, 'titles:generate')
  assert.deepEqual(freshTitles.fields, { count: '3' })
  assert.deepEqual(batchModel.freshDraft('ghost:action').fields, {})
  assert.notEqual(fresh.fields, freshTitles.fields)

  assert.equal(batchModel.nextRowId([]), 'r1')
  assert.equal(batchModel.nextRowId([{ ...fresh, rowId: 'r1' }]), 'r2')
  assert.equal(batchModel.nextRowId([{ ...fresh, rowId: 'r1' }, { ...fresh, rowId: 'r3' }]), 'r2')
})

test('batch draftFromRaw copies raw fields, references and target without sharing arrays', () => {
  const raw = {
    rowId: 'r7',
    actionId: 'copy:generate',
    input: { topic: ' 春茶 ', goal: '' },
    instruction: ' 请更简洁 ',
    dependsOn: ['r1'],
    references: [{ kind: 'product', id: 'p1', label: '通勤杯', version: 'v1' }],
    target: { projectId: 'proj-1', deliverableRef: 'ref-1' },
  }
  const draft = batchModel.draftFromRaw(raw)
  assert.equal(draft.rowId, 'r7')
  assert.deepEqual(draft.fields, raw.input)
  assert.notEqual(draft.fields, raw.input)
  assert.equal(draft.instruction, ' 请更简洁 ')
  assert.deepEqual(draft.dependsOn, ['r1'])
  assert.notEqual(draft.dependsOn, raw.dependsOn)
  assert.equal(draft.refsText, JSON.stringify(raw.references, null, 2))
  assert.equal(draft.targetProjectId, 'proj-1')
  assert.equal(draft.targetDeliverable, 'ref-1')
  assert.equal(batchModel.draftFromRaw({ ...raw, rowId: 'r8' }, 'override').rowId, 'override')

  const bare = batchModel.draftFromRaw({ rowId: 'r2', actionId: 'copy:generate' })
  assert.equal(bare.refsText, '')
  assert.equal(bare.instruction, '')
  assert.deepEqual(bare.dependsOn, [])
  assert.equal(bare.targetProjectId, '')
  assert.equal(bare.targetDeliverable, '')
})

test('batch draft transitions append up to MAX_ROWS, prune dependencies and never mutate input', () => {
  let rows = [batchModel.freshDraft()]
  for (let i = 2; i <= batchModel.MAX_ROWS; i += 1) rows = batchModel.appendDraftRow(rows)
  assert.deepEqual(rows.map((row) => row.rowId), ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'])
  assert.equal(batchModel.appendDraftRow(rows), rows)
  assert.deepEqual(
    batchModel.appendDraftRow([batchModel.freshDraft(), { ...batchModel.freshDraft(), rowId: 'r3' }]).map((row) => row.rowId),
    ['r1', 'r3', 'r2'],
  )

  const updated = batchModel.updateDraftRow(rows, 'r2', { instruction: '改写要求' })
  assert.equal(updated[1].instruction, '改写要求')
  assert.equal(updated[0], rows[0])
  assert.equal(rows[1].instruction, '')

  const changed = batchModel.changeDraftAction(rows, 'r2', 'titles:generate')
  assert.equal(changed[1].actionId, 'titles:generate')
  assert.deepEqual(changed[1].fields, { count: '3' })
  assert.equal(changed[0], rows[0])
  const unknownAction = batchModel.changeDraftAction(rows, 'r2', 'ghost:action')
  assert.equal(unknownAction[1].actionId, 'ghost:action')
  assert.deepEqual(unknownAction[1].fields, {})

  const checkedOnce = batchModel.toggleDraftDependency(rows, 'r2', 'r1', true)
  assert.deepEqual(checkedOnce[1].dependsOn, ['r1'])
  const checkedTwice = batchModel.toggleDraftDependency(checkedOnce, 'r2', 'r1', true)
  assert.deepEqual(checkedTwice[1].dependsOn, ['r1'])
  assert.equal(checkedTwice[1].dependsOn.length, 1)
  const unchecked = batchModel.toggleDraftDependency(checkedTwice, 'r2', 'r1', false)
  assert.deepEqual(unchecked[1].dependsOn, [])
  assert.equal(rows[1].dependsOn.length, 0)

  const dependent = batchModel.toggleDraftDependency(rows, 'r3', 'r2', true)
  const removed = batchModel.removeDraftRow(dependent, 'r2')
  assert.equal(removed.some((row) => row.rowId === 'r2'), false)
  assert.deepEqual(removed.find((row) => row.rowId === 'r3').dependsOn, [])
  assert.deepEqual(dependent.find((row) => row.rowId === 'r3').dependsOn, ['r2'])
  const single = [rows[0]]
  assert.equal(batchModel.removeDraftRow(single, 'r1'), single)
})

test('batch buildRawRows trims known action inputs, validates references and keeps explicit target/deps', () => {
  const rowA = {
    ...batchModel.freshDraft('copy:generate'),
    rowId: 'r1',
    fields: { topic: '  春茶  ', goal: '   ', extra: '说明', notAnInput: '忽略' },
    instruction: '  请更简洁  ',
    dependsOn: ['r2', 'missing'],
    targetProjectId: '  proj-1 ',
    targetDeliverable: '',
    refsText: '',
  }
  const rowB = {
    ...batchModel.freshDraft('copy:review'),
    rowId: 'r2',
    fields: { targetText: '  原文  ', criteria: '   ' },
    dependsOn: ['r1', 'missing'],
    targetProjectId: '',
    targetDeliverable: ' ref-9 ',
    refsText: JSON.stringify([{ kind: 'product', id: 'p1', label: '通勤杯' }]),
  }
  const built = batchModel.buildRawRows([rowA, rowB])
  assert.deepEqual(built.errors, [])
  assert.deepEqual(built.rows[0], {
    rowId: 'r1',
    actionId: 'copy:generate',
    input: { topic: '春茶', extra: '说明' },
    instruction: '请更简洁',
    dependsOn: ['r2'],
    target: { pageId: 'copy', projectId: 'proj-1' },
  })
  assert.equal('references' in built.rows[0], false)
  assert.deepEqual(built.rows[1], {
    rowId: 'r2',
    actionId: 'copy:review',
    input: { targetText: '原文' },
    references: [{ kind: 'product', id: 'p1', label: '通勤杯' }],
    dependsOn: ['r1'],
    target: { pageId: 'copy', deliverableRef: 'ref-9' },
  })

  const bare = batchModel.buildRawRows([batchModel.freshDraft()])
  assert.deepEqual(bare.errors, [])
  assert.deepEqual(bare.rows, [{ rowId: 'r1', actionId: 'copy:generate', input: {} }])
  assert.equal('instruction' in bare.rows[0], false)
  assert.equal('dependsOn' in bare.rows[0], false)
  assert.equal('target' in bare.rows[0], false)
  assert.equal('references' in bare.rows[0], false)

  const invalid = batchModel.buildRawRows([
    { ...batchModel.freshDraft(), rowId: 'a', actionId: 'ghost:action' },
    { ...batchModel.freshDraft(), rowId: 'b', refsText: '{not-json' },
    { ...batchModel.freshDraft(), rowId: 'c', refsText: '{"kind":"product"}' },
    { ...batchModel.freshDraft(), rowId: 'd', refsText: '[]' },
  ])
  assert.equal(invalid.errors.length, 3)
  assert.equal(invalid.errors[0], '第 1 行动作未注册')
  assert.ok(invalid.errors[1].startsWith('第 2 行引用无效：'))
  assert.equal(invalid.errors[2], '第 3 行引用无效：必须是 JSON 数组')
  assert.equal(invalid.rows.length, 1)
  assert.equal(invalid.rows[0].rowId, 'd')
  assert.equal('references' in invalid.rows[0], false)
})

test('batch templates expand into real action drafts with preset dependencies', () => {
  const drafts = batchModel.buildTemplateDrafts('delivery', {
    topic: '雨天通勤杯收纳',
    draftText: '需要核对的草稿',
    criteria: '不夸大功效',
  })
  assert.deepEqual(drafts.map((row) => row.rowId), ['planner', 'text', 'image', 'review'])
  assert.deepEqual(drafts.map((row) => row.actionId), ['xiaohongshu:angles', 'copy:generate', 'product-images:plan', 'copy:review'])
  assert.deepEqual(drafts.find((row) => row.rowId === 'text').dependsOn, ['planner'])
  assert.deepEqual(drafts.find((row) => row.rowId === 'image').dependsOn, ['planner'])
  assert.deepEqual(drafts.find((row) => row.rowId === 'review').dependsOn, ['text', 'image'])
  assert.equal(drafts[0].fields.topic, '雨天通勤杯收纳')
  assert.equal(drafts.find((row) => row.rowId === 'review').fields.targetText, '需要核对的草稿')
  assert.equal(drafts.find((row) => row.rowId === 'review').fields.criteria, '不夸大功效')
  assert.throws(() => batchModel.buildTemplateDrafts('ghost', { topic: '', draftText: '', criteria: '' }), /未知批量模板/)
})

test('batch mutation pointer is space-scoped and falls back to the default pointer', () => {
  const store = new Map()
  const original = globalThis.localStorage
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)) },
    removeItem: (key) => { store.delete(key) },
  }
  try {
    assert.equal(batchModel.mutationKey('space-1'), 'no996.studioBatch.lastMutation.v1:space-1')
    assert.equal(batchModel.mutationKey(null), 'no996.studioBatch.lastMutation.v1:default')
    batchModel.saveMutation('space-1', 'batch-123')
    assert.equal(store.get('no996.studioBatch.lastMutation.v1:space-1'), 'batch-123')
    assert.equal(store.has('no996.studioBatch.lastMutation.v1:default'), false)
    assert.equal(batchModel.readSavedMutation('space-1'), 'batch-123')
    assert.equal(batchModel.readSavedMutation(null), '')

    store.set('no996.studioBatch.lastMutation.v1:default', 'batch-fallback')
    assert.equal(batchModel.readSavedMutation('space-2'), 'batch-fallback')
    assert.equal(batchModel.readSavedMutation(null), 'batch-fallback')

    batchModel.saveMutation('space-2', 'batch-999')
    assert.equal(store.get('no996.studioBatch.lastMutation.v1:space-2'), 'batch-999')
    assert.equal(store.has('no996.studioBatch.lastMutation.v1:default'), false)

    batchModel.saveMutation('space-2', '')
    assert.equal(store.has('no996.studioBatch.lastMutation.v1:space-2'), false)
  } finally {
    if (original === undefined) delete globalThis.localStorage
    else globalThis.localStorage = original
  }
})

/* -------------------------------------------------------------------------- */
/* Batch panel SSR + controlled components                                    */
/* -------------------------------------------------------------------------- */

test('StudioBatchPanel SSR keeps the dialog shell, editor rows, preview and confirm hooks', () => {
  assert.equal(html(batchPanel.StudioBatchPanel, { open: false, onClose: () => {} }), '')
  const editor = html(batchPanel.StudioBatchPanel, { open: true, onClose: () => {} })
  for (const marker of [
    'data-studio-batch-overlay=""',
    'data-studio-batch-dialog=""',
    'role="dialog"',
    'aria-modal="true"',
    'aria-label="Studio 批量计划"',
    'data-batch-close=""',
    'data-batch-editor=""',
    'data-batch-templates=""',
    'data-batch-lead=""',
    'data-batch-row="r1"',
    'data-batch-row-id=""',
    'data-batch-action="r1"',
    'data-batch-field="r1:topic"',
    'data-batch-more="r1"',
    'data-batch-instruction="r1"',
    'data-batch-target-project="r1"',
    'data-batch-target-ref="r1"',
    'data-batch-refs="r1"',
    'data-batch-add-row=""',
    'data-batch-preview=""',
    'data-batch-confirm=""',
  ]) {
    assert.ok(editor.includes(marker), `batch editor missing ${marker}`)
  }
  assert.ok(editor.includes('一批 = 一个官方主管根 + 一张官方共享任务板'))
  assert.ok(editor.includes('添加一行（1/8）'))
  assert.ok(editor.includes('当前总控台尚未绑定主管根'))
  assert.equal(editor.includes('data-batch-lead-current=""'), false)

  const withLead = html(batchPanel.StudioBatchPanel, { open: true, onClose: () => {}, leadSessionId: 'lead-session-abcdef' })
  assert.ok(withLead.includes('data-batch-lead-current=""'))
  assert.ok(withLead.includes('data-batch-lead-new=""'))
  assert.ok(withLead.includes('使用当前主管根'))
  assert.ok(withLead.includes('lead-session…'))
})

const BATCH_SKILL = { name: 'no996-studio-viral-titles', version: '1.0.0', contentHash: 'abcdef1234567890' }
const BATCH_TASK = { id: 'task-1', subject: '写标题', status: 'completed', ownerId: 'member-1', blockedBy: ['task-0'], revision: 2 }
const BATCH_EVIDENCE = {
  actionId: 'titles:generate',
  actionContractVersion: '1',
  rowId: 'r1',
  skill: { ...BATCH_SKILL, provider: 'no996' },
  invocation: { mode: 'tool', toolCallId: 'tool-call-1', sourceKind: 'tool/result', seq: 4 },
  presetId: 'no996-text',
  model: { provider: 'openai', model: 'gpt-test' },
  sessionId: 'child-session-1',
  taskId: 'task-1',
  memberId: 'member-1',
  seq: 4,
  inputDigest: '0123456789abcdef0000',
  outputDigest: 'fedcba9876543210000',
  validation: 'passed',
  adoption: 'candidate',
}

function batchStatusFixture() {
  const candidateRow = {
    rowId: 'r1',
    actionId: 'titles:generate',
    pageId: 'titles',
    label: '爆款标题',
    skill: BATCH_SKILL,
    presetId: 'no996-text',
    dependsOn: [],
    projectId: null,
    taskId: 'task-1',
    memberId: 'member-1',
    memberName: '标题成员',
    task: BATCH_TASK,
    status: 'candidate',
    validation: 'passed',
    evidence: BATCH_EVIDENCE,
    candidate: {
      actionId: 'titles:generate',
      pageId: 'titles',
      items: [{ text: '候选标题一' }, { text: '候选标题二' }],
      text: '候选标题一\n候选标题二',
      input: { topic: '通勤杯' },
    },
  }
  const runningRow = {
    ...candidateRow,
    rowId: 'r2',
    actionId: 'copy:review',
    pageId: 'copy',
    label: '文案审核',
    presetId: 'no996-review',
    memberId: 'member-2',
    memberName: '审核成员',
    task: { id: 'task-2', subject: '审核', status: 'in_progress', ownerId: 'member-2', blockedBy: [], revision: 1 },
    status: 'in_progress',
    runtimeState: 'task_active',
    validation: 'pending',
    evidence: undefined,
    candidate: undefined,
  }
  const failedRow = {
    ...candidateRow,
    rowId: 'r3',
    actionId: 'copy:generate',
    pageId: 'copy',
    label: '文案生成',
    taskId: null,
    memberId: null,
    memberName: null,
    task: null,
    status: 'failed',
    runtimeState: 'failed',
    validation: 'failed',
    error: { code: 'VALIDATION_FAILED', message: '校验失败' },
    evidence: undefined,
    candidate: undefined,
  }
  return {
    receipt: {
      clientMutationId: 'batch-12345678',
      planDigest: 'digest-1',
      status: 'accepted',
      rootSessionId: 'root-session-1',
      leadCreated: true,
      createdAt: 1,
      updatedAt: 2,
      rows: [],
    },
    root: {
      sessionId: 'root-session-abcdefgh',
      agentPreset: 'lead',
      agentTeam: { enabled: true, tasks: [BATCH_TASK] },
      subagentCatalog: [{ id: 'member-1' }, { id: 'member-2' }],
    },
    rows: [candidateRow, runningRow, failedRow],
  }
}

test('BatchStatusView SSR keeps read-only tasks, candidate evidence, adoption and runtime distinction', () => {
  const status = batchStatusFixture()
  const view = html(batchStatusView.BatchStatusView, {
    status,
    statusLoading: false,
    statusError: '',
    savedMutationId: 'batch-12345678',
    adoption: { r1: { state: 'ok', message: '已写入爆款标题草稿' } },
    runningSessionIds: ['member-2'],
    onRefresh: () => {},
    onOpenRoot: () => {},
    onNewPlan: () => {},
    onOpenSession: () => {},
    onAdoptRow: () => {},
  })
  for (const marker of [
    'data-batch-status-view=""',
    'data-batch-refresh=""',
    'data-batch-open-root=""',
    'data-batch-new=""',
    'data-batch-board=""',
    'data-batch-task="task-1"',
    'data-batch-task-status="completed"',
    'data-batch-row-status="r1"',
    'data-batch-row-state="candidate"',
    'data-batch-row-runtime="candidate"',
    'data-batch-row-status-label=""',
    'data-batch-candidate="r1"',
    'data-batch-candidate-item="0"',
    'data-batch-evidence="r1"',
    'data-batch-open-member="member-1"',
    'data-batch-adopt="r1"',
    'data-batch-adoption="r1"',
    'data-batch-adoption-state="ok"',
    'data-batch-row-status="r2"',
    'data-batch-row-runtime="model_running"',
    'data-batch-open-member="member-2"',
    'data-batch-row-status="r3"',
    'data-batch-row-state="failed"',
    'data-batch-row-error="r3"',
  ]) {
    assert.ok(view.includes(marker), `batch status missing ${marker}`)
  }
  assert.ok(view.includes('批次 batch-12…'))
  assert.ok(view.includes('已受理，读取官方进度'))
  assert.ok(view.includes('主管根 root-session-a…'))
  assert.ok(view.includes('官方任务 1 · 成员 2'))
  assert.ok(view.includes('官方共享任务板（只读投影）'))
  assert.ok(view.includes('负责人 member-1'))
  assert.ok(view.includes('依赖 task-0'))
  assert.ok(view.includes('候选 · 已校验'))
  assert.ok(view.includes('候选标题一'))
  assert.ok(view.includes('真实 Skill 调用与模型证据'))
  assert.ok(view.includes('no996-studio-viral-titles@1.0.0'))
  assert.ok(view.includes('openai/gpt-test'))
  assert.ok(view.includes('tool/result'))
  assert.ok(view.includes('passed / candidate'))
  assert.ok(view.includes('已采用'))
  assert.ok(view.includes('已写入爆款标题草稿'))
  assert.ok(view.includes('模型运行中'))
  assert.ok(view.includes('失败 · 未生成候选'))
  assert.ok(view.includes('校验失败（VALIDATION_FAILED）'))
  assert.ok(view.includes('官方任务仍在执行；面板只读刷新，不会催促或重复派工。'))
  assert.equal(view.includes('data-batch-candidate="r2"'), false)
  assert.equal(view.includes('data-batch-adopt="r2"'), false)
  assert.equal(view.includes('data-batch-adopt="r3"'), false)

  const errored = html(batchStatusView.BatchStatusView, {
    status: null,
    statusLoading: true,
    statusError: '网络断开',
    savedMutationId: 'batch-abcdefgh',
    adoption: {},
    runningSessionIds: [],
    onRefresh: () => {},
    onOpenRoot: () => {},
    onNewPlan: () => {},
    onAdoptRow: () => {},
  })
  assert.ok(errored.includes('data-batch-status-error=""'))
  assert.ok(errored.includes('读取官方任务板失败：网络断开。请只读刷新，不会重新确认或派工。'))
  assert.ok(errored.includes('正在只读读取官方主管根、任务板与子成员证据…'))
  assert.equal(errored.includes('data-batch-board=""'), false)
})

test('BatchPreviewSection SSR keeps valid/invalid summary, capacity and per-row routing', () => {
  const basePreview = {
    valid: true,
    contractVersion: '1',
    planDigest: 'abcdef1234567890',
    rows: [{
      rowId: 'r1',
      actionId: 'titles:generate',
      valid: true,
      issues: [],
      skill: { name: 'no996-studio-viral-titles', version: '1.0.0', contentHash: 'h' },
      resolvedPresetId: 'no996-text',
      capability: 'text',
    }],
    issues: [],
    lead: {
      mode: 'existing',
      sessionId: 'lead-session-1',
      valid: true,
      capacity: { required: 1, available: 3 },
      model: { provider: 'openai', model: 'gpt-test' },
    },
  }
  const valid = html(batchPreview.BatchPreviewSection, { preview: basePreview, draftsLength: 2 })
  assert.ok(valid.includes('data-batch-preview-result=""'))
  assert.ok(valid.includes('data-batch-preview-valid="true"'))
  assert.ok(valid.includes('预览通过：可以一次确认'))
  assert.ok(valid.includes('合同 v1'))
  assert.ok(valid.includes('data-batch-plan-digest="abcdef1234567890"'))
  assert.ok(valid.includes('计划摘要 abcdef123456…'))
  assert.ok(valid.includes('现有 lead-session…'))
  assert.ok(valid.includes('成员容量 需要 1 / 可用 3'))
  assert.ok(valid.includes('模型 openai/gpt-test'))
  assert.ok(valid.includes('data-batch-preview-row="r1"'))
  assert.ok(valid.includes('no996-studio-viral-titles@1.0.0'))
  assert.ok(valid.includes('→ no996-text'))
  assert.ok(valid.includes('预览不创建会话、任务或成员，也不调用模型。'))

  const invalid = html(batchPreview.BatchPreviewSection, {
    preview: {
      ...basePreview,
      valid: false,
      planDigest: null,
      issues: [{ rowId: 'r1', code: 'MISSING_REQUIRED', message: '缺少主题' }],
      rows: [],
      lead: { ...basePreview.lead, capacity: { required: 2 }, model: null },
    },
    draftsLength: 2,
  })
  assert.ok(invalid.includes('data-batch-preview-valid="false"'))
  assert.ok(invalid.includes('预览有 1 项缺口，暂不可确认'))
  assert.ok(invalid.includes('[r1] 缺少主题（MISSING_REQUIRED）'))
  assert.ok(invalid.includes('成员容量 需要 2 / 可用 待确认'))
})

/* -------------------------------------------------------------------------- */
/* Group work / Team: model, routing, SSR                                     */
/* -------------------------------------------------------------------------- */

const GROUP_ROLES = [
  { id: 'lead', name: '团队主管', duty: '统筹交付', lead: true, presetId: 'p-lead' },
  { id: 'copy', name: '文案岗', duty: '撰写标题与正文', presetId: 'p-copy' },
  { id: 'review', name: '审核岗', duty: '独立审核', reviewer: true, presetId: 'p-review' },
  { id: 'plan', name: '策划岗', duty: '拆解需求', presetId: 'p-plan' },
]
const GROUP_MEMBERS = [
  { id: 'child-copy', label: '文案成员', name: '小文', mode: 'continuable', agentPreset: 'p-copy' },
  { id: 'child-review', name: '审核成员', mode: 'oneshot', agentPreset: 'p-review' },
]
const GROUP_BOUND = {
  lead: { id: 'root-1', name: '主管', mode: 'oneshot' },
  copy: GROUP_MEMBERS[0],
  review: GROUP_MEMBERS[1],
}
const GROUP_TASKS = [
  { id: 'task-1', subject: '写标题', status: 'in_progress', ownerId: 'child-copy', blockedBy: [], revision: 2 },
  { id: 'task-2', subject: '审核标题', status: 'completed', ownerId: 'child-review', blockedBy: ['task-1'] },
]

function groupBaseProps(overrides = {}) {
  return {
    template: null,
    roles: GROUP_ROLES,
    members: GROUP_MEMBERS,
    boundMembers: GROUP_BOUND,
    tasks: GROUP_TASKS,
    projectionEnabled: true,
    projectionLoading: false,
    projectionError: null,
    boundSessionId: 'root-1',
    selectedRole: GROUP_ROLES[0],
    onSelectRole: () => {},
    onOpenMember: () => {},
    onOpenConversation: () => {},
    onOpenDetail: () => {},
    onRefreshProjection: () => {},
    onOpenArchitectures: () => {},
    ...overrides,
  }
}

test('group model keeps labels, ownership, filters and demo playbook visibility', () => {
  assert.deepEqual(groupModel.STATUS_LABEL, {
    pending: '待办', in_progress: '进行中', completed: '已完成', blocked: '受阻', waiting: '待处理',
  })
  assert.equal(groupModel.memberLabel({ id: 'm1', name: '小文', label: '文案成员' }), '文案成员')
  assert.equal(groupModel.memberLabel({ id: 'm1', name: '小文' }), '小文')
  assert.equal(groupModel.memberLabel({ id: 'm1' }), 'm1')
  assert.deepEqual(groupModel.ownedBy(GROUP_TASKS, GROUP_MEMBERS[0]).map((task) => task.id), ['task-1'])
  assert.deepEqual(groupModel.ownedBy(GROUP_TASKS, undefined), [])
  assert.deepEqual(groupModel.routingOptionsOf(GROUP_MEMBERS), { visibleMemberIds: ['child-copy', 'child-review'] })

  assert.equal(groupModel.filterRoles(GROUP_ROLES, GROUP_BOUND, '   '), GROUP_ROLES)
  assert.deepEqual(groupModel.filterRoles(GROUP_ROLES, GROUP_BOUND, '文案').map((role) => role.id), ['copy'])
  assert.deepEqual(groupModel.filterRoles(GROUP_ROLES, GROUP_BOUND, '独立').map((role) => role.id), ['review'])
  assert.deepEqual(groupModel.filterRoles(GROUP_ROLES, GROUP_BOUND, '文案成员').map((role) => role.id), ['copy'])
  assert.deepEqual(groupModel.filterRoles(GROUP_ROLES, GROUP_BOUND, '未绑定'), [])
  assert.deepEqual(groupModel.filterRoles(GROUP_ROLES, GROUP_BOUND, '　').map((role) => role.id), ['lead', 'copy', 'review', 'plan'])

  const demo = makeDemoSnapshot()
  assert.deepEqual(groupModel.demoAgentsFor(demo, '   ').map((agent) => agent.roleId), ['a1', 'a2'])
  assert.deepEqual(groupModel.demoAgentsFor(demo, '文案').map((agent) => agent.roleId), ['a1'])
  assert.deepEqual(groupModel.demoAgentsFor(demo, '设计').map((agent) => agent.roleId), ['a2'])
  assert.equal(groupModel.selectedDemoAgentOf(demo, ''), null)
  assert.equal(groupModel.selectedDemoAgentOf(demo, 'a1').roleId, 'a1')
  assert.equal(groupModel.selectedDemoAgentOf(demo, 'ghost'), null)
  assert.equal(groupModel.visibleGroupMessages(demo, null), demo.groupMessages)
  assert.deepEqual(groupModel.visibleGroupMessages(demo, demo.agents[0]).map((msg) => msg.id), ['m1', 'm2', 'm3'])
})

test('group recipient/header decision follows explicit continuable bindings only', () => {
  const base = {
    roles: GROUP_ROLES,
    members: GROUP_MEMBERS,
    boundMembers: GROUP_BOUND,
    boundSessionId: 'root-1',
    runningSessionIds: ['root-1'],
    tasks: GROUP_TASKS,
    architectureName: '协作团队',
  }
  const none = groupModel.resolveGroupViewState({ ...base, activeGroupRoleId: '' })
  assert.equal(none.activeRole, null)
  assert.equal(none.recipientKind, 'lead')
  assert.equal(none.isGroupRunning, true)
  assert.equal(none.inProgressCount, 1)
  assert.equal(none.headerTitle, '协作团队工作群 (4)')
  assert.equal(none.headerSubtitle, '1 项任务进行中 · 共 2 项共享任务')

  const direct = groupModel.resolveGroupViewState({ ...base, activeGroupRoleId: 'copy' })
  assert.equal(direct.activeRole.id, 'copy')
  assert.equal(direct.activeMember.id, 'child-copy')
  assert.equal(direct.activeEntry.isContinuable, true)
  assert.equal(direct.activeContinuable, true)
  assert.equal(direct.activeUnavailable, false)
  assert.equal(direct.recipientKind, 'member')
  assert.equal(direct.headerTitle, '文案岗 · 专属会话')
  assert.equal(direct.headerSubtitle, '撰写标题与正文')

  const blocked = groupModel.resolveGroupViewState({ ...base, activeGroupRoleId: 'review' })
  assert.equal(blocked.activeContinuable, false)
  assert.equal(blocked.activeUnavailable, true)
  assert.equal(blocked.activeUnavailableText, '该成员不可续聊，请由主管处理')
  assert.equal(blocked.recipientKind, 'lead')
  assert.equal(blocked.headerTitle, '协作团队工作群 (4)')
  assert.equal(blocked.headerSubtitle, '该成员不可续聊，请由主管处理')

  const lead = groupModel.resolveGroupViewState({ ...base, activeGroupRoleId: 'lead' })
  assert.equal(lead.activeContinuable, false)
  assert.equal(lead.activeUnavailable, false)
  assert.equal(lead.recipientKind, 'lead')
  assert.equal(lead.headerSubtitle, '当前聚焦：团队主管 · 将发给：团队主管')

  const unbound = groupModel.resolveGroupViewState({ ...base, activeGroupRoleId: 'plan' })
  assert.equal(unbound.activeUnavailable, true)
  assert.equal(unbound.activeUnavailableText, '该成员尚未创建或已不可用，请由主管处理')

  const noRoot = groupModel.resolveGroupViewState({ ...base, boundSessionId: '', runningSessionIds: [], activeGroupRoleId: 'copy' })
  assert.equal(noRoot.activeContinuable, false)
  assert.equal(noRoot.activeUnavailable, true)
  assert.equal(noRoot.recipientKind, 'none')
  assert.equal(noRoot.activeUnavailableText, '尚未连接团队主管，请先打开主对话')

  const idle = groupModel.resolveGroupViewState({ ...base, tasks: [], runningSessionIds: [], activeGroupRoleId: '' })
  assert.equal(idle.headerSubtitle, '下方为官方对话输入框，消息发给团队主管；按架构派工请用「按当前架构派工」')
  const completedOnly = groupModel.resolveGroupViewState({ ...base, tasks: [GROUP_TASKS[1]], activeGroupRoleId: '' })
  assert.equal(completedOnly.headerSubtitle, '共 1 项共享任务 · 当前收件：团队主管')
})

test('GroupWork SSR preserves sidebar recipient, dispatch hook and the single official conversation slot', () => {
  const real = html(groupWork.GroupWork, groupBaseProps({
    activeGroupRoleId: 'copy',
    onOpenDispatch: () => {},
    dispatchBusy: false,
  }))
  for (const marker of [
    'data-stage3-group=""',
    'aria-label="工作群"',
    'aria-label="群聊与成员列表"',
    'data-stage3-group-member="lead"',
    'data-stage3-group-member="copy"',
    'data-stage3-group-member="review"',
    'data-stage3-group-member="plan"',
    'aria-pressed="true"',
    'data-stage3-group-recipient="member"',
    'data-stage3-dispatch-open="group"',
    'data-stage3-group-dispatch=""',
    'data-stage3-group-activity=""',
  ]) {
    assert.ok(real.includes(marker), `group SSR missing ${marker}`)
  }
  assert.ok(real.includes('将发给：文案岗'))
  assert.ok(real.includes('（该成员可续聊，消息直接进入其官方专属会话）'))
  assert.ok(real.includes('文案岗 · 专属会话'))
  assert.ok(real.includes('撰写标题与正文'))
  assert.ok(real.includes('按当前架构派工'))
  assert.ok(real.includes('任务看板 (2)'))
  assert.ok(real.includes('可直聊'))
  assert.ok(real.includes('由主管处理'))
  assert.ok(real.includes('正在连接工作群会话…'))
  assert.ok(real.includes('连接完成后将直接呈现官方 DSH 群聊消息流与原生输入框。'))
  assert.equal((real.match(/<input\b/g) ?? []).length, 1, 'only the member search input may exist without the official slot')
  assert.equal(real.includes('<textarea'), false)
  assert.equal(real.includes('data-stage3-group-demo'), false)

  const leadTarget = html(groupWork.GroupWork, groupBaseProps({ activeGroupRoleId: 'review' }))
  assert.ok(leadTarget.includes('data-stage3-group-recipient="lead"'))
  assert.ok(leadTarget.includes('将发给：团队主管'))
  assert.ok(leadTarget.includes('data-stage3-group-unavailable=""'))
  assert.ok(leadTarget.includes('该成员不可续聊，请由主管处理；不会发给 审核岗'))
  assert.equal(leadTarget.includes('按当前架构派工'), false, 'dispatch button only renders when the host supplies onOpenDispatch')

  const docked = html(groupWork.GroupWork, groupBaseProps({ activeGroupRoleId: 'copy', chatDockOpen: true, onCloseChatDock: () => {} }))
  assert.ok(docked.includes('当前会话已在右侧分屏 / 悬浮窗中打开'))
  assert.ok(docked.includes('切回工作群内嵌'))
  assert.equal((docked.match(/<input\b/g) ?? []).length, 1)

  const retainError = html(groupWork.GroupWork, groupBaseProps({ activeGroupRoleId: 'copy', retainError: '会话已过期' }))
  assert.ok(retainError.includes('无法加载该专属会话'))
  assert.ok(retainError.includes('会话已过期'))
  assert.ok(retainError.includes('刷新团队状态'))
  assert.ok(retainError.includes('在主对话中打开'))

  const slotCalls = []
  const SessionProvider = ({ children }) => React.createElement('div', { 'data-session-provider': '' }, children)
  const renderSlot = (key, owner) => {
    slotCalls.push([key, owner])
    return React.createElement('div', { 'data-official-composer-slot': key })
  }
  const withSlot = html(groupWork.GroupWork, groupBaseProps({
    activeGroupRoleId: 'copy',
    retainedSession: { sessionId: 'child-copy' },
    SessionProvider,
    renderSlot,
  }))
  assert.ok(withSlot.includes('data-session-provider=""'))
  assert.ok(withSlot.includes('data-official-composer-slot="no996.stage3.composer"'))
  assert.equal(slotCalls.length, 1)
  assert.equal(slotCalls[0][0], 'no996.stage3.composer')
  assert.equal(slotCalls[0][1].showTranscript, true)
  assert.equal(slotCalls[0][1].view, 'chat')
  assert.equal((withSlot.match(/<input\b/g) ?? []).length, 1, 'the official slot must stay the only transcript/composer surface')
})

test('GroupWork SSR renders the replaceable demo playbook without official-slot claims', () => {
  const demo = makeDemoSnapshot({ source: 'demo' })
  const view = html(groupWork.GroupWork, groupBaseProps({
    orchestration: demo,
    activeGroupRoleId: 'a1',
    runningSessionIds: [],
  }))
  assert.ok(view.includes('data-stage3-group-demo="true"'))
  assert.ok(view.includes('aria-label="工作群（演示剧本）"'))
  assert.ok(view.includes('data-stage3-group-demo-member="a1"'))
  assert.ok(view.includes('data-stage3-group-demo-member="a2"'))
  assert.ok(view.includes('全员工作群（演示）'))
  assert.ok(view.includes('在岗 Agent · 2'))
  assert.ok(view.includes('2 人'))
  assert.ok(view.includes('演示剧本 · 可替换数据（不调用真实模型，不写入真实会话）'))
  assert.ok(view.includes('文案小助手 · 执行明细'))
  assert.ok(view.includes('阶段 1/3'))
  assert.ok(view.includes('文案消息一'))
  assert.ok(view.includes('候选文案消息二'))
  assert.ok(view.includes('→ 交接给 文案小助手'))
  assert.equal(view.includes('设计消息四'), false)
  assert.equal(view.includes('data-stage3-group-recipient'), false)
  assert.equal(view.includes('data-stage3-group-activity'), false)
  assert.equal(view.includes('no996.stage3.composer'), false)

  const unfiltered = html(groupWork.GroupWork, groupBaseProps({ orchestration: demo, activeGroupRoleId: '' }))
  assert.ok(unfiltered.includes('场景标题 · 群协作流'))
  assert.ok(unfiltered.includes('设计消息四'))
  assert.ok(unfiltered.includes('多部门协作演练中'))
})

test('TeamWork, MemberActions, TaskList and EmptyTeam SSR preserve team data and member availability', () => {
  const team = html(groupWork.TeamWork, {
    ...groupBaseProps(),
    template: { id: 't1', name: '模板', tagline: '一起把交付做完' },
    selectedRoleId: 'copy',
  })
  assert.ok(team.includes('data-stage3-team-view=""'))
  assert.ok(team.includes('aria-label="我的团队"'))
  assert.ok(team.includes('我的团队'))
  assert.ok(team.includes('一起把交付做完'))
  assert.ok(team.includes('data-stage3-team-switch=""'))
  assert.ok(team.includes('data-stage3-team-refresh=""'))
  assert.ok(team.includes('data-stage3-team-role="lead"'))
  assert.ok(team.includes('data-stage3-team-role="copy"'))
  assert.ok(team.includes('data-stage3-team-role="review"'))
  assert.equal(team.includes('data-stage3-team-role="plan"'), false, 'unbound roles are not rendered as real members')
  assert.ok(team.includes('is-selected'))
  assert.ok(team.includes('1 项任务'))

  const actionsTeam = html(groupMemberActions.MemberActions, {
    role: GROUP_ROLES[1],
    group: false,
    roles: GROUP_ROLES,
    members: GROUP_MEMBERS,
    boundMembers: GROUP_BOUND,
    boundSessionId: 'root-1',
    onOpenMember: () => {},
    onOpenDetail: () => {},
    onOpenConversation: () => {},
  })
  assert.ok(actionsTeam.includes('data-stage3-team-open-member="child-copy"'))
  assert.ok(actionsTeam.includes('data-stage3-team-open-main=""'))
  assert.equal(actionsTeam.includes('data-stage3-group-open-member'), false)
  assert.ok(actionsTeam.includes('成员对话'))
  assert.ok(actionsTeam.includes('详情'))
  assert.ok(actionsTeam.includes('打开主对话'))

  const actionsGroup = html(groupMemberActions.MemberActions, {
    role: GROUP_ROLES[1],
    group: true,
    roles: GROUP_ROLES,
    members: GROUP_MEMBERS,
    boundMembers: GROUP_BOUND,
    boundSessionId: 'root-1',
    onOpenMember: () => {},
    onOpenDetail: () => {},
    onOpenConversation: () => {},
  })
  assert.ok(actionsGroup.includes('data-stage3-group-open-member="child-copy"'))
  assert.ok(actionsGroup.includes('data-stage3-group-open-main=""'))
  assert.equal(actionsGroup.includes('data-stage3-team-open-member'), false)

  const actionsUnavailable = html(groupMemberActions.MemberActions, {
    role: GROUP_ROLES[2],
    group: false,
    roles: GROUP_ROLES,
    members: GROUP_MEMBERS,
    boundMembers: GROUP_BOUND,
    boundSessionId: 'root-1',
    onOpenMember: () => {},
    onOpenDetail: () => {},
    onOpenConversation: () => {},
  })
  assert.ok(actionsUnavailable.includes('data-stage3-member-unavailable=""'))
  assert.ok(actionsUnavailable.includes('该成员不可续聊，请由主管处理'))
  assert.equal(actionsUnavailable.includes('data-stage3-team-open-member'), false)

  const tasks = html(groupTaskList.TaskList, {
    tasks: GROUP_TASKS,
    lookupTasks: GROUP_TASKS,
    boundMembers: GROUP_BOUND,
    projectionLoading: false,
    projectionError: null,
    projectionEnabled: true,
  })
  assert.ok(tasks.includes('data-stage3-task-id="task-1"'))
  assert.ok(tasks.includes('data-stage3-task-status="in_progress"'))
  assert.ok(tasks.includes('文案成员'))
  assert.ok(tasks.includes('版本 2'))
  assert.ok(tasks.includes('前置任务：写标题'))
  assert.ok(tasks.includes('审核成员'))
  for (const [props, expected] of [
    [{ tasks: [], projectionLoading: true, projectionError: null, projectionEnabled: true }, '正在读取任务…'],
    [{ tasks: [], projectionLoading: false, projectionError: 'failed', projectionEnabled: true }, '暂时无法读取任务。'],
    [{ tasks: [], projectionLoading: false, projectionError: null, projectionEnabled: true }, '暂无共享任务。'],
    [{ tasks: [], projectionLoading: false, projectionError: null, projectionEnabled: false }, '团队协作未开启。'],
  ]) {
    const empty = html(groupTaskList.TaskList, { lookupTasks: [], boundMembers: {}, ...props })
    assert.ok(empty.includes(expected), `TaskList empty state missing ${expected}`)
  }

  const emptyError = html(groupEmptyTeam.EmptyTeam, {
    projectionError: '网络异常',
    projectionLoading: false,
    boundSessionId: 'root-1',
    onRefreshProjection: () => {},
    onOpenConversation: () => {},
  })
  assert.ok(emptyError.includes('data-stage3-group-empty=""'))
  assert.ok(emptyError.includes('读取团队失败'))
  assert.ok(emptyError.includes('网络异常'))
  assert.ok(emptyError.includes('重试'))
  const emptyLoading = html(groupEmptyTeam.EmptyTeam, {
    projectionError: null,
    projectionLoading: true,
    boundSessionId: '',
    onRefreshProjection: () => {},
    onOpenConversation: () => {},
  })
  assert.ok(emptyLoading.includes('正在读取成员…'))
  assert.equal(emptyLoading.includes('<button'), false)
  const emptyNoRoot = html(groupEmptyTeam.EmptyTeam, {
    projectionError: null,
    projectionLoading: false,
    boundSessionId: '',
    onRefreshProjection: () => {},
    onOpenConversation: () => {},
  })
  assert.ok(emptyNoRoot.includes('尚未连接团队'))
  assert.ok(emptyNoRoot.includes('开始团队协作'))

  const headerWithoutDispatch = html(groupHeader.GroupWorkHeader, {
    headerTitle: '团队工作群',
    headerSubtitle: '等待连接',
    taskCount: 0,
    dispatchBusy: false,
    drawerOpen: false,
    onToggleDrawer: () => {},
    onOpenSide: () => {},
    onOpenFloat: () => {},
    recipientKind: 'none',
    activeContinuable: false,
    activeRole: null,
    boundSessionId: '',
    activeUnavailable: false,
    activeUnavailableText: '',
  })
  assert.ok(headerWithoutDispatch.includes('data-stage3-group-recipient="none"'))
  assert.ok(headerWithoutDispatch.includes('尚未连接团队主管：请先打开主对话。'))
  assert.ok(headerWithoutDispatch.includes('任务看板 (0)'))
  assert.equal(headerWithoutDispatch.includes('data-stage3-dispatch-open'), false)
})

/* -------------------------------------------------------------------------- */
/* Board canvas: pure model, SSR nodes/edges/toolbar                           */
/* -------------------------------------------------------------------------- */

const BOARD_TEMPLATE = contract.STAGE3_TEAM_TEMPLATES.find((template) => template.id === 'brand-delivery')
const BOARD_BOUND = {
  copywriter: { id: 'child-copy', label: '文案成员', name: '小文', mode: 'continuable', agentPreset: 'p-copy' },
  'independent-reviewer': { id: 'child-review', name: '审核成员', mode: 'oneshot', agentPreset: 'p-review' },
}
const BOARD_MEMBERS = Object.values(BOARD_BOUND)
const BOARD_TASKS = [
  { id: 'task-1', subject: '写标题', status: 'in_progress', ownerId: 'child-copy', blockedBy: [], revision: 1 },
  { id: 'task-2', subject: '审核标题', status: 'completed', ownerId: 'child-review', blockedBy: ['task-1'], revision: 2 },
  { id: 'task-3', subject: '未认领任务', status: 'pending', ownerId: null, blockedBy: [] },
]

test('board model keeps responsive padding boundaries, node entries and member runtime state', () => {
  assert.equal(boardModel.MIN_ZOOM, 0.32)
  assert.equal(boardModel.MAX_ZOOM, 2.2)
  assert.deepEqual(boardModel.paddingFor(320), { top: 62, right: 16, bottom: 128, left: 16 })
  assert.deepEqual(boardModel.paddingFor(559), { top: 62, right: 16, bottom: 128, left: 16 })
  assert.deepEqual(boardModel.paddingFor(560), { top: 64, right: 20, bottom: 136, left: 20 })
  assert.deepEqual(boardModel.paddingFor(899), { top: 64, right: 20, bottom: 136, left: 20 })
  assert.deepEqual(boardModel.paddingFor(900), { top: 68, right: 28, bottom: 148, left: 28 })
  assert.deepEqual(boardModel.paddingFor(1440), { top: 68, right: 28, bottom: 148, left: 28 })

  const lead = { id: 'commander', name: '总指挥', duty: '统筹交付', lead: true }
  assert.deepEqual(boardModel.nodeEntries(lead, undefined), [{ key: 'conversation', label: '主对话', kind: 'conversation' }])
  assert.deepEqual(boardModel.nodeEntries(lead, BOARD_BOUND.copywriter), [{ key: 'conversation', label: '主对话', kind: 'conversation' }])

  const writing = { id: 'copywriter', name: '文案岗', duty: '撰写标题与正文' }
  assert.deepEqual(boardModel.nodeEntries(writing, undefined), [
    { key: 'page-titles', label: '爆款标题', kind: 'page', pageId: 'titles' },
    { key: 'page-wechat-article', label: '公众号工坊', kind: 'page', pageId: 'wechat-article' },
  ])
  assert.deepEqual(boardModel.nodeEntries(writing, BOARD_BOUND.copywriter), [
    { key: 'page-titles', label: '爆款标题', kind: 'page', pageId: 'titles' },
    { key: 'member', label: '对话', kind: 'member', memberId: 'child-copy' },
  ])
  assert.deepEqual(boardModel.nodeEntries(writing, { id: 'child-oneshot', mode: 'oneshot' }), [
    { key: 'page-titles', label: '爆款标题', kind: 'page', pageId: 'titles' },
    { key: 'team', label: '团队', kind: 'team' },
  ])
  const reviewer = { id: 'independent-reviewer', name: '独立审核岗', duty: '独立审核', reviewer: true }
  assert.deepEqual(boardModel.nodeEntries(reviewer, undefined), [{ key: 'team', label: '团队', kind: 'team' }])
  assert.deepEqual(boardModel.nodeEntries(reviewer, BOARD_BOUND.copywriter), [
    { key: 'member', label: '对话', kind: 'member', memberId: 'child-copy' },
  ])

  const counts = boardModel.taskCountByMemberOf(BOARD_TASKS)
  assert.equal(counts.get('child-copy'), 1)
  assert.equal(counts.has('child-review'), false)
  assert.equal(counts.has(undefined), false)

  const running = boardModel.memberNodeStateOf({
    member: BOARD_BOUND.copywriter,
    tasks: BOARD_TASKS,
    runningSessionIds: ['child-copy'],
    activeTasks: 1,
  })
  assert.equal(running.runtime.kind, 'model_running')
  assert.equal(running.runtime.isModelRunning, true)
  assert.equal(running.working, true)
  assert.equal(running.memberTasks.length, 1)
  const idle = boardModel.memberNodeStateOf({ tasks: BOARD_TASKS, activeTasks: 0 })
  assert.equal(idle.runtime.kind, 'unknown')
  assert.equal(idle.working, false)
  assert.deepEqual(idle.memberTasks, [])
  const activeOnly = boardModel.memberNodeStateOf({
    member: BOARD_BOUND['independent-reviewer'],
    tasks: BOARD_TASKS,
    runningSessionIds: [],
    activeTasks: 2,
  })
  assert.equal(activeOnly.runtime.kind, 'completed')
  assert.equal(activeOnly.runtime.isModelRunning, false)
  assert.equal(activeOnly.working, true)
})

test('BoardCanvas SSR preserves plane markers, role nodes, hub, edges and member runtime hooks', () => {
  const view = html(boardCanvas.BoardCanvas, {
    template: BOARD_TEMPLATE,
    roles: BOARD_TEMPLATE.roles,
    members: BOARD_MEMBERS,
    boundMembers: BOARD_BOUND,
    tasks: BOARD_TASKS,
    runningSessionIds: ['child-copy'],
    selectedRoleId: 'copywriter',
    loading: false,
    useReducedMotion: false,
    onSelectRole: () => {},
    onActivateRole: () => {},
    onOpenTaskBoard: () => {},
    onOpenMember: () => {},
    onOpenConversation: () => {},
    onOpenTeam: () => {},
    onOpenPage: () => {},
  })
  for (const marker of [
    'data-stage3-plane=""',
    'data-stage3-motion="auto"',
    'data-stage3-free="false"',
    'data-stage3-orientation="vertical"',
    'role="region"',
    'data-stage3-task-board=""',
  ]) {
    assert.ok(view.includes(marker), `board SSR missing ${marker}`)
  }
  assert.ok(view.includes('平面指挥画布，可拖动空白平移、滚轮缩放、方向键平移、加减号缩放'))
  assert.ok(view.includes('进行中 1 · 已完成 1 · 共 3 项'))
  assert.equal((view.match(/data-stage3-edge=/g) ?? []).length, BOARD_TEMPLATE.roles.length)
  assert.equal((view.match(/data-stage3-edge-port="from"/g) ?? []).length, BOARD_TEMPLATE.roles.length)
  assert.equal((view.match(/data-stage3-edge-port="to"/g) ?? []).length, BOARD_TEMPLATE.roles.length)
  assert.ok(view.includes('data-stage3-edge="commander-&gt;__task_board__:deliver"'))
  assert.equal(view.includes('data-stage3-plane-empty'), false)
  assert.equal(view.includes('data-stage3-plane-tools'), false, 'toolbar stays hidden until the canvas is measured')

  for (const role of BOARD_TEMPLATE.roles) {
    assert.ok(view.includes(`data-stage3-role-node="${role.id}"`), `missing board node ${role.id}`)
  }
  const copyAt = view.indexOf('data-stage3-role-node="copywriter"')
  const nextAt = view.indexOf('data-stage3-role-node="', copyAt + 10)
  const copyNode = view.slice(copyAt, nextAt > 0 ? nextAt : undefined)
  for (const marker of [
    'data-stage3-selected="true"',
    'data-stage3-member="child-copy"',
    'data-stage3-runtime-state="model_running"',
    'data-stage3-working="true"',
    'data-stage3-node-column="',
    'data-stage3-node-select="copywriter"',
    'data-stage3-node-entry="page"',
    'data-stage3-page-entry="moments"',
    'no996-s3-node__flow',
    '文案成员',
    '朋友圈运营',
  ]) {
    assert.ok(copyNode.includes(marker), `copywriter node missing ${marker}`)
  }
  const reviewAt = view.indexOf('data-stage3-role-node="independent-reviewer"')
  const reviewNode = view.slice(reviewAt)
  assert.ok(reviewNode.includes('data-stage3-member="child-review"'))
  assert.ok(reviewNode.includes('data-stage3-runtime-state="completed"'))
  assert.equal(reviewNode.includes('data-stage3-working="true"'), false)
  const unboundAt = view.indexOf('data-stage3-role-node="key-visual"')
  const unboundNode = view.slice(unboundAt, view.indexOf('data-stage3-role-node="', unboundAt + 10))
  assert.ok(unboundNode.includes('data-stage3-member=""'))
  assert.ok(unboundNode.includes('尚未绑定成员'))

  const empty = html(boardCanvas.BoardCanvas, {
    template: null,
    roles: [],
    members: [],
    tasks: [],
    loading: false,
    onSelectRole: () => {},
    onOpenMember: () => {},
    onOpenConversation: () => {},
    onOpenTeam: () => {},
    onOpenPage: () => {},
  })
  assert.ok(empty.includes('data-stage3-plane-empty=""'))
  assert.ok(empty.includes('尚未连接团队'))
  assert.ok(empty.includes('在工作群开始协作后，这里会显示成员和任务依赖。'))
  const loading = html(boardCanvas.BoardCanvas, {
    template: null,
    roles: [],
    members: [],
    tasks: [],
    loading: true,
    onSelectRole: () => {},
    onOpenMember: () => {},
    onOpenConversation: () => {},
    onOpenTeam: () => {},
    onOpenPage: () => {},
  })
  assert.ok(loading.includes('正在读取成员…'))
  assert.equal(loading.includes('在工作群开始协作后，这里会显示成员和任务依赖。'), false)
})

test('board presentational components keep selection, entry, edge and toolbar data hooks', () => {
  const role = BOARD_TEMPLATE.roles.find((item) => item.id === 'copywriter')
  const member = BOARD_BOUND.copywriter
  const state = boardModel.memberNodeStateOf({ member, tasks: BOARD_TASKS, runningSessionIds: ['child-copy'], activeTasks: 1 })
  const node = html(boardNode.BoardRoleNode, {
    role,
    rect: { x: 10, y: 20, w: 200, h: 120 },
    columnIndex: 3,
    selected: true,
    member,
    entries: boardModel.nodeEntries(role, member),
    runtime: state.runtime,
    working: state.working,
    activeTasks: state.activeTasks,
    onSelectRole: () => {},
    onActivateRole: () => {},
    onOpenMember: () => {},
    onOpenConversation: () => {},
    onOpenTeam: () => {},
    onOpenPage: () => {},
  })
  for (const marker of [
    'data-stage3-role-node="copywriter"',
    'data-stage3-selected="true"',
    'data-stage3-node-column="3"',
    'data-stage3-member="child-copy"',
    'data-stage3-runtime-state="model_running"',
    'data-stage3-working="true"',
    'data-stage3-node-select="copywriter"',
    'data-stage3-node-entry="page"',
    'data-stage3-page-entry="moments"',
    'data-stage3-node-entry="member"',
    'aria-pressed="true"',
    'title="文案岗 · 模型运行中 · 已绑定成员 文案成员 · 双击直接对话"',
    'aria-label="选择岗位 文案岗，已绑定成员 文案成员，双击直接对话"',
    'no996-s3-node__flow',
    '1 项进行中的任务',
  ]) {
    assert.ok(node.includes(marker), `role node missing ${marker}`)
  }

  const edges = boardEdgeLayer.EdgeLayer({
    edges: [{
      key: 'commander->taskboard:dispatch',
      from: 'commander',
      to: 'taskboard',
      kind: 'dispatch',
      route: 'forward',
      lane: 0,
      label: '派工',
      path: 'M 10 20 C 10 40, 80 40, 80 60',
      fromPoint: { x: 10, y: 20 },
      toPoint: { x: 80, y: 60 },
    }],
    width: 300,
    height: 200,
  })
  const edgeHtml = renderToStaticMarkup(edges)
  for (const marker of [
    'data-stage3-edge="commander-&gt;taskboard:dispatch"',
    'data-stage3-edge-from="commander"',
    'data-stage3-edge-to="taskboard"',
    'data-stage3-edge-kind="dispatch"',
    'data-stage3-edge-route="forward"',
    'data-stage3-edge-lane="0"',
    'data-stage3-edge-path=""',
    'data-stage3-edge-port="from"',
    'data-stage3-edge-port="to"',
    'data-x="10"',
    'data-y="60"',
    'no996-s3-arrow-flow',
  ]) {
    assert.ok(edgeHtml.includes(marker), `edge layer missing ${marker}`)
  }

  const toolbar = html(boardChrome.BoardToolbar, {
    scale: 0.85,
    freeMode: false,
    hasMoves: false,
    onZoomOut: () => {},
    onZoomIn: () => {},
    onFit: () => {},
    onToggleFree: () => {},
    onReset: () => {},
  })
  assert.ok(toolbar.includes('data-stage3-plane-tools=""'))
  assert.ok(toolbar.includes('data-stage3-zoom-label=""'))
  assert.ok(toolbar.includes('>85%<'))
  assert.ok(toolbar.includes('data-stage3-zoom-out=""'))
  assert.ok(toolbar.includes('data-stage3-zoom-in=""'))
  assert.ok(toolbar.includes('data-stage3-zoom-fit=""'))
  assert.ok(toolbar.includes('data-stage3-free-toggle=""'))
  assert.ok(toolbar.includes('aria-pressed="false"'))
  assert.equal(toolbar.includes('data-stage3-layout-reset'), false)
  const freeToolbar = html(boardChrome.BoardToolbar, {
    scale: 1.2,
    freeMode: true,
    hasMoves: false,
    onZoomOut: () => {},
    onZoomIn: () => {},
    onFit: () => {},
    onToggleFree: () => {},
    onReset: () => {},
  })
  assert.ok(freeToolbar.includes('data-stage3-layout-reset=""'))
  assert.ok(freeToolbar.includes('aria-pressed="true"'))
  assert.ok(freeToolbar.includes('拖动节点调整布局'))
  assert.ok(freeToolbar.includes('>120%<'))
  assert.ok(html(boardChrome.BoardStaticNotice, {}).includes('data-stage3-plane-static=""'))

  const hubEmpty = html(boardHub.BoardTaskBoardHub, { hub: { x: 1, y: 2, w: 180, h: 64 }, tasks: [] })
  assert.ok(hubEmpty.includes('主会话派单 · 成员认领 · 汇总交付'))
  assert.ok(hubEmpty.includes('data-stage3-task-board=""'))
  assert.ok(hubEmpty.includes('共享任务板'))
  const hubWithTasks = html(boardHub.BoardTaskBoardHub, { hub: { x: 1, y: 2, w: 180, h: 64 }, tasks: BOARD_TASKS })
  assert.ok(hubWithTasks.includes('进行中 1 · 已完成 1 · 共 3 项'))
})

/* -------------------------------------------------------------------------- */
/* Panorama: pure model, SSR canvas, mini bar, dept card and dialogs          */
/* -------------------------------------------------------------------------- */

function makeDemoSnapshot(overrides = {}) {
  return {
    source: 'demo',
    scenarioTitle: '场景标题',
    scenarioSubtitle: '场景副标题',
    stepIndex: 0,
    stepCount: 3,
    stepTitle: '多部门协作演练中',
    ownerTitle: '老板',
    ownerSubtitle: '总览',
    advisor: { name: '顾问', statusText: '待命', active: false },
    dispatcher: { name: '调度', statusText: '任务调度与汇总', active: false },
    kpi: {
      departmentsCount: 2, rolesCount: 2, knowledgeAssets: 0, pendingReviews: 0,
      runningCount: 0, completedCount: 0, connectedSources: 0, totalSources: 0,
    },
    departments: [
      { id: 'dept-content', name: '内容部', badgeChar: '文', summary: '', accent: '#111111', memberRoleIds: ['a1'] },
      { id: 'dept-design', name: '设计部', badgeChar: '设', summary: '', accent: '#222222', memberRoleIds: ['a2'] },
    ],
    agents: [
      {
        roleId: 'a1', departmentId: 'dept-content', name: '文案小助手', roleTitle: '文案',
        status: 'running', currentAction: '正在撰写标题', progress: 50, steps: [], deliverables: [],
      },
      {
        roleId: 'a2', departmentId: 'dept-design', name: '设计师', roleTitle: '设计',
        status: 'idle', currentAction: '待命', steps: [], deliverables: [],
      },
    ],
    edges: [],
    reviews: [],
    events: [],
    groupMessages: [
      { id: 'm1', channelRoleId: 'all', senderRoleId: 'a1', senderName: '文案小助手', senderDept: '内容部', kind: 'progress', text: '文案消息一', timestamp: '10:00' },
      { id: 'm2', channelRoleId: 'a1', senderRoleId: 'a2', senderName: '设计师', senderDept: '设计部', kind: 'directive', text: '候选文案消息二', timestamp: '10:01' },
      { id: 'm3', channelRoleId: 'all', senderRoleId: 'a2', senderName: '设计师', senderDept: '设计部', kind: 'handoff', text: '交接消息三', handoffTo: '文案小助手', timestamp: '10:02' },
      { id: 'm4', channelRoleId: 'all', senderRoleId: 'a2', senderName: '设计师', senderDept: '设计部', kind: 'progress', text: '设计消息四', timestamp: '10:03' },
    ],
    ...overrides,
  }
}

test('panorama model keeps stored preferences, anchors, edge paths, grouping and log fallback', () => {
  const store = new Map()
  const original = globalThis.localStorage
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)) },
    removeItem: (key) => { store.delete(key) },
  }
  try {
    store.set('k:kpi', 'dots')
    store.set('k:intel', 'hidden')
    store.set('k:rail', 'closed')
    store.set('k:bad', 'ghost')
    assert.equal(panoModel.readStored('k:kpi', ['expanded', 'dots', 'hidden'], 'expanded'), 'dots')
    assert.equal(panoModel.readStored('k:intel', ['expanded', 'dots', 'hidden'], 'dots'), 'hidden')
    assert.equal(panoModel.readStored('k:rail', ['open', 'closed'], 'open'), 'closed')
    assert.equal(panoModel.readStored('k:bad', ['expanded', 'dots', 'hidden'], 'expanded'), 'expanded')
    assert.equal(panoModel.readStored('k:missing', ['open', 'closed'], 'open'), 'open')
  } finally {
    if (original === undefined) delete globalThis.localStorage
    else globalThis.localStorage = original
  }

  const root = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 1000, height: 600, bottom: 620 }) }
  const element = { getBoundingClientRect: () => ({ left: 110, top: 70, width: 200, height: 80, bottom: 150 }) }
  assert.deepEqual(panoModel.anchorOf(element, root), { x: 200, y: 90, top: 50, bottom: 130, left: 100, right: 300 })
  assert.equal(panoModel.anchorOf(null, root), null)
  assert.equal(panoModel.anchorOf(element, null), null)

  assert.deepEqual(panoModel.NODE_STATUS_COLOR, {
    running: 'var(--s3-accent)',
    handoff: 'var(--pano-amber)',
    review: '#6366f1',
    queued: 'var(--pano-amber)',
    done: 'var(--pano-emerald)',
    blocked: 'var(--pano-rose)',
    idle: 'var(--s3-ink-3)',
  })

  const anchors = {
    boss: { x: 506, y: 60, top: 30, bottom: 90, left: 351, right: 661 },
    advisor: { x: 375, y: 200, top: 170, bottom: 230, left: 250, right: 500 },
    dispatcher: { x: 637, y: 200, top: 170, bottom: 230, left: 512, right: 762 },
    departments: new Map([
      ['dept-a', { x: 200, y: 390, top: 350, bottom: 430, left: 100, right: 300 }],
      ['dept-b', { x: 800, y: 390, top: 350, bottom: 430, left: 700, right: 900 }],
    ]),
  }
  const geoms = panoModel.buildEdgeGeoms([
    { id: 'e1', fromId: 'boss', toId: 'advisor', direction: 'dispatch', active: true },
    { id: 'e1-dup', fromId: 'boss', toId: 'dispatcher', direction: 'dispatch', active: false },
    { id: 'e2', fromId: 'taskboard', toId: 'dept-a', direction: 'dispatch', active: false },
    { id: 'e3', fromId: 'dispatcher', toId: 'taskboard', direction: 'report', active: true },
    { id: 'e4', fromId: 'dept-a', toId: 'dept-b', direction: 'handoff', active: true },
    { id: 'e5', fromId: 'dept-b', toId: 'taskboard', direction: 'report', active: false },
    { id: 'e6', fromId: 'boss', toId: 'ghost', direction: 'dispatch', active: false },
  ], anchors)
  assert.deepEqual(geoms, [
    { id: 'boss->advisor:dispatch', d: 'M 506 90 C 506 130, 375 130, 375 170', direction: 'dispatch', active: true },
    { id: 'boss->dispatcher:dispatch', d: 'M 506 90 C 506 130, 637 130, 637 170', direction: 'dispatch', active: false },
    { id: 'dispatcher->dept-a:dispatch', d: 'M 637 230 C 637 290, 200 290, 200 350', direction: 'dispatch', active: false },
    { id: 'dept-a->dept-b:handoff', d: 'M 200 350 Q 500 332 800 350', direction: 'handoff', active: true },
    { id: 'dept-b->dispatcher:report', d: 'M 800 350 C 800 290, 637 290, 637 230', direction: 'report', active: false },
    { id: 'advisor->dispatcher:dispatch', d: 'M 500 198 L 512 198', direction: 'dispatch', active: false },
    { id: 'dispatcher->dept-b:dispatch', d: 'M 637 230 C 637 290, 800 290, 800 350', direction: 'dispatch', active: false },
  ])

  const tierGeoms = panoModel.buildEdgeGeoms([
    { id: 'e-chain', fromId: 'advisor', toId: 'dispatcher', direction: 'dispatch', active: true },
  ], {
    boss: null,
    advisor: { x: 260, y: 200, top: 170, bottom: 230, left: 140, right: 380 },
    dispatcher: { x: 740, y: 200, top: 170, bottom: 230, left: 620, right: 860 },
    departments: new Map(),
  })
  assert.deepEqual(tierGeoms, [
    { id: 'advisor->dispatcher:dispatch', d: 'M 380 198 L 620 198', direction: 'dispatch', active: true },
  ])

  const demo = makeDemoSnapshot()
  const grouped = panoModel.groupAgentsByDept(demo.agents)
  assert.deepEqual(Array.from(grouped.keys()), ['dept-content', 'dept-design'])
  assert.equal(grouped.get('dept-content')[0].roleId, 'a1')
  assert.equal(grouped.get('missing'), undefined)

  const explicitLogs = [{ id: 'log-1', category: 'agent', title: 't', summary: 's', actor: 'a', status: 'ok', timestamp: '1' }]
  assert.equal(panoModel.logsFromSnapshot({ activityLogs: explicitLogs, events: [] }), explicitLogs)
  const fallback = panoModel.logsFromSnapshot({
    events: [
      { id: 'ev1', kind: 'review', label: '待审', actorName: '审核员', targetName: '文案岗', timestamp: '1', roleId: 'copy' },
      { id: 'ev2', kind: 'delivered', label: '交付', actorName: '文案', timestamp: '2' },
      { id: 'ev3', kind: 'running', label: '运行', actorName: '主管', timestamp: '3' },
    ],
  })
  assert.deepEqual(fallback, [
    { id: 'ev1', category: 'review', title: '待审', summary: '审核员 → 文案岗', actor: '审核员', status: 'ok', timestamp: '1', target: { kind: 'role', id: 'copy' } },
    { id: 'ev2', category: 'delivery', title: '交付', summary: '文案', actor: '文案', status: 'ok', timestamp: '2', target: undefined },
    { id: 'ev3', category: 'agent', title: '运行', summary: '主管', actor: '主管', status: 'running', timestamp: '3', target: undefined },
  ])

  const base = { kpiMode: 'expanded', intelMode: 'dots', telemetry: undefined, finalReport: undefined, railOpen: true }
  assert.equal(panoModel.shouldShowMiniToolbar(base), false)
  assert.equal(panoModel.shouldShowMiniToolbar({ ...base, kpiMode: 'hidden' }), true)
  assert.equal(panoModel.shouldShowMiniToolbar({ ...base, intelMode: 'hidden' }), false)
  assert.equal(panoModel.shouldShowMiniToolbar({ ...base, intelMode: 'hidden', telemetry: {} }), true)
  assert.equal(panoModel.shouldShowMiniToolbar({ ...base, finalReport: { ready: true } }), true)
  assert.equal(panoModel.shouldShowMiniToolbar({ ...base, finalReport: { ready: false } }), false)
  assert.equal(panoModel.shouldShowMiniToolbar({ ...base, railOpen: false }), true)

  assert.equal(panoModel.deptHasRunning(demo.agents), true)
  assert.equal(panoModel.deptHasRunning([demo.agents[1]]), false)
  assert.equal(panoModel.clampProgress(undefined), 0)
  assert.equal(panoModel.clampProgress(-5), 0)
  assert.equal(panoModel.clampProgress(150), 100)
  assert.equal(panoModel.clampProgress(42.5), 42.5)
})

test('PanoramaCanvas SSR keeps the three-tier cockpit, departments, owner stats and panels', () => {
  const snapshot = makeDemoSnapshot({
    source: 'live',
    dispatcher: { name: '调度', statusText: '任务调度与汇总', active: true },
    kpi: {
      departmentsCount: 2, rolesCount: 2, knowledgeAssets: 0, pendingReviews: 1,
      runningCount: 1, completedCount: 2, connectedSources: 0, totalSources: 0,
    },
    edges: [
      { id: 'e1', fromId: 'boss', toId: 'dispatcher', direction: 'dispatch', active: true },
      { id: 'e2', fromId: 'dispatcher', toId: 'dept-content', direction: 'dispatch', active: false },
    ],
  })
  const view = html(panorama.PanoramaCanvas, {
    snapshot,
    selectedRoleId: 'a1',
    storageKey: 'no996:test',
    onSelectRole: () => {},
    onDecideReview: () => {},
    onOpenPanel: () => {},
    onOpenTeam: () => {},
    onOpenCanvas: () => {},
    onOpenTaskBoard: () => {},
  })
  for (const marker of [
    'data-stage3-panorama=""',
    'aria-label="团队协作全景"',
    'no996-pano wb-ui',
    'no996-pano__board',
    'no996-pano__bossCard',
    'no996-pano__deptGrid',
    'no996-pano__legend',
    'data-pano-dept-skills="dept-content"',
  ]) {
    assert.ok(view.includes(marker), `panorama SSR missing ${marker}`)
  }
  assert.ok(view.includes('老板'))
  assert.ok(view.includes('待拍板 1 项'))
  assert.ok(view.includes('进行中 1 项'))
  assert.ok(view.includes('已完成 2 项'))
  assert.ok(view.includes('data-pano-node="advisor"'))
  assert.ok(view.includes('data-pano-node="dispatcher"'))
  assert.ok(view.includes('顾问'))
  assert.ok(view.includes('调度'))
  assert.ok(view.includes('任务调度与汇总'))
  assert.ok(view.includes('内容部'))
  assert.ok(view.includes('设计部'))
  assert.ok(view.includes('文案小助手'))
  assert.ok(view.includes('正在撰写标题'))
  assert.ok(view.includes('设计师'))
  assert.ok(view.includes('待命'))
  assert.ok(view.includes('no996-pano__roleBtn is-selected'))
  assert.ok(view.includes('文案小助手 · 正在撰写标题'))
  assert.ok(view.includes('回报'))
  assert.ok(view.includes('下达'))
  assert.ok(view.includes('交接'))
  assert.ok(view.includes('自由画布'))
  assert.ok(view.includes('no996-pano__edges'))
  assert.equal(view.includes('no996-pano__miniBar'), false)
  assert.equal(view.includes('data-stub-modal'), false)
  assert.equal(view.includes('资料连接'), false, 'KPI stays at four status cards')
  assert.ok(view.includes('data-pano-recent-tasks=""'))
  assert.ok(view.includes('暂无最近任务'))
  assert.equal(view.includes('data-pano-dev-logs'), false, 'logs are hidden for ordinary users')

  const emptyDepts = html(panorama.PanoramaCanvas, {
    snapshot: makeDemoSnapshot({ departments: [], agents: [] }),
    onSelectRole: () => {},
  })
  assert.equal(emptyDepts.includes('尚未创建协作部门'), false)
  for (const name of ['商务部', '内容部', '视觉设计部', '视频制作部', '产品运营部', '法务审核部']) {
    assert.ok(emptyDepts.includes(name), `empty panorama missing standby department ${name}`)
  }
  assert.equal((emptyDepts.match(/data-pano-dept-standby=""/g) ?? []).length, 6)
  assert.equal((emptyDepts.match(/data-pano-dept-state="standby"/g) ?? []).length, 6)
  assert.ok(emptyDepts.includes('待命中'))
  assert.ok(emptyDepts.includes('暂无执行中任务'))
  assert.equal(emptyDepts.includes('no996-pano__progressFill'), false, 'standby departments never show fake progress')

  const devLogs = html(panorama.PanoramaCanvas, {
    snapshot: makeDemoSnapshot({
      recentTasks: [{ id: 't1', title: '写上新标题', status: 'in_progress', statusLabel: '执行中', ownerName: '文案专员', revision: 2 }],
    }),
    showLogs: true,
    onOpenTaskCenter: () => {},
    onSelectRole: () => {},
  })
  assert.ok(devLogs.includes('data-pano-dev-logs=""'))
  assert.ok(devLogs.includes('data-pano-recent-task="t1"'))
  assert.ok(devLogs.includes('写上新标题'))
  assert.ok(devLogs.includes('负责人：文案专员'))
  assert.ok(devLogs.includes('全部任务'))
})

test('panorama panels SSR keep mini bar restore actions, department card and dialog contracts', () => {
  const fullMiniBar = html(panoMiniBar.PanoramaMiniBar, {
    show: true,
    kpiMode: 'hidden',
    intelMode: 'hidden',
    hasTelemetry: true,
    hasFinalReport: true,
    pendingReviews: 2,
    railOpen: false,
    onShowKpi: () => {},
    onShowIntel: () => {},
    onOpenReport: () => {},
    onShowRail: () => {},
  })
  for (const text of ['no996-pano__miniBar', '显示指标', '记忆/知识', '成果汇报', '审阅与日志', '>2<']) {
    assert.ok(fullMiniBar.includes(text), `mini bar missing ${text}`)
  }
  const partialMiniBar = html(panoMiniBar.PanoramaMiniBar, {
    show: true,
    kpiMode: 'expanded',
    intelMode: 'expanded',
    hasTelemetry: false,
    hasFinalReport: false,
    pendingReviews: 0,
    railOpen: true,
    onShowKpi: () => {},
    onShowIntel: () => {},
    onOpenReport: () => {},
    onShowRail: () => {},
  })
  assert.equal(partialMiniBar.includes('显示指标'), false)
  assert.equal(partialMiniBar.includes('记忆/知识'), false)
  assert.equal(partialMiniBar.includes('成果汇报'), false)
  assert.equal(partialMiniBar.includes('审阅与日志'), false)
  assert.equal(html(panoMiniBar.PanoramaMiniBar, {
    show: false,
    kpiMode: 'hidden',
    intelMode: 'hidden',
    hasTelemetry: true,
    hasFinalReport: true,
    pendingReviews: 2,
    railOpen: false,
    onShowKpi: () => {},
    onShowIntel: () => {},
    onOpenReport: () => {},
    onShowRail: () => {},
  }), '')

  const legalDept = {
    id: 'dept-legal', name: '法务审核部', badgeChar: '法', summary: '', accent: '#334155', memberRoleIds: ['a1', 'a2'],
  }
  const legalAgents = [
    { roleId: 'a1', departmentId: 'dept-legal', name: '审核员', roleTitle: '审核', status: 'running', currentAction: '核对条款', progress: 150, steps: [], deliverables: [] },
    { roleId: 'a2', departmentId: 'dept-legal', name: '助理', roleTitle: '助理', status: 'idle', currentAction: '待命', progress: 0, steps: [], deliverables: [] },
  ]
  const card = html(panoDeptCard.PanoramaDeptCard, {
    dept: legalDept,
    agents: legalAgents,
    collapsed: false,
    focusedRoleId: 'a2',
    onToggle: () => {},
    onOpenSkills: () => {},
    onSelectRole: () => {},
  })
  for (const marker of [
    'no996-pano__deptCard is-running',
    'data-pano-dept-skills="dept-legal"',
    '查看「法务审核部」绑定的 2 个真实 Skill',
    'aria-label="法务审核部绑定 2 个 Skill"',
    '审核员',
    '核对条款',
    '助理',
    '待命',
    'width:100%',
    'no996-pano__roleBtn is-selected',
  ]) {
    assert.ok(card.includes(marker), `department card missing ${marker}`)
  }
  const collapsed = html(panoDeptCard.PanoramaDeptCard, {
    dept: legalDept,
    agents: legalAgents,
    collapsed: true,
    focusedRoleId: '',
    onToggle: () => {},
    onOpenSkills: () => {},
    onSelectRole: () => {},
  })
  assert.ok(collapsed.includes('展开岗位'))
  assert.ok(collapsed.includes('aria-label="展开法务审核部岗位"'))
  assert.equal(collapsed.includes('no996-pano__roleList'), false)
  assert.ok(collapsed.includes('data-pano-dept-skills="dept-legal"'))

  const legalSkills = departmentSkills.getDepartmentSkillsById('dept-legal')
  const bizSkills = departmentSkills.getDepartmentSkillsById('dept-biz')
  assert.ok(legalSkills && bizSkills)
  const skillDialog = html(panoDeptDialog.PanoramaDeptSkillsDialog, {
    activeDeptSkills: legalSkills,
    onClose: () => {},
    onOpenPanel: () => {},
  })
  for (const text of ['法务审核部 · 绑定 Skill', '原生预设：no996-review', '打开合规审核', '关闭', '团队预设', '创作工坊']) {
    assert.ok(skillDialog.includes(text), `skill dialog missing ${text}`)
  }
  const bizDialog = html(panoDeptDialog.PanoramaDeptSkillsDialog, {
    activeDeptSkills: bizSkills,
    onClose: () => {},
    onOpenPanel: () => {},
  })
  assert.ok(bizDialog.includes('打开商务提案'))
  assert.equal(html(panoDeptDialog.PanoramaDeptSkillsDialog, {
    activeDeptSkills: null,
    onClose: () => {},
    onOpenPanel: () => {},
  }), '')

  const report = {
    ready: true,
    headline: '交付完成',
    highlights: ['亮点一', '亮点二'],
    metrics: [{ label: '完成', value: '3' }, { label: '待审', value: '1' }],
  }
  const reportDialog = html(panoReportDialog.PanoramaReportDialog, { open: true, report, onClose: () => {} })
  for (const text of ['交付完成', '亮点一', '亮点二', '>3<', '>1<', '完成', '待审']) {
    assert.ok(reportDialog.includes(text), `report dialog missing ${text}`)
  }
  assert.equal(html(panoReportDialog.PanoramaReportDialog, { open: false, report, onClose: () => {} }), '')
  assert.equal(html(panoReportDialog.PanoramaReportDialog, { open: true, report: undefined, onClose: () => {} }), '')

  assert.equal(html(panoSourcesSheet.PanoramaSourcesSheet, {
    open: false,
    onClose: () => {},
    sources: [{ id: 's1', name: '知识库', connected: true, detail: '已连接', panelId: 'kb' }],
    onOpenPanel: () => {},
  }), '')
})

/* -------------------------------------------------------------------------- */
/* Source delegation seams                                                    */
/* -------------------------------------------------------------------------- */

test('stage3 entries delegate to batch/group/board/panorama-panels submodules and keep their public entries', () => {
  const batchEntry = read(`${STAGE3}/studioBatchPanel.tsx`)
  assert.ok(batchEntry.includes('export interface StudioBatchPanelProps'))
  assert.ok(batchEntry.includes('export function StudioBatchPanel'))
  for (const imported of [
    "./batch/model.ts",
    "./batch/styles.ts",
    "./batch/BatchDraftRowCard.tsx",
    "./batch/BatchLeadSection.tsx",
    "./batch/BatchPreviewSection.tsx",
    "./batch/BatchStatusView.tsx",
    "./batch/BatchTemplateSection.tsx",
  ]) {
    assert.ok(batchEntry.includes(imported), `batch entry missing import ${imported}`)
  }
  for (const moved of [
    'const FIELD_LABELS', 'const OVERLAY', 'function buildRawRows', 'function freshDraft',
    'function readSavedMutation', 'function saveMutation', 'function previewMetadata', 'function nextRowId',
  ]) {
    assert.equal(batchEntry.includes(moved), false, `batch entry still re-declares ${moved}`)
  }
  for (const kept of [
    'useEffect', 'useCallback', 'useRef', 'useState', "event.key === 'Escape'",
    'previewStudioBatch', 'confirmStudioBatch', 'getStudioBatchStatus', 'adoptStudioBatchCandidate',
    'crypto.randomUUID', 'data-studio-batch-overlay=""', 'data-batch-preview=""', 'data-batch-confirm=""',
  ]) {
    assert.ok(batchEntry.includes(kept), `batch entry missing behavior ${kept}`)
  }

  const groupEntry = read(`${STAGE3}/groupWork.tsx`)
  assert.ok(groupEntry.includes('export interface GroupWorkProps'))
  assert.ok(groupEntry.includes('export function GroupWork'))
  assert.ok(groupEntry.includes('export function TeamWork'))
  for (const imported of [
    "./group/model.ts", "./group/EmptyTeam.tsx", "./group/GroupWorkDemo.tsx",
    "./group/GroupWorkDrawer.tsx", "./group/GroupWorkHeader.tsx", "./group/GroupWorkSidebar.tsx",
    "./group/MemberActions.tsx", "./group/TaskList.tsx",
  ]) {
    assert.ok(groupEntry.includes(imported), `group entry missing import ${imported}`)
  }
  for (const moved of [
    'const STATUS_LABEL', 'function memberLabel', 'function ownedBy', 'function MemberActions',
    'function EmptyTeam', 'function TaskList',
  ]) {
    assert.equal(groupEntry.includes(moved), false, `group entry still re-declares ${moved}`)
  }
  for (const kept of [
    'SessionMetaBar', 'no996.stage3.composer', 'showTranscript: true', 'data-stage3-group=""',
    'data-stage3-group-activity', 'onOpenDispatch', 'chatDockOpen', 'GroupWorkHeader', 'GroupWorkSidebar',
  ]) {
    assert.ok(groupEntry.includes(kept), `group entry missing behavior ${kept}`)
  }
  assert.ok(read(`${STAGE3}/group/GroupWorkHeader.tsx`).includes('data-stage3-group-recipient={recipientKind}'))
  assert.ok(read(`${STAGE3}/group/GroupWorkDemo.tsx`).includes('data-stage3-group-demo="true"'))

  const boardEntry = read(`${STAGE3}/boardCanvas.tsx`)
  assert.ok(boardEntry.includes('export interface BoardCanvasProps'))
  assert.ok(boardEntry.includes('export function BoardCanvas'))
  for (const imported of [
    "./board/model.ts", "./board/BoardRoleNode.tsx", "./board/BoardEdgeLayer.tsx",
    "./board/BoardChrome.tsx", "./board/BoardTaskBoardHub.tsx",
  ]) {
    assert.ok(boardEntry.includes(imported), `board entry missing import ${imported}`)
  }
  for (const moved of [
    'const ROLE_ICON_PATHS', 'function Svg(', 'function ToolIcon', 'function NodeIcon',
    'function EdgeLayer', 'function paddingFor', 'function nodeEntries',
  ]) {
    assert.equal(boardEntry.includes(moved), false, `board entry still re-declares ${moved}`)
  }
  for (const kept of [
    'ResizeObserver', "addEventListener('wheel'", 'setPointerCapture', 'onCanvasKeyDown',
    'buildBoardLayout', 'zoomViewAt', 'fitView', 'data-stage3-plane=""', 'onPointerDown', 'onPointerMove',
  ]) {
    assert.ok(boardEntry.includes(kept), `board entry missing behavior ${kept}`)
  }
  const boardNodeSource = read(`${STAGE3}/board/BoardRoleNode.tsx`)
  for (const marker of ['data-stage3-role-node={role.id}', 'data-stage3-node-select={role.id}', 'onDoubleClick', 'data-stage3-node-entry']) {
    assert.ok(boardNodeSource.includes(marker), `BoardRoleNode missing ${marker}`)
  }
  const boardChromeSource = read(`${STAGE3}/board/BoardChrome.tsx`)
  for (const marker of ['data-stage3-zoom-label', 'data-stage3-layout-reset', 'data-stage3-plane-static']) {
    assert.ok(boardChromeSource.includes(marker), `BoardChrome missing ${marker}`)
  }
  const boardEdgeSource = read(`${STAGE3}/board/BoardEdgeLayer.tsx`)
  for (const marker of ['data-stage3-edge', 'no996-s3-arrow-flow', 'data-stage3-edge-port']) {
    assert.ok(boardEdgeSource.includes(marker), `BoardEdgeLayer missing ${marker}`)
  }

  const panoEntry = read(`${STAGE3}/panorama/PanoramaCanvas.tsx`)
  assert.ok(panoEntry.includes('export interface PanoramaCanvasProps'))
  assert.ok(panoEntry.includes('export function PanoramaCanvas'))
  for (const imported of [
    "./panels/model.ts", "./panels/PanoramaBoard.tsx", "./panels/PanoramaMiniBar.tsx",
    "./panels/PanoramaDeptSkillsDialog.tsx", "./panels/PanoramaReportDialog.tsx",
  ]) {
    assert.ok(panoEntry.includes(imported), `panorama entry missing import ${imported}`)
  }
  for (const moved of [
    'function readStored', 'function anchorOf', 'const NODE_STATUS_COLOR',
    '<Crown', 'no996-pano__bossCard', 'no996-pano__deptCard', 'data-pano-dept-skills',
  ]) {
    assert.equal(panoEntry.includes(moved), false, `panorama entry still contains ${moved}`)
  }
  for (const kept of [
    'acquireSharedStyle', 'data-no996-panorama', 'panoramaCss', 'ResizeObserver',
    'requestAnimationFrame', 'localStorage.setItem', 'PanoramaKpiGrid',
    'PanoramaIntelligenceStrip', 'PanoramaActivityRail',
  ]) {
    assert.ok(panoEntry.includes(kept), `panorama entry missing behavior ${kept}`)
  }
  const panoBoardSource = read(`${STAGE3}/panorama/panels/PanoramaBoard.tsx`)
  for (const marker of ['no996-pano__bossCard', 'no996-pano__deptGrid', 'PanoramaDeptCard', 'no996-pano__legend']) {
    assert.ok(panoBoardSource.includes(marker), `PanoramaBoard missing ${marker}`)
  }
  const panoDeptSource = read(`${STAGE3}/panorama/panels/PanoramaDeptCard.tsx`)
  for (const marker of ['data-pano-dept-skills', 'no996-pano__roleList', 'no996-pano__progressFill']) {
    assert.ok(panoDeptSource.includes(marker), `PanoramaDeptCard missing ${marker}`)
  }

  for (const modelFile of [
    'batch/model.ts', 'group/model.ts', 'board/model.ts', 'panorama/panels/model.ts',
  ]) {
    const source = read(`${STAGE3}/${modelFile}`)
    assert.equal(/from ['"]react['"]/.test(source), false, `${modelFile} must stay React-free`)
    assert.equal(/\bfetch\(/.test(source), false, `${modelFile} must stay network-free`)
  }
  for (const viewFile of ['group/GroupWorkDemo.tsx', 'panorama/panels/PanoramaMiniBar.tsx']) {
    const source = read(`${STAGE3}/${viewFile}`)
    assert.equal(source.includes('fetch('), false, `${viewFile} must not fetch`)
    assert.equal(source.includes('localStorage'), false, `${viewFile} must not store preferences`)
  }
})
