/**
 * 产品细节图（U2）· 纯预览模型
 *
 * 仅根据 `src/local/ui-reference` 的共享只读样例推导页面要展示的本地状态：
 * 实拍诊断、出图选择、逐张任务与示例结果映射。
 *
 * 约定：
 * - 不读写任何存储，不发请求，不调用工具/模型，不创建定时器或随机数；
 * - 不引用旧 `src/services/product-images/*`（旧类型只作形状参考）；
 * - 所有函数都是纯函数，输入对象不会被修改，返回新对象；
 * - 任务里的“提示词”和“示例样张”都只用于 UI 预览，不能当作真实出图结果。
 */
import {
  DEMO_PRODUCT_ID,
  IMAGE_OUTPUT_KINDS,
  MISSING_MATERIALS_PRODUCT_ID,
  PHOTO_ANGLES,
  demoOutputPreviews,
  demoProductList,
  demoSceneImages,
  demoSourcePhotos,
} from '../../local/ui-reference/index.ts'
import type {
  ReferenceOutputKindId,
  ReferencePhotoAngleId,
  ReferencePhotoAsset,
  ReferenceProduct,
} from '../../local/ui-reference/index.ts'

/* ------------------------------------------------------------------ */
/* 选项常量：沿用旧页的控件范围                                        */
/* ------------------------------------------------------------------ */

/** 与旧页一致：最多保存 8 张实拍。 */
export const MAX_PHOTOS = 8

/** 旧页的推荐角度：正面、45°、背面。 */
export const RECOMMENDED_ANGLES: readonly ReferencePhotoAngleId[] = ['front', 'angle-45', 'back']

/** 旧页白底主图控件开放的五个角度（顺序与界面一致）。 */
export const WHITE_OUTPUT_ANGLES: readonly ReferencePhotoAngleId[] = [
  'front',
  'angle-45',
  'side',
  'back',
  'top',
]

/** 旧页场景图数量控件：1–4 张。 */
export const SCENE_COUNT_OPTIONS = [1, 2, 3, 4] as const

/** 旧页卖点标注图数量控件：0（不出）–4 张。 */
export const SELLING_COUNT_OPTIONS = [0, 1, 2, 3, 4] as const

/** 缺资料产品没有卖点与场景时的可见兜底文案。 */
export const FALLBACK_SELLING_POINT = '核心卖点（资料待补充）'
export const FALLBACK_SCENE = '真实使用场景'

const FIDELITY_RULES =
  '保真要求：锁定原图的产品结构、包装形状、标签文字、颜色、材质、比例和配件，不新增不存在的文字、Logo、认证或功能宣称；只改变背景、光线与构图。'

/* ------------------------------------------------------------------ */
/* 类型                                                               */
/* ------------------------------------------------------------------ */

/** 当前页面的实拍素材：共享 `ReferencePhotoAsset` 的本地副本，允许“未标注”角度。 */
export type ProductImagePhoto = Omit<ReferencePhotoAsset, 'angle' | 'productId'> & {
  productId: string
  angle: ReferencePhotoAngleId | ''
}

export interface ProductImageSelection {
  /** 白底主图要出的角度 */
  whiteAngles: ReferencePhotoAngleId[]
  /** 场景图数量（1–4） */
  sceneCount: number
  /** 卖点标注图数量（0–4） */
  sellingCount: number
}

export interface ProductImageDiagnosis {
  count: number
  mainPhotoId: string | null
  missingAngles: ReferencePhotoAngleId[]
  lowRes: string[]
  canGenerate: boolean
  hints: string[]
}

export interface ProductImageTask {
  id: string
  productId: string
  productName: string
  kind: ReferenceOutputKindId
  angle?: ReferencePhotoAngleId
  title: string
  /** 交给真实出图服务时会使用的提示词形状；UI 预览只展示，不发送。 */
  prompt: string
  refPhotoIds: string[]
  /** 结果卡展示的共享预置样张 id（不是本次真实生成的文件）。 */
  previewId: string
  /** 需人工核对的示例备注。 */
  note: string
}

