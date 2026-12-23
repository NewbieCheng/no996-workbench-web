/**
 * Visual studio pages tests (product-images, posters, poster-remake,
 * detail-page; migrated for E1 legacy consolidation).
 *
 * The legacy pages/visual.tsx renderer was removed. Pure contracts stay on the
 * shared pages/visual-model.ts module; page coverage now targets the active
 * restored visual pages through StudioHost.
 * Offline only: no DSH launch, no model/image call, no upload, no network, no
 * storage or credentials; only synthetic context references.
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

const model = await import('../../../plugins/workbench-brand/src/client/studios/pages/visual-model.ts')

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

/* ------------------------------ static boundary ------------------------------ */

test('visual pages keep the shared visual model and the restored entries replace the legacy renderer', () => {
  for (const name of [
    'createDefaultProductImagesState',
    'createDefaultPostersState',
    'createDefaultPosterRemakeState',
    'createDefaultDetailState',
    'validateVisualState',
    'hydrateVisualSession',
    'buildVisualHandoff',
  ]) {
    assert.equal(typeof model[name], 'function', `shared visual model keeps ${name}`)
  }

  const restoredSource = read(`${RESTORED_DIR}/visual-studios.tsx`)
  for (const name of [
    'RestoredProductImagesStudio',
    'RestoredPostersStudio',
    'RestoredPosterRemakeStudio',
    'RestoredDetailPageStudio',
  ]) {
    assert.match(restoredSource, new RegExp(`export function ${name}\\(`), `missing restored entry ${name}`)
  }
  assert.ok(restoredSource.includes("from './shared/restored.tsx'"), 'restored visual pages reuse the shared shell')
  assert.ok(studioUi.inputs.some((input) => input.endsWith('/studios/restored/visual-studios.tsx')))
  for (const part of ['config.ts', 'model.ts', 'shell.tsx', 'OutputPane.tsx', 'ReferenceListEditor.tsx']) {
    assert.ok(studioUi.inputs.some((input) => input.endsWith(`/studios/restored/visual/${part}`)), `restored visual module ${part} is bundled`)
  }
  assert.ok(studioUi.inputs.some((input) => input.endsWith('/studios/pages/visual-model.ts')), 'shared visual-model.ts stays bundled')
  for (const removed of ['visual.tsx', 'visual-style.ts']) {
    assert.equal(
      studioUi.inputs.some((input) => input.endsWith(`/studios/pages/${removed}`)),
      false,
      `removed legacy visual file ${removed} must not be bundled`,
    )
  }

  const modelSource = read(`${PAGES_DIR}/visual-model.ts`)
  const modelImports = [...modelSource.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])
  assert.deepEqual(modelImports.sort(), ['../draftStore.ts', '../types.ts'].sort())
  const sources = [
    modelSource,
    restoredSource,
    ...['config.ts', 'model.ts', 'shell.tsx', 'OutputPane.tsx', 'ReferenceListEditor.tsx']
      .map((file) => read(`${RESTORED_DIR}/visual/${file}`)),
  ].join('\n')
  for (const forbidden of [
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /\bEventSource\b/,
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
    /\bFormData\b/,
    /\bFileReader\b/,
    /https?:\/\//,
  ]) {
    assert.equal(forbidden.test(sources), false, `forbidden API present in visual sources: ${forbidden}`)
  }
  assert.match(modelSource, /未连接真实生图/)
  assert.equal(restoredSource.includes('<img'), false)
})

/* ------------------------------ pure model ------------------------------ */

const product = { id: 'p1', label: '春茶礼盒', version: 'v1' }
const materialA = { id: 'm1', label: '同款参考', version: 'v1' }
const materialB = { id: 'm2', label: '同款参考', version: 'v1' }
const materialC = { id: 'm3', label: '产品主图', version: 'v2' }
const richContext = {
  spaceId: 'space-model',
  projectId: 'project-a',
  products: [product],
  materials: [materialA, materialB, materialC],
}

