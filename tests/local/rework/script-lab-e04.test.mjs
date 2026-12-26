/**
 * E04 script-lab completeness: stable IDs across reorder, honest timing,
 * real execution steps, Markdown download helpers and SSR labels.
 *
 * Pure Node / SSR only: no model, network, real host, storage backend or DOM.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import * as model from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/model.ts'
import * as inputs from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/inputs.ts'
import * as timing from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/timing.ts'
import * as runSteps from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/run-steps.ts'
import * as candidates from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/candidate.ts'
import * as exporters from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/export.ts'
import * as undoSnapshots from '../../../plugins/workbench-brand/src/client/studios/restored/script-lab/undo.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const RESTORED = 'plugins/workbench-brand/src/client/studios/restored'

async function loadUi() {
  const exports = [
    `export * as studio from './${RESTORED}/script-lab.tsx'`,
    `export * as processPanel from './${RESTORED}/script-lab/views/process-panel.tsx'`,
    `export * as pageHeader from './${RESTORED}/script-lab/views/page-header.tsx'`,
  ].join('\n')
  const result = await build({
    stdin: {
      contents: exports,
      resolveDir: repoRoot,
      loader: 'ts',
      sourcefile: 'script-lab-e04-barrel.ts',
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const loaded = await loadUi()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))
const plain = (html) => html.replaceAll('<!-- -->', '')

function findElement(node, predicate) {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, predicate)
      if (found) return found
    }
    return null
  }
  if (!node || typeof node !== 'object') return null
  if (node.props && predicate(node)) return node
  if (node.props) {
    for (const value of Object.values(node.props)) {
      const found = findElement(value, predicate)
      if (found) return found
    }
  }
  return null
}

function listSourceFiles(dir) {
  const out = []
  for (const entry of readdirSync(resolve(repoRoot, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) out.push(...listSourceFiles(`${dir}/${entry.name}`))
    else if (/\.(?:ts|tsx)$/.test(entry.name)) out.push(`${dir}/${entry.name}`)
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Stable IDs and ordering                                             */
/* ------------------------------------------------------------------ */

test('reorder preserves stable segment IDs and rewrite targets follow the moved video/live segment', () => {
  const video = [
    { id: 'v1', name: '开场', purpose: '', spoken: '第一句口播', visual: '', durationSec: 12 },
    { id: 'v2', name: '卖点', purpose: '', spoken: '第二句口播更长的内容', visual: '', durationSec: 8 },
    { id: 'v3', name: '收尾', purpose: '', spoken: '第三句', visual: '' },
  ]
  const moved = model.moveItemById(video, 'v3', -1)
  assert.deepEqual(moved.map((segment) => segment.id), ['v1', 'v3', 'v2'])
  assert.deepEqual(model.moveItemById(video, 'v1', -1).map((segment) => segment.id), ['v1', 'v2', 'v3'])
  assert.deepEqual(model.moveItemById(video, 'v2', 1).map((segment) => segment.id), ['v1', 'v3', 'v2'])
  assert.equal(model.moveItemById(video, 'missing', 1), video, 'unknown id leaves the list unchanged')
  assert.equal(model.moveItemById(video, 'v3', 1).map((segment) => segment.id).join(','), 'v1,v2,v3')

  const normalized = model.normalizeVideoDraft({
    config: { product: '主题' },
    segments: moved,
    editedIds: ['v3'],
  })
  assert.deepEqual(normalized.segments.map((segment) => segment.id), ['v1', 'v3', 'v2'])
  assert.equal(normalized.segments[1].id, 'v3')
  assert.equal(normalized.segments[0].durationSec, 12)
  assert.equal(normalized.segments[1].durationSec, undefined)
  assert.equal(normalized.segments[2].durationSec, 8)
  assert.deepEqual(normalized.editedIds, ['v3'])

  const videoConfig = model.createInitialConfig('video', undefined)
  const target = moved.find((segment) => segment.id === 'v3')
  const rewrite = inputs.buildVideoInput({
    context: {}, config: videoConfig, segments: moved, material: '', purposeAuto: false,
    personaOn: false, productRef: null, personaRef: null, taskMode: 'rewrite', target,
  })
  assert.equal(rewrite.actionId, 'video-script:rewrite')
  assert.equal(rewrite.targetItemId, 'v3')
  assert.equal(rewrite.targetText, '第三句')

  const live = [
    { id: 'l1', name: '暖场', purpose: '', spoken: '欢迎', action: '' },
    { id: 'l2', name: '讲解', purpose: '', spoken: '讲卖点', action: '' },
  ]
  const movedLive = model.moveItemById(live, 'l1', 1)
  assert.deepEqual(movedLive.map((segment) => segment.id), ['l2', 'l1'])
  const liveDraft = model.normalizeLiveDraft({ config: { product: '直播' }, segments: movedLive })
  assert.deepEqual(liveDraft.segments.map((segment) => segment.id), ['l2', 'l1'])
  const liveConfig = model.createInitialConfig('live', undefined)
  const liveRewrite = inputs.buildLiveInput({
    context: {}, config: liveConfig, segments: movedLive, products: [], personaOn: false,
    productRef: null, personaRef: null, taskMode: 'rewrite', target: movedLive[1],
  })
  assert.equal(liveRewrite.actionId, 'live-script:rewrite')
  assert.equal(liveRewrite.targetItemId, 'l1')

  const normalizedAgain = model.normalizeLiveDraft(liveDraft)
  assert.deepEqual(normalizedAgain.segments.map((segment) => segment.id), ['l2', 'l1'])
  assert.deepEqual(normalizedAgain.products, [])
})

