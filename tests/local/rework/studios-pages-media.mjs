/**
 * Media studio pages tests (rework task 12, migrated for E1 legacy consolidation).
 *
 * The legacy pages/media.tsx renderer was removed. Pure contracts stay on the
 * shared pages/media-model.ts module; page coverage now targets the active
 * restored voice / digital-human / extension pages through StudioHost.
 * Offline only: synthetic context references, no DSH host, no model or audio
 * service, no network, no upload/download and no browser storage.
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

const STUDIOS_DIR = 'plugins/workbench-brand/src/client/studios'
const PAGES_DIR = `${STUDIOS_DIR}/pages`
const RESTORED_DIR = `${STUDIOS_DIR}/restored`

const mediaModel = await import('../../../plugins/workbench-brand/src/client/studios/pages/media-model.ts')
const pagesModule = await import('../../../plugins/workbench-brand/src/client/studios/pages.ts')

async function loadHostBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${STUDIOS_DIR}/index.ts`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    metafile: true,
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const studioUi = await loadHostBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.exports.StudioHost, props))

const ctx = (extra = {}) => ({
  spaceId: 'sp-media-test',
  projectId: 'proj-a',
  projectName: '春茶项目',
  ...extra,
})

function assertNoFakeMediaElements(html, label) {
  for (const pattern of [
    /<audio\b/i,
    /<video\b/i,
    /<canvas\b/i,
    /<img\b/i,
    /<progress\b/i,
    /role="progressbar"/i,
    /type="file"/i,
    /download=/i,
  ]) {
    assert.equal(pattern.test(html), false, `${label}: forbidden element ${pattern}`)
  }
}

/* ================================================================== */
/* Static boundaries                                                   */
/* ================================================================== */

