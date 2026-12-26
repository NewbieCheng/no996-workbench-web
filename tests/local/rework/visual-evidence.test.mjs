/**
 * Pure tests for the default two-pane visual draft/evidence/history layer.
 * All images/receipts here are synthetic fixtures marked test-only; nothing
 * launches DSH, calls a model, reads credentials or writes real user data.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const { createRequire } = await import('node:module')
const require = createRequire(resolve(repoRoot, 'package.json'))

async function loadTs(relative) {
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

const evidence = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/visual-evidence.ts')
const model = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual/model.ts')
const pageDraft = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/visual-page-draft.ts')
const historyPreview = await loadTs('plugins/workbench-brand/src/client/studios/restored/shared/history-preview.ts')

function fixtureRef(tag, width = 1024, height = 1024) {
  const bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(`visual-evidence-${tag}`)])
  const digest = createHash('sha256').update(bytes).digest('hex')
  return {
    attachmentId: `sha256:${digest}`,
    mediaType: 'image/png',
    bytes: bytes.byteLength,
    width,
    height,
    name: `fixture-${tag}.png`,
  }
}

function fixtureImage(tag, { width = 1024, height = 1024, seq = 11, turn = 1, sessionId = 'session-a' } = {}) {
  const attachment = fixtureRef(tag, width, height)
  return {
    attachment,
    receipt: {
      attachmentId: attachment.attachmentId,
      bytes: attachment.bytes,
      mediaType: attachment.mediaType,
      size: `${width}x${height}`,
      requestedModel: 'test-fixture',
      // A local absolute path must never survive into business history.
      localPath: 'C:\\Users\\fixture\\secret-asset.png',
    },
    toolCallId: `call-${tag}`,
    turn,
    seq,
    sessionId,
  }
}

function toEvidence(image, kind = 'output') {
  const result = evidence.toVerifiedEvidence(image, image.sessionId, kind)
  assert.ok(result, `fixture ${image.toolCallId} must be verifiable`)
  return result
}

test('verified evidence is serializable, keeps provenance and strips local paths', () => {
  const image = fixtureImage('a', { width: 1536, height: 1024, seq: 21, turn: 3 })
  const item = toEvidence(image)
  assert.equal(item.kind, 'output')
  assert.equal(item.sessionId, 'session-a')
  assert.equal(item.turn, 3)
  assert.equal(item.seq, 21)
  assert.equal(item.attachment.attachmentId, image.attachment.attachmentId)
  assert.equal(item.receipt.attachmentId, image.attachment.attachmentId)
  assert.equal('localPath' in item.receipt, false)
  assert.match(item.title, /已核验图片/)
  assert.match(item.title, /1536×1024/)
  assert.match(item.title, /第 3 回合/)
  assert.match(item.summary, /回执附件 sha256:/)
  const roundTrip = JSON.parse(JSON.stringify(item))
  const normalized = evidence.normalizeVerifiedEvidence(roundTrip)
  assert.ok(normalized)
  assert.equal(normalized.attachment.attachmentId, item.attachment.attachmentId)
  assert.equal('localPath' in normalized.receipt, false)
})

test('malformed, simulated and cross-session evidence is rejected', () => {
  const good = fixtureImage('good')
  assert.equal(evidence.toVerifiedEvidence({ ...good, receipt: { ...good.receipt, simulated: true } }, 'session-a', 'output'), null)
  assert.equal(evidence.toVerifiedEvidence(good, '   ', 'output'), null)
  assert.equal(evidence.toVerifiedEvidence({ ...good, toolCallId: '' }, 'session-a', 'output'), null)
  assert.equal(evidence.toVerifiedEvidence({ ...good, attachment: { ...good.attachment, attachmentId: 'sha256:not-a-digest' } }, 'session-a', 'output'), null)
  assert.equal(evidence.normalizeVerifiedEvidence({ ...good, sessionId: '' }), null)
  assert.equal(evidence.normalizeVerifiedEvidence({ ...good, receipt: { ...good.receipt, simulated: true } }), null)
  assert.equal(evidence.normalizeVerifiedEvidence({ ...good, receipt: { ...good.receipt, attachmentId: `sha256:${'f'.repeat(64)}` } }), null)
})

test('reference entries can never be normalized into the output list', () => {
  const reference = toEvidence(fixtureImage('ref'), 'reference')
  const output = toEvidence(fixtureImage('out'), 'output')
  assert.equal(evidence.normalizeEvidenceList([reference], 'output').length, 0)
  assert.equal(evidence.normalizeEvidenceList([output], 'reference').length, 0)
  assert.equal(evidence.normalizeEvidenceList([output], 'output').length, 1)
  assert.equal(evidence.normalizeEvidenceList([reference], 'reference').length, 1)
})

test('draft normalizers preserve verified evidence while still sanitizing the legacy form', () => {
  const output = toEvidence(fixtureImage('legacy-out'))
  const reference = toEvidence(fixtureImage('legacy-ref'), 'reference')
  const raw = {
    productText: '陶瓷保温杯',
    aiPlan: '只改标题，不换主体',
    results: [output],
    quotes: [reference],
  }
  const draft = model.normalizeProductImagesDraft(raw)
  assert.equal(draft.productText, '陶瓷保温杯')
  assert.equal(draft.aiPlan, '只改标题，不换主体')
  assert.equal(draft.results.length, 1)
  assert.equal(draft.results[0].kind, 'output')
  assert.equal(draft.quotes.length, 1)
  assert.equal(draft.quotes[0].kind, 'reference')

  // A legacy-shaped draft (no evidence) stays byte-compatible with the old
  // normalization output: no extra evidence keys are invented.
  const legacy = model.normalizeProductImagesDraft({ productText: '旧稿' })
  assert.equal('results' in legacy, false)
  assert.equal('quotes' in legacy, false)

  // Tampered lists cannot cross the output/reference boundary.
  const mixed = model.normalizeProductImagesDraft({ results: [reference], quotes: [output] })
  assert.equal('results' in mixed, false)
  assert.equal('quotes' in mixed, false)
})

test('syncVisualEvidence replaces with the bound session, never mixes sessions, and clears unauthorized remake evidence', () => {
  const oldOutput = toEvidence(fixtureImage('old', { sessionId: 'session-old' }))
  const newOutput = fixtureImage('new', { sessionId: 'session-new', seq: 31 })
  const newReference = toEvidence(fixtureImage('new-ref', { sessionId: 'session-new', seq: 9 }), 'reference')
  const base = { aiPlan: '方案', results: [oldOutput], quotes: [newReference] }

  // Unbound/restoring keeps the last saved snapshot.
  assert.equal(evidence.syncVisualEvidence(base, {
    sessionId: null, restoring: false, gateRequired: false, gateMet: true, confirmRights: false,
    outputs: [], references: [],
  }), base)
  assert.equal(evidence.syncVisualEvidence(base, {
    sessionId: 'session-new', restoring: true, gateRequired: false, gateMet: true, confirmRights: false,
    outputs: [newOutput], references: [],
  }), base)

  // A bound session replaces the evidence atomically.
  const next = evidence.syncVisualEvidence(base, {
    sessionId: 'session-new', restoring: false, gateRequired: false, gateMet: true, confirmRights: false,
    outputs: [newOutput], references: [],
  })
  assert.equal(next.results.length, 1)
  assert.equal(next.results[0].sessionId, 'session-new')
  assert.equal(next.results[0].attachment.attachmentId, newOutput.attachment.attachmentId)
  assert.deepEqual(next.quotes, [])

  // No change means the same object reference (no render/save loop).
  assert.equal(evidence.syncVisualEvidence(next, {
    sessionId: 'session-new', restoring: false, gateRequired: false, gateMet: true, confirmRights: false,
    outputs: [newOutput], references: [],
  }), next)

  // Poster remake: rights/reference missing clears both lists.
  const cleared = evidence.syncVisualEvidence(base, {
    sessionId: 'session-new', restoring: false, gateRequired: true, gateMet: false, confirmRights: false,
    outputs: [newOutput], references: [],
  })
  assert.deepEqual(cleared.results, [])
  assert.deepEqual(cleared.quotes, [])

  // Poster remake authorized: outputs and references stay in separate lists.
  const authorized = evidence.syncVisualEvidence(base, {
    sessionId: 'session-new', restoring: false, gateRequired: true, gateMet: true, confirmRights: true,
    outputs: [newOutput], references: [fixtureImage('new-ref', { sessionId: 'session-new', seq: 9 })],
  })
  assert.equal(authorized.results.length, 1)
  assert.equal(authorized.quotes.length, 1)
  assert.equal(authorized.results[0].kind, 'output')
  assert.equal(authorized.quotes[0].kind, 'reference')
})

test('history source carries the real session/turn/seq of the latest verified evidence', () => {
  const first = toEvidence(fixtureImage('s1', { seq: 5, turn: 1 }))
  const latest = toEvidence(fixtureImage('s2', { seq: 9, turn: 2, sessionId: 'session-saved' }))
  const source = evidence.visualEvidenceSource({ results: [first, latest], quotes: [] }, 'session-live')
  assert.deepEqual(source, { kind: 'manual', sessionId: 'session-live', turn: 2, seq: 9 })
  const withoutLive = evidence.visualEvidenceSource({ results: [first, latest], quotes: [] }, null)
  assert.equal(withoutLive.sessionId, 'session-saved')
  assert.deepEqual(evidence.visualEvidenceSource({ results: [], quotes: [] }, null), { kind: 'manual' })
})

test('export is text-only, lists verified outputs separately from references, and names missing detail screens', () => {
  const output = toEvidence(fixtureImage('out-export', { width: 750, height: 1600, seq: 12, turn: 2 }))
  const reference = toEvidence(fixtureImage('ref-export', { seq: 4 }), 'reference')
  const base = {
    pageId: 'poster-remake',
    pageLabel: '海报复刻',
    plan: '保留布局，只换瓶身',
    results: [output],
    quotes: [reference],
    generatedAt: 0,
  }
  const poster = evidence.buildVisualDraftExport(base)
  assert.match(poster, /## 已核验图片（1 张）/)
  assert.match(poster, /## 授权参考图（只读依据，不计入成品；1 张）/)
  assert.equal(poster.indexOf('## 已核验图片') < poster.indexOf('## 授权参考图'), true)
  assert.equal(poster.includes('secret-asset'), false)
  assert.match(poster, /本导出只包含当前文字方案/)

  const detail = evidence.buildVisualDraftExport({
    ...base,
    pageId: 'detail-page',
    pageLabel: '电商详情页',
    results: [output],
    screens: [
      { title: '首屏主视觉', role: 'hero' },
      { title: '参数说明', role: 'params' },
      { title: '使用场景', role: 'scene' },
    ],
  })
  assert.match(detail, /计划 3 屏；当前已核验画面 1 张/)
  assert.match(detail, /1\. 首屏主视觉（hero） — 未绑定已核验画面/)
  assert.match(detail, /2\. 参数说明（params） — 未绑定已核验画面/)
  assert.match(detail, /3\. 使用场景（scene） — 未绑定已核验画面/)
  assert.match(detail, /至少缺少 2 屏对应画面/)
  assert.match(detail, /不声称完整|不能确认整页已齐/)
  assert.equal(/整页已完成|完整导出|全部屏已齐/.test(detail), false)

  const noScreens = evidence.buildVisualDraftExport({
    ...base,
    pageId: 'detail-page',
    screens: [],
  })
  assert.match(noScreens, /尚未设置分屏提纲/)
  assert.match(noScreens, /不声称完整/)

  // Detail-screen section is detail-page only.
  assert.equal(poster.includes('## 分屏与缺屏'), false)
})

test('two-pane page config uses the same pageId and shares the legacy draft shape', () => {
  for (const pageId of ['product-images', 'posters', 'poster-remake', 'detail-page']) {
    const config = pageDraft.visualTwoPanePageConfig(pageId)
    assert.equal(config.pageId, pageId)
    const draft = config.createDefault()
    assert.equal(Array.isArray(draft.results), true)
    assert.equal(Array.isArray(draft.quotes), true)
    const output = toEvidence(fixtureImage(pageId))
    const normalized = config.normalize({ ...draft, aiPlan: '手动方案', results: [output] })
    assert.equal(normalized.aiPlan, '手动方案')
    assert.equal(normalized.results.length, 1)
    const meta = config.describe(normalized)
    assert.ok(meta.title.includes('手动方案'))
    assert.ok(meta.summary.includes('已核验图片 1 张'))
    assert.equal(config.normalize({ ...draft, results: [output] }).results.length, 1)
  }
})

test('the shared history preview renders the plan and verified evidence without raw ids', () => {
  const output = toEvidence(fixtureImage('preview-out', { seq: 15, turn: 2 }))
  const reference = toEvidence(fixtureImage('preview-ref', { seq: 4 }), 'reference')
  const sections = historyPreview.buildHistoryPreview('product-images', {
    aiPlan: '手动保存的规划方案',
    results: [output],
    quotes: [reference],
  })
  assert.ok(sections.some((section) => section.kind === 'text' && section.text === '手动保存的规划方案'))
  const results = sections.find((section) => section.id === 'list-results')
  assert.ok(results)
  assert.equal(results.items.length, 1)
  assert.match(results.items[0].text, /已核验图片/)
  assert.match(results.items[0].text, /1024×1024/)
  assert.match(results.items[0].detail ?? '', /回执附件 sha256:/)
  const references = sections.find((section) => section.id === 'list-quotes')
  assert.ok(references)
  assert.match(references.items[0].text, /授权参考图（只读依据）/)
  const rendered = JSON.stringify(sections)
  assert.equal(rendered.includes(output.attachment.attachmentId), false)
  assert.equal(rendered.includes(output.sessionId), false)
})
