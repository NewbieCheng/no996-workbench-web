/**
 * Rework 15.08/15.13 (任务 08): studio module contract tests.
 *
 * Offline only: synthetic adapters, no DSH launch, no model calls, no network,
 * no credentials. Covers the stable 17-page registry, shared content-creation
 * preset, validation/drafts/versions/handoff, execution timeout/cancel/error
 * normalization, honest SSR states, source/CSS boundaries, and the in-memory
 * copy helper. Browser interaction evidence lives in studios-browser.test.mjs.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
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

const pagesModule = await import('../../../plugins/workbench-brand/src/client/studios/pages.ts')
const presetsModule = await import('../../../plugins/workbench-brand/src/client/studios/presets.ts')
const model = await import('../../../plugins/workbench-brand/src/client/studios/model.ts')
const execution = await import('../../../plugins/workbench-brand/src/client/studios/execution.ts')
const draftStore = await import('../../../plugins/workbench-brand/src/client/studios/draftStore.ts')
const clipboard = await import('../../../plugins/workbench-brand/src/client/studios/clipboard.ts')

const titlesConfig = presetsModule.getStudioMethodConfig('titles')
const momentsConfig = presetsModule.getStudioMethodConfig('moments')

/** Bundle the TSX module in memory so SSR tests render the real components. */
async function loadStudioBundle() {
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
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const studioUi = await loadStudioBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.exports.StudioHost, props))
/**
 * Legacy working editor still exported for the execution/draft contract tests.
 * StudioHost now serves the restored Phase-1 UI for these pages, so behavior
 * tests for the legacy editor mount it directly.
 */
const renderLegacy = (pageId, props) => renderToStaticMarkup(React.createElement(
  pageId === 'titles' ? studioUi.exports.TitlesStudio : studioUi.exports.MomentsStudio,
  props,
))

let spaceCounter = 0
function freshContext(extra = {}) {
  spaceCounter += 1
  return { spaceId: `test-space-${spaceCounter}`, ...extra }
}

function seedDraft(pageId, context, mutate) {
  const key = studioUi.exports.studioScopeKey(pageId, context)
  const config = studioUi.exports.STUDIO_METHODS[pageId]
  const base = studioUi.exports.createInitialStudioState(config, context)
  const next = mutate(base)
  studioUi.exports.writeStudioDraft(key, next)
  return key
}

/* ------------------------------ registry ------------------------------ */

const EXPECTED_ORDER = [
  ['persona', '建立人设', 'foundation'],
  ['product-hub', '产品中心', 'foundation'],
  ['product-images', '产品细节图', 'visual'],
  ['posters', '模板海报', 'visual'],
  ['poster-remake', '海报复刻', 'visual'],
  ['detail-page', '电商详情页', 'visual'],
  ['position', '产品定位', 'foundation'],
  ['titles', '爆款标题', 'copy'],
  ['video-script', '短视频创作', 'copy'],
  ['live-script', '直播脚本', 'copy'],
  ['xiaohongshu', '小红书快捷创作', 'copy'],
  ['wechat-article', '公众号快捷创作', 'copy'],
  ['moments', '朋友圈快捷创作', 'copy'],
  ['copy', '爆款文案', 'copy'],
  ['voice', '配音工坊', 'media'],
  ['digital-human', '数字人', 'media'],
  ['extension', '采集与素材', 'materials'],
]

test('STUDIO_PAGES exposes the stable 17-page registry in business navigation order', () => {
  assert.equal(pagesModule.STUDIO_PAGES.length, 17)
  assert.equal(pagesModule.STUDIO_PAGE_COUNT, 17)
  assert.deepEqual(
    pagesModule.STUDIO_PAGES.map((page) => page.pageId),
    EXPECTED_ORDER.map(([id]) => id),
  )
  assert.equal(new Set(pagesModule.STUDIO_PAGES.map((page) => page.pageId)).size, 17)
  assert.deepEqual(
    pagesModule.STUDIO_PAGES.map((page) => page.label),
    EXPECTED_ORDER.map(([, label]) => label),
  )
  for (const page of pagesModule.STUDIO_PAGES) {
    assert.equal(page.order, pagesModule.STUDIO_PAGES.indexOf(page) + 1)
    assert.equal(typeof page.icon, 'string')
    assert.ok(page.icon.length > 0)
    assert.equal(typeof page.summary, 'string')
    assert.ok(page.summary.length > 0)
    const group = pagesModule.STUDIO_GROUPS.find((entry) => entry.id === page.group)
    assert.ok(group, `unknown group ${page.group}`)
    assert.equal(page.groupLabel, group.label)
  }
  assert.deepEqual(
    pagesModule.STUDIO_PAGES.map((page) => [page.pageId, page.label, page.group]),
    EXPECTED_ORDER,
  )
  assert.deepEqual(pagesModule.READY_STUDIO_PAGE_IDS, pagesModule.STUDIO_PAGE_IDS)
  assert.equal(pagesModule.STUDIO_PAGES.filter((page) => page.status === 'ready').length, 17)
  assert.equal(pagesModule.STUDIO_PAGES.filter((page) => page.status === 'planned').length, 0)
  assert.deepEqual(
    pagesModule.STUDIO_GROUPS.map((group) => group.id),
    ['foundation', 'visual', 'copy', 'media', 'materials'],
  )
  assert.equal(pagesModule.findStudioPage('titles').label, '爆款标题')
  assert.equal(pagesModule.findStudioPage('missing'), undefined)
  assert.equal(pagesModule.getStudioPage('moments').label, '朋友圈快捷创作')
  assert.throws(() => pagesModule.getStudioPage('missing'), /未知的创作页面/)
  assert.equal(pagesModule.isStudioPageReady('titles'), true)
  assert.equal(pagesModule.isStudioPageReady('posters'), true)
})

test('titles and moments share the content-creation preset but stay distinct methods', () => {
  assert.equal(presetsModule.CONTENT_CREATION_PRESET.id, 'content-creation')
  assert.equal(titlesConfig.presetId, presetsModule.CONTENT_CREATION_PRESET.id)
  assert.equal(momentsConfig.presetId, presetsModule.CONTENT_CREATION_PRESET.id)
  assert.equal(titlesConfig.presetId, momentsConfig.presetId)
  assert.equal(titlesConfig.methodId, 'titles')
  assert.equal(momentsConfig.methodId, 'moments')
  assert.notEqual(titlesConfig.methodId, momentsConfig.methodId)
  assert.equal(titlesConfig.pageId, 'titles')
  assert.equal(momentsConfig.pageId, 'moments')
  // No Skill id/version may be claimed before the routing owner verifies it.
  for (const config of [titlesConfig, momentsConfig]) {
    assert.equal('skillId' in config, false)
    assert.equal(JSON.stringify(config).toLowerCase().includes('skill'), false)
  }
  assert.equal(titlesConfig.supportsRewrite, false)
  assert.equal(momentsConfig.supportsRewrite, true)
  assert.notEqual(titlesConfig.generateLabel, momentsConfig.generateLabel)
  assert.notEqual(titlesConfig.emptyHint, momentsConfig.emptyHint)
  assert.deepEqual(titlesConfig.secondaryFields.map((field) => field.key), ['count', 'tone', 'constraints'])
  assert.deepEqual(momentsConfig.secondaryFields.map((field) => field.key), ['style', 'length', 'schedule'])
})

/* ------------------------- form + validation ------------------------- */

