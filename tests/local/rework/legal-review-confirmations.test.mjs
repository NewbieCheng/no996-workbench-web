/**
 * 7 个确认意图的纯状态机保护：取消零写入、确认只执行一次、过期目标拒绝执行。
 * 覆盖导入覆盖、清空、套用示例、重建各平台修订稿、批量替换、删除句子、放弃手改。
 * Run: node --experimental-strip-types --test tests/local/rework/legal-review-confirmations.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { reviewEngine } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/review-engine.ts'
import { sample, initial } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/model.ts'
import {
  applyBulkReplacements,
  applyIssueReplacement,
} from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/revision-model.ts'
import {
  contextSignature,
  createAbandonEditConfirmation,
  createApplySampleConfirmation,
  createBulkReplaceConfirmation,
  createClearDraftConfirmation,
  createDeleteSentenceConfirmation,
  createImportOverwriteConfirmation,
  resolveConfirmation,
} from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/confirmation.ts'
import {
  planApplySample,
  planClearDraft,
  planImportOverwrite,
  planStart,
} from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/review-controller.ts'

const engine = reviewEngine(sample(0), 0)
const form = sample(0)
const original = engine.original
const hits = engine.scan(original)
const version = { text: original, undo: [], checked: false, edits: {} }
const entrySnapshot = { form, active: null, versions: {}, context: '', manual: null }
const revisionSnapshot = {
  form,
  active: 0,
  versions: { 0: version, 1: { ...version } },
  context: contextSignature(form),
  manual: null,
}

/** 取消 = 控制器丢弃 pending，不调用 resolveConfirmation；过期目标必须拒绝且写入为 0。 */
function assertConfirmFlow(confirmation, currentSnapshot, staleSnapshots, run) {
  assert.ok(confirmation, '需要确认的意图应生成待确认动作')
  let writes = 0
  const request = {
    confirmation,
    run: () => {
      writes += 1
      return run()
    },
  }
  const cancelResult = resolveConfirmation(null, currentSnapshot)
  assert.equal(cancelResult.executed, false)
  assert.equal(writes, 0, '取消零写入')

  for (const [label, stale] of staleSnapshots) {
    const result = resolveConfirmation(request, stale)
    assert.equal(result.executed, false, `${confirmation.intent} 过期目标(${label})必须失效`)
    assert.equal(writes, 0, `${confirmation.intent} 过期目标零写入`)
  }

  const confirmed = resolveConfirmation(request, currentSnapshot)
  assert.equal(confirmed.executed, true)
  assert.equal(writes, 1, '确认只执行一次')
  return confirmed.result
}

test('确认 1：导入覆盖正文，取消/过期目标不写入，空正文直接导入无需确认', () => {
  const pending = createImportOverwriteConfirmation(form, '新导入正文')
  assert.equal(pending.intent, 'import-overwrite')
  assert.equal(pending.message, '用文件内容替换正文？')
  const result = assertConfirmFlow(
    pending,
    entrySnapshot,
    [
      ['正文已改', { ...entrySnapshot, form: { ...form, body: '正文已被修改。' } }],
      ['切换平台选择', { ...entrySnapshot, form: { ...form, selected: [2] } }],
      ['切换活动平台', { ...entrySnapshot, active: 0, versions: { 0: version } }],
      ['备注已改', { ...entrySnapshot, form: { ...form, notes: '新的依据' } }],
    ],
    () => ({ ...form, body: '新导入正文' }),
  )
  assert.equal(result.body, '新导入正文')
  assert.equal(createImportOverwriteConfirmation({ ...form, body: '' }, '直接写入'), null)
  assert.deepEqual(planImportOverwrite({ ...form, body: '' }, '直接写入'), {
    confirmation: null,
    change: { body: '直接写入' },
  })
})

test('确认 2：清空标题和正文，取消/过期目标不写入，空文案无需确认', () => {
  const pending = createClearDraftConfirmation(form)
  assert.equal(pending.intent, 'clear-draft')
  assert.equal(pending.message, '清空标题和正文？')
  const result = assertConfirmFlow(
    pending,
    entrySnapshot,
    [
      ['标题已改', { ...entrySnapshot, form: { ...form, title: '换个标题' } }],
      ['正文已改', { ...entrySnapshot, form: { ...form, body: '换个正文。' } }],
      ['切换活动平台', { ...entrySnapshot, active: 1, versions: { 1: version } }],
    ],
    () => ({ title: '', body: '' }),
  )
  assert.deepEqual(result, { title: '', body: '' })
  assert.equal(createClearDraftConfirmation({ ...form, title: '', body: '' }), null)
  assert.deepEqual(planClearDraft({ ...form, title: '', body: '' }), {
    confirmation: null,
    change: { title: '', body: '' },
  })
})

