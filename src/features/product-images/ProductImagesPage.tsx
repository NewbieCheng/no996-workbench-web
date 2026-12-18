import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react'
import {
  DEMO_PRODUCT_ID,
  IMAGE_OUTPUT_KINDS,
  PHOTO_ANGLES,
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  demoProductList,
  previewFooterNote,
  previewNotice,
  unavailableNotice,
} from '../../local/ui-reference/index.ts'
import type {
  ReferencePhotoAngleId,
  UiPreviewNotice,
} from '../../local/ui-reference/index.ts'
import {
  MAX_PHOTOS,
  PREVIEW_RESULT_NOTES,
  RECOMMENDED_ANGLES,
  SCENE_COUNT_OPTIONS,
  SELLING_COUNT_OPTIONS,
  WHITE_OUTPUT_ANGLES,
  addSamplePhotos,
  angleLabel,
  buildExportFileList,
  buildOutputTasks,
  countTasksByKind,
  createInitialPhotosByProduct,
  createInitialSelectionByProduct,
  createSelection,
  diagnosePhotos,
  outputKindLabel,
  outputPreviewFor,
  removePhoto,
  samplePhotoLibrary,
  selectionTotal,
  setMainPhoto,
  setSceneCount,
  setSellingCount,
  toggleWhiteAngle,
  updatePhotoAngle,
} from './model.ts'
import type {
  ProductImageExportFile,
  ProductImagePhoto,
  ProductImageSelection,
  ProductImageTask,
} from './model.ts'
import './product-images.css'

type PhotoMap = Record<string, ProductImagePhoto[]>
type SelectionMap = Record<string, ProductImageSelection>
type TaskMap = Record<string, ProductImageTask[]>

interface RenderState {
  status: 'idle' | 'loading' | 'done' | 'error'
  taskIds: string[]
  error: string | null
}

const IDLE_RENDER: RenderState = { status: 'idle', taskIds: [], error: null }

export interface ProductImagesPageProps {
  /** 可选：把统一“UI 预览”提示同步给壳层；不传时只在页内提示条展示。 */
  onNotice?: (notice: UiPreviewNotice) => void
}

/**
 * U2 · 产品细节图（完整 UI 预览）
 *
 * 对照外部旧版 `ProductImagesPage.tsx` 的结构与控件顺序迁移：
 * 1 上传实拍 / 2 实拍诊断 / 3 选择出图清单 / 4 出图任务 / 5 示例结果与渲染导出。
 *
 * 全部状态只属于当前 React 组件实例：不请求网络、不读写存储、不读取或写入本机文件、
 * 不触发下载、不调用旧服务；所有“上传 / 生成 / 渲染 / 导出 / 复制”均以共享样例
 * 和本页局部状态演示，并给出统一“UI 预览”提示。
 */