export interface AddSamplePhotosResult {
  photos: ProductImagePhoto[]
  addedCount: number
  skippedExisting: number
  skippedLimit: number
}

export interface ProductImageExportFile {
  index: number
  taskId: string
  kind: ReferenceOutputKindId
  title: string
  /** 仅用于展开示例导出清单的虚构文件名，不会写入磁盘或下载。 */
  fileName: string
}

/* ------------------------------------------------------------------ */
/* 默认选择                                                           */
/* ------------------------------------------------------------------ */

export const DEFAULT_SELECTION: Readonly<{
  whiteAngles: readonly ReferencePhotoAngleId[]
  sceneCount: number
  sellingCount: number
}> = {
  whiteAngles: ['front', 'angle-45', 'side', 'back'],
  sceneCount: 2,
  sellingCount: 3,
}

/** 每次返回独立副本，避免页面改动默认值。 */
export function createSelection(): ProductImageSelection {
  return {
    whiteAngles: [...DEFAULT_SELECTION.whiteAngles],
    sceneCount: DEFAULT_SELECTION.sceneCount,
    sellingCount: DEFAULT_SELECTION.sellingCount,
  }
}

export function createInitialSelectionByProduct(): Record<string, ProductImageSelection> {
  const map: Record<string, ProductImageSelection> = {}
  for (const product of demoProductList) map[product.id] = createSelection()
  return map
}

export function selectionTotal(selection: ProductImageSelection): number {
  return selection.whiteAngles.length + selection.sceneCount + selection.sellingCount
}

export function toggleWhiteAngle(
  selection: ProductImageSelection,
  angle: ReferencePhotoAngleId,
): ProductImageSelection {
  const selected = selection.whiteAngles.includes(angle)
    ? selection.whiteAngles.filter((item) => item !== angle)
    : [...selection.whiteAngles, angle]
  return { ...selection, whiteAngles: selected }
}

export function setSceneCount(selection: ProductImageSelection, count: number): ProductImageSelection {
  if (!(SCENE_COUNT_OPTIONS as readonly number[]).includes(count)) return selection
  return { ...selection, sceneCount: count }
}

export function setSellingCount(selection: ProductImageSelection, count: number): ProductImageSelection {
  if (!(SELLING_COUNT_OPTIONS as readonly number[]).includes(count)) return selection
  return { ...selection, sellingCount: count }
}

/* ------------------------------------------------------------------ */
/* 标签与映射                                                         */
/* ------------------------------------------------------------------ */

/** 旧页用 `45` 表示 45°；共享样例的 id 是 `angle-45`，这里接收共享 id。 */
export function angleLabel(angle: ReferencePhotoAngleId | ''): string {
  if (!angle) return '未标注'
  return PHOTO_ANGLES.find((item) => item.id === angle)?.label ?? '未标注'
}

export function outputKindLabel(kind: ReferenceOutputKindId): string {
  return IMAGE_OUTPUT_KINDS.find((item) => item.id === kind)?.label ?? kind
}

/** 旧页按文件名粗略猜角度的纯函数；本页只把它保留为可复用逻辑，不读盘。 */
export function guessAngleFromName(name: string): ReferencePhotoAngleId | '' {
  const lower = name.toLowerCase()
  if (/45|四十五|斜/.test(lower)) return 'angle-45'
  if (/正面|front|正/.test(lower)) return 'front'
  if (/侧面|side|侧/.test(lower)) return 'side'
  if (/背面|back|背/.test(lower)) return 'back'
  if (/俯视|top|顶/.test(lower)) return 'top'
  if (/细节|detail|特写/.test(lower)) return 'detail'
  if (/包装|package|box/.test(lower)) return 'package'
  if (/场景|scene|使用/.test(lower)) return 'scene'
  return ''
}

/** 三类输出各自引用的共享预置样张（不会生成新图）。 */
export function outputPreviewFor(kind: ReferenceOutputKindId): ReferencePhotoAsset {
  const preview = demoOutputPreviews.find((item) => item.outputKind === kind)
  if (!preview) throw new Error(`缺少示例输出样张：${kind}`)
  return preview
}

