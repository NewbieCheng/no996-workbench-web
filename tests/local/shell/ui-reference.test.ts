import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import * as ui from '../../../src/local/ui-reference/index.ts'
import { LOCAL_REFERENCE_PAGES } from '../../../src/local/shell-model.ts'

function read(relative: string): string {
  return readFileSync(join(process.cwd(), relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const fromImports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...fromImports, ...sideEffectImports]
}

test('shared product fixtures cover the demo, missing-material and empty states', () => {
  assert.equal(ui.demoProduct.id, 'demo-product')
  assert.equal(ui.demoProduct.name, '青柚气泡水')
  assert.equal(ui.demoProduct.status, 'ready')
  assert.ok(ui.demoProduct.description.length > 20)
  assert.ok(ui.demoProduct.targetUsers.length >= 2)
  assert.ok(ui.demoProduct.scenarios.length >= 3)
  assert.ok(ui.demoProduct.materials.length >= 3)
  assert.ok(ui.demoProduct.imageIds.length >= 8)
  assert.equal(new Set(ui.demoProduct.imageIds).size, ui.demoProduct.imageIds.length)

  assert.deepEqual(
    ui.demoDocs.map((doc) => doc.id),
    ['product-master-doc', 'selling-point-card', 'user-insight-card'],
  )
  for (const doc of ui.demoDocs) {
    assert.equal(doc.productId, ui.demoProduct.id)
    assert.equal(doc.status, 'confirmed')
    assert.ok(doc.sections.length >= 1)
    assert.ok(doc.sections.every((section) => section.heading && section.paragraphs.length > 0))
    assert.equal(ui.demoDocById[doc.id]?.title, doc.title)
  }
  assert.equal(ui.demoCognition.productId, ui.demoProduct.id)
  assert.equal(ui.demoCognition.status, 'confirmed')
  assert.ok(ui.demoCognition.keywords.length >= 3)
  assert.ok(ui.demoSellingPoints.length >= 3)
  assert.ok(ui.demoSellingPoints.every((item) => item.title && item.description && item.evidence))
  assert.ok(ui.demoInsights.length >= 3)
  assert.ok(ui.demoInsights.every((item) => item.title && item.description && item.opportunity))

  assert.equal(ui.missingMaterialsProduct.id, 'missing-materials-product')
  assert.equal(ui.missingMaterialsProduct.status, 'missing-materials')
  assert.ok(ui.missingMaterialsProduct.name.length > 0)
  assert.equal(ui.missingMaterialsProduct.materials.length, 0)
  assert.equal(ui.missingMaterialsProduct.imageIds.length, 0)
  assert.equal(ui.missingMaterialsCognition.status, 'not-generated')
  assert.equal(ui.emptyProduct.id, 'empty-product')
  assert.equal(ui.emptyProduct.status, 'empty')
  assert.equal(ui.emptyProduct.name, '')
  assert.deepEqual(
    ui.demoProductList.map((product) => product.id),
    ['demo-product', 'missing-materials-product'],
  )
  assert.equal(ui.demoProductList.some((product) => product.status === 'empty'), false)
  assert.equal(new Set(Object.values(ui.productById).map((product) => product.id)).size, 3)
})

test('photo angles, output kinds and the three poster/detail systems use the agreed options', () => {
  assert.deepEqual(
    ui.PHOTO_ANGLES.map((item) => item.label),
    ['正面', '45°', '侧面', '背面', '俯视', '细节', '包装', '场景'],
  )
  assert.deepEqual(
    ui.IMAGE_OUTPUT_KINDS.map((item) => item.id),
    ['white-background', 'scene', 'selling-point-annotation'],
  )
  assert.equal(ui.demoSourcePhotos.length, 8)
  assert.deepEqual(
    ui.demoSourcePhotos.map((item) => item.angle).sort(),
    ui.PHOTO_ANGLES.map((item) => item.id).sort(),
  )
  assert.equal(ui.demoSourcePhotos.filter((item) => item.isMain).length, 1)
  assert.equal(ui.demoSourcePhotos.every((item) => item.productId === 'demo-product' && item.role === 'source'), true)

  assert.equal(ui.demoSceneImages.length, 3)
  assert.deepEqual(
    ui.demoSceneImages.map((item) => item.sceneLabel).sort(),
    ['午后加冰', '朋友聚会', '通勤随身'].sort(),
  )
  assert.equal(ui.demoOutputPreviews.length, 3)
  assert.deepEqual(
    ui.demoOutputPreviews.map((item) => item.outputKind).sort(),
    ui.IMAGE_OUTPUT_KINDS.map((item) => item.id).sort(),
  )
  assert.equal(ui.demoOutputPreviews.every((item) => item.role === 'output'), true)

  assert.deepEqual(ui.POSTER_KINDS.map((item) => item.id), [
    'marketing-scene',
    'marketing-selling-point',
    'product-ingredient',
  ])
  assert.deepEqual(ui.POSTER_SIZES.map((item) => item.id), ['3:4', '9:16', '1:1'])
  assert.deepEqual(ui.POSTER_THEMES.map((item) => item.label), ['暖棕', '红白', '翠绿'])
  assert.deepEqual(ui.DETAIL_THEMES.map((item) => item.label), ['红白', '暖棕', '深蓝'])
  assert.deepEqual(ui.POSTER_REMAKE_STEPS.map((item) => item.label), ['参考海报', '拆解要点', '我的文案', '质检生成'])
  assert.deepEqual(ui.DETAIL_STEPS.map((item) => item.label), ['资料交接卡', '内容框架', '选定文案', '分屏线框', '视觉导出'])
  assert.deepEqual(ui.PRODUCT_HUB_STEPS.map((item) => item.label), ['产品资料', '基础认知', '三份母文档'])
  assert.equal(ui.DETAIL_FRAMEWORKS.length, 3)
  assert.equal(ui.POSTER_REMAKE_STEPS[0]?.id, 'reference')
})

test('sample posters cover all three templates, sizes and themes and reference real local images', () => {
  assert.equal(ui.referencePoster.id, 'poster-reference')
  assert.equal(ui.referencePoster.status, 'reference')
  assert.ok(ui.posterCopyById[ui.referencePoster.copyId])
  assert.deepEqual(ui.posterCopies.map((copy) => copy.id).sort(), [
    'copy-ingredient',
    'copy-reference',
    'copy-scene',
    'copy-selling',
  ])
  for (const copy of ui.posterCopies) {
    assert.ok(copy.title.includes('\n'))
    assert.ok(copy.subtitle.length > 0)
    assert.ok(copy.bullets.length >= 3)
    assert.ok(copy.callToAction.length > 0)
    assert.ok(copy.badge.length > 0)
  }

  assert.ok(ui.samplePosters.length >= 3)
  assert.deepEqual(
    [...new Set(ui.samplePosters.map((poster) => poster.kind))].sort(),
    ui.POSTER_KINDS.map((item) => item.id).sort(),
  )
  assert.deepEqual(
    [...new Set(ui.samplePosters.map((poster) => poster.size))].sort(),
    ui.POSTER_SIZES.map((item) => item.id).sort(),
  )
  assert.deepEqual(
    [...new Set(ui.samplePosters.map((poster) => poster.theme))].sort(),
    ui.POSTER_THEMES.map((item) => item.id).sort(),
  )
  const dimensionBySize: Record<string, [number, number]> = { '3:4': [720, 960], '9:16': [720, 1280], '1:1': [720, 720] }
  for (const poster of [ui.referencePoster, ...ui.samplePosters]) {
    const copy = ui.posterCopyById[poster.copyId]
    assert.ok(copy, poster.copyId)
    assert.ok(ui.posterById[poster.id])
    const preview = ui.demoImages[poster.previewImageId]
    assert.ok(preview, poster.previewImageId)
    assert.deepEqual([preview.width, preview.height], dimensionBySize[poster.size])
    assert.ok(ui.demoImages[poster.imageId], poster.imageId)
  }

  assert.equal(ui.referencePosterAnalysis.posterId, ui.referencePoster.id)
  assert.equal(ui.referencePosterAnalysis.status, 'ready')
  assert.ok(ui.referencePosterAnalysis.summary.length > 10)
  assert.ok(ui.referencePosterAnalysis.colorNotes.length >= 2)
  assert.ok(ui.referencePosterAnalysis.layoutNotes.length >= 2)
  assert.ok(ui.referencePosterAnalysis.textNotes.length >= 2)
  assert.deepEqual(
    [...new Set(ui.referencePosterAnalysis.items.map((item) => item.dimension))].sort(),
    ['color', 'layout', 'text'],
  )
  assert.ok(ui.referencePosterAnalysis.items.some((item) => item.editable === false))
  assert.ok(ui.referencePosterAnalysis.items.some((item) => item.editable === true))
})

test('detail page sample keeps the five-step structure, three copy versions and three themes', () => {
  assert.equal(ui.sampleDetailPage.productId, 'demo-product')
  assert.equal(ui.sampleDetailPage.status, 'sample')
  assert.equal(ui.sampleDetailPage.screens.length, 5)
  assert.deepEqual(ui.sampleDetailPage.screens.map((screen) => screen.index), [0, 1, 2, 3, 4])
  assert.deepEqual(
    ui.sampleDetailPage.screens.map((screen) => screen.layout),
    ['hero', 'split', 'cards', 'quote', 'specs'],
  )
  assert.equal(ui.sampleDetailPage.screens.every((screen) => screen.role && screen.title && screen.body && screen.note), true)
  assert.deepEqual(ui.detailCopyVersions.map((copy) => copy.id), ['A', 'B', 'C'])
  assert.equal(ui.detailCopyVersions.every((copy) => copy.paragraphs.length >= 2 && copy.bullets.length >= 2), true)
  assert.equal(ui.detailCopyById[ui.sampleDetailPage.copyVersionId]?.label.includes('场景'), true)
  assert.equal(ui.detailHandoff.productId, 'demo-product')
  assert.equal(ui.detailHandoff.materialsComplete, true)
  assert.equal(ui.detailHandoffMissing.productId, 'missing-materials-product')
  assert.equal(ui.detailHandoffMissing.materialsComplete, false)
  assert.ok(ui.detailHandoffMissing.missingMaterials.length >= 2)
  assert.equal(ui.detailHandoffByProduct['missing-materials-product']?.confirmed, false)

  assert.deepEqual(
    ui.detailHistoryItems.map((item) => item.theme).sort(),
    ui.DETAIL_THEMES.map((theme) => theme.id).sort(),
  )
  for (const screen of ui.sampleDetailPage.screens) {
    assert.ok(ui.demoImages[screen.imageId], screen.imageId)
  }
  for (const item of ui.detailHistoryItems) {
    const preview = ui.demoImages[item.previewImageId]
    assert.ok(preview, item.previewImageId)
    assert.ok(preview.height > preview.width, 'detail long image is portrait')
    assert.ok(ui.detailCopyById[item.copyVersionId])
    assert.ok(ui.DETAIL_FRAMEWORKS.some((framework) => framework.id === item.framework))
  }
})

test('all local sample images are safe data:image/svg+xml assets, never remote or executable', () => {
  const images = Object.entries(ui.demoImages)
  assert.ok(ui.demoImageCount >= 18)
  assert.equal(images.length, ui.demoImageCount)
  const prefix = 'data:image/svg+xml;charset=utf-8,'
  for (const [key, image] of images) {
    assert.equal(key, image.id)
    assert.ok(image.width > 0 && image.height > 0, image.id)
    assert.ok(image.label && image.alt, image.id)
    assert.ok(image.palette.length >= 3, image.id)
    assert.ok(image.src.startsWith(prefix), image.id)
    const svg = decodeURIComponent(image.src.slice(prefix.length))
    assert.ok(svg.startsWith('<svg '), image.id)
    assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'), image.id)
    assert.equal(/<script/i.test(svg), false, `${image.id} must not contain script`)
    assert.equal(/<foreignObject/i.test(svg), false, image.id)
    assert.equal(/\son[a-z]+\s*=/i.test(svg), false, `${image.id} must not contain event handlers`)
    assert.equal(/javascript:/i.test(svg), false, image.id)
    assert.equal(/<(?:image|use|iframe|object|embed)\b/i.test(svg), false, image.id)
    const urls = [...svg.matchAll(/https?:\/\/[^"'\s<>]+/g)].map((match) => match[0])
    assert.deepEqual([...new Set(urls)], ['http://www.w3.org/2000/svg'], `${image.id} may only name the SVG namespace`)
  }
  assert.deepEqual(
    Object.keys(ui.demoImages).sort(),
    [
      'photo-front',
      'photo-angle-45',
      'photo-side',
      'photo-back',
      'photo-top',
      'photo-detail',
      'photo-package',
      'scene-ice',
      'scene-commute',
      'scene-party',
      'output-white',
      'output-scene',
      'output-annotation',
      'poster-reference',
      'poster-finished-scene',
      'poster-finished-selling',
      'poster-finished-ingredient',
      'detail-preview-red-white',
      'detail-preview-warm-brown',
      'detail-preview-deep-blue',
    ].sort(),
  )
})

test('every fixture image reference resolves through demoImages', () => {
  for (const id of ui.demoProduct.imageIds) assert.ok(ui.demoImages[id], `product image ${id}`)
  assert.ok(ui.demoImages[ui.referencePoster.previewImageId])
  assert.ok(ui.demoImages[ui.referencePoster.imageId])
  for (const poster of ui.samplePosters) {
    assert.ok(ui.demoImages[poster.previewImageId])
    assert.ok(ui.demoImages[poster.imageId])
  }
  for (const screen of ui.sampleDetailPage.screens) assert.ok(ui.demoImages[screen.imageId])
  for (const item of ui.detailHistoryItems) assert.ok(ui.demoImages[item.previewImageId])
  assert.equal(ui.getDemoImage('photo-front')?.id, 'photo-front')
  assert.equal(ui.getDemoImage('missing-image'), undefined)
})

test('preview notices keep the UI preview wording in both locales and never claim real success', () => {
  assert.ok(ui.PREVIEW_ACTIONS.length >= 40)
  const ids = ui.PREVIEW_ACTIONS.map(([id]) => id)
  assert.equal(new Set(ids).size, ids.length)
  for (const [id, zh, en] of ui.PREVIEW_ACTIONS) {
    assert.ok(id.length > 0 && zh.length > 0 && en.length > 0, id)
    assert.equal(ui.isPreviewAction(id), true)
    assert.equal(ui.previewActionLabel(id, 'zh-CN'), zh)
    assert.equal(ui.previewActionLabel(id, 'en-US'), en)
  }
  assert.equal(ui.isPreviewAction('not-an-action'), false)
  assert.ok(ui.PREVIEW_ACTION_IDS.includes('generate-cognition'))

  const zh = ui.previewNotice('generate-cognition', { target: '青柚气泡水', effect: '已切换到示例认知。' })
  assert.equal(zh.kind, 'preview')
  assert.equal(zh.locale, 'zh-CN')
  assert.equal(zh.label, 'UI 预览')
  assert.equal(zh.action, 'generate-cognition')
  assert.ok(zh.text.startsWith('UI 预览：「生成基础认知」'))
  assert.ok(zh.text.includes('（青柚气泡水）'))
  assert.ok(zh.text.includes('未连接真实服务'))
  assert.ok(zh.text.includes('已切换到示例认知。'))
  assert.ok(zh.text.includes('不会调用模型'))
  assert.ok(zh.text.includes('生成真实文件'))
  assert.equal(ui.previewNoticeText('generate-cognition', { target: '青柚气泡水', effect: '已切换到示例认知。' }), zh.text)

  const en = ui.previewNotice('export-poster', { locale: 'en-US', target: 'Poster A' })
  assert.equal(en.label, 'UI preview')
  assert.equal(en.locale, 'en-US')
  assert.ok(en.text.startsWith('UI preview: “Export poster”'))
  assert.ok(en.text.includes('no real service is connected'))
  assert.ok(en.text.includes('It does not call a model'))

  const custom = ui.createPreviewNotice('自定义演示动作', { target: '分屏 2', effect: '已切换到示例结果。' })
  assert.ok(custom.text.includes('UI 预览：「自定义演示动作」（分屏 2）'))
  assert.ok(custom.text.includes('不会调用模型'))
  const customEn = ui.createPreviewNotice('Custom demo action', { locale: 'en-US' })
  assert.ok(customEn.text.includes('UI preview: “Custom demo action”'))

  const unsupported = ui.unavailableNotice('真实上传', { target: '产品素材' })
  assert.equal(unsupported.kind, 'unsupported')
  assert.ok(unsupported.text.includes('UI 预览'))
  assert.ok(unsupported.text.includes('暂未连接真实服务'))
  assert.equal(ui.previewFooterNote('zh-CN').includes('不生成真实文件'), true)
  assert.equal(ui.previewFooterNote('en-US').includes('no model'), true)
})

test('ui-reference pure modules stay free of React, old services, network and storage', () => {
  const dir = join(process.cwd(), 'src', 'local', 'ui-reference')
  const files = readdirSync(dir).filter((name) => /\.(?:ts|tsx|css)$/.test(name))
  assert.ok(files.includes('index.ts') && files.includes('PageStubs.tsx'))
  const pureModules = ['index.ts', 'types.ts', 'catalog.ts', 'fixtures.ts', 'assets.ts', 'notices.ts']
  for (const file of pureModules) {
    const source = read(`src/local/ui-reference/${file}`)
    const code = stripComments(source)
    for (const specifier of importsOf(source)) {
      assert.ok(specifier.startsWith('./'), `${file} may only import local pure modules, got ${specifier}`)
    }
    assert.equal(/\b(?:require|fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\b/.test(code), false, file)
    assert.equal(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(code), false, file)
    assert.equal(source.includes('dangerouslySetInnerHTML'), false, file)
  }
  for (const file of files) {
    const source = stripComments(read(`src/local/ui-reference/${file}`))
    assert.equal(source.includes('dangerouslySetInnerHTML'), false, file)
    assert.equal(/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\s*\(/.test(source), false, file)
    assert.equal(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(source), false, file)
  }
  const tsxImports = [...importsOf(read('src/local/ui-reference/PageStubs.tsx')), ...importsOf(read('src/local/ui-reference/LocalReferenceLinks.tsx'))]
  for (const specifier of tsxImports) {
    assert.equal(
      /auth|services\/|@\/api|workbench-tasks|features\/(?!ai-assistant)/.test(specifier),
      false,
      `unexpected tsx import ${specifier}`,
    )
  }
})

test('local navigation lists all original UI reference pages by group with locale keys', () => {
  const navigation = read('src/app/navigation.ts')
  const blockStart = navigation.indexOf('export const localReferenceNavigation')
  assert.ok(blockStart > 0)
  const blockEnd = navigation.indexOf('/** 五页参考路由', blockStart)
  const block = navigation.slice(blockStart, blockEnd > 0 ? blockEnd : undefined)
  const ids = [...block.matchAll(/id:\s*'([^']+)'/g)].map((match) => match[1])
  assert.deepEqual(ids, [...LOCAL_REFERENCE_PAGES])
  const paths = [...block.matchAll(/path:\s*'([^']+)'/g)].map((match) => match[1])
  assert.deepEqual(paths, LOCAL_REFERENCE_PAGES.map((page) => `/workbench/${page}`))
  assert.equal(ids.length, 18)
  assert.deepEqual(ids.slice(0, 6), ['persona', 'product-hub', 'product-images', 'template-posters', 'poster-remake', 'detail-page'])
  assert.equal(ids.includes('ip-video'), false)
  assert.equal(ids.includes('video-factory'), false)
  assert.equal((block.match(/groupKey:\s*'navGroupContent'/g) ?? []).length, 13)
  assert.equal((block.match(/groupKey:\s*'navGroupAv'/g) ?? []).length, 2)
  assert.equal((block.match(/groupKey:\s*'navGroupDownload'/g) ?? []).length, 1)
  assert.equal((block.match(/groupKey:\s*'navGroupAccount'/g) ?? []).length, 2)
  assert.equal((block.match(/labelKey:\s*'[^']+'/g) ?? []).length, 18)
  assert.equal((block.match(/descriptionKey:\s*'[^']+'/g) ?? []).length, 18)
  assert.ok(navigation.includes('export const showTeamPages = import.meta.env.DEV || import.meta.env.MODE === \'team-demo\''))
  assert.ok(navigation.includes('export const localWorkbenchNavigation = teamNavigation'))

  const zh = JSON.parse(read('src/i18n/locales/zh-CN/workbench.json')) as Record<string, string>
  const en = JSON.parse(read('src/i18n/locales/en-US/workbench.json')) as Record<string, string>
  const keys = [
    'navProductHub',
    'navDescProductHub',
    'navProductImages',
    'navDescProductImages',
    'navTemplatePosters',
    'navDescTemplatePosters',
    'navPosterRemake',
    'navDescPosterRemake',
    'navDetailPage',
    'navDescDetailPage',
    'localReferenceNavAria',
    'uiReferencePreviewBadge',
    'uiReferenceStubEyebrow',
    'uiReferenceStubNote',
    'uiReferenceStubSampleLabel',
    'uiReferenceStubAction',
    'uiReferenceFooterNote',
  ]
  for (const key of keys) {
    assert.ok(zh[key]?.length, `zh ${key}`)
    assert.ok(en[key]?.length, `en ${key}`)
  }
  for (const labelKey of [...block.matchAll(/labelKey:\s*'([^']+)'/g)].map((match) => match[1]!)) {
    assert.ok(zh[labelKey] && en[labelKey], labelKey)
  }
  for (const descKey of [...block.matchAll(/descriptionKey:\s*'([^']+)'/g)].map((match) => match[1]!)) {
    assert.ok(zh[descKey] && en[descKey], descKey)
  }
})

test('local shell mounts the five reference routes and navigation slot without old providers', () => {
  const entry = read('src/local/LocalWorkbench.tsx')
  assert.ok(entry.includes("import { LocalReferenceLinks } from './ui-reference/LocalReferenceLinks.tsx'"))
  assert.ok(entry.includes('<LocalReferenceLinks'))
  assert.ok(entry.includes('LOCAL_REFERENCE_PAGES.map('))
  assert.ok(entry.includes('<LocalReferencePageView page={page} />'))
  assert.ok(entry.includes('<ReferencePage />'))
  assert.equal(entry.includes('ReferencePageStub'), false)
  assert.ok(entry.includes('data-lw-reference-page={page}'))
  assert.ok(entry.includes("team: true") && entry.includes('full: false'))
  assert.equal((entry.match(/<LocalAssistantPanel\b/g) ?? []).length, 1)
  assert.ok(entry.includes('useAssistantPanelOpen'))
  for (const bad of ['auth/AuthContext', 'services/workbench-tasks', 'features/auth', 'app/WorkbenchLayout']) {
    assert.equal(importsOf(entry).some((specifier) => specifier.includes(bad)), false, bad)
  }
  for (const [page, path] of [
    ['persona', '@/features/persona/ui-reference/PersonaReferencePage'],
    ['product-hub', '@/features/product-hub/ProductHubPage'],
    ['product-images', '@/features/product-images/ProductImagesPage'],
    ['template-posters', '@/features/template-posters/TemplatePostersPage'],
    ['poster-remake', '@/features/poster-remake/PosterRemakePage'],
    ['detail-page', '@/features/detail-page/DetailPage'],
    ['product-position', '@/features/product-position/ui-reference/ProductPositionReferencePage'],
    ['titles', '@/features/titles/ui-reference/TitlesReferencePage'],
    ['xiaohongshu', '@/features/xiaohongshu/ui-reference/XiaohongshuReferencePage'],
    ['wechat-article', '@/features/wechat-article/ui-reference/WechatArticleReferencePage'],
    ['moments', '@/features/moments/ui-reference/MomentsReferencePage'],
    ['voice', '@/features/voice/ui-reference/VoiceReferencePage'],
    ['digital-human', '@/features/digital-human/ui-reference/DigitalHumanReferencePage'],
    ['extension', '@/features/extension/ui-reference/ExtensionReferencePage'],
    ['account', '@/features/account/ui-reference/AccountReferencePage'],
    ['membership', '@/features/membership/ui-reference/MembershipReferencePage'],
  ]) {
    assert.ok(entry.includes(`'${page}': lazy(`), page)
    assert.ok(entry.includes(`import('${path}')`), path)
  }
  assert.ok(entry.includes("import('@/features/script-lab/ui-reference/ScriptLabReferencePage')"))
  assert.ok(entry.includes('<ScriptLabReference mode={page === \'video-script\' ? \'video\' : \'live\'} />'))
})