test('default forms come from explicit context only, keep editable inputs empty, and drop invalid refs', () => {
  const emptyTitles = model.createDefaultForm(titlesConfig)
  assert.equal(emptyTitles.topic, '')
  assert.equal(emptyTitles.productRefId, '')
  assert.equal(emptyTitles.productText, '')
  assert.equal(emptyTitles.personaRefId, '')
  assert.equal(emptyTitles.personaText, '')
  assert.equal(emptyTitles.goal, 'general')
  assert.equal(emptyTitles.platform, '')
  assert.deepEqual(emptyTitles.params, { count: '5', tone: 'natural', constraints: '' })

  const emptyMoments = model.createDefaultForm(momentsConfig)
  assert.equal(emptyMoments.goal, 'daily')
  assert.equal(emptyMoments.platform, '')
  assert.deepEqual(emptyMoments.params, { style: 'daily', length: 'medium', schedule: '' })

  const context = {
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
    defaultProductId: 'p1',
    defaultPersonaId: 'missing-persona',
    prefill: {
      topic: '春季上新',
      goal: 'click',
      platform: 'xiaohongshu',
      productRefId: 'missing-product',
      personaRefId: 'a1',
      productText: '手写产品',
      personaText: '手写口吻',
      params: { count: '8', tone: 'not-a-tone', constraints: '不超过 20 字' },
    },
  }
  const filled = model.createDefaultForm(titlesConfig, context)
  assert.equal(filled.topic, '春季上新')
  // defaultProductId wins only when the prefill ref is invalid; persona comes from explicit prefill.
  assert.equal(filled.productRefId, 'p1')
  assert.equal(filled.personaRefId, 'a1')
  assert.equal(filled.productText, '手写产品')
  assert.equal(filled.personaText, '手写口吻')
  assert.equal(filled.goal, 'click')
  assert.equal(filled.platform, 'xiaohongshu')
  assert.equal(filled.params.count, '8')
  assert.equal(filled.params.tone, 'natural')
  assert.equal(filled.params.constraints, '不超过 20 字')

  // Moments has no platform field, so a platform prefill is not silently accepted.
  const filledMoments = model.createDefaultForm(momentsConfig, context)
  assert.equal(filledMoments.goal, 'daily', 'a goal value that only exists on titles is rejected')
  assert.equal(filledMoments.platform, '')
  assert.equal(filledMoments.params.style, 'daily')
  assert.equal(filledMoments.params.length, 'medium')
})

test('validation requires the topic and rejects blank, overlong or stale select values', () => {
  const empty = model.validateStudioForm(titlesConfig, model.createDefaultForm(titlesConfig))
  assert.match(empty.topic, /请先填写「主题与背景」/)
  assert.equal(model.hasStudioFormErrors(empty), true)
  assert.equal(model.firstStudioFormError(empty), empty.topic)

  const blank = model.validateStudioForm(titlesConfig, {
    ...model.createDefaultForm(titlesConfig),
    topic: '   \n  ',
  })
  assert.ok(blank.topic)

  const valid = model.validateStudioForm(titlesConfig, {
    ...model.createDefaultForm(titlesConfig),
    topic: '春季新茶上市',
  })
  assert.equal(model.hasStudioFormErrors(valid), false)
  assert.equal(model.firstStudioFormError(valid), null)

  const badSelect = model.validateStudioForm(titlesConfig, {
    ...model.createDefaultForm(titlesConfig),
    topic: '春季新茶上市',
    goal: 'bogus',
    platform: 'bogus',
  })
  assert.ok(badSelect.goal)
  assert.ok(badSelect.platform)

  const longText = model.validateStudioForm(titlesConfig, {
    ...model.createDefaultForm(titlesConfig),
    topic: '主题',
    productText: 'x'.repeat(201),
    personaText: 'y'.repeat(201),
  })
  assert.ok(longText.productText)
  assert.ok(longText.personaText)
})

test('hydration restores drafts/versions but drops revoked references and invalid params', () => {
  const stored = {
    form: {
      topic: '保留的主题',
      productRefId: 'p-revoked',
      productText: '保留手写',
      personaRefId: 'a1',
      personaText: '',
      goal: 'click',
      platform: 'general',
      params: { count: '99', tone: 'warm', constraints: '短', unexpected: 'drop' },
    },
    items: [
      { id: 'm1', text: '手写草稿\n第二行', origin: 'manual', updatedAt: 5 },
      { id: 'm1', text: '重复 id', origin: 'execution', receiptId: 'r1', updatedAt: 6 },
      { id: 'b1', text: '手写草稿\n第二行', origin: 'manual', updatedAt: 7 },
      { id: 'e1', text: '   ', origin: 'manual', updatedAt: 8 },
      { id: 'x1', text: '执行结果', origin: 'execution', receiptId: 'r2', updatedAt: 9 },
    ],
    versions: [
      {
        id: 'v1',
        label: '版本 2',
        savedAt: 100,
        form: { topic: '旧主题', params: { count: '3' } },
        items: [{ id: 'old', text: '旧草稿', origin: 'manual', updatedAt: 1 }],
      },
      'not-a-version',
    ],
    revision: 7,
  }
  const context = { personas: [{ id: 'a1', label: '茶店老板' }], products: [] }
  const hydrated = model.hydrateStudioState(stored, titlesConfig, context)
  assert.equal(hydrated.form.topic, '保留的主题')
  assert.equal(hydrated.form.productRefId, '')
  assert.equal(hydrated.form.personaRefId, 'a1')
  assert.equal(hydrated.form.goal, 'click')
  assert.equal(hydrated.form.platform, 'general')
  assert.equal(hydrated.form.params.count, '5')
  assert.equal(hydrated.form.params.tone, 'warm')
  assert.equal(hydrated.form.params.constraints, '短')
  assert.equal('unexpected' in hydrated.form.params, false)
  assert.equal(hydrated.revision, 7)
  // Duplicate texts are removed; duplicate ids receive a suffix; execution origin kept.
  assert.equal(hydrated.items.length, 3)
  assert.equal(hydrated.items[0].text, '手写草稿\n第二行')
  assert.equal(hydrated.items[1].id, 'm1-2')
  assert.equal(hydrated.items[1].origin, 'execution')
  assert.equal(hydrated.items[1].receiptId, 'r1')
  assert.equal(hydrated.items[2].origin, 'execution')
  assert.equal(hydrated.versions.length, 1)
  assert.equal(hydrated.versions[0].form.topic, '旧主题')
  assert.equal(hydrated.versions[0].items[0].text, '旧草稿')

  // Garbage input falls back to clean defaults without throwing.
  assert.deepEqual(model.hydrateStudioState(null, titlesConfig, context).items, [])
  assert.deepEqual(model.hydrateStudioState({ items: 'bad' }, titlesConfig, context).items, [])
})

/* --------------------------- drafts + versions --------------------------- */

const item = (id, text, origin = 'manual') => ({ id, text, origin, updatedAt: 1 })

test('manual drafts reject empty/duplicate/overlong entries and keep user line breaks', () => {
  const empty = model.addManualDraftItem([], '   ', 10)
  assert.equal(empty.ok, false)
  assert.match(empty.error, /先写一条草稿内容/)

  const added = model.addManualDraftItem([], '  第一条\n副标题  ', 10, { maxLength: 50 })
  assert.equal(added.ok, true)
  assert.equal(added.items.length, 1)
  assert.equal(added.items[0].text, '第一条\n副标题')
  assert.equal(added.items[0].origin, 'manual')
  assert.equal(added.items[0].updatedAt, 10)

  const duplicate = model.addManualDraftItem(added.items, '第一条\n副标题', 11, { maxLength: 50 })
  assert.equal(duplicate.ok, false)
  assert.match(duplicate.error, /已存在/)

  const tooLong = model.addManualDraftItem([], '字'.repeat(51), 12, { maxLength: 50 })
  assert.equal(tooLong.ok, false)
  assert.match(tooLong.error, /不能超过 50 字/)

  const full = Array.from({ length: 3 }, (_, index) => item(`i${index}`, `草稿 ${index}`))
  const capped = model.addManualDraftItem(full, '再来一条', 13, { maxItems: 3 })
  assert.equal(capped.ok, false)
  assert.match(capped.error, /上限/)
})