test('确认 3：套用示例替换当前输入，取消/过期目标不写入，空表单无需确认', () => {
  const pending = createApplySampleConfirmation(form, 1)
  assert.equal(pending.intent, 'apply-sample')
  assert.equal(pending.message, '替换当前输入的内容？')
  assert.equal(pending.sampleIndex, 1)
  const result = assertConfirmFlow(
    pending,
    entrySnapshot,
    [
      ['输入已改', { ...entrySnapshot, form: { ...form, body: '手动输入的新稿。' } }],
      ['备注已改', { ...entrySnapshot, form: { ...form, notes: '新备注' } }],
      ['切换活动平台', { ...entrySnapshot, active: 2, versions: { 2: version } }],
    ],
    () => sample(1),
  )
  assert.deepEqual(result, sample(1))
  const empty = { ...initial }
  assert.equal(createApplySampleConfirmation(empty, 2), null)
  assert.deepEqual(planApplySample(empty, 2), { confirmation: null, change: sample(2) })
})

test('确认 4：重建各平台修订稿，取消不写上下文/修订稿，过期目标失效', () => {
  const dirtyVersion = { ...version, undo: ['更早的稿'], checked: true }
  const dirtyVersions = { 0: dirtyVersion }
  const oldContext = '旧表单签名'
  const state = { form, versions: dirtyVersions, active: 0, context: oldContext }
  const plan = planStart(state)
  assert.ok(plan.confirmation)
  assert.equal(plan.confirmation.intent, 'rebuild-drafts')
  assert.equal(plan.confirmation.message, '文案或审核信息已改变。重新审核将重建各平台的修订稿，是否继续？')
  assert.equal(dirtyVersions[0].text, original, '生成待确认动作时零写入')
  assert.deepEqual(dirtyVersions[0].undo, ['更早的稿'])

  const snapshot = { form, active: 0, versions: dirtyVersions, context: oldContext }
  const result = assertConfirmFlow(
    plan.confirmation,
    snapshot,
    [
      ['切换活动平台', { ...snapshot, active: 1 }],
      ['修订稿已改', { ...snapshot, versions: { 0: { ...dirtyVersion, text: dirtyVersion.text + '改' } } }],
      ['撤销栈已改', { ...snapshot, versions: { 0: { ...dirtyVersion, undo: [] } } }],
      ['表单已改', { ...snapshot, form: { ...form, title: '新标题' } }],
      ['上下文已改', { ...snapshot, context: '另一份上下文' }],
    ],
    () => plan.commit,
  )
  assert.equal(result.active, 0)
  assert.equal(result.context, contextSignature(form))
  assert.equal(result.versions[0].text, original)
  assert.deepEqual(result.versions[0].undo, [])
  assert.equal(result.versions[0].checked, false)
  assert.ok(result.versions[1])

  const noUndo = planStart({ form, versions: { 0: version }, active: 0, context: oldContext })
  assert.equal(noUndo.confirmation, undefined)
  const sameContext = planStart({
    form,
    versions: dirtyVersions,
    active: 0,
    context: contextSignature(form),
  })
  assert.equal(sameContext.confirmation, undefined)
  assert.equal(sameContext.commit.versions[0].text, original)
  assert.deepEqual(sameContext.commit.versions[0].undo, ['更早的稿'])
})

test('进入审核的校验顺序与错误文案保持旧行为', () => {
  const invalid = (change) => planStart({ form: { ...initial, ...change }, versions: {}, active: null, context: '' })
  assert.deepEqual(invalid({ manualHealth: false, platformCheck: false, adCheck: false, body: '正文。' }), {
    error: '请至少选择一项审核范围。',
  })
  assert.deepEqual(invalid({ manualHealth: false, platformCheck: false, adCheck: true, body: '   ' }), {
    error: '请粘贴正文，或点击下方的示例文案。',
  })
  assert.deepEqual(
    invalid({ manualHealth: false, platformCheck: true, adCheck: true, body: '正文。', selected: [] }),
    { error: '请至少选择一个发布平台。' },
  )
})

