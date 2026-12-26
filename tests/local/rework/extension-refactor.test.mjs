/**
 * B4 采集与素材 (extension) 拆分契约。
 *
 * Covers the extracted pure configuration/draft rules, host-material filtering
 * and selection pruning, request construction (tutorial never affects the
 * organize/handoff payload), and SSR markup of the page and tutorial
 * illustrations. No browser storage, network, model or DSH process is used.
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

const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const EXTENSION_DIR = `${RESTORED_DIR}/extension`

const primitivesIconNames = [
  'IconCheckOutlineRegular',
  'IconChevronDownOutlineRegular',
  'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular',
  'IconCloseOutlineRegular',
  'IconInfoOutlineRegular',
  'IconSearchOutlineRegular',
  'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...primitivesIconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': props.checked, disabled: props.disabled, className: props.className, onClick: () => props.onChange && props.onChange(!props.checked) }, props.label || '') }",
  'export function Modal(props) {',
  "  if (!props.open) return null",
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
].join('\n')
const primitivesStub = {
  name: 'extension-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'extension-primitives',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'extension-primitives' }, () => ({
      contents: primitivesSource,
      loader: 'js',
      resolveDir: repoRoot,
    }))
  },
}

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const options = await loadModule(`${EXTENSION_DIR}/options.ts`)
const materialsModel = await loadModule(`${EXTENSION_DIR}/materials.ts`)
const requests = await loadModule(`${EXTENSION_DIR}/requests.ts`)
const tutorial = await loadModule(`${EXTENSION_DIR}/tutorial.tsx`)
const page = await loadModule(`${RESTORED_DIR}/extension.tsx`)

const SAMPLE_MATERIALS = [
  { id: 'm1', label: '春茶产品资料', version: 'v3', hint: '清香型\n礼盒装' },
  { id: 'm2', label: '春季海报', version: '', hint: '' },
  { id: 'm3', label: '竞品分析', version: 'v1', hint: '仅参考' },
]
const MATERIAL_KEYS = new Set(['m1@v3', 'm2', 'm3@v1'])

function baseDraft(overrides = {}) {
  return { ...options.normalizeExtensionDraft(null, MATERIAL_KEYS), ...overrides }
}

test('extension options expose stable tabs, platforms, strategy and per-platform filter options', () => {
  assert.deepEqual(options.TAB_ORDER, ['install', 'capture', 'materials'])
  assert.deepEqual(options.PLATFORMS.map((item) => item.id), ['xiaohongshu', 'douyin', 'bilibili'])
  assert.deepEqual(options.PLATFORMS.map((item) => item.name), ['小红书', '抖音', 'B站'])
  assert.deepEqual(options.PLATFORMS.map((item) => item.mark), ['红', '抖', 'B'])
  assert.deepEqual(options.STRATEGY_OPTIONS.map((item) => item.value), ['auto', 'api', 'rpa'])

  assert.deepEqual(options.PLATFORMS.map((item) => options.defaultSortFor(item.id)), [
    'most_liked',
    'most-liked',
    'click',
  ])
  assert.deepEqual(
    options.PLATFORMS.map((item) => options.sortOptionsFor(item.id).map((option) => option.value)),
    [
      ['most_liked', 'general', 'latest'],
      ['most-liked', 'latest', 'comprehensive'],
      ['click', 'pubdate', 'stow', 'dm', ''],
    ],
  )
  assert.deepEqual(options.timeOptionsFor('xiaohongshu').map((item) => item.value), [
    'all',
    'one-day',
    'one-week',
    'half-year',
  ])
  assert.deepEqual(options.timeOptionsFor('douyin').map((item) => item.value), [
    'all',
    'one-day',
    'one-week',
    'half-year',
  ])
  assert.deepEqual(options.timeOptionsFor('bilibili').map((item) => item.value), [
    'all',
    'one-day',
    'one-week',
    'one-month',
  ])
  assert.deepEqual(options.MIN_LIKES_OPTIONS.map((item) => item.value), [
    'any',
    '100',
    '500',
    '1000',
    '5000',
    '10000',
  ])
  assert.deepEqual(options.MIN_COMMENTS_OPTIONS.map((item) => item.value), [
    'any',
    '10',
    '50',
    '100',
    '500',
  ])
  assert.deepEqual(options.XHS_NOTE_TYPE_OPTIONS.map((item) => item.value), ['all', 'video', 'image-text'])
  assert.deepEqual(options.XHS_SEARCH_RANGE_OPTIONS.map((item) => item.value), [
    'all',
    'recently-viewed',
    'not-viewed',
    'following',
  ])
  assert.deepEqual(options.DOUYIN_CONTENT_TYPE_OPTIONS.map((item) => item.value), ['all', 'video', 'image-text'])
  assert.deepEqual(options.DOUYIN_DURATION_OPTIONS.map((item) => item.value), [
    'all',
    'under-one-minute',
    'one-to-five-minutes',
    'over-five-minutes',
  ])
  assert.deepEqual(options.BILIBILI_DURATION_OPTIONS.map((item) => item.value), ['all', '1', '2', '3', '4'])
})

test('per-platform filter fields keep their original labels, order and option identity', () => {
  assert.deepEqual(
    options.platformFilterFieldsFor('xiaohongshu').map((field) => [field.id, field.label]),
    [
      ['xhsNoteType', '笔记'],
      ['xhsSearchRange', '范围'],
    ],
  )
  assert.deepEqual(
    options.platformFilterFieldsFor('douyin').map((field) => [field.id, field.label]),
    [
      ['douyinContentType', '内容形式'],
      ['douyinDuration', '视频时长'],
    ],
  )
  assert.deepEqual(
    options.platformFilterFieldsFor('bilibili').map((field) => [field.id, field.label]),
    [['bilibiliDuration', '视频时长']],
  )
  assert.equal(options.platformFilterFieldsFor('xiaohongshu')[0].options, options.XHS_NOTE_TYPE_OPTIONS)
  assert.equal(options.platformFilterFieldsFor('xiaohongshu')[1].options, options.XHS_SEARCH_RANGE_OPTIONS)
  assert.equal(options.platformFilterFieldsFor('douyin')[0].options, options.DOUYIN_CONTENT_TYPE_OPTIONS)
  assert.equal(options.platformFilterFieldsFor('douyin')[1].options, options.DOUYIN_DURATION_OPTIONS)
  assert.equal(options.platformFilterFieldsFor('bilibili')[0].options, options.BILIBILI_DURATION_OPTIONS)
  assert.deepEqual(
    options.platformFilterFieldsFor('unknown-platform').map((field) => field.id),
    ['xhsNoteType', 'xhsSearchRange'],
  )
  // Each platform's extra filters default to "all", so normalization can never
  // land on a value that is absent from the visible option list.
  for (const platform of ['xiaohongshu', 'douyin', 'bilibili']) {
    for (const field of options.platformFilterFieldsFor(platform)) {
      assert.equal(field.options[0].value, 'all', `${platform}/${field.id} default`)
      assert.equal(options.normalizeExtensionDraft({ platform }, MATERIAL_KEYS)[field.id], 'all')
    }
  }
})

test('platform switching clears sorting/time conditions that are invalid on the new platform', () => {
  const douyin = options.switchPlatformPatch('douyin')
  assert.deepEqual(douyin, { platform: 'douyin', sortType: 'most-liked', publishTime: 'all' })
  const bilibili = options.switchPlatformPatch('bilibili')
  assert.deepEqual(bilibili, { platform: 'bilibili', sortType: 'click', publishTime: 'all' })
  assert.deepEqual(options.switchPlatformPatch('xiaohongshu'), {
    platform: 'xiaohongshu',
    sortType: 'most_liked',
    publishTime: 'all',
  })

  // A draft that picked a B站-only sort and time cannot keep them after switching.
  const onBilibili = baseDraft({ platform: 'bilibili', sortType: 'dm', publishTime: 'one-month' })
  const switched = { ...onBilibili, ...options.switchPlatformPatch('douyin') }
  assert.equal(switched.platform, 'douyin')
  assert.equal(switched.sortType, 'most-liked')
  assert.equal(switched.publishTime, 'all')
  assert.ok(options.sortOptionsFor('douyin').some((option) => option.value === switched.sortType))
  assert.ok(options.timeOptionsFor('douyin').some((option) => option.value === switched.publishTime))
})

test('tab and tutorial keyboard helpers wrap, clamp and ignore unrelated keys', () => {
  assert.equal(options.nextTabFor('install', 'ArrowRight'), 'capture')
  assert.equal(options.nextTabFor('capture', 'ArrowRight'), 'materials')
  assert.equal(options.nextTabFor('materials', 'ArrowRight'), 'install')
  assert.equal(options.nextTabFor('install', 'ArrowLeft'), 'materials')
  assert.equal(options.nextTabFor('materials', 'ArrowLeft'), 'capture')
  assert.equal(options.nextTabFor('capture', 'Home'), 'install')
  assert.equal(options.nextTabFor('install', 'End'), 'materials')
  assert.equal(options.nextTabFor('capture', 'Enter'), null)
  assert.equal(options.nextTabFor('capture', 'Tab'), null)

  assert.deepEqual(options.TUTORIAL_STEPS.map((step) => step.id), ['open', 'devmode', 'drag', 'sync'])
  assert.deepEqual(options.TUTORIAL_STEPS.map((step) => step.num), ['01', '02', '03', '04'])
  assert.equal(options.tutorialStepAt('open', -1), 'open')
  assert.equal(options.tutorialStepAt('open', 1), 'devmode')
  assert.equal(options.tutorialStepAt('open', 2), 'drag')
  assert.equal(options.tutorialStepAt('drag', -1), 'devmode')
  assert.equal(options.tutorialStepAt('sync', 1), 'sync')
  assert.equal(options.tutorialStepAt('sync', -2), 'devmode')
  assert.equal(options.tutorialStepAt('sync', -99), 'open')
})

test('draft normalization keeps defaults, bounds input, prunes revoked references and keeps tutorial independent', () => {
  const fallback = options.normalizeExtensionDraft(null, MATERIAL_KEYS)
  assert.deepEqual(fallback, {
    tab: 'install',
    tutorialStep: 'open',
    captureMode: 'keyword',
    keyword: '',
    platform: 'xiaohongshu',
    limitInput: '5',
    strategy: 'auto',
    sortType: 'most_liked',
    publishTime: 'all',
    minLikes: 'any',
    minComments: 'any',
    xhsNoteType: 'all',
    xhsSearchRange: 'all',
    douyinContentType: 'all',
    douyinDuration: 'all',
    bilibiliDuration: 'all',
    urlInput: '',
    query: '',
    onlySelected: false,
    viewMode: 'grid',
    selectedKeys: [],
    activeKey: null,
    organizedText: '',
  })

  const bounded = options.normalizeExtensionDraft(
    {
      tab: 'unknown',
      tutorialStep: 'ghost',
      captureMode: 'links',
      keyword: '字'.repeat(120),
      platform: 'bilibili',
      limitInput: 'abc123456',
      strategy: 'ghost',
      sortType: 'half-year',
      publishTime: 'half-year',
      minLikes: '500',
      minComments: 'ghost',
      xhsNoteType: 'ghost',
      xhsSearchRange: 'following',
      douyinContentType: 'video',
      douyinDuration: 'ghost',
      bilibiliDuration: '3',
      urlInput: 'u'.repeat(20050),
      query: 'q'.repeat(130),
      onlySelected: 1,
      viewMode: 'list',
      selectedKeys: ['m3@v1', 'm1@v3', 'm3@v1', 'revoked', 7],
      activeKey: 'revoked',
      organizedText: 't'.repeat(20050),
    },
    MATERIAL_KEYS,
  )
  assert.equal(bounded.tab, 'install')
  assert.equal(bounded.tutorialStep, 'open')
  assert.equal(bounded.captureMode, 'links')
  assert.equal(bounded.keyword.length, 80)
  assert.equal(bounded.platform, 'bilibili')
  assert.equal(bounded.limitInput, '12')
  assert.equal(bounded.strategy, 'auto')
  assert.equal(bounded.sortType, 'click')
  assert.equal(bounded.publishTime, 'all')
  assert.equal(bounded.minLikes, '500')
  assert.equal(bounded.minComments, 'any')
  assert.equal(bounded.xhsNoteType, 'all')
  assert.equal(bounded.xhsSearchRange, 'following')
  assert.equal(bounded.douyinContentType, 'video')
  assert.equal(bounded.douyinDuration, 'all')
  assert.equal(bounded.bilibiliDuration, '3')
  assert.equal(bounded.urlInput.length, 20000)
  assert.equal(bounded.query.length, 100)
  assert.equal(bounded.onlySelected, true)
  assert.equal(bounded.viewMode, 'list')
  assert.deepEqual(bounded.selectedKeys, ['m1@v3', 'm3@v1'])
  assert.equal(bounded.activeKey, null)
  assert.equal(bounded.organizedText.length, 20000)

  // Valid B站 values survive; an empty limit falls back to 5; out-of-range keys drop.
  const bilibili = options.normalizeExtensionDraft(
    { platform: 'bilibili', sortType: 'dm', publishTime: 'one-month', limitInput: '', activeKey: 'm2', selectedKeys: ['m2'] },
    MATERIAL_KEYS,
  )
  assert.equal(bilibili.sortType, 'dm')
  assert.equal(bilibili.publishTime, 'one-month')
  assert.equal(bilibili.limitInput, '5')
  assert.equal(bilibili.activeKey, 'm2')
  assert.deepEqual(bilibili.selectedKeys, ['m2'])
  assert.equal(options.normalizeExtensionDraft({ platform: 'douyin', sortType: 'most-liked' }, MATERIAL_KEYS).platform, 'douyin')
  assert.equal(options.normalizeExtensionDraft({ platform: 'weibo' }, MATERIAL_KEYS).platform, 'xiaohongshu')
  assert.equal(options.clampLimit('0'), 1)
  assert.equal(options.clampLimit('51'), 50)
  assert.equal(options.clampLimit('not-a-number'), 5)
  assert.equal(options.labelOf(options.STRATEGY_OPTIONS, 'rpa'), 'RPA 真实页面采集')
  assert.equal(options.labelOf(options.STRATEGY_OPTIONS, 'missing'), '默认')
})

test('draft titles and summaries stay tied to tab, keyword and explicit selection counts', () => {
  const draft = baseDraft({ keyword: '  春季限定礼盒宣传关键词  ', selectedKeys: ['m1@v3', 'm3@v1'] })
  assert.equal(options.extensionTitleOf(draft), '采集与素材 · 春季限定礼盒宣传关键词')
  assert.equal(options.extensionSummaryOf(draft), '安装与状态 · 已选 2 条素材引用')
  const selectedOnly = baseDraft({ tab: 'materials', keyword: '   ', selectedKeys: ['m1@v3'] })
  assert.equal(options.extensionTitleOf(selectedOnly), '素材整理 · 1 条引用')
  assert.equal(options.extensionSummaryOf(selectedOnly), '素材库 · 已选 1 条素材引用')
  const empty = baseDraft()
  assert.equal(options.extensionTitleOf(empty), '采集与素材草稿')
  assert.equal(options.extensionSummaryOf({ ...empty, tab: 'capture' }), '爆款采集 · 已选 0 条素材引用')
  // Tutorial progress is not part of the persisted title/summary.
  assert.equal(options.extensionTitleOf({ ...draft, tutorialStep: 'sync' }), options.extensionTitleOf(draft))
  assert.equal(options.extensionSummaryOf({ ...draft, tutorialStep: 'drag' }), options.extensionSummaryOf(draft))
})

test('host material references are sanitised, de-duplicated per ID+version and query-filtered', () => {
  const normalized = materialsModel.normalizeMaterials([
    ...SAMPLE_MATERIALS,
    { id: 'm1', label: '重复条目', version: 'v3' },
    { id: 'm1', label: '另一版本', version: 'v9', hint: '  ' },
    { id: '  m4  ', label: '  带空格标签  ', version: '  v1  ', hint: ' 提示 ' },
    { id: '', label: '缺少 ID' },
    { id: 'm5', label: '   ' },
    null,
    undefined,
    'not-an-object',
  ])
  assert.deepEqual(normalized.entries.map((entry) => entry.key), ['m1@v3', 'm2', 'm3@v1', 'm1@v9', 'm4@v1'])
  assert.equal(normalized.invalidCount, 5)
  assert.equal(normalized.duplicateCount, 1)
  const m4 = normalized.entries.find((entry) => entry.key === 'm4@v1')
  assert.equal(m4.id, 'm4')
  assert.equal(m4.label, '带空格标签')
  assert.equal(m4.version, 'v1')
  assert.equal(m4.hint, '提示')
  const longRef = materialsModel.normalizeMaterials([
    { id: 'i'.repeat(130), label: 'l'.repeat(130), version: 'v'.repeat(50), hint: 'h'.repeat(260) },
  ]).entries[0]
  assert.equal(longRef.id.length, 120)
  assert.equal(longRef.label.length, 120)
  assert.equal(longRef.version.length, 40)
  assert.equal(longRef.hint.length, 240)
  assert.deepEqual(materialsModel.normalizeMaterials(undefined), { entries: [], invalidCount: 0, duplicateCount: 0 })

  const { entries } = materialsModel.normalizeMaterials(SAMPLE_MATERIALS)
  assert.deepEqual(
    materialsModel.filterMaterialEntries(entries, '', false, new Set()).map((entry) => entry.key),
    ['m1@v3', 'm2', 'm3@v1'],
  )
  assert.deepEqual(
    materialsModel.filterMaterialEntries(entries, '  V3 ', false, new Set()).map((entry) => entry.key),
    ['m1@v3'],
  )
  assert.deepEqual(
    materialsModel.filterMaterialEntries(entries, '竞品', false, new Set()).map((entry) => entry.key),
    ['m3@v1'],
  )
  const selected = new Set(['m1@v3', 'm3@v1'])
  assert.deepEqual(
    materialsModel.filterMaterialEntries(entries, '', true, selected).map((entry) => entry.key),
    ['m1@v3', 'm3@v1'],
  )
  assert.deepEqual(
    materialsModel.filterMaterialEntries(entries, '礼盒', true, selected).map((entry) => entry.key),
    ['m1@v3'],
  )
  assert.deepEqual(
    materialsModel.filterMaterialEntries(entries, '不存在', false, selected),
    [],
  )
  assert.deepEqual(Array.from(selected).sort(), ['m1@v3', 'm3@v1'])
  assert.equal(materialsModel.matchesQuery(entries[0], '   '), true)
  assert.equal(materialsModel.matchesQuery(entries[0], 'm1'), true)
  assert.equal(
    materialsModel.materialTextOf(entries[0]),
    '春茶产品资料（ID：m1，版本：v3）：清香型\n礼盒装',
  )
  assert.equal(materialsModel.materialTextOf(entries[1]), '春季海报（ID：m2，版本：未标注）')
})

test('selection, cancellation and host-reference pruning keep explicit choices only', () => {
  const empty = new Set()
  const picked = materialsModel.setMaterialSelected(empty, 'm1@v3', true)
  assert.deepEqual(Array.from(picked), ['m1@v3'])
  assert.notEqual(picked, empty)
  assert.equal(empty.size, 0)
  assert.equal(materialsModel.setMaterialSelected(picked, 'm1@v3', true), picked)
  const pickedMore = materialsModel.setMaterialSelected(picked, 'm3@v1', true)
  assert.deepEqual(Array.from(pickedMore).sort(), ['m1@v3', 'm3@v1'])
  const cancelled = materialsModel.setMaterialSelected(pickedMore, 'm1@v3', false)
  assert.deepEqual(Array.from(cancelled), ['m3@v1'])
  assert.deepEqual(Array.from(pickedMore).sort(), ['m1@v3', 'm3@v1'])
  assert.equal(materialsModel.setMaterialSelected(cancelled, 'missing', false), cancelled)

  const valid = new Set(['m1@v3', 'm3@v1'])
  assert.equal(materialsModel.pruneSelectedKeys(pickedMore, valid), pickedMore)
  assert.equal(materialsModel.pruneSelectedKeys(new Set(), valid).size, 0)
  const withRevoked = new Set(['m1@v3', 'revoked', 'm3@v1'])
  const pruned = materialsModel.pruneSelectedKeys(withRevoked, valid)
  assert.notEqual(pruned, withRevoked)
  assert.deepEqual(Array.from(pruned).sort(), ['m1@v3', 'm3@v1'])
  assert.equal(withRevoked.size, 3)

  assert.equal(materialsModel.pruneActiveKey('m1@v3', valid), 'm1@v3')
  assert.equal(materialsModel.pruneActiveKey('revoked', valid), null)
  assert.equal(materialsModel.pruneActiveKey(null, valid), null)

  const { entries } = materialsModel.normalizeMaterials(SAMPLE_MATERIALS)
  assert.deepEqual(
    materialsModel.selectedMaterialEntries(entries, new Set(['m3@v1', 'revoked', 'm1@v3'])).map((entry) => entry.key),
    ['m1@v3', 'm3@v1'],
  )
  assert.deepEqual(materialsModel.selectedMaterialEntries(entries, new Set(['revoked'])), [])
})

test('organize request only carries explicit selections and is unaffected by tutorial or view state', () => {
  const { entries } = materialsModel.normalizeMaterials(SAMPLE_MATERIALS)
  const selectedSet = new Set(['m3@v1', 'm1@v3'])
  const chosen = materialsModel.selectedMaterialEntries(entries, selectedSet)
  const draft = options.normalizeExtensionDraft(
    {
      tab: 'capture',
      captureMode: 'keyword',
      keyword: '  春茶  ',
      platform: 'xiaohongshu',
      limitInput: '99',
      strategy: 'api',
      sortType: 'latest',
      publishTime: 'half-year',
      minLikes: '500',
      minComments: '50',
      xhsNoteType: 'video',
      xhsSearchRange: 'following',
      urlInput: '  v.douyin.com/a\n\nv.douyin.com/b  ',
      query: '  礼盒  ',
      tutorialStep: 'sync',
      viewMode: 'list',
    },
    MATERIAL_KEYS,
  )
  const args = {
    draft,
    chosen,
    projectName: ' 春茶项目 ',
    projectId: 'proj-1',
    spaceId: 'space-1',
  }
  const { actionId, input } = requests.buildOrganizeRequest(args)
  assert.equal(actionId, 'extension:generate')
  assert.equal(input.pageId, 'extension')
  assert.equal(input.actionId, 'extension:generate')
  assert.equal(input.methodId, 'extension')
  assert.equal(input.mode, 'generate')
  assert.equal(input.goal, 'organize-materials')
  assert.equal(input.goalLabel, '素材引用文本整理（仅文本）')
  assert.equal(input.platform, '小红书')
  assert.equal(input.projectId, 'proj-1')
  assert.equal(input.spaceId, 'space-1')
  assert.equal(input.product, null)
  assert.equal(input.persona, null)
  assert.equal(input.targetItemId, undefined)
  assert.equal(input.targetText, undefined)
  assert.deepEqual(input.materials, [entries[0].ref, entries[2].ref])
  assert.deepEqual(input.form, {
    topic: '春茶',
    productRefId: '',
    productText: '',
    personaRefId: '',
    personaText: '',
    goal: '素材引用文本整理（仅文本）',
    platform: '小红书',
    params: input.params,
  })
  assert.deepEqual(input.params, {
    captureMode: 'keyword',
    platform: '小红书',
    keyword: '春茶',
    limit: '50',
    strategy: 'api',
    sortType: 'latest',
    publishTime: 'half-year',
    minLikes: '500',
    minComments: '50',
    links: 'v.douyin.com/a\n\nv.douyin.com/b',
    selectedMaterials:
      '- 春茶产品资料（ID：m1，版本：v3）：清香型 礼盒装\n- 竞品分析（ID：m3，版本：v1）：仅参考',
    query: '礼盒',
    projectName: ' 春茶项目 ',
  })
  assert.equal('tutorialStep' in input.params, false)
  assert.equal(JSON.stringify(input).includes('春节海报'), false, 'unselected materials must never leak')

  // Same selections + capture conditions, different tutorial step/view/tab:
  // the official request must stay byte-for-byte identical.
  for (const tutorialStep of options.TUTORIAL_STEPS.map((step) => step.id)) {
    for (const viewMode of ['grid', 'list']) {
      for (const tab of options.TAB_ORDER) {
        const varied = { ...draft, tutorialStep, viewMode, tab }
        assert.deepEqual(requests.buildOrganizeRequest({ ...args, draft: varied }), { actionId, input })
      }
    }
  }

  // Cancelling a selected reference removes it from both the request text and materials.
  const afterCancel = materialsModel.setMaterialSelected(selectedSet, 'm1@v3', false)
  const cancelled = requests.buildOrganizeRequest({
    ...args,
    draft: { ...draft, tutorialStep: 'open', viewMode: 'grid' },
    chosen: materialsModel.selectedMaterialEntries(entries, afterCancel),
  })
  assert.equal(cancelled.input.materials.length, 1)
  assert.equal(cancelled.input.materials[0].id, 'm3')
  assert.equal(cancelled.input.params.selectedMaterials, '- 竞品分析（ID：m3，版本：v1）：仅参考')
  assert.equal(cancelled.input.form.topic, '春茶')

  // Rewrite uses the same explicit selection and marks the previous text as target.
  const rewrite = requests.buildOrganizeRequest({
    ...args,
    draft: { ...draft, tutorialStep: 'drag', organizedText: '  已整理的说明  ' },
  })
  assert.equal(rewrite.actionId, 'extension:rewrite')
  assert.equal(rewrite.input.actionId, 'extension:rewrite')
  assert.equal(rewrite.input.mode, 'rewrite')
  assert.equal(rewrite.input.targetItemId, 'extension:organized')
  assert.equal(rewrite.input.targetText, '已整理的说明')

  // Empty keyword with explicit choices derives the topic from labels only.
  const labelsOnly = requests.buildOrganizeRequest({
    ...args,
    draft: { ...draft, keyword: '   ' },
  })
  assert.equal(labelsOnly.input.form.topic, '春茶产品资料、竞品分析')
  const empty = requests.buildOrganizeRequest({
    ...args,
    draft: { ...draft, keyword: '   ' },
    chosen: [],
  })
  assert.equal(empty.input.form.topic, '素材整理')
  assert.equal('materials' in empty.input, false)
  assert.equal(empty.input.params.selectedMaterials, '')

  // Platform names and limits are resolved from the shared configuration.
  assert.equal(requests.buildOrganizeRequest({ ...args, draft: { ...draft, platform: 'douyin', limitInput: '' } }).input.platform, '抖音')
  assert.equal(
    requests.buildOrganizeRequest({ ...args, draft: { ...draft, platform: 'bilibili', limitInput: '3' } }).input.params.limit,
    '3',
  )
})

test('material handoff lists only explicit chosen references and never tutorial state', () => {
  const { entries } = materialsModel.normalizeMaterials(SAMPLE_MATERIALS)
  const chosen = materialsModel.selectedMaterialEntries(entries, new Set(['m2', 'm1@v3']))
  const payload = requests.buildMaterialHandoff(chosen)
  assert.equal(
    payload.draftText,
    [
      '素材引用清单（来自「采集与素材」页，仅包含显式勾选的 2 条）：',
      '- 春茶产品资料（ID：m1，版本：v3）：清香型\n礼盒装',
      '- 春季海报（ID：m2，版本：未标注）',
    ].join('\n'),
  )
  assert.deepEqual(payload.items, [
    { id: 'm1@v3', text: '春茶产品资料（ID：m1，版本：v3）：清香型\n礼盒装' },
    { id: 'm2', text: '春季海报（ID：m2，版本：未标注）' },
  ])
  assert.deepEqual(payload.selectedItemIds, ['m1@v3', 'm2'])
  assert.equal(payload.draftText.includes('竞品分析'), false)
  const afterCancel = requests.buildMaterialHandoff(
    materialsModel.selectedMaterialEntries(entries, materialsModel.setMaterialSelected(new Set(['m2', 'm1@v3']), 'm1@v3', false)),
  )
  assert.deepEqual(afterCancel.selectedItemIds, ['m2'])
  assert.equal(afterCancel.draftText.includes('春茶产品资料'), false)
})

test('tutorial illustrations render all four steps without network or fabricated media', () => {
  const steps = [
    ['open', ['管理扩展', 'chrome://extensions/']],
    ['devmode', ['开发者模式', '加载已解压的扩展程序']],
    ['drag', ['将 ZIP 拖入此处松开自动安装', 'zhiyuan-extension.zip']],
    ['sync', ['扩展连接检测', '未接入', '待接入']],
  ]
  for (const [step, needles] of steps) {
    const html = renderToStaticMarkup(React.createElement(tutorial.TutorialIllustration, { step }))
    assert.ok(html.includes('rext-browserMock'), `${step} missing browser mock`)
    assert.ok(html.includes('aria-hidden="true"'), `${step} illustration must stay decorative`)
    for (const needle of needles) {
      assert.ok(html.includes(needle), `${step} missing ${needle}`)
    }
    const withoutSvgNs = html.replaceAll('http://www.w3.org/2000/svg', '')
    assert.equal(/https?:\/\//.test(withoutSvgNs), false, `${step} must not embed remote URLs`)
    assert.equal(/<(img|video|audio)\b/i.test(html), false, `${step} must not fabricate media`)
  }
  const browser = renderToStaticMarkup(React.createElement(tutorial.BrowserMock, null, '内容'))
  assert.ok(browser.includes('rext-browserAddress'))
  assert.ok(browser.includes('内容'))
})

test('RestoredExtensionStudio SSR renders the install tutorial honestly and never triggers handoff', () => {
  assert.equal(typeof page.RestoredExtensionStudio, 'function')
  const calls = []
  const actions = {
    bringToConversation: () => {
      calls.push('handoff')
      return true
    },
    notify: () => {},
  }
  const html = renderToStaticMarkup(
    React.createElement(page.RestoredExtensionStudio, {
      context: { spaceId: 'space-1', projectId: 'proj-1', projectName: '春茶项目', materials: SAMPLE_MATERIALS },
      actions,
    }),
  )
  assert.equal(calls.length, 0, 'SSR must never hand anything to the host')
  assert.ok(html.includes('data-no996-studio-root=""'))
  assert.ok(html.includes('data-no996-restored=""'))
  assert.ok(html.includes('data-studio-page="extension"'))
  assert.ok(html.includes('data-rext-panel="install"'))
  assert.ok(html.includes('采集与素材'))
  assert.ok(html.includes('浏览器安装教程'))
  assert.ok(html.includes('扩展连接：待接入'))
  assert.ok(html.includes('3 条'), 'install summary counts host material references only')
  for (const step of options.TUTORIAL_STEPS) {
    assert.ok(html.includes(`data-rext-tutorial-step="${step.id}"`), `missing tutorial step ${step.id}`)
  }
  assert.ok(html.includes('rext-browserMock'))
  assert.ok(html.includes('管理扩展'))
  assert.equal(html.includes('data-studio-placeholder="true"'), false)
  assert.equal(/<(img|video|audio)\b/i.test(html), false)
  const withoutSvgNs = html.replaceAll('http://www.w3.org/2000/svg', '')
  assert.equal(/https?:\/\//.test(withoutSvgNs), false)
  assert.equal(/(已生成|生成成功|发布成功|已发布|已排期)/.test(html), false)

  // Without host materials and without actions the page still SSR-renders.
  const empty = renderToStaticMarkup(
    React.createElement(page.RestoredExtensionStudio, { context: { spaceId: 'space-2' } }),
  )
  assert.ok(empty.includes('data-studio-page="extension"'))
  assert.ok(empty.includes('0 条'))
  assert.ok(empty.includes('data-rext-panel="install"'))
})

test('extension.tsx keeps the export entry and shared shell while delegating config, logic, hooks and views', () => {
  const source = read(`${RESTORED_DIR}/extension.tsx`)
  assert.ok(source.includes('export function RestoredExtensionStudio'))
  assert.ok(source.includes('<RestoredHeader'))
  assert.ok(source.includes('<RestoredBody'))
  for (const sharedControl of ['Button', 'Pressable', 'Select', 'StudioViewSwitch']) {
    assert.ok(source.includes(sharedControl), `extension.tsx missing shared control ${sharedControl}`)
  }
  for (const legacyControl of ['RestoredTopbarButton', 'RestoredSelect']) {
    assert.equal(source.includes(legacyControl), false, `extension.tsx still uses legacy ${legacyControl}`)
  }
  for (const imported of [
    "./extension/options.ts",
    "./extension/icons.tsx",
    "./extension/hooks/use-extension-draft.ts",
    "./extension/hooks/use-extension-actions.ts",
    "./extension/views/InstallPanel.tsx",
    "./extension/views/CapturePanel.tsx",
    "./extension/views/MaterialsPanel.tsx",
  ]) {
    assert.ok(source.includes(imported), `extension.tsx missing import ${imported}`)
  }
  const draftHook = read(`${EXTENSION_DIR}/hooks/use-extension-draft.ts`)
  assert.ok(draftHook.includes('switchPlatformPatch(next)'))
  assert.ok(draftHook.includes('pruneSelectedKeys(previous, valid)'))
  assert.ok(draftHook.includes('pruneActiveKey(previous, valid)'))
  assert.ok(draftHook.includes('setMaterialSelected(previous, key, checked)'))
  assert.ok(draftHook.includes('normalizeExtensionDraft(raw, valid)'))
  assert.ok(draftHook.includes('persistSnapshot(snapshotJson, snapshot, { kind: \'manual\' })'))
  const actionsHook = read(`${EXTENSION_DIR}/hooks/use-extension-actions.ts`)
  assert.ok(actionsHook.includes('buildOrganizeRequest'))
  assert.ok(actionsHook.includes('buildMaterialHandoff'))
  assert.ok(actionsHook.includes("submitStudioAction(adapter, input"))
  const captureView = read(`${EXTENSION_DIR}/views/CapturePanel.tsx`)
  assert.ok(captureView.includes('platformFilterFieldsFor(capture.platform)'))
  assert.ok(captureView.includes('switchPlatformPatch') === false, 'platform switching stays in the draft hook, not a view')
  assert.ok(captureView.includes('no996-seg') === false)
  const libraryView = read(`${EXTENSION_DIR}/views/MaterialLibraryView.tsx`)
  assert.ok(libraryView.includes('rext-viewMode'))
  assert.ok(libraryView.includes('同一 ID 与版本只显示一次'))
  const installView = read(`${EXTENSION_DIR}/views/InstallPanel.tsx`)
  assert.ok(installView.includes("from '../tutorial.tsx'"))
  assert.ok(installView.includes('<TutorialIllustration step={activeStep.id} />'))
  // Moved definitions must exist once, in their new modules.
  for (const moved of [
    'const TAB_ORDER',
    'const PLATFORMS',
    'const STRATEGY_OPTIONS',
    'const XHS_SORT_OPTIONS',
    'const TUTORIAL_STEPS',
    'function BrowserMock',
    'function TutorialIllustration',
    'function Glyph(',
    'function normalizeExtensionDraft',
    'function normalizeMaterials',
  ]) {
    assert.equal(source.includes(moved), false, `extension.tsx still re-declares ${moved}`)
  }
  assert.equal(/<select\b/.test(source), false)
  assert.equal(/<option\b/.test(source), false)
  assert.equal(/(platform === 'xiaohongshu'|platform === 'douyin'|platform === 'bilibili') \?/.test(source), false)

  const optionsSource = read(`${EXTENSION_DIR}/options.ts`)
  assert.equal(optionsSource.includes("from 'react'"), false, 'options.ts must stay React-free')
  assert.ok(optionsSource.includes('export const PLATFORMS'))
  assert.ok(optionsSource.includes('export const TUTORIAL_STEPS'))
  assert.ok(optionsSource.includes('export const STRATEGY_OPTIONS'))
  const tutorialSource = read(`${EXTENSION_DIR}/tutorial.tsx`)
  assert.equal(tutorialSource.includes('fetch('), false)
  assert.equal(tutorialSource.includes('localStorage'), false)
  assert.equal(tutorialSource.includes('window.'), false)
  for (const view of ['InstallPanel.tsx', 'CapturePanel.tsx', 'MaterialsPanel.tsx', 'MaterialDetailView.tsx', 'MaterialLibraryView.tsx']) {
    const viewSource = read(`${EXTENSION_DIR}/views/${view}`)
    for (const forbidden of ['useState', 'useEffect', 'useRef', 'useMemo', 'useCallback', 'studioStorage', 'submitStudioAction', 'fetch(', 'localStorage', 'notify(']) {
      assert.equal(viewSource.includes(forbidden), false, `${view} must stay controlled and request-free (${forbidden})`)
    }
  }
})