/** 任务完成后显示的人工核对备注（示例）。 */
export const PREVIEW_RESULT_NOTES: Record<ReferenceOutputKindId, string> = {
  'white-background': '示例样张：核对罐身比例、品牌文字与背景留白，不代表本次真实出图结果。',
  scene: '示例样张：核对场景光线、罐身反光与水珠细节，不代表本次真实出图结果。',
  'selling-point-annotation': '示例样张：卖点文字为版式示例，请人工核对文字内容与引线，不代表本次真实出图结果。',
}

/* ------------------------------------------------------------------ */
/* 共享样例 → 本地实拍素材                                            */
/* ------------------------------------------------------------------ */

function clonePhoto(asset: ReferencePhotoAsset, productId: string = asset.productId): ProductImagePhoto {
  return { ...asset, productId, palette: [...asset.palette] }
}

/** 可选择的共享示例实拍：8 张不同角度实拍 + 2 张额外场景，按 id 去重。 */
export function samplePhotoLibrary(): ReferencePhotoAsset[] {
  const seen = new Set<string>()
  const library: ReferencePhotoAsset[] = []
  for (const asset of [...demoSourcePhotos, ...demoSceneImages]) {
    if (seen.has(asset.id)) continue
    seen.add(asset.id)
    library.push({ ...asset, palette: [...asset.palette] })
  }
  return library
}

/** 初始素材区：完整样例产品带 8 张共享实拍；缺资料产品与空产品不在初始态伪造素材。 */
export function createInitialPhotosByProduct(): Record<string, ProductImagePhoto[]> {
  const demoPhotos = demoSourcePhotos.map((asset) => clonePhoto(asset, DEMO_PRODUCT_ID))
  return {
    [DEMO_PRODUCT_ID]: demoPhotos,
    [MISSING_MATERIALS_PRODUCT_ID]: [],
  }
}

/**
 * 把选中的示例实拍加入当前产品（不读盘、不落盘）：
 * - 已在素材区的同 id 照片跳过；
 * - 超过 `maxPhotos` 上限的跳过；
 * - 原主参考图保留；素材区没有主参考图时自动把第一张标为主参考图。
 */
export function addSamplePhotos(
  currentPhotos: readonly ProductImagePhoto[],
  selectedAssets: readonly ReferencePhotoAsset[],
  productId: string,
  maxPhotos: number = MAX_PHOTOS,
): AddSamplePhotosResult {
  const existing = new Set(currentPhotos.map((photo) => photo.id))
  const additions: ProductImagePhoto[] = []
  let skippedExisting = 0
  let skippedLimit = 0
  for (const asset of selectedAssets) {
    if (existing.has(asset.id)) {
      skippedExisting += 1
      continue
    }
    if (currentPhotos.length + additions.length >= maxPhotos) {
      skippedLimit += 1
      continue
    }
    existing.add(asset.id)
    additions.push({ ...clonePhoto(asset, productId), isMain: false })
  }
  let photos = [
    ...currentPhotos.map((photo) => ({ ...photo, palette: [...photo.palette] })),
    ...additions,
  ]
  if (photos.length > 0 && !photos.some((photo) => photo.isMain)) {
    photos = photos.map((photo, index) => ({ ...photo, isMain: index === 0 }))
  }
  return { photos, addedCount: additions.length, skippedExisting, skippedLimit }
}

/** 设为唯一主参考图；id 不存在时返回原数组。 */
export function setMainPhoto(
  photos: readonly ProductImagePhoto[],
  id: string,
): ProductImagePhoto[] {
  if (!photos.some((photo) => photo.id === id)) return [...photos]
  return photos.map((photo) => ({ ...photo, isMain: photo.id === id }))
}

/** 删除后若还有照片但没有主参考图，自动把第一张标为主参考图。 */
export function removePhoto(photos: readonly ProductImagePhoto[], id: string): ProductImagePhoto[] {
  let next = photos.filter((photo) => photo.id !== id).map((photo) => ({ ...photo }))
  if (next.length > 0 && !next.some((photo) => photo.isMain)) {
    next = next.map((photo, index) => ({ ...photo, isMain: index === 0 }))
  }
  return next
}