test('defaults, prefill and sanitize only use explicit context and drop revoked refs', () => {
  const images = model.createDefaultProductImagesState({
    ...richContext,
    defaultProductId: 'p1',
    prefill: {
      goal: 'texture',
      productText: '明前采摘',
      params: { ratio: 'landscape', style: 'natural', extra: '浅色背景', keepFeatures: '保留叶片标志' },
    },
  })
  assert.equal(images.productRefId, 'p1')
  assert.equal(images.productText, '明前采摘')
  assert.equal(images.composition, 'texture')
  assert.equal(images.keepFeatures, '保留叶片标志')
  assert.deepEqual(images.params, { ratio: 'landscape', style: 'natural', extra: '浅色背景' })
  assert.deepEqual(images.references, [])

  const posters = model.createDefaultPostersState({
    ...richContext,
    defaultProductId: 'p1',
    prefill: {
      topic: '青柚一夏',
      productRefId: 'missing',
      params: { template: 'split', brandRef: 'm2', ratio: 'square', visual: 'scene', hierarchy: 'product' },
    },
  })
  assert.equal(posters.templateId, 'split')
  assert.equal(posters.topic, '青柚一夏')
  assert.equal(posters.productRefId, 'p1')
  assert.equal(posters.brandRefId, 'm2')
  assert.equal(posters.params.ratio, 'square')
  assert.equal(posters.params.visual, 'scene')
  assert.equal(posters.params.hierarchy, 'product')

  const remake = model.createDefaultPosterRemakeState({
    ...richContext,
    prefill: { topic: '替换成新品', params: { productImageRef: 'm3', scope: 'copy', tone: 'brand' } },
  })
  assert.equal(remake.replaceText, '替换成新品')
  assert.equal(remake.productImageRefId, 'm3')
  assert.equal(remake.params.scope, 'copy')
  assert.equal(remake.params.tone, 'brand')
  assert.deepEqual(remake.references, [])

  const detail = model.createDefaultDetailState({
    ...richContext,
    defaultProductId: 'p1',
    prefill: { goal: 'selling', params: { tone: 'sharp', extra: '先提纲' } },
  })
  assert.equal(detail.structureId, 'selling')
  assert.equal(detail.params.tone, 'sharp')
  assert.equal(detail.params.extra, '先提纲')
  assert.deepEqual(detail.screens, [])

  // Sanitize: unknown params collapse to defaults, revoked material entries
  // and invalid product refs are dropped, same-label materials keep their id.
  const sanitized = model.sanitizePosterRemakeState(
    {
      references: [
        { id: 'r1', kind: 'material', materialId: 'm2', label: '旧名' },
        { id: 'r2', kind: 'material', materialId: 'm2', label: '重复' },
        { id: 'r3', kind: 'note', label: '本地说明不能充当复刻参考' },
        { id: 'r4', kind: 'material', materialId: 'gone', label: '已撤销' },
        { id: 'r5', kind: 'material', materialId: 'm1', label: '同款' },
      ],
      productImageRefId: 'gone',
      replaceText: '替换内容',
      params: { ratio: 'bogus', scope: 'copy', tone: 'brand', extra: 12 },
    },
    richContext,
  )
  assert.deepEqual(
    sanitized.references.map((entry) => [entry.id, entry.kind, entry.materialId]),
    [
      ['r1', 'material', 'm2'],
      ['r5', 'material', 'm1'],
    ],
  )
  assert.equal(sanitized.references[0].label, '同款参考')
  assert.equal(sanitized.productImageRefId, '')
  assert.equal(sanitized.params.ratio, 'portrait')
  assert.equal(sanitized.params.extra, '')

  const screens = model.sanitizeDetailState(
    {
      productRefId: 'p1',
      screens: [
        { id: 's1', role: 'hero', title: '首屏', copy: '开场', needsImage: true },
        { id: 's1', role: 'bogus', title: '重复 id', copy: '', needsImage: false },
        'bad',
        ...Array.from({ length: 15 }, (_, index) => ({ id: `x${index}`, role: 'selling', title: `屏 ${index}` })),
      ],
    },
    richContext,
  )
  assert.equal(screens.screens.length, model.MAX_SCREENS)
  assert.equal(screens.screens[0].id, 's1')
  assert.equal(screens.screens[1].id, 's1-2')
  assert.equal(screens.screens[1].role, 'custom')
  assert.equal(screens.screens[1].needsImage, false)
  assert.equal(screens.screens[2].needsImage, true)
})