test('确认 5：批量替换，取消/过期目标不写入，确认仅替换当前过滤范围', () => {
  const pending = createBulkReplaceConfirmation(0, version, hits, '大健康', {})
  assert.equal(pending.intent, 'bulk-replace')
  assert.equal(pending.message, '将 1 处建议写入当前平台修订稿，未提供建议的句子保留。继续吗？')
  const result = assertConfirmFlow(
    pending,
    revisionSnapshot,
    [
      ['切换平台', { ...revisionSnapshot, active: 1 }],
      ['版本正文已改', { ...revisionSnapshot, versions: { ...revisionSnapshot.versions, 0: { ...version, text: version.text + '改' } } }],
      ['版本复检态已改', { ...revisionSnapshot, versions: { ...revisionSnapshot.versions, 0: { ...version, checked: true } } }],
      ['版本编辑映射已改', { ...revisionSnapshot, versions: { ...revisionSnapshot.versions, 0: { ...version, edits: { x: 'y' } } } }],
      ['版本被移除', { ...revisionSnapshot, versions: { 1: { ...version } } }],
    ],
    () => applyBulkReplacements(original, pending.replacements),
  )
  assert.equal(result.includes('增强免疫力'), false)
  assert.equal(result.includes('今天全网最低价。'), true)
  assert.equal(result.includes('加我微信'), true)
})

test('确认 6：删除句子，取消/过期目标不写入，原稿文本保持不变', () => {
  const issue = hits[0]
  const pending = createDeleteSentenceConfirmation(0, version, issue)
  assert.equal(pending.intent, 'delete-sentence')
  assert.equal(pending.message, '从修订稿删除这句话？原稿仍会保留。')
  assert.equal(pending.start, issue.start)
  assert.equal(pending.end, issue.end)
  const result = assertConfirmFlow(
    pending,
    revisionSnapshot,
    [
      ['切换平台', { ...revisionSnapshot, active: 1 }],
      ['版本正文已改', { ...revisionSnapshot, versions: { ...revisionSnapshot.versions, 0: { ...version, text: version.text + '改' } } }],
      ['版本复检态已改', { ...revisionSnapshot, versions: { ...revisionSnapshot.versions, 0: { ...version, checked: true } } }],
      ['版本被移除', { ...revisionSnapshot, versions: {} }],
    ],
    () => applyIssueReplacement(original, issue, ''),
  )
  assert.equal(result.includes('每天一杯，帮你增强免疫力。'), false)
  assert.equal(result.includes('今天全网最低价。'), true)
  assert.equal(engine.original, original, '原稿不因删除修订稿句子而改变')
})

test('确认 7：放弃手改，取消/过期目标不写入，手改内容仍保留在编辑器状态', () => {
  const manual = '我改了一半但还没保存'
  const pending = createAbandonEditConfirmation(0, version, manual)
  assert.equal(pending.intent, 'abandon-edit')
  assert.equal(pending.message, '放弃未保存的编辑？')
  assert.equal(pending.manual, manual)
  assert.equal(createAbandonEditConfirmation(0, version, original), null, '未改动时无需确认')

  let currentManual = manual
  const request = {
    confirmation: pending,
    context: () => ({ manual: currentManual }),
    run: () => ({ discarded: true }),
  }
  const cancelResult = resolveConfirmation(null, revisionSnapshot)
  assert.equal(cancelResult.executed, false)

  currentManual = '我又继续改了一点'
  assert.equal(resolveConfirmation(request, revisionSnapshot).executed, false, '手改内容变化后旧确认失效')
  currentManual = manual
  assert.equal(resolveConfirmation(request, { ...revisionSnapshot, active: 1 }).executed, false, '切换平台后旧确认失效')
  assert.equal(
    resolveConfirmation(request, {
      ...revisionSnapshot,
      versions: { ...revisionSnapshot.versions, 0: { ...version, text: version.text + '新' } },
    }).executed,
    false,
    '版本变化后旧确认失效',
  )
  const confirmed = resolveConfirmation(request, revisionSnapshot)
  assert.equal(confirmed.executed, true)
  assert.deepEqual(confirmed.result, { discarded: true })
})

test('全部待确认动作都校验目标版本或表单签名；取消与过期目标零写入', () => {
  const creators = [
    () => createImportOverwriteConfirmation(form, '新正文'),
    () => createClearDraftConfirmation(form),
    () => createApplySampleConfirmation(form, 0),
  ]
  for (const create of creators) {
    const pending = create()
    assert.equal(pending.target.scope, 'draft')
    let writes = 0
    const request = { confirmation: pending, run: () => { writes += 1 } }
    assert.equal(resolveConfirmation(request, { ...entrySnapshot, form: { ...form, format: '直播话术' } }).executed, false)
    assert.equal(resolveConfirmation(request, { ...entrySnapshot, active: 0 }).executed, false)
    assert.equal(resolveConfirmation(null, entrySnapshot).executed, false)
    assert.equal(writes, 0)
    assert.equal(resolveConfirmation(request, entrySnapshot).executed, true)
    assert.equal(writes, 1)
  }
})
