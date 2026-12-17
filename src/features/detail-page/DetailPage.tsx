import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Button } from '@no996/ui/button'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  DETAIL_FRAMEWORKS,
  DETAIL_STEPS,
  DETAIL_THEMES,
  DETAIL_THEME_BY_ID,
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  demoImages,
  demoProductList,
  detailCopyVersions,
  detailHistoryItems,
  previewFooterNote,
  previewNotice,
  type ReferenceDetailCopyVersion,
  type ReferenceDetailCopyVersionId,
  type ReferenceDetailFrameworkId,
  type ReferenceDetailHistoryItem,
  type ReferenceDetailScreen,
  type ReferenceDetailThemeId,
  type UiPreviewNotice,
} from '../../local/ui-reference/index.ts'
import {
  DETAIL_WIDTH,
  FRAMEWORK_COPY_DEFAULT,
  IMAGE_ROLE_LABELS,
  LAYOUT_LABELS,
  MIN_DETAIL_SCREENS,
  PREVIEW_SCALE,
  PREVIEW_WIDTH,
  appendScreen,
  applyCopyToScreens,
  buildDetailAssets,
  buildVisualPlan,
  canConfirmFramework,
  canJumpToStep,
  cloneDetailCopies,
  cloneDetailScreens,
  createHandoffView,
  createLocalHistoryItem,
  detailExportFileNames,
  editableLines,
  formatSellingPointLines,
  frameworkLabel,
  handoffMissingFields,
  hasBlockingChecks,
  isCopyEdited,
  linesText,
  moveScreen,
  parseSellingPointLines,
  patchCopyVersion,
  patchScreen,
  patchVisualScreen,
  refreshVisualPlan,
  removeScreen,
  resetCopyVersion,
  runDetailChecks,
  type DetailExportMode,
  type DetailHandoffView,
  type DetailImageRole,
  type DetailLayoutId,
  type DetailPreviewMode,
  type DetailStepNumber,
  type DetailVisualAsset,
  type DetailVisualPlan,
  type DetailVisualScreen,
} from './model.ts'
import './detail-page.css'

export interface DetailPageProps {
  /** 可选：壳层需要统一提示条时接收与页内一致的预览提示对象。 */
  onNotice?: (notice: UiPreviewNotice) => void
}

interface ScreenSummaryListProps {
  screens: readonly ReferenceDetailScreen[]
}

/** 阶段性的只读分屏摘要（第 2 步框架、第 3 步文案共用）。 */
function ScreenSummaryList({ screens }: ScreenSummaryListProps) {
  return (
    <div className="dp-wire-list">
      {screens.map((screen, index) => (
        <div key={screen.id} className="dp-wire-row">
          <span className="dp-screen-num">{String(index + 1).padStart(2, '0')}</span>
          <span className="dp-role-tag">{screen.role || '未命名'}</span>
          <span className="dp-wire-title">{screen.title || '（未填写标题）'}</span>
          <span className="dp-hint dp-wire-side">
            {LAYOUT_LABELS[screen.layout]} · {screen.note || screen.body || '（无备注）'}
          </span>
        </div>
      ))}
    </div>
  )
}

interface WireframeLongPageProps {
  screens: readonly ReferenceDetailScreen[]
  assets: readonly DetailVisualAsset[]
  copy: ReferenceDetailCopyVersion
}

/** 750px 手机长图线框稿：灰块代表文字与图片位，只用 React 纯文本渲染。 */
function WireframeLongPage({ screens, assets, copy }: WireframeLongPageProps) {
  return (
    <div className="dp-wire-page" aria-label={`线框稿 · ${screens.length} 屏 · 750px`} data-preview-mode="wire">
      <div className="dp-wire-top">线框稿 · 750px · {screens.length} 屏（示例结构）</div>
      {screens.map((screen, index) => {
        const asset = screen.imageId ? assets.find((item) => item.id === screen.imageId) : undefined
        const bullets = screen.bullets.filter((bullet) => bullet.trim())
        const isLast = index === screens.length - 1
        return (
          <article key={screen.id} className={`dp-wire-screen is-${screen.layout}`} data-layout={screen.layout}>
            <div className="dp-wire-meta">
              <span className="dp-wire-num">{String(index + 1).padStart(2, '0')}</span>
              <span className="dp-wire-role">{screen.role || '未命名'}</span>
              <span className="dp-wire-layout">{LAYOUT_LABELS[screen.layout]}</span>
            </div>
            <div className="dp-wire-heading">{screen.title || '（未填写标题）'}</div>
            <div className="dp-wire-image-slot">
              {asset ? `图片位 · ${asset.name}` : '无图占位'}
            </div>
            {screen.body.trim() && <div className="dp-wire-body">{screen.body}</div>}
            {bullets.length > 0 && (
              <div className="dp-wire-bars">
                {bullets.map((bullet, bulletIndex) => (
                  <span key={`${screen.id}-wire-bullet-${bulletIndex}`} className="dp-wire-bullet">
                    {bullet}
                  </span>
                ))}
              </div>
            )}
            {isLast && copy.cta.trim() && <div className="dp-wire-cta">按钮位 · {copy.cta}</div>}
            {screen.note.trim() && <div className="dp-wire-note">{screen.note}</div>}
          </article>
        )
      })}
    </div>
  )
}

interface VisualLongPageProps {
  screens: readonly ReferenceDetailScreen[]
  copy: ReferenceDetailCopyVersion
  plan: DetailVisualPlan
  themeId: ReferenceDetailThemeId
  assets: readonly DetailVisualAsset[]
}

/** 750px 实时成稿预览：用共享主题色板与本地 data URL 示例图，纯 React 渲染（无 HTML 注入）。 */
function VisualLongPage({ screens, copy, plan, themeId, assets }: VisualLongPageProps) {
  const theme = DETAIL_THEME_BY_ID[themeId] ?? DETAIL_THEMES[0]!
  const paletteStyle = {
    '--dp-bg': theme.background,
    '--dp-surface': theme.surface,
    '--dp-fg': theme.foreground,
    '--dp-muted': theme.muted,
    '--dp-accent': theme.accent,
    '--dp-accent-fg': theme.accentForeground,
    '--dp-border': theme.border,
  } as CSSProperties

  return (
    <div
      className="dp-visual-page"
      style={paletteStyle}
      data-preview-mode="visual"
      data-preview-theme={theme.id}
      aria-label={`${copy.label} · ${theme.label}主题成稿示例视觉`}
    >
      {screens.map((screen, index) => {
        const visual = plan.screens.find((item) => item.screenId === screen.id) ?? plan.screens[index]
        const layout: DetailLayoutId = visual?.layout ?? screen.layout
        const imageRole: DetailImageRole = visual?.imageRole ?? 'none'
        const asset = visual?.assetId ? assets.find((item) => item.id === visual.assetId) : undefined
        const bullets = screen.bullets.filter((bullet) => bullet.trim())
        const showImage = imageRole !== 'none'
        const isLast = index === screens.length - 1
        const showCta = layout === 'cta' || isLast
        return (
          <article
            key={screen.id}
            className={`dp-visual-screen is-${layout}`}
            data-layout={layout}
            data-image-role={imageRole}
            data-screen-id={screen.id}
          >
            <div className="dp-visual-copy">
              <span className="dp-visual-role">{screen.role || '示例屏'}</span>
              <h3 className="dp-visual-title">{screen.title || '（未填写标题）'}</h3>
              {screen.body.trim() && <p className="dp-visual-body">{screen.body}</p>}
            </div>
            {showImage && (
              <figure className={`dp-visual-media is-${imageRole}`}>
                {asset ? (
                  <img
                    src={asset.image.src}
                    alt={asset.image.alt}
                    width={asset.image.width}
                    height={asset.image.height}
                  />
                ) : (
                  <div className="dp-visual-placeholder" aria-label="无产品图占位">
                    <span>示例图占位</span>
                    <small>无产品图资产 · 纯版式占位</small>
                  </div>
                )}
                <figcaption>
                  {IMAGE_ROLE_LABELS[imageRole]}
                  {asset ? ` · ${asset.name}` : ' · 无图占位'}
                </figcaption>
              </figure>
            )}
            {bullets.length > 0 && (
              <ul className="dp-visual-bullets">
                {bullets.map((bullet, bulletIndex) => (
                  <li key={`${screen.id}-visual-bullet-${bulletIndex}`}>{bullet}</li>
                ))}
              </ul>
            )}
            {showCta && copy.cta.trim() && <div className="dp-visual-cta">{copy.cta}</div>}
            <span className="dp-visual-index">
              {String(index + 1).padStart(2, '0')} / {String(screens.length).padStart(2, '0')}
            </span>
          </article>
        )
      })}
    </div>
  )
}