test('validation blocks empty required fields and reports long copy instead of truncating silently', () => {
  const emptyImages = model.validateProductImages(model.createDefaultProductImagesState(), {})
  assert.match(emptyImages.product, /请选择产品或填写产品名称/)
  assert.match(emptyImages.composition, /请选择要表现的局部或构图/)
  const badRef = model.validateProductImages(
    {
      ...model.createDefaultProductImagesState(richContext),
      productText: '春茶',
      composition: 'hero',
      references: [{ id: 'r1', kind: 'material', materialId: 'gone', label: 'x' }],
    },
    richContext,
  )
  assert.match(badRef.references, /已失效/)
  assert.equal(
    Object.keys(
      model.validateProductImages(
        {
          ...model.createDefaultProductImagesState(),
          productText: '春茶',
          composition: 'hero',
        },
        contextEmpty(),
      ),
    ).length,
    0,
  )

  function contextEmpty() {
    return { products: [], materials: [] }
  }

  const emptyPosters = model.validatePosters(model.createDefaultPostersState(), richContext)
  assert.match(emptyPosters.template, /请先选择一个模板版式/)
  assert.match(emptyPosters.topic, /请填写海报主题或主标题/)
  assert.match(emptyPosters.product, /请选择产品或填写产品名称/)
  const longPosters = model.validatePosters(
    {
      ...model.createDefaultPostersState(),
      templateId: 'center',
      topic: '标'.repeat(model.MAX_TOPIC + 1),
      productText: '春茶',
      brandRefId: 'gone',
      params: {
        ratio: 'portrait',
        visual: 'product',
        hierarchy: 'title',
        subtitle: '副'.repeat(model.MAX_SUBTITLE + 1),
        badge: '角'.repeat(model.MAX_BADGE + 1),
        extra: '长'.repeat(model.MAX_EXTRA + 1),
      },
    },
    richContext,
  )
  assert.match(longPosters.topic, /主标题请控制在/)
  assert.match(longPosters.brandRef, /品牌素材引用已失效/)
  assert.match(longPosters.subtitle, /副标题请控制在/)
  assert.match(longPosters.badge, /角标请控制在/)
  assert.match(longPosters.extra, /额外要求请控制在/)

  const emptyRemake = model.validatePosterRemake(model.createDefaultPosterRemakeState(), richContext)
  assert.match(emptyRemake.reference, /请先选择至少一张有权使用的参考图/)
  assert.match(emptyRemake.replace, /请填写要替换的内容/)
  const invalidRemake = model.validatePosterRemake(
    {
      ...model.createDefaultPosterRemakeState(richContext),
      references: [{ id: 'r1', kind: 'material', materialId: 'gone', label: 'x' }],
      productImageRefId: 'gone',
      replaceText: '替换',
    },
    richContext,
  )
  assert.match(invalidRemake.reference, /已失效或不可读取/)
  assert.match(invalidRemake.productImage, /产品图引用已失效/)

  const emptyDetail = model.validateDetail(model.createDefaultDetailState(), richContext)
  assert.match(emptyDetail.product, /请选择产品或填写产品名称/)
  assert.match(emptyDetail.screens, /请至少添加一个分屏/)
  const longDetail = model.validateDetail(
    {
      ...model.createDefaultDetailState(richContext),
      productRefId: 'p1',
      screens: [
        { id: 's1', role: 'hero', title: '标'.repeat(model.MAX_SCREEN_TITLE + 1), copy: '', needsImage: true },
        { id: 's2', role: 'spec', title: '', copy: '文'.repeat(model.MAX_SCREEN_COPY + 1), needsImage: false },
        { id: 's3', role: 'custom', title: '', copy: '', needsImage: false },
      ],
    },
    richContext,
  )
  assert.match(longDetail['screen-title:s1'], /第 1 屏标题请控制在/)
  assert.match(longDetail['screen-copy:s2'], /第 2 屏文案请控制在/)
  assert.match(longDetail['screen:s3'], /第 3 屏请填写分屏标题或文案/)
  assert.equal(model.firstVisualErrorKey(longDetail), 'screen-title:s1')

  // Target-screen validation ignores unrelated unfinished screens.
  const targetErrors = model.validateDetailScreenTarget(
    longDetailState(),
    's2',
    richContext,
  )
  assert.deepEqual(Object.keys(targetErrors), [])
  const blankTarget = model.validateDetailScreenTarget(
    {
      ...model.createDefaultDetailState(richContext),
      productRefId: 'p1',
      screens: [{ id: 's1', role: 'hero', title: '', copy: '', needsImage: true }],
    },
    's1',
    richContext,
  )
  assert.match(blankTarget['screen:s1'], /第 1 屏请填写分屏标题或文案/)
  const missingTarget = model.validateDetailScreenTarget(
    { ...model.createDefaultDetailState(richContext), productRefId: 'p1', screens: [] },
    'nope',
    richContext,
  )
  assert.match(missingTarget.screens, /目标分屏不存在/)

  function longDetailState() {
    return {
      ...model.createDefaultDetailState(richContext),
      productRefId: 'p1',
      screens: [
        { id: 's1', role: 'hero', title: '', copy: '', needsImage: true },
        { id: 's2', role: 'selling', title: '第二屏', copy: '第二屏文案', needsImage: true },
        { id: 's3', role: 'spec', title: '', copy: '', needsImage: false },
      ],
    }
  }
})