test('undo snapshot clones isolate every nested draft object and array', () => {
  const videoDraft = model.normalizeVideoDraft({
    config: { product: '春茶礼盒' },
    segments: [
      { id: 'v1', name: '开场', purpose: '', spoken: '第一句', visual: '画面一', durationSec: 12 },
      { id: 'v2', name: '卖点', purpose: '', spoken: '第二句', visual: '' },
    ],
    editedIds: ['v1'],
    material: '素材',
    breakdown: [{ id: 'b1', name: '拆解', purpose: '结构', spoken: '原文', visual: '' }],
  })
  const videoCopy = undoSnapshots.cloneVideoDraft(videoDraft)
  assert.deepEqual(videoCopy, videoDraft)
  for (const key of ['config', 'segments', 'editedIds', 'breakdown']) {
    assert.notEqual(videoCopy[key], videoDraft[key], `video ${key} must be a fresh reference`)
  }
  assert.notEqual(videoCopy.segments[0], videoDraft.segments[0])
  assert.notEqual(videoCopy.breakdown[0], videoDraft.breakdown[0])
  videoCopy.config.product = '已修改'
  videoCopy.segments[0].spoken = '已修改'
  videoCopy.editedIds.push('v2')
  videoCopy.breakdown[0].name = '已修改'
  assert.equal(videoDraft.config.product, '春茶礼盒')
  assert.equal(videoDraft.segments[0].spoken, '第一句')
  assert.deepEqual(videoDraft.editedIds, ['v1'])
  assert.equal(videoDraft.breakdown[0].name, '拆解')
  assert.equal(videoCopy.segments[0].durationSec, 12, 'optional duration survives the clone')

  const liveDraft = model.normalizeLiveDraft({
    config: { product: '直播主题' },
    segments: [
      { id: 'l1', name: '暖场', purpose: '', spoken: '欢迎', action: '看镜头' },
      { id: 'l2', name: '讲解', purpose: '', spoken: '讲卖点', action: '' },
    ],
    products: [{ id: 'p1', name: '商品', note: '备注' }],
    editedIds: ['l1'],
  })
  const liveCopy = undoSnapshots.cloneLiveDraft(liveDraft)
  assert.deepEqual(liveCopy, liveDraft)
  for (const key of ['config', 'segments', 'products', 'editedIds']) {
    assert.notEqual(liveCopy[key], liveDraft[key], `live ${key} must be a fresh reference`)
  }
  assert.notEqual(liveCopy.segments[0], liveDraft.segments[0])
  assert.notEqual(liveCopy.products[0], liveDraft.products[0])
  liveCopy.config.product = '已修改'
  liveCopy.segments[0].spoken = '已修改'
  liveCopy.products[0].note = '已修改'
  liveCopy.editedIds.length = 0
  assert.equal(liveDraft.config.product, '直播主题')
  assert.equal(liveDraft.segments[0].spoken, '欢迎')
  assert.equal(liveDraft.products[0].note, '备注')
  assert.deepEqual(liveDraft.editedIds, ['l1'])
})