export function updatePhotoAngle(
  photos: readonly ProductImagePhoto[],
  id: string,
  angle: ReferencePhotoAngleId | '',
): ProductImagePhoto[] {
  return photos.map((photo) => (photo.id === id ? { ...photo, angle } : photo))
}

/* ------------------------------------------------------------------ */
/* 实拍诊断                                                           */
/* ------------------------------------------------------------------ */

/**
 * 本地诊断：照片数量、主参考图、缺失的推荐角度、清晰度（最小边 < 600px 提示补拍）。
 * 提示全部是示例文案，不代表真实图像质量分析。
 */
export function diagnosePhotos(photos: readonly ProductImagePhoto[]): ProductImageDiagnosis {
  const main = photos.find((photo) => photo.isMain) ?? photos[0] ?? null
  const covered = new Set<ReferencePhotoAngleId>()
  for (const photo of photos) if (photo.angle) covered.add(photo.angle)
  const missingAngles = RECOMMENDED_ANGLES.filter((angle) => !covered.has(angle))
  const lowRes = photos
    .filter((photo) => Math.min(photo.width, photo.height) < 600)
    .map((photo) => photo.label)
  const hints: string[] = []
  if (photos.length < 3) hints.push(`建议上传 3–6 张不同角度实拍，当前 ${photos.length} 张`)
  if (missingAngles.length > 0) hints.push(`建议补拍：${missingAngles.map((angle) => angleLabel(angle)).join('、')}`)
  if (lowRes.length > 0) hints.push(`以下照片分辨率偏低，建议补拍清晰原图：${lowRes.join('、')}`)
  if (!main) hints.push('先上传至少 1 张清晰实拍，并标一张主参考图')
  return {
    count: photos.length,
    mainPhotoId: main?.id ?? null,
    missingAngles,
    lowRes,
    canGenerate: photos.length >= 1 && Boolean(main),
    hints,
  }
}

/* ------------------------------------------------------------------ */
/* 出图任务与示例结果映射                                             */
/* ------------------------------------------------------------------ */

function pickRefPhoto(
  photos: readonly ProductImagePhoto[],
  angle?: ReferencePhotoAngleId,
): ProductImagePhoto | null {
  const main = photos.find((photo) => photo.isMain) ?? photos[0] ?? null
  if (!angle) return main
  return photos.find((photo) => photo.angle === angle) ?? main
}

export interface BuildOutputTasksInput {
  product: ReferenceProduct
  photos: readonly ProductImagePhoto[]
  selection: ProductImageSelection
  productId?: string
}

/**
 * 把出图清单转成逐张任务与展示用提示词（纯本地，不调用任何服务）。
 * 任务 id 与顺序完全由输入决定，方便 Node 测试与预览切换复现。
 */