test('draft text and handoff only carry current refs, screens and honest offline status', () => {
  const images = {
    ...model.createDefaultProductImagesState(richContext),
    productRefId: 'p1',
    productText: '明前采摘',
    composition: 'structure',
    keepFeatures: '保留叶片标志',
    references: [
      { id: 'r1', kind: 'material', materialId: 'm2', label: '同款参考' },
      { id: 'r2', kind: 'note', label: '包装左上绿色叶片' },
    ],
    params: { ratio: 'portrait-4-5', style: 'studio', extra: '不要文字' },
  }
  const imageText = model.buildProductImagesDraftText(images, richContext)
  assert.match(imageText, /产品：春茶礼盒（v1）（补充：明前采摘）/)
  assert.match(imageText, /材质 \/ 纹理特写|关键结构细节/)
  assert.match(imageText, /保留叶片标志/)
  assert.match(imageText, /宿主素材引用 ID：m2/)
  assert.match(imageText, /本地手写说明/)
  assert.match(imageText, /未上传，非官方附件/)
  assert.match(imageText, /未连接真实生图/)
  assert.match(imageText, /刷新|仅内存/)
  const imageHandoff = model.buildVisualHandoff({
    pageId: 'product-images',
    state: images,
    context: richContext,
    scopeKey: 'scope-1',
    revision: 3,
  })
  assert.equal(imageHandoff.kind, 'no996-studio-handoff')
  assert.equal(imageHandoff.pageId, 'product-images')
  assert.equal(imageHandoff.presetId, 'visual-design')
  assert.equal(imageHandoff.methodId, 'product-images')
  assert.equal(imageHandoff.mode, 'generate')
  assert.equal(imageHandoff.draftId, 'studio:scope-1')
  assert.equal(imageHandoff.version, 3)
  assert.equal(imageHandoff.projectId, 'project-a')
  assert.equal(imageHandoff.spaceId, 'space-model')
  assert.equal(imageHandoff.targetItemId, null)
  assert.deepEqual(imageHandoff.items.map((item) => item.id), ['visual-draft'])
  assert.equal(imageHandoff.form.productRefId, 'p1')
  assert.equal(imageHandoff.form.productText, '明前采摘')
  assert.equal(imageHandoff.form.topic.includes('保留：保留叶片标志'), true)
  assert.equal(imageHandoff.draftText, imageHandoff.items[0].text)
  assert.equal(/生成成功|已生成图片|上传成功/.test(imageHandoff.draftText), false)

  const posters = {
    ...model.createDefaultPostersState(richContext),
    templateId: 'split',
    topic: '青柚一夏',
    productRefId: 'p1',
    brandRefId: 'm2',
    params: {
      ratio: 'square',
      visual: 'scene',
      hierarchy: 'title',
      subtitle: '清爽微苦',
      badge: '新品',
      extra: '留白',
    },
  }
  const posterText = model.buildPostersDraftText(posters, richContext)
  assert.match(posterText, /模板版式：上下分栏/)
  assert.match(posterText, /模板来源：本地文字版式说明/)
  assert.match(posterText, /仅文字版式说明/)
  assert.match(posterText, /不能用模板缩略图充当结果/)
  assert.match(posterText, /主标题：青柚一夏/)
  assert.match(posterText, /品牌素材引用：同款参考（v1）（引用 ID：m2）/)
  assert.match(posterText, /尺寸：1:1 方版海报/)
  const posterHandoff = model.buildVisualHandoff({
    pageId: 'posters',
    state: posters,
    context: richContext,
    scopeKey: 'scope-2',
    revision: 1,
  })
  assert.equal(posterHandoff.methodId, 'posters')
  assert.equal(posterHandoff.form.goal, 'split')
  assert.match(posterHandoff.draftText, /未连接真实生图/)

  const remake = {
    ...model.createDefaultPosterRemakeState(richContext),
    references: [
      { id: 'r1', kind: 'material', materialId: 'm2', label: '同款参考' },
      { id: 'r2', kind: 'material', materialId: 'm1', label: '同款参考' },
    ],
    productImageRefId: 'm3',
    replaceText: '换成春茶礼盒',
    keepText: '保留左右分栏构图',
    params: { ratio: 'portrait', scope: 'subject', tone: 'keep', extra: '别动角标位置' },
  }
  const carried = model.buildRemakeCarriedMaterials(remake, richContext)
  assert.deepEqual(
    carried.map((item) => [item.role, item.materialId, item.kind]),
    [
      ['参考海报图（主参考）', 'm2', 'reference'],
      ['参考海报图（补充）', 'm1', 'reference'],
      ['产品图引用', 'm3', 'product-image'],
    ],
  )
  const remakeText = model.buildPosterRemakeDraftText(remake, richContext)
  assert.match(remakeText, /提交前携带素材/)
  assert.match(remakeText, /参考海报图（主参考）：同款参考（v1）（引用 ID：m2）/)
  assert.match(remakeText, /产品图引用：产品主图（v2）（引用 ID：m3）/)
  assert.match(remakeText, /要替换的内容：换成春茶礼盒/)
  assert.match(remakeText, /要保留的内容：保留左右分栏构图/)
  assert.match(remakeText, /未上传参考图/)
  // Removing a reference removes it from the task payload and carried list.
  const removed = {
    ...remake,
    references: remake.references.filter((entry) => entry.materialId !== 'm2'),
  }
  const removedText = model.buildPosterRemakeDraftText(removed, richContext)
  assert.equal(removedText.includes('引用 ID：m2'), false)
  const removedHandoff = model.buildVisualHandoff({
    pageId: 'poster-remake',
    state: removed,
    context: richContext,
    scopeKey: 'scope-3',
    revision: 2,
  })
  assert.equal(removedHandoff.form.params.references.includes('m2'), false)
  assert.equal(removedHandoff.draftText.includes('引用 ID：m2'), false)
  assert.equal(removedHandoff.draftText.includes('引用 ID：m1'), true)

  const detail = {
    ...model.createDefaultDetailState(richContext),
    productRefId: 'p1',
    structureId: 'standard',
    screens: [
      { id: 's1', role: 'hero', title: '首屏标题', copy: '首屏文案', needsImage: true },
      { id: 's2', role: 'selling', title: '第二屏标题', copy: '第二屏文案', needsImage: true },
      { id: 's3', role: 'spec', title: '规格标题', copy: '', needsImage: false },
    ],
    params: { tone: 'warm', extra: '先提纲' },
  }
  const detailText = model.buildDetailDraftText(detail, richContext)
  assert.match(detailText, /分屏提纲（本地可编辑，共 3 屏）/)
  assert.match(detailText, /第 2 屏 · 分屏角色：卖点分屏/)
  assert.match(detailText, /文字草稿不代表整屏完成/)
  const fullHandoff = model.buildVisualHandoff({
    pageId: 'detail-page',
    state: detail,
    context: richContext,
    scopeKey: 'scope-4',
    revision: 5,
  })
  assert.equal(fullHandoff.mode, 'generate')
  assert.deepEqual(fullHandoff.items.map((item) => item.id), ['s1', 's2', 's3'])
  assert.equal(fullHandoff.selectedItemIds.length, 3)
  const targetHandoff = model.buildVisualHandoff({
    pageId: 'detail-page',
    state: detail,
    context: richContext,
    scopeKey: 'scope-4',
    revision: 5,
    mode: 'rewrite',
    targetScreenId: 's2',
  })
  assert.equal(targetHandoff.mode, 'rewrite')
  assert.equal(targetHandoff.targetItemId, 's2')
  assert.deepEqual(targetHandoff.items.map((item) => item.id), ['s2'])
  assert.match(targetHandoff.draftText, /仅重做第 2 屏/)
  assert.match(targetHandoff.draftText, /第二屏文案/)
  assert.equal(targetHandoff.draftText.includes('首屏文案'), false)
  assert.equal(targetHandoff.draftText.includes('规格标题'), false)
  assert.equal(targetHandoff.title.includes('仅第 2 屏'), true)
  assert.throws(
    () =>
      model.buildVisualHandoff({
        pageId: 'detail-page',
        state: detail,
        context: richContext,
        scopeKey: 'scope-4',
        revision: 5,
        mode: 'rewrite',
        targetScreenId: 'missing',
      }),
    /缺少目标分屏/,
  )

  // No context at all must not crash and must not fabricate products/materials.
  const bare = model.buildProductImagesDraftText(
    {
      ...model.createDefaultProductImagesState(),
      composition: 'hero',
    },
    undefined,
  )
  assert.match(bare, /产品：未填写/)
  assert.match(bare, /参考图清单：未添加/)
  assert.match(bare, /未连接真实生图/)
})