test('rewrite candidates stay bound to the stable target id across reorder and flag real conflicts', () => {
  const base = [
    { id: 'v1', name: '开场', spoken: '第一句口播' },
    { id: 'v2', name: '卖点', spoken: '第二句口播' },
    { id: 'v3', name: '收尾', spoken: '第三句口播' },
  ]
  const reordered = model.moveItemById(base, 'v1', 1)
  assert.equal(candidates.rewriteCandidateStatus(reordered, 'v1', '第一句口播', '改写后的第一句'), 'ready')
  const edited = reordered.map((segment) => segment.id === 'v1' ? { ...segment, spoken: '手改第一句' } : segment)
  assert.equal(candidates.rewriteCandidateStatus(edited, 'v1', '第一句口播', '改写后的第一句'), 'conflict')
  assert.equal(candidates.rewriteCandidateStatus(base.filter((segment) => segment.id !== 'v1'), 'v1', '第一句口播', '改写后的第一句'), 'stale')
  assert.equal(candidates.rewriteCandidateStatus(base, 'v1', '第一句口播', '第一句口播'), 'unchanged')
  assert.equal(
    candidates.replaceCandidateStatus('[]', '[{"id":"v1"}]', '[{"id":"v2"}]'),
    'conflict',
  )
  assert.equal(
    candidates.replaceCandidateStatus('[]', '[]', '[{"id":"v2"}]'),
    'ready',
  )
  assert.equal(
    candidates.replaceCandidateStatus('[]', '[]', '[]'),
    'unchanged',
  )
  assert.equal(candidates.candidateStatusNote('conflict', 'rewrite').includes('不会覆盖'), true)
  assert.equal(candidates.reviewSegmentsText([], '（空）'), '（空）')
  assert.match(candidates.reviewSegmentsText([{ name: '  ', spoken: '' }], '（空）'), /1\. 未命名分段：（未填写口播）/)
  assert.equal(candidates.previewExcerpt('短内容'), '短内容')
  assert.match(
    candidates.previewExcerpt('字'.repeat(candidates.SCRIPT_PREVIEW_LIMIT + 10)),
    /…（预览节选）$/,
  )
})

/* ------------------------------------------------------------------ */
/* Honest timing                                                       */
/* ------------------------------------------------------------------ */

test('duration uses filled seconds, labelled word-count estimates, and 待填写 for missing fields', () => {
  const explicit = timing.summarizeScriptDurations([
    { id: 'a', spoken: '这一段填写了明确时长，字数不应影响结果', durationSec: 12 },
    { id: 'b', spoken: '另一段', durationSec: 8 },
  ])
  assert.equal(explicit.totalSeconds, 20)
  assert.equal(explicit.totalLabel, '合计 20 秒')
  assert.equal(explicit.explicitCount, 2)
  assert.equal(explicit.missingCount, 0)
  assert.equal(explicit.items[0].label, '填写时长 12 秒')
  assert.equal(explicit.items[0].basis, 'explicit')

  const spoken25 = '一二三四五六七八九十一二三四五六七八九十一二三四五'
  assert.equal(timing.spokenCharCount(spoken25), 25)
  assert.equal(timing.spokenCharCount(' 一 二 \n 三 '), 3)
  const estimated = timing.summarizeScriptDurations([{ id: 'c', spoken: spoken25 }])
  assert.equal(estimated.items[0].basis, 'estimated')
  assert.equal(estimated.items[0].estimated, true)
  assert.equal(estimated.totalSeconds, 6)
  assert.equal(estimated.totalLabel, '合计约 6 秒（1 段按 25 字/6 秒估算）')
  assert.equal(estimated.items[0].label, '按 25 字/6 秒估算，约 6 秒')

  const missing = timing.summarizeScriptDurations([
    { id: 'd', spoken: '   ' },
    { id: 'e', spoken: '', durationSec: 0 },
  ])
  assert.equal(missing.totalSeconds, null)
  assert.equal(missing.totalLabel, '待填写')
  assert.equal(missing.missingCount, 2)
  assert.equal(missing.items[0].label, '待填写')
  assert.match(missing.basisNote, /没有可估算的口播正文/)

  const partial = timing.summarizeScriptDurations([
    { id: 'f', spoken: '一句口播', durationSec: 15 },
    { id: 'g', spoken: '' },
  ])
  assert.equal(partial.totalSeconds, null)
  assert.equal(partial.missingCount, 1)
  assert.equal(partial.totalLabel, '已知 15 秒，另有 1 段待填写')
  assert.match(partial.basisNote, /缺失分段的时长不计入合计/)

  const empty = timing.summarizeScriptDurations([])
  assert.equal(empty.totalLabel, '待填写')
  assert.equal(empty.totalSeconds, null)
  assert.equal(empty.basisNote, '尚未添加分段，无法计算时长')

  const list = [
    { id: 'h', spoken: '口播一', durationSec: 5 },
    { id: 'i', spoken: '口播二', durationSec: 7 },
  ]
  assert.equal(
    timing.summarizeScriptDurations(list).totalSeconds,
    timing.summarizeScriptDurations(model.moveItemById(list, 'h', 1)).totalSeconds,
  )
})

