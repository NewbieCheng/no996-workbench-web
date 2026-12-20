/**
 * Rework task 10: visual studio pages (product-images, posters,
 * poster-remake, detail-page).
 *
 * Offline only: no DSH launch, no real model/image call, no upload, no
 * network beyond a loopback test page, no credentials or persistence. The
 * browser suite uses only a stub `bringToConversation` callback and local
 * synthetic references.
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

const PAGES_DIR = 'plugins/workbench-brand/src/client/studios/pages'
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const visualSource = read(`${PAGES_DIR}/visual.tsx`)
const modelSource = read(`${PAGES_DIR}/visual-model.ts`)
const styleSource = read(`${PAGES_DIR}/visual-style.ts`)

const model = await import('../../../plugins/workbench-brand/src/client/studios/pages/visual-model.ts')

/* ------------------------------ static boundary ------------------------------ */

test('visual pages are offline-only components with no model/network/storage imports', () => {
  for (const name of [
    'ProductImagesStudio',
    'PostersStudio',
    'PosterRemakeStudio',
    'DetailPageStudio',
  ]) {
    assert.match(visualSource, new RegExp(`export function ${name}\\(props: StudioPageProps\\)`))
  }

  const code = `${visualSource}\n${modelSource}`
  for (const forbidden of [
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /\bEventSource\b/,
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bindexedDB\b/,
    /\bnavigator\.clipboard\b/,
    /\bFormData\b/,
    /\bFileReader\b/,
    /type=["']file["']/,
    /skillId/,
  ]) {
    assert.equal(forbidden.test(code), false, `forbidden API present: ${forbidden}`)
  }
  // No server/shared imports or other page modules; only shared studio chrome,
  // types, and local visual-* helpers.
  const imports = [...visualSource.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])
  assert.deepEqual(
    imports.sort(),
    [
      '../StudioFrame.tsx',
      '../execution.ts',
      '../pages.ts',
      '../types.ts',
      './visual-model.ts',
      './visual-style.ts',
      'react',
    ].sort(),
  )
  const modelImports = [...modelSource.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])
  assert.deepEqual(
    modelImports.sort(),
    ['../draftStore.ts', '../types.ts'].sort(),
  )
  assert.equal(visualSource.includes('<img'), false)
  assert.equal(visualSource.includes('input type="file"'), false)
  assert.equal(modelSource.includes('fetch('), false)
  assert.match(modelSource, /未连接真实生图/)
  assert.match(visualSource, /未连接真实图片执行/)
  assert.match(styleSource, /data-no996-visual-pages/)
  assert.match(styleSource, /prefers-reduced-motion: reduce/)
  assert.match(styleSource, /max-width: 860px/)
  assert.match(styleSource, /max-width: 560px/)
  // Styles are scoped under .no996-visual.
  const cssSelectors = styleSource
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('.') && line.endsWith('{'))
  assert.ok(cssSelectors.length > 20)
  for (const selector of cssSelectors) {
    assert.ok(selector.startsWith('.no996-visual'), `unscoped selector: ${selector}`)
  }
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

/* ------------------------------ SSR rendering ------------------------------ */