test('versions, hydration and in-memory scope store stay isolated and memory-only', () => {
  const state = {
    ...model.createDefaultProductImagesState(richContext),
    productRefId: 'p1',
    composition: 'texture',
    keepFeatures: '保留标志',
  }
  const version = model.createVisualVersion(state, 2, 1700000000000)
  assert.equal(version.label, '草稿 2')
  assert.equal(version.savedAt, 1700000000000)
  state.keepFeatures = '改过了'
  assert.equal(version.state.keepFeatures, '保留标志')
  assert.equal(model.nextVisualVersionNumber([]), 1)
  assert.equal(
    model.nextVisualVersionNumber([version, { ...version, label: '草稿 5' }]),
    6,
  )
  assert.equal(model.visualValuesEqual(version.state, { ...version.state }), true)
  assert.equal(
    model.visualValuesEqual(version.state, { ...version.state, keepFeatures: '不同' }),
    false,
  )

  const hydrated = model.hydrateVisualSession(
    {
      current: {
        ...state,
        productRefId: 'gone',
        references: [{ id: 'r1', kind: 'material', materialId: 'gone', label: '旧引用' }],
      },
      versions: [
        {
          id: 'v1',
          label: '草稿 1',
          savedAt: 1,
          state: { ...state, keepFeatures: '保留标志', references: [] },
        },
        'bad',
      ],
      revision: 7,
    },
    model.createDefaultProductImagesState,
    model.sanitizeProductImagesState,
    richContext,
  )
  assert.equal(hydrated.recovered, true)
  assert.equal(hydrated.session.current.productRefId, '')
  assert.deepEqual(hydrated.session.current.references, [])
  assert.equal(hydrated.session.revision, 7)
  assert.equal(hydrated.session.versions.length, 1)
  assert.equal(hydrated.session.versions[0].state.keepFeatures, '保留标志')

  const emptyHydration = model.hydrateVisualSession(
    { current: { productRefId: 'p1' }, versions: [{ id: 'v1', label: '草稿 1', savedAt: 1, state: {} }], revision: 2 },
    model.createDefaultProductImagesState,
    model.sanitizeProductImagesState,
    richContext,
  )
  assert.equal(emptyHydration.recovered, true)
  assert.equal(emptyHydration.session.current.productRefId, 'p1')
  assert.equal(emptyHydration.session.current.composition, '')

  model.clearVisualDraftMemory()
  const keyA = model.visualScopeKey('product-images', { spaceId: 's1', projectId: 'p1' })
  const keyB = model.visualScopeKey('product-images', { spaceId: 's1', projectId: 'p2' })
  const keyPage = model.visualScopeKey('posters', { spaceId: 's1', projectId: 'p1' })
  assert.notEqual(keyA, keyB)
  assert.notEqual(keyA, keyPage)
  model.writeVisualDraft(keyA, { current: state, versions: [version], revision: 3 })
  const storedA = model.readVisualDraft(keyA)
  assert.equal(storedA.current.keepFeatures, '改过了')
  storedA.current.keepFeatures = '外部改动'
  assert.equal(model.readVisualDraft(keyA).current.keepFeatures, '改过了', 'read returns a clone')
  assert.equal(model.readVisualDraft(keyB), null)
  model.clearVisualDraftMemory()
  assert.equal(model.readVisualDraft(keyA), null)
})