/* ------------------------------------------------------------------ */
/* Real run steps only                                                 */
/* ------------------------------------------------------------------ */

test('run snapshot mapping keeps only real observed steps and never invents stages', () => {
  assert.equal(runSteps.readScriptRunSnapshot(null), null)
  assert.equal(runSteps.readScriptRunSnapshot({}), null)
  assert.equal(runSteps.readScriptRunSnapshot({ steps: 'nope' }), null)
  assert.equal(runSteps.readScriptRunSnapshot({ phase: 'idle', steps: [] }).steps.length, 0)

  const snapshot = runSteps.readScriptRunSnapshot({
    phase: 'running',
    message: '真实进度',
    startedAt: 10,
    finishedAt: null,
    steps: [
      { id: 's1', message: '正在检查当前空间的模型连接…', phase: 'running', at: 100, source: 'bridge' },
      { id: 's2', message: '已收到工具结果', phase: 'processing', at: 200, source: 'session/events', seq: 7 },
      { id: 's1', message: '重复应忽略', phase: 'running', at: 300, source: 'bridge' },
      { id: '', message: '缺 id', phase: 'running', at: 400, source: 'bridge' },
      { id: 's3', message: '   ', phase: 'running', at: 500, source: 'bridge' },
      { id: 's4', message: '未知来源步骤', phase: 'completed', at: 'bad', source: 'custom' },
    ],
  })
  assert.deepEqual(snapshot.steps.map((step) => step.id), ['s1', 's2', 's4'])
  assert.equal(snapshot.steps[0].message, '正在检查当前空间的模型连接…')
  assert.equal(snapshot.steps[1].seq, 7)
  assert.equal(snapshot.steps[2].at, null)
  assert.equal(snapshot.phase, 'running')
  assert.equal(snapshot.startedAt, 10)
  assert.equal(snapshot.finishedAt, null)
  assert.equal(runSteps.scriptRunStepSourceLabel('bridge'), '页面执行桥')
  assert.equal(runSteps.scriptRunStepSourceLabel('session/events'), '官方事件')
  assert.equal(runSteps.scriptRunStepSourceLabel('custom'), '未知来源')
  assert.equal(runSteps.scriptRunPhaseLabel('processing'), '等待官方返回')
  assert.equal(runSteps.scriptRunPhaseLabel('weird'), '未知状态')

  const processHtml = plain(render(loaded.processPanel.ProcessPanel, {
    mode: 'video', phase: 'running', originAi: false, runSnapshot: snapshot,
  }))
  assert.equal((processHtml.match(/class="slr-process__step"/g) || []).length, 3)
  assert.match(processHtml, /正在检查当前空间的模型连接…/)
  assert.match(processHtml, /已收到工具结果/)
  assert.match(processHtml, /未知来源步骤/)
  assert.match(processHtml, /页面执行桥/)
  assert.match(processHtml, /官方事件/)
  assert.doesNotMatch(processHtml, /策划员|结构师|硬校验|独立 AI|定稿/)
})

/* ------------------------------------------------------------------ */
/* Export / download helpers                                           */
/* ------------------------------------------------------------------ */