test('completed executor items append without overwriting and deduplicate', () => {
  const existing = [item('m1', '已有手写'), item('e0', '已存在的结果', 'execution')]
  const result = model.appendExecutionItems(
    existing,
    ['新的结果', '已有手写', '已存在的结果', '   ', '新的结果'],
    'receipt-1',
    1000,
  )
  assert.equal(result.added, 1)
  assert.equal(result.items.length, 3)
  assert.equal(result.items[0].text, '已有手写')
  assert.equal(result.items[0].origin, 'manual')
  assert.equal(result.items[2].text, '新的结果')
  assert.equal(result.items[2].origin, 'execution')
  assert.equal(result.items[2].receiptId, 'receipt-1')
  assert.equal(new Set(result.items.map((entry) => entry.id)).size, result.items.length)

  const none = model.appendExecutionItems(existing, ['已有手写'], null, 1000)
  assert.equal(none.added, 0)
  assert.deepEqual(none.items, existing)
})

test('local versions snapshot form+drafts and compare correctly for overwrite confirmation', () => {
  const form = { ...model.createDefaultForm(titlesConfig), topic: '春季上新' }
  const items = [item('m1', '草稿一'), item('e1', '结果一', 'execution')]
  const version = model.createStudioVersion(form, items, 1, 1700000000000)
  assert.equal(version.label, '版本 1')
  assert.equal(version.savedAt, 1700000000000)

  // Mutating live state must not mutate the snapshot.
  form.topic = '改过了'
  form.params.count = '3'
  items[0].text = '改过的草稿'
  assert.equal(version.form.topic, '春季上新')
  assert.equal(version.form.params.count, '5')
  assert.equal(version.items[0].text, '草稿一')

  const liveForm = { ...model.createDefaultForm(titlesConfig), topic: '春季上新' }
  const liveItems = [item('m1', '草稿一'), item('e1', '结果一', 'execution')]
  assert.equal(model.studioStateMatchesVersion({ form: liveForm, items: liveItems }, version), true)
  assert.equal(
    model.studioStateMatchesVersion({ form: { ...liveForm, topic: '不同' }, items: liveItems }, version),
    false,
  )
  assert.equal(
    model.studioStateMatchesVersion(
      { form: liveForm, items: [item('m1', '草稿一')] },
      version,
    ),
    false,
  )
  assert.equal(
    model.studioStateMatchesVersion(
      { form: liveForm, items: [item('m1', '改过'), item('e1', '结果一', 'execution')] },
      version,
    ),
    false,
  )

  assert.equal(model.nextVersionNumber([]), 1)
  assert.equal(model.nextVersionNumber([version, { ...version, label: '版本 4' }]), 5)
})

/* --------------------------- execution input --------------------------- */

test('execution input shares the preset across pages but carries distinct methods and explicit refs', () => {
  const context = {
    spaceId: 'space-1',
    projectId: 'project-1',
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
  }
  const titlesForm = {
    ...model.createDefaultForm(titlesConfig, context),
    topic: '春季上新',
    productRefId: 'p1',
    personaRefId: 'a1',
    goal: 'click',
    platform: 'xiaohongshu',
  }
  const titlesInput = model.buildStudioExecutionInput(titlesConfig, titlesForm, context, { mode: 'generate' })
  const momentsInput = model.buildStudioExecutionInput(
    momentsConfig,
    { ...model.createDefaultForm(momentsConfig, context), topic: '春季上新' },
    context,
  )
  assert.equal(titlesInput.actionId, 'titles:generate')
  assert.equal(momentsInput.actionId, 'moments:generate')
  assert.equal(titlesInput.methodId, 'titles')
  assert.equal(momentsInput.methodId, 'moments')
  assert.equal(titlesInput.mode, 'generate')
  assert.equal('targetItemId' in titlesInput, false)
  assert.deepEqual(titlesInput.product, { id: 'p1', label: '春茶礼盒', version: 'v1' })
  assert.deepEqual(titlesInput.persona, { id: 'a1', label: '茶店老板', version: 'v2' })
  assert.equal(titlesInput.goal, 'click')
  assert.equal(titlesInput.goalLabel, '吸引点击')
  assert.equal(titlesInput.platform, 'xiaohongshu')
  assert.equal(titlesInput.projectId, 'project-1')
  assert.equal(titlesInput.spaceId, 'space-1')
  assert.equal(momentsInput.platform, '')

  const rewriteInput = model.buildStudioExecutionInput(titlesConfig, titlesForm, context, {
    mode: 'rewrite',
    targetItemId: 'm1',
    targetText: '只改这一条',
  })
  assert.equal(rewriteInput.mode, 'rewrite')
  assert.equal(rewriteInput.targetItemId, 'm1')
  assert.equal(rewriteInput.targetText, '只改这一条')
})

/* ----------------------------- handoff ----------------------------- */

test('generate handoff carries draft id/version/inputs and only explicit selected items', () => {
  const context = {
    spaceId: 'space-2',
    projectId: 'project-2',
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
  }
  const scopeKey = draftStore.studioScopeKey('titles', context)
  const form = {
    ...model.createDefaultForm(titlesConfig, context),
    topic: '春季上新',
    productRefId: 'p1',
    personaRefId: 'a1',
    personaText: '口吻克制',
    goal: 'click',
    platform: 'xiaohongshu',
    params: { count: '8', tone: 'warm', constraints: '不超过 20 字' },
  }
  const items = [item('m1', '第一条手写标题'), item('e1', '执行返回标题', 'execution'), item('m2', '   ')]
  const handoff = model.buildStudioHandoff({
    config: titlesConfig,
    form,
    items,
    context,
    scopeKey,
    revision: 4,
    mode: 'generate',
  })
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'titles')
  assert.equal(handoff.presetId, 'content-creation')
  assert.equal(handoff.methodId, 'titles')
  assert.equal(handoff.mode, 'generate')
  assert.equal(handoff.draftId, `studio:${scopeKey}`)
  assert.equal(handoff.version, 4)
  assert.equal(handoff.projectId, 'project-2')
  assert.equal(handoff.spaceId, 'space-2')
  assert.deepEqual(handoff.items, [
    { id: 'm1', text: '第一条手写标题' },
    { id: 'e1', text: '执行返回标题' },
  ])
  assert.deepEqual(handoff.selectedItemIds, ['m1', 'e1'])
  assert.equal(handoff.targetItemId, null)
  for (const needle of [
    '【爆款标题 · 草稿】',
    '主题：春季上新',
    '产品：春茶礼盒（v1）',
    '人设：茶店老板（v2）',
    '目标：吸引点击',
    '目标平台：小红书',
    '候选数量：8 条',
    '语气：亲切',
    '额外限制：不超过 20 字',
    '1. 第一条手写标题',
    '2. 执行返回标题',
    '未保存到正式数据',
  ]) {
    assert.ok(handoff.draftText.includes(needle), `handoff missing ${needle}`)
  }
  assert.equal(handoff.draftText.includes('发布成功'), false)
})

