/**
 * Rework 15.15 / 15.16 / 15.17 (task 12): media studio pages.
 *
 * Offline only: synthetic options/references, no DSH host, no model or audio
 * service, no network beyond 127.0.0.1 loopback, no upload/download, no browser
 * storage. Pure model + SSR tests always run; interaction tests use local
 * headless Chrome via playwright-core and skip when Chrome is unavailable.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const STUDIOS_DIR = 'plugins/workbench-brand/src/client/studios'
const MEDIA_DIR = `${STUDIOS_DIR}/pages`

const mediaModel = await import('../../../plugins/workbench-brand/src/client/studios/pages/media-model.ts')
const pagesModule = await import('../../../plugins/workbench-brand/src/client/studios/pages.ts')

/** Bundle the TSX module with the pure model sharing one instance. */
async function loadMediaBundle() {
  const result = await build({
    stdin: {
      contents: [
        `export * from './${MEDIA_DIR}/media.tsx'`,
        `export * from './${MEDIA_DIR}/media-model.ts'`,
      ].join('\n'),
      resolveDir: repoRoot,
      loader: 'ts',
      sourcefile: 'media-test-entry.ts',
    },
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
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const bundle = await loadMediaBundle()
const media = bundle.exports
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const render = (name, props) => renderToStaticMarkup(React.createElement(media[name], props))

const ctx = (extra = {}) => ({
  spaceId: 'sp-media-test',
  projectId: 'proj-a',
  projectName: '春茶项目',
  ...extra,
})

function buttonsOf(html) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((match) => ({
    attrs: match[1],
    text: match[2].replace(/<[^>]+>/g, '').trim(),
  }))
}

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
  for (const button of buttonsOf(html)) {
    if (/试听|播放|下载|上传|渲染|预览|合成/.test(button.text)) {
      assert.ok(
        /\bdisabled\b/.test(button.attrs),
        `${label}: media-like action must be disabled: ${button.text}`,
      )
      assert.ok(
        /未连接/.test(button.text),
        `${label}: disabled media-like action must say 未连接: ${button.text}`,
      )
    }
  }
}

/* ================================================================== */
/* Static boundaries                                                   */
/* ================================================================== */

test('registry, exports, source and CSS boundaries for media pages', () => {
  assert.equal(pagesModule.findStudioPage('voice').label, '配音工坊')
  assert.equal(pagesModule.findStudioPage('digital-human').label, '数字人')
  assert.equal(pagesModule.findStudioPage('extension').label, '采集与素材')
  assert.equal(pagesModule.findStudioPage('voice').group, 'media')
  assert.equal(pagesModule.findStudioPage('digital-human').group, 'media')
  assert.equal(pagesModule.findStudioPage('extension').group, 'materials')

  for (const component of ['VoiceStudio', 'DigitalHumanStudio', 'MaterialsStudio']) {
    assert.equal(typeof media[component], 'function', `${component} exported`)
  }
  assert.equal(typeof media.MEDIA_STUDIOS_CSS, 'string')
  assert.ok(media.MEDIA_STUDIOS_CSS.length > 500)
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(media.MEDIA_STUDIOS_CSS), false, 'no hard-coded colors')
  assert.ok(media.MEDIA_STUDIOS_CSS.includes('var(--st-'))
  assert.ok(media.MEDIA_STUDIOS_CSS.includes('@media (max-width: 860px)'))
  assert.ok(media.MEDIA_STUDIOS_CSS.includes('@media (max-width: 560px)'))

  // Every selector is scoped under the shared `.no996-studio` root.
  const css = media.MEDIA_STUDIOS_CSS.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectorTexts = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
    .map((match) => match[1].trim())
    .filter((text) => text.length > 0 && !text.startsWith('@'))
  assert.ok(selectorTexts.length >= 10)
  for (const selectorText of selectorTexts) {
    for (const selector of selectorText.split(',')) {
      assert.ok(
        selector.trim().startsWith('.no996-studio'),
        `media CSS selector must be scoped: ${selector.trim()}`,
      )
    }
  }

  const source = [
    read(`${MEDIA_DIR}/media.tsx`),
    read(`${MEDIA_DIR}/media-model.ts`),
    read(`${MEDIA_DIR}/media-style.ts`),
  ].join('\n')
  for (const pattern of [
    /\bfetch\s*\(/,
    /XMLHttpRequest/,
    /WebSocket/,
    /EventSource/,
    /localStorage/,
    /sessionStorage/,
    /indexedDB/,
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
  // The pages reuse StudioFrame and the shared studio stylesheet instead of
  // rebuilding a shell or touching host files.
  assert.ok(read(`${MEDIA_DIR}/media.tsx`).includes("from '../StudioFrame.tsx'"))
  assert.ok(bundle.inputs.some((entry) => entry.endsWith(`${STUDIOS_DIR}/StudioFrame.tsx`)))
  assert.ok(bundle.inputs.some((entry) => entry.endsWith(`${STUDIOS_DIR}/studios.css`)))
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
/* SSR honest states                                                   */
/* ================================================================== */

test('voice SSR: disconnected, paper input, no available voice, no fake player', () => {
  media.clearMediaDraftMemory()
  const html = render('VoiceStudio', { context: ctx() })
  assert.ok(html.includes('data-studio-page="voice"'))
  assert.ok(html.includes('data-studio-connected="false"'))
  assert.ok(html.includes('配音工坊'))
  assert.ok(html.includes('未连接音频合成服务'))
  assert.ok(html.includes('data-media-voice-script=""'))
  assert.ok(html.includes('data-media-voice-note=""'))
  assert.ok(html.includes('data-media-voice-rate=""'))
  assert.ok(html.includes('data-media-voice-empty=""'))
  assert.ok(html.includes('无可用音色'))
  assert.ok(html.includes('仅内存草稿'))
  assert.ok(html.includes('刷新或关闭后丢失'))
  assert.ok(html.includes('data-media-voice-disclosure=""'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.match(html, /data-media-voice-params=""[^>]*hidden=""/)
  assert.ok(html.includes('data-media-voice-check=""'))
  const submitButton = buttonsOf(html).find((button) => button.attrs.includes('data-media-voice-submit'))
  assert.ok(submitButton)
  assert.ok(/\bdisabled\b/.test(submitButton.attrs))
  assert.ok(submitButton.text.includes('未连接'))
  assertNoFakeMediaElements(html, 'voice SSR')

  // Verified host options: invalid/duplicate entries are dropped, none faked.
  const withVoices = render('VoiceStudio', {
    context: ctx(),
    voices: [
      { id: 'v1', label: '授权音色一', source: '宿主授权', hint: '仅内部测试' },
      { id: 'v1', label: '重复音色' },
      { id: '', label: '无效音色' },
    ],
  })
  assert.equal((withVoices.match(/data-media-voice-option="v1"/g) ?? []).length, 1)
  assert.equal((withVoices.match(/data-media-voice-option=""/g) ?? []).length, 1)
  assert.ok(withVoices.includes('授权音色一'))
  assert.ok(withVoices.includes('来源：宿主授权'))
  assert.ok(withVoices.includes('仅内部测试'))
  assert.equal(withVoices.includes('重复音色'), false)
  assert.equal(withVoices.includes('data-media-voice-empty=""'), false)
  assertNoFakeMediaElements(withVoices, 'voice SSR (voices)')

  // Seeded memory draft restores text and a verified selection for this scope.
  const scopeKey = media.mediaScopeKey('voice', ctx())
  media.writeMediaDraftRaw(scopeKey, {
    script: '已保存的本地稿件',
    voiceId: 'v1',
    voiceNote: '温和、偏慢',
    rate: '1.25',
    split: 'whole',
    remark: '本地备注',
  })
  const seeded = render('VoiceStudio', {
    context: ctx(),
    voices: [{ id: 'v1', label: '授权音色一' }],
  })
  assert.ok(seeded.includes('已保存的本地稿件'))
  assert.ok(seeded.includes('value="温和、偏慢"'))
  assert.ok(seeded.includes('data-media-voice-selected="v1"'))
  assert.ok(seeded.includes('已选音色：授权音色一'))

  // Unknown stored voice id is dropped rather than rendered as selected.
  media.writeMediaDraftRaw(scopeKey, { voiceId: 'revoked', script: '留稿' })
  const dropped = render('VoiceStudio', {
    context: ctx(),
    voices: [{ id: 'v1', label: '授权音色一' }],
  })
  assert.equal(dropped.includes('data-media-voice-selected="revoked"'), false)
  assert.ok(dropped.includes('留稿'))
  media.clearMediaDraftMemory()
})

test('digital human SSR: no avatar library, no face/preview/progress rendering', () => {
  media.clearMediaDraftMemory()
  const html = render('DigitalHumanStudio', { context: ctx() })
  assert.ok(html.includes('data-studio-page="digital-human"'))
  assert.ok(html.includes('data-studio-connected="false"'))
  assert.ok(html.includes('数字人'))
  assert.ok(html.includes('未连接数字人服务'))
  assert.ok(html.includes('data-media-avatar-empty=""'))
  assert.ok(html.includes('无可用形象'))
  assert.ok(html.includes('data-media-avatar-note=""'))
  assert.ok(html.includes('data-media-avatar-segment-text='))
  assert.ok(html.includes('data-media-avatar-add=""'))
  assert.ok(html.includes('仅内存草稿'))
  assert.ok(html.includes('刷新或关闭后丢失'))
  const renderButton = buttonsOf(html).find((button) => button.attrs.includes('data-media-avatar-render'))
  assert.ok(renderButton)
  assert.ok(/\bdisabled\b/.test(renderButton.attrs))
  assert.ok(renderButton.text.includes('未连接'))
  assert.ok(html.includes('data-media-avatar-render-reason=""'))
  assertNoFakeMediaElements(html, 'digital-human SSR')
  assert.equal(html.includes('data-media-avatar-preview'), false)

  const withAvatars = render('DigitalHumanStudio', {
    context: ctx(),
    avatars: [
      { id: 'a1', label: '授权形象一', source: '宿主授权', hint: '内部测试可用' },
      { id: 'a1', label: '重复形象' },
      { id: 'a2', label: '' },
    ],
  })
  assert.equal((withAvatars.match(/data-media-avatar-option="a1"/g) ?? []).length, 1)
  assert.equal((withAvatars.match(/data-media-avatar-option=""/g) ?? []).length, 1)
  assert.ok(withAvatars.includes('授权形象一'))
  assert.ok(withAvatars.includes('来源：宿主授权'))
  assert.ok(withAvatars.includes('授权/说明：内部测试可用'))
  assert.equal(withAvatars.includes('重复形象'), false)
  assert.equal(withAvatars.includes('data-media-avatar-empty=""'), false)
  assertNoFakeMediaElements(withAvatars, 'digital-human SSR (avatars)')

  const scopeKey = media.mediaScopeKey('digital-human', ctx())
  media.writeMediaDraftRaw(scopeKey, {
    avatarId: 'a1',
    avatarNote: '短发、浅色衬衫',
    segments: [
      { id: 's1', text: '第一段' },
      { id: 's2', text: '第二段' },
    ],
    ratio: 'landscape',
    remark: '画幅备注',
  })
  const seeded = render('DigitalHumanStudio', {
    context: ctx(),
    avatars: [{ id: 'a1', label: '授权形象一', source: '宿主授权' }],
  })
  assert.ok(seeded.includes('value="短发、浅色衬衫"'))
  assert.ok(seeded.includes('data-media-avatar-selected="a1"'))
  assert.ok(seeded.includes('第一段'))
  assert.ok(seeded.includes('第二段'))
  assert.ok(seeded.indexOf('第一段') < seeded.indexOf('第二段'))
  assert.equal((seeded.match(/data-media-avatar-segment-text=/g) ?? []).length, 2)

  media.writeMediaDraftRaw(scopeKey, { segments: [] })
  const emptySegments = render('DigitalHumanStudio', { context: ctx() })
  assert.ok(emptySegments.includes('data-media-avatar-segments-empty=""'))
  media.clearMediaDraftMemory()
})

test('materials SSR: explicit empty state, deduped references and scoped selection', () => {
  media.clearMediaDraftMemory()
  const empty = render('MaterialsStudio', { context: ctx() })
  assert.ok(empty.includes('data-studio-page="extension"'))
  assert.ok(empty.includes('data-studio-connected="false"'))
  assert.ok(empty.includes('采集与素材'))
  assert.ok(empty.includes('未连接素材服务'))
  assert.ok(empty.includes('data-media-materials-empty=""'))
  assert.ok(empty.includes('无可用素材'))
  const emptyConfirm = buttonsOf(empty).find((button) => button.attrs.includes('data-media-materials-confirm'))
  assert.ok(emptyConfirm)
  assert.ok(/\bdisabled\b/.test(emptyConfirm.attrs))
  assert.equal(empty.includes('data-media-material-check='), false)
  assert.equal(empty.includes('data-media-materials-list=""'), false)
  assertNoFakeMediaElements(empty, 'materials SSR (empty)')

  const materials = [
    { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
    { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
    { id: 'k2', label: '春季新品', version: 'v2' },
    { id: 'k1', label: '春季新品', version: 'v2' },
    { id: '', label: '坏数据' },
    { id: 'k3', label: '未标版本' },
  ]
  const html = render('MaterialsStudio', {
    context: ctx({ projectId: 'proj-a', projectName: '', materials }),
  })
  assert.ok(html.includes('data-media-materials-list=""'))
  assert.equal((html.match(/data-media-material-check=/g) ?? []).length, 4)
  assert.ok(html.includes('已忽略 1 条无效引用、合并 1 条重复引用'))
  assert.ok(html.includes('归属项目：已关联项目'))
  assert.ok(html.includes('ID：k1'))
  assert.ok(html.includes('版本：v1'))
  assert.ok(html.includes('版本：v2'))
  assert.ok(html.includes('说明：产品介绍'))
  assert.ok(html.includes('data-media-materials-selected-empty=""'))
  const confirm = buttonsOf(html).find((button) => button.attrs.includes('data-media-materials-confirm'))
  assert.ok(confirm)
  assert.equal(/\bdisabled\b/.test(confirm.attrs), false)
  assert.ok(html.includes('data-media-materials-disclosure=""'))
  assert.match(html, /data-media-materials-params=""[^>]*hidden=""/)
  assertNoFakeMediaElements(html, 'materials SSR')

  // Seeded selection renders checked boxes and only the selected references.
  const scopeKey = media.mediaScopeKey('extension', ctx({ projectName: '' }))
  media.writeMediaDraftRaw(scopeKey, {
    query: '',
    selectedKeys: ['k1::v1', 'k3::'],
    confirmedKeys: ['k1::v1'],
    onlySelected: false,
  })
  const seeded = render('MaterialsStudio', { context: ctx({ projectName: '', materials }) })
  assert.ok(seeded.includes('data-media-material-selected="k1::v1"'))
  assert.ok(seeded.includes('data-media-material-selected="k3::"'))
  assert.equal(seeded.includes('data-media-material-selected="k2::v2"'), false)
  assert.equal((seeded.match(/data-media-material-selected=/g) ?? []).length, 2)
  assert.ok(seeded.includes('有未确认的选择更改'))
  assert.ok(seeded.includes('已确认 1 条引用') === false)

  // Query filters the visible list without changing the stored selection count.
  media.writeMediaDraftRaw(scopeKey, {
    query: '未标',
    selectedKeys: ['k1::v1'],
    confirmedKeys: ['k1::v1'],
    onlySelected: false,
  })
  const searched = render('MaterialsStudio', { context: ctx({ projectName: '', materials }) })
  assert.equal((searched.match(/data-media-material-check=/g) ?? []).length, 1)
  assert.ok(searched.includes('未标版本'))
  assert.ok(searched.includes('显示 1 / 4 条'))
  assert.ok(searched.includes('data-media-material-selected="k1::v1"'))
  media.clearMediaDraftMemory()
})

/* ================================================================== */
/* Browser interaction (headless Chrome; skipped when unavailable)     */
/* ================================================================== */

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server = null
let baseUrl = ''
let browser = null
let setupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { VoiceStudio, DigitalHumanStudio, MaterialsStudio } from './plugins/workbench-brand/src/client/studios/pages/media.tsx'

const COMPONENTS = { VoiceStudio, DigitalHumanStudio, MaterialsStudio }
let root = null
let currentKind = null
let currentProps = {}
let callbackMode = 'none'

function resetCalls() {
  window.__calls = { confirmations: [], notifications: [], backs: 0 }
  window.__pendingResolve = null
  window.__pendingReject = null
}

function buildProps() {
  const props = { ...currentProps }
  props.actions = {
    onBack: () => { window.__calls.backs += 1 },
    notify: (message, tone) => { window.__calls.notifications.push({ message, tone }) },
  }
  if (currentKind === 'MaterialsStudio' && callbackMode !== 'none') {
    props.onConfirmSelection = (refs) => {
      window.__calls.confirmations.push(
        refs.map((ref) => ({
          id: ref.id,
          label: ref.label,
          version: ref.version ?? null,
          hint: ref.hint ?? null,
        })),
      )
      if (callbackMode === 'fail') return Promise.reject(new Error('宿主拒绝写入'))
      if (callbackMode === 'manual') {
        return new Promise((resolvePromise, rejectPromise) => {
          window.__pendingResolve = resolvePromise
          window.__pendingReject = rejectPromise
        })
      }
      return new Promise((resolvePromise) => setTimeout(resolvePromise, 15))
    }
  }
  return props
}

function renderNow() {
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(COMPONENTS[currentKind], buildProps()))
}

window.__mount = (kind, props, opts = {}) => {
  currentKind = kind
  currentProps = props || {}
  callbackMode = opts.callbackMode || 'none'
  resetCalls()
  renderNow()
}

window.__update = (patch, contextPatch) => {
  currentProps = { ...currentProps, ...(patch || {}) }
  if (contextPatch) currentProps.context = { ...(currentProps.context || {}), ...contextPatch }
  renderNow()
}

window.__setProps = (patch) => {
  currentProps = { ...currentProps, ...(patch || {}) }
  renderNow()
}

window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'media-browser-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end(
          '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>media studio test</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>',
        )
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    baseUrl = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

async function openPage(t, viewport = { width: 1280, height: 900 }) {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return null
  }
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(baseUrl)
  await page.waitForFunction(() => typeof window.__mount === 'function')
  return { context, page, errors }
}

async function mountMedia(page, kind, props, opts) {
  await page.evaluate(
    ({ kind: name, props: value, opts: options }) => window.__mount(name, value, options || {}),
    { kind, props, opts },
  )
  await page.waitForSelector('[data-no996-studio-root]')
}

const activeHasAttr = (page, attr) =>
  page.evaluate((name) => document.activeElement?.hasAttribute?.(name) ?? false, attr)

const activeAttrValue = (page, attr) =>
  page.evaluate((name) => document.activeElement?.getAttribute?.(name) ?? null, attr)

const forbiddenDomCount = (page) =>
  page.evaluate(
    () =>
      document.querySelectorAll('audio, video, canvas, img, progress, input[type="file"]').length,
  )

test('voice browser: validation, paper draft, Esc focus, remount restore and project isolation', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { page, context, errors } = session
  try {
    const voiceProps = { context: ctx({ spaceId: 'sp-voice', projectId: 'proj-a', projectName: '春茶项目' }) }
    await mountMedia(page, 'VoiceStudio', voiceProps)
    assert.ok((await page.locator('[data-studio-connection="disconnected"]').innerText()).includes('未连接音频合成服务'))
    assert.ok((await page.locator('[data-media-voice-empty]').innerText()).includes('无可用音色'))
    assert.equal(await forbiddenDomCount(page), 0)

    // Empty paper: local check shows error, keeps input empty and focuses paper.
    await page.click('[data-media-voice-check]')
    await page.waitForSelector('[data-media-voice-state="error"]')
    assert.ok((await page.locator('[data-media-voice-state]').innerText()).includes('请先在稿纸上写下'))
    assert.equal(await activeHasAttr(page, 'data-media-voice-script'), true)

    // Over-limit script: visible error, over-limit counter, text is retained.
    await page.fill('[data-media-voice-script]', '字'.repeat(5001))
    await page.click('[data-media-voice-check]')
    await page.waitForSelector('[data-media-voice-script-error]')
    assert.ok((await page.locator('[data-media-voice-script-error]').innerText()).includes('5000'))
    assert.ok((await page.locator('[data-media-voice-counter]').getAttribute('class')).includes('is-over'))
    assert.equal(await page.inputValue('[data-media-voice-script]'), '字'.repeat(5001))
    assert.equal(await forbiddenDomCount(page), 0)

    // Valid script passes local-only check and says synthesis is disconnected.
    const script = '第一段口播。\n\n第二段口播，注意停顿。'
    await page.fill('[data-media-voice-script]', script)
    await page.click('[data-media-voice-check]')
    await page.waitForSelector('[data-media-voice-state="checked"]')
    const checkedText = await page.locator('[data-media-voice-state]').innerText()
    assert.ok(checkedText.includes('本地检查通过'))
    assert.ok(checkedText.includes('未连接音频合成服务'))
    assert.equal(await page.inputValue('[data-media-voice-script]'), script)
    assert.equal(await page.locator('[data-media-voice-submit]').isDisabled(), true)

    // Fill handwritten note and rate, then verify collapse/Esc gives focus back.
    await page.fill('[data-media-voice-note]', '温和、偏慢')
    await page.selectOption('[data-media-voice-rate]', '1.25')
    await page.click('[data-media-voice-disclosure]')
    assert.equal(await page.locator('[data-media-voice-disclosure]').getAttribute('aria-expanded'), 'true')
    assert.equal(await page.locator('[data-media-voice-params]').isVisible(), true)
    await page.fill('[data-media-voice-remark]', '本地备注')
    await page.focus('[data-media-voice-remark]')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[data-media-voice-disclosure]').getAttribute('aria-expanded'), 'false')
    assert.equal(await page.locator('[data-media-voice-params]').isHidden(), true)
    assert.equal(await activeHasAttr(page, 'data-media-voice-disclosure'), true)

    // Esc dismisses the transient check state and returns focus to the primary action.
    await page.click('[data-media-voice-check]')
    await page.waitForSelector('[data-media-voice-state="checked"]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-media-voice-state="idle"]')
    assert.equal(await activeHasAttr(page, 'data-media-voice-check'), true)

    // Host-verified voices appear once; selecting and cancelling never adds a player.
    await page.evaluate(() =>
      window.__setProps({
        voices: [
          { id: 'v1', label: '授权音色一', source: '宿主授权', hint: '仅内部测试' },
          { id: 'v1', label: '重复音色' },
        ],
      }),
    )
    await page.waitForSelector('[data-media-voice-option="v1"]')
    assert.equal(await page.locator('[data-media-voice-option="v1"]').count(), 1)
    await page.check('[data-media-voice-option="v1"]')
    assert.equal(await page.locator('[data-media-voice-selected="v1"]').count(), 1)
    assert.equal(await forbiddenDomCount(page), 0)
    await page.click('[data-media-voice-clear]')
    assert.equal(await page.locator('[data-media-voice-selected]').count(), 0)
    await page.check('[data-media-voice-option="v1"]')

    // No browser storage was written; drafts live only in module memory.
    assert.equal(await page.evaluate(() => window.localStorage.length + window.sessionStorage.length), 0)

    // Unmount + remount same project restores the in-memory draft.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    const withVoices = {
      ...voiceProps,
      voices: [{ id: 'v1', label: '授权音色一', source: '宿主授权', hint: '仅内部测试' }],
    }
    await mountMedia(page, 'VoiceStudio', withVoices)
    assert.equal(await page.inputValue('[data-media-voice-script]'), script)
    assert.equal(await page.inputValue('[data-media-voice-note]'), '温和、偏慢')
    assert.equal(await page.inputValue('[data-media-voice-rate]'), '1.25')
    assert.equal(await page.locator('[data-media-voice-selected="v1"]').count(), 1)

    // Switching project remounts into a different scope and never leaks the draft.
    await page.evaluate(() => window.__update({}, { projectId: 'proj-b', projectName: '另一项目' }))
    await page.waitForFunction(
      () => document.querySelector('[data-media-voice-script]')?.value === '',
    )
    assert.equal(await page.locator('[data-media-voice-selected]').count(), 0)
    assert.equal(await page.inputValue('[data-media-voice-note]'), '')

    // Switching back restores the original project's draft.
    await page.evaluate(() => window.__update({}, { projectId: 'proj-a', projectName: '春茶项目' }))
    await page.waitForFunction(
      (expected) => document.querySelector('[data-media-voice-script]')?.value === expected,
      script,
    )
    assert.equal(await page.inputValue('[data-media-voice-note]'), '温和、偏慢')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('digital human browser: segment add/reorder/delete, check, Esc and scope isolation', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { page, context, errors } = session
  try {
    const dhProps = {
      context: ctx({ spaceId: 'sp-dh', projectId: 'proj-a', projectName: '春茶项目' }),
      avatars: [
        { id: 'av1', label: '授权形象一', source: '宿主授权', hint: '仅内部测试可用' },
        { id: 'av1', label: '重复形象' },
      ],
    }
    await mountMedia(page, 'DigitalHumanStudio', dhProps)
    assert.ok((await page.locator('[data-studio-connection="disconnected"]').innerText()).includes('未连接数字人服务'))
    assert.equal(await page.locator('[data-media-avatar-option="av1"]').count(), 1)
    assert.equal(await page.locator('[data-media-avatar-empty]').count(), 0)
    assert.equal(await page.locator('[data-media-avatar-segment-text]').count(), 1)
    assert.equal(await forbiddenDomCount(page), 0)
    assert.equal(await page.locator('[data-media-avatar-render]').isDisabled(), true)

    // Empty segment fails local check, focuses the empty textarea.
    await page.click('[data-media-avatar-check]')
    await page.waitForSelector('[data-media-avatar-state="error"]')
    assert.equal(await page.locator('[data-media-avatar-issues] li').count(), 1)
    assert.ok((await page.locator('[data-media-avatar-issues]').innerText()).includes('第 1 段'))
    assert.equal(await activeHasAttr(page, 'data-media-avatar-segment-text'), true)
    assert.equal(
      await page.locator('[data-media-avatar-segment-text]').first().getAttribute('aria-invalid'),
      'true',
    )

    // Select verified avatar; fill segment 1; add segments 2 and 3 with auto focus.
    await page.check('[data-media-avatar-option="av1"]')
    assert.equal(await page.locator('[data-media-avatar-selected="av1"]').count(), 1)
    // Selection can be revoked explicitly; no avatar/face is rendered either way.
    await page.click('[data-media-avatar-clear]')
    assert.equal(await page.locator('[data-media-avatar-selected]').count(), 0)
    assert.equal(await page.locator('[data-media-avatar-option=""]').isChecked(), true)
    await page.check('[data-media-avatar-option="av1"]')
    assert.equal(await page.locator('[data-media-avatar-selected="av1"]').count(), 1)
    assert.equal(await forbiddenDomCount(page), 0)
    const firstText = page.locator('[data-media-avatar-segment-text]').first()
    await firstText.fill('第一段口播。')
    await page.click('[data-media-avatar-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-avatar-segment-text]').length === 2)
    assert.equal(await activeHasAttr(page, 'data-media-avatar-segment-text'), true)
    await page.keyboard.type('第二段口播。')
    await page.click('[data-media-avatar-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-avatar-segment-text]').length === 3)
    await page.keyboard.type('第三段口播。')
    const values = () =>
      page.$$eval('[data-media-avatar-segment-text]', (elements) => elements.map((el) => el.value))
    assert.deepEqual(await values(), ['第一段口播。', '第二段口播。', '第三段口播。'])

    // Reorder segment 3 up, then down; focus follows the moved segment.
    const thirdId = await page.locator('[data-media-avatar-segment]').nth(2).getAttribute('data-media-avatar-segment')
    const secondId = await page.locator('[data-media-avatar-segment]').nth(1).getAttribute('data-media-avatar-segment')
    await page.click(`[data-media-avatar-move-up="${thirdId}"]`)
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('[data-media-avatar-segment-text]')]
          .map((element) => element.value)
          .join('|') === '第一段口播。|第三段口播。|第二段口播。',
    )
    assert.deepEqual(await values(), ['第一段口播。', '第三段口播。', '第二段口播。'])
    assert.equal(await activeAttrValue(page, 'data-media-avatar-segment-text'), thirdId)
    await page.click(`[data-media-avatar-move-down="${thirdId}"]`)
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('[data-media-avatar-segment-text]')]
          .map((element) => element.value)
          .join('|') === '第一段口播。|第二段口播。|第三段口播。',
    )
    assert.deepEqual(await values(), ['第一段口播。', '第二段口播。', '第三段口播。'])
    assert.equal(await page.locator(`[data-media-avatar-move-down="${thirdId}"]`).isDisabled(), true)
    assert.equal(await page.locator(`[data-media-avatar-move-up="${secondId}"]`).isDisabled(), false)

    // Delete segment 2, check passes locally, no render/preview element appears.
    await page.click(`[data-media-avatar-remove="${secondId}"]`)
    await page.waitForFunction(() => document.querySelectorAll('[data-media-avatar-segment-text]').length === 2)
    assert.deepEqual(await values(), ['第一段口播。', '第三段口播。'])
    assert.ok((await page.locator('[data-media-avatar-notice]').innerText()).includes('已删除第 2 段'))
    await page.click('[data-media-avatar-check]')
    await page.waitForSelector('[data-media-avatar-state="checked"]')
    const checkedText = await page.locator('[data-media-avatar-state]').innerText()
    assert.ok(checkedText.includes('本地稿件检查通过：2 段'))
    assert.ok(checkedText.includes('未连接数字人渲染服务'))
    assert.equal(await forbiddenDomCount(page), 0)
    assert.equal(await page.locator('[data-media-avatar-render]').isDisabled(), true)

    // Params collapse and Escape focus, plus stored attribute edits.
    await page.fill('[data-media-avatar-note]', '短发、浅色衬衫')
    await page.click('[data-media-avatar-disclosure]')
    assert.equal(await page.locator('[data-media-avatar-params]').isVisible(), true)
    await page.selectOption('[data-media-avatar-ratio]', 'landscape')
    await page.fill('[data-media-avatar-remark]', '横屏备注')
    await page.focus('[data-media-avatar-remark]')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[data-media-avatar-disclosure]').getAttribute('aria-expanded'), 'false')
    assert.equal(await activeHasAttr(page, 'data-media-avatar-disclosure'), true)
    assert.equal(await forbiddenDomCount(page), 0)
    assert.equal(await page.evaluate(() => window.localStorage.length + window.sessionStorage.length), 0)

    // Unmount removes plugin-owned style nodes; remount restores memory draft.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await page.waitForFunction(
      () =>
        document.querySelectorAll('style[data-no996-media-pages]').length === 0 &&
        document.querySelectorAll('style[data-no996-studios]').length === 0,
    )
    await mountMedia(page, 'DigitalHumanStudio', dhProps)
    assert.deepEqual(await values(), ['第一段口播。', '第三段口播。'])
    assert.equal(await page.inputValue('[data-media-avatar-note]'), '短发、浅色衬衫')
    assert.equal(await page.locator('[data-media-avatar-selected="av1"]').count(), 1)
    await page.click('[data-media-avatar-disclosure]')
    assert.equal(await page.inputValue('[data-media-avatar-ratio]'), 'landscape')
    assert.equal(await page.inputValue('[data-media-avatar-remark]'), '横屏备注')

    // Switching project starts with an empty draft; switching back restores it.
    await page.evaluate(() => window.__update({}, { projectId: 'proj-b', projectName: '另一项目' }))
    await page.waitForFunction(
      () =>
        document.querySelectorAll('[data-media-avatar-segment-text]').length === 1 &&
        document.querySelector('[data-media-avatar-segment-text]')?.value === '',
    )
    assert.equal(await page.locator('[data-media-avatar-selected]').count(), 0)
    await page.evaluate(() => window.__update({}, { projectId: 'proj-a', projectName: '春茶项目' }))
    await page.waitForFunction(() => document.querySelectorAll('[data-media-avatar-segment-text]').length === 2)
    assert.deepEqual(await values(), ['第一段口播。', '第三段口播。'])

    // Switching space also isolates the draft (same project id, different space).
    await page.evaluate(() => window.__update({}, { spaceId: 'sp-dh-other' }))
    await page.waitForFunction(
      () =>
        document.querySelectorAll('[data-media-avatar-segment-text]').length === 1 &&
        document.querySelector('[data-media-avatar-segment-text]')?.value === '',
    )
    assert.equal(await page.locator('[data-media-avatar-selected]').count(), 0)
    await page.evaluate(() => window.__update({}, { spaceId: 'sp-dh' }))
    await page.waitForFunction(() => document.querySelectorAll('[data-media-avatar-segment-text]').length === 2)
    assert.deepEqual(await values(), ['第一段口播。', '第三段口播。'])
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

const materialFixtures = [
  { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
  { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
  { id: 'k2', label: '春季新品', version: 'v2' },
  { id: 'k1', label: '春季新品', version: 'v2' },
  { id: '', label: '坏数据' },
  { id: 'k3', label: '未标版本' },
]

const materialsCtx = (extra = {}) =>
  ctx({ spaceId: 'sp-mat', projectId: 'proj-a', projectName: '春茶项目', materials: materialFixtures, ...extra })

test('materials browser: check/uncheck, dedupe/search, explicit confirm, failure retention, revocation and Esc cancel', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { page, context, errors } = session
  try {
    await mountMedia(page, 'MaterialsStudio', { context: materialsCtx() })
    assert.ok((await page.locator('[data-studio-connection="disconnected"]').innerText()).includes('未连接素材服务'))
    assert.equal(await page.locator('[data-media-material-check]').count(), 4)
    assert.equal(await page.locator('[data-media-material-id="k1"][data-media-material-version="v1"]').count(), 1)
    assert.equal(await page.locator('[data-media-material-id="k2"]').count(), 1)
    assert.ok((await page.locator('[data-media-materials-sanitized]').innerText()).includes('已忽略 1 条无效引用、合并 1 条重复引用'))
    assert.equal(await forbiddenDomCount(page), 0)

    // Search filter does not change selection; no-match state offers clear search.
    await page.fill('[data-media-materials-search]', '未标')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-material-check]').length === 1)
    assert.ok((await page.locator('[data-media-materials-count]').innerText()).includes('显示 1 / 4 条'))
    await page.fill('[data-media-materials-search]', '不存在')
    await page.waitForSelector('[data-media-materials-no-match]')
    await page.click('[data-media-materials-clear-search]')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-material-check]').length === 4)
    assert.equal(await page.inputValue('[data-media-materials-search]'), '')

    // Confirm with no selection: explicit error, focus goes to the first checkbox.
    await page.click('[data-media-materials-confirm]')
    await page.waitForSelector('[data-media-materials-form-error]')
    assert.ok((await page.locator('[data-media-materials-form-error]').innerText()).includes('至少一条素材'))
    assert.equal(await activeHasAttr(page, 'data-media-material-check'), true)

    // Real check/uncheck toggles selection and selected list; cancel restores confirmed state.
    await page.fill('[data-media-materials-search]', '春季')
    await page.check('[data-media-material-check="k1::v1"]')
    await page.check('[data-media-material-check="k2::v2"]')
    assert.equal(await page.locator('[data-media-material-selected]').count(), 2)
    assert.ok((await page.locator('[data-media-materials-count]').innerText()).includes('已选 2 条'))
    assert.equal(await page.locator('[data-media-materials-cancel]').isDisabled(), false)
    await page.uncheck('[data-media-material-check="k2::v2"]')
    assert.equal(await page.locator('[data-media-material-selected]').count(), 1)
    await page.click('[data-media-materials-cancel]')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-material-selected]').length === 0)
    assert.ok((await page.locator('[data-media-materials-notice]').innerText()).includes('已取消未确认的选择更改'))
    assert.equal(await page.inputValue('[data-media-materials-search]'), '春季')
    assert.equal(await page.locator('[data-media-material-check="k2::v2"]').isChecked(), false)

    // Confirm without a host receiver: honest local-only record, no fake "带入" success.
    await page.fill('[data-media-materials-search]', '')
    await page.check('[data-media-material-check="k1::v1"]')
    await page.check('[data-media-material-check="k2::v2"]')
    await page.click('[data-media-materials-confirm]')
    await page.waitForSelector('[data-media-materials-state="local-only"]')
    const localOnlyText = await page.locator('[data-media-materials-state]').innerText()
    assert.ok(localOnlyText.includes('未连接业务页接收接口'))
    assert.ok(localOnlyText.includes('未带入任何业务页'))
    assert.ok(localOnlyText.includes('未自动交给模型'))
    assert.ok((await page.locator('[data-media-materials-confirmed]').innerText()).includes('已确认 2 条引用'))
    assert.equal(await page.evaluate(() => window.__calls.confirmations.length), 0)

    // Escape cancels unconfirmed selection changes; confirmed selection stays.
    await page.uncheck('[data-media-material-check="k1::v1"]')
    await page.waitForSelector('[data-media-materials-pending]')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-material-selected]').length === 2)
    assert.equal(await page.locator('[data-media-material-check="k1::v1"]').isChecked(), true)
    assert.equal(await page.locator('[data-media-material-check="k2::v2"]').isChecked(), true)
    assert.ok((await page.locator('[data-media-materials-notice]').innerText()).includes('已按 Esc 取消'))
    assert.equal(await activeHasAttr(page, 'data-media-materials-confirm'), true)

    // Removal button in the selected list unchecks the material and marks pending.
    await page.click('[data-media-material-remove="k2::v2"]')
    assert.equal(await page.locator('[data-media-material-check="k2::v2"]').isChecked(), false)
    assert.equal(await page.locator('[data-media-material-selected]').count(), 1)
    await page.keyboard.press('Escape')

    // Only-selected display option is inside the collapsed disclosure.
    await page.click('[data-media-materials-disclosure]')
    assert.equal(await page.locator('[data-media-materials-params]').isVisible(), true)
    await page.uncheck('[data-media-material-check="k1::v1"]')
    await page.check('[data-media-material-check="k3::"]')
    await page.check('[data-media-materials-only-selected]')
    await page.waitForFunction(() => document.querySelectorAll('[data-media-material-check]').length === 1)
    assert.equal(await page.locator('[data-media-material-check="k3::"]').isChecked(), true)
    await page.focus('[data-media-materials-only-selected]')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[data-media-materials-disclosure]').getAttribute('aria-expanded'), 'false')
    assert.equal(await activeHasAttr(page, 'data-media-materials-disclosure'), true)

    // Host callback receives only explicit selections, in host order.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await mountMedia(
      page,
      'MaterialsStudio',
      { context: materialsCtx({ spaceId: 'sp-mat-ok' }) },
      { callbackMode: 'ok' },
    )
    await page.check('[data-media-material-check="k1::v1"]')
    await page.check('[data-media-material-check="k2::v2"]')
    await page.click('[data-media-materials-confirm]')
    await page.waitForSelector('[data-media-materials-state="done"]')
    assert.deepEqual(await page.evaluate(() => window.__calls.confirmations), [
      [
        { id: 'k1', label: '春季新品', version: 'v1', hint: '产品介绍' },
        { id: 'k2', label: '春季新品', version: 'v2', hint: null },
      ],
    ])
    assert.equal(await forbiddenDomCount(page), 0)
    assert.equal(await page.evaluate(() => window.localStorage.length + window.sessionStorage.length), 0)

    // Host callback failure keeps the selection and search, refocuses the action.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await mountMedia(
      page,
      'MaterialsStudio',
      { context: materialsCtx({ spaceId: 'sp-mat-fail' }) },
      { callbackMode: 'fail' },
    )
    await page.fill('[data-media-materials-search]', '春季')
    await page.check('[data-media-material-check="k1::v1"]')
    await page.click('[data-media-materials-confirm]')
    await page.waitForSelector('[data-media-materials-state="error"]')
    const failText = await page.locator('[data-media-materials-state]').innerText()
    assert.ok(failText.includes('带入失败'))
    assert.ok(failText.includes('保留'))
    assert.equal(await page.locator('[data-media-material-check="k1::v1"]').isChecked(), true)
    assert.equal(await page.locator('[data-media-material-selected]').count(), 1)
    assert.equal(await page.inputValue('[data-media-materials-search]'), '春季')
    await page.waitForFunction(
      () => document.activeElement?.hasAttribute('data-media-materials-confirm') === true,
    )

    // Revoking a reference prunes only that selection; query and valid selections stay.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await mountMedia(page, 'MaterialsStudio', { context: materialsCtx({ spaceId: 'sp-mat-revoke' }) })
    await page.fill('[data-media-materials-search]', '春季')
    await page.check('[data-media-material-check="k1::v1"]')
    await page.check('[data-media-material-check="k2::v2"]')
    await page.evaluate(
      (fixtures) => window.__update({}, { materials: fixtures.filter((entry) => entry.id !== 'k2') }),
      materialFixtures,
    )
    await page.waitForSelector('[data-media-materials-notice]')
    assert.ok((await page.locator('[data-media-materials-notice]').innerText()).includes('失效或已撤销'))
    assert.equal(await page.locator('[data-media-material-check="k2::v2"]').count(), 0)
    assert.equal(await page.locator('[data-media-material-selected]').count(), 1)
    assert.equal(await page.locator('[data-media-material-check="k1::v1"]').isChecked(), true)
    assert.equal(await page.inputValue('[data-media-materials-search]'), '春季')

    // Switching project isolates the material draft; switching back restores it.
    await page.evaluate(() => window.__update({}, { projectId: 'proj-b', projectName: '另一项目' }))
    await page.waitForFunction(
      () =>
        document.querySelector('[data-media-materials-search]')?.value === '' &&
        document.querySelectorAll('[data-media-material-selected]').length === 0,
    )
    await page.evaluate(() => window.__update({}, { projectId: 'proj-a', projectName: '春茶项目' }))
    await page.waitForFunction(
      () => document.querySelector('[data-media-materials-search]')?.value === '春季',
    )
    assert.equal(await page.locator('[data-media-material-selected]').count(), 1)
    assert.equal(await page.locator('[data-media-material-check="k1::v1"]').isChecked(), true)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('browser: 390px narrow, dark theme, reduced motion and style cleanup', async (t) => {
  const session = await openPage(t, { width: 390, height: 844 })
  if (!session) return
  const { page, context, errors } = session
  try {
    const longLabel = '很长的素材名称'.repeat(6)
    const longHint = '这是一段很长的素材说明，用来确认在窄屏下不会撑破布局或产生横向滚动。'.repeat(2)
    await mountMedia(page, 'MaterialsStudio', {
      context: ctx({
        spaceId: 'sp-narrow',
        projectId: 'proj-a',
        materials: [
          { id: 'long-material-id-without-spaces-0123456789', label: longLabel, version: 'v2026-12-20', hint: longHint },
          { id: 'm2', label: '短素材', version: 'v1' },
        ],
      }),
    })
    await page.waitForFunction(() => document.querySelectorAll('style[data-no996-media-pages]').length === 1)
    await page.check('[data-media-material-check="m2::v1"]')
    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
      root: document.querySelector('[data-no996-studio-root]').getBoundingClientRect().width,
    }))
    assert.ok(overflow.doc <= overflow.inner + 1, `document overflow: ${JSON.stringify(overflow)}`)
    assert.ok(overflow.body <= overflow.inner + 1, `body overflow: ${JSON.stringify(overflow)}`)
    assert.ok(overflow.root <= overflow.inner + 1, `root wider than viewport: ${JSON.stringify(overflow)}`)

    // Light theme uses shared tokens; dark theme switches the same tokens.
    const lightCard = await page.evaluate(() =>
      getComputedStyle(document.querySelector('[data-no996-studio-root]')).getPropertyValue('--st-card').trim(),
    )
    await page.evaluate(() => document.body.setAttribute('data-ds-dark-theme', ''))
    const darkTokens = await page.evaluate(() => {
      const style = getComputedStyle(document.querySelector('[data-no996-studio-root]'))
      return {
        card: style.getPropertyValue('--st-card').trim(),
        text: style.getPropertyValue('--st-text').trim(),
        cardBackground: getComputedStyle(document.querySelector('[data-media-card="materials-list"]')).backgroundColor,
      }
    })
    assert.notEqual(lightCard, darkTokens.card)
    assert.equal(darkTokens.card, '#23262a')
    assert.equal(darkTokens.text, '#f0ede9')
    assert.equal(darkTokens.cardBackground, 'rgb(35, 38, 42)')

    // Reduced motion shortens transitions inside the studio root.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const motion = await page.evaluate(() => {
      const option = document.querySelector('.no996-media__option')
      const button = document.querySelector('.no996-studio__btn')
      return {
        option: getComputedStyle(option).transitionDuration,
        button: getComputedStyle(button).transitionDuration,
      }
    })
    for (const value of [motion.option, motion.button]) {
      for (const part of value.split(',')) {
        assert.ok(parseFloat(part) <= 0.001, `reduced-motion transition too long: ${value}`)
      }
    }

    // Voice and digital human also fit 390px without horizontal overflow.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await mountMedia(page, 'VoiceStudio', {
      context: ctx({ spaceId: 'sp-narrow', projectId: 'proj-a' }),
      voices: [{ id: 'v1', label: '一个比较长的授权音色名称用于窄屏检查', source: '宿主授权', hint: longHint }],
    })
    await page.waitForFunction(() => document.querySelectorAll('style[data-no996-media-pages]').length === 1)
    await page.fill('[data-media-voice-script]', '窄屏稿纸内容。')
    const voiceOverflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }))
    assert.ok(voiceOverflow.doc <= voiceOverflow.inner + 1, JSON.stringify(voiceOverflow))

    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await page.waitForFunction(
      () =>
        document.querySelectorAll('style[data-no996-media-pages]').length === 0 &&
        document.querySelectorAll('style[data-no996-studios]').length === 0,
    )
    await mountMedia(page, 'DigitalHumanStudio', {
      context: ctx({ spaceId: 'sp-narrow', projectId: 'proj-a' }),
      avatars: [{ id: 'av1', label: '一个比较长的授权形象名称', source: '宿主授权', hint: longHint }],
    })
    await page.waitForFunction(() => document.querySelectorAll('style[data-no996-media-pages]').length === 1)
    await page.fill('[data-media-avatar-segment-text]', '窄屏分段口播稿。')
    const avatarOverflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }))
    assert.ok(avatarOverflow.doc <= avatarOverflow.inner + 1, JSON.stringify(avatarOverflow))

    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => document.querySelectorAll('[data-no996-studio-root]').length === 0)
    await page.waitForFunction(
      () =>
        document.querySelectorAll('style[data-no996-media-pages]').length === 0 &&
        document.querySelectorAll('style[data-no996-studios]').length === 0,
    )
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