/* ------------------------------ restored SSR ------------------------------ */

const RESTORED_VISUAL_PAGES = [
  ['product-images', '产品细节图', ['data-vc-two-pane', '官方 AI 对话', '当前无法接入官方生图', '旧版文字方案（仅文字，不是图片）']],
  ['posters', '模板海报', ['仅文字方案', '产出预览', '生成文字方案']],
  ['poster-remake', '海报复刻', ['data-vc-two-pane', '官方 AI 对话', '我确认拥有或已获授权使用本次复刻的参考图', '旧版文字方案（仅文字，不是图片）']],
  ['detail-page', '电商详情页', ['data-vc-two-pane', '官方 AI 对话', '当前无法接入官方生图', '旧版文字方案（仅文字，不是图片）']],
]

test('restored visual pages render through StudioHost disconnected without fabricated images', () => {
  for (const [pageId, label, needles] of RESTORED_VISUAL_PAGES) {
    const html = renderHost({
      pageId,
      context: { ...richContext, spaceId: `sp-restored-${pageId}`, projectId: 'proj-a' },
    })
    assert.ok(html.includes('data-no996-studio-root=""'), `${pageId} keeps the studio root`)
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} renders the restored implementation`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} restored page marker`)
    assert.ok(html.includes(label), `${pageId} shows its restored label ${label}`)
    assert.ok(html.includes('data-studio-ai-status="unavailable"'), `${pageId} reports unavailable AI status`)
    if (pageId === 'posters') {
      assert.ok(html.includes('AI 执行未就绪'), `${pageId} states the honest disconnected boundary`)
    } else {
      assert.ok(html.includes('data-vc-entry-missing=""'), `${pageId} states the honest missing official chat entry`)
      assert.ok(html.includes('当前宿主未提供打开官方对话分屏的入口'), `${pageId} names the missing host entry`)
      assert.ok(html.includes('当前宿主无官方对话入口'), `${pageId} disables the start action honestly`)
      assert.equal(html.includes('data-vc-chat-boundary'), true, `${pageId} states the no-second-chat boundary`)
    }
    assert.equal(html.includes('data-studio-placeholder='), false, `${pageId} is not a placeholder`)
    assert.equal(html.includes('data-studio-missing=""'), false, `${pageId} is not a missing-page panel`)
    for (const needle of needles) {
      assert.ok(html.includes(needle), `${pageId} restored SSR should include ${needle}`)
    }
    assert.doesNotMatch(html, /<(img|video|audio|canvas|progress)\b/i, `${pageId} must not render fabricated media`)
    assert.doesNotMatch(html, /已生成成功|生成成功|发布成功|已发布|保存成功|已上传/, `${pageId} never claims fake completion`)
  }
})