test('moments rewrite handoff excludes every other draft and requires a selected item', () => {
  const context = { spaceId: 'space-3', projectId: 'project-3' }
  const scopeKey = draftStore.studioScopeKey('moments', context)
  const form = {
    ...model.createDefaultForm(momentsConfig, context),
    topic: '今天想说什么',
    params: { style: 'casual', length: 'short', schedule: '周四晚 8 点' },
  }
  const target = item('m1', '要改写的这一条朋友圈')
  const other = item('m2', '不能带出去的另一条草稿')
  const handoff = model.buildStudioHandoff({
    config: momentsConfig,
    form,
    items: [target, other],
    context,
    scopeKey,
    revision: 9,
    mode: 'rewrite',
    targetItem: target,
  })
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.methodId, 'moments')
  assert.equal(handoff.targetItemId, 'm1')
  assert.deepEqual(handoff.items, [{ id: 'm1', text: '要改写的这一条朋友圈' }])
  assert.deepEqual(handoff.selectedItemIds, ['m1'])
  assert.ok(handoff.draftText.includes('要改写的这一条朋友圈'))
  assert.equal(handoff.draftText.includes('不能带出去的另一条草稿'), false)
  assert.equal(handoff.draftText.includes('今天想说什么'), false, 'rewrite handoff sends only the selected draft context')
  assert.ok(handoff.draftText.includes('风格：轻松'))
  assert.ok(handoff.draftText.includes('篇幅：短'))

  assert.throws(
    () =>
      model.buildStudioHandoff({
        config: momentsConfig,
        form,
        items: [target],
        context,
        scopeKey,
        revision: 9,
        mode: 'rewrite',
      }),
    /改写草稿交接缺少选中的草稿内容/,
  )
})

/* --------------------------- draft store --------------------------- */

test('in-memory draft store isolates space/project/page scopes and clones values', () => {
  draftStore.clearStudioDraftMemory()
  const contextA = { spaceId: 's1', projectId: 'p1' }
  const contextB = { spaceId: 's1', projectId: 'p2' }
  const contextC = { spaceId: 's2', projectId: 'p1' }
  const keyA = draftStore.studioScopeKey('titles', contextA)
  const keyB = draftStore.studioScopeKey('titles', contextB)
  const keyC = draftStore.studioScopeKey('titles', contextC)
  const keyMoments = draftStore.studioScopeKey('moments', contextA)
  assert.equal(new Set([keyA, keyB, keyC, keyMoments]).size, 4)

  const state = model.createInitialStudioState(titlesConfig, contextA)
  state.form.topic = 'A 的草稿'
  state.items.push(item('m1', 'A 的条目'))
  draftStore.writeStudioDraft(keyA, state)
  assert.equal(draftStore.hasStudioDraft(keyA), true)
  assert.equal(draftStore.hasStudioDraft(keyB), false)

  const readBack = draftStore.readStudioDraft(keyA)
  assert.equal(readBack.form.topic, 'A 的草稿')
  readBack.form.topic = '外部修改'
  readBack.form.params.count = '3'
  readBack.items[0].text = '外部改条目'
  const secondRead = draftStore.readStudioDraft(keyA)
  assert.equal(secondRead.form.topic, 'A 的草稿')
  assert.equal(secondRead.form.params.count, '5')
  assert.equal(secondRead.items[0].text, 'A 的条目')

  draftStore.clearStudioDraftMemory()
  assert.equal(draftStore.readStudioDraft(keyA), null)
})

/* --------------------------- clipboard --------------------------- */

function fakeDocument(execResult) {
  const calls = { removed: false, appended: false, exec: [] }
  const area = {
    value: '',
    style: {},
    attrs: {},
    setAttribute(name, value) {
      this.attrs[name] = value
    },
    select() {},
    setSelectionRange() {},
    remove() {
      calls.removed = true
    },
  }
  return {
    area,
    calls,
    doc: {
      createElement() {
        return area
      },
      body: {
        appendChild() {
          calls.appended = true
        },
        removeChild() {
          calls.removed = true
        },
      },
      execCommand(command) {
        calls.exec.push(command)
        return execResult
      },
    },
  }
}

test('clipboard helper copies for real, falls back, and reports honest failure', async () => {
  const emptyResult = await clipboard.copyTextToClipboard('')
  assert.equal(emptyResult.ok, false)
  assert.match(emptyResult.error, /没有可复制的内容/)

  let written = ''
  const viaClipboard = await clipboard.copyTextToClipboard('复制我', {
    clipboard: {
      writeText: async (text) => {
        written = text
      },
    },
    document: null,
  })
  assert.equal(viaClipboard.ok, true)
  assert.equal(viaClipboard.method, 'clipboard')
  assert.equal(written, '复制我')

  const fallback = fakeDocument(true)
  const viaExec = await clipboard.copyTextToClipboard('复制我', {
    clipboard: {
      writeText: async () => {
        throw new Error('denied')
      },
    },
    document: fallback.doc,
  })
  assert.equal(viaExec.ok, true)
  assert.equal(viaExec.method, 'execCommand')
  assert.equal(fallback.area.value, '复制我')
  assert.equal(fallback.calls.appended, true)
  assert.equal(fallback.calls.removed, true)
  assert.deepEqual(fallback.calls.exec, ['copy'])
  assert.equal(fallback.area.attrs.readonly, '')

  const failed = fakeDocument(false)
  const failedResult = await clipboard.copyTextToClipboard('复制我', {
    clipboard: null,
    document: failed.doc,
  })
  assert.equal(failedResult.ok, false)
  assert.match(failedResult.error, /手动选择文本/)
  assert.equal(failed.calls.removed, true)

  const noEnv = await clipboard.copyTextToClipboard('复制我', { clipboard: null, document: null })
  assert.equal(noEnv.ok, false)
  assert.match(noEnv.error, /手动选择文本/)
})

/* --------------------------- connection + execution --------------------------- */

function makeAdapter(overrides = {}) {
  return {
    id: 'fake-adapter',
    status: () => ({ state: 'ready' }),
    submit: async () => ({ status: 'completed', items: [{ text: '结果一' }] }),
    ...overrides,
  }
}

test('connection view only reports connected for a ready adapter and rechecks safely', () => {
  const missing = execution.readStudioConnection(undefined)
  assert.equal(missing.connected, false)
  assert.equal(missing.label, '未连接 AI 执行')
  assert.match(missing.detail, /带到 AI 对话/)

  const throwing = execution.readStudioConnection(
    makeAdapter({
      status: () => {
        throw new Error('boom')
      },
    }),
  )
  assert.equal(throwing.connected, false)
  assert.equal(throwing.label, '未连接 AI 执行')
  assert.match(throwing.detail, /状态读取失败/)

  const unavailable = execution.readStudioConnection(
    makeAdapter({ status: () => ({ state: 'unavailable', reason: '未授权当前空间' }) }),
  )
  assert.equal(unavailable.connected, false)
  assert.equal(unavailable.label, '未连接 AI 执行')
  assert.ok(unavailable.detail.includes('未授权当前空间'))

  const unconfigured = execution.readStudioConnection(makeAdapter({ status: () => ({ state: 'unconfigured' }) }))
  assert.equal(unconfigured.connected, false)
  assert.match(unconfigured.detail, /尚未配置/)

  const ready = execution.readStudioConnection(makeAdapter())
  assert.equal(ready.connected, true)
  assert.equal(ready.label, '已连接 AI 执行')
})