async function loadNodeBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${PAGES_DIR}/visual.tsx`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    logLevel: 'silent',
  })
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  return module.exports
}

const visualUi = await loadNodeBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const COMPONENT_NAMES = {
  'product-images': 'ProductImagesStudio',
  posters: 'PostersStudio',
  'poster-remake': 'PosterRemakeStudio',
  'detail-page': 'DetailPageStudio',
}

function renderPage(pageId, props = {}) {
  const Component = visualUi[COMPONENT_NAMES[pageId]]
  return renderToStaticMarkup(
    React.createElement(Component, {
      context: { spaceId: 'ssr-space', projectId: 'ssr-project', projectName: 'SSR 项目' },
      actions: { notify() {}, onBack() {} },
      ...props,
    }),
  )
}

test('SSR first screen is simple, honest and image-free for all four pages', () => {
  for (const pageId of Object.keys(COMPONENT_NAMES)) {
    const html = renderPage(pageId)
    assert.match(html, new RegExp(`data-studio-page="${pageId}"`))
    assert.match(html, new RegExp(`data-visual-page="${pageId}"`))
    assert.match(html, /data-studio-connection="disconnected"/)
    assert.match(html, /未连接真实图片执行/)
    assert.match(html, /data-visual-primary=""/)
    assert.match(html, /带到 AI 对话/)
    assert.match(html, /data-visual-drafts=""/)
    assert.match(html, /仅内存草稿/)
    assert.match(html, /刷新或关闭后丢失/)
    assert.match(html, /data-visual-params-toggle=""/)
    assert.match(html, /aria-expanded="false"/)
    assert.match(html, /data-visual-params="" hidden=""/)
    assert.match(html, /项目：SSR 项目/)
    assert.equal(html.includes('<img'), false)
    assert.equal(html.includes('type="file"'), false)
    assert.equal(/生成成功|已生成图片|上传成功|生成完成/.test(html), false)
    // Exactly one primary action on first screen.
    assert.equal((html.match(/data-visual-primary=""/g) ?? []).length, 1)
  }

  const images = renderPage('product-images')
  assert.match(images, /data-visual-ref-empty="product"/)
  assert.match(images, /data-visual-ref-empty="material"/)
  assert.match(images, /当前空间没有可引用的素材/)
  assert.match(images, /缺参考图不能做指定产品复刻/)
  assert.match(images, /data-visual-field="composition"/)
  assert.match(images, /data-visual-field="keep-features"/)
  assert.match(images, /data-visual-ref-note-add=""/)

  const posters = renderPage('posters')
  assert.match(posters, /data-visual-template-input=""/)
  assert.match(posters, /居中聚焦/)
  assert.match(posters, /仅文字版式说明/)
  assert.match(posters, /data-visual-ref-empty="brand"/)
  assert.equal(posters.includes('data-visual-template="center" checked=""'), false, 'no template selected by default')

  const remake = renderPage('poster-remake')
  assert.match(remake, /data-visual-ref-empty="reference"/)
  assert.match(remake, /当前空间没有可用的授权参考图/)
  assert.match(remake, /data-visual-ref-empty="product-image"/)
  assert.match(remake, /data-visual-carried-empty=""/)
  assert.match(remake, /data-visual-field="replace-text"/)
  assert.match(remake, /data-visual-field="keep-text"/)

  const detail = renderPage('detail-page')
  assert.match(detail, /data-visual-field="structure"/)
  assert.match(detail, /data-visual-screen-add=""/)
  assert.match(detail, /data-visual-add-structure-screens=""/)
  assert.match(detail, /data-visual-screens-empty=""/)
  assert.match(detail, /不会一次点击静默触发多次生图/)
})

test('SSR renders selected refs, media empty/available states and collapsed params', () => {
  const context = {
    spaceId: 'ssr-rich',
    projectId: 'proj-rich',
    products: [product],
    materials: [{ id: 'm1', label: '同款参考', version: 'v1' }, { id: 'm2', label: '同款参考', version: 'v1' }],
    defaultProductId: 'p1',
    prefill: { topic: '春季新品' },
  }
  for (const pageId of Object.keys(COMPONENT_NAMES)) {
    const html = renderPage(pageId, { context })
    assert.match(html, new RegExp(`data-studio-project-id="proj-rich"`))
    if (pageId !== 'poster-remake') {
      assert.match(html, /春茶礼盒/)
      assert.equal(html.includes('data-visual-ref-empty="product"'), false)
    }
  }
  const posters = renderPage('posters', { context })
  assert.match(posters, /#m1/)
  assert.match(posters, /#m2/)
  assert.match(posters, /春季新品/)
  const remake = renderPage('poster-remake', { context })
  assert.match(remake, /data-visual-material-select=""/)
  assert.equal(remake.includes('data-visual-ref-empty="reference"'), false)
  assert.match(
    remake,
    /data-visual-carried-empty=""/,
    'no reference selected yet, so the carried list is honestly empty',
  )
})

/* ------------------------------ browser harness ------------------------------ */

let server = null
let baseUrl = ''
let browser = null
let browserBundle = ''
let browserSetupError = null

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  ProductImagesStudio,
  PostersStudio,
  PosterRemakeStudio,
  DetailPageStudio,
} from './plugins/workbench-brand/src/client/studios/pages/visual.tsx'

const COMPONENTS = {
  'product-images': ProductImagesStudio,
  posters: PostersStudio,
  'poster-remake': PosterRemakeStudio,
  'detail-page': DetailPageStudio,
}

let root = null
let state = null

function render() {
  if (!state) return
  if (!root) root = createRoot(document.getElementById('root'))
  const Component = COMPONENTS[state.page]
  root.render(React.createElement(Component, { context: state.context, actions: state.actions }))
}

window.__mount = (opts) => {
  if (root) {
    root.unmount()
    root = null
  }
  const calls = {
    handoffs: [],
    notifies: [],
    selectedPages: [],
    pending: null,
  }
  window.__calls = calls
  window.__behavior = { mode: opts.handoff || 'resolve', delayMs: opts.delayMs ?? 30 }
  const actions = {
    notify: (message, tone) => calls.notifies.push({ message, tone }),
    onBack: () => calls.notifies.push({ message: 'back', tone: 'info' }),
    onSelectPage: (pageId) => calls.selectedPages.push(pageId),
  }
  if (opts.noHandoffCallback !== true) {
    actions.bringToConversation = (handoff) => {
      calls.handoffs.push(handoff)
      const behavior = window.__behavior
      if (behavior.mode === 'reject') return Promise.reject(new Error('host rejected'))
      if (behavior.mode === 'pending') {
        return new Promise((resolve, reject) => {
          calls.pending = { resolve, reject }
        })
      }
      if (behavior.mode === 'delay') {
        return new Promise((resolve) => {
          setTimeout(resolve, behavior.delayMs)
        })
      }
      return undefined
    }
  }
  state = { page: opts.page, context: opts.context || {}, actions }
  render()
}

window.__setContext = (nextContext) => {
  if (!state) return
  state.context = nextContext
  render()
}

window.__setBehavior = (mode, delayMs) => {
  if (!window.__behavior) return
  window.__behavior.mode = mode
  if (delayMs != null) window.__behavior.delayMs = delayMs
}

window.__resolvePending = () => window.__calls.pending?.resolve()
window.__rejectPending = (message) => window.__calls.pending?.reject(new Error(message))

window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
  state = null
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      browserSetupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'visual-pages-browser-harness.tsx',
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
    browserBundle = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(browserBundle)
        return
      }
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end(
          '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>visual studio test</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>',
        )
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--no-sandbox'],
    })
  } catch (error) {
    browserSetupError = error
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
  if (browserSetupError) {
    t.skip(`browser setup unavailable: ${browserSetupError.message}`)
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

async function mount(page, options) {
  await page.evaluate((opts) => window.__mount(opts), options)
  await page.waitForSelector(`[data-visual-page="${options.page}"]`)
}

async function patchContext(page, context) {
  await page.evaluate((next) => window.__setContext(next), context)
}

const materials = [
  { id: 'm1', label: '同款参考', version: 'v1' },
  { id: 'm2', label: '同款参考', version: 'v1' },
  { id: 'm3', label: '产品主图', version: 'v2' },
]

/* ------------------------------ browser tests ------------------------------ */

test('product-images: drafts, references, cancel, validation, snapshot confirm, handoff and Esc cancel', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const baseContext = {
      spaceId: 'visual-b1',
      projectId: 'proj-a',
      projectName: '春茶上新',
      products: [product],
      materials: [],
    }
    await mount(page, { page: 'product-images', context: baseContext })
    assert.match(await page.textContent('[data-studio-connection]'), /未连接真实图片执行/)
    assert.equal(await page.locator('img, input[type="file"]').count(), 0)
    assert.equal(await page.locator('[data-studio-back]').count(), 1)
    await page.click('[data-studio-back]')
    assert.equal(
      await page.evaluate(() => window.__calls.notifies.some((entry) => entry.message === 'back')),
      true,
    )
    assert.match(await page.textContent('[data-visual-ref-empty="material"]'), /当前空间没有可引用的素材/)
    assert.equal(await page.locator('[data-visual-primary]').count(), 1)

    // Empty required fields: inline errors, focus moves to first invalid field.
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-form-error]')
    assert.match(await page.textContent('[data-visual-error="product"]'), /请选择产品或填写产品名称/)
    assert.match(await page.textContent('[data-visual-error="composition"]'), /请选择要表现的局部或构图/)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-visual-field')), 'product-text')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 0)

    // Product ref selection is cancellable.
    await page.selectOption('[data-visual-field="product-ref"]', 'p1')
    await page.waitForSelector('[data-visual-ref-chip="product"]')
    assert.match(await page.textContent('[data-visual-ref-chip="product"]'), /已引用：春茶礼盒（v1）/)
    await page.click('[data-visual-cancel-ref="product"]')
    assert.equal(await page.locator('[data-visual-ref-chip="product"]').count(), 0)
    assert.equal(await page.inputValue('[data-visual-field="product-ref"]'), '')
    await page.fill('[data-visual-field="product-text"]', '青柚气泡水')
    await page.selectOption('[data-visual-field="composition"]', 'texture')

    // Local reference notes: validation, add, duplicate, reorder, remove.
    await page.click('[data-visual-ref-note-add]')
    await page.waitForSelector('[data-visual-ref-add-error]')
    assert.match(await page.textContent('[data-visual-ref-add-error]'), /请先写一句本地参考图说明/)
    await page.fill('[data-visual-ref-note-input]', '包装左上角绿色叶片标志')
    await page.click('[data-visual-ref-note-add]')
    await page.waitForSelector('[data-visual-ref-item]')
    await page.fill('[data-visual-ref-note-input]', '瓶身磨砂质感与浅色气泡')
    await page.click('[data-visual-ref-note-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-ref-item]').length === 2)
    assert.match(await page.textContent('[data-visual-ref-item]'), /本地手写说明 · 未上传 · 非官方附件/)
    await page.locator('[data-visual-ref-up]').nth(1).click()
    assert.match(await page.locator('[data-visual-ref-item]').nth(0).textContent(), /瓶身磨砂质感/)
    await page.locator('[data-visual-ref-down]').nth(0).click()
    assert.match(await page.locator('[data-visual-ref-item]').nth(0).textContent(), /绿色叶片标志/)
    await page.locator('[data-visual-ref-remove]').nth(1).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-ref-item]').length === 1)
    assert.match(await page.locator('[data-visual-ref-item]').nth(0).textContent(), /绿色叶片标志/)

    // Secondary params are collapsed, then editable.
    assert.equal(await page.getAttribute('[data-visual-params-toggle]', 'aria-expanded'), 'false')
    assert.equal(await page.locator('[data-visual-params]').isVisible(), false)
    await page.click('[data-visual-params-toggle]')
    assert.equal(await page.getAttribute('[data-visual-params-toggle]', 'aria-expanded'), 'true')
    assert.equal(await page.locator('[data-visual-params]').isVisible(), true)
    await page.selectOption('[data-visual-param="ratio"]', 'portrait-4-5')
    await page.selectOption('[data-visual-param="style"]', 'studio')
    await page.fill('[data-visual-param="extra"]', '背景保持浅色，不要文字')
    await page.fill('[data-visual-field="keep-features"]', '保留绿色叶片标志与磨砂瓶身')

    // Save a local memory snapshot; overwrite requires confirmation.
    await page.click('[data-visual-draft-save]')
    await page.waitForSelector('[data-visual-version]')
    assert.match(await page.textContent('[data-visual-drafts-notice]'), /已保存为本地草稿「草稿 1」/)
    assert.match(await page.textContent('[data-visual-drafts]'), /刷新或关闭后丢失/)
    await page.fill('[data-visual-field="product-text"]', '快照后修改')
    await page.locator('[data-visual-version-restore]').nth(0).click()
    await page.waitForSelector('[data-visual-restore-confirm]')
    assert.equal(await page.inputValue('[data-visual-field="product-text"]'), '快照后修改')
    await page.click('[data-visual-restore-cancel]')
    assert.equal(await page.locator('[data-visual-restore-confirm]').count(), 0)
    assert.equal(await page.inputValue('[data-visual-field="product-text"]'), '快照后修改')
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-visual-version-restore')), true)
    await page.locator('[data-visual-version-restore]').nth(0).click()
    await page.waitForSelector('[data-visual-restore-confirm]')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[data-visual-restore-confirm]').count(), 0)
    assert.equal(await page.inputValue('[data-visual-field="product-text"]'), '快照后修改')
    await page.locator('[data-visual-version-restore]').nth(0).click()
    await page.waitForSelector('[data-visual-restore-confirm]')
    await page.click('[data-visual-restore-accept]')
    await page.waitForFunction(() => document.querySelector('[data-visual-field="product-text"]')?.value === '青柚气泡水')
    assert.equal(await page.locator('[data-visual-restore-confirm]').count(), 0)
    assert.match(await page.textContent('[data-visual-drafts-notice]'), /已用「草稿 1」覆盖当前输入/)

    // Explicit handoff: duplicate click guard, payload includes only local draft.
    await page.evaluate(() => window.__setBehavior('delay', 120))
    await page.evaluate(() => {
      const button = document.querySelector('[data-visual-primary]')
      button.click()
      button.click()
      button.click()
    })
    await page.waitForSelector('[data-visual-status="sending"]')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 1)
    assert.equal(await page.locator('[data-visual-primary]').isDisabled(), true)
    assert.match(await page.textContent('[data-visual-primary]'), /正在交给宿主/)
    await page.waitForSelector('[data-visual-status="done"]')
    const handoff = await page.evaluate(() => window.__calls.handoffs[0])
    assert.equal(handoff.kind, 'no996-studio-handoff')
    assert.equal(handoff.pageId, 'product-images')
    assert.equal(handoff.presetId, 'visual-design')
    assert.equal(handoff.methodId, 'product-images')
    assert.equal(handoff.mode, 'generate')
    assert.equal(handoff.projectId, 'proj-a')
    assert.equal(handoff.spaceId, 'visual-b1')
    assert.ok(handoff.items[0].text.includes('材质 / 纹理特写'))
    assert.ok(handoff.items[0].text.includes('保留绿色叶片标志'))
    assert.ok(handoff.items[0].text.includes('本地手写说明'))
    assert.ok(handoff.items[0].text.includes('未连接真实生图'))
    assert.equal(handoff.items[0].text.includes('1:1'), false)
    assert.ok(handoff.items[0].text.includes('4:5 详情竖图'))
    assert.ok(handoff.form.params.references.includes('本地手写说明'))
    assert.match(await page.textContent('[data-visual-status="done"]'), /不会自动发送/)
    assert.equal(await page.locator('[data-visual-origin="execution"]').count(), 0)
    assert.equal(await page.locator('img').count(), 0)
    assert.equal(await page.evaluate(() => window.__calls.notifies.length > 0), true)

    // Esc cancels waiting for the host; late resolution is ignored and input retained.
    await page.evaluate(() => window.__setBehavior('pending'))
    await page.evaluate(() => {
      document.querySelector('[data-visual-primary]').focus()
      document.querySelector('[data-visual-primary]').click()
    })
    await page.waitForSelector('[data-visual-status="sending"]')
    const handoffCount = await page.evaluate(() => window.__calls.handoffs.length)
    assert.equal(handoffCount, 2)
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-visual-status="cancelled"]')
    assert.match(await page.textContent('[data-visual-status="cancelled"]'), /已取消等待宿主响应/)
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-visual-primary')), true)
    await page.evaluate(() => window.__resolvePending())
    await page.waitForTimeout(80)
    assert.equal(await page.getAttribute('[data-visual-status]', 'data-visual-status'), 'cancelled')
    await page.fill('[data-visual-field="product-text"]', '取消后仍保留输入')
    assert.equal(await page.inputValue('[data-visual-field="product-text"]'), '取消后仍保留输入')

    // Leaving and re-entering same scope restores memory draft; reload loses it.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => !document.querySelector('[data-visual-page]'))
    await mount(page, { page: 'product-images', context: baseContext })
    assert.equal(await page.inputValue('[data-visual-field="product-text"]'), '取消后仍保留输入')
    assert.equal(await page.inputValue('[data-visual-field="keep-features"]'), '保留绿色叶片标志与磨砂瓶身')
    assert.equal(await page.locator('[data-visual-ref-item]').count(), 1)
    assert.equal(await page.locator('[data-visual-version]').count(), 1)
    assert.equal(await page.locator('[data-visual-primary]').isDisabled(), false)
    await page.reload()
    await page.waitForFunction(() => typeof window.__mount === 'function')
    await mount(page, { page: 'product-images', context: baseContext })
    assert.equal(await page.inputValue('[data-visual-field="product-text"]'), '')
    assert.equal(await page.inputValue('[data-visual-field="composition"]'), '')
    assert.equal(await page.locator('[data-visual-ref-item]').count(), 0)
    assert.equal(await page.locator('[data-visual-version]').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('posters: template validation, long title, copy retained on template change, brand refs and mode switch', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const baseContext = {
      spaceId: 'visual-b2',
      projectId: 'proj-b',
      products: [product],
      materials: [materialA, materialB],
    }
    await mount(page, { page: 'posters', context: baseContext })
    assert.equal(await page.locator('img, input[type="file"]').count(), 0)
    assert.match(await page.textContent('[data-visual-template-note]'), /不会用模板缩略图充当结果/)
    assert.equal(await page.locator('[data-visual-template][data-visual-template="center"]').isChecked(), false)

    // No template selected: inline error and focus on the first radio option.
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-error="template"]')
    assert.match(await page.textContent('[data-visual-error="template"]'), /请先选择一个模板版式/)
    assert.equal(
      await page.evaluate(() => document.activeElement?.getAttribute('data-visual-template-input') !== null),
      true,
    )
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 0)

    // Brand material: distinguish same-label materials by id, cancel and revoked state.
    await page.selectOption('[data-visual-field="brand-ref"]', 'm2')
    await page.waitForSelector('[data-visual-ref-chip="brand"]')
    assert.match(await page.textContent('[data-visual-ref-chip="brand"]'), /#m2/)
    await page.click('[data-visual-cancel-ref="brand"]')
    assert.equal(await page.locator('[data-visual-ref-chip="brand"]').count(), 0)
    await page.selectOption('[data-visual-field="brand-ref"]', 'm1')
    await patchContext(page, { ...baseContext, materials: [] })
    await page.waitForSelector('[data-visual-recovery-notice]')
    assert.match(await page.textContent('[data-visual-recovery-notice]'), /引用已失效/)
    await page.waitForSelector('[data-visual-ref-empty="brand"]')
    assert.equal(await page.locator('[data-visual-ref-chip="brand"]').count(), 0)
    await patchContext(page, baseContext)
    assert.equal(await page.locator('[data-visual-ref-chip="brand"]').count(), 0)

    // Choose template, long title fails with inline error (not silent truncation).
    await page.check('[data-visual-template="center"]')
    await page.fill('[data-visual-field="topic"]', '标'.repeat(41))
    await page.fill('[data-visual-field="product-text"]', '青柚气泡水')
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-error="topic"]')
    assert.match(await page.textContent('[data-visual-error="topic"]'), /主标题请控制在 40 字以内/)
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-visual-field')), 'topic')

    await page.fill('[data-visual-field="topic"]', '青柚一夏')
    await page.click('[data-visual-params-toggle]')
    await page.selectOption('[data-visual-param="ratio"]', 'square')
    await page.selectOption('[data-visual-param="visual"]', 'scene')
    await page.selectOption('[data-visual-param="hierarchy"]', 'product')
    await page.fill('[data-visual-param="subtitle"]', '清爽微苦 · 冰镇更好喝')
    await page.fill('[data-visual-param="badge"]', '新品上市')
    await page.fill('[data-visual-param="extra"]', '留白多一点')

    // Switching template never wipes already filled copy.
    await page.check('[data-visual-template="split"]')
    assert.equal(await page.inputValue('[data-visual-field="topic"]'), '青柚一夏')
    assert.equal(await page.inputValue('[data-visual-param="subtitle"]'), '清爽微苦 · 冰镇更好喝')
    assert.equal(await page.inputValue('[data-visual-param="badge"]'), '新品上市')
    await page.selectOption('[data-visual-field="brand-ref"]', 'm1')

    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="done"]')
    const handoff = await page.evaluate(() => window.__calls.handoffs[0])
    assert.equal(handoff.pageId, 'posters')
    assert.equal(handoff.methodId, 'posters')
    assert.equal(handoff.presetId, 'visual-design')
    assert.equal(handoff.mode, 'generate')
    assert.equal(handoff.form.goal, 'split')
    assert.ok(handoff.items[0].text.includes('模板版式：上下分栏'))
    assert.ok(handoff.items[0].text.includes('仅文字版式说明'))
    assert.ok(handoff.items[0].text.includes('主标题：青柚一夏'))
    assert.ok(handoff.items[0].text.includes('副标题：清爽微苦 · 冰镇更好喝'))
    assert.ok(handoff.items[0].text.includes('角标：新品上市'))
    assert.ok(handoff.items[0].text.includes('品牌素材引用：同款参考（v1）（引用 ID：m1）'))
    assert.ok(handoff.items[0].text.includes('尺寸：1:1 方版海报'))
    assert.ok(handoff.items[0].text.includes('未连接真实生图'))
    assert.equal(await page.locator('img').count(), 0)
    assert.equal(await page.locator('[data-visual-ref-empty="brand"]').count(), 0)

    // Mode switch navigates back to shared remake editor without touching copy.
    await page.click('[data-visual-mode-switch="poster-remake"]')
    assert.deepEqual(await page.evaluate(() => window.__calls.selectedPages), ['poster-remake'])
    assert.equal(await page.inputValue('[data-visual-field="topic"]'), '青柚一夏')

    // Missing host callback is reported honestly and keeps input.
    await page.evaluate(() => window.__unmount())
    await mount(page, {
      page: 'posters',
      context: { ...baseContext, spaceId: 'visual-b2-missing' },
      noHandoffCallback: true,
    })
    await page.check('[data-visual-template="center"]')
    await page.fill('[data-visual-field="topic"]', '缺少宿主回调测试')
    await page.fill('[data-visual-field="product-text"]', '青柚气泡水')
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="error"]')
    assert.match(await page.textContent('[data-visual-status="error"]'), /宿主未提供「带到 AI 对话」入口/)
    assert.equal(await page.inputValue('[data-visual-field="topic"]'), '缺少宿主回调测试')
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('poster-remake: no image blocked, ordered refs, carried list sync, same-name ids, failure retry and mode switch', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const baseContext = {
      spaceId: 'visual-b3',
      projectId: 'proj-c',
      materials,
    }
    await mount(page, { page: 'poster-remake', context: baseContext })
    assert.equal(await page.locator('img, input[type="file"]').count(), 0)
    assert.match(await page.textContent('[data-visual-carried-empty]'), /尚未携带任何素材引用/)

    // No reference + no replace: both blocked; focus first invalid target.
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-error="reference"]')
    assert.match(await page.textContent('[data-visual-error="reference"]'), /无参考图不能复刻/)
    await page.waitForSelector('[data-visual-error="replace"]')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 0)
    assert.equal(
      await page.evaluate(() => document.activeElement?.hasAttribute('data-visual-material-select')),
      true,
    )

    // Add two same-label references: ids distinguish them; second added is m2.
    await page.selectOption('[data-visual-material-select]', 'm2')
    await page.click('[data-visual-material-add]')
    await page.waitForSelector('[data-visual-ref-item]')
    assert.equal(await page.locator('[data-visual-ref-item]').nth(0).getAttribute('data-material-id'), 'm2')
    await page.selectOption('[data-visual-material-select]', 'm1')
    await page.click('[data-visual-material-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-ref-item]').length === 2)
    assert.equal(await page.locator('[data-visual-ref-item]').nth(1).getAttribute('data-material-id'), 'm1')
    // Duplicate add is rejected.
    await page.selectOption('[data-visual-material-select]', 'm2')
    await page.click('[data-visual-material-add]')
    await page.waitForSelector('[data-visual-ref-add-error]')
    assert.match(await page.textContent('[data-visual-ref-add-error]'), /已在清单中/)
    // Product image is recorded separately from reference images.
    await page.selectOption('[data-visual-field="product-image-ref"]', 'm3')
    await page.waitForSelector('[data-visual-ref-chip="product-image"]')
    assert.match(await page.textContent('[data-visual-ref-chip="product-image"]'), /产品主图/)
    assert.equal(await page.locator('[data-visual-carried-item]').count(), 3)
    assert.match(await page.locator('[data-visual-carried-item]').nth(0).textContent(), /参考海报图（主参考）/)
    assert.match(await page.locator('[data-visual-carried-item]').nth(2).textContent(), /产品图引用/)

    // Reorder puts m1 first (main reference); remove m2 drops it from task and carried list.
    await page.locator('[data-visual-ref-up]').nth(1).click()
    assert.equal(await page.locator('[data-visual-ref-item]').nth(0).getAttribute('data-material-id'), 'm1')
    assert.match(await page.locator('[data-visual-carried-item]').nth(0).textContent(), /引用 ID：m1/)
    await page.locator('[data-visual-ref-remove]').nth(1).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-ref-item]').length === 1)
    assert.equal(await page.locator('[data-visual-ref-item]').nth(0).getAttribute('data-material-id'), 'm1')
    assert.equal(await page.locator('[data-visual-carried-item]').count(), 2)
    assert.equal(await page.textContent('[data-visual-carried]').then((text) => text.includes('引用 ID：m2')), false)

    // Fill replace/keep and params; failed host callback retains everything.
    await page.fill('[data-visual-field="replace-text"]', '把产品和主标题换成春茶礼盒')
    await page.fill('[data-visual-field="keep-text"]', '保留左右分栏构图和顶部留白')
    await page.click('[data-visual-params-toggle]')
    await page.selectOption('[data-visual-param="ratio"]', 'square')
    await page.selectOption('[data-visual-param="scope"]', 'subject')
    await page.selectOption('[data-visual-param="tone"]', 'brand')
    await page.fill('[data-visual-param="extra"]', '别动角标位置')
    await page.evaluate(() => window.__setBehavior('reject'))
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="error"]')
    assert.match(await page.textContent('[data-visual-status="error"]'), /交给宿主失败：host rejected/)
    assert.match(await page.textContent('[data-visual-status="error"]'), /草稿已保留/)
    assert.equal(await page.inputValue('[data-visual-field="replace-text"]'), '把产品和主标题换成春茶礼盒')
    assert.equal(await page.locator('[data-visual-ref-item]').count(), 1)
    assert.equal(await page.locator('[data-visual-ref-chip="product-image"]').count(), 1)

    // Retry succeeds with only carried refs, and late pending result after cancel is ignored.
    await page.evaluate(() => window.__setBehavior('pending'))
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="sending"]')
    await page.click('[data-visual-cancel]')
    await page.waitForSelector('[data-visual-status="cancelled"]')
    const cancelledCount = await page.evaluate(() => window.__calls.handoffs.length)
    await page.evaluate(() => window.__resolvePending())
    await page.waitForTimeout(80)
    assert.equal(await page.getAttribute('[data-visual-status]', 'data-visual-status'), 'cancelled')
    await page.evaluate(() => window.__setBehavior('resolve'))
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="done"]')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), cancelledCount + 1)
    const handoff = await page.evaluate(() => window.__calls.handoffs.at(-1))
    assert.equal(handoff.pageId, 'poster-remake')
    assert.equal(handoff.methodId, 'poster-remake')
    assert.equal(handoff.presetId, 'visual-design')
    assert.equal(handoff.mode, 'generate')
    assert.ok(handoff.items[0].text.includes('提交前携带素材'))
    assert.ok(handoff.items[0].text.includes('参考海报图（主参考）：同款参考（v1）（引用 ID：m1）'))
    assert.ok(handoff.items[0].text.includes('产品图引用：产品主图（v2）（引用 ID：m3）'))
    assert.equal(handoff.items[0].text.includes('引用 ID：m2'), false)
    assert.ok(handoff.items[0].text.includes('要替换的内容：把产品和主标题换成春茶礼盒'))
    assert.ok(handoff.items[0].text.includes('要保留的内容：保留左右分栏构图和顶部留白'))
    assert.ok(handoff.items[0].text.includes('调整范围：只替换产品主体'))
    assert.ok(handoff.items[0].text.includes('未上传参考图'))
    assert.equal(await page.locator('[data-visual-version]').count(), 0)

    // Revoking a referenced material removes it from refs/carried list and blocks handoff.
    await patchContext(page, { ...baseContext, materials: [materialC] })
    await page.waitForSelector('[data-visual-recovery-notice]')
    assert.match(await page.textContent('[data-visual-recovery-notice]'), /引用已失效/)
    assert.equal(await page.locator('[data-visual-ref-item]').count(), 0)
    assert.equal(await page.locator('[data-visual-carried-item]').count(), 1)
    assert.match(await page.textContent('[data-visual-carried-item]'), /产品图引用/)
    assert.equal(await page.inputValue('[data-visual-field="replace-text"]'), '把产品和主标题换成春茶礼盒')
    const beforeBlocked = await page.evaluate(() => window.__calls.handoffs.length)
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-error="reference"]')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), beforeBlocked)
    assert.equal(await page.inputValue('[data-visual-field="replace-text"]'), '把产品和主标题换成春茶礼盒')

    // Switching back to template mode uses the host's page selector.
    await page.click('[data-visual-mode-switch="posters"]')
    assert.deepEqual(await page.evaluate(() => window.__calls.selectedPages), ['posters'])
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('detail-page: editable screens, add/delete/reorder, target-only handoff, validation and save/return', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const baseContext = {
      spaceId: 'visual-b4',
      projectId: 'proj-d',
      projectName: '详情项目',
      products: [product],
      materials: [],
    }
    await mount(page, { page: 'detail-page', context: baseContext })
    assert.equal(await page.locator('img, input[type="file"]').count(), 0)
    assert.match(await page.textContent('[data-visual-screens-empty]'), /不会一次点击静默触发多次生图/)

    // Missing product and screens: product focused first, then screens add button.
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-error="product"]')
    await page.waitForSelector('[data-visual-error="screens"]')
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-visual-field')), 'product-text')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 0)
    await page.selectOption('[data-visual-field="product-ref"]', 'p1')
    await page.waitForSelector('[data-visual-ref-chip="product"]')
    await page.click('[data-visual-primary]')
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-visual-screen-add'))
    assert.equal(
      await page.evaluate(() => document.activeElement?.hasAttribute('data-visual-screen-add')),
      true,
    )

    // Add two blank screens; focus lands on the new title field.
    await page.click('[data-visual-screen-add]')
    await page.waitForSelector('[data-visual-screen]')
    assert.equal(await page.locator('[data-visual-screen]').count(), 1)
    const firstId = await page.locator('[data-visual-screen]').nth(0).getAttribute('data-visual-screen')
    assert.equal(
      await page.evaluate((id) => document.activeElement?.getAttribute('data-visual-screen-title') === id, firstId),
      true,
    )
    await page.locator(`[data-visual-screen-title="${firstId}"]`).fill('首屏标题')
    await page.locator(`[data-visual-screen-copy="${firstId}"]`).fill('首屏文案，已编辑不应被覆盖')
    await page.click('[data-visual-screen-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-screen]').length === 2)
    const secondId = await page.locator('[data-visual-screen]').nth(1).getAttribute('data-visual-screen')
    await page.locator(`[data-visual-screen-role="${secondId}"]`).selectOption('selling')
    await page.locator(`[data-visual-screen-title="${secondId}"]`).fill('第二屏标题')
    await page.locator(`[data-visual-screen-copy="${secondId}"]`).fill('第二屏文案')
    assert.match(
      await page.locator(`[data-visual-screen-image-status="${secondId}"]`).textContent(),
      /未连接图片执行 · 无图片回执/,
    )
    // Add a third unfinished screen to prove target-only handoff ignores other screens.
    await page.click('[data-visual-screen-add]')
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-screen]').length === 3)
    const thirdId = await page.locator('[data-visual-screen]').nth(2).getAttribute('data-visual-screen')

    // "Only redo screen 2": handoff carries only screen 2, does not touch screen 1.
    await page.locator(`[data-visual-screen-handoff="${secondId}"]`).click()
    await page.waitForSelector('[data-visual-status="done"]')
    const targetHandoff = await page.evaluate(() => window.__calls.handoffs[0])
    assert.equal(targetHandoff.pageId, 'detail-page')
    assert.equal(targetHandoff.methodId, 'detail-page')
    assert.equal(targetHandoff.presetId, 'visual-design')
    assert.equal(targetHandoff.mode, 'rewrite')
    assert.equal(targetHandoff.targetItemId, secondId)
    assert.deepEqual(targetHandoff.items.map((item) => item.id), [secondId])
    assert.ok(targetHandoff.items[0].text.includes('第二屏文案'))
    assert.ok(targetHandoff.draftText.includes('仅重做第 2 屏'))
    assert.equal(targetHandoff.draftText.includes('首屏文案'), false)
    assert.ok(targetHandoff.draftText.includes('未连接图片执行'))
    assert.equal(await page.inputValue(`[data-visual-screen-copy="${firstId}"]`), '首屏文案，已编辑不应被覆盖')
    assert.equal(await page.inputValue(`[data-visual-screen-title="${secondId}"]`), '第二屏标题')

    // Blank target screen is still blocked; format errors show inline.
    await page.locator(`[data-visual-screen-handoff="${thirdId}"]`).click()
    await page.waitForSelector(`[data-visual-error="screen:${thirdId}"]`)
    assert.match(await page.textContent(`[data-visual-error="screen:${thirdId}"]`), /第 3 屏请填写分屏标题或文案/)
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 1)

    // Reorder and delete: screen 2 moves above screen 1; deleting the blank screen keeps edits.
    await page.locator(`[data-visual-screen="${secondId}"] [data-visual-screen-up]`).click()
    assert.equal(await page.locator('[data-visual-screen]').nth(0).getAttribute('data-visual-screen'), secondId)
    assert.equal(await page.locator('[data-visual-screen]').nth(1).getAttribute('data-visual-screen'), firstId)
    assert.equal(await page.inputValue(`[data-visual-screen-copy="${firstId}"]`), '首屏文案，已编辑不应被覆盖')
    await page.locator(`[data-visual-screen="${thirdId}"] [data-visual-screen-delete]`).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-visual-screen]').length === 2)
    assert.match(await page.textContent('[data-visual-screen-notice]'), /已删除第 3 屏/)
    assert.equal(await page.inputValue(`[data-visual-screen-copy="${firstId}"]`), '首屏文案，已编辑不应被覆盖')

    // Changing structure adds only missing roles as blank skeletons and never overwrites.
    await page.selectOption('[data-visual-field="structure"]', 'standard')
    const beforeAdd = await page.locator('[data-visual-screen]').count()
    await page.click('[data-visual-add-structure-screens]')
    await page.waitForFunction((count) => document.querySelectorAll('[data-visual-screen]').length > count, beforeAdd)
    const afterAdd = await page.locator('[data-visual-screen]').count()
    assert.equal(afterAdd, 5, 'hero + selling + scene + spec roles added once alongside existing custom screen')
    assert.match(await page.textContent('[data-visual-screen-notice]'), /未生成文案或图片/)
    assert.equal(await page.inputValue(`[data-visual-screen-copy="${firstId}"]`), '首屏文案，已编辑不应被覆盖')
    // Adding again does not duplicate existing roles.
    await page.click('[data-visual-add-structure-screens]')
    assert.equal(await page.locator('[data-visual-screen]').count(), 5)
    assert.match(await page.textContent('[data-visual-screen-notice]'), /已存在/)

    // Fill the remaining screens so the full handoff validation passes; toggle image need.
    const allIds = await page.locator('[data-visual-screen]').evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-visual-screen')),
    )
    for (const id of allIds) {
      const title = await page.inputValue(`[data-visual-screen-title="${id}"]`)
      const copy = await page.inputValue(`[data-visual-screen-copy="${id}"]`)
      if (!title.trim() && !copy.trim()) {
        await page.locator(`[data-visual-screen-title="${id}"]`).fill(`标题 ${id}`)
      }
    }
    const specId = await page.locator('[data-visual-screen]').evaluateAll((nodes) => {
      for (const node of nodes) {
        const role = node.querySelector('[data-visual-screen-role]')
        if (role && role.value === 'spec') return node.getAttribute('data-visual-screen')
      }
      return null
    })
    assert.ok(specId)
    assert.equal(await page.locator(`[data-visual-screen-image="${specId}"]`).isChecked(), false)
    await page.locator(`[data-visual-screen-image="${specId}"]`).check()
    assert.match(
      await page.locator(`[data-visual-screen-image-status="${specId}"]`).textContent(),
      /未连接图片执行 · 无图片回执/,
    )
    await page.click('[data-visual-params-toggle]')
    await page.selectOption('[data-visual-param="tone"]', 'warm')
    await page.fill('[data-visual-param="extra"]', '先提纲，逐屏确认')
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="done"]')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 2)
    const fullHandoff = await page.evaluate(() => window.__calls.handoffs[1])
    assert.equal(fullHandoff.mode, 'generate')
    assert.equal(fullHandoff.items.length, 5)
    assert.equal(fullHandoff.selectedItemIds.length, 5)
    assert.ok(fullHandoff.items.some((item) => item.text.includes('首屏文案，已编辑不应被覆盖')))
    assert.ok(fullHandoff.draftText.includes('文案语气：温和亲切'))
    assert.ok(fullHandoff.draftText.includes('未连接真实生图'))
    assert.ok(fullHandoff.draftText.includes('文字草稿不代表整屏完成'))
    assert.equal(await page.locator('img').count(), 0)

    // Save a snapshot, then leave/re-enter restores the edited screens and params.
    await page.click('[data-visual-draft-save]')
    await page.waitForSelector('[data-visual-version]')
    assert.equal(await page.locator('[data-visual-version]').count(), 1)
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(() => !document.querySelector('[data-visual-page]'))
    await mount(page, { page: 'detail-page', context: baseContext })
    assert.equal(await page.locator('[data-visual-screen]').count(), 5)
    assert.equal(await page.inputValue(`[data-visual-screen-copy="${firstId}"]`), '首屏文案，已编辑不应被覆盖')
    assert.equal(await page.locator('[data-visual-version]').count(), 1)
    assert.equal(await page.locator('[data-visual-status]').getAttribute('data-visual-status'), 'idle')
    // Restore snapshot after edits requires confirmation and keeps other screens.
    await page.locator(`[data-visual-screen-copy="${firstId}"]`).fill('快照后的改动')
    await page.locator('[data-visual-version-restore]').nth(0).click()
    await page.waitForSelector('[data-visual-restore-confirm]')
    await page.click('[data-visual-restore-accept]')
    await page.waitForFunction(
      (id) => document.querySelector(`[data-visual-screen-copy="${id}"]`)?.value === '首屏文案，已编辑不应被覆盖',
      firstId,
    )
    assert.equal(await page.locator('[data-visual-version]').count(), 1)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('narrow layout, dark theme contrast, reduced motion and style lifecycle', async (t) => {
  const session = await openPage(t, { width: 390, height: 844 })
  if (!session) return
  const { context, page, errors } = session
  try {
    const baseContext = {
      spaceId: 'visual-b5',
      projectId: 'proj-e',
      products: [product],
      materials,
    }
    await mount(page, { page: 'detail-page', context: baseContext })
    // Exactly one stylesheet per owner.
    assert.equal(await page.locator('style[data-no996-studios]').count(), 1)
    assert.equal(await page.locator('style[data-no996-visual-pages]').count(), 1)

    await page.selectOption('[data-visual-field="product-ref"]', 'p1')
    await page.click('[data-visual-screen-add]')
    await page.waitForSelector('[data-visual-screen]')
    const id = await page.locator('[data-visual-screen]').nth(0).getAttribute('data-visual-screen')
    await page.locator(`[data-visual-screen-title="${id}"]`).fill('一个非常非常长的首屏标题用于检查窄屏下文案会自动换行而不会把操作按钮挤出屏幕')
    await page.locator(`[data-visual-screen-copy="${id}"]`).fill(
      '这是一段很长的分屏文案，用来验证 390px 窄屏下卡片、按钮与输入框都不会横向溢出，也不会挡住主操作。'.repeat(3),
    )
    await page.click('[data-visual-add-structure-screens]')
    await page.click('[data-visual-params-toggle]')
    await page.locator(`[data-visual-screen-up]`).nth(1).click()
    await page.locator(`[data-visual-screen-down]`).nth(0).click()

    const narrow = await page.evaluate(() => {
      const root = document.documentElement
      const primary = document.querySelector('[data-visual-primary]').getBoundingClientRect()
      const controls = Array.from(
        document.querySelectorAll(
          '.no996-visual button, .no996-visual input, .no996-visual textarea, .no996-visual select',
        ),
      ).filter((element) => element.offsetParent !== null)
      const rects = controls.map((element) => element.getBoundingClientRect())
      return {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        innerWidth: window.innerWidth,
        primaryLeft: primary.left,
        primaryRight: primary.right,
        primaryVisible: primary.width > 0 && primary.height >= 32,
        maxRight: Math.max(...rects.map((rect) => rect.right)),
        minLeft: Math.min(...rects.map((rect) => rect.left)),
      }
    })
    assert.ok(narrow.scrollWidth <= narrow.clientWidth + 1, `narrow overflow: ${JSON.stringify(narrow)}`)
    assert.ok(narrow.maxRight <= narrow.innerWidth + 1, `controls overflow: ${JSON.stringify(narrow)}`)
    assert.ok(narrow.minLeft >= -1)
    assert.equal(narrow.primaryLeft >= 0 && narrow.primaryRight <= narrow.innerWidth + 1, true)
    assert.equal(narrow.primaryVisible, true)

    // Theme contrast for surfaces/text >= 4.5 in both light and dark.
    const contrast = await page.evaluate(() => {
      const parseRgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number)
      const luminance = (value) => {
        const [r, g, b] = parseRgb(value).map((channel) => {
          const s = channel / 255
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const ratio = (foreground, background) => {
        const a = luminance(foreground)
        const b = luminance(background)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }
      const read = () => {
        const card = getComputedStyle(document.querySelector('.no996-visual__form'))
        const title = getComputedStyle(document.querySelector('.no996-studio__title'))
        const status = getComputedStyle(document.querySelector('[data-visual-status]'))
        const meta = getComputedStyle(document.querySelector('.no996-studio__hint'))
        return {
          cardBg: card.backgroundColor,
          cardText: card.color,
          titleColor: title.color,
          statusBg: status.backgroundColor,
          statusText: status.color,
          metaText: meta.color,
          metaBg: getComputedStyle(document.querySelector('.no996-visual__form')).backgroundColor,
        }
      }
      const light = read()
      document.body.setAttribute('data-ds-dark-theme', '')
      const dark = read()
      document.body.removeAttribute('data-ds-dark-theme')
      return {
        light,
        dark,
        lightCard: ratio(light.cardText, light.cardBg),
        darkCard: ratio(dark.cardText, dark.cardBg),
        lightTitle: ratio(light.titleColor, light.cardBg),
        darkTitle: ratio(dark.titleColor, dark.cardBg),
        lightStatus: ratio(light.statusText, light.statusBg),
        darkStatus: ratio(dark.statusText, dark.statusBg),
        lightMeta: ratio(light.metaText, light.metaBg),
        darkMeta: ratio(dark.metaText, dark.metaBg),
      }
    })
    assert.notEqual(contrast.light.cardBg, contrast.dark.cardBg)
    for (const key of ['lightCard', 'darkCard', 'lightTitle', 'darkTitle', 'lightStatus', 'darkStatus', 'lightMeta', 'darkMeta']) {
      assert.ok(contrast[key] >= 4.5, `${key} contrast ${contrast[key]}`)
    }

    // Reduced motion disables spinner animation and transitions while waiting on host.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.evaluate(() => window.__setBehavior('pending'))
    await page.click('[data-visual-add-structure-screens]')
    // Fill any still-blank screens so the primary click reaches the host handoff.
    const screenIds = await page
      .locator('[data-visual-screen]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-visual-screen')))
    for (const screenId of screenIds) {
      const titleValue = await page.inputValue(`[data-visual-screen-title="${screenId}"]`)
      const copyValue = await page.inputValue(`[data-visual-screen-copy="${screenId}"]`)
      if (!titleValue.trim() && !copyValue.trim()) {
        await page.locator(`[data-visual-screen-title="${screenId}"]`).fill(`补全 ${screenId}`)
      }
    }
    await page.waitForFunction(() => {
      const nodes = Array.from(document.querySelectorAll('[data-visual-screen]'))
      return nodes.length > 0 && nodes.every((node) => {
        const title = node.querySelector('[data-visual-screen-title]')
        const copy = node.querySelector('[data-visual-screen-copy]')
        return Boolean(title?.value.trim() || copy?.value.trim())
      })
    })
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="sending"]')
    const motion = await page.evaluate(() => {
      const spinner = document.querySelector('.no996-visual__status .no996-studio__spinner')
      const primary = document.querySelector('[data-visual-primary]')
      return {
        spinnerExists: Boolean(spinner),
        animationName: spinner ? getComputedStyle(spinner).animationName : 'missing',
        animationDuration: spinner ? getComputedStyle(spinner).animationDuration : 'missing',
        transitionDuration: getComputedStyle(primary).transitionDuration,
      }
    })
    assert.equal(motion.spinnerExists, true)
    assert.equal(motion.animationName, 'none')
    assert.ok(parseFloat(motion.animationDuration) < 0.01, `spinner duration ${motion.animationDuration}`)
    assert.ok(parseFloat(motion.transitionDuration.split(',')[0]) < 0.01, `transition ${motion.transitionDuration}`)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.click('[data-visual-cancel]')
    await page.waitForSelector('[data-visual-status="cancelled"]')

    // Unmount removes styles; re-mount restores memory draft.
    await page.evaluate(() => window.__unmount())
    await page.waitForFunction(
      () =>
        !document.querySelector('style[data-no996-visual-pages]') &&
        !document.querySelector('style[data-no996-studios]') &&
        !document.querySelector('[data-visual-page]'),
    )
    await mount(page, { page: 'detail-page', context: baseContext })
    const restoredCopyLength = (await page.inputValue(`[data-visual-screen-copy="${id}"]`)).length
    assert.equal(restoredCopyLength > 10, true)
    assert.equal(await page.locator('[data-visual-status]').getAttribute('data-visual-status'), 'idle')
    assert.equal(await page.locator('style[data-no996-studios]').count(), 1)
    assert.equal(await page.locator('style[data-no996-visual-pages]').count(), 1)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})

test('project/space switching isolates drafts and late handoff results never leak', async (t) => {
  const session = await openPage(t)
  if (!session) return
  const { context, page, errors } = session
  try {
    const contextA = {
      spaceId: 'visual-b6',
      projectId: 'proj-a',
      projectName: '项目 A',
      products: [product],
      materials,
    }
    const contextB = {
      spaceId: 'visual-b6',
      projectId: 'proj-b',
      projectName: '项目 B',
      products: [product],
      materials,
    }
    await mount(page, { page: 'poster-remake', context: contextA })
    await page.selectOption('[data-visual-material-select]', 'm1')
    await page.click('[data-visual-material-add]')
    await page.waitForSelector('[data-visual-ref-item]')
    await page.fill('[data-visual-field="replace-text"]', 'A 项目的替换内容')
    await page.evaluate(() => window.__setBehavior('pending'))
    await page.click('[data-visual-primary]')
    await page.waitForSelector('[data-visual-status="sending"]')
    assert.equal(await page.evaluate(() => window.__calls.handoffs.length), 1)

    // Switch to project B: remount isolated inputs; old pending callback is ignored.
    await patchContext(page, contextB)
    await page.waitForFunction(() => document.querySelector('[data-visual-field="replace-text"]')?.value === '')
    assert.equal(await page.locator('[data-visual-ref-item]').count(), 0)
    assert.equal(await page.locator('[data-visual-status]').getAttribute('data-visual-status'), 'idle')
    assert.equal(await page.locator('[data-visual-primary]').isDisabled(), false)
    await page.evaluate(() => window.__resolvePending())
    await page.waitForTimeout(120)
    assert.equal(await page.locator('[data-visual-status]').getAttribute('data-visual-status'), 'idle')
    assert.equal((await page.textContent('body')).includes('草稿已准备并打开官方 AI 对话'), false)
    assert.equal(await page.inputValue('[data-visual-field="replace-text"]'), '')

    // Project B has its own draft; return to A restores A's draft without pending state.
    await page.fill('[data-visual-field="replace-text"]', 'B 项目的替换内容')
    await patchContext(page, contextA)
    await page.waitForFunction(
      () => document.querySelector('[data-visual-field="replace-text"]')?.value === 'A 项目的替换内容',
    )
    assert.equal(await page.locator('[data-visual-ref-item]').count(), 1)
    assert.equal(await page.locator('[data-visual-status]').getAttribute('data-visual-status'), 'idle')
    assert.equal(await page.locator('[data-visual-primary]').isDisabled(), false)
    await patchContext(page, contextB)
    await page.waitForFunction(
      () => document.querySelector('[data-visual-field="replace-text"]')?.value === 'B 项目的替换内容',
    )
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