test('media pages keep shared models while the restored entries replace the legacy renderer', () => {
  assert.equal(pagesModule.findStudioPage('voice').label, '配音工坊')
  assert.equal(pagesModule.findStudioPage('digital-human').label, '数字人')
  assert.equal(pagesModule.findStudioPage('extension').label, '采集与素材')
  assert.equal(pagesModule.findStudioPage('voice').group, 'media')
  assert.equal(pagesModule.findStudioPage('digital-human').group, 'media')
  assert.equal(pagesModule.findStudioPage('extension').group, 'materials')

  for (const name of [
    'normalizeVerifiedOptions',
    'mediaScopeKey',
    'readMediaDraftRaw',
    'writeMediaDraftRaw',
    'clearMediaDraftMemory',
    'hydrateVoiceDraft',
    'validateVoiceScript',
    'hydrateAvatarDraft',
    'validateAvatarDraft',
    'moveAvatarSegment',
    'normalizeMaterialRefs',
    'filterMaterialEntries',
    'toggleMaterialSelection',
    'resolveSelectedMaterials',
  ]) {
    assert.equal(typeof mediaModel[name], 'function', `shared media model keeps ${name}`)
  }

  for (const [file, component] of [
    ['voice.tsx', 'RestoredVoiceStudio'],
    ['digital-human.tsx', 'RestoredDigitalHumanStudio'],
    ['extension.tsx', 'RestoredExtensionStudio'],
  ]) {
    const source = read(`${RESTORED_DIR}/${file}`)
    assert.ok(source.includes(`export function ${component}(`), `${file} exports ${component}`)
    assert.ok(source.includes("from './shared/restored.tsx'"), `${file} reuses the shared restored shell`)
    assert.ok(studioUi.inputs.some((input) => input.endsWith(`/studios/restored/${file}`)), `${file} is bundled`)
  }
  for (const removed of ['media.tsx', 'media-style.ts']) {
    assert.equal(
      studioUi.inputs.some((input) => input.endsWith(`/studios/pages/${removed}`)),
      false,
      `removed legacy media file ${removed} must not be bundled`,
    )
  }

  const source = [
    read(`${PAGES_DIR}/media-model.ts`),
    read(`${RESTORED_DIR}/voice.tsx`),
    read(`${RESTORED_DIR}/digital-human.tsx`),
    read(`${RESTORED_DIR}/extension.tsx`),
  ].join('\n')
  for (const pattern of [
    /\bfetch\s*\(/,
    /XMLHttpRequest/,
    /WebSocket/,
    /EventSource/,
    /localStorage\./,
    /sessionStorage\./,
    /indexedDB\./,
    /navigator\./,
    /clipboard/,
    /MediaRecorder/,
    /getUserMedia/,
    /new\s+Audio\b/,
    /createObjectURL/,
    /dangerouslySetInnerHTML/,
    /<audio\b/,
    /<video\b/,
    /<canvas\b/,
    /<img\b/,
    /<progress\b/,
    /type=["']file["']/,
    /download=/,
  ]) {
    assert.equal(pattern.test(source), false, `forbidden API/element in media source: ${pattern}`)
  }
})

/* ================================================================== */
/* Pure model                                                          */
/* ================================================================== */

test('voice model: limits, validation, hydration and option normalization', () => {
  assert.deepEqual(
    mediaModel.normalizeVerifiedOptions([
      { id: ' v1 ', label: ' 声音一 ', source: '宿主授权', hint: ' 仅测试 ' },
      { id: 'v1', label: '重复 id' },
      { id: '', label: '缺 id' },
      { id: 'v2', label: '   ' },
      null,
    ]),
    [{ id: 'v1', label: '声音一', source: '宿主授权', hint: '仅测试' }],
  )
  assert.deepEqual(mediaModel.normalizeVerifiedOptions(undefined), [])

  assert.equal(mediaModel.validateVoiceScript('   '), '请先在稿纸上写下要配音的稿件。')
  assert.equal(mediaModel.validateVoiceScript('好'.repeat(5000)), null)
  const over = mediaModel.validateVoiceScript('好'.repeat(5001))
  assert.match(over, /5001/)
  assert.match(over, /5000/)
  assert.match(over, /保留/)
  assert.deepEqual(mediaModel.voiceScriptStats('第一段\n\n第二段'), {
    chars: 8,
    trimmedChars: 8,
    paragraphs: 2,
  })
  assert.deepEqual(mediaModel.voiceScriptStats('  \n '), { chars: 4, trimmedChars: 0, paragraphs: 0 })

  assert.deepEqual(mediaModel.hydrateVoiceDraft('broken', []), {
    script: '',
    voiceId: '',
    voiceNote: '',
    rate: '1',
    split: 'paragraph',
    remark: '',
  })
  const hydrated = mediaModel.hydrateVoiceDraft(
    {
      script: '字'.repeat(9000),
      voiceId: 'unknown',
      voiceNote: '注'.repeat(400),
      rate: '9',
      split: 'weird',
      remark: '备'.repeat(400),
    },
    [{ id: 'v1', label: '声音一' }],
  )
  assert.equal(hydrated.script.length, mediaModel.VOICE_SCRIPT_HARD_LIMIT)
  assert.equal(hydrated.voiceId, '')
  assert.equal(hydrated.voiceNote.length, mediaModel.VOICE_NOTE_MAX_LENGTH)
  assert.equal(hydrated.rate, '1')
  assert.equal(hydrated.split, 'paragraph')
  assert.equal(hydrated.remark.length, mediaModel.VOICE_REMARK_MAX_LENGTH)

  const kept = mediaModel.hydrateVoiceDraft(
    { script: '稿', voiceId: 'v1', rate: '1.25', split: 'whole' },
    [{ id: 'v1', label: '声音一' }],
  )
  assert.equal(kept.script, '稿')
  assert.equal(kept.voiceId, 'v1')
  assert.equal(kept.rate, '1.25')
  assert.equal(kept.split, 'whole')
})

test('digital human model: segment validation, reorder, limits and hydration', () => {
  const initial = mediaModel.createInitialAvatarDraft()
  assert.equal(initial.segments.length, 1)
  assert.equal(initial.avatarId, '')
  assert.equal(initial.ratio, 'portrait')

  assert.equal(mediaModel.validateAvatarDraft({ ...initial, segments: [] })[0].kind, 'empty-list')
  assert.equal(
    mediaModel.validateAvatarDraft({ ...initial, segments: [{ id: 's1', text: '   ' }] })[0].kind,
    'empty-segment',
  )
  assert.equal(
    mediaModel.validateAvatarDraft({
      ...initial,
      segments: [{ id: 's1', text: '字'.repeat(1001) }],
    })[0].kind,
    'overlong',
  )
  const tooMuch = mediaModel.validateAvatarDraft({
    ...initial,
    segments: Array.from({ length: 9 }, (_, index) => ({
      id: `s${index}`,
      text: '字'.repeat(1000),
    })),
  })
  assert.ok(tooMuch.some((issue) => issue.kind === 'total'))
  assert.deepEqual(
    mediaModel.validateAvatarDraft({ ...initial, segments: [{ id: 's1', text: '口播稿' }] }),
    [],
  )

  const segments = [
    { id: 'a', text: 'A' },
    { id: 'b', text: 'B' },
    { id: 'c', text: 'C' },
  ]
  assert.deepEqual(
    mediaModel.moveAvatarSegment(segments, 2, -1).map((segment) => segment.id),
    ['a', 'c', 'b'],
  )
  assert.deepEqual(
    mediaModel.moveAvatarSegment(segments, 0, 1).map((segment) => segment.id),
    ['b', 'a', 'c'],
  )
  assert.deepEqual(
    mediaModel.moveAvatarSegment(segments, 0, -1).map((segment) => segment.id),
    ['a', 'b', 'c'],
  )
  assert.deepEqual(
    mediaModel.moveAvatarSegment(segments, 2, 1).map((segment) => segment.id),
    ['a', 'b', 'c'],
  )
  // Original array is never mutated.
  assert.deepEqual(segments.map((segment) => segment.id), ['a', 'b', 'c'])

  const first = mediaModel.createAvatarSegment()
  const second = mediaModel.createAvatarSegment()
  assert.notEqual(first.id, second.id)
  assert.equal(first.text, '')

  const rawSegments = [
    { id: 'dup', text: '一' },
    { id: 'dup', text: '二' },
    { id: '', text: '三' },
    null,
    ...Array.from({ length: 20 }, (_, index) => ({ id: `x${index}`, text: `段${index}` })),
  ]
  const hydrated = mediaModel.hydrateAvatarDraft(
    { avatarId: 'a1', avatarNote: '注'.repeat(400), segments: rawSegments, ratio: 'landscape', remark: '备' },
    [{ id: 'a1', label: '形象一' }],
  )
  assert.equal(hydrated.avatarId, 'a1')
  assert.ok(hydrated.segments.length <= mediaModel.AVATAR_SEGMENTS_MAX)
  assert.equal(new Set(hydrated.segments.map((segment) => segment.id)).size, hydrated.segments.length)
  assert.equal(hydrated.avatarNote.length, mediaModel.AVATAR_NOTE_MAX_LENGTH)
  assert.equal(hydrated.ratio, 'landscape')
  assert.equal(hydrated.remark, '备')

  const emptyStored = mediaModel.hydrateAvatarDraft({ segments: [] }, [])
  assert.deepEqual(emptyStored.segments, [])
  assert.equal(mediaModel.hydrateAvatarDraft(null, []).segments.length, 1)
  const unknownAvatar = mediaModel.hydrateAvatarDraft({ avatarId: 'gone', ratio: 'bad' }, [{ id: 'a1', label: '形象一' }])
  assert.equal(unknownAvatar.avatarId, '')
  assert.equal(unknownAvatar.ratio, 'portrait')
})

test('materials model: normalize, duplicates, dedupe keys, filtering and explicit selection', () => {
  const rawRefs = [
    { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
    { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
    { id: 'k2', label: '春季新品', version: 'v2' },
    { id: 'k1', label: '春季新品', version: 'v2' },
    { id: '', label: '坏数据' },
    { id: 'k3', label: '未标版本' },
    null,
  ]
  const normalized = mediaModel.normalizeMaterialRefs(rawRefs)
  assert.equal(normalized.entries.length, 4)
  assert.equal(normalized.invalidCount, 2)
  assert.equal(normalized.duplicateCount, 1)
  assert.deepEqual(
    normalized.entries.map((entry) => mediaModel.materialRefKey(entry)),
    ['k1::v1', 'k2::v2', 'k1::v2', 'k3::'],
  )
  assert.equal(normalized.entries[0].hint, '产品介绍')
  assert.equal(normalized.entries[3].version, undefined)

  assert.equal(mediaModel.materialRefKey({ id: ' k1 ', version: ' v1 ' }), 'k1::v1')
  assert.equal(mediaModel.materialRefKey({ id: 'k1' }), 'k1::')

  const entries = normalized.entries
  assert.deepEqual(
    mediaModel.filterMaterialEntries(entries, '产品介绍').map((entry) => mediaModel.materialRefKey(entry)),
    ['k1::v1'],
  )
  assert.deepEqual(
    mediaModel.filterMaterialEntries(entries, 'K2').map((entry) => mediaModel.materialRefKey(entry)),
    ['k2::v2'],
  )
  assert.deepEqual(
    mediaModel.filterMaterialEntries(entries, 'V2').map((entry) => mediaModel.materialRefKey(entry)),
    ['k2::v2', 'k1::v2'],
  )
  const all = mediaModel.filterMaterialEntries(entries, '')
  assert.deepEqual(all, entries)
  assert.notEqual(all, entries)

  assert.deepEqual(mediaModel.toggleMaterialSelection([], 'k1::v1'), ['k1::v1'])
  assert.deepEqual(mediaModel.toggleMaterialSelection(['k1::v1'], 'k1::v1'), [])

  const pruned = mediaModel.pruneMaterialSelection(
    ['k1::v1', 'gone::', 'k1::v1', 'k3::'],
    entries,
  )
  assert.deepEqual(pruned.selected, ['k1::v1', 'k3::'])
  assert.equal(pruned.removed, 1)
  assert.equal(mediaModel.pruneMaterialSelection(['x::', 'y::'], entries).removed, 2)

  // Only explicit selections are returned, in host order, without adding others.
  assert.deepEqual(
    mediaModel.resolveSelectedMaterials(entries, ['k3::', 'k1::v1']).map((entry) =>
      mediaModel.materialRefKey(entry),
    ),
    ['k1::v1', 'k3::'],
  )
  assert.deepEqual(mediaModel.resolveSelectedMaterials(entries, []), [])

  assert.equal(mediaModel.sameSelectionKeys(['a', 'b'], ['b', 'a']), true)
  assert.equal(mediaModel.sameSelectionKeys(['a', 'b'], ['a']), false)
  assert.equal(mediaModel.sameSelectionKeys(['a', 'a'], ['a', 'b']), false)

  const hydrated = mediaModel.hydrateMaterialsDraft(
    {
      query: 'q'.repeat(200),
      selectedKeys: ['k1::v1', 'k1::v1', 'gone::', 42],
      confirmedKeys: ['k3::', 'gone::'],
      onlySelected: true,
    },
    entries,
  )
  assert.equal(hydrated.query.length, 100)
  assert.deepEqual(hydrated.selectedKeys, ['k1::v1'])
  assert.deepEqual(hydrated.confirmedKeys, ['k3::'])
  assert.equal(hydrated.onlySelected, true)
  assert.deepEqual(mediaModel.hydrateMaterialsDraft('nope', entries), {
    query: '',
    selectedKeys: [],
    confirmedKeys: [],
    onlySelected: false,
  })
})

test('in-memory media drafts are scope-isolated and cleared explicitly', () => {
  mediaModel.clearMediaDraftMemory()
  const ctxA = { spaceId: 'sp-a', projectId: 'proj-1' }
  const ctxB = { spaceId: 'sp-a', projectId: 'proj-2' }
  const ctxC = { spaceId: 'sp-b', projectId: 'proj-1' }
  const keyA = mediaModel.mediaScopeKey('voice', ctxA)
  const keyB = mediaModel.mediaScopeKey('voice', ctxB)
  const keyC = mediaModel.mediaScopeKey('voice', ctxC)
  const keyPage = mediaModel.mediaScopeKey('digital-human', ctxA)
  assert.notEqual(keyA, keyB)
  assert.notEqual(keyA, keyC)
  assert.notEqual(keyA, keyPage)
  assert.equal(mediaModel.mediaScopeKey('extension', {}), mediaModel.mediaScopeKey('extension', undefined))

  mediaModel.writeMediaDraftRaw(keyA, { script: 'A' })
  mediaModel.writeMediaDraftRaw(keyB, { script: 'B' })
  assert.deepEqual(mediaModel.readMediaDraftRaw(keyA), { script: 'A' })
  assert.deepEqual(mediaModel.readMediaDraftRaw(keyB), { script: 'B' })
  assert.equal(mediaModel.readMediaDraftRaw(keyPage), null)
  mediaModel.clearMediaDraftMemory()
  assert.equal(mediaModel.readMediaDraftRaw(keyA), null)
  assert.equal(mediaModel.readMediaDraftRaw(keyB), null)
})


/* ================================================================== */
/* Restored page SSR                                                   */
/* ================================================================== */

test('restored voice and digital-human SSR through StudioHost stay honest and media-free', () => {
  const context = ctx({
    materials: [
      { id: 'm1', label: '春茶产品资料', version: 'v3' },
      { id: 'm2', label: '冷泡测试记录' },
    ],
  })
  const voice = renderHost({ pageId: 'voice', context })
  assert.ok(voice.includes('data-no996-restored=""'))
  assert.ok(voice.includes('data-studio-page="voice"'))
  assert.ok(voice.includes('配音工坊'))
  assert.ok(voice.includes('data-no-audio="true"'))
  assert.ok(voice.includes('data-voice-primary=""'))
  assert.ok(voice.includes('data-voice-run-state="idle"'))
  assert.ok(voice.includes('data-voice-handoff=""'))
  assert.ok(voice.includes('未连接音频合成'))
  assert.ok(voice.includes('暂无可用参考音色'))
  assert.ok(voice.includes('素材：春茶产品资料、冷泡测试记录'))
  assert.ok(voice.includes('未连接音色目录'))
  assert.equal(voice.includes('data-studio-placeholder='), false)
  assert.equal(voice.includes('data-studio-missing=""'), false)
  assertNoFakeMediaElements(voice, 'restored voice SSR')
  assert.doesNotMatch(voice, /已生成成功|生成成功|试听成功|发布成功|已发布/)

  const human = renderHost({ pageId: 'digital-human', context })
  assert.ok(human.includes('data-no996-restored=""'))
  assert.ok(human.includes('data-studio-page="digital-human"'))
  assert.ok(human.includes('数字人'))
  assert.ok(human.includes('data-preview="source"'))
  assert.ok(human.includes('data-authorized="false"'))
  assert.ok(human.includes('data-source-ready="false"'))
  assert.ok(human.includes('data-rdh-primary=""'))
  assert.ok(human.includes('data-rdh-handoff=""'))
  assert.ok(human.includes('数字人预览占位'))
  assert.ok(human.includes('未连接素材上传与数字人渲染服务'))
  assert.ok(human.includes('参考音色：未指定'))
  assert.equal(human.includes('data-studio-placeholder='), false)
  assert.equal(human.includes('data-studio-missing=""'), false)
  assertNoFakeMediaElements(human, 'restored digital-human SSR')
  assert.doesNotMatch(human, /已生成成功|生成成功|合成成功|发布成功|已发布/)
})

test('restored extension SSR through StudioHost keeps install/tutorial state local-only', () => {
  const context = ctx({
    materials: [
      { id: 'm1', label: '春茶产品资料', version: 'v3' },
      { id: 'm2', label: '冷泡测试记录' },
    ],
  })
  const html = renderHost({ pageId: 'extension', context })
  assert.ok(html.includes('data-no996-restored=""'))
  assert.ok(html.includes('data-studio-page="extension"'))
  assert.ok(html.includes('采集与素材'))
  assert.ok(html.includes('data-rext-tab="install"'))
  assert.ok(html.includes('data-rext-tab="capture"'))
  assert.ok(html.includes('data-rext-tab="materials"'))
  assert.ok(html.includes('data-rext-panel="install"'))
  assert.ok(html.includes('data-rext-tutorial-step="open"'))
  assert.ok(html.includes('data-rext-tutorial-step="devmode"'))
  assert.ok(html.includes('data-rext-tutorial-step="drag"'))
  assert.ok(html.includes('data-rext-tutorial-step="sync"'))
  assert.ok(html.includes('未检测插件状态'))
  assert.ok(html.includes('素材引用'))
  assert.ok(html.includes('2 条'))
  assert.ok(html.includes('仅来自当前空间宿主上下文'))
  assert.ok(html.includes('本页不提供任何下载链接或安装包'))
  assert.equal(html.includes('data-studio-placeholder='), false)
  assert.equal(html.includes('data-studio-missing=""'), false)
  assertNoFakeMediaElements(html, 'restored extension SSR')
  const withoutSvgNs = html.replaceAll('http://www.w3.org/2000/svg', '')
  assert.equal(/https?:\/\//.test(withoutSvgNs), false, 'restored extension SSR must not embed remote URLs')
  assert.doesNotMatch(html, /已生成成功|生成成功|下载成功|安装成功|发布成功|已发布/)
})

test('restored media pages stay restored with a ready AI adapter and never auto-send', () => {
  const calls = []
  const context = ctx({
    execution: {
      id: 'ssr-ready-media',
      status: () => ({ state: 'ready' }),
      submit: async () => ({ status: 'accepted' }),
    },
  })
  const actions = {
    bringToConversation: (handoff) => {
      calls.push(handoff)
      return true
    },
    notify: () => {},
  }
  for (const [pageId, label] of [
    ['voice', '配音工坊'],
    ['digital-human', '数字人'],
    ['extension', '采集与素材'],
  ]) {
    const html = renderHost({ pageId, context, actions })
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} stays restored`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} page marker`)
    assert.ok(html.includes(label), `${pageId} label`)
    assert.equal(html.includes('data-studio-placeholder='), false, `${pageId} is not a placeholder`)
  }
  // No audio/avatar capabilities were provided, so honest pending states remain.
  const voice = renderHost({ pageId: 'voice', context, actions })
  assert.ok(voice.includes('data-no-audio="true"'))
  assert.ok(voice.includes('未连接音频合成'))
  assert.equal(calls.length, 0, 'SSR must never trigger bringToConversation')
})
