/**
 * E06 persona creation: stable field-key candidates, conflict handling,
 * apply/undo snapshots, invalid reference removal/reselection, archive/memory
 * separation, honest labels and the compact SSR workspace. Pure Node/SSR only;
 * no browser, no host, no real storage or model.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

import { emptyDraft } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/draft.ts'
import { INTRO_FIELD_KEYS } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/intro.ts'
import { INTRO_FIELD_LABELS } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/options.ts'
import {
  applyPersonaFieldCandidate,
  createIntroFieldCandidates,
  personaCandidateNote,
  personaCandidateSource,
  personaFieldCandidateStatus,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/candidate.ts'
import { initPersonaRef } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/draft.ts'
import {
  blockingReferenceMessage,
  personaReferenceRows,
  removePersonaReference,
  setPersonaReference,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/references.ts'
import {
  capturePersonaEditSnapshot,
  restorePersonaEditSnapshot,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/undo.ts'
import { popUndoSnapshot, pushUndoSnapshot } from '../../../plugins/workbench-brand/src/client/studios/restored/shared/candidate/model.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const noop = () => {}

async function loadTsx(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

function valuesWith(patch) {
  const values = Array(12).fill('')
  for (const [index, value] of Object.entries(patch)) values[Number(index)] = value
  return values
}

function makeCandidates(profile, revisions, values, sources = []) {
  return createIntroFieldCandidates({
    workKey: 'space-synthetic::project-synthetic::persona::doc-synthetic::persona:current',
    outcome: { receiptId: 'receipt-synthetic', sessionId: 'session-synthetic', turn: 2, seq: 3 },
    requestToken: 'request-synthetic',
    values,
    profile,
    revisions,
    sources,
    createdAt: 1234,
  })
}

test('stable field-key candidates: only changed fields, stable ids, request baselines', () => {
  assert.equal(INTRO_FIELD_KEYS.length, 12)
  assert.equal(INTRO_FIELD_LABELS.length, 12)
  const profile = emptyDraft()
  profile.industry = '旧行业'
  profile.role = '保持手改'
  const values = valuesWith({ 0: '新行业', 1: '新职业', 3: '新业务' })
  const revisions = new Map([['industry', 4], ['role', 7]])
  const sources = Array(12).fill('')
  sources[0] = '来自你的描述'
  sources[3] = '补全示例 · 待确认'
  const candidates = makeCandidates(profile, revisions, values, sources)
  assert.deepEqual(candidates.map((candidate) => candidate.fieldKey), ['industry', 'role', 'primaryBusiness'])
  assert.deepEqual(candidates.map((candidate) => candidate.index), [0, 1, 3])
  assert.deepEqual(candidates.map((candidate) => candidate.meta.targetId), ['industry', 'role', 'primaryBusiness'])
  assert.equal(candidates[0].id.startsWith('cand:persona:intro:receipt-synthetic:'), true)
  assert.equal(candidates[0].actionId, 'persona:intro')
  assert.equal(candidates[0].meta.actionId, 'persona:intro')
  assert.equal(candidates[0].beforeText, '旧行业')
  assert.equal(candidates[0].baseRevision, 4)
  assert.equal(candidates[1].beforeText, '保持手改')
  assert.equal(candidates[1].baseRevision, 7)
  assert.equal(candidates[0].source, '来自你的描述')
  assert.equal(candidates[1].source, '')
  assert.equal(candidates[2].source, '补全示例 · 待确认')
  assert.deepEqual(personaCandidateSource(candidates[0]), {
    kind: 'ai',
    runId: 'receipt-synthetic',
    sessionId: 'session-synthetic',
    turn: 2,
    seq: 3,
  })

  const retry = makeCandidates(profile, revisions, values, sources)
  assert.deepEqual(retry.map((candidate) => candidate.id), candidates.map((candidate) => candidate.id))
  assert.deepEqual(retry.map((candidate) => candidate.fieldKey), candidates.map((candidate) => candidate.fieldKey))
})

test('conflict only for the target field: other-field edits keep candidates ready and apply one field', () => {
  const profile = emptyDraft()
  profile.industry = '旧行业'
  profile.role = '旧角色'
  const values = valuesWith({ 0: '新行业', 1: '新角色' })
  const revisions = new Map([['industry', 0], ['role', 0]])
  const [industry, role] = makeCandidates(profile, revisions, values)

  const afterOtherEdit = new Map(revisions)
  afterOtherEdit.set('products', 1)
  assert.equal(personaFieldCandidateStatus(industry, profile, afterOtherEdit), 'ready')
  assert.equal(personaFieldCandidateStatus(role, profile, afterOtherEdit), 'ready')

  // User hand-edits the target field while the request is in flight.
  const current = { ...profile, industry: '手改行业' }
  const afterTargetEdit = new Map(afterOtherEdit)
  afterTargetEdit.set('industry', 1)
  assert.equal(personaFieldCandidateStatus(industry, current, afterTargetEdit), 'conflict')
  assert.equal(personaFieldCandidateStatus(role, current, afterTargetEdit), 'ready')
  assert.match(personaCandidateNote('conflict'), /不会覆盖当前值/)

  // Applying the other field must not overwrite the manually edited field.
  const applied = applyPersonaFieldCandidate(role, current)
  assert.equal(applied.ok, true)
  assert.equal(applied.profile.industry, '手改行业')
  assert.equal(applied.profile.role, '新角色')
  assert.equal(current.industry, '手改行业', 'apply returns a new profile')
  assert.equal(applyPersonaFieldCandidate(role, applied.profile).reason, 'duplicate')
  assert.equal(applyPersonaFieldCandidate({ ...role, text: '   ' }, current).reason, 'empty')
  assert.equal(applyPersonaFieldCandidate({ ...role, fieldKey: 'missing-key' }, current).reason, 'missing-target')
  assert.equal(personaFieldCandidateStatus({ ...role, fieldKey: 'missing-key' }, current, revisions), 'stale')
  assert.equal(personaFieldCandidateStatus(role, { ...profile, role: '外部改过' }, revisions), 'conflict')
})

test('apply snapshot and one-step undo restore profile, confirmations, sources and revisions', () => {
  const profile = emptyDraft()
  profile.industry = '旧行业'
  profile.role = '旧角色'
  const confirmed = Array(12).fill(false)
  confirmed[0] = true
  confirmed[1] = true
  const source = Array(12).fill('')
  source[0] = '旧来源'
  const revisions = new Map([['industry', 2], ['role', 3]])
  const snapshot = capturePersonaEditSnapshot({ profile, confirmed, source, revisions })
  profile.industry = '外部后续修改'
  assert.equal(snapshot.profile.industry, '旧行业', 'snapshot is a deep copy')

  const before = emptyDraft()
  before.industry = '旧行业'
  before.role = '旧角色'
  const [industry] = makeCandidates(before, revisions, valuesWith({ 0: '新行业' }))
  const applied = applyPersonaFieldCandidate(industry, before)
  assert.equal(applied.ok, true)
  assert.equal(applied.profile.industry, '新行业')
  assert.equal(applied.profile.role, '旧角色')
  assert.equal(before.industry, '旧行业')

  // Shared undo stack holds the persona snapshot; popping restores the old draft.
  const stack = pushUndoSnapshot([], { label: '采用 AI 候选：所属行业', value: snapshot })
  const { snapshot: popped, rest } = popUndoSnapshot(stack)
  assert.equal(popped.label, '采用 AI 候选：所属行业')
  assert.deepEqual(rest, [])
  const restored = restorePersonaEditSnapshot(popped.value)
  assert.equal(restored.profile.industry, '旧行业')
  assert.equal(restored.profile.role, '旧角色')
  assert.deepEqual(restored.confirmed, confirmed)
  assert.deepEqual(restored.source, source)
  assert.deepEqual([...restored.revisions.entries()], [...revisions.entries()])
  assert.equal(restored.revisions instanceof Map, true)
  assert.equal(personaCandidateNote('ready'), '')
  assert.equal(/已保存|已归档|已写入/.test(personaCandidateNote('unchanged')), false)
})

test('invalid referenced persona/data stay visible and can be removed or reselected one by one', () => {
  const state = {
    personaRefId: 'missing-persona',
    productRefId: 'product-ok',
    materialIds: ['material-ok', 'missing-material'],
  }
  const sources = {
    personas: [{ id: 'persona-ok', label: '可用人设' }],
    products: [{ id: 'product-ok', label: '产品', version: 'v2' }],
    materials: [{ id: 'material-ok', label: '资料' }],
  }
  const rows = personaReferenceRows(sources, state)
  assert.deepEqual(
    rows.map((row) => [row.kind, row.id, row.status]),
    [
      ['persona', 'missing-persona', 'unavailable'],
      ['product', 'product-ok', 'available'],
      ['material', 'material-ok', 'available'],
      ['material', 'missing-material', 'unavailable'],
    ],
  )
  assert.equal(rows[0].label, 'missing-persona', 'unavailable row keeps the selected id visible')
  assert.equal(rows[1].version, 'v2')
  const blocked = blockingReferenceMessage(rows)
  assert.match(blocked, /人设「missing-persona」/)
  assert.match(blocked, /资料「missing-material」/)
  assert.match(blocked, /未发送请求/)

  let next = removePersonaReference(state, 'material', 'missing-material')
  assert.deepEqual(next.materialIds, ['material-ok'])
  assert.equal(next.materialIds.includes('missing-material'), false)
  next = removePersonaReference(next, 'persona', 'missing-persona')
  assert.equal(next.personaRefId, '')
  next = setPersonaReference(next, 'persona', 'persona-ok')
  assert.equal(next.personaRefId, 'persona-ok')
  next = setPersonaReference(next, 'material', 'material-ok')
  assert.deepEqual(next.materialIds, ['material-ok'], 'adding an already selected material is a no-op')
  assert.equal(blockingReferenceMessage(personaReferenceRows(sources, next)), '')

  // Default persona only from an explicitly authorized host default, never the first row.
  const refs = { personas: [{ id: 'p1', label: '一' }, { id: 'p2', label: '二' }] }
  assert.equal(initPersonaRef(refs), '')
  assert.equal(initPersonaRef({ ...refs, prefill: {} }), '')
  assert.equal(initPersonaRef({ ...refs, defaultPersonaId: 'p2' }), 'p2')
  assert.equal(initPersonaRef({ ...refs, defaultPersonaId: 'missing' }), '')
})

test('candidate apply and archive/memory confirmations remain separate; labels stay honest', () => {
  const candidateSource = read('plugins/workbench-brand/src/client/studios/restored/persona/candidate.ts')
  const queueSource = read('plugins/workbench-brand/src/client/studios/restored/persona/hooks/usePersonaCandidateQueue.ts')
  const introRunSource = read('plugins/workbench-brand/src/client/studios/restored/persona/hooks/usePersonaIntroRun.ts')
  const pageSource = read('plugins/workbench-brand/src/client/studios/restored/persona.tsx')
  const codeOnly = (source) => source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
  for (const source of [candidateSource, queueSource]) {
    assert.equal(/\b(archive|memory|knowledge|persistSnapshot|saveDraft|historyRef)\b/.test(codeOnly(source)), false)
  }
  assert.equal(/\b(archive|memory|knowledge)\b|saveDraft|historyRef/.test(codeOnly(introRunSource)), false)
  assert.equal(pageSource.includes("actionId: 'persona:intro'"), false, 'intro execution lives in the run hook')
  assert.equal(pageSource.includes('historyRef.current.save('), false, 'AI completion never saves a history version')
  assert.equal(pageSource.includes('已进入候选区'), true)
  assert.equal(pageSource.includes('尚未改动草稿'), true)
  assert.equal(pageSource.includes('usePersonaArchive') && pageSource.includes('usePersonaMemoryProposal'), true)
  assert.equal(pageSource.includes('confirmPersonaArchive') && pageSource.includes('submitMemoryProposal'), true)
  assert.equal(pageSource.includes('onSaveAsNew'), false)
  assert.equal(introRunSource.includes('saveDraft') || introRunSource.includes('history.save'), false)

  const source = read('plugins/workbench-brand/src/client/studios/restored/persona.tsx')
  assert.equal(source.includes('persona-studio-hero'), false)
  assert.equal(source.includes('03 / 工具'), false)
})

const workspaceModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/persona/views/PersonaWorkspaceView.tsx')

function renderWorkspace(overrides = {}) {
  const profile = emptyDraft()
  profile.industry = '旧行业'
  const candidates = makeCandidates(
    profile,
    new Map([['industry', 0], ['role', 0]]),
    valuesWith({ 0: '新行业', 1: '新职业' }),
  )
  const reviewItems = [
    {
      id: candidates[0].id,
      title: '字段补全候选',
      targetLabel: '人设档案 · 所属行业',
      beforeText: '旧行业',
      afterText: '新行业',
      status: 'ready',
    },
    {
      id: candidates[1].id,
      title: '字段补全候选',
      targetLabel: '人设档案 · 职业身份',
      beforeText: '旧角色',
      afterText: '新职业',
      status: 'ready',
    },
    {
      id: 'candidate-conflict',
      title: '字段补全候选',
      targetLabel: '人设档案 · 所属行业',
      beforeText: '旧行业',
      afterText: '冲突候选',
      status: 'conflict',
      note: personaCandidateNote('conflict'),
    },
  ]
  const rows = personaReferenceRows(
    { personas: [{ id: 'persona-ok', label: '可用人设' }], products: [], materials: [{ id: 'material-ok', label: '资料' }] },
    { personaRefId: '', productRefId: '', materialIds: ['material-ok', 'missing-material'] },
  )
  const props = {
    uid: 'e06',
    templatePickerOpen: false,
    templateDrawerRef: { current: null },
    currentPersonaTitle: '合成人设',
    filledIntroCount: 2,
    onTemplateToggle: noop,
    catalog: {
      catalogState: 'unavailable',
      catalogError: '',
      catalog: null,
      templateInitState: 'idle',
      templateInitError: '',
      resolvedPersona: { status: 'none', canInject: false, persona: null, preference: null, message: '' },
      personaPreference: null,
      personaActionBusy: false,
      roleList: [],
      templateList: [],
      onRefresh: noop,
      onClearCurrent: noop,
      onSelectRole: noop,
      onUseTemplate: noop,
    },
    historyDetailOpen: false,
    onCloseHistory: noop,
    onOpenHistory: noop,
    history: {
      entries: [],
      status: 'unavailable',
      error: '',
      saving: false,
      conflict: false,
      onSaveCurrent: noop,
      onRetry: noop,
      onRestore: noop,
      onAdopt: noop,
      onContinue: noop,
      onReference: noop,
      onDelete: noop,
      onClear: noop,
    },
    documentDraft: null,
    archiveBusy: false,
    targetDisabled: false,
    onNewDraft: noop,
    onOpenArchive: noop,
    onDocumentContentChange: noop,
    intro: {
      introText: '我是合成人设',
      aiState: 'completed',
      aiMessage: '已生成 12 项人设档案候选；尚未改动草稿。',
      onIntroChange: noop,
      onClear: noop,
      onGenerate: noop,
    },
    candidateReview: {
      items: reviewItems,
      onApply: noop,
      onDiscard: noop,
      onApplyAll: noop,
      onDiscardAll: noop,
    },
    references: {
      rows,
      personaRefId: '',
      productRefId: '',
      materialIds: ['material-ok', 'missing-material'],
      personas: [{ id: 'persona-ok', label: '可用人设' }],
      products: [],
      materials: [{ id: 'material-ok', label: '资料' }],
      onRemove: noop,
      onSelect: noop,
    },
    undo: { canUndo: true, label: '采用 AI 候选：所属行业', onUndo: noop },
    archiveCard: {
      draft: profile,
      introConfirmed: Array(12).fill(false),
      introSource: Array(12).fill(''),
      activeIntroTab: 0,
      onTabChange: noop,
      onEditField: noop,
      onConfirmGroup: noop,
    },
  }
  return renderToStaticMarkup(React.createElement(workspaceModule.PersonaWorkspaceView, { ...props, ...overrides }))
}

test('SSR: compact workspace shows candidate review, references, undo and no large hero/numbering', () => {
  const html = renderWorkspace()
  assert.ok(html.includes('data-redesign-page="persona"'))
  assert.ok(html.includes('data-persona-view="home"'))
  assert.ok(html.includes('data-persona-workspace=""'))
  assert.equal(html.includes('persona-studio-hero'), false)
  for (const decorative of ['你是谁，', '决定内容怎么', '01 / 开口', '02 / 核对', '03 / 工具']) {
    assert.equal(html.includes(decorative), false, `decorative hero/numbering removed: ${decorative}`)
  }
  assert.ok(html.includes('哪些信息需要我确认？'), 'useful confirmation guide remains')

  assert.ok(html.includes('data-studio-candidate-review=""'))
  assert.ok(html.includes('data-candidate-status="conflict"'))
  assert.ok(html.includes('采用可应用项（2）'))
  assert.ok(html.includes('不会覆盖当前值'))
  assert.equal(html.includes('data-candidate-save-new'), false, 'persona field candidates have no save-as-new')
  assert.equal(html.includes('另存为新条'), false)

  assert.ok(html.includes('data-persona-references=""'))
  assert.ok(html.includes('data-persona-reference-status="unavailable"'))
  assert.ok(html.includes('data-persona-reference-remove="material:missing-material"'))
  assert.ok(html.includes('有不可用引用：请逐项移除或重选后再执行 AI'))
  assert.ok(html.includes('id="persona-ref-persona"'))
  assert.ok(html.includes('id="persona-ref-product"'))
  assert.ok(html.includes('id="persona-ref-material"'))
  assert.ok(html.includes('人设引用'))
  assert.ok(html.includes('产品引用'))
  assert.ok(html.includes('资料引用'))
  assert.ok(html.includes('data-persona-undo=""'))
  assert.ok(html.includes('title="撤销：采用 AI 候选：所属行业"'))
})

test('SSR: undo disabled without history and history view keeps pageId persona', () => {
  const noUndo = renderWorkspace({ undo: { canUndo: false, label: '', onUndo: noop } })
  const undoButton = noUndo.match(/<button[^>]*data-persona-undo=""[^>]*>/)?.[0] ?? ''
  assert.ok(undoButton.includes('data-persona-undo=""'))
  assert.ok(undoButton.includes('disabled=""'))
  const historyHtml = renderWorkspace({ historyDetailOpen: true })
  assert.ok(historyHtml.includes('data-persona-history-view=""'))
  assert.ok(historyHtml.includes('data-studio-history') || historyHtml.includes('历史版本'))
  assert.equal(historyHtml.includes('data-studio-candidate-review'), false)
})
