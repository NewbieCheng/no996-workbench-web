import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  FileText,
  History,
  Image as ImageIcon,
  Loader2,
  Save,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  POSTER_KINDS,
  POSTER_SIZES,
  POSTER_THEMES,
  createPreviewNotice,
  demoProduct,
  emptyProduct,
  getDemoImage,
  previewFooterNote,
  previewNotice,
  productById,
  samplePosters,
} from '../../local/ui-reference/index.ts'
import type {
  ReferencePoster,
  ReferencePosterKindId,
  ReferencePosterSizeId,
  ReferencePosterThemeId,
  UiPreviewNotice,
} from '../../local/ui-reference/index.ts'
import { PosterCanvas } from './PosterCanvas.tsx'
import {
  DEFAULT_THEME_BY_KIND,
  KIND_SOURCE_LABELS,
  POSTER_MAX_PREVIEW_BULLETS,
  POSTER_PRODUCT_OPTIONS,
  buildPosterDrafts,
  cloneDraft,
  countDraftsByKind,
  createInitialPosterEditorState,
  draftChipLabel,
  draftsForKind,
  hiddenBulletCount,
  kindLabelOf,
  posterHasFail,
  posterHasWarn,
  posterImageLabel,
  posterSizeMeta,
  posterThemePalette,
  previewBullets,
  productOptionLabel,
  runPosterChecks,
  suggestedExportFileName,
  withLongCopySample,
  workTitle,
} from './model.ts'
import type { PosterCheck, PosterDraft, PosterWork } from './model.ts'
import './template-posters.css'

/**
 * U3 模板海报 · 本地 UI 参考页。
 *
 * 迁移自旧版 TemplatePostersPage.tsx / template-posters.css，保留：
 * 1 · 选模板（三类模板、说明、来源与文案草稿起点）→ 2 · 文案与样式（主标题、副标题、
 * 卖点条、脚注、尺寸、配色）→ 3 · 质检（必填 / 事实核对 / 错字与标点 / 合规）→
 * 作品库与历史样张 → 右侧实时版式预览 + 导出 / 下载 / 存为作品。
 *
 * 真实服务边界：页面不使用旧接口、模型、存储或文件能力；所有数据只来自共享只读样例或
 * 当前组件的内存状态。导出 / 下载 / 保存 / 历史均只给出“UI 预览”反馈，刷新回到确定初始样例。
 */

export interface TemplatePostersPageProps {
  /** 可选：把统一的 UI 预览提示交给本地壳 toast；不传时页面仍显示内联提示条。 */
  onNotice?: (notice: UiPreviewNotice) => void
}

type NoticeTone = 'info' | 'warn'

interface NoticeState {
  text: string
  tone: NoticeTone
}

interface ExportFeedback {
  format: 'PNG' | 'HTML'
  fileName: string
  detail: string
  note: string
}

const INITIAL_EDITOR_STATE = createInitialPosterEditorState()

function checkIcon(check: PosterCheck) {
  if (check.level === 'pass') return <Check size={14} aria-hidden="true" />
  return <TriangleAlert size={14} aria-hidden="true" />
}