test('restored visual pages stay restored with a ready adapter and never auto-send or fake results', () => {
  const calls = []
  const actions = {
    openSession: (sessionId) => {
      calls.push({ kind: 'openSession', sessionId })
      return true
    },
    bringToConversation: (handoff) => {
      calls.push({ kind: 'handoff', handoff })
      return true
    },
    notify: () => {},
  }
  const context = {
    ...richContext,
    projectId: 'proj-a',
    execution: {
      id: 'ssr-ready-visual',
      status: () => ({ state: 'ready' }),
      submit: async () => ({ status: 'accepted' }),
    },
  }
  for (const [pageId, label] of RESTORED_VISUAL_PAGES) {
    const html = renderHost({ pageId, context, actions })
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} stays restored when connected`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} page marker when connected`)
    assert.ok(html.includes(label), `${pageId} label when connected`)
    if (pageId === 'posters') {
      assert.ok(html.includes('生成文字方案'), `${pageId} keeps the legacy text-plan action`)
    } else {
      assert.ok(html.includes('data-studio-ai-status="ready"'), `${pageId} reports the official chat entry when the host provides it`)
      assert.ok(html.includes('data-vc-session-state="idle"'), `${pageId} starts without a tracked official session`)
      assert.ok(html.includes('开始官方对话'), `${pageId} exposes the official conversation entry action`)
      assert.equal(html.includes('data-vc-entry-missing'), false, `${pageId} does not show the missing-entry notice when openSession exists`)
      assert.equal((html.match(/<textarea\b/g) ?? []).length, 0, `${pageId} two-pane default has no inline form or second composer`)
      assert.equal((html.match(/<input\b/g) ?? []).length, pageId === 'poster-remake' ? 1 : 0, `${pageId} only the remake authorization checkbox may be an input`)
    }
    assert.equal(html.includes('data-studio-placeholder='), false, `${pageId} stays on the restored page`)
    assert.doesNotMatch(html, /<(img|video|audio|canvas|progress)\b/i, `${pageId} must not render fabricated media`)
    assert.doesNotMatch(html, /已生成成功|生成成功|发布成功|已发布|保存成功|已上传/, `${pageId} SSR never claims completion`)
  }
  assert.equal(calls.length, 0, 'SSR rendering must never trigger bringToConversation')
})