export function buildOutputTasks(input: BuildOutputTasksInput): ProductImageTask[] {
  const { product, photos, selection } = input
  const productId = input.productId ?? product.id
  const name = product.name.trim() || '产品'
  const desc = (product.description.trim() || product.tagline.trim()).replace(/[。．.]+$/, '')
  const tips = product.sellingPoints.map((item) => item.trim()).filter(Boolean)
  const scenarios = product.scenarios.map((item) => item.trim()).filter(Boolean)
  const scenes = scenarios.length > 0 ? scenarios : [FALLBACK_SCENE]
  const counters: Record<ReferenceOutputKindId, number> = {
    'white-background': 0,
    'scene': 0,
    'selling-point-annotation': 0,
  }
  const nextId = (kind: ReferenceOutputKindId): string => {
    counters[kind] += 1
    return `pi-${productId}-${kind}-${counters[kind]}`
  }
  const tasks: ProductImageTask[] = []

  for (const angle of WHITE_OUTPUT_ANGLES) {
    if (!selection.whiteAngles.includes(angle)) continue
    const kind: ReferenceOutputKindId = 'white-background'
    const ref = pickRefPhoto(photos, angle)
    const angleText = angleLabel(angle)
    const refName = ref ? `${ref.label}（${angleLabel(ref.angle)}）` : '无'
    tasks.push({
      id: nextId(kind),
      productId,
      productName: name,
      kind,
      angle,
      title: `白底主图 · ${angleText}`,
      prompt: `为「${name}」生成一张电商白底主图（${angleText}视角）。${desc ? `产品说明：${desc}。` : ''}纯白背景，正面平视/均匀柔光，主体居中占画面约 70%，不裁切，无文字水印。参考图：${refName}。${ref && ref.angle !== angle ? `生成视角为「${angleText}」，请以参考图外观为准补全该角度。` : ''}${FIDELITY_RULES}`,
      refPhotoIds: ref ? [ref.id] : [],
      previewId: outputPreviewFor(kind).id,
      note: PREVIEW_RESULT_NOTES[kind],
    })
  }

  for (let i = 0; i < selection.sceneCount; i += 1) {
    const kind: ReferenceOutputKindId = 'scene'
    const ref = pickRefPhoto(photos)
    const scene = scenes[i % scenes.length] ?? FALLBACK_SCENE
    tasks.push({
      id: nextId(kind),
      productId,
      productName: name,
      kind,
      title: `场景图 · ${scene.slice(0, 16)}`,
      prompt: `为「${name}」生成一张电商场景图（场景 ${i + 1}）。使用场景：${scene}。产品自然出现在画面中，环境真实、光线干净、有生活质感，留出文案区，不放任何文字。参考图：${ref ? ref.label : '无'}。${FIDELITY_RULES}`,
      refPhotoIds: ref ? [ref.id] : [],
      previewId: outputPreviewFor(kind).id,
      note: PREVIEW_RESULT_NOTES[kind],
    })
  }

  for (let i = 0; i < selection.sellingCount; i += 1) {
    const kind: ReferenceOutputKindId = 'selling-point-annotation'
    const ref = pickRefPhoto(photos)
    const tip = tips.length > 0 ? (tips[i % tips.length] ?? FALLBACK_SELLING_POINT) : FALLBACK_SELLING_POINT
    tasks.push({
      id: nextId(kind),
      productId,
      productName: name,
      kind,
      title: `卖点标注图 · ${tip.slice(0, 16)}`,
      prompt: `为「${name}」生成一张电商卖点标注图（卖点 ${i + 1}：${tip}）。产品主体清晰居中，背景简洁，预留左侧或右侧空白区用于标注卖点；不要在图里直接生成中文文字（文字由排版层叠加，避免错字）。参考图：${ref ? ref.label : '无'}。${FIDELITY_RULES}`,
      refPhotoIds: ref ? [ref.id] : [],
      previewId: outputPreviewFor(kind).id,
      note: PREVIEW_RESULT_NOTES[kind],
    })
  }

  return tasks
}

/** 按输出类型统计任务数（三类都返回数值，便于界面显示）。 */
export function countTasksByKind(
  tasks: readonly ProductImageTask[],
): Record<ReferenceOutputKindId, number> {
  const counts: Record<ReferenceOutputKindId, number> = {
    'white-background': 0,
    'scene': 0,
    'selling-point-annotation': 0,
  }
  for (const task of tasks) counts[task.kind] += 1
  return counts
}

/**
 * 展开“导出细节图”的示例文件名清单（只用于本地状态展示）。
 * 函数本身没有任何文件系统、下载或网络行为。
 */
export function buildExportFileList(tasks: readonly ProductImageTask[]): ProductImageExportFile[] {
  return tasks.map((task, index) => {
    const safeTitle = task.title
      .replace(/[\\/:*?"<>|\s·]+/g, '-')
      .replace(/^-+|-+$/g, '')
    return {
      index: index + 1,
      taskId: task.id,
      kind: task.kind,
      title: task.title,
      fileName: `${String(index + 1).padStart(2, '0')}-${safeTitle || 'output'}.png`,
    }
  })
}