export default function TemplatePostersPage({ onNotice }: TemplatePostersPageProps = {}) {
  const [productId, setProductId] = useState(INITIAL_EDITOR_STATE.productId)
  const [kind, setKind] = useState<ReferencePosterKindId>(INITIAL_EDITOR_STATE.kind)
  const [size, setSize] = useState<ReferencePosterSizeId>(INITIAL_EDITOR_STATE.size)
  const [theme, setTheme] = useState<ReferencePosterThemeId>(INITIAL_EDITOR_STATE.theme)
  const [draftId, setDraftId] = useState<string | null>(INITIAL_EDITOR_STATE.draftId)
  const [draft, setDraft] = useState<PosterDraft | null>(INITIAL_EDITOR_STATE.draft)
  const [works, setWorks] = useState<PosterWork[]>([])
  const [exporting, setExporting] = useState(false)
  const [exportFeedback, setExportFeedback] = useState<ExportFeedback | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [notice, setNotice] = useState<NoticeState | null>(null)

  const workSeqRef = useRef(0)
  const exportTimerRef = useRef<number | null>(null)
  const exportRunRef = useRef(0)
  const historyButtonRef = useRef<HTMLButtonElement>(null)

  const notify = (next: UiPreviewNotice, tone: NoticeTone = 'info') => {
    setNotice({ text: next.text, tone })
    onNotice?.(next)
  }

  /** 编辑对象或版式变化时，取消尚未结束的导出预览计时，避免旧草稿的反馈串到新预览上。 */
  const resetExportState = () => {
    exportRunRef.current += 1
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current)
      exportTimerRef.current = null
    }
    setExporting(false)
    setExportFeedback(null)
  }

  const product = productById[productId] ?? emptyProduct
  const allDrafts = useMemo(() => buildPosterDrafts(product), [product])
  const drafts = useMemo(() => draftsForKind(allDrafts, kind), [allDrafts, kind])
  const counts = useMemo(() => countDraftsByKind(allDrafts), [allDrafts])
  const checks = useMemo(() => (draft ? runPosterChecks(draft, product) : []), [draft, product])
  const hasFail = posterHasFail(checks)
  const hasWarn = posterHasWarn(checks)
  const sizeMeta = posterSizeMeta(size)
  const themePalette = posterThemePalette(theme)
  const themeLabel = themePalette.label
  const selectedDraftName = draft ? draftChipLabel(draft) : '尚未选择草稿'
  const draftOriginLabel = draft ? (draft.origin === 'shared-sample' ? '共享样例文案' : '资料派生示例') : ''
  const imageOptions = product.imageIds.filter((id) => Boolean(getDemoImage(id)))
  const draftImage = draft ? getDemoImage(draft.imageId) : undefined
  const hiddenBullets = draft ? hiddenBulletCount(draft, size) : 0
  const visibleBulletCount = draft ? previewBullets(draft, size).length : 0

  /* ------------------------------ 副作用：纯本地清理 / Esc ------------------------------ */

  useEffect(
    () => () => {
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    if (!historyOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHistoryOpen(false)
        historyButtonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [historyOpen])

  /* ------------------------------ 草稿更新辅助 ------------------------------ */

  const patchDraft = (part: Partial<PosterDraft>) => {
    setDraft((prev) => (prev ? { ...prev, ...part } : prev))
  }

  const handleEditField = (part: Partial<PosterDraft>) => {
    if (!draft) return
    patchDraft(part)
    resetExportState()
    notify(
      previewNotice('edit-copy', {
        target: draftChipLabel(draft),
        effect: '已更新当前草稿并实时重排预览；只影响本页草稿，不会写回共享样例或产品资料。',
      }),
    )
  }

  /* ------------------------------ 产品 / 模板 / 草稿选择 ------------------------------ */

  const handleSelectProduct = (nextId: string) => {
    if (nextId === productId) return
    const nextProduct = productById[nextId] ?? emptyProduct
    const nextDrafts = draftsForKind(buildPosterDrafts(nextProduct), kind)
    const first = nextDrafts[0] ?? null
    setProductId(nextId)
    setDraft(first ? cloneDraft(first) : null)
    setDraftId(first?.id ?? null)
    resetExportState()
    if (first) {
      notify(
        previewNotice('select-product', {
          target: productOptionLabel(nextId),
          effect: `已切换到「${kindLabelOf(kind)}」模板的首个示例草稿（${nextDrafts.length} 张可选），并保留当前尺寸与主题。`,
        }),
      )
    } else {
      notify(
        previewNotice('select-product', {
          target: productOptionLabel(nextId),
          effect: '当前产品尚无可用文案草稿，预览显示未生成提示；未读取真实产品数据。',
        }),
        'warn',
      )
    }
  }

  const handlePickKind = (nextKind: ReferencePosterKindId) => {
    const nextDrafts = draftsForKind(allDrafts, nextKind)
    const first = nextDrafts[0] ?? null
    const fallbackTheme = DEFAULT_THEME_BY_KIND[nextKind] ?? theme
    setKind(nextKind)
    setTheme(fallbackTheme)
    setDraft(first ? cloneDraft(first) : null)
    setDraftId(first?.id ?? null)
    resetExportState()
    if (first) {
      notify(
        previewNotice('select-template', {
          target: kindLabelOf(nextKind),
          effect: `已切换到「${kindLabelOf(nextKind)}」模板与首个示例草稿（${nextDrafts.length} 张可选），配色切换到默认的「${posterThemePalette(fallbackTheme).label}」主题。`,
        }),
      )
    } else {
      notify(
        previewNotice('select-template', {
          target: kindLabelOf(nextKind),
          effect: '该模板当前没有可用草稿，预览显示未生成提示。',
        }),
        'warn',
      )
    }
  }

  const handlePickDraft = (item: PosterDraft) => {
    setDraft(cloneDraft(item))
    setDraftId(item.id)
    resetExportState()
    notify(
      previewNotice('select-copy-draft', {
        target: draftChipLabel(item),
        effect: '已把这套示例文案设为当前草稿；文案与样式将基于它编辑，实时预览同步更新。',
      }),
    )
  }

  /* ------------------------------ 尺寸 / 主题 / 配图 / 长文案 ------------------------------ */

  const handleSelectSize = (next: ReferencePosterSizeId) => {
    const nextMeta = posterSizeMeta(next)
    setSize(next)
    resetExportState()
    if (next === size) {
      notify(
        previewNotice('switch-size', {
          target: nextMeta.label,
          effect: '当前已是该尺寸，预览保持当前排版，未生成或下载文件。',
        }),
      )
      return
    }
    notify(
      previewNotice('switch-size', {
        target: `${size} → ${nextMeta.label}（${nextMeta.width} × ${nextMeta.height} 示例画布）`,
        effect: `已切换为「${nextMeta.label}」并实时重排预览（${nextMeta.description}）。`,
      }),
    )
  }

  const handleSelectTheme = (next: ReferencePosterThemeId) => {
    const nextPalette = posterThemePalette(next)
    setTheme(next)
    resetExportState()
    if (next === theme) {
      notify(
        previewNotice('switch-theme', {
          target: `${nextPalette.label}主题`,
          effect: '当前已是该主题，预览保持当前配色。',
        }),
      )
      return
    }
    notify(
      previewNotice('switch-theme', {
        target: `${nextPalette.label}主题`,
        effect: `已切换为「${nextPalette.label}」配色，预览的背景、标题、卖点条与按钮颜色同步更新。`,
      }),
    )
  }

  const handleSelectImage = (nextImageId: string) => {
    if (!draft) return
    patchDraft({ imageId: nextImageId })
    resetExportState()
    const image = nextImageId ? getDemoImage(nextImageId) : undefined
    if (image) {
      notify(
        createPreviewNotice('切换版式配图', {
          target: draftChipLabel(draft),
          effect: `已把主视觉切换为本地示例「${image.alt}」，仅用于界面预览，不读取或上传真实图片。`,
        }),
      )
    } else {
      notify(
        createPreviewNotice('切换版式配图', {
          target: draftChipLabel(draft),
          effect: '已切换到缺图占位预览：海报图片位会保留「缺图占位」提示，不会请求真实图片。',
        }),
        'warn',
      )
    }
  }

  const handleRestoreDraft = () => {
    if (!draft) return
    const source = drafts.find((item) => item.id === draft.id)
    if (!source) {
      notify(
        createPreviewNotice('恢复草稿原文', {
          target: draftChipLabel(draft),
          effect: '当前草稿不是可恢复的共享示例草稿，未做任何修改。',
        }),
        'warn',
      )
      return
    }
    setDraft(cloneDraft(source))
    resetExportState()
    notify(
      previewNotice('edit-copy', {
        target: draftChipLabel(source),
        effect: '已恢复当前草稿的示例原文，并实时重排预览。',
      }),
    )
  }

  const handleApplyLongCopy = () => {
    if (!draft) return
    setDraft(withLongCopySample(draft))
    resetExportState()
    notify(
      createPreviewNotice('填入长文案示例', {
        target: draftChipLabel(draft),
        effect:
          '已把长文案填入当前草稿字段（仅本页预览）；标题字号会按字数缩小并限制行数，超出部分以省略号截断。',
      }),
    )
  }

  /* ------------------------------ 历史样张 / 作品库 ------------------------------ */

  const openHistory = () => {
    setHistoryOpen(true)
    notify(
      previewNotice('open-poster-history', {
        target: `历史样张 ${samplePosters.length} 张`,
        effect: '已打开历史样张弹层（只读共享示例），未读取真实历史数据。',
      }),
    )
  }

  const closeHistory = () => {
    setHistoryOpen(false)
    historyButtonRef.current?.focus()
  }

  const handleSaveWork = () => {
    if (!draft) return
    workSeqRef.current += 1
    const work: PosterWork = {
      id: `poster-work-${workSeqRef.current}`,
      draft: cloneDraft(draft),
      size,
      theme,
    }
    setWorks((prev) => [work, ...prev])
    notify(
      previewNotice('save-poster-work', {
        target: workTitle(work),
        effect: `已加入本页作品库（当前 ${works.length + 1} 件会话作品），刷新页面后会清空${
          hasFail ? '；质检仍有未通过项，导出前请先修改文案' : ''
        }。`,
      }),
    )
  }

  const handleDeleteWork = (workId: string) => {
    const target = works.find((item) => item.id === workId)
    setWorks((prev) => prev.filter((item) => item.id !== workId))
    if (!target) return
    notify(
      createPreviewNotice('删除作品', {
        target: workTitle(target),
        effect: '已从本页作品库移除，不影响其他会话作品与预置历史样张。',
      }),
    )
  }

  const handleOpenWork = (work: PosterWork) => {
    setProductId(work.draft.productId)
    setKind(work.draft.kind)
    setSize(work.size)
    setTheme(work.theme)
    setDraft(cloneDraft(work.draft))
    setDraftId(work.draft.id)
    resetExportState()
    setHistoryOpen(false)
    notify(
      previewNotice('open-poster-history', {
        target: workTitle(work),
        effect: `已把会话作品载入编辑区与实时预览（${work.size} · ${posterThemePalette(work.theme).label}主题）。`,
      }),
    )
  }

  const handleOpenHistorySample = (sample: ReferencePoster) => {
    const sourceProduct = productById[sample.productId] ?? demoProduct
    const sourceDrafts = draftsForKind(buildPosterDrafts(sourceProduct), sample.kind)
    const base = sourceDrafts.find((item) => item.id === sample.copyId) ?? sourceDrafts[0] ?? null
    const nextDraft = base ? { ...cloneDraft(base), imageId: sample.imageId || base.imageId } : null
    setProductId(sourceProduct.id)
    setKind(sample.kind)
    setSize(sample.size)
    setTheme(sample.theme)
    setDraft(nextDraft)
    setDraftId(nextDraft?.id ?? null)
    resetExportState()
    setHistoryOpen(false)
    if (nextDraft) {
      notify(
        previewNotice('open-poster-history', {
          target: sample.title,
          effect: `已载入共享历史样张「${sample.templateLabel} · ${sample.size}」并切换到实时预览；背景与主视觉来自本地示例素材。`,
        }),
      )
    } else {
      notify(
        previewNotice('open-poster-history', {
          target: sample.title,
          effect: '当前样例缺少可载入的草稿，实时预览保持未生成状态。',
        }),
        'warn',
      )
    }
  }

  /* ------------------------------ 导出 / 下载（仅预览反馈） ------------------------------ */

  const handleExportPng = () => {
    if (!draft) {
      notify(
        previewNotice('export-poster', {
          target: '未生成的海报',
          effect: '当前没有可用草稿，无法查看导出预览。',
        }),
        'warn',
      )
      return
    }
    const target = draftChipLabel(draft)
    if (hasFail) {
      notify(
        previewNotice('export-poster', {
          target,
          effect: '质检有未通过项，导出前请先修改文案。',
        }),
        'warn',
      )
      return
    }
    if (exporting) return

    const capturedSize = sizeMeta
    const fileName = suggestedExportFileName(draft, 'png')
    resetExportState()
    const run = exportRunRef.current
    setExporting(true)
    exportTimerRef.current = window.setTimeout(() => {
      if (exportRunRef.current !== run) return
      exportTimerRef.current = null
      setExporting(false)
      setExportFeedback({
        format: 'PNG',
        fileName,
        detail: `画布 ${capturedSize.label} · ${capturedSize.width} × ${capturedSize.height} 像素（示例占位，不是真实成图）`,
        note: '已在当前页面记录一次导出预览；不会渲染成图、下载或写入任何文件，刷新后清空。',
      })
      notify(
        previewNotice('export-poster', {
          target: `${target} · ${capturedSize.label}`,
          effect: `已显示 PNG 导出预览（${capturedSize.width} × ${capturedSize.height} 示例画布），未生成或下载真实文件。`,
        }),
      )
    }, 420)
  }

  const handleDownloadHtml = () => {
    if (!draft) {
      notify(
        previewNotice('export-poster', {
          target: '未生成的海报',
          effect: '当前没有可用草稿，无法查看 HTML 导出预览。',
        }),
        'warn',
      )
      return
    }
    const fileName = suggestedExportFileName(draft, 'html')
    resetExportState()
    setExportFeedback({
      format: 'HTML',
      fileName,
      detail: 'HTML 导出仅展示预览占位：本页不拼接、不输出可执行 HTML 字符串，也不注入外部 HTML。',
      note: '版式请以页面内「实时预览」为准；未生成或下载任何文件，刷新后清空。',
    })
    notify(
      createPreviewNotice('下载 HTML', {
        actionId: 'export-poster',
        target: draftChipLabel(draft),
        effect: '已显示 HTML 导出预览占位；未拼接、生成或下载可执行 HTML 文件。',
      }),
    )
  }

  /* ------------------------------ 渲染 ------------------------------ */

  return (
    <div className="tp-page" data-template-posters-page>
      <header className="tp-head">
        <div className="tp-head-copy">
          <span className="tp-eyebrow">内容创作 · 本地示例</span>
          <div className="tp-title-row">
            <h1>模板海报</h1>
            <span className="tp-ui-badge">UI 预览</span>
          </div>
          <p className="tp-desc">
            从产品记忆里取场景、卖点与组成，逐字排版成三类模板海报；支持 3:4 / 9:16 / 1:1 三种尺寸与暖棕 / 红白 /
            翠绿三套配色，可在页面内编辑、实时预览并查看示例导出反馈。
          </p>
        </div>
        <div className="tp-actions">
          <label className="tp-label" htmlFor="tp-product-select">
            产品
          </label>
          <select
            id="tp-product-select"
            className="tp-select"
            value={productId}
            onChange={(event) => handleSelectProduct(event.target.value)}
            aria-label="选择产品"
          >
            {POSTER_PRODUCT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="tp-notice-slot" role="status" aria-live="polite" aria-atomic="true">
        {notice ? (
          <div className={`tp-notice tp-notice--${notice.tone}`}>
            <span className="tp-notice__text">{notice.text}</span>
            <button type="button" className="tp-notice__close" onClick={() => setNotice(null)} aria-label="关闭提示">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <div className="tp-layout">
        <div className="tp-stack">
          {/* 1. 选模板 */}
          <section className="tp-card" aria-labelledby="tp-step-kind">
            <div className="tp-card-title" id="tp-step-kind">
              1 · 选模板
            </div>
            <div className="tp-kinds">
              {POSTER_KINDS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`tp-kind${kind === item.id ? ' is-active' : ''}`}
                  onClick={() => handlePickKind(item.id)}
                  aria-pressed={kind === item.id}
                >
                  <span className="tp-kind-head">
                    <span className="tp-kind-name">{item.label}</span>
                    <span className={`tp-kind-count${counts[item.id] === 0 ? ' is-empty' : ''}`}>
                      {counts[item.id] === 0 ? '未生成' : `${counts[item.id]} 张可选`}
                    </span>
                  </span>
                  <span className="tp-kind-desc">{item.description}</span>
                  <span className="tp-kind-source">{KIND_SOURCE_LABELS[item.id]}</span>
                </button>
              ))}
            </div>

            {drafts.length > 0 ? (
              <>
                <div className="tp-picks-label">选一条文案作为起点（来自共享样例与产品资料的示例草稿）</div>
                <div className="tp-picks">
                  {drafts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`tp-pick${draftId === item.id ? ' is-active' : ''}`}
                      onClick={() => handlePickDraft(item)}
                      title={item.title.replace(/\s*\n\s*/g, ' ')}
                      aria-pressed={draftId === item.id}
                    >
                      {draftChipLabel(item)}
                    </button>
                  ))}
                </div>
                <div className="tp-picked-hint">
                  {draft ? `已选草稿：${selectedDraftName}（${draftOriginLabel}）` : '未选择草稿，请点选上方一张文案卡片。'}
                </div>
              </>
            ) : (
              <div className="tp-hint tp-hint--warn tp-empty-hint">
                {product.status === 'empty'
                  ? '尚无产品档案：可先在「产品中心」创建产品，再回来选择模板。当前是共享的空态预览，未读取真实产品。'
                  : '这个产品的三份母文档还不齐，先在「产品中心」生成母文档后再来做海报；当前为「未生成」示例状态。'}
              </div>
            )}
          </section>

          {/* 2. 文案与样式 */}
          {draft ? (
            <section className="tp-card" aria-labelledby="tp-step-copy">
              <div className="tp-card-title" id="tp-step-copy">
                2 · 文案与样式
              </div>
              <div className="tp-field">
                <label className="tp-field-label" htmlFor="tp-headline">
                  主标题（可回车断行）
                </label>
                <textarea
                  id="tp-headline"
                  className="tp-textarea"
                  rows={2}
                  value={draft.title}
                  onChange={(event) => handleEditField({ title: event.target.value })}
                />
              </div>
              <div className="tp-field">
                <label className="tp-field-label" htmlFor="tp-subline">
                  副标题 / 一句利益
                </label>
                <textarea
                  id="tp-subline"
                  className="tp-textarea"
                  rows={2}
                  value={draft.subtitle}
                  onChange={(event) => handleEditField({ subtitle: event.target.value })}
                />
              </div>
              <div className="tp-field">
                <label className="tp-field-label" htmlFor="tp-points">
                  卖点条 / 组成项（每行一条，格式：标题｜说明）
                </label>
                <textarea
                  id="tp-points"
                  className="tp-textarea"
                  rows={4}
                  value={draft.bulletsText}
                  onChange={(event) => handleEditField({ bulletsText: event.target.value })}
                />
              </div>
              <div className="tp-field">
                <label className="tp-field-label" htmlFor="tp-footnote">
                  脚注（证据 / 解决路径）
                </label>
                <textarea
                  id="tp-footnote"
                  className="tp-textarea"
                  rows={2}
                  value={draft.footnote}
                  onChange={(event) => handleEditField({ footnote: event.target.value })}
                />
              </div>
              <div className="tp-field-grid">
                <div className="tp-field">
                  <label className="tp-field-label" htmlFor="tp-badge">
                    角标（左上标签）
                  </label>
                  <input
                    id="tp-badge"
                    className="tp-input"
                    value={draft.badge}
                    onChange={(event) => handleEditField({ badge: event.target.value })}
                  />
                </div>
                <div className="tp-field">
                  <label className="tp-field-label" htmlFor="tp-signature">
                    落款（底部品牌）
                  </label>
                  <input
                    id="tp-signature"
                    className="tp-input"
                    value={draft.signature}
                    onChange={(event) => handleEditField({ signature: event.target.value })}
                  />
                </div>
              </div>
              <div className="tp-field">
                <label className="tp-field-label" htmlFor="tp-cta">
                  行动语（底部按钮）
                </label>
                <input
                  id="tp-cta"
                  className="tp-input"
                  value={draft.callToAction}
                  onChange={(event) => handleEditField({ callToAction: event.target.value })}
                />
              </div>

              <div className="tp-row">
                <span className="tp-field-label">尺寸</span>
                <div className="tp-chips" role="group" aria-label="海报尺寸">
                  {POSTER_SIZES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`tp-chip${size === item.id ? ' is-active' : ''}`}
                      onClick={() => handleSelectSize(item.id)}
                      aria-pressed={size === item.id}
                      title={`${item.description}（示例画布 ${posterSizeMeta(item.id).width} × ${posterSizeMeta(item.id).height}）`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="tp-row">
                <span className="tp-field-label">配色</span>
                <div className="tp-chips" role="group" aria-label="海报配色">
                  {POSTER_THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`tp-chip${theme === item.id ? ' is-active' : ''}`}
                      onClick={() => handleSelectTheme(item.id)}
                      aria-pressed={theme === item.id}
                      title={`${item.label}主题`}
                    >
                      <span
                        className="tp-swatch"
                        aria-hidden="true"
                        style={{ background: `linear-gradient(135deg, ${item.background} 0 55%, ${item.accent} 55% 100%)` }}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="tp-row">
                <label className="tp-field-label" htmlFor="tp-image">
                  配图
                </label>
                <div className="tp-row-control">
                  <select
                    id="tp-image"
                    className="tp-select tp-select--block"
                    value={draftImage ? draft.imageId : ''}
                    onChange={(event) => handleSelectImage(event.target.value)}
                  >
                    {imageOptions.map((id) => (
                      <option key={id} value={id}>
                        {posterImageLabel(id)}
                      </option>
                    ))}
                    <option value="">不使用配图（缺图占位）</option>
                  </select>
                </div>
              </div>

              <div className="tp-edit-actions">
                <button type="button" className="tp-link-btn" onClick={handleRestoreDraft}>
                  恢复草稿原文
                </button>
                <button type="button" className="tp-link-btn" onClick={handleApplyLongCopy}>
                  填入长文案示例
                </button>
              </div>
              <p className="tp-hint tp-edit-hint">
                长文案会自动缩小标题字号并限制行数，超出部分以省略号截断；1:1 版式最多展示 {POSTER_MAX_PREVIEW_BULLETS['1:1']} 条要点，其余版式最多展示{' '}
                {POSTER_MAX_PREVIEW_BULLETS['3:4']} 条。
              </p>
            </section>
          ) : null}

          {/* 3. 质检 */}
          {draft ? (
            <section className="tp-card" aria-labelledby="tp-step-checks">
              <div className="tp-card-title" id="tp-step-checks">
                3 · 质检（事实核对 · 错字检查 · 合规检查）
              </div>
              <ul className="tp-checks">
                {checks.map((item) => (
                  <li key={item.id} className={`tp-check is-${item.level}`}>
                    {checkIcon(item)}
                    <span className="tp-check-label">{item.label}</span>
                    <span className="tp-check-detail">{item.detail}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* 作品库与历史样张 */}
          <section className="tp-card" aria-labelledby="tp-step-works">
            <div className="tp-card-head">
              <div className="tp-card-title" id="tp-step-works">
                作品库（{works.length}）
              </div>
              <button type="button" className="tp-link-btn" ref={historyButtonRef} onClick={openHistory}>
                <History size={13} aria-hidden="true" />
                历史样张（{samplePosters.length}）
              </button>
            </div>
            {works.length > 0 ? (
              <div className="tp-works">
                {works.map((work) => (
                  <div key={work.id} className="tp-work">
                    <button
                      type="button"
                      className="tp-work-main"
                      onClick={() => handleOpenWork(work)}
                      aria-label={`打开作品：${workTitle(work)}`}
                    >
                      <span className="tp-work-title">{workTitle(work)}</span>
                      <span className="tp-hint">
                        {work.draft.productName} · {work.size} · {posterThemePalette(work.theme).label}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="tp-icon-btn"
                      title="删除"
                      aria-label={`删除作品：${workTitle(work)}`}
                      onClick={() => handleDeleteWork(work.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="tp-hint">
                还没有本页保存的作品。点击预览区「存为作品」后会出现在这里，仅当前会话有效、刷新即清空；也可以先打开「历史样张」查看共享示例。
              </p>
            )}
          </section>
        </div>

        {/* 实时预览 */}
        <aside className="tp-preview-col" aria-label="海报实时预览">
          <div className="tp-card tp-preview-card">
            <div className="tp-card-head">
              <div className="tp-card-title">预览 · {sizeMeta.label}</div>
              <span className="tp-preview-meta">
                {themeLabel}主题 · {kindLabelOf(kind)}
              </span>
            </div>

            {draft ? (
              <>
                <div className="tp-preview-frame">
                  <PosterCanvas draft={draft} kind={kind} size={size} theme={theme} />
                </div>
                <div className="tp-export-row">
                  <button
                    type="button"
                    className="tp-btn tp-btn--primary"
                    onClick={handleExportPng}
                    disabled={exporting}
                  >
                    {exporting ? (
                      <Loader2 size={15} className="tp-spin" aria-hidden="true" />
                    ) : (
                      <ImageIcon size={15} aria-hidden="true" />
                    )}
                    {exporting ? '正在导出…' : '导出 PNG'}
                  </button>
                  <button type="button" className="tp-btn tp-btn--outline" onClick={handleDownloadHtml}>
                    <FileText size={15} aria-hidden="true" /> 下载 HTML
                  </button>
                  <button type="button" className="tp-btn tp-btn--outline" onClick={handleSaveWork}>
                    <Save size={15} aria-hidden="true" /> 存为作品
                  </button>
                </div>

                {hasFail || hasWarn ? (
                  <div className="tp-hint tp-hint--warn" role="note">
                    {hasFail ? '质检有未通过项，导出前请先修改文案' : '质检有提示项，导出前请核对带 ⚠ 的条目'}
                  </div>
                ) : null}
                {hiddenBullets > 0 ? (
                  <div className="tp-hint" role="note">
                    当前 {size} 版式只展示前 {visibleBulletCount} 条要点，另有 {hiddenBullets} 条未显示。
                  </div>
                ) : null}
                {draftImage ? null : (
                  <div className="tp-hint tp-hint--warn" role="note">
                    当前草稿缺少可用配图，预览保留了「缺图占位」；可从「文案与样式」的「配图」选择共享示例图。
                  </div>
                )}

                {exportFeedback ? (
                  <div className="tp-export-feedback">
                    <div className="tp-export-feedback__head">
                      <span className="tp-export-feedback__title">
                        {exportFeedback.format} 导出预览
                        <span className="tp-mini-tag">UI 预览</span>
                      </span>
                      <button
                        type="button"
                        className="tp-export-feedback__close"
                        onClick={() => setExportFeedback(null)}
                        aria-label="关闭导出预览"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="tp-hint">建议文件名：{exportFeedback.fileName}（仅展示，未写入磁盘）</p>
                    <p className="tp-hint">{exportFeedback.detail}</p>
                    <p className="tp-hint">{exportFeedback.note}</p>
                  </div>
                ) : null}

                <div className="tp-hint">
                  文字层由页面按主题色板实时排版，仅用于版式预览；「导出 PNG / 下载 HTML」只展示预览反馈，不生成或下载真实文件。
                  背景 / 主视觉来自共享本地示例素材，可在同一模板上替换。
                </div>
              </>
            ) : (
              <div className="tp-empty-preview">
                <span className="tp-empty-preview__mark" aria-hidden="true">
                  <ImageIcon size={22} />
                </span>
                <p className="tp-hint">选择产品后这里会显示海报预览</p>
                <p className="tp-hint">
                  {product.status === 'empty'
                    ? '当前为空态预览：还没有任何产品档案，也还没有可用的场景、卖点与组成文案。'
                    : '当前产品为缺资料示例：三份母文档尚未生成，暂时没有可用的文案草稿。'}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      <footer className="tp-footer">{previewFooterNote()}</footer>

      {historyOpen ? (
        <div
          className="tp-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeHistory()
          }}
        >
          <div
            className="tp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tp-history-title"
            aria-describedby="tp-history-desc"
          >
            <div className="tp-modal__head">
              <div className="tp-modal__heading">
                <h2 id="tp-history-title">历史样张</h2>
                <p className="tp-hint" id="tp-history-desc">
                  预置历史样张来自共享只读示例；打开后会把对应模板、草稿、尺寸与主题载入实时预览。历史与作品数据都只保留在当前页面内。
                </p>
              </div>
              <button type="button" className="tp-modal__close" onClick={closeHistory} aria-label="关闭历史样张" autoFocus>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="tp-modal__body">
              <div className="tp-modal__section-title">预置历史样张（{samplePosters.length}）</div>
              <ul className="tp-history-grid">
                {samplePosters.map((sample) => {
                  const image = getDemoImage(sample.previewImageId)
                  const samplePalette = posterThemePalette(sample.theme)
                  const sampleKind = POSTER_KINDS.find((item) => item.id === sample.kind)
                  return (
                    <li className="tp-history-item" key={sample.id}>
                      <div className="tp-history-thumb" style={{ background: samplePalette.background }}>
                        {image ? (
                          <img
                            src={image.src}
                            alt={image.alt}
                            width={image.width}
                            height={image.height}
                            loading="lazy"
                          />
                        ) : (
                          <span className="tp-hint">样张暂缺</span>
                        )}
                      </div>
                      <div className="tp-history-meta">
                        <strong className="tp-history-title">{sample.title}</strong>
                        <span className="tp-history-tags">
                          {sample.templateLabel} · {sample.size} · {samplePalette.label}主题
                        </span>
                        <span className="tp-hint">
                          {sampleKind?.label ?? sample.kind} · {sample.versionLabel}
                        </span>
                        <button
                          type="button"
                          className="tp-btn tp-btn--primary tp-btn--sm"
                          onClick={() => handleOpenHistorySample(sample)}
                          aria-label={`打开历史样张：${sample.title}`}
                        >
                          打开为实时预览
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <div className="tp-modal__section-title">本页保存的作品（{works.length}）</div>
              {works.length === 0 ? (
                <p className="tp-hint">
                  还没有保存过作品。关闭弹层后，在预览区点击「存为作品」即可加入本页作品库（仅当前会话有效）。
                </p>
              ) : (
                <ul className="tp-history-works">
                  {works.map((work) => (
                    <li key={work.id} className="tp-history-work">
                      <span className="tp-history-work__copy">
                        <strong>{workTitle(work)}</strong>
                        <span className="tp-hint">
                          {work.draft.productName} · {work.size} · {posterThemePalette(work.theme).label}主题
                        </span>
                      </span>
                      <button
                        type="button"
                        className="tp-btn tp-btn--outline tp-btn--sm"
                        onClick={() => handleOpenWork(work)}
                      >
                        打开
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="tp-modal__foot">
              <span className="tp-hint">
                历史样张为虚构示例，非真实生成结果；本弹层不读取真实历史，也不会写入本地存储。
              </span>
              <button type="button" className="tp-btn tp-btn--outline" onClick={closeHistory}>
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