export default function DetailPage({ onNotice }: DetailPageProps = {}) {
  const initialProductId = demoProductList[0]?.id ?? 'demo-product'
  const [productId, setProductId] = useState(initialProductId)
  const [step, setStep] = useState<DetailStepNumber>(1)
  const [handoff, setHandoff] = useState<DetailHandoffView>(() => createHandoffView(initialProductId))
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [frameworkReady, setFrameworkReady] = useState(false)
  const [frameworkId, setFrameworkId] = useState<ReferenceDetailFrameworkId | ''>('')
  const [copies, setCopies] = useState<ReferenceDetailCopyVersion[] | null>(null)
  const [copyId, setCopyId] = useState<ReferenceDetailCopyVersionId>('B')
  const [screens, setScreens] = useState<ReferenceDetailScreen[]>(() => cloneDetailScreens())
  const [themeId, setThemeId] = useState<ReferenceDetailThemeId>('red-white')
  const [plan, setPlan] = useState<DetailVisualPlan | null>(null)
  const [preview, setPreview] = useState<DetailPreviewMode>('wire')
  const [history, setHistory] = useState<ReferenceDetailHistoryItem[]>(() => [...detailHistoryItems])
  const [historyOpen, setHistoryOpen] = useState(true)
  const [openHistory, setOpenHistory] = useState<ReferenceDetailHistoryItem | null>(null)
  const [exportMode, setExportMode] = useState<DetailExportMode | null>(null)
  const [notice, setNotice] = useState<UiPreviewNotice | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const extraScreenSeq = useRef(1)
  const localWorkSeq = useRef(1)

  const publish = (next: UiPreviewNotice) => {
    setNotice(next)
    onNotice?.(next)
  }

  const assets = useMemo(() => buildDetailAssets(productId), [productId])
  const framework = useMemo(() => DETAIL_FRAMEWORKS.find((item) => item.id === frameworkId) ?? null, [frameworkId])
  const copy = useMemo(() => copies?.find((item) => item.id === copyId) ?? null, [copies, copyId])
  const activeTheme = DETAIL_THEME_BY_ID[themeId] ?? DETAIL_THEMES[0]!
  const checks = useMemo(() => (copy ? runDetailChecks(handoff, copy, screens) : []), [handoff, copy, screens])
  const blocked = hasBlockingChecks(checks)
  const missingFields = useMemo(() => handoffMissingFields(handoff), [handoff])
  const access = { frameworkReady, copiesReady: copies !== null, hasPlan: plan !== null }
  const isVisual = preview === 'visual' && plan !== null
  const phoneInnerStyle = { width: DETAIL_WIDTH, zoom: PREVIEW_SCALE } as CSSProperties
  const exportFileNames = detailExportFileNames(handoff.productName, screens.length)
  const historyPreview = openHistory ? demoImages[openHistory.previewImageId] : undefined
  const historyThemeLabel = openHistory
    ? (DETAIL_THEME_BY_ID[openHistory.theme] ?? DETAIL_THEMES[0]!).label
    : ''
  const historyCopyLabel = openHistory
    ? detailCopyVersions.find((item) => item.id === openHistory.copyVersionId)?.label ?? `${openHistory.copyVersionId} 版`
    : ''

  useEffect(() => {
    if (!openHistory && !exportMode) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenHistory(null)
        setExportMode(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [openHistory, exportMode])

  /* ---------------------------- 状态操作 ---------------------------- */

  const resetForProduct = (nextProductId: string) => {
    const nextHandoff = createHandoffView(nextProductId)
    setProductId(nextProductId)
    setHandoff(nextHandoff)
    setConfirmChecked(false)
    setFrameworkReady(false)
    setFrameworkId('')
    setCopies(null)
    setCopyId('B')
    setScreens(cloneDetailScreens())
    setThemeId('red-white')
    setPlan(null)
    setPreview('wire')
    setStep(1)
    setFormError(null)
    setExportMode(null)
    extraScreenSeq.current = 1
    publish(
      previewNotice('select-product', {
        target: nextHandoff.productName || '未命名产品',
        effect: '已切换到该产品的共享示例资料（界面演示）。',
      }),
    )
  }

  const handleProductSelect = (nextProductId: string) => {
    if (nextProductId === productId) {
      publish(
        previewNotice('select-product', {
          target: handoff.productName || '未命名产品',
          effect: '当前已是该产品的共享示例资料。',
        }),
      )
      return
    }
    resetForProduct(nextProductId)
  }

  const patchHandoff = (patch: Partial<DetailHandoffView>) => {
    setHandoff((prev) => ({ ...prev, ...patch }))
    if (formError) setFormError(null)
  }

  const handleCardNext = () => {
    if (!confirmChecked) {
      setFormError('请先勾选「已核对资料交接卡」，再确认并进入内容框架。')
      return
    }
    setFormError(null)
    setHandoff((prev) => ({ ...prev, confirmed: true }))
    setFrameworkReady(true)
    setFrameworkId('')
    setCopies(null)
    setPlan(null)
    setPreview('wire')
    setStep(2)
    publish(
      previewNotice('confirm-handoff', {
        target: handoff.productName || '未命名产品',
        effect: '资料交接卡已确认（界面演示），已进入内容框架选择。',
      }),
    )
  }

  const handleFrameworkSelect = (id: ReferenceDetailFrameworkId) => {
    setFrameworkId(id)
    setFormError(null)
    publish(
      previewNotice('select-framework', {
        target: frameworkLabel(id),
        effect: '已选中该内容框架（界面演示）；确认后套用三版示例文案。',
      }),
    )
  }

  const handleFrameworkNext = () => {
    if (!frameworkId || !canConfirmFramework(frameworkId, screens)) return
    const nextCopies = cloneDetailCopies()
    const preferredId = FRAMEWORK_COPY_DEFAULT[frameworkId] ?? 'A'
    const preferredCopy = nextCopies.find((item) => item.id === preferredId) ?? nextCopies[0]
    if (!preferredCopy) return
    const nextScreens = applyCopyToScreens(screens, preferredCopy)
    setCopies(nextCopies)
    setCopyId(preferredCopy.id)
    setScreens(nextScreens)
    setPlan(null)
    setPreview('wire')
    setStep(3)
    setFormError(null)
    publish(
      createPreviewNotice('确认内容框架，套用三版示例文案', {
        target: frameworkLabel(frameworkId),
        effect: `已套用 ${preferredCopy.id} 版共享示例文案到分屏线框（仅界面演示，不调用模型）。`,
      }),
    )
  }

  const syncCopyToScreens = (nextCopies: ReferenceDetailCopyVersion[], nextCopy: ReferenceDetailCopyVersion) => {
    const nextScreens = applyCopyToScreens(screens, nextCopy)
    setScreens(nextScreens)
    setPlan((prev) => (prev ? refreshVisualPlan(prev, nextScreens, assets, themeId, nextCopy) : prev))
    return nextCopies
  }

  const handleCopySelect = (id: ReferenceDetailCopyVersionId) => {
    if (!copies) return
    const target = copies.find((item) => item.id === id)
    if (!target) return
    setCopyId(id)
    syncCopyToScreens(copies, target)
    publish(
      previewNotice('select-detail-copy', {
        target: target.label,
        effect: `已切换到 ${id} 版示例文案，并同步到分屏线框。`,
      }),
    )
  }

  const patchActiveCopy = (
    patch: Partial<Pick<ReferenceDetailCopyVersion, 'title' | 'subtitle' | 'paragraphs' | 'bullets' | 'cta'>>,
  ) => {
    if (!copies || !copy) return
    const nextCopies = patchCopyVersion(copies, copy.id, patch)
    const nextCopy = nextCopies.find((item) => item.id === copy.id)
    if (!nextCopy) return
    setCopies(nextCopies)
    syncCopyToScreens(nextCopies, nextCopy)
  }

  const handleRegenCopy = () => {
    if (!copies || !copy) return
    const edited = isCopyEdited(copy)
    const nextCopies = resetCopyVersion(copies, copy.id)
    const nextCopy = nextCopies.find((item) => item.id === copy.id) ?? copy
    setCopies(nextCopies)
    syncCopyToScreens(nextCopies, nextCopy)
    publish(
      previewNotice('regenerate-detail-copy', {
        target: copy.label,
        effect: edited
          ? `已恢复为共享样例的 ${copy.id} 版预置文案（不调用模型）。`
          : `当前已是共享样例的 ${copy.id} 版预置文案（不调用模型）。`,
      }),
    )
  }

  const handleCopyNext = () => {
    if (!copy) return
    setPreview('wire')
    setStep(4)
    publish(
      createPreviewNotice('选定文案，进入分屏线框', {
        target: copy.label,
        effect: '已进入分屏线框规划（可增删、重排与编辑示例分屏）。',
      }),
    )
  }

  const commitScreens = (nextScreens: ReferenceDetailScreen[], message?: UiPreviewNotice) => {
    setScreens(nextScreens)
    if (plan) {
      setPlan(refreshVisualPlan(plan, nextScreens, assets, themeId, copy ?? undefined))
    }
    if (message) publish(message)
  }

  const handleScreenPatch = (index: number, patch: Partial<Omit<ReferenceDetailScreen, 'id' | 'index'>>) => {
    commitScreens(patchScreen(screens, index, patch))
  }

  const handleMoveScreen = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= screens.length) return
    const nextScreens = moveScreen(screens, index, direction)
    commitScreens(
      nextScreens,
      previewNotice('reorder-detail-screens', {
        target: `第 ${index + 1} 屏 → 第 ${target + 1} 屏`,
        effect: '已重排示例分屏顺序。',
      }),
    )
  }

  const handleRemoveScreen = (index: number) => {
    if (screens.length <= MIN_DETAIL_SCREENS) return
    const nextScreens = removeScreen(screens, index)
    commitScreens(
      nextScreens,
      previewNotice('edit-detail-screen', {
        target: `第 ${index + 1} 屏`,
        effect: `已删除该屏示例内容（当前剩 ${nextScreens.length} 屏，可重新添加）。`,
      }),
    )
  }

  const handleAddScreen = () => {
    const id = `screen-extra-${extraScreenSeq.current++}`
    const nextScreens = appendScreen(screens, id)
    commitScreens(
      nextScreens,
      previewNotice('add-detail-screen', {
        target: `第 ${nextScreens.length} 屏`,
        effect: '已添加一屏示例分屏，可直接编辑或上下移动。',
      }),
    )
  }

  const handleWireNext = () => {
    if (!copy) return
    setPlan(buildVisualPlan(screens, assets, themeId, copy))
    setPreview('visual')
    setStep(5)
    publish(
      previewNotice('switch-detail-view', {
        target: '成稿视觉预览',
        effect: '已按当前分屏与主题生成逐屏示例视觉与提示词，并切换到成稿预览（不调用生图服务）。',
      }),
    )
  }

  const handlePreviewMode = (next: DetailPreviewMode) => {
    if (next === 'visual' && !plan) return
    if (next === preview) return
    setPreview(next)
    publish(
      previewNotice('switch-detail-view', {
        target: next === 'visual' ? '成稿视觉预览' : '线框稿预览',
        effect: next === 'visual' ? '已切换到当前主题的逐屏示例视觉。' : '已切换回分屏线框稿。',
      }),
    )
  }

  const handleTheme = (id: ReferenceDetailThemeId) => {
    const targetTheme = DETAIL_THEME_BY_ID[id] ?? DETAIL_THEMES[0]!
    setThemeId(id)
    if (plan) setPlan(refreshVisualPlan(plan, screens, assets, id, copy ?? undefined))
    publish(
      previewNotice('switch-detail-theme', {
        target: targetTheme.label,
        effect: id === themeId ? `当前已是${targetTheme.label}主题示例视觉。` : `已切换到${targetTheme.label}主题示例视觉。`,
      }),
    )
  }

  const handleVisualPatch = (
    index: number,
    patch: Partial<Pick<DetailVisualScreen, 'layout' | 'imageRole' | 'assetId'>>,
  ) => {
    if (!plan) return
    setPlan(patchVisualScreen(plan, screens, assets, index, patch, copy ?? undefined))
    publish(
      createPreviewNotice('调整逐屏视觉', {
        target: `第 ${index + 1} 屏 · ${screens[index]?.role ?? ''}`,
        effect: '已更新该屏版式 / 图位 / 资产与示例提示词。',
      }),
    )
  }

  const writePromptToClipboard = async (text: string, target: string) => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('clipboard unavailable')
      }
      await navigator.clipboard.writeText(text)
      publish(
        createPreviewNotice('复制提示词', {
          target,
          effect: '已把示例提示词文字写入系统剪贴板（不调用生图服务）。',
        }),
      )
    } catch {
      publish(
        createPreviewNotice('复制提示词', {
          target,
          effect: '当前环境无法写入剪贴板，请展开「查看本屏生图提示词」手动复制。',
        }),
      )
    }
  }

  const handleCopyAllPrompts = () => {
    if (!plan) return
    const all = plan.screens
      .map((item, index) => `# 第 ${index + 1} 屏（${screens[index]?.role ?? ''}）\n${item.prompt}`)
      .join('\n\n')
    void writePromptToClipboard(all, `全部 ${plan.screens.length} 屏`)
  }

  const openExportPreview = (mode: DetailExportMode) => {
    if (!copy || !plan) return
    if (blocked && (mode === 'full' || mode === 'screens')) {
      publish(
        createPreviewNotice('导出预览', {
          target: mode === 'full' ? '750px 长图' : '分屏图 ZIP',
          effect: '质检有未通过项，请先修改文案后再查看导出预览。',
        }),
      )
      return
    }
    setExportMode(mode)
    if (mode === 'full') {
      publish(
        previewNotice('export-detail-page', {
          target: handoff.productName || '产品',
          effect: `已打开长图导出预览（${exportFileNames.full}），仅展示示例视觉，不生成或下载文件。`,
        }),
      )
    } else if (mode === 'screens') {
      publish(
        createPreviewNotice('导出分屏图 ZIP', {
          target: `${screens.length} 屏`,
          effect: `已打开分屏清单预览（${exportFileNames.zip}），不生成或下载 ZIP / PNG 文件。`,
        }),
      )
    } else {
      publish(
        createPreviewNotice('导出 HTML', {
          target: handoff.productName || '产品',
          effect: `已打开 HTML 导出摘要（${exportFileNames.html}），不生成或下载 HTML 文件。`,
        }),
      )
    }
  }

  const handleSaveWork = () => {
    if (!copy || !plan || !frameworkId) return
    const id = `detail-local-${localWorkSeq.current++}`
    const item = createLocalHistoryItem({
      id,
      title: `${handoff.productName || '产品'} · ${copy.id} 版 · ${activeTheme.label}示例`,
      frameworkId,
      copyVersionId: copy.id,
      themeId,
      versionLabel: '本页示例 · 未写入存储（预置主题样张）',
    })
    setHistory((prev) => [item, ...prev])
    setHistoryOpen(true)
    publish(
      createPreviewNotice('存为示例作品', {
        target: item.title,
        effect: '已加入本页历史列表（仅内存演示，不写入持久存储；刷新后不保留，样张为预置主题长图）。',
      }),
    )
  }

  const handleOpenHistoryItem = (item: ReferenceDetailHistoryItem) => {
    setOpenHistory(item)
    publish(
      previewNotice('open-detail-history', {
        target: item.title,
        effect: '已打开预置样张预览（只读界面演示，不会生成或下载文件）。',
      }),
    )
  }

  const handleRemoveHistory = (item: ReferenceDetailHistoryItem) => {
    setHistory((prev) => prev.filter((entry) => entry.id !== item.id))
    if (openHistory?.id === item.id) setOpenHistory(null)
    publish(
      createPreviewNotice('从本页历史移除', {
        target: item.title,
        effect: '仅从当前页面的历史列表移除（内存演示，刷新后恢复共享样例）。',
      }),
    )
  }

  const handleStepJump = (target: DetailStepNumber) => {
    if (!canJumpToStep(target, step, access)) return
    setStep(target)
    setPreview(target === 5 ? 'visual' : 'wire')
    setFormError(null)
  }

  /* ------------------------------- 渲染 ------------------------------- */

  return (
    <section className="dp-page" aria-labelledby="dp-page-title">
      <header className="dp-head">
        <div className="dp-head-copy">
          <h1 id="dp-page-title">电商详情页</h1>
          <p>资料交接卡 → 内容框架 → 三版文案 → 分屏线框 → 逐屏视觉，一键预览 750px 详情页长图</p>
        </div>
        <span className="dp-badge">{UI_REFERENCE_LABEL}</span>
      </header>

      <div className="dp-toolbar">
        <div className="dp-actions">
          <label className="dp-label" htmlFor="dp-product-select">产品</label>
          <select
            id="dp-product-select"
            className="dp-select"
            value={productId}
            onChange={(event) => handleProductSelect(event.target.value)}
            aria-label="选择产品"
          >
            {demoProductList.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name.trim() || '未命名产品'}
              </option>
            ))}
          </select>
        </div>
        <p className="dp-toolbar-note">共享虚构样例 · 本地只读预览 · 不连接服务 / 不写存储 / 不生成或下载文件</p>
      </div>

      <div className="dp-notice" role="status" aria-live="polite">
        {notice ? notice.text : 'UI 预览：页面使用共享虚构样例，所有编辑只保留在当前页面的内存状态。'}
      </div>

      <div className="dp-layout">
        <div className="dp-stack">
          <ol className="dp-steps" aria-label="详情页制作步骤">
            {DETAIL_STEPS.map((item, index) => {
              const num = (index + 1) as DetailStepNumber
              const active = step === num
              const done = num < step
              const unlocked = canJumpToStep(num, step, access)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`dp-step${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                    disabled={!unlocked}
                    aria-current={active ? 'step' : undefined}
                    aria-label={`第 ${num} 步：${item.label}`}
                    title={item.description}
                    onClick={() => handleStepJump(num)}
                  >
                    <span className="dp-step-num">
                      {done ? <Check size={12} aria-hidden="true" /> : num}
                    </span>
                    <span>{item.label}</span>
                  </button>
                </li>
              )
            })}
          </ol>

          {/* 1. 资料交接卡 */}
          {step === 1 && (
            <section className="dp-card" aria-labelledby="dp-step1-title">
              <div className="dp-card-title" id="dp-step1-title">1 · 详情页资料交接卡</div>
              <div className="dp-card-sub">
                从产品中心的三份母文档自动组装：事实边界、卖点、人群、场景、购买阻力。可改，改完确认再进框架。
              </div>
              <div className="dp-meta-row">
                <span className="dp-meta-chip">{handoff.productName}</span>
                <span className="dp-meta-chip">{handoff.brand} · {handoff.category}</span>
                <span className={`dp-meta-chip ${handoff.materialsComplete ? 'is-ok' : 'is-warn'}`}>
                  {handoff.materialsComplete ? '资料完整' : '资料缺失'}
                </span>
                <span className={`dp-meta-chip ${confirmChecked ? 'is-ok' : 'is-pending'}`}>
                  {confirmChecked ? '已勾选核对' : '待核对'}
                </span>
              </div>
              {handoff.missingMaterials.length > 0 && (
                <div className="dp-alert" role="note">
                  产品档案里还缺：{handoff.missingMaterials.join('、')}。可回到「产品中心」补全，或直接在下面对应栏手填（当前仅作 UI 预览，不写回共享样例）。
                </div>
              )}
              {missingFields.length > 0 && (
                <div className="dp-alert dp-alert--soft" role="note">
                  交接卡当前还缺：{missingFields.join('、')}（提示不阻止预览；确认前请核对事实与边界）。
                </div>
              )}
              <div className="dp-handoff-grid">
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-positioning">一句话定位</label>
                  <textarea
                    id="dp-positioning"
                    className="dp-textarea"
                    rows={2}
                    value={handoff.positioning}
                    onChange={(event) => patchHandoff({ positioning: event.target.value })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-price">价格</label>
                  <input
                    id="dp-price"
                    className="dp-input"
                    value={handoff.price}
                    onChange={(event) => patchHandoff({ price: event.target.value })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-spec">规格 / 交付方式</label>
                  <input
                    id="dp-spec"
                    className="dp-input"
                    value={handoff.spec}
                    onChange={(event) => patchHandoff({ spec: event.target.value })}
                  />
                </div>
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-selling">核心卖点（每行一条：标题｜用户收益｜事实依据）</label>
                  <textarea
                    id="dp-selling"
                    className="dp-textarea"
                    rows={5}
                    value={formatSellingPointLines(handoff.sellingPoints)}
                    onChange={(event) => patchHandoff({ sellingPoints: parseSellingPointLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-aud">适用人群（每行一个）</label>
                  <textarea
                    id="dp-aud"
                    className="dp-textarea"
                    rows={4}
                    value={linesText(handoff.audiences)}
                    onChange={(event) => patchHandoff({ audiences: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-scenes">消费场景（每行一个）</label>
                  <textarea
                    id="dp-scenes"
                    className="dp-textarea"
                    rows={4}
                    value={linesText(handoff.scenes)}
                    onChange={(event) => patchHandoff({ scenes: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-resist">购买阻力（每行一条）</label>
                  <textarea
                    id="dp-resist"
                    className="dp-textarea"
                    rows={3}
                    value={linesText(handoff.resistances)}
                    onChange={(event) => patchHandoff({ resistances: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-can">可以对外说（每行一条）</label>
                  <textarea
                    id="dp-can"
                    className="dp-textarea"
                    rows={4}
                    value={linesText(handoff.canSay)}
                    onChange={(event) => patchHandoff({ canSay: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-cannot">不能写 / 禁用表述（每行一条）</label>
                  <textarea
                    id="dp-cannot"
                    className="dp-textarea"
                    rows={4}
                    value={linesText(handoff.cannotSay)}
                    onChange={(event) => patchHandoff({ cannotSay: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-mainline">沟通主线</label>
                  <textarea
                    id="dp-mainline"
                    className="dp-textarea"
                    rows={2}
                    value={handoff.mainline}
                    onChange={(event) => patchHandoff({ mainline: event.target.value })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-tone">沟通语气</label>
                  <input
                    id="dp-tone"
                    className="dp-input"
                    value={handoff.tone}
                    onChange={(event) => patchHandoff({ tone: event.target.value })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-note">交接备注</label>
                  <textarea
                    id="dp-note"
                    className="dp-textarea"
                    rows={2}
                    value={handoff.note}
                    onChange={(event) => patchHandoff({ note: event.target.value })}
                  />
                </div>
              </div>
              <div className="dp-step-foot">
                <label className="dp-confirm">
                  <input
                    type="checkbox"
                    checked={confirmChecked}
                    onChange={(event) => {
                      setConfirmChecked(event.target.checked)
                      if (event.target.checked) setFormError(null)
                    }}
                  />
                  <span>已核对资料交接卡，事实与边界无误</span>
                </label>
                <div className="dp-foot-right">
                  <span className={`dp-hint${confirmChecked ? '' : ' dp-hint--warn'}`}>
                    {confirmChecked ? '已勾选核对' : '需先勾选核对'}
                  </span>
                  <Button type="button" onClick={handleCardNext}>
                    确认交接卡，生成框架 <ChevronRight size={15} aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {formError && <p className="dp-form-error" role="alert">{formError}</p>}
            </section>
          )}

          {/* 2. 内容框架 */}
          {step === 2 && frameworkReady && (
            <section className="dp-card" aria-labelledby="dp-step2-title">
              <div className="dp-card-title" id="dp-step2-title">2 · 内容框架</div>
              <div className="dp-card-sub">
                选一套框架作起点，每一屏的角色、标题和要点都可以在第 4 步改，也可以增删屏。
              </div>
              <div className="dp-fw-tabs" role="group" aria-label="选择内容框架">
                {DETAIL_FRAMEWORKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`dp-fw-tab${frameworkId === item.id ? ' is-active' : ''}`}
                    aria-pressed={frameworkId === item.id}
                    onClick={() => handleFrameworkSelect(item.id)}
                  >
                    <b>{item.label}</b>
                    <span>{screens.length} 屏</span>
                    <span className="dp-fw-desc">{item.description}</span>
                  </button>
                ))}
              </div>
              <div className={`dp-hint dp-mb${framework ? '' : ' dp-hint--warn'}`}>
                {framework
                  ? `${framework.label} · ${framework.description}`
                  : '还没有选择框架，请先点选一套内容框架。'}
              </div>
              <div className="dp-subhead">框架沿用的分屏结构（可在第 4 步编辑 / 增删 / 重排）</div>
              <ScreenSummaryList screens={screens} />
              <div className="dp-step-foot">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFormError(null)
                    setStep(1)
                  }}
                >
                  <ChevronLeft size={15} aria-hidden="true" /> 上一步
                </Button>
                <div className="dp-foot-right">
                  {!frameworkId && <span className="dp-hint dp-hint--warn">请先选择一个框架</span>}
                  {screens.length < MIN_DETAIL_SCREENS && (
                    <span className="dp-hint dp-hint--warn">至少保留 {MIN_DETAIL_SCREENS} 屏</span>
                  )}
                  <Button
                    type="button"
                    onClick={handleFrameworkNext}
                    disabled={!canConfirmFramework(frameworkId, screens)}
                  >
                    确认框架，生成 3 版文案 <ChevronRight size={15} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* 3. 选定文案 */}
          {step === 3 && copy && copies && (
            <section className="dp-card" aria-labelledby="dp-step3-title">
              <div className="dp-card-title" id="dp-step3-title">3 · 选定文案</div>
              <div className="dp-card-sub">
                三版完整详情页文案，选一版进入分屏；可逐项编辑，不满意可恢复共享样例的预置文案。
              </div>
              <div className="dp-fw-tabs" role="group" aria-label="选择文案版本">
                {copies.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`dp-fw-tab${copyId === item.id ? ' is-active' : ''}`}
                    aria-pressed={copyId === item.id}
                    onClick={() => handleCopySelect(item.id)}
                  >
                    <b>{item.label}</b>
                    <span>{item.angle}</span>
                  </button>
                ))}
              </div>
              <div className="dp-copy-ops">
                <span className="dp-hint">
                  {copy.angle}
                  {isCopyEdited(copy) ? ' · 已编辑（仅当前页面状态）' : ' · 共享样例预置文案'}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleRegenCopy}>
                  <RefreshCw size={14} aria-hidden="true" /> 重新生成这一版
                </Button>
              </div>
              <div className="dp-handoff-grid">
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-copy-title">主标题（可换行）</label>
                  <textarea
                    id="dp-copy-title"
                    className="dp-textarea"
                    rows={2}
                    value={copy.title}
                    onChange={(event) => patchActiveCopy({ title: event.target.value })}
                  />
                </div>
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-copy-subtitle">副标题</label>
                  <input
                    id="dp-copy-subtitle"
                    className="dp-input"
                    value={copy.subtitle}
                    onChange={(event) => patchActiveCopy({ subtitle: event.target.value })}
                  />
                </div>
                <div className="dp-field dp-span2">
                  <label className="dp-field-label" htmlFor="dp-copy-paragraphs">
                    正文段落（每行一段，应用到痛点 / 场景分屏）
                  </label>
                  <textarea
                    id="dp-copy-paragraphs"
                    className="dp-textarea"
                    rows={4}
                    value={linesText(copy.paragraphs)}
                    onChange={(event) => patchActiveCopy({ paragraphs: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-copy-bullets">卖点 / 条目（每行一条）</label>
                  <textarea
                    id="dp-copy-bullets"
                    className="dp-textarea"
                    rows={3}
                    value={linesText(copy.bullets)}
                    onChange={(event) => patchActiveCopy({ bullets: editableLines(event.target.value) })}
                  />
                </div>
                <div className="dp-field">
                  <label className="dp-field-label" htmlFor="dp-copy-cta">行动按钮语（显示在各屏收尾位）</label>
                  <input
                    id="dp-copy-cta"
                    className="dp-input"
                    value={copy.cta}
                    onChange={(event) => patchActiveCopy({ cta: event.target.value })}
                  />
                  <span className="dp-hint">编辑会同步到分屏线框与成稿预览；不会调用模型或改写共享样例。</span>
                </div>
              </div>
              <div className="dp-subhead">该版文案应用后的分屏预览（只读；第 4 步可改结构）</div>
              <ScreenSummaryList screens={screens} />
              <div className="dp-step-foot">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>
                  <ChevronLeft size={15} aria-hidden="true" /> 上一步
                </Button>
                <Button type="button" onClick={handleCopyNext}>
                  用这一版进入分屏 <ChevronRight size={15} aria-hidden="true" />
                </Button>
              </div>
            </section>
          )}

          {/* 4. 分屏线框 */}
          {step === 4 && copy && copies && (
            <section className="dp-card" aria-labelledby="dp-step4-title">
              <div className="dp-card-title" id="dp-step4-title">4 · 分屏线框确认</div>
              <div className="dp-card-sub">
                右侧是 750px 手机长图线框稿（灰色块是文字与图片位），从上到下滚一遍结构，没问题就进入视觉设计。可在下面增删、上移下移或直接编辑每一屏。
              </div>
              <div className="dp-screens">
                {screens.map((screen, index) => (
                  <div key={screen.id} className="dp-screen-item">
                    <div className="dp-screen-head">
                      <span className="dp-screen-num">{String(index + 1).padStart(2, '0')}</span>
                      <input
                        className="dp-input dp-screen-role"
                        value={screen.role}
                        onChange={(event) => handleScreenPatch(index, { role: event.target.value })}
                        aria-label={`第 ${index + 1} 屏角色`}
                      />
                      <input
                        className="dp-input dp-screen-title"
                        value={screen.title}
                        onChange={(event) => handleScreenPatch(index, { title: event.target.value })}
                        aria-label={`第 ${index + 1} 屏标题`}
                      />
                      <div className="dp-screen-ops">
                        <button
                          type="button"
                          className="dp-icon-btn"
                          title="上移"
                          aria-label={`上移第 ${index + 1} 屏`}
                          onClick={() => handleMoveScreen(index, -1)}
                          disabled={index === 0}
                        >
                          <ArrowUp size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="dp-icon-btn"
                          title="下移"
                          aria-label={`下移第 ${index + 1} 屏`}
                          onClick={() => handleMoveScreen(index, 1)}
                          disabled={index === screens.length - 1}
                        >
                          <ArrowDown size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="dp-icon-btn"
                          title={screens.length <= MIN_DETAIL_SCREENS ? `至少保留 ${MIN_DETAIL_SCREENS} 屏` : '删除'}
                          aria-label={`删除第 ${index + 1} 屏`}
                          onClick={() => handleRemoveScreen(index)}
                          disabled={screens.length <= MIN_DETAIL_SCREENS}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="dp-screen-body">
                      <div className="dp-field">
                        <label className="dp-field-label" htmlFor={`dp-screen-body-${screen.id}`}>正文 / 副标题</label>
                        <textarea
                          id={`dp-screen-body-${screen.id}`}
                          className="dp-textarea"
                          rows={2}
                          value={screen.body}
                          onChange={(event) => handleScreenPatch(index, { body: event.target.value })}
                        />
                      </div>
                      <div className="dp-screen-two">
                        <div className="dp-field">
                          <label className="dp-field-label" htmlFor={`dp-screen-layout-${screen.id}`}>布局</label>
                          <select
                            id={`dp-screen-layout-${screen.id}`}
                            className="dp-select"
                            value={screen.layout}
                            onChange={(event) =>
                              handleScreenPatch(index, { layout: event.target.value as DetailLayoutId })
                            }
                          >
                            {(Object.keys(LAYOUT_LABELS) as DetailLayoutId[]).map((layoutId) => (
                              <option key={layoutId} value={layoutId}>{LAYOUT_LABELS[layoutId]}</option>
                            ))}
                          </select>
                        </div>
                        <div className="dp-field">
                          <label className="dp-field-label" htmlFor={`dp-screen-image-${screen.id}`}>图片位素材</label>
                          <select
                            id={`dp-screen-image-${screen.id}`}
                            className="dp-select"
                            value={screen.imageId}
                            onChange={(event) => handleScreenPatch(index, { imageId: event.target.value })}
                          >
                            <option value="">（无图 / 占位）</option>
                            {assets.map((asset) => (
                              <option key={asset.id} value={asset.id}>{asset.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="dp-field">
                        <label className="dp-field-label" htmlFor={`dp-screen-bullets-${screen.id}`}>要点（每行一条）</label>
                        <textarea
                          id={`dp-screen-bullets-${screen.id}`}
                          className="dp-textarea"
                          rows={2}
                          value={linesText(screen.bullets)}
                          onChange={(event) => handleScreenPatch(index, { bullets: editableLines(event.target.value) })}
                        />
                      </div>
                      <div className="dp-field">
                        <label className="dp-field-label" htmlFor={`dp-screen-note-${screen.id}`}>这一屏的备注 / 目的</label>
                        <input
                          id={`dp-screen-note-${screen.id}`}
                          className="dp-input"
                          value={screen.note}
                          onChange={(event) => handleScreenPatch(index, { note: event.target.value })}
                        />
                      </div>
                      {!screen.imageId && (
                        <div className="dp-hint">该屏未选图片素材：线框与成稿将显示占位，不引用外网图。</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" className="dp-add-screen" onClick={handleAddScreen}>
                <Plus size={14} aria-hidden="true" /> 添加一屏
              </button>
              <div className="dp-step-foot">
                <Button type="button" variant="outline" onClick={() => setStep(3)}>
                  <ChevronLeft size={15} aria-hidden="true" /> 改文案
                </Button>
                <Button type="button" onClick={handleWireNext}>
                  线框确认，进入视觉设计 <ChevronRight size={15} aria-hidden="true" />
                </Button>
              </div>
            </section>
          )}

          {/* 5. 逐屏视觉与导出 */}
          {step === 5 && copy && plan && (
            <section className="dp-card" aria-labelledby="dp-step5-title">
              <div className="dp-card-title" id="dp-step5-title">5 · 逐屏视觉与质检</div>
              <div className="dp-card-sub">
                选风格主题，给每一屏定版式、图位与产品图资产（来自共享的本地示例图）；每屏都生成一段可直接复制的示例生图提示词，修改会实时刷新成稿预览。
              </div>
              <div className="dp-row">
                <span className="dp-row-label">风格主题</span>
                <div className="dp-chips" role="group" aria-label="选择详情页主题">
                  {DETAIL_THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`dp-chip${themeId === item.id ? ' is-active' : ''}`}
                      aria-pressed={themeId === item.id}
                      onClick={() => handleTheme(item.id)}
                    >
                      <i className="dp-dot" style={{ background: item.accent }} aria-hidden="true" />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              {assets.length === 0 ? (
                <div className="dp-alert">
                  还没调用到产品图资产：可先去「产品细节图」上传实拍 / 场景图，这里会自动带进来；当前先用文字占位示例。
                </div>
              ) : (
                <div className="dp-hint dp-mb">
                  已载入 {assets.length} 张本地示例图资产（{assets.slice(0, 4).map((asset) => asset.name).join('、')}
                  {assets.length > 4 ? '…' : ''}），不访问网络。
                </div>
              )}

              <ul className="dp-checks" aria-label="示例质检结果">
                {checks.map((item) => (
                  <li key={item.id} className={`dp-check is-${item.level}`}>
                    {item.level === 'pass'
                      ? <Check size={14} aria-hidden="true" />
                      : <TriangleAlert size={14} aria-hidden="true" />}
                    <span className="dp-check-label">{item.label}</span>
                    <span className="dp-check-detail">{item.detail}</span>
                  </li>
                ))}
              </ul>

              <div className="dp-visual-list">
                {screens.map((screen, index) => {
                  const visual = plan.screens[index]
                  if (!visual) return null
                  return (
                    <div key={screen.id} className="dp-visual-item">
                      <div className="dp-screen-head">
                        <span className="dp-screen-num">{String(index + 1).padStart(2, '0')}</span>
                        <span className="dp-role-tag">{screen.role || '示例屏'}</span>
                        <span className="dp-wire-title">{screen.title || '（未填写标题）'}</span>
                      </div>
                      <div className="dp-visual-controls">
                        <label className="dp-mini-field">
                          版式
                          <select
                            className="dp-select"
                            value={visual.layout}
                            aria-label={`第 ${index + 1} 屏版式`}
                            onChange={(event) =>
                              handleVisualPatch(index, { layout: event.target.value as DetailLayoutId })
                            }
                          >
                            {(Object.keys(LAYOUT_LABELS) as DetailLayoutId[]).map((layoutId) => (
                              <option key={layoutId} value={layoutId}>{LAYOUT_LABELS[layoutId]}</option>
                            ))}
                          </select>
                        </label>
                        <label className="dp-mini-field">
                          图位
                          <select
                            className="dp-select"
                            value={visual.imageRole}
                            aria-label={`第 ${index + 1} 屏图位`}
                            onChange={(event) =>
                              handleVisualPatch(index, { imageRole: event.target.value as DetailImageRole })
                            }
                          >
                            {(Object.keys(IMAGE_ROLE_LABELS) as DetailImageRole[]).map((roleId) => (
                              <option key={roleId} value={roleId}>{IMAGE_ROLE_LABELS[roleId]}</option>
                            ))}
                          </select>
                        </label>
                        <label className="dp-mini-field">
                          产品图资产
                          <select
                            className="dp-select"
                            value={visual.assetId}
                            aria-label={`第 ${index + 1} 屏产品图资产`}
                            disabled={visual.imageRole === 'none' || assets.length === 0}
                            onChange={(event) => handleVisualPatch(index, { assetId: event.target.value })}
                          >
                            <option value="">（无图 / 文字占位）</option>
                            {assets.map((asset) => (
                              <option key={asset.id} value={asset.id}>{asset.name}</option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="dp-copy"
                          onClick={() => {
                            void writePromptToClipboard(visual.prompt, `第 ${index + 1} 屏`)
                          }}
                        >
                          <Copy size={13} aria-hidden="true" /> 复制本屏提示词
                        </button>
                      </div>
                      <details className="dp-prompt-details">
                        <summary>查看本屏生图提示词</summary>
                        <pre className="dp-prompt">{visual.prompt}</pre>
                      </details>
                    </div>
                  )
                })}
              </div>
              <div className="dp-step-foot">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPreview('wire')
                    setStep(4)
                  }}
                >
                  <ChevronLeft size={15} aria-hidden="true" /> 回到线框
                </Button>
                <div className="dp-foot-right">
                  <Button type="button" variant="outline" onClick={handleCopyAllPrompts}>
                    <Copy size={14} aria-hidden="true" /> 复制全部逐屏提示词
                  </Button>
                  <Button
                    type="button"
                    onClick={() => openExportPreview('full')}
                    disabled={blocked}
                  >
                    <ImageIcon size={15} aria-hidden="true" /> 导出 750px 长图
                  </Button>
                </div>
              </div>
            </section>
          )}

          {/* 历史与作品库 */}
          <details
            className="dp-card dp-works-card"
            open={historyOpen}
            onToggle={(event) => setHistoryOpen(event.currentTarget.open)}
          >
            <summary className="dp-works-summary">历史与作品库（{history.length}）</summary>
            <p className="dp-hint dp-works-note">
              预置长图样张与当前页面临时作品；打开仅在本页弹层预览，不写存储、不打开新窗口。
            </p>
            {history.length === 0 ? (
              <p className="dp-hint">当前没有历史样张（刷新页面可恢复共享样例）。</p>
            ) : (
              <div className="dp-works">
                {history.map((item) => {
                  const thumb = demoImages[item.previewImageId]
                  const itemTheme = DETAIL_THEME_BY_ID[item.theme] ?? DETAIL_THEMES[0]!
                  return (
                    <div key={item.id} className="dp-work">
                      <button
                        type="button"
                        className="dp-work-main"
                        onClick={() => handleOpenHistoryItem(item)}
                        aria-label={`打开历史样张：${item.title}`}
                      >
                        <span className="dp-work-thumb" aria-hidden="true">
                          {thumb && (
                            <img src={thumb.src} alt="" width={thumb.width} height={thumb.height} />
                          )}
                        </span>
                        <span className="dp-work-copy">
                          <span className="dp-work-title">{item.title}</span>
                          <span className="dp-hint">
                            {frameworkLabel(item.framework)} · {item.copyVersionId} 版 · {itemTheme.label} · {item.versionLabel}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="dp-icon-btn"
                        title="从本页历史移除"
                        aria-label={`从本页历史移除：${item.title}`}
                        onClick={() => handleRemoveHistory(item)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </details>
        </div>

        {/* 预览与导出 */}
        <aside className="dp-preview-col" aria-label="手机长图预览">
          <div className="dp-card dp-preview-card">
            <div className="dp-preview-head">
              <div className="dp-card-title">手机预览 · 750px</div>
              {copy && (
                <div className="dp-view-tabs" role="group" aria-label="切换线框稿与成稿">
                  <button
                    type="button"
                    className={`dp-view-tab${!isVisual ? ' is-active' : ''}`}
                    aria-pressed={!isVisual}
                    onClick={() => handlePreviewMode('wire')}
                  >
                    线框稿
                  </button>
                  <button
                    type="button"
                    className={`dp-view-tab${isVisual ? ' is-active' : ''}`}
                    aria-pressed={isVisual}
                    onClick={() => handlePreviewMode('visual')}
                    disabled={!plan}
                    title={plan ? '查看当前主题成稿' : '完成第 4 步线框确认后可用'}
                  >
                    成稿
                  </button>
                </div>
              )}
            </div>
            {copy ? (
              <>
                <div className="dp-preview-meta">
                  <span>{copy.label}</span>
                  <span>{activeTheme.label}主题</span>
                  <span>{screens.length} 屏</span>
                </div>
                <div className="dp-phone" style={{ width: PREVIEW_WIDTH }}>
                  <div className="dp-phone-inner" style={phoneInnerStyle}>
                    {isVisual && plan ? (
                      <VisualLongPage
                        screens={screens}
                        copy={copy}
                        plan={plan}
                        themeId={themeId}
                        assets={assets}
                      />
                    ) : (
                      <WireframeLongPage screens={screens} copy={copy} assets={assets} />
                    )}
                  </div>
                </div>
                {step === 5 && plan ? (
                  <>
                    <Button
                      type="button"
                      className="dp-export-main"
                      onClick={() => openExportPreview('full')}
                      disabled={blocked}
                    >
                      <ImageIcon size={16} aria-hidden="true" /> 导出 750px 详情页长图
                    </Button>
                    {blocked && (
                      <div className="dp-hint dp-center dp-hint--warn">质检有未通过项，请先修改文案</div>
                    )}
                    <div className="dp-export-row">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openExportPreview('screens')}
                        disabled={blocked}
                      >
                        <Layers size={14} aria-hidden="true" /> 分屏图 ZIP
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => openExportPreview('html')}>
                        <FileText size={14} aria-hidden="true" /> HTML
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={handleSaveWork}>
                        <Save size={14} aria-hidden="true" /> 存为作品
                      </Button>
                    </div>
                    <p className="dp-hint dp-center dp-export-note">导出按钮仅打开预览，不生成或下载真实文件。</p>
                  </>
                ) : (
                  <div className="dp-hint dp-center">
                    {isVisual
                      ? '当前为成稿示例预览；可切回线框稿继续核对结构'
                      : step === 4
                        ? '线框稿可上下滚动；确认后进入视觉设计'
                        : '完成前 4 步后可在这里导出长图、分屏图与 HTML'}
                  </div>
                )}
              </>
            ) : (
              <div className="dp-empty">
                先在第 1 步确认资料交接卡，生成内容框架与文案后会在这里显示手机长图预览
              </div>
            )}
          </div>
        </aside>
      </div>

      <footer className="dp-footer">{previewFooterNote('zh-CN')}</footer>

      {/* 历史样张预览弹层 */}
      {openHistory && (
        <div
          className="dp-modal-backdrop"
          role="presentation"
          onClick={() => setOpenHistory(null)}
        >
          <div
            className="dp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-history-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dp-modal-head">
              <div>
                <h2 id="dp-history-dialog-title">{openHistory.title}</h2>
                <p className="dp-hint">
                  {frameworkLabel(openHistory.framework)} · {historyCopyLabel} · {historyThemeLabel}主题 · {openHistory.versionLabel}
                </p>
              </div>
              <button
                type="button"
                className="dp-icon-btn"
                aria-label="关闭历史预览"
                onClick={() => setOpenHistory(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="dp-history-stage">
              {historyPreview ? (
                <img
                  src={historyPreview.src}
                  alt={historyPreview.alt}
                  width={historyPreview.width}
                  height={historyPreview.height}
                />
              ) : (
                <div className="dp-empty">该历史样例没有预置样张。</div>
              )}
            </div>
            <p className="dp-hint">
              UI 预览：这是本地预置的长图样张{historyPreview ? `（${historyPreview.width} × ${historyPreview.height}）` : ''}，仅只读查看；不生成、不下载，也不打开新窗口或执行 HTML。
            </p>
            <div className="dp-modal-foot">
              <span className="dp-hint">样例为虚构内容；最新的逐屏编辑不会自动生成历史样张。</span>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpenHistory(null)}>
                关闭
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 导出预览弹层 */}
      {exportMode && copy && plan && (
        <div
          className="dp-modal-backdrop"
          role="presentation"
          onClick={() => setExportMode(null)}
        >
          <div
            className="dp-modal dp-modal--wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-export-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dp-modal-head">
              <div>
                <h2 id="dp-export-dialog-title">导出预览 · {handoff.productName || '产品'}</h2>
                <p className="dp-hint">
                  750px · {screens.length} 屏 · {copy.label} · {activeTheme.label}主题 · {framework?.label ?? '未选框架'}
                </p>
              </div>
              <button
                type="button"
                className="dp-icon-btn"
                aria-label="关闭导出预览"
                onClick={() => setExportMode(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="dp-export-tabs" role="tablist" aria-label="导出内容预览">
              <button
                type="button"
                role="tab"
                aria-selected={exportMode === 'full'}
                className={`dp-export-tab${exportMode === 'full' ? ' is-active' : ''}`}
                disabled={blocked}
                onClick={() => openExportPreview('full')}
              >
                750px 长图
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={exportMode === 'screens'}
                className={`dp-export-tab${exportMode === 'screens' ? ' is-active' : ''}`}
                disabled={blocked}
                onClick={() => openExportPreview('screens')}
              >
                分屏图 ZIP
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={exportMode === 'html'}
                className={`dp-export-tab${exportMode === 'html' ? ' is-active' : ''}`}
                onClick={() => openExportPreview('html')}
              >
                HTML
              </button>
            </div>
            <div className="dp-export-body">
              {exportMode === 'full' && (
                <>
                  <div className="dp-export-target">
                    <span className="dp-meta-chip">{exportFileNames.full}</span>
                    <span className="dp-hint">仅展示实时示例视觉，不渲染或下载 PNG 文件。</span>
                  </div>
                  <div className="dp-export-scroll">
                    <div className="dp-export-live">
                      <VisualLongPage
                        screens={screens}
                        copy={copy}
                        plan={plan}
                        themeId={themeId}
                        assets={assets}
                      />
                    </div>
                  </div>
                </>
              )}
              {exportMode === 'screens' && (
                <>
                  <div className="dp-export-target">
                    <span className="dp-meta-chip">{exportFileNames.zip}</span>
                    <span className="dp-hint">逐屏清单预览，不会生成 ZIP / PNG 文件。</span>
                  </div>
                  <ul className="dp-export-filelist">
                    {exportFileNames.screens.map((file, index) => (
                      <li key={file}>
                        <code>{file}</code>
                        <span>
                          第 {index + 1} 屏 · {screens[index]?.role || '示例屏'} · {screens[index]?.title || '（未填写标题）'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {exportMode === 'html' && (
                <>
                  <div className="dp-export-target">
                    <span className="dp-meta-chip">{exportFileNames.html}</span>
                    <span className="dp-hint">HTML 导出摘要，不生成、不下载、不执行真实 HTML。</span>
                  </div>
                  <div className="dp-export-html">
                    <p><b>文件名：</b>{exportFileNames.html}</p>
                    <p><b>内容范围：</b>{screens.length} 屏 · {copy.label} · {activeTheme.label}主题 · {framework?.label ?? '未选框架'}</p>
                    <p><b>文字来源：</b>共享样例文案与当前页面局部编辑（仅内存）。</p>
                    <p><b>安全说明：</b>页面全部用 React 纯文本渲染，不拼接 HTML 字符串，不使用 innerHTML。</p>
                  </div>
                </>
              )}
            </div>
            <div className="dp-modal-foot">
              <span className="dp-hint">UI 预览：导出仅作界面演示，不连接真实服务，不生成或下载任何文件。</span>
              <Button type="button" variant="outline" size="sm" onClick={() => setExportMode(null)}>
                关闭
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