test('download helpers produce honest Markdown and safe mode-specific names', () => {
  assert.equal(exporters.scriptDownloadName('', 'video'), '原创口播稿-口播稿与分镜.md')
  assert.equal(exporters.scriptDownloadName('', 'live'), '直播脚本-直播脚本.md')
  assert.equal(exporters.scriptDownloadName('春茶/礼盒', 'video'), '春茶-礼盒-口播稿与分镜.md')
  assert.equal(exporters.scriptDownloadName(' 护手霜 ', 'live'), '护手霜-直播脚本.md')

  const video = exporters.buildVideoDownloadMarkdown([
    { id: 'v1', name: '开场', purpose: '', spoken: '第一句口播', visual: '桌面特写', durationSec: 12 },
    { id: 'v2', name: '卖点', purpose: '', spoken: '', visual: '' },
  ], '春茶礼盒')
  assert.match(video, /^# 视频脚本｜春茶礼盒/)
  assert.match(video, /> 合计时长：已知 12 秒，另有 1 段待填写/)
  assert.match(video, /本页只导出脚本文本，不包含视频成片/)
  assert.match(video, /1\. 开场\n画面：桌面特写\n第一句口播/)

  const live = exporters.buildLiveDownloadMarkdown([
    { id: 'l1', name: '开场', purpose: '', spoken: '欢迎', action: '看镜头' },
  ], '护手霜')
  assert.match(live, /^# 直播脚本｜护手霜/)
  assert.match(live, /> 合计时长：/)
  assert.match(live, /不会自动开播/)
  assert.match(live, /第 1 章 开场\n互动与动作：看镜头\n欢迎/)

  assert.equal(exporters.buildVideoDownloadMarkdown([], 'x'), '')
  assert.equal(exporters.buildLiveDownloadMarkdown([], 'x'), '')
  assert.equal(exporters.downloadTextFile('a.md', '# a'), false, 'no DOM => honest false, no throw')
})

/* ------------------------------------------------------------------ */
/* SSR page labels and wiring                                          */
/* ------------------------------------------------------------------ */

test('SSR pages show duration totals, move controls, live download and real process steps', () => {
  const videoHtml = plain(render(loaded.studio.RestoredVideoScriptStudio, {
    context: { spaceId: 'e04' },
    initialSegments: [
      { id: 'v1', name: '第一镜', purpose: '开场', spoken: '第一句口播', visual: '画面一', durationSec: 12 },
      { id: 'v2', name: '第二镜', purpose: '', spoken: '', visual: '' },
    ],
    runSnapshot: {
      phase: 'running',
      message: '',
      startedAt: 1,
      finishedAt: null,
      steps: [
        { id: 'step-1', message: '正在创建官方会话…', phase: 'running', at: 1700000000000, source: 'bridge', seq: null },
      ],
    },
  }))
  assert.match(videoHtml, /data-studio-page="video-script"/)
  assert.match(
    videoHtml,
    /<button[^>]*disabled=""[^>]*data-script-undo=""[^>]*title="暂无可撤销的操作"[^>]*aria-label="撤销（暂无可撤销的操作）"/,
  )
  assert.match(videoHtml, /<span class="wb-btn__label">撤销<\/span>/)
  assert.match(videoHtml, /已知 12 秒，另有 1 段待填写/)
  assert.match(videoHtml, /填写时长 12 秒/)
  assert.match(videoHtml, /第 2 段时长（秒，留空按字数估算）/)
  assert.match(videoHtml, /aria-label="上移第 2 段"/)
  assert.match(videoHtml, /aria-label="下移第 1 段"/)
  assert.match(videoHtml, /本页只输出脚本文本，不生成视频成片/)
  assert.match(videoHtml, /正在创建官方会话…/)
  assert.match(videoHtml, /只展示官方执行桥回传的步骤，不伪造进度/)
  assert.equal((videoHtml.match(/class="slr-process__step"/g) || []).length, 1)
  assert.equal(videoHtml.includes('data-studio-candidate-review'), false)

  // A duck-typed observable adapter supplies real steps even without a host prop.
  const observableVideo = plain(render(loaded.studio.RestoredVideoScriptStudio, {
    context: {
      spaceId: 'e04',
      execution: {
        id: 'fake-observable',
        status: () => ({ state: 'ready' }),
        submit: async () => ({ status: 'failed' }),
        getSnapshot: () => ({
          phase: 'completed',
          message: '',
          startedAt: 1,
          finishedAt: 2,
          steps: [
            { id: 'obs-1', message: '已收到回复，正在核对', phase: 'running', at: 1700000002000, source: 'session/events', seq: 9 },
          ],
        }),
      },
    },
    initialSegments: [{ id: 'v1', name: '手写', purpose: '', spoken: '手写口播', visual: '' }],
  }))
  assert.match(observableVideo, /slr-process__badge">已完成</)
  assert.match(observableVideo, /已收到回复，正在核对/)
  assert.equal((observableVideo.match(/class="slr-process__step"/g) || []).length, 1)

  const manualVideo = plain(render(loaded.studio.RestoredVideoScriptStudio, {
    context: { spaceId: 'e04' },
    initialSegments: [{ id: 'v1', name: '手写', purpose: '', spoken: '手写口播', visual: '' }],
  }))
  assert.match(manualVideo, /还没有运行步骤；手动编辑不会产生执行步骤。/)
  assert.equal((manualVideo.match(/class="slr-process__step"/g) || []).length, 0)

  const liveHtml = plain(render(loaded.studio.RestoredLiveScriptStudio, {
    context: { spaceId: 'e04' },
    initialSegments: [
      { id: 'l1', name: '暖场', purpose: '聚人', spoken: '欢迎来到直播间', action: '看镜头', durationSec: 30 },
      { id: 'l2', name: '讲解', purpose: '', spoken: '', action: '' },
    ],
    initialProducts: [{ id: 'p1', name: '护手霜', note: '两支装' }],
  }))
  assert.match(liveHtml, /data-studio-page="live-script"/)
  assert.match(
    liveHtml,
    /<button[^>]*disabled=""[^>]*data-script-undo=""[^>]*title="暂无可撤销的操作"[^>]*aria-label="撤销（暂无可撤销的操作）"/,
  )
  assert.match(liveHtml, /<span class="wb-btn__label">撤销<\/span>/)
  assert.match(liveHtml, /已知 30 秒，另有 1 段待填写/)
  assert.match(liveHtml, /填写时长 30 秒/)
  assert.match(liveHtml, /下载/)
  assert.match(liveHtml, /aria-label="下移第 1 章"/)
  assert.match(liveHtml, /第 1 章时长（秒，留空按字数估算）/)
  assert.match(liveHtml, /不生成无依据的价格或库存，也不会自动开播/)
  assert.match(liveHtml, /护手霜/)
  assert.match(liveHtml, /两支装/)
  assert.equal(liveHtml.includes('¥'), false, 'no price is invented for user-written products')
})

test('undo control is hidden without a handler and exposes honest disabled/enabled labels', () => {
  const base = {
    titleId: 'title',
    mode: 'video',
    view: 'work',
    onViewChange: () => {},
    personaOn: false,
    onTogglePersona: () => {},
  }
  const isUndoButton = (element) => element.props['data-script-undo'] !== undefined
  assert.equal(findElement(loaded.pageHeader.ScriptPageHeader(base), isUndoButton), null)

  const disabledProps = {
    ...base,
    undoAvailable: false,
    undoLabel: '编辑分镜',
    onUndo: () => {},
  }
  const disabledButton = findElement(loaded.pageHeader.ScriptPageHeader(disabledProps), isUndoButton)
  assert.ok(disabledButton, 'undo button must render when a handler is supplied')
  assert.equal(disabledButton.props.disabled, true)
  assert.equal(disabledButton.props['data-script-undo'], '')
  assert.equal(disabledButton.props.title, '暂无可撤销的操作')
  assert.equal(disabledButton.props['aria-label'], '撤销（暂无可撤销的操作）')
  assert.match(
    plain(render(loaded.pageHeader.ScriptPageHeader, disabledProps)),
    /<button[^>]*disabled=""[^>]*data-script-undo=""[^>]*title="暂无可撤销的操作"[^>]*aria-label="撤销（暂无可撤销的操作）"/,
  )

  let clicks = 0
  const enabledProps = {
    ...base,
    undoAvailable: true,
    undoLabel: '编辑分镜',
    onUndo: () => {
      clicks += 1
    },
  }
  const enabledButton = findElement(loaded.pageHeader.ScriptPageHeader(enabledProps), isUndoButton)
  assert.equal(enabledButton.props.disabled, false)
  assert.equal(enabledButton.props.title, '撤销：编辑分镜')
  assert.equal(enabledButton.props['aria-label'], '撤销：编辑分镜')
  enabledButton.props.onClick()
  assert.equal(clicks, 1)
  const enabledHtml = plain(render(loaded.pageHeader.ScriptPageHeader, enabledProps))
  const enabledTag = enabledHtml.match(/<button[^>]*data-script-undo=""[^>]*>/)?.[0] ?? ''
  assert.ok(enabledTag)
  assert.equal(enabledTag.includes('disabled'), false)
  assert.match(enabledHtml, /<span class="wb-btn__label">撤销<\/span>/)
  const fallbackButton = findElement(
    loaded.pageHeader.ScriptPageHeader({ ...enabledProps, undoLabel: '' }),
    isUndoButton,
  )
  assert.equal(fallbackButton.props.title, '撤销：上一步')
})

test('both script pages remember candidate apply and every listed manual mutation for undo', () => {
  const source = readFileSync(resolve(repoRoot, `${RESTORED}/script-lab.tsx`), 'utf8')
  assert.match(
    source,
    /import \{ useLiveScriptUndo, useVideoScriptUndo \} from '\.\/script-lab\/hooks\/use-script-undo\.ts'/,
  )
  assert.equal(
    (source.match(/blocked: running \|\| reviewing \|\| runState === 'pending' \|\| view === 'history'/g) || []).length,
    2,
  )
  const liveStart = source.indexOf('\nexport function RestoredLiveScriptStudio')
  assert.ok(liveStart > 0)
  const videoSource = source.slice(0, liveStart)
  const liveSource = source.slice(liveStart)
  assert.match(videoSource, /useVideoScriptUndo\(snapshot, applyNormalized/)
  assert.match(liveSource, /useLiveScriptUndo\(snapshot, applyNormalized/)
  assert.equal(videoSource.includes('{...undo.header}'), true)
  assert.equal(liveSource.includes('{...undo.header}'), true)
  assert.equal(videoSource.includes("undo.remember('采用 AI 候选')"), true)
  assert.equal(liveSource.includes("undo.remember('采用 AI 候选')"), true)

  const functionBlock = (text, name) => {
    const start = text.indexOf(`  function ${name}(`)
    assert.ok(start >= 0, `missing ${name}`)
    const end = text.indexOf('\n  }\n', start)
    assert.ok(end > start, `unterminated ${name}`)
    return text.slice(start, end)
  }
  const videoMutations = [
    ['updateSegment', "undo.remember('编辑分镜')"],
    ['moveSegment', "undo.remember(direction === -1 ? '上移分镜' : '下移分镜')"],
    ['addSegment', "undo.remember('新增分镜')"],
    ['removeSegment', "undo.remember('删除分镜')"],
  ]
  const liveMutations = [
    ['updateSegment', "undo.remember('编辑环节')"],
    ['moveSegment', "undo.remember(direction === -1 ? '上移环节' : '下移环节')"],
    ['addSegment', "undo.remember('新增环节')"],
    ['removeSegment', "undo.remember('删除环节')"],
    ['addProduct', "undo.remember('新增商品')"],
    ['updateProduct', "undo.remember('编辑商品')"],
    ['removeProduct', "undo.remember('删除商品')"],
    ['moveProduct', "undo.remember(direction === -1 ? '上移商品' : '下移商品')"],
  ]
  for (const [name, needle] of videoMutations) {
    assert.ok(functionBlock(videoSource, name).includes(needle), `video ${name} must remember before mutating`)
  }
  for (const [name, needle] of liveMutations) {
    assert.ok(functionBlock(liveSource, name).includes(needle), `live ${name} must remember before mutating`)
  }
})

test('script-lab source has no fixed stage list and no window.confirm history dialogs', () => {
  const files = [
    `${RESTORED}/script-lab.tsx`,
    ...listSourceFiles(`${RESTORED}/script-lab`),
  ]
  for (const file of files) {
    const source = readFileSync(resolve(repoRoot, file), 'utf8')
    assert.equal(source.includes('window.confirm'), false, `${file} must use the shared Dialog`)
    assert.equal(source.includes('PROCESS_STAGES'), false, `${file} must not render a fixed stage list`)
  }
})