export default function ProductImagesPage({ onNotice }: ProductImagesPageProps = {}) {
  const uid = useId()
  const timersRef = useRef<number[]>([])

  const [productsEmpty, setProductsEmpty] = useState(false)
  const [productId, setProductId] = useState(DEMO_PRODUCT_ID)
  const [photosByProduct, setPhotosByProduct] = useState<PhotoMap>(() => createInitialPhotosByProduct())
  const [selectionByProduct, setSelectionByProduct] = useState<SelectionMap>(() => createInitialSelectionByProduct())
  const [tasksByProduct, setTasksByProduct] = useState<TaskMap>({})
  const [renders, setRenders] = useState<Record<string, RenderState>>({})
  const [exportFilesByProduct, setExportFilesByProduct] = useState<Record<string, ProductImageExportFile[] | null>>({})
  const [generateErrors, setGenerateErrors] = useState<Record<string, string | null>>({})
  const [generatingProductId, setGeneratingProductId] = useState<string | null>(null)
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickedIds, setPickedIds] = useState<string[]>([])
  const [pickerHint, setPickerHint] = useState<string | null>(null)
  const [previewTaskId, setPreviewTaskId] = useState<string | null>(null)

  const [notice, setNotice] = useState<UiPreviewNotice>(() =>
    createPreviewNotice('产品细节图 UI 参考', {
      effect: '当前展示共享产品样例；上传、生成、导出都只切换本页示例，不会读写真实数据。',
    }),
  )

  const showNotice = useCallback(
    (next: UiPreviewNotice) => {
      setNotice(next)
      onNotice?.(next)
    },
    [onNotice],
  )

  const wait = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          timersRef.current = timersRef.current.filter((item) => item !== timer)
          resolve()
        }, ms)
        timersRef.current.push(timer)
      }),
    [],
  )

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer)
      timersRef.current = []
    }
  }, [])

  useEffect(() => {
    if (!pickerOpen && !previewTaskId) return
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return
      setPickerOpen(false)
      setPickedIds([])
      setPickerHint(null)
      setPreviewTaskId(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pickerOpen, previewTaskId])

  const product = productsEmpty ? null : demoProductList.find((item) => item.id === productId) ?? null
  const selection = selectionByProduct[product?.id ?? ''] ?? createSelection()
  const photos = product ? photosByProduct[product.id] ?? [] : []
  const tasks = product ? tasksByProduct[product.id] ?? [] : []
  const renderState = renders[product?.id ?? ''] ?? IDLE_RENDER
  const renderError = renderState.error
  const isGenerating = generatingProductId !== null && generatingProductId === product?.id
  const isRendering = renderState.status === 'loading'
  const generateError = generateErrors[product?.id ?? ''] ?? null
  const exportFiles = exportFilesByProduct[product?.id ?? ''] ?? null

  const diagnosis = useMemo(() => diagnosePhotos(photos), [photos])
  const sampleLibrary = useMemo(() => samplePhotoLibrary(), [])
  const renderedSet = useMemo(() => new Set(renderState.taskIds), [renderState.taskIds])
  const taskCounts = useMemo(() => countTasksByKind(tasks), [tasks])
  const mainPhoto = photos.find((photo) => photo.isMain) ?? photos[0] ?? null
  const unlabeledCount = photos.filter((photo) => photo.angle === '').length
  const total = selectionTotal(selection)
  const renderedCount = tasks.filter((task) => renderedSet.has(task.id)).length
  const previewTask = previewTaskId ? tasks.find((task) => task.id === previewTaskId) ?? null : null
  const previewAsset = previewTask ? outputPreviewFor(previewTask.kind) : null
  const pickedCount = pickedIds.length
  const roomLeft = Math.max(0, MAX_PHOTOS - photos.length)

  const precheck: Array<{ key: string; ok: boolean; label: string }> = [
    { key: 'product', ok: Boolean(product), label: `产品档案：${product?.name.trim() || '未选择'}` },
    { key: 'photos', ok: photos.length > 0, label: `实拍素材：${photos.length} 张` },
    { key: 'main', ok: Boolean(mainPhoto), label: `主参考图：${mainPhoto?.label ?? '未设置'}` },
    {
      key: 'selection',
      ok: total > 0,
      label: `出图清单：${total} 张（白底 ${selection.whiteAngles.length} / 场景 ${selection.sceneCount} / 卖点 ${selection.sellingCount}）`,
    },
  ]

  /* ---------------------------- 产品与空态 ---------------------------- */

  function handleSelectProduct(nextId: string): void {
    const next = demoProductList.find((item) => item.id === nextId)
    if (!next) return
    setProductId(nextId)
    setPickerOpen(false)
    setPickedIds([])
    setPickerHint(null)
    setPreviewTaskId(null)
    showNotice(
      previewNotice('select-product', {
        target: next.name,
        effect:
          next.status === 'missing-materials'
            ? '已切换到缺资料示例产品：暂无实拍素材，可用「选择示例实拍补齐」恢复预览。'
            : '已切换到该产品的示例素材、出图选择与任务状态。',
      }),
    )
  }

  function restoreProducts(): void {
    setProductsEmpty(false)
    const first = demoProductList[0]
    if (first) setProductId(first.id)
    showNotice(
      previewNotice('select-product', {
        target: first?.name.trim() || '示例产品',
        effect: '已恢复共享示例产品列表并切换到 AI超级助理。',
      }),
    )
  }

  function handleToggleEmpty(): void {
    if (productsEmpty) {
      restoreProducts()
      return
    }
    setProductsEmpty(true)
    setPickerOpen(false)
    setPickedIds([])
    setPickerHint(null)
    setPreviewTaskId(null)
    showNotice(
      createPreviewNotice('查看无产品空态', {
        effect: '已切换到「暂无产品」的界面示例，不会读取或创建真实产品。',
      }),
    )
  }

  /* ---------------------------- 实拍素材 ---------------------------- */

  function openSamplePicker(preselect: 'none' | 'recommended' = 'none'): void {
    if (!product) return
    if (photos.length >= MAX_PHOTOS) {
      showNotice(
        createPreviewNotice('添加示例实拍', {
          target: product.name,
          effect: `素材区已有 ${MAX_PHOTOS} 张照片，先删除不需要的示例实拍。`,
        }),
      )
      return
    }
    const taken = new Set(photos.map((photo) => photo.id))
    const recommended =
      preselect === 'recommended'
        ? sampleLibrary
            .filter(
              (item) =>
                !taken.has(item.id) &&
                (RECOMMENDED_ANGLES as readonly string[]).includes(item.angle),
            )
            .map((item) => item.id)
        : []
    setPickedIds(recommended)
    setPickerHint(null)
    setPickerOpen(true)
    showNotice(
      previewNotice('upload-photo', {
        target: product.name,
        effect: `真实文件选择未连接，已打开示例实拍选择器（当前 ${photos.length}/${MAX_PHOTOS} 张）。`,
      }),
    )
  }

  function closePicker(): void {
    setPickerOpen(false)
    setPickedIds([])
    setPickerHint(null)
  }

  function togglePicked(id: string): void {
    setPickedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
    setPickerHint(null)
  }

  function handleConfirmPicker(): void {
    if (!product) return
    const selected = sampleLibrary.filter((item) => pickedIds.includes(item.id))
    if (selected.length === 0) {
      setPickerHint('先勾选至少 1 张示例实拍，再添加到素材区。')
      return
    }
    const result = addSamplePhotos(photos, selected, product.id)
    setPhotosByProduct((prev) => ({ ...prev, [product.id]: result.photos }))
    setGenerateErrors((prev) => ({ ...prev, [product.id]: null }))
    closePicker()
    const extras: string[] = []
    if (result.skippedExisting > 0) extras.push(`跳过 ${result.skippedExisting} 张已在素材区的照片`)
    if (result.skippedLimit > 0) extras.push(`达到 ${MAX_PHOTOS} 张上限，另有 ${result.skippedLimit} 张未加入`)
    showNotice(
      previewNotice('select-photo', {
        target: product.name,
        effect: `已把 ${result.addedCount} 张示例实拍加入当前页面的预览素材区${extras.length > 0 ? `（${extras.join('；')}）` : ''}。`,
      }),
    )
  }

  function handleAngleChange(id: string, value: string): void {
    if (!product) return
    const target = photos.find((photo) => photo.id === id)
    if (!target) return
    const nextAngle: ReferencePhotoAngleId | '' = PHOTO_ANGLES.some((item) => item.id === value)
      ? (value as ReferencePhotoAngleId)
      : ''
    setPhotosByProduct((prev) => ({
      ...prev,
      [product.id]: updatePhotoAngle(prev[product.id] ?? [], id, nextAngle),
    }))
    setGenerateErrors((prev) => ({ ...prev, [product.id]: null }))
    showNotice(
      createPreviewNotice('修改实拍角度', {
        target: target.label,
        effect: `已把角度标注改为「${angleLabel(nextAngle)}」（仅当前预览）。`,
      }),
    )
  }

  function handleSetMain(id: string): void {
    if (!product) return
    const target = photos.find((photo) => photo.id === id)
    setPhotosByProduct((prev) => ({
      ...prev,
      [product.id]: setMainPhoto(prev[product.id] ?? [], id),
    }))
    if (target) {
      showNotice(
        previewNotice('set-main-photo', {
          target: target.label,
          effect: `已把「${target.label}」设为当前示例的主参考图。`,
        }),
      )
    }
  }

  function handleRemovePhoto(id: string): void {
    if (!product) return
    const target = photos.find((photo) => photo.id === id)
    const next = removePhoto(photos, id)
    setPhotosByProduct((prev) => ({ ...prev, [product.id]: next }))
    setGenerateErrors((prev) => ({ ...prev, [product.id]: null }))
    if (target) {
      const nextMain = next.find((photo) => photo.isMain) ?? next[0]
      showNotice(
        previewNotice('remove-photo', {
          target: target.label,
          effect: `已从当前页面的示例素材区移除${target.isMain && nextMain ? `，并自动把「${nextMain.label}」设为主参考图` : ''}；共享样例不会被修改。`,
        }),
      )
    }
  }

  /* ---------------------------- 出图清单 ---------------------------- */

  function handleToggleWhite(angle: ReferencePhotoAngleId): void {
    if (!product) return
    const next = toggleWhiteAngle(selection, angle)
    setSelectionByProduct((prev) => ({ ...prev, [product.id]: next }))
    showNotice(
      previewNotice('toggle-output-option', {
        target: product.name,
        effect: `白底主图已选择 ${next.whiteAngles.length} 个角度${
          next.whiteAngles.includes(angle) ? `（新增「${angleLabel(angle)}」）` : `（取消「${angleLabel(angle)}」）`
        }，当前出图清单共 ${selectionTotal(next)} 张。`,
      }),
    )
  }

  function handleSceneCount(count: number): void {
    if (!product) return
    const next = setSceneCount(selection, count)
    setSelectionByProduct((prev) => ({ ...prev, [product.id]: next }))
    showNotice(
      previewNotice('toggle-output-option', {
        target: product.name,
        effect: `场景图数量为 ${next.sceneCount} 张，当前出图清单共 ${selectionTotal(next)} 张。`,
      }),
    )
  }

  function handleSellingCount(count: number): void {
    if (!product) return
    const next = setSellingCount(selection, count)
    setSelectionByProduct((prev) => ({ ...prev, [product.id]: next }))
    showNotice(
      previewNotice('toggle-output-option', {
        target: product.name,
        effect:
          next.sellingCount === 0
            ? `卖点标注图设为不出，当前出图清单共 ${selectionTotal(next)} 张。`
            : `卖点标注图数量为 ${next.sellingCount} 张，当前出图清单共 ${selectionTotal(next)} 张。`,
      }),
    )
  }

  /* ---------------------------- 任务、渲染与导出 ---------------------------- */

  async function handleGenerate(): Promise<void> {
    if (!product) return
    const pid = product.id
    if (generatingProductId === pid || isRendering) return
    if (!diagnosis.canGenerate) {
      setGenerateErrors((prev) => ({
        ...prev,
        [pid]: '生成前检查未通过：先添加至少 1 张示例实拍，并确认已标主参考图。',
      }))
      showNotice(
        previewNotice('generate-images', {
          target: product.name,
          effect: '生成前检查未通过：还没有可用的实拍素材。',
        }),
      )
      return
    }
    if (total === 0) {
      setGenerateErrors((prev) => ({ ...prev, [pid]: '生成前检查未通过：至少在出图清单里勾一项。' }))
      showNotice(
        previewNotice('generate-images', {
          target: product.name,
          effect: '生成前检查未通过：出图清单为空。',
        }),
      )
      return
    }
    setGenerateErrors((prev) => ({ ...prev, [pid]: null }))
    setRenders((prev) => ({ ...prev, [pid]: IDLE_RENDER }))
    setExportFilesByProduct((prev) => ({ ...prev, [pid]: null }))
    setPreviewTaskId(null)
    setCopiedPromptId(null)
    setGeneratingProductId(pid)
    await wait(480)
    const next = buildOutputTasks({ product, photos, selection, productId: pid })
    setTasksByProduct((prev) => ({ ...prev, [pid]: next }))
    setGeneratingProductId((prev) => (prev === pid ? null : prev))
    showNotice(
      previewNotice('generate-images', {
        target: product.name,
        effect: `已切换到 ${next.length} 条示例出图任务清单与出图提示词，未调用真实模型。`,
      }),
    )
  }

  async function handleRender(mode: 'render' | 'retry'): Promise<void> {
    if (!product) return
    const pid = product.id
    if (isGenerating || isRendering) return
    if (tasks.length === 0) {
      setRenders((prev) => ({
        ...prev,
        [pid]: {
          status: 'error',
          taskIds: [],
          error: '还没有出图任务：先在「3 · 选择出图清单」生成出图任务。',
        },
      }))
      showNotice(
        mode === 'retry'
          ? previewNotice('retry-images', {
              target: product.name,
              effect: '还没有可重新渲染的示例任务，先生成出图任务清单。',
            })
          : createPreviewNotice('渲染示例出图', {
              actionId: 'generate-images',
              target: product.name,
              effect: '还没有可渲染的示例任务，先生成出图任务清单。',
            }),
      )
      return
    }
    const currentTasks = tasks
    setRenders((prev) => ({ ...prev, [pid]: { status: 'loading', taskIds: [], error: null } }))
    setExportFilesByProduct((prev) => ({ ...prev, [pid]: null }))
    await wait(680)
    setRenders((prev) => ({
      ...prev,
      [pid]: { status: 'done', taskIds: currentTasks.map((task) => task.id), error: null },
    }))
    showNotice(
      mode === 'retry'
        ? previewNotice('retry-images', {
            target: product.name,
            effect: `已切换到重新渲染的 ${currentTasks.length} 张示例出图结果。`,
          })
        : createPreviewNotice('渲染示例出图', {
            actionId: 'generate-images',
            target: product.name,
            effect: `已切换到 ${currentTasks.length} 张示例出图结果，未调用真实出图服务。`,
          }),
    )
  }

  function handleShowFailure(): void {
    if (!product) return
    const pid = product.id
    if (isRendering || isGenerating) return
    setRenders((prev) => ({
      ...prev,
      [pid]: {
        status: 'error',
        taskIds: [],
        error: '示例失败：本次没有返回任何图片结果。请点击「重新渲染示例」或「重试渲染示例」重试，也可以调整出图清单后重新生成。',
      },
    }))
    setExportFilesByProduct((prev) => ({ ...prev, [pid]: null }))
    showNotice(
      createPreviewNotice('查看失败提示', {
        target: product.name,
        effect: '已切换到出图失败的示例提示，未调用真实服务。',
      }),
    )
  }

  function handleExport(): void {
    if (!product) return
    const pid = product.id
    const doneTasks = tasks.filter((task) => renderedSet.has(task.id))
    if (doneTasks.length === 0) {
      setExportFilesByProduct((prev) => ({ ...prev, [pid]: null }))
      showNotice(
        previewNotice('export-images', {
          target: product.name,
          effect: '导出前检查未通过：先在「4 · 出图任务」里查看示例出图结果。',
        }),
      )
      return
    }
    const files = buildExportFileList(doneTasks)
    setExportFilesByProduct((prev) => ({ ...prev, [pid]: files }))
    showNotice(
      previewNotice('export-images', {
        target: product.name,
        effect: `已展开 ${files.length} 个示例文件名清单；仅界面演示，不会写入或下载真实文件。`,
      }),
    )
  }

  function handleInspectPrompt(task: ProductImageTask): void {
    setCopiedPromptId(task.id)
    showNotice(
      createPreviewNotice('复制提示词', {
        target: task.title,
        effect: '出图提示词为只读示例文本；UI 预览未写入系统剪贴板，可在页内手动选中复制。',
      }),
    )
  }

  function closePreview(): void {
    setPreviewTaskId(null)
  }

  const rerenderMode: 'render' | 'retry' =
    renderError || (tasks.length > 0 && renderedCount >= tasks.length) ? 'retry' : 'render'

  return (
    <section className="pi-page" data-reference-page="product-images" aria-labelledby={`${uid}-title`}>
      <header className="pi-header">
        <div className="pi-heading">
          <span className="pi-eyebrow">{UI_REFERENCE_LABEL} · 本地样例</span>
          <h1 id={`${uid}-title`}>产品细节图</h1>
          <p>上传手机多角度实拍，诊断补拍，选出图清单，生成电商所需的白底主图、场景图与卖点标注图</p>
        </div>
        <div className="pi-actions">
          <span className="pi-label">产品</span>
          {productsEmpty || !product ? (
            <span className="pi-hint pi-hint--warn">先去「产品中心」建产品档案</span>
          ) : (
            <select
              className="pi-select"
              value={productId}
              onChange={(event) => handleSelectProduct(event.target.value)}
              aria-label="选择产品"
            >
              {demoProductList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name.trim() || '未命名产品'}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="pi-btn pi-btn--ghost pi-btn--sm" onClick={handleToggleEmpty}>
            {productsEmpty ? '恢复示例产品' : '查看无产品空态'}
          </button>
        </div>
      </header>

      <div
        className={`pi-notice${notice.kind === 'unsupported' ? ' is-unsupported' : ''}`}
        role="status"
        aria-live="polite"
        data-preview-notice
      >
        <span className="pi-notice__badge">{notice.label}</span>
        <span className="pi-notice__text">{notice.text}</span>
      </div>

      {productsEmpty || !product ? (
        <section className="pi-card pi-empty" aria-label="暂无产品空态">
          <Camera size={30} aria-hidden="true" />
          <h2>暂无产品</h2>
          <p>
            产品细节图需要先从产品中心选择一个产品档案。当前展示的是「暂无产品」的界面示例，不会读取、创建或保存任何真实产品。
          </p>
          <div className="pi-empty__actions">
            <button type="button" className="pi-btn pi-btn--primary" onClick={restoreProducts}>
              <Sparkles size={14} aria-hidden="true" /> 查看示例产品
            </button>
            <button
              type="button"
              className="pi-btn"
              onClick={() =>
                showNotice(
                  previewNotice('create-product', {
                    effect: '已展示「去产品中心创建产品」的预览提示，本页不会创建真实产品。',
                  }),
                )
              }
            >
              去产品中心创建
            </button>
          </div>
        </section>
      ) : (
        <div className="pi-stack">
          {/* 1. 上传实拍 */}
          <section className="pi-card" aria-labelledby={`${uid}-step-1`}>
            <div className="pi-card-head">
              <div>
                <h2 className="pi-card-title" id={`${uid}-step-1`}>
                  1 · 上传手机实拍（3–6 张多角度）
                </h2>
                <div className="pi-card-sub">
                  正面 / 45° / 侧面 / 背面 / 俯视等，共享示例实拍会预标注角度，也可以手动改；标一张主参考图。
                </div>
              </div>
              <button
                type="button"
                className="pi-btn pi-btn--outline pi-btn--sm"
                onClick={() => openSamplePicker('none')}
                title="UI 预览：不读取本机文件，打开示例实拍选择器"
              >
                {photos.length > 0 ? (
                  <Upload size={14} aria-hidden="true" />
                ) : (
                  <Camera size={14} aria-hidden="true" />
                )}{' '}
                上传实拍（{photos.length}/{MAX_PHOTOS}）
              </button>
            </div>

            {product.status === 'missing-materials' && (
              <div className="pi-recover" role="note">
                <div className="pi-recover__text">
                  <TriangleAlert size={15} aria-hidden="true" />
                  <div>
                    <strong>缺资料恢复：</strong>
                    「{product.name}」目前没有实拍素材与卖点资料。选择示例实拍补齐后即可继续体验诊断、出图清单与示例结果；卖点与场景会先用通用兜底文案，不会补写真实资料。
                  </div>
                </div>
                <button type="button" className="pi-btn pi-btn--sm" onClick={() => openSamplePicker('recommended')}>
                  <Camera size={14} aria-hidden="true" /> 选择示例实拍补齐
                </button>
              </div>
            )}

            {photos.length === 0 ? (
              <button type="button" className="pi-drop" onClick={() => openSamplePicker('recommended')}>
                <Camera size={26} aria-hidden="true" />
                <span>点这里添加示例实拍（可多选）</span>
                <span className="pi-drop__sub">
                  UI 预览：不读取本机文件；从共享样例中选择正面、45°、侧面、背面、俯视、细节、包装与场景实拍
                </span>
              </button>
            ) : (
              <div className="pi-photo-grid">
                {photos.map((photo) => (
                  <div key={photo.id} className={`pi-photo-card${photo.isMain ? ' is-main' : ''}`} data-photo-id={photo.id}>
                    <div className="pi-photo-thumb">
                      <img src={photo.src} alt={photo.alt} loading="lazy" />
                      {photo.isMain && <span className="pi-main-badge">主参考图</span>}
                      <span className="pi-angle-badge">{angleLabel(photo.angle)}</span>
                    </div>
                    <div className="pi-photo-name" title={photo.label}>
                      {photo.label}
                    </div>
                    <div className="pi-photo-meta">
                      {photo.width}×{photo.height}
                    </div>
                    <div className="pi-photo-controls">
                      <select
                        className="pi-angle-select"
                        value={photo.angle}
                        onChange={(event) => handleAngleChange(photo.id, event.target.value)}
                        aria-label={`${photo.label} 角度`}
                      >
                        <option value="">未标注</option>
                        {PHOTO_ANGLES.map((angle) => (
                          <option key={angle.id} value={angle.id}>
                            {angle.label}
                          </option>
                        ))}
                      </select>
                      {!photo.isMain && (
                        <button
                          type="button"
                          className="pi-icon-btn"
                          onClick={() => handleSetMain(photo.id)}
                          title="设为主参考图"
                          aria-label={`把 ${photo.label} 设为主参考图`}
                        >
                          <Star size={14} aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="pi-icon-btn pi-icon-btn--danger"
                        onClick={() => handleRemovePhoto(photo.id)}
                        title="删除"
                        aria-label={`删除示例实拍 ${photo.label}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. 诊断 */}
          <section className="pi-card" aria-labelledby={`${uid}-step-2`}>
            <h2 className="pi-card-title" id={`${uid}-step-2`}>
              2 · 实拍诊断
            </h2>
            <div className="pi-diag-row">
              <span className="pi-diag-chip">已添加 {diagnosis.count} 张</span>
              <span className="pi-diag-chip">
                主参考图：{mainPhoto ? mainPhoto.label : '未设置'}
              </span>
              <span className="pi-diag-chip">
                推荐角度：{RECOMMENDED_ANGLES.map((angle) => angleLabel(angle)).join(' / ')}
              </span>
            </div>
            {diagnosis.hints.length === 0 ? (
              <div className="pi-diag-ok">
                <Check size={14} aria-hidden="true" /> 实拍齐全，清晰度正常，可以开始选出图清单
              </div>
            ) : (
              <ul className="pi-diag-hints">
                {diagnosis.hints.map((hint) => (
                  <li key={hint}>
                    <TriangleAlert size={13} aria-hidden="true" /> {hint}
                  </li>
                ))}
              </ul>
            )}
            <div className="pi-angle-overview" aria-label="八种角度覆盖情况">
              {PHOTO_ANGLES.map((angle) => {
                const count = photos.filter((photo) => photo.angle === angle.id).length
                return (
                  <span
                    key={angle.id}
                    className={`pi-angle-pill${count > 0 ? ' is-covered' : ''}`}
                    title={angle.description}
                  >
                    {angle.label} · {count > 0 ? `${count} 张` : '缺'}
                  </span>
                )
              })}
              {unlabeledCount > 0 && (
                <span className="pi-angle-pill is-unlabeled">未标注 · {unlabeledCount} 张</span>
              )}
            </div>
          </section>

          {/* 3. 出图清单 */}
          <section className="pi-card" aria-labelledby={`${uid}-step-3`} aria-busy={isGenerating}>
            <h2 className="pi-card-title" id={`${uid}-step-3`}>
              3 · 选择出图清单
            </h2>
            <div className="pi-card-sub">
              三类输出：白底主图 / 场景图 / 卖点标注图，角度与数量沿用原页控件。
            </div>
            <div className="pi-list-row">
              <span className="pi-list-label">白底主图（按角度）</span>
              <div className="pi-chips">
                {WHITE_OUTPUT_ANGLES.map((angle) => {
                  const on = selection.whiteAngles.includes(angle)
                  return (
                    <button
                      key={angle}
                      type="button"
                      className={`pi-chip${on ? ' is-active' : ''}`}
                      aria-pressed={on}
                      onClick={() => handleToggleWhite(angle)}
                      title={`白底主图 · ${angleLabel(angle)}`}
                    >
                      {on ? '✓ ' : ''}
                      {angleLabel(angle)}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="pi-list-row">
              <span className="pi-list-label">场景图</span>
              <div className="pi-chips">
                {SCENE_COUNT_OPTIONS.map((count) => {
                  const on = selection.sceneCount === count
                  return (
                    <button
                      key={count}
                      type="button"
                      className={`pi-chip${on ? ' is-active' : ''}`}
                      aria-pressed={on}
                      onClick={() => handleSceneCount(count)}
                    >
                      {count} 张
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="pi-list-row">
              <span className="pi-list-label">卖点标注图</span>
              <div className="pi-chips">
                {SELLING_COUNT_OPTIONS.map((count) => {
                  const on = selection.sellingCount === count
                  return (
                    <button
                      key={count}
                      type="button"
                      className={`pi-chip${on ? ' is-active' : ''}`}
                      aria-pressed={on}
                      onClick={() => handleSellingCount(count)}
                    >
                      {count === 0 ? '不出' : `${count} 张`}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="pi-precheck" aria-label="生成前检查">
              <span className="pi-precheck__title">生成前检查</span>
              {precheck.map((item) => (
                <span key={item.key} className={`pi-check${item.ok ? ' is-ok' : ''}`}>
                  {item.ok ? (
                    <Check size={12} aria-hidden="true" />
                  ) : (
                    <TriangleAlert size={12} aria-hidden="true" />
                  )}{' '}
                  {item.label}
                </span>
              ))}
            </div>

            <div className="pi-submit-row">
              <button
                type="button"
                className="pi-btn pi-btn--primary"
                onClick={() => void handleGenerate()}
                disabled={isGenerating || isRendering || !diagnosis.canGenerate}
              >
                {isGenerating ? (
                  <Loader2 size={15} className="pi-spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={15} aria-hidden="true" />
                )}
                {isGenerating ? '正在整理示例出图任务…' : `生成出图任务（预计 ${total} 张）`}
              </button>
              <span className="pi-hint">
                UI 预览：先生成逐张任务与出图提示词，再由「渲染示例出图」查看预置样张；不会调用模型或真实出图服务。
              </span>
            </div>

            {isGenerating && (
              <div className="pi-progress" role="status">
                <Loader2 size={14} className="pi-spin" aria-hidden="true" />
                <span>正在整理逐张出图任务与出图提示词…（界面演示，不发送请求）</span>
                <span className="pi-progress__bar" aria-hidden="true">
                  <span />
                </span>
              </div>
            )}
            {generateError && (
              <div className="pi-alert pi-alert--error" role="alert">
                <TriangleAlert size={15} aria-hidden="true" />
                <span>{generateError}</span>
              </div>
            )}
          </section>

          {/* 4. 出图任务 */}
          {(tasks.length > 0 || isGenerating) && (
            <section className="pi-card" aria-labelledby={`${uid}-step-4`} aria-busy={isRendering || isGenerating}>
              <div className="pi-card-head">
                <div>
                  <h2 className="pi-card-title" id={`${uid}-step-4`}>
                    4 · 出图任务（{tasks.length} 张 ·{' '}
                    {renderedCount > 0 ? `已展示示例 ${renderedCount} 张` : '待查看示例出图'}）
                  </h2>
                  <div className="pi-card-sub">
                    每条任务对应一张共享预置样张；点击「渲染示例出图」模拟返回结果，可进入大图预览并查看人工核对备注。
                  </div>
                </div>
                <div className="pi-card-actions">
                  <button
                    type="button"
                    className="pi-btn pi-btn--outline pi-btn--sm"
                    onClick={() => void handleRender(rerenderMode)}
                    disabled={isRendering || isGenerating || tasks.length === 0}
                  >
                    {isRendering ? (
                      <Loader2 size={14} className="pi-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles size={14} aria-hidden="true" />
                    )}
                    {isRendering
                      ? '正在渲染示例结果…'
                      : rerenderMode === 'retry'
                        ? '重新渲染示例'
                        : '渲染示例出图'}
                  </button>
                  <button
                    type="button"
                    className="pi-link-btn"
                    onClick={handleShowFailure}
                    disabled={isRendering || isGenerating || tasks.length === 0}
                    title="切换到出图失败的示例提示"
                  >
                    查看失败提示
                  </button>
                </div>
              </div>

              {isRendering && (
                <div className="pi-progress" role="status">
                  <Loader2 size={14} className="pi-spin" aria-hidden="true" />
                  <span>正在渲染示例结果，逐张核对与备注仅为界面演示…（界面演示，不发送请求）</span>
                  <span className="pi-progress__bar" aria-hidden="true">
                    <span />
                  </span>
                </div>
              )}
              {renderError && (
                <div className="pi-alert pi-alert--error" role="alert">
                  <TriangleAlert size={15} aria-hidden="true" />
                  <span>{renderError}</span>
                  <button
                    type="button"
                    className="pi-btn pi-btn--sm"
                    onClick={() => void handleRender('retry')}
                    disabled={isRendering}
                  >
                    <RefreshCw size={13} aria-hidden="true" /> 重试渲染示例
                  </button>
                </div>
              )}

              {tasks.length === 0 ? (
                <div className="pi-progress" role="status">
                  <Loader2 size={14} className="pi-spin" aria-hidden="true" />
                  <span>正在整理逐张出图任务…</span>
                </div>
              ) : (
                <div className="pi-task-list">
                  {tasks.map((task) => {
                    const shown = renderedSet.has(task.id)
                    const preview = outputPreviewFor(task.kind)
                    const refNames =
                      task.refPhotoIds
                        .map((id) => photos.find((photo) => photo.id === id)?.label)
                        .filter(Boolean)
                        .join('、') || '主参考图'
                    return (
                      <article
                        key={task.id}
                        className={`pi-task${shown ? ' is-done' : ''}`}
                        data-task-id={task.id}
                      >
                        <div className="pi-task-head">
                          <span className="pi-task-kind">{outputKindLabel(task.kind)}</span>
                          <span className="pi-task-title">{task.title}</span>
                          <span className={`pi-task-status${shown ? ' is-done' : ''}`}>
                            {shown
                              ? '示例结果已展示'
                              : isRendering
                                ? '正在渲染示例…'
                                : '待查看示例出图'}
                          </span>
                        </div>
                        {shown && (
                          <div className="pi-task-result">
                            <button
                              type="button"
                              className="pi-task-thumb"
                              onClick={() => setPreviewTaskId(task.id)}
                              aria-label={`进入「${task.title}」示例输出预览`}
                            >
                              <img src={preview.src} alt={`${task.title} 示例输出`} loading="lazy" />
                              <span className="pi-task-thumb__cta">
                                <Eye size={13} aria-hidden="true" /> 进入预览
                              </span>
                            </button>
                            <div className="pi-task-result__body">
                              <p className="pi-result-title">
                                <Check size={14} aria-hidden="true" /> {preview.label} · 示例样张
                              </p>
                              <p className="pi-hint">需人工核对：{PREVIEW_RESULT_NOTES[task.kind]}</p>
                              <p className="pi-hint">
                                示例图编号：{task.previewId}（共享预置样张，不代表本次真实出图结果）
                              </p>
                              <div>
                                <button
                                  type="button"
                                  className="pi-btn pi-btn--sm pi-btn--outline"
                                  onClick={() => setPreviewTaskId(task.id)}
                                >
                                  <Eye size={13} aria-hidden="true" /> 查看示例大图
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                        <div
                          className={`pi-task-prompt${copiedPromptId === task.id ? ' is-highlighted' : ''}`}
                          data-task-prompt={task.id}
                        >
                          {task.prompt}
                        </div>
                        <div className="pi-task-foot">
                          <span className="pi-hint">参考图：{refNames}</span>
                          <button type="button" className="pi-copy" onClick={() => handleInspectPrompt(task)}>
                            {copiedPromptId === task.id ? (
                              <Check size={13} aria-hidden="true" />
                            ) : (
                              <Copy size={13} aria-hidden="true" />
                            )}{' '}
                            {copiedPromptId === task.id ? '已选中提示词' : '复制提示词'}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          {/* 5. 示例结果与渲染导出 */}
          {tasks.length > 0 && (
            <section className="pi-card" aria-labelledby={`${uid}-step-5`}>
              <div className="pi-card-head">
                <div>
                  <h2 className="pi-card-title" id={`${uid}-step-5`}>
                    5 · 示例结果与渲染导出（白底 {taskCounts['white-background']} / 场景 {taskCounts.scene} / 卖点{' '}
                    {taskCounts['selling-point-annotation']}）
                  </h2>
                  <div className="pi-card-sub">
                    这里只展示共享预置样张与示例导出清单；不会调用模型、写入文件或触发浏览器下载。
                  </div>
                </div>
                <button type="button" className="pi-btn pi-btn--outline pi-btn--sm" onClick={handleExport}>
                  <Download size={14} aria-hidden="true" /> 导出细节图
                </button>
              </div>

              {renderedCount === 0 ? (
                <p className="pi-export-empty">
                  <Info size={14} aria-hidden="true" /> 还没有示例结果：先在「4 · 出图任务」点击「渲染示例出图」，再回来查看导出清单。
                </p>
              ) : (
                <>
                  <div className="pi-kinds-summary">
                    {IMAGE_OUTPUT_KINDS.filter((kind) => tasks.some((task) => task.kind === kind.id)).map(
                      (kind) => {
                        const count = tasks.filter((task) => task.kind === kind.id).length
                        const preview = outputPreviewFor(kind.id)
                        return (
                          <div key={kind.id} className="pi-output-kind">
                            <img src={preview.src} alt={preview.alt} loading="lazy" width={preview.width} height={preview.height} />
                            <div>
                              <p className="pi-output-kind__title">
                                {kind.label} · {count} 张任务
                              </p>
                              <p className="pi-hint">{kind.description}</p>
                              <p className="pi-hint">
                                示例样张：{preview.label}（{preview.id}）
                              </p>
                              <button
                                type="button"
                                className="pi-link-btn"
                                onClick={() => {
                                  const first = tasks.find((task) => task.kind === kind.id)
                                  if (first) setPreviewTaskId(first.id)
                                }}
                              >
                                进入「{kind.label}」预览
                              </button>
                            </div>
                          </div>
                        )
                      },
                    )}
                  </div>

                  <div className="pi-export-row">
                    <div className="pi-export-notes">
                      <p className="pi-export-notes__title">人工核对备注</p>
                      <ul>
                        <li>逐张核对商品结构、标签文字、品牌颜色与比例，示例样张不代表真实出图结果。</li>
                        <li>白底主图：确认背景纯白、主体居中且无文字水印。</li>
                        <li>场景图与卖点标注图：确认场景贴合并人工复核画面中的卖点文案。</li>
                      </ul>
                    </div>
                    <div className="pi-export-actions">
                      <button
                        type="button"
                        className="pi-btn"
                        onClick={() => void handleGenerate()}
                        disabled={isGenerating || isRendering}
                      >
                        <RefreshCw size={14} aria-hidden="true" /> 再生成示例任务
                      </button>
                      <span className="pi-hint">导出仅展开文件名清单与提示，不生成真实图片文件、不下载。</span>
                    </div>
                  </div>

                  {exportFiles && exportFiles.length > 0 && (
                    <div className="pi-export-list" role="status">
                      <p className="pi-export-list__title">
                        <Check size={14} aria-hidden="true" /> 示例导出清单 · {exportFiles.length} 个文件（未写入磁盘，未下载）
                      </p>
                      <ol>
                        {exportFiles.map((file) => (
                          <li key={file.taskId}>
                            <code>{file.fileName}</code>
                            <span className="pi-hint">
                              {' '}
                              {file.title} · {outputKindLabel(file.kind)}
                            </span>
                          </li>
                        ))}
                      </ol>
                      <p className="pi-hint">
                        UI 预览：以上文件名仅用于界面演示，当前页面没有创建或导出任何真实文件。
                      </p>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      )}

      {/* 选择示例实拍弹层（不读取本机文件） */}
      {pickerOpen && product && (
        <div className="pi-modal-backdrop" role="presentation" onClick={closePicker}>
          <div
            className="pi-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${uid}-picker-title`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="pi-modal__head">
              <div>
                <h2 id={`${uid}-picker-title`}>选择示例实拍</h2>
                <p className="pi-hint">
                  为「{product.name}」选择共享样例中的产品实拍；当前 {photos.length}/{MAX_PHOTOS} 张，还能添加 {roomLeft} 张。
                </p>
              </div>
              <button
                type="button"
                className="pi-icon-btn"
                onClick={closePicker}
                aria-label="关闭示例实拍选择器"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <p className="pi-modal__note">
              {unavailableNotice('真实上传', { target: '本机文件' }).text} 请从下面的示例实拍中选择。
            </p>
            <div className="pi-picker-grid">
              {sampleLibrary.map((asset) => {
                const added = photos.some((photo) => photo.id === asset.id)
                const checked = pickedIds.includes(asset.id)
                return (
                  <label
                    key={asset.id}
                    className={`pi-picker-item${checked ? ' is-checked' : ''}${added ? ' is-added' : ''}`}
                  >
                    <span className="pi-picker-item__thumb">
                      <img src={asset.src} alt={asset.alt} loading="lazy" />
                    </span>
                    <span className="pi-picker-item__body">
                      <span className="pi-picker-item__name">{asset.label}</span>
                      <span className="pi-picker-item__meta">
                        {angleLabel(asset.angle)}
                        {asset.sceneLabel ? ` · ${asset.sceneLabel}` : ''} · {asset.width}×{asset.height}
                      </span>
                      <span className="pi-picker-item__state">
                        {added ? '已在素材区' : checked ? '已勾选' : '点击勾选'}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      className="pi-picker-item__check"
                      checked={added || checked}
                      disabled={added}
                      onChange={() => togglePicked(asset.id)}
                      aria-label={`选择示例实拍：${asset.label}`}
                    />
                  </label>
                )
              })}
            </div>
            {pickerHint && (
              <p className="pi-alert pi-alert--warn" role="alert">
                <TriangleAlert size={14} aria-hidden="true" />
                <span>{pickerHint}</span>
              </p>
            )}
            <footer className="pi-modal__foot">
              <span className="pi-hint">
                已选 {pickedCount} 张 · 还能添加 {roomLeft} 张 · 只加入当前页面的预览素材区
              </span>
              <div className="pi-modal__actions">
                <button type="button" className="pi-btn" onClick={closePicker}>
                  取消
                </button>
                <button type="button" className="pi-btn pi-btn--primary" onClick={handleConfirmPicker}>
                  <Check size={14} aria-hidden="true" /> 添加所选示例
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}

      {/* 示例大图预览弹层 */}
      {previewTask && previewAsset && (
        <div className="pi-modal-backdrop" role="presentation" onClick={closePreview}>
          <div
            className="pi-modal pi-modal--preview"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${uid}-preview-title`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="pi-modal__head">
              <div>
                <span className="pi-eyebrow">示例输出 · {outputKindLabel(previewTask.kind)}</span>
                <h2 id={`${uid}-preview-title`}>{previewTask.title}</h2>
                <p className="pi-hint">
                  共享预置样张「{previewAsset.label}」 · {previewTask.previewId}（不代表本次真实出图结果）
                </p>
              </div>
              <button
                type="button"
                className="pi-icon-btn"
                onClick={closePreview}
                aria-label="关闭示例预览"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="pi-preview-stage">
              <img
                src={previewAsset.src}
                alt={`${previewTask.title} 示例输出`}
                width={previewAsset.width}
                height={previewAsset.height}
              />
            </div>
            <p className="pi-preview-note">
              <strong>人工核对备注：</strong>
              {PREVIEW_RESULT_NOTES[previewTask.kind]}
            </p>
            <p className="pi-hint">
              参考实拍：
              {previewTask.refPhotoIds
                .map((id) => photos.find((photo) => photo.id === id)?.label)
                .filter(Boolean)
                .join('、') || '主参考图'}{' '}
              · 提示词仅用于界面演示，不会发送给模型。
            </p>
            <footer className="pi-modal__foot">
              <span className="pi-hint">UI 预览：此大图是共享预置样张，不是真实生成文件。</span>
              <button type="button" className="pi-btn pi-btn--primary" onClick={closePreview}>
                关闭
              </button>
            </footer>
          </div>
        </div>
      )}

      <footer className="pi-footer">{previewFooterNote('zh-CN')}</footer>
    </section>
  )
}