test('outcome normalization never turns empty, accepted or failed results into fake content', () => {
  const completed = execution.normalizeStudioOutcome(
    {
      status: 'completed',
      receiptId: 'r1',
      items: [{ text: ' 标题一 ' }, '标题二', { text: '标题一' }, { text: '   ' }],
    },
    'generate',
  )
  assert.equal(completed.kind, 'completed')
  assert.deepEqual(completed.items.map((entry) => entry.text), ['标题一', '标题二'])
  assert.equal(completed.receiptId, 'r1')

  const textOnly = execution.normalizeStudioOutcome({ status: 'completed', text: '只有 text 的结果' }, 'generate')
  assert.equal(textOnly.kind, 'completed')
  assert.deepEqual(textOnly.items.map((entry) => entry.text), ['只有 text 的结果'])

  const empty = execution.normalizeStudioOutcome({ status: 'completed', items: [], text: '  ' }, 'generate')
  assert.equal(empty.kind, 'failed')
  assert.match(empty.message, /没有可用的文本内容/)
  assert.equal(empty.items.length, 0)

  const accepted = execution.normalizeStudioOutcome({ status: 'accepted', receiptId: 'r2', items: [{ text: '不能提前出现' }] }, 'generate')
  assert.equal(accepted.kind, 'accepted')
  assert.equal(accepted.items.length, 0)
  assert.equal(accepted.receiptId, 'r2')
  assert.match(accepted.message, /不会显示虚构进度/)

  const processing = execution.normalizeStudioOutcome({ status: 'processing' }, 'generate')
  assert.equal(processing.kind, 'processing')
  assert.equal(processing.items.length, 0)

  const rewrite = execution.normalizeStudioOutcome({ status: 'completed', text: '更自然的版本' }, 'rewrite')
  assert.equal(rewrite.kind, 'completed')
  assert.equal(rewrite.text, '更自然的版本')

  const rewriteEmpty = execution.normalizeStudioOutcome({ status: 'completed' }, 'rewrite')
  assert.equal(rewriteEmpty.kind, 'failed')
  assert.match(rewriteEmpty.message, /没有可用的改写内容/)

  const failed = execution.normalizeStudioOutcome({ status: 'failed', error: 'bad\nrequest' }, 'generate')
  assert.equal(failed.kind, 'failed')
  assert.match(failed.message, /执行失败：bad request/)
  assert.equal(failed.items.length, 0)

  const rejected = execution.normalizeStudioOutcome({ status: 'rejected', message: 'no permission' }, 'generate')
  assert.equal(rejected.kind, 'failed')
  assert.match(rejected.message, /no permission/)

  const unknown = execution.normalizeStudioOutcome({ status: 'weird' }, 'generate')
  assert.equal(unknown.kind, 'failed')
  assert.ok(execution.normalizeStudioOutcome(null, 'generate').kind === 'failed')
})

test('runStudioExecution calls only the authorized adapter, handles errors, timeout and cancellation', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = () => {
    throw new Error('studio module must not touch the network')
  }
  try {
    const calls = []
    const adapter = makeAdapter({
      submit: async (input, options) => {
        calls.push({ input, options })
        return { status: 'completed', receiptId: 'r1', items: [{ text: '真实返回一' }, { text: '真实返回二' }] }
      },
    })
    const input = model.buildStudioExecutionInput(
      titlesConfig,
      { ...model.createDefaultForm(titlesConfig), topic: '主题' },
    )
    const completed = await execution.runStudioExecution(adapter, input, { timeoutMs: 500 })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].input.actionId, `${input.pageId}:${input.mode}`)
    assert.equal(calls[0].input.methodId, 'titles')
    assert.equal(calls[0].options.timeoutMs, 500)
    assert.equal(calls[0].options.signal instanceof AbortSignal, true)
    assert.equal(completed.kind, 'completed')
    assert.deepEqual(completed.items.map((entry) => entry.text), ['真实返回一', '真实返回二'])

    const syncThrow = await execution.runStudioExecution(
      makeAdapter({
        submit: () => {
          throw new Error('sync boom')
        },
      }),
      input,
      { timeoutMs: 500 },
    )
    assert.equal(syncThrow.kind, 'failed')
    assert.match(syncThrow.message, /sync boom/)

    const asyncReject = await execution.runStudioExecution(
      makeAdapter({ submit: async () => Promise.reject(new Error('async boom')) }),
      input,
      { timeoutMs: 500 },
    )
    assert.equal(asyncReject.kind, 'failed')
    assert.match(asyncReject.message, /async boom/)

    // Adapter that ignores abort must still settle promptly at the timeout.
    let timedSignal = null
    const started = Date.now()
    const timedOut = await execution.runStudioExecution(
      makeAdapter({
        submit: (_input, options) => {
          timedSignal = options.signal
          return new Promise(() => {})
        },
      }),
      input,
      { timeoutMs: 30 },
    )
    assert.ok(Date.now() - started < 1000)
    assert.equal(timedOut.kind, 'timeout')
    assert.match(timedOut.message, /执行超时/)
    assert.equal(timedSignal.aborted, true)
    assert.equal(timedOut.items.length, 0)

    // External cancel resolves immediately even when the adapter never settles.
    const controller = new AbortController()
    let abortedAfterCancel = false
    const pending = execution.runStudioExecution(
      makeAdapter({
        submit: (_input, options) => {
          options.signal.addEventListener('abort', () => {
            abortedAfterCancel = true
          })
          return new Promise(() => {})
        },
      }),
      input,
      { timeoutMs: 5000, signal: controller.signal },
    )
    setTimeout(() => controller.abort(), 10)
    const cancelled = await pending
    assert.equal(cancelled.kind, 'cancelled')
    assert.match(cancelled.message, /已取消/)
    assert.equal(abortedAfterCancel, true)

    let calledAfterAbort = 0
    const alreadyAborted = new AbortController()
    alreadyAborted.abort()
    const immediate = await execution.runStudioExecution(
      makeAdapter({
        submit: async () => {
          calledAfterAbort += 1
          return { status: 'completed' }
        },
      }),
      input,
      { timeoutMs: 500, signal: alreadyAborted.signal },
    )
    assert.equal(immediate.kind, 'cancelled')
    assert.equal(calledAfterAbort, 0)

    // A late adapter resolution after timeout must not overwrite the timeout state.
    let resolveLate
    const late = execution.runStudioExecution(
      makeAdapter({
        submit: () =>
          new Promise((resolvePromise) => {
            resolveLate = resolvePromise
          }),
      }),
      input,
      { timeoutMs: 20 },
    )
    const lateResult = await late
    assert.equal(lateResult.kind, 'timeout')
    resolveLate({ status: 'completed', items: [{ text: '晚到内容' }] })
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 10))
    assert.equal(lateResult.kind, 'timeout')
    assert.equal(lateResult.items.length, 0)

    assert.equal(execution.resolveExecutionTimeout(undefined), 45000)
    assert.equal(execution.resolveExecutionTimeout({ executionTimeoutMs: 1234 }), 1234)
    assert.equal(execution.resolveExecutionTimeout({ executionTimeoutMs: -1 }), 45000)
  } finally {
    globalThis.fetch = originalFetch
  }
})

/* --------------------------- handoff runner --------------------------- */

test('runStudioHandoff only calls the host callback once and reports done/error/timeout honestly', async () => {
  const context = { spaceId: 'space-h', projectId: 'project-h' }
  const scopeKey = draftStore.studioScopeKey('titles', context)
  const form = { ...model.createDefaultForm(titlesConfig), topic: '主题' }
  const handoff = model.buildStudioHandoff({
    config: titlesConfig,
    form,
    items: [item('m1', '手写草稿')],
    context,
    scopeKey,
    revision: 2,
  })

  const missing = await execution.runStudioHandoff(undefined, handoff)
  assert.equal(missing.kind, 'error')
  assert.match(missing.message, /宿主未提供「带到 AI 对话」入口/)
  assert.match(missing.message, /草稿已保留/)

  let callbackCount = 0
  let received = null
  const done = await execution.runStudioHandoff(
    async (payload) => {
      callbackCount += 1
      received = payload
    },
    handoff,
  )
  assert.equal(done.kind, 'done')
  assert.equal(callbackCount, 1)
  assert.equal(received.draftId, handoff.draftId)
  assert.equal(received.draftText, handoff.draftText)
  assert.match(done.message, /官方对话/)
  assert.match(done.message, /不会自动发送/)

  const failed = await execution.runStudioHandoff(async () => {
    throw new Error('host refused')
  }, handoff)
  assert.equal(failed.kind, 'error')
  assert.match(failed.message, /交给宿主失败：host refused/)
  assert.match(failed.message, /草稿已保留/)

  const syncThrow = await execution.runStudioHandoff(() => {
    throw new Error('sync refused')
  }, handoff)
  assert.equal(syncThrow.kind, 'error')
  assert.match(syncThrow.message, /sync refused/)

  let timedCallbackCount = 0
  const started = Date.now()
  const timedOut = await execution.runStudioHandoff(
    () => {
      timedCallbackCount += 1
      return new Promise(() => {})
    },
    handoff,
    { timeoutMs: 25 },
  )
  assert.ok(Date.now() - started < 1000)
  assert.equal(timedOut.kind, 'timeout')
  assert.equal(timedCallbackCount, 1)
  assert.match(timedOut.message, /交给宿主超时/)
  assert.match(timedOut.message, /草稿已保留/)
})

