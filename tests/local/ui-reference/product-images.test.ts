import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as ui from '../../../src/local/ui-reference/index.ts'
import * as model from '../../../src/features/product-images/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const PAGE = 'src/features/product-images/ProductImagesPage.tsx'
const MODEL = 'src/features/product-images/model.ts'
const CSS = 'src/features/product-images/product-images.css'

function readSource(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const fromImports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...fromImports, ...sideEffectImports]
}

/** 取出所有由 `{` 之前的文本组成的“选择器片段”，跳过 @media/@keyframes 这类 at-rule 头。 */
function cssSelectors(css: string): string[] {
  const code = stripComments(css)
  const withoutKeyframes = code.replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '')
  const selectors: string[] = []
  for (const match of withoutKeyframes.matchAll(/([^{}]+)\{/g)) {
    const prelude = match[1]!.trim()
    if (prelude.startsWith('@')) continue
    for (const part of prelude.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  return selectors
}

/* ------------------------------------------------------------------ */
/* 纯模型：控件范围、默认值、选择切换                                   */
/* ------------------------------------------------------------------ */

test('出图选择沿用旧页控件：白底五个角度、场景 1–4 张、卖点 0–4 张', () => {
  assert.deepEqual(model.WHITE_OUTPUT_ANGLES, ['front', 'angle-45', 'side', 'back', 'top'])
  assert.deepEqual(
    model.WHITE_OUTPUT_ANGLES.map((angle) => model.angleLabel(angle)),
    ['正面', '45°', '侧面', '背面', '俯视'],
  )
  assert.deepEqual([...model.SCENE_COUNT_OPTIONS], [1, 2, 3, 4])
  assert.deepEqual([...model.SELLING_COUNT_OPTIONS], [0, 1, 2, 3, 4])
  assert.equal(model.MAX_PHOTOS, 8)
  assert.deepEqual([...model.RECOMMENDED_ANGLES], ['front', 'angle-45', 'back'])
  // 选项字符串与共享样例的八个角度一致（不复制角度表）。
  assert.deepEqual(
    [...model.WHITE_OUTPUT_ANGLES].sort(),
    ui.PHOTO_ANGLES.filter((angle) => angle.id !== 'detail' && angle.id !== 'package' && angle.id !== 'scene')
      .map((angle) => angle.id)
      .sort(),
  )

  const selection = model.createSelection()
  assert.deepEqual(selection, {
    whiteAngles: ['front', 'angle-45', 'side', 'back'],
    sceneCount: 2,
    sellingCount: 3,
  })
  assert.equal(model.selectionTotal(selection), 9)
  // 初始选择彼此独立，页面改动不会污染下一次创建。
  const mutated = model.createSelection()
  mutated.whiteAngles.push('top')
  mutated.whiteAngles.push('scene')
  assert.equal(model.createSelection().whiteAngles.includes('scene'), false)
  const initial = model.createInitialSelectionByProduct()
  assert.deepEqual(Object.keys(initial).sort(), ['demo-product', 'missing-materials-product'])
  assert.deepEqual(initial['missing-materials-product'], model.createSelection())
  assert.notEqual(initial['demo-product'], initial['missing-materials-product'])

  // 取消部分 / 选全：白底角度可逐个切换，数量受原控件范围约束。
  const less = model.toggleWhiteAngle(selection, 'front')
  assert.deepEqual(less.whiteAngles, ['angle-45', 'side', 'back'])
  assert.equal(model.selectionTotal(less), 8)
  const none = model.toggleWhiteAngle(less, 'angle-45')
  assert.equal(none.whiteAngles.includes('angle-45'), false)
  const all = model.toggleWhiteAngle(model.createSelection(), 'top')
  assert.deepEqual(all.whiteAngles, ['front', 'angle-45', 'side', 'back', 'top'])
  assert.equal(model.selectionTotal(model.setSceneCount(model.createSelection(), 4)), 11)
  assert.equal(model.setSceneCount(model.createSelection(), 5).sceneCount, 2)
  assert.equal(model.setSceneCount(model.createSelection(), 0).sceneCount, 2)
  assert.equal(model.setSellingCount(model.createSelection(), 0).sellingCount, 0)
  assert.equal(model.setSellingCount(model.createSelection(), 4).sellingCount, 4)
  assert.equal(model.setSellingCount(model.createSelection(), 5).sellingCount, 3)
  assert.equal(model.createInitialSelectionByProduct()['missing-materials-product']?.sceneCount, 2)

  assert.equal(model.angleLabel(''), '未标注')
  assert.equal(model.angleLabel('angle-45'), '45°')
  assert.equal(model.angleLabel('package'), '包装')
  assert.deepEqual(
    ui.IMAGE_OUTPUT_KINDS.map((kind) => model.outputKindLabel(kind.id)),
    ['白底主图', '场景图', '卖点标注图'],
  )
  // 旧页按文件名猜角度的逻辑保留为纯函数（本页不读盘）。
  assert.equal(model.guessAngleFromName('产品-45度.png'), 'angle-45')
  assert.equal(model.guessAngleFromName('front-main.png'), 'front')
  assert.equal(model.guessAngleFromName('包装图.png'), 'package')
  assert.equal(model.guessAngleFromName('unknown.png'), '')
})

/* ------------------------------------------------------------------ */
/* 纯模型：初始素材、示例选择器、主图 / 删除 / 缺角度诊断               */
/* ------------------------------------------------------------------ */

test('初始素材区覆盖八种角度，诊断会提示缺角度、缺主图与低分辨率', () => {
  const initial = model.createInitialPhotosByProduct()
  const demoPhotos = initial['demo-product']!
  assert.deepEqual(Object.keys(initial).sort(), ['demo-product', 'missing-materials-product'])
  assert.equal(demoPhotos.length, 8)
  assert.deepEqual(
    demoPhotos.map((photo) => photo.angle).sort(),
    ui.PHOTO_ANGLES.map((angle) => angle.id).sort(),
  )
  assert.deepEqual(
    demoPhotos.filter((photo) => photo.isMain).map((photo) => photo.id),
    ['photo-front'],
  )
  assert.ok(demoPhotos.every((photo) => photo.productId === 'demo-product'))
  assert.equal(demoPhotos.every((photo) => photo.src.startsWith('data:image/svg+xml')), true)
  assert.deepEqual(initial['missing-materials-product'], [])
  // 本地副本与共享只读样例隔离。
  assert.notEqual(demoPhotos, ui.demoSourcePhotos)
  assert.notEqual(demoPhotos[0], ui.demoSourcePhotos[0])
  const popped = demoPhotos.pop()
  assert.ok(popped)
  assert.equal(ui.demoSourcePhotos.length, 8)
  const fresh = model.createInitialPhotosByProduct()['demo-product']!
  assert.equal(fresh.length, 8)

  // 完整样例：八角度齐全、主参考图明确、可以生成。
  assert.deepEqual(model.diagnosePhotos(fresh), {
    count: 8,
    mainPhotoId: 'photo-front',
    missingAngles: [],
    lowRes: [],
    canGenerate: true,
    hints: [],
  })

  // 删除主参考图：自动把第一张标为主参考图，并提示缺正面角度。
  const withoutFront = model.removePhoto(fresh, 'photo-front')
  assert.equal(withoutFront.length, 7)
  assert.deepEqual(
    withoutFront.filter((photo) => photo.isMain).map((photo) => photo.id),
    ['photo-angle-45'],
  )
  const gap = model.diagnosePhotos(withoutFront)
  assert.deepEqual(gap.missingAngles, ['front'])
  assert.equal(gap.mainPhotoId, 'photo-angle-45')
  assert.equal(gap.canGenerate, true)
  assert.ok(gap.hints.includes('建议补拍：正面'))

  // 空素材区：不能生成，并提示 3–6 张与主参考图。
  const emptyDiagnosis = model.diagnosePhotos([])
  assert.equal(emptyDiagnosis.count, 0)
  assert.equal(emptyDiagnosis.mainPhotoId, null)
  assert.equal(emptyDiagnosis.canGenerate, false)
  assert.ok(emptyDiagnosis.hints.some((hint) => hint.includes('3–6')))
  assert.ok(emptyDiagnosis.hints.some((hint) => hint.includes('主参考图')))

  // 角度改成“未标注”后，推荐角度出现缺口。
  const unlabeled = model.updatePhotoAngle(fresh, 'photo-angle-45', '')
  assert.equal(unlabeled.find((photo) => photo.id === 'photo-angle-45')?.angle, '')
  assert.deepEqual(model.diagnosePhotos(unlabeled).missingAngles, ['angle-45'])
  assert.equal(model.updatePhotoAngle(fresh, 'photo-angle-45', 'detail').length, 8)

  // 设主图：只能有一个主参考图；未知 id 不改变原数据。
  const mains = model.setMainPhoto(fresh, 'photo-back')
  assert.deepEqual(
    mains.filter((photo) => photo.isMain).map((photo) => photo.id),
    ['photo-back'],
  )
  assert.deepEqual(
    model
      .setMainPhoto(fresh, 'not-a-photo')
      .filter((photo) => photo.isMain)
      .map((photo) => photo.id),
    ['photo-front'],
  )

  // 低分辨率提示（最小边 < 600）。
  const lowRes = fresh.map((photo) =>
    photo.id === 'photo-side' ? { ...photo, width: 320 } : photo,
  )
  const lowResDiagnosis = model.diagnosePhotos(lowRes)
  assert.deepEqual(lowResDiagnosis.lowRes, ['侧面'])
  assert.ok(
    lowResDiagnosis.hints.some((hint) => hint.includes('分辨率偏低') && hint.includes('侧面')),
  )
})

test('示例实拍选择器提供八种角度和额外场景，加入时去重、限 8 张并自动设主图', () => {
  const library = model.samplePhotoLibrary()
  assert.equal(library.length, 10)
  assert.equal(new Set(library.map((photo) => photo.id)).size, 10)
  assert.ok(library.every((photo) => photo.src.startsWith('data:image/svg+xml')))
  assert.deepEqual(
    [...new Set(library.map((photo) => photo.angle))].sort(),
    ui.PHOTO_ANGLES.map((angle) => angle.id).sort(),
  )
  assert.deepEqual(
    library
      .filter((photo) => photo.angle === 'scene')
      .map((photo) => photo.sceneLabel)
      .sort(),
    ['内容创作', '团队协作', '移动办公'].sort(),
  )
  assert.equal(ui.demoProduct.imageIds.every((id) => library.some((photo) => photo.id === id)), true)

  // 缺资料产品：从空素材区加入正面 / 45° / 背面，第一张自动成为主参考图。
  const picked = library.filter((photo) =>
    ['photo-front', 'photo-angle-45', 'photo-back'].includes(photo.id),
  )
  const firstAdd = model.addSamplePhotos([], picked, 'missing-materials-product')
  assert.equal(firstAdd.addedCount, 3)
  assert.equal(firstAdd.skippedExisting, 0)
  assert.equal(firstAdd.skippedLimit, 0)
  assert.equal(firstAdd.photos.length, 3)
  assert.ok(firstAdd.photos.every((photo) => photo.productId === 'missing-materials-product'))
  assert.deepEqual(
    firstAdd.photos.filter((photo) => photo.isMain).map((photo) => photo.id),
    ['photo-front'],
  )
  assert.notEqual(firstAdd.photos[0], picked[0])
  assert.equal(model.diagnosePhotos(firstAdd.photos).canGenerate, true)
  // 推荐角度（正面 / 45° / 背面）已补齐，诊断不再提示缺推荐角度。
  assert.deepEqual(model.diagnosePhotos(firstAdd.photos).missingAngles, [])
  assert.equal(model.diagnosePhotos(firstAdd.photos).hints.length, 0)

  // 再次选择同一批：全部按已有素材跳过，不产生重复 id。
  const secondAdd = model.addSamplePhotos(firstAdd.photos, picked, 'missing-materials-product')
  assert.equal(secondAdd.addedCount, 0)
  assert.equal(secondAdd.skippedExisting, 3)
  assert.equal(secondAdd.photos.length, 3)
  assert.equal(new Set(secondAdd.photos.map((photo) => photo.id)).size, 3)

  // 完整样例已有 8 张：达到上限，不再加入。
  const demoPhotos = model.createInitialPhotosByProduct()['demo-product']!
  const fullAdd = model.addSamplePhotos(
    demoPhotos,
    library.filter((photo) => photo.id === 'scene-commute'),
    'demo-product',
  )
  assert.equal(fullAdd.addedCount, 0)
  assert.equal(fullAdd.skippedLimit, 1)
  assert.equal(fullAdd.photos.length, 8)

  // 一次选 10 张：只加入前 8 张，其余 2 张标为超出上限。
  const capped = model.addSamplePhotos([], library, 'demo-product')
  assert.equal(capped.addedCount, 8)
  assert.equal(capped.skippedLimit, 2)
  assert.equal(capped.photos.length, 8)
  assert.equal(capped.photos[0]?.isMain, true)
  assert.equal(capped.photos.filter((photo) => photo.isMain).length, 1)

  // 已有主参考图时，继续添加不改变主图；图片副本不会共享 palette 数组。
  const withMain = model.setMainPhoto(firstAdd.photos, 'photo-angle-45')
  const more = model.addSamplePhotos(
    withMain,
    library.filter((photo) => photo.id === 'photo-side'),
    'missing-materials-product',
  )
  assert.deepEqual(
    more.photos.filter((photo) => photo.isMain).map((photo) => photo.id),
    ['photo-angle-45'],
  )
  assert.notEqual(more.photos[0]?.palette, picked[0]?.palette)
})

/* ------------------------------------------------------------------ */
/* 纯模型：出图任务、提示词、示例样张映射、导出清单                     */
/* ------------------------------------------------------------------ */

test('默认出图清单 4/2/3 生成 9 条可复现任务，并映射三类共享示例样张与导出文件名', () => {
  const photos = model.createInitialPhotosByProduct()['demo-product']!
  const tasks = model.buildOutputTasks({
    product: ui.demoProduct,
    photos,
    selection: model.createSelection(),
  })
  assert.equal(tasks.length, 9)
  assert.deepEqual(tasks.map((task) => task.kind), [
    'white-background',
    'white-background',
    'white-background',
    'white-background',
    'scene',
    'scene',
    'selling-point-annotation',
    'selling-point-annotation',
    'selling-point-annotation',
  ])
  assert.deepEqual(
    tasks.slice(0, 4).map((task) => task.angle),
    ['front', 'angle-45', 'side', 'back'],
  )
  assert.deepEqual(
    tasks.slice(0, 4).map((task) => task.title),
    ['白底主图 · 正面', '白底主图 · 45°', '白底主图 · 侧面', '白底主图 · 背面'],
  )
  assert.equal(tasks[4]?.title, '场景图 · 朋友圈')
  assert.equal(tasks[5]?.title, '场景图 · 短视频')
  assert.equal(tasks[6]?.title, '卖点标注图 · 本地部署，一台电脑一套')
  assert.ok(tasks[7]?.title.startsWith('卖点标注图 · 用个人经历、产品资料、过往作'))
  assert.ok(tasks[8]?.title.startsWith('卖点标注图 · 按改稿和反馈持续更新写作'))
  assert.equal(new Set(tasks.map((task) => task.id)).size, 9)
  assert.ok(tasks.every((task) => task.productId === 'demo-product' && task.productName === 'AI超级助理'))
  assert.equal(Object.hasOwn(tasks[0]!, 'createdAt'), false)

  // 相同输入得到相同输出（任务 id 不含随机数 / 当前时间）。
  const again = model.buildOutputTasks({
    product: ui.demoProduct,
    photos,
    selection: model.createSelection(),
  })
  assert.deepEqual(again, tasks)

  // 三类样张都来自共享只读样例，没有外链或真实生成结果。
  assert.equal(model.outputPreviewFor('white-background'), ui.demoOutputPreviews[0])
  assert.equal(model.outputPreviewFor('scene'), ui.demoOutputPreviews[1])
  assert.equal(model.outputPreviewFor('selling-point-annotation'), ui.demoOutputPreviews[2])
  assert.deepEqual(
    tasks.map((task) => task.previewId),
    [
      'output-white',
      'output-white',
      'output-white',
      'output-white',
      'output-scene',
      'output-scene',
      'output-annotation',
      'output-annotation',
      'output-annotation',
    ],
  )
  assert.ok(
    tasks.every(
      (task) =>
        task.previewId === model.outputPreviewFor(task.kind).id &&
        task.note === model.PREVIEW_RESULT_NOTES[task.kind] &&
        task.note.includes('不代表本次真实出图结果'),
    ),
  )
  assert.equal(ui.demoOutputPreviews.every((preview) => preview.role === 'output'), true)
  assert.equal(ui.demoOutputPreviews.every((preview) => preview.src.startsWith('data:image/svg+xml')), true)
  assert.deepEqual(
    Object.keys(model.PREVIEW_RESULT_NOTES).sort(),
    ['scene', 'selling-point-annotation', 'white-background'],
  )

  // 提示词：三类输出各自的结构、参考图与保真要求。
  const white = tasks[0]!
  assert.equal(white.kind, 'white-background')
  assert.equal(white.angle, 'front')
  assert.ok(white.prompt.includes('纯白背景'))
  assert.ok(white.prompt.includes('正面视角'))
  assert.ok(white.prompt.includes('参考图：正面（正面）'))
  assert.ok(white.prompt.includes('保真要求'))
  assert.ok(white.prompt.includes('产品说明：本地部署的 AI 超级助理工作台'))
  assert.deepEqual(white.refPhotoIds, ['photo-front'])
  assert.deepEqual(tasks[1]?.refPhotoIds, ['photo-angle-45'])

  const scene = tasks[4]!
  assert.equal(scene.kind, 'scene')
  assert.ok(scene.prompt.includes('使用场景：朋友圈'))
  assert.ok(scene.prompt.includes('不放任何文字'))
  assert.ok(scene.prompt.includes('保真要求'))
  assert.deepEqual(scene.refPhotoIds, ['photo-front'])

  const selling = tasks[6]!
  assert.equal(selling.kind, 'selling-point-annotation')
  assert.ok(selling.prompt.includes('卖点 1：本地部署，一台电脑一套'))
  assert.ok(selling.prompt.includes('排版层'))
  assert.ok(selling.prompt.includes('保真要求'))
  assert.deepEqual(selling.refPhotoIds, ['photo-front'])

  // 统计三类任务数。
  assert.deepEqual(model.countTasksByKind(tasks), {
    'white-background': 4,
    scene: 2,
    'selling-point-annotation': 3,
  })
  assert.deepEqual(model.countTasksByKind([]), {
    'white-background': 0,
    scene: 0,
    'selling-point-annotation': 0,
  })

  // 导出清单只是确定性的示例文件名，不含路径分隔符。
  const files = model.buildExportFileList(tasks)
  assert.equal(files.length, 9)
  assert.deepEqual(
    files.map((file) => file.index),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  )
  assert.equal(files[0]?.fileName, '01-白底主图-正面.png')
  assert.equal(files[1]?.fileName, '02-白底主图-45°.png')
  assert.equal(files[4]?.fileName, '05-场景图-朋友圈.png')
  assert.equal(files[6]?.fileName, '07-卖点标注图-本地部署，一台电脑一套.png')
  assert.equal(new Set(files.map((file) => file.fileName)).size, 9)
  assert.ok(files.every((file) => file.fileName.endsWith('.png') && !/[\\/]/.test(file.fileName)))
  assert.deepEqual(
    files.map((file) => file.taskId),
    tasks.map((task) => task.id),
  )
  assert.deepEqual(
    files.map((file) => file.kind),
    tasks.map((task) => task.kind),
  )
  assert.deepEqual(model.buildExportFileList([]), [])
  // 生成导出清单不会修改任务（调用前后深相等）。
  assert.deepEqual(model.buildExportFileList(tasks), files)
})

test('选全 / 取消部分会改变任务数；缺角度回退主图，缺资料产品可由示例实拍恢复', () => {
  const demoPhotos = model.createInitialPhotosByProduct()['demo-product']!

  // 选全：白底 5 个角度 + 场景 1 张 + 卖点 4 张 = 10 张任务。
  const all = model.buildOutputTasks({
    product: ui.demoProduct,
    photos: demoPhotos,
    selection: {
      whiteAngles: [...model.WHITE_OUTPUT_ANGLES],
      sceneCount: 1,
      sellingCount: 4,
    },
  })
  assert.equal(all.length, 10)
  assert.deepEqual(
    all.slice(0, 5).map((task) => task.angle),
    ['front', 'angle-45', 'side', 'back', 'top'],
  )
  assert.deepEqual(model.countTasksByKind(all), {
    'white-background': 5,
    scene: 1,
    'selling-point-annotation': 4,
  })
  assert.deepEqual(all[0]?.refPhotoIds, ['photo-front'])
  assert.deepEqual(all[4]?.refPhotoIds, ['photo-top'])
  assert.ok(all[4]?.prompt.includes('俯视视角'))

  // 只出 4 张场景图：场景文案在 3 个共享场景间循环；卖点“不出”时没有卖点任务。
  const sceneOnly = model.buildOutputTasks({
    product: ui.demoProduct,
    photos: demoPhotos,
    selection: { whiteAngles: [], sceneCount: 4, sellingCount: 0 },
  })
  assert.equal(sceneOnly.length, 4)
  assert.ok(sceneOnly.every((task) => task.kind === 'scene'))
  assert.deepEqual(
    sceneOnly.map((task) => task.title),
    ['场景图 · 朋友圈', '场景图 · 短视频', '场景图 · 公众号 / 小红书', '场景图 · 朋友圈'],
  )

  // 缺少所需角度：白底主图回退到主参考图，并在提示词注明以参考图补全该角度。
  const withoutTop = model.removePhoto(demoPhotos, 'photo-top')
  const topTask = model.buildOutputTasks({
    product: ui.demoProduct,
    photos: withoutTop,
    selection: { whiteAngles: ['top'], sceneCount: 1, sellingCount: 0 },
  })[0]!
  assert.equal(topTask.angle, 'top')
  assert.deepEqual(topTask.refPhotoIds, ['photo-front'])
  assert.ok(topTask.prompt.includes('补全该角度'))

  // 缺资料产品：初始没有素材 → 不能生成；加入示例实拍后恢复预览。
  const missingId = 'missing-materials-product'
  const initialMissing = model.createInitialPhotosByProduct()[missingId]!
  assert.equal(initialMissing.length, 0)
  assert.equal(model.diagnosePhotos(initialMissing).canGenerate, false)
  const library = model.samplePhotoLibrary()
  const recovered = model.addSamplePhotos(
    initialMissing,
    library.filter((photo) => ['photo-front', 'photo-angle-45', 'photo-back'].includes(photo.id)),
    missingId,
  )
  assert.equal(recovered.addedCount, 3)
  assert.equal(model.diagnosePhotos(recovered.photos).canGenerate, true)
  assert.equal(recovered.photos[0]?.productId, missingId)

  const missingTasks = model.buildOutputTasks({
    product: ui.missingMaterialsProduct,
    photos: recovered.photos,
    selection: model.createSelection(),
  })
  assert.equal(missingTasks.length, 9)
  assert.ok(missingTasks.every((task) => task.productId === missingId))
  assert.ok(missingTasks.every((task) => task.productName === ui.missingMaterialsProduct.name))
  assert.ok(missingTasks.every((task) => task.prompt.includes('保真要求')))
  // 缺卖点 / 场景时使用可见的兜底文案，不编造真实资料。
  assert.ok(
    missingTasks.some(
      (task) =>
        task.kind === 'selling-point-annotation' &&
        task.prompt.includes(model.FALLBACK_SELLING_POINT) &&
        task.title.includes('资料待补充'),
    ),
  )
  assert.ok(
    missingTasks.some(
      (task) =>
        task.kind === 'scene' &&
        task.title === `场景图 · ${model.FALLBACK_SCENE}` &&
        task.prompt.includes(`使用场景：${model.FALLBACK_SCENE}`),
    ),
  )
  // 同一清单下，不同产品的任务 id 不相同，切换产品不会串任务。
  const demoIds = new Set(
    model
      .buildOutputTasks({ product: ui.demoProduct, photos: demoPhotos, selection: model.createSelection() })
      .map((task) => task.id),
  )
  assert.ok(missingTasks.every((task) => !demoIds.has(task.id)))
  // 缺资料产品没有资料时也可生成任务（仅示例预览），但页面在无实拍时禁用生成。
  assert.equal(model.diagnosePhotos(initialMissing).canGenerate, false)
})

/* ------------------------------------------------------------------ */
/* 组件源码约束：完整状态、仅预览动作、零网络 / 存储 / 文件副作用        */
/* ------------------------------------------------------------------ */

test('页面组件默认导出，只依赖共享样例与本地模型，并覆盖原页五段与全部动作状态', () => {
  const source = readSource(PAGE)
  assert.match(source, /export default function ProductImagesPage\b/)
  assert.ok(source.includes("from '../../local/ui-reference/index.ts'"))
  assert.ok(source.includes("from './model.ts'"))
  assert.ok(source.includes("import './product-images.css'"))
  assert.ok(source.includes('onNotice=}: ProductImagesPageProps = {})') || source.includes('{ onNotice }: ProductImagesPageProps = {}'))

  // 只允许 React、图标库、共享只读样例、本目录模型与样式。
  const imports = importsOf(source)
  const allowed = new Set([
    'react',
    'lucide-react',
    './product-images.css',
    './model.ts',
    '../../local/ui-reference/index.ts',
  ])
  assert.ok(imports.length >= 4)
  for (const specifier of imports) assert.ok(allowed.has(specifier), `unexpected page import: ${specifier}`)
  assert.equal(imports.some((specifier) => /services|workbench-tasks|@no996\/ui|@\/agent|\/api\/|\/auth/.test(specifier)), false)

  // 共享底座提供的标准动作全部有落点（标准 id 字面量）。
  const standardActions = [
    'select-product',
    'upload-photo',
    'select-photo',
    'set-main-photo',
    'remove-photo',
    'toggle-output-option',
    'generate-images',
    'retry-images',
    'export-images',
    'create-product',
  ]
  for (const action of standardActions) assert.ok(source.includes(`'${action}'`), `missing preview action ${action}`)

  // 提示必须走 shared previewNotice / createPreviewNotice / unavailableNotice / previewFooterNote，且支持壳层 onNotice。
  for (const fn of ['previewNotice(', 'createPreviewNotice(', 'unavailableNotice(', 'previewFooterNote(', 'onNotice?.(']) {
    assert.ok(source.includes(fn), `missing preview helper ${fn}`)
  }
  assert.ok(source.includes('data-preview-notice'))
  assert.ok(source.includes('aria-live="polite"'))

  // 原页五段与任务要求的可见状态（标题 / 控件文案）。
  const requiredTexts = [
    '产品细节图',
    '1 · 上传手机实拍（3–6 张多角度）',
    '2 · 实拍诊断',
    '3 · 选择出图清单',
    '4 · 出图任务（',
    '5 · 示例结果与渲染导出',
    '白底主图（按角度）',
    '场景图',
    '卖点标注图',
    '主参考图',
    '未标注',
    '缺资料恢复：',
    '选择示例实拍补齐',
    '生成前检查',
    '渲染示例出图',
    '查看失败提示',
    '重新渲染示例',
    '重试渲染示例',
    '再生成示例任务',
    '导出细节图',
    '示例导出清单',
    '人工核对备注',
    '暂无产品',
    '查看无产品空态',
    '恢复示例产品',
    '选择示例实拍',
    '添加所选示例',
    '进入预览',
    '查看示例大图',
  ]
  for (const text of requiredTexts) assert.ok(source.includes(text), `missing page text: ${text}`)

  // 三类输出选项、八种角度、数量与缺角度提示均由共享/模型数据驱动，而非写死三张静态图。
  for (const token of [
    'WHITE_OUTPUT_ANGLES.map(',
    'SCENE_COUNT_OPTIONS.map(',
    'SELLING_COUNT_OPTIONS.map(',
    'PHOTO_ANGLES.map(',
    'IMAGE_OUTPUT_KINDS.filter(',
    'sampleLibrary.map(',
    'diagnosis.hints.map(',
    'tasks.map(',
  ]) {
    assert.ok(source.includes(token), `missing dynamic render marker ${token}`)
  }
  assert.ok(source.includes('demoProductList.map('))
  assert.ok(source.includes('selectionTotal(') && source.includes('buildOutputTasks('))
  assert.ok(source.includes('handleToggleWhite(') && source.includes('handleSceneCount(') && source.includes('handleSellingCount('))
  assert.ok(source.includes('handleGenerate(') && source.includes('handleRender(') && source.includes('handleExport('))
  assert.ok(source.includes('handleShowFailure(') && source.includes('handleConfirmPicker('))
  assert.ok(source.includes('handleSetMain(') && source.includes('handleRemovePhoto(') && source.includes('handleAngleChange('))
  assert.ok(source.includes('handleSelectProduct(') && source.includes('handleToggleEmpty('))

  // 弹层可访问性、选中态与加载占位。
  assert.ok(source.includes('role="dialog"') && source.includes('aria-modal="true"'))
  assert.ok(source.includes('aria-pressed={on}'))
  assert.ok(source.includes('aria-busy='))
  assert.ok(source.includes('className="pi-progress"'))
  assert.ok(source.includes('aria-hidden="true"') || source.includes('aria-hidden="true" />'))
  assert.ok(source.includes('onClick={closePicker}') && source.includes('onClick={closePreview}'))
  assert.ok(source.includes("event.key !== 'Escape'"))

  // 不沿用旧页那些会假报真实出图成功的按钮文案。
  for (const fake of ['交给 Codex 真实出图', 'Codex 正在精修出图', '已生成真实', '真实出图成功', '已保存到本地']) {
    assert.equal(source.includes(fake), false, fake)
  }
})

test('页面与模型没有网络、存储、真实文件读取 / 写入 / 下载或旧服务依赖', () => {
  const page = stripComments(readSource(PAGE))
  const modelSource = stripComments(readSource(MODEL))

  const forbiddenPatterns: Array<[RegExp, string]> = [
    [/\bfetch\s*\(/, 'fetch'],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bEventSource\b/, 'EventSource'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bindexedDB\b/, 'indexedDB'],
    [/\bFileReader\b/, 'FileReader'],
    [/\bcreateObjectURL\b/, 'createObjectURL'],
    [/\bnavigator\./, 'navigator'],
    [/\bdocument\./, 'document'],
    [/\bdangerouslySetInnerHTML\b/, 'dangerouslySetInnerHTML'],
    [/\bdocument\.cookie\b/, 'cookie'],
    [/\bnew\s+Image\b/, 'new Image'],
    [/\bnew\s+Blob\b/, 'Blob'],
    [/\bnew\s+FormData\b/, 'FormData'],
  ]
  for (const [pattern, label] of forbiddenPatterns) {
    assert.equal(pattern.test(page), false, `page must not use ${label}`)
    assert.equal(pattern.test(modelSource), false, `model must not use ${label}`)
  }

  // 页面唯一的浏览器全局调用：计时器 + 弹层 Escape 监听；没有真实文件输入、下载属性或链接。
  const windowApis = [
    ...new Set([...page.matchAll(/\bwindow\.([A-Za-z]+)/g)].map((match) => match[1]!)),
  ].sort()
  assert.deepEqual(windowApis, ['addEventListener', 'clearTimeout', 'removeEventListener', 'setTimeout'])
  assert.equal(/type=["']file["']/.test(page), false)
  assert.equal(/<input\b(?![^>]*type=["']checkbox["'])[^>]*>/.test(page), false)
  assert.equal(/\bdownload\s*=/.test(page), false)
  assert.equal(/<a\b/.test(page), false)
  assert.equal(/\baccept=["']image/.test(page), false)
  assert.equal(/URLSearchParams|history\.|location\./.test(page), false)

  // 模型纯函数：只导入共享只读样例；没有时间 / 随机数 / DOM / 存储，输出可复现。
  assert.deepEqual([...new Set(importsOf(modelSource))], ['../../local/ui-reference/index.ts'])
  for (const token of ['Math.random', 'Date.now', 'new Date', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'process.', 'require(']) {
    assert.equal(modelSource.includes(token), false, `model must not contain ${token}`)
  }

  // 不碰旧产品中心 / 旧出图服务 / 剪贴板 / toast / 路由。
  const oldSymbols = [
    'getProductHubOwner',
    'listProductMemories',
    'generateProductImagesWithCodex',
    'saveSourcePhotos',
    'deleteSourcePhoto',
    'listOutputTasks',
    'replaceOutputTasks',
    'copyText',
    'toastSuccess',
    'toastError',
    'toastWarning',
    'useNavigate',
  ]
  for (const symbol of oldSymbols) {
    assert.equal(page.includes(symbol), false, `page must not reference old symbol ${symbol}`)
    assert.equal(modelSource.includes(symbol), false, `model must not reference old symbol ${symbol}`)
  }
  // 页面模型不导出任何真实副作用命名（例如会让人误以为发起请求的函数）。
  assert.equal(/\b(?:generate\w*WithCodex|upload\w*ToServer|save\w*To\w*|download\w*File)\b/.test(page), false)
})

/* ------------------------------------------------------------------ */
/* 样式：作用域与主题令牌                                              */
/* ------------------------------------------------------------------ */

test('样式全部限定在 .pi-page 页面根下，使用主题令牌并处理窄屏与减动效', () => {
  const css = stripComments(readSource(CSS))
  const selectors = cssSelectors(css)
  assert.ok(selectors.length > 80, `expected substantial scoped stylesheet, got ${selectors.length}`)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.pi-page'), `unscoped selector: ${selector}`)
  }
  // 不能出现 body / :root / html 或其它页面前缀的裸选择器。
  assert.equal(/(^|[},])\s*(?:body|html|:root)\b/.test(css), false)
  for (const token of [
    'var(--primary)',
    'var(--primary-foreground)',
    'var(--card)',
    'var(--foreground)',
    'var(--muted-foreground)',
    'var(--muted)',
    'var(--border)',
    'var(--background)',
    'var(--ring)',
  ]) {
    assert.ok(css.includes(token), `missing theme token ${token}`)
  }
  // 页面内局部令牌只声明在 .pi-page 根上。
  assert.ok(css.includes('--pi-warning:'))
  assert.ok(css.includes('--pi-success:'))
  assert.ok(css.includes('--pi-danger:'))

  // 所有 keyframes 名都以 pi- 前缀命名；@keyframes 内容不在 .pi-page 下（浏览器约定），其余规则都限定根作用域。
  const keyframes = [...css.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map((match) => match[1]!)
  assert.ok(keyframes.length >= 2)
  assert.ok(keyframes.every((name) => name.startsWith('pi-')), keyframes.join(','))
  // CSS 里出现的 class 全部是 pi-* 前缀；`.is-*` 只作为状态修饰符并始终与 .pi-page 作用域内的 pi-* 类同用。
  const classNames = [...new Set([...css.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((match) => match[1]!))]
  assert.ok(classNames.length > 40)
  for (const className of classNames) {
    assert.ok(className.startsWith('pi-') || className.startsWith('is-'), `unprefixed class: ${className}`)
  }

  assert.ok(css.includes('@media (max-width: 720px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  // 弹层遮罩用 fixed，但页面根不是 fixed 整页布局。
  assert.equal(/\.pi-page\s*\{[^}]*position:\s*fixed/.test(css), false)
  assert.ok(/\.pi-page \.pi-modal-backdrop\s*\{[^}]*position:\s*fixed/.test(css))
  // 不得出现外链资源或 @import。
  assert.equal(/@import\b/.test(css), false)
  assert.equal(/url\(\s*['"]?(?:https?:|data:|\/\/)/.test(css), false)
})