/* --------------------------- SSR tests --------------------------- */

test('SSR disconnected Titles page is honest, editable, accessible and has no fake samples', () => {
  const html = renderLegacy('titles', { pageId: 'titles', context: freshContext() })
  assert.ok(html.includes('data-no996-studio-root=""'))
  assert.ok(html.includes('data-studio-page="titles"'))
  assert.ok(html.includes('data-studio-connected="false"'))
  assert.ok(html.includes('未连接 AI 执行'))
  assert.ok(html.includes('已连接 AI 执行') === false)
  assert.ok(html.includes('data-studio-connection="disconnected"'))
  // Primary action is the explicit handoff, not a fake generate.
  assert.ok(html.includes('data-studio-primary=""'))
  assert.ok(html.includes('data-studio-action="handoff"'))
  assert.ok(html.includes('带到 AI 对话'))
  assert.equal(html.includes('data-studio-action="generate"'), false)
  assert.ok(html.includes('data-studio-action-hint=""'))
  // Editable core inputs: topic, product, persona, goal (required for the lead's requirement).
  for (const field of ['topic', 'product-text', 'persona-text', 'goal', 'platform']) {
    assert.ok(html.includes(`data-studio-field="${field}"`), `missing editable field ${field}`)
  }
  assert.ok(html.includes('data-studio-ref-empty="product"'))
  assert.ok(html.includes('data-studio-ref-empty="persona"'))
  assert.equal(/data-studio-field="topic"[^>]*disabled/.test(html), false)
  assert.ok(html.includes('必填'))
  // Secondary parameters are collapsed by default.
  assert.ok(html.includes('data-studio-disclosure=""'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.equal(/data-studio-params=""[^>]*hidden=""/.test(html) || /hidden=""[^>]*data-studio-params=""/.test(html), true)
  for (const param of ['count', 'tone', 'constraints']) {
    assert.ok(html.includes(`data-studio-param="${param}"`))
  }
  // Honest result area: no fabricated items, no sample candidates, no progress/success claims.
  assert.ok(html.includes('data-studio-empty=""'))
  assert.equal(html.includes('data-studio-item="'), false)
  assert.ok(html.includes('仅内存草稿'))
  assert.ok(html.includes('未保存到正式数据'))
  assert.ok(html.includes('刷新或关闭后丢失'))
  for (const forbidden of ['已生成', '生成成功', '发布成功', '已发布', '生成中', '已完成', '进度 100', 'data-studio-rewrite-start']) {
    assert.equal(html.includes(forbidden), false, `unexpected fake state: ${forbidden}`)
  }
  // Focus/keyboard markers.
  assert.ok(html.includes('aria-live="polite"'))
  assert.ok(html.includes('role="status"'))
  assert.ok(html.includes('data-studio-copy=') === false)
})

test('SSR disconnected Moments page exposes its own form and honest plan-only copy', () => {
  const html = renderLegacy('moments', { pageId: 'moments', context: freshContext() })
  assert.ok(html.includes('data-studio-page="moments"'))
  assert.ok(html.includes('未连接 AI 执行'))
  assert.ok(html.includes('今天想说什么'))
  assert.ok(html.includes('发圈目标'))
  assert.ok(html.includes('带到 AI 对话'))
  assert.equal(html.includes('data-studio-action="generate"'), false)
  assert.equal(html.includes('生成朋友圈草稿'), false, 'disconnected page must not show generate as primary')
  assert.ok(html.includes('data-studio-field="topic"'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.ok(html.includes('data-studio-param="style"'))
  assert.ok(html.includes('data-studio-param="length"'))
  assert.ok(html.includes('data-studio-param="schedule"'))
  assert.ok(html.includes('不会自动排期或发布'))
  assert.ok(html.includes('data-studio-empty=""'))
  assert.equal(html.includes('data-studio-rewrite-start'), false)
  for (const forbidden of ['发布成功', '已发布', '已排期', '排期成功', '自然一点', 'data-studio-item="']) {
    assert.equal(html.includes(forbidden), false, `unexpected moments claim: ${forbidden}`)
  }
})

test('SSR connected vs unavailable adapters switch the primary action honestly', () => {
  const readyAdapter = makeAdapter()
  const titlesHtml = renderLegacy('titles', {
    pageId: 'titles',
    context: freshContext({ execution: readyAdapter }),
  })
  assert.ok(titlesHtml.includes('data-studio-connected="true"'))
  assert.ok(titlesHtml.includes('已连接 AI 执行'))
  assert.equal(titlesHtml.includes('未连接 AI 执行'), false)
  assert.ok(titlesHtml.includes('data-studio-action="generate"'))
  assert.ok(titlesHtml.includes('data-studio-handoff-secondary=""'))
  assert.ok(titlesHtml.includes('生成标题'))
  assert.ok(titlesHtml.includes('带到 AI 对话'))
  assert.equal(titlesHtml.includes('data-studio-item="'), false)

  const momentsHtml = renderLegacy('moments', {
    pageId: 'moments',
    context: freshContext({ execution: readyAdapter }),
  })
  assert.ok(momentsHtml.includes('data-studio-connected="true"'))
  assert.ok(momentsHtml.includes('生成朋友圈草稿'))

  const unavailableHtml = renderLegacy('titles', {
    pageId: 'titles',
    context: freshContext({
      execution: makeAdapter({ status: () => ({ state: 'unavailable', reason: '当前空间未授权执行' }) }),
    }),
  })
  assert.ok(unavailableHtml.includes('data-studio-connected="false"'))
  assert.ok(unavailableHtml.includes('未连接 AI 执行'))
  assert.ok(unavailableHtml.includes('当前空间未授权执行'))
  assert.equal(unavailableHtml.includes('data-studio-action="generate"'), false)

  const throwingHtml = renderLegacy('titles', {
    pageId: 'titles',
    context: freshContext({
      execution: makeAdapter({
        status: () => {
          throw new Error('boom')
        },
      }),
    }),
  })
  assert.ok(throwingHtml.includes('未连接 AI 执行'))
  assert.ok(throwingHtml.includes('状态读取失败'))
})

test('SSR all 17 registered pages render their own workspace, not a placeholder', () => {
  const planned = pagesModule.STUDIO_PAGES.filter((page) => page.status === 'planned')
  assert.equal(planned.length, 0)
  for (const page of pagesModule.STUDIO_PAGES) {
    const html = renderHost({ pageId: page.pageId, context: freshContext(), injectStyle: false })
    assert.ok(html.includes('data-no996-studio-root=""'), `${page.pageId} missing root`)
    // `position` is merged into 产品中心; old links render the product-hub workspace.
    const renderedPageId = page.pageId === 'position' ? 'product-hub' : page.pageId
    assert.ok(html.includes(`data-studio-page="${renderedPageId}"`), `${page.pageId} missing page marker`)
    assert.ok(html.includes(page.label === '产品定位' ? '产品中心' : page.label), `${page.pageId} missing label`)
    assert.equal(html.includes('data-studio-placeholder="true"'), false, `${page.pageId} must not be a placeholder`)
    assert.equal(/已生成.*结果|已保存到当前空间/.test(html), false, `${page.pageId} must not claim completed AI work without an adapter`)
  }
})

test('SSR directory lists all 17 ready pages without fake entries', () => {
  const html = renderHost({ pageId: null, context: freshContext() })
  assert.ok(html.includes('data-studio-directory=""'))
  // 17 registered pages, 16 visible nav entries after merging 产品定位 into 产品中心.
  assert.ok(html.includes('data-studio-ready-count="16"'))
  assert.ok(html.includes('data-studio-planned-count="0"'))
  assert.ok(html.includes('共 16 个创作页，均已装配本地草稿'))
  for (const page of pagesModule.STUDIO_NAV_PAGES) {
    assert.ok(html.includes(`data-studio-page-entry="${page.pageId}"`), `directory missing ${page.pageId}`)
    assert.ok(html.includes(page.label), `directory missing label ${page.label}`)
  }
  assert.equal(html.includes('data-studio-page-entry="position"'), false, 'position nav merged into product-hub')
  assert.ok(html.includes('data-studio-page-status="ready"'))
  assert.equal(html.includes('data-studio-page-status="planned"'), false)
  assert.ok(html.includes('全部 16 个创作页已装配'))
  // Without onSelectPage, entries are not fake buttons.
  assert.equal(/<button[^>]*data-studio-page-entry=/.test(html), false)

  const clickable = renderHost({
    pageId: null,
    actions: { onSelectPage: () => {} },
    context: freshContext(),
  })
  assert.ok(/<button[^>]*data-studio-page-entry="titles"/.test(clickable))
  assert.ok(/<button[^>]*data-studio-page-entry="posters"/.test(clickable))
})

test('SSR unknown page id renders an honest missing panel and never throws', () => {
  const html = renderHost({ pageId: 'not-a-page', actions: { onBack: () => {} } })
  assert.ok(html.includes('data-studio-missing=""'))
  assert.ok(html.includes('没有名为「not-a-page」的创作页'))
  assert.ok(html.includes('data-studio-back=""'))
  assert.equal(html.includes('data-studio-form'), false)
})

test('SSR populated in-memory drafts restore per scope and show edits/versions honestly', () => {
  const context = freshContext({
    projectId: 'project-a',
    projectName: '春茶上新',
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
  })
  const otherProject = { ...context, projectId: 'project-b', projectName: '另一项目' }
  seedDraft('titles', context, (state) => {
    const form = {
      ...model.createDefaultForm(titlesConfig, context),
      topic: '春季新茶',
      productRefId: 'p1',
      personaRefId: 'a1',
      goal: 'click',
      platform: 'xiaohongshu',
    }
    const items = [
      { id: 'm1', text: '手写标题一', origin: 'manual', updatedAt: 1 },
      { id: 'e1', text: '执行返回标题', origin: 'execution', receiptId: 'r1', updatedAt: 2 },
    ]
    return {
      form,
      items,
      versions: [model.createStudioVersion(form, items, 1, 1700000000000)],
      revision: 3,
    }
  })

  const html = renderLegacy('titles', {
    pageId: 'titles',
    context,
    actions: { onBack: () => {} },
  })
  assert.ok(html.includes('data-studio-item="m1"'))
  assert.ok(html.includes('data-studio-item="e1"'))
  assert.ok(html.includes('data-studio-origin="manual"'))
  assert.ok(html.includes('data-studio-origin="execution"'))
  assert.ok(html.includes('手写'))
  assert.ok(html.includes('执行结果'))
  assert.ok(html.includes('手写标题一'))
  assert.ok(html.includes('执行返回标题'))
  assert.ok(html.includes('data-studio-copy="m1"'))
  assert.ok(html.includes('data-studio-copy="e1"'))
  assert.ok(html.includes('data-studio-delete="m1"'))
  assert.ok(html.includes('data-studio-save-version=""'))
  assert.ok(html.includes('data-studio-version="ver-'))
  assert.ok(html.includes('版本 1'))
  assert.ok(html.includes('data-studio-restore-version="ver-'))
  assert.equal(html.includes('data-studio-restore-confirm'), false, 'overwrite confirmation appears only after request')
  assert.equal(html.includes('data-studio-empty=""'), false)
  assert.ok(html.includes('data-studio-back=""'))
  assert.ok(html.includes('项目：春茶上新'))
  assert.ok(html.includes('data-studio-ref="product"'))
  assert.ok(html.includes('已引用：春茶礼盒（v1）'))
  assert.ok(html.includes('data-studio-ref="persona"'))
  assert.ok(html.includes('已引用：茶店老板（v2）'))
  assert.ok(html.includes('value="春季新茶"') || html.includes('>春季新茶</textarea>'))
  assert.equal(html.includes('value="p1"'), true)
  assert.equal(html.includes('未连接 AI 执行'), true)
  // Restored title input must remain user-editable.
  assert.ok(html.includes('data-studio-field="topic"'))

  // Other projects/spaces must not see project A's draft.
  const otherHtml = renderLegacy('titles', { pageId: 'titles', context: otherProject, actions: { onBack: () => {} } })
  assert.equal(otherHtml.includes('手写标题一'), false)
  assert.equal(otherHtml.includes('data-studio-item="'), false)
  assert.ok(otherHtml.includes('data-studio-empty=""'))
  assert.ok(otherHtml.includes('项目：另一项目'))

  const otherSpaceHtml = renderLegacy('titles', { pageId: 'titles', context: { ...context, spaceId: `${context.spaceId}-other` } })
  assert.equal(otherSpaceHtml.includes('手写标题一'), false)

  // Moments with items shows the rewrite trigger, but no fake proposal yet.
  const momentsContext = freshContext({ projectId: 'moments-project' })
  seedDraft('moments', momentsContext, (state) => ({
    ...state,
    form: { ...state.form, topic: '朋友圈主题' },
    items: [{ id: 'mm1', text: '朋友圈手写草稿', origin: 'manual', updatedAt: 1 }],
    revision: 1,
  }))
  const momentsHtml = renderLegacy('moments', { pageId: 'moments', context: momentsContext })
  assert.ok(momentsHtml.includes('data-studio-rewrite-start="mm1"'))
  assert.ok(momentsHtml.includes('自然一点'))
  assert.ok(momentsHtml.includes('朋友圈手写草稿'))
  assert.equal(momentsHtml.includes('data-studio-rewrite-proposal'), false)
  assert.equal(momentsHtml.includes('data-studio-rewrite-handoff=""'), false)
})

/* --------------------------- exports + static boundaries --------------------------- */

test('module exports the stable integration surface and bundles only its own files', () => {
  const exp = studioUi.exports
  for (const name of [
    'STUDIO_PAGES',
    'STUDIO_GROUPS',
    'STUDIO_PAGE_IDS',
    'READY_STUDIO_PAGE_IDS',
    'CONTENT_CREATION_PRESET',
    'STUDIO_METHODS',
    'StudioHost',
    'StudioFrame',
    'StudioPage',
    'StudioWorkspace',
    'StudioPlaceholder',
    'StudioIcon',
    'TitlesStudio',
    'MomentsStudio',
    'StudioDirectory',
    'STUDIOS_CSS',
    'useStudioStyle',
    'getStudioPage',
    'findStudioPage',
    'getStudioMethodConfig',
    'buildStudioHandoff',
    'buildStudioExecutionInput',
    'validateStudioForm',
    'hydrateStudioState',
    'addManualDraftItem',
    'appendExecutionItems',
    'createStudioVersion',
    'readStudioConnection',
    'runStudioExecution',
    'runStudioHandoff',
    'normalizeStudioOutcome',
    'copyTextToClipboard',
    'studioScopeKey',
    'readStudioDraft',
    'writeStudioDraft',
    'clearStudioDraftMemory',
  ]) {
    assert.ok(name in exp, `missing export ${name}`)
  }
  assert.equal(exp.STUDIO_PAGES.length, 17)
  assert.equal(typeof exp.StudioHost, 'function')
  assert.equal(typeof exp.StudioFrame, 'function')
  assert.equal(typeof exp.TitlesStudio, 'function')
  assert.equal(typeof exp.MomentsStudio, 'function')
  assert.equal(typeof exp.STUDIOS_CSS, 'string')
  assert.ok(exp.STUDIOS_CSS.includes('.no996-studio'))
  assert.ok(exp.STUDIOS_CSS.includes('body[data-ds-dark-theme]'))
  assert.ok(exp.STUDIOS_CSS.includes(':focus-visible'))
  assert.ok(exp.STUDIOS_CSS.includes('prefers-reduced-motion'))
  assert.ok(studioUi.inputs.length >= 10)
  for (const input of studioUi.inputs) {
    const allowed = input.startsWith(`${STUDIOS_DIR}/`) ||
      input.startsWith('node_modules/lucide-react/') ||
      input.startsWith('node_modules/zod/') || // shared panel-contract schemas
      input.startsWith('shared/') ||
      input === 'plugins/workbench-brand/src/client/studio-knowledge.ts' ||
      input.startsWith('plugins/workbench-brand/src/client/studio-knowledge/') ||
      input === 'plugins/workbench-brand/src/client/studio-storage.ts' ||
      input === 'plugins/workbench-brand/src/client/stage3/api.ts' ||
      input === 'plugins/workbench-brand/src/client/stage3/providers-api.ts'
    assert.ok(allowed, `unexpected bundled input: ${input}`)
  }
  assert.ok(studioUi.inputs.some((input) => input.endsWith('/studios/restored/titles.tsx')))
  assert.equal(studioUi.inputs.some((input) => input.includes('src/features/')), false)
})

test('studio source files never touch network, model, login, storage or legacy preview code', () => {
  const files = readdirSync(resolve(repoRoot, STUDIOS_DIR), { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx|css)$/.test(entry.name))
    .map((entry) => `${STUDIOS_DIR}/${entry.name}`)
    .sort()
  assert.ok(files.length >= 10)
  const bridgeFile = `${STUDIOS_DIR}/studio-execution-bridge.ts`
  assert.ok(files.includes(bridgeFile))
  const combined = files.filter((file) => file !== bridgeFile).map((file) => read(file)).join('\n')
  const bridgeSource = read(bridgeFile)
  assert.equal(/localStorage|sessionStorage|fetch\(|XMLHttpRequest|new Function|src\/features\//.test(bridgeSource), false,
    'official execution bridge must not use browser storage, direct fetch, dynamic code or legacy preview')

  for (const forbidden of [
    'fetch(',
    'XMLHttpRequest',
    'WebSocket',
    'EventSource',
    'sendBeacon',
    'localStorage',
    'sessionStorage',
    'document.cookie',
    'window.open',
    'location.href',
    'createRoot',
    'dangerouslySetInnerHTML',
    '.innerHTML',
    'eval(',
    'new Function',
    '@deepseek-ai/',
    'src/features/',
    'llm/',
  ]) {
    assert.equal(combined.includes(forbidden), false, `forbidden surface in studios: ${forbidden}`)
  }

  const pageSource = read(`${STUDIOS_DIR}/StudioPage.tsx`)
  for (const needle of [
    'submittingRef.current',
    'handingRef.current',
    'rewriteRef.current',
    'readStudioConnection(adapter)',
    'runStudioExecution',
    'runStudioHandoff',
    'buildStudioHandoff',
    'buildStudioExecutionInput',
    'cancelRef.current?.abort()',
    'rewriteCancelRef.current?.abort()',
    'writeStudioDraft(scopeKey, localRef.current)',
    'key={scopeKey}',
    'data-studio-field="topic"',
    'data-studio-disclosure=""',
    'aria-expanded={paramsOpen}',
    'aria-invalid={errors.topic',
    'role="alert"',
    'aria-live="polite"',
    '带到 AI 对话',
    '未保存到正式数据',
  ]) {
    assert.ok(pageSource.includes(needle), `StudioPage missing ${needle}`)
  }
  assert.ok(pageSource.includes('handleCancel'))
  assert.ok(pageSource.includes('Escape'))
  assert.ok(pageSource.includes('onKeyDown={handleRootKeyDown}'))
  assert.ok(pageSource.includes('handling') === false)
  assert.equal(pageSource.includes('lucide-react'), false)

  const workspaceSource = read(`${STUDIOS_DIR}/StudioWorkspace.tsx`)
  for (const needle of [
    'copyTextToClipboard',
    'data-studio-copy=',
    'data-studio-restore-confirm',
    'data-studio-rewrite-proposal',
    'data-studio-rewrite-handoff-go',
    'data-studio-empty=',
    '仅内存草稿',
    '未保存到正式数据',
    'autoFocus',
    'clearTimeout(copyTimerRef.current)',
    'role="alertdialog"',
    'data-studio-rewrite-start',
    '自然一点',
  ]) {
    assert.ok(workspaceSource.includes(needle), `StudioWorkspace missing ${needle}`)
  }

  const hostSource = read(`${STUDIOS_DIR}/StudioHost.tsx`)
  assert.ok(hostSource.includes('findStudioPage'))
  assert.ok(hostSource.includes('data-studio-directory'))
  assert.ok(hostSource.includes('data-studio-missing'))
  assert.ok(hostSource.includes('StudioPlaceholder'))

  const placeholderSource = read(`${STUDIOS_DIR}/StudioPlaceholder.tsx`)
  assert.ok(placeholderSource.includes('占位 · 尚未接入'))
  assert.ok(placeholderSource.includes('不会生成、提交、保存或发布任何内容'))
  assert.ok(placeholderSource.includes('data-studio-placeholder'))

  const styleSource = read(`${STUDIOS_DIR}/useStudioStyle.ts`)
  assert.ok(styleSource.includes('data-no996-studios'))
  assert.ok(styleSource.includes('ownedNode?.remove()'))
  assert.ok(styleSource.includes('holders = Math.max(0, holders - 1)'))
  assert.ok(styleSource.includes('return acquireStudioStyle()'))

  const clipboardSource = read(`${STUDIOS_DIR}/clipboard.ts`)
  assert.ok(clipboardSource.includes('navigator?.clipboard'))
  assert.ok(clipboardSource.includes("execCommand('copy')"))
  assert.ok(clipboardSource.includes('手动选择文本复制'))
})

test('studios stylesheet stays scoped, theme-aware, responsive and motion-safe', () => {
  const css = read(`${STUDIOS_DIR}/studios.css`)
  assert.equal(css.includes(':root'), false)
  assert.ok(css.includes(':focus-visible'))
  assert.ok(css.includes('body[data-ds-dark-theme] .no996-studio'))
  assert.ok(css.includes('@media (max-width: 860px)'))
  assert.ok(css.includes('@media (max-width: 560px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes('overflow-wrap: anywhere'))
  assert.ok(css.includes('minmax(0, 1fr)'))
  assert.ok(css.includes('.no996-studio__params[hidden]'))
  assert.equal(/transition:\s*all/.test(css), false)
  assert.ok(css.includes('animation: no996-studio-spin'))
  assert.ok(css.includes('animation: none'))

  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const chunks = [...stripped.matchAll(/([^{}]+)\{/g)].map((match) => match[1].trim())
  for (const selector of chunks) {
    if (
      selector.startsWith('@') ||
      selector === 'to' ||
      selector === 'from' ||
      /^\d+%$/.test(selector)
    ) {
      continue
    }
    assert.ok(
      selector.includes('.no996-studio'),
      `stylesheet selector escapes the studio root: ${selector}`,
    )
  }
  const reduceIndex = stripped.indexOf('@media (prefers-reduced-motion: reduce)')
  assert.ok(reduceIndex > 0)
  assert.equal(stripped.slice(0, reduceIndex).includes('!important'), false)
})
